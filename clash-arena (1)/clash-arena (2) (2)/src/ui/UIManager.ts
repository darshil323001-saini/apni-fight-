import { ARENA_MAP, ARENAS } from '../data/arenas.ts';
import {
  ALL_DIALOGUE_CATEGORIES,
  FIGHTER_MAP,
  FIGHTERS,
} from '../data/fighters.ts';
import { formatKeyCode } from '../data/SaveSettingsManager.ts';
import type { GameManager } from '../game/GameManager.ts';
import type { GenieKeyInput, GenieStatus } from '../modules/GenieWorldModule.ts';
import type { XRCapabilityStatus } from '../modules/XRModule.ts';
import type {
  ActiveSubtitle,
  ArenaId,
  DamagePopupEvent,
  DialogueCategory,
  FighterId,
  GameMode,
  GameScreenState,
  KeyBindings,
  MatchSnapshot,
} from '../types.ts';
import { MobileControls } from './MobileControls.ts';

interface TutorialStep {
  title: string;
  tag: string;
  desktopHint: string;
  mobileHint: string;
  description: string;
  svgIcon: string;
}

const TUTORIAL_STEPS: TutorialStep[] = [
  {
    title: 'Movement & Spacing',
    tag: 'FOOTWORK',
    desktopHint: 'P1: A / D (or ← / → in Solo)  ·  P2 (PVP): ← / →',
    mobileHint: 'Drag Left Virtual Joystick Left / Right',
    description:
      'Step forward to pressure your opponent or dash back to bait whiffs. Holding forward smoothly transitions from walk into an aggressive run.',
    svgIcon: `<svg viewBox="0 0 120 52" class="tut-anim-svg"><path d="M18 26h84M18 26l14-12M18 26l14 12M102 26l-14-12M102 26l-14 12" stroke="#38bdf8" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`,
  },
  {
    title: 'Jump & Crouch',
    tag: 'VERTICALITY',
    desktopHint: 'P1: W (Jump) / S (Crouch) or ↑ / ↓  ·  P2: ↑ / ↓',
    mobileHint: 'Joystick Up/Down or ▲ / ▼ Quick Buttons',
    description:
      'Jump over incoming pressure or reposition across corners. Crouch to lower your hurtbox under high punches and set up counters.',
    svgIcon: `<svg viewBox="0 0 120 52" class="tut-anim-svg"><path d="M60 44V8M60 8L46 22M60 8l14 14M60 44L48 34M60 44l12-10" stroke="#facc15" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`,
  },
  {
    title: 'Punch & Kick Strikes',
    tag: 'OFFENSE',
    desktopHint: 'P1: J (Punch) / K (Kick)  ·  P2: 1 / 2',
    mobileHint: 'Tap P (Punch) or K (Kick) Buttons',
    description:
      'Punches are lightning-fast combo starters; kicks deliver full-extension reach, heavy damage, and knockback. Hits connect strictly on real fist and foot contact.',
    svgIcon: `<svg viewBox="0 0 120 52" class="tut-anim-svg"><circle cx="38" cy="26" r="16" fill="#ef4444" opacity="0.25"/><path d="M24 26h48l-10-10m10 10l-10 10" stroke="#ef4444" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><polygon points="88,12 94,22 106,24 96,31 99,42 88,36 77,42 80,31 70,24 82,22" fill="#facc15"/></svg>`,
  },
  {
    title: 'Blocking & Defense',
    tag: 'DEFENSE',
    desktopHint: 'P1: Hold L  ·  P2: Hold 3',
    mobileHint: 'Hold B (Block) Button',
    description:
      'Hold Block to project an energy guard that reduces normal punch and kick damage by 80% while rapidly building your Special Meter.',
    svgIcon: `<svg viewBox="0 0 120 52" class="tut-anim-svg"><path d="M60 6l26 10v14c0 12-11 18-26 22-15-4-26-10-26-22V16L60 6z" fill="#38bdf8" fill-opacity="0.22" stroke="#38bdf8" stroke-width="4"/></svg>`,
  },
  {
    title: '3-Hit Combo System',
    tag: 'COMBOS',
    desktopHint: 'Chain J → J → K (or 1 → 1 → 2) rapidly',
    mobileHint: 'Tap P → P → K in rhythm',
    description:
      'Landing consecutive hits inside the combo window chains into a high-impact spinning Combo Finisher with massive knockback and bonus meter.',
    svgIcon: `<svg viewBox="0 0 120 52" class="tut-anim-svg"><text x="60" y="34" text-anchor="middle" fill="#f97316" font-size="24" font-weight="900">x3 COMBO!</text></svg>`,
  },
  {
    title: 'Unique Character Main Move',
    tag: 'SIGNATURE SKILL',
    desktopHint: 'P1: H (Main Move)  ·  P2: 5',
    mobileHint: 'Tap glowing M (Main) Button',
    description:
      'Every fighter has a distinct Signature Main Move with its own animation, impact VFX, and short cooldown (e.g. Boss Uppercut, Crescent Axe Kick, Kachori Belly Bash, Gurjar Lariat).',
    svgIcon: `<svg viewBox="0 0 120 52" class="tut-anim-svg"><circle cx="60" cy="26" r="18" fill="#10b981" fill-opacity="0.22" stroke="#34d399" stroke-width="3.5"/><text x="60" y="32" text-anchor="middle" fill="#a7f3d0" font-size="16" font-weight="900">MAIN</text></svg>`,
  },
  {
    title: 'Health, Mega Meter & Mega Move',
    tag: 'ULTIMATE',
    desktopHint: 'P1: I (or U) at 100% Meter  ·  P2: 4',
    mobileHint: 'Tap glowing S (Mega) Button at 100%',
    description:
      'Landing and blocking hits charges your Mega Meter to 100%. Unleash your fighter’s ultimate Mega Move to shatter guard: DARSHIL deals 60% of max HP; all other fighters deal 40% of max HP!',
    svgIcon: `<svg viewBox="0 0 120 52" class="tut-anim-svg"><rect x="10" y="16" width="100" height="20" rx="6" fill="#1e293b" stroke="#facc15" stroke-width="3"/><rect x="14" y="20" width="92" height="12" rx="4" fill="#f97316"/></svg>`,
  },
];

