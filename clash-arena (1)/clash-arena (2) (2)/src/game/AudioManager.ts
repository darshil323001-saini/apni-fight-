export type MusicTrackId = 'menu' | 'coaching' | 'cafe' | 'street' | 'mohalla' | 'royal';

export class AudioManager {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private dialogueGain: GainNode | null = null;
  private voiceHighPass: BiquadFilterNode | null = null;
  private voiceLowShelf: BiquadFilterNode | null = null;
  private voicePresence: BiquadFilterNode | null = null;
  private voiceAir: BiquadFilterNode | null = null;
  private voiceCompressor: DynamicsCompressorNode | null = null;
  private voiceRoomSend: GainNode | null = null;
  private musicVolume = 0.45;
  private sfxVolume = 0.85;
  private dialogueVolume = 0.95;
  private ducked = false;
  private currentTrack: MusicTrackId | null = null;
  private seqTimer: number | null = null;
  private stepIdx = 0;
  private unlocked = false;
  private noiseBuffer: AudioBuffer | null = null;

  unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.dialogueGain = this.ctx.createGain();
      this.musicGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);
      this.dialogueGain.connect(this.ctx.destination);

      // Cinematic Web Audio Vocal Mastering Chain:
      // HighPass(65Hz) -> LowShelf(140Hz) -> Presence(3kHz) -> Air(6.5kHz) -> Compressor -> Dry + Subtle Room Tap
      this.voiceHighPass = this.ctx.createBiquadFilter();
      this.voiceHighPass.type = 'highpass';
      this.voiceHighPass.frequency.value = 65;

      this.voiceLowShelf = this.ctx.createBiquadFilter();
      this.voiceLowShelf.type = 'lowshelf';
      this.voiceLowShelf.frequency.value = 140;

      this.voicePresence = this.ctx.createBiquadFilter();
      this.voicePresence.type = 'peaking';
      this.voicePresence.frequency.value = 3000;
      this.voicePresence.Q.value = 1.1;

      this.voiceAir = this.ctx.createBiquadFilter();
      this.voiceAir.type = 'highshelf';
      this.voiceAir.frequency.value = 6500;

      this.voiceCompressor = this.ctx.createDynamicsCompressor();
      this.voiceCompressor.threshold.value = -17;
      this.voiceCompressor.knee.value = 10;
      this.voiceCompressor.ratio.value = 4;
      this.voiceCompressor.attack.value = 0.008;
      this.voiceCompressor.release.value = 0.18;

      const roomDelay = this.ctx.createDelay(0.1);
      roomDelay.delayTime.value = 0.028;
      const roomTone = this.ctx.createBiquadFilter();
      roomTone.type = 'lowpass';
      roomTone.frequency.value = 2600;
      this.voiceRoomSend = this.ctx.createGain();
      this.voiceRoomSend.gain.value = 0.08;

      this.voiceHighPass.connect(this.voiceLowShelf);
      this.voiceLowShelf.connect(this.voicePresence);
      this.voicePresence.connect(this.voiceAir);
      this.voiceAir.connect(this.voiceCompressor);
      this.voiceCompressor.connect(this.dialogueGain);
      this.voiceCompressor.connect(roomDelay);
      roomDelay.connect(roomTone);
      roomTone.connect(this.voiceRoomSend);
      this.voiceRoomSend.connect(this.dialogueGain);

      // Pre-allocate 0.4s decaying white noise buffer once (zero runtime GC allocation!)
      const len = Math.floor(this.ctx.sampleRate * 0.4);
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      this.applyVolumes();
    }
    const state = this.ctx.state as string;
    if (state === 'suspended' || state === 'interrupted') {
      void this.ctx.resume().catch(() => {
        // Retry cleanly on next user gesture
      });
    }
    this.unlocked = true;
    if (this.currentTrack && this.seqTimer === null) {
      this.startSequencer(this.currentTrack);
    }
  }

  async ensureResumed(): Promise<boolean> {
    this.unlock();
    if (!this.ctx) return false;
    const state = this.ctx.state as string;
    if (state === 'suspended' || state === 'interrupted') {
      try {
        await this.ctx.resume();
      } catch {
        return false;
      }
    }
    return this.ctx.state === 'running';
  }

  getContext(): AudioContext | null {
    return this.ctx;
  }

  getDialogueGain(): GainNode | null {
    return this.dialogueGain;
  }

  /**
   * Configures the Web Audio vocal mastering chain for the active character & emotion,
   * and returns the input node to route dialogue buffers through cleanly.
   */
  configureAndGetVoiceInput(tuning?: {
    lowShelfGainDb: number;
    presenceGainDb: number;
    highShelfGainDb: number;
    roomMix: number;
    compressionThresholdDb: number;
  }): AudioNode | null {
    if (!this.ctx || !this.voiceHighPass || !this.voiceLowShelf || !this.voicePresence || !this.voiceAir || !this.voiceCompressor || !this.voiceRoomSend) {
      return this.dialogueGain;
    }
    if (tuning) {
      const now = this.ctx.currentTime;
      this.voiceLowShelf.gain.setTargetAtTime(tuning.lowShelfGainDb, now, 0.015);
      this.voicePresence.gain.setTargetAtTime(tuning.presenceGainDb, now, 0.015);
      this.voiceAir.gain.setTargetAtTime(tuning.highShelfGainDb, now, 0.015);
      this.voiceCompressor.threshold.setTargetAtTime(tuning.compressionThresholdDb, now, 0.015);
      this.voiceRoomSend.gain.setTargetAtTime(
        Math.max(0, Math.min(0.16, tuning.roomMix)),
        now,
        0.015,
      );
    }
    return this.voiceHighPass;
  }

  setVolumes(music: number, sfx: number, dialogue: number): void {
    this.musicVolume = Math.max(0, Math.min(1, music));
    this.sfxVolume = Math.max(0, Math.min(1, sfx));
    this.dialogueVolume = Math.max(0, Math.min(1, dialogue));
    this.applyVolumes();
  }

  setMusicDuck(duck: boolean): void {
    this.ducked = duck;
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.musicGain || !this.sfxGain || !this.dialogueGain) return;
    const now = this.ctx.currentTime;
    const mTarget = this.musicVolume * (this.ducked ? 0.16 : 1.0) * 0.44;
    this.musicGain.gain.setTargetAtTime(mTarget, now, 0.07);
    this.sfxGain.gain.setTargetAtTime(this.sfxVolume * 0.78, now, 0.04);
    this.dialogueGain.gain.setTargetAtTime(this.dialogueVolume, now, 0.04);
  }

  playTrack(track: MusicTrackId): void {
    if (this.currentTrack === track && this.seqTimer !== null) return;
    this.currentTrack = track;
    if (!this.unlocked) return;
    this.startSequencer(track);
  }

  stopMusic(): void {
    if (this.seqTimer !== null) {
      window.clearInterval(this.seqTimer);
      this.seqTimer = null;
    }
  }

  private startSequencer(track: MusicTrackId): void {
    this.stopMusic();
    this.stepIdx = 0;

    // Distinct tempo & scale patterns matching each arena's vibe
    const config: Record<
      MusicTrackId,
      { bpm: number; bass: number[]; lead: number[]; wave: OscillatorType }
    > = {
      menu: {
        bpm: 122,
        bass: [110, 110, 130.8, 146.8, 110, 110, 164.8, 146.8],
        lead: [440, 0, 523.25, 587.3, 659.25, 0, 587.3, 523.25],
        wave: 'sawtooth',
      },
      coaching: {
        bpm: 134,
        bass: [130.8, 130.8, 164.8, 174.6, 196, 174.6, 164.8, 146.8],
        lead: [523.25, 659.25, 0, 783.99, 659.25, 587.3, 523.25, 0],
        wave: 'triangle',
      },
      cafe: {
        bpm: 108,
        bass: [98, 0, 123.47, 130.8, 146.8, 0, 130.8, 123.47],
        lead: [392, 493.88, 587.33, 0, 523.25, 493.88, 440, 0],
        wave: 'sine',
      },
      street: {
        bpm: 130,
        bass: [116.5, 116.5, 138.6, 155.6, 116.5, 174.6, 155.6, 138.6],
        lead: [466.16, 554.37, 622.25, 0, 698.46, 622.25, 554.37, 466.16],
        wave: 'square',
      },
      mohalla: {
        bpm: 138,
        bass: [110, 110, 146.8, 110, 164.8, 146.8, 130.8, 110],
        lead: [440, 493.88, 554.37, 659.25, 554.37, 493.88, 440, 0],
        wave: 'sawtooth',
      },
      royal: {
        bpm: 126,
        bass: [98, 98, 130.8, 146.8, 110, 130.8, 146.8, 164.8],
        lead: [392, 523.25, 587.33, 0, 659.25, 587.33, 523.25, 493.88],
        wave: 'sawtooth',
      },
    };

    const pat = config[track];
    const stepMs = (60 / pat.bpm / 2) * 1000;

    this.seqTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.ctx.state !== 'running') return;
      if (this.musicVolume <= 0.01) return;

      const idx = this.stepIdx % pat.bass.length;
      const now = this.ctx.currentTime;

      // Kick / Dhol thump on beats 0, 4 (and syncopated 6 for mohalla/street)
      if (idx % 4 === 0 || (track === 'mohalla' && idx === 6)) {
        this.synthKick(now, this.musicGain, 0.42);
      }
      if (idx % 4 === 2) {
        this.synthHat(now, this.musicGain, 0.12);
      }

      // Bass note
      const bFreq = pat.bass[idx];
      if (bFreq > 0) {
        const osc = this.ctx.createOscillator();
        const filt = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(bFreq, now);
        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(520, now);
        g.gain.setValueAtTime(0.24, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + stepMs / 1000 * 0.9);
        osc.connect(filt);
        filt.connect(g);
        g.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + stepMs / 1000);
      }

      // Melodic synth lead
      const lFreq = pat.lead[idx];
      if (lFreq > 0) {
        const osc = this.ctx.createOscillator();
        const filt = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = pat.wave;
        osc.frequency.setValueAtTime(lFreq, now);
        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(track === 'cafe' ? 1200 : 1800, now);
        g.gain.setValueAtTime(track === 'cafe' ? 0.14 : 0.09, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + stepMs / 1000 * 0.85);
        osc.connect(filt);
        filt.connect(g);
        g.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + stepMs / 1000);
      }

      this.stepIdx++;
    }, stepMs);
  }

  private synthKick(time: number, dest: AudioNode, gainVal: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.12);
    g.gain.setValueAtTime(gainVal, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
    osc.connect(g);
    g.connect(dest);
    osc.start(time);
    osc.stop(time + 0.15);
  }

  private synthHat(time: number, dest: AudioNode, gainVal: number): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(6500, time);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainVal, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.04);
    noise.connect(hp);
    hp.connect(g);
    g.connect(dest);
    noise.start(time);
    noise.stop(time + 0.045);
  }

  playSFX(
    kind:
      | 'punch'
      | 'kick'
      | 'combo_hit'
      | 'main_move'
      | 'block'
      | 'jump'
      | 'land'
      | 'special_charge'
      | 'special_hit'
      | 'ko'
      | 'victory'
      | 'defeat'
      | 'entrance'
      | 'dash'
      | 'grab_throw'
      | 'bull_snort'
      | 'bull_charge'
      | 'crowd_roar'
      | 'ui_click'
      | 'whiff',
  ): void {
    if (!this.ctx || !this.sfxGain || this.sfxVolume <= 0.01) return;
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    const now = this.ctx.currentTime;

    switch (kind) {
      case 'punch': {
        // Punchy layered boxing impact: sub-thump + crisp leather snap
        this.synthKick(now, this.sfxGain, 0.78);
        this.synthNoiseBurst(now, 0.075, 1650, 0.48);
        this.synthNoiseBurst(now + 0.01, 0.045, 3200, 0.24);
        break;
      }
      case 'kick': {
        // Deeper heavy martial-arts kick: resonant chest thud + whip crack
        this.synthKick(now, this.sfxGain, 0.98);
        this.synthNoiseBurst(now, 0.13, 980, 0.62);
        const body = this.ctx.createOscillator();
        const bg = this.ctx.createGain();
        body.type = 'triangle';
        body.frequency.setValueAtTime(118, now);
        body.frequency.exponentialRampToValueAtTime(38, now + 0.16);
        bg.gain.setValueAtTime(0.45, now);
        bg.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        body.connect(bg);
        bg.connect(this.sfxGain);
        body.start(now);
        body.stop(now + 0.19);
        break;
      }
      case 'combo_hit': {
        // Explosive combo finisher crunch
        this.synthKick(now, this.sfxGain, 1.0);
        this.synthNoiseBurst(now, 0.18, 1250, 0.68);
        const boom = this.ctx.createOscillator();
        const bg = this.ctx.createGain();
        boom.type = 'sawtooth';
        boom.frequency.setValueAtTime(185, now);
        boom.frequency.exponentialRampToValueAtTime(42, now + 0.24);
        bg.gain.setValueAtTime(0.42, now);
        bg.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        boom.connect(bg);
        bg.connect(this.sfxGain);
        boom.start(now);
        boom.stop(now + 0.27);
        break;
      }
      case 'main_move': {
        // Distinct high-impact Main Move whoosh + kinetic power burst
        this.synthNoiseBurst(now, 0.14, 1450, 0.42);
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(540, now + 0.11);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.24);
        g.gain.setValueAtTime(0.34, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.27);
        break;
      }
      case 'whiff': {
        this.synthNoiseBurst(now, 0.065, 2100 + Math.random() * 500, 0.17);
        break;
      }
      case 'block': {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(560, now);
        osc.frequency.exponentialRampToValueAtTime(250, now + 0.1);
        g.gain.setValueAtTime(0.32, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.13);
        this.synthNoiseBurst(now, 0.05, 2900, 0.22);
        break;
      }
      case 'jump': {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(190, now);
        osc.frequency.exponentialRampToValueAtTime(430, now + 0.12);
        g.gain.setValueAtTime(0.24, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.14);
        break;
      }
      case 'land': {
        this.synthKick(now, this.sfxGain, 0.32);
        break;
      }
      case 'special_charge': {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.exponentialRampToValueAtTime(920, now + 0.34);
        g.gain.setValueAtTime(0.35, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.4);
        break;
      }
      case 'special_hit': {
        this.synthKick(now, this.sfxGain, 1.0);
        this.synthNoiseBurst(now, 0.32, 650, 0.78);
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(48, now + 0.42);
        g.gain.setValueAtTime(0.5, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.46);
        break;
      }
      case 'ko': {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(145, now);
        osc.frequency.exponentialRampToValueAtTime(36, now + 0.75);
        g.gain.setValueAtTime(0.85, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.82);
        break;
      }
      case 'victory': {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((f, i) => {
          if (!this.ctx || !this.sfxGain) return;
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(f, now + i * 0.1);
          g.gain.setValueAtTime(0.28, now + i * 0.1);
          g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.32);
          osc.connect(g);
          g.connect(this.sfxGain);
          osc.start(now + i * 0.1);
          osc.stop(now + i * 0.1 + 0.34);
        });
        break;
      }
      case 'defeat': {
        const notes = [392, 349.23, 311.13, 261.63];
        notes.forEach((f, i) => {
          if (!this.ctx || !this.sfxGain) return;
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(f, now + i * 0.13);
          g.gain.setValueAtTime(0.2, now + i * 0.13);
          g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.13 + 0.3);
          osc.connect(g);
          g.connect(this.sfxGain);
          osc.start(now + i * 0.13);
          osc.stop(now + i * 0.13 + 0.32);
        });
        break;
      }
      case 'entrance': {
        this.synthKick(now, this.sfxGain, 0.72);
        const notes = [293.66, 369.99, 440, 587.33];
        notes.forEach((f, i) => {
          if (!this.ctx || !this.sfxGain) return;
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(f, now + i * 0.07);
          g.gain.setValueAtTime(0.22, now + i * 0.07);
          g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.28);
          osc.connect(g);
          g.connect(this.sfxGain);
          osc.start(now + i * 0.07);
          osc.stop(now + i * 0.07 + 0.3);
        });
        break;
      }
      case 'dash': {
        this.synthNoiseBurst(now, 0.11, 2400, 0.28);
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.1);
        g.gain.setValueAtTime(0.16, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.12);
        break;
      }
      case 'grab_throw': {
        this.synthKick(now + 0.12, this.sfxGain, 0.96);
        this.synthNoiseBurst(now + 0.12, 0.16, 850, 0.54);
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(280, now);
        osc.frequency.exponentialRampToValueAtTime(52, now + 0.26);
        g.gain.setValueAtTime(0.36, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.29);
        break;
      }
      case 'bull_snort': {
        this.synthNoiseBurst(now, 0.18, 620, 0.58);
        this.synthNoiseBurst(now + 0.12, 0.14, 920, 0.42);
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(108, now);
        osc.frequency.exponentialRampToValueAtTime(64, now + 0.26);
        g.gain.setValueAtTime(0.4, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.29);
        break;
      }
      case 'bull_charge': {
        for (let i = 0; i < 4; i++) {
          this.synthKick(now + i * 0.085, this.sfxGain, 0.88);
        }
        this.synthNoiseBurst(now, 0.36, 540, 0.62);
        const roar = this.ctx.createOscillator();
        const rg = this.ctx.createGain();
        roar.type = 'sawtooth';
        roar.frequency.setValueAtTime(124, now);
        roar.frequency.exponentialRampToValueAtTime(54, now + 0.44);
        rg.gain.setValueAtTime(0.46, now);
        rg.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
        roar.connect(rg);
        rg.connect(this.sfxGain);
        roar.start(now);
        roar.stop(now + 0.48);
        break;
      }
      case 'crowd_roar': {
        this.synthNoiseBurst(now, 0.55, 1100, 0.26);
        this.synthNoiseBurst(now + 0.08, 0.48, 1950, 0.18);
        break;
      }
      case 'ui_click': {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(660, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.05);
        g.gain.setValueAtTime(0.2, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.07);
        break;
      }
    }
  }

  playMegaSFX(
    style:
      | 'meteor'
      | 'barrage'
      | 'hurricane'
      | 'eclipse'
      | 'detonator'
      | 'kachori_blast'
      | 'tornado'
      | 'quake'
      | 'plot_twist',
  ): void {
    if (!this.ctx || !this.sfxGain || this.sfxVolume <= 0.01) return;
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    const now = this.ctx.currentTime;

    const tone = (
      type: OscillatorType,
      f0: number,
      f1: number,
      delay: number,
      dur: number,
      gainVal: number,
    ) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f0, now + delay);
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, f1), now + delay + dur);
      g.gain.setValueAtTime(gainVal, now + delay);
      g.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.02);
    };

    switch (style) {
      case 'meteor':
        // DARSHIL DESTRUCTION: roaring power rise + titan meteor drop
        tone('sawtooth', 140, 680, 0, 0.28, 0.36);
        tone('triangle', 220, 38, 0.26, 0.42, 0.62);
        this.synthNoiseBurst(now + 0.26, 0.28, 520, 0.56);
        break;
      case 'barrage':
        // SMRT OVERDRIVE BARRAGE: rapid 4-shot neon overdrive blitz
        for (let i = 0; i < 4; i++) {
          tone('square', 340 + i * 110, 960, i * 0.09, 0.08, 0.26);
          this.synthNoiseBurst(now + i * 0.09, 0.06, 2600, 0.24);
        }
        break;
      case 'hurricane':
        // DRSHTI HURRICANE STORM: swirling high-velocity wind spiral
        tone('sine', 260, 1180, 0, 0.38, 0.3);
        this.synthNoiseBurst(now, 0.36, 1800, 0.46);
        this.synthNoiseBurst(now + 0.18, 0.32, 3200, 0.38);
        break;
      case 'eclipse':
        // GNJN SHADOW ECLIPSE: crystalline resonant zen chord + chi wave
        tone('sine', 523.25, 1046.5, 0, 0.45, 0.26);
        tone('triangle', 783.99, 392, 0.08, 0.42, 0.28);
        this.synthNoiseBurst(now + 0.14, 0.22, 1200, 0.3);
        break;
      case 'detonator':
        // DU-SANT DESI DETONATOR: turntable riser + massive sub-bass drop
        tone('sawtooth', 180, 920, 0, 0.24, 0.32);
        this.synthKick(now + 0.25, this.sfxGain, 1.0);
        tone('sine', 160, 32, 0.25, 0.45, 0.64);
        break;
      case 'kachori_blast':
        // C-YAN KACHORI SUPERBLAST: comedic sizzle riser + cannonball boom
        this.synthNoiseBurst(now, 0.22, 3600, 0.34);
        tone('triangle', 280, 720, 0, 0.2, 0.32);
        this.synthKick(now + 0.22, this.sfxGain, 0.98);
        tone('sawtooth', 190, 46, 0.22, 0.38, 0.46);
        break;
      case 'tornado':
        // CHO-2 TORNADO CHAKKAR: whistling spinning cyclone sweep
        for (let i = 0; i < 5; i++) {
          tone('sine', 420 + i * 95, 240 + i * 70, i * 0.08, 0.09, 0.28);
        }
        this.synthNoiseBurst(now + 0.05, 0.38, 2200, 0.36);
        break;
      case 'quake':
        // MNOJ BHOOCHAL BREAKER: deep seismic rumble + earth-crack impact
        tone('sawtooth', 95, 34, 0, 0.56, 0.6);
        tone('triangle', 140, 28, 0.18, 0.52, 0.66);
        this.synthNoiseBurst(now + 0.16, 0.36, 380, 0.64);
        break;
      case 'plot_twist':
        // BALLU MAMA PLOT TWIST: rapid playful feint arpeggio + meteor dropkick boom
        tone('square', 330, 660, 0, 0.08, 0.22);
        tone('square', 495, 990, 0.08, 0.08, 0.24);
        tone('triangle', 740, 1480, 0.16, 0.1, 0.26);
        this.synthKick(now + 0.28, this.sfxGain, 0.96);
        tone('sawtooth', 240, 42, 0.28, 0.38, 0.52);
        this.synthNoiseBurst(now + 0.26, 0.24, 1500, 0.44);
        break;
    }
  }

  private synthNoiseBurst(
    time: number,
    dur: number,
    cutoff: number,
    gainVal: number,
  ): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(cutoff, time);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainVal, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.sfxGain);
    src.start(time);
    src.stop(time + dur + 0.01);
  }

  dispose(): void {
    this.stopMusic();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
