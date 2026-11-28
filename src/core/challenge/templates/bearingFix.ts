import { angleDiff, formatBearing, normalizeDeg } from '../../angle';
import { rhumbBearing, rhumbDestination, rhumbDistanceNm } from '../../geo';
import { keyedInt, keyedNormal, keyedRange } from '../../noise';
import { GULL_HAVEN_FAIRWAY } from '../../scenarios/merrowSound';
import { drawKit } from '../kit';
import { CHALLENGE_FORMAT, type Answer, type Task } from '../types';
import {
  ENGINE_VERSION,
  clock,
  findMark,
  fmtPos,
  fmtVar,
  isOpenWater,
  leastSquaresFix,
  onLand,
  randomPoint,
  type ChallengeTemplate,
} from './common';

/** Spread of a set of bearings: smallest angle between any two lines of position. */
function minCut(bearings: number[]): number {
  let min = 180;
  for (let i = 0; i < bearings.length; i++) {
    for (let j = i + 1; j < bearings.length; j++) {
      const d = Math.abs(angleDiff(bearings[i] ?? 0, bearings[j] ?? 0)) % 180;
      min = Math.min(min, d, 180 - d);
    }
  }
  return min;
}

/** Cross-bearing fix with the hand-bearing compass. */
export const bearingFix: ChallengeTemplate = {
  id: 'bearing-fix',
  needs: ['draw-bearing'],

  generate(ctx, attempt) {
    const { seed, difficulty, region } = ctx;
    const key = (...k: (string | number)[]) => ['fix', attempt, ...k];
    const truth = randomPoint(region, seed, ...key('pos'));
    if (!isOpenWater(region, truth, 1)) return null;

    const visible = region.landmarks.filter(
      (l) => rhumbDistanceNm(truth, l.pos) <= l.visibleRangeNm,
    );
    const count = difficulty >= 3 ? 2 : 3;
    if (visible.length < count) return null;
    // Pick the best-spread combination of `count` marks.
    const combos: (typeof visible)[] = [];
    const build = (startIdx: number, acc: typeof visible) => {
      if (acc.length === count) {
        combos.push(acc);
        return;
      }
      visible.slice(startIdx).forEach((mark, j) => {
        build(startIdx + j + 1, [...acc, mark]);
      });
    };
    build(0, []);
    const scored = combos
      .map((marks) => ({ marks, cut: minCut(marks.map((m) => rhumbBearing(truth, m.pos))) }))
      .sort((a, b) => b.cut - a.cut);
    const best = scored[0];
    if (!best || best.cut < (count === 2 ? 50 : 30)) return null;

    const sigma = 0.6 + 0.4 * difficulty;
    const timeMin = keyedInt(seed, 42, 108, ...key('t')) * 10;
    const time = clock(timeMin);
    const observations = best.marks.map((m) => {
      const trueBrg = rhumbBearing(truth, m.pos);
      const mag =
        Math.round(
          normalizeDeg(trueBrg - region.variationDeg + keyedNormal(seed, sigma, 'brg', m.id)),
        ) % 360;
      return {
        time,
        mark: m.name,
        reading: `${formatBearing(mag)}M`,
        kind: 'magnetic-bearing' as const,
        value: mag,
      };
    });
    const expert = leastSquaresFix(
      observations.map((o) => ({
        mark: findMark(region, o.mark).pos,
        trueBearing: o.value + region.variationDeg,
      })),
    );
    const expertError = rhumbDistanceNm(expert, truth);
    const tolerance = Math.max(0.2, Math.ceil(expertError * 1.5 * 20) / 20);

    const drPos = rhumbDestination(
      truth,
      keyedRange(seed, 0, 360, ...key('dr-brg')),
      keyedRange(seed, 0.8, 2.2, ...key('dr-dist')),
    );
    if (onLand(region, drPos)) return null;

    const first = observations[0];
    if (!first) return null;
    const firstTrue = normalizeDeg(first.value + region.variationDeg);

    const tasks: Task[] = [
      {
        id: 'convert',
        type: 'direction',
        reference: 'T',
        prompt: `${first.mark} bore ${first.reading}. What is that in degrees true?`,
        truth: firstTrue,
        tolerance: 0.5,
        explanation: `${first.reading} ${region.variationDeg < 0 ? '−' : '+'} ${fmtVar(region.variationDeg)} variation = ${formatBearing(firstTrue)}T. The hand-bearing compass has no deviation.`,
      },
      {
        id: 'fix',
        type: 'position',
        prompt: `Plot the bearings and mark your fix at ${time}.`,
        truth,
        truthLabel: `True position ${time}`,
        tolerance,
        explanation:
          `The lines cross at about ${fmtPos(expert)}. The true position was ` +
          `${expertError.toFixed(2)} nm away: hand-bearing compass readings are only good to about ±${sigma.toFixed(0)}°.`,
      },
    ];
    if (difficulty >= 2) {
      const toFairway = rhumbBearing(truth, GULL_HAVEN_FAIRWAY.pos);
      tasks.push({
        id: 'course',
        type: 'direction',
        reference: 'T',
        prompt: `From your fix, what is the true bearing of ${GULL_HAVEN_FAIRWAY.name}?`,
        truth: toFairway,
        tolerance: 2,
        explanation: `From the true position, ${GULL_HAVEN_FAIRWAY.name} bears ${formatBearing(toFairway)}T.`,
      });
    }

    const { kit, missing } = drawKit(
      seed,
      this.needs,
      [0.15, 0.3, 0.45, 0.5][difficulty - 1] ?? 0.3,
    );

    return {
      format: CHALLENGE_FORMAT,
      id: ctx.id,
      date: ctx.date,
      engine: ENGINE_VERSION,
      template: this.id,
      seed,
      difficulty,
      disciplines: ['bearings'],
      title: count === 2 ? 'Two-bearing fix in haze' : 'Three-bearing fix',
      regionId: region.id,
      briefing:
        `At ${time} you take bearings of charted marks with the hand-bearing compass. ` +
        `Variation is ${fmtVar(region.variationDeg)}. Your DR is marked on the chart, but the ` +
        'tide has been stronger than expected, so trust the bearings, not the DR.',
      clues: [],
      maxTries: 1,
      knownPositions: [{ label: `DR ${time}`, pos: drPos, kind: 'dr' }],
      log: [],
      observations,
      deviationCard: [],
      kit,
      missing,
      conditions: count === 2 ? ['🌫️ haze'] : [],
      tasks,
      solution: [
        ...observations.map(
          (o) =>
            `${o.mark}: ${o.reading} → ${formatBearing(o.value + region.variationDeg)}T. Draw the line from the mark on the reciprocal, ${formatBearing(o.value + region.variationDeg + 180)}T.`,
        ),
        count === 3
          ? 'The three lines form a small triangle (cocked hat). Put the fix in its middle.'
          : 'Two lines give a fix where they cross. Without a third line there is no check on errors.',
        `Expert fix: ${fmtPos(expert)}.`,
      ],
    };
  },

  solve(challenge, region) {
    const lines = challenge.observations.map((o) => ({
      mark: findMark(region, o.mark).pos,
      trueBearing: o.value + region.variationDeg,
    }));
    const fix = leastSquaresFix(lines);
    const answers: Answer[] = [
      {
        type: 'direction',
        deg: normalizeDeg((challenge.observations[0]?.value ?? 0) + region.variationDeg),
      },
      { type: 'position', pos: fix },
    ];
    if (challenge.tasks.some((t) => t.id === 'course')) {
      answers.push({ type: 'direction', deg: rhumbBearing(fix, GULL_HAVEN_FAIRWAY.pos) });
    }
    return answers;
  },
};
