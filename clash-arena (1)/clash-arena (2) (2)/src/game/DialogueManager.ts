import { ALL_DIALOGUE_CATEGORIES, FIGHTER_MAP, FIGHTERS } from '../data/fighters.ts';
import {
  resolveDialogueAudio,
  validateDialogueAudioRegistry,
  type DialogueAudioEntry,
  type MappedDialogueCategory,
  type RegistryValidationResult,
} from '../data/dialogueAudioMap.ts';
import {
  getCharacterVoice,
  isVoiceGenderConsistent,
  type NeuralHindiVoiceId,
} from '../data/voiceCast.ts';
import {
  resolveDialoguePerformance,
  type DialoguePerformanceProfile,
} from '../data/voicePerformance.ts';
import type {
  ActiveSubtitle,
  DialogueCategory,
  DialogueLine,
  FighterConfig,
  FighterId,
} from '../types.ts';
import type { AudioManager } from './AudioManager.ts';

const NORMAL_COOLDOWN_MS = 9500; // 8-12s cooldown between normal combat banter
const MAX_RAW_CACHE = 140;
const MAX_DECODED_CACHE = 80;
const MAX_DIAGNOSTICS_HISTORY = 100;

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
  neuralVoice: NeuralHindiVoiceId;
  missingCategories: DialogueCategory[];
  totalLines: number;
  mappedLineCount: number;
  cachedClipCount: number;
}

export type AudioLoadStatus =
  | 'cache-hit'
  | 'fetching'
  | 'loaded'
  | 'load-failed'
  | 'unmapped'
  | 'muted';

export type AudioPlaybackStatus =
  | 'pending'
  | 'playing-webaudio'
  | 'playing-htmlaudio'
  | 'completed'
  | 'interrupted'
  | 'autoplay-blocked'
  | 'text-only-error'
  | 'text-only-muted';

export interface DialogueFollowUp {
  fighterId: FighterId;
  category: DialogueCategory;
  delayMs?: number;
  opponentId?: FighterId;
  preferredTags?: string[];
  triggerReason?: string;
}

export interface AudioDiagnosticRecord {
  seqId: number;
  timestamp: string;
  fighterId: FighterId;
  fighterName: string;
  expectedGender: 'male' | 'female';
  assignedVoice: string;
  dialogueId: string;
  category: MappedDialogueCategory;
  performanceMode?: string;
  triggerReason?: string;
  assetUrl: string | null;
  loadStatus: AudioLoadStatus;
  playbackStatus: AudioPlaybackStatus;
  browserTtsFallbackUsed: false;
  error?: string;
}

declare global {
  interface Window {
    __clashAudioAudit?: {
      validateRegistry: () => RegistryValidationResult;
      auditAllFighters: () => DialogueAuditEntry[];
      getDiagnosticsHistory: () => readonly AudioDiagnosticRecord[];
      getLastDiagnostic: () => AudioDiagnosticRecord | null;
      getActiveSubtitle: () => ActiveSubtitle | null;
      isAutoplayBlocked: () => boolean;
      isCurrentlyPlaying: () => boolean;
      getActiveSpeaker: () => FighterId | null;
      getSubtitleListenerCount: () => number;
    };
  }
}

export class DialogueManager {
  private lastNormalTime = 0;
  private isSpeaking = false;
  private currentPriority = 0;
  private currentSpeaker: FighterId | null = null;
  private currentDialogueId: string | null = null;
  private currentIsPreview = false;
  private playSeqId = 0;
  private activeAbort: AbortController | null = null;
  private followUpTimer: number | null = null;

  private recentLinesByKey = new Map<string, string[]>();
  private lastGlobalLineByFighter = new Map<FighterId, string>();

  // Pre-generated MP3 asset caches keyed by stable dialogueId (never browser speechSynthesis)
  private rawAudioCache = new Map<string, ArrayBuffer>();
  private decodedBufferCache = new Map<string, AudioBuffer>();
  private blobUrlCache = new Map<string, string>();
  private inflightFetches = new Map<string, Promise<ArrayBuffer | null>>();

  private currentSourceNode: AudioBufferSourceNode | null = null;
  private currentAudioEl: HTMLAudioElement | null = null;
  private subtitle: ActiveSubtitle | null = null;
  private clearTimer: number | null = null;
  private dialogueVolume = 0.95;
  private autoplayBlocked = false;

