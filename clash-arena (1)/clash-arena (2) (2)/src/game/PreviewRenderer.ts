import * as THREE from 'three';
import { ARENAS } from '../data/arenas.ts';
import { FIGHTERS } from '../data/fighters.ts';
import type { ArenaId, FighterId } from '../types.ts';
import { AnimationManager } from './AnimationManager.ts';
import { ArenaManager } from './ArenaManager.ts';
import {
  buildFighterRig,
  disposeFighterRig,
  FIGHTER_BASE_SCALE,
} from './CharacterBuilder.ts';
import type { PhysicsManager } from './PhysicsManager.ts';

/**
 * Renders genuine 3D portraits of all 8 fighters and genuine 3D establishing screenshots
 * of all 4 arenas using the actual game Three.js rigs and ArenaManager scenes.
 * Reuses the active WebGLRenderer via WebGLRenderTarget (zero extra WebGL contexts).
 */
export class PreviewRenderer {
  private fighterPortraits = new Map<FighterId, string>();
  private arenaPreviews = new Map<ArenaId, string>();
  private listeners = new Set<() => void>();
  private started = false;
  private completed = false;

  getFighterPortrait(id: FighterId): string | null {
    return this.fighterPortraits.get(id) ?? null;
  }

  getArenaPreview(id: ArenaId): string | null {
    return this.arenaPreviews.get(id) ?? null;
  }

  isReady(): boolean {
    return this.completed;
  }

  subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  private emit(): void {
    this.listeners.forEach((cb) => cb());
  }

  /**
   * Captures all 8 fighter portraits and 4 arena previews across micro-yielded frames
   * so main-thread responsiveness stays smooth.
   */
  async generateAll(
    renderer: THREE.WebGLRenderer,
    envMap: THREE.Texture | null,
  ): Promise<void> {
    if (this.started) return;
    this.started = true;

    const yieldFrame = () =>
      new Promise<void>((resolve) => window.setTimeout(resolve, 16));

    try {
      // 1. Capture all 8 fighter close-up face & shoulders portraits (360x400)
      const pW = 360;
      const pH = 400;
      const portraitTarget = new THREE.WebGLRenderTarget(pW, pH, {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        type: THREE.UnsignedByteType,
      });

      for (const fighter of FIGHTERS) {
        const url = this.renderFighterPortrait(
          renderer,
          portraitTarget,
          pW,
          pH,
          fighter.id,
          envMap,
        );
        if (url) {
          this.fighterPortraits.set(fighter.id, url);
          this.emit();
        }
        await yieldFrame();
      }
      portraitTarget.dispose();

      // 2. Capture all 4 arena screenshots (420x236, 16:9)
      const aW = 420;
      const aH = 236;
      const arenaTarget = new THREE.WebGLRenderTarget(aW, aH, {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        type: THREE.UnsignedByteType,
      });

      for (const arena of ARENAS) {
        const url = this.renderArenaSnapshot(
          renderer,
          arenaTarget,
          aW,
          aH,
          arena.id,
          envMap,
        );
        if (url) {
          this.arenaPreviews.set(arena.id, url);
          this.emit();
        }
        await yieldFrame();
      }
      arenaTarget.dispose();
    } catch (err) {
      console.warn('PreviewRenderer encountered an error:', err);
    } finally {
      this.completed = true;
      this.emit();
    }
  }

  private renderFighterPortrait(
    renderer: THREE.WebGLRenderer,
    target: THREE.WebGLRenderTarget,
    width: number,
    height: number,
    fighterId: FighterId,
    envMap: THREE.Texture | null,
  ): string | null {
    const config = FIGHTERS.find((f) => f.id === fighterId);
    if (!config) return null;

    const scene = new THREE.Scene();
    scene.environment = envMap;

    // Dramatic dark studio backdrop tinted with the fighter's signature accent color
    const accentColor = new THREE.Color(config.accentHex);
    scene.background = new THREE.Color(0x0c1326).lerp(accentColor, 0.16);

    // Balanced 3-point portrait studio lighting for unmistakable facial features
    const hemi = new THREE.HemisphereLight(0xf8fafc, 0x1e293b, 1.45);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff5e4, 2.25);
    key.position.set(2.1, 3.6, 3.5);
    scene.add(key);

    const fill = new THREE.DirectionalLight(0xe0f2fe, 0.98);
    fill.position.set(-2.3, 2.3, 3.1);
    scene.add(fill);

    const rim = new THREE.DirectionalLight(accentColor, 2.55);
    rim.position.set(-2.1, 2.9, -2.0);
    scene.add(rim);

    // Subtle studio backdrop glow disc behind head/shoulders for arcade portrait depth
    const backDiscGeo = new THREE.CircleGeometry(1.15, 32);
    const backDiscMat = new THREE.MeshBasicMaterial({
      color: accentColor,
      transparent: true,
      opacity: 0.16,
    });
    const backDisc = new THREE.Mesh(backDiscGeo, backDiscMat);
    const scale = config.appearance.heightScale * FIGHTER_BASE_SCALE;
    backDisc.position.set(0, 1.96 * scale, -0.95 * scale);
    scene.add(backDisc);

    const rig = buildFighterRig(config);
    // Pose fighter cleanly in confident stance, then orient head straight for a crisp close-up portrait
    AnimationManager.updateRig(
      rig,
      config.id,
      'idle',
      0.1,
      0.2,
      0,
      0,
      false,
      true,
      0.5,
    );
    // Subtle 3/4 shoulder angle with face looking straight toward camera so sculpted jaw, nose, eyes, hair & mustache pop
    rig.bodyPivot.rotation.set(0, 0.16, 0);
    rig.torso.rotation.set(0, 0.04, 0);
    rig.head.rotation.set(0.02, -0.1, 0);
    // Lower arms slightly in portrait capture so gloves never block the fighter's sculpted face or jawline
    rig.leftShoulder.rotation.x = -0.26;
    rig.rightShoulder.rotation.x = -0.28;
    rig.leftElbow.rotation.x = -0.64;
    rig.rightElbow.rotation.x = -0.68;
    rig.contactShadow.visible = false;
    scene.add(rig.root);

