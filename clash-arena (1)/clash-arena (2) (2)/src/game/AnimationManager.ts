import * as THREE from 'three';
import type { FighterAnimState, FighterId } from '../types.ts';
import type { FighterRig } from './CharacterBuilder.ts';

export type AttackVariant = 'normal' | 'low' | 'air';

interface PoseTargets {
  pelvisY: number;
  pelvisZ: number;
  pelvisRotX: number;
  pelvisRotY: number;
  pelvisRotZ: number;
  torsoRotX: number;
  torsoRotY: number;
  torsoRotZ: number;
  headRotX: number;
  headRotY: number;
  lShX: number;
  lShY: number;
  lShZ: number;
  lElX: number;
  rShX: number;
  rShY: number;
  rShZ: number;
  rElX: number;
  lHipX: number;
  lHipZ: number;
  lKneeX: number;
  rHipX: number;
  rHipZ: number;
  rKneeX: number;
}

// Reusable module-scope pose object (zero per-frame GC allocation!)
const _p: PoseTargets = {
  pelvisY: 1.1,
  pelvisZ: 0,
  pelvisRotX: 0,
  pelvisRotY: 0,
  pelvisRotZ: 0,
  torsoRotX: 0.08,
  torsoRotY: -0.22,
  torsoRotZ: 0,
  headRotX: -0.04,
  headRotY: 0.22,
  lShX: -0.82,
  lShY: 0.18,
  lShZ: 0.22,
  lElX: -1.18,
  rShX: -0.96,
  rShY: -0.24,
  rShZ: -0.24,
  rElX: -1.26,
  lHipX: -0.18,
  lHipZ: 0.1,
  lKneeX: 0.28,
  rHipX: 0.22,
  rHipZ: -0.1,
  rKneeX: 0.22,
};

function resetPoseTargets(): void {
  _p.pelvisY = 1.1;
  _p.pelvisZ = 0;
  _p.pelvisRotX = 0;
  _p.pelvisRotY = 0;
  _p.pelvisRotZ = 0;
  _p.torsoRotX = 0.08;
  _p.torsoRotY = -0.22;
  _p.torsoRotZ = 0;
  _p.headRotX = -0.04;
  _p.headRotY = 0.22;
  _p.lShX = -0.82;
  _p.lShY = 0.18;
  _p.lShZ = 0.22;
  _p.lElX = -1.18;
  _p.rShX = -0.96;
  _p.rShY = -0.24;
  _p.rShZ = -0.24;
  _p.rElX = -1.26;
  _p.lHipX = -0.18;
  _p.lHipZ = 0.1;
  _p.lKneeX = 0.28;
  _p.rHipX = 0.22;
  _p.rHipZ = -0.1;
  _p.rKneeX = 0.22;
}

