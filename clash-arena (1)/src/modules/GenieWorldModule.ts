import { GoogleGenAI } from '@google/genai';

export type GenieKeyInput =
  | 'key_w'
  | 'key_a'
  | 'key_s'
  | 'key_d'
  | 'arrow_up'
  | 'arrow_down'
  | 'arrow_left'
  | 'arrow_right';

export interface GenieStatus {
  state: 'idle' | 'connecting' | 'live' | 'error' | 'unavailable';
  message: string;
  secondsRemaining: number;
}

/**
 * Optional Genie 4 Playable Worlds Module (models/genie-4 over Live Interactions WebRTC).
 * Strictly uses server-minted ephemeral tokens (/api/genie/session, apiVersion: 'v1beta')
 * and always calls session.complete() on stop/unmount to stop server-side billing.
 * Never simulates or fakes a connection when a paid API key is unavailable.
 */
export class GenieWorldModule {
  private session: any = null;
  private endedPromise: Promise<void> | null = null;
  private countdownTimer: number | null = null;
  private steerCooldownUntil = 0;
  private activeKeys = new Set<GenieKeyInput>();
  private status: GenieStatus = {
    state: 'idle',
    message: 'Select an arena world and click Launch Genie 4 World.',
    secondsRemaining: 120,
  };
  private listeners = new Set<(s: GenieStatus) => void>();

  constructor() {
    window.addEventListener('beforeunload', this.handleBeforeUnload);
    window.addEventListener('blur', this.handleWindowBlur);
  }

  subscribe(cb: (s: GenieStatus) => void): () => void {
    this.listeners.add(cb);
    cb(this.status);
    return () => this.listeners.delete(cb);
  }

  getStatus(): GenieStatus {
    return this.status;
  }

  private emit(patch: Partial<GenieStatus>): void {
    this.status = { ...this.status, ...patch };
    this.listeners.forEach((cb) => cb(this.status));
  }

  async checkBackendAvailability(): Promise<{
    hasKey: boolean;
    ready: boolean;
  }> {
    try {
      const resp = await fetch('/api/status');
      if (!resp.ok) return { hasKey: false, ready: false };
      const data = (await resp.json()) as {
        hasGeminiApiKey?: boolean;
        genieEndpointReady?: boolean;
      };
      return {
        hasKey: Boolean(data.hasGeminiApiKey),
        ready: Boolean(data.genieEndpointReady),
      };
    } catch {
      return { hasKey: false, ready: false };
    }
  }

  async startWorld(
    videoEl: HTMLVideoElement,
    worldPrompt: string,
  ): Promise<void> {
    await this.stopWorld();
    this.emit({
      state: 'connecting',
      message: 'Requesting ephemeral Genie 4 session token from server...',
      secondsRemaining: 120,
    });

    try {
      const resp = await fetch('/api/genie/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      const payload = (await resp.json()) as {
        interactionId?: string;
        authToken?: string;
        error?: string;
        code?: string;
      };

      if (!resp.ok || !payload.interactionId || !payload.authToken) {
        const isPaidOrMissing =
          payload.code === 'NO_API_KEY' || payload.code === 'PAID_KEY_REQUIRED';
        this.emit({
          state: isPaidOrMissing ? 'unavailable' : 'error',
          message:
            payload.error ||
            'Genie 4 session could not be created. A billing-enabled Gemini API key is required.',
        });
        return;
      }

      this.emit({
        state: 'connecting',
        message: 'Establishing WebRTC stream with models/genie-4...',
      });

      // Browser WebRTC client uses ONLY the short-lived server-minted ephemeral authToken
      const clientAi = new GoogleGenAI({
        apiKey: payload.authToken,
        apiVersion: 'v1beta',
      });

      const session = await (clientAi.interactions as any).connect(
        payload.interactionId,
        { transport: 'webrtc' },
      );
      this.session = session;
      session.transport.setVideoElement(videoEl);

      // Always drain server events for errors & interaction.completed
      this.endedPromise = (async () => {
        try {
          for await (const event of session.receive()) {
            if (event.event_type === 'error') {
              this.emit({
                state: 'error',
                message: event.error?.message || 'Genie 4 session error.',
              });
            } else if (event.event_type === 'interaction.completed') {
              this.clearCountdown();
              this.emit({
                state: 'idle',
                message: 'Genie 4 session completed (120s max cap or stopped).',
                secondsRemaining: 0,
              });
            }
          }
        } catch (err) {
          this.emit({
            state: 'error',
            message: err instanceof Error ? err.message : String(err),
          });
        }
      })();

      // Mandatory first world_setup event (strict protobuf JSON schema: no "type" inside world_prompt)
      await session.send({
        event_type: 'world_setup',
        world_prompt: { text: worldPrompt },
      });

      this.startCountdown();
      this.emit({
        state: 'live',
        message: 'Live Genie 4 Interactive World (720p @ 24fps) — Use WASD / Arrows to explore.',
        secondsRemaining: 120,
      });
    } catch (err: unknown) {
      await this.stopWorld();
      const msg = err instanceof Error ? err.message : String(err);
      this.emit({
        state: /403|429|quota|billing|key/i.test(msg) ? 'unavailable' : 'error',
        message: msg,
      });
    }
  }

