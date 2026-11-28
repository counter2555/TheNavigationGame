import { rhumbDistanceNm, type LatLon } from './geo';
import type { Landmark, Scenario } from './scenario';
import { Simulation, type Orders, type TrackPoint } from './sim';

export interface LogEntry {
  timeS: number;
  compassCourse: number;
  speedKn: number;
  logNm: number;
  remark: string;
}

export interface Observation {
  timeS: number;
  landmarkId: string;
  landmarkName: string;
  /** Hand-bearing compass reading, degrees magnetic. */
  bearingMag: number;
}

/** A fix as the player declared it. The true position is kept hidden until the debrief. */
export interface DeclaredFix {
  id: number;
  timeS: number;
  pos: LatLon;
}

/** Everything the player is allowed to see while navigating. */
export interface VoyageView {
  timeS: number;
  clock: string;
  orders: Orders;
  steeringCompass: number;
  logReading: number;
  visibleLandmarks: Landmark[];
  log: readonly LogEntry[];
  observations: readonly Observation[];
  fixes: readonly DeclaredFix[];
  aground: boolean;
  ended: boolean;
}

export interface FixResult extends DeclaredFix {
  truePos: LatLon;
  errorNm: number;
}

export interface Debrief {
  trueTrack: readonly TrackPoint[];
  finalTruePos: LatLon;
  fixes: FixResult[];
  meanErrorNm: number | null;
  arrived: boolean;
  aground: boolean;
  stars: 0 | 1 | 2 | 3;
}

export function formatClock(startClockMin: number, timeS: number): string {
  const total = (startClockMin + Math.floor(timeS / 60)) % (24 * 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Game controller for one voyage: player actions in, player-visible view out. */
export class Voyage {
  private readonly sim: Simulation;
  private orders: Orders;
  private readonly log: LogEntry[] = [];
  private readonly observations: Observation[] = [];
  private readonly fixes: (DeclaredFix & { truePos: LatLon })[] = [];
  private nextFixId = 1;
  private ended = false;

  constructor(readonly scenario: Scenario) {
    this.sim = new Simulation(scenario);
    this.orders = { compassCourse: 0, speedKn: scenario.vessel.maxSpeedKn };
    this.addLog('Departure fix taken. Log set to 0.0.');
  }

  private addLog(remark: string): void {
    this.log.push({
      timeS: this.sim.timeS,
      compassCourse: this.orders.compassCourse,
      speedKn: this.orders.speedKn,
      logNm: this.sim.readLog(),
      remark,
    });
  }

  private assertActive(): void {
    if (this.ended) throw new Error('The voyage has ended.');
  }

  setOrders(orders: Orders): void {
    this.assertActive();
    const compassCourse = Math.round(((orders.compassCourse % 360) + 360) % 360);
    const speedKn = Math.min(Math.max(orders.speedKn, 0), this.scenario.vessel.maxSpeedKn);
    if (compassCourse === this.orders.compassCourse && speedKn === this.orders.speedKn) return;
    this.orders = { compassCourse, speedKn };
    this.addLog(
      `New orders: steer ${String(compassCourse).padStart(3, '0')}°C at ${String(speedKn)} kn.`,
    );
  }

  advance(minutes: number): void {
    this.assertActive();
    this.sim.advance(this.orders, minutes * 60);
    if (this.sim.aground) {
      this.addLog('AGROUND! The voyage is over.');
      this.ended = true;
    } else {
      this.addLog(`Ran ${String(minutes)} min.`);
    }
  }

  takeBearing(landmarkId: string): Observation {
    this.assertActive();
    const mark = this.scenario.landmarks.find((l) => l.id === landmarkId);
    if (!mark) throw new Error(`Unknown landmark ${landmarkId}`);
    if (!this.sim.isVisible(mark)) throw new Error(`${mark.name} is not in sight.`);
    const obs: Observation = {
      timeS: this.sim.timeS,
      landmarkId,
      landmarkName: mark.name,
      bearingMag: this.sim.takeBearing(mark),
    };
    this.observations.push(obs);
    return obs;
  }

  /** Declare a fix at the current time. */
  declareFix(pos: LatLon): DeclaredFix {
    this.assertActive();
    const fix = { id: this.nextFixId++, timeS: this.sim.timeS, pos, truePos: this.sim.pos };
    this.fixes.push(fix);
    return { id: fix.id, timeS: fix.timeS, pos: fix.pos };
  }

  removeFix(id: number): void {
    this.assertActive();
    const i = this.fixes.findIndex((f) => f.id === id);
    if (i >= 0) this.fixes.splice(i, 1);
  }

  end(): void {
    if (this.ended) return;
    this.addLog('Voyage ended by the navigator.');
    this.ended = true;
  }

  view(): VoyageView {
    return {
      timeS: this.sim.timeS,
      clock: formatClock(this.scenario.startClockMin, this.sim.timeS),
      orders: { ...this.orders },
      steeringCompass:
        this.sim.timeS > 0 ? this.sim.readSteeringCompass() : this.orders.compassCourse,
      logReading: this.sim.readLog(),
      visibleLandmarks: this.ended
        ? []
        : this.scenario.landmarks.filter((l) => this.sim.isVisible(l)),
      log: [...this.log],
      observations: [...this.observations],
      fixes: this.fixes.map(({ id, timeS, pos }) => ({ id, timeS, pos })),
      aground: this.sim.aground,
      ended: this.ended,
    };
  }

  /** Reveals the truth. Only available once the voyage is over. */
  debrief(): Debrief {
    if (!this.ended) throw new Error('The debrief is only available after the voyage.');
    const fixes = this.fixes.map((f) => ({ ...f, errorNm: rhumbDistanceNm(f.pos, f.truePos) }));
    const meanErrorNm =
      fixes.length > 0 ? fixes.reduce((s, f) => s + f.errorNm, 0) / fixes.length : null;
    const { pos, radiusNm } = this.scenario.destination;
    const arrived = !this.sim.aground && rhumbDistanceNm(this.sim.pos, pos) <= radiusNm;

    let stars: Debrief['stars'] = 0;
    if (!this.sim.aground && meanErrorNm !== null) {
      if (meanErrorNm < 0.5) stars = 3;
      else if (meanErrorNm < 1) stars = 2;
      else if (meanErrorNm < 2) stars = 1;
      if (!arrived && stars > 1) stars = (stars - 1) as Debrief['stars'];
    }

    return {
      trueTrack: [...this.sim.track],
      finalTruePos: this.sim.pos,
      fixes,
      meanErrorNm,
      arrived,
      aground: this.sim.aground,
      stars,
    };
  }
}
