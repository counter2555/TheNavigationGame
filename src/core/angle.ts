/** Normalise an angle in degrees to the range [0, 360). */
export function normalizeDeg(deg: number): number {
  const r = deg % 360;
  return r < 0 ? r + 360 : r === 0 ? 0 : r; // `r === 0` also turns -0 into 0
}

/** Format a bearing as a three-digit navigator string, e.g. 7.4 -> "007°". */
export function formatBearing(deg: number): string {
  const rounded = Math.round(normalizeDeg(deg)) % 360;
  return `${String(rounded).padStart(3, '0')}°`;
}
