import { angleDiff, formatBearing, normalizeDeg } from '../../angle';
import { rhumbBearing, rhumbDestination, rhumbDistanceNm, type LatLon } from '../../geo';
import { keyedInt, keyedNormal, keyedPick, keyedRange } from '../../noise';
import type { Landmark } from '../../scenario';
import { ALL_KIT_ITEMS } from '../kit';
import {
  CHALLENGE_FORMAT,
  type Challenge,
  type Clue,
  type Discipline,
  type HelperLine,
  type KnownPosition,
} from '../types';
import {
  ENGINE_VERSION,
  clock,
  findMark,
  fmtPos,
  isOpenWater,
  leastSquaresFix,
  randomPoint,
  segmentClear,
  type ChallengeTemplate,
  type TemplateContext,
} from './common';

/**
 * Simple dailies: one question ("Where is the ship?"), three tries and everything in degrees
 * true. Players draw the clues themselves; the Draw hint can do it for them at a cost.
 */

export const MAX_TRIES = 3;

export interface SimpleParts {
  template: string;
  title: string;
  disciplines: Discipline[];
  briefing: string;
  time: string;
  clues: Clue[];
  knownPositions: KnownPosition[];
  truth: LatLon;
  tolerance: number;
  explanation: string;
  solution: string[];
}

export function build(ctx: TemplateContext, p: SimpleParts): Challenge {
  return {
    format: CHALLENGE_FORMAT,
    id: ctx.id,
    date: ctx.date,
    engine: ENGINE_VERSION,
    template: p.template,
    seed: ctx.seed,
    difficulty: ctx.difficulty,
    disciplines: p.disciplines,
    title: p.title,
    regionId: ctx.region.id,
    briefing: p.briefing,
    knownPositions: p.knownPositions,
    clues: p.clues,
    maxTries: MAX_TRIES,
    log: [],
    observations: [],
    deviationCard: [],
    kit: [...ALL_KIT_ITEMS],
    missing: [],
    conditions: [],
    tasks: [
      {
        id: 'position',
        type: 'position',
        prompt: `Where is the ship at ${p.time}?`,
        truth: p.truth,
        truthLabel: `Ship ${p.time}`,
        tolerance: p.tolerance,
        explanation: p.explanation,
      },
    ],
    solution: p.solution,
  };
}

/** A line through the mark, long enough to pass the ship. */
export function bearingLine(mark: LatLon, bearingToMark: number, shipDistance: number): HelperLine {
  return { a: mark, b: rhumbDestination(mark, bearingToMark + 180, shipDistance + 1.5) };
}

// --- Dead reckoning -------------------------------------------------------------------------

export const simpleDr: ChallengeTemplate = {
  id: 'simple-dr',
  needs: [],

  generate(ctx, attempt) {
    const { seed, difficulty, region } = ctx;
    const key = (...k: (string | number)[]) => ['sdr', attempt, ...k];
    const start = randomPoint(region, seed, ...key('start'));
    if (!isOpenWater(region, start, 1)) return null;

    const legCount = difficulty + 1;
    let t = keyedInt(seed, 42, 60, ...key('t0')) * 10;
    const startTime = clock(t);
    let pos = start;
    const clues: Clue[] = [];
    for (let i = 0; i < legCount; i++) {
      const course = keyedInt(seed, 0, 71, ...key('c', i)) * 5;
      const distanceNm = keyedInt(seed, 3, 8, ...key('d', i)) / 2;
      const next = rhumbDestination(pos, course, distanceNm);
      if (!segmentClear(region, pos, next, 0.4)) return null;
      clues.push({
        kind: 'leg',
        time: clock(t),
        course,
        distanceNm,
        text: `${clock(t)} Sailed ${formatBearing(course)} for ${distanceNm.toFixed(1)} nm.`,
        lines: [{ a: pos, b: next }],
      });
      t += Math.round((distanceNm / 6) * 60);
      pos = next;
    }
    const time = clock(t);
    return build(ctx, {
      template: this.id,
      title:
        legCount === 2
          ? 'Two legs from a known start'
          : `${String(legCount)} legs from a known start`,
      disciplines: ['dr'],
      briefing: `At ${startTime} you knew exactly where you were. Since then you sailed the legs below. No wind, no current: draw each leg from where the last one ended.`,
      time,
      clues,
      knownPositions: [{ label: `Start ${startTime}`, pos: start, kind: 'fix' }],
      truth: pos,
      tolerance: 0.3,
      explanation:
        'Each leg starts where the previous one ended. The end of the last leg is where the ship is.',
      solution: [
        ...clues.map((c, i) => `Leg ${String(i + 1)}: ${c.text.slice(6)}`),
        `The ship is at ${fmtPos(pos)}.`,
      ],
    });
  },

  solve(challenge) {
    let pos = challenge.knownPositions[0]?.pos;
    if (!pos) throw new Error('No start');
    for (const c of challenge.clues) {
      if (c.kind === 'leg') pos = rhumbDestination(pos, c.course, c.distanceNm);
    }
    return [{ type: 'position', pos }];
  },
};

// --- Cross bearings -------------------------------------------------------------------------

export function minCut(bearings: number[]): number {
  let min = 180;
  bearings.forEach((a, i) => {
    bearings.slice(i + 1).forEach((b) => {
      const d = Math.abs(angleDiff(a, b)) % 180;
      min = Math.min(min, d, 180 - d);
    });
  });
  return min;
}

export function combinations<T>(items: readonly T[], k: number): T[][] {
  if (k === 0) return [[]];
  return items.flatMap((item, i) =>
    combinations(items.slice(i + 1), k - 1).map((rest) => [item, ...rest]),
  );
}

