import { dateForPuzzle, isoDate, weekdayOf, type Weekday } from '../daily';
import { hashString } from '../noise';
import type { Region } from '../scenario';
import { REGIONS, merrowSoundRegion } from '../scenarios/merrowSound';
import { kitCovers } from './kit';
import { scoreTask } from './scoring';
import { bearingFix } from './templates/bearingFix';
import type { ChallengeTemplate } from './templates/common';
import { distanceOff } from './templates/distanceOff';
import { drLog } from './templates/drLog';
import { simpleLatitude, simpleStars } from './templates/celestial';
import { simpleBearings, simpleDr, simpleRange } from './templates/simple';
import type { Challenge, Difficulty } from './types';

export const TEMPLATES: Record<string, ChallengeTemplate> = {
  [simpleDr.id]: simpleDr,
  [simpleBearings.id]: simpleBearings,
  [simpleRange.id]: simpleRange,
  [simpleLatitude.id]: simpleLatitude,
  [simpleStars.id]: simpleStars,
  // Classic templates with compass conversion and several tasks, kept for a later "pro" mode.
  [drLog.id]: drLog,
  [bearingFix.id]: bearingFix,
  [distanceOff.id]: distanceOff,
};

/** Weekly rhythm: theme and difficulty by weekday (concept.md §4.4). */
export const WEEKLY_SCHEDULE: Record<Weekday, { template: string; difficulty: Difficulty }> = {
  Mon: { template: simpleDr.id, difficulty: 1 },
  Tue: { template: simpleBearings.id, difficulty: 1 },
  Wed: { template: simpleLatitude.id, difficulty: 2 },
  Thu: { template: simpleRange.id, difficulty: 1 },
  Fri: { template: simpleDr.id, difficulty: 2 },
  Sat: { template: simpleStars.id, difficulty: 3 },
  Sun: { template: simpleBearings.id, difficulty: 3 },
};

const MAX_ATTEMPTS = 500;

export function regionFor(challenge: Pick<Challenge, 'regionId'>): Region {
  const region = REGIONS[challenge.regionId];
  if (!region) throw new Error(`Unknown region ${challenge.regionId}`);
  return region;
}

/** Generate the puzzle for day `n`. Deterministic: the same `n` always gives the same puzzle. */
export function generateDaily(n: number): Challenge {
  const date = dateForPuzzle(n);
  const { template: templateId, difficulty } = WEEKLY_SCHEDULE[weekdayOf(date)];
  const template = TEMPLATES[templateId];
  if (!template) throw new Error(`Unknown template ${templateId}`);
  const seed = hashString(`daily|${String(n)}`);
  const ctx = {
    id: n,
    date: isoDate(date),
    seed,
    difficulty,
    region: template.region ?? merrowSoundRegion,
  };
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const challenge = template.generate(ctx, attempt);
    if (challenge && validateChallenge(challenge).length === 0) return challenge;
  }
  throw new Error(`Could not generate a valid puzzle for #${String(n)}`);
}

/**
 * Checks a puzzle before it is published: the kit covers what the template needs, and the
 * reference solver, using only what the player sees, scores expert level on every task.
 */
export function validateChallenge(challenge: Challenge): string[] {
  const problems: string[] = [];
  const template = TEMPLATES[challenge.template];
  if (!template) return [`Unknown template ${challenge.template}`];
  if (challenge.tasks.length === 0) problems.push('No tasks');
  if (!kitCovers(challenge.kit, template.needs)) problems.push('Kit does not cover the needs');
  for (const t of challenge.tasks) {
    if (!(t.tolerance > 0)) problems.push(`Task ${t.id}: tolerance must be positive`);
  }
  let answers;
  try {
    answers = template.solve(challenge, regionFor(challenge));
  } catch (err) {
    return [...problems, `Solver failed: ${err instanceof Error ? err.message : String(err)}`];
  }
  if (answers.length !== challenge.tasks.length) {
    problems.push(
      `Solver gave ${String(answers.length)} answers for ${String(challenge.tasks.length)} tasks`,
    );
    return problems;
  }
  challenge.tasks.forEach((task, i) => {
    const answer = answers[i];
    if (!answer) return;
    const result = scoreTask(task, answer);
    if (result.rating !== 'green') {
      problems.push(
        `Task ${task.id}: reference solver is off by ${result.error.toFixed(2)} (tolerance ${String(task.tolerance)})`,
      );
    }
  });
  return problems;
}
