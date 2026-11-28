/** Normalise an angle in degrees to the range [0, 360). */
export function normalizeDeg(deg: number): number {
  const r = deg % 360;
  return r < 0 ? r + 360 : r === 0 ? 0 : r; // `r === 0` also turns -0 into 0
}

/** Signed smallest difference `a - b` in degrees, in the range (-180, 180]. */
export function angleDiff(a: number, b: number): number {
  const d = normalizeDeg(a - b);
  return d > 180 ? d - 360 : d;
}

export const toRad = (deg: number): number => (deg * Math.PI) / 180;
export const toDeg = (rad: number): number => (rad * 180) / Math.PI;

/** Format a bearing as a three-digit navigator string, e.g. 7.4 -> "007°". */
export function formatBearing(deg: number): string {
  const rounded = Math.round(normalizeDeg(deg)) % 360;
  return `${String(rounded).padStart(3, '0')}°`;
}
