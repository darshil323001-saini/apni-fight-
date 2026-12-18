import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as xb from 'xrblocks';
import { ARENA_MAP, ARENAS } from '../data/arenas.ts';
import { FIGHTER_IDS, FIGHTER_MAP } from '../data/fighters.ts';
import { SaveSettingsManager } from '../data/SaveSettingsManager.ts';
import type {
  ActiveSubtitle,
  ArenaId,
  DamagePopupEvent,
  FighterId,
  GameMode,
  GameScreenState,
  MatchSnapshot,
  TrainingDummyMode,
} from '../types.ts';
import { AIController } from './AIController.ts';
import { ArenaManager } from './ArenaManager.ts';
import { AudioManager } from './AudioManager.ts';
import { CameraManager } from './CameraManager.ts';
import { CharacterController } from './CharacterController.ts';
import { DialogueManager } from './DialogueManager.ts';
import { InputManager } from './InputManager.ts';
import { ParticleSystem } from './ParticleSystem.ts';
import { PhysicsManager } from './PhysicsManager.ts';
import { PreviewRenderer } from './PreviewRenderer.ts';
import { TournamentManager } from './TournamentManager.ts';
import { GenieWorldModule } from '../modules/GenieWorldModule.ts';
import { XRModule } from '../modules/XRModule.ts';

const ROUND_TIME_SECONDS = 60;
const ROUNDS_TO_WIN = 2;

export class GameManager extends xb.Script {
  readonly settingsManager = new SaveSettingsManager();
  readonly audioManager = new AudioManager();
  readonly dialogueManager: DialogueManager;
  readonly inputManager: InputManager;
  readonly physicsManager = new PhysicsManager();
  readonly arenaManager: ArenaManager;
  readonly cameraManager = new CameraManager();
  readonly particleSystem = new ParticleSystem(96);
  readonly aiController = new AIController();
  readonly tournamentManager = new TournamentManager();
  readonly previewRenderer = new PreviewRenderer();
  readonly genieModule = new GenieWorldModule();
  readonly xrModule = new XRModule();

  readonly stageRoot = new THREE.Group();

  private p1!: CharacterController;
  private p2!: CharacterController;

  private screenState: GameScreenState = 'MAIN_MENU';
  private gameMode: GameMode = 'PVC';
  private selectedP1: FighterId = 'DARSHIL';
  private selectedP2: FighterId = 'SMRT';
  private selectedArena: ArenaId = 'DCI_COACHING';
  private trainingDummyMode: TrainingDummyMode = 'stand';

  // Match state
  private roundNumber = 1;
  private p1Rounds = 0;
  private p2Rounds = 0;
  private matchTimer = ROUND_TIME_SECONDS;
  private roundStartFreeze = 0;
  private roundEndTimer = 0;
  private hitstopTimer = 0;
  private hitstopVictimSlot: 1 | 2 | 0 = 0;
  private koSlowMoTimer = 0;
  private specialBannerTimer = 0;
  private roundBannerText = '';
  private specialBannerText = '';
  private specialBannerColor = '#ff3b30';
  private winnerSlot: 1 | 2 | 0 = 0;
  private matchWinnerSlot: 1 | 2 | 0 = 0;

  // Training / stats tracking
  private lastHitDamage = 0;
  private lastComboDamage = 0;
  private maxCombo = 0;
  private p1ComebackTriggered = false;
  private p2ComebackTriggered = false;
  private firstHitTriggered = false;
  private dominanceTriggered = false;
  private popupCounter = 1;

  // Runtime & software WebGL guard
  private isSoftwareGl = false;
  private envMapTexture: THREE.Texture | null = null;
  private clock = new THREE.Clock();
  private elapsedTime = 0;
  private snapshotAccum = 0;
  private isTabHidden = false;

  // Callbacks to UI layer
  private onScreenChangeListeners = new Set<(s: GameScreenState) => void>();
  private onSnapshotListeners = new Set<(snap: MatchSnapshot) => void>();
  private onLoadProgressListeners = new Set<(pct: number, label: string) => void>();
  private onDamagePopupListeners = new Set<(ev: DamagePopupEvent) => void>();

  constructor() {
    super();
    this.stageRoot.name = 'ClashArenaStageRoot';
    this.dialogueManager = new DialogueManager(this.audioManager);
    this.inputManager = new InputManager(this.settingsManager.get().keyBindings);
    this.arenaManager = new ArenaManager(this.physicsManager);

    const s = this.settingsManager.get();
    this.audioManager.setVolumes(s.musicVolume, s.sfxVolume, s.dialogueVolume);
    this.dialogueManager.setVolume(s.dialogueVolume);

    this.inputManager.onPause(() => {
      if (this.screenState === 'ACTIVE_MATCH') {
        this.pauseMatch();
      } else if (this.screenState === 'PAUSED') {
        this.resumeMatch();
      }
    });

    this.settingsManager.subscribe((next) => {
      this.audioManager.setVolumes(
        next.musicVolume,
        next.sfxVolume,
        next.dialogueVolume,
      );
      this.dialogueManager.setVolume(next.dialogueVolume);
      this.inputManager.setBindings(next.keyBindings);
      this.applyGraphicsQuality();
    });
  }

  private detectSoftwareWebGL(renderer: THREE.WebGLRenderer): boolean {
    try {
      const gl = renderer.getContext();
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return false;
    }
  }

