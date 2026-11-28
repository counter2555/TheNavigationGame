import { normalizeDeg, toRad } from '../../angle';
import {
  formatLat,
  formatLon,
  pointInPolygon,
  rhumbDestination,
  rhumbDistanceNm,
  type LatLon,
} from '../../geo';
import { keyedRange } from '../../noise';
import { deviationAt, type DeviationCoefficients, type Region } from '../../scenario';
import type { Answer, Capability, Challenge, Difficulty } from '../types';

export const ENGINE_VERSION = '0.1.0';

export interface TemplateContext {
  id: number;
  date: string;
  seed: number;
  difficulty: Difficulty;
  region: Region;
}

export interface ChallengeTemplate {
  id: string;
  needs: Capability[];
  /** Chart the template plays on. Defaults to Merrow Sound. */
  region?: Region;
  /** Build the puzzle. `attempt` lets the generator retry with fresh random choices. */
  generate(ctx: TemplateContext, attempt: number): Challenge | null;
  /** Solve the puzzle using only what the player can see. Used to validate every puzzle. */
  solve(challenge: Challenge, region: Region): Answer[];
}

export const onLand = (region: Region, p: LatLon): boolean =>
  region.land.some((l) => pointInPolygon(p, l.polygon));

/** True if `p` is at sea, inside the chart, and at least `marginNm` from land and the chart edge. */
export function isOpenWater(region: Region, p: LatLon, marginNm: number): boolean {
  const b = region.chartBounds;
  const latMargin = marginNm / 60;
  const lonMargin = marginNm / (60 * Math.cos(toRad(p.lat)));
  if (p.lat < b.south + latMargin || p.lat > b.north - latMargin) return false;
  if (p.lon < b.west + lonMargin || p.lon > b.east - lonMargin) return false;
  if (onLand(region, p)) return false;
  if (marginNm <= 0) return true;
  for (let brg = 0; brg < 360; brg += 30) {
    if (onLand(region, rhumbDestination(p, brg, marginNm))) return false;
  }
  return true;
}

/** True if the straight line from a to b stays in open water. */
export function segmentClear(region: Region, a: LatLon, b: LatLon, marginNm: number): boolean {
  const dist = rhumbDistanceNm(a, b);
  const steps = Math.max(2, Math.ceil(dist / 0.2));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const p = { lat: a.lat + (b.lat - a.lat) * t, lon: a.lon + (b.lon - a.lon) * t };
    if (!isOpenWater(region, p, marginNm)) return false;
  }
  return true;
}

export function randomPoint(region: Region, seed: number, ...key: (string | number)[]): LatLon {
  const b = region.chartBounds;
  return {
    lat: keyedRange(seed, b.south, b.north, ...key, 'lat'),
    lon: keyedRange(seed, b.west, b.east, ...key, 'lon'),
  };
}

const roundHalf = (v: number): number => Math.round(v * 2) / 2;

/** A random but plausible deviation card for today's boat. */
export function randomDeviation(seed: number, maxDeg: number): DeviationCoefficients {
  return {
    a: roundHalf(keyedRange(seed, -maxDeg / 3, maxDeg / 3, 'dev', 'a')),
    b: roundHalf(keyedRange(seed, -maxDeg, maxDeg, 'dev', 'b')),
    c: roundHalf(keyedRange(seed, -maxDeg / 2, maxDeg / 2, 'dev', 'c')),
  };
}

export function deviationCardRows(card: DeviationCoefficients): Challenge['deviationCard'] {
  return Array.from({ length: 8 }, (_, i) => ({
    heading: i * 45,
    deviation: Math.round(deviationAt(card, i * 45) * 10) / 10,
  }));
}

/** Deviation read from the printed card by linear interpolation, as a navigator does. */
export function deviationFromCard(card: Challenge['deviationCard'], heading: number): number {
  const h = normalizeDeg(heading);
  const rows = [...card].sort((a, b) => a.heading - b.heading);
  const first = rows[0];
  if (!first) return 0;
  const wrapped = [...rows, { heading: first.heading + 360, deviation: first.deviation }];
  for (let i = 0; i < wrapped.length - 1; i++) {
    const a = wrapped[i];
    const b = wrapped[i + 1];
    if (a && b && h >= a.heading && h <= b.heading) {
      return (
        a.deviation + ((b.deviation - a.deviation) * (h - a.heading)) / (b.heading - a.heading)
      );
    }
  }
  return first.deviation;
}

/** Compass course → true course using the exact deviation model. */
export function compassToTrue(
  compassCourse: number,
  card: DeviationCoefficients,
  variationDeg: number,
): number {
  return normalizeDeg(compassCourse + deviationAt(card, compassCourse) + variationDeg);
}

export function clock(minutes: number): string {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

export const fmtPos = (p: LatLon): string => `${formatLat(p.lat)} ${formatLon(p.lon)}`;

export const fmtDev = (d: number): string =>
  `${Math.abs(d).toFixed(1)}°${d < 0 ? 'W' : d > 0 ? 'E' : ''}`;

export const fmtVar = (v: number): string => `${String(Math.abs(v))}°${v < 0 ? 'W' : 'E'}`;

/**
 * Least-squares fix from lines of position. Each line passes through `mark` with the given
 * true bearing (from the ship to the mark).
 */
export function leastSquaresFix(lines: { mark: LatLon; trueBearing: number }[]): LatLon {
  const ref = lines[0]?.mark;
  if (!ref || lines.length < 2) throw new Error('Need at least two lines for a fix');
  const k = 60 * Math.cos(toRad(ref.lat));
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  let bx = 0;
  let by = 0;
  for (const { mark, trueBearing } of lines) {
    const mx = (mark.lon - ref.lon) * k;
    const my = (mark.lat - ref.lat) * 60;
    const t = toRad(trueBearing);
    // Normal to the line direction (sin t, cos t).
    const nx = Math.cos(t);
    const ny = -Math.sin(t);
    const c = nx * mx + ny * my;
    sxx += nx * nx;
    sxy += nx * ny;
    syy += ny * ny;
    bx += nx * c;
    by += ny * c;
  }
  const det = sxx * syy - sxy * sxy;
  if (Math.abs(det) < 1e-9) throw new Error('Lines of position are parallel');
  const x = (syy * bx - sxy * by) / det;
  const y = (sxx * by - sxy * bx) / det;
  return { lat: ref.lat + y / 60, lon: ref.lon + x / k };
}

export function findMark(region: Region, name: string) {
  const mark = region.landmarks.find((l) => l.name === name);
  if (!mark) throw new Error(`Unknown mark ${name}`);
  return mark;
}

export function minutesOf(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}
