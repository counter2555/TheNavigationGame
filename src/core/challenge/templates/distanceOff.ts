import { formatBearing, normalizeDeg, toRad } from '../../angle';
import { rhumbDestination, rhumbDistanceNm } from '../../geo';
import { keyedInt, keyedPick, keyedRange } from '../../noise';
import { drawKit } from '../kit';
import { CHALLENGE_FORMAT, type Answer, type Task } from '../types';
import {
  ENGINE_VERSION,
  clock,
  compassToTrue,
  deviationCardRows,
  deviationFromCard,
  findMark,
  fmtPos,
  fmtVar,
  randomDeviation,
  segmentClear,
  type ChallengeTemplate,
} from './common';

/**
 * Doubling the angle on the bow: when the bow angle of a mark doubles, the distance off equals
 * the distance run in between. 45° → 90° is the special case "four-point bearing".
 */
export const distanceOff: ChallengeTemplate = {
  id: 'distance-off',
  needs: ['draw-bearing', 'measure-distance'],

  generate(ctx, attempt) {
    const { seed, difficulty, region } = ctx;
    const key = (...k: (string | number)[]) => ['off', attempt, ...k];
    const mark = keyedPick(seed, region.landmarks, ...key('mark'));
    const side = keyedPick(seed, ['port', 'starboard'] as const, ...key('side'));
    const alpha = difficulty >= 3 ? 30 : 45;
    const beta = alpha * 2;

    const deviation = randomDeviation(seed, 1 + difficulty);
    const compass = keyedInt(seed, 0, 359, ...key('c'));
    const trueCourse = compassToTrue(compass, deviation, region.variationDeg);
    const sideSign = side === 'starboard' ? 1 : -1;

    // Run between the two bearings; by the doubling rule this is also the distance off at the second.
    const run = Math.round(keyedRange(seed, 1.2, 3.5, ...key('run')) * 10) / 10;
    // Position at the second bearing: the mark bears trueCourse ± beta at distance `run`.
    const p2 = rhumbDestination(mark.pos, trueCourse + sideSign * beta + 180, run);
    const p1 = rhumbDestination(p2, trueCourse + 180, run);
    if (!segmentClear(region, p1, p2, 0.4)) return null;
    // Sanity: the geometry really doubles the angle.
    const checkDist = rhumbDistanceNm(p1, mark.pos);
    const expectedDist = (run * Math.sin(toRad(beta))) / Math.sin(toRad(beta - alpha));
    if (Math.abs(checkDist - expectedDist) > 0.05) return null;

    const speed = keyedPick(seed, [5, 5.5, 6, 6.5, 7], ...key('v'));
    const t1 = keyedInt(seed, 48, 102, ...key('t')) * 10;
    const t2 = t1 + Math.round((run / speed) * 60);
    const log1 = Math.round(keyedRange(seed, 2, 14, ...key('log')) * 10) / 10;
    const log2 = Math.round((log1 + run) * 10) / 10;
    const time2 = clock(t2);
    const bow = (angle: number) => `${String(angle)}° on the ${side} bow`;

    const tasks: Task[] = [];
    if (difficulty >= 2) {
      tasks.push({
        id: 'true-course',
        type: 'direction',
        reference: 'T',
        prompt: `You were steering ${formatBearing(compass)}C. What true course is that?`,
        truth: trueCourse,
        tolerance: 1,
        explanation: `${formatBearing(compass)}C with deviation from the card and ${fmtVar(region.variationDeg)} variation gives ${formatBearing(trueCourse)}T.`,
      });
    }
    tasks.push(
      {
        id: 'distance',
        type: 'distance',
        prompt: `How far off ${mark.name} were you at ${time2}?`,
        truth: rhumbDistanceNm(p2, mark.pos),
        tolerance: 0.15,
        explanation: `The bow angle doubled from ${String(alpha)}° to ${String(beta)}°, so the distance off equals the distance run: ${log2.toFixed(1)} − ${log1.toFixed(1)} = ${run.toFixed(1)} nm.`,
      },
      {
        id: 'position',
        type: 'position',
        prompt: `Plot your position at ${time2}.`,
        truth: p2,
        truthLabel: `Position ${time2}`,
        tolerance: 0.25,
        explanation: `${mark.name} bore ${formatBearing(trueCourse + sideSign * beta)}T at ${run.toFixed(1)} nm: ${fmtPos(p2)}.`,
      },
    );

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
      disciplines: ['distance-off'],
      title: beta === 90 ? 'Four-point bearing' : 'Doubling the angle on the bow',
      regionId: region.id,
      briefing:
        `You are running along the coast on a steady course and want to know how far off ` +
        `${mark.name} you pass. You note when the mark is ${String(alpha)}° and then ` +
        `${String(beta)}° on the bow, and read the log each time. No current, no leeway. ` +
        `Variation ${fmtVar(region.variationDeg)}.`,
      clues: [],
      maxTries: 1,
      knownPositions: [],
      log: [
        {
          time: clock(t1),
          compassCourse: compass,
          logNm: log1,
          remark: `${mark.name} ${bow(alpha)}.`,
        },
        { time: time2, compassCourse: compass, logNm: log2, remark: `${mark.name} ${bow(beta)}.` },
      ],
      observations: [
        {
          time: clock(t1),
          mark: mark.name,
          reading: bow(alpha),
          kind: 'bow-angle',
          value: alpha,
          side,
        },
        { time: time2, mark: mark.name, reading: bow(beta), kind: 'bow-angle', value: beta, side },
      ],
      deviationCard: deviationCardRows(deviation),
      kit,
      missing,
      conditions: [],
      tasks,
      solution: [
        `True course: ${formatBearing(compass)}C → ${formatBearing(trueCourse)}T.`,
        `Distance run between the bearings: ${log2.toFixed(1)} − ${log1.toFixed(1)} = ${run.toFixed(1)} nm.`,
        `The angle on the bow doubled (${String(alpha)}° → ${String(beta)}°), so the triangle ship–ship–mark is isosceles: distance off = distance run = ${run.toFixed(1)} nm.`,
        `At ${time2} the mark bore ${formatBearing(trueCourse + sideSign * beta)}T. Lay off ${run.toFixed(1)} nm from the mark on the reciprocal ${formatBearing(trueCourse + sideSign * beta + 180)}T.`,
      ],
    };
  },

  solve(challenge, region) {
    const [row1, row2] = challenge.log;
    const obs2 = challenge.observations[1];
    if (
      !row1 ||
      !row2 ||
      row1.compassCourse == null ||
      row1.logNm == null ||
      row2.logNm == null ||
      !obs2
    ) {
      throw new Error('Incomplete puzzle');
    }
    const trueCourse = normalizeDeg(
      row1.compassCourse +
        deviationFromCard(challenge.deviationCard, row1.compassCourse) +
        region.variationDeg,
    );
    const run = row2.logNm - row1.logNm;
    const mark = findMark(region, obs2.mark);
    const sign = obs2.side === 'port' ? -1 : 1;
    const pos = rhumbDestination(mark.pos, trueCourse + sign * obs2.value + 180, run);
    const answers: Answer[] = [];
    if (challenge.tasks.some((t) => t.id === 'true-course'))
      answers.push({ type: 'direction', deg: trueCourse });
    answers.push({ type: 'distance', nm: run }, { type: 'position', pos });
    return answers;
  },
};
