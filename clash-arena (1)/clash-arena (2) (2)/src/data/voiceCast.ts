import type { FighterId } from '../types.ts';

export type NeuralHindiVoiceId = 'hi-IN-MadhurNeural' | 'hi-IN-SwaraNeural';

export interface CharacterVoiceAssignment {
  fighterId: FighterId;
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
    slug: 'darshil',
    gender: 'male',
    neuralVoice: 'hi-IN-MadhurNeural',
    voiceDisplayName: 'Indian Hindi Male (Madhur)',
    pitch: '-4%',
    rate: '+0%',
    personalityTone: 'Confident, commanding, larger-than-life arena boss',
  },
  SMRT: {
    fighterId: 'SMRT',
    slug: 'smrt',
    gender: 'male',
    neuralVoice: 'hi-IN-MadhurNeural',
    voiceDisplayName: 'Indian Hindi Male (Madhur)',
    pitch: '+2%',
    rate: '+5%',
    personalityTone: 'Razor-fast, witty, sarcastic topper energy',
  },
  DRSHTI: {
    fighterId: 'DRSHTI',
    slug: 'drshti',
    gender: 'female',
    neuralVoice: 'hi-IN-SwaraNeural',
    voiceDisplayName: 'Indian Hindi Female (Swara)',
    pitch: '+3%',
    rate: '+4%',
    personalityTone: 'Fierce, fiery, fearless striker',
  },
  GNJN: {
    fighterId: 'GNJN',
    slug: 'gnjn',
    gender: 'female',
    neuralVoice: 'hi-IN-SwaraNeural',
    voiceDisplayName: 'Indian Hindi Female (Swara)',
    pitch: '-2%',
    rate: '-2%',
    personalityTone: 'Cool-headed, deadpan strategic mastermind',
  },
  'DU-SANT': {
    fighterId: 'DU-SANT',
    slug: 'du-sant',
    gender: 'male',
    neuralVoice: 'hi-IN-MadhurNeural',
    voiceDisplayName: 'Indian Hindi Male (Madhur)',
    pitch: '+0%',
    rate: '+2%',
    personalityTone: 'Laid-back, rhythmic desi freestyle brawler',
  },
  'C-YAN': {
    fighterId: 'C-YAN',
    slug: 'c-yan',
    gender: 'male',
    neuralVoice: 'hi-IN-MadhurNeural',
    voiceDisplayName: 'Indian Hindi Male (Madhur)',
    pitch: '-2%',
    rate: '-3%',
    personalityTone: 'Hearty, jovial food-powered powerhouse',
  },
  'CHO-2': {
    fighterId: 'CHO-2',
    slug: 'cho-2',
    gender: 'male',
    neuralVoice: 'hi-IN-MadhurNeural',
    voiceDisplayName: 'Indian Hindi Male (Madhur)',
    pitch: '+5%',
    rate: '+6%',
    personalityTone: 'Hyper-agile fast-talking prankster',
  },
  MNOJ: {
    fighterId: 'MNOJ',
    slug: 'mnoj',
    gender: 'male',
    neuralVoice: 'hi-IN-MadhurNeural',
    voiceDisplayName: 'Indian Hindi Male (Madhur)',
    pitch: '-7%',
    rate: '-4%',
    personalityTone: 'Deep, grounded heavyweight Gurjar veteran',
  },
  'BALLU MAMA': {
    fighterId: 'BALLU MAMA',
    slug: 'ballu-mama',
    gender: 'male',
    neuralVoice: 'hi-IN-MadhurNeural',
    voiceDisplayName: 'Indian Hindi Male (Madhur)',
    pitch: '-3%',
    rate: '+1%',
    personalityTone: 'Mischievous, theatrical wildcard tactician',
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
