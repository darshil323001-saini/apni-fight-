import type { KeyBindings, PlayerInputState } from '../types.ts';

const INPUT_BUFFER_MS = 135;
const TOUCH_DEBOUNCE_MS = 45;

interface ActionBuffer {
  punchUntil: number;
  kickUntil: number;
  mainMoveUntil: number;
  specialUntil: number;
  jumpUntil: number;
  lastTouchPunch: number;
  lastTouchKick: number;
  lastTouchMainMove: number;
  lastTouchSpecial: number;
  lastTouchJump: number;
}

function emptyBuffer(): ActionBuffer {
  return {
    punchUntil: 0,
    kickUntil: 0,
    mainMoveUntil: 0,
    specialUntil: 0,
    jumpUntil: 0,
    lastTouchPunch: -1000,
    lastTouchKick: -1000,
    lastTouchMainMove: -1000,
    lastTouchSpecial: -1000,
    lastTouchJump: -1000,
  };
}

interface TouchState {
  left: boolean;
  right: boolean;
  stickJump: boolean;
  stickCrouch: boolean;
  btnJump: boolean;
  btnCrouch: boolean;
  block: boolean;
}

function emptyTouch(): TouchState {
  return {
    left: false,
    right: false,
    stickJump: false,
    stickCrouch: false,
    btnJump: false,
    btnCrouch: false,
    block: false,
  };
}

export class InputManager {
  private heldKeys = new Set<string>();
  private bindings: KeyBindings;
  private boundKeySet = new Set<string>();
  private combatCaptureActive = false;
  private allowArrowsForP1 = true;

  // Timestamped 135ms input buffers so rapid taps never get dropped during recovery/landing
  private bufP1: ActionBuffer = emptyBuffer();
  private bufP2: ActionBuffer = emptyBuffer();

  // Virtual touch hold states for P1 (and optional P2 on wide tablet PVP)
  private touchP1: TouchState = emptyTouch();
  private touchP2: TouchState = emptyTouch();