  async init(): Promise<void> {
    this.emitLoadProgress(15, 'Initializing PBR renderer & studio lighting...');

    const rawRenderer = xb.core.renderer;
    let glRenderer: THREE.WebGLRenderer | null = null;
    if (rawRenderer instanceof THREE.WebGLRenderer) {
      glRenderer = rawRenderer;
      this.isSoftwareGl = this.detectSoftwareWebGL(rawRenderer);

      rawRenderer.outputColorSpace = THREE.SRGBColorSpace;
      rawRenderer.toneMapping = THREE.ACESFilmicToneMapping;
      rawRenderer.toneMappingExposure = 1.18;
      rawRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.applyGraphicsQuality();

      // Zero-dependency RoomEnvironment IBL reflections
      try {
        const pmrem = new THREE.PMREMGenerator(rawRenderer);
        this.envMapTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        xb.scene.environment = this.envMapTexture;
        (xb.scene as THREE.Scene & { environmentIntensity?: number }).environmentIntensity = 1.25;
        pmrem.dispose();
      } catch {
        // Fallback safely if PMREM fails
      }

      this.arenaManager.setMaxAnisotropy(
        rawRenderer.capabilities.getMaxAnisotropy(),
      );
    }

    this.emitLoadProgress(42, 'Loading Rapier 3D physics engine...');
    await this.physicsManager.init();

    this.emitLoadProgress(68, 'Building 3D arenas & articulated fighters...');
    this.add(this.stageRoot);
    this.stageRoot.add(this.arenaManager.container);
    this.stageRoot.add(this.particleSystem.group);

    // Dramatic 3-point hero lighting rig so fighter anatomy, rim edges & arena sheen stand out
    const heroFaceFill = new THREE.DirectionalLight(0xfff6e5, 0.85);
    heroFaceFill.position.set(1.8, 3.9, 5.4);
    const heroBackRim = new THREE.DirectionalLight(0x7dd3fc, 0.82);
    heroBackRim.position.set(-2.2, 4.4, -4.8);
    const heroOverheadSpot = new THREE.PointLight(0xfff1d6, 1.45, 16, 1.4);
    heroOverheadSpot.position.set(0, 5.2, 1.8);
    this.stageRoot.add(heroFaceFill, heroBackRim, heroOverheadSpot);

    this.arenaManager.loadArena(
      this.selectedArena,
      xb.scene,
      this.settingsManager.get().graphicsQuality,
      this.isSoftwareGl,
    );

    this.p1 = new CharacterController(1, this.selectedP1);
    this.p2 = new CharacterController(2, this.selectedP2);
    this.p1.setOnLandDust((x, driftX) => {
      this.particleSystem.spawnDust(x, 0, 0, 6, driftX ?? 0);
      this.audioManager.playSFX('land');
    });
    this.p2.setOnLandDust((x, driftX) => {
      this.particleSystem.spawnDust(x, 0, 0, 6, driftX ?? 0);
      this.audioManager.playSFX('land');
    });

    this.stageRoot.add(this.p1.rig.root);
    this.stageRoot.add(this.p2.rig.root);

    this.emitLoadProgress(85, 'Checking WebXR capabilities & preparing previews...');
    await this.xrModule.checkCapabilities();
    this.xrModule.mountSpatialControls(this, {
      onPunch: () => this.inputManager.setTouchButton(1, 'punch', true),
      onKick: () => this.inputManager.setTouchButton(1, 'kick', true),
      onSpecial: () => this.inputManager.setTouchButton(1, 'special', true),
      onCycleArena: () => {
        const idx = ARENAS.findIndex((a) => a.id === this.selectedArena);
        const next = ARENAS[(idx + 1) % ARENAS.length].id;
        this.selectArena(next);
      },
      onExitXR: () => {
        void this.xrModule.exitXR();
      },
    });

    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('pointerdown', this.handleUserGestureAudio);
    window.addEventListener('touchstart', this.handleUserGestureAudio, {
      passive: true,
    });
    window.addEventListener('touchend', this.handleUserGestureAudio, {
      passive: true,
    });
    window.addEventListener('click', this.handleUserGestureAudio);
    window.addEventListener('keydown', this.handleUserGestureAudio);

    // Hide default XR Blocks bottom floating button so our dedicated XR Mode entry handles it cleanly
    const defaultXrBtn = document.getElementById('XRButtonWrapper');
    if (defaultXrBtn) {
      defaultXrBtn.style.display = 'none';
    }

    this.emitLoadProgress(100, 'Ready to Fight!');
    this.emitSnapshot();

    // Generate authentic 3D character portraits & arena previews in background frames
    if (glRenderer) {
      void this.previewRenderer.generateAll(glRenderer, this.envMapTexture);
    }

    // Preload default fighters' signature Hindi voice lines cleanly in background
    this.dialogueManager.preloadMatchDialogues(this.selectedP1, this.selectedP2);
  }

  private handleUserGestureAudio = (): void => {
    const ctx = this.audioManager.getContext();
    if (!ctx || ctx.state !== 'running' || this.dialogueManager.isAutoplayBlocked()) {
      this.audioManager.unlock();
      this.dialogueManager.unlockAudio();
    }
  };

  onXRSessionStarted(): void {
    this.xrModule.onSessionStarted(this.stageRoot);
  }

  onXRSessionEnded(): void {
    this.xrModule.onSessionEnded(this.stageRoot);
  }

  private handleVisibilityChange = (): void => {
    this.isTabHidden = document.hidden;
    if (document.hidden && this.screenState === 'ACTIVE_MATCH') {
      this.pauseMatch();
    } else if (!document.hidden) {
      void this.audioManager.ensureResumed();
    }
  };

  private handleResize = (): void => {
    this.applyGraphicsQuality();
  };

  private applyGraphicsQuality(): void {
    const renderer = xb.core?.renderer;
    if (!(renderer instanceof THREE.WebGLRenderer)) return;
    const q = this.settingsManager.get().graphicsQuality;
    const dpr = this.isSoftwareGl
      ? 1
      : q === 'high'
        ? Math.min(window.devicePixelRatio, 2)
        : q === 'medium'
          ? Math.min(window.devicePixelRatio, 1.35)
          : 1;
    renderer.setPixelRatio(dpr);
    renderer.shadowMap.enabled = !this.isSoftwareGl && q !== 'low';
    this.arenaManager.updateQuality(q, this.isSoftwareGl);
  }

  // ==================== PUBLIC NAVIGATION & STATE API ====================

  subscribeScreen(cb: (s: GameScreenState) => void): () => void {
    this.onScreenChangeListeners.add(cb);
    cb(this.screenState);
    return () => this.onScreenChangeListeners.delete(cb);
  }

  subscribeSnapshot(cb: (snap: MatchSnapshot) => void): () => void {
    this.onSnapshotListeners.add(cb);
    return () => this.onSnapshotListeners.delete(cb);
  }

  subscribeLoadProgress(cb: (pct: number, label: string) => void): () => void {
    this.onLoadProgressListeners.add(cb);
    return () => this.onLoadProgressListeners.delete(cb);
  }

