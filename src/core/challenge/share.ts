import { parseIsoDate, weekdayOf } from '../daily';
import { KIT_ITEMS } from './kit';
import { RATING_EMOJI, formatError, type TaskResult } from './scoring';
import type { Challenge, Discipline } from './types';

export const DISCIPLINE_LABEL: Record<Discipline, string> = {
  dr: '🧮 DR',
  bearings: '🔭 Bearings',
  'distance-off': '📐 Distance off',
};

export interface ShareInput {
  challenge: Pick<
    Challenge,
    'id' | 'date' | 'difficulty' | 'disciplines' | 'missing' | 'conditions'
  >;
  results: readonly TaskResult[];
  streak: number;
  url: string;
}

/**
 * The spoiler-free result card: plain text with a few emoji, so it works in every messenger.
 * It never contains positions or answers.
 */
export function buildShareText({ challenge, results, streak, url }: ShareInput): string {
  const weekday = weekdayOf(parseIsoDate(challenge.date));
  const anchors = '⚓'.repeat(challenge.difficulty);
  const squares = results.map((r) => RATING_EMOJI[r.rating]).join('');
  const last = results.at(-1);
  const headline = last ? `  ${formatError(last)}` : '';
  const kit =
    challenge.missing.length === 0
      ? '🧰 full kit'
      : `🧰 no ${challenge.missing.map((k) => KIT_ITEMS[k].label.toLowerCase()).join(', no ')}`;
  const lines = [
    `🧭 Daily Fix #${String(challenge.id)} · ${weekday} ${anchors}`,
    challenge.disciplines.map((d) => DISCIPLINE_LABEL[d]).join(' · '),
    `${squares}${headline}`,
    [kit, ...challenge.conditions].join(' · '),
  ];
  if (streak > 1) lines.push(`🔥 ${String(streak)}`);
  lines.push(url);
  return lines.join('\n');
}