    // Compute exact world-space head position so tall & short fighters frame identically
    rig.root.updateMatrixWorld(true);
    const headPos = new THREE.Vector3();
    rig.head.getWorldPosition(headPos);

    // Pull back slightly and center on the head/upper-collar so tall hair, glasses,
    // foreheads, and chins remain 100% uncropped on every character portrait card.
    const camera = new THREE.PerspectiveCamera(28, width / height, 0.1, 30);
    camera.position.set(
      headPos.x + 0.16 * scale,
      headPos.y + 0.015 * scale,
      headPos.z + 1.72 * scale,
    );
    camera.lookAt(headPos.x, headPos.y - 0.025 * scale, headPos.z);

    const dataUrl = this.captureTargetToDataUrl(
      renderer,
      target,
      scene,
      camera,
      width,
      height,
      config.accentHex,
    );

    disposeFighterRig(rig);
    backDiscGeo.dispose();
    backDiscMat.dispose();
    return dataUrl;
  }

  private renderArenaSnapshot(
    renderer: THREE.WebGLRenderer,
    target: THREE.WebGLRenderTarget,
    width: number,
    height: number,
    arenaId: ArenaId,
    envMap: THREE.Texture | null,
  ): string | null {
    const scene = new THREE.Scene();
    scene.environment = envMap;

    // Lightweight no-op PhysicsManager stub so snapshot building never touches live Rapier world
    const noopPhysics = {
      resetArenaPhysics: () => {},
      registerDynamicProp: () => {},
    } as unknown as PhysicsManager;

    const tempArena = new ArenaManager(noopPhysics);
    tempArena.setMaxAnisotropy(2);
    tempArena.loadArena(arenaId, scene, 'medium', true);
    scene.add(tempArena.container);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 140);
    if (arenaId === 'BALCHANDPARA') {
      // Frame the unobstructed "ढाई दिन का झोपड़ा" wall, side houses, courtyard ring, and crowd
      camera.position.set(0, 2.75, 9.8);
      camera.lookAt(0, 2.25, -4.5);
    } else if (arenaId === 'ROYAL_COLOSSEUM') {
      // Wide majestic angle showing tiered sandstone amphitheater, arches, torches & banners
      camera.position.set(0, 3.85, 11.2);
      camera.lookAt(0, 2.25, -5.2);
    } else if (arenaId === 'CAFE_SHOWDOWN') {
      // Frame the open sunlit street windows, outdoor street, espresso bar, and pastry display
      camera.position.set(0, 2.55, 8.9);
      camera.lookAt(0, 1.95, -4.2);
    } else if (arenaId === 'SHIV_LEHARI') {
      // Frame all 5 evening street-food shops, balconies, fairy lights, scooter, and spectators
      camera.position.set(0, 2.9, 10.6);
      camera.lookAt(0, 2.05, -3.8);
    } else {
      // DCI_COACHING: main institute, flanking Bookshop & Hostel, zebra crossing, parked scooters, students
      camera.position.set(0, 3.05, 10.9);
      camera.lookAt(0, 2.05, -3.5);
    }

    const dataUrl = this.captureTargetToDataUrl(
      renderer,
      target,
      scene,
      camera,
      width,
      height,
    );

    tempArena.dispose();
    return dataUrl;
  }

  private captureTargetToDataUrl(
    renderer: THREE.WebGLRenderer,
    target: THREE.WebGLRenderTarget,
    scene: THREE.Scene,
    camera: THREE.Camera,
    width: number,
    height: number,
    portraitAccentHex?: string,
  ): string | null {
    const prevTarget = renderer.getRenderTarget();
    const prevShadow = renderer.shadowMap.enabled;
    const prevXr = renderer.xr.enabled;

    try {
      renderer.xr.enabled = false;
      renderer.shadowMap.enabled = false;
      renderer.setRenderTarget(target);
      renderer.clear(true, true, true);
      renderer.render(scene, camera);

      const pixels = new Uint8Array(width * height * 4);
      renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels);

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      const imgData = ctx.createImageData(width, height);
      // Flip WebGL bottom-up rows to standard 2D top-down canvas rows
      const rowBytes = width * 4;
      for (let y = 0; y < height; y++) {
        const srcOff = (height - 1 - y) * rowBytes;
        const dstOff = y * rowBytes;
        imgData.data.set(pixels.subarray(srcOff, srcOff + rowBytes), dstOff);
      }
      ctx.putImageData(imgData, 0, 0);

      // Subtle cinematic vignette on fighter portraits for crisp arcade card polish
      if (portraitAccentHex) {
        const grad = ctx.createLinearGradient(0, height * 0.65, 0, height);
        grad.addColorStop(0, 'rgba(10, 14, 24, 0)');
        grad.addColorStop(1, 'rgba(10, 14, 24, 0.72)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, height * 0.65, width, height * 0.35);
      }

      return canvas.toDataURL('image/jpeg', 0.88);
    } catch {
      return null;
    } finally {
      renderer.setRenderTarget(prevTarget);
      renderer.shadowMap.enabled = prevShadow;
      renderer.xr.enabled = prevXr;
    }
  }

  dispose(): void {
    this.listeners.clear();
    this.fighterPortraits.clear();
    this.arenaPreviews.clear();
  }
}
