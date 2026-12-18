import * as THREE from 'three';

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();

export class CameraManager {
  // Closer, heroic fighting-game framing consistent across all 4 arenas
  private currentPos = new THREE.Vector3(0, 2.25, 7.1);
  private currentLook = new THREE.Vector3(0, 1.62, 0);
  private shakeIntensity = 0;
  private shakeDirX = 0;
  private impactZoomPunch = 0;
  private cinematicTimer = 0;
  private cinematicFocusX = 0;
  private cinematicMode: 'none' | 'intro' | 'special' | 'ko' | 'victory' = 'none';

  addShake(amount: number, dirX = 0, zoomPunch = 0): void {
    this.shakeIntensity = Math.min(0.75, Math.max(this.shakeIntensity, amount));
    if (dirX !== 0) {
      this.shakeDirX = Math.sign(dirX);
    }
    if (zoomPunch > 0) {
      this.impactZoomPunch = Math.min(0.72, Math.max(this.impactZoomPunch, zoomPunch));
    }
  }

  triggerIntroPan(): void {
    this.cinematicMode = 'intro';
    this.cinematicTimer = 1.15;
  }

  triggerSpecialFocus(fighterX: number): void {
    this.cinematicMode = 'special';
    this.cinematicFocusX = fighterX;
    this.cinematicTimer = 0.64;
  }

  triggerKOFocus(winnerX: number): void {
    this.cinematicMode = 'ko';
    this.cinematicFocusX = winnerX;
    this.cinematicTimer = 0.72;
  }

  triggerVictoryFocus(winnerX: number): void {
    this.cinematicMode = 'victory';
    this.cinematicFocusX = winnerX;
    this.cinematicTimer = 4.5;
  }

  reset(): void {
    this.shakeIntensity = 0;
    this.shakeDirX = 0;
    this.impactZoomPunch = 0;
    this.cinematicTimer = 0;
    this.cinematicMode = 'none';
    this.currentPos.set(0, 2.25, 7.1);
    this.currentLook.set(0, 1.62, 0);
  }

  update(
    camera: THREE.Camera,
    isPresentingXR: boolean,
    mode: 'menu' | 'combat',
    p1X: number,
    p1Y: number,
    p2X: number,
    p2Y: number,
    time: number,
    dt: number,
  ): void {
    if (isPresentingXR) return;

    if (mode === 'menu') {
      // Smooth showcase framing both larger fighters & arena landmarks cleanly
      _targetPos.set(
        Math.sin(time * 0.26) * 1.9,
        2.32 + Math.sin(time * 0.42) * 0.16,
        7.25 + Math.cos(time * 0.24) * 0.45,
      );
      _targetLook.set(0, 1.66, -0.35);
    } else if (this.cinematicTimer > 0) {
      this.cinematicTimer = Math.max(0, this.cinematicTimer - dt);
      if (this.cinematicMode === 'intro') {
        const prog = 1 - this.cinematicTimer / 1.15;
        const sweepX = THREE.MathUtils.lerp(-2.8, 0, prog);
        const sweepZ = THREE.MathUtils.lerp(9.6, 7.2, prog);
        _targetPos.set(sweepX, 2.65 - prog * 0.4, sweepZ);
        _targetLook.set(sweepX * 0.4, 1.65, -0.2);
      } else if (this.cinematicMode === 'special') {
        _targetPos.set(this.cinematicFocusX * 0.72, 2.15, 5.45);
        _targetLook.set(this.cinematicFocusX, 1.65, 0);
      } else if (this.cinematicMode === 'ko') {
        _targetPos.set(this.cinematicFocusX * 0.55, 1.95, 5.1);
        _targetLook.set(this.cinematicFocusX * 0.75, 1.55, 0);
      } else {
        // Heroic low-angle victory orbit
        const angle = (4.5 - this.cinematicTimer) * 0.55;
        _targetPos.set(
          this.cinematicFocusX + Math.sin(angle) * 3.25,
          2.02,
          Math.cos(angle) * 3.25 + 1.45,
        );
        _targetLook.set(this.cinematicFocusX, 1.62, 0);
      }
      if (this.cinematicTimer <= 0) {
        this.cinematicMode = 'none';
      }
    } else {
      // Dynamic 3D-feel fighting camera inspired by Tekken/Street Fighter framing:
      // Keeps both 1.32x fighters large, crisp, and clearly readable at all ranges.
      const midX = THREE.MathUtils.clamp((p1X + p2X) * 0.5, -3.9, 3.9);
      const midY = Math.max(p1Y, p2Y) * 0.34;
      const dist = Math.abs(p2X - p1X);
      const zoomZ =
        THREE.MathUtils.clamp(5.55 + dist * 0.54, 6.05, 9.85) -
        this.impactZoomPunch;
      const camY = THREE.MathUtils.clamp(
        2.2 + midY * 0.55 + dist * 0.04,
        2.1,
        3.35,
      );
      // Subtle dynamic stage-angle offset so 3D depth shines as fighters move across the arena
      const angleBiasX = midX * 0.12;

      _targetPos.set(midX + angleBiasX, camY, zoomZ);
      _targetLook.set(midX, 1.58 + midY * 0.42, 0);
    }

    const alpha = 1 - Math.exp(-8.8 * dt);
    this.currentPos.lerp(_targetPos, alpha);
    this.currentLook.lerp(_targetLook, alpha);

    // Smooth decay of micro-zoom punch & directional impact camera shake
    if (this.impactZoomPunch > 0.005) {
      this.impactZoomPunch *= Math.exp(-9.5 * dt);
    } else {
      this.impactZoomPunch = 0;
    }

    let sx = 0;
    let sy = 0;
    if (this.shakeIntensity > 0.004) {
      const wave = Math.sin(time * 72);
      sx =
        ((Math.random() - 0.5) * 1.5 + this.shakeDirX * wave * 0.55) *
        this.shakeIntensity;
      sy = (Math.random() - 0.5) * 1.4 * this.shakeIntensity;
      this.shakeIntensity *= Math.exp(-13.5 * dt);
    } else {
      this.shakeIntensity = 0;
      this.shakeDirX = 0;
    }

    camera.position.set(
      this.currentPos.x + sx,
      this.currentPos.y + sy,
      this.currentPos.z,
    );
    camera.lookAt(this.currentLook);
  }
}
