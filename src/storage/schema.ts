import { todayKey } from '../utils/date';

export type AgeMode = 'kinder' | 'elem';
export type Difficulty = 'easy' | 'normal' | 'hard';
export type DifficultyMode = 'auto' | Difficulty;
export type CharacterId = 'tori' | 'lulu' | 'piko' | 'mongi';
export type Slot = 'hat' | 'glasses' | 'bag' | 'outfit' | 'background' | 'expression';

export interface GameStats {
  plays: number;
  best: number;
  bestRating: number;
  correct: number;
  total: number;
  recentAcc: number[]; // 최근 5회 정답률(0~1)
  recommended: Difficulty;
  lastDifficulty: Difficulty;
}

export interface LogEntry {
  at: number;
  gameId: string;
  difficulty: Difficulty;
  score: number;
  correct: number;
  total: number;
  stars: number;
}

export interface Settings {
  sfx: number; // 0~1
  bgm: number;
  voice: number;
  difficultyMode: DifficultyMode;
  kidCanChooseDifficulty: boolean;
  dailyLimitMin: number; // 0 = 제한 없음
}

export interface SaveData {
  version: 1;
  ageMode: AgeMode | null;
  stars: number;
  totalStarsEarned: number;
  character: {
    selected: CharacterId;
    equipped: Partial<Record<Slot, string>>;
  };
  unlocked: string[];
  games: Record<string, GameStats>;
  learned: { ko: string[]; en: string[] };
  playTimeSec: number;
  today: { date: string; playSec: number; extraMin: number };
  streak: { last: string; count: number };
  daily: { lastDone: string; doneCount: number; history: { date: string; ids: string[] }[] };
  log: LogEntry[];
  badges: string[];
  settings: Settings;
}

export const DEFAULT_SETTINGS: Settings = {
  sfx: 0.7,
  bgm: 0.35,
  voice: 1,
  difficultyMode: 'auto',
  kidCanChooseDifficulty: true,
  dailyLimitMin: 0,
};

export function createDefaultSave(): SaveData {
  return {
    version: 1,
    ageMode: null,
    stars: 0,
    totalStarsEarned: 0,
    character: { selected: 'tori', equipped: { background: 'bg-meadow', expression: 'face-smile' } },
    unlocked: ['bg-meadow', 'face-smile', 'face-happy'],
    games: {},
    learned: { ko: [], en: [] },
    playTimeSec: 0,
    today: { date: todayKey(), playSec: 0, extraMin: 0 },
    streak: { last: '', count: 0 },
    daily: { lastDone: '', doneCount: 0, history: [] },
    log: [],
    badges: [],
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function createGameStats(): GameStats {
  return { plays: 0, best: 0, bestRating: 0, correct: 0, total: 0, recentAcc: [], recommended: 'easy', lastDifficulty: 'easy' };
}

/* ---------- 검증 도우미 ---------- */
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown, def: number, min = -Infinity, max = Infinity): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def;
const str = (v: unknown, def: string): string => (typeof v === 'string' ? v : def);
const strArr = (v: unknown, limit = 5000): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, limit) : [];
const oneOf = <T extends string>(v: unknown, list: readonly T[], def: T): T => (list.includes(v as T) ? (v as T) : def);

const DIFFS = ['easy', 'normal', 'hard'] as const;
const CHARS = ['tori', 'lulu', 'piko', 'mongi'] as const;
const SLOTS = ['hat', 'glasses', 'bag', 'outfit', 'background', 'expression'] as const;

/**
 * 어떤 값이 들어와도 올바른 SaveData 를 돌려줍니다.
 * 잘못되었거나 빠진 필드는 기본값으로 채웁니다(손상된 저장 파일 대비).
 */