export const simpleBearings: ChallengeTemplate = {
  id: 'simple-bearings',
  needs: [],

  generate(ctx, attempt) {
    const { seed, difficulty, region } = ctx;
    const key = (...k: (string | number)[]) => ['sbr', attempt, ...k];
    const truth = randomPoint(region, seed, ...key('pos'));
    if (!isOpenWater(region, truth, 0.8)) return null;

    const count = difficulty >= 3 ? 2 : 3;
    const visible = region.landmarks.filter(
      (l) => rhumbDistanceNm(truth, l.pos) <= l.visibleRangeNm,
    );
    const best = combinations(visible, count)
      .map((marks) => ({ marks, cut: minCut(marks.map((m) => rhumbBearing(truth, m.pos))) }))
      .sort((a, b) => b.cut - a.cut)[0];
    if (!best || best.cut < (count === 2 ? 50 : 30)) return null;

    const sigma = difficulty >= 2 ? 1.2 : 0.7;
    const time = clock(keyedInt(seed, 48, 102, ...key('t')) * 10);
    const clues: Clue[] = best.marks.map((m: Landmark) => {
      const bearing =
        Math.round(
          normalizeDeg(rhumbBearing(truth, m.pos) + keyedNormal(seed, sigma, 'brg', m.id)),
        ) % 360;
      return {
        kind: 'bearing',
        time,
        mark: m.name,
        bearing,
        text: `${m.name} bears ${formatBearing(bearing)}.`,
        lines: [bearingLine(m.pos, bearing, rhumbDistanceNm(truth, m.pos))],
      };
    });
    const expert = leastSquaresFix(
      clues.flatMap((c) =>
        c.kind === 'bearing'
          ? [{ mark: findMark(region, c.mark).pos, trueBearing: c.bearing }]
          : [],
      ),
    );
    const expertError = rhumbDistanceNm(expert, truth);
    return build(ctx, {
      template: this.id,
      title: count === 2 ? 'Two bearings in haze' : 'Three bearings',
      disciplines: ['bearings'],
      briefing: `At ${time} you look over the compass at the marks you can see. The ship lies somewhere on a line through each mark; where the lines cross, there you are.`,
      time,
      clues,
      knownPositions: [],
      truth,
      tolerance: Math.max(0.25, Math.ceil(expertError * 1.5 * 20) / 20),
      explanation:
        count === 3
          ? 'Three lines never meet exactly: compass bearings are only good to about a degree. The ship is inside or close to the small triangle.'
          : 'Two lines cross at one point, but with no third line there is nothing to check them against.',
      solution: [
        ...clues.map(
          (c) =>
            `${c.text} Draw a line from the mark on the opposite bearing, ${formatBearing((c.kind === 'bearing' ? c.bearing : 0) + 180)}.`,
        ),
        `The lines meet near ${fmtPos(expert)}. The ship was ${expertError.toFixed(2)} nm from there.`,
      ],
    });
  },

  solve(challenge, region) {
    const lines = challenge.clues.flatMap((c) =>
      c.kind === 'bearing' ? [{ mark: findMark(region, c.mark).pos, trueBearing: c.bearing }] : [],
    );
    return [{ type: 'position', pos: leastSquaresFix(lines) }];
  },
};

// --- Bearing and distance (radar) -----------------------------------------------------------

export const simpleRange: ChallengeTemplate = {
  id: 'simple-range',
  needs: [],

  generate(ctx, attempt) {
    const { seed, region } = ctx;
    const key = (...k: (string | number)[]) => ['srg', attempt, ...k];
    const mark = keyedPick(seed, region.landmarks, ...key('mark'));
    const bearing = keyedInt(seed, 0, 359, ...key('brg'));
    const distanceNm = Math.round(keyedRange(seed, 1.5, 5, ...key('dist')) * 10) / 10;
    const truth = rhumbDestination(mark.pos, bearing + 180, distanceNm);
    if (!isOpenWater(region, truth, 0.5)) return null;
    const time = clock(keyedInt(seed, 48, 102, ...key('t')) * 10);
    return build(ctx, {
      template: this.id,
      title: 'Bearing and distance',
      disciplines: ['range'],
      briefing: `At ${time} the radar shows one charted mark. One bearing and one distance are enough for a fix.`,
      time,
      clues: [
        {
          kind: 'range',
          time,
          mark: mark.name,
          bearing,
          distanceNm,
          text: `${mark.name} bears ${formatBearing(bearing)}, ${distanceNm.toFixed(1)} nm away.`,
          lines: [{ a: mark.pos, b: truth }],
        },
      ],
      knownPositions: [],
      truth,
      tolerance: 0.2,
      explanation: `From ${mark.name}, go the opposite way (${formatBearing(bearing + 180)}) for ${distanceNm.toFixed(1)} nm.`,
      solution: [
        `The mark bears ${formatBearing(bearing)} from the ship, so the ship bears ${formatBearing(bearing + 180)} from the mark.`,
        `Draw that line from ${mark.name} and measure ${distanceNm.toFixed(1)} nm along it: ${fmtPos(truth)}.`,
      ],
    });
  },

  solve(challenge, region) {
    const clue = challenge.clues[0];
    if (clue?.kind !== 'range') throw new Error('No range clue');
    const mark = findMark(region, clue.mark);
    return [
      { type: 'position', pos: rhumbDestination(mark.pos, clue.bearing + 180, clue.distanceNm) },
    ];
  },
};
