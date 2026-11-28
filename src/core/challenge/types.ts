import type { LatLon } from '../geo';

/** Version of the puzzle file format. Bump when the shape changes. */
export const CHALLENGE_FORMAT = 3;

/** Plotting tools that can be in or out of today's kit. */
export type KitItem = 'plotter' | 'protractor' | 'scale-rule' | 'dividers';

/** What a challenge needs the player to be able to do. */
export type Capability = 'draw-bearing' | 'measure-distance';

export type Discipline = 'dr' | 'bearings' | 'distance-off' | 'range' | 'sun' | 'stars';

export type Difficulty = 1 | 2 | 3 | 4;

interface TaskBase {
  id: string;
  prompt: string;
  /** Error at which the answer still counts as expert level. */
  tolerance: number;
  /** Shown after the answer: why this is the right answer. */
  explanation: string;
}

export interface PositionTask extends TaskBase {
  type: 'position';
  truth: LatLon;
  /** Label for the true position on the chart, e.g. "True position 10:00". */
  truthLabel: string;
}

export interface DirectionTask extends TaskBase {
  type: 'direction';
  truth: number;
  /** T (true), M (magnetic) or C (compass). */
  reference: 'T' | 'M' | 'C';
}

export interface DistanceTask extends TaskBase {
  type: 'distance';
  /** Nautical miles. */
  truth: number;
}

export type Task = PositionTask | DirectionTask | DistanceTask;

export type Answer =
  | { type: 'position'; pos: LatLon }
  | { type: 'direction'; deg: number }
  | { type: 'distance'; nm: number };

export interface LogRow {
  time: string;
  /** Course steered by the steering compass, or null for a remark-only row. */
  compassCourse: number | null;
  /** Log reading in nm, or null if not read. */
  logNm: number | null;
  remark: string;
}

export interface ObservationRow {
  time: string;
  /** Name of the charted mark. */
  mark: string;
  /** Pre-formatted reading, e.g. "047°M" or "30° on the starboard bow". */
  reading: string;
  /** Structured value of the reading, so the reference solver can use exactly what players see. */
  kind: 'magnetic-bearing' | 'bow-angle';
  value: number;
  /** For bow angles: which side the mark is on. */
  side?: 'port' | 'starboard';
}

/** A straight pencil line the "Draw" hint puts on the chart for the player. */
export interface HelperLine {
  a: LatLon;
  b: LatLon;
}

interface ClueBase {
  time: string;
  text: string;
  /** What the Draw hint puts on the chart. */
  lines: HelperLine[];
}

/**
 * One piece of information in a simple daily, always in degrees true. The structured values
 * let the reference solver use exactly what the player sees.
 */
export type Clue =
  | (ClueBase & { kind: 'leg'; course: number; distanceNm: number })
  | (ClueBase & { kind: 'bearing'; mark: string; bearing: number })
  | (ClueBase & { kind: 'range'; mark: string; bearing: number; distanceNm: number })
  /** Noon sun: latitude = 90° − altitude + declination. */
  | (ClueBase & { kind: 'noon-sun'; altitude: number; declination: number })
  /** Polaris: latitude = altitude (already corrected). */
  | (ClueBase & { kind: 'polaris'; altitude: number })
  /** Intercept method: from the AP, go the intercept toward (+) or away (−) along the azimuth. */
  | (ClueBase & { kind: 'intercept'; body: string; azimuth: number; interceptNm: number });

export interface KnownPosition {
  label: string;
  pos: LatLon;
  kind: 'fix' | 'dr';
}

/** One daily puzzle. Stored as a static JSON file and identical for every player. */
export interface Challenge {
  format: typeof CHALLENGE_FORMAT;
  id: number;
  /** Local calendar date of the puzzle, yyyy-mm-dd. */
  date: string;
  /** Engine version that generated the file. */
  engine: string;
  template: string;
  seed: number;
  difficulty: Difficulty;
  disciplines: Discipline[];
  title: string;
  regionId: string;
  briefing: string;
  knownPositions: KnownPosition[];
  /** Plain-language clues (simple dailies). Empty for classic puzzles. */
  clues: Clue[];
  /** Tries for the (single) position task. Classic multi-task puzzles use 1. */
  maxTries: number;
  log: LogRow[];
  observations: ObservationRow[];
  /** Deviation card rows (ship's head by steering compass → deviation, east positive). */
  deviationCard: { heading: number; deviation: number }[];
  kit: KitItem[];
  missing: KitItem[];
  conditions: string[];
  tasks: Task[];
  /** Expert walkthrough, one step per entry. */
  solution: string[];
}
