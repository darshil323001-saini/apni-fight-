import { ALL_DIALOGUE_CATEGORIES, FIGHTER_MAP, FIGHTERS } from '../data/fighters.ts';
import type {
  ActiveSubtitle,
  DialogueCategory,
  DialogueLine,
  FighterConfig,
  FighterId,
} from '../types.ts';
import type { AudioManager } from './AudioManager.ts';

const NORMAL_COOLDOWN_MS = 9500; // 8–12s cooldown between normal dialogues

// Priority ladder:
// 1. Special attack (5)
// 2. Victory / defeat (4)
// 3. Intro / matchStart (3)
// 4. Combo / comeback (2)
// 5. Normal attack / reaction / taunt (1)
const CATEGORY_PRIORITY: Record<DialogueCategory, number> = {
  special: 5,
  victory: 4,
  defeat: 4,
  intro: 3,
  matchStart: 3,
  combo: 2,
  comeback: 2,
  attack: 1,
  reaction: 1,
  taunt: 1,
};

export interface DialogueAuditEntry {
  fighterId: FighterId;
  gender: 'male' | 'female';
  assignedVoice: string;
  missingCategories: DialogueCategory[];
  totalLines: number;
  cachedClipCount: number;
}

export class DialogueManager {
  private lastNormalTime = 0;
  private isSpeaking = false;
  private currentPriority = 0;
  private currentSpeaker: FighterId | null = null;
  private currentIsPreview = false;
  private playSeqId = 0;
  private activeAbort: AbortController | null = null;
  private followUpTimer: number | null = null;

  private recentLinesByKey = new Map<string, string[]>();
  private lastGlobalLineByFighter = new Map<FighterId, string>();
  private audioCache = new Map<string, string>(); // key -> WAV data URL
  private decodedBufferCache = new Map<string, AudioBuffer>(); // key -> decoded AudioBuffer for Web Audio playback
  private inflightPreloads = new Set<string>();
  private currentSourceNode: AudioBufferSourceNode | null = null;
  private currentAudioEl: HTMLAudioElement | null = null;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private speakDelayTimer: number | null = null;
  private subtitle: ActiveSubtitle | null = null;
  private clearTimer: number | null = null;
  private dialogueVolume = 0.95;

  private serverTtsChecked = false;
  private serverTtsAvailable = false;
  private autoplayBlocked = false;

  // Cached single consistent browser fallback voice per gender
  private cachedMaleBrowserVoice: SpeechSynthesisVoice | null = null;
  private cachedFemaleBrowserVoice: SpeechSynthesisVoice | null = null;
  private voicesResolved = false;

  private onChangeListeners = new Set<(sub: ActiveSubtitle | null) => void>();
  private onAutoplayListeners = new Set<(blocked: boolean) => void>();

  constructor(private audio: AudioManager) {
    void this.probeServerTts();
    this.initBrowserVoices();
  }

  private initBrowserVoices(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const refresh = () => {
      const voices = window.speechSynthesis.getVoices();
      if (!voices || voices.length === 0) return;
      this.cachedMaleBrowserVoice = this.pickSingleConsistentBrowserVoice(
        voices,
        'male',
      );
      this.cachedFemaleBrowserVoice = this.pickSingleConsistentBrowserVoice(
        voices,
        'female',
      );
      this.voicesResolved = true;
    };
    refresh();
    window.speechSynthesis.addEventListener?.('voiceschanged', refresh);
  }

  private async probeServerTts(): Promise<void> {
    if (this.serverTtsChecked) return;
    try {
      const resp = await fetch('/api/status');
      if (resp.ok) {
        const data = (await resp.json()) as { ttsAvailable?: boolean };
        this.serverTtsAvailable = Boolean(data.ttsAvailable);
        this.serverTtsChecked = true;
      }
    } catch {
      this.serverTtsAvailable = false;
    }
  }

  isServerTtsAvailable(): boolean {
    return this.serverTtsAvailable;
  }

  isAutoplayBlocked(): boolean {
    return this.autoplayBlocked;
  }

  isCurrentlyPlaying(): boolean {
    return this.isSpeaking;
  }

  getActiveSpeaker(): FighterId | null {
    return this.currentSpeaker;
  }

  isPreviewPlaying(fighterId?: FighterId): boolean {
    if (!this.isSpeaking || !this.currentIsPreview) return false;
    if (!fighterId) return true;
    return this.currentSpeaker === fighterId;
  }

