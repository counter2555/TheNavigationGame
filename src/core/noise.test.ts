import { describe, expect, it } from 'vitest';
import { keyedInt, keyedNormal, keyedUniform } from './noise';
import { merrowSound } from './scenarios/merrowSound';
import { Simulation } from './sim';

describe('keyed noise', () => {
  it('depends only on seed and key', () => {
    expect(keyedUniform(1, 'a', 2)).toBe(keyedUniform(1, 'a', 2));
    expect(keyedUniform(1, 'a', 2)).not.toBe(keyedUniform(1, 'a', 3));
    expect(keyedUniform(1, 'a', 2)).not.toBe(keyedUniform(2, 'a', 2));
  });

  it('is roughly uniform and normal', () => {
    const us = Array.from({ length: 5000 }, (_, i) => keyedUniform(9, i));
    expect(Math.min(...us)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...us)).toBeLessThan(1);
    expect(Math.abs(us.reduce((s, u) => s + u, 0) / us.length - 0.5)).toBeLessThan(0.02);
    const ns = Array.from({ length: 5000 }, (_, i) => keyedNormal(9, 2, i));
    const sd = Math.sqrt(ns.reduce((s, n) => s + n * n, 0) / ns.length);
    expect(Math.abs(sd - 2)).toBeLessThan(0.1);
  });

  it('keyedInt stays within bounds', () => {
    for (let i = 0; i < 500; i++) {
      const v = keyedInt(3, 2, 5, i);
      expect(v).toBeGreaterThanOrEqual(2);
      expect(v).toBeLessThanOrEqual(5);
    }
  });
});

describe('order independence', () => {
  it('bearings do not depend on which mark was observed first', () => {
    const [a, b] = merrowSound.landmarks;
    if (!a || !b) throw new Error('need two marks');
    const s1 = new Simulation(merrowSound);
    const s2 = new Simulation(merrowSound);
    const first = [s1.takeBearing(a), s1.takeBearing(b)];
    const second = [s2.takeBearing(b), s2.takeBearing(a)];
    expect(first).toEqual([second[1], second[0]]);
  });

  it('taking bearings does not change the ship track', () => {
    const orders = { compassCourse: 62, speedKn: 7 };
    const plain = new Simulation(merrowSound);
    plain.advance(orders, 3600);
    const busy = new Simulation(merrowSound);
    busy.advance(orders, 1800);
    for (const m of merrowSound.landmarks) busy.takeBearing(m);
    busy.advance(orders, 1800);
    expect(busy.pos).toEqual(plain.pos);
  });
});
