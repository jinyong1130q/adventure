import { GAMES } from '../games/registry';
import type { LearnKey } from '../games/types';
import { createGameStats, type Difficulty, type SaveData } from '../storage/schema';
import { daysBetween, todayKey } from '../utils/date';

export interface SessionResult {
  gameId: string;
  difficulty: Difficulty;
  score: number;
  correct: number; // 첫 시도에 맞힌 문제 수
  total: number;
  starsFromAnswers: number;
  learned: LearnKey[];
  daily?: boolean;
  dailyIds?: string[];
  maxCombo: number;
}

export interface SessionOutcome {
  rating: number; // 1~3
  bonusStars: number; // 스테이지 완료 보너스
  streakBonus: number; // 연속 학습 보너스
  dailyBonus: number; // 오늘의 도전 보상
  totalStars: number;
  newBest: boolean;
  newBadges: string[];
  streakDays: number;
  recommended?: Difficulty;
  previousRecommended?: Difficulty;
}

export const BADGES: Record<string, { name: string; icon: string; desc: string }> = {
  'first-game': { name: '첫 모험', icon: '🚩', desc: '처음으로 게임을 끝냈어요' },
  perfect: { name: '모두 맞혔어요', icon: '💯', desc: '한 게임에서 모든 문제를 첫 번에 맞혔어요' },
  'stars-50': { name: '별 50개', icon: '🌟', desc: '별을 50개 모았어요' },
  'stars-200': { name: '별 200개', icon: '🌠', desc: '별을 200개 모았어요' },
  'words-50': { name: '낱말 50개', icon: '📗', desc: '낱말과 글자 50개를 익혔어요' },
  'words-150': { name: '낱말 150개', icon: '📚', desc: '낱말과 글자 150개를 익혔어요' },
  'daily-3': { name: '도전 3번', icon: '🗓️', desc: '오늘의 도전을 3번 끝냈어요' },
  'daily-7': { name: '도전 7번', icon: '🏆', desc: '오늘의 도전을 7번 끝냈어요' },
  'streak-3': { name: '3일 연속', icon: '🔥', desc: '3일 연속으로 공부했어요' },
  explorer: { name: '꼬마 탐험가', icon: '🧭', desc: '모든 게임을 한 번씩 해 봤어요' },
};

const ORDER: Difficulty[] = ['easy', 'normal', 'hard'];

export function ratingFor(correct: number, total: number): number {
  const acc = total ? correct / total : 0;
  if (acc >= 0.9) return 3;
  if (acc >= 0.6) return 2;
  return 1;
}

function nextRecommendation(current: Difficulty, played: Difficulty, recent: number[]): Difficulty {
  const idx = ORDER.indexOf(current);
  const last = recent[recent.length - 1] ?? 0;
  const prev = recent[recent.length - 2];
  if (played === current && last >= 0.85 && prev !== undefined && prev >= 0.85 && idx < 2) return ORDER[idx + 1];
  if (last < 0.5 && idx > 0) return ORDER[idx - 1];
  return current;
}

export function applySession(save: SaveData, r: SessionResult, now = Date.now()): { save: SaveData; outcome: SessionOutcome } {
  const today = todayKey(new Date(now));
  const d: SaveData = structuredClone(save);
  const acc = r.total ? r.correct / r.total : 0;
  const rating = ratingFor(r.correct, r.total);
  const bonusStars = rating; // 스테이지 완료 보너스: 별점만큼

  // 연속 학습
  let streakBonus = 0;
  if (d.streak.last !== today) {
    const gap = d.streak.last ? daysBetween(d.streak.last, today) : 99;
    d.streak.count = gap === 1 ? d.streak.count + 1 : 1;
    d.streak.last = today;
    if (d.streak.count >= 2) streakBonus = Math.min(d.streak.count, 7);
  }

  // 오늘의 도전
  let dailyBonus = 0;
  if (r.daily && d.daily.lastDone !== today) {
    dailyBonus = 10;
    d.daily.lastDone = today;
    d.daily.doneCount += 1;
    d.daily.history = [...d.daily.history.filter((h) => h.date !== today), { date: today, ids: r.dailyIds ?? [] }].slice(-30);
  }

  // 게임 기록
  let newBest = false;
  let recommended: Difficulty | undefined;
  let previousRecommended: Difficulty | undefined;
  if (!r.daily) {
    const g = d.games[r.gameId] ?? createGameStats();
    g.plays += 1;
    g.correct += r.correct;
    g.total += r.total;
    if (r.score > g.best) {
      newBest = g.plays > 1 || r.score > 0;
      g.best = r.score;
    }
    g.bestRating = Math.max(g.bestRating, rating);
    g.recentAcc = [...g.recentAcc, acc].slice(-5);
    g.lastDifficulty = r.difficulty;
    previousRecommended = g.recommended;
    g.recommended = nextRecommendation(g.recommended, r.difficulty, g.recentAcc);
    recommended = g.recommended;
    d.games[r.gameId] = g;
  }

  // 학습한 낱말
  for (const l of r.learned) {
    const list = l.lang === 'ko' ? d.learned.ko : d.learned.en;
    if (!list.includes(l.key)) list.push(l.key);
  }

  const totalStars = r.starsFromAnswers + bonusStars + streakBonus + dailyBonus;
  d.stars += totalStars;
  d.totalStarsEarned += totalStars;

  d.log = [
    ...d.log,
    { at: now, gameId: r.daily ? 'daily' : r.gameId, difficulty: r.difficulty, score: r.score, correct: r.correct, total: r.total, stars: totalStars },
  ].slice(-60);

  // 배지
  const before = new Set(d.badges);
  const earn = (id: string, cond: boolean) => {
    if (cond && !before.has(id)) d.badges.push(id);
  };
  earn('first-game', true);
  earn('perfect', r.total > 0 && r.correct === r.total);
  earn('stars-50', d.totalStarsEarned >= 50);
  earn('stars-200', d.totalStarsEarned >= 200);
  const learnedCount = d.learned.ko.length + d.learned.en.length;
  earn('words-50', learnedCount >= 50);
  earn('words-150', learnedCount >= 150);
  earn('daily-3', d.daily.doneCount >= 3);
  earn('daily-7', d.daily.doneCount >= 7);
  earn('streak-3', d.streak.count >= 3);
  earn('explorer', GAMES.every((g) => (d.games[g.id]?.plays ?? 0) > 0));
  const newBadges = d.badges.filter((b) => !before.has(b));

  return {
    save: d,
    outcome: { rating, bonusStars, streakBonus, dailyBonus, totalStars, newBest, newBadges, streakDays: d.streak.count, recommended, previousRecommended },
  };
}

/** 이 게임을 시작할 때 쓸 난이도 (보호자 설정 반영) */
export function resolveDifficulty(save: SaveData, gameId: string): Difficulty {
  const mode = save.settings.difficultyMode;
  if (mode !== 'auto') return mode;
  return save.games[gameId]?.recommended ?? 'easy';
}

export function landProgress(save: SaveData, land: 'korean' | 'english'): { played: number; total: number; accuracy: number } {
  const games = GAMES.filter((g) => g.land === land);
  let correct = 0;
  let total = 0;
  let played = 0;
  for (const g of games) {
    const s = save.games[g.id];
    if (s && s.plays > 0) played++;
    correct += s?.correct ?? 0;
    total += s?.total ?? 0;
  }
  return { played, total: games.length, accuracy: total ? correct / total : 0 };
}
