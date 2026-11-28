import type { Rating, TaskResult } from '../core/challenge/scoring';

/**
 * Local persistence for the daily: progress per puzzle, stats and streaks. Everything lives in
 * localStorage and every access is guarded, so the game still works in private windows.
 */

// v2: simple dailies with tries. Older progress (multi-task puzzles) is ignored.
const PREFIX = 'navgame:daily2:';

export interface Progress {
  results: TaskResult[];
  done: boolean;
  /** Clue indices drawn with the Draw hint. */
  hints?: number[];
}

export interface Stats {
  played: number;
  streak: number;
  maxStreak: number;
  lastCompleted: number | null;
  ratings: Record<Rating, number>;
  scores: { n: number; score: number }[];
}

const EMPTY_STATS: Stats = {
  played: 0,
  streak: 0,
  maxStreak: 0,
  lastCompleted: null,
  ratings: { green: 0, yellow: 0, orange: 0, red: 0 },
  scores: [],
};

function read(key: string): unknown {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as unknown) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Storage unavailable (private mode, quota): the game still works for this session.
  }
}

export const loadProgress = (n: number): Progress | null =>
  read(`progress:${String(n)}`) as Progress | null;

export const saveProgress = (n: number, progress: Progress): void => {
  write(`progress:${String(n)}`, progress);
};

/** Stats, with the streak reset if the player missed a day. */
export function loadStats(today: number): Stats {
  const stored = read('stats') as Partial<Stats> | null;
  // Copy nested objects so updates never touch EMPTY_STATS.
  const stats: Stats = {
    ...EMPTY_STATS,
    ...stored,
    ratings: { ...EMPTY_STATS.ratings, ...stored?.ratings },
    scores: [...(stored?.scores ?? [])],
  };
  if (stats.lastCompleted !== null && stats.lastCompleted < today - 1) stats.streak = 0;
  return stats;
}

/** Record today's finished puzzle once. Returns the updated stats. */
export function recordCompletion(n: number, results: readonly TaskResult[], score: number): Stats {
  const stats = loadStats(n);
  if (stats.scores.some((s) => s.n === n)) return stats;
  stats.played += 1;
  stats.streak = stats.lastCompleted === n - 1 ? stats.streak + 1 : 1;
  stats.maxStreak = Math.max(stats.maxStreak, stats.streak);
  stats.lastCompleted = n;
  for (const r of results) stats.ratings[r.rating] += 1;
  stats.scores = [...stats.scores, { n, score }].slice(-365);
  write('stats', stats);
  return stats;
}

export function hasSeenHelp(): boolean {
  return read('help-seen') === true;
}

export function markHelpSeen(): void {
  write('help-seen', true);
}
