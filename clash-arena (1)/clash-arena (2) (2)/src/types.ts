export type FighterId =
  | 'DARSHIL'
  | 'SMRT'
  | 'DRSHTI'
  | 'GNJN'
  | 'DU-SANT'
  | 'C-YAN'
  | 'CHO-2'
  | 'MNOJ'
  | 'BALLU MAMA';

export type OpponentId = FighterId | 'BEAST_BULL';

export type ArenaId =
  | 'DCI_COACHING'
  | 'CAFE_SHOWDOWN'
  | 'SHIV_LEHARI'
  | 'BALCHANDPARA'
  | 'ROYAL_COLOSSEUM';

export type GameMode = 'PVC' | 'PVP' | 'TOURNAMENT' | 'TRAINING' | 'BEAST_TRIAL';

export type AIDifficulty = 'easy' | 'medium' | 'hard';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type MobileControlMode = 'auto' | 'on' | 'off';

export type ControlScale = 'small' | 'medium' | 'large';

export type TrainingDummyMode = 'stand' | 'block' | 'active';

export type GameScreenState =
  | 'MAIN_MENU'
  | 'CHARACTER_SELECT'
  | 'ARENA_SELECT'
  | 'GAME_MODES'
  | 'TOURNAMENT_BRACKET'
  | 'MATCH_LOADING'
  | 'ACTIVE_MATCH'
  | 'PAUSED'
  | 'ROUND_RESULT'
  | 'MATCH_RESULT'
  | 'HOW_TO_PLAY'
  | 'SETTINGS'
  | 'CREDITS'
  | 'GENIE_WORLD'
  | 'DIALOGUE_DEBUG';

export type FighterAnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'dash'
  | 'jump'
  | 'land'
  | 'crouch'
  | 'block'
  | 'punch'
  | 'kick'
  | 'combo'
  | 'throw'
  | 'mainMove'
  | 'special'
  | 'hit'
  | 'knockback'
  | 'recovery'
  | 'victory'
  | 'defeat';

export type DialogueCategory =
  | 'intro'
  | 'matchStart'
  | 'attack'
  | 'combo'
  | 'reaction'
  | 'special'
  | 'comeback'
  | 'taunt'
  | 'victory'
  | 'defeat';

export interface DialogueLine {
  /** Readable Hinglish subtitle shown on screen */
  text: string;
  /** Visible Devanagari Hindi subtitle shown on screen */
  hindi: string;
  /** Optional phonetic Devanagari override sent ONLY to TTS for smooth natural pronunciation */
  ttsHindi?: string;
  /** Optional contextual tags used by the Smart Combat Dialogue System */
  tags?: string[];
}

export interface FighterDialogueLibrary {
  intro: DialogueLine[];
  matchStart: DialogueLine[];
  attack: DialogueLine[];
  combo: DialogueLine[];
  reaction: DialogueLine[];
  special: DialogueLine[];
  comeback: DialogueLine[];
  taunt: DialogueLine[];
  victory: DialogueLine[];
  defeat: DialogueLine[];
}

export interface MainMoveConfig {
  id:
    | 'boss_uppercut'
    | 'flash_double_jab'
    | 'crescent_axe_kick'
    | 'counter_palm_thrust'
    | 'dropbeat_low_sweep'
    | 'kachori_belly_bash'
    | 'jugaad_flying_knee'
    | 'gurjar_lariat'
    | 'mama_surprise_palm';
  name: string;
  subtitle: string;
  damage: number;
  cooldown: number;
  reachMultiplier: number;
  knockbackX: number;
  knockbackY: number;
  vfxColor: number;
  limb: 'rightFist' | 'leftFist' | 'rightFoot' | 'combo_dual';
}

export interface MegaMoveConfig {
  id:
    | 'darshil_destruction'
    | 'smrt_overdrive_barrage'
    | 'drshti_hurricane_storm'
    | 'gnjn_shadow_eclipse'
    | 'dusant_desi_detonator'
    | 'cyan_kachori_superblast'
    | 'cho2_tornado_chakkar'
    | 'mnoj_bhoochal_breaker'
    | 'ballu_mama_plot_twist';
  name: string;
  subtitle: string;
  vfxColor: number;
  sfxStyle:
    | 'meteor'
    | 'barrage'
    | 'hurricane'
    | 'eclipse'
    | 'detonator'
    | 'kachori_blast'
    | 'tornado'
    | 'quake'
    | 'plot_twist';
  limb: 'special_fist' | 'special_kick';
}

export interface FighterAppearance {
  heightScale: number;
  shoulderScale: number;
  torsoWidth: number;
  waistWidth: number;
  hipWidth: number;
  limbThickness: number;
  skinTone: number;
  hairColor: number;
  hairStyle:
    | 'spiky'
    | 'windswept'
    | 'ponytail'
    | 'bob'
    | 'snapback'
    | 'quiff'
    | 'twinbuns'
    | 'bandana'
    | 'short_beard'
    | 'pompadour_crest'
    | 'wavy_pompadour';
  primaryColor: number;
  secondaryColor: number;
  accentColor: number;
  pantsColor: number;
  shoeColor: number;
  accessory:
    | 'gold_chain'
    | 'glasses'
    | 'wrist_wraps'
    | 'shoulder_guards'
    | 'headphones'
    | 'cyber_visor'
    | 'headband'
    | 'aviators'
    | 'arcade_scarf'
    | 'wristwatch';
  vfxColor: number;
}

