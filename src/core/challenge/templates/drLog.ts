import { formatBearing, normalizeDeg } from '../../angle';
import { rhumbDestination, type LatLon } from '../../geo';
import { keyedInt, keyedPick } from '../../noise';
import { deviationAt } from '../../scenario';
import { drawKit } from '../kit';
import { CHALLENGE_FORMAT, type Answer, type LogRow } from '../types';
import {
  ENGINE_VERSION,
  clock,
  compassToTrue,
  deviationCardRows,
  deviationFromCard,
  fmtDev,
  fmtPos,
  fmtVar,
  isOpenWater,
  randomDeviation,
  randomPoint,
  segmentClear,
  type ChallengeTemplate,
} from './common';

/** Dead reckoning from a log extract: compass → true, then plot the legs. */
export const drLog: ChallengeTemplate = {
  id: 'dr-log',
  needs: ['draw-bearing', 'measure-distance'],

  generate(ctx, attempt) {
    const { seed, difficulty, region } = ctx;
    const key = (...k: (string | number)[]) => ['dr', attempt, ...k];
    const start = randomPoint(region, seed, ...key('start'));
    if (!isOpenWater(region, start, 1.5)) return null;

    const deviation = randomDeviation(seed, 1 + difficulty);
    const legCount = difficulty + 1;
    const startMin = keyedInt(seed, 36, 60, ...key('t0')) * 10;

    const legs: { compass: number; trueCourse: number; minutes: number; distance: number }[] = [];
    let pos: LatLon = start;
    for (let i = 0; i < legCount; i++) {
      const compass = keyedInt(seed, 0, 359, ...key('c', i));
      const minutes = keyedInt(seed, 3, 6, ...key('m', i)) * 10;
      const speed = keyedPick(seed, [5, 5.5, 6, 6.5, 7], ...key('v', i));
      const distance = Math.round(((speed * minutes) / 60) * 10) / 10;
      const trueCourse = compassToTrue(compass, deviation, region.variationDeg);
      const next = rhumbDestination(pos, trueCourse, distance);
      if (!segmentClear(region, pos, next, 0.5)) return null;
      legs.push({ compass, trueCourse, minutes, distance });
      pos = next;
    }
    const dr = pos;
    const first = legs[0];
    if (!first) return null;

    let t = startMin;
    let logNm = 0;
    const log: LogRow[] = [
      {
        time: clock(t),
        compassCourse: first.compass,
        logNm: 0,
        remark: 'Departure fix. Log set to 0.0.',
      },
    ];
    legs.forEach((leg, i) => {
      t += leg.minutes;
      logNm = Math.round((logNm + leg.distance) * 10) / 10;
      const next = legs[i + 1];
      log.push(
        next
          ? { time: clock(t), compassCourse: next.compass, logNm, remark: 'Altered course.' }
          : { time: clock(t), compassCourse: null, logNm, remark: 'DR wanted.' },
      );
    });
    const endTime = clock(t);

    const { kit, missing } = drawKit(
      seed,
      this.needs,
      [0.15, 0.3, 0.45, 0.5][difficulty - 1] ?? 0.3,
    );
    const card = deviationCardRows(deviation);

    return {
      format: CHALLENGE_FORMAT,
      id: ctx.id,
      date: ctx.date,
      engine: ENGINE_VERSION,
      template: this.id,
      seed,
      difficulty,
      disciplines: ['dr'],
      title: 'Dead reckoning from the log',
      regionId: region.id,
      briefing:
        `You took a departure fix at ${clock(startMin)} and have steered by the steering compass ` +
        `since. Work up your dead-reckoning position from the log extract. Variation is ` +
        `${fmtVar(region.variationDeg)} (see the compass rose); take deviation from the card. ` +
        'Assume no current and no leeway.',
      clues: [],
      maxTries: 1,
      knownPositions: [{ label: `Departure fix ${clock(startMin)}`, pos: start, kind: 'fix' }],
      log,
      observations: [],
      deviationCard: card,
      kit,
      missing,
      conditions: [],
      tasks: [
        {
          id: 'true-course',
          type: 'direction',
          reference: 'T',
          prompt: `Your first leg was steered at ${formatBearing(first.compass)}C. What true course (°T) is that?`,
          truth: first.trueCourse,
          tolerance: 1,
          explanation:
            `${formatBearing(first.compass)}C ${deviationAt(deviation, first.compass) >= 0 ? '+' : '−'} ` +
            `${fmtDev(deviationAt(deviation, first.compass))} deviation ${region.variationDeg >= 0 ? '+' : '−'} ` +
            `${fmtVar(region.variationDeg)} variation = ${formatBearing(first.trueCourse)}T. ` +
            'East is added, west is subtracted when going from compass to true.',
        },
        {
          id: 'dr',
          type: 'position',
          prompt: `Plot your DR position at ${endTime}.`,
          truth: dr,
          truthLabel: `DR ${endTime}`,
          tolerance: 0.3,
          explanation: `Plotting every leg from the departure fix gives the DR at ${fmtPos(dr)}.`,
        },
      ],
      solution: [
        ...legs.map((leg, i) => {
          const dev = deviationFromCard(card, leg.compass);
          return (
            `Leg ${String(i + 1)}: ${formatBearing(leg.compass)}C, deviation ${fmtDev(dev)}, ` +
            `variation ${fmtVar(region.variationDeg)} → ${formatBearing(leg.trueCourse)}T for ` +
            `${leg.distance.toFixed(1)} nm (difference of the log readings).`
          );
        }),
        'Lay off each leg from the end of the previous one, starting at the departure fix.',
        `DR at ${endTime}: ${fmtPos(dr)}.`,
      ],
    };
  },

  solve(challenge, region) {
    const start = challenge.knownPositions[0]?.pos;
    if (!start) throw new Error('No departure fix');
    let pos = start;
    let firstTrue: number | null = null;
    for (let i = 0; i < challenge.log.length - 1; i++) {
      const row = challenge.log[i];
      const next = challenge.log[i + 1];
      if (row?.compassCourse == null || row.logNm == null || next?.logNm == null) continue;
      const trueCourse = normalizeDeg(
        row.compassCourse +
          deviationFromCard(challenge.deviationCard, row.compassCourse) +
          region.variationDeg,
      );
      firstTrue ??= trueCourse;
      pos = rhumbDestination(pos, trueCourse, next.logNm - row.logNm);
    }
    const answers: Answer[] = [
      { type: 'direction', deg: firstTrue ?? 0 },
      { type: 'position', pos },
    ];
    return answers;
  },
};
