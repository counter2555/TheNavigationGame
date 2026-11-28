import { normalizeDeg, toDeg, toRad } from './angle';
import {
  pointInPolygon,
  rhumbBearing,
  rhumbDestination,
  rhumbDistanceNm,
  type LatLon,
} from './geo';
import { keyedNormal } from './noise';
import { deviationAt, type Landmark, type Scenario } from './scenario';

/** The helm orders the player gives. */
export interface Orders {
  /** Course to steer by the steering compass, degrees compass. */
  compassCourse: number;
  speedKn: number;
}

export interface TrackPoint {
  timeS: number;
  pos: LatLon;
}

/** Fixed simulation step. Everything is deterministic for a given scenario seed and orders. */
export const SIM_STEP_S = 30;

/** Correlation of the helmsman's error between steps (slow wander rather than jitter). */
const HELM_CORRELATION = 0.95;

/**
 * The hidden ground truth: where the ship really is. The UI must never show this until the
 * voyage is over; the player only sees instrument readings.
 */
export class Simulation {
  private helmError = 0;
  private compassHeading: number;
  timeS = 0;
  pos: LatLon;
  logNm = 0;
  aground = false;
  readonly track: TrackPoint[];

  constructor(private readonly scenario: Scenario) {
    this.pos = { ...scenario.start };
    this.compassHeading = 0;
    this.track = [{ timeS: 0, pos: this.pos }];
  }

  /** Advance the truth by one fixed step. */
  step(orders: Orders): void {
    if (this.aground) return;
    const { truth, variationDeg, deviation } = this.scenario;
    const dtH = SIM_STEP_S / 3600;

    const k = HELM_CORRELATION;
    this.helmError =
      k * this.helmError +
      keyedNormal(
        this.scenario.seed,
        truth.helmSigmaDeg * Math.sqrt(1 - k * k),
        'helm',
        this.timeS / SIM_STEP_S,
      );
    this.compassHeading = normalizeDeg(orders.compassCourse + this.helmError);

    const trueHeading =
      this.compassHeading + deviationAt(deviation, this.compassHeading) + variationDeg;
    const courseThroughWater = toRad(trueHeading + truth.leewayDeg);
    const set = toRad(truth.current.setDeg);
    const east =
      orders.speedKn * Math.sin(courseThroughWater) + truth.current.driftKn * Math.sin(set);
    const north =
      orders.speedKn * Math.cos(courseThroughWater) + truth.current.driftKn * Math.cos(set);

    const next = rhumbDestination(
      this.pos,
      toDeg(Math.atan2(east, north)),
      Math.hypot(east, north) * dtH,
    );
    this.timeS += SIM_STEP_S;
    this.logNm += orders.speedKn * dtH * (1 + truth.logError);
    this.pos = next;
    this.aground = this.scenario.land.some((l) => pointInPolygon(next, l.polygon));
    this.track.push({ timeS: this.timeS, pos: next });
  }

  /** Advance by (approximately) `seconds`, stopping early if the ship runs aground. */
  advance(orders: Orders, seconds: number): void {
    const steps = Math.round(seconds / SIM_STEP_S);
    for (let i = 0; i < steps && !this.aground; i++) this.step(orders);
  }

  /** What the steering compass shows right now (whole degrees). */
  readSteeringCompass(): number {
    return Math.round(this.compassHeading) % 360;
  }

  /** Distance run through the water as shown by the log (0.1 nm). */
  readLog(): number {
    return Math.round(this.logNm * 10) / 10;
  }

  isVisible(mark: Landmark): boolean {
    return rhumbDistanceNm(this.pos, mark.pos) <= mark.visibleRangeNm;
  }

  /**
   * Bearing of a landmark taken with the hand-bearing compass, in whole degrees magnetic.
   * The hand-bearing compass is used away from the ship's iron, so it has no deviation.
   */
  takeBearing(mark: Landmark): number {
    const trueBrg = rhumbBearing(this.pos, mark.pos);
    // Keyed by mark and time: the same bearing at the same time always gives the same reading.
    const noise = keyedNormal(
      this.scenario.seed,
      this.scenario.truth.bearingSigmaDeg,
      'bearing',
      mark.id,
      this.timeS,
    );
    return Math.round(normalizeDeg(trueBrg - this.scenario.variationDeg + noise)) % 360;
  }
}
