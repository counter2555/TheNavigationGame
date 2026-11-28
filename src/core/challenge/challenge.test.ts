import { describe, expect, it } from 'vitest';
import { dateForPuzzle, isoDate, puzzleNumberFor, weekdayOf } from '../daily';
import { merrowSoundRegion } from '../scenarios/merrowSound';
import { generateDaily, regionFor, validateChallenge } from './generate';
import { drawKit, kitCovers } from './kit';
import { overallScore, ratingFor, scoreFor, scoreTask } from './scoring';
import { buildShareText } from './share';
import { bearingFix } from './templates/bearingFix';
import { distanceOff } from './templates/distanceOff';
import { drLog } from './templates/drLog';
import { dailyScore, directionHint, isFinished, triesScore } from './tries';
import { isOpenWater } from './templates/common';

describe('daily numbering', () => {
  it('starts at #1 on the epoch and counts calendar days', () => {
    expect(puzzleNumberFor({ y: 2026, m: 11, d: 28 })).toBe(1);
    expect(puzzleNumberFor({ y: 2026, m: 12, d: 1 })).toBe(4);
    expect(puzzleNumberFor({ y: 2027, m: 3, d: 1 })).toBe(94);
  });

  it('round-trips puzzle numbers and dates, across DST and leap days', () => {
    for (const n of [1, 30, 94, 120, 365, 459, 1000]) {
      expect(puzzleNumberFor(dateForPuzzle(n))).toBe(n);
    }
    expect(isoDate(dateForPuzzle(459))).toBe('2028-02-29');
  });

  it('knows the weekday', () => {
    expect(weekdayOf({ y: 2026, m: 11, d: 28 })).toBe('Sat');
  });
});

describe('scoring', () => {
  it('rates by error relative to tolerance', () => {
    expect(ratingFor(0.9)).toBe('green');
    expect(ratingFor(1.5)).toBe('yellow');
    expect(ratingFor(3)).toBe('orange');
    expect(ratingFor(5)).toBe('red');
  });

  it('scores smoothly', () => {
    expect(scoreFor(0.2)).toBe(100);
    expect(scoreFor(1)).toBe(75);
    expect(scoreFor(2)).toBe(50);
    expect(scoreFor(8)).toBe(0);
  });

  it('handles bearings across north', () => {
    const task = {
      id: 'x',
      type: 'direction' as const,
      reference: 'T' as const,
      prompt: '',
      truth: 359,
      tolerance: 1,
      explanation: '',
    };
    expect(scoreTask(task, { type: 'direction', deg: 1 }).error).toBe(2);
  });

  it('rejects mismatched answer types', () => {
    const task = {
      id: 'x',
      type: 'distance' as const,
      prompt: '',
      truth: 2,
      tolerance: 0.1,
      explanation: '',
    };
    expect(() => scoreTask(task, { type: 'direction', deg: 2 })).toThrow();
  });
});

describe('kit', () => {
  it('always covers what the template needs', () => {
    for (let seed = 0; seed < 300; seed++) {
      const { kit, missing } = drawKit(seed, ['draw-bearing', 'measure-distance'], 0.9);
      expect(kitCovers(kit, ['draw-bearing', 'measure-distance'])).toBe(true);
      expect(kit.length + missing.length).toBe(4);
    }
  });

  it('can remove items that are not needed', () => {
    const removed = new Set<string>();
    for (let seed = 0; seed < 100; seed++)
      drawKit(seed, ['draw-bearing'], 0.9).missing.forEach((m) => removed.add(m));
    expect(removed.has('dividers')).toBe(true);
    expect(removed.has('scale-rule')).toBe(true);
  });
});

describe('daily generation', () => {
  const puzzles = Array.from({ length: 70 }, (_, i) => generateDaily(i + 1));

  it('is deterministic', () => {
    expect(generateDaily(5)).toEqual(puzzles[4]);
  });

  it('produces valid, solvable puzzles every day', () => {
    for (const p of puzzles) expect(validateChallenge(p), `#${String(p.id)}`).toEqual([]);
  });

  it('follows the weekly rhythm', () => {
    for (const p of puzzles) {
      const weekday = weekdayOf(dateForPuzzle(p.id));
      if (weekday === 'Mon') expect(p.template).toBe('simple-dr');
      if (weekday === 'Wed') expect(p.template).toBe('simple-latitude');
      if (weekday === 'Sat') expect(p.template).toBe('simple-stars');
      expect(p.tasks).toHaveLength(1);
      expect(p.maxTries).toBe(3);
      expect(p.clues.length).toBeGreaterThan(0);
    }
  });

  it('keeps known positions in open water', () => {
    for (const p of puzzles) {
      for (const k of p.knownPositions) expect(isOpenWater(regionFor(p), k.pos, 0)).toBe(true);
    }
  });

  it('varies the template across the week', () => {
    expect(new Set(puzzles.map((p) => p.template)).size).toBe(5);
  });

  it('builds a spoiler-free share text', () => {
    const p = puzzles[0];
    if (!p) throw new Error('no puzzle');
    const results = p.tasks.map((t, i) =>
      scoreTask(
        t,
        t.type === 'position'
          ? { type: 'position', pos: t.truth }
          : t.type === 'direction'
            ? { type: 'direction', deg: t.truth + i * 2 }
            : { type: 'distance', nm: t.truth },
      ),
    );
    const text = buildShareText({ challenge: p, results, streak: 3, url: 'https://example.test/' });
    expect(text).toContain(`Daily Fix #${String(p.id)}`);
    expect(text).toContain('🔥 3');
    expect(text).not.toMatch(/\d+°\d/); // no lat/lon
    expect(overallScore(results)).toBeGreaterThan(0);
  });
});