  subscribeAutoplayBlocked(cb: (blocked: boolean) => void): () => void {
    this.onAutoplayListeners.add(cb);
    cb(this.autoplayBlocked);
    return () => this.onAutoplayListeners.delete(cb);
  }

  private setAutoplayBlocked(blocked: boolean): void {
    if (this.autoplayBlocked === blocked) return;
    this.autoplayBlocked = blocked;
    this.onAutoplayListeners.forEach((cb) => cb(blocked));
  }

  unlockAudio(): void {
    void this.audio.ensureResumed().then((running) => {
      if (running) {
        this.setAutoplayBlocked(false);
      }
    });
  }

  setVolume(vol: number): void {
    this.dialogueVolume = Math.max(0, Math.min(1, vol));
    if (this.currentAudioEl) {
      this.currentAudioEl.volume = this.dialogueVolume;
    }
    if (this.currentUtterance) {
      this.currentUtterance.volume = this.dialogueVolume;
    }
  }

  getActiveSubtitle(): ActiveSubtitle | null {
    return this.subtitle;
  }

  subscribe(cb: (sub: ActiveSubtitle | null) => void): () => void {
    this.onChangeListeners.add(cb);
    return () => this.onChangeListeners.delete(cb);
  }

  private emitSubtitle(sub: ActiveSubtitle | null): void {
    this.subtitle = sub;
    this.onChangeListeners.forEach((cb) => cb(sub));
  }

