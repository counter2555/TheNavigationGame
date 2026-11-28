import { parseIsoDate, weekdayOf } from '../daily';
import { KIT_ITEMS } from './kit';
import { RATING_EMOJI, formatError, type TaskResult } from './scoring';
import type { Challenge, Discipline } from './types';

export const DISCIPLINE_LABEL: Record<Discipline, string> = {
  dr: '🧮 DR',
  bearings: '🔭 Bearings',
  'distance-off': '📐 Distance off',
  range: '📡 Bearing & distance',
  sun: '☀️ Sun',
  stars: '⭐ Stars',
};

export interface ShareInput {
  challenge: Pick<
    Challenge,
    'id' | 'date' | 'difficulty' | 'disciplines' | 'missing' | 'conditions'
  >;
  results: readonly TaskResult[];
  streak: number;
  /** Number of Draw hints used; shown as 💡 so friends can see who had help. */
  hints?: number;
  url: string;
}

/**
 * The spoiler-free result card: plain text with a few emoji, so it works in every messenger.
 * It never contains positions or answers.
 */
export function buildShareText({ challenge, results, streak, url, hints = 0 }: ShareInput): string {
  const weekday = weekdayOf(parseIsoDate(challenge.date));
  const anchors = '⚓'.repeat(challenge.difficulty);
  const squares = results.map((r) => RATING_EMOJI[r.rating]).join('');
  const last = results.at(-1);
  const headline = last ? `  ${formatError(last)}` : '';
  const lines = [
    `🧭 Daily Fix #${String(challenge.id)} · ${weekday} ${anchors}`,
    challenge.disciplines.map((d) => DISCIPLINE_LABEL[d]).join(' · '),
    `${squares}${headline}${hints > 0 ? ` · 💡${String(hints)}` : ''}`,
  ];
  // Kit restrictions and conditions only appear when there are any.
  const extras = [
    ...(challenge.missing.length > 0
      ? [`🧰 no ${challenge.missing.map((k) => KIT_ITEMS[k].label.toLowerCase()).join(', no ')}`]
      : []),
    ...challenge.conditions,
  ];
  if (extras.length > 0) lines.push(extras.join(' · '));
  if (streak > 1) lines.push(`🔥 ${String(streak)}`);
  lines.push(url);
  return lines.join('\n');
}
