import * as THREE from 'three';
import { FIGHTER_MAP } from '../data/fighters.ts';
import type {
  FighterAnimState,
  FighterConfig,
  FighterId,
  OpponentId,
  PlayerInputState,
} from '../types.ts';
import { AnimationManager, type AttackVariant } from './AnimationManager.ts';
import { buildBullRig } from './BullBuilder.ts';
import {
  buildFighterRig,
  disposeFighterRig,
  FIGHTER_BASE_SCALE,
  type FighterRig,
} from './CharacterBuilder.ts';
import { GRAVITY } from './PhysicsManager.ts';

export interface ActiveAttackData {
  id: number;
  kind: 'punch' | 'kick' | 'combo' | 'throw' | 'mainMove' | 'special';
  variant: AttackVariant;
  limb:
    | 'leftFist'
    | 'rightFist'
    | 'rightFoot'
    | 'bothFists'
    | 'torso'
    | 'combo'
    | 'special_kick'
    | 'special_fist';
  startTime: number;
  endTime: number;
  duration: number;
  strikeRadius: number;
  maxReach: number;
  damage: number;
  knockbackX: number;
  knockbackY: number;
  hitstun: number;
  hitConfirmed: boolean;
}

export interface HitResult {
  connected: boolean;
  blocked: boolean;
  isThrow?: boolean;
  damage: number;
  isMainMove: boolean;
  isSpecial: boolean;
  isComboFinisher: boolean;
  kind: 'punch' | 'kick' | 'combo' | 'throw' | 'mainMove' | 'special';
  hitX: number;
  hitY: number;
  attackerCombo: number;
}

let globalAttackCounter = 1;
const _jointPos = new THREE.Vector3();
const _tipPos = new THREE.Vector3();
const _defTorso = new THREE.Vector3();
const _defHead = new THREE.Vector3();
const _closestPt = new THREE.Vector3();

/**
 * Analytical closest distance from a 3D line segment (A -> B) to a vertical fighter hurtbox cylinder
 * centered at (cx, y in [minY, maxY], z = 0). Zero allocations, O(1) runtime.
 */
function segmentToHurtboxDistance(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  minY: number,
  maxY: number,
  outClosest: THREE.Vector3,
): { horizDist: number; vertDist: number } {
  // Sample closest parameter t along segment toward hurtbox center X and clamped Y
  const abx = bx - ax;
  const aby = by - ay;
  const abLenSq = abx * abx + aby * aby;
  const midY = (minY + maxY) * 0.5;
  let t = 1;
  if (abLenSq > 1e-6) {
    t = ((cx - ax) * abx + (midY - ay) * aby) / abLenSq;
    t = THREE.MathUtils.clamp(t, 0, 1);
  }

  // Also check endpoint B (the striking fist/foot tip) and pick whichever is closer to hurtbox!
  const px1 = ax + abx * t;
  const py1 = ay + aby * t;
  const cY1 = THREE.MathUtils.clamp(py1, minY, maxY);
  const d1 = Math.hypot(px1 - cx, py1 - cY1);

  const cY2 = THREE.MathUtils.clamp(by, minY, maxY);
  const d2 = Math.hypot(bx - cx, by - cY2);

  if (d2 <= d1) {
    outClosest.set(bx, by, 0);
    return { horizDist: Math.abs(bx - cx), vertDist: Math.abs(by - cY2) };
  }
  outClosest.set(px1, py1, 0);
  return { horizDist: Math.abs(px1 - cx), vertDist: Math.abs(py1 - cY1) };
}

export class CharacterController {
  readonly slot: 1 | 2;
  config: FighterConfig;
  rig: FighterRig;
  isBeast = false;
  opponentId: OpponentId;

  // Physics kinematics
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  facing: 1 | -1 = 1;
  radius = 0.54;
  isGrounded = true;

  // Combat stats
  health = 2400;
  maxHealth = 2400;
  specialMeter = 0; // 0..100
  specialCooldown = 0;
  mainMoveCooldown = 0;
  comboCount = 0;
  comboWindowTimer = 0;
  comboStep = 0;

