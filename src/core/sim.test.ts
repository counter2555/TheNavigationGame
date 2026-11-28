import { describe, expect, it } from 'vitest';
import { angleDiff } from './angle';
import { pointInPolygon, rhumbBearing, rhumbDestination, rhumbDistanceNm } from './geo';
import { createRng } from './rng';
import type { Scenario } from './scenario';
import { merrowSound } from './scenarios/merrowSound';
import { Simulation } from './sim';

/** A scenario with every error source switched off. */
function idealScenario(overrides: Partial<Scenario['truth']> = {}): Scenario {
  return {
    ...merrowSound,
    land: [],
    variationDeg: 0,
    deviation: { a: 0, b: 0, c: 0 },
    truth: {
      current: { setDeg: 0, driftKn: 0 },
      leewayDeg: 0,
      logError: 0,
      helmSigmaDeg: 0,
      bearingSigmaDeg: 0,
      ...overrides,
    },
  };
}

describe('rng', () => {
  it('is deterministic for a seed', () => {
    const a = createRng(42);
    const b = createRng(42);
    for (let i = 0; i < 100; i++) expect(a.next()).toBe(b.next());
  });

  it('produces roughly standard normal values', () => {
    const rng = createRng(7);
    const xs = Array.from({ length: 20000 }, () => rng.normal());
    const mean = xs.reduce((s, x) => s + x, 0) / xs.length;
    const sd = Math.sqrt(xs.reduce((s, x) => s + (x - mean) ** 2, 0) / xs.length);
    expect(Math.abs(mean)).toBeLessThan(0.03);
    expect(Math.abs(sd - 1)).toBeLessThan(0.03);
  });
});

describe('Simulation', () => {
  it('without errors, DR equals the truth', () => {
    const sim = new Simulation(idealScenario());
    sim.advance({ compassCourse: 45, speedKn: 6 }, 2 * 3600);
    const dr = rhumbDestination(merrowSound.start, 45, 12);
    expect(rhumbDistanceNm(sim.pos, dr)).toBeLessThan(0.01);
    expect(sim.readLog()).toBe(12);
  });

  it('applies the current as set and drift', () => {
    const sim = new Simulation(idealScenario({ current: { setDeg: 90, driftKn: 1 } }));
    sim.advance({ compassCourse: 0, speedKn: 0 }, 3 * 3600);
    expect(rhumbDistanceNm(merrowSound.start, sim.pos)).toBeCloseTo(3, 2);
    expect(rhumbBearing(merrowSound.start, sim.pos)).toBeCloseTo(90, 1);
  });

  it('applies variation, deviation and leeway to the true course', () => {
    const scenario = {
      ...idealScenario({ leewayDeg: -3 }),
      variationDeg: -4,
      deviation: { a: 2, b: 0, c: 0 },
    };
    const sim = new Simulation(scenario);
    sim.advance({ compassCourse: 100, speedKn: 6 }, 3600);
    // 100°C + 2°E deviation - 4°W variation - 3° leeway = 95°T
    expect(rhumbBearing(merrowSound.start, sim.pos)).toBeCloseTo(95, 3);
  });

  it('over-reads the log by the calibration error', () => {
    const sim = new Simulation(idealScenario({ logError: 0.05 }));
    sim.advance({ compassCourse: 0, speedKn: 6 }, 3600);
    expect(sim.readLog()).toBe(6.3);
  });

  it('is reproducible for the same seed and orders', () => {
    const run = () => {
      const sim = new Simulation(merrowSound);
      sim.advance({ compassCourse: 55, speedKn: 6 }, 3600);
      return sim.pos;
    };
    expect(run()).toEqual(run());
  });

  it('detects running aground and stops', () => {
    const sim = new Simulation(merrowSound);
    sim.advance({ compassCourse: 30, speedKn: 7 }, 6 * 3600);
    expect(sim.aground).toBe(true);
    const timeAtGrounding = sim.timeS;
    sim.advance({ compassCourse: 30, speedKn: 7 }, 3600);
    expect(sim.timeS).toBe(timeAtGrounding);
    expect(merrowSound.land.some((l) => pointInPolygon(sim.pos, l.polygon))).toBe(true);
  });

  it('hand-bearing readings are magnetic and within the noise', () => {
    const sim = new Simulation(merrowSound);
    const mark = merrowSound.landmarks[0];
    if (!mark) throw new Error('scenario has no landmarks');
    const trueBrg = rhumbBearing(sim.pos, mark.pos);
    for (let i = 0; i < 50; i++) {
      const mag = sim.takeBearing(mark);
      expect(Math.abs(angleDiff(mag, trueBrg - merrowSound.variationDeg))).toBeLessThan(5);
    }
  });
});

describe('merrowSound scenario', () => {
  const onLand = (p: { lat: number; lon: number }) =>
    merrowSound.land.some((l) => pointInPolygon(p, l.polygon));

  it('starts and ends in open water', () => {
    expect(onLand(merrowSound.start)).toBe(false);
    expect(onLand(merrowSound.destination.pos)).toBe(false);
  });

  it('has every landmark on land', () => {
    for (const mark of merrowSound.landmarks) expect(onLand(mark.pos), mark.name).toBe(true);
  });
});