const CATEGORY_LABELS: Record<DialogueCategory, string> = {
  intro: 'Introduction',
  matchStart: 'Match Start',
  attack: 'Successful Attack',
  combo: 'Combo',
  reaction: 'Opponent Reaction',
  special: 'Special Attack',
  comeback: 'Comeback',
  victory: 'Victory',
  defeat: 'Defeat',
  taunt: 'Taunt',
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class UIManager {
  private root: HTMLElement;
  private loadingOverlay: HTMLDivElement;
  private loadingFill: HTMLDivElement;
  private loadingLabel: HTMLDivElement;
  private hudLayer: HTMLDivElement;
  private damageLayer!: HTMLDivElement;
  private menuLayer: HTMLDivElement;
  private subtitleBox: HTMLDivElement;
  private autoplayBanner: HTMLButtonElement;
  private toastBox: HTMLDivElement;
  private mobileControls: MobileControls;

  // Live HUD references (updated at 24Hz without rebuilding DOM!)
  private p1HpFill!: HTMLDivElement;
  private p1HpTrail!: HTMLDivElement;
  private p2HpFill!: HTMLDivElement;
  private p2HpTrail!: HTMLDivElement;
  private p1HpPctEl!: HTMLSpanElement;
  private p2HpPctEl!: HTMLSpanElement;
  private p1SpecFill!: HTMLDivElement;
  private p2SpecFill!: HTMLDivElement;
  private p1SpecTag!: HTMLSpanElement;
  private p2SpecTag!: HTMLSpanElement;
  private p1MainFill!: HTMLDivElement;
  private p2MainFill!: HTMLDivElement;
  private p1MainTag!: HTMLSpanElement;
  private p2MainTag!: HTMLSpanElement;
  private p1NameEl!: HTMLSpanElement;
  private p2NameEl!: HTMLSpanElement;
  private p1RoundsEl!: HTMLDivElement;
  private p2RoundsEl!: HTMLDivElement;
  private timerEl!: HTMLDivElement;
  private roundTextEl!: HTMLDivElement;
  private p1ComboEl!: HTMLDivElement;
  private p2ComboEl!: HTMLDivElement;
  private roundBannerEl!: HTMLDivElement;
  private specialBannerEl!: HTMLDivElement;
  private trainingStripEl!: HTMLDivElement;
  private trainingStatsEl!: HTMLDivElement;
  private muteBtnEl!: HTMLButtonElement;

  // Cached HUD state to avoid redundant DOM writes
  private lastP1Rounds = -1;
  private lastP2Rounds = -1;
  private lastP1Name = '';
  private lastP2Name = '';
  private lastP1HpPctText = '';
  private lastP2HpPctText = '';
  private lastTrainingDummyMode = '';

  // Local UI navigation state
  private charSelectSlot: 1 | 2 = 1;
  private debugFighterId: FighterId = 'DARSHIL';
  private tutorialIndex = 0;
  private tutorialPlatform: 'desktop' | 'mobile' = 'desktop';
  private rebindingKey: keyof KeyBindings | null = null;
  private muted = false;
  private savedVolumes = { music: 0.45, sfx: 0.85, dialogue: 0.95 };
  private xrStatus: XRCapabilityStatus = {
    webXRAvailable: false,
    immersiveAR: false,
    immersiveVR: false,
    inXRSession: false,
    message: 'Checking WebXR...',
  };
  private genieStatus: GenieStatus = {
    state: 'idle',
    message: 'Select an arena world to launch Genie 4.',
    secondsRemaining: 120,
  };
  private genieArenaId: ArenaId = 'DCI_COACHING';
  private genieKeyListenerActive = false;
  private toastTimer: number | null = null;
  private unsubscribers: (() => void)[] = [];

  constructor(private game: GameManager) {
    this.root = document.getElementById('root') || document.body;
    this.root.innerHTML = '';
    this.root.className = 'clash-ui-root';

    // Real loading progress screen
    this.loadingOverlay = document.createElement('div');
    this.loadingOverlay.className = 'loading-overlay';
    this.loadingOverlay.innerHTML = `
      <div class="loading-card">
        <div class="loading-title">CLASH ARENA</div>
        <div class="loading-bar"><div class="loading-fill"></div></div>
        <div class="loading-label">Booting 3D Arena Engine...</div>
      </div>
    `;
    this.loadingFill = this.loadingOverlay.querySelector('.loading-fill')!;
    this.loadingLabel = this.loadingOverlay.querySelector('.loading-label')!;

    // In-game HUD layer
    this.hudLayer = document.createElement('div');
    this.hudLayer.className = 'hud-layer hidden';
    this.buildCombatHudDom();

    // Autoplay unlock banner (only appears if browser blocks speech audio before gesture)
    this.autoplayBanner = document.createElement('button');
    this.autoplayBanner.type = 'button';
    this.autoplayBanner.className = 'autoplay-banner hidden';
    this.autoplayBanner.textContent =
      '🔊 Audio blocked by browser — Click or Tap here to enable Hindi Voices & SFX';
    this.autoplayBanner.addEventListener('click', () => {
      this.game.audioManager.unlock();
      this.game.dialogueManager.unlockAudio();
      this.showToast('Hindi Voices & Combat SFX enabled!');
    });

    // Active subtitle banner
    this.subtitleBox = document.createElement('div');
    this.subtitleBox.className = 'subtitle-box hidden';

    // Menu / Modal screens layer
    this.menuLayer = document.createElement('div');
    this.menuLayer.className = 'menu-layer';

    // Toast notification bar
    this.toastBox = document.createElement('div');
    this.toastBox.className = 'toast-box hidden';

    // Dedicated Mobile Controls
    this.mobileControls = new MobileControls(this.game);

    this.root.append(
      this.hudLayer,
      this.mobileControls.root,
      this.autoplayBanner,
      this.subtitleBox,
      this.menuLayer,
      this.toastBox,
      this.loadingOverlay,
    );

    // Subscriptions
    this.unsubscribers.push(
      this.game.subscribeLoadProgress((pct, label) => {
        this.loadingFill.style.width = `${pct}%`;
        this.loadingLabel.textContent = label;
        if (pct >= 100) {
          window.setTimeout(() => {
            this.loadingOverlay.classList.add('fade-out');
            window.setTimeout(() => {
              this.loadingOverlay.classList.add('hidden');
            }, 320);
          }, 180);
        }
      }),
      this.game.subscribeScreen((state) => this.renderScreen(state)),
      this.game.subscribeSnapshot((snap) => this.updateHud(snap)),
      this.game.subscribeSubtitle((sub) => {
        this.updateSubtitle(sub);
        this.syncVoicePreviewButtons();
      }),
      this.game.dialogueManager.subscribeAutoplayBlocked((blocked) => {
        this.autoplayBanner.classList.toggle('hidden', !blocked);
      }),
      this.game.previewRenderer.subscribe(() => {
        this.hydratePreviewImages();
      }),
      this.game.subscribeDamagePopup((ev) => {
        this.spawnDamagePopup(ev);
      }),
      this.game.xrModule.subscribe((st) => {
        this.xrStatus = st;
        if (this.game.getScreenState() === 'MAIN_MENU') {
          this.renderScreen('MAIN_MENU');
        }
      }),
      this.game.genieModule.subscribe((st) => {
        this.genieStatus = st;
        if (this.game.getScreenState() === 'GENIE_WORLD') {
          this.updateGenieStatusUI();
        }
      }),
    );

    window.addEventListener('keydown', this.handleGlobalShortcut);
    window.addEventListener('keyup', this.handleGenieKeyUp);
  }

  private showToast(msg: string): void {
    this.toastBox.textContent = msg;
    this.toastBox.classList.remove('hidden');
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastBox.classList.add('hidden');
    }, 3400);
  }

  private buildCombatHudDom(): void {
    this.hudLayer.innerHTML = `
      <div class="hud-top-bar">
        <div class="hud-fighter hud-p1">
          <div class="hud-name-row">
            <span class="hud-name" id="hud-p1-name">DARSHIL</span>
            <div class="hud-rounds" id="hud-p1-rounds"></div>
          </div>
          <div class="hp-track">
            <div class="hp-trail" id="hud-p1-trail"></div>
            <div class="hp-fill p1-hp" id="hud-p1-fill"></div>
            <span class="hp-pct-tag hp-pct-left" id="hud-p1-hp-pct">100%</span>
          </div>
          <div class="spec-row">
            <div class="spec-track"><div class="spec-fill" id="hud-p1-spec"></div></div>
            <span class="spec-tag" id="hud-p1-spec-tag">MEGA 0%</span>
          </div>
          <div class="main-row">
            <div class="main-track"><div class="main-fill main-ready" id="hud-p1-main"></div></div>
            <span class="main-tag" id="hud-p1-main-tag">MAIN [H]</span>
          </div>
        </div>

        <div class="hud-center-cluster">
          <div class="hud-round-label" id="hud-round-label">ROUND 1</div>
          <div class="hud-timer" id="hud-timer">60</div>
          <div class="hud-mini-actions">
            <button type="button" class="hud-icon-btn" id="hud-pause-btn" title="Pause (Esc)">❚❚</button>
            <button type="button" class="hud-icon-btn" id="hud-cam-btn" title="Reset Camera">CAM</button>
            <button type="button" class="hud-icon-btn" id="hud-mute-btn" title="Toggle Sound">SFX</button>
          </div>
        </div>

        <div class="hud-fighter hud-p2">
          <div class="hud-name-row hud-name-row-right">
            <div class="hud-rounds" id="hud-p2-rounds"></div>
            <span class="hud-name" id="hud-p2-name">SAMARTH</span>
          </div>
          <div class="hp-track hp-track-right">
            <div class="hp-trail" id="hud-p2-trail"></div>
            <div class="hp-fill p2-hp" id="hud-p2-fill"></div>
            <span class="hp-pct-tag hp-pct-right" id="hud-p2-hp-pct">100%</span>
          </div>
          <div class="spec-row spec-row-right">
            <span class="spec-tag" id="hud-p2-spec-tag">MEGA 0%</span>
            <div class="spec-track"><div class="spec-fill" id="hud-p2-spec"></div></div>
          </div>
          <div class="main-row main-row-right">
            <span class="main-tag" id="hud-p2-main-tag">MAIN READY</span>
            <div class="main-track"><div class="main-fill main-ready" id="hud-p2-main"></div></div>
          </div>
        </div>
      </div>

      <div class="hud-combos">
        <div class="combo-badge combo-left hidden" id="hud-p1-combo"></div>
        <div class="combo-badge combo-right hidden" id="hud-p2-combo"></div>
      </div>

      <div class="hud-damage-layer" id="hud-damage-layer"></div>

      <div class="training-strip hidden" id="hud-training-strip">
        <div class="training-stats" id="hud-training-stats">HIT: 0 · COMBO: 0 · MAX: 0</div>
        <div class="training-btns">
          <button type="button" class="tr-btn" data-dummy="stand">Dummy: Stand</button>
          <button type="button" class="tr-btn" data-dummy="block">Dummy: Block</button>
          <button type="button" class="tr-btn" data-dummy="active">Dummy: Fight</button>
          <button type="button" class="tr-btn tr-reset" id="hud-tr-reset">Reset</button>
        </div>
      </div>

      <div class="special-banner hidden" id="hud-special-banner"></div>
      <div class="round-banner hidden" id="hud-round-banner"></div>
    `;

    this.p1NameEl = this.hudLayer.querySelector('#hud-p1-name')!;
    this.p2NameEl = this.hudLayer.querySelector('#hud-p2-name')!;
    this.p1RoundsEl = this.hudLayer.querySelector('#hud-p1-rounds')!;
    this.p2RoundsEl = this.hudLayer.querySelector('#hud-p2-rounds')!;
    this.p1HpFill = this.hudLayer.querySelector('#hud-p1-fill')!;
    this.p1HpTrail = this.hudLayer.querySelector('#hud-p1-trail')!;
    this.p2HpFill = this.hudLayer.querySelector('#hud-p2-fill')!;
    this.p2HpTrail = this.hudLayer.querySelector('#hud-p2-trail')!;
    this.p1HpPctEl = this.hudLayer.querySelector('#hud-p1-hp-pct')!;
    this.p2HpPctEl = this.hudLayer.querySelector('#hud-p2-hp-pct')!;
    this.p1SpecFill = this.hudLayer.querySelector('#hud-p1-spec')!;
    this.p2SpecFill = this.hudLayer.querySelector('#hud-p2-spec')!;
    this.p1SpecTag = this.hudLayer.querySelector('#hud-p1-spec-tag')!;
    this.p2SpecTag = this.hudLayer.querySelector('#hud-p2-spec-tag')!;
    this.p1MainFill = this.hudLayer.querySelector('#hud-p1-main')!;
    this.p2MainFill = this.hudLayer.querySelector('#hud-p2-main')!;
    this.p1MainTag = this.hudLayer.querySelector('#hud-p1-main-tag')!;
    this.p2MainTag = this.hudLayer.querySelector('#hud-p2-main-tag')!;
    this.timerEl = this.hudLayer.querySelector('#hud-timer')!;
    this.roundTextEl = this.hudLayer.querySelector('#hud-round-label')!;
    this.p1ComboEl = this.hudLayer.querySelector('#hud-p1-combo')!;
    this.p2ComboEl = this.hudLayer.querySelector('#hud-p2-combo')!;
    this.damageLayer = this.hudLayer.querySelector('#hud-damage-layer')!;
    this.roundBannerEl = this.hudLayer.querySelector('#hud-round-banner')!;
    this.specialBannerEl = this.hudLayer.querySelector('#hud-special-banner')!;
    this.trainingStripEl = this.hudLayer.querySelector('#hud-training-strip')!;
    this.trainingStatsEl = this.hudLayer.querySelector('#hud-training-stats')!;
    this.muteBtnEl = this.hudLayer.querySelector('#hud-mute-btn')!;

    this.hudLayer
      .querySelector('#hud-pause-btn')!
      .addEventListener('click', () => this.game.pauseMatch());
    this.hudLayer
      .querySelector('#hud-cam-btn')!
      .addEventListener('click', () => this.game.resetCamera());
    this.muteBtnEl.addEventListener('click', () => this.toggleMute());

    this.hudLayer.querySelectorAll('.tr-btn[data-dummy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = (btn as HTMLElement).dataset.dummy as
          | 'stand'
          | 'block'
          | 'active';
        this.game.setTrainingDummyMode(mode);
      });
    });
    this.hudLayer
      .querySelector('#hud-tr-reset')!
      .addEventListener('click', () => this.game.resetTrainingSession());
  }

  private spawnDamagePopup(ev: DamagePopupEvent): void {
    if (this.game.getScreenState() !== 'ACTIVE_MATCH') return;
    const pop = document.createElement('div');
    pop.className = `dmg-popup ${
      ev.isSpecial
        ? 'dmg-special'
        : ev.isMainMove
          ? 'dmg-main'
          : ev.blocked
            ? 'dmg-blocked'
            : 'dmg-hit'
    }`;
    pop.textContent = ev.isSpecial
      ? `${ev.label || 'MEGA MOVE!'} -${ev.damage}`
      : ev.isMainMove
        ? `${ev.label || 'MAIN MOVE!'} -${ev.damage}`
        : ev.blocked
          ? `GUARD -${ev.damage}`
          : ev.isCombo && ev.label
            ? `${ev.label} -${ev.damage}`
            : `-${ev.damage}`;

    const baseX = ev.slot === 1 ? 30 : 70;
    const jitterX = (Math.random() - 0.5) * 10;
    const jitterY = (Math.random() - 0.5) * 8;
    pop.style.left = `${baseX + jitterX}%`;
    pop.style.top = `${36 + jitterY}%`;

    this.damageLayer.appendChild(pop);
    window.setTimeout(() => {
      pop.remove();
    }, 820);
  }

  private toggleMute(): void {
    const s = this.game.settingsManager.get();
    if (!this.muted) {
      this.savedVolumes = {
        music: s.musicVolume,
        sfx: s.sfxVolume,
        dialogue: s.dialogueVolume,
      };
      this.muted = true;
      this.game.settingsManager.update({
        musicVolume: 0,
        sfxVolume: 0,
        dialogueVolume: 0,
      });
      this.muteBtnEl.textContent = 'MUTE';
    } else {
      this.muted = false;
      this.game.settingsManager.update({
        musicVolume: this.savedVolumes.music || 0.45,
        sfxVolume: this.savedVolumes.sfx || 0.85,
        dialogueVolume: this.savedVolumes.dialogue || 0.95,
      });
      this.muteBtnEl.textContent = 'SFX';
    }
  }

  private updateHud(snap: MatchSnapshot): void {
    const screen = this.game.getScreenState();
    const showHud =
      screen === 'ACTIVE_MATCH' ||
      screen === 'PAUSED' ||
      screen === 'ROUND_RESULT' ||
      screen === 'MATCH_RESULT';
    this.hudLayer.classList.toggle('hidden', !showHud);

    const settings = this.game.settingsManager.get();
    this.mobileControls.updateVisibility(
      screen === 'ACTIVE_MATCH',
      snap.mode,
      settings.mobileControls,
      settings.controlScale,
      snap.p1Special,
      snap.p1MainReadyPct,
    );

    if (!showHud) return;

    const p1Cfg = FIGHTER_MAP[snap.p1Id];
    const p2Name =
      snap.p2Id === 'BEAST_BULL'
        ? 'RAGING BULL'
        : FIGHTER_MAP[snap.p2Id].displayName;
    const nextP1Name = p1Cfg.displayName;
    const nextP2Name =
      snap.mode === 'TRAINING' ? `${p2Name} (DUMMY)` : p2Name;

    if (this.lastP1Name !== nextP1Name) {
      this.p1NameEl.textContent = nextP1Name;
      this.lastP1Name = nextP1Name;
    }
    if (this.lastP2Name !== nextP2Name) {
      this.p2NameEl.textContent = nextP2Name;
      this.lastP2Name = nextP2Name;
    }

    const p1Pct = Math.max(0, Math.min(100, (snap.p1Health / snap.p1MaxHealth) * 100));
    const p2Pct = Math.max(0, Math.min(100, (snap.p2Health / snap.p2MaxHealth) * 100));

    this.p1HpFill.style.width = `${p1Pct}%`;
    this.p1HpTrail.style.width = `${p1Pct}%`;
    this.p2HpFill.style.width = `${p2Pct}%`;
    this.p2HpTrail.style.width = `${p2Pct}%`;

    const p1DispPct = p1Pct > 0 ? Math.max(1, Math.round(p1Pct)) : 0;
    const p2DispPct = p2Pct > 0 ? Math.max(1, Math.round(p2Pct)) : 0;
    const p1PctStr = `${p1DispPct}%`;
    const p2PctStr = `${p2DispPct}%`;
    if (this.lastP1HpPctText !== p1PctStr) {
      this.p1HpPctEl.textContent = p1PctStr;
      this.lastP1HpPctText = p1PctStr;
    }
    if (this.lastP2HpPctText !== p2PctStr) {
      this.p2HpPctEl.textContent = p2PctStr;
      this.lastP2HpPctText = p2PctStr;
    }

    this.p1SpecFill.style.width = `${Math.round(snap.p1Special)}%`;
    this.p2SpecFill.style.width = `${Math.round(snap.p2Special)}%`;

    const p1Ready = snap.p1Special >= 100;
    const p2Ready = snap.p2Special >= 100;
    const p1SpecKey = formatKeyCode(settings.keyBindings.p1Special);
    const p2SpecKey = formatKeyCode(settings.keyBindings.p2Special);
    const p1MainKey = formatKeyCode(settings.keyBindings.p1MainMove);
    const p2MainKey = formatKeyCode(settings.keyBindings.p2MainMove);

    this.p1SpecTag.textContent = p1Ready
      ? `MEGA [${p1SpecKey}]`
      : `MEGA ${Math.round(snap.p1Special)}%`;
    this.p2SpecTag.textContent = p2Ready
      ? snap.mode === 'PVP'
        ? `MEGA [${p2SpecKey}]`
        : 'MEGA READY'
      : `MEGA ${Math.round(snap.p2Special)}%`;
    this.p1SpecFill.classList.toggle('spec-ready', p1Ready);
    this.p2SpecFill.classList.toggle('spec-ready', p2Ready);

    const p1MainPct = Math.round(snap.p1MainReadyPct);
    const p2MainPct = Math.round(snap.p2MainReadyPct);
    this.p1MainFill.style.width = `${p1MainPct}%`;
    this.p2MainFill.style.width = `${p2MainPct}%`;
    this.p1MainFill.classList.toggle('main-ready', p1MainPct >= 100);
    this.p2MainFill.classList.toggle('main-ready', p2MainPct >= 100);
    this.p1MainTag.textContent =
      p1MainPct >= 100 ? `MAIN [${p1MainKey}]` : `MAIN ${p1MainPct}%`;
    this.p2MainTag.textContent =
      p2MainPct >= 100
        ? snap.mode === 'PVP'
          ? `MAIN [${p2MainKey}]`
          : 'MAIN READY'
        : `MAIN ${p2MainPct}%`;

    this.timerEl.textContent = snap.mode === 'TRAINING' ? '∞' : String(snap.timer);
    this.roundTextEl.textContent =
      snap.mode === 'TRAINING'
        ? 'TRAINING'
        : `RD ${snap.roundNumber} · BO3`;

    if (this.lastP1Rounds !== snap.p1Rounds) {
      this.p1RoundsEl.innerHTML = [0, 1]
        .map((i) => `<span class="round-orb ${i < snap.p1Rounds ? 'won' : ''}"></span>`)
        .join('');
      this.lastP1Rounds = snap.p1Rounds;
    }
    if (this.lastP2Rounds !== snap.p2Rounds) {
      this.p2RoundsEl.innerHTML = [0, 1]
        .map((i) => `<span class="round-orb ${i < snap.p2Rounds ? 'won' : ''}"></span>`)
        .join('');
      this.lastP2Rounds = snap.p2Rounds;
    }

    if (snap.p1Combo >= 2) {
      this.p1ComboEl.textContent = `${snap.p1Combo} HIT COMBO!`;
      this.p1ComboEl.classList.remove('hidden');
    } else {
      this.p1ComboEl.classList.add('hidden');
    }

    if (snap.p2Combo >= 2) {
      this.p2ComboEl.textContent = `${snap.p2Combo} HIT COMBO!`;
      this.p2ComboEl.classList.remove('hidden');
    } else {
      this.p2ComboEl.classList.add('hidden');
    }

    if (snap.specialBannerText) {
      this.specialBannerEl.textContent = snap.specialBannerText;
      this.specialBannerEl.style.borderColor = snap.specialBannerColor;
      this.specialBannerEl.classList.remove('hidden');
    } else {
      this.specialBannerEl.classList.add('hidden');
    }

    if (snap.roundBannerText && screen !== 'MATCH_RESULT') {
      this.roundBannerEl.textContent = snap.roundBannerText;
      this.roundBannerEl.classList.remove('hidden');
    } else {
      this.roundBannerEl.classList.add('hidden');
    }

    const isTraining = snap.mode === 'TRAINING';
    this.trainingStripEl.classList.toggle('hidden', !isTraining);
    if (isTraining) {
      this.trainingStatsEl.textContent = `LAST HIT: ${snap.lastHitDamage} DMG · COMBO DMG: ${snap.lastComboDamage} · MAX COMBO: ${snap.maxCombo}`;
      if (this.lastTrainingDummyMode !== snap.trainingDummyMode) {
        this.hudLayer.querySelectorAll('.tr-btn[data-dummy]').forEach((b) => {
          b.classList.toggle(
            'active',
            (b as HTMLElement).dataset.dummy === snap.trainingDummyMode,
          );
        });
        this.lastTrainingDummyMode = snap.trainingDummyMode;
      }
    }
  }

  private updateSubtitle(sub: ActiveSubtitle | null): void {
    const enabled = this.game.settingsManager.get().subtitlesEnabled;
    // Always show subtitles during Character Selection / Debugger Voice Previews even if in-match subtitles are toggled off
    if (!sub || (!enabled && !sub.isPreview)) {
      this.subtitleBox.classList.add('hidden');
      this.subtitleBox.classList.remove('sub-interactive');
      return;
    }

    const voiceLabel =
      sub.voiceSource === 'pregenerated-mp3'
        ? `HINDI · ${sub.voiceName.toUpperCase()}`
        : 'HINDI SUBTITLE';

    const speakerName =
      sub.speaker === 'BEAST_BULL'
        ? 'RAGING BULL'
        : FIGHTER_MAP[sub.speaker]?.displayName ?? sub.speaker;
    this.subtitleBox.style.borderLeftColor = sub.accentHex;
    this.subtitleBox.classList.toggle('sub-interactive', Boolean(sub.isPreview));
    this.subtitleBox.innerHTML = `
      <div class="sub-header">
        <div class="sub-speaker-wrap">
          <span class="sub-speaker" style="color:${sub.accentHex}">${escapeHtml(speakerName)}</span>
          <span class="sub-badge">${escapeHtml(voiceLabel)}</span>
        </div>
        ${
          sub.isPreview
            ? '<button type="button" class="sub-stop-btn" id="sub-stop-btn">■ STOP</button>'
            : ''
        }
      </div>
      ${
        sub.hindi
          ? `<div class="sub-hindi-primary">“${escapeHtml(sub.hindi)}”</div>
             <div class="sub-roman-secondary">${escapeHtml(sub.text)}</div>`
          : `<div class="sub-text">“${escapeHtml(sub.text)}”</div>`
      }
    `;

    this.subtitleBox
      .querySelector('#sub-stop-btn')
      ?.addEventListener('click', () => {
        this.game.stopVoicePreview();
      });

    this.subtitleBox.classList.remove('hidden');
  }

  /**
   * Updates all voice preview Play/Stop button visuals in place without rebuilding DOM.
   */
  private syncVoicePreviewButtons(): void {
    const screen = this.game.getScreenState();
    if (screen !== 'CHARACTER_SELECT' && screen !== 'DIALOGUE_DEBUG') return;

    const dm = this.game.dialogueManager;
    this.menuLayer
      .querySelectorAll<HTMLButtonElement>('[data-voice-preview]')
      .forEach((btn) => {
        const fid = btn.dataset.voicePreview as FighterId;
        const speaking = dm.isPreviewPlaying(fid);
        btn.classList.toggle('is-speaking', speaking);
        if (btn.classList.contains('fc-voice-btn')) {
          btn.textContent = speaking ? '■ Stop' : '▶ Voice';
        } else {
          btn.textContent = speaking ? '■ Stop Preview' : '▶ Preview Hindi Voice';
        }
      });

    if (screen === 'DIALOGUE_DEBUG') {
      const stopBtn = this.menuLayer.querySelector<HTMLButtonElement>('#dbg-stop-all');
      if (stopBtn) {
        stopBtn.disabled = !dm.isCurrentlyPlaying();
      }
    }
  }

  /**
   * Hydrates genuine 3D rendered portrait & arena <img>s smoothly in-place as PreviewRenderer completes.
   */
  private hydratePreviewImages(): void {
    this.menuLayer
      .querySelectorAll<HTMLImageElement>('img[data-fighter-portrait]')
      .forEach((img) => {
        const fid = img.dataset.fighterPortrait as FighterId;
        const url = this.game.previewRenderer.getFighterPortrait(fid);
        if (url && img.src !== url) {
          img.src = url;
          img.classList.add('loaded');
        }
      });

    this.menuLayer
      .querySelectorAll<HTMLImageElement>('img[data-arena-preview]')
      .forEach((img) => {
        const aid = img.dataset.arenaPreview as ArenaId;
        const url = this.game.previewRenderer.getArenaPreview(aid);
        if (url && img.src !== url) {
          img.src = url;
          img.classList.add('loaded');
        }
      });
  }

  private renderScreen(state: GameScreenState): void {
    this.rebindingKey = null;
    this.game.inputManager.cancelKeyCapture();
    this.genieKeyListenerActive = state === 'GENIE_WORLD';

    if (state !== 'GENIE_WORLD' && this.genieStatus.state === 'live') {
      void this.game.genieModule.stopWorld();
    }

    if (state === 'ACTIVE_MATCH' || state === 'ROUND_RESULT') {
      this.menuLayer.innerHTML = '';
      this.menuLayer.classList.add('hidden');
      return;
    }

    this.menuLayer.classList.remove('hidden');

    switch (state) {
      case 'MAIN_MENU':
        this.renderMainMenu();
        break;
      case 'CHARACTER_SELECT':
        this.renderCharacterSelect();
        break;
      case 'ARENA_SELECT':
        this.renderArenaSelect();
        break;
      case 'GAME_MODES':
        this.renderGameModes();
        break;
      case 'TOURNAMENT_BRACKET':
        this.renderTournamentBracket();
        break;
      case 'PAUSED':
        this.renderPauseModal();
        break;
      case 'MATCH_RESULT':
        this.renderMatchResultModal();
        break;
      case 'HOW_TO_PLAY':
        this.renderHowToPlay();
        break;
      case 'SETTINGS':
        this.renderSettings();
        break;
      case 'CREDITS':
        this.renderCredits();
        break;
      case 'GENIE_WORLD':
        this.renderGenieWorldModal();
        break;
      case 'DIALOGUE_DEBUG':
        this.renderDialogueDebugger();
        break;
      default:
        this.menuLayer.innerHTML = '';
    }
  }

  // ==================== MAIN MENU ====================
  private renderMainMenu(): void {
    const p1 = FIGHTER_MAP[this.game.getSelectedP1()];
    const p2 = FIGHTER_MAP[this.game.getSelectedP2()];
    const arena = ARENA_MAP[this.game.getSelectedArena()];
    const settings = this.game.settingsManager.get();
    const kb = settings.keyBindings;

    this.menuLayer.innerHTML = `
      <div class="main-menu-shell screen-enter">
        <div class="menu-top-lockup">
          <svg class="clash-logo-svg" viewBox="0 0 640 112" aria-label="CLASH ARENA">
            <defs>
              <linearGradient id="clashGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#fde047"/>
                <stop offset="50%" stop-color="#f97316"/>
                <stop offset="100%" stop-color="#ef4444"/>
              </linearGradient>
            </defs>
            <polygon points="14,96 34,14 626,14 606,96" fill="#0d111d" fill-opacity="0.88" stroke="url(#clashGrad)" stroke-width="4"/>
            <text x="320" y="68" text-anchor="middle" fill="url(#clashGrad)" font-size="56" font-weight="900" letter-spacing="6" font-family="Impact, 'Arial Black', sans-serif">CLASH ARENA</text>
            <text x="320" y="90" text-anchor="middle" fill="#cbd5e1" font-size="13" font-weight="700" letter-spacing="5">3D HINDI COMEDY ARCADE FIGHTER</text>
          </svg>
          <div class="menu-matchup-strip">
            <span style="color:${p1.accentHex}">${p1.displayName}</span>
            <span class="vs-sep">VS</span>
            <span style="color:${this.game.getGameMode() === 'BEAST_TRIAL' ? '#ef4444' : p2.accentHex}">${this.game.getGameMode() === 'BEAST_TRIAL' ? 'RAGING BULL' : p2.displayName}</span>
            <span class="arena-sep">·</span>
            <span>${arena.name}</span>
          </div>
        </div>

        <div class="menu-bottom-panel">
          <div class="menu-primary-row">
            <button type="button" class="btn-arcade btn-play-hero" id="mm-play">PLAY FIGHT</button>
            <button type="button" class="btn-arcade" id="mm-chars">CHARACTERS (${FIGHTERS.length})</button>
            <button type="button" class="btn-arcade" id="mm-arenas">ARENAS (${ARENAS.length})</button>
            <button type="button" class="btn-arcade" id="mm-modes">GAME MODES</button>
          </div>
          <div class="menu-secondary-row">
            <button type="button" class="btn-ghost" id="mm-howto">How to Play</button>
            <button type="button" class="btn-ghost" id="mm-settings">Settings</button>
            <button type="button" class="btn-ghost" id="mm-credits">Credits</button>
            ${
              settings.developerMode
                ? '<button type="button" class="btn-dev" id="mm-dev-dlg">Dev: Dialogue Debugger</button>'
                : ''
            }
            <button type="button" class="btn-module" id="mm-genie">Genie 4 Worlds (Optional)</button>
            <button type="button" class="btn-module ${this.xrStatus.webXRAvailable ? 'xr-ready' : ''}" id="mm-xr">
              ${this.xrStatus.webXRAvailable ? 'Enter WebXR Arena' : 'XR Mode (Browser Check)'}
            </button>
          </div>
          <div class="control-hint-flat">
            Move: WASD / Arrows · ${formatKeyCode(kb.p1Punch)} Punch · ${formatKeyCode(kb.p1Kick)} Kick · ${formatKeyCode(kb.p1MainMove)} Main Move · ${formatKeyCode(kb.p1Block)} Block · ${formatKeyCode(kb.p1Special)} Mega Move · Esc Pause
          </div>
        </div>
      </div>
    `;

    this.menuLayer.querySelector('#mm-play')!.addEventListener('click', () => {
      this.game.startMatch();
    });
    this.menuLayer.querySelector('#mm-chars')!.addEventListener('click', () => {
      this.game.setScreen('CHARACTER_SELECT');
    });
    this.menuLayer.querySelector('#mm-arenas')!.addEventListener('click', () => {
      this.game.setScreen('ARENA_SELECT');
    });
    this.menuLayer.querySelector('#mm-modes')!.addEventListener('click', () => {
      this.game.setScreen('GAME_MODES');
    });
    this.menuLayer.querySelector('#mm-howto')!.addEventListener('click', () => {
      this.tutorialIndex = 0;
      this.game.setScreen('HOW_TO_PLAY');
    });
    this.menuLayer.querySelector('#mm-settings')!.addEventListener('click', () => {
      this.game.setScreen('SETTINGS');
    });
    this.menuLayer.querySelector('#mm-credits')!.addEventListener('click', () => {
      this.game.setScreen('CREDITS');
    });
    this.menuLayer.querySelector('#mm-dev-dlg')?.addEventListener('click', () => {
      this.game.setScreen('DIALOGUE_DEBUG');
    });
    this.menuLayer.querySelector('#mm-genie')!.addEventListener('click', () => {
      this.game.setScreen('GENIE_WORLD');
    });
    this.menuLayer.querySelector('#mm-xr')!.addEventListener('click', async () => {
      const res = await this.game.xrModule.enterXR();
      if (!res.ok) {
        this.showToast(res.error || this.xrStatus.message);
      }
    });
  }

  // ==================== CHARACTER SELECTION (ALL 9 FIGHTERS + REAL 3D PORTRAITS) ====================
  private renderCharacterSelect(): void {
    const p1Id = this.game.getSelectedP1();
    const p2Id = this.game.getSelectedP2();
    const activeId = this.charSelectSlot === 1 ? p1Id : p2Id;
    const f = FIGHTER_MAP[activeId];
    const dm = this.game.dialogueManager;
    const kb = this.game.settingsManager.get().keyBindings;
    const activePortrait = this.game.previewRenderer.getFighterPortrait(activeId);
    const activeSpeaking = dm.isPreviewPlaying(activeId);
    const voiceTag =
      f.voice.gender === 'female' ? '♀ Female Hindi Voice' : '♂ Male Hindi Voice';
    const mainKey =
      this.charSelectSlot === 1
        ? formatKeyCode(kb.p1MainMove)
        : formatKeyCode(kb.p2MainMove);
    const megaKey =
      this.charSelectSlot === 1
        ? formatKeyCode(kb.p1Special)
        : formatKeyCode(kb.p2Special);

    const cardsHtml = FIGHTERS.map((c) => {
      const isP1 = c.id === p1Id;
      const isP2 = c.id === p2Id;
      const isSel = c.id === activeId;
      const dmgPct = Math.round(c.specialDamageRatio * 100);
      const portraitUrl = this.game.previewRenderer.getFighterPortrait(c.id);
      const isSpeaking = dm.isPreviewPlaying(c.id);
      const genderClass = c.gender === 'female' ? 'female' : 'male';
      const genderLabel = c.gender === 'female' ? '♀ FEMALE' : '♂ MALE';
      return `
        <div class="fighter-card ${isSel ? 'selected' : ''}" data-fid="${c.id}" style="--accent:${c.accentHex}">
          <div class="fc-portrait-frame" style="background:radial-gradient(circle at 50% 35%, ${c.accentHex}38, #0b1120 82%)">
            <img
              class="fc-portrait-img ${portraitUrl ? 'loaded' : ''}"
              data-fighter-portrait="${c.id}"
              src="${portraitUrl ?? ''}"
              alt="${c.displayName} 3D face portrait"
              referrerpolicy="no-referrer"
            />
            <div class="fc-badges">
              ${isP1 ? '<span class="slot-tag p1">P1</span>' : ''}
              ${isP2 ? '<span class="slot-tag p2">P2</span>' : ''}
            </div>
            <div class="fc-gender-tag ${genderClass}">${genderLabel}</div>
            <div class="fc-sp-pill">MEGA ${dmgPct}%</div>
          </div>
          <div class="fc-body">
            <div class="fc-name">${c.displayName}</div>
            <div class="fc-role">${c.title}</div>
            <div class="fc-main-move" title="Main Move: ${escapeHtml(c.mainMove.name)}">★ ${escapeHtml(c.mainMove.name)}</div>
            <div class="fc-actions">
              <button type="button" class="fc-select-btn ${isSel ? 'active' : ''}" data-select-fid="${c.id}">
                ${isSel ? 'Selected' : 'Select'}
              </button>
              <button type="button" class="fc-voice-btn ${isSpeaking ? 'is-speaking' : ''}" data-voice-preview="${c.id}" title="Preview ${c.displayName} Hindi Voice">
                ${isSpeaking ? '■ Stop' : '▶ Voice'}
              </button>
            </div>
          </div>
        </div>
      `;
    }).join('');

    this.menuLayer.innerHTML = `
      <div class="screen-dock-layout screen-enter">
        <div class="screen-top-bar">
          <button type="button" class="btn-back" id="cs-back">← MENU</button>
          <div class="screen-heading">CHARACTER SELECTION — ALL ${FIGHTERS.length} FIGHTERS</div>
          <div class="slot-switcher">
            <button type="button" class="slot-btn ${this.charSelectSlot === 1 ? 'active' : ''}" id="cs-slot1">P1: ${FIGHTER_MAP[p1Id].displayName}</button>
            <button type="button" class="slot-btn ${this.charSelectSlot === 2 ? 'active' : ''}" id="cs-slot2">P2: ${FIGHTER_MAP[p2Id].displayName}</button>
          </div>
        </div>

        <div class="char-select-footer">
          <div class="fighter-inspector" style="border-left-color:${f.accentHex}">
            <div class="fi-portrait-large" style="border-color:${f.accentHex};background:radial-gradient(circle at 50% 35%, ${f.accentHex}42, #0b1120 84%)">
              <img
                class="fi-portrait-img ${activePortrait ? 'loaded' : ''}"
                data-fighter-portrait="${f.id}"
                src="${activePortrait ?? ''}"
                alt="${f.displayName} 3D face portrait"
                referrerpolicy="no-referrer"
              />
            </div>
            <div class="fi-content">
              <div class="fi-head">
                <div>
                  <div class="fi-title-row">
                    <h2 style="color:${f.accentHex}">${f.displayName}</h2>
                    <span class="fi-voice-pill ${f.gender === 'female' ? 'female' : 'male'}">${voiceTag}</span>
                  </div>
                  <div class="fi-sub">${f.role} · ${f.style}</div>
                </div>
                <button
                  type="button"
                  class="btn-voice-preview ${activeSpeaking ? 'is-speaking' : ''}"
                  id="cs-voice"
                  data-voice-preview="${f.id}"
                >
                  ${activeSpeaking ? '■ Stop Preview' : '▶ Preview Hindi Voice'}
                </button>
              </div>
              <div class="fi-moves-grid">
                <div class="fi-main-box">
                  <div class="fi-move-row">
                    <strong>MAIN [${mainKey}]: ${escapeHtml(f.mainMove.name)}</strong>
                    <span class="main-cd-chip">CD ${f.mainMove.cooldown}s</span>
                  </div>
                  <div class="fi-move-desc">${escapeHtml(f.mainMove.subtitle)}</div>
                </div>
                <div class="fi-mega-box">
                  <div class="fi-move-row">
                    <strong>MEGA [${megaKey}]: ${escapeHtml(f.megaMove.name)}</strong>
                    <span class="sp-dmg-chip">${Math.round(f.specialDamageRatio * 100)}% MAX HP</span>
                  </div>
                  <div class="fi-move-desc">${escapeHtml(f.megaMove.subtitle)}</div>
                </div>
              </div>
              <div class="fi-hindi-intro">${escapeHtml(f.hindiIntro)}</div>
              <div class="fi-quote">
                <div class="fi-quote-hindi">“${escapeHtml(f.signatureDialogue.hindi)}”</div>
                <div class="fi-quote-roman">${escapeHtml(f.signatureDialogue.text)}</div>
              </div>
            </div>
          </div>

          <div class="fighter-grid">${cardsHtml}</div>

          <div class="screen-cta-row cs-cta-split">
            <div class="cs-controls-strip">
              P1: WASD Move · ${formatKeyCode(kb.p1Punch)} Punch · ${formatKeyCode(kb.p1Kick)} Kick · ${formatKeyCode(kb.p1MainMove)} Main · ${formatKeyCode(kb.p1Block)} Block · ${formatKeyCode(kb.p1Special)} Mega
            </div>
            <div class="cs-cta-btns">
              <button type="button" class="btn-ghost" id="cs-arenas">Choose Arena →</button>
              <button type="button" class="btn-arcade btn-play-hero" id="cs-fight">CONFIRM & FIGHT</button>
            </div>
          </div>
        </div>
      </div>
    `;

    this.menuLayer
      .querySelector('#cs-back')!
      .addEventListener('click', () => this.game.setScreen('MAIN_MENU'));
    this.menuLayer.querySelector('#cs-slot1')!.addEventListener('click', () => {
      this.charSelectSlot = 1;
      this.renderCharacterSelect();
    });
    this.menuLayer.querySelector('#cs-slot2')!.addEventListener('click', () => {
      this.charSelectSlot = 2;
      this.renderCharacterSelect();
    });

    // Main inspector voice preview Play/Stop toggle
    this.menuLayer.querySelector('#cs-voice')!.addEventListener('click', () => {
      if (this.game.dialogueManager.isPreviewPlaying(activeId)) {
        this.game.stopVoicePreview();
      } else {
        this.game.previewVoice(activeId);
      }
      this.syncVoicePreviewButtons();
    });

    // Clicking a fighter card or its Select button selects that fighter for the active slot
    this.menuLayer.querySelectorAll<HTMLElement>('.fighter-card').forEach((card) => {
      card.addEventListener('click', (e) => {
        const target = e.target as HTMLElement;
        if (target.closest('[data-voice-preview]')) return;
        const fid = card.dataset.fid as FighterId;
        this.game.selectFighter(this.charSelectSlot, fid);
        this.renderCharacterSelect();
      });
    });

    // Individual fighter card Voice Preview Play/Stop button
    this.menuLayer
      .querySelectorAll<HTMLButtonElement>('.fc-voice-btn[data-voice-preview]')
      .forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const fid = btn.dataset.voicePreview as FighterId;
          if (this.game.dialogueManager.isPreviewPlaying(fid)) {
            this.game.stopVoicePreview();
          } else {
            this.game.previewVoice(fid);
          }
          this.syncVoicePreviewButtons();
        });
      });

    this.menuLayer
      .querySelector('#cs-arenas')!
      .addEventListener('click', () => this.game.setScreen('ARENA_SELECT'));
    this.menuLayer
      .querySelector('#cs-fight')!
      .addEventListener('click', () => this.game.startMatch());
  }

  // ==================== ARENA SELECTION (ALL 4 ARENAS + REAL 3D SCREENSHOTS) ====================
  private renderArenaSelect(): void {
    const activeArenaId = this.game.getSelectedArena();
    const activeArena = ARENA_MAP[activeArenaId];
    const heroImg = this.game.previewRenderer.getArenaPreview(activeArenaId);

    const cardsHtml = ARENAS.map((a) => {
      const sel = a.id === activeArenaId;
      const previewUrl = this.game.previewRenderer.getArenaPreview(a.id);
      return `
        <button type="button" class="arena-card ${sel ? 'selected' : ''}" data-aid="${a.id}" style="--accent:${a.accentHex}">
          <div class="arena-thumb-wrap" style="background:linear-gradient(135deg, ${a.skyTop}, ${a.skyBottom})">
            <img
              class="arena-thumb-img ${previewUrl ? 'loaded' : ''}"
              data-arena-preview="${a.id}"
              src="${previewUrl ?? ''}"
              alt="${a.name} 3D arena preview"
              referrerpolicy="no-referrer"
            />
            ${sel ? '<span class="arena-active-tag">SELECTED</span>' : ''}
          </div>
          <div class="arena-info">
            <div class="arena-title">${a.name}</div>
            <div class="arena-sub">${a.subtitle}</div>
            <p class="arena-desc">${a.description}</p>
          </div>
        </button>
      `;
    }).join('');

    this.menuLayer.innerHTML = `
      <div class="screen-dock-layout screen-enter">
        <div class="screen-top-bar">
          <button type="button" class="btn-back" id="as-back">← MENU</button>
          <div class="screen-heading">ARENA SELECTION — ${ARENAS.length} AUTHENTIC 3D STAGES</div>
          <button type="button" class="btn-arcade btn-play-hero" id="as-fight">START MATCH</button>
        </div>

        <div class="arena-footer-panel">
          <div class="arena-hero-preview" style="border-left-color:${activeArena.accentHex}">
            <div class="arena-hero-img-wrap" style="background:linear-gradient(135deg, ${activeArena.skyTop}, ${activeArena.skyBottom})">
              <img
                class="arena-hero-img ${heroImg ? 'loaded' : ''}"
                data-arena-preview="${activeArena.id}"
                src="${heroImg ?? ''}"
                alt="${activeArena.name} preview"
                referrerpolicy="no-referrer"
              />
            </div>
            <div class="arena-hero-info">
              <div class="arena-hero-eyebrow">SELECTED STAGE · LIVE AMBIENT AUDIO ACTIVE</div>
              <h2 style="color:${activeArena.accentHex}">${activeArena.name}</h2>
              <div class="arena-hero-sub">${activeArena.subtitle}</div>
              <p class="arena-hero-desc">${activeArena.description}</p>
              <div class="arena-hero-cta">
                <button type="button" class="btn-ghost" id="as-chars">← Change Fighters</button>
                <button type="button" class="btn-arcade btn-play-hero" id="as-fight-hero">FIGHT IN THIS ARENA</button>
              </div>
            </div>
          </div>

          <div class="arena-grid">${cardsHtml}</div>
        </div>
      </div>
    `;

    this.menuLayer
      .querySelector('#as-back')!
      .addEventListener('click', () => this.game.setScreen('MAIN_MENU'));
    this.menuLayer
      .querySelector('#as-chars')!
      .addEventListener('click', () => this.game.setScreen('CHARACTER_SELECT'));
    this.menuLayer
      .querySelector('#as-fight')!
      .addEventListener('click', () => this.game.startMatch());
    this.menuLayer
      .querySelector('#as-fight-hero')!
      .addEventListener('click', () => this.game.startMatch());
    this.menuLayer.querySelectorAll('.arena-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const aid = (btn as HTMLElement).dataset.aid as ArenaId;
        this.game.selectArena(aid);
        this.renderArenaSelect();
      });
    });
  }

  // ==================== GAME MODES ====================
  private renderGameModes(): void {
    const curMode = this.game.getGameMode();
    const diff = this.game.settingsManager.get().aiDifficulty;

    const modes: { id: GameMode; name: string; desc: string; tag: string }[] = [
      {
        id: 'PVC',
        name: 'PLAYER VS COMPUTER',
        tag: 'SINGLE PLAYER',
        desc: 'Battle a smart, fair AI opponent with selectable Easy, Medium, and Hard difficulty across Best-of-3 rounds. Both WASD and Arrow keys work!',
      },
      {
        id: 'PVP',
        name: 'PLAYER VS PLAYER',
        tag: 'LOCAL SAME-DEVICE',
        desc: 'Two players on one device: P1 uses WASD + J/K/H/L/I, P2 uses Arrow Keys + 1/2/5/3/4 (plus split mobile layout on wide tablets).',
      },
      {
        id: 'TOURNAMENT',
        name: '8-FIGHTER TOURNAMENT',
        tag: 'ELIMINATION BRACKET',
        desc: 'All eight fighters enter a single-elimination championship bracket (Quarterfinals → Semifinals → Grand Final).',
      },
      {
        id: 'BEAST_TRIAL',
        name: 'BEAST TRIAL (VS BULL)',
        tag: 'ANIMAL BOSS BOUT',
        desc: 'Face the muscular Raging Bull in any of the 5 arenas! Read its hoof-scrape horn charge telegraphs and survive Stampede Fury.',
      },
      {
        id: 'TRAINING',
        name: 'TRAINING DOJO',
        tag: 'PRACTICE & COMBOS',
        desc: 'Practice movement, punches, kicks, Main Moves, throws (Block+Punch), dashes, combos, and Mega Moves with live damage readouts.',
      },
    ];

    this.menuLayer.innerHTML = `
      <div class="modal-center-wrap screen-enter">
        <div class="modal-card modal-wide">
          <div class="modal-head">
            <h2>SELECT GAME MODE</h2>
            <button type="button" class="btn-back" id="gm-back">← MENU</button>
          </div>

          <div class="mode-grid">
            ${modes
              .map(
                (m) => `
              <button type="button" class="mode-card ${curMode === m.id ? 'selected' : ''}" data-mode="${m.id}">
                <span class="mode-tag">${m.tag}</span>
                <h3>${m.name}</h3>
                <p>${m.desc}</p>
              </button>
            `,
              )
              .join('')}
          </div>

          <div class="diff-bar">
            <span>AI Difficulty (PVC & Tournament):</span>
            <div class="seg-group">
              ${(['easy', 'medium', 'hard'] as const)
                .map(
                  (d) =>
                    `<button type="button" class="seg-btn ${diff === d ? 'active' : ''}" data-diff="${d}">${d.toUpperCase()}</button>`,
                )
                .join('')}
            </div>
          </div>

          <div class="modal-actions">
            <button type="button" class="btn-ghost" id="gm-chars">Pick Fighters</button>
            <button type="button" class="btn-arcade btn-play-hero" id="gm-launch">
              ${curMode === 'TOURNAMENT' ? 'START 8-FIGHTER TOURNAMENT' : curMode === 'BEAST_TRIAL' ? 'FIGHT RAGING BULL' : 'LAUNCH MATCH'}
            </button>
          </div>
        </div>
      </div>
    `;

    this.menuLayer
      .querySelector('#gm-back')!
      .addEventListener('click', () => this.game.setScreen('MAIN_MENU'));
    this.menuLayer
      .querySelector('#gm-chars')!
      .addEventListener('click', () => this.game.setScreen('CHARACTER_SELECT'));
    this.menuLayer.querySelectorAll('.mode-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const m = (btn as HTMLElement).dataset.mode as GameMode;
        this.game.setGameMode(m);
        this.renderGameModes();
      });
    });
    this.menuLayer.querySelectorAll('.seg-btn[data-diff]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const d = (btn as HTMLElement).dataset.diff as 'easy' | 'medium' | 'hard';
        this.game.settingsManager.update({ aiDifficulty: d });
        this.renderGameModes();
      });
    });
    this.menuLayer.querySelector('#gm-launch')!.addEventListener('click', () => {
      if (this.game.getGameMode() === 'TOURNAMENT') {
        this.game.startTournament();
      } else {
        this.game.startMatch();
      }
    });
  }

  // ==================== TOURNAMENT BRACKET ====================
  private renderTournamentBracket(): void {
    const tm = this.game.tournamentManager;
    const matches = tm.getMatches();
    const player = tm.getPlayerFighter();
    const champ = tm.getChampion();
    const nextOpp = tm.getNextOpponent();
    const eliminated = tm.isEliminated();

    const nameOf = (id: FighterId | null) => (id ? FIGHTER_MAP[id]?.displayName ?? id : 'TBD');
    const renderNode = (id: string) => {
      const m = matches.find((x) => x.id === id)!;
      const a = m.fighterA ?? 'TBD';
      const b = m.fighterB ?? 'TBD';
      return `
        <div class="br-match ${m.isPlayerMatch ? 'player-match' : ''}">
          <div class="br-slot ${m.winner === a ? 'winner' : ''} ${a === player ? 'is-you' : ''}">${nameOf(m.fighterA)}</div>
          <div class="br-slot ${m.winner === b ? 'winner' : ''} ${b === player ? 'is-you' : ''}">${nameOf(m.fighterB)}</div>
        </div>
      `;
    };

    this.menuLayer.innerHTML = `
      <div class="modal-center-wrap screen-enter">
        <div class="modal-card modal-wide">
          <div class="modal-head">
            <h2>8-FIGHTER CHAMPIONSHIP BRACKET</h2>
            <button type="button" class="btn-back" id="tb-back">← MENU</button>
          </div>

          ${
            champ
              ? `<div class="champ-banner">🏆 TOURNAMENT CHAMPION: <strong>${nameOf(champ)}</strong> ${champ === player ? '— YOU WON THE CROWN!' : '(Eliminated — Try Again!)'}</div>`
              : `<div class="next-opp-banner">YOUR FIGHTER: <strong>${nameOf(player)}</strong> · NEXT OPPONENT: <strong>${nameOf(nextOpp)}</strong></div>`
          }

          <div class="bracket-grid">
            <div class="br-col">
              <div class="br-col-title">QUARTERFINALS</div>
              ${renderNode('QF1')}
              ${renderNode('QF2')}
              ${renderNode('QF3')}
              ${renderNode('QF4')}
            </div>
            <div class="br-col">
              <div class="br-col-title">SEMIFINALS</div>
              ${renderNode('SF1')}
              ${renderNode('SF2')}
            </div>
            <div class="br-col">
              <div class="br-col-title">GRAND FINAL</div>
              ${renderNode('FINAL')}
            </div>
          </div>

          <div class="modal-actions">
            <button type="button" class="btn-ghost" id="tb-restart">New Bracket</button>
            ${
              !champ && !eliminated && nextOpp
                ? `<button type="button" class="btn-arcade btn-play-hero" id="tb-fight">FIGHT ${nameOf(nextOpp)}</button>`
                : ''
            }
          </div>
        </div>
      </div>
    `;

    this.menuLayer
      .querySelector('#tb-back')!
      .addEventListener('click', () => this.game.setScreen('MAIN_MENU'));
    this.menuLayer.querySelector('#tb-restart')!.addEventListener('click', () => {
      this.game.startTournament();
    });
    this.menuLayer.querySelector('#tb-fight')?.addEventListener('click', () => {
      this.game.startNextTournamentMatch();
    });
  }

  // ==================== PAUSE MODAL ====================
  private renderPauseModal(): void {
    this.menuLayer.innerHTML = `
      <div class="modal-center-wrap screen-enter">
        <div class="modal-card modal-compact">
          <h2>MATCH PAUSED</h2>
          <div class="modal-stack-btns">
            <button type="button" class="btn-arcade btn-play-hero" id="pm-resume">RESUME FIGHT</button>
            <button type="button" class="btn-arcade" id="pm-restart">RESTART MATCH</button>
            <button type="button" class="btn-ghost" id="pm-settings">Settings</button>
            <button type="button" class="btn-ghost" id="pm-chars">Character Select</button>
            <button type="button" class="btn-ghost" id="pm-menu">Main Menu</button>
          </div>
        </div>
      </div>
    `;

    this.menuLayer
      .querySelector('#pm-resume')!
      .addEventListener('click', () => this.game.resumeMatch());
    this.menuLayer
      .querySelector('#pm-restart')!
      .addEventListener('click', () => this.game.startMatch());
    this.menuLayer
      .querySelector('#pm-settings')!
      .addEventListener('click', () => this.game.setScreen('SETTINGS'));
    this.menuLayer
      .querySelector('#pm-chars')!
      .addEventListener('click', () => this.game.setScreen('CHARACTER_SELECT'));
    this.menuLayer
      .querySelector('#pm-menu')!
      .addEventListener('click', () => this.game.setScreen('MAIN_MENU'));
  }

  // ==================== MATCH RESULT / VICTORY MODAL ====================
  private renderMatchResultModal(): void {
    const snap = this.game.getSnapshot();
    const winnerId = snap.matchWinnerSlot === 1 ? snap.p1Id : snap.p2Id;
    const winnerName =
      winnerId === 'BEAST_BULL'
        ? 'RAGING BULL'
        : FIGHTER_MAP[winnerId].displayName;
    const winnerAccent =
      winnerId === 'BEAST_BULL' ? '#ef4444' : FIGHTER_MAP[winnerId].accentHex;
    const isTournament = snap.mode === 'TOURNAMENT';

    this.menuLayer.innerHTML = `
      <div class="modal-center-wrap modal-bottom-offset screen-enter">
        <div class="modal-card modal-compact victory-card" style="border-top:4px solid ${winnerAccent}">
          <div class="vic-tag">VICTORY</div>
          <h2 style="color:${winnerAccent}">${winnerName} WINS!</h2>
          <p class="vic-sub">Score: ${snap.p1Rounds} – ${snap.p2Rounds} · ${ARENA_MAP[snap.arenaId].name}</p>
          <div class="modal-stack-btns">
            ${
              isTournament
                ? `<button type="button" class="btn-arcade btn-play-hero" id="mr-bracket">VIEW TOURNAMENT BRACKET</button>`
                : `<button type="button" class="btn-arcade btn-play-hero" id="mr-rematch">REMATCH</button>`
            }
            <button type="button" class="btn-ghost" id="mr-chars">Change Fighters</button>
            <button type="button" class="btn-ghost" id="mr-arenas">Change Arena</button>
            <button type="button" class="btn-ghost" id="mr-menu">Main Menu</button>
          </div>
        </div>
      </div>
    `;

    this.menuLayer.querySelector('#mr-bracket')?.addEventListener('click', () => {
      this.game.setScreen('TOURNAMENT_BRACKET');
    });
    this.menuLayer.querySelector('#mr-rematch')?.addEventListener('click', () => {
      this.game.startMatch();
    });
    this.menuLayer
      .querySelector('#mr-chars')!
      .addEventListener('click', () => this.game.setScreen('CHARACTER_SELECT'));
    this.menuLayer
      .querySelector('#mr-arenas')!
      .addEventListener('click', () => this.game.setScreen('ARENA_SELECT'));
    this.menuLayer
      .querySelector('#mr-menu')!
      .addEventListener('click', () => this.game.setScreen('MAIN_MENU'));
  }

  // ==================== INTERACTIVE HOW TO PLAY TUTORIAL ====================
  private renderHowToPlay(): void {
    const step = TUTORIAL_STEPS[this.tutorialIndex];
    const isLast = this.tutorialIndex === TUTORIAL_STEPS.length - 1;

    this.menuLayer.innerHTML = `
      <div class="modal-center-wrap screen-enter">
        <div class="modal-card modal-wide">
          <div class="modal-head">
            <h2>HOW TO PLAY — INTERACTIVE TUTORIAL (${this.tutorialIndex + 1}/${TUTORIAL_STEPS.length})</h2>
            <button type="button" class="btn-back" id="ht-skip">SKIP TUTORIAL</button>
          </div>

          <div class="seg-group" style="margin-bottom:14px">
            <button type="button" class="seg-btn ${this.tutorialPlatform === 'desktop' ? 'active' : ''}" id="ht-desk">Desktop Keyboard</button>
            <button type="button" class="seg-btn ${this.tutorialPlatform === 'mobile' ? 'active' : ''}" id="ht-mob">Mobile Touch</button>
          </div>

          <div class="tut-stage">
            <div class="tut-visual">${step.svgIcon}</div>
            <div class="tut-info">
              <span class="mode-tag">${step.tag}</span>
              <h3>${step.title}</h3>
              <div class="tut-control-pill">${this.tutorialPlatform === 'desktop' ? step.desktopHint : step.mobileHint}</div>
              <p>${step.description}</p>
            </div>
          </div>

          <div class="tut-dots">
            ${TUTORIAL_STEPS.map(
              (_, i) =>
                `<button type="button" class="tut-dot ${i === this.tutorialIndex ? 'active' : ''}" data-idx="${i}"></button>`,
            ).join('')}
          </div>

          <div class="modal-actions">
            <button type="button" class="btn-ghost" id="ht-prev" ${this.tutorialIndex === 0 ? 'disabled' : ''}>← Previous</button>
            <button type="button" class="btn-ghost" id="ht-practice">Try in Training Mode</button>
            <button type="button" class="btn-arcade" id="ht-next">${isLast ? 'DONE — PLAY!' : 'Next Step →'}</button>
          </div>
        </div>
      </div>
    `;

    this.menuLayer
      .querySelector('#ht-skip')!
      .addEventListener('click', () => this.game.setScreen('MAIN_MENU'));
    this.menuLayer.querySelector('#ht-desk')!.addEventListener('click', () => {
      this.tutorialPlatform = 'desktop';
      this.renderHowToPlay();
    });
    this.menuLayer.querySelector('#ht-mob')!.addEventListener('click', () => {
      this.tutorialPlatform = 'mobile';
      this.renderHowToPlay();
    });
    this.menuLayer.querySelector('#ht-prev')!.addEventListener('click', () => {
      if (this.tutorialIndex > 0) {
        this.tutorialIndex--;
        this.renderHowToPlay();
      }
    });
    this.menuLayer.querySelector('#ht-next')!.addEventListener('click', () => {
      if (!isLast) {
        this.tutorialIndex++;
        this.renderHowToPlay();
      } else {
        this.game.startMatch();
      }
    });
    this.menuLayer.querySelector('#ht-practice')!.addEventListener('click', () => {
      this.game.setGameMode('TRAINING');
      this.game.startMatch();
    });
    this.menuLayer.querySelectorAll('.tut-dot').forEach((d) => {
      d.addEventListener('click', () => {
        this.tutorialIndex = Number((d as HTMLElement).dataset.idx);
        this.renderHowToPlay();
      });
    });
  }

  // ==================== SETTINGS & CONTROL REMAPPING ====================
  private renderSettings(): void {
    const s = this.game.settingsManager.get();

    const bindRows: { key: keyof KeyBindings; label: string }[] = [
      { key: 'p1Left', label: 'P1 Move Left' },
      { key: 'p1Right', label: 'P1 Move Right' },
      { key: 'p1Jump', label: 'P1 Jump' },
      { key: 'p1Crouch', label: 'P1 Crouch' },
      { key: 'p1Punch', label: 'P1 Punch' },
      { key: 'p1Kick', label: 'P1 Kick' },
      { key: 'p1MainMove', label: 'P1 Main Move' },
      { key: 'p1Block', label: 'P1 Block' },
      { key: 'p1Special', label: 'P1 Mega Move' },
      { key: 'p2Left', label: 'P2 Move Left' },
      { key: 'p2Right', label: 'P2 Move Right' },
      { key: 'p2Jump', label: 'P2 Jump' },
      { key: 'p2Crouch', label: 'P2 Crouch' },
      { key: 'p2Punch', label: 'P2 Punch' },
      { key: 'p2Kick', label: 'P2 Kick' },
      { key: 'p2MainMove', label: 'P2 Main Move' },
      { key: 'p2Block', label: 'P2 Block' },
      { key: 'p2Special', label: 'P2 Mega Move' },
    ];

    this.menuLayer.innerHTML = `
      <div class="modal-center-wrap screen-enter">
        <div class="modal-card modal-wide settings-scroll">
          <div class="modal-head">
            <h2>SETTINGS & CONTROLS</h2>
            <button type="button" class="btn-back" id="st-back">← BACK</button>
          </div>

          <div class="settings-grid">
            <div class="set-section">
              <h3>Audio & Hindi Voices</h3>
              <label class="slider-row">
                <span id="st-music-lbl">Music Volume (${Math.round(s.musicVolume * 100)}%)</span>
                <input type="range" min="0" max="100" value="${Math.round(s.musicVolume * 100)}" id="st-music"/>
              </label>
              <label class="slider-row">
                <span id="st-sfx-lbl">SFX Volume (${Math.round(s.sfxVolume * 100)}%)</span>
                <input type="range" min="0" max="100" value="${Math.round(s.sfxVolume * 100)}" id="st-sfx"/>
              </label>
              <label class="slider-row">
                <span id="st-dlg-lbl">Dialogue Voice Volume (${Math.round(s.dialogueVolume * 100)}%)</span>
                <input type="range" min="0" max="100" value="${Math.round(s.dialogueVolume * 100)}" id="st-dlg"/>
              </label>
              <label class="toggle-row">
                <input type="checkbox" id="st-subs" ${s.subtitlesEnabled ? 'checked' : ''}/>
                <span>Show Synchronized Hinglish + Hindi Subtitles</span>
              </label>
            </div>

            <div class="set-section">
              <h3>Graphics, Mobile & Developer Tools</h3>
              <div class="set-row">
                <span>Graphics Quality</span>
                <div class="seg-group">
                  ${(['low', 'medium', 'high'] as const)
                    .map(
                      (q) =>
                        `<button type="button" class="seg-btn ${s.graphicsQuality === q ? 'active' : ''}" data-q="${q}">${q.toUpperCase()}</button>`,
                    )
                    .join('')}
                </div>
              </div>
              <div class="set-row">
                <span>Mobile Touch Controls</span>
                <div class="seg-group">
                  ${(['auto', 'on', 'off'] as const)
                    .map(
                      (m) =>
                        `<button type="button" class="seg-btn ${s.mobileControls === m ? 'active' : ''}" data-mob="${m}">${m.toUpperCase()}</button>`,
                    )
                    .join('')}
                </div>
              </div>
              <div class="set-row">
                <span>Touch Button Size</span>
                <div class="seg-group">
                  ${(['small', 'medium', 'large'] as const)
                    .map(
                      (sz) =>
                        `<button type="button" class="seg-btn ${s.controlScale === sz ? 'active' : ''}" data-sz="${sz}">${sz.toUpperCase()}</button>`,
                    )
                    .join('')}
                </div>
              </div>
              <label class="toggle-row" style="margin-bottom:8px">
                <input type="checkbox" id="st-haptics" ${s.hapticsEnabled ? 'checked' : ''}/>
                <span>Vibration Haptics (where supported)</span>
              </label>
              <label class="toggle-row">
                <input type="checkbox" id="st-devmode" ${s.developerMode ? 'checked' : ''}/>
                <span>Developer Mode (Dialogue Voice Debugger)</span>
              </label>
              ${
                s.developerMode
                  ? `<button type="button" class="btn-dev" id="st-open-dbg" style="margin-top:10px;width:100%">Open Dialogue Debugger (All ${FIGHTERS.length} Fighters)</button>`
                  : ''
              }
            </div>
          </div>

          <div class="set-section" style="margin-top:12px">
            <h3>Desktop Key Bindings (Ergonomic Defaults: WASD + H/I/J/K/L · Click any key to rebind)</h3>
            <div class="keybind-grid">
              ${bindRows
                .map(
                  (r) => `
                <button type="button" class="keybind-item ${this.rebindingKey === r.key ? 'listening' : ''}" data-bind="${r.key}">
                  <span>${r.label}</span>
                  <strong>${this.rebindingKey === r.key ? 'PRESS KEY...' : formatKeyCode(s.keyBindings[r.key])}</strong>
                </button>
              `,
                )
                .join('')}
            </div>
          </div>

          <div class="modal-actions">
            <button type="button" class="btn-ghost" id="st-reset">Reset Defaults</button>
            <button type="button" class="btn-arcade" id="st-done">SAVE & CLOSE</button>
          </div>
        </div>
      </div>
    `;

    const closeSettings = () => this.game.setScreen('MAIN_MENU');
    this.menuLayer.querySelector('#st-back')!.addEventListener('click', closeSettings);
    this.menuLayer.querySelector('#st-done')!.addEventListener('click', closeSettings);
    this.menuLayer.querySelector('#st-reset')!.addEventListener('click', () => {
      this.game.settingsManager.resetDefaults();
      this.renderSettings();
    });

    this.menuLayer.querySelector('#st-music')!.addEventListener('input', (e) => {
      const pct = Number((e.target as HTMLInputElement).value);
      this.game.settingsManager.update({ musicVolume: pct / 100 });
      const lbl = this.menuLayer.querySelector('#st-music-lbl');
      if (lbl) lbl.textContent = `Music Volume (${pct}%)`;
    });
    this.menuLayer.querySelector('#st-sfx')!.addEventListener('input', (e) => {
      const pct = Number((e.target as HTMLInputElement).value);
      this.game.settingsManager.update({ sfxVolume: pct / 100 });
      const lbl = this.menuLayer.querySelector('#st-sfx-lbl');
      if (lbl) lbl.textContent = `SFX Volume (${pct}%)`;
    });
    this.menuLayer.querySelector('#st-dlg')!.addEventListener('input', (e) => {
      const pct = Number((e.target as HTMLInputElement).value);
      this.game.settingsManager.update({ dialogueVolume: pct / 100 });
      const lbl = this.menuLayer.querySelector('#st-dlg-lbl');
      if (lbl) lbl.textContent = `Dialogue Voice Volume (${pct}%)`;
    });
    this.menuLayer.querySelector('#st-subs')!.addEventListener('change', (e) => {
      this.game.settingsManager.update({
        subtitlesEnabled: (e.target as HTMLInputElement).checked,
      });
    });
    this.menuLayer.querySelector('#st-haptics')!.addEventListener('change', (e) => {
      this.game.settingsManager.update({
        hapticsEnabled: (e.target as HTMLInputElement).checked,
      });
    });
    this.menuLayer.querySelector('#st-devmode')!.addEventListener('change', (e) => {
      this.game.settingsManager.update({
        developerMode: (e.target as HTMLInputElement).checked,
      });
      this.renderSettings();
    });
    this.menuLayer.querySelector('#st-open-dbg')?.addEventListener('click', () => {
      this.game.setScreen('DIALOGUE_DEBUG');
    });

    this.menuLayer.querySelectorAll('.seg-btn[data-q]').forEach((b) => {
      b.addEventListener('click', () => {
        this.game.settingsManager.update({
          graphicsQuality: (b as HTMLElement).dataset.q as 'low' | 'medium' | 'high',
        });
        this.renderSettings();
      });
    });
    this.menuLayer.querySelectorAll('.seg-btn[data-mob]').forEach((b) => {
      b.addEventListener('click', () => {
        this.game.settingsManager.update({
          mobileControls: (b as HTMLElement).dataset.mob as 'auto' | 'on' | 'off',
        });
        this.renderSettings();
      });
    });
    this.menuLayer.querySelectorAll('.seg-btn[data-sz]').forEach((b) => {
      b.addEventListener('click', () => {
        this.game.settingsManager.update({
          controlScale: (b as HTMLElement).dataset.sz as 'small' | 'medium' | 'large',
        });
        this.renderSettings();
      });
    });
    this.menuLayer.querySelectorAll('.keybind-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const k = (btn as HTMLElement).dataset.bind as keyof KeyBindings;
        this.rebindingKey = k;
        this.renderSettings();
        this.game.inputManager.captureNextKey((code) => {
          this.rebindingKey = null;
          this.game.settingsManager.update({
            keyBindings: {
              ...this.game.settingsManager.get().keyBindings,
              [k]: code,
            },
          });
          this.renderSettings();
        });
      });
    });
  }

  // ==================== DEVELOPER DIALOGUE DEBUGGER (HIDDEN BEHIND DEV MODE) ====================
  private renderDialogueDebugger(): void {
    const dm = this.game.dialogueManager;
    const audit = dm.auditAllFighters();
    const registry = dm.getRegistryValidation();
    const totalMissing = audit.reduce((acc, a) => acc + a.missingCategories.length, 0);
    const fighter = FIGHTER_MAP[this.debugFighterId];
    const fighterAudit = audit.find((a) => a.fighterId === this.debugFighterId)!;

    const tabsHtml = audit
      .map((entry) => {
        const cfg = FIGHTER_MAP[entry.fighterId];
        const active = entry.fighterId === this.debugFighterId;
        const ok = entry.missingCategories.length === 0 && entry.mappedLineCount === entry.totalLines;
        return `
          <button type="button" class="dbg-tab ${active ? 'active' : ''}" data-dbg-fid="${entry.fighterId}" style="--accent:${cfg.accentHex}">
            <span>${cfg.displayName}</span>
            <small>${entry.gender === 'female' ? 'F · Swara' : 'M · Madhur'} · ${ok ? `${entry.totalLines} MP3s` : `${entry.missingCategories.length} MISSING`}</small>
          </button>
        `;
      })
      .join('');

    const categoriesHtml = ALL_DIALOGUE_CATEGORIES.map((cat) => {
      const lines = fighter.dialogues[cat] ?? [];
      const rows = lines
        .map((line, idx) => {
          const cached = dm.hasCachedAudio(fighter.id, line);
          return `
            <div class="dbg-line-row">
              <div class="dbg-line-texts">
                <div class="dbg-roman">${escapeHtml(line.text)}</div>
                <div class="dbg-hindi">${escapeHtml(line.hindi)}</div>
              </div>
              <div class="dbg-line-controls">
                <span class="dbg-cache-pill ${cached ? 'cached' : ''}">${cached ? 'CACHED MP3' : 'MP3 ASSET'}</span>
                <button type="button" class="dbg-play-btn" data-cat="${cat}" data-idx="${idx}">▶ Play</button>
              </div>
            </div>
          `;
        })
        .join('');

      return `
        <div class="dbg-cat-block">
          <div class="dbg-cat-head">
            <strong>${CATEGORY_LABELS[cat]}</strong>
            <span>${lines.length} line${lines.length === 1 ? '' : 's'}</span>
          </div>
          ${rows || '<div class="dbg-empty-warn">EMPTY DIALOGUE SLOT</div>'}
        </div>
      `;
    }).join('');

    const lastDiag = dm.getLastDiagnostic();
    this.menuLayer.innerHTML = `
      <div class="modal-center-wrap screen-enter">
        <div class="modal-card modal-wide dbg-modal">
          <div class="modal-head">
            <div>
              <h2>DEVELOPER DIALOGUE & VOICE DEBUGGER</h2>
              <div class="genie-sub">
                Audio Engine: <strong>Pre-Generated Character Hindi MP3s (Browser TTS Fallback Disabled)</strong>
                · Cast: <strong>Male = hi-IN-MadhurNeural</strong>, <strong>Female = hi-IN-SwaraNeural</strong>
                · Registry: <strong>${registry.valid && totalMissing === 0 ? `${FIGHTERS.length}/${FIGHTERS.length} Fighters · ${registry.totalUniqueAudioAssets} MP3s Verified` : `${registry.errors.length + totalMissing} Validation Issues!`}</strong>
                ${lastDiag ? ` · Last: <strong>${escapeHtml(lastDiag.dialogueId)} (${escapeHtml(lastDiag.playbackStatus)}${lastDiag.triggerReason ? ` · ${escapeHtml(lastDiag.triggerReason)}` : ''})</strong>` : ''}
              </div>
            </div>
            <div style="display:flex;gap:8px;align-items:center">
              <button type="button" class="btn-ghost" id="dbg-stop-all" ${dm.isCurrentlyPlaying() ? '' : 'disabled'}>■ Stop Audio</button>
              <button type="button" class="btn-back" id="dbg-back">← SETTINGS</button>
            </div>
          </div>

          <div class="dbg-tabs">${tabsHtml}</div>

          <div class="dbg-fighter-meta" style="border-left-color:${fighter.accentHex}">
            <div>
              <strong style="color:${fighter.accentHex}">${fighter.displayName}</strong>
              · Assigned Voice: <strong>${fighterAudit.assignedVoice} (${fighterAudit.neuralVoice})</strong>
              · Mapped MP3s: <strong>${fighterAudit.mappedLineCount} / ${fighterAudit.totalLines}</strong>
              · Preloaded: <strong>${fighterAudit.cachedClipCount} / ${fighterAudit.totalLines}</strong>
            </div>
            <button type="button" class="btn-voice-preview" id="dbg-sig-play" data-voice-preview="${fighter.id}">
              ${dm.isPreviewPlaying(fighter.id) ? '■ Stop Preview' : '▶ Play Signature Intro'}
            </button>
          </div>

          <div class="dbg-categories-list">${categoriesHtml}</div>
        </div>
      </div>
    `;

    this.menuLayer.querySelector('#dbg-back')!.addEventListener('click', () => {
      this.game.stopVoicePreview();
      this.game.setScreen('SETTINGS');
    });
    this.menuLayer.querySelector('#dbg-stop-all')!.addEventListener('click', () => {
      this.game.stopVoicePreview();
      this.syncVoicePreviewButtons();
    });
    this.menuLayer.querySelector('#dbg-sig-play')!.addEventListener('click', () => {
      if (this.game.dialogueManager.isPreviewPlaying(fighter.id)) {
        this.game.stopVoicePreview();
      } else {
        this.game.previewVoice(fighter.id);
      }
      this.syncVoicePreviewButtons();
    });
    this.menuLayer.querySelectorAll<HTMLButtonElement>('.dbg-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        this.debugFighterId = tab.dataset.dbgFid as FighterId;
        this.renderDialogueDebugger();
      });
    });
    this.menuLayer
      .querySelectorAll<HTMLButtonElement>('.dbg-play-btn')
      .forEach((btn) => {
        btn.addEventListener('click', () => {
          const cat = btn.dataset.cat as DialogueCategory;
          const idx = Number(btn.dataset.idx);
          const line = fighter.dialogues[cat]?.[idx];
          if (line) {
            this.game.dialogueManager.playExactLine(fighter.id, line, cat);
            this.syncVoicePreviewButtons();
          }
        });
      });
  }

  // ==================== CREDITS ====================
  private renderCredits(): void {
    this.menuLayer.innerHTML = `
      <div class="modal-center-wrap screen-enter">
        <div class="modal-card modal-compact">
          <div class="modal-head">
            <h2>CREDITS & ARCHITECTURE</h2>
            <button type="button" class="btn-back" id="cr-back">← MENU</button>
          </div>
          <div class="credits-body">
            <p><strong>CLASH ARENA</strong> — Real-Time 3D Hindi Comedy Arcade Fighter</p>
            <p><strong>Roster:</strong> ${FIGHTERS.map((c) => c.displayName).join(', ')}</p>
            <p><strong>Arenas:</strong> DCI Coaching · Cafe Showdown · Shiv Lehari Street · Balchandpara Mohalla Ground · Royal Colosseum</p>
            <p><strong>3D Engine & Physics:</strong> Three.js PBR + RoomEnvironment + Rapier3D (${this.game.physicsManager.usingRapier ? 'WASM Active' : 'Deterministic Fallback'}) + XR Blocks Spatial Runtime</p>
            <p><strong>Audio & Voices:</strong> Procedural Web Audio Synth + Pre-Generated Indian Hindi Character Voices (Male: Madhur · Female: Swara)</p>
            <p><strong>Optional Modules:</strong> WebXR Spatial Arena & Genie 4 Live Interactive Worlds (core game runs 100% independently)</p>
          </div>
          <button type="button" class="btn-arcade" id="cr-close" style="margin-top:14px">BACK TO MENU</button>
        </div>
      </div>
    `;
    const close = () => this.game.setScreen('MAIN_MENU');
    this.menuLayer.querySelector('#cr-back')!.addEventListener('click', close);
    this.menuLayer.querySelector('#cr-close')!.addEventListener('click', close);
  }

  // ==================== OPTIONAL GENIE 4 PLAYABLE WORLDS MODULE ====================
  private renderGenieWorldModal(): void {
    const selectedArena = ARENA_MAP[this.genieArenaId];

    this.menuLayer.innerHTML = `
      <div class="modal-center-wrap screen-enter">
        <div class="modal-card modal-wide">
          <div class="modal-head">
            <div>
              <h2>GENIE 4 LIVE PLAYABLE WORLDS (OPTIONAL EXPERIMENTAL)</h2>
              <div class="genie-sub">Real-time 720p @ 24fps interactive worlds via models/genie-4 WebRTC · Independent from core Three.js arenas</div>
            </div>
            <button type="button" class="btn-back" id="gw-back">← MENU</button>
          </div>

          <div class="genie-arena-tabs">
            ${ARENAS.map(
              (a) =>
                `<button type="button" class="seg-btn ${a.id === this.genieArenaId ? 'active' : ''}" data-ga="${a.id}">${a.name.split('—')[0].trim()}</button>`,
            ).join('')}
          </div>

          <div class="genie-video-frame">
            <video id="genie-video" autoplay playsinline></video>
            <div class="genie-overlay-status" id="gw-status-box">
              <div class="gw-badge" id="gw-badge">IDLE</div>
              <p id="gw-msg">${escapeHtml(this.genieStatus.message)}</p>
            </div>
          </div>

          <div class="genie-controls-bar">
            <div class="gw-timer" id="gw-timer">Session Cap: 120s</div>
            <div class="gw-steer-btns">
              <button type="button" class="btn-ghost gw-steer" data-steer="Walk forward slowly into the main arena courtyard">Walk Forward</button>
              <button type="button" class="btn-ghost gw-steer" data-steer="Look up toward the skyline and warm lights">Look Up</button>
              <button type="button" class="btn-ghost gw-steer" data-steer="Turn slowly to survey the vibrant surroundings">Survey Scene</button>
            </div>
          </div>

          <div class="modal-actions">
            <button type="button" class="btn-ghost" id="gw-stop">Stop & Complete Session</button>
            <button type="button" class="btn-arcade" id="gw-launch">Launch Genie 4 World (${selectedArena.name.split('—')[0].trim()})</button>
          </div>
        </div>
      </div>
    `;

    this.updateGenieStatusUI();

    this.menuLayer.querySelector('#gw-back')!.addEventListener('click', async () => {
      await this.game.genieModule.stopWorld();
      this.game.setScreen('MAIN_MENU');
    });
    this.menuLayer.querySelector('#gw-stop')!.addEventListener('click', async () => {
      await this.game.genieModule.stopWorld();
      this.updateGenieStatusUI();
    });
    this.menuLayer.querySelector('#gw-launch')!.addEventListener('click', async () => {
      const videoEl = this.menuLayer.querySelector(
        '#genie-video',
      ) as HTMLVideoElement | null;
      if (!videoEl) return;
      const arena = ARENA_MAP[this.genieArenaId];
      await this.game.genieModule.startWorld(videoEl, arena.geniePrompt);
    });
    this.menuLayer.querySelectorAll('.seg-btn[data-ga]').forEach((b) => {
      b.addEventListener('click', () => {
        this.genieArenaId = (b as HTMLElement).dataset.ga as ArenaId;
        this.renderGenieWorldModal();
      });
    });
    this.menuLayer.querySelectorAll('.gw-steer').forEach((b) => {
      b.addEventListener('click', () => {
        const prompt = (b as HTMLElement).dataset.steer || '';
        void this.game.genieModule.steerWorld(prompt);
      });
    });
  }

  private updateGenieStatusUI(): void {
    const box = this.menuLayer.querySelector('#gw-status-box') as HTMLElement | null;
    const badge = this.menuLayer.querySelector('#gw-badge');
    const msg = this.menuLayer.querySelector('#gw-msg');
    const timer = this.menuLayer.querySelector('#gw-timer');
    if (!box || !badge || !msg || !timer) return;

    badge.textContent = this.genieStatus.state.toUpperCase();
    msg.textContent = this.genieStatus.message;
    timer.textContent = `Session Cap: ${this.genieStatus.secondsRemaining}s`;
    box.classList.toggle('live-hidden', this.genieStatus.state === 'live');
  }

  private mapCodeToGenieKey(code: string): GenieKeyInput | null {
    const map: Record<string, GenieKeyInput> = {
      KeyW: 'key_w',
      KeyA: 'key_a',
      KeyS: 'key_s',
      KeyD: 'key_d',
      ArrowUp: 'arrow_up',
      ArrowDown: 'arrow_down',
      ArrowLeft: 'arrow_left',
      ArrowRight: 'arrow_right',
    };
    return map[code] ?? null;
  }

  private handleGlobalShortcut = (e: KeyboardEvent): void => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (this.genieKeyListenerActive && this.genieStatus.state === 'live') {
      const gk = this.mapCodeToGenieKey(e.code);
      if (gk && !e.repeat) {
        e.preventDefault();
        this.game.genieModule.sendKey('key_down', gk);
      }
      return;
    }

    if (
      this.game.getScreenState() === 'MAIN_MENU' &&
      (e.code === 'Enter' || e.code === 'Space')
    ) {
      e.preventDefault();
      this.game.startMatch();
    }
  };

  private handleGenieKeyUp = (e: KeyboardEvent): void => {
    if (!this.genieKeyListenerActive) return;
    const gk = this.mapCodeToGenieKey(e.code);
    if (gk) {
      this.game.genieModule.sendKey('key_up', gk);
    }
  };

  dispose(): void {
    this.unsubscribers.forEach((fn) => fn());
    this.unsubscribers = [];
    window.removeEventListener('keydown', this.handleGlobalShortcut);
    window.removeEventListener('keyup', this.handleGenieKeyUp);
    this.mobileControls.dispose();
  }
}
