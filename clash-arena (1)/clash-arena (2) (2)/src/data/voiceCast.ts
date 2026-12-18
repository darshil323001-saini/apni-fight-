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
    pitch: '-3%',
    rate: '+6%',
    personalityTone:
      'Commanding Indian male boss — natural heavy confidence, crisp conversational authority without slow AI drag',
  },
  SMRT: {
    fighterId: 'SMRT',
    displayName: 'SAMARTH',
    slug: 'smrt',
    gender: 'male',
    neuralVoice: 'hi-IN-MadhurNeural',
    voiceDisplayName: 'Young Energetic Hindi Male (Madhur)',
    pitch: '+3%',
    rate: '+14%',
    personalityTone:
      'Fast, witty Indian college/NEET student — lively conversational humour',
  },
  DRSHTI: {
    fighterId: 'DRSHTI',
    displayName: 'DRISHTI',
    slug: 'drshti',
    gender: 'female',
    neuralVoice: 'hi-IN-SwaraNeural',
    voiceDisplayName: 'Crisp Gen-Z Hindi Female (Swara)',
    pitch: '+4%',
    rate: '+14%',
    personalityTone:
      'Expressive, snappy Gen-Z Indian female with fast sarcastic Hinglish banter',
  },
  GNJN: {
    fighterId: 'GNJN',
    displayName: 'GNJN',
    slug: 'gnjn',
    gender: 'female',
    neuralVoice: 'hi-IN-SwaraNeural',
    voiceDisplayName: 'Forceful Hindi Female (Swara)',
    pitch: '-2%',
    rate: '+11%',
    personalityTone:
      'Strong, confident Indian female fighter — sharp, punchy attitude',
  },
  'DU-SANT': {
    fighterId: 'DU-SANT',
    displayName: 'DU-SANT',
    slug: 'du-sant',
    gender: 'male',
    neuralVoice: 'hi-IN-MadhurNeural',
    voiceDisplayName: 'Stylish Boastful Hindi Male (Madhur)',
    pitch: '+2%',
    rate: '+12%',
    personalityTone:
      'Stylish, cocky rich Indian braggart with fast conversational swagger',
  },
  'C-YAN': {
    fighterId: 'C-YAN',
    displayName: 'CYAN',
    slug: 'c-yan',
    gender: 'male',
    neuralVoice: 'hi-IN-MadhurNeural',
    voiceDisplayName: 'Relaxed Foodie Hindi Male (Madhur)',
    pitch: '-2%',
    rate: '+5%',
    personalityTone:
      'Chilled-out everyday friend who speaks naturally until hungry or disturbed',
  },
  'CHO-2': {
    fighterId: 'CHO-2',
    displayName: 'C-O-2',
    slug: 'cho-2',
    gender: 'male',
    neuralVoice: 'hi-IN-MadhurNeural',
    voiceDisplayName: 'Rough Power Hindi Male (Madhur)',
    pitch: '+1%',
    rate: '+14%',
    personalityTone:
      'Punchy street-smart survivor with fast, fearless comedic punchlines',
  },
  MNOJ: {
    fighterId: 'MNOJ',
    displayName: 'MNOJ',
    slug: 'mnoj',
    gender: 'male',
    neuralVoice: 'hi-IN-MadhurNeural',
    voiceDisplayName: 'Rustic Desi Hindi Male (Madhur)',
    pitch: '-4%',
    rate: '+7%',
    personalityTone:
      'Straight-talking North Indian powerhouse — grounded natural tone',
  },
  'BALLU MAMA': {
    fighterId: 'BALLU MAMA',
    displayName: 'BALLU MAMA',
    slug: 'ballu-mama',
    gender: 'male',
    neuralVoice: 'hi-IN-MadhurNeural',
    voiceDisplayName: 'Theatrical Uncle Hindi Male (Madhur)',
    pitch: '-2%',
    rate: '+9%',
    personalityTone:
      'Lively, warm anime-loving Indian uncle with expressive theatrical energy',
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