  // Reusable sampled output objects (zero per-frame GC allocation!)
  private outP1: PlayerInputState = {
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
  private outP2: PlayerInputState = {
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

  private onPauseCallback: (() => void) | null = null;
  private onKeyCaptureOnce: ((code: string) => void) | null = null;

  constructor(bindings: KeyBindings) {
    this.bindings = { ...bindings };
    this.rebuildBoundKeySet();
    window.addEventListener('keydown', this.handleKeyDown, { capture: true });
    window.addEventListener('keyup', this.handleKeyUp, { capture: true });
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleVisibility);
    document.addEventListener('touchmove', this.handleTouchMoveGuard, {
      passive: false,
    });
    document.addEventListener('gesturestart', this.handleGestureGuard, {
      passive: false,
    });
    document.addEventListener('gesturechange', this.handleGestureGuard, {
      passive: false,
    });
  }

  private rebuildBoundKeySet(): void {
    this.boundKeySet.clear();
    const b = this.bindings;
    this.boundKeySet.add(b.p1Left);
    this.boundKeySet.add(b.p1Right);
    this.boundKeySet.add(b.p1Jump);
    this.boundKeySet.add(b.p1Crouch);
    this.boundKeySet.add(b.p1Punch);
    this.boundKeySet.add(b.p1Kick);
    this.boundKeySet.add(b.p1Block);
    this.boundKeySet.add(b.p1MainMove);
    this.boundKeySet.add(b.p1Special);
    this.boundKeySet.add(b.p2Left);
    this.boundKeySet.add(b.p2Right);
    this.boundKeySet.add(b.p2Jump);
    this.boundKeySet.add(b.p2Crouch);
    this.boundKeySet.add(b.p2Punch);
    this.boundKeySet.add(b.p2Kick);
    this.boundKeySet.add(b.p2Block);
    this.boundKeySet.add(b.p2MainMove);
    this.boundKeySet.add(b.p2Special);
    // Built-in convenient ergonomic aliases
    this.boundKeySet.add('KeyU');
    this.boundKeySet.add('ArrowLeft');
    this.boundKeySet.add('ArrowRight');
    this.boundKeySet.add('ArrowUp');
    this.boundKeySet.add('ArrowDown');
    this.boundKeySet.add('Numpad1');
    this.boundKeySet.add('Numpad2');
    this.boundKeySet.add('Numpad3');
    this.boundKeySet.add('Numpad4');
    this.boundKeySet.add('Numpad5');
  }

  setBindings(bindings: KeyBindings): void {
    this.bindings = { ...bindings };
    this.rebuildBoundKeySet();
  }

  /**
   * When playing single-player (PVC / Tournament / Training), Arrow Keys also move/jump/crouch P1!
   * When playing 2-player PVP, Arrow Keys strictly control P2.
   */
  setAllowArrowsForP1(allow: boolean): void {
    this.allowArrowsForP1 = allow;
  }

  setCombatCaptureActive(active: boolean): void {
    this.combatCaptureActive = active;
    if (!active) {
      this.clearAll();
    }
  }

  clearAll(): void {
    this.heldKeys.clear();
    this.bufP1 = emptyBuffer();
    this.bufP2 = emptyBuffer();
    this.touchP1 = emptyTouch();
    this.touchP2 = emptyTouch();
  }

  onPause(cb: () => void): void {
    this.onPauseCallback = cb;
  }

  captureNextKey(cb: (code: string) => void): void {
    this.onKeyCaptureOnce = cb;
  }

  cancelKeyCapture(): void {
    this.onKeyCaptureOnce = null;
  }

  // Immediate mobile touch joystick setter with angular deadzones (prevents accidental jumps while walking)
  setTouchMove(slot: 1 | 2, dx: number, dy: number): void {
    const t = slot === 1 ? this.touchP1 : this.touchP2;
    const buf = slot === 1 ? this.bufP1 : this.bufP2;
    const prevStickJump = t.stickJump;

    t.left = dx < -0.18;
    t.right = dx > 0.18;
    t.stickJump = dy < -0.64 && Math.abs(dy) > Math.abs(dx) * 0.95;
    t.stickCrouch = dy > 0.56 && Math.abs(dy) > Math.abs(dx) * 0.85;

    if (t.stickJump && !prevStickJump) {
      const now = performance.now();
      if (now - buf.lastTouchJump >= TOUCH_DEBOUNCE_MS) {
        buf.lastTouchJump = now;
        buf.jumpUntil = now + INPUT_BUFFER_MS;
      }
    }
  }

  setTouchButton(
    slot: 1 | 2,
    btn: 'punch' | 'kick' | 'block' | 'mainMove' | 'special' | 'jump' | 'crouch',
    pressed: boolean,
  ): void {
    const t = slot === 1 ? this.touchP1 : this.touchP2;
    const buf = slot === 1 ? this.bufP1 : this.bufP2;
    const now = performance.now();
    const expiry = now + INPUT_BUFFER_MS;

    if (btn === 'block') {
      t.block = pressed;
    } else if (btn === 'crouch') {
      t.btnCrouch = pressed;
    } else if (btn === 'jump') {
      if (pressed && !t.btnJump && now - buf.lastTouchJump >= TOUCH_DEBOUNCE_MS) {
        buf.lastTouchJump = now;
        buf.jumpUntil = expiry;
      }
      t.btnJump = pressed;
    } else if (pressed) {
      if (btn === 'punch' && now - buf.lastTouchPunch >= TOUCH_DEBOUNCE_MS) {
        buf.lastTouchPunch = now;
        buf.punchUntil = expiry;
      } else if (btn === 'kick' && now - buf.lastTouchKick >= TOUCH_DEBOUNCE_MS) {
        buf.lastTouchKick = now;
        buf.kickUntil = expiry;
      } else if (
        btn === 'mainMove' &&
        now - buf.lastTouchMainMove >= TOUCH_DEBOUNCE_MS
      ) {
        buf.lastTouchMainMove = now;
        buf.mainMoveUntil = expiry;
      } else if (
        btn === 'special' &&
        now - buf.lastTouchSpecial >= TOUCH_DEBOUNCE_MS
      ) {
        buf.lastTouchSpecial = now;
        buf.specialUntil = expiry;
      }
    }
  }

  resetTouch(): void {
    this.touchP1 = emptyTouch();
    this.touchP2 = emptyTouch();
  }

  private handleTouchMoveGuard = (e: TouchEvent): void => {
    if (!this.combatCaptureActive) return;
    // Block pinch-zoom and accidental page scroll during active combat
    if (e.touches.length > 1) {
      e.preventDefault();
      return;
    }
    const target = e.target as HTMLElement | null;
    if (
      target &&
      target.closest(
        '.modal-card, .debug-scroll, .char-select-footer, .arena-footer-panel',
      )
    ) {
      return;
    }
    e.preventDefault();
  };

  private handleGestureGuard = (e: Event): void => {
    if (this.combatCaptureActive) {
      e.preventDefault();
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (this.onKeyCaptureOnce) {
      e.preventDefault();
      e.stopImmediatePropagation();
      const cb = this.onKeyCaptureOnce;
      this.onKeyCaptureOnce = null;
      if (e.code !== 'Escape') cb(e.code);
      return;
    }

    if (e.code === 'Escape' && this.combatCaptureActive) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat) {
        this.onPauseCallback?.();
      }
      return;
    }

    if (!this.combatCaptureActive) return;

    const code = e.code;
    if (!this.boundKeySet.has(code)) return;

    e.preventDefault();
    e.stopImmediatePropagation();

    const wasHeld = this.heldKeys.has(code);
    this.heldKeys.add(code);

    // Ignore OS key-repeat so holding an attack/jump key never fires accidental repeated actions
    if (!wasHeld && !e.repeat) {
      const b = this.bindings;
      const expiry = performance.now() + INPUT_BUFFER_MS;

      // Player 1 buffered actions (J=Punch, K=Kick, H=Main Move, I/U=Mega Move, W/Up=Jump)
      if (code === b.p1Punch) this.bufP1.punchUntil = expiry;
      if (code === b.p1Kick) this.bufP1.kickUntil = expiry;
      if (code === b.p1MainMove) this.bufP1.mainMoveUntil = expiry;
      if (code === b.p1Special || code === 'KeyU') this.bufP1.specialUntil = expiry;
      if (code === b.p1Jump || (this.allowArrowsForP1 && code === 'ArrowUp')) {
        this.bufP1.jumpUntil = expiry;
      }

      // Player 2 buffered actions (1/Num1=Punch, 2/Num2=Kick, 5/Num5=Main Move, 4/Num4=Mega Move, Up=Jump)
      if (code === b.p2Punch || code === 'Numpad1') this.bufP2.punchUntil = expiry;
      if (code === b.p2Kick || code === 'Numpad2') this.bufP2.kickUntil = expiry;
      if (code === b.p2MainMove || code === 'Numpad5') this.bufP2.mainMoveUntil = expiry;
      if (code === b.p2Special || code === 'Numpad4') this.bufP2.specialUntil = expiry;
      if (code === b.p2Jump) this.bufP2.jumpUntil = expiry;
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    if (this.combatCaptureActive && this.boundKeySet.has(e.code)) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
    this.heldKeys.delete(e.code);
  };

  private handleBlur = (): void => {
    this.clearAll();
  };

  private handleVisibility = (): void => {
    if (document.hidden) {
      this.clearAll();
    }
  };

  samplePlayer(slot: 1 | 2): PlayerInputState {
    const b = this.bindings;
    const now = performance.now();

    if (slot === 1) {
      const t = this.touchP1;
      const out = this.outP1;
      const arrows = this.allowArrowsForP1;

      out.left = this.heldKeys.has(b.p1Left) || (arrows && this.heldKeys.has('ArrowLeft')) || t.left;
      out.right = this.heldKeys.has(b.p1Right) || (arrows && this.heldKeys.has('ArrowRight')) || t.right;
      out.jump = this.heldKeys.has(b.p1Jump) || (arrows && this.heldKeys.has('ArrowUp')) || t.stickJump || t.btnJump;
      out.crouch = this.heldKeys.has(b.p1Crouch) || (arrows && this.heldKeys.has('ArrowDown')) || t.stickCrouch || t.btnCrouch;
      out.block = this.heldKeys.has(b.p1Block) || t.block;

      out.punchPressed = now <= this.bufP1.punchUntil;
      out.kickPressed = now <= this.bufP1.kickUntil;
      out.mainMovePressed = now <= this.bufP1.mainMoveUntil;
      out.specialPressed = now <= this.bufP1.specialUntil;
      out.jumpPressed = now <= this.bufP1.jumpUntil;
      return out;
    } else {
      const t = this.touchP2;
      const out = this.outP2;

      out.left = this.heldKeys.has(b.p2Left) || t.left;
      out.right = this.heldKeys.has(b.p2Right) || t.right;
      out.jump = this.heldKeys.has(b.p2Jump) || t.stickJump || t.btnJump;
      out.crouch = this.heldKeys.has(b.p2Crouch) || t.stickCrouch || t.btnCrouch;
      out.block = this.heldKeys.has(b.p2Block) || this.heldKeys.has('Numpad3') || t.block;

      out.punchPressed = now <= this.bufP2.punchUntil;
      out.kickPressed = now <= this.bufP2.kickUntil;
      out.mainMovePressed = now <= this.bufP2.mainMoveUntil;
      out.specialPressed = now <= this.bufP2.specialUntil;
      out.jumpPressed = now <= this.bufP2.jumpUntil;
      return out;
    }
  }

  /**
   * Consumes buffered trigger once an action actually fires so it never triggers twice.
   */
  consumeAction(
    slot: 1 | 2,
    action: 'punch' | 'kick' | 'mainMove' | 'special' | 'jump',
  ): void {
    const buf = slot === 1 ? this.bufP1 : this.bufP2;
    if (action === 'punch') buf.punchUntil = 0;
    else if (action === 'kick') buf.kickUntil = 0;
    else if (action === 'mainMove') buf.mainMoveUntil = 0;
    else if (action === 'special') buf.specialUntil = 0;
    else if (action === 'jump') buf.jumpUntil = 0;
  }

  endFrame(): void {
    // Buffers expire automatically via timestamp or consumeAction()
  }

  dispose(): void {
    window.removeEventListener('keydown', this.handleKeyDown, { capture: true });
    window.removeEventListener('keyup', this.handleKeyUp, { capture: true });
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    document.removeEventListener('touchmove', this.handleTouchMoveGuard);
    document.removeEventListener('gesturestart', this.handleGestureGuard);
    document.removeEventListener('gesturechange', this.handleGestureGuard);
  }
}