  /**
   * Immediately stops any active voice, pending TTS network fetch, queued banter follow-up,
   * and clears subtitles so zero stale audio ever leaks across characters or screens.
   */
  stop(): void {
    this.playSeqId++;
    if (this.activeAbort) {
      this.activeAbort.abort();
      this.activeAbort = null;
    }
    if (this.followUpTimer !== null) {
      window.clearTimeout(this.followUpTimer);
      this.followUpTimer = null;
    }
    if (this.speakDelayTimer !== null) {
      window.clearTimeout(this.speakDelayTimer);
      this.speakDelayTimer = null;
    }
    if (this.clearTimer !== null) {
      window.clearTimeout(this.clearTimer);
      this.clearTimer = null;
    }
    if (this.currentSourceNode) {
      try {
        this.currentSourceNode.onended = null;
        this.currentSourceNode.stop();
      } catch {
        // already stopped
      }
      try {
        this.currentSourceNode.disconnect();
      } catch {
        // ignore disconnect errors
      }
      this.currentSourceNode = null;
    }
    if (this.currentAudioEl) {
      this.currentAudioEl.onended = null;
      this.currentAudioEl.onerror = null;
      this.currentAudioEl.onloadedmetadata = null;
      this.currentAudioEl.pause();
      this.currentAudioEl.src = '';
      this.currentAudioEl = null;
    }
    this.currentUtterance = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
          window.speechSynthesis.cancel();
        }
      } catch {
        // ignore
      }
    }
    this.isSpeaking = false;
    this.currentPriority = 0;
    this.currentSpeaker = null;
    this.currentIsPreview = false;
    this.audio.setMusicDuck(false);
    this.emitSubtitle(null);
  }

  /**
   * Lightweight single-fighter signature preload (checks server disk cache cleanly on selection)
   * without bulk-flooding free-tier daily TTS quotas across the entire roster.
   */
  preloadFighterSignature(fighterId: FighterId): void {
    const fighter = FIGHTER_MAP[fighterId];
    if (!fighter) return;
    void this.prefetchClip(fighter, fighter.signatureDialogue);
  }

  preloadMatchDialogues(p1Id: FighterId, p2Id: FighterId): void {
    // Only warm up active P1 & P2 signatures (server disk cache serves cached WAVs instantaneously)
    this.preloadFighterSignature(p1Id);
    if (p2Id !== p1Id) {
      this.preloadFighterSignature(p2Id);
    }
  }

  preloadAllSignatureVoices(): void {
    // Intentionally disabled bulk background TTS calls to protect free-tier quota;
    // all 9 signature WAV clips are pre-cached on disk in public/audio/tts/ and served instantly!
  }

  private getSpokenHindi(line: DialogueLine): string {
    return (line.ttsHindi || line.hindi).replace(/गुर्जर/g, 'गुरजर').trim();
  }

  private makeCacheKey(fighter: FighterConfig, line: DialogueLine): string {
    return `${fighter.voice.gender}|${fighter.voice.geminiVoice}|${this.getSpokenHindi(line)}`;
  }

  hasCachedAudio(fighterId: FighterId, line: DialogueLine): boolean {
    const fighter = FIGHTER_MAP[fighterId];
    if (!fighter) return false;
    return this.audioCache.has(this.makeCacheKey(fighter, line));
  }

  private async prefetchClip(
    fighter: FighterConfig,
    line: DialogueLine,
  ): Promise<void> {
    await this.probeServerTts();
    if (!this.serverTtsAvailable) return;
    const key = this.makeCacheKey(fighter, line);
    if (this.audioCache.has(key) || this.inflightPreloads.has(key)) return;
    this.inflightPreloads.add(key);
    try {
      await this.fetchGeminiVoice(fighter, line);
    } finally {
      this.inflightPreloads.delete(key);
    }
  }

  /**
   * Plays a character's voice preview cleanly in Character Select (always stops previous preview first).
   */
  previewCharacter(fighterId: FighterId): void {
    const fighter = FIGHTER_MAP[fighterId];
    if (!fighter) return;
    this.audio.unlock();
    this.stop();
    const seqId = ++this.playSeqId;
    this.isSpeaking = true;
    this.currentPriority = 5;
    this.currentSpeaker = fighterId;
    this.currentIsPreview = true;
    this.audio.setMusicDuck(true);
    void this.playVoiceAndSubtitle(fighter, fighter.signatureDialogue, seqId, true);
  }

  /**
   * Plays a specific dialogue line on demand (used by the Developer Dialogue Debugger).
   */
  playExactLine(fighterId: FighterId, line: DialogueLine): void {
    const fighter = FIGHTER_MAP[fighterId];
    if (!fighter) return;
    this.audio.unlock();
    this.stop();
    const seqId = ++this.playSeqId;
    this.isSpeaking = true;
    this.currentPriority = 5;
    this.currentSpeaker = fighterId;
    this.currentIsPreview = true;
    this.audio.setMusicDuck(true);
    void this.playVoiceAndSubtitle(fighter, line, seqId, true);
  }

  /**
   * Triggers a contextual character dialogue line respecting strict priority,
   * 9.5s normal cooldown, non-repetition, no-overlap, and optional banter response chaining.
   */
  trigger(
    fighterId: FighterId,
    category: DialogueCategory,
    options?: {
      forceSignature?: boolean;
      followUp?: { fighterId: FighterId; category: DialogueCategory; delayMs?: number };
    },
  ): void {
    const now = Date.now();
    const priority = CATEGORY_PRIORITY[category];
    const isHighPriority = priority >= 3; // intro, matchStart, victory, defeat, special

    // Prevent overlapping voices: only strictly higher priority (or special/victory/defeat) can interrupt
    if (this.isSpeaking) {
      if (priority <= this.currentPriority && priority < 4) {
        return;
      }
    }

    // Enforce 8–12s cooldown on normal contextual banter (priority 1–2)
    if (!isHighPriority && now - this.lastNormalTime < NORMAL_COOLDOWN_MS) {
      return;
    }

    const fighter = FIGHTER_MAP[fighterId];
    if (!fighter) return;

    const line = this.pickNonRepeatingLine(
      fighter,
      category,
      Boolean(options?.forceSignature),
    );
    if (!line) return;

    if (this.isSpeaking) {
      this.stop();
    }

    if (!isHighPriority) {
      this.lastNormalTime = now;
    }

    const seqId = ++this.playSeqId;
    this.isSpeaking = true;
    this.currentPriority = priority;
    this.currentSpeaker = fighterId;
    this.currentIsPreview = false;
    this.audio.setMusicDuck(true);

    void this.playVoiceAndSubtitle(
      fighter,
      line,
      seqId,
      false,
      options?.followUp,
    );
  }

  private pickNonRepeatingLine(
    fighter: FighterConfig,
    category: DialogueCategory,
    forceSignature: boolean,
  ): DialogueLine | null {
    if (forceSignature) {
      this.lastGlobalLineByFighter.set(fighter.id, fighter.signatureDialogue.text);
      return fighter.signatureDialogue;
    }
    const pool = fighter.dialogues[category];
    if (!pool || pool.length === 0) return fighter.signatureDialogue;

    const cacheKey = `${fighter.id}:${category}`;
    const recent = this.recentLinesByKey.get(cacheKey) ?? [];
    const lastGlobal = this.lastGlobalLineByFighter.get(fighter.id);

    // Filter out both recently played lines in this category AND the last line spoken by this fighter
    let candidates = pool.filter(
      (l) => !recent.includes(l.text) && l.text !== lastGlobal,
    );
    if (candidates.length === 0) {
      candidates = pool.filter((l) => l.text !== recent[recent.length - 1]);
    }
    if (candidates.length === 0) {
      candidates = pool;
    }

    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    const nextRecent = [...recent, chosen.text].slice(-Math.max(1, pool.length - 1));
    this.recentLinesByKey.set(cacheKey, nextRecent);
    this.lastGlobalLineByFighter.set(fighter.id, chosen.text);
    return chosen;
  }

  private async playVoiceAndSubtitle(
    fighter: FighterConfig,
    line: DialogueLine,
    seqId: number,
    isPreview: boolean,
    followUp?: { fighterId: FighterId; category: DialogueCategory; delayMs?: number },
  ): Promise<void> {
    await this.probeServerTts();
    if (seqId !== this.playSeqId) return;

    // Generous duration estimate so full Hindi sentences are never clipped
    const estimatedMs = Math.max(3600, Math.min(9800, line.hindi.length * 90 + 950));
    const voiceLabel =
      fighter.voice.gender === 'female'
        ? 'Hindi Female (Kore)'
        : 'Hindi Male (Puck)';

    // 1. Primary path: Gemini Neural Hindi TTS (consistent Male 'Puck' / Female 'Kore')
    // Fetch audio FIRST so subtitle appears synchronized with actual voice start (never early!)
    if (this.serverTtsAvailable && this.dialogueVolume > 0.02) {
      const controller = new AbortController();
      this.activeAbort = controller;
      const dataUrl = await this.fetchGeminiVoice(fighter, line, controller.signal);
      if (this.activeAbort === controller) {
        this.activeAbort = null;
      }
      if (seqId !== this.playSeqId) return; // Aborted or superseded!

      if (dataUrl) {
        const cacheKey = this.makeCacheKey(fighter, line);
        const playedViaWebAudio = await this.playWebAudioDialogue(
          cacheKey,
          dataUrl,
          fighter,
          line,
          voiceLabel,
          isPreview,
          seqId,
          followUp,
        );
        if (playedViaWebAudio || seqId !== this.playSeqId) {
          return;
        }
        this.playAudioElement(
          dataUrl,
          fighter,
          line,
          voiceLabel,
          isPreview,
          estimatedMs,
          seqId,
          followUp,
        );
        return;
      }
    }

    if (seqId !== this.playSeqId) return;

    // 2. Fallback path: Single consistent gender-matched Hindi browser SpeechSynthesis voice
    if (
      this.dialogueVolume > 0.02 &&
      typeof window !== 'undefined' &&
      'speechSynthesis' in window
    ) {
      const played = this.playBrowserSpeech(
        fighter,
        line,
        isPreview,
        estimatedMs,
        seqId,
        followUp,
      );
      if (played) {
        return;
      }
    }

    // 3. Silent subtitle cue fallback (e.g. volume muted or no speech engine available)
    this.emitSubtitle({
      speaker: fighter.id,
      text: line.text,
      hindi: line.hindi,
      accentHex: fighter.accentHex,
      voiceSource: 'text-cue',
      voiceName: this.dialogueVolume <= 0.02 ? 'Muted' : 'Subtitle Only',
      isPreview,
      expiresAt: Date.now() + estimatedMs,
    });
    this.scheduleFinish(estimatedMs, seqId, followUp);
  }

  private async fetchGeminiVoice(
    fighter: FighterConfig,
    line: DialogueLine,
    signal?: AbortSignal,
  ): Promise<string | null> {
    const key = this.makeCacheKey(fighter, line);
    const cached = this.audioCache.get(key);
    if (cached) return cached;

    try {
      const resp = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({
          // Send phonetic Devanagari Hindi override if provided (e.g. smooth MNOJ pronunciation)
          text: this.getSpokenHindi(line),
          gender: fighter.voice.gender,
          style: fighter.voice.speechStyle,
        }),
      });
      if (!resp.ok) {
        if (resp.status === 503) this.serverTtsAvailable = false;
        return null;
      }
      const data = (await resp.json()) as {
        audioBase64?: string;
        mimeType?: string;
      };
      if (!data.audioBase64) return null;
      const url = `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`;
      this.audioCache.set(key, url);
      return url;
    } catch {
      return null;
    }
  }

  private async decodeDataUrlToAudioBuffer(
    cacheKey: string,
    dataUrl: string,
    ctx: AudioContext,
  ): Promise<AudioBuffer | null> {
    const existing = this.decodedBufferCache.get(cacheKey);
    if (existing) return existing;

    try {
      const commaIdx = dataUrl.indexOf(',');
      const b64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
      const binary = atob(b64);
      const len = binary.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const buffer = await ctx.decodeAudioData(bytes.buffer.slice(0));
      if (this.decodedBufferCache.size >= 160) {
        const firstKey = this.decodedBufferCache.keys().next().value;
        if (firstKey) this.decodedBufferCache.delete(firstKey);
      }
      this.decodedBufferCache.set(cacheKey, buffer);
      return buffer;
    } catch {
      return null;
    }
  }

  private async playWebAudioDialogue(
    cacheKey: string,
    dataUrl: string,
    fighter: FighterConfig,
    line: DialogueLine,
    voiceLabel: string,
    isPreview: boolean,
    seqId: number,
    followUp?: { fighterId: FighterId; category: DialogueCategory; delayMs?: number },
  ): Promise<boolean> {
    const ctx = this.audio.getContext();
    const dialogueGain = this.audio.getDialogueGain();
    if (!ctx || !dialogueGain) return false;

    const running = await this.audio.ensureResumed();
    if (seqId !== this.playSeqId) return true;
    if (!running) {
      this.setAutoplayBlocked(true);
      return false;
    }

    const buffer = await this.decodeDataUrlToAudioBuffer(cacheKey, dataUrl, ctx);
    if (seqId !== this.playSeqId) return true;
    if (!buffer) return false;

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(dialogueGain);
    this.currentSourceNode = src;

    const realMs = Math.max(400, Math.ceil(buffer.duration * 1000));
    src.onended = () => {
      if (this.currentSourceNode === src) {
        try {
          src.disconnect();
        } catch {
          // ignore
        }
        this.currentSourceNode = null;
      }
      if (seqId !== this.playSeqId) return;
      // Hold final syllable comfortably on subtitle before clearing
      this.scheduleFinish(220, seqId, followUp);
    };

    try {
      src.start(0);
      this.setAutoplayBlocked(false);
      this.emitSubtitle({
        speaker: fighter.id,
        text: line.text,
        hindi: line.hindi,
        accentHex: fighter.accentHex,
        voiceSource: 'gemini-tts',
        voiceName: voiceLabel,
        isPreview,
        expiresAt: Date.now() + realMs + 350,
      });
      this.scheduleFinish(realMs + 1400, seqId, followUp);
      return true;
    } catch {
      if (this.currentSourceNode === src) {
        this.currentSourceNode = null;
      }
      return false;
    }
  }

  private playAudioElement(
    dataUrl: string,
    fighter: FighterConfig,
    line: DialogueLine,
    voiceLabel: string,
    isPreview: boolean,
    fallbackMs: number,
    seqId: number,
    followUp?: { fighterId: FighterId; category: DialogueCategory; delayMs?: number },
  ): void {
    if (seqId !== this.playSeqId) return;

    const el = new Audio(dataUrl);
    el.preload = 'auto';
    el.volume = this.dialogueVolume;
    this.currentAudioEl = el;

    const emitSyncedSub = (durationMs: number) => {
      if (seqId !== this.playSeqId) return;
      this.emitSubtitle({
        speaker: fighter.id,
        text: line.text,
        hindi: line.hindi,
        accentHex: fighter.accentHex,
        voiceSource: 'gemini-tts',
        voiceName: voiceLabel,
        isPreview,
        expiresAt: Date.now() + durationMs,
      });
    };

    // Never truncate sentences: once exact WAV duration is known, sync subtitle & safety timer
    el.onloadedmetadata = () => {
      if (seqId !== this.playSeqId) return;
      if (Number.isFinite(el.duration) && el.duration > 0) {
        const realMs = Math.ceil(el.duration * 1000);
        emitSyncedSub(realMs + 350);
        this.scheduleFinish(realMs + 1200, seqId, followUp);
      }
    };

    el.onended = () => {
      if (seqId !== this.playSeqId) return;
      // Brief 220ms hold so final words remain readable without disappearing abruptly
      this.scheduleFinish(220, seqId, followUp);
    };

    el.onerror = () => {
      if (seqId !== this.playSeqId) return;
      emitSyncedSub(fallbackMs);
      this.scheduleFinish(fallbackMs, seqId, followUp);
    };

    el.play()
      .then(() => {
        if (seqId !== this.playSeqId) return;
        this.setAutoplayBlocked(false);
        const durMs =
          Number.isFinite(el.duration) && el.duration > 0
            ? Math.ceil(el.duration * 1000) + 350
            : fallbackMs;
        emitSyncedSub(durMs);
      })
      .catch((err: unknown) => {
        if (seqId !== this.playSeqId) return;
        const name = err instanceof Error ? err.name : '';
        if (name === 'NotAllowedError') {
          this.setAutoplayBlocked(true);
        }
        emitSyncedSub(fallbackMs);
        this.scheduleFinish(fallbackMs, seqId, followUp);
      });

    // Initial fallback timeout before metadata loads
    this.scheduleFinish(fallbackMs + 4000, seqId, followUp);
  }

  private pickSingleConsistentBrowserVoice(
    voices: SpeechSynthesisVoice[],
    gender: 'male' | 'female',
  ): SpeechSynthesisVoice | null {
    const femaleRe =
      /female|woman|girl|lekha|heera|kalpana|swara|neerja|veena|samantha|victoria|karen|zira|aria|jenny|sara|susan|tessa|moira|fiona|google हिन्दी|google uk english female/i;
    const maleRe =
      /male|man|rishi|prabhat|madhur|hemant|ravi|daniel|alex|david|mark|george|james|ryan|google uk english male/i;

    const hindiVoices = voices.filter((v) => /^hi(-|_)/i.test(v.lang));
    const indianVoices = voices.filter(
      (v) => /hi-IN|en-IN/i.test(v.lang) || /india|hindi/i.test(v.name),
    );
    const preferredPool =
      hindiVoices.length > 0
        ? hindiVoices
        : indianVoices.length > 0
          ? indianVoices
          : voices;

    if (gender === 'female') {
      return (
        preferredPool.find((v) => femaleRe.test(v.name) && !maleRe.test(v.name)) ??
        preferredPool.find((v) => !maleRe.test(v.name)) ??
        hindiVoices[0] ??
        voices.find((v) => femaleRe.test(v.name) && !maleRe.test(v.name)) ??
        preferredPool[0] ??
        null
      );
    }

    return (
      preferredPool.find((v) => maleRe.test(v.name) && !femaleRe.test(v.name)) ??
      preferredPool.find((v) => !femaleRe.test(v.name)) ??
      hindiVoices[0] ??
      voices.find((v) => maleRe.test(v.name) && !femaleRe.test(v.name)) ??
      preferredPool[0] ??
      voices[0] ??
      null
    );
  }

  private playBrowserSpeech(
    fighter: FighterConfig,
    line: DialogueLine,
    isPreview: boolean,
    fallbackMs: number,
    seqId: number,
    followUp?: { fighterId: FighterId; category: DialogueCategory; delayMs?: number },
  ): boolean {
    try {
      if (!this.voicesResolved) {
        const voices = window.speechSynthesis.getVoices();
        if (voices.length > 0) {
          this.cachedMaleBrowserVoice = this.pickSingleConsistentBrowserVoice(
            voices,
            'male',
          );
          this.cachedFemaleBrowserVoice = this.pickSingleConsistentBrowserVoice(
            voices,
            'female',
          );
          this.voicesResolved = true;
        }
      }

      const chosen =
        fighter.voice.gender === 'female'
          ? this.cachedFemaleBrowserVoice
          : this.cachedMaleBrowserVoice;

      // Use phonetic Devanagari if the chosen voice supports Hindi, otherwise readable Hinglish
      const useDevanagari = !chosen || /^hi/i.test(chosen.lang);
      const utter = new SpeechSynthesisUtterance(
        useDevanagari ? this.getSpokenHindi(line) : line.text,
      );

      if (chosen) {
        utter.voice = chosen;
        utter.lang = chosen.lang;
      } else {
        utter.lang = 'hi-IN';
      }

      // Consistent natural pitch & comfortable speaking speed
      utter.pitch = fighter.voice.pitch;
      utter.rate = fighter.voice.rate;
      utter.volume = this.dialogueVolume;

      // Hold strong reference to prevent Chrome GC from prematurely cutting off speech mid-sentence
      this.currentUtterance = utter;

      const emitBrowserSub = () => {
        if (seqId !== this.playSeqId) return;
        this.emitSubtitle({
          speaker: fighter.id,
          text: line.text,
          hindi: line.hindi,
          accentHex: fighter.accentHex,
          voiceSource: 'browser-speech',
          voiceName:
            fighter.voice.gender === 'female'
              ? 'Browser Hindi Female'
              : 'Browser Hindi Male',
          isPreview,
          expiresAt: Date.now() + fallbackMs,
        });
      };

      utter.onstart = () => {
        emitBrowserSub();
      };
      utter.onend = () => {
        if (seqId !== this.playSeqId) return;
        this.currentUtterance = null;
        this.scheduleFinish(220, seqId, followUp);
      };
      utter.onerror = () => {
        if (seqId !== this.playSeqId) return;
        this.currentUtterance = null;
        this.finishSpeaking(seqId, followUp);
      };

      // Chrome/Android/iOS fix: only cancel() if active/queued so idle engines don't silently drop speak()
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
      emitBrowserSub();
      this.speakDelayTimer = window.setTimeout(() => {
        this.speakDelayTimer = null;
        if (seqId !== this.playSeqId) return;
        try {
          window.speechSynthesis.speak(utter);
        } catch {
          this.finishSpeaking(seqId, followUp);
        }
      }, 35);
      this.scheduleFinish(fallbackMs + 3500, seqId, followUp);
      return true;
    } catch {
      return false;
    }
  }

  private scheduleFinish(
    ms: number,
    seqId: number,
    followUp?: { fighterId: FighterId; category: DialogueCategory; delayMs?: number },
  ): void {
    if (this.clearTimer !== null) window.clearTimeout(this.clearTimer);
    this.clearTimer = window.setTimeout(() => {
      if (seqId === this.playSeqId) {
        this.finishSpeaking(seqId, followUp);
      }
    }, ms);
  }

  private finishSpeaking(
    seqId: number,
    followUp?: { fighterId: FighterId; category: DialogueCategory; delayMs?: number },
  ): void {
    if (seqId !== this.playSeqId) return;
    if (this.clearTimer !== null) {
      window.clearTimeout(this.clearTimer);
      this.clearTimer = null;
    }
    if (this.currentSourceNode) {
      try {
        this.currentSourceNode.onended = null;
        this.currentSourceNode.stop();
      } catch {
        // ignore
      }
      try {
        this.currentSourceNode.disconnect();
      } catch {
        // ignore
      }
      this.currentSourceNode = null;
    }
    this.currentAudioEl = null;
    this.isSpeaking = false;
    this.currentPriority = 0;
    this.currentSpeaker = null;
    this.currentIsPreview = false;
    this.audio.setMusicDuck(false);
    this.emitSubtitle(null);

    // Trigger scripted conversational banter response (e.g., P2 replying to P1's intro!)
    if (followUp) {
      const delay = followUp.delayMs ?? 380;
      const expectedSeq = this.playSeqId;
      this.followUpTimer = window.setTimeout(() => {
        this.followUpTimer = null;
        if (this.playSeqId === expectedSeq && !this.isSpeaking) {
          this.trigger(followUp.fighterId, followUp.category);
        }
      }, delay);
    }
  }

  /**
   * Developer audit report checking dialogue coverage & voice assignments for all playable fighters.
   */
  auditAllFighters(): DialogueAuditEntry[] {
    return FIGHTERS.map((f) => {
      const missing: DialogueCategory[] = [];
      let totalLines = 0;
      let cached = 0;
      for (const cat of ALL_DIALOGUE_CATEGORIES) {
        const lines = f.dialogues[cat];
        if (!lines || lines.length === 0) {
          missing.push(cat);
        } else {
          totalLines += lines.length;
          for (const l of lines) {
            if (this.audioCache.has(this.makeCacheKey(f, l))) cached++;
          }
        }
      }
      return {
        fighterId: f.id,
        gender: f.voice.gender,
        assignedVoice:
          f.voice.gender === 'female'
            ? 'Female Hindi (Kore)'
            : 'Male Hindi (Puck)',
        missingCategories: missing,
        totalLines,
        cachedClipCount: cached,
      };
    });
  }

  dispose(): void {
    this.stop();
    this.onChangeListeners.clear();
    this.onAutoplayListeners.clear();
  }
}
