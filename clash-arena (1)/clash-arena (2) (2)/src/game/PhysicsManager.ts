import * as THREE from 'three';

export interface DynamicPropEntry {
  mesh: THREE.Object3D;
  body: any; // RAPIER.RigidBody
  initialPos: THREE.Vector3;
  initialRot: THREE.Euler;
}

export const ARENA_HALF_WIDTH = 6.8;
export const GRAVITY = -26.5;

export class PhysicsManager {
  private rapier: typeof import('@dimforge/rapier3d-simd-compat') | null = null;
  private world: any = null;
  private props: DynamicPropEntry[] = [];
  private isReady = false;

  async init(): Promise<void> {
    if (this.isReady) return;
    try {
      const mod = await import('@dimforge/rapier3d-simd-compat');
      await mod.init();
      this.rapier = mod;
      this.createWorld();
      this.isReady = true;
    } catch (err) {
      console.warn('Rapier WASM init fallback to deterministic physics:', err);
      this.rapier = null;
      this.world = null;
      this.isReady = true;
    }
  }

  private createWorld(): void {
    if (!this.rapier) return;
    if (this.world) {
      this.world.free();
    }
    this.props = [];
    this.world = new this.rapier.World({ x: 0, y: -18.0, z: 0 });

    // Ground collider
    const groundDesc = this.rapier.ColliderDesc.cuboid(22, 0.5, 16)
      .setTranslation(0, -0.5, 0)
      .setFriction(0.85)
      .setRestitution(0.2);
    this.world.createCollider(groundDesc);

    // Back wall so props stay visible in arena
    const backWallDesc = this.rapier.ColliderDesc.cuboid(22, 6, 0.5).setTranslation(
      0,
      3,
      -5.5,
    );
    this.world.createCollider(backWallDesc);
  }

  resetArenaPhysics(): void {
    this.props = [];
    if (this.rapier) {
      this.createWorld();
    }
  }

  registerDynamicProp(
    mesh: THREE.Object3D,
    halfExtents: { x: number; y: number; z: number },
    mass = 2.5,
  ): void {
    if (!this.rapier || !this.world) return;
    const pos = mesh.position.clone();
    const rot = mesh.rotation.clone();
    const bodyDesc = this.rapier.RigidBodyDesc.dynamic()
      .setTranslation(pos.x, pos.y + halfExtents.y, pos.z)
      .setLinearDamping(1.2)
      .setAngularDamping(1.6);
    const body = this.world.createRigidBody(bodyDesc);
    const colliderDesc = this.rapier.ColliderDesc.cuboid(
      halfExtents.x,
      halfExtents.y,
      halfExtents.z,
    )
      .setDensity(mass)
      .setFriction(0.75)
      .setRestitution(0.28);
    this.world.createCollider(colliderDesc, body);

    this.props.push({
      mesh,
      body,
      initialPos: pos,
      initialRot: rot,
    });
  }

  applyPropShockwave(originX: number, originY: number, force: number, radius = 6.5): void {
    if (!this.world || this.props.length === 0) return;
    for (const p of this.props) {
      const t = p.body.translation();
      const dx = t.x - originX;
      const dy = t.y - originY;
      const dz = t.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist < radius && dist > 0.01) {
        const falloff = 1 - dist / radius;
        const mag = force * falloff;
        p.body.wakeUp();
        p.body.applyImpulse(
          {
            x: (dx / dist) * mag,
            y: Math.abs(mag) * 0.65 + 1.5,
            z: (dz / dist) * mag * 0.5,
          },
          true,
        );
        p.body.applyTorqueImpulse(
          {
            x: (Math.random() - 0.5) * mag * 0.4,
            y: (Math.random() - 0.5) * mag * 0.4,
            z: (dx >= 0 ? -1 : 1) * mag * 0.35,
          },
          true,
        );
      }
    }
  }

  resetPropsToInitial(): void {
    if (!this.world) return;
    for (const p of this.props) {
      p.body.setTranslation(
        { x: p.initialPos.x, y: p.initialPos.y + 0.35, z: p.initialPos.z },
        true,
      );
      p.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      p.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      p.body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
      p.mesh.position.copy(p.initialPos);
      p.mesh.rotation.copy(p.initialRot);
    }
  }

  step(dt: number): void {
    if (!this.world) return;
    try {
      this.world.timestep = Math.min(dt, 1 / 30);
      this.world.step();
      for (const p of this.props) {
        const t = p.body.translation();
        const r = p.body.rotation();
        p.mesh.position.set(t.x, Math.max(0, t.y - 0.32), t.z);
        p.mesh.quaternion.set(r.x, r.y, r.z, r.w);
      }
    } catch {
      // Prevent any single WASM panic from halting gameplay
    }
  }

  /**
   * Deterministic fighter-vs-fighter horizontal collision + arena boundary clamping.
   * Ensures fighters never pass through each other and stay inside the arena.
   */
  resolveFighterCollision(
    a: { x: number; y: number; vx: number; radius: number },
    b: { x: number; y: number; vx: number; radius: number },
  ): void {
    // Allow jump-over if vertical separation > 1.35m
    const verticalGap = Math.abs(a.y - b.y);
    if (verticalGap < 1.35) {
      const minSep = a.radius + b.radius;
      const dx = b.x - a.x;
      const absDx = Math.abs(dx);
      if (absDx < minSep) {
        const dir = dx >= 0 ? 1 : -1;
        const overlap = (minSep - absDx) * 0.5 + 0.002;
        a.x -= dir * overlap;
        b.x += dir * overlap;
      }
    }

    // Clamp to arena walls
    a.x = THREE.MathUtils.clamp(a.x, -ARENA_HALF_WIDTH, ARENA_HALF_WIDTH);
    b.x = THREE.MathUtils.clamp(b.x, -ARENA_HALF_WIDTH, ARENA_HALF_WIDTH);

    // Re-check separation against walls so neither fighter overlaps at corners
    if (verticalGap < 1.35) {
      const minSep = a.radius + b.radius;
      const dx = b.x - a.x;
      if (Math.abs(dx) < minSep) {
        const dir = dx >= 0 ? 1 : -1;
        if (Math.abs(a.x) >= ARENA_HALF_WIDTH - 0.05) {
          b.x = a.x + dir * minSep;
        } else if (Math.abs(b.x) >= ARENA_HALF_WIDTH - 0.05) {
          a.x = b.x - dir * minSep;
        }
      }
    }
  }

  get usingRapier(): boolean {
    return this.rapier !== null && this.world !== null;
  }

  dispose(): void {
    if (this.world) {
      this.world.free();
      this.world = null;
    }
    this.props = [];
  }
}