  sendKey(action: 'key_down' | 'key_up', input: GenieKeyInput): void {
    if (!this.session || this.status.state !== 'live') return;
    if (action === 'key_down') {
      if (this.activeKeys.has(input)) return;
      this.activeKeys.add(input);
    } else {
      if (!this.activeKeys.has(input)) return;
      this.activeKeys.delete(input);
    }
    void this.session
      .send({ event_type: 'user_action', action, input })
      .catch(() => {});
  }

  async steerWorld(text: string): Promise<void> {
    if (!this.session || this.status.state !== 'live') return;
    if (Date.now() < this.steerCooldownUntil) return;
    this.steerCooldownUntil = Date.now() + 2000;
    // Repeat 10x at 150ms across planner steps per Genie 4 live steering guide
    for (let i = 0; i < 10; i++) {
      if (!this.session || this.status.state !== 'live') break;
      try {
        await this.session.send(text);
      } catch {
        break;
      }
      await new Promise((r) => window.setTimeout(r, 150));
    }
  }

  async stopWorld(): Promise<void> {
    this.clearCountdown();
    this.releaseAllKeys();
    const s = this.session;
    this.session = null;
    if (s) {
      try {
        await s.complete();
        if (this.endedPromise) await this.endedPromise;
      } catch {
        try {
          s.detach();
        } catch {
          // ignore
        }
      }
    }
    this.endedPromise = null;
    if (this.status.state === 'live' || this.status.state === 'connecting') {
      this.emit({
        state: 'idle',
        message: 'Genie 4 session stopped cleanly.',
        secondsRemaining: 120,
      });
    }
  }

  private startCountdown(): void {
    this.clearCountdown();
    let remaining = 120;
    this.countdownTimer = window.setInterval(() => {
      remaining = Math.max(0, remaining - 1);
      this.emit({ secondsRemaining: remaining });
      if (remaining <= 0) {
        void this.stopWorld();
      }
    }, 1000);
  }

  private clearCountdown(): void {
    if (this.countdownTimer !== null) {
      window.clearInterval(this.countdownTimer);
      this.countdownTimer = null;
    }
  }

  private releaseAllKeys(): void {
    for (const k of Array.from(this.activeKeys)) {
      this.sendKey('key_up', k);
    }
    this.activeKeys.clear();
  }

  private handleWindowBlur = (): void => {
    this.releaseAllKeys();
  };

  private handleBeforeUnload = (): void => {
    if (this.session) {
      void this.session.complete().catch(() => {});
    }
  };

  dispose(): void {
    window.removeEventListener('beforeunload', this.handleBeforeUnload);
    window.removeEventListener('blur', this.handleWindowBlur);
    void this.stopWorld();
    this.listeners.clear();
  }
}
