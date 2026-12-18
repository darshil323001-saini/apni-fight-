import type { FighterId } from '../types.ts';

export type NeuralHindiVoiceId = 'hi-IN-MadhurNeural' | 'hi-IN-SwaraNeural';

export interface CharacterVoiceAssignment {
  fighterId: FighterId;
  displayName: string;
  slug: string;
  gender: 'male' | 'female';
  neuralVoice: NeuralHindiVoiceId;
  voiceDisplayName: string;
  pitch: string;
  rate: string;
  personalityTone: string;
}

/**
 * Authoritative fixed character voice cast.
 * Voice gender and neural voice identity are assigned strictly via explicit character metadata,
 * never inferred from fighter names and never substituted by browser speechSynthesis fallbacks.
 */
export const VOICE_CAST: Record<FighterId, CharacterVoiceAssignment> = {
  DARSHIL: {
    fighterId: 'DARSHIL',
    displayName: 'DARSHIL',
    slug: 'darshil',
    gender: 'male',
    neuralVoice: 'hi-IN-MadhurNeural',
    voiceDisplayName: 'Boss Baritone Hindi Male (Madhur)',
    pitch: '-9%',
    rate: '-5%',
    personalityTone:
      'Deep Indian male baritone with heavy chest resonance, slow dramatic pauses, and commanding boss authority',
  },
  SMRT: {
    fighterId: 'SMRT',
    displayName: 'SAMARTH',
    slug: 'smrt',
    gender: 'male',
    neuralVoice: 'hi-IN-MadhurNeural',
    voiceDisplayName: 'Young Energetic Hindi Male (Madhur)',
    pitch: '+4%',
    rate: '+7%',
    personalityTone:
      'Young, quick-witted, slightly nerdy Indian male with energetic NEET/Biology comedic timing',
  },
  DRSHTI: {
    fighterId: 'DRSHTI',
    displayName: 'DRISHTI',
    slug: 'drshti',
    gender: 'female',
    neuralVoice: 'hi-IN-SwaraNeural',
    voiceDisplayName: 'Crisp Gen-Z Hindi Female (Swara)',
    pitch: '+5%',
    rate: '+5%',
    personalityTone:
      'Expressive, crisp young Indian female with sarcastic Gen-Z Hinglish delivery',
  },
  GNJN: {
    fighterId: 'GNJN',
    displayName: 'GNJN',
    slug: 'gnjn',
    gender: 'female',
    neuralVoice: 'hi-IN-SwaraNeural',
    voiceDisplayName: 'Forceful Hindi Female (Swara)',
    pitch: '-5%',
    rate: '+1%',
    personalityTone:
      'Strong medium-low register Indian female, aggressive, confident, and forceful',
  },
  'DU-SANT': {
    fighterId: 'DU-SANT',
    displayName: 'DU-SANT',
    slug: 'du-sant',
    gender: 'male',
    neuralVoice: 'hi-IN-MadhurNeural',
    voiceDisplayName: 'Stylish Boastful Hindi Male (Madhur)',
    pitch: '+3%',
    rate: '+1%',
    personalityTone:
      'Stylish, overconfident, rich boastful Indian male mixing Hindi-English naturally',
  },
  'C-YAN': {
    fighterId: 'C-YAN',
    displayName: 'CYAN',
    slug: 'c-yan',
    gender: 'male',
    neuralVoice: 'hi-IN-MadhurNeural',
    voiceDisplayName: 'Relaxed Foodie Hindi Male (Madhur)',
    pitch: '-3%',
    rate: '-7%',
    personalityTone:
      'Relaxed, slightly lazy conversational Indian male who erupts when hungry or disturbed',
  },
  'CHO-2': {
    fighterId: 'CHO-2',
    displayName: 'C-O-2',
    slug: 'cho-2',
    gender: 'male',
    neuralVoice: 'hi-IN-MadhurNeural',
    voiceDisplayName: 'Rough Power Hindi Male (Madhur)',
    pitch: '-6%',
    rate: '+4%',
    personalityTone:
      'Deep, rough, fearless Indian male projection with humorous accident-survivor punchlines',
  },
  MNOJ: {
    fighterId: 'MNOJ',
    displayName: 'MNOJ',
    slug: 'mnoj',
    gender: 'male',
    neuralVoice: 'hi-IN-MadhurNeural',
    voiceDisplayName: 'Rustic Desi Hindi Male (Madhur)',
    pitch: '-10%',
    rate: '-5%',
    personalityTone:
      'Deep rustic North Indian male with subtle natural desi flavour and straightforward grit',
  },
  'BALLU MAMA': {
    fighterId: 'BALLU MAMA',
    displayName: 'BALLU MAMA',
    slug: 'ballu-mama',
    gender: 'male',
    neuralVoice: 'hi-IN-MadhurNeural',
    voiceDisplayName: 'Theatrical Uncle Hindi Male (Madhur)',
    pitch: '-5%',
    rate: '-1%',
    personalityTone:
      'Mature, warm, slightly husky Indian male with theatrical anime-fan uncle delivery',
  },
};

export function getCharacterVoice(fighterId: FighterId): CharacterVoiceAssignment | null {
  return VOICE_CAST[fighterId] ?? null;
}

export function isVoiceGenderConsistent(assignment: CharacterVoiceAssignment): boolean {
  if (assignment.gender === 'male') {
    return assignment.neuralVoice === 'hi-IN-MadhurNeural';
  }
  return assignment.neuralVoice === 'hi-IN-SwaraNeural';
}
