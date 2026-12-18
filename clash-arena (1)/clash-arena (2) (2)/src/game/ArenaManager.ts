import * as THREE from 'three';
import { ARENA_MAP } from '../data/arenas.ts';
import type { ArenaId, GraphicsQuality } from '../types.ts';
import type { PhysicsManager } from './PhysicsManager.ts';

interface AnimatedEnvItem {
  obj: THREE.Object3D;
  kind: 'sway' | 'flicker' | 'steam';
  baseY: number;
  baseVal: number;
  phase: number;
}

interface SpectatorAgent {
  root: THREE.Group;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  baseY: number;
  phase: number;
  energy: number;
}

export class ArenaManager {
  readonly container = new THREE.Group();
  private currentArenaId: ArenaId | null = null;
  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];
  private textures: THREE.Texture[] = [];
  private animatedItems: AnimatedEnvItem[] = [];
  private spectators: SpectatorAgent[] = [];
  private crowdExcitement = 0;
  private keyLight: THREE.DirectionalLight | null = null;
  private maxAnisotropy = 4;
  private ambientMotes: THREE.Points | null = null;
  private ambientMoteVel: Float32Array | null = null;

  constructor(private physics: PhysicsManager) {
    this.container.name = 'ArenaContainer';
  }

  setMaxAnisotropy(maxAniso: number): void {
    this.maxAnisotropy = Math.max(1, Math.min(maxAniso, 8));
  }

  loadArena(
    arenaId: ArenaId,
    scene: THREE.Scene,
    quality: GraphicsQuality,
    isSoftwareGl: boolean,
  ): void {
    this.clear();
    this.physics.resetArenaPhysics();
    this.currentArenaId = arenaId;

    const cfg = ARENA_MAP[arenaId];
    scene.fog = new THREE.Fog(cfg.fogColor, cfg.fogNear, cfg.fogFar);

    // Procedural gradient sky dome
    this.addSkyDome(cfg.skyTop, cfg.skyBottom);

    // Balanced 3-point lighting rig (warm key + cool hemisphere fill + strong rim silhouette light)
    const hemi = new THREE.HemisphereLight(
      arenaId === 'SHIV_LEHARI'
        ? 0x6d7cff
        : arenaId === 'CAFE_SHOWDOWN'
          ? 0xffd29d
          : arenaId === 'ROYAL_COLOSSEUM'
            ? 0xfde68a
            : 0xbfe3ff,
      arenaId === 'CAFE_SHOWDOWN'
        ? 0x452715
        : arenaId === 'ROYAL_COLOSSEUM'
          ? 0x6b3a1a
          : 0x574432,
      arenaId === 'SHIV_LEHARI' ? 0.92 : 1.18,
    );
    this.container.add(hemi);

    const key = new THREE.DirectionalLight(
      arenaId === 'SHIV_LEHARI'
        ? 0xffb366
        : arenaId === 'CAFE_SHOWDOWN'
          ? 0xffe0b2
          : arenaId === 'ROYAL_COLOSSEUM'
            ? 0xffdfb0
            : 0xfff3dc,
      arenaId === 'SHIV_LEHARI' ? 1.9 : arenaId === 'ROYAL_COLOSSEUM' ? 2.4 : 2.25,
    );
    key.position.set(7, 14, 9);
    key.castShadow = !isSoftwareGl && quality !== 'low';
    const shadowSize = quality === 'high' ? 2048 : 1024;
    key.shadow.mapSize.set(shadowSize, shadowSize);
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 42;
    key.shadow.camera.left = -14;
    key.shadow.camera.right = 14;
    key.shadow.camera.top = 12;
    key.shadow.camera.bottom = -6;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.025;
    this.keyLight = key;
    this.container.add(key);

    // Cool rim backlight for strong Tekken-style fighter silhouette separation
    const rim = new THREE.DirectionalLight(
      arenaId === 'CAFE_SHOWDOWN'
        ? 0xf59e0b
        : arenaId === 'ROYAL_COLOSSEUM'
          ? 0x60a5fa
          : 0x7dd3fc,
      arenaId === 'ROYAL_COLOSSEUM' ? 1.05 : 0.9,
    );
    rim.position.set(-8, 7, -9);
    this.container.add(rim);

    switch (arenaId) {
      case 'DCI_COACHING':
        this.buildDCICoachingArena(quality);
        break;
      case 'CAFE_SHOWDOWN':
        this.buildCafeShowdownArena(quality);
        break;
      case 'SHIV_LEHARI':
        this.buildShivLehariStreetArena(quality);
        break;
      case 'BALCHANDPARA':
        this.buildBalchandparaMohallaArena(quality);
        break;
      case 'ROYAL_COLOSSEUM':
        this.buildRoyalColosseumArena(quality);
        break;
    }

    this.buildAmbientMotes(arenaId, quality);
    if (quality !== 'low') {
      this.buildVolumetricLightBeams(arenaId);
    }
  }

  triggerCrowdCheer(intensity = 0.8): void {
    this.crowdExcitement = Math.min(1.5, Math.max(this.crowdExcitement, intensity));
  }

  get spectatorCount(): number {
    return this.spectators.length;
  }

  updateQuality(quality: GraphicsQuality, isSoftwareGl: boolean): void {
    if (!this.keyLight) return;
    this.keyLight.castShadow = !isSoftwareGl && quality !== 'low';
    const sz = quality === 'high' ? 2048 : 1024;
    if (this.keyLight.shadow.mapSize.width !== sz) {
      this.keyLight.shadow.mapSize.set(sz, sz);
      this.keyLight.shadow.map?.dispose();
      this.keyLight.shadow.map = null;
    }
  }

  update(time: number, dt: number): void {
    if (this.crowdExcitement > 0.005) {
      this.crowdExcitement = Math.max(0, this.crowdExcitement - dt * 0.72);
    } else {
      this.crowdExcitement = 0;
    }

    for (const item of this.animatedItems) {
      if (item.kind === 'sway') {
        item.obj.rotation.z = Math.sin(time * 1.4 + item.phase) * 0.04;
      } else if (item.kind === 'flicker' && item.obj instanceof THREE.PointLight) {
        item.obj.intensity =
          item.baseVal + Math.sin(time * 7.5 + item.phase) * 0.25;
      } else if (item.kind === 'steam') {
        item.obj.position.y += dt * 0.45;
        if (item.obj.position.y > item.baseY + 1.4) {
          item.obj.position.y = item.baseY;
        }
        const progress = (item.obj.position.y - item.baseY) / 1.4;
        const s = 0.6 + progress * 1.1;
        item.obj.scale.setScalar(s);
        const mesh = item.obj as THREE.Mesh;
        if (mesh.material instanceof THREE.MeshBasicMaterial) {
          mesh.material.opacity = (1 - progress) * 0.34;
        }
      }
    }

    // Lightweight rhythmic spectator bobbing, clapping & cheering arms
    const hype = this.crowdExcitement;
    for (const sp of this.spectators) {
      const freq = 3.2 + hype * 6.5;
      const bounce = Math.abs(Math.sin(time * freq + sp.phase));
      sp.root.position.y = sp.baseY + bounce * (0.045 + hype * 0.22 * sp.energy);
      const cheerLift = -0.35 - hype * 2.2 * sp.energy - bounce * (0.28 + hype * 0.55);
      sp.leftArm.rotation.x = cheerLift;
      sp.rightArm.rotation.x = cheerLift * 0.96;
      sp.leftArm.rotation.z = 0.22 + hype * 0.45 + Math.sin(time * 6 + sp.phase) * 0.14;
      sp.rightArm.rotation.z = -0.22 - hype * 0.45 - Math.sin(time * 6 + sp.phase) * 0.14;
    }

    if (this.ambientMotes && this.ambientMoteVel) {
      const posAttr = this.ambientMotes.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += this.ambientMoteVel[i] * dt;
        arr[i + 1] += this.ambientMoteVel[i + 1] * dt;
        arr[i + 2] += this.ambientMoteVel[i + 2] * dt;
        if (arr[i + 1] > 7.5) arr[i + 1] = 0.25;
        if (arr[i] > 16) arr[i] = -16;
        if (arr[i] < -16) arr[i] = 16;
      }
      posAttr.needsUpdate = true;
    }
  }

  private buildAmbientMotes(arenaId: ArenaId, quality: GraphicsQuality): void {
    const count = quality === 'high' ? 110 : quality === 'medium' ? 68 : 32;
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 28;
      positions[i * 3 + 1] = 0.3 + Math.random() * 6.8;
      positions[i * 3 + 2] = -7 + Math.random() * 11;
      velocities[i * 3] = (Math.random() - 0.5) * 0.42;
      velocities[i * 3 + 1] = 0.14 + Math.random() * 0.34;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.2;
    }
    const geo = this.trackGeo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const color =
      arenaId === 'SHIV_LEHARI'
        ? 0xfb923c
        : arenaId === 'ROYAL_COLOSSEUM'
          ? 0xfde047
          : arenaId === 'CAFE_SHOWDOWN'
            ? 0xfef3c7
            : 0xffffff;
    const mat = this.trackMat(
      new THREE.PointsMaterial({
        color,
        size: arenaId === 'ROYAL_COLOSSEUM' ? 0.095 : 0.075,
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const pts = new THREE.Points(geo, mat);
    pts.name = 'ArenaAmbientMotes';
    this.ambientMotes = pts;
    this.ambientMoteVel = velocities;
    this.container.add(pts);
  }

  get arenaId(): ArenaId | null {
    return this.currentArenaId;
  }

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.push(g);
    return g;
  }

  private trackMat<T extends THREE.Material>(m: T): T {
    this.materials.push(m);
    return m;
  }

  private trackTex<T extends THREE.Texture>(t: T): T {
    t.anisotropy = this.maxAnisotropy;
    this.textures.push(t);
    return t;
  }

  private createSignTexture(
    lines: { text: string; font: string; color: string; y: number }[],
    bg: string,
    border?: string,
    width = 1024,
    height = 256,
  ): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Subtle weathered plaster/paint grain
    ctx.fillStyle = 'rgba(0,0,0,0.035)';
    for (let i = 0; i < 600; i++) {
      ctx.fillRect(
        Math.random() * width,
        Math.random() * height,
        Math.random() * 6 + 2,
        2,
      );
    }

    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = 14;
      ctx.strokeRect(12, 12, width - 24, height - 24);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const line of lines) {
      ctx.font = line.font;
      ctx.fillStyle = line.color;
      ctx.fillText(line.text, width / 2, line.y);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return this.trackTex(tex);
  }

  private createGroundTexture(
    style: 'asphalt' | 'cafe_wood' | 'street_pave' | 'mohalla_earth' | 'royal_sandstone',
  ): { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    const rCanvas = document.createElement('canvas');
    rCanvas.width = 512;
    rCanvas.height = 512;
    const rCtx = rCanvas.getContext('2d')!;

    if (style === 'asphalt') {
      ctx.fillStyle = '#333842';
      ctx.fillRect(0, 0, 512, 512);
      rCtx.fillStyle = '#d8d8d8';
      rCtx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 3600; i++) {
        const x = Math.random() * 512;
        const y = Math.random() * 512;
        const v = 38 + Math.floor(Math.random() * 38);
        ctx.fillStyle = `rgb(${v},${v + 2},${v + 7})`;
        ctx.fillRect(x, y, 3, 3);
        const rv = 170 + Math.floor(Math.random() * 75);
        rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rCtx.fillRect(x, y, 4, 4);
      }
      // Subtle tyre wear tracks (slightly smoother roughness)
      rCtx.fillStyle = 'rgba(130,130,130,0.45)';
      rCtx.fillRect(0, 140, 512, 56);
      rCtx.fillRect(0, 316, 512, 56);
      // Dashed yellow road centerline & crisp white lane edge
      ctx.fillStyle = '#facc15';
      for (let x = 20; x < 512; x += 96) {
        ctx.fillRect(x, 248, 56, 15);
      }
      ctx.fillStyle = 'rgba(241,245,249,0.55)';
      ctx.fillRect(0, 36, 512, 8);
      ctx.fillRect(0, 468, 512, 8);
    } else if (style === 'cafe_wood') {
      ctx.fillStyle = '#5a3a22';
      ctx.fillRect(0, 0, 512, 512);
      rCtx.fillStyle = '#7c7c7c';
      rCtx.fillRect(0, 0, 512, 512);
      const plankH = 32;
      for (let y = 0; y < 512; y += plankH) {
        for (let x = 0; x < 512; x += 128) {
          const offset = ((y / plankH) % 2) * 64;
          const shade = 78 + Math.floor(Math.random() * 26);
          ctx.fillStyle = `rgb(${shade + 24},${Math.floor(shade * 0.72)},${Math.floor(shade * 0.44)})`;
          ctx.fillRect((x + offset) % 512, y, 125, plankH - 2);
          // Varnish sheen variation per plank
          const rVal = 82 + Math.floor(Math.random() * 54);
          rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
          rCtx.fillRect((x + offset) % 512, y, 125, plankH - 2);
          // Dark plank seam (higher roughness)
          rCtx.fillStyle = '#dcdcdc';
          rCtx.fillRect((x + offset) % 512, y + plankH - 2, 128, 2);
        }
      }
    } else if (style === 'street_pave') {
      ctx.fillStyle = '#292736';
      ctx.fillRect(0, 0, 512, 512);
      rCtx.fillStyle = '#b4b4b4';
      rCtx.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 512; y += 32) {
        for (let x = 0; x < 512; x += 48) {
          const shift = ((y / 32) % 2) * 24;
          const c = 40 + Math.floor(Math.random() * 24);
          ctx.fillStyle = `rgb(${c + 7},${c + 3},${c + 14})`;
          ctx.fillRect((x + shift) % 512, y, 45, 29);
          // Damp evening sheen patches on street pavers
          const rv = 95 + Math.floor(Math.random() * 110);
          rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
          rCtx.fillRect((x + shift) % 512, y, 45, 29);
        }
      }
    } else if (style === 'mohalla_earth') {
      // Mohalla packed earth & stone courtyard
      ctx.fillStyle = '#b58d61';
      ctx.fillRect(0, 0, 512, 512);
      rCtx.fillStyle = '#e2e2e2';
      rCtx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 3400; i++) {
        const x = Math.random() * 512;
        const y = Math.random() * 512;
        const r = 152 + Math.floor(Math.random() * 46);
        const g = 115 + Math.floor(Math.random() * 38);
        const b = 76 + Math.floor(Math.random() * 30);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(x, y, 5, 4);
        const rv = 190 + Math.floor(Math.random() * 62);
        rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rCtx.fillRect(x, y, 6, 5);
      }
      ctx.strokeStyle = 'rgba(255,248,230,0.22)';
      ctx.lineWidth = 5;
      ctx.strokeRect(14, 14, 484, 484);
    } else {
      // Royal Colosseum carved sandstone slabs with cracks & weathered patina
      ctx.fillStyle = '#c49664';
      ctx.fillRect(0, 0, 512, 512);
      rCtx.fillStyle = '#cccccc';
      rCtx.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 512; y += 64) {
        for (let x = 0; x < 512; x += 64) {
          const offset = ((y / 64) % 2) * 32;
          const tone = 172 + Math.floor(Math.random() * 34);
          ctx.fillStyle = `rgb(${tone}, ${Math.floor(tone * 0.74)}, ${Math.floor(tone * 0.46)})`;
          ctx.fillRect((x + offset) % 512, y, 61, 61);
          const rv = 155 + Math.floor(Math.random() * 68);
          rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
          rCtx.fillRect((x + offset) % 512, y, 61, 61);
          // Stone mortar seam
          ctx.fillStyle = 'rgba(72,42,18,0.42)';
          ctx.fillRect((x + offset) % 512, y + 61, 64, 3);
        }
      }
      // Fine sandstone grit & hairline cracks
      for (let i = 0; i < 1800; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(92,58,28,0.22)' : 'rgba(254,243,199,0.18)';
        ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 2);
      }
    }

    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(6, 4);

    const roughnessMap = new THREE.CanvasTexture(rCanvas);
    roughnessMap.wrapS = THREE.RepeatWrapping;
    roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.repeat.set(6, 4);

    return { map: this.trackTex(map), roughnessMap: this.trackTex(roughnessMap) };
  }

  private buildScooter(x: number, z: number, rotY: number, colorHex: number): void {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const bodyMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.32, metalness: 0.45 }),
    );
    const darkMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.25 }),
    );
    const chromeMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.85 }),
    );
    const wheelGeo = this.trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 12));
    for (const wx of [-0.52, 0.52]) {
      const w = new THREE.Mesh(wheelGeo, darkMat);
      w.rotation.x = Math.PI / 2;
      w.position.set(wx, 0.24, 0);
      g.add(w);
    }
    const deck = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.18, 0.16, 0.42)), bodyMat);
    deck.position.set(0, 0.34, 0);
    const rear = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.68, 0.42, 0.48)), bodyMat);
    rear.position.set(-0.28, 0.58, 0);
    const seat = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.62, 0.12, 0.38)), darkMat);
    seat.position.set(-0.22, 0.82, 0);
    const shield = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.26, 0.72, 0.42)), bodyMat);
    shield.position.set(0.46, 0.66, 0);
    shield.rotation.z = 0.22;
    const handle = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.68, 8)), chromeMat);
    handle.rotation.x = Math.PI / 2;
    handle.position.set(0.4, 1.02, 0);
    g.add(deck, rear, seat, shield, handle);
    this.container.add(g);
  }

  private buildBicycle(x: number, z: number, rotY: number, colorHex: number): void {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const frameMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.65 }),
    );
    const tireMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.78 }),
    );
    const wheelGeo = this.trackGeo(new THREE.TorusGeometry(0.32, 0.04, 8, 16));
    for (const wx of [-0.52, 0.52]) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(wx, 0.34, 0);
      g.add(w);
    }
    const bar = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.95, 0.05, 0.05)), frameMat);
    bar.position.set(0, 0.62, 0);
    const fork = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.05, 0.56, 0.05)), frameMat);
    fork.position.set(0.46, 0.62, 0);
    fork.rotation.z = 0.22;
    const handle = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.05, 0.05, 0.52)), frameMat);
    handle.position.set(0.42, 0.92, 0);
    g.add(bar, fork, handle);
    this.container.add(g);
  }

  private buildSpectatorCrowd(
    positions: Array<[number, number, number]>,
    quality: GraphicsQuality,
  ): void {
    const maxCount =
      quality === 'high'
        ? positions.length
        : quality === 'medium'
          ? Math.min(positions.length, 24)
          : Math.min(positions.length, 10);

    const torsoGeo = this.trackGeo(new THREE.CylinderGeometry(0.18, 0.21, 0.74, 8));
    const legsGeo = this.trackGeo(new THREE.CylinderGeometry(0.17, 0.15, 0.68, 8));
    const headGeo = this.trackGeo(new THREE.SphereGeometry(0.155, 10, 8));
    const hairGeo = this.trackGeo(
      new THREE.SphereGeometry(0.162, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
    );
    const armGeo = this.trackGeo(new THREE.CapsuleGeometry(0.055, 0.34, 4, 6));

    const shirtPalette = [
      0xef4444, 0x3b82f6, 0xf59e0b, 0x10b981, 0xec4899, 0x8b5cf6, 0xf97316, 0x06b6d4,
    ];
    const skinPalette = [0xd69a6f, 0xc7885e, 0xe2ad84, 0xb5744a];
    const pantsMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 }),
    );
    const hairMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x171412, roughness: 0.55 }),
    );
    const shirtMats = shirtPalette.map((c) =>
      this.trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 })),
    );
    const skinMats = skinPalette.map((c) =>
      this.trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.58 })),
    );

    for (let i = 0; i < maxCount; i++) {
      const [sx, sy, sz] = positions[i];
      const root = new THREE.Group();
      root.name = `Spectator_${i}`;
      const scale = 0.92 + (i % 4) * 0.055;
      root.position.set(sx, sy, sz);
      root.scale.setScalar(scale);
      root.lookAt(sx * 0.25, sy, 0);

      const legs = new THREE.Mesh(legsGeo, pantsMat);
      legs.position.y = 0.34;
      const torso = new THREE.Mesh(torsoGeo, shirtMats[i % shirtMats.length]);
      torso.position.y = 1.03;
      torso.castShadow = quality === 'high';
      const head = new THREE.Mesh(headGeo, skinMats[i % skinMats.length]);
      head.position.y = 1.58;
      const hair = new THREE.Mesh(hairGeo, hairMat);
      hair.position.set(0, 1.61, -0.01);

      const leftArm = new THREE.Group();
      leftArm.position.set(-0.24, 1.32, 0);
      const lArmMesh = new THREE.Mesh(armGeo, shirtMats[i % shirtMats.length]);
      lArmMesh.position.y = -0.18;
      leftArm.add(lArmMesh);

      const rightArm = new THREE.Group();
      rightArm.position.set(0.24, 1.32, 0);
      const rArmMesh = new THREE.Mesh(armGeo, shirtMats[i % shirtMats.length]);
      rArmMesh.position.y = -0.18;
      rightArm.add(rArmMesh);

      root.add(legs, torso, head, hair, leftArm, rightArm);
      this.container.add(root);
      this.spectators.push({
        root,
        leftArm,
        rightArm,
        baseY: sy,
        phase: i * 1.13,
        energy: 0.78 + (i % 3) * 0.18,
      });
    }
  }

  private addSkyDome(topHex: string, bottomHex: string): void {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, topHex);
    grad.addColorStop(0.55, bottomHex);
    grad.addColorStop(1, bottomHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Subtle twilight/night stars if skyTop is dark indigo
    const isNight = topHex.startsWith('#1') || topHex.startsWith('#2');
    if (isNight) {
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      for (let i = 0; i < 60; i++) {
        ctx.fillRect(Math.random() * 512, Math.random() * 98, 1.8, 1.8);
      }
    }

    // Soft atmospheric cloud wisps near upper horizon
    ctx.fillStyle = isNight ? 'rgba(251, 146, 60, 0.08)' : 'rgba(255, 255, 255, 0.14)';
    for (let i = 0; i < 24; i++) {
      const cx = (i / 24) * 512 + (Math.random() - 0.5) * 32;
      const cy = 62 + Math.random() * 68;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 34 + Math.random() * 38, 10 + Math.random() * 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const skyTex = this.trackTex(new THREE.CanvasTexture(canvas));
    skyTex.colorSpace = THREE.SRGBColorSpace;

    const sky = new THREE.Mesh(
      this.trackGeo(new THREE.SphereGeometry(56, 24, 16)),
      this.trackMat(
        new THREE.MeshBasicMaterial({
          map: skyTex,
          side: THREE.BackSide,
          fog: false,
        }),
      ),
    );
    this.container.add(sky);
  }

  private buildVolumetricLightBeams(arenaId: ArenaId): void {
    const beamColor =
      arenaId === 'SHIV_LEHARI'
        ? 0xfb923c
        : arenaId === 'ROYAL_COLOSSEUM'
          ? 0xfde047
          : arenaId === 'CAFE_SHOWDOWN'
            ? 0xfbbf24
            : 0xfff3d6;

    const beamGeo = this.trackGeo(
      new THREE.CylinderGeometry(0.45, 2.55, 10.2, 16, 1, true),
    );
    const beamMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: beamColor,
        transparent: true,
        opacity: arenaId === 'SHIV_LEHARI' ? 0.042 : 0.036,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );

    for (const bx of [-3.6, 0, 3.6]) {
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.set(bx, 4.9, -0.4);
      beam.rotation.z = bx * -0.045;
      this.container.add(beam);
    }
  }

  private buildTree(x: number, z: number, scale = 1): void {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.scale.setScalar(scale);

    const trunkMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x5b3a24, roughness: 0.9 }),
    );
    const leafMat1 = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x2f7d32, roughness: 0.78 }),
    );
    const leafMat2 = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x4caf50, roughness: 0.75 }),
    );

    const trunk = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(0.18, 0.3, 2.8, 8)),
      trunkMat,
    );
    trunk.position.y = 1.4;
    trunk.castShadow = true;
    group.add(trunk);

    const crowns: [number, number, number, number, boolean][] = [
      [0, 3.3, 0, 1.35, true],
      [-0.8, 2.9, 0.35, 0.95, false],
      [0.85, 2.85, -0.25, 1.0, false],
      [0.1, 4.1, -0.2, 0.85, false],
    ];
    for (const [cx, cy, cz, r, main] of crowns) {
      const foliage = new THREE.Mesh(
        this.trackGeo(new THREE.DodecahedronGeometry(r, 1)),
        main ? leafMat1 : leafMat2,
      );
      foliage.position.set(cx, cy, cz);
      foliage.castShadow = true;
      group.add(foliage);
    }

    this.container.add(group);
    this.animatedItems.push({
      obj: group,
      kind: 'sway',
      baseY: 0,
      baseVal: 0,
      phase: x * 0.7 + z,
    });
  }

  private buildStreetLamp(x: number, z: number, lit: boolean): void {
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    const poleMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.45,
        metalness: 0.65,
      }),
    );
    const pole = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 6.2, 10)),
      poleMat,
    );
    pole.position.y = 3.1;
    pole.castShadow = true;
    group.add(pole);

    const arm = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(0.1, 0.1, 1.3)),
      poleMat,
    );
    arm.position.set(0, 6.1, 0.55);
    group.add(arm);

    const bulb = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(0.32, 0.12, 0.5)),
      this.trackMat(
        new THREE.MeshStandardMaterial({
          color: lit ? 0xffedd5 : 0xe2e8f0,
          emissive: lit ? 0xffb347 : 0x000000,
          emissiveIntensity: lit ? 2.2 : 0,
        }),
      ),
    );
    bulb.position.set(0, 5.98, 1.05);
    group.add(bulb);

    if (lit) {
      const pl = new THREE.PointLight(0xffb454, 14, 14, 1.6);
      pl.position.set(0, 5.7, 1.05);
      group.add(pl);
    }

    this.container.add(group);
  }

  private addReactiveCrateOrCone(
    kind: 'cone' | 'chair' | 'stool' | 'bucket',
    x: number,
    z: number,
    colorHex: number,
  ): void {
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    const mainMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness: 0.45,
        metalness: 0.15,
      }),
    );
    const darkMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.55,
        metalness: 0.35,
      }),
    );

    if (kind === 'cone') {
      const base = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(0.5, 0.08, 0.5)),
        darkMat,
      );
      base.position.y = 0.04;
      const cone = new THREE.Mesh(
        this.trackGeo(new THREE.ConeGeometry(0.18, 0.65, 12)),
        mainMat,
      );
      cone.position.y = 0.38;
      cone.castShadow = true;
      group.add(base, cone);
      this.container.add(group);
      this.physics.registerDynamicProp(group, { x: 0.25, y: 0.34, z: 0.25 }, 1.2);
    } else if (kind === 'chair') {
      const seat = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(0.55, 0.06, 0.55)),
        mainMat,
      );
      seat.position.y = 0.46;
      seat.castShadow = true;
      const back = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(0.55, 0.5, 0.06)),
        mainMat,
      );
      back.position.set(0, 0.72, -0.24);
      back.castShadow = true;
      group.add(seat, back);
      const legGeo = this.trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.46, 6));
      for (const lx of [-0.22, 0.22]) {
        for (const lz of [-0.22, 0.22]) {
          const leg = new THREE.Mesh(legGeo, darkMat);
          leg.position.set(lx, 0.23, lz);
          group.add(leg);
        }
      }
      this.container.add(group);
      this.physics.registerDynamicProp(group, { x: 0.28, y: 0.42, z: 0.28 }, 2.2);
    } else if (kind === 'stool') {
      const top = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 0.48, 12)),
        mainMat,
      );
      top.position.y = 0.24;
      top.castShadow = true;
      group.add(top);
      this.container.add(group);
      this.physics.registerDynamicProp(group, { x: 0.26, y: 0.25, z: 0.26 }, 1.4);
    } else {
      // Mohalla bucket/crate
      const bucket = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.24, 0.18, 0.46, 12)),
        mainMat,
      );
      bucket.position.y = 0.23;
      bucket.castShadow = true;
      group.add(bucket);
      this.container.add(group);
      this.physics.registerDynamicProp(group, { x: 0.24, y: 0.24, z: 0.24 }, 1.5);
    }
  }

  // ============================================================
  // ARENA 1: DCI COACHING — OUTSIDE FIGHT
  // ============================================================
  private buildDCICoachingArena(quality: GraphicsQuality): void {
    // Extended outdoor asphalt road with PBR roughness variation
    const roadTex = this.createGroundTexture('asphalt');
    const road = new THREE.Mesh(
      this.trackGeo(new THREE.PlaneGeometry(58, 36)),
      this.trackMat(
        new THREE.MeshStandardMaterial({
          map: roadTex.map,
          roughnessMap: roadTex.roughnessMap,
          roughness: 0.9,
          metalness: 0.04,
        }),
      ),
    );
    road.rotation.x = -Math.PI / 2;
    road.receiveShadow = true;
    this.container.add(road);

    // Subtle white crosswalk / arena boundary markings on the street
    const markMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72 }),
    );
    for (let i = -2; i <= 2; i++) {
      const strip = new THREE.Mesh(
        this.trackGeo(new THREE.PlaneGeometry(0.45, 2.2)),
        markMat,
      );
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(-7.6 + i * 0.9, 0.014, 0.1);
      this.container.add(strip);
      const stripR = strip.clone();
      stripR.position.x = 7.6 + i * 0.9;
      this.container.add(stripR);
    }

    // Footpath curb behind combat lane
    const footpathMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.82 }),
    );
    const footpath = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(50, 0.18, 5.8)),
      footpathMat,
    );
    footpath.position.set(0, 0.09, -5.9);
    footpath.receiveShadow = true;
    this.container.add(footpath);

    // Striped yellow-black curb trim
    for (let x = -16; x <= 16; x += 1.4) {
      const curb = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(1.38, 0.2, 0.25)),
        this.trackMat(
          new THREE.MeshStandardMaterial({
            color: Math.round(x / 1.4) % 2 === 0 ? 0xfacc15 : 0x1e293b,
            roughness: 0.7,
          }),
        ),
      );
      curb.position.set(x, 0.1, -3.15);
      this.container.add(curb);
    }

    // Large DCI Coaching Institute Building
    const bldgMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf4ece1, roughness: 0.78 }),
    );
    const trimMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.55 }),
    );
    const glassMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        roughness: 0.14,
        metalness: 0.75,
      }),
    );

    const building = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(20, 9.8, 6)),
      bldgMat,
    );
    building.position.set(0, 4.9, -11.5);
    building.castShadow = true;
    building.receiveShadow = true;
    this.container.add(building);

    // Horizontal architectural bands & upper coaching balconies
    for (const bandY of [3.2, 6.4, 9.6]) {
      const band = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(20.4, 0.35, 6.35)),
        trimMat,
      );
      band.position.set(0, bandY, -11.5);
      this.container.add(band);
    }

    const winGeo = this.trackGeo(new THREE.BoxGeometry(1.8, 1.5, 0.15));
    const frameGeo = this.trackGeo(new THREE.BoxGeometry(2.0, 1.7, 0.1));
    const frameMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 }),
    );
    for (const floorY of [4.8, 7.9]) {
      for (let wx = -7.5; wx <= 7.5; wx += 3.0) {
        const frame = new THREE.Mesh(frameGeo, frameMat);
        frame.position.set(wx, floorY, -8.46);
        const glass = new THREE.Mesh(winGeo, glassMat);
        glass.position.set(wx, floorY, -8.42);
        this.container.add(frame, glass);
      }
    }

    // Flanking Neighbouring Multi-Story Coaching Campus & Bookshop Buildings
    const neighborSpecs = [
      { x: -16.2, z: -10.8, w: 9.2, h: 8.2, col: 0xe7d7c1, sign: 'TOPPER BOOK DEPOT & XEROX', bg: '#7c2d12' },
      { x: 16.2, z: -10.8, w: 9.2, h: 8.6, col: 0xdce7f5, sign: 'SCHOLARS HOSTEL & LIBRARY', bg: '#0f766e' },
    ];
    for (const n of neighborSpecs) {
      const nb = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(n.w, n.h, 5.6)),
        this.trackMat(new THREE.MeshStandardMaterial({ color: n.col, roughness: 0.8 })),
      );
      nb.position.set(n.x, n.h / 2, n.z);
      nb.castShadow = true;
      nb.receiveShadow = true;
      this.container.add(nb);

      const nSignTex = this.createSignTexture(
        [{ text: n.sign, font: 'bold 42px "Segoe UI", sans-serif', color: '#ffffff', y: 128 }],
        n.bg,
        '#fde047',
      );
      const nSign = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(6.8, 1.2, 0.2)),
        this.trackMat(new THREE.MeshStandardMaterial({ map: nSignTex, roughness: 0.45 })),
      );
      nSign.position.set(n.x, 3.6, n.z + 2.86);
      this.container.add(nSign);

      for (const wy of [5.4, 7.2]) {
        for (const wx of [n.x - 2.2, n.x + 2.2]) {
          const w = new THREE.Mesh(winGeo, glassMat);
          w.position.set(wx, wy, n.z + 2.84);
          this.container.add(w);
        }
      }
    }

    // Main DCI COACHING INSTITUTE Rooftop & Facade Signboard
    const signTex = this.createSignTexture(
      [
        {
          text: 'DCI COACHING INSTITUTE',
          font: 'bold 64px "Segoe UI", sans-serif',
          color: '#ffffff',
          y: 105,
        },
        {
          text: 'JEE  ·  NEET  ·  FOUNDATION  ·  EXCELLENCE',
          font: 'bold 34px "Segoe UI", sans-serif',
          color: '#fde047',
          y: 185,
        },
      ],
      '#1e3a8a',
      '#facc15',
    );
    const signMesh = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(11.6, 2.3, 0.28)),
      this.trackMat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4 })),
    );
    signMesh.position.set(0, 11.1, -8.6);
    this.container.add(signMesh);

    // Campus Compound Wall & Prominent Open Entrance Gate
    const wallMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.8 }),
    );
    const leftWall = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(8.5, 2.0, 0.45)),
      wallMat,
    );
    leftWall.position.set(-8.2, 1.0, -6.4);
    leftWall.castShadow = true;
    const rightWall = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(8.5, 2.0, 0.45)),
      wallMat,
    );
    rightWall.position.set(8.2, 1.0, -6.4);
    rightWall.castShadow = true;
    this.container.add(leftWall, rightWall);

    // Gate pillars & overhead welcome arch
    const pillarGeo = this.trackGeo(new THREE.BoxGeometry(0.9, 3.9, 0.9));
    const lPillar = new THREE.Mesh(pillarGeo, trimMat);
    lPillar.position.set(-3.6, 1.95, -6.4);
    lPillar.castShadow = true;
    const rPillar = new THREE.Mesh(pillarGeo, trimMat);
    rPillar.position.set(3.6, 1.95, -6.4);
    rPillar.castShadow = true;
    this.container.add(lPillar, rPillar);

    const archSignTex = this.createSignTexture(
      [
        {
          text: 'WELCOME TO DCI COACHING — MAIN GATE',
          font: 'bold 42px "Segoe UI", sans-serif',
          color: '#ffffff',
          y: 128,
        },
      ],
      '#0f172a',
      '#38bdf8',
    );
    const gateArch = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(8.2, 1.05, 0.5)),
      this.trackMat(
        new THREE.MeshStandardMaterial({ map: archSignTex, roughness: 0.45 }),
      ),
    );
    gateArch.position.set(0, 4.15, -6.4);
    this.container.add(gateArch);

    // Open iron gate leaves folded back
    const ironMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.4,
        metalness: 0.7,
      }),
    );
    for (const side of [-1, 1]) {
      const leaf = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(2.6, 2.5, 0.12)),
        ironMat,
      );
      leaf.position.set(side * 3.8, 1.25, -7.7);
      leaf.rotation.y = side * 1.15;
      this.container.add(leaf);
    }

    // Student Parking Bay: Parked Indian Scooters & Bicycles along the compound wall!
    this.buildScooter(-9.2, -4.6, 0.35, 0xdc2626);
    this.buildScooter(-7.5, -4.7, 0.28, 0x2563eb);
    this.buildBicycle(-11.2, -4.8, 0.22, 0x16a34a);
    this.buildScooter(9.0, -4.6, -0.32, 0xf59e0b);
    this.buildBicycle(10.8, -4.75, -0.25, 0x0284c7);

    // Trees, street lamps, and interactive traffic cones
    this.buildTree(-12.2, -5.8, 1.15);
    this.buildTree(12.4, -5.8, 1.2);
    this.buildTree(-16.5, -6.8, 1.25);
    this.buildTree(16.8, -6.8, 1.25);
    this.buildStreetLamp(-8.5, -3.7, false);
    this.buildStreetLamp(8.5, -3.7, false);

    // Surrounding background skyline city blocks behind coaching street
    const bgCityMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88 }),
    );
    for (const [bx, bz, bw, bh] of [
      [-18, -22, 10, 15],
      [-6, -24, 9, 18],
      [7, -23, 10, 16],
      [19, -21, 9, 14],
    ] as const) {
      const tower = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(bw, bh, 7)),
        bgCityMat,
      );
      tower.position.set(bx, bh / 2, bz);
      this.container.add(tower);
    }

    // Cheering coaching students & bystanders packed along footpath and gate courtyard
    this.buildSpectatorCrowd(
      [
        [-6.2, 0.18, -4.2],
        [-5.1, 0.18, -4.6],
        [-4.2, 0.18, -4.1],
        [-2.8, 0.18, -4.9],
        [-1.6, 0.18, -5.2],
        [-0.4, 0.18, -5.3],
        [0.8, 0.18, -5.2],
        [2.0, 0.18, -4.9],
        [3.1, 0.18, -4.8],
        [4.3, 0.18, -4.1],
        [5.3, 0.18, -4.6],
        [6.4, 0.18, -4.2],
        [-8.0, 0.18, -5.6],
        [8.0, 0.18, -5.6],
        [-9.8, 0.18, -3.5],
        [9.8, 0.18, -3.5],
      ],
      quality,
    );

    // Interactive Rapier props near perimeter
    this.addReactiveCrateOrCone('cone', -5.6, -2.1, 0xf97316);
    this.addReactiveCrateOrCone('cone', 5.6, -2.1, 0xf97316);
    this.addReactiveCrateOrCone('stool', -6.3, -2.6, 0x2563eb);
  }

  // ============================================================
  // ARENA 2: CAFE SHOWDOWN
  // ============================================================
  private buildCafeShowdownArena(quality: GraphicsQuality): void {
    // Warm varnished herringbone cafe floor with PBR roughness variation
    const woodTex = this.createGroundTexture('cafe_wood');
    const floor = new THREE.Mesh(
      this.trackGeo(new THREE.PlaneGeometry(30, 24)),
      this.trackMat(
        new THREE.MeshStandardMaterial({
          map: woodTex.map,
          roughnessMap: woodTex.roughnessMap,
          roughness: 0.52,
          metalness: 0.08,
        }),
      ),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.container.add(floor);

    // Warm brick/wood interior framing with OPEN window cutouts revealing exterior street!
    const wallMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x3b2820, roughness: 0.82 }),
    );
    const trimWood = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.48 }),
    );
    const glassPaneMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xdbeafe,
        transparent: true,
        opacity: 0.22,
        roughness: 0.08,
        metalness: 0.25,
      }),
    );

    // Segmented back wall so left & right large cafe windows genuinely look OUTSIDE onto the street!
    const centerWall = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(10.4, 8.6, 0.5)),
      wallMat,
    );
    centerWall.position.set(0, 4.3, -7.2);
    centerWall.receiveShadow = true;
    this.container.add(centerWall);

    // Low wainscot & upper lintel around large left/right exterior windows
    for (const side of [-1, 1] as const) {
      const wx = side * 8.1;
      const lowerWall = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(5.8, 1.5, 0.5)),
        wallMat,
      );
      lowerWall.position.set(wx, 0.75, -7.2);
      const upperWall = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(5.8, 2.7, 0.5)),
        wallMat,
      );
      upperWall.position.set(wx, 7.25, -7.2);
      const cornerPillar = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(1.0, 8.6, 0.55)),
        wallMat,
      );
      cornerPillar.position.set(side * 11.4, 4.3, -7.2);

      // Transparent cafe window glass + wooden mullions
      const glass = new THREE.Mesh(
        this.trackGeo(new THREE.PlaneGeometry(5.6, 4.4)),
        glassPaneMat,
      );
      glass.position.set(wx, 3.7, -7.15);
      const vBar = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(0.14, 4.5, 0.16)),
        trimWood,
      );
      vBar.position.set(wx, 3.7, -7.1);
      const hBar = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(5.8, 0.14, 0.16)),
        trimWood,
      );
      hBar.position.set(wx, 3.7, -7.1);
      this.container.add(lowerWall, upperWall, cornerPillar, glass, vBar, hBar);
    }

    // EXTERIOR STREET SCENE visible through Cafe Showdown's large windows!
    const extStreet = new THREE.Mesh(
      this.trackGeo(new THREE.PlaneGeometry(40, 14)),
      this.trackMat(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.88 })),
    );
    extStreet.rotation.x = -Math.PI / 2;
    extStreet.position.set(0, -0.02, -14.5);
    this.container.add(extStreet);

    // Across-the-street warm sunset buildings & trees seen through glass
    const extCols = [0xf5d0a9, 0xd97757, 0xe2e8f0, 0xfde68a];
    for (let i = 0; i < 4; i++) {
      const eb = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(7.2, 8.5 + (i % 2) * 2.2, 4.0)),
        this.trackMat(new THREE.MeshStandardMaterial({ color: extCols[i], roughness: 0.85 })),
      );
      eb.position.set(-12 + i * 8, 4.4, -19.5);
      this.container.add(eb);
    }
    this.buildTree(-8.6, -11.5, 1.05);
    this.buildTree(8.6, -11.5, 1.1);
    this.buildStreetLamp(-6.2, -10.8, true);
    this.buildStreetLamp(6.2, -10.8, true);

    const leftWall = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(0.5, 8.6, 16)),
      wallMat,
    );
    leftWall.position.set(-11.8, 4.3, 0);
    const rightWall = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(0.5, 8.6, 16)),
      wallMat,
    );
    rightWall.position.set(11.8, 4.3, 0);
    this.container.add(leftWall, rightWall);

    // Central Espresso Counter, Coffee Machine, Cups & Pastry Display
    const counter = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(8.4, 1.32, 1.65)),
      trimWood,
    );
    counter.position.set(0, 0.66, -5.2);
    counter.castShadow = true;
    counter.receiveShadow = true;
    this.container.add(counter);

    const marbleTop = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(8.6, 0.12, 1.85)),
      this.trackMat(
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 }),
      ),
    );
    marbleTop.position.set(0, 1.35, -5.2);
    this.container.add(marbleTop);

    const chromeMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.16,
        metalness: 0.92,
      }),
    );
    const espressoBody = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(1.35, 0.96, 0.85)),
      chromeMat,
    );
    espressoBody.position.set(-1.8, 1.88, -5.2);
    espressoBody.castShadow = true;
    this.container.add(espressoBody);

    // Stacked ceramic coffee cups on counter
    const cupMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.25 }),
    );
    const cupGeo = this.trackGeo(new THREE.CylinderGeometry(0.08, 0.06, 0.14, 10));
    for (let c = 0; c < 4; c++) {
      const cup = new THREE.Mesh(cupGeo, cupMat);
      cup.position.set(-0.2 + c * 0.24, 1.48, -5.1);
      this.container.add(cup);
    }

    // Glass pastry display case with warm pastries inside
    const glassCase = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(1.9, 0.86, 0.92)),
      this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xe0f2fe,
          transparent: true,
          opacity: 0.34,
          roughness: 0.1,
          metalness: 0.2,
        }),
      ),
    );
    glassCase.position.set(2.0, 1.82, -5.2);
    this.container.add(glassCase);

    const pastryMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xc26d27, roughness: 0.65 }),
    );
    for (let p = -1; p <= 1; p++) {
      const cake = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.16, 0.18, 0.16, 10)),
        pastryMat,
      );
      cake.position.set(2.0 + p * 0.45, 1.54, -5.2);
      this.container.add(cake);
    }

    // Chalkboard Menu Board
    const menuTex = this.createSignTexture(
      [
        {
          text: 'CAFE SHOWDOWN — BREW BAR',
          font: 'bold 46px "Segoe UI", sans-serif',
          color: '#fde047',
          y: 66,
        },
        {
          text: 'MASALA CHAI  ₹40   ·   COLD COFFEE  ₹120',
          font: 'bold 34px "Segoe UI", sans-serif',
          color: '#f8fafc',
          y: 138,
        },
        {
          text: 'CHEESE MAGGI  ₹90   ·   BROWNIE SHAKE  ₹150',
          font: 'bold 32px "Segoe UI", sans-serif',
          color: '#cbd5e1',
          y: 202,
        },
      ],
      '#141a18',
      '#b45309',
    );
    const menuBoard = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(6.6, 2.25, 0.14)),
      this.trackMat(new THREE.MeshStandardMaterial({ map: menuTex, roughness: 0.7 })),
    );
    menuBoard.position.set(0, 4.15, -6.88);
    this.container.add(menuBoard);

    // Warm Hanging Edison Pendant Lights & decorative string bulbs
    const cordMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.6 }),
    );
    const bulbMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xffaa33,
        emissiveIntensity: 2.5,
      }),
    );
    for (const px of [-5.2, -1.8, 1.8, 5.2]) {
      const cord = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 2.5, 6)),
        cordMat,
      );
      cord.position.set(px, 6.4, -3.2);
      const shade = new THREE.Mesh(
        this.trackGeo(new THREE.ConeGeometry(0.42, 0.35, 14, 1, true)),
        this.trackMat(
          new THREE.MeshStandardMaterial({
            color: 0x1e1b18,
            metalness: 0.7,
            roughness: 0.3,
            side: THREE.DoubleSide,
          }),
        ),
      );
      shade.position.set(px, 5.15, -3.2);
      const bulb = new THREE.Mesh(
        this.trackGeo(new THREE.SphereGeometry(0.14, 10, 10)),
        bulbMat,
      );
      bulb.position.set(px, 5.02, -3.2);
      this.container.add(cord, shade, bulb);
    }

    const warmCenter = new THREE.PointLight(0xffb55a, 18, 22, 1.5);
    warmCenter.position.set(0, 5.1, -2.5);
    this.container.add(warmCenter);
    this.animatedItems.push({
      obj: warmCenter,
      kind: 'flicker',
      baseY: 5.1,
      baseVal: 18,
      phase: 0,
    });

    // Potted decorative indoor plants in corners
    for (const px of [-9.4, 9.4]) {
      const pot = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.42, 0.3, 0.65, 12)),
        this.trackMat(
          new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.75 }),
        ),
      );
      pot.position.set(px, 0.32, -5.4);
      const bush = new THREE.Mesh(
        this.trackGeo(new THREE.DodecahedronGeometry(0.75, 1)),
        this.trackMat(
          new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.65 }),
        ),
      );
      bush.position.set(px, 1.15, -5.4);
      this.container.add(pot, bush);
    }

    // Cafe tables & interactive Rapier chairs around perimeter
    for (const tx of [-7.4, 7.4]) {
      const table = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.72, 0.72, 0.08, 16)),
        trimWood,
      );
      table.position.set(tx, 0.85, -3.2);
      table.castShadow = true;
      const tLeg = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.08, 0.32, 0.85, 10)),
        cordMat,
      );
      tLeg.position.set(tx, 0.42, -3.2);
      this.container.add(table, tLeg);
    }

    this.addReactiveCrateOrCone('chair', -6.0, -2.3, 0x92400e);
    this.addReactiveCrateOrCone('chair', 6.0, -2.3, 0x92400e);
    this.addReactiveCrateOrCone('stool', -5.2, -3.3, 0xd97706);
    this.addReactiveCrateOrCone('stool', 5.2, -3.3, 0xd97706);

    // Lively cafe patrons inside by the walls and visible cheering on the sunlit outdoor street patio
    this.buildSpectatorCrowd(
      [
        [-8.6, 0, -4.6],
        [-7.2, 0, -5.1],
        [-5.8, 0, -5.2],
        [5.8, 0, -5.2],
        [7.2, 0, -5.1],
        [8.6, 0, -4.6],
        [-4.2, 0, -9.2],
        [-2.0, 0, -9.4],
        [2.0, 0, -9.4],
        [4.2, 0, -9.2],
      ],
      quality,
    );
  }

  // ============================================================
  // ARENA 3: SHIV LEHARI STREET FIGHT
  // ============================================================
  private buildShivLehariStreetArena(quality: GraphicsQuality): void {
    const streetTex = this.createGroundTexture('street_pave');
    const road = new THREE.Mesh(
      this.trackGeo(new THREE.PlaneGeometry(58, 36)),
      this.trackMat(
        new THREE.MeshStandardMaterial({
          map: streetTex.map,
          roughnessMap: streetTex.roughnessMap,
          roughness: 0.82,
          metalness: 0.08,
        }),
      ),
    );
    road.rotation.x = -Math.PI / 2;
    road.receiveShadow = true;
    this.container.add(road);

    // Raised footpath along the lively food street
    const footpath = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(46, 0.2, 5.4)),
      this.trackMat(
        new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.84 }),
      ),
    );
    footpath.position.set(0, 0.1, -5.8);
    footpath.receiveShadow = true;
    this.container.add(footpath);

    const railMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.7 }),
    );
    const upperWinMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.72,
      }),
    );

    // Dense 5-shop Indian street-food neighbourhood with upper balconies & lit residential windows
    const shopSpecs = [
      {
        x: -14.8,
        w: 6.2,
        h: 7.4,
        color: 0x7c2d12,
        title: 'DESI KACHORI & JALEBI',
        sub: 'GARAM KACHORI · SAMOSA · LASSI',
        bg: '#9a3412',
        border: '#fde047',
        awning: 0xf97316,
      },
      {
        x: -8.0,
        w: 6.4,
        h: 7.8,
        color: 0x9a3412,
        title: 'CHATPATTA CHAAT BHANDAR',
        sub: 'GOLGAPPE · ALOO TIKKI · PAV BHAJI',
        bg: '#7c2d12',
        border: '#facc15',
        awning: 0xef4444,
      },
      {
        x: 0,
        w: 7.6,
        h: 8.8,
        color: 0x1e293b,
        title: 'SHIV LEHARI STREET CAFE',
        sub: 'KULLAD CHAI · BUN MASKA · COLD COFFEE',
        bg: '#312e81',
        border: '#fb7185',
        awning: 0xf59e0b,
      },
      {
        x: 8.0,
        w: 6.4,
        h: 7.5,
        color: 0x0f766e,
        title: 'MOMOS & ROLLS POINT',
        sub: 'TANDOORI MOMOS · KATHI ROLLS',
        bg: '#115e59',
        border: '#2dd4bf',
        awning: 0x10b981,
      },
      {
        x: 14.8,
        w: 6.2,
        h: 7.2,
        color: 0x4c1d95,
        title: 'SHARMA SODA & ICE CREAM',
        sub: 'MASALA SHIKANJI · KULFI FALOODA',
        bg: '#581c87',
        border: '#38bdf8',
        awning: 0x3b82f6,
      },
    ];

    for (const s of shopSpecs) {
      const bldg = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(s.w, s.h, 5.0)),
        this.trackMat(
          new THREE.MeshStandardMaterial({ color: s.color, roughness: 0.8 }),
        ),
      );
      bldg.position.set(s.x, s.h / 2, -9.2);
      bldg.castShadow = true;
      bldg.receiveShadow = true;
      this.container.add(bldg);

      // Glowing shopfront window
      const win = new THREE.Mesh(
        this.trackGeo(new THREE.PlaneGeometry(s.w * 0.72, 2.2)),
        this.trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xffe4b5,
            emissive: 0xff9f43,
            emissiveIntensity: 0.95,
          }),
        ),
      );
      win.position.set(s.x, 1.9, -6.68);
      this.container.add(win);

      // Upper residential balcony + lit windows
      const balcSlab = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(s.w * 0.76, 0.16, 0.9)),
        railMat,
      );
      balcSlab.position.set(s.x, 5.55, -6.3);
      const balcRail = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(s.w * 0.76, 0.08, 0.08)),
        railMat,
      );
      balcRail.position.set(s.x, 6.25, -5.88);
      this.container.add(balcSlab, balcRail);

      for (const wx of [-s.w * 0.22, s.w * 0.22]) {
        const uw = new THREE.Mesh(
          this.trackGeo(new THREE.PlaneGeometry(1.2, 1.35)),
          upperWinMat,
        );
        uw.position.set(s.x + wx, 6.55, -6.68);
        this.container.add(uw);
      }

      // Slanted street awning
      const awning = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(s.w * 0.92, 0.14, 1.7)),
        this.trackMat(
          new THREE.MeshStandardMaterial({ color: s.awning, roughness: 0.65 }),
        ),
      );
      awning.position.set(s.x, 3.25, -6.0);
      awning.rotation.x = 0.26;
      this.container.add(awning);

      // Glowing shop signboard
      const tex = this.createSignTexture(
        [
          {
            text: s.title,
            font: 'bold 50px "Segoe UI", sans-serif',
            color: '#ffffff',
            y: 100,
          },
          {
            text: s.sub,
            font: 'bold 28px "Segoe UI", sans-serif',
            color: '#fde047',
            y: 180,
          },
        ],
        s.bg,
        s.border,
      );
      const sign = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(s.w * 0.88, 1.5, 0.2)),
        this.trackMat(
          new THREE.MeshStandardMaterial({
            map: tex,
            emissiveMap: tex,
            emissive: new THREE.Color(0xffffff),
            emissiveIntensity: 0.45,
          }),
        ),
      );
      sign.position.set(s.x, 4.45, -6.58);
      this.container.add(sign);

      // Street food stall counter outside
      const stall = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(3.2, 1.1, 1.1)),
        this.trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xd97706,
            roughness: 0.48,
            metalness: 0.32,
          }),
        ),
      );
      stall.position.set(s.x, 0.72, -5.2);
      stall.castShadow = true;
      this.container.add(stall);

      // Rising sizzling steam puffs
      if (Math.abs(s.x) <= 9) {
        const steam = new THREE.Mesh(
          this.trackGeo(new THREE.SphereGeometry(0.24, 8, 8)),
          this.trackMat(
            new THREE.MeshBasicMaterial({
              color: 0xffffff,
              transparent: true,
              opacity: 0.28,
              depthWrite: false,
            }),
          ),
        );
        steam.position.set(s.x + 0.4, 1.5, -5.1);
        this.container.add(steam);
        this.animatedItems.push({
          obj: steam,
          kind: 'steam',
          baseY: 1.5,
          baseVal: 0,
          phase: s.x,
        });
      }
    }

    // Overhead festive warm fairy-light string garlands
    const bulbGeo = this.trackGeo(new THREE.SphereGeometry(0.11, 8, 8));
    const bulbColors = [0xfef08a, 0xfb7185, 0x38bdf8, 0xf97316];
    for (let i = 0; i <= 18; i++) {
      const t = i / 18;
      const x = THREE.MathUtils.lerp(-13, 13, t);
      const sag = Math.sin(t * Math.PI) * 1.15;
      const col = bulbColors[i % bulbColors.length];
      const bulb = new THREE.Mesh(
        bulbGeo,
        this.trackMat(
          new THREE.MeshStandardMaterial({
            color: col,
            emissive: col,
            emissiveIntensity: 2.2,
          }),
        ),
      );
      bulb.position.set(x, 6.2 - sag, -4.4);
      this.container.add(bulb);
    }

    this.buildStreetLamp(-10.5, -3.6, true);
    this.buildStreetLamp(10.5, -3.6, true);
    this.buildScooter(-12.2, -3.9, 0.3, 0x38bdf8);

    // Lively evening street-food Spectators cheering from footpath & upper shop balconies!
    this.buildSpectatorCrowd(
      [
        [-9.4, 0.2, -4.1],
        [-6.5, 0.2, -4.3],
        [-5.2, 0.2, -4.0],
        [-3.4, 0.2, -4.5],
        [-1.8, 0.2, -4.3],
        [1.8, 0.2, -4.3],
        [3.5, 0.2, -4.5],
        [5.2, 0.2, -4.0],
        [6.6, 0.2, -4.3],
        [9.4, 0.2, -4.1],
        [-11.2, 0.2, -4.6],
        [11.2, 0.2, -4.6],
        // Upper balcony onlookers cheering from above the market
        [-8.0, 5.63, -6.28],
        [-6.8, 5.63, -6.28],
        [-0.9, 5.63, -6.28],
        [0.9, 5.63, -6.28],
        [6.8, 5.63, -6.28],
        [8.0, 5.63, -6.28],
      ],
      quality,
    );

    // Interactive street stools
    this.addReactiveCrateOrCone('stool', -5.8, -2.3, 0xef4444);
    this.addReactiveCrateOrCone('stool', -4.8, -2.8, 0x3b82f6);
    this.addReactiveCrateOrCone('stool', 5.8, -2.3, 0x22c55e);
    this.addReactiveCrateOrCone('stool', 6.4, -2.9, 0xf59e0b);
  }

  // ============================================================
  // ARENA 4: BALCHANDPARA — MOHALLA GROUND
  // MANDATORY WALL TEXT: "DHai Din Ka Jhopara"
  // ============================================================
  private buildBalchandparaMohallaArena(quality: GraphicsQuality): void {
    // Open packed-earth & stone mohalla courtyard ground with PBR roughness variation
    const groundTex = this.createGroundTexture('mohalla_earth');
    const ground = new THREE.Mesh(
      this.trackGeo(new THREE.PlaneGeometry(58, 38)),
      this.trackMat(
        new THREE.MeshStandardMaterial({
          map: groundTex.map,
          roughnessMap: groundTex.roughnessMap,
          roughness: 0.92,
        }),
      ),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.container.add(ground);

    // Crisp painted chalk fighting ring circle on the mohalla ground
    const ringMark = new THREE.Mesh(
      this.trackGeo(new THREE.RingGeometry(4.2, 4.45, 48)),
      this.trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xfef3c7,
          transparent: true,
          opacity: 0.42,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      ),
    );
    ringMark.rotation.x = -Math.PI / 2;
    ringMark.position.set(0, 0.015, 0);
    this.container.add(ringMark);

    const doorMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x5c361d, roughness: 0.72 }),
    );
    const shutterMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.6 }),
    );
    const ironMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1f2937,
        roughness: 0.45,
        metalness: 0.68,
      }),
    );
    const tankMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.5 }),
    );

    const buildMohallaHouse = (
      x: number,
      z: number,
      w: number,
      h: number,
      d: number,
      wallHex: number,
      hasMandatoryText = false,
      rotY = 0,
    ) => {
      const house = new THREE.Group();
      house.position.set(x, 0, z);
      house.rotation.y = rotY;

      const wallMat = this.trackMat(
        new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.85 }),
      );
      const body = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(w, h, d)),
        wallMat,
      );
      body.position.y = h / 2;
      body.castShadow = true;
      body.receiveShadow = true;
      house.add(body);

      // Rooftop parapet wall
      const parapet = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(w + 0.2, 0.75, d + 0.2)),
        this.trackMat(
          new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 }),
        ),
      );
      parapet.position.y = h + 0.35;
      house.add(parapet);

      // Iconic black cylindrical rooftop water tank
      const tank = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.55, 0.55, 1.0, 12)),
        tankMat,
      );
      tank.position.set(w * 0.24, h + 1.15, 0);
      house.add(tank);

      // Ground-floor carved wooden doorway & threshold step
      const door = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(1.3, 2.35, 0.16)),
        doorMat,
      );
      door.position.set(-w * 0.28, 1.18, d / 2 + 0.04);
      house.add(door);

      const step = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(1.65, 0.18, 0.55)),
        this.trackMat(new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.85 })),
      );
      step.position.set(-w * 0.28, 0.09, d / 2 + 0.28);
      house.add(step);

      // Upper-floor shuttered windows
      for (const wx of [-w * 0.24, w * 0.24]) {
        const win = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(1.15, 1.25, 0.14)),
          shutterMat,
        );
        win.position.set(wx, h * 0.74, d / 2 + 0.04);
        house.add(win);
      }

      // Iron-grilled balcony overhang (raised cleanly above wall text on hero house!)
      const balcY = hasMandatoryText ? h * 0.64 : h * 0.55;
      const slab = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(w * 0.72, 0.16, 1.05)),
        this.trackMat(
          new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.8 }),
        ),
      );
      slab.position.set(0, balcY, d / 2 + 0.5);
      house.add(slab);

      const railTop = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(w * 0.72, 0.08, 0.08)),
        ironMat,
      );
      railTop.position.set(0, balcY + 0.82, d / 2 + 0.98);
      house.add(railTop);

      for (let rx = -w * 0.32; rx <= w * 0.32; rx += 0.45) {
        const bar = new THREE.Mesh(
          this.trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.8, 6)),
          ironMat,
        );
        bar.position.set(rx, balcY + 0.42, d / 2 + 0.98);
        house.add(bar);
      }

      // HERO 3D EXTERIOR HOUSE WALL LANDMARK: "ढाई दिन का झोपड़ा"
      // Large, dark-lettered, golden-highlighted Hindi plaque mounted cleanly across the central hero wall
      if (hasMandatoryText) {
        const canvas = document.createElement('canvas');
        canvas.width = 1536;
        canvas.height = 420;
        const ctx = canvas.getContext('2d')!;

        // Bright golden-amber highlighted backdrop so the dark Hindi title pops sharply from any angle
        const bgGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
        bgGrad.addColorStop(0, '#fef08a');
        bgGrad.addColorStop(0.5, '#fde047');
        bgGrad.addColorStop(1, '#f59e0b');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Warm center spotlight halo highlight
        const glowGrad = ctx.createRadialGradient(
          canvas.width / 2,
          canvas.height / 2,
          40,
          canvas.width / 2,
          canvas.height / 2,
          680,
        );
        glowGrad.addColorStop(0, 'rgba(255, 255, 255, 0.58)');
        glowGrad.addColorStop(0.65, 'rgba(255, 248, 210, 0.18)');
        glowGrad.addColorStop(1, 'rgba(120, 53, 15, 0.22)');
        ctx.fillStyle = glowGrad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Heavy dark outer & inner heritage border
        ctx.strokeStyle = '#0f0603';
        ctx.lineWidth = 24;
        ctx.strokeRect(14, 14, canvas.width - 28, canvas.height - 28);

        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 6;
        ctx.strokeRect(36, 36, canvas.width - 72, canvas.height - 72);

        // Corner accent blocks
        const cornerPts: [number, number][] = [
          [44, 44],
          [canvas.width - 66, 44],
          [44, canvas.height - 66],
          [canvas.width - 66, canvas.height - 66],
        ];
        ctx.fillStyle = '#1c0a04';
        for (const [cx, cy] of cornerPts) {
          ctx.fillRect(cx, cy, 22, 22);
        }

        // Large, ultra-dark bold Hindi Devanagari lettering
        const hindiTitle = 'ढाई दिन का झोपड़ा';
        let fontSize = 156;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        while (fontSize > 96) {
          ctx.font = `900 ${fontSize}px "Noto Sans Devanagari", "Nirmala UI", "Mangal", "Kohinoor Devanagari", "Devanagari Sangam MN", sans-serif`;
          if (ctx.measureText(hindiTitle).width <= canvas.width - 150) break;
          fontSize -= 6;
        }

        ctx.save();
        ctx.shadowColor = 'rgba(255, 251, 235, 0.9)';
        ctx.shadowBlur = 12;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#090402';
        ctx.lineWidth = 4;
        ctx.strokeText(hindiTitle, canvas.width / 2, canvas.height / 2 + 8);
        ctx.fillStyle = '#090402';
        ctx.fillText(hindiTitle, canvas.width / 2, canvas.height / 2 + 8);
        ctx.restore();

        const wallSignTex = this.trackTex(new THREE.CanvasTexture(canvas));
        wallSignTex.colorSpace = THREE.SRGBColorSpace;

        // Raised dark 3D wooden/iron backing frame for strong contrast against the warm plaster wall
        const frameBacking = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(7.68, 2.28, 0.12)),
          this.trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x110804,
              roughness: 0.45,
              metalness: 0.28,
            }),
          ),
        );
        frameBacking.position.set(0, 3.68, d / 2 + 0.05);
        frameBacking.castShadow = true;
        house.add(frameBacking);

        const wallSignMesh = new THREE.Mesh(
          this.trackGeo(new THREE.PlaneGeometry(7.4, 2.04)),
          this.trackMat(
            new THREE.MeshStandardMaterial({
              map: wallSignTex,
              emissiveMap: wallSignTex,
              emissive: new THREE.Color(0xfff3c4),
              emissiveIntensity: 0.34,
              roughness: 0.56,
              polygonOffset: true,
              polygonOffsetFactor: -2,
              polygonOffsetUnits: -2,
            }),
          ),
        );
        wallSignMesh.name = 'MandatoryWallText_DhaiDinKaJhopara';
        wallSignMesh.position.set(0, 3.68, d / 2 + 0.125);
        house.add(wallSignMesh);

        // Two warm heritage highlight sconces above the signboard
        const sconceMat = this.trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xfde047,
            emissive: 0xf59e0b,
            emissiveIntensity: 1.4,
            roughness: 0.25,
          }),
        );
        for (const sx of [-2.45, 2.45]) {
          const bracket = new THREE.Mesh(
            this.trackGeo(new THREE.BoxGeometry(0.14, 0.1, 0.28)),
            ironMat,
          );
          bracket.position.set(sx, 4.86, d / 2 + 0.16);
          const bulb = new THREE.Mesh(
            this.trackGeo(new THREE.SphereGeometry(0.11, 10, 8)),
            sconceMat,
          );
          bulb.position.set(sx, 4.8, d / 2 + 0.3);
          house.add(bracket, bulb);
        }

        const wallGlow = new THREE.PointLight(0xffd27d, 1.4, 9.0, 1.5);
        wallGlow.position.set(0, 4.55, d / 2 + 1.2);
        house.add(wallGlow);
      }

      this.container.add(house);
    };

    // Central hero mohalla house with large highlighted "ढाई दिन का झोपड़ा" wall text
    buildMohallaHouse(0, -10.2, 8.6, 8.0, 5.0, 0xf5d0a9, true, 0);
    // Flanking mohalla houses lining the main street
    buildMohallaHouse(-9.6, -9.2, 6.4, 7.0, 4.8, 0xd97757, false, 0);
    buildMohallaHouse(9.6, -9.2, 6.4, 7.4, 4.8, 0x93c5fd, false, 0);
    // Side-alley residential houses enclosing the left & right flanks of the mohalla!
    buildMohallaHouse(-14.6, -3.5, 6.0, 6.6, 4.6, 0xfde68a, false, Math.PI * 0.42);
    buildMohallaHouse(14.6, -3.5, 6.0, 6.8, 4.6, 0xfca5a5, false, -Math.PI * 0.42);
    // Deeper narrow-alley houses visible behind gaps
    buildMohallaHouse(-5.4, -18.5, 5.4, 8.2, 4.4, 0xfde68a, false, 0);
    buildMohallaHouse(5.4, -18.5, 5.4, 7.6, 4.4, 0xc7d2fe, false, 0);

    // Low painted residential compound boundary walls along back courtyard
    const boundaryMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 }),
    );
    for (const bx of [-6.4, 6.4]) {
      const bWall = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(4.2, 1.15, 0.35)),
        boundaryMat,
      );
      bWall.position.set(bx, 0.57, -6.3);
      bWall.castShadow = true;
      this.container.add(bWall);
    }

    // Parked mohalla scooter near right alleyway
    this.buildScooter(8.6, -5.2, -0.45, 0x059669);

    // Concrete electric poles & sagging overhead mohalla wires (TubeGeometry)
    const poleMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.88 }),
    );
    const wireMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.5 }),
    );
    const poleXs = [-8.4, 8.4];
    for (const px of poleXs) {
      const pole = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(0.24, 7.8, 0.24)),
        poleMat,
      );
      pole.position.set(px, 3.9, -5.2);
      pole.castShadow = true;
      const crossArm = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(1.5, 0.12, 0.14)),
        ironMat,
      );
      crossArm.position.set(px, 7.1, -5.2);
      this.container.add(pole, crossArm);
    }

    // Overhead sagging wires spanning across the mohalla sky
    for (const wireOffset of [-0.45, 0, 0.45]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-8.4 + wireOffset * 0.5, 7.1, -5.2 + wireOffset * 0.4),
        new THREE.Vector3(0, 6.15 + wireOffset * 0.15, -5.2 + wireOffset * 0.4),
        new THREE.Vector3(8.4 + wireOffset * 0.5, 7.1, -5.2 + wireOffset * 0.4),
      ]);
      const wire = new THREE.Mesh(
        this.trackGeo(new THREE.TubeGeometry(curve, 24, 0.022, 6, false)),
        wireMat,
      );
      this.container.add(wire);
    }

    // Mohalla neem trees, street lamps & reactive buckets
    this.buildTree(-12.2, -6.2, 1.05);
    this.buildTree(12.2, -6.2, 1.1);
    this.buildStreetLamp(-8.4, -4.5, true);
    this.buildStreetLamp(8.4, -4.5, true);

    // Enthusiastic mohalla neighbours cheering from courtyard, rooftops & iron balconies!
    this.buildSpectatorCrowd(
      [
        [-7.6, 0, -4.4],
        [-6.4, 0, -4.9],
        [-5.2, 0, -4.3],
        [-4.0, 0, -5.0],
        [4.0, 0, -5.0],
        [5.2, 0, -4.3],
        [6.4, 0, -4.9],
        [7.6, 0, -4.4],
        [-9.2, 0, -5.5],
        [9.2, 0, -5.5],
        [-10.4, 0, -3.6],
        [10.4, 0, -3.6],
        // Balcony & rooftop mohalla onlookers (flanking houses so center "ढाई दिन का झोपड़ा" wall stays 100% clear)
        [-10.4, 7.05, -7.2],
        [-8.8, 7.05, -7.2],
        [8.8, 7.05, -7.2],
        [10.4, 7.05, -7.2],
        [-13.2, 6.65, -2.5],
        [13.2, 6.65, -2.5],
      ],
      quality,
    );

    this.addReactiveCrateOrCone('bucket', -5.7, -2.5, 0x2563eb);
    this.addReactiveCrateOrCone('bucket', 5.7, -2.4, 0xdc2626);
    this.addReactiveCrateOrCone('stool', -6.3, -3.1, 0xf59e0b);
  }

  // ============================================================
  // ARENA 5: ROYAL COLOSSEUM — MAHARAJA AKHADA
  // ============================================================
  private buildRoyalColosseumArena(quality: GraphicsQuality): void {
    const stoneTex = this.createGroundTexture('royal_sandstone');
    const floor = new THREE.Mesh(
      this.trackGeo(new THREE.PlaneGeometry(68, 48)),
      this.trackMat(
        new THREE.MeshStandardMaterial({
          map: stoneTex.map,
          roughnessMap: stoneTex.roughnessMap,
          bumpMap: stoneTex.roughnessMap,
          bumpScale: 0.025,
          roughness: 0.84,
          metalness: 0.05,
        }),
      ),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.container.add(floor);

    const sandstoneMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd99b66,
        roughness: 0.84,
        metalness: 0.04,
      }),
    );
    const darkStoneMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x925732,
        roughness: 0.88,
        metalness: 0.06,
      }),
    );
    const royalCrimsonMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x991b1b,
        roughness: 0.72,
      }),
    );
    const royalGoldMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        roughness: 0.25,
        metalness: 0.82,
      }),
    );

    // Grand central Akhada fighting medallion ring on the sandstone floor
    const outerMedallion = new THREE.Mesh(
      this.trackGeo(new THREE.RingGeometry(4.6, 5.05, 56)),
      royalGoldMat,
    );
    outerMedallion.rotation.x = -Math.PI / 2;
    outerMedallion.position.y = 0.016;
    const innerCarpet = new THREE.Mesh(
      this.trackGeo(new THREE.CircleGeometry(4.6, 56)),
      this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x7c2d12,
          roughness: 0.9,
          transparent: true,
          opacity: 0.34,
        }),
      ),
    );
    innerCarpet.rotation.x = -Math.PI / 2;
    innerCarpet.position.y = 0.012;
    this.container.add(outerMedallion, innerCarpet);

    // Multi-tiered Raja-Maharaja sandstone Colosseum stands wrapping behind & flanking the arena!
    const tierConfigs = [
      { y: 0.45, rInner: 8.6, rOuter: 10.6, h: 0.9 },
      { y: 1.55, rInner: 10.6, rOuter: 12.8, h: 1.3 },
      { y: 2.85, rInner: 12.8, rOuter: 15.2, h: 1.4 },
    ];
    for (let t = 0; t < tierConfigs.length; t++) {
      const tc = tierConfigs[t];
      const arcSegs = 22;
      const stepStand = new THREE.Mesh(
        this.trackGeo(
          new THREE.CylinderGeometry(
            tc.rOuter,
            tc.rInner,
            tc.h,
            arcSegs,
            1,
            false,
            Math.PI * 0.42,
            Math.PI * 1.16,
          ),
        ),
        t % 2 === 0 ? sandstoneMat : darkStoneMat,
      );
      stepStand.scale.set(1.25, 1, 0.72);
      stepStand.position.set(0, tc.y, 1.4);
      stepStand.receiveShadow = true;
      stepStand.castShadow = true;
      this.container.add(stepStand);
    }

    // Outer palace colonnade wall + monumental Rajputana pillars + arched galleries
    const colWall = new THREE.Mesh(
      this.trackGeo(
        new THREE.CylinderGeometry(16.6, 16.9, 6.2, 24, 1, true, Math.PI * 0.38, Math.PI * 1.24),
      ),
      sandstoneMat,
    );
    colWall.scale.set(1.24, 1, 0.72);
    colWall.position.set(0, 5.2, 1.4);
    this.container.add(colWall);

    // Carved pillars, arch capitals, fluttering saffron banners & blazing mashal torches around the semi-ellipse!
    const spectatorPositions: Array<[number, number, number]> = [];
    const pillarCount = 11;
    for (let i = 0; i < pillarCount; i++) {
      const ang = Math.PI * (0.08 + (i / (pillarCount - 1)) * 0.84);
      const px = -Math.cos(ang) * 14.4;
      const pz = -Math.sin(ang) * 8.4 - 0.6;

      const pillar = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.36, 0.44, 7.6, 12)),
        sandstoneMat,
      );
      pillar.position.set(px, 3.8, pz);
      pillar.castShadow = true;
      const capital = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(1.15, 0.42, 1.15)),
        darkStoneMat,
      );
      capital.position.set(px, 7.6, pz);
      const domeCap = new THREE.Mesh(
        this.trackGeo(new THREE.SphereGeometry(0.48, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)),
        royalGoldMat,
      );
      domeCap.position.set(px, 7.82, pz);
      this.container.add(pillar, capital, domeCap);

      // Royal crimson & gold banner hanging from every second pillar
      if (i % 2 === 0) {
        const banner = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(0.74, 2.2, 0.05)),
          royalCrimsonMat,
        );
        banner.position.set(px, 5.4, pz + 0.5);
        this.animatedItems.push({
          obj: banner,
          kind: 'sway',
          baseY: 5.4,
          baseVal: 0,
          phase: i * 0.8,
        });
        this.container.add(banner);
      }

      // Blazing brass Mashal torches lighting the sandstone pillars!
      if (i === 1 || i === 3 || i === 5 || i === 7 || i === 9) {
        const sconce = new THREE.Mesh(
          this.trackGeo(new THREE.ConeGeometry(0.18, 0.45, 8)),
          royalGoldMat,
        );
        sconce.rotation.x = Math.PI;
        sconce.position.set(px, 3.3, pz + 0.54);
        const flame = new THREE.Mesh(
          this.trackGeo(new THREE.SphereGeometry(0.16, 8, 8)),
          this.trackMat(
            new THREE.MeshBasicMaterial({ color: 0xff9f1c }),
          ),
        );
        flame.position.set(px, 3.62, pz + 0.54);
        this.container.add(sconce, flame);

        if (quality !== 'low' && (i === 1 || i === 5 || i === 9)) {
          const torchLight = new THREE.PointLight(0xff8c2b, 2.2, 11, 1.5);
          torchLight.position.set(px, 3.9, pz + 0.9);
          this.container.add(torchLight);
          this.animatedItems.push({
            obj: torchLight,
            kind: 'flicker',
            baseY: 3.9,
            baseVal: 2.2,
            phase: i * 1.4,
          });
        }
      }
    }

    // Center royal palace emblem board behind Tier 3: "MAHARAJA AKHADA"
    const royalSignTex = this.createSignTexture(
      [
        {
          text: 'ROYAL COLOSSEUM · MAHARAJA AKHADA',
          font: 'bold 48px "Georgia", serif',
          color: '#fef08a',
          y: 128,
        },
      ],
      '#450a0a',
      '#eab308',
    );
    const royalBannerMesh = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(8.8, 1.65, 0.24)),
      this.trackMat(
        new THREE.MeshStandardMaterial({ map: royalSignTex, roughness: 0.42 }),
      ),
    );
    royalBannerMesh.position.set(0, 6.2, -9.8);
    this.container.add(royalBannerMesh);

    // Populate Tier 1, Tier 2, Tier 3 & courtyard edges with packed stadium + mohalla spectators!
    const tierHeights = [
      { rX: 11.4, rZ: 5.7, y: 0.92, n: 12 },
      { rX: 13.5, rZ: 7.0, y: 2.22, n: 12 },
      { rX: 15.6, rZ: 8.3, y: 3.55, n: 10 },
    ];
    for (const tier of tierHeights) {
      for (let k = 0; k < tier.n; k++) {
        const ang = Math.PI * (0.08 + (k / (tier.n - 1)) * 0.84);
        spectatorPositions.push([
          -Math.cos(ang) * tier.rX,
          tier.y,
          -Math.sin(ang) * tier.rZ + 1.0,
        ]);
      }
    }
    this.buildSpectatorCrowd(spectatorPositions, quality);

    // Interactive sandstone akhada pots/stools near fighting perimeter
    this.addReactiveCrateOrCone('bucket', -5.8, -2.2, 0xb45309);
    this.addReactiveCrateOrCone('bucket', 5.8, -2.2, 0x991b1b);
    this.addReactiveCrateOrCone('stool', -6.6, -2.8, 0xd97706);
    this.addReactiveCrateOrCone('stool', 6.6, -2.8, 0xd97706);
  }

  clear(): void {
    if (this.ambientMotes) {
      this.ambientMotes = null;
      this.ambientMoteVel = null;
    }
    while (this.container.children.length > 0) {
      this.container.remove(this.container.children[0]);
    }
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    for (const t of this.textures) t.dispose();
    this.geometries = [];
    this.materials = [];
    this.textures = [];
    this.animatedItems = [];
    this.spectators = [];
    this.crowdExcitement = 0;
    this.keyLight = null;
  }

  dispose(): void {
    this.clear();
  }
}