  private readonly registryValidation: RegistryValidationResult;
  private diagnosticsHistory: AudioDiagnosticRecord[] = [];
  private activeDiagnostic: AudioDiagnosticRecord | null = null;

  private onChangeListeners = new Set<(sub: ActiveSubtitle | null) => void>();
  private onAutoplayListeners = new Set<(blocked: boolean) => void>();

  constructor(private audio: AudioManager) {
    this.registryValidation = validateDialogueAudioRegistry();
    if (this.registryValidation.valid) {
      console.info(
        `[CLASH AUDIO] Registry validated: ${this.registryValidation.totalFighters} fighters, ` +
          `${this.registryValidation.totalUniqueAudioAssets} MP3 assets covering ` +
          `${this.registryValidation.totalDialogueSlotsChecked} dialogue slots. Browser TTS fallback: DISABLED.`,
      );
    } else {
      console.error(
        '[CLASH AUDIO] Registry validation FAILED:',
        this.registryValidation.errors,
      );
    }

    if (typeof window !== 'undefined') {
      window.__clashAudioAudit = {
        validateRegistry: () => this.getRegistryValidation(),
        auditAllFighters: () => this.auditAllFighters(),
        getDiagnosticsHistory: () => this.getDiagnosticsHistory(),
        getLastDiagnostic: () => this.getLastDiagnostic(),
        getActiveSubtitle: () => this.getActiveSubtitle(),
        isAutoplayBlocked: () => this.isAutoplayBlocked(),
        isCurrentlyPlaying: () => this.isCurrentlyPlaying(),
        getActiveSpeaker: () => this.getActiveSpeaker(),
        getSubtitleListenerCount: () => this.onChangeListeners.size,
      };
    }
  }

  getRegistryValidation(): RegistryValidationResult {
    return this.registryValidation;
  }

  getDiagnosticsHistory(): readonly AudioDiagnosticRecord[] {
    return this.diagnosticsHistory;
  }

  getLastDiagnostic(): AudioDiagnosticRecord | null {
    return this.diagnosticsHistory[this.diagnosticsHistory.length - 1] ?? null;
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
  }

  getActiveSubtitle(): ActiveSubtitle | null {
    return this.subtitle;
  }

  subscribe(cb: (sub: ActiveSubtitle | null) => void): () => void {
    this.onChangeListeners.add(cb);
    return () => {
      this.onChangeListeners.delete(cb);
    };
  }

  private emitSubtitle(sub: ActiveSubtitle | null): void {
    this.subtitle = sub;
    this.onChangeListeners.forEach((cb) => cb(sub));
  }

  private recordDiagnostic(entry: AudioDiagnosticRecord): AudioDiagnosticRecord {
    this.diagnosticsHistory.push(entry);
    if (this.diagnosticsHistory.length > MAX_DIAGNOSTICS_HISTORY) {
      this.diagnosticsHistory.shift();
    }
    this.activeDiagnostic = entry;
    return entry;
  }

  private logDiagnostic(rec: AudioDiagnosticRecord): void {
    const payload = {
      seqId: rec.seqId,
      fighterId: rec.fighterId,
      fighterName: rec.fighterName,
      gender: rec.expectedGender,
      voice: rec.assignedVoice,
      dialogueId: rec.dialogueId,
      category: rec.category,
      ...(rec.performanceMode ? { performanceMode: rec.performanceMode } : {}),
      ...(rec.triggerReason ? { triggerReason: rec.triggerReason } : {}),
      assetUrl: rec.assetUrl,
      loadStatus: rec.loadStatus,
      playbackStatus: rec.playbackStatus,
      browserTtsFallbackUsed: rec.browserTtsFallbackUsed,
      ...(rec.error ? { error: rec.error } : {}),
    };
    if (rec.error || rec.loadStatus === 'load-failed' || rec.loadStatus === 'unmapped') {
      console.error('[CLASH AUDIO ERROR]', payload);
    } else if (rec.playbackStatus === 'autoplay-blocked') {
      console.warn('[CLASH AUDIO AUTOPLAY]', payload);
    } else {
      console.info('[CLASH AUDIO]', payload);
    }
  }