export interface FighterVoiceProfile {
  gender: 'male' | 'female';
  /** Exactly TWO consistent primary voices: 'Puck' (Indian Hindi Male) and 'Kore' (Indian Hindi Female) */
  geminiVoice: 'Puck' | 'Kore';
  speechStyle: string;
  pitch: number;
  rate: number;
}

export interface FighterConfig {
  id: FighterId;
  name: FighterId;
  displayName: string;
  title: string;
  gender: 'male' | 'female';
  role: string;
  style: string;
  personality: string;
  hindiIntro: string;
  /** Character-specific Main Move (cooldown-based signature technique) */
  mainMove: MainMoveConfig;
  /** Character-specific Mega Move (100% meter ultimate) */
  megaMove: MegaMoveConfig;
  /** Alias matching megaMove.name for backwards compatibility */
  specialName: string;
  /** Percentage of opponent's maximum health (0.60 for DARSHIL, 0.40 for all others) */
  specialDamageRatio: number;
  maxHealth: number;
  moveSpeed: number;
  jumpForce: number;
  punchDamage: number;
  kickDamage: number;
  comboDamage: number;
  attackSpeed: number;
  reach: number;
  accentHex: string;
  signatureDialogue: DialogueLine;
  appearance: FighterAppearance;
  voice: FighterVoiceProfile;
  dialogues: FighterDialogueLibrary;
}

export interface ArenaConfig {
  id: ArenaId;
  name: string;
  subtitle: string;
  description: string;
  skyTop: string;
  skyBottom: string;
  fogColor: number;
  fogNear: number;
  fogFar: number;
  ambientColor: number;
  accentHex: string;
  musicStyle: 'coaching' | 'cafe' | 'street' | 'mohalla' | 'royal';
  geniePrompt: string;
}

export interface KeyBindings {
  p1Left: string;
  p1Right: string;
  p1Jump: string;
  p1Crouch: string;
  p1Punch: string;
  p1Kick: string;
  p1Block: string;
  p1MainMove: string;
  p1Special: string;
  p2Left: string;
  p2Right: string;
  p2Jump: string;
  p2Crouch: string;
  p2Punch: string;
  p2Kick: string;
  p2Block: string;
  p2MainMove: string;
  p2Special: string;
}

export interface GameSettings {
  musicVolume: number;
  sfxVolume: number;
  dialogueVolume: number;
  subtitlesEnabled: boolean;
  graphicsQuality: GraphicsQuality;
  aiDifficulty: AIDifficulty;
  mobileControls: MobileControlMode;
  controlScale: ControlScale;
  hapticsEnabled: boolean;
  developerMode: boolean;
  keyBindings: KeyBindings;
}

export interface PlayerInputState {
  left: boolean;
  right: boolean;
  jump: boolean;
  crouch: boolean;
  block: boolean;
  punchPressed: boolean;
  kickPressed: boolean;
  mainMovePressed: boolean;
  specialPressed: boolean;
  jumpPressed: boolean;
}

export interface TournamentMatchNode {
  id: string;
  round: 1 | 2 | 3; // 1 = QF, 2 = SF, 3 = Final
  fighterA: FighterId | null;
  fighterB: FighterId | null;
  winner: FighterId | null;
  isPlayerMatch: boolean;
}

export interface ActiveSubtitle {
  speaker: OpponentId;
  dialogueId?: string;
  assetUrl?: string;
  gender?: 'male' | 'female';
  triggerReason?: string;
  text: string;
  hindi: string;
  accentHex: string;
  voiceSource: 'pregenerated-mp3' | 'text-cue';
  voiceName: string;
  isPreview: boolean;
  expiresAt: number;
}

export interface DamagePopupEvent {
  id: number;
  slot: 1 | 2;
  damage: number;
  blocked: boolean;
  isSpecial: boolean;
  isMainMove?: boolean;
  isCombo: boolean;
  label: string;
}

export interface MatchSnapshot {
  p1Id: FighterId;
  p2Id: OpponentId;
  p1Health: number;
  p1MaxHealth: number;
  p2Health: number;
  p2MaxHealth: number;
  p1Special: number;
  p2Special: number;
  p1MainReadyPct: number;
  p2MainReadyPct: number;
  p1Combo: number;
  p2Combo: number;
  p1Rounds: number;
  p2Rounds: number;
  roundNumber: number;
  timer: number;
  mode: GameMode;
  arenaId: ArenaId;
  trainingDummyMode: TrainingDummyMode;
  lastHitDamage: number;
  lastComboDamage: number;
  maxCombo: number;
  roundBannerText: string;
  specialBannerText: string;
  specialBannerColor: string;
  winnerSlot: 1 | 2 | 0;
  matchWinnerSlot: 1 | 2 | 0;
}
