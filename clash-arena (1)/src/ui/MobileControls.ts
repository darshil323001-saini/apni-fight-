import type { GameManager } from '../game/GameManager.ts';
import type { ControlScale, GameMode, MobileControlMode } from '../types.ts';

export class MobileControls {
  readonly root: HTMLDivElement;
  private rotateBanner: HTMLDivElement;
  private controlsLayer: HTMLDivElement;
  private stickBase: HTMLDivElement;
  private stickKnob: HTMLDivElement;
  private specialBtn: HTMLButtonElement;
  private specialFill: HTMLDivElement;
  private mainBtn: HTMLButtonElement;
  private mainFill: HTMLDivElement;
  private p2ControlsGroup: HTMLDivElement;

  private activeStickPointer: number | null = null;
  private activeButtonPointers = new Map<HTMLButtonElement, number>();
  private activeMovePointers = new Map<HTMLButtonElement, number>();
  private bannerDismissed = false;
  private isTouchDevice: boolean;
  private currentVisible = false;

  constructor(private game: GameManager) {
    this.isTouchDevice =
      'ontouchstart' in window || navigator.maxTouchPoints > 0;

    this.root = document.createElement('div');
    this.root.className = 'mobile-controls-root';

    // Friendly non-blocking rotate-device suggestion banner for portrait phones
    this.rotateBanner = document.createElement('div');
    this.rotateBanner.className = 'rotate-suggestion hidden';
    this.rotateBanner.innerHTML = `
      <span>Rotate device to <strong>Landscape</strong> for best fighting controls</span>
      <button type="button" class="rotate-dismiss-btn" aria-label="Dismiss rotate hint">Play Anyway</button>
    `;
    this.rotateBanner
      .querySelector('.rotate-dismiss-btn')!
      .addEventListener('click', () => {
        this.bannerDismissed = true;
        this.rotateBanner.classList.add('hidden');
      });
    this.root.appendChild(this.rotateBanner);

    // Main touch pad layer
    this.controlsLayer = document.createElement('div');
    this.controlsLayer.className = 'touch-layer hidden';
    this.controlsLayer.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });
    this.root.appendChild(this.controlsLayer);

    // LEFT CLUSTER: Virtual Joystick + Quick Jump/Crouch Indicators
    const leftCluster = document.createElement('div');
    leftCluster.className = 'touch-left-cluster';

    const quickVert = document.createElement('div');
    quickVert.className = 'touch-vert-btns';
    const jumpBtn = this.makeActionButton('▲', 'JUMP', 'touch-mini-btn', 1, 'jump');
    const crouchBtn = this.makeActionButton('▼', 'CROUCH', 'touch-mini-btn', 1, 'crouch');
    quickVert.append(jumpBtn, crouchBtn);

    this.stickBase = document.createElement('div');
    this.stickBase.className = 'joystick-base';
    this.stickBase.innerHTML = `
      <span class="joy-dir joy-up">▲</span>
      <span class="joy-dir joy-down">▼</span>
      <span class="joy-dir joy-left">◀</span>
      <span class="joy-dir joy-right">▶</span>
    `;
    this.stickKnob = document.createElement('div');
    this.stickKnob.className = 'joystick-knob';
    this.stickBase.appendChild(this.stickKnob);

    this.bindJoystick(this.stickBase, this.stickKnob, 1);

    leftCluster.append(this.stickBase, quickVert);
    this.controlsLayer.appendChild(leftCluster);

    // RIGHT CLUSTER: Large Thumb Arcade Action Buttons (P, K, M, B, S)
    const rightCluster = document.createElement('div');
    rightCluster.className = 'touch-right-cluster';

    const btnP = this.makeActionButton('P', 'PUNCH', 'touch-act-btn btn-punch', 1, 'punch');
    const btnK = this.makeActionButton('K', 'KICK', 'touch-act-btn btn-kick', 1, 'kick');

    this.mainBtn = document.createElement('button');
    this.mainBtn.type = 'button';
    this.mainBtn.className = 'touch-act-btn btn-main ready';
    this.mainFill = document.createElement('div');
    this.mainFill.className = 'main-btn-fill';
    this.mainBtn.innerHTML = `<span class="act-letter">M</span><span class="act-sub">MAIN</span>`;
    this.mainBtn.prepend(this.mainFill);
    this.bindActionButton(this.mainBtn, 1, 'mainMove');

    const btnB = this.makeActionButton('B', 'BLOCK', 'touch-act-btn btn-block', 1, 'block');

    this.specialBtn = document.createElement('button');
    this.specialBtn.type = 'button';
    this.specialBtn.className = 'touch-act-btn btn-special';
    this.specialFill = document.createElement('div');
    this.specialFill.className = 'special-btn-fill';
    this.specialBtn.innerHTML = `<span class="act-letter">S</span><span class="act-sub">MEGA</span>`;
    this.specialBtn.prepend(this.specialFill);
    this.bindActionButton(this.specialBtn, 1, 'special');

    rightCluster.append(btnP, btnK, this.mainBtn, btnB, this.specialBtn);
    this.controlsLayer.appendChild(rightCluster);

    // Optional compact P2 top-right touch strip for wide-screen same-device mobile PVP
    this.p2ControlsGroup = document.createElement('div');
    this.p2ControlsGroup.className = 'touch-p2-strip hidden';
    const p2L = this.makeSimpleMoveBtn('◀', 2, -1, 0);
    const p2R = this.makeSimpleMoveBtn('▶', 2, 1, 0);
    const p2J = this.makeActionButton('▲', 'P2 JMP', 'touch-p2-btn', 2, 'jump');
    const p2P = this.makeActionButton('P', 'P2', 'touch-p2-btn', 2, 'punch');
    const p2K = this.makeActionButton('K', 'P2', 'touch-p2-btn', 2, 'kick');
    const p2M = this.makeActionButton('M', 'P2', 'touch-p2-btn', 2, 'mainMove');
    const p2B = this.makeActionButton('B', 'P2', 'touch-p2-btn', 2, 'block');
    const p2S = this.makeActionButton('S', 'P2', 'touch-p2-btn', 2, 'special');
    this.p2ControlsGroup.append(p2L, p2R, p2J, p2P, p2K, p2M, p2B, p2S);
    this.controlsLayer.appendChild(this.p2ControlsGroup);

    window.addEventListener('resize', this.updateOrientationHint);
    window.addEventListener('orientationchange', this.updateOrientationHint);
    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
  }

  private makeSimpleMoveBtn(
    label: string,
    slot: 1 | 2,
    dx: number,
    dy: number,
  ): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'touch-p2-btn';
    btn.textContent = label;
    btn.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
      },
      { passive: false },
    );
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (this.activeMovePointers.has(btn)) return;
      this.activeMovePointers.set(btn, e.pointerId);
      try {
        btn.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      btn.classList.add('pressed');
      this.game.inputManager.setTouchMove(slot, dx, dy);
    });
    const release = (e: PointerEvent) => {
      if (this.activeMovePointers.get(btn) !== e.pointerId) return;
      e.preventDefault();
      this.activeMovePointers.delete(btn);
      btn.classList.remove('pressed');
      this.game.inputManager.setTouchMove(slot, 0, 0);
    };
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('lostpointercapture', release);
    return btn;
  }

  private makeActionButton(
    letter: string,
    sub: string,
    className: string,
    slot: 1 | 2,
    action: 'punch' | 'kick' | 'block' | 'mainMove' | 'special' | 'jump' | 'crouch',
  ): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = className;
    btn.innerHTML = `<span class="act-letter">${letter}</span><span class="act-sub">${sub}</span>`;
    this.bindActionButton(btn, slot, action);
    return btn;
  }

  private bindActionButton(
    btn: HTMLButtonElement,
    slot: 1 | 2,
    action: 'punch' | 'kick' | 'block' | 'mainMove' | 'special' | 'jump' | 'crouch',
  ): void {
    btn.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
      },
      { passive: false },
    );

    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (this.activeButtonPointers.has(btn)) return;
      this.activeButtonPointers.set(btn, e.pointerId);
      this.game.audioManager.unlock();
      this.game.dialogueManager.unlockAudio();
      try {
        btn.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      btn.classList.add('pressed');
      this.game.inputManager.setTouchButton(slot, action, true);
      if (this.game.settingsManager.get().hapticsEnabled) {
        navigator.vibrate?.(10);
      }
    });

    const release = (e: PointerEvent) => {
      if (this.activeButtonPointers.get(btn) !== e.pointerId) return;
      e.preventDefault();
      this.activeButtonPointers.delete(btn);
      btn.classList.remove('pressed');
      this.game.inputManager.setTouchButton(slot, action, false);
    };
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('lostpointercapture', release);
  }

  private bindJoystick(
    base: HTMLDivElement,
    knob: HTMLDivElement,
    slot: 1 | 2,
  ): void {
    const updateFromPointer = (clientX: number, clientY: number) => {
      const rect = base.getBoundingClientRect();
      if (rect.width <= 0) return;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxR = rect.width * 0.38;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR && dist > 0) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      this.game.inputManager.setTouchMove(slot, dx / maxR, dy / maxR);
    };

    base.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
      },
      { passive: false },
    );

    base.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.game.audioManager.unlock();
      this.game.dialogueManager.unlockAudio();
      if (this.activeStickPointer !== null) return;
      this.activeStickPointer = e.pointerId;
      try {
        base.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      base.classList.add('active');
      updateFromPointer(e.clientX, e.clientY);
    });

    base.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.activeStickPointer) return;
      e.preventDefault();
      updateFromPointer(e.clientX, e.clientY);
    });

    const resetStick = (e: PointerEvent) => {
      if (e.pointerId !== this.activeStickPointer) return;
      this.activeStickPointer = null;
      base.classList.remove('active');
      knob.style.transform = 'translate(0px, 0px)';
      this.game.inputManager.setTouchMove(slot, 0, 0);
    };
    base.addEventListener('pointerup', resetStick);
    base.addEventListener('pointercancel', resetStick);
    base.addEventListener('lostpointercapture', resetStick);
  }

  resetControls(): void {
    this.activeStickPointer = null;
    this.activeButtonPointers.clear();
    this.activeMovePointers.clear();
    this.stickBase.classList.remove('active');
    this.stickKnob.style.transform = 'translate(0px, 0px)';
    this.controlsLayer.querySelectorAll('.pressed').forEach((el) => {
      el.classList.remove('pressed');
    });
    this.game.inputManager.resetTouch();
  }

  private handleWindowBlur = (): void => {
    this.resetControls();
  };

  private handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.resetControls();
    }
  };

  updateVisibility(
    isActiveMatch: boolean,
    mode: GameMode,
    setting: MobileControlMode,
    scale: ControlScale,
    p1SpecialPct: number,
    p1MainReadyPct = 100,
  ): void {
    const shouldShow =
      isActiveMatch &&
      (setting === 'on' ||
        (setting === 'auto' &&
          (this.isTouchDevice || window.innerWidth <= 900)));

    if (this.currentVisible && !shouldShow) {
      this.resetControls();
    }

    this.currentVisible = shouldShow;
    this.controlsLayer.classList.toggle('hidden', !shouldShow);

    const scaleNum = scale === 'small' ? 0.84 : scale === 'large' ? 1.18 : 1.0;
    this.controlsLayer.style.setProperty('--touch-scale', String(scaleNum));

    // Main Move button cooldown fill + ready glow
    this.mainFill.style.height = `${Math.min(100, Math.max(0, p1MainReadyPct))}%`;
    this.mainBtn.classList.toggle('ready', p1MainReadyPct >= 100);

    // Mega Move (Special) button visual charge + ready glow
    this.specialFill.style.height = `${Math.min(100, Math.max(0, p1SpecialPct))}%`;
    this.specialBtn.classList.toggle('ready', p1SpecialPct >= 100);

    // Show P2 strip only for PVP on wide mobile/tablet screens
    const showP2 = shouldShow && mode === 'PVP' && window.innerWidth >= 680;
    this.p2ControlsGroup.classList.toggle('hidden', !showP2);

    this.updateOrientationHint();
  }

  private updateOrientationHint = (): void => {
    const isPortrait = window.innerHeight > window.innerWidth * 1.05;
    const showHint =
      !this.bannerDismissed &&
      (this.isTouchDevice || window.innerWidth <= 640) &&
      isPortrait &&
      this.currentVisible;
    this.rotateBanner.classList.toggle('hidden', !showHint);
  };

  dispose(): void {
    this.resetControls();
    window.removeEventListener('resize', this.updateOrientationHint);
    window.removeEventListener('orientationchange', this.updateOrientationHint);
    window.removeEventListener('blur', this.handleWindowBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
  }
}