describe('tries', () => {
  const task = {
    id: 'p',
    type: 'position' as const,
    prompt: '',
    truth: { lat: 47.5, lon: -14 },
    truthLabel: '',
    tolerance: 0.3,
    explanation: '',
  };
  const at = (dLat: number) =>
    scoreTask(task, { type: 'position', pos: { lat: 47.5 + dLat, lon: -14 } });

  it('finishes when solved or out of tries', () => {
    expect(isFinished([at(0.05)], 3)).toBe(false);
    expect(isFinished([at(0.05), at(0.001)], 3)).toBe(true);
    expect(isFinished([at(0.05), at(0.04), at(0.03)], 3)).toBe(true);
  });

  it('costs points for extra tries', () => {
    expect(triesScore([at(0)])).toBe(100);
    expect(triesScore([at(0.05), at(0)])).toBe(90);
  });

  it('points from the guess to the ship', () => {
    expect(directionHint({ lat: 47.4, lon: -14 }, { lat: 47.5, lon: -14 }).name).toBe('north');
    expect(directionHint({ lat: 47.5, lon: -13.9 }, { lat: 47.4, lon: -14.1 }).name).toBe(
      'south-west',
    );
  });
});

describe('classic templates', () => {
  it('still generate valid puzzles for a later pro mode', () => {
    for (const template of [drLog, bearingFix, distanceOff]) {
      let found = 0;
      for (let seed = 1; seed <= 6; seed++) {
        const ctx = {
          id: seed,
          date: '2027-01-01',
          seed,
          difficulty: 2 as const,
          region: merrowSoundRegion,
        };
        for (let attempt = 0; attempt < 300; attempt++) {
          const c = template.generate(ctx, attempt);
          // Like the daily generator: retry until the reference solver accepts the puzzle.
          if (c && validateChallenge(c).length === 0) {
            found++;
            break;
          }
        }
      }
      expect(found, template.id).toBe(6);
    }
  });
});

describe('hints', () => {
  const task = {
    id: 'p',
    type: 'position' as const,
    prompt: '',
    truth: { lat: 47.5, lon: -14 },
    truthLabel: '',
    tolerance: 0.3,
    explanation: '',
  };
  const exact = scoreTask(task, { type: 'position', pos: task.truth });

  it('cost points', () => {
    expect(dailyScore([exact], 0)).toBe(100);
    expect(dailyScore([exact], 2)).toBe(80);
    expect(dailyScore([exact], 20)).toBe(0);
  });

  it('show up in the share card', () => {
    const p = generateDaily(2);
    const text = buildShareText({ challenge: p, results: [exact], streak: 0, url: 'u', hints: 2 });
    expect(text).toContain('💡2');
    expect(buildShareText({ challenge: p, results: [exact], streak: 0, url: 'u' })).not.toContain(
      '💡',
    );
  });
});

describe('celestial templates', () => {
  it('give the latitude formula answer that matches the truth closely', () => {
    const p = Array.from({ length: 21 }, (_, i) => generateDaily(i + 1)).find(
      (c) => c.template === 'simple-latitude',
    );
    if (!p) throw new Error('no latitude puzzle');
    const lat = p.clues.find((c) => c.kind === 'noon-sun' || c.kind === 'polaris');
    let computed: number;
    if (lat?.kind === 'noon-sun') computed = 90 - lat.altitude + lat.declination;
    else if (lat?.kind === 'polaris') computed = lat.altitude;
    else throw new Error('no lat clue');
    const truth = p.tasks[0]?.type === 'position' ? p.tasks[0].truth.lat : 0;
    expect(Math.abs(computed - truth) * 60).toBeLessThan(1.5);
  });

  it('play star fixes on the plotting sheet', () => {
    const p = Array.from({ length: 21 }, (_, i) => generateDaily(i + 1)).find(
      (c) => c.template === 'simple-stars',
    );
    expect(p?.regionId).toBe('ocean-sheet');
    expect(p?.clues.filter((c) => c.kind === 'intercept')).toHaveLength(3);
  });
});
