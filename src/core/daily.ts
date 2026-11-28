/** Calendar date without a time zone. */
export interface CalendarDate {
  y: number;
  /** 1–12 */
  m: number;
  d: number;
}

/** Puzzle #1 belongs to this date. */
export const DAILY_EPOCH: CalendarDate = { y: 2026, m: 11, d: 28 };

const MS_PER_DAY = 86_400_000;

const dayIndex = (c: CalendarDate): number => Math.floor(Date.UTC(c.y, c.m - 1, c.d) / MS_PER_DAY);

/**
 * Puzzle number for a local calendar date (like Wordle): everyone on the same date plays the
 * same puzzle, whatever their time zone.
 */
export function puzzleNumberFor(date: CalendarDate): number {
  return dayIndex(date) - dayIndex(DAILY_EPOCH) + 1;
}

export function dateForPuzzle(n: number): CalendarDate {
  const t = new Date((dayIndex(DAILY_EPOCH) + n - 1) * MS_PER_DAY);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}

export function isoDate(c: CalendarDate): string {
  return `${String(c.y)}-${String(c.m).padStart(2, '0')}-${String(c.d).padStart(2, '0')}`;
}

export function parseIsoDate(iso: string): CalendarDate {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) throw new Error(`Invalid date ${iso}`);
  return { y, m, d };
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export function weekdayOf(c: CalendarDate): Weekday {
  const w = WEEKDAYS[new Date(Date.UTC(c.y, c.m - 1, c.d)).getUTCDay()];
  if (!w) throw new Error('unreachable');
  return w;
}

export function puzzleFileName(n: number): string {
  return `${String(n).padStart(4, '0')}.json`;
}