  private cleanupAudioElement(): void {
    if (!this.currentAudioEl) return;
    this.currentAudioEl.onended = null;
    this.currentAudioEl.onerror = null;
    this.currentAudioEl.onloadedmetadata = null;
    try {
      this.currentAudioEl.pause();
      this.currentAudioEl.removeAttribute('src');
      this.currentAudioEl.load();
    } catch {
      // ignore element cleanup errors
    }
    this.currentAudioEl = null;
  }

  private cleanupSourceNode(): void {
    if (!this.currentSourceNode) return;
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

  /**
   * Immediately stops any active dialogue MP3 playback, aborts pending fetches,
   * cancels queued follow-up banter, and clears subtitles so zero audio overlaps.
   */
  stop(): void {
    this.playSeqId++;
    if (this.activeDiagnostic && (this.isSpeaking || this.activeAbort)) {
      if (
        this.activeDiagnostic.playbackStatus === 'pending' ||
        this.activeDiagnostic.playbackStatus === 'playing-webaudio' ||
        this.activeDiagnostic.playbackStatus === 'playing-htmlaudio'
      ) {
        this.activeDiagnostic.playbackStatus = 'interrupted';
        this.logDiagnostic(this.activeDiagnostic);
      }
      this.activeDiagnostic = null;
    }
    if (this.activeAbort) {
      this.activeAbort.abort();
      this.activeAbort = null;
    }
    if (this.followUpTimer !== null) {
      window.clearTimeout(this.followUpTimer);
      this.followUpTimer = null;
    }
    if (this.clearTimer !== null) {
      window.clearTimeout(this.clearTimer);
      this.clearTimer = null;
    }
    this.cleanupSourceNode();
    this.cleanupAudioElement();
    this.isSpeaking = false;
    this.currentPriority = 0;
    this.currentSpeaker = null;
    this.currentDialogueId = null;
    this.currentIsPreview = false;
    this.audio.setMusicDuck(false);
    this.emitSubtitle(null);
  }

  preloadFighterSignature(fighterId: FighterId): void {
    const fighter = FIGHTER_MAP[fighterId];
    if (!fighter) return;
    const entry = resolveDialogueAudio(fighterId, fighter.signatureDialogue);
    if (entry) {
      void this.fetchMp3Buffer(entry);
    }
  }

  preloadMatchDialogues(p1Id: FighterId, p2Id: FighterId): void {
    const warmFighter = (fid: FighterId) => {
      const f = FIGHTER_MAP[fid];
      if (!f) return;
      const lines: DialogueLine[] = [
        f.signatureDialogue,
        ...(f.dialogues.intro ?? []),
        ...(f.dialogues.matchStart ?? []),
        ...(f.dialogues.special ?? []).slice(0, 2),
      ];
      for (const line of lines) {
        const entry = resolveDialogueAudio(fid, line);
        if (entry) {
          void this.fetchMp3Buffer(entry);
        }
      }
    };
    warmFighter(p1Id);
    if (p2Id !== p1Id) {
      warmFighter(p2Id);
    }
  }

  preloadAllSignatureVoices(): void {
    for (const f of FIGHTERS) {
      this.preloadFighterSignature(f.id);
    }
  }

  hasCachedAudio(fighterId: FighterId, line: DialogueLine): boolean {
    const entry = resolveDialogueAudio(fighterId, line);
    if (!entry) return false;
    return this.rawAudioCache.has(entry.dialogueId);
  }

  /**
   * Plays a character's signature voice preview in Character Select / Debugger.
   */
  previewCharacter(fighterId: FighterId): void {
    const fighter = FIGHTER_MAP[fighterId];
    if (!fighter) {
      console.error(`[CLASH AUDIO VALIDATION ERROR] Unknown fighterId "${fighterId}"`);
      return;
    }
    this.audio.unlock();
    const entry = resolveDialogueAudio(fighterId, fighter.signatureDialogue);
    if (
      this.isSpeaking &&
      this.currentIsPreview &&
      this.currentSpeaker === fighterId &&
      entry &&
      this.currentDialogueId === entry.dialogueId
    ) {
      return;
    }
    this.stop();
    const seqId = ++this.playSeqId;
    this.isSpeaking = true;
    this.currentPriority = 5;
    this.currentSpeaker = fighterId;
    this.currentDialogueId = entry?.dialogueId ?? null;
    this.currentIsPreview = true;
    this.audio.setMusicDuck(true);
    void this.playVoiceAndSubtitle(
      fighter,
      fighter.signatureDialogue,
      'signature',
      seqId,
      true,
      undefined,
      'character-preview',
    );
  }

  /**
   * Plays a specific dialogue line on demand (used by the Developer Dialogue Debugger).
   */
  playExactLine(
    fighterId: FighterId,
    line: DialogueLine,
    category: MappedDialogueCategory = 'intro',
  ): void {
    const fighter = FIGHTER_MAP[fighterId];
    if (!fighter) {
      console.error(`[CLASH AUDIO VALIDATION ERROR] Unknown fighterId "${fighterId}"`);
      return;
    }
    this.audio.unlock();
    const entry = resolveDialogueAudio(fighterId, line);
    this.stop();
    const seqId = ++this.playSeqId;
    this.isSpeaking = true;
    this.currentPriority = 5;
    this.currentSpeaker = fighterId;
    this.currentDialogueId = entry?.dialogueId ?? null;
    this.currentIsPreview = true;
    this.audio.setMusicDuck(true);
    void this.playVoiceAndSubtitle(
      fighter,
      line,
      category,
      seqId,
      true,
      undefined,
      'debugger-preview',
    );
  }

  /**
   * Triggers a contextual character dialogue line respecting priority,
   * 9.5s normal cooldown, non-repetition, no-overlap, pair interactions, and smart tag matching.
   */
  trigger(
    fighterId: FighterId,
    category: DialogueCategory,
    options?: {
      forceSignature?: boolean;
      opponentId?: FighterId;
      preferredTags?: string[];
      triggerReason?: string;
      followUp?: DialogueFollowUp;
    },
  ): void {
    const now = Date.now();
    const priority = CATEGORY_PRIORITY[category];
    const isHighPriority = priority >= 3;

    if (this.isSpeaking) {
      if (priority <= this.currentPriority && priority < 4) {
        return;
      }
    }

    if (!isHighPriority && now - this.lastNormalTime < NORMAL_COOLDOWN_MS) {
      return;
    }

    const fighter = FIGHTER_MAP[fighterId];
    if (!fighter) {
      console.error(`[CLASH AUDIO VALIDATION ERROR] Unknown fighterId "${fighterId}"`);
      return;
    }

    const pairTags =
      options?.opponentId &&
      ((fighterId === 'BALLU MAMA' && options.opponentId === 'DARSHIL') ||
        (fighterId === 'DARSHIL' && options.opponentId === 'BALLU MAMA'))
        ? ['darshilLink']
        : [];
    const mergedTags = [...pairTags, ...(options?.preferredTags ?? [])];

    const line = this.pickNonRepeatingLine(
      fighter,
      category,
      Boolean(options?.forceSignature),
      mergedTags,
    );
    if (!line) return;

    const entry = resolveDialogueAudio(fighterId, line);
    if (
      this.isSpeaking &&
      this.currentSpeaker === fighterId &&
      entry &&
      this.currentDialogueId === entry.dialogueId
    ) {
      // Prevent duplicate restart of the exact same active dialogue
      return;
    }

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
    this.currentDialogueId = entry?.dialogueId ?? null;
    this.currentIsPreview = false;
    this.audio.setMusicDuck(true);

    void this.playVoiceAndSubtitle(
      fighter,
      line,
      options?.forceSignature ? 'signature' : category,
      seqId,
      false,
      options?.followUp,
      options?.triggerReason ?? category,
    );
  }

  private pickNonRepeatingLine(
    fighter: FighterConfig,
    category: DialogueCategory,
    forceSignature: boolean,
    preferredTags: string[] = [],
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

    let candidates = pool.filter(
      (l) => !recent.includes(l.text) && l.text !== lastGlobal,
    );
    if (candidates.length === 0) {
      candidates = pool.filter((l) => l.text !== recent[recent.length - 1]);
    }
    if (candidates.length === 0) {
      candidates = pool;
    }

    // Prefer contextually tagged lines (e.g. darshilLink, firstHit, dominating, entrance, neet)
    if (preferredTags.length > 0) {
      for (const tag of preferredTags) {
        const tagged = candidates.filter((l) => l.tags?.includes(tag));
        if (tagged.length > 0) {
          candidates = tagged;
          break;
        }
      }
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
    category: MappedDialogueCategory,
    seqId: number,
    isPreview: boolean,
    followUp?: DialogueFollowUp,
    triggerReason?: string,
  ): Promise<void> {
    const estimatedMs = Math.max(3200, Math.min(9200, line.hindi.length * 85 + 900));
    const voiceCast = getCharacterVoice(fighter.id);
    const entry = resolveDialogueAudio(fighter.id, line);

    // 1. Validate Character Voice Cast & Dialogue Mapping
    if (
      !voiceCast ||
      voiceCast.gender !== fighter.gender ||
      !isVoiceGenderConsistent(voiceCast) ||
      !entry ||
      entry.gender !== fighter.gender ||
      entry.neuralVoice !== voiceCast.neuralVoice
    ) {
      const errorMsg = !voiceCast
        ? `No explicit voice cast found for character "${fighter.id}".`
        : !entry
          ? `No audio asset mapped for "${fighter.id}" (${category}): "${line.hindi}".`
          : `Voice gender mismatch for "${fighter.id}" (expected ${fighter.gender}, mapped ${entry.gender} / ${entry.neuralVoice}).`;

      const rec = this.recordDiagnostic({
        seqId,
        timestamp: new Date().toISOString(),
        fighterId: fighter.id,
        fighterName: fighter.displayName,
        expectedGender: fighter.gender,
        assignedVoice: voiceCast?.voiceDisplayName ?? 'UNASSIGNED',
        dialogueId: entry?.dialogueId ?? 'UNMAPPED',
        category,
        triggerReason,
        assetUrl: entry?.assetUrl ?? null,
        loadStatus: 'unmapped',
        playbackStatus: 'text-only-error',
        browserTtsFallbackUsed: false,
        error: errorMsg,
      });
      this.logDiagnostic(rec);
      this.showTextOnlySubtitle(fighter, line, entry, 'Audio Unavailable', isPreview, estimatedMs, seqId, followUp, triggerReason);
      return;
    }

    const perf = resolveDialoguePerformance(fighter.id, category, triggerReason);

    const rec = this.recordDiagnostic({
      seqId,
      timestamp: new Date().toISOString(),
      fighterId: fighter.id,
      fighterName: fighter.displayName,
      expectedGender: voiceCast.gender,
      assignedVoice: `${voiceCast.voiceDisplayName} [${voiceCast.neuralVoice}]`,
      dialogueId: entry.dialogueId,
      category,
      performanceMode: perf.mode,
      triggerReason,
      assetUrl: entry.assetUrl,
      loadStatus: this.rawAudioCache.has(entry.dialogueId) ? 'cache-hit' : 'fetching',
      playbackStatus: 'pending',
      browserTtsFallbackUsed: false,
    });

    // 2. If dialogue volume is muted, show text subtitle without fetching/playing audio
    if (this.dialogueVolume <= 0.02) {
      rec.loadStatus = 'muted';
      rec.playbackStatus = 'text-only-muted';
      this.logDiagnostic(rec);
      this.showTextOnlySubtitle(fighter, line, entry, 'Muted', isPreview, estimatedMs, seqId, followUp, triggerReason);
      return;
    }

    // 3. Fetch pre-generated MP3 asset (from cache or static /audio/dialogues/ asset)
    const controller = new AbortController();
    this.activeAbort = controller;
    const rawResult = await this.fetchMp3Buffer(entry, controller.signal);
    if (this.activeAbort === controller) {
      this.activeAbort = null;
    }
    if (seqId !== this.playSeqId) return;

    if (!rawResult.buffer) {
      rec.loadStatus = 'load-failed';
      rec.playbackStatus = 'text-only-error';
      rec.error =
        rawResult.error ??
        `Failed to load pre-generated Hindi audio asset "${entry.assetUrl}". Generic browser voice fallback is disabled.`;
      this.logDiagnostic(rec);
      this.showTextOnlySubtitle(fighter, line, entry, 'Audio Unavailable', isPreview, estimatedMs, seqId, followUp, triggerReason);
      return;
    }

    rec.loadStatus = rawResult.fromCache ? 'cache-hit' : 'loaded';

    // 4. Primary playback: Web Audio API routed through character EQ/compression mastering chain
    const playedViaWebAudio = await this.playWebAudioDialogue(
      entry,
      rawResult.buffer,
      voiceCast.voiceDisplayName,
      line,
      isPreview,
      seqId,
      rec,
      perf,
      followUp,
      triggerReason,
    );
    if (playedViaWebAudio || seqId !== this.playSeqId) {
      return;
    }

    // 5. Secondary playback: HTMLAudioElement using the EXACT same pre-generated MP3 (NO speechSynthesis)
    this.playAudioElement(
      entry,
      rawResult.buffer,
      voiceCast.voiceDisplayName,
      line,
      isPreview,
      estimatedMs,
      seqId,
      rec,
      perf,
      followUp,
      triggerReason,
    );
  }

  private showTextOnlySubtitle(
    fighter: FighterConfig,
    line: DialogueLine,
    entry: DialogueAudioEntry | null,
    voiceName: string,
    isPreview: boolean,
    durationMs: number,
    seqId: number,
    followUp?: DialogueFollowUp,
    triggerReason?: string,
  ): void {
    if (seqId !== this.playSeqId) return;
    this.emitSubtitle({
      speaker: fighter.id,
      dialogueId: entry?.dialogueId,
      assetUrl: entry?.assetUrl,
      gender: fighter.gender,
      text: line.text,
      hindi: line.hindi,
      accentHex: fighter.accentHex,
      voiceSource: 'text-cue',
      voiceName,
      triggerReason,
      isPreview,
      expiresAt: Date.now() + durationMs,
    });
    this.scheduleFinish(durationMs, seqId, followUp);
  }

  private async fetchMp3Buffer(
    entry: DialogueAudioEntry,
    signal?: AbortSignal,
  ): Promise<{ buffer: ArrayBuffer | null; fromCache: boolean; error?: string }> {
    const cached = this.rawAudioCache.get(entry.dialogueId);
    if (cached) {
      return { buffer: cached, fromCache: true };
    }

    let pending = this.inflightFetches.get(entry.dialogueId);
    if (!pending) {
      pending = (async () => {
        try {
          const resp = await fetch(entry.assetUrl, {
            method: 'GET',
            cache: 'force-cache',
            signal,
          });
          if (!resp.ok) {
            throw new Error(`HTTP ${resp.status} ${resp.statusText || 'Error'} fetching ${entry.assetUrl}`);
          }
          const contentType = resp.headers.get('content-type') || '';
          const buf = await resp.arrayBuffer();
          if (buf.byteLength < 256) {
            throw new Error(`Asset "${entry.assetUrl}" returned empty/invalid audio (${buf.byteLength} bytes)`);
          }
          if (contentType.includes('text/html')) {
            throw new Error(`Asset "${entry.assetUrl}" resolved to HTML instead of MP3 audio`);
          }
          if (this.rawAudioCache.size >= MAX_RAW_CACHE) {
            const oldestKey = this.rawAudioCache.keys().next().value;
            if (oldestKey) {
              this.rawAudioCache.delete(oldestKey);
              const oldBlob = this.blobUrlCache.get(oldestKey);
              if (oldBlob) {
                URL.revokeObjectURL(oldBlob);
                this.blobUrlCache.delete(oldestKey);
              }
            }
          }
          this.rawAudioCache.set(entry.dialogueId, buf);
          return buf;
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') {
            return null;
          }
          const msg = err instanceof Error ? err.message : String(err);
          throw new Error(msg);
        }
      })().finally(() => {
        this.inflightFetches.delete(entry.dialogueId);
      });
      this.inflightFetches.set(entry.dialogueId, pending);
    }

    try {
      const buf = await pending;
      return { buffer: buf, fromCache: false };
    } catch (err) {
      return {
        buffer: null,
        fromCache: false,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }

  private async decodeMp3ToAudioBuffer(
    dialogueId: string,
    rawBuffer: ArrayBuffer,
    ctx: AudioContext,
  ): Promise<AudioBuffer | null> {
    const existing = this.decodedBufferCache.get(dialogueId);
    if (existing) return existing;

    try {
      // Always slice(0) because decodeAudioData detaches the passed ArrayBuffer
      const decoded = await ctx.decodeAudioData(rawBuffer.slice(0));
      if (this.decodedBufferCache.size >= MAX_DECODED_CACHE) {
        const oldestKey = this.decodedBufferCache.keys().next().value;
        if (oldestKey) this.decodedBufferCache.delete(oldestKey);
      }
      this.decodedBufferCache.set(dialogueId, decoded);
      return decoded;
    } catch {
      return null;
    }
  }

  private async playWebAudioDialogue(
    entry: DialogueAudioEntry,
    rawBuffer: ArrayBuffer,
    voiceLabel: string,
    line: DialogueLine,
    isPreview: boolean,
    seqId: number,
    rec: AudioDiagnosticRecord,
    perf: DialoguePerformanceProfile,
    followUp?: DialogueFollowUp,
    triggerReason?: string,
  ): Promise<boolean> {
    const ctx = this.audio.getContext();
    const voiceInput = this.audio.configureAndGetVoiceInput(perf);
    if (!ctx || !voiceInput) return false;

    const running = await this.audio.ensureResumed();
    if (seqId !== this.playSeqId) return true;
    if (!running) {
      this.setAutoplayBlocked(true);
      return false;
    }

    const buffer = await this.decodeMp3ToAudioBuffer(entry.dialogueId, rawBuffer, ctx);
    if (seqId !== this.playSeqId) return true;
    if (!buffer) return false;

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = perf.speedTarget;
    src.connect(voiceInput);
    this.currentSourceNode = src;

    const realMs = Math.max(
      400,
      Math.ceil((buffer.duration / Math.max(0.75, perf.speedTarget)) * 1000),
    );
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
      rec.playbackStatus = 'completed';
      this.logDiagnostic(rec);
      this.scheduleFinish(220, seqId, followUp);
    };

    try {
      src.start(0);
      this.setAutoplayBlocked(false);
      rec.playbackStatus = 'playing-webaudio';
      this.logDiagnostic(rec);
      this.emitSubtitle({
        speaker: entry.fighterId,
        dialogueId: entry.dialogueId,
        assetUrl: entry.assetUrl,
        gender: entry.gender,
        text: line.text,
        hindi: line.hindi,
        accentHex: FIGHTER_MAP[entry.fighterId].accentHex,
        voiceSource: 'pregenerated-mp3',
        voiceName: voiceLabel,
        triggerReason,
        isPreview,
        expiresAt: Date.now() + realMs + 350,
      });
      this.scheduleFinish(realMs + 1400, seqId, followUp);
      return true;
    } catch (err) {
      if (this.currentSourceNode === src) {
        this.currentSourceNode = null;
      }
      rec.error = err instanceof Error ? err.message : String(err);
      return false;
    }
  }

  private getOrCreateBlobUrl(entry: DialogueAudioEntry, rawBuffer: ArrayBuffer): string {
    const existing = this.blobUrlCache.get(entry.dialogueId);
    if (existing) return existing;
    const blob = new Blob([rawBuffer], { type: 'audio/mpeg' });
    const url = URL.createObjectURL(blob);
    this.blobUrlCache.set(entry.dialogueId, url);
    return url;
  }

  private playAudioElement(
    entry: DialogueAudioEntry,
    rawBuffer: ArrayBuffer,
    voiceLabel: string,
    line: DialogueLine,
    isPreview: boolean,
    fallbackMs: number,
    seqId: number,
    rec: AudioDiagnosticRecord,
    perf: DialoguePerformanceProfile,
    followUp?: DialogueFollowUp,
    triggerReason?: string,
  ): void {
    if (seqId !== this.playSeqId) return;

    const blobUrl = this.getOrCreateBlobUrl(entry, rawBuffer);
    const el = new Audio(blobUrl);
    el.preload = 'auto';
    el.volume = this.dialogueVolume;
    el.playbackRate = perf.speedTarget;
    el.preservesPitch = true;
    this.currentAudioEl = el;

    const fighter = FIGHTER_MAP[entry.fighterId];
    const emitSyncedSub = (durationMs: number) => {
      if (seqId !== this.playSeqId) return;
      this.emitSubtitle({
        speaker: entry.fighterId,
        dialogueId: entry.dialogueId,
        assetUrl: entry.assetUrl,
        gender: entry.gender,
        text: line.text,
        hindi: line.hindi,
        accentHex: fighter.accentHex,
        voiceSource: 'pregenerated-mp3',
        voiceName: voiceLabel,
        triggerReason,
        isPreview,
        expiresAt: Date.now() + durationMs,
      });
    };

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
      rec.playbackStatus = 'completed';
      this.logDiagnostic(rec);
      this.scheduleFinish(220, seqId, followUp);
    };

    el.onerror = () => {
      if (seqId !== this.playSeqId) return;
      rec.playbackStatus = 'text-only-error';
      rec.error = `HTMLAudioElement decode/playback error for ${entry.assetUrl}`;
      this.logDiagnostic(rec);
      this.showTextOnlySubtitle(fighter, line, entry, 'Audio Unavailable', isPreview, fallbackMs, seqId, followUp, triggerReason);
    };

    el.play()
      .then(() => {
        if (seqId !== this.playSeqId) return;
        this.setAutoplayBlocked(false);
        rec.playbackStatus = 'playing-htmlaudio';
        this.logDiagnostic(rec);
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
          rec.playbackStatus = 'autoplay-blocked';
          rec.error = 'Browser blocked unmuted autoplay prior to user interaction.';
        } else {
          rec.playbackStatus = 'text-only-error';
          rec.error = err instanceof Error ? err.message : String(err);
        }
        this.logDiagnostic(rec);
        this.showTextOnlySubtitle(
          fighter,
          line,
          entry,
          name === 'NotAllowedError' ? 'Tap to Enable Voice' : 'Audio Unavailable',
          isPreview,
          fallbackMs,
          seqId,
          followUp,
          triggerReason,
        );
      });

    this.scheduleFinish(fallbackMs + 4000, seqId, followUp);
  }