  // State machine & visual combat feel
  state: FighterAnimState = 'idle';
  stateTime = 0;
  hitstunTimer = 0;
  hitFlash = 0;
  hitIntensity = 1;
  blockRecoil = 0;
  activeAttack: ActiveAttackData | null = null;
  totalTime = 0;

  // Swept hitbox memory (prevents fast limb swings from tunneling through opponent!)
  private prevTipPos = new THREE.Vector3();
  private hasPrevTip = false;
  private slideDustAccum = 0;

  private runTimer = 0;
  private lastMoveDir = 0;
  private lastTapDir = 0;
  private lastTapTime = -1;
  private dashTimer = 0;
  private dashDir = 0;
  private landDustCallback: ((x: number, driftX?: number) => void) | null = null;

  constructor(slot: 1 | 2, fighterId: FighterId) {
    this.slot = slot;
    this.config = FIGHTER_MAP[fighterId];
    this.opponentId = fighterId;
    this.maxHealth = this.config.maxHealth;
    this.health = this.maxHealth;
    this.rig = buildFighterRig(this.config);
    this.resetForRound(slot === 1 ? -2.35 : 2.35, slot === 1 ? 1 : -1, false);
  }

  setOnLandDust(cb: (x: number, driftX?: number) => void): void {
    this.landDustCallback = cb;
  }

  swapFighter(fighterId: FighterId, parent: THREE.Object3D): void {
    if (!this.isBeast && this.config.id === fighterId) return;
    parent.remove(this.rig.root);
    disposeFighterRig(this.rig);
    this.isBeast = false;
    this.radius = 0.54;
    this.config = FIGHTER_MAP[fighterId];
    this.opponentId = fighterId;
    this.maxHealth = this.config.maxHealth;
    this.health = this.maxHealth;
    this.rig = buildFighterRig(this.config);
    parent.add(this.rig.root);
    this.syncTransform();
  }

  swapToBull(parent: THREE.Object3D): void {
    if (this.isBeast) return;
    parent.remove(this.rig.root);
    disposeFighterRig(this.rig);
    this.isBeast = true;
    this.radius = 0.78;
    const base = FIGHTER_MAP['MNOJ'];
    this.config = {
      ...base,
      displayName: 'RAGING BULL',
      title: 'The Colosseum Beast',
      accentHex: '#ef4444',
      maxHealth: 2850,
      moveSpeed: 6.3,
      jumpForce: 8.6,
      punchDamage: 145,
      kickDamage: 175,
      comboDamage: 245,
      attackSpeed: 1.02,
      reach: 1.92,
      specialDamageRatio: 0.42,
      specialName: 'STAMPEDE FURY',
      mainMove: {
        ...base.mainMove,
        name: 'HORN GORE CHARGE',
        subtitle: 'Hoof-scraping bull charge that launches defenders',
        damage: 255,
        cooldown: 5.5,
        reachMultiplier: 1.5,
        knockbackX: 11.2,
        knockbackY: 5.4,
        vfxColor: 0xef4444,
        limb: 'rightFist',
      },
      megaMove: {
        ...base.megaMove,
        name: 'STAMPEDE FURY',
        subtitle: 'Unstoppable Colosseum Bull Rush',
        vfxColor: 0xdc2626,
        limb: 'special_fist',
      },
    };
    this.opponentId = 'BEAST_BULL';
    this.maxHealth = this.config.maxHealth;
    this.health = this.maxHealth;
    this.rig = buildBullRig();
    parent.add(this.rig.root);
    this.syncTransform();
  }

  resetForRound(startX: number, facing: 1 | -1, keepSpecial = true): void {
    this.x = startX;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.isGrounded = true;
    this.maxHealth = this.config.maxHealth;
    this.health = this.maxHealth;
    if (!keepSpecial) {
      // Start Round 1 at 0% meter so Specials are earned fairly through combat
      this.specialMeter = 0;
    }
    this.specialCooldown = 0;
    this.mainMoveCooldown = 0;
    this.comboCount = 0;
    this.comboWindowTimer = 0;
    this.comboStep = 0;
    this.state = 'idle';
    this.stateTime = 0;
    this.hitstunTimer = 0;
    this.hitFlash = 0;
    this.hitIntensity = 1;
    this.blockRecoil = 0;
    this.activeAttack = null;
    this.hasPrevTip = false;
    this.dashTimer = 0;
    this.slideDustAccum = 0;
    this.syncTransform();
  }

