import { describe, expect, it } from 'vitest';
import { formatBearing, normalizeDeg } from './angle';

describe('normalizeDeg', () => {
  it.each([
    [0, 0],
    [360, 0],
    [-0, 0],
    [370, 10],
    [-10, 350],
    [-720, 0],
    [359.5, 359.5],
  ])('normalizeDeg(%d) = %d', (input, expected) => {
    expect(normalizeDeg(input)).toBe(expected);
  });
});

describe('formatBearing', () => {
  it.each([
    [7.4, '007°'],
    [90, '090°'],
    [359.6, '000°'],
    [-45, '315°'],
  ])('formatBearing(%d) = %s', (input, expected) => {
    expect(formatBearing(input)).toBe(expected);
  });
});