export function sanitizeSave(raw: unknown): SaveData {
  const d = createDefaultSave();
  if (!isObj(raw)) return d;

  d.ageMode = raw.ageMode === 'kinder' || raw.ageMode === 'elem' ? raw.ageMode : null;
  d.stars = Math.floor(num(raw.stars, 0, 0, 1e7));
  d.totalStarsEarned = Math.floor(num(raw.totalStarsEarned, d.stars, 0, 1e8));

  if (isObj(raw.character)) {
    d.character.selected = oneOf(raw.character.selected, CHARS, 'tori');
    if (isObj(raw.character.equipped)) {
      const eq: Partial<Record<(typeof SLOTS)[number], string>> = {};
      for (const s of SLOTS) {
        const v = raw.character.equipped[s];
        if (typeof v === 'string') eq[s] = v;
      }
      d.character.equipped = { ...d.character.equipped, ...eq };
    }
  }
  d.unlocked = Array.from(new Set([...d.unlocked, ...strArr(raw.unlocked, 500)]));
  // 해금하지 않은 아이템을 장착하고 있으면 해제
  for (const s of SLOTS) {
    const id = d.character.equipped[s];
    if (id && !d.unlocked.includes(id)) delete d.character.equipped[s];
  }

  if (isObj(raw.games)) {
    for (const [id, g] of Object.entries(raw.games)) {
      if (!isObj(g)) continue;
      d.games[id] = {
        plays: Math.floor(num(g.plays, 0, 0)),
        best: Math.floor(num(g.best, 0, 0)),
        bestRating: Math.floor(num(g.bestRating, 0, 0, 3)),
        correct: Math.floor(num(g.correct, 0, 0)),
        total: Math.floor(num(g.total, 0, 0)),
        recentAcc: Array.isArray(g.recentAcc)
          ? g.recentAcc.filter((x): x is number => typeof x === 'number' && x >= 0 && x <= 1).slice(-5)
          : [],
        recommended: oneOf(g.recommended, DIFFS, 'easy'),
        lastDifficulty: oneOf(g.lastDifficulty, DIFFS, 'easy'),
      };
    }
  }
  if (isObj(raw.learned)) {
    d.learned.ko = Array.from(new Set(strArr(raw.learned.ko)));
    d.learned.en = Array.from(new Set(strArr(raw.learned.en)));
  }
  d.playTimeSec = num(raw.playTimeSec, 0, 0);
  if (isObj(raw.today)) {
    d.today = {
      date: str(raw.today.date, todayKey()),
      playSec: num(raw.today.playSec, 0, 0),
      extraMin: num(raw.today.extraMin, 0, 0, 600),
    };
  }
  if (isObj(raw.streak)) d.streak = { last: str(raw.streak.last, ''), count: Math.floor(num(raw.streak.count, 0, 0)) };
  if (isObj(raw.daily)) {
    d.daily.lastDone = str(raw.daily.lastDone, '');
    d.daily.doneCount = Math.floor(num(raw.daily.doneCount, 0, 0));
    d.daily.history = Array.isArray(raw.daily.history)
      ? raw.daily.history
          .filter(isObj)
          .map((h) => ({ date: str(h.date, ''), ids: strArr(h.ids, 50) }))
          .filter((h) => h.date)
          .slice(-30)
      : [];
  }
  if (Array.isArray(raw.log)) {
    d.log = raw.log
      .filter(isObj)
      .map((l) => ({
        at: num(l.at, 0, 0),
        gameId: str(l.gameId, ''),
        difficulty: oneOf(l.difficulty, DIFFS, 'easy'),
        score: num(l.score, 0, 0),
        correct: num(l.correct, 0, 0),
        total: num(l.total, 0, 0),
        stars: num(l.stars, 0, 0),
      }))
      .filter((l) => l.gameId)
      .slice(-60);
  }
  d.badges = Array.from(new Set(strArr(raw.badges, 200)));
  if (isObj(raw.settings)) {
    const s = raw.settings;
    d.settings = {
      sfx: num(s.sfx, DEFAULT_SETTINGS.sfx, 0, 1),
      bgm: num(s.bgm, DEFAULT_SETTINGS.bgm, 0, 1),
      voice: num(s.voice, DEFAULT_SETTINGS.voice, 0, 1),
      difficultyMode: oneOf(s.difficultyMode, ['auto', 'easy', 'normal', 'hard'] as const, 'auto'),
      kidCanChooseDifficulty: typeof s.kidCanChooseDifficulty === 'boolean' ? s.kidCanChooseDifficulty : true,
      dailyLimitMin: Math.floor(num(s.dailyLimitMin, 0, 0, 600)),
    };
  }
  return d;
}

/** 날짜가 바뀌었으면 오늘 플레이 시간을 새로 셉니다. */
export function rollDay(d: SaveData, now = todayKey()): SaveData {
  if (d.today.date === now) return d;
  return { ...d, today: { date: now, playSec: 0, extraMin: 0 } };
}
