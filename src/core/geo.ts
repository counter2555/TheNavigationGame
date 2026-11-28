import { normalizeDeg, toDeg, toRad } from './angle';

/** A position in decimal degrees. North and east are positive. */
export interface LatLon {
  lat: number;
  lon: number;
}

/**
 * Earth radius in nautical miles, chosen so that one minute of latitude is exactly one
 * nautical mile. This keeps the game consistent with the chart's latitude scale.
 */
export const EARTH_RADIUS_NM = (60 * 180) / Math.PI;

/** Isometric latitude (Mercator "meridional part") for a latitude in radians. */
export function mercatorPsi(latRad: number): number {
  return Math.log(Math.tan(Math.PI / 4 + latRad / 2));
}

function wrapLonRad(dLon: number): number {
  if (dLon > Math.PI) return dLon - 2 * Math.PI;
  if (dLon < -Math.PI) return dLon + 2 * Math.PI;
  return dLon;
}

function rhumbParts(a: LatLon, b: LatLon) {
  const phi1 = toRad(a.lat);
  const phi2 = toRad(b.lat);
  const dPhi = phi2 - phi1;
  const dLambda = wrapLonRad(toRad(b.lon - a.lon));
  const dPsi = mercatorPsi(phi2) - mercatorPsi(phi1);
  // On an east-west line dPsi is 0; fall back to the departure formula.
  const q = Math.abs(dPsi) > 1e-12 ? dPhi / dPsi : Math.cos(phi1);
  return { dLambda, dPsi, dPhi, q };
}

/** Rhumb-line (constant-course) distance in nautical miles. */
export function rhumbDistanceNm(a: LatLon, b: LatLon): number {
  const { dPhi, dLambda, q } = rhumbParts(a, b);
  return Math.hypot(dPhi, q * dLambda) * EARTH_RADIUS_NM;
}

/** Rhumb-line course from `a` to `b` in degrees true. */
export function rhumbBearing(a: LatLon, b: LatLon): number {
  const { dLambda, dPsi } = rhumbParts(a, b);
  return normalizeDeg(toDeg(Math.atan2(dLambda, dPsi)));
}

/** Position reached by sailing `distanceNm` on a constant true course from `start`. */
export function rhumbDestination(start: LatLon, bearingDeg: number, distanceNm: number): LatLon {
  const delta = distanceNm / EARTH_RADIUS_NM;
  const theta = toRad(bearingDeg);
  const phi1 = toRad(start.lat);
  const dPhi = delta * Math.cos(theta);
  let phi2 = phi1 + dPhi;
  if (Math.abs(phi2) > Math.PI / 2) phi2 = phi2 > 0 ? Math.PI - phi2 : -Math.PI - phi2;
  const dPsi = mercatorPsi(phi2) - mercatorPsi(phi1);
  const q = Math.abs(dPsi) > 1e-12 ? dPhi / dPsi : Math.cos(phi1);
  const dLambda = (delta * Math.sin(theta)) / q;
  const lon = normalizeDeg(start.lon + toDeg(dLambda) + 180) - 180;
  return { lat: toDeg(phi2), lon };
}

/** Ray-casting point-in-polygon test. Good enough for small chart areas away from the poles. */
export function pointInPolygon(p: LatLon, polygon: readonly LatLon[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i];
    const b = polygon[j];
    if (!a || !b) continue;
    const crosses = a.lat > p.lat !== b.lat > p.lat;
    if (crosses && p.lon < ((b.lon - a.lon) * (p.lat - a.lat)) / (b.lat - a.lat) + a.lon) {
      inside = !inside;
    }
  }
  return inside;
}

function formatDegMin(value: number, pos: string, neg: string, degDigits: number): string {
  const hemi = value < 0 ? neg : pos;
  const tenthsOfMinute = Math.round(Math.abs(value) * 600);
  const deg = Math.floor(tenthsOfMinute / 600);
  const min = (tenthsOfMinute - deg * 600) / 10;
  return `${String(deg).padStart(degDigits, '0')}°${min.toFixed(1).padStart(4, '0')}'${hemi}`;
}

/** e.g. 47.4517 -> "47°27.1'N" */
export const formatLat = (lat: number): string => formatDegMin(lat, 'N', 'S', 2);
/** e.g. -14.25 -> "014°15.0'W" */
export const formatLon = (lon: number): string => formatDegMin(lon, 'E', 'W', 3);
