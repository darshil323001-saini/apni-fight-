import type { AIDifficulty, PlayerInputState, TrainingDummyMode } from '../types.ts';
import type { CharacterController } from './CharacterController.ts';

export class AIController {
  private decisionTimer = 0;
  private desiredAction: 'approach' | 'retreat' | 'idle' | 'block' | 'crouch' =
    'idle';
  private attackCooldown = 0;

  // Reusable zero-GC output state
  private out: PlayerInputState = {
    left: false,
    right: false,
    jump: false,
    crouch: false,
    block: false,
    punchPressed: false,
    kickPressed: false,
    mainMovePressed: false,
    specialPressed: false,
    jumpPressed: false,
  };

  reset(): void {
    this.decisionTimer = 0.25;
    this.desiredAction = 'idle';
    this.attackCooldown = 0.4;
  }

  private clearOut(): PlayerInputState {
    const o = this.out;
    o.left = false;
    o.right = false;
    o.jump = false;
    o.crouch = false;
    o.block = false;
    o.punchPressed = false;
    o.kickPressed = false;
    o.mainMovePressed = false;
    o.specialPressed = false;
    o.jumpPressed = false;
    return o;
  }

  computeTrainingDummyInput(
    dummyMode: TrainingDummyMode,
    self: CharacterController,
    opponent: CharacterController,
    dt: number,
  ): PlayerInputState {
    if (dummyMode === 'active') {
      return this.computeInput('medium', self, opponent, dt);
    }
    const out = this.clearOut();
    out.block = dummyMode === 'block';
    return out;
  }

  computeInput(
    difficulty: AIDifficulty,
    self: CharacterController,
    opponent: CharacterController,
    dt: number,
  ): PlayerInputState {
    const out = this.clearOut();

    this.decisionTimer -= dt;
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);

    const dx = opponent.x - self.x;
    const dist = Math.abs(dx);
    const dirToOpp = dx >= 0 ? 1 : -1;

    // Difficulty-scaled reaction parameters (strictly fair: obeys all meters, cooldowns, hitboxes)
    const cfg =
      difficulty === 'easy'
        ? {
            reactInterval: 0.44,
            blockChance: 0.2,
            aggression: 0.42,
            specialChance: 0.35,
            attackDelay: 0.62,
          }
        : difficulty === 'medium'
          ? {
              reactInterval: 0.24,
              blockChance: 0.48,
              aggression: 0.68,
              specialChance: 0.65,
              attackDelay: 0.36,
            }
          : {
              reactInterval: 0.13,
              blockChance: 0.74,
              aggression: 0.86,
              specialChance: 0.88,
              attackDelay: 0.22,
            };

    // React to opponent's active attack with block or jump
    if (opponent.activeAttack && dist < opponent.config.reach + 1.0) {
      if (this.decisionTimer <= 0) {
        this.decisionTimer = cfg.reactInterval;
        const roll = Math.random();
        if (roll < cfg.blockChance) {
          this.desiredAction = 'block';
        } else if (roll < cfg.blockChance + 0.14 && self.isGrounded) {
          out.jumpPressed = true;
          out.jump = true;
        } else {
          this.desiredAction = 'retreat';
        }
      }
    } else if (this.decisionTimer <= 0) {
      this.decisionTimer = cfg.reactInterval * (0.75 + Math.random() * 0.5);
      const roll = Math.random();
      if (dist > self.config.reach + 0.7) {
        this.desiredAction = roll < 0.82 ? 'approach' : 'idle';
        if (roll > 0.88 && self.isGrounded) {
          out.jumpPressed = true;
          out.jump = true;
        }
      } else if (dist < 1.05) {
        this.desiredAction = roll < 0.3 ? 'retreat' : roll < 0.48 ? 'block' : 'idle';
      } else {
        this.desiredAction = roll < 0.55 ? 'approach' : roll < 0.75 ? 'block' : 'idle';
      }
    }

    // Apply movement decision
    if (this.desiredAction === 'approach') {
      if (dirToOpp > 0) out.right = true;
      else out.left = true;
    } else if (this.desiredAction === 'retreat') {
      if (dirToOpp > 0) out.left = true;
      else out.right = true;
    } else if (this.desiredAction === 'block') {
      out.block = true;
    } else if (this.desiredAction === 'crouch') {
      out.crouch = true;
    }

    // Attack logic when in valid range (Mega Move -> Main Move -> Punch/Kick)
    if (this.attackCooldown <= 0 && self.canAct && !out.block) {
      if (
        self.isSpecialReady &&
        dist < self.config.reach * 1.95 &&
        Math.random() < cfg.specialChance
      ) {
        out.specialPressed = true;
        this.attackCooldown = cfg.attackDelay * 1.9;
      } else if (
        self.isMainMoveReady &&
        self.isGrounded &&
        dist <= self.config.reach * self.config.mainMove.reachMultiplier + 0.42 &&
        Math.random() < cfg.aggression * 0.46
      ) {
        out.mainMovePressed = true;
        this.attackCooldown = cfg.attackDelay * 1.55;
      } else if (
        dist <= self.config.reach + 0.55 &&
        Math.random() < cfg.aggression
      ) {
        if (Math.random() < 0.54) {
          out.punchPressed = true;
        } else {
          out.kickPressed = true;
        }
        this.attackCooldown = cfg.attackDelay * (0.7 + Math.random() * 0.5);
      }
    }

    return out;
  }
}
