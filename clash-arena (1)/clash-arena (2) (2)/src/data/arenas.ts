import type { ArenaConfig, ArenaId } from '../types.ts';

export const ARENAS: ArenaConfig[] = [
  {
    id: 'DCI_COACHING',
    name: 'DCI COACHING — OUTSIDE FIGHT',
    subtitle: 'Campus Gate Daylight Showdown',
    description:
      'Sunlit asphalt street right outside the iconic multi-story DCI Coaching Institute gate, flanked by shade trees, notice boards, and parked student benches.',
    skyTop: '#3b82f6',
    skyBottom: '#dbeafe',
    fogColor: 0xcbdff6,
    fogNear: 24,
    fogFar: 68,
    ambientColor: 0xfff5e4,
    accentHex: '#38bdf8',
    musicStyle: 'coaching',
    geniePrompt:
      'First-person walking POV moving smoothly forward along a vibrant sunlit Indian city street directly outside a large multi-story coaching institute building with an open iron entrance gate, tiled footpath, leafy neem trees, street lamps, and painted campus signage under bright afternoon daylight. Realistic footsteps on asphalt, distant street breeze and rustling leaves, crisp natural daylight, continuous handheld POV with no camera cuts.',
  },
  {
    id: 'CAFE_SHOWDOWN',
    name: 'CAFE SHOWDOWN',
    subtitle: 'Artisan Coffeehouse Interior',
    description:
      'Warm contemporary cafe interior with an espresso bar, gleaming coffee machine, menu boards, hanging Edison lights, tall sunlit windows, and wooden cafe seating.',
    skyTop: '#291c14',
    skyBottom: '#6b4423',
    fogColor: 0x2c1e16,
    fogNear: 18,
    fogFar: 46,
    ambientColor: 0xffd7a3,
    accentHex: '#f59e0b',
    musicStyle: 'cafe',
    geniePrompt:
      'First-person walking POV gliding forward across the polished wooden floor of a cozy modern Indian artisan cafe interior with warm hanging Edison pendant bulbs, an espresso counter with a gleaming steel coffee machine, chalk menu boards, wooden tables and chairs, potted indoor monstera plants, and large sunny street-facing windows. Subtle footsteps on wood floor, espresso steam hiss and soft porcelain clinks, warm golden lighting, continuous POV with no cuts.',
  },
  {
    id: 'SHIV_LEHARI',
    name: 'SHIV LEHARI STREET FIGHT',
    subtitle: 'Vibrant Evening Food-Street Market',
    description:
      'Bustling Indian food street lined with colorful chaat and chai stalls, glowing cafe signboards, warm fairy-light garlands, and lively evening bazaar energy.',
    skyTop: '#1e1b4b',
    skyBottom: '#c2410c',
    fogColor: 0x2a1d3d,
    fogNear: 22,
    fogFar: 62,
    ambientColor: 0xffb36b,
    accentHex: '#fb7185',
    musicStyle: 'street',
    geniePrompt:
      'First-person walking POV moving forward down a bustling Indian evening food street lined with glowing street-food chaat counters, small cafes, colorful painted shop signs, warm string fairy lights overhead, plastic seating along the footpath, and brick shopfronts under a deep twilight sky. Crisp footsteps on paved road, sizzling street food pans and warm evening street ambience, continuous POV with no cuts.',
  },
  {
    id: 'BALCHANDPARA',
    name: 'BALCHANDPARA — MOHALLA GROUND',
    subtitle: 'Neighbourhood Courtyard & Lanes',
    description:
      'Authentic Indian residential mohalla open ground framed by terraced houses, iron balconies, overhead electric wires, street lights, narrow lanes, and the highlighted "ढाई दिन का झोपड़ा" landmark wall.',
    skyTop: '#0284c7',
    skyBottom: '#fed7aa',
    fogColor: 0xe6c8a8,
    fogNear: 24,
    fogFar: 66,
    ambientColor: 0xffe4bd,
    accentHex: '#f97316',
    musicStyle: 'mohalla',
    geniePrompt:
      'First-person walking POV moving forward across an open Indian residential mohalla courtyard ground surrounded by colorful plaster terraced houses, narrow lanes, iron-grilled balconies, rooftop parapets, concrete electric poles with overhead wires, potted doorway plants, and warm golden late-afternoon sunlight. Crisp footsteps on packed earth and stone, gentle breeze and distant neighbourhood bird calls, continuous POV with no cuts.',
  },
  {
    id: 'ROYAL_COLOSSEUM',
    name: 'ROYAL COLOSSEUM — MAHARAJA AKHADA',
    subtitle: 'Ancient Sandstone Amphitheater & Tiered Stands',
    description:
      'Grand Raja-Maharaja era sandstone amphitheater inspired by ancient colosseums and vintage sports grounds, featuring carved arches, royal silk banners, blazing mashal torches, and 360-degree packed cheering crowds.',
    skyTop: '#1e3a8a',
    skyBottom: '#fb923c',
    fogColor: 0xd99b66,
    fogNear: 28,
    fogFar: 82,
    ambientColor: 0xffe0b5,
    accentHex: '#eab308',
    musicStyle: 'royal',
    geniePrompt:
      'First-person walking POV moving forward into a monumental ancient Indian Raja-Maharaja sandstone colosseum amphitheater under dramatic golden-hour sunlight, surrounded by tiered stone spectator stands, carved Rajputana arches, fluttering saffron royal banners, blazing brass mashal torches, cracked sandstone arena floor markings, and roaring stadium crowds. Deep sandstone echo acoustics, cheering crowd roar, golden atmospheric dust motes, continuous POV with no cuts.',
  },
];

export const ARENA_MAP: Record<ArenaId, ArenaConfig> = ARENAS.reduce(
  (acc, arena) => {
    acc[arena.id] = arena;
    return acc;
  },
  {} as Record<ArenaId, ArenaConfig>,
);
