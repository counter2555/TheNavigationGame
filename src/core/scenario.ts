import { toRad } from './angle';
import type { LatLon } from './geo';

export type LandmarkKind = 'lighthouse' | 'beacon' | 'spire' | 'tower';

export interface Landmark {
  id: string;
  name: string;
  kind: LandmarkKind;
  pos: LatLon;
  /** Range at which the mark can be seen and identified, in nm. */
  visibleRangeNm: number;
}

/** Deviation as a function of compass heading: a + b·sin(h) + c·cos(h). East is positive. */
export interface DeviationCoefficients {
  a: number;
  b: number;
  c: number;
}

export interface CurrentVector {
  /** Direction the current flows towards, degrees true. */
  setDeg: number;
  /** Speed in knots. */
  driftKn: number;
}

export interface Scenario {
  id: string;
  title: string;
  briefing: string;
  seed: number;
  chartBounds: { south: number; north: number; west: number; east: number };
  land: { name: string; polygon: LatLon[] }[];
  landmarks: Landmark[];
  start: LatLon;
  destination: { name: string; pos: LatLon; radiusNm: number };
  /** Ship's clock at departure, minutes after midnight. */
  startClockMin: number;
  /** Magnetic variation in degrees, east positive. Printed on the chart. */
  variationDeg: number;
  /** The ship's deviation card. Disclosed to the player. */
  deviation: DeviationCoefficients;
  vessel: { maxSpeedKn: number };
  /** What the player is told about current and leeway. */
  forecast: { current: CurrentVector; leewayDeg: number };
  /** Hidden ground truth used by the simulation. */
  truth: {
    current: CurrentVector;
    /** Leeway angle; positive pushes the ship to starboard of its heading. */
    leewayDeg: number;
    /** The log over-reads by this factor (0.05 = 5 %). */
    logError: number;
    /** Standard deviation of the helmsman's steering error. */
    helmSigmaDeg: number;
    /** Standard deviation of a hand-bearing compass reading. */
    bearingSigmaDeg: number;
  };
}

export function deviationAt(card: DeviationCoefficients, compassHeadingDeg: number): number {
  const h = toRad(compassHeadingDeg);
  return card.a + card.b * Math.sin(h) + card.c * Math.cos(h);
}