  get canAct(): boolean {
    return (
      this.state !== 'hit' &&
      this.state !== 'knockback' &&
      this.state !== 'recovery' &&
      this.state !== 'victory' &&
      this.state !== 'defeat' &&
      this.activeAttack === null
    );
  }

  get isBlocking(): boolean {
    return this.state === 'block' && this.isGrounded;
  }

  get isMainMoveReady(): boolean {
    return this.mainMoveCooldown <= 0;
  }

  get mainMoveReadyPct(): number {
    const maxCd = this.config.mainMove.cooldown;
    if (maxCd <= 0 || this.mainMoveCooldown <= 0) return 100;
    return Math.round(
      THREE.MathUtils.clamp((1 - this.mainMoveCooldown / maxCd) * 100, 0, 100),
    );
  }

  get isSpecialReady(): boolean {
    return this.specialMeter >= 100 && this.specialCooldown <= 0;
  }

  addSpecialMeter(amount: number): void {
    this.specialMeter = Math.min(100, Math.max(0, this.specialMeter + amount));
  }

  update(
    input: PlayerInputState | null,
    opponent: CharacterController,
    canControl: boolean,
    dt: number,
  ): {
    triggeredMainMove: boolean;
    triggeredSpecial: boolean;
    triggeredDash: boolean;
    startedAttack: 'punch' | 'kick' | 'combo' | 'throw' | 'mainMove' | 'special' | null;
    jumped: boolean;
  } {
    this.totalTime += dt;
    this.stateTime += dt;
    this.specialCooldown = Math.max(0, this.specialCooldown - dt);
    this.mainMoveCooldown = Math.max(0, this.mainMoveCooldown - dt);
    this.hitFlash = Math.max(0, this.hitFlash - dt * 5.0);
    this.blockRecoil = Math.max(0, this.blockRecoil - dt * 2.4);

    if (this.comboWindowTimer > 0) {
      this.comboWindowTimer -= dt;
      if (this.comboWindowTimer <= 0) {
        this.comboCount = 0;
        this.comboStep = 0;
      }
    }

    let triggeredMainMove = false;
    let triggeredSpecial = false;
    let triggeredDash = false;
    let startedAttack: 'punch' | 'kick' | 'combo' | 'throw' | 'mainMove' | 'special' | null = null;
    let jumped = false;

    // Auto-face opponent whenever grounded and not mid-attack or knocked down
    if (
      this.isGrounded &&
      this.activeAttack === null &&
      this.state !== 'knockback' &&
      this.state !== 'defeat' &&
      this.state !== 'victory'
    ) {
      if (opponent.x > this.x + 0.14) this.facing = 1;
      else if (opponent.x < this.x - 0.14) this.facing = -1;
    }

    if (this.state === 'hit') {
      this.hitstunTimer -= dt;
      this.vx *= Math.exp(-9.5 * dt);
      if (this.hitstunTimer <= 0) {
        this.setState('idle');
      }
    } else if (this.state === 'knockback') {
      this.vx *= Math.exp(-4.2 * dt);
      if (this.isGrounded && Math.abs(this.vx) > 2.0) {
        this.slideDustAccum += dt;
        if (this.slideDustAccum >= 0.08) {
          this.slideDustAccum = 0;
          this.landDustCallback?.(this.x, this.vx);
        }
      }
      if (this.isGrounded && this.stateTime > 0.44) {
        this.setState('recovery');
      }
    } else if (this.state === 'recovery') {
      this.vx *= Math.exp(-12 * dt);
      if (this.stateTime > 0.34) {
        this.setState('idle');
      }
    } else if (this.state === 'victory' || this.state === 'defeat') {
      this.vx *= Math.exp(-10 * dt);
    } else if (this.activeAttack) {
      // Crisp hit-confirm combo cancel right after a normal strike connects!
      const canChainCancel =
        canControl &&
        input !== null &&
        this.activeAttack.hitConfirmed &&
        this.activeAttack.kind !== 'special' &&
        this.activeAttack.kind !== 'mainMove' &&
        this.activeAttack.kind !== 'combo' &&
        this.activeAttack.variant !== 'air' &&
        this.stateTime >= this.activeAttack.startTime + 0.055;

      if (
        canChainCancel &&
        input.specialPressed &&
        this.isSpecialReady &&
        this.isGrounded
      ) {
        this.startSpecial(opponent.maxHealth);
        triggeredSpecial = true;
        startedAttack = 'special';
      } else if (
        canChainCancel &&
        input.mainMovePressed &&
        this.isMainMoveReady &&
        this.isGrounded
      ) {
        this.startMainMove();
        triggeredMainMove = true;
        startedAttack = 'mainMove';
      } else if (canChainCancel && input.kickPressed) {
        startedAttack = this.startStrike('kick', input);
      } else if (canChainCancel && input.punchPressed) {
        startedAttack = this.startStrike('punch', input);
      } else {
        // Active attack lunge momentum & clean deceleration
        if (
          this.activeAttack.kind === 'special' &&
          this.stateTime > 0.27 &&
          this.stateTime < 0.62
        ) {
          this.vx = this.facing * 10.6;
        } else if (
          this.activeAttack.kind === 'mainMove' &&
          this.stateTime > 0.1 &&
          this.stateTime < 0.34
        ) {
          this.vx = this.facing * 7.2;
        } else {
          this.vx *= Math.exp(-13 * dt);
        }

        if (this.stateTime >= this.activeAttack.duration) {
          this.activeAttack = null;
          this.hasPrevTip = false;
          this.setState(this.isGrounded ? 'idle' : 'jump');
        }
      }
    } else if (this.dashTimer > 0) {
      this.dashTimer = Math.max(0, this.dashTimer - dt);
      this.vx = this.dashDir * this.config.moveSpeed * 1.95;
      if (this.dashTimer <= 0) {
        this.setState(this.isGrounded ? 'idle' : 'jump');
      }
    } else if (canControl && input) {
      // Instant zero-delay priority: Mega Move -> Main Move -> Close Throw -> Kick -> Punch -> Jump -> Block -> Crouch -> Dash/Move
      const oppDist = Math.abs(opponent.x - this.x);
      if (input.specialPressed && this.isSpecialReady && this.isGrounded) {
        this.startSpecial(opponent.maxHealth);
        triggeredSpecial = true;
        startedAttack = 'special';
      } else if (
        input.mainMovePressed &&
        this.isMainMoveReady &&
        this.isGrounded
      ) {
        this.startMainMove();
        triggeredMainMove = true;
        startedAttack = 'mainMove';
      } else if (
        !this.isBeast &&
        this.isGrounded &&
        oppDist < 1.88 &&
        ((input.block && input.punchPressed) || (input.punchPressed && input.kickPressed))
      ) {
        this.startThrow();
        startedAttack = 'throw';
      } else if (input.kickPressed) {
        startedAttack = this.startStrike('kick', input);
      } else if (input.punchPressed) {
        startedAttack = this.startStrike('punch', input);
      } else if (input.jumpPressed && this.isGrounded) {
        this.vy = this.config.jumpForce;
        this.isGrounded = false;
        const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        if (moveDir !== 0) {
          this.vx = moveDir * this.config.moveSpeed * 1.06;
        }
        this.setState('jump');
        jumped = true;
      } else if (input.block && this.isGrounded) {
        this.vx *= Math.exp(-18 * dt);
        if (this.state !== 'block') this.setState('block');
      } else if (input.crouch && this.isGrounded) {
        this.vx *= Math.exp(-18 * dt);
        if (this.state !== 'crouch') this.setState('crouch');
      } else {
        const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        if (moveDir !== 0) {
          // Detect double-tap Dash / Korean Backstep on fresh tap!
          if (this.lastMoveDir === 0 && this.isGrounded) {
            if (moveDir === this.lastTapDir && this.totalTime - this.lastTapTime < 0.24) {
              this.dashTimer = 0.18;
              this.dashDir = moveDir;
              this.vx = moveDir * this.config.moveSpeed * 1.95;
              this.setState('dash');
              this.landDustCallback?.(this.x, -moveDir * 3.5);
              triggeredDash = true;
              this.lastTapDir = 0;
            } else {
              this.lastTapDir = moveDir;
              this.lastTapTime = this.totalTime;
            }
          }
          if (this.dashTimer <= 0) {
            if (moveDir === this.lastMoveDir) this.runTimer += dt;
            else this.runTimer = 0;
            this.lastMoveDir = moveDir;

            const isRunning = this.runTimer > 0.22 && moveDir === this.facing;
            const speed = this.config.moveSpeed * (isRunning ? 1.3 : 1.0);
            this.vx = moveDir * speed;
            if (this.isGrounded) {
              const targetState = isRunning ? 'run' : 'walk';
              if (this.state !== targetState) this.setState(targetState);
            }
          } else {
            this.lastMoveDir = moveDir;
          }
        } else {
          this.runTimer = 0;
          this.lastMoveDir = 0;
          this.vx *= Math.exp(-20 * dt);
          if (
            this.isGrounded &&
            this.state !== 'land' &&
            this.state !== 'idle'
          ) {
            this.setState('idle');
          } else if (this.state === 'land' && this.stateTime > 0.11) {
            this.setState('idle');
          }
        }
      }
    } else {
      this.vx *= Math.exp(-12 * dt);
      if (this.isGrounded && this.state !== 'idle') {
        this.setState('idle');
      }
    }

    // Gravity & landing
    if (!this.isGrounded) {
      this.vy += GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y <= 0) {
        this.y = 0;
        this.vy = 0;
        this.isGrounded = true;
        this.landDustCallback?.(this.x, this.vx);
        if (this.activeAttack?.variant === 'air') {
          this.activeAttack = null;
          this.hasPrevTip = false;
        }
        if (
          this.state !== 'knockback' &&
          this.state !== 'defeat' &&
          this.activeAttack === null
        ) {
          this.setState('land');
        }
      }
    }

