import * as THREE from 'three';
import * as xb from 'xrblocks';

export interface XRCapabilityStatus {
  webXRAvailable: boolean;
  immersiveAR: boolean;
  immersiveVR: boolean;
  inXRSession: boolean;
  message: string;
}

/**
 * Optional XR Blocks & WebXR Spatial Arena Module.
 * Checks real browser/device WebXR capabilities honestly and never forces immersive mode.
 * When an immersive session starts, displays a real xb.UICard spatial panel and scales
 * the 3D fighting stage comfortably in front of the viewer.
 */
export class XRModule {
  private status: XRCapabilityStatus = {
    webXRAvailable: false,
    immersiveAR: false,
    immersiveVR: false,
    inXRSession: false,
    message: 'Checking WebXR headset support...',
  };
  private spatialCard: xb.UICard | null = null;
  private statusText: xb.UIText | null = null;
  private listeners = new Set<(s: XRCapabilityStatus) => void>();

  async checkCapabilities(): Promise<XRCapabilityStatus> {
    const xrNav = (
      navigator as Navigator & {
        xr?: { isSessionSupported: (mode: string) => Promise<boolean> };
      }
    ).xr;

    if (!xrNav) {
      this.status = {
        webXRAvailable: false,
        immersiveAR: false,
        immersiveVR: false,
        inXRSession: false,
        message:
          'WebXR API is not exposed in this browser. Playing in full 3D Desktop/Mobile mode (XR Blocks simulator active).',
      };
      this.emit();
      return this.status;
    }

    try {
      const [ar, vr] = await Promise.all([
        xrNav.isSessionSupported('immersive-ar').catch(() => false),
        xrNav.isSessionSupported('immersive-vr').catch(() => false),
      ]);
      this.status = {
        webXRAvailable: ar || vr,
        immersiveAR: ar,
        immersiveVR: vr,
        inXRSession: Boolean(xb.core.renderer?.xr?.isPresenting),
        message: ar
          ? 'WebXR Immersive AR supported on this device.'
          : vr
            ? 'WebXR Immersive VR supported on this device.'
            : 'WebXR detected, but no XR headset is currently connected. Full 3D browser mode active.',
      };
    } catch {
      this.status = {
        webXRAvailable: false,
        immersiveAR: false,
        immersiveVR: false,
        inXRSession: false,
        message: 'Unable to query WebXR device support; 3D browser mode active.',
      };
    }
    this.emit();
    return this.status;
  }

  getStatus(): XRCapabilityStatus {
    return this.status;
  }

  subscribe(cb: (s: XRCapabilityStatus) => void): () => void {
    this.listeners.add(cb);
    cb(this.status);
    return () => this.listeners.delete(cb);
  }

  private emit(): void {
    this.listeners.forEach((cb) => cb(this.status));
  }

  mountSpatialControls(
    parent: THREE.Object3D,
    callbacks: {
      onPunch: () => void;
      onKick: () => void;
      onSpecial: () => void;
      onCycleArena: () => void;
      onExitXR: () => void;
    },
  ): void {
    if (this.spatialCard) return;

    try {
      const card = new xb.UICard({
        size: { width: 0.92 },
        style: {
          padding: 18,
          gap: 10,
          backgroundColor: 'rgba(13, 18, 32, 0.9)',
          borderRadius: 16,
          flexDirection: 'column',
        },
      });
      card.position.set(0, xb.user.height + 0.12, -1.9);
      card.visible = false;

      const title = new xb.UIText({
        text: 'CLASH ARENA — XR SPATIAL PANEL',
        style: { fontSize: 22, color: '#facc15', fontWeight: 'bold' },
      });
      card.add(title);

      const statusText = new xb.UIText({
        text: 'Pinch or click controls to command P1 in XR',
        style: { fontSize: 15, color: '#e2e8f0' },
      });
      this.statusText = statusText;
      card.add(statusText);

      const row = new xb.UIPanel({
        style: { flexDirection: 'row', gap: 10 },
      });
      card.add(row);

      const makeBtn = (label: string, onClick: () => void) => {
        const btn = new xb.UIButton({
          label,
          style: { padding: 10, fontSize: 15 },
          onClick,
        });
        row.add(btn);
      };

      makeBtn('PUNCH', callbacks.onPunch);
      makeBtn('KICK', callbacks.onKick);
      makeBtn('SPECIAL', callbacks.onSpecial);
      makeBtn('NEXT ARENA', callbacks.onCycleArena);
      makeBtn('EXIT XR', callbacks.onExitXR);

      parent.add(card);
      this.spatialCard = card;
    } catch (err) {
      console.warn('Spatial UICard init skipped:', err);
    }
  }

  onSessionStarted(stageRoot: THREE.Group): void {
    this.status.inXRSession = true;
    // Place the entire 3D arena cleanly as a tabletop holographic battle stage in front of viewer
    stageRoot.scale.setScalar(0.24);
    stageRoot.position.set(0, xb.user.height - 0.85, -2.5);
    if (this.spatialCard) {
      this.spatialCard.visible = true;
    }
    this.emit();
  }

  onSessionEnded(stageRoot: THREE.Group): void {
    this.status.inXRSession = false;
    stageRoot.scale.setScalar(1);
    stageRoot.position.set(0, 0, 0);
    if (this.spatialCard) {
      this.spatialCard.visible = false;
    }
    this.emit();
  }

  updateSpatialStatus(text: string): void {
    if (this.statusText) {
      this.statusText.text = text;
    }
  }

  async enterXR(): Promise<{ ok: boolean; error?: string }> {
    if (!this.status.webXRAvailable) {
      return {
        ok: false,
        error:
          'No WebXR headset session is supported on this browser/device. Use an Android XR device (Galaxy XR / XREAL AURA) or WebXR headset to enter immersive mode.',
      };
    }

    try {
      const xrNav = (
        navigator as Navigator & {
          xr?: {
            requestSession: (
              mode: string,
              init?: Record<string, unknown>,
            ) => Promise<XRSession>;
          };
        }
      ).xr;
      if (!xrNav) {
        return { ok: false, error: 'WebXR API unavailable.' };
      }
      const mode = this.status.immersiveAR ? 'immersive-ar' : 'immersive-vr';
      const session = await xrNav.requestSession(mode, {
        optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'],
      });
      await xb.core.renderer.xr.setSession(session);
      return { ok: true };
    } catch (err: unknown) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }

  async exitXR(): Promise<void> {
    try {
      const session = xb.core.renderer?.xr?.getSession?.();
      if (session) {
        await session.end();
      }
    } catch {
      // ignore
    }
  }

  dispose(): void {
    this.listeners.clear();
  }
}
