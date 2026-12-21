import { MatchSettings, PlayerRecords } from '../types/game';

const SETTINGS_KEY = 'om2d_match_settings_v1';
const RECORDS_KEY = 'om2d_player_records_v1';

function detectDefaultControlMode(): 'pc' | 'mobile' {
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    if (window.matchMedia('(pointer: coarse)').matches && window.innerWidth < 1024) {
      return 'mobile';
    }
  }
  return 'pc';
}

export const DEFAULT_SETTINGS: MatchSettings = {
  mapId: 'green_hill',
  difficulty: 'normal',
  durationMinutes: 5,
  quality: 'high',
  controlMode: detectDefaultControlMode(),
};

export const DEFAULT_RECORDS: PlayerRecords = {
  matchesPlayed: 0,
  wins: 0,
  losses: 0,
  totalEscapes: 0,
  totalEliminations: 0,
  totalStuns: 0,
  bestTimeSurvived: 0,
};

export function loadMatchSettings(): MatchSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<MatchSettings>;
    return {
      mapId:
        parsed.mapId === 'alliance_base' ||
        parsed.mapId === 'ruined_city' ||
        parsed.mapId === 'base_skidibi'
          ? parsed.mapId
          : 'green_hill',
      difficulty:
        parsed.difficulty === 'easy' || parsed.difficulty === 'hard'
          ? parsed.difficulty
          : 'normal',
      durationMinutes:
        parsed.durationMinutes === 3 || parsed.durationMinutes === 7
          ? parsed.durationMinutes
          : 5,
      quality: parsed.quality === 'low' ? 'low' : 'high',
      controlMode:
        parsed.controlMode === 'mobile' || parsed.controlMode === 'pc'
          ? parsed.controlMode
          : detectDefaultControlMode(),
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveMatchSettings(settings: MatchSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadPlayerRecords(): PlayerRecords {
  try {
    const raw = localStorage.getItem(RECORDS_KEY);
    if (!raw) return { ...DEFAULT_RECORDS };
    const parsed = JSON.parse(raw) as Partial<PlayerRecords>;
    return {
      matchesPlayed: Number(parsed.matchesPlayed) || 0,
      wins: Number(parsed.wins) || 0,
      losses: Number(parsed.losses) || 0,
      totalEscapes: Number(parsed.totalEscapes) || 0,
      totalEliminations: Number(parsed.totalEliminations) || 0,
      totalStuns: Number(parsed.totalStuns) || 0,
      bestTimeSurvived: Number(parsed.bestTimeSurvived) || 0,
    };
  } catch {
    return { ...DEFAULT_RECORDS };
  }
}

export function recordMatchOutcome(update: {
  won: boolean;
  escapedCount: number;
  eliminatedCount: number;
  stunsLanded: number;
  timeSurvived: number;
}): PlayerRecords {
  const prev = loadPlayerRecords();
  const next: PlayerRecords = {
    matchesPlayed: prev.matchesPlayed + 1,
    wins: prev.wins + (update.won ? 1 : 0),
    losses: prev.losses + (update.won ? 0 : 1),
    totalEscapes: prev.totalEscapes + update.escapedCount,
    totalEliminations: prev.totalEliminations + update.eliminatedCount,
    totalStuns: prev.totalStuns + update.stunsLanded,
    bestTimeSurvived: Math.max(prev.bestTimeSurvived, Math.round(update.timeSurvived)),
  };
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}
