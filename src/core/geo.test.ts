import { describe, expect, it } from 'vitest';
import {
  formatLat,
  formatLon,
  pointInPolygon,
  rhumbBearing,
  rhumbDestination,
  rhumbDistanceNm,
} from './geo';

describe('rhumb line', () => {
  it('one degree of latitude is 60 nm', () => {
    expect(rhumbDistanceNm({ lat: 10, lon: 5 }, { lat: 11, lon: 5 })).toBeCloseTo(60, 9);
    expect(rhumbBearing({ lat: 10, lon: 5 }, { lat: 11, lon: 5 })).toBeCloseTo(0, 9);
  });

  it('one degree of longitude at the equator is 60 nm due east', () => {
    expect(rhumbDistanceNm({ lat: 0, lon: 0 }, { lat: 0, lon: 1 })).toBeCloseTo(60, 9);
    expect(rhumbBearing({ lat: 0, lon: 0 }, { lat: 0, lon: 1 })).toBeCloseTo(90, 9);
  });

  it('departure shrinks with cos(latitude)', () => {
    expect(rhumbDistanceNm({ lat: 60, lon: 0 }, { lat: 60, lon: 1 })).toBeCloseTo(30, 6);
  });

  it('matches the Dover to Calais reference example', () => {
    // Reference: 116°38'10" and 40.31 km on a 6371 km sphere (movable-type.co.uk).
    const dms = (d: number, m: number, s: number) => d + m / 60 + s / 3600;
    const dover = { lat: dms(51, 7, 32), lon: dms(1, 20, 17) };
    const calais = { lat: dms(50, 57, 48), lon: dms(1, 51, 9) };
    expect(rhumbBearing(dover, calais)).toBeCloseTo(116 + 38 / 60 + 10 / 3600, 2);
    expect(rhumbDistanceNm(dover, calais)).toBeCloseTo((40.31 / 6371) * ((60 * 180) / Math.PI), 1);
  });

  it('destination round-trips with bearing and distance', () => {
    const start = { lat: 47.45, lon: -14.25 };
    for (const brg of [0, 37, 90, 145, 180, 233, 270, 321]) {
      const end = rhumbDestination(start, brg, 12.3);
      expect(rhumbDistanceNm(start, end)).toBeCloseTo(12.3, 6);
      expect(rhumbBearing(start, end)).toBeCloseTo(brg, 6);
    }
  });

  it('handles the date line', () => {
    const a = { lat: 0, lon: 179.5 };
    const b = rhumbDestination(a, 90, 60);
    expect(b.lon).toBeCloseTo(-179.5, 9);
    expect(rhumbDistanceNm(a, b)).toBeCloseTo(60, 6);
  });
});

describe('pointInPolygon', () => {
  const square = [
    { lat: 0, lon: 0 },
    { lat: 0, lon: 1 },
    { lat: 1, lon: 1 },
    { lat: 1, lon: 0 },
  ];
  it('detects inside and outside', () => {
    expect(pointInPolygon({ lat: 0.5, lon: 0.5 }, square)).toBe(true);
    expect(pointInPolygon({ lat: 1.5, lon: 0.5 }, square)).toBe(false);
  });
});

describe('formatting', () => {
  it.each([
    [47.4517, "47°27.1'N"],
    [-33.999999, "34°00.0'S"],
    [0, "00°00.0'N"],
  ])('formatLat(%d) = %s', (v, s) => {
    expect(formatLat(v)).toBe(s);
  });

  it('formatLon', () => {
    expect(formatLon(-14.25)).toBe("014°15.0'W");
    expect(formatLon(5.5)).toBe("005°30.0'E");
  });
});