export class AnimationManager {
  static updateRig(
    rig: FighterRig,
    fighterId: FighterId,
    state: FighterAnimState,
    stateTime: number,
    totalTime: number,
    comboStep: number,
    hitFlash: number,
    specialReady: boolean,
    isGrounded: boolean,
    dt: number,
    attackVariant: AttackVariant = 'normal',
    attackDuration = 0,
    blockRecoil = 0,
    hitIntensity = 1,
  ): void {
    if (rig.isBeast) {
      AnimationManager.animateBullRig(
        rig,
        state,
        stateTime,
        totalTime,
        hitFlash,
        specialReady,
        dt,
        attackDuration,
        blockRecoil,
        hitIntensity,
      );
      return;
    }

    resetPoseTargets();
    const p = _p;
    let dampRate = 18;

    let leftFistGlow = 0;
    let rightFistGlow = 0;
    let rightFootGlow = 0;

    const isHeavy = fighterId === 'DARSHIL' || fighterId === 'MNOJ';
    const isAgile = fighterId === 'DRSHTI' || fighterId === 'CHO-2';
    const isTactical = fighterId === 'GNJN';

    // Distinct per-character breathing & combat stance rhythm
    const idleFreq =
      isAgile || fighterId === 'C-YAN' ? 4.8 : isHeavy ? 2.9 : 3.8;
    const breath = Math.sin(totalTime * idleFreq);
    const weightShift = Math.sin(totalTime * idleFreq * 0.5);

    switch (state) {
      case 'dash': {
        // Explosive Tekken step-in / backstep dash with low athletic center of gravity
        const pulse = Math.sin(Math.min(1, stateTime / 0.18) * Math.PI);
        p.pelvisY = 0.94 - pulse * 0.08;
        p.pelvisZ = 0.18 * pulse;
        p.torsoRotX = 0.34;
        p.torsoRotY = -0.32;
        p.headRotY = 0.32;
        p.headRotX = -0.18;
        p.lShX = -1.25;
        p.rShX = -0.55;
        p.lElX = -1.55;
        p.rElX = -1.38;
        p.lHipX = -0.68;
        p.lKneeX = 0.92;
        p.rHipX = 0.58;
        p.rKneeX = 0.52;
        dampRate = 34;
        break;
      }

      case 'throw': {
        // Close-range Tekken clinch grab -> hip/shoulder slam!
        const dur = attackDuration > 0 ? attackDuration : 0.44;
        const t = Math.min(1, stateTime / dur);
        if (t < 0.34) {
          const grab = t / 0.34;
          p.pelvisY = 1.02 - grab * 0.06;
          p.pelvisZ = 0.36 * grab;
          p.torsoRotX = 0.22 * grab;
          p.lShX = -1.48 * grab;
          p.rShX = -1.48 * grab;
          p.lShY = 0.34 * grab;
          p.rShY = -0.34 * grab;
          p.lElX = -0.65 * grab;
          p.rElX = -0.65 * grab;
          leftFistGlow = grab * 0.72;
          rightFistGlow = grab * 0.72;
        } else {
          const slam = Math.sin(Math.min(1, (t - 0.34) / 0.42) * Math.PI * 0.5);
          p.pelvisY = 1.02 - slam * 0.14;
          p.pelvisZ = 0.36 - slam * 0.2;
          p.torsoRotY = -0.95 * slam;
          p.torsoRotX = 0.36 * slam;
          p.lShX = -2.2 * slam;
          p.rShX = 0.55 * slam;
          leftFistGlow = slam * 0.95;
          rightFistGlow = slam * 0.95;
        }
        dampRate = 44;
        break;
      }

      case 'idle': {
        // Grounded martial-arts combat stance: bent athletic knees, raised guard hands, subtle breathing & foot weight shift
        p.pelvisY = 1.04 + breath * 0.026;
        p.pelvisZ = weightShift * 0.045;
        p.lHipX = -0.28 + weightShift * 0.07;
        p.lKneeX = 0.44 - weightShift * 0.06;
        p.rHipX = 0.24 - weightShift * 0.07;
        p.rKneeX = 0.34 + weightShift * 0.06;
        if (isHeavy) {
          // Commanding heavyweight brawler guard
          p.pelvisY = 1.03 + breath * 0.024;
          p.torsoRotX = 0.1 + breath * 0.025;
          p.torsoRotY = -0.34 + weightShift * 0.05;
          p.headRotY = 0.34 - weightShift * 0.04;
          p.lShX = -1.04 + breath * 0.06;
          p.rShX = -0.86 - breath * 0.05;
          p.lShZ = 0.3;
          p.rShZ = -0.3;
          p.lElX = -1.44;
          p.rElX = -1.36;
          p.lHipZ = 0.18;
          p.rHipZ = -0.18;
        } else if (fighterId === 'DRSHTI') {
          // Agile kickboxer light-on-toes guard bounce
          p.pelvisY = 1.02 + Math.abs(breath) * 0.042;
          p.torsoRotX = 0.14;
          p.torsoRotY = -0.42 + weightShift * 0.06;
          p.headRotY = 0.4;
          p.lShX = -1.2 + breath * 0.08;
          p.rShX = -1.0 - breath * 0.08;
          p.lElX = -1.52;
          p.rElX = -1.52;
          p.lHipX = -0.36 + weightShift * 0.08;
          p.lKneeX = 0.52;
          p.rHipX = 0.28 - weightShift * 0.08;
          p.rKneeX = 0.38;
        } else if (isTactical) {
          // Poised wing-chun / counter-martial-artist guard
          p.torsoRotY = -0.48 + weightShift * 0.04;
          p.headRotY = 0.46;
          p.lShX = -0.98 + breath * 0.05;
          p.lElX = -1.16;
          p.rShX = -1.2 - breath * 0.04;
          p.rElX = -1.46;
          p.pelvisY = 1.03 + breath * 0.022;
        } else if (fighterId === 'CHO-2') {
          // Energetic prankster martial-arts footwork bounce
          p.pelvisY = 0.99 + Math.abs(breath) * 0.052;
          p.torsoRotZ = weightShift * 0.065;
          p.lShX = -1.12 + breath * 0.14;
          p.rShX = -1.1 - breath * 0.14;
          p.lElX = -1.44;
          p.rElX = -1.44;
          p.lKneeX = 0.5;
          p.rKneeX = 0.48;
        } else if (fighterId === 'C-YAN') {
          // Relaxed, sleepy foodie stance: lazy gentle sway & casual guard until provoked
          const lazySway = Math.sin(totalTime * 2.1);
          p.pelvisY = 1.03 + breath * 0.024;
          p.torsoRotX = 0.07 + lazySway * 0.03;
          p.torsoRotY = -0.26 + weightShift * 0.06;
          p.headRotX = -0.02 + lazySway * 0.05;
          p.headRotY = 0.26;
          p.lShX = -0.78 + lazySway * 0.06;
          p.rShX = -0.92 - breath * 0.05;
          p.lElX = -1.48;
          p.rElX = -1.26;
        } else if (fighterId === 'DU-SANT') {
          // Arrogant, rich swagger stance: puffed chest, cocky chin-up angle, sharp guard
          p.pelvisY = 1.05 + breath * 0.028;
          p.torsoRotX = -0.04 + breath * 0.02;
          p.torsoRotY = -0.44 + weightShift * 0.05;
          p.torsoRotZ = weightShift * 0.04;
          p.headRotX = -0.1;
          p.headRotY = 0.42;
          p.lShX = -0.96 + breath * 0.06;
          p.rShX = -1.16 - breath * 0.06;
          p.lElX = -1.32;
          p.rElX = -1.52;
        } else if (fighterId === 'BALLU MAMA') {
          // Playful unpredictable wildcard stance: bouncing feint rhythm & asymmetric southpaw guard
          const feint = Math.sin(totalTime * 5.2);
          p.pelvisY = 1.0 + Math.abs(feint) * 0.048;
          p.torsoRotX = 0.14;
          p.torsoRotY = -0.34 + feint * 0.14;
          p.torsoRotZ = Math.cos(totalTime * 2.6) * 0.05;
          p.headRotY = 0.32 - feint * 0.1;
          p.lShX = -1.24 + feint * 0.16;
          p.rShX = -0.88 - feint * 0.18;
          p.lElX = -1.36;
          p.rElX = -1.62;
          p.lHipX = -0.38;
          p.lKneeX = 0.56;
          p.rHipX = 0.24;
          p.rKneeX = 0.42;
        } else {
          // SMRT & DU-SANT disciplined boxing guard & rhythm
          p.pelvisY = 1.03 + breath * 0.032;
          p.torsoRotX = 0.11 + breath * 0.035;
          p.torsoRotY = -0.3 + weightShift * 0.05;
          p.headRotY = 0.3;
          p.lShX = -1.04 + breath * 0.08;
          p.rShX = -1.12 - breath * 0.07;
          p.lElX = -1.46;
          p.rElX = -1.48;
        }
        dampRate = 18;
        break;
      }

      case 'walk':
      case 'run': {
        const isRun = state === 'run';
        const freq = isRun ? 14.0 : 9.6;
        const stride = isRun ? 0.88 : 0.6;
        const w = Math.sin(totalTime * freq);
        const wCos = Math.cos(totalTime * freq);
        p.pelvisY = (isRun ? 1.02 : 1.08) + Math.abs(wCos) * (isRun ? 0.065 : 0.036);
        p.torsoRotX = isRun ? 0.28 : 0.14;
        p.torsoRotY = -0.18 + w * 0.2;
        p.headRotY = 0.18 - w * 0.12;
        p.lHipX = w * stride;
        p.rHipX = -w * stride;
        p.lKneeX = Math.max(0.14, -wCos * 0.74 + 0.35);
        p.rKneeX = Math.max(0.14, wCos * 0.74 + 0.35);
        p.lShX = -0.86 - w * 0.58;
        p.rShX = -0.86 + w * 0.58;
        p.lElX = -1.28;
        p.rElX = -1.28;
        dampRate = 30;
        break;
      }

      case 'jump': {
        if (stateTime < 0.065) {
          p.pelvisY = 0.88;
          p.torsoRotX = 0.28;
          p.lHipX = -0.7;
          p.lKneeX = 1.1;
          p.rHipX = -0.65;
          p.rKneeX = 1.05;
        } else {
          p.pelvisY = 1.12;
          p.torsoRotX = 0.16;
          p.lHipX = -0.88;
          p.lKneeX = 1.28;
          p.rHipX = -0.42;
          p.rKneeX = 0.88;
          p.lShX = -1.45;
          p.lShZ = 0.45;
          p.rShX = -1.15;
          p.rShZ = -0.45;
          p.lElX = -0.8;
          p.rElX = -1.0;
        }
        dampRate = 28;
        break;
      }

      case 'land': {
        const recover = Math.min(1, stateTime / 0.12);
        const squash = Math.sin(recover * Math.PI);
        p.pelvisY = 1.08 - squash * 0.2;
        p.torsoRotX = 0.12 + squash * 0.24;
        p.lHipX = -0.25 - squash * 0.45;
        p.lKneeX = 0.35 + squash * 0.72;
        p.rHipX = -0.15 - squash * 0.45;
        p.rKneeX = 0.3 + squash * 0.72;
        p.lShZ = 0.35 + squash * 0.3;
        p.rShZ = -0.35 - squash * 0.3;
        dampRate = 34;
        break;
      }

      case 'crouch': {
        p.pelvisY = 0.72;
        p.torsoRotX = 0.34;
        p.torsoRotY = -0.24;
        p.headRotX = -0.22;
        p.headRotY = 0.24;
        p.lHipX = -1.12;
        p.lKneeX = 1.65;
        p.rHipX = -0.94;
        p.rKneeX = 1.5;
        p.lShX = -0.95;
        p.lElX = -1.4;
        p.rShX = -1.05;
        p.rElX = -1.45;
        dampRate = 30;
        break;
      }

      case 'block': {
        const brace = Math.min(1, blockRecoil * 4.5);
        p.pelvisY = 0.98 - brace * 0.07;
        p.pelvisZ = -0.1 - brace * 0.18;
        p.torsoRotX = 0.15 - brace * 0.18;
        p.torsoRotY = -0.12 + brace * 0.08;
        p.lShX = -1.36 - brace * 0.14;
        p.lShY = 0.58;
        p.lShZ = 0.08;
        p.lElX = -1.72;
        p.rShX = -1.36 - brace * 0.14;
        p.rShY = -0.58;
        p.rShZ = -0.08;
        p.rElX = -1.72;
        p.lHipX = -0.36 - brace * 0.12;
        p.lKneeX = 0.58 + brace * 0.16;
        p.rHipX = 0.28 + brace * 0.1;
        p.rKneeX = 0.42;
        dampRate = 38;
        break;
      }

      case 'punch': {
        const dur = attackDuration > 0 ? attackDuration : 0.26;
        const t = Math.min(1, stateTime / dur);
        // Clean 3-beat arcade punch: crisp chamber (0..0.18) -> full extension impact (0.18..0.62) -> recovery (0.62..1)
        const snap =
          t < 0.18
            ? -(t / 0.18) * 0.32
            : t < 0.62
              ? Math.sin(Math.min(1, (t - 0.18) / 0.18) * Math.PI * 0.5)
              : Math.max(0, 1 - (t - 0.62) / 0.38);
        const posSnap = Math.max(0, snap);
        const altRight = comboStep % 2 === 1;

        if (attackVariant === 'low') {
          // Low crouching gut punch
          p.pelvisY = 0.74;
          p.pelvisZ = snap * 0.36;
          p.torsoRotX = 0.38 + posSnap * 0.16;
          p.lHipX = -1.06;
          p.lKneeX = 1.56;
          p.rHipX = -0.82;
          p.rKneeX = 1.38;
        } else if (attackVariant === 'air') {
          // Diving aerial fist smash!
          p.pelvisY = 1.1;
          p.pelvisZ = snap * 0.32;
          p.torsoRotX = 0.34 * posSnap;
          p.lHipX = -0.78;
          p.lKneeX = 1.24;
          p.rHipX = -0.32;
          p.rKneeX = 0.85;
        } else {
          p.pelvisZ = snap * (isHeavy ? 0.44 : 0.38);
          p.pelvisY = 1.03 - posSnap * 0.07;
          p.torsoRotX = 0.16 + posSnap * (isHeavy ? 0.28 : 0.2);
          p.lHipX = -0.45 * posSnap - 0.16;
          p.lKneeX = 0.54;
          p.rHipX = 0.45 * posSnap + 0.16;
          p.rKneeX = 0.28;
        }

        // Heavyweights throw wider hooking haymakers; agile/tactical throw sharp straights
        const hookSweep = isHeavy ? 0.42 : isTactical ? 0.08 : 0.18;
        if (altRight) {
          p.torsoRotY = (isHeavy ? 0.94 : 0.78) * snap - 0.16;
          p.headRotY = -0.64 * snap + 0.14;
          p.rShX =
            (attackVariant === 'low' ? -1.28 : attackVariant === 'air' ? -1.18 : -1.64) *
              posSnap -
            0.38 * (1 - posSnap);
          p.rShY = -hookSweep * posSnap;
          p.rShZ = isHeavy ? -0.22 * posSnap : -0.05;
          p.rElX = (isHeavy ? -0.28 : -0.04) * posSnap - 1.32 * (1 - posSnap);
          p.lShX = -0.74;
          p.lShY = 0.38;
          p.lElX = -1.68;
          rightFistGlow = posSnap * 0.84;
        } else {
          p.torsoRotY = -(isHeavy ? 0.94 : 0.78) * snap + 0.16;
          p.headRotY = 0.64 * snap - 0.14;
          p.lShX =
            (attackVariant === 'low' ? -1.28 : attackVariant === 'air' ? -1.18 : -1.64) *
              posSnap -
            0.38 * (1 - posSnap);
          p.lShY = hookSweep * posSnap;
          p.lShZ = isHeavy ? 0.22 * posSnap : 0.05;
          p.lElX = (isHeavy ? -0.28 : -0.04) * posSnap - 1.32 * (1 - posSnap);
          p.rShX = -0.74;
          p.rShY = -0.38;
          p.rElX = -1.68;
          leftFistGlow = posSnap * 0.84;
        }
        dampRate = 62;
        break;
      }

      case 'kick': {
        const dur = attackDuration > 0 ? attackDuration : 0.34;
        const t = Math.min(1, stateTime / dur);
        // 3-phase martial arts kick aligned strictly to active hitbox window (0.22..0.64)
        let chamber = 0;
        let extend = 0;
        if (t < 0.22) {
          chamber = t / 0.22;
          extend = 0;
        } else if (t < 0.64) {
          chamber = 1;
          extend = Math.min(1, (t - 0.22) / 0.13);
        } else {
          const rec = (t - 0.64) / 0.36;
          chamber = Math.max(0, 1 - rec);
          extend = Math.max(0, 1 - rec * 1.48);
        }

        if (attackVariant === 'low') {
          // Low crouching sweep kick!
          p.pelvisY = 0.62;
          p.pelvisZ = 0.26 * extend;
          p.pelvisRotY = -0.82 * extend;
          p.torsoRotX = 0.36;
          p.torsoRotY = 0.68 * extend;
          p.lHipX = -1.12;
          p.lKneeX = 1.66;
          p.rHipX = -0.68 * chamber - 0.56 * extend;
          p.rHipZ = -0.32 * extend;
          p.rKneeX = 1.25 * chamber * (1 - extend) + 0.05 * extend;
          p.lShX = -0.9;
          p.lShZ = 0.65 * extend;
          p.rShX = -0.65;
          p.rShZ = -0.65 * extend;
        } else if (attackVariant === 'air') {
          // Flying martial-arts jump kick!
          p.pelvisY = 1.1;
          p.pelvisZ = 0.32 * extend;
          p.pelvisRotY = -0.52 * extend;
          p.torsoRotX = -0.24 * extend;
          p.torsoRotY = 0.48 * extend;
          p.rHipX = -1.05 * chamber - 0.62 * extend;
          p.rKneeX = 1.25 * chamber * (1 - extend) + 0.04 * extend;
          p.lHipX = -0.85;
          p.lKneeX = 1.45;
          p.lShX = -1.35;
          p.lShZ = 0.62;
          p.rShX = -0.5;
          p.rShZ = -0.62;
        } else if (isAgile) {
          // High whipping roundhouse snap kick (DRSHTI & CHO-2)
          p.pelvisY = 1.14 + chamber * 0.07;
          p.pelvisZ = 0.14 * chamber + 0.34 * extend;
          p.pelvisRotY = -0.95 * chamber;
          p.pelvisRotZ = 0.42 * extend;
          p.torsoRotX = -0.28 * extend;
          p.torsoRotY = 0.78 * chamber;
          p.headRotY = 0.32 * chamber;
          p.rHipX = -1.28 * chamber - 0.58 * extend;
          p.rHipZ = -0.38 * extend;
          p.rKneeX = 1.52 * chamber * (1 - extend) + 0.03 * extend;
          p.lHipX = 0.16 * extend;
          p.lKneeX = 0.16;
          p.lShX = -1.24;
          p.lShZ = 0.62 * extend + 0.22;
          p.lElX = -1.42;
          p.rShX = -0.35;
          p.rShZ = -0.62 * extend - 0.22;
          p.rElX = -1.1;
        } else {
          // Crushing front-push / thrusting side kick (DARSHIL, MNOJ, SMRT, DU-SANT, C-YAN, GNJN)
          p.pelvisY = 1.12 + chamber * 0.05;
          p.pelvisZ = 0.12 * chamber + (isHeavy ? 0.38 : 0.32) * extend;
          p.pelvisRotY = (isHeavy ? -0.42 : -0.65) * chamber;
          p.pelvisRotZ = 0.26 * extend;
          p.torsoRotX = -0.26 * extend;
          p.torsoRotY = (isHeavy ? 0.38 : 0.56) * chamber;
          p.headRotY = 0.24 * chamber;
          p.rHipX = -1.16 * chamber - 0.56 * extend;
          p.rHipZ = -0.22 * extend;
          p.rKneeX = 1.46 * chamber * (1 - extend) + 0.03 * extend;
          p.lHipX = 0.2 * extend;
          p.lKneeX = 0.18;
          p.lShX = -1.2;
          p.lShZ = 0.56 * extend + 0.22;
          p.lElX = -1.42;
          p.rShX = -0.4;
          p.rShZ = -0.58 * extend - 0.22;
          p.rElX = -1.15;
        }

        rightFootGlow = extend * 0.9;
        dampRate = 58;
        break;
      }

      case 'combo': {
        // Dynamic 3-hit finisher: heavyweights slam a spinning haymaker uppercut; others unleash a flying spin-kick!
        const dur = attackDuration > 0 ? attackDuration : 0.4;
        const t = Math.min(1, stateTime / dur);
        const phase = Math.sin(t * Math.PI);
        p.pelvisY = 1.12 + phase * 0.22;
        p.pelvisZ = phase * 0.5;
        p.pelvisRotY = t * Math.PI * 2;
        p.torsoRotX = 0.24 * phase;
        p.rShX = (isHeavy ? -2.2 : -1.88) * phase;
        p.rElX = -0.06;
        p.lShX = -1.64 * phase;
        p.lElX = -0.14;
        p.rHipX = (isHeavy ? -1.15 : -1.52) * phase;
        p.rKneeX = 0.1;
        p.lHipX = 0.44 * phase;
        p.lKneeX = 0.65;
        rightFistGlow = phase * 0.96;
        rightFootGlow = phase * 0.92;
        dampRate = 52;
        break;
      }

      case 'mainMove': {
        // 8 unique character-specific Main Moves with crisp 3-phase Anticipation (0..0.24) -> Strike (0.24..0.68) -> Recovery (0.68..1.0)
        const dur = attackDuration > 0 ? attackDuration : 0.48;
        const t = Math.min(1, stateTime / dur);
        const wind = t < 0.24 ? t / 0.24 : 0;
        const strike =
          t >= 0.24 && t < 0.68
            ? Math.sin(Math.min(1, (t - 0.24) / 0.22) * Math.PI * 0.5)
            : t >= 0.68
              ? Math.max(0, 1 - (t - 0.68) / 0.32)
              : 0;

        if (fighterId === 'DARSHIL') {
          // BOSS UPPERCUT: deep squat coil -> skyward rising uppercut with huge torso rotation
          p.pelvisY = 1.04 - wind * 0.28 + strike * 0.26;
          p.pelvisZ = -0.14 * wind + 0.52 * strike;
          p.torsoRotX = 0.34 * wind - 0.28 * strike;
          p.torsoRotY = -0.78 * wind + 0.96 * strike;
          p.headRotY = -0.58 * strike;
          p.rShX = 0.36 * wind - 2.68 * strike;
          p.rElX = -1.5 * wind - 0.42 * strike;
          p.lShX = -0.7;
          p.lElX = -1.55;
          p.lHipX = -0.55 * wind - 0.3 * strike;
          p.lKneeX = 0.95 * wind + 0.22;
          p.rHipX = -0.45 * wind + 0.48 * strike;
          p.rKneeX = 0.85 * wind + 0.16;
          rightFistGlow = strike * 1.0;
        } else if (fighterId === 'SMRT') {
          // FLASH DOUBLE JAB: lightning twin straight jabs alternating left then right
          const sub = t >= 0.24 && t < 0.68 ? (t - 0.24) / 0.44 : 0;
          const jab1 = sub > 0 && sub < 0.52 ? Math.sin((sub / 0.52) * Math.PI) : 0;
          const jab2 = sub >= 0.42 && sub <= 1 ? Math.sin(((sub - 0.42) / 0.58) * Math.PI) : 0;
          p.pelvisY = 1.02 - wind * 0.1;
          p.pelvisZ = -0.1 * wind + 0.44 * Math.max(jab1, jab2);
          p.torsoRotX = 0.24 * Math.max(jab1, jab2);
          p.torsoRotY = -0.82 * jab1 + 0.88 * jab2;
          p.lShX = -1.72 * jab1 - 0.85 * (1 - jab1);
          p.lElX = -0.05 * jab1 - 1.45 * (1 - jab1);
          p.rShX = -1.76 * jab2 - 0.85 * (1 - jab2);
          p.rElX = -0.04 * jab2 - 1.45 * (1 - jab2);
          leftFistGlow = jab1 * 0.95;
          rightFistGlow = jab2 * 1.0;
        } else if (fighterId === 'DRSHTI') {
          // CRESCENT AXE KICK: towering high leg raise -> vertical crashing heel drop
          const sub = t < 0.24 ? 0 : t < 0.68 ? (t - 0.24) / 0.44 : 1;
          const lift = t < 0.24 ? wind : sub < 0.45 ? 1 : Math.max(0, 1 - (sub - 0.45) / 0.55);
          const chop = sub >= 0.4 ? Math.sin(Math.min(1, (sub - 0.4) / 0.45) * Math.PI * 0.5) : 0;
          p.pelvisY = 1.12 + lift * 0.16 - chop * 0.08;
          p.pelvisZ = 0.36 * strike;
          p.torsoRotX = -0.32 * lift + 0.24 * chop;
          p.pelvisRotY = -0.45 * strike;
          p.rHipX = -2.15 * lift - 1.1 * chop;
          p.rKneeX = 0.08;
          p.lShZ = 0.72 * strike;
          p.rShZ = -0.72 * strike;
          rightFootGlow = Math.max(lift * 0.5, chop) * 1.0;
        } else if (fighterId === 'GNJN') {
          // COUNTER PALM THRUST: serene coiled guard -> explosive dual-palm chi blast
          p.pelvisY = 1.0 - wind * 0.14;
          p.pelvisZ = -0.2 * wind + 0.52 * strike;
          p.torsoRotX = -0.14 * wind + 0.32 * strike;
          p.torsoRotY = -0.48 * wind + 0.14 * strike;
          p.lShX = -0.5 * wind - 1.62 * strike;
          p.rShX = -0.5 * wind - 1.62 * strike;
          p.lShZ = 0.4 * wind + 0.08;
          p.rShZ = -0.4 * wind - 0.08;
          p.lElX = -1.62 * wind - 0.05 * strike;
          p.rElX = -1.62 * wind - 0.05 * strike;
          p.lHipX = -0.48 * strike - 0.2;
          p.rHipX = 0.46 * strike + 0.15;
          leftFistGlow = strike * 1.0;
          rightFistGlow = strike * 1.0;
        } else if (fighterId === 'DU-SANT') {
          // DROPBEAT LOW SWEEP: breakdance drop + 360-degree spinning low sweep kick
          p.pelvisY = 1.02 - 0.44 * Math.max(wind, strike);
          p.pelvisZ = 0.38 * strike;
          p.pelvisRotY = t >= 0.2 ? ((t - 0.2) / 0.6) * Math.PI * 2 : -0.4 * wind;
          p.torsoRotX = 0.42 * strike;
          p.lHipX = -1.16 * strike;
          p.lKneeX = 1.66 * strike;
          p.rHipX = -0.95 * strike;
          p.rHipZ = -0.58 * strike;
          p.rKneeX = 0.08;
          p.lShZ = 0.88 * strike;
          p.rShZ = -0.88 * strike;
          rightFootGlow = strike * 1.0;
        } else if (fighterId === 'C-YAN') {
          // KACHORI BELLY BASH: arms-back puff windup -> thunderous charging chest/belly barge!
          p.pelvisY = 1.02 - wind * 0.12 + strike * 0.06;
          p.pelvisZ = -0.24 * wind + 0.64 * strike;
          p.torsoRotX = -0.22 * wind - 0.18 * strike;
          p.lShX = 0.42 * wind + 0.32 * strike;
          p.rShX = 0.42 * wind + 0.32 * strike;
          p.lShZ = 0.92 * Math.max(wind, strike);
          p.rShZ = -0.92 * Math.max(wind, strike);
          p.lElX = -0.65;
          p.rElX = -0.65;
          p.lHipX = -0.52 * strike;
          p.rHipX = 0.56 * strike;
          leftFistGlow = strike * 0.85;
          rightFistGlow = strike * 0.85;
        } else if (fighterId === 'CHO-2') {
          // JUGAAD FLYING KNEE: crouched spring -> soaring leaping flying knee strike
          p.pelvisY = 1.02 - wind * 0.26 + strike * 0.48;
          p.pelvisZ = -0.14 * wind + 0.54 * strike;
          p.torsoRotX = 0.3 * wind - 0.22 * strike;
          p.rHipX = -1.72 * strike;
          p.rKneeX = 1.58 * strike;
          p.lHipX = 0.48 * strike;
          p.lKneeX = 0.82 * strike;
          p.lShX = -1.45 * strike;
          p.rShX = 0.4 * strike;
          rightFootGlow = strike * 1.0;
        } else if (fighterId === 'BALLU MAMA') {
          // MAMA SURPRISE PALM: cheeky fake-out step-back -> explosive feint-twist twin palm lunge
          p.pelvisY = 1.02 - wind * 0.18 + strike * 0.08;
          p.pelvisZ = -0.22 * wind + 0.58 * strike;
          p.torsoRotY = -0.92 * wind + 0.38 * strike;
          p.torsoRotX = 0.28 * strike;
          p.lShX = -0.42 * wind - 1.66 * strike;
          p.rShX = -0.42 * wind - 1.66 * strike;
          p.lShZ = 0.56 * wind + 0.12;
          p.rShZ = -0.56 * wind - 0.12;
          p.lElX = -1.55 * wind - 0.06 * strike;
          p.rElX = -1.55 * wind - 0.06 * strike;
          p.lHipX = -0.52 * strike;
          p.rHipX = 0.5 * strike;
          leftFistGlow = strike * 1.0;
          rightFistGlow = strike * 1.0;
        } else {
          // MNOJ — GURJAR LARIAT: roaring wind-back -> lunging full-arm clothesline smash!
          p.pelvisY = 1.02 - wind * 0.14;
          p.pelvisZ = -0.22 * wind + 0.6 * strike;
          p.torsoRotX = 0.28 * strike;
          p.torsoRotY = -1.12 * wind + 1.24 * strike;
          p.headRotY = -0.6 * strike;
          p.rShX = -1.46 * strike - 0.4 * wind;
          p.rShY = 0.68 * wind - 0.72 * strike;
          p.rShZ = -0.82 * strike;
          p.rElX = -0.06;
          p.lShX = -0.82;
          p.lElX = -1.4;
          p.lHipX = -0.56 * strike;
          p.rHipX = 0.56 * strike;
          rightFistGlow = strike * 1.0;
        }
        dampRate = 54;
        break;
      }

      case 'special': {
        // 8 unique Mega Move cinematic animations: Charge (0..0.30) -> Unique Signature Surge (0.30..0.76) -> Recovery (0.76..1.0)
        const dur = attackDuration > 0 ? attackDuration : 0.88;
        const t = Math.min(1, stateTime / dur);
        if (t < 0.3) {
          const charge = t / 0.3;
          p.pelvisY = 0.92 - charge * 0.12;
          p.pelvisZ = -0.28 * charge;
          p.torsoRotX = -0.22 * charge;
          p.torsoRotY = -0.64 * charge;
          p.lShX = -0.35 - charge * 1.52;
          p.lShZ = 0.84 * charge;
          p.rShX = -0.35 - charge * 1.52;
          p.rShZ = -0.84 * charge;
          p.lElX = -1.44;
          p.rElX = -1.44;
          p.lHipX = -0.58 * charge;
          p.lKneeX = 0.94 * charge;
          p.rHipX = -0.58 * charge;
          p.rKneeX = 0.94 * charge;
          leftFistGlow = charge * 0.78;
          rightFistGlow = charge * 0.78;
        } else if (t < 0.76) {
          const phaseT = (t - 0.3) / 0.46;
          const surge = Math.min(1, phaseT / 0.25);

          if (fighterId === 'DARSHIL') {
            // DARSHIL DESTRUCTION: Leaping airborne meteor double-fist smash!
            const arc = Math.sin(phaseT * Math.PI);
            p.pelvisY = 1.02 + arc * 0.58;
            p.pelvisZ = 0.74 * surge;
            p.torsoRotX = -0.35 * (1 - phaseT) + 0.56 * phaseT;
            p.rShX = -2.65 * (1 - phaseT * 0.48);
            p.lShX = -2.65 * (1 - phaseT * 0.48);
            p.rElX = -0.06;
            p.lElX = -0.06;
            p.lHipX = -0.62 * arc;
            p.rHipX = 0.48 * arc;
            rightFistGlow = 1.0;
            leftFistGlow = 1.0;
          } else if (fighterId === 'SMRT') {
            // SMRT OVERDRIVE BARRAGE: Ultra-fast 4-hit alternating blitz punch flurry!
            const flurry = Math.sin(phaseT * Math.PI * 6);
            p.pelvisY = 1.02;
            p.pelvisZ = 0.58 * surge;
            p.torsoRotX = 0.28;
            p.torsoRotY = flurry * 0.86;
            p.lShX = flurry > 0 ? -1.78 : -0.65;
            p.lElX = flurry > 0 ? -0.04 : -1.55;
            p.rShX = flurry <= 0 ? -1.78 : -0.65;
            p.rElX = flurry <= 0 ? -0.04 : -1.55;
            leftFistGlow = flurry > 0 ? 1.0 : 0.45;
            rightFistGlow = flurry <= 0 ? 1.0 : 0.45;
          } else if (fighterId === 'DRSHTI') {
            // DRSHTI HURRICANE STORM: Rising aerial spiral hurricane kick!
            p.pelvisY = 1.24 + Math.sin(phaseT * Math.PI) * 0.34;
            p.pelvisZ = 0.48 * surge;
            p.pelvisRotY = phaseT * Math.PI * 5.5;
            p.pelvisRotZ = 0.28;
            p.rHipX = -1.66;
            p.rKneeX = 0.04;
            p.lHipX = -0.5;
            p.lKneeX = 1.1;
            p.lShZ = 1.35;
            p.rShZ = -1.35;
            rightFootGlow = 1.0;
          } else if (fighterId === 'GNJN') {
            // GNJN SHADOW ECLIPSE: Hovering serene twin-palm lunar energy surge!
            p.pelvisY = 1.14 + Math.sin(phaseT * Math.PI) * 0.22;
            p.pelvisZ = 0.66 * surge;
            p.torsoRotX = 0.26 * surge;
            p.lShX = -1.68 * surge;
            p.rShX = -1.68 * surge;
            p.lShZ = 0.14;
            p.rShZ = -0.14;
            p.lElX = -0.04;
            p.rElX = -0.04;
            p.lHipX = -0.45;
            p.rHipX = 0.55;
            leftFistGlow = 1.0;
            rightFistGlow = 1.0;
          } else if (fighterId === 'DU-SANT') {
            // DU-SANT DESI DETONATOR: Spinning airborne drop-beat flip kick!
            p.pelvisY = 1.06 + Math.sin(phaseT * Math.PI) * 0.44;
            p.pelvisZ = 0.62 * surge;
            p.pelvisRotY = phaseT * Math.PI * 4;
            p.torsoRotX = 0.42 * surge;
            p.rHipX = -1.48;
            p.rKneeX = 0.06;
            p.lShX = -1.5;
            p.rShX = -1.5;
            rightFootGlow = 1.0;
            rightFistGlow = 0.85;
          } else if (fighterId === 'C-YAN') {
            // C-YAN KACHORI SUPERBLAST: Giant leaping cannonball chest-slam shockwave!
            const arc = Math.sin(phaseT * Math.PI);
            p.pelvisY = 1.0 + arc * 0.42;
            p.pelvisZ = 0.72 * surge;
            p.torsoRotX = -0.32 * surge;
            p.lShZ = 1.25;
            p.rShZ = -1.25;
            p.lShX = 0.25;
            p.rShX = 0.25;
            p.lHipX = -0.78;
            p.rHipX = -0.78;
            p.lKneeX = 0.95;
            p.rKneeX = 0.95;
            leftFistGlow = 1.0;
            rightFistGlow = 1.0;
          } else if (fighterId === 'CHO-2') {
            // CHO-2 TORNADO CHAKKAR: High-RPM horizontal cyclone double-kick spin!
            p.pelvisY = 1.28;
            p.pelvisZ = 0.54 * surge;
            p.pelvisRotY = phaseT * Math.PI * 8.0;
            p.rHipX = -1.56;
            p.rHipZ = -0.45;
            p.rKneeX = 0.04;
            p.lHipX = -0.82;
            p.lKneeX = 0.92;
            p.lShZ = 1.38;
            p.rShZ = -1.38;
            rightFootGlow = 1.0;
          } else if (fighterId === 'BALLU MAMA') {
            // BALLU MAMA PLOT TWIST: unpredictable triple-feint leaping meteor dropkick!
            const arc = Math.sin(phaseT * Math.PI);
            p.pelvisY = 1.18 + arc * 0.52;
            p.pelvisZ = 0.7 * surge;
            p.pelvisRotY = phaseT < 0.45 ? phaseT * Math.PI * 4.5 : Math.PI * 2;
            p.torsoRotX = -0.36 * surge;
            p.rHipX = -1.64;
            p.rKneeX = 0.05;
            p.lHipX = -1.24;
            p.lKneeX = 0.35;
            p.lShX = -1.4;
            p.lShZ = 0.85;
            p.rShX = -1.4;
            p.rShZ = -0.85;
            rightFootGlow = 1.0;
            leftFistGlow = 0.75;
            rightFistGlow = 0.75;
          } else {
            // MNOJ BHOOCHAL BREAKER: Titan two-handed overhead earth-shattering slam!
            const raise = phaseT < 0.4 ? phaseT / 0.4 : 1;
            const slam = phaseT >= 0.4 ? (phaseT - 0.4) / 0.6 : 0;
            p.pelvisY = 1.06 + raise * 0.34 - slam * 0.36;
            p.pelvisZ = 0.68 * surge;
            p.torsoRotX = -0.35 * raise + 0.85 * slam;
            p.lShX = -2.85 * raise + 1.55 * slam;
            p.rShX = -2.85 * raise + 1.55 * slam;
            p.lElX = -0.08;
            p.rElX = -0.08;
            p.lHipX = -0.68 * slam;
            p.lKneeX = 0.95 * slam + 0.2;
            p.rHipX = 0.56 * slam;
            rightFistGlow = 1.0;
            leftFistGlow = 1.0;
          }
        } else {
          const rec = (t - 0.76) / 0.24;
          p.pelvisY = 1.02 + rec * 0.04;
          p.torsoRotX = 0.2 * (1 - rec);
        }
        dampRate = 48;
        break;
      }

      case 'hit': {
        // Scales cleanly with impact intensity (light punch snap vs heavy kick stagger)
        const recoil =
          Math.sin(Math.min(1, stateTime / 0.24) * Math.PI) *
          THREE.MathUtils.clamp(hitIntensity, 0.7, 1.35);
        p.pelvisY = 1.06 - recoil * 0.06;
        p.pelvisZ = -0.3 * recoil;
        p.torsoRotX = -0.54 * recoil;
        p.torsoRotY = 0.42 * recoil;
        p.headRotX = -0.62 * recoil;
        p.lShX = -0.38;
        p.lShZ = 0.78 * recoil + 0.22;
        p.rShX = -0.38;
        p.rShZ = -0.78 * recoil - 0.22;
        p.lElX = -0.42;
        p.rElX = -0.42;
        p.lHipX = 0.16 * recoil;
        p.rHipX = -0.22 * recoil;
        dampRate = 52;
        break;
      }

      case 'knockback': {
        const airTumble = isGrounded ? 0 : Math.sin(stateTime * 9) * 0.14;
        p.pelvisY = isGrounded ? 0.54 : 0.98;
        p.pelvisRotX = -1.12 + airTumble;
        p.torsoRotX = -0.38;
        p.headRotX = -0.46;
        p.lShX = -2.15;
        p.lShZ = 0.66;
        p.rShX = -1.95;
        p.rShZ = -0.66;
        p.lHipX = -0.68;
        p.lKneeX = 0.56;
        p.rHipX = -0.46;
        p.rKneeX = 0.78;
        dampRate = 26;
        break;
      }

      case 'recovery': {
        // Fluid Tekken get-up roll & athletic kip-up back to fighting stance
        const up = Math.min(1, stateTime / 0.36);
        const ease = 1 - Math.pow(1 - up, 2);
        const rollPhase = up < 0.48 ? (up / 0.48) * Math.PI : Math.PI;
        p.pelvisY = 0.52 + ease * 0.56;
        p.pelvisRotX = -0.78 * (1 - ease) + (up < 0.48 ? Math.sin(rollPhase) * 0.45 : 0);
        p.torsoRotX = 0.42 * (1 - ease) + 0.1;
        p.lHipX = -0.82 * (1 - ease);
        p.lKneeX = 1.24 * (1 - ease) + 0.24;
        p.rHipX = -0.44 * (1 - ease);
        p.rKneeX = 0.9 * (1 - ease) + 0.2;
        p.lShX = -0.96;
        p.rShX = -0.98;
        dampRate = 26;
        break;
      }

      case 'victory': {
        const cheer = Math.sin(totalTime * 5.0);
        p.pelvisY = 1.11 + Math.abs(cheer) * 0.04;
        p.torsoRotX = -0.1;
        p.torsoRotY = Math.sin(totalTime * 2.2) * 0.16;
        if (isHeavy) {
          p.lShX = -2.3;
          p.lShZ = 0.55;
          p.lElX = -1.45;
          p.rShX = -2.65 + cheer * 0.15;
          p.rShZ = -0.4;
          p.rElX = -0.45;
        } else if (fighterId === 'GNJN' || fighterId === 'SMRT') {
          p.lShX = -1.0;
          p.lShY = 0.7;
          p.lElX = -1.5;
          p.rShX = -2.45 + cheer * 0.12;
          p.rElX = -0.35;
        } else if (fighterId === 'BALLU MAMA') {
          p.lShX = -1.65;
          p.lShZ = 0.42;
          p.lElX = -1.55;
          p.rShX = -2.75 + cheer * 0.18;
          p.rShZ = -0.25;
          p.rElX = -0.15;
          p.headRotY = Math.sin(totalTime * 3.0) * 0.2;
        } else {
          p.lShX = -2.65 + cheer * 0.16;
          p.lShZ = 0.48;
          p.lElX = -0.3;
          p.rShX = -2.65 - cheer * 0.16;
          p.rShZ = -0.48;
          p.rElX = -0.3;
        }
        dampRate = 14;
        break;
      }

      case 'defeat': {
        p.pelvisY = 0.42;
        p.pelvisRotX = -1.35;
        p.torsoRotX = -0.18;
        p.headRotX = 0.35;
        p.lShX = -0.3;
        p.lShZ = 0.85;
        p.lElX = -0.45;
        p.rShX = -0.3;
        p.rShZ = -0.85;
        p.rElX = -0.45;
        p.lHipX = -0.1;
        p.lKneeX = 0.3;
        p.rHipX = 0.12;
        p.rKneeX = 0.25;
        dampRate = 10;
        break;
      }
    }

    const alpha = 1 - Math.exp(-dampRate * dt);
    const lerp = THREE.MathUtils.lerp;

    rig.pelvis.position.y = lerp(rig.pelvis.position.y, p.pelvisY, alpha);
    rig.pelvis.position.z = lerp(rig.pelvis.position.z, p.pelvisZ, alpha);
    rig.pelvis.rotation.x = lerp(rig.pelvis.rotation.x, p.pelvisRotX, alpha);
    rig.pelvis.rotation.y = lerp(rig.pelvis.rotation.y, p.pelvisRotY, alpha);
    rig.pelvis.rotation.z = lerp(rig.pelvis.rotation.z, p.pelvisRotZ, alpha);

    rig.torso.rotation.x = lerp(rig.torso.rotation.x, p.torsoRotX, alpha);
    rig.torso.rotation.y = lerp(rig.torso.rotation.y, p.torsoRotY, alpha);
    rig.torso.rotation.z = lerp(rig.torso.rotation.z, p.torsoRotZ, alpha);

    rig.head.rotation.x = lerp(rig.head.rotation.x, p.headRotX, alpha);
    rig.head.rotation.y = lerp(rig.head.rotation.y, p.headRotY, alpha);

    rig.leftShoulder.rotation.x = lerp(rig.leftShoulder.rotation.x, p.lShX, alpha);
    rig.leftShoulder.rotation.y = lerp(rig.leftShoulder.rotation.y, p.lShY, alpha);
    rig.leftShoulder.rotation.z = lerp(rig.leftShoulder.rotation.z, p.lShZ, alpha);
    rig.leftElbow.rotation.x = lerp(rig.leftElbow.rotation.x, p.lElX, alpha);

    rig.rightShoulder.rotation.x = lerp(rig.rightShoulder.rotation.x, p.rShX, alpha);
    rig.rightShoulder.rotation.y = lerp(rig.rightShoulder.rotation.y, p.rShY, alpha);
    rig.rightShoulder.rotation.z = lerp(rig.rightShoulder.rotation.z, p.rShZ, alpha);
    rig.rightElbow.rotation.x = lerp(rig.rightElbow.rotation.x, p.rElX, alpha);

    rig.leftHip.rotation.x = lerp(rig.leftHip.rotation.x, p.lHipX, alpha);
    rig.leftHip.rotation.z = lerp(rig.leftHip.rotation.z, p.lHipZ, alpha);
    rig.leftKnee.rotation.x = lerp(rig.leftKnee.rotation.x, p.lKneeX, alpha);

    rig.rightHip.rotation.x = lerp(rig.rightHip.rotation.x, p.rHipX, alpha);
    rig.rightHip.rotation.z = lerp(rig.rightHip.rotation.z, p.rHipZ, alpha);
    rig.rightKnee.rotation.x = lerp(rig.rightKnee.rotation.x, p.rKneeX, alpha);

    // Strike energy trails on active fists & feet
    (rig.strikeGlows.leftFist.material as THREE.MeshBasicMaterial).opacity =
      leftFistGlow;
    rig.strikeGlows.leftFist.scale.setScalar(0.8 + leftFistGlow * 0.72);
    (rig.strikeGlows.rightFist.material as THREE.MeshBasicMaterial).opacity =
      rightFistGlow;
    rig.strikeGlows.rightFist.scale.setScalar(0.8 + rightFistGlow * 0.72);
    (rig.strikeGlows.rightFoot.material as THREE.MeshBasicMaterial).opacity =
      rightFootGlow;
    rig.strikeGlows.rightFoot.scale.setScalar(0.85 + rightFootGlow * 0.88);

    // Secondary motion on ponytail / bandana tails
    if (rig.ponytailOrExtra) {
      rig.ponytailOrExtra.rotation.x =
        0.22 + Math.sin(totalTime * 6.5) * 0.14 + (state === 'jump' ? 0.45 : 0);
      rig.ponytailOrExtra.rotation.z = Math.cos(totalTime * 4.2) * 0.1;
    }

    // Energy block shield shimmer + impact flare
    const showBlock = state === 'block';
    rig.blockShield.visible = showBlock;
    const shieldMat = rig.blockShield.material as THREE.MeshStandardMaterial;
    const blockFlare = Math.min(0.45, blockRecoil * 2.2);
    shieldMat.opacity = showBlock
      ? 0.34 + Math.sin(totalTime * 16) * 0.07 + blockFlare
      : 0;
    rig.blockShield.scale.setScalar(1 + blockFlare * 0.16);

    // Special-ready / MainMove / Darshil Boss glowing ground ring
    const auraMat = rig.specialAura.material as THREE.MeshBasicMaterial;
    const isBossAura = fighterId === 'DARSHIL';
    if (specialReady || state === 'special' || state === 'mainMove' || isBossAura) {
      const pulse = 0.5 + 0.5 * Math.sin(totalTime * (isBossAura ? 5.5 : 7));
      auraMat.opacity =
        state === 'special'
          ? 0.96
          : state === 'mainMove'
            ? 0.72
            : specialReady
              ? 0.36 + pulse * 0.34
              : 0.22 + pulse * 0.18;
      const s =
        state === 'special'
          ? 1.7 + pulse * 0.28
          : state === 'mainMove'
            ? 1.3 + pulse * 0.16
            : specialReady
              ? 1.04 + pulse * 0.14
              : 1.06 + pulse * 0.1;
      rig.specialAura.scale.set(s, s, 1);
      rig.specialAura.rotation.z =
        totalTime * (state === 'special' ? 3.8 : isBossAura ? 2.1 : 2.6);
    } else {
      auraMat.opacity = 0;
    }

    // Crisp hit flash highlight
    for (let i = 0; i < rig.flashMaterials.length; i++) {
      const m = rig.flashMaterials[i];
      const base = rig.baseEmissives[i];
      if (hitFlash > 0.01) {
        m.emissive.setRGB(
          base.r + hitFlash * 0.92,
          base.g + hitFlash * 0.28,
          base.b + hitFlash * 0.16,
        );
      } else {
        m.emissive.copy(base);
      }
    }
  }