  subscribeSubtitle(cb: (sub: ActiveSubtitle | null) => void): () => void {
    return this.dialogueManager.subscribe(cb);
  }

  subscribeDamagePopup(cb: (ev: DamagePopupEvent) => void): () => void {
    this.onDamagePopupListeners.add(cb);
    return () => this.onDamagePopupListeners.delete(cb);
  }

  private emitLoadProgress(pct: number, label: string): void {
    this.onLoadProgressListeners.forEach((cb) => cb(pct, label));
  }

  private emitDamagePopup(ev: DamagePopupEvent): void {
    this.onDamagePopupListeners.forEach((cb) => cb(ev));
  }

  getScreenState(): GameScreenState {
    return this.screenState;
  }

  getSelectedP1(): FighterId {
    return this.selectedP1;
  }

  getSelectedP2(): FighterId {
    return this.selectedP2;
  }

  getSelectedArena(): ArenaId {
    return this.selectedArena;
  }

  getGameMode(): GameMode {
    return this.gameMode;
  }

  setScreen(next: GameScreenState): void {
    this.audioManager.unlock();
    this.dialogueManager.unlockAudio();
    this.audioManager.playSFX('ui_click');
    this.screenState = next;
    const isCombat = next === 'ACTIVE_MATCH';
    this.inputManager.setCombatCaptureActive(isCombat);

    // Stop any lingering match or preview voice whenever changing screens
    if (next !== 'MATCH_RESULT' && next !== 'ROUND_RESULT') {
      this.dialogueManager.stop();
    }

    if (
      next === 'MAIN_MENU' ||
      next === 'CHARACTER_SELECT' ||
      next === 'ARENA_SELECT' ||
      next === 'GAME_MODES' ||
      next === 'TOURNAMENT_BRACKET'
    ) {
      if (next === 'ARENA_SELECT') {
        // Optional subtle arena ambient music preview matching selected arena!
        this.audioManager.playTrack(ARENA_MAP[this.selectedArena].musicStyle);
      } else {
        this.audioManager.playTrack('menu');
      }
      this.cameraManager.reset();
      if (this.p1 && this.p2) {
        this.p2.swapFighter(this.selectedP2, this.stageRoot);
        this.p1.resetForRound(-2.1, 1, false);
        this.p2.resetForRound(2.1, -1, false);
      }
      if (next === 'CHARACTER_SELECT') {
        this.dialogueManager.preloadFighterSignature(this.selectedP1);
        this.dialogueManager.preloadFighterSignature(this.selectedP2);
        this.dialogueManager.preloadAllSignatureVoices();
      }
    }

    this.onScreenChangeListeners.forEach((cb) => cb(next));
    this.emitSnapshot();
  }

  setGameMode(mode: GameMode): void {
    this.gameMode = mode;
    this.inputManager.setAllowArrowsForP1(mode !== 'PVP');
    this.audioManager.unlock();
    this.audioManager.playSFX('ui_click');
    this.emitSnapshot();
  }

  selectFighter(slot: 1 | 2, fighterId: FighterId): void {
    this.audioManager.unlock();
    this.audioManager.playSFX('ui_click');
    // Stop any previous fighter's preview so voices never mismatch
    this.dialogueManager.stop();
    if (slot === 1) {
      this.selectedP1 = fighterId;
      this.p1?.swapFighter(fighterId, this.stageRoot);
      this.p1?.resetForRound(-2.1, 1, false);
    } else {
      this.selectedP2 = fighterId;
      this.p2?.swapFighter(fighterId, this.stageRoot);
      this.p2?.resetForRound(2.1, -1, false);
    }
    this.dialogueManager.preloadFighterSignature(fighterId);
    this.emitSnapshot();
  }

  previewVoice(fighterId: FighterId): void {
    this.audioManager.unlock();
    this.dialogueManager.previewCharacter(fighterId);
  }

  stopVoicePreview(): void {
    this.dialogueManager.stop();
  }

  selectArena(arenaId: ArenaId): void {
    this.audioManager.unlock();
    this.audioManager.playSFX('ui_click');
    this.selectedArena = arenaId;
    if (xb.scene) {
      this.arenaManager.loadArena(
        arenaId,
        xb.scene,
        this.settingsManager.get().graphicsQuality,
        this.isSoftwareGl,
      );
    }
    if (this.screenState === 'ARENA_SELECT') {
      this.audioManager.playTrack(ARENA_MAP[arenaId].musicStyle);
    }
    this.emitSnapshot();
  }

  setTrainingDummyMode(mode: TrainingDummyMode): void {
    this.trainingDummyMode = mode;
    this.emitSnapshot();
  }

  resetTrainingSession(): void {
    this.lastHitDamage = 0;
    this.lastComboDamage = 0;
    this.maxCombo = 0;
    this.p1.resetForRound(-2.1, 1, false);
    this.p2.resetForRound(2.1, -1, false);
    this.p1.specialMeter = 100;
    this.physicsManager.resetPropsToInitial();
    this.emitSnapshot();
  }

  startTournament(): void {
    this.gameMode = 'TOURNAMENT';
    this.inputManager.setAllowArrowsForP1(true);
    this.tournamentManager.startNewTournament(this.selectedP1);
    this.setScreen('TOURNAMENT_BRACKET');
  }

  startNextTournamentMatch(): void {
    const opp = this.tournamentManager.getNextOpponent();
    if (!opp) return;
    this.selectedP2 = opp;
    const nextMatch = this.tournamentManager.getNextPlayerMatch();
    if (nextMatch) {
      const arenaOrder: ArenaId[] = [
        'DCI_COACHING',
        'CAFE_SHOWDOWN',
        'SHIV_LEHARI',
        'BALCHANDPARA',
      ];
      this.selectArena(arenaOrder[(nextMatch.round - 1) % arenaOrder.length]);
    }
    this.startMatch();
  }

