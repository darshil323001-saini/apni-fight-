import * as THREE from 'three';

interface ParticleItem {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
  scaleSpeed: number;
  baseScaleX: number;
  baseScaleY: number;
  baseScaleZ: number;
  alignToVelocity: boolean;
  active: boolean;
}

interface RingItem {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  maxScale: number;
  active: boolean;
}

const _dir = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

export class ParticleSystem {
  readonly group = new THREE.Group();
  private particles: ParticleItem[] = [];
  private rings: RingItem[] = [];
  private particleGeo: THREE.BufferGeometry;
  private ringGeo: THREE.BufferGeometry;

  constructor(poolSize = 96) {
    this.group.name = 'CombatParticles';
    this.particleGeo = new THREE.OctahedronGeometry(0.105, 0);
    this.ringGeo = new THREE.RingGeometry(0.3, 0.48, 24);

    for (let i = 0; i < poolSize; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 1,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.4,
        gravity: -10,
        scaleSpeed: -1,
        baseScaleX: 1,
        baseScaleY: 1,
        baseScaleZ: 1,
        alignToVelocity: false,
        active: false,
      });
    }

    for (let i = 0; i < 16; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(this.ringGeo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.rings.push({
        mesh,
        life: 0,
        maxLife: 0.4,
        maxScale: 3.5,
        active: false,
      });
    }
  }

  spawnHitSparks(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    count = 12,
    impactDirX = 0,
  ): void {
    let spawned = 0;
    for (const p of this.particles) {
      if (p.active) continue;
      p.active = true;
      p.life = 0;
      p.maxLife = 0.22 + Math.random() * 0.2;
      p.gravity = -11;
      p.scaleSpeed = -1.7;
      p.alignToVelocity = true;
      p.mesh.visible = true;
      p.mesh.position.set(x, y, z);

      const s = 0.65 + Math.random() * 0.7;
      p.baseScaleX = s * 0.55;
      p.baseScaleY = s * 1.95; // crisp directional impact streak
      p.baseScaleZ = s * 0.55;
      p.mesh.scale.set(p.baseScaleX, p.baseScaleY, p.baseScaleZ);

      const mat = p.mesh.material as THREE.MeshBasicMaterial;
      mat.color.setHex(spawned % 3 === 0 ? 0xffffff : colorHex);
      mat.opacity = 1;

      const angle = Math.random() * Math.PI * 2;
      const speed = 3.0 + Math.random() * 5.8;
      p.vel.set(
        Math.cos(angle) * speed + impactDirX * 3.4,
        Math.sin(angle) * speed + 2.0,
        (Math.random() - 0.5) * 3.0,
      );
      spawned++;
      if (spawned >= count) break;
    }
    this.spawnRing(x, y, z, colorHex, 2.35, 0.22, false);
  }

  spawnBlockBurst(x: number, y: number, z: number): void {
    this.spawnHitSparks(x, y, z, 0x38bdf8, 12, 0);
    this.spawnRing(x, y, z, 0xffffff, 2.3, 0.2, false);
    this.spawnRing(x, y, z, 0x38bdf8, 3.3, 0.28, false);
  }

  spawnMainMoveBurst(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    impactDirX = 0,
  ): void {
    this.spawnHitSparks(x, y, z, colorHex, 18, impactDirX);
    this.spawnRing(x, y, z, 0xffffff, 3.2, 0.22, false);
    this.spawnRing(x, y, z, colorHex, 4.8, 0.34, false);
  }

  spawnDust(x: number, y: number, z: number, count = 6, driftX = 0): void {
    let spawned = 0;
    for (const p of this.particles) {
      if (p.active) continue;
      p.active = true;
      p.life = 0;
      p.maxLife = 0.34 + Math.random() * 0.24;
      p.gravity = 1.1;
      p.scaleSpeed = 1.35;
      p.alignToVelocity = false;
      p.mesh.visible = true;
      p.mesh.position.set(x + (Math.random() - 0.5) * 0.45, y + 0.08, z);

      const s = 0.72 + Math.random() * 0.48;
      p.baseScaleX = s;
      p.baseScaleY = s;
      p.baseScaleZ = s;
      p.mesh.scale.setScalar(s);

      const mat = p.mesh.material as THREE.MeshBasicMaterial;
      mat.color.setHex(0xd6c7b2);
      mat.opacity = 0.52;
      p.vel.set(
        (Math.random() - 0.5) * 2.2 + driftX * 0.35,
        0.65 + Math.random() * 1.1,
        (Math.random() - 0.5) * 1.1,
      );
      spawned++;
      if (spawned >= count) break;
    }
  }

  spawnSpecialBurst(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    impactDirX = 0,
  ): void {
    this.spawnHitSparks(x, y, z, colorHex, 24, impactDirX);
    this.spawnRing(x, y, z, 0xffffff, 4.4, 0.26, false);
    this.spawnRing(x, y, z, colorHex, 6.6, 0.44, false);
    this.spawnRing(x, 0.08, z, colorHex, 7.6, 0.52, true);
  }

  private spawnRing(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    maxScale: number,
    maxLife: number,
    horizontal: boolean,
  ): void {
    for (const r of this.rings) {
      if (r.active) continue;
      r.active = true;
      r.life = 0;
      r.maxLife = maxLife;
      r.maxScale = maxScale;
      r.mesh.visible = true;
      r.mesh.position.set(x, y, z);
      r.mesh.rotation.set(horizontal ? -Math.PI / 2 : 0, 0, 0);
      r.mesh.scale.setScalar(0.35);
      const mat = r.mesh.material as THREE.MeshBasicMaterial;
      mat.color.setHex(colorHex);
      mat.opacity = 0.94;
      break;
    }
  }

  update(dt: number): void {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vel.y += p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);

      const t = p.life / p.maxLife;
      const mat = p.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, 1 - t);

      if (p.alignToVelocity) {
        const lenSq = p.vel.lengthSq();
        if (lenSq > 0.001) {
          _dir.copy(p.vel).normalize();
          p.mesh.quaternion.setFromUnitVectors(_up, _dir);
        }
        const shrink = Math.max(0.08, 1 - t * 0.85);
        p.mesh.scale.set(
          p.baseScaleX * shrink,
          p.baseScaleY * shrink,
          p.baseScaleZ * shrink,
        );
      } else {
        p.mesh.rotation.x += dt * 5;
        p.mesh.rotation.y += dt * 4;
        const grow = Math.max(0.05, 1 + t * p.scaleSpeed * 0.6);
        p.mesh.scale.setScalar(p.baseScaleX * grow);
      }
    }

    for (const r of this.rings) {
      if (!r.active) continue;
      r.life += dt;
      if (r.life >= r.maxLife) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const t = r.life / r.maxLife;
      const s = THREE.MathUtils.lerp(0.35, r.maxScale, 1 - Math.pow(1 - t, 3));
      r.mesh.scale.setScalar(s);
      const mat = r.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, (1 - t) * 0.92);
    }
  }

  dispose(): void {
    this.particleGeo.dispose();
    this.ringGeo.dispose();
    for (const p of this.particles) {
      (p.mesh.material as THREE.Material).dispose();
    }
    for (const r of this.rings) {
      (r.mesh.material as THREE.Material).dispose();
    }
  }
}
