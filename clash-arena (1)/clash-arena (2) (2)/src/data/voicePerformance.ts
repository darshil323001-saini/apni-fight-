import type { DialogueCategory, FighterId } from '../types.ts';
import type { MappedDialogueCategory } from './dialogueAudioMap.ts';

export type PerformanceModeId =
  | 'calm_boss'
  | 'boss_warning'
  | 'explosive_anger'
  | 'cinematic_intro'
  | 'nerdy_comedy'
  | 'focused_comeback'
  | 'sarcastic_roast'
  | 'sharp_combat'
  | 'irritated_snap'
  | 'aggressive_fury'
  | 'relaxed_foodie'
  | 'hungry_outburst'
  | 'boastful_flex'
  | 'cocky_finish'
  | 'deadpan_humor'
  | 'gritty_power'
  | 'rustic_direct'
  | 'desi_roar'
  | 'warm_uncle'
  | 'anime_theatrical';

export interface DialoguePerformanceProfile {
  character: FighterId;
  mode: PerformanceModeId;
  emotion: string;
  delivery: string;
  /** Subtle playback rate modulation kept strictly within natural formant bounds (0.92..1.06) */
  speedTarget: number;
  intensity: 'low' | 'medium' | 'high' | 'explosive';
  pitchTendency: string;
  pauseStyle: 'dramatic' | 'comedic' | 'snappy' | 'conversational';
  /** Bollywood dubbing direction used by external human-actor / Gemini TTS generation */
  actorDirection: string;
  /** Low chest / baritone EQ warmth (140Hz) in dB */
  lowShelfGainDb: number;
  /** Vocal articulation / presence EQ (3000Hz) in dB */
  presenceGainDb: number;
  /** Crisp air / breath definition EQ (6500Hz) in dB */
  highShelfGainDb: number;
  /** Subtle studio / arena room reflection mix (0.04..0.14) */
  roomMix: number;
  /** Broadcast dynamics compressor threshold in dB */
  compressionThresholdDb: number;
}