  startMatch(): void {
    this.audioManager.unlock();
    this.dialogueManager.unlockAudio();
    this.dialogueManager.stop();

    if (this.gameMode === 'PVC' && this.selectedP1 === this.selectedP2) {
      const alt = FIGHTER_IDS.find((id) => id !== this.selectedP1) ?? 'SMRT';
      this.selectedP2 = alt;
    }

    this.inputManager.setAllowArrowsForP1(this.gameMode !== 'PVP');

    this.p1.swapFighter(this.selectedP1, this.stageRoot);
    if (this.gameMode === 'BEAST_TRIAL') {
      this.p2.swapToBull(this.stageRoot);
    } else {
      this.p2.swapFighter(this.selectedP2, this.stageRoot);
    }
    if (this.arenaManager.arenaId !== this.selectedArena) {
      this.arenaManager.loadArena(
        this.selectedArena,
        xb.scene,
        this.settingsManager.get().graphicsQuality,
        this.isSoftwareGl,
      );
    } else {
      this.physicsManager.resetPropsToInitial();
    }

    this.dialogueManager.preloadMatchDialogues(this.selectedP1, this.selectedP2);

    this.roundNumber = 1;
    this.p1Rounds = 0;
    this.p2Rounds = 0;
    this.winnerSlot = 0;
    this.matchWinnerSlot = 0;
    this.lastHitDamage = 0;
    this.lastComboDamage = 0;
    this.maxCombo = 0;

    this.beginRound(true);
    this.cameraManager.triggerIntroPan();

    const arenaCfg = ARENA_MAP[this.selectedArena];
    this.audioManager.playTrack(arenaCfg.musicStyle);

    this.screenState = 'ACTIVE_MATCH';
    this.inputManager.setCombatCaptureActive(true);
    this.onScreenChangeListeners.forEach((cb) => cb('ACTIVE_MATCH'));
    this.emitSnapshot();

    this.audioManager.playSFX('entrance');
    if (this.gameMode === 'BEAST_TRIAL') {
      this.audioManager.playSFX('bull_snort');
      this.audioManager.playSFX('crowd_roar');
      this.dialogueManager.trigger(this.selectedP1, 'intro', {
        preferredTags: ['entrance', 'boss'],
        triggerReason: 'beast-trial-intro',
      });
    } else {
      // Two-character Hindi banter exchange at match start: P1 intro -> P2 witty reply!
      this.dialogueManager.trigger(this.selectedP1, 'intro', {
        opponentId: this.selectedP2,
        preferredTags: ['entrance', 'boss'],
        triggerReason: 'match-intro',
        followUp: {
          fighterId: this.selectedP2,
          category: 'matchStart',
          delayMs: 360,
          opponentId: this.selectedP1,
          preferredTags: ['matchStart', 'darshilLink'],
          triggerReason: 'match-start-reply',
        },
      });
    }
  }

  private beginRound(resetMeter: boolean): void {
    this.p1.resetForRound(-2.2, 1, !resetMeter);
    this.p2.resetForRound(2.2, -1, !resetMeter);
    if (this.gameMode === 'TRAINING') {
      this.p1.specialMeter = 100;
    }
    this.physicsManager.resetPropsToInitial();
    this.aiController.reset();
    this.cameraManager.reset();
    this.matchTimer = ROUND_TIME_SECONDS;
    this.roundStartFreeze = 1.25;
    this.roundEndTimer = 0;
    this.koSlowMoTimer = 0;
    this.winnerSlot = 0;
    this.p1ComebackTriggered = false;
    this.p2ComebackTriggered = false;
    this.firstHitTriggered = false;
    this.dominanceTriggered = false;
    this.roundBannerText =
      this.gameMode === 'TRAINING'
        ? 'TRAINING MODE'
        : this.roundNumber === 3
          ? 'FINAL ROUND — FIGHT!'
          : `ROUND ${this.roundNumber}`;

    if (this.roundNumber === 2) {
      if (this.p2.isBeast) {
        this.audioManager.playSFX('bull_snort');
        this.dialogueManager.trigger(this.selectedP1, 'taunt', {
          triggerReason: 'beast-round-2',
        });
      } else {
        this.dialogueManager.trigger(this.selectedP2, 'matchStart', {
          opponentId: this.selectedP1,
          preferredTags: ['matchStart', 'darshilLink'],
          triggerReason: 'round-2-start',
        });
      }
    } else if (this.roundNumber === 3) {
      this.dialogueManager.trigger(this.selectedP1, 'comeback', {
        opponentId: this.p2.isBeast ? undefined : this.selectedP2,
        preferredTags: ['comeback'],
        triggerReason: 'final-round-comeback',
      });
    }
  }

  pauseMatch(): void {
    if (this.screenState !== 'ACTIVE_MATCH') return;
    this.screenState = 'PAUSED';
    this.inputManager.setCombatCaptureActive(false);
    this.dialogueManager.stop();
    this.onScreenChangeListeners.forEach((cb) => cb('PAUSED'));
  }

  resumeMatch(): void {
    if (this.screenState !== 'PAUSED') return;
    this.screenState = 'ACTIVE_MATCH';
    this.inputManager.setCombatCaptureActive(true);
    this.onScreenChangeListeners.forEach((cb) => cb('ACTIVE_MATCH'));
  }

  resetCamera(): void {
    this.cameraManager.reset();
    this.audioManager.playSFX('ui_click');
  }

  // ==================== MAIN ENGINE UPDATE LOOP ====================

