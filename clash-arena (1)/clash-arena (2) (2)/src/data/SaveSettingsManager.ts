import type { GameSettings, KeyBindings } from '../types.ts';

const STORAGE_KEY = 'clash_arena_settings_v2';

// Ergonomic close-together key layout:
// P1: W/A/S/D (plus Arrow keys in single-player!) + J (Punch), K (Kick), L (Block), H (Main Move), I/U (Mega Move)
// P2 (Local PVP): Arrow Keys + 1 (Punch), 2 (Kick), 3 (Block), 5 (Main Move), 4 (Mega Move)
export const DEFAULT_KEY_BINDINGS: KeyBindings = {
  p1Left: 'KeyA',
  p1Right: 'KeyD',
  p1Jump: 'KeyW',
  p1Crouch: 'KeyS',
  p1Punch: 'KeyJ',
  p1Kick: 'KeyK',
  p1Block: 'KeyL',
  p1MainMove: 'KeyH',
  p1Special: 'KeyI',
  p2Left: 'ArrowLeft',
  p2Right: 'ArrowRight',
  p2Jump: 'ArrowUp',
  p2Crouch: 'ArrowDown',
  p2Punch: 'Digit1',
  p2Kick: 'Digit2',
  p2Block: 'Digit3',
  p2MainMove: 'Digit5',
  p2Special: 'Digit4',
};

export const DEFAULT_SETTINGS: GameSettings = {
  musicVolume: 0.4,
  sfxVolume: 0.85,
  dialogueVolume: 0.98,
  subtitlesEnabled: true,
  graphicsQuality: 'high',
  aiDifficulty: 'medium',
  mobileControls: 'auto',
  controlScale: 'medium',
  hapticsEnabled: true,
  developerMode: false,
  keyBindings: { ...DEFAULT_KEY_BINDINGS },
};

export class SaveSettingsManager {
  private settings: GameSettings;
  private listeners = new Set<(s: GameSettings) => void>();

  constructor() {
    this.settings = this.load();
  }

  get(): GameSettings {
    return this.settings;
  }

  update(patch: Partial<GameSettings>): GameSettings {
    this.settings = {
      ...this.settings,
      ...patch,
      keyBindings: {
        ...this.settings.keyBindings,
        ...(patch.keyBindings ?? {}),
      },
    };
    this.save();
    this.listeners.forEach((cb) => cb(this.settings));
    return this.settings;
  }

  resetDefaults(): GameSettings {
    this.settings = {
      ...DEFAULT_SETTINGS,
      keyBindings: { ...DEFAULT_KEY_BINDINGS },
    };
    this.save();
    this.listeners.forEach((cb) => cb(this.settings));
    return this.settings;
  }

  subscribe(cb: (s: GameSettings) => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  private load(): GameSettings {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return {
          ...DEFAULT_SETTINGS,
          keyBindings: { ...DEFAULT_KEY_BINDINGS },
        };
      }
      const parsed = JSON.parse(raw) as Partial<GameSettings>;
      return {
        ...DEFAULT_SETTINGS,
        ...parsed,
        keyBindings: {
          ...DEFAULT_KEY_BINDINGS,
          ...(parsed.keyBindings ?? {}),
        },
      };
    } catch {
      return {
        ...DEFAULT_SETTINGS,
        keyBindings: { ...DEFAULT_KEY_BINDINGS },
      };
    }
  }

  private save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }
}

export function formatKeyCode(code: string): string {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return 'NUM ' + code.slice(6);
  const map: Record<string, string> = {
    ArrowLeft: '←',
    ArrowRight: '→',
    ArrowUp: '↑',
    ArrowDown: '↓',
    Space: 'SPACE',
    ShiftLeft: 'L-SHIFT',
    ShiftRight: 'R-SHIFT',
    Enter: 'ENTER',
  };
  return map[code] ?? code;
}