    this.x += this.vx * dt;

    this.syncTransform();
    AnimationManager.updateRig(
      this.rig,
      this.config.id,
      this.state,
      this.stateTime,
      this.totalTime,
      this.comboStep,
      this.hitFlash,
      this.isSpecialReady,
      this.isGrounded,
      dt,
      this.activeAttack?.variant ?? 'normal',
      this.activeAttack?.duration ?? 0,
      this.blockRecoil,
      this.hitIntensity,
    );

    return { triggeredMainMove, triggeredSpecial, triggeredDash, startedAttack, jumped };
  }

  private startThrow(): void {
    this.hasPrevTip = false;
    this.comboStep = 0;
    const dur = 0.44;
    this.vx = this.facing * 5.2;
    this.activeAttack = {
      id: globalAttackCounter++,
      kind: 'throw',
      variant: 'normal',
      limb: 'bothFists',
      startTime: dur * 0.24,
      endTime: dur * 0.68,
      duration: dur,
      strikeRadius: 0.34,
      maxReach: this.config.reach * 1.15,
      damage: 165,
      knockbackX: 9.8,
      knockbackY: 4.8,
      hitstun: 0.52,
      hitConfirmed: false,
    };
    this.setState('throw');
  }

  private startStrike(
    kind: 'punch' | 'kick',
    input?: PlayerInputState | null,
  ): 'punch' | 'kick' | 'combo' {
    const spd = this.config.attackSpeed;
    const pressingForward =
      input &&
      ((this.facing === 1 && input.right) || (this.facing === -1 && input.left));
    const variant: AttackVariant = !this.isGrounded
      ? 'air'
      : input?.crouch
        ? 'low'
        : 'normal';

    this.hasPrevTip = false;

    // 3rd chained grounded hit triggers dramatic Combo Finisher!
    const isFinisher =
      variant === 'normal' && this.comboWindowTimer > 0 && this.comboStep >= 2;
    if (isFinisher) {
      this.comboStep = 0;
      const dur = 0.4 / spd;
      this.vx = this.facing * (pressingForward ? 5.6 : 4.2);
      this.activeAttack = {
        id: globalAttackCounter++,
        kind: 'combo',
        variant: 'normal',
        limb: 'combo',
        startTime: dur * 0.2,
        endTime: dur * 0.72,
        duration: dur,
        strikeRadius: 0.36,
        maxReach: this.config.reach * 1.24,
        damage: this.config.comboDamage,
        knockbackX: 8.6,
        knockbackY: 4.5,
        hitstun: 0.44,
        hitConfirmed: false,
      };
      this.setState('combo');
      return 'combo';
    }

    if (variant !== 'air') {
      this.comboStep++;
      this.comboWindowTimer = 1.25;
    }

    if (kind === 'punch') {
      const dur = 0.26 / spd;
      if (this.isGrounded) {
        this.vx = this.facing * (pressingForward ? 4.3 : 2.6);
      }
      this.activeAttack = {
        id: globalAttackCounter++,
        kind: 'punch',
        variant,
        limb: this.comboStep % 2 === 1 ? 'rightFist' : 'leftFist',
        startTime: dur * 0.18,
        endTime: dur * 0.64,
        duration: dur,
        strikeRadius: 0.26,
        maxReach: this.config.reach * 1.05,
        damage:
          variant === 'low'
            ? Math.round(this.config.punchDamage * 0.92)
            : this.config.punchDamage,
        knockbackX: variant === 'air' ? 4.6 : 3.8,
        knockbackY: 0,
        hitstun: 0.24,
        hitConfirmed: false,
      };
      this.setState('punch');
      return 'punch';
    } else {
      const dur = 0.34 / spd;
      if (this.isGrounded) {
        this.vx = this.facing * (pressingForward ? 4.8 : 3.2);
      }
      this.activeAttack = {
        id: globalAttackCounter++,
        kind: 'kick',
        variant,
        limb: 'rightFoot',
        startTime: dur * 0.22,
        endTime: dur * 0.66,
        duration: dur,
        strikeRadius: 0.31,
        maxReach: this.config.reach * 1.22,
        damage:
          variant === 'low'
            ? Math.round(this.config.kickDamage * 0.9)
            : this.config.kickDamage,
        knockbackX: variant === 'low' ? 5.6 : 6.4,
        knockbackY: variant === 'low' ? 3.2 : 2.1,
        hitstun: 0.32,
        hitConfirmed: false,
      };
      this.setState('kick');
      return 'kick';
    }
  }

  private startMainMove(): void {
    const mm = this.config.mainMove;
    this.mainMoveCooldown = mm.cooldown;
    this.hasPrevTip = false;
    const dur = 0.48 / Math.max(0.85, this.config.attackSpeed * 0.94);
    this.vx = this.facing * 6.2;
    const mappedLimb: ActiveAttackData['limb'] =
      mm.id === 'kachori_belly_bash'
        ? 'torso'
        : mm.limb === 'combo_dual'
          ? 'bothFists'
          : mm.limb;
    this.activeAttack = {
      id: globalAttackCounter++,
      kind: 'mainMove',
      variant: 'normal',
      limb: mappedLimb,
      startTime: dur * 0.24,
      endTime: dur * 0.72,
      duration: dur,
      strikeRadius: mappedLimb === 'torso' ? 0.42 : 0.35,
      maxReach: this.config.reach * mm.reachMultiplier,
      damage: mm.damage,
      knockbackX: mm.knockbackX,
      knockbackY: mm.knockbackY,
      hitstun: 0.4,
      hitConfirmed: false,
    };
    this.setState('mainMove');
  }

  private startSpecial(opponentMaxHealth: number): void {
    this.specialMeter = 0;
    this.specialCooldown = 4.5;
    this.hasPrevTip = false;
    // EXACT special damage percentage preserved:
    // DARSHIL = 60% of opponent max HP; all other fighters = 40% of opponent max HP.
    const exactSpecialDamage = Math.round(
      opponentMaxHealth * this.config.specialDamageRatio,
    );
    const dur = 0.88;
    this.activeAttack = {
      id: globalAttackCounter++,
      kind: 'special',
      variant: 'normal',
      limb: this.config.megaMove.limb,
      startTime: dur * 0.31,
      endTime: dur * 0.78,
      duration: dur,
      strikeRadius: 0.46,
      maxReach: this.config.reach * 2.15,
      damage: exactSpecialDamage,
      knockbackX: 12.6,
      knockbackY: 6.6,
      hitstun: 0.64,
      hitConfirmed: false,
    };
    this.setState('special');
  }

  /**
   * Animation-driven swept 3D limb-capsule hitbox vs defender's true 3D multi-zone hurtbox.
   * Prevents both phantom whiff hits AND fast-animation pass-through misses.
   */
  checkAttackAgainst(defender: CharacterController): HitResult | null {
    const atk = this.activeAttack;
    if (!atk || atk.hitConfirmed) return null;
    if (this.stateTime < atk.startTime || this.stateTime > atk.endTime) {
      return null;
    }
    if (defender.state === 'defeat' || defender.state === 'recovery') {
      return null;
    }

    // Update matrices so joint & limb tips reflect this exact animation frame
    this.rig.root.updateMatrixWorld(true);
    defender.rig.root.updateMatrixWorld(true);

    // Direction & maximum reach check
    const relX = (defender.x - this.x) * this.facing;
    if (relX < -0.35 || relX > atk.maxReach + defender.radius + 0.15) {
      return null;
    }

    // Defender 3D world-space hurtbox tuned closely to mesh silhouettes (zero phantom hits)
    const defScale = defender.isBeast ? 1.18 : defender.config.appearance.heightScale * FIGHTER_BASE_SCALE;
    const defHurtRadius = defender.radius + (defender.isBeast ? 0.18 : 0.04);
    const defMinY = defender.y + 0.06;
    const defMaxY =
      defender.y + (defender.isBeast ? 1.75 : defender.state === 'crouch' ? 1.06 : 1.96) * defScale;

    // Resolve active limb joint + striking tip (supports dual-limb spinning combos cleanly)
    const testLimb = (
      jointObj: THREE.Object3D,
      tipObj: THREE.Object3D,
      useSweptPrev: boolean,
    ): boolean => {
      jointObj.getWorldPosition(_jointPos);
      tipObj.getWorldPosition(_tipPos);

      // 1. Test current animated limb segment (elbow->fist or knee->foot)
      const seg = segmentToHurtboxDistance(
        _jointPos.x,
        _jointPos.y,
        _tipPos.x,
        _tipPos.y,
        defender.x,
        defMinY,
        defMaxY,
        _closestPt,
      );
      const hitTol = defHurtRadius + atk.strikeRadius * 0.92;
      const vertTol = atk.strikeRadius * 0.92 + 0.14;

      let connected = seg.horizDist <= hitTol && seg.vertDist <= vertTol;

      // 2. Test swept previous-frame -> current-frame limb tip to prevent fast-swing tunneling
      if (!connected && useSweptPrev && this.hasPrevTip) {
        const swept = segmentToHurtboxDistance(
          this.prevTipPos.x,
          this.prevTipPos.y,
          _tipPos.x,
          _tipPos.y,
          defender.x,
          defMinY,
          defMaxY,
          _closestPt,
        );
        connected = swept.horizDist <= hitTol && swept.vertDist <= vertTol;
      }

      if (useSweptPrev) {
        this.prevTipPos.copy(_tipPos);
        this.hasPrevTip = true;
      }
      return connected;
    };

    let hitConnected = false;
    if (atk.limb === 'leftFist') {
      hitConnected = testLimb(this.rig.leftElbow, this.rig.leftFistTip, true);
    } else if (
      atk.limb === 'rightFist' ||
      atk.limb === 'special_fist' ||
      atk.limb === 'bothFists'
    ) {
      hitConnected = testLimb(this.rig.rightElbow, this.rig.rightFistTip, true);
      if (
        !hitConnected &&
        (atk.limb === 'special_fist' || atk.limb === 'bothFists')
      ) {
        hitConnected = testLimb(this.rig.leftElbow, this.rig.leftFistTip, false);
      }
    } else if (atk.limb === 'torso') {
      hitConnected =
        testLimb(this.rig.pelvis, this.rig.torsoCenter, true) ||
        testLimb(this.rig.rightElbow, this.rig.rightFistTip, false);
    } else if (atk.limb === 'rightFoot' || atk.limb === 'special_kick') {
      hitConnected = testLimb(this.rig.rightKnee, this.rig.rightFootTip, true);
    } else {
      // Combo finisher tests both spinning foot & uppercut fist!
      hitConnected =
        testLimb(this.rig.rightKnee, this.rig.rightFootTip, true) ||
        testLimb(this.rig.rightElbow, this.rig.rightFistTip, false);
    }

    if (!hitConnected) return null;

    // Confirmed physical contact! Lock out duplicate hits from this swing.
    atk.hitConfirmed = true;

    const isSpecial = atk.kind === 'special';
    const isMainMove = atk.kind === 'mainMove';
    const isThrow = atk.kind === 'throw';
    // Throws & Special Mega Moves break regular standing guards (Tekken style)!
    const blocked =
      !isSpecial && !isThrow && defender.isBlocking && defender.facing !== this.facing;

    // Realistic combo scaling on normal strikes (prevents 1-touch melts while keeping specials exact!)
    let rawDamage = atk.damage;
    if (!isSpecial && !isMainMove && !blocked && this.comboCount >= 1) {
      const scaleFactor = this.comboCount === 1 ? 0.9 : 0.82;
      rawDamage = Math.round(rawDamage * scaleFactor);
    }

    const finalDamage = blocked
      ? Math.round(rawDamage * (isMainMove ? 0.25 : 0.2))
      : rawDamage;
    defender.health = Math.max(0, defender.health - finalDamage);

    if (blocked) {
      defender.vx = this.facing * atk.knockbackX * 0.44;
      defender.blockRecoil = 1.0;
      this.addSpecialMeter(isMainMove ? 5 : 3);
      defender.addSpecialMeter(isMainMove ? 8 : 6);
    } else {
      defender.hitFlash = 1.0;
      defender.activeAttack = null;
      defender.hasPrevTip = false;
      defender.vx = this.facing * atk.knockbackX;
      defender.hitIntensity =
        isMainMove || atk.kind === 'kick' || atk.kind === 'combo' ? 1.28 : 0.9;
      if (atk.knockbackY > 0.5) {
        defender.vy = atk.knockbackY;
        defender.isGrounded = false;
      }
      if (
        isSpecial ||
        isMainMove ||
        isThrow ||
        atk.kind === 'combo' ||
        (atk.variant === 'low' && atk.kind === 'kick')
      ) {
        defender.setState('knockback');
      } else {
        defender.hitstunTimer = atk.hitstun;
        defender.setState('hit');
      }

      if (!isSpecial) {
        this.addSpecialMeter(
          isMainMove
            ? 12
            : atk.kind === 'combo'
              ? 9
              : atk.kind === 'kick'
                ? 7
                : 5,
        );
      }
      defender.addSpecialMeter(isSpecial ? 10 : isMainMove ? 6 : 4);

      this.comboCount++;
      this.comboWindowTimer = 1.85;
    }

    defender.rig.torsoCenter.getWorldPosition(_defTorso);
    defender.rig.head.getWorldPosition(_defHead);
    const hitX = THREE.MathUtils.lerp(_closestPt.x, _defTorso.x, 0.35);
    const hitY = THREE.MathUtils.clamp(
      THREE.MathUtils.lerp(_closestPt.y, _defTorso.y, 0.28),
      0.42,
      Math.max(_defHead.y, 2.4),
    );

    return {
      connected: true,
      blocked,
      isThrow,
      damage: finalDamage,
      isMainMove,
      isSpecial,
      isComboFinisher: atk.kind === 'combo',
      kind: atk.kind,
      hitX,
      hitY,
      attackerCombo: this.comboCount,
    };
  }

  setState(next: FighterAnimState): void {
    this.state = next;
    this.stateTime = 0;
  }

  syncTransform(jitterX = 0): void {
    this.rig.root.position.set(this.x + jitterX, this.y, 0);
    this.rig.bodyPivot.rotation.y = this.facing === 1 ? Math.PI / 2 : -Math.PI / 2;
    this.rig.contactShadow.position.y = -this.y + 0.025;
    const shadowScale = Math.max(0.45, 1 - this.y * 0.14);
    this.rig.contactShadow.scale.set(shadowScale, shadowScale, 1);
  }

  dispose(): void {
    disposeFighterRig(this.rig);
  }
}
