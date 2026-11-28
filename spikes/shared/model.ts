import { normalizeDeg } from '../../src/core/angle';

export interface Point {
  x: number;
  y: number;
}

/** Chart scale for the spike: 20 SVG units per nautical mile, north is up. */
export const PX_PER_NM = 20;
export const CHART = { width: 600, height: 400 } as const;
export const LIGHTHOUSE: Point = { x: 470, y: 80 };
export const START: Point = { x: 120, y: 330 };

export function bearingDeg(from: Point, to: Point): number {
  return normalizeDeg((Math.atan2(to.x - from.x, from.y - to.y) * 180) / Math.PI);
}

export function distanceNm(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y) / PX_PER_NM;
}

/** Convert a pointer position to SVG user coordinates. */
export function svgPoint(svg: SVGSVGElement, clientX: number, clientY: number): Point {
  const ctm = svg.getScreenCTM();
  if (!ctm) return { x: 0, y: 0 };
  const p = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
  return { x: p.x, y: p.y };
}

export interface ShipState {
  timeH: number;
  pos: Point;
}

/** Stand-in for the simulation core: state lives outside the UI framework. */
export function createVoyage(start: Point, headingDeg: number, speedKn: number) {
  let state: ShipState = { timeH: 0, pos: start };
  const listeners = new Set<() => void>();
  const rad = (headingDeg * Math.PI) / 180;

  return {
    get: (): ShipState => state,
    subscribe(fn: () => void): () => void {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    setTime(timeH: number): void {
      const d = speedKn * timeH * PX_PER_NM;
      state = {
        timeH,
        pos: { x: start.x + d * Math.sin(rad), y: start.y - d * Math.cos(rad) },
      };
      listeners.forEach((fn) => {
        fn();
      });
    },
  };
}

export type Voyage = ReturnType<typeof createVoyage>;

export function formatTime(timeH: number): string {
  const totalMin = Math.round(timeH * 60);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `+${String(h)}h ${String(m).padStart(2, '0')}m`;
}