  update(): void {
    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    if (this.isTabHidden) return;

    this.elapsedTime += dt;

    const isPresenting = Boolean(xb.core.renderer?.xr?.isPresenting);

    this.arenaManager.update(this.elapsedTime, dt);
    this.particleSystem.update(dt);

    if (this.specialBannerTimer > 0) {
      this.specialBannerTimer = Math.max(0, this.specialBannerTimer - dt);
      if (this.specialBannerTimer <= 0) {
        this.specialBannerText = '';
      }
    }

    if (this.screenState === 'PAUSED' || this.screenState === 'GENIE_WORLD') {
      return;
    }

    if (
      this.screenState === 'ACTIVE_MATCH' ||
      this.screenState === 'ROUND_RESULT' ||
      this.screenState === 'MATCH_RESULT'
    ) {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
        // Subtle visceral impact micro-tremor on struck fighter during hit-stop
        const tremor =
          this.hitstopTimer > 0
            ? Math.sin(this.elapsedTime * 190) * 0.032
            : 0;
        this.p1.syncTransform(this.hitstopVictimSlot === 1 ? tremor : 0);
        this.p2.syncTransform(this.hitstopVictimSlot === 2 ? tremor : 0);
        if (this.hitstopTimer <= 0) {
          this.hitstopVictimSlot = 0;
        }
        this.cameraManager.update(
          xb.camera,
          isPresenting,
          'combat',
          this.p1.x,
          this.p1.y,
          this.p2.x,
          this.p2.y,
          this.elapsedTime,
          dt,
        );
        return;
      }

      // Brief cinematic slow-motion on final KO hit — UI & camera stay responsive, restores 1.0x immediately after!
      let simDt = dt;
      if (this.koSlowMoTimer > 0) {
        this.koSlowMoTimer = Math.max(0, this.koSlowMoTimer - dt);
        simDt = dt * 0.28;
      }

      this.physicsManager.step(simDt);

      const isActiveCombat =
        this.screenState === 'ACTIVE_MATCH' && this.roundStartFreeze <= 0;

      if (this.roundStartFreeze > 0) {
        this.roundStartFreeze = Math.max(0, this.roundStartFreeze - dt);
        if (this.roundStartFreeze < 0.42 && this.roundBannerText !== 'FIGHT!') {
          this.roundBannerText = 'FIGHT!';
          this.audioManager.playSFX('ui_click');
        }
        if (this.roundStartFreeze <= 0) {
          this.roundBannerText = '';
        }
      }

      // Immediate zero-delay input sampling
      const p1Input = isActiveCombat ? this.inputManager.samplePlayer(1) : null;
      let p2Input = null;
      if (isActiveCombat) {
        if (this.gameMode === 'PVP') {
          p2Input = this.inputManager.samplePlayer(2);
        } else if (this.gameMode === 'BEAST_TRIAL') {
          p2Input = this.aiController.computeBullInput(
            this.settingsManager.get().aiDifficulty,
            this.p2,
            this.p1,
            simDt,
          );
        } else if (this.gameMode === 'TRAINING') {
          p2Input = this.aiController.computeTrainingDummyInput(
            this.trainingDummyMode,
            this.p2,
            this.p1,
            simDt,
          );
        } else {
          p2Input = this.aiController.computeInput(
            this.settingsManager.get().aiDifficulty,
            this.p2,
            this.p1,
            simDt,
          );
        }
      }

      const p1Res = this.p1.update(p1Input, this.p2, isActiveCombat, simDt);
      const p2Res = this.p2.update(p2Input, this.p1, isActiveCombat, simDt);

      // Consume buffered presses that actually fired so every tap triggers cleanly once
      this.consumeFiredActions(1, p1Res);
      if (this.gameMode === 'PVP') {
        this.consumeFiredActions(2, p2Res);
      }

      this.handleActionEffects(this.p1, p1Res);
      this.handleActionEffects(this.p2, p2Res);

      // Resolve fighter-vs-fighter pushbox collision & arena boundaries
      this.physicsManager.resolveFighterCollision(this.p1, this.p2);
      this.p1.syncTransform();
      this.p2.syncTransform();

      // Active-frame real 3D limb hitbox check
      if (isActiveCombat) {
        this.processHitCheck(this.p1, this.p2);
        this.processHitCheck(this.p2, this.p1);

        if (this.gameMode === 'TRAINING') {
          if (this.p2.health < this.p2.maxHealth && this.p2.state === 'idle') {
            this.p2.health = Math.min(
              this.p2.maxHealth,
              this.p2.health + 220 * dt,
            );
          }
          if (this.p1.health < this.p1.maxHealth && this.p1.state === 'idle') {
            this.p1.health = Math.min(
              this.p1.maxHealth,
              this.p1.health + 220 * dt,
            );
          }
          if (this.p1.specialMeter < 100) {
            this.p1.addSpecialMeter(18 * dt);
          }
        } else {
          this.matchTimer = Math.max(0, this.matchTimer - dt);
          if (
            this.p1.health <= 0 ||
            this.p2.health <= 0 ||
            this.matchTimer <= 0
          ) {
            this.concludeRound();
          }
        }
      } else if (this.screenState === 'ROUND_RESULT') {
        this.roundEndTimer -= dt;
        if (this.roundEndTimer <= 0) {
          this.roundNumber++;
          this.beginRound(false);
          this.screenState = 'ACTIVE_MATCH';
          this.inputManager.setCombatCaptureActive(true);
          this.onScreenChangeListeners.forEach((cb) => cb('ACTIVE_MATCH'));
        }
      }

      this.cameraManager.update(
        xb.camera,
        isPresenting,
        'combat',
        this.p1.x,
        this.p1.y,
        this.p2.x,
        this.p2.y,
        this.elapsedTime,
        dt,
      );

      this.inputManager.endFrame();
    } else {
      // Live 3D menu / selection showcase
      this.p1.update(null, this.p2, false, dt);
      this.p2.update(null, this.p1, false, dt);
      this.cameraManager.update(
        xb.camera,
        isPresenting,
        'menu',
        this.p1.x,
        this.p1.y,
        this.p2.x,
        this.p2.y,
        this.elapsedTime,
        dt,
      );
    }

