import { rhumbBearing, type LatLon } from '../geo';
import type { TaskResult } from './scoring';

/**
 * Simple dailies give a few tries at one position (like Tradle): after each miss the player
 * learns how far off and in which direction the ship is.
 */

export function isSolved(results: readonly TaskResult[]): boolean {
  return results.at(-1)?.rating === 'green';
}

export function isFinished(results: readonly TaskResult[], maxTries: number): boolean {
  return isSolved(results) || results.length >= maxTries;
}

/** Points each Draw hint costs. */
export const HINT_COST = 10;

/** Final daily score: tries score minus the cost of the hints used. */
export function dailyScore(results: readonly TaskResult[], hintsUsed: number): number {
  return Math.max(0, triesScore(results) - HINT_COST * hintsUsed);
}

/** Best try's score, minus 10 points for every extra try that was needed. */
export function triesScore(results: readonly TaskResult[]): number {
  if (results.length === 0) return 0;
  const best = Math.max(...results.map((r) => r.score));
  return Math.max(0, best - 10 * (results.length - 1));
}

const ARROWS = ['⬆️', '↗️', '➡️', '↘️', '⬇️', '↙️', '⬅️', '↖️'] as const;
const NAMES = [
  'north',
  'north-east',
  'east',
  'south-east',
  'south',
  'south-west',
  'west',
  'north-west',
] as const;

/** Direction from the player's guess to the ship, as an arrow and a compass word. */
export function directionHint(guess: LatLon, ship: LatLon): { arrow: string; name: string } {
  const i = Math.round(rhumbBearing(guess, ship) / 45) % 8;
  return { arrow: ARROWS[i] ?? '⬆️', name: NAMES[i] ?? 'north' };
}