  /**
   * Dedicated procedural quadruped kinematics for the Beast Trial Raging Bull.
   */
  private static animateBullRig(
    rig: FighterRig,
    state: FighterAnimState,
    stateTime: number,
    totalTime: number,
    hitFlash: number,
    specialReady: boolean,
    dt: number,
    attackDuration: number,
    blockRecoil: number,
    hitIntensity: number,
  ): void {
    let pelY = 1.02;
    let pelZ = -0.22;
    let pelRotX = 0;
    let torsoRotX = 0;
    let torsoRotY = 0;
    let headRotX = 0;
    let headRotY = 0;
    let flShX = 0;
    let frShX = 0;
    let rlHipX = 0;
    let rrHipX = 0;
    let flElX = 0;
    let frElX = 0;
    let tailRotZ = Math.sin(totalTime * 4.5) * 0.28;
    let hornGlow = 0;
    let hoofGlow = 0;
    let damp = 18;

    const breath = Math.sin(totalTime * 3.4);

    switch (state) {
      case 'idle': {
        pelY = 1.02 + breath * 0.025;
        headRotX = 0.12 + Math.sin(totalTime * 2.2) * 0.06;
        headRotY = Math.sin(totalTime * 1.4) * 0.1;
        torsoRotX = breath * 0.02;
        // Occasional impatient hoof scrape in idle
        const scrape = Math.max(0, Math.sin(totalTime * 2.5));
        frShX = -scrape * 0.22;
        frElX = scrape * 0.35;
        break;
      }
      case 'walk':
      case 'run':
      case 'dash': {
        const isFast = state !== 'walk';
        const freq = isFast ? 14.5 : 8.5;
        const amp = isFast ? 0.65 : 0.42;
        const g = Math.sin(totalTime * freq);
        pelY = 1.02 + Math.abs(Math.cos(totalTime * freq)) * (isFast ? 0.12 : 0.06);
        pelRotX = g * 0.08;
        headRotX = 0.36; // horns lowered to gore!
        flShX = g * amp;
        frShX = -g * amp;
        rlHipX = -g * amp * 0.9;
        rrHipX = g * amp * 0.9;
        tailRotZ = Math.sin(totalTime * 9) * 0.45;
        damp = 30;
        break;
      }
      case 'jump': {
        pelY = 1.18;
        pelRotX = -0.22;
        flShX = -0.75;
        frShX = -0.75;
        flElX = 0.7;
        frElX = 0.7;
        rlHipX = 0.55;
        rrHipX = 0.55;
        damp = 24;
        break;
      }
      case 'block': {
        const brace = Math.min(1, blockRecoil * 4);
        pelY = 0.92 - brace * 0.06;
        pelRotX = 0.12;
        headRotX = 0.48;
        flShX = -0.24;
        frShX = -0.24;
        damp = 32;
        break;
      }
      case 'punch':
      case 'throw': {
        // Violent upward & sideways Horn Gore Hook!
        const dur = attackDuration > 0 ? attackDuration : 0.34;
        const t = Math.min(1, stateTime / dur);
        const wind = t < 0.28 ? t / 0.28 : 0;
        const gore = t >= 0.28 ? Math.sin(Math.min(1, (t - 0.28) / 0.48) * Math.PI) : 0;
        pelY = 1.02 - wind * 0.08 + gore * 0.08;
        pelZ = -0.22 + gore * 0.38;
        headRotX = 0.58 * wind - 0.72 * gore;
        headRotY = -0.45 * wind + 0.55 * gore;
        torsoRotY = 0.28 * gore;
        hornGlow = gore * 0.92;
        damp = 46;
        break;
      }
      case 'kick':
      case 'combo': {
        // Heavy Front-Hoof Stomp / Double Buck!
        const dur = attackDuration > 0 ? attackDuration : 0.4;
        const t = Math.min(1, stateTime / dur);
        const stomp = Math.sin(t * Math.PI);
        pelY = 1.02 + stomp * 0.24;
        pelRotX = -0.34 * stomp;
        flShX = -0.95 * stomp;
        frShX = -1.18 * stomp;
        frElX = 0.65 * stomp;
        headRotX = -0.32 * stomp;
        hoofGlow = stomp;
        hornGlow = stomp * 0.65;
        damp = 48;
        break;
      }
      case 'mainMove': {
        // Hoof-scrape telegraph (0..0.34) -> Blistering Horn Charge (0.34..1)
        const dur = attackDuration > 0 ? attackDuration : 0.56;
        const t = Math.min(1, stateTime / dur);
        if (t < 0.34) {
          const scrape = Math.sin((t / 0.34) * Math.PI * 3);
          pelY = 0.94;
          headRotX = 0.55;
          frShX = -0.48 * Math.max(0, scrape);
          frElX = 0.68 * Math.max(0, scrape);
          hornGlow = (t / 0.34) * 0.6;
        } else {
          const charge = Math.sin(((t - 0.34) / 0.66) * Math.PI);
          pelY = 1.04 + charge * 0.08;
          pelZ = -0.22 + charge * 0.52;
          headRotX = 0.32 - charge * 0.6;
          flShX = Math.sin(t * 28) * 0.65;
          frShX = -Math.sin(t * 28) * 0.65;
          rlHipX = -flShX;
          rrHipX = -frShX;
          hornGlow = 1.0;
        }
        damp = 44;
        break;
      }
      case 'special': {
        // RAGING STAMPEDE FURY: Earth-shaking stomp charge!
        const dur = attackDuration > 0 ? attackDuration : 0.9;
        const t = Math.min(1, stateTime / dur);
        if (t < 0.3) {
          const crouchT = t / 0.3;
          pelY = 0.9 - crouchT * 0.14;
          pelRotX = -0.25 * crouchT;
          headRotX = 0.62 * crouchT;
          hornGlow = crouchT * 0.85;
        } else {
          const pt = (t - 0.3) / 0.7;
          const leap = Math.sin(pt * Math.PI);
          pelY = 1.05 + leap * 0.35;
          pelZ = -0.22 + leap * 0.66;
          pelRotX = -0.18 + pt * 0.36;
          headRotX = -0.5 * leap;
          flShX = Math.sin(t * 36) * 0.75;
          frShX = -Math.sin(t * 36) * 0.75;
          rlHipX = -flShX;
          rrHipX = -frShX;
          hornGlow = 1.0;
          hoofGlow = 1.0;
        }
        damp = 48;
        break;
      }
      case 'hit': {
        const rec = Math.sin(Math.min(1, stateTime / 0.24) * Math.PI) * hitIntensity;
        pelY = 1.02 - rec * 0.06;
        headRotX = -0.35 * rec;
        headRotY = 0.32 * rec;
        damp = 44;
        break;
      }
      case 'knockback':
      case 'defeat': {
        pelY = state === 'defeat' ? 0.56 : 0.82;
        pelRotX = state === 'defeat' ? -0.42 : -0.35;
        headRotX = 0.28;
        flShX = -0.6;
        frShX = -0.6;
        damp = 16;
        break;
      }
      case 'victory': {
        const roar = Math.abs(Math.sin(totalTime * 4.2));
        pelY = 1.18 + roar * 0.14;
        pelRotX = -0.44 - roar * 0.14;
        flShX = -0.82;
        frShX = -0.82;
        headRotX = -0.52;
        hornGlow = 0.6 + roar * 0.4;
        damp = 16;
        break;
      }
    }

    const alpha = 1 - Math.exp(-damp * dt);
    const lerp = THREE.MathUtils.lerp;

    rig.pelvis.position.y = lerp(rig.pelvis.position.y, pelY, alpha);
    rig.pelvis.position.z = lerp(rig.pelvis.position.z, pelZ, alpha);
    rig.pelvis.rotation.x = lerp(rig.pelvis.rotation.x, pelRotX, alpha);
    rig.torso.rotation.x = lerp(rig.torso.rotation.x, torsoRotX, alpha);
    rig.torso.rotation.y = lerp(rig.torso.rotation.y, torsoRotY, alpha);
    rig.head.rotation.x = lerp(rig.head.rotation.x, headRotX, alpha);
    rig.head.rotation.y = lerp(rig.head.rotation.y, headRotY, alpha);
    rig.leftShoulder.rotation.x = lerp(rig.leftShoulder.rotation.x, flShX, alpha);
    rig.rightShoulder.rotation.x = lerp(rig.rightShoulder.rotation.x, frShX, alpha);
    rig.leftElbow.rotation.x = lerp(rig.leftElbow.rotation.x, flElX, alpha);
    rig.rightElbow.rotation.x = lerp(rig.rightElbow.rotation.x, frElX, alpha);
    rig.leftHip.rotation.x = lerp(rig.leftHip.rotation.x, rlHipX, alpha);
    rig.rightHip.rotation.x = lerp(rig.rightHip.rotation.x, rrHipX, alpha);
    if (rig.tailPivot) {
      rig.tailPivot.rotation.z = lerp(rig.tailPivot.rotation.z, tailRotZ, alpha);
    }

    (rig.strikeGlows.leftFist.material as THREE.MeshBasicMaterial).opacity = hornGlow;
    (rig.strikeGlows.rightFist.material as THREE.MeshBasicMaterial).opacity = hornGlow;
    (rig.strikeGlows.rightFoot.material as THREE.MeshBasicMaterial).opacity = hoofGlow;

    const showBlock = state === 'block';
    rig.blockShield.visible = showBlock;
    (rig.blockShield.material as THREE.MeshStandardMaterial).opacity = showBlock
      ? 0.36 + Math.min(0.4, blockRecoil * 2)
      : 0;

    const auraMat = rig.specialAura.material as THREE.MeshBasicMaterial;
    const pulse = 0.5 + 0.5 * Math.sin(totalTime * 6.5);
    if (specialReady || state === 'special' || state === 'mainMove') {
      auraMat.opacity = state === 'special' ? 0.94 : state === 'mainMove' ? 0.72 : 0.35 + pulse * 0.3;
      const sc = state === 'special' ? 1.55 : 1.15 + pulse * 0.14;
      rig.specialAura.scale.set(sc, sc, 1);
    } else {
      auraMat.opacity = 0.18 + pulse * 0.1;
      rig.specialAura.scale.setScalar(1.0);
    }

    for (let i = 0; i < rig.flashMaterials.length; i++) {
      const m = rig.flashMaterials[i];
      const base = rig.baseEmissives[i];
      if (hitFlash > 0.01) {
        m.emissive.setRGB(
          base.r + hitFlash * 0.92,
          base.g + hitFlash * 0.25,
          base.b + hitFlash * 0.14,
        );
      } else {
        m.emissive.copy(base);
      }
    }
  }
}
