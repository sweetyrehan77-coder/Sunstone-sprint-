export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type PowerUpType = 'shield' | 'magnet' | 'speed' | 'double';

export interface ActivePowerUp {
  type: PowerUpType;
  remaining: number;
  duration: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  score: number;
  distance: number;
  coins: number;
  multiplier: number;
  streak: number;
  speed: number;
  bestScore: number;
  bestDistance: number;
  totalCoins: number;
  isNewBest: boolean;
  activePowerUps: ActivePowerUp[];
  deathReason: string;
  milestoneText: string | null;
  muted: boolean;
  sfxVolume: number;
  musicVolume: number;
  webglError: string | null;
  showHint: boolean;
}

export type CharacterId = 'aria' | 'kael' | 'mina' | 'orin';

export type HeadgearStyle = 'fedora' | 'crest' | 'hood' | 'turban';

export interface CharacterPreset {
  id: CharacterId;
  name: string;
  role: string;
  headgear: HeadgearStyle;
  skin: number;
  tunic: number;
  vest: number;
  pants: number;
  boots: number;
  hat: number;
  hatBand: number;
  pack: number;
  bedroll: number;
  defaultAccent: string;
  swatchHex: string;
}

export const CHARACTER_PRESETS: CharacterPreset[] = [
  {
    id: 'aria',
    name: 'Aria',
    role: 'Relic Explorer',
    headgear: 'fedora',
    skin: 0xc99268,
    tunic: 0xd9cbb0,
    vest: 0x5d4029,
    pants: 0x3f4c3d,
    boots: 0x2c1e15,
    hat: 0x6b4728,
    hatBand: 0xe6b450,
    pack: 0x5d4029,
    bedroll: 0x5c7349,
    defaultAccent: '#c94228',
    swatchHex: '#d9cbb0',
  },
  {
    id: 'kael',
    name: 'Kael',
    role: 'Sun Guardian',
    headgear: 'crest',
    skin: 0x8d5b3e,
    tunic: 0x2c4b6e,
    vest: 0xb08444,
    pants: 0x2c303a,
    boots: 0x3d2817,
    hat: 0xc2913e,
    hatBand: 0xf5c84c,
    pack: 0x704926,
    bedroll: 0x213954,
    defaultAccent: '#3b82f6',
    swatchHex: '#3b6ca8',
  },
  {
    id: 'mina',
    name: 'Mina',
    role: 'Jungle Scout',
    headgear: 'hood',
    skin: 0xe0b28e,
    tunic: 0x253833,
    vest: 0x1e2725,
    pants: 0x21282b,
    boots: 0x161b1a,
    hat: 0x1f4739,
    hatBand: 0x38d9a9,
    pack: 0x2c3833,
    bedroll: 0x1e634b,
    defaultAccent: '#10b981',
    swatchHex: '#257058',
  },
  {
    id: 'orin',
    name: 'Orin',
    role: 'Dune Runner',
    headgear: 'turban',
    skin: 0xa86f49,
    tunic: 0xe6d6b5,
    vest: 0x9b5a25,
    pants: 0x7a4e2f,
    boots: 0x3f2414,
    hat: 0xf0e4c8,
    hatBand: 0x14b8a6,
    pack: 0x8c4e1f,
    bedroll: 0xd99b26,
    defaultAccent: '#f59e0b',
    swatchHex: '#e6b850',
  },
];

export const ACCENT_SWATCHES: { name: string; hex: string }[] = [
  { name: 'Crimson', hex: '#c94228' },
  { name: 'Jade', hex: '#10b981' },
  { name: 'Sun Gold', hex: '#f59e0b' },
  { name: 'Cobalt', hex: '#3b82f6' },
  { name: 'Plum', hex: '#a855f7' },
  { name: 'Sand', hex: '#d6c19c' },
];

export const LANE_WIDTH = 2.65;
export const TRACK_WIDTH = 8.9;
export const CHUNK_LENGTH = 24;
export const LANES = [-1, 0, 1] as const;

export const STORAGE_KEY = 'sunstone_sprint_records_v1';

export interface StoredRecords {
  bestScore: number;
  bestDistance: number;
  totalCoins: number;
  characterId: CharacterId;
  accentColor: string;
  muted: boolean;
  sfxVolume: number;
  musicVolume: number;
}

const VALID_IDS = new Set<CharacterId>(['aria', 'kael', 'mina', 'orin']);

function clampUnit(val: unknown, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(0, Math.min(1, val));
}

export function loadRecords(): StoredRecords {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        bestScore: 0,
        bestDistance: 0,
        totalCoins: 0,
        characterId: 'aria',
        accentColor: CHARACTER_PRESETS[0].defaultAccent,
        muted: false,
        sfxVolume: 0.85,
        musicVolume: 0.65,
      };
    }
    const parsed = JSON.parse(raw) as Partial<StoredRecords>;
    const characterId: CharacterId =
      parsed.characterId && VALID_IDS.has(parsed.characterId) ? parsed.characterId : 'aria';
    const preset = CHARACTER_PRESETS.find((c) => c.id === characterId) ?? CHARACTER_PRESETS[0];
    return {
      bestScore: typeof parsed.bestScore === 'number' && Number.isFinite(parsed.bestScore) ? Math.max(0, Math.floor(parsed.bestScore)) : 0,
      bestDistance: typeof parsed.bestDistance === 'number' && Number.isFinite(parsed.bestDistance) ? Math.max(0, Math.floor(parsed.bestDistance)) : 0,
      totalCoins: typeof parsed.totalCoins === 'number' && Number.isFinite(parsed.totalCoins) ? Math.max(0, Math.floor(parsed.totalCoins)) : 0,
      characterId,
      accentColor: typeof parsed.accentColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.accentColor) ? parsed.accentColor : preset.defaultAccent,
      muted: Boolean(parsed.muted),
      sfxVolume: clampUnit(parsed.sfxVolume, 0.85),
      musicVolume: clampUnit(parsed.musicVolume, 0.65),
    };
  } catch {
    return {
      bestScore: 0,
      bestDistance: 0,
      totalCoins: 0,
      characterId: 'aria',
      accentColor: CHARACTER_PRESETS[0].defaultAccent,
      muted: false,
      sfxVolume: 0.85,
      musicVolume: 0.65,
    };
  }
}

export function saveRecords(records: StoredRecords): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota or private browsing restrictions.
  }
}