    // Throttle HUD snapshot pushes (~24Hz for smooth bars with low DOM overhead)
    this.snapshotAccum += dt;
    if (this.snapshotAccum >= 0.04) {
      this.snapshotAccum = 0;
      this.emitSnapshot();
    }
  }

  private consumeFiredActions(
    slot: 1 | 2,
    res: {
      triggeredMainMove: boolean;
      triggeredSpecial: boolean;
      triggeredDash: boolean;
      startedAttack: 'punch' | 'kick' | 'combo' | 'throw' | 'mainMove' | 'special' | null;
      jumped: boolean;
    },
  ): void {
    if (res.jumped) this.inputManager.consumeAction(slot, 'jump');
    if (res.triggeredMainMove) this.inputManager.consumeAction(slot, 'mainMove');
    if (res.triggeredSpecial) this.inputManager.consumeAction(slot, 'special');
    if (
      res.startedAttack === 'punch' ||
      res.startedAttack === 'combo' ||
      res.startedAttack === 'throw'
    ) {
      this.inputManager.consumeAction(slot, 'punch');
    }
    if (
      res.startedAttack === 'kick' ||
      res.startedAttack === 'combo' ||
      res.startedAttack === 'throw'
    ) {
      this.inputManager.consumeAction(slot, 'kick');
    }
  }

  private handleActionEffects(
    fighter: CharacterController,
    res: {
      triggeredMainMove: boolean;
      triggeredSpecial: boolean;
      triggeredDash: boolean;
      startedAttack: 'punch' | 'kick' | 'combo' | 'throw' | 'mainMove' | 'special' | null;
      jumped: boolean;
    },
  ): void {
    if (res.jumped) {
      this.audioManager.playSFX('jump');
      this.particleSystem.spawnDust(fighter.x, 0, 0, 5);
    }
    if (res.triggeredDash) {
      this.audioManager.playSFX('dash');
      this.particleSystem.spawnDust(fighter.x, 0, 0, 6, -fighter.vx * 0.4);
    }
    if (res.triggeredSpecial) {
      const opponent = fighter.slot === 1 ? this.p2 : this.p1;
      if (fighter.isBeast) {
        this.audioManager.playSFX('bull_charge');
        this.audioManager.playSFX('crowd_roar');
      } else {
        this.audioManager.playMegaSFX(fighter.config.megaMove.sfxStyle);
      }
      this.specialBannerText = `MEGA MOVE — ${fighter.config.displayName}: ${fighter.config.megaMove.name}!`;
      this.specialBannerColor = fighter.config.accentHex;
      this.specialBannerTimer = 1.75;
      this.cameraManager.triggerSpecialFocus(fighter.x);
      this.particleSystem.spawnSpecialBurst(
        fighter.x,
        1.45,
        0,
        fighter.config.appearance.vfxColor,
      );
      this.arenaManager.triggerCrowdCheer(1.0);
      if (!fighter.isBeast) {
        this.dialogueManager.trigger(fighter.config.id, 'special', {
          forceSignature: Math.random() < 0.52,
          opponentId: opponent.isBeast ? undefined : opponent.config.id,
          preferredTags: ['special', 'boss', 'pokemon'],
          triggerReason: 'special-move',
        });
      }
      this.vibrate(45);
    } else if (res.triggeredMainMove) {
      const opponent = fighter.slot === 1 ? this.p2 : this.p1;
      this.audioManager.playSFX(fighter.isBeast ? 'bull_snort' : 'main_move');
      this.specialBannerText = `${fighter.config.displayName}: ${fighter.config.mainMove.name}!`;
      this.specialBannerColor = fighter.config.accentHex;
      this.specialBannerTimer = 1.15;
      this.particleSystem.spawnMainMoveBurst(
        fighter.x + fighter.facing * 0.55,
        1.35,
        0.15,
        fighter.config.mainMove.vfxColor,
        fighter.facing,
      );
      this.arenaManager.triggerCrowdCheer(0.65);
      if (!fighter.isBeast) {
        this.dialogueManager.trigger(fighter.config.id, 'attack', {
          opponentId: opponent.isBeast ? undefined : opponent.config.id,
          preferredTags: ['heavyHit'],
          triggerReason: 'main-move',
        });
      }
      this.vibrate(24);
    } else if (res.startedAttack === 'throw') {
      this.audioManager.playSFX('grab_throw');
    } else if (res.startedAttack === 'punch' || res.startedAttack === 'kick') {
      this.audioManager.playSFX(fighter.isBeast ? 'bull_snort' : 'whiff');
    }
  }

  private processHitCheck(
    attacker: CharacterController,
    defender: CharacterController,
  ): void {
    const hit = attacker.checkAttackAgainst(defender);
    if (!hit || !hit.connected) return;

    if (attacker.slot === 1) {
      this.lastHitDamage = hit.damage;
      if (hit.attackerCombo <= 1) this.lastComboDamage = hit.damage;
      else this.lastComboDamage += hit.damage;
      if (hit.attackerCombo > this.maxCombo) {
        this.maxCombo = hit.attackerCombo;
      }
    }

    // Crisp HUD damage popup event
    this.emitDamagePopup({
      id: this.popupCounter++,
      slot: defender.slot,
      damage: hit.damage,
      blocked: hit.blocked,
      isMainMove: hit.isMainMove,
      isSpecial: hit.isSpecial,
      isCombo: hit.isComboFinisher,
      label: hit.blocked
        ? `BLOCKED -${hit.damage}`
        : hit.isThrow
          ? `SLAM! -${hit.damage}`
          : hit.isSpecial
            ? `MEGA! -${hit.damage}`
            : hit.isMainMove
              ? `${attacker.config.mainMove.name}! -${hit.damage}`
              : hit.isComboFinisher
                ? `COMBO! -${hit.damage}`
                : `-${hit.damage}`,
    });

    if (hit.blocked) {
      this.audioManager.playSFX('block');
      this.particleSystem.spawnBlockBurst(hit.hitX, hit.hitY, 0.25);
      this.cameraManager.addShake(0.11, attacker.facing, 0.08);
      this.hitstopTimer = 0.028;
      this.hitstopVictimSlot = defender.slot;
      this.vibrate(14);
    } else if (hit.isSpecial) {
      this.audioManager.playSFX(attacker.isBeast ? 'bull_charge' : 'special_hit');
      this.audioManager.playSFX('crowd_roar');
      this.particleSystem.spawnSpecialBurst(
        hit.hitX,
        hit.hitY,
        0.25,
        attacker.config.appearance.vfxColor,
        attacker.facing,
      );
      this.cameraManager.addShake(0.64, attacker.facing, 0.62);
      this.hitstopTimer = 0.095;
      this.hitstopVictimSlot = defender.slot;
      this.physicsManager.applyPropShockwave(hit.hitX, hit.hitY, 16, 9);
      this.arenaManager.triggerCrowdCheer(1.0);
      this.vibrate([40, 28, 72]);
    } else if (hit.isMainMove || hit.isThrow) {
      this.audioManager.playSFX(hit.isThrow ? 'grab_throw' : 'combo_hit');
      this.particleSystem.spawnMainMoveBurst(
        hit.hitX,
        hit.hitY,
        0.25,
        attacker.config.mainMove.vfxColor,
        attacker.facing,
      );
      this.cameraManager.addShake(0.42, attacker.facing, 0.4);
      this.hitstopTimer = 0.072;
      this.hitstopVictimSlot = defender.slot;
      this.physicsManager.applyPropShockwave(hit.hitX, hit.hitY, 10, 7);
      this.arenaManager.triggerCrowdCheer(0.85);
      this.vibrate([22, 18, 38]);
    } else {
      const heavyHit = hit.kind === 'kick' || hit.isComboFinisher;
      this.audioManager.playSFX(
        hit.isComboFinisher ? 'combo_hit' : heavyHit ? 'kick' : 'punch',
      );
      if (hit.isComboFinisher) {
        this.audioManager.playSFX('crowd_roar');
      }
      // Orange / fiery red impact sparks on clean hits
      this.particleSystem.spawnHitSparks(
        hit.hitX,
        hit.hitY,
        0.25,
        hit.isComboFinisher ? 0xff3b1f : heavyHit ? 0xff5a1f : 0xff8c1a,
        hit.isComboFinisher ? 20 : heavyHit ? 14 : 10,
        attacker.facing,
      );
      this.cameraManager.addShake(
        hit.isComboFinisher ? 0.36 : heavyHit ? 0.22 : 0.12,
        attacker.facing,
        hit.isComboFinisher ? 0.38 : heavyHit ? 0.16 : 0.06,
      );
      // Dynamic Tekken-style Hitstop (3-6 frames: ~50-85ms on heavy/finishers)
      this.hitstopTimer = hit.isComboFinisher ? 0.078 : heavyHit ? 0.056 : 0.036;
      this.hitstopVictimSlot = defender.slot;
      if (hit.isComboFinisher) {
        this.physicsManager.applyPropShockwave(hit.hitX, hit.hitY, 9, 7);
        this.arenaManager.triggerCrowdCheer(0.75);
      }
      this.vibrate(hit.isComboFinisher ? [18, 22, 34] : heavyHit ? 24 : 16);

      // Smart contextual two-character Hindi banter during combat!
      if (!attacker.isBeast && !this.firstHitTriggered) {
        this.firstHitTriggered = true;
        this.dialogueManager.trigger(attacker.config.id, 'attack', {
          opponentId: defender.isBeast ? undefined : defender.config.id,
          preferredTags: ['firstHit', 'boss'],
          triggerReason: 'first-hit',
        });
      } else if (
        !attacker.isBeast &&
        !this.dominanceTriggered &&
        defender.health > 0 &&
        attacker.health >= defender.health + 35
      ) {
        this.dominanceTriggered = true;
        this.dialogueManager.trigger(attacker.config.id, 'taunt', {
          opponentId: defender.isBeast ? undefined : defender.config.id,
          preferredTags: ['dominating'],
          triggerReason: 'dominating-lead',
        });
      } else if (!attacker.isBeast && hit.attackerCombo >= 3) {
        this.dialogueManager.trigger(attacker.config.id, 'combo', {
          opponentId: defender.isBeast ? undefined : defender.config.id,
          preferredTags: ['combo'],
          triggerReason: 'combo-3plus',
          followUp: defender.isBeast
            ? undefined
            : {
                fighterId: defender.config.id,
                category: 'reaction',
                delayMs: 320,
                opponentId: attacker.config.id,
                triggerReason: 'combo-reaction',
              },
        });
      } else if (!attacker.isBeast && Math.random() < (heavyHit ? 0.34 : 0.22)) {
        this.dialogueManager.trigger(attacker.config.id, 'attack', {
          opponentId: defender.isBeast ? undefined : defender.config.id,
          preferredTags: heavyHit ? ['heavyHit'] : undefined,
          triggerReason: heavyHit ? 'heavy-hit' : 'clean-attack',
        });
      } else if (!defender.isBeast && Math.random() < 0.28) {
        const reactCat = Math.random() < 0.6 ? 'reaction' : 'taunt';
        this.dialogueManager.trigger(defender.config.id, reactCat, {
          opponentId: attacker.isBeast ? undefined : attacker.config.id,
          preferredTags: reactCat === 'reaction' ? ['reaction'] : undefined,
          triggerReason: reactCat === 'reaction' ? 'hit-reaction' : 'counter-taunt',
        });
      }

      // Low-health comeback declaration (< 30% HP)
      if (
        !defender.isBeast &&
        defender.slot === 1 &&
        !this.p1ComebackTriggered &&
        defender.health > 0 &&
        defender.health < defender.maxHealth * 0.3
      ) {
        this.p1ComebackTriggered = true;
        this.dialogueManager.trigger(defender.config.id, 'comeback', {
          opponentId: attacker.isBeast ? undefined : attacker.config.id,
          preferredTags: ['comeback', 'lowHealth'],
          triggerReason: 'low-health-comeback',
        });
      } else if (
        !defender.isBeast &&
        defender.slot === 2 &&
        !this.p2ComebackTriggered &&
        defender.health > 0 &&
        defender.health < defender.maxHealth * 0.3
      ) {
        this.p2ComebackTriggered = true;
        this.dialogueManager.trigger(defender.config.id, 'comeback', {
          opponentId: attacker.isBeast ? undefined : attacker.config.id,
          preferredTags: ['comeback', 'lowHealth'],
          triggerReason: 'low-health-comeback',
        });
      }
    }

    this.xrModule.updateSpatialStatus(
      `${this.p1.config.displayName} ${Math.round(this.p1.health)} HP  vs  ${this.p2.config.displayName} ${Math.round(this.p2.health)} HP`,
    );
    this.emitSnapshot();
  }

  private concludeRound(): void {
    this.audioManager.playSFX('ko');
    this.audioManager.playSFX('crowd_roar');
    this.cameraManager.addShake(0.55);
    this.arenaManager.triggerCrowdCheer(1.0);
    // Dramatic Tekken slow-motion KO zoom before post-match victory orbit!
    if (this.p1.health <= 0 || this.p2.health <= 0) {
      this.koSlowMoTimer = 0.72;
      this.cameraManager.triggerKOFocus(this.p1.health >= this.p2.health ? this.p1.x : this.p2.x);
    }
    this.inputManager.setCombatCaptureActive(false);

    if (this.p1.health >= this.p2.health) {
      this.winnerSlot = 1;
      this.p1Rounds++;
      this.p1.setState('victory');
      this.p2.setState('defeat');
      if (this.p1Rounds >= ROUNDS_TO_WIN) {
        this.cameraManager.triggerVictoryFocus(this.p1.x);
      }
    } else {
      this.winnerSlot = 2;
      this.p2Rounds++;
      this.p2.setState('victory');
      this.p1.setState('defeat');
      if (this.p2Rounds >= ROUNDS_TO_WIN) {
        this.cameraManager.triggerVictoryFocus(this.p2.x);
      }
    }

    const winnerFighter = this.winnerSlot === 1 ? this.p1 : this.p2;
    const loserFighter = this.winnerSlot === 1 ? this.p2 : this.p1;

    if (this.p1Rounds >= ROUNDS_TO_WIN || this.p2Rounds >= ROUNDS_TO_WIN) {
      this.matchWinnerSlot = this.p1Rounds >= ROUNDS_TO_WIN ? 1 : 2;
      this.roundBannerText = `${winnerFighter.config.displayName} WINS!`;
      this.audioManager.playSFX(
        this.matchWinnerSlot === 1 ? 'victory' : 'defeat',
      );
      if (winnerFighter.isBeast) {
        this.audioManager.playSFX('bull_snort');
      } else {
        this.dialogueManager.trigger(winnerFighter.config.id, 'victory', {
          opponentId: loserFighter.isBeast ? undefined : loserFighter.config.id,
          preferredTags: ['victory'],
          triggerReason: 'match-victory',
        });
      }

      if (this.gameMode === 'TOURNAMENT') {
        this.tournamentManager.recordPlayerMatchResult(
          this.matchWinnerSlot === 1,
        );
      }

      this.screenState = 'MATCH_RESULT';
      this.onScreenChangeListeners.forEach((cb) => cb('MATCH_RESULT'));
    } else {
      this.roundBannerText =
        this.matchTimer <= 0
          ? `TIME UP! ${winnerFighter.config.displayName} TAKES ROUND ${this.roundNumber}`
          : `K.O.! ${winnerFighter.config.displayName} WINS ROUND ${this.roundNumber}`;
      this.roundEndTimer = 2.8;
      if (loserFighter.isBeast) {
        this.audioManager.playSFX('bull_snort');
      } else {
        this.dialogueManager.trigger(loserFighter.config.id, 'defeat', {
          opponentId: winnerFighter.isBeast ? undefined : winnerFighter.config.id,
          preferredTags: ['defeat', 'loss'],
          triggerReason: 'round-defeat',
        });
      }
      this.screenState = 'ROUND_RESULT';
      this.onScreenChangeListeners.forEach((cb) => cb('ROUND_RESULT'));
    }

    this.emitSnapshot();
  }

  private vibrate(pattern: number | number[]): void {
    if (!this.settingsManager.get().hapticsEnabled) return;
    try {
      navigator.vibrate?.(pattern);
    } catch {
      // ignore unsupported browsers
    }
  }

  getSnapshot(): MatchSnapshot {
    const p1Cfg = this.p1?.config ?? FIGHTER_MAP[this.selectedP1];
    const p2Cfg = this.p2?.config ?? FIGHTER_MAP[this.selectedP2];
    const p2Id = this.p2?.isBeast ? 'BEAST_BULL' : p2Cfg.id;
    return {
      p1Id: p1Cfg.id,
      p2Id,
      p1Health: this.p1?.health ?? p1Cfg.maxHealth,
      p1MaxHealth: this.p1?.maxHealth ?? p1Cfg.maxHealth,
      p2Health: this.p2?.health ?? p2Cfg.maxHealth,
      p2MaxHealth: this.p2?.maxHealth ?? p2Cfg.maxHealth,
      p1Special: this.p1?.specialMeter ?? 0,
      p2Special: this.p2?.specialMeter ?? 0,
      p1MainReadyPct: this.p1?.mainMoveReadyPct ?? 100,
      p2MainReadyPct: this.p2?.mainMoveReadyPct ?? 100,
      p1Combo: this.p1?.comboCount ?? 0,
      p2Combo: this.p2?.comboCount ?? 0,
      p1Rounds: this.p1Rounds,
      p2Rounds: this.p2Rounds,
      roundNumber: this.roundNumber,
      timer: Math.ceil(this.matchTimer),
      mode: this.gameMode,
      arenaId: this.selectedArena,
      trainingDummyMode: this.trainingDummyMode,
      lastHitDamage: this.lastHitDamage,
      lastComboDamage: this.lastComboDamage,
      maxCombo: this.maxCombo,
      roundBannerText: this.roundBannerText,
      specialBannerText: this.specialBannerText,
      specialBannerColor: this.specialBannerColor,
      winnerSlot: this.winnerSlot,
      matchWinnerSlot: this.matchWinnerSlot,
    };
  }

  private emitSnapshot(): void {
    const snap = this.getSnapshot();
    this.onSnapshotListeners.forEach((cb) => cb(snap));
  }

  dispose(): void {
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('pointerdown', this.handleUserGestureAudio);
    window.removeEventListener('touchstart', this.handleUserGestureAudio);
    window.removeEventListener('touchend', this.handleUserGestureAudio);
    window.removeEventListener('click', this.handleUserGestureAudio);
    window.removeEventListener('keydown', this.handleUserGestureAudio);
    this.p1?.dispose();
    this.p2?.dispose();
    this.arenaManager.dispose();
    this.particleSystem.dispose();
    this.physicsManager.dispose();
    this.inputManager.dispose();
    this.previewRenderer.dispose();
    this.genieModule.dispose();
    this.xrModule.dispose();
    this.envMapTexture?.dispose();
  }

  /**
   * Disposes persistent UI/dialogue audio systems only when the application unloads,
   * so an optional WebXR/Simulator initialization failure never kills game audio or subtitles.
   */
  disposeAudio(): void {
    this.dialogueManager.dispose();
    this.audioManager.dispose();
  }
}