const PROFILES: Record<PerformanceModeId, Omit<DialoguePerformanceProfile, 'character'>> = {
  // === DARSHIL (4 Boss Modes) ===
  calm_boss: {
    mode: 'calm_boss',
    emotion: 'dominant_calm',
    delivery: 'cinematic_boss_calm',
    speedTarget: 0.94,
    intensity: 'medium',
    pitchTendency: 'low_baritone',
    pauseStyle: 'dramatic',
    actorDirection:
      'Speak like a composed Bollywood crime boss. Deep chest resonance, unhurried authority, amused disdain, confident sentence endings.',
    lowShelfGainDb: 4.0,
    presenceGainDb: 2.4,
    highShelfGainDb: 0.6,
    roomMix: 0.11,
    compressionThresholdDb: -18,
  },
  boss_warning: {
    mode: 'boss_warning',
    emotion: 'controlled_warning',
    delivery: 'menacing_threat',
    speedTarget: 0.97,
    intensity: 'high',
    pitchTendency: 'low_baritone',
    pauseStyle: 'dramatic',
    actorDirection:
      'Deliver a chilling controlled warning. Strong Hindi consonants, brief pause before the threat, decisive final word.',
    lowShelfGainDb: 3.8,
    presenceGainDb: 3.2,
    highShelfGainDb: 1.0,
    roomMix: 0.12,
    compressionThresholdDb: -17,
  },
  explosive_anger: {
    mode: 'explosive_anger',
    emotion: 'explosive_boss_fury',
    delivery: 'intense_combat_roar',
    speedTarget: 1.03,
    intensity: 'explosive',
    pitchTendency: 'chest_power',
    pauseStyle: 'snappy',
    actorDirection:
      'Explosive villain intensity mid-fight. Powerful projection, sharp consonants, natural vocal grit without distortion.',
    lowShelfGainDb: 4.4,
    presenceGainDb: 4.0,
    highShelfGainDb: 1.5,
    roomMix: 0.14,
    compressionThresholdDb: -15,
  },
  cinematic_intro: {
    mode: 'cinematic_intro',
    emotion: 'dominant_confidence',
    delivery: 'cinematic_entrance',
    speedTarget: 0.93,
    intensity: 'high',
    pitchTendency: 'deep_baritone',
    pauseStyle: 'dramatic',
    actorDirection:
      'Grand Bollywood villain entrance. Start calm and low, pause dramatically before saying Darshil, finish with absolute authority.',
    lowShelfGainDb: 4.2,
    presenceGainDb: 2.8,
    highShelfGainDb: 0.8,
    roomMix: 0.13,
    compressionThresholdDb: -17,
  },

  // === SAMARTH (SMRT) ===
  nerdy_comedy: {
    mode: 'nerdy_comedy',
    emotion: 'witty_sarcasm',
    delivery: 'conversational_student',
    speedTarget: 1.03,
    intensity: 'medium',
    pitchTendency: 'medium_expressive',
    pauseStyle: 'comedic',
    actorDirection:
      'Talk like a stressed yet clever Indian NEET topper cracking jokes mid-brawl. Natural conversational timing, slight pause before the punchline.',
    lowShelfGainDb: 0.4,
    presenceGainDb: 2.5,
    highShelfGainDb: 1.8,
    roomMix: 0.06,
    compressionThresholdDb: -18,
  },
  focused_comeback: {
    mode: 'focused_comeback',
    emotion: 'fierce_determination',
    delivery: 'adrenaline_comeback',
    speedTarget: 1.05,
    intensity: 'high',
    pitchTendency: 'sharp_focused',
    pauseStyle: 'snappy',
    actorDirection:
      'Sudden fired-up comeback from a sharp student. Crisp articulation, faster confident punch at the end.',
    lowShelfGainDb: 1.2,
    presenceGainDb: 3.4,
    highShelfGainDb: 2.0,
    roomMix: 0.08,
    compressionThresholdDb: -16,
  },

  // === DRISHTI (DRSHTI) ===
  sarcastic_roast: {
    mode: 'sarcastic_roast',
    emotion: 'unimpressed_sarcasm',
    delivery: 'genz_banter',
    speedTarget: 1.02,
    intensity: 'medium',
    pitchTendency: 'expressive_female',
    pauseStyle: 'comedic',
    actorDirection:
      'Expressive Indian Gen-Z girl roasting her opponent effortlessly. Casual "Bro", amused eye-roll cadence, natural Hinglish flow.',
    lowShelfGainDb: -0.5,
    presenceGainDb: 2.8,
    highShelfGainDb: 2.8,
    roomMix: 0.06,
    compressionThresholdDb: -18,
  },
  sharp_combat: {
    mode: 'sharp_combat',
    emotion: 'confident_fire',
    delivery: 'fast_finisher',
    speedTarget: 1.05,
    intensity: 'high',
    pitchTendency: 'crisp_female',
    pauseStyle: 'snappy',
    actorDirection:
      'High-energy confident Gen-Z strike delivery. Quick, cutting comebacks with sharp final syllables.',
    lowShelfGainDb: 0.2,
    presenceGainDb: 3.6,
    highShelfGainDb: 3.0,
    roomMix: 0.08,
    compressionThresholdDb: -16,
  },

  // === GNJN ===
  irritated_snap: {
    mode: 'irritated_snap',
    emotion: 'short_temper_annoyed',
    delivery: 'sharp_warning',
    speedTarget: 1.01,
    intensity: 'high',
    pitchTendency: 'firm_low_female',
    pauseStyle: 'snappy',
    actorDirection:
      'Genuinely annoyed, no-nonsense Indian female fighter. Curt opening snap, brief breath, hard warning finish.',
    lowShelfGainDb: 1.4,
    presenceGainDb: 3.2,
    highShelfGainDb: 1.5,
    roomMix: 0.07,
    compressionThresholdDb: -16,
  },
  aggressive_fury: {
    mode: 'aggressive_fury',
    emotion: 'fierce_rage',
    delivery: 'forceful_combat',
    speedTarget: 1.04,
    intensity: 'explosive',
    pitchTendency: 'powerful_female',
    pauseStyle: 'snappy',
    actorDirection:
      'Fierce aggressive combat intensity. Powerful chesty projection with tight, biting Hindi consonants.',
    lowShelfGainDb: 2.0,
    presenceGainDb: 4.0,
    highShelfGainDb: 1.8,
    roomMix: 0.1,
    compressionThresholdDb: -15,
  },

  // === CYAN (C-YAN) ===
  relaxed_foodie: {
    mode: 'relaxed_foodie',
    emotion: 'chill_unbothered',
    delivery: 'laid_back_humor',
    speedTarget: 0.96,
    intensity: 'low',
    pitchTendency: 'casual_relaxed',
    pauseStyle: 'comedic',
    actorDirection:
      'Chill, hungry dost who wants snacks before fighting. Easygoing conversational rhythm, funny lazy pause.',
    lowShelfGainDb: 1.6,
    presenceGainDb: 1.8,
    highShelfGainDb: 1.0,
    roomMix: 0.05,
    compressionThresholdDb: -19,
  },
  hungry_outburst: {
    mode: 'hungry_outburst',
    emotion: 'hangry_surge',
    delivery: 'sudden_power',
    speedTarget: 1.04,
    intensity: 'high',
    pitchTendency: 'energetic_burst',
    pauseStyle: 'snappy',
    actorDirection:
      'Someone disturbed his nap or food — sudden hilarious burst of hangry intensity.',
    lowShelfGainDb: 2.2,
    presenceGainDb: 3.2,
    highShelfGainDb: 1.4,
    roomMix: 0.08,
    compressionThresholdDb: -16,
  },

  // === DU-SANT ===
  boastful_flex: {
    mode: 'boastful_flex',
    emotion: 'smug_superiority',
    delivery: 'flashy_braggart',
    speedTarget: 1.02,
    intensity: 'medium',
    pitchTendency: 'stylish_confident',
    pauseStyle: 'comedic',
    actorDirection:
      'Rich show-off bragging about watches and budgets with amused superiority, never stiff.',
    lowShelfGainDb: 0.6,
    presenceGainDb: 2.8,
    highShelfGainDb: 2.4,
    roomMix: 0.07,
    compressionThresholdDb: -18,
  },
  cocky_finish: {
    mode: 'cocky_finish',
    emotion: 'triumphant_swagger',
    delivery: 'slick_finisher',
    speedTarget: 1.05,
    intensity: 'high',
    pitchTendency: 'sharp_stylish',
    pauseStyle: 'snappy',
    actorDirection:
      'Slick flashy finisher flex, quick effortless Hinglish swagger.',
    lowShelfGainDb: 1.0,
    presenceGainDb: 3.4,
    highShelfGainDb: 2.6,
    roomMix: 0.09,
    compressionThresholdDb: -16,
  },

  // === C-O-2 (CHO-2) ===
  deadpan_humor: {
    mode: 'deadpan_humor',
    emotion: 'fearless_irony',
    delivery: 'matter_of_fact',
    speedTarget: 0.99,
    intensity: 'medium',
    pitchTendency: 'gritty_mid_low',
    pauseStyle: 'comedic',
    actorDirection:
      'Matter-of-fact fearless delivery about surviving countless accidents. Pause after setup, land punchline smoothly.',
    lowShelfGainDb: 2.6,
    presenceGainDb: 2.4,
    highShelfGainDb: 1.2,
    roomMix: 0.07,
    compressionThresholdDb: -17,
  },
  gritty_power: {
    mode: 'gritty_power',
    emotion: 'unbreakable_grit',
    delivery: 'heavy_brawler',
    speedTarget: 1.03,
    intensity: 'high',
    pitchTendency: 'rough_baritone',
    pauseStyle: 'snappy',
    actorDirection:
      'Rough, indestructible street-fighter roar. Heavy projection on tough punchlines.',
    lowShelfGainDb: 3.4,
    presenceGainDb: 3.4,
    highShelfGainDb: 1.5,
    roomMix: 0.1,
    compressionThresholdDb: -15,
  },

  // === MNOJ ===
  rustic_direct: {
    mode: 'rustic_direct',
    emotion: 'grounded_grit',
    delivery: 'desi_straightforward',
    speedTarget: 0.97,
    intensity: 'medium',
    pitchTendency: 'earthy_low',
    pauseStyle: 'conversational',
    actorDirection:
      'Direct North Indian desi brother. Natural earthy warmth, zero caricature exaggeration, solid punch on key words.',
    lowShelfGainDb: 3.2,
    presenceGainDb: 2.2,
    highShelfGainDb: 0.8,
    roomMix: 0.08,
    compressionThresholdDb: -17,
  },
  desi_roar: {
    mode: 'desi_roar',
    emotion: 'akhada_triumph',
    delivery: 'powerhouse_shout',
    speedTarget: 1.02,
    intensity: 'explosive',
    pitchTendency: 'deep_resonant',
    pauseStyle: 'dramatic',
    actorDirection:
      'Full akhada powerhouse confidence after heavy blows or victory.',
    lowShelfGainDb: 4.0,
    presenceGainDb: 3.2,
    highShelfGainDb: 1.0,
    roomMix: 0.11,
    compressionThresholdDb: -15,
  },

  // === BALLU MAMA ===
  warm_uncle: {
    mode: 'warm_uncle',
    emotion: 'playful_affectionate',
    delivery: 'wise_uncle_banter',
    speedTarget: 0.98,
    intensity: 'medium',
    pitchTendency: 'warm_husky',
    pauseStyle: 'comedic',
    actorDirection:
      'Warm, entertaining Indian mama with affectionate humour, especially when backing Darshil.',
    lowShelfGainDb: 2.8,
    presenceGainDb: 2.2,
    highShelfGainDb: 1.2,
    roomMix: 0.1,
    compressionThresholdDb: -18,
  },
  anime_theatrical: {
    mode: 'anime_theatrical',
    emotion: 'otaku_hype',
    delivery: 'dramatic_anime_flourish',
    speedTarget: 1.04,
    intensity: 'high',
    pitchTendency: 'theatrical_dynamic',
    pauseStyle: 'dramatic',
    actorDirection:
      'Over-the-top affectionate anime-fan uncle activating Pokémon mode with joyful theatrical flair.',
    lowShelfGainDb: 2.4,
    presenceGainDb: 3.4,
    highShelfGainDb: 2.2,
    roomMix: 0.13,
    compressionThresholdDb: -16,
  },
};