  private scheduleFinish(
    ms: number,
    seqId: number,
    followUp?: DialogueFollowUp,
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
    followUp?: DialogueFollowUp,
  ): void {
    if (seqId !== this.playSeqId) return;
    if (this.clearTimer !== null) {
      window.clearTimeout(this.clearTimer);
      this.clearTimer = null;
    }
    this.cleanupSourceNode();
    this.cleanupAudioElement();
    this.isSpeaking = false;
    this.currentPriority = 0;
    this.currentSpeaker = null;
    this.currentDialogueId = null;
    this.currentIsPreview = false;
    this.activeDiagnostic = null;
    this.audio.setMusicDuck(false);
    this.emitSubtitle(null);

    if (followUp) {
      const delay = followUp.delayMs ?? 380;
      const expectedSeq = this.playSeqId;
      this.followUpTimer = window.setTimeout(() => {
        this.followUpTimer = null;
        if (this.playSeqId === expectedSeq && !this.isSpeaking) {
          this.trigger(followUp.fighterId, followUp.category, {
            opponentId: followUp.opponentId,
            preferredTags: followUp.preferredTags,
            triggerReason: followUp.triggerReason,
          });
        }
      }, delay);
    }
  }

  /**
   * Developer audit report checking dialogue coverage & voice assignments for all playable fighters.
   */
  auditAllFighters(): DialogueAuditEntry[] {
    return FIGHTERS.map((f) => {
      const voiceCast = getCharacterVoice(f.id);
      const missing: DialogueCategory[] = [];
      let totalLines = 0;
      let mapped = 0;
      let cached = 0;
      for (const cat of ALL_DIALOGUE_CATEGORIES) {
        const lines = f.dialogues[cat];
        if (!lines || lines.length === 0) {
          missing.push(cat);
        } else {
          totalLines += lines.length;
          for (const l of lines) {
            const entry = resolveDialogueAudio(f.id, l);
            if (entry) {
              mapped++;
              if (this.rawAudioCache.has(entry.dialogueId)) cached++;
            }
          }
        }
      }
      return {
        fighterId: f.id,
        gender: voiceCast?.gender ?? f.gender,
        assignedVoice: voiceCast?.voiceDisplayName ?? 'UNASSIGNED',
        neuralVoice: voiceCast?.neuralVoice ?? 'hi-IN-MadhurNeural',
        missingCategories: missing,
        totalLines,
        mappedLineCount: mapped,
        cachedClipCount: cached,
      };
    });
  }

  dispose(): void {
    this.stop();
    for (const url of this.blobUrlCache.values()) {
      URL.revokeObjectURL(url);
    }
    this.blobUrlCache.clear();
    this.rawAudioCache.clear();
    this.decodedBufferCache.clear();
    this.onChangeListeners.clear();
    this.onAutoplayListeners.clear();
  }
}