export function resolveDialoguePerformance(
  fighterId: FighterId,
  category: MappedDialogueCategory,
  triggerReason?: string,
): DialoguePerformanceProfile {
  let mode: PerformanceModeId;
  const isPeak =
    category === 'special' ||
    category === 'victory' ||
    category === 'combo' ||
    category === 'comeback' ||
    triggerReason === 'heavy-hit' ||
    triggerReason === 'main-move';

  switch (fighterId) {
    case 'DARSHIL':
      if (category === 'intro' || category === 'signature' || category === 'victory') {
        mode = 'cinematic_intro';
      } else if (
        category === 'special' ||
        category === 'combo' ||
        triggerReason === 'heavy-hit' ||
        triggerReason === 'main-move'
      ) {
        mode = 'explosive_anger';
      } else if (category === 'matchStart' || category === 'reaction' || triggerReason === 'first-hit') {
        mode = 'boss_warning';
      } else {
        mode = 'calm_boss';
      }
      break;
    case 'SMRT':
      mode = isPeak ? 'focused_comeback' : 'nerdy_comedy';
      break;
    case 'DRSHTI':
      mode = isPeak ? 'sharp_combat' : 'sarcastic_roast';
      break;
    case 'GNJN':
      mode = isPeak || category === 'attack' ? 'aggressive_fury' : 'irritated_snap';
      break;
    case 'C-YAN':
      mode = isPeak || category === 'reaction' ? 'hungry_outburst' : 'relaxed_foodie';
      break;
    case 'DU-SANT':
      mode = isPeak ? 'cocky_finish' : 'boastful_flex';
      break;
    case 'CHO-2':
      mode = isPeak ? 'gritty_power' : 'deadpan_humor';
      break;
    case 'MNOJ':
      mode = isPeak ? 'desi_roar' : 'rustic_direct';
      break;
    case 'BALLU MAMA':
      mode =
        category === 'special' || category === 'victory' || category === 'matchStart'
          ? 'anime_theatrical'
          : 'warm_uncle';
      break;
  }

  return {
    character: fighterId,
    ...PROFILES[mode],
  };
}
