import { toDeg, toRad } from './angle';
import { mercatorPsi, type LatLon } from './geo';

export interface Point {
  x: number;
  y: number;
}

export interface Bounds {
  south: number;
  north: number;
  west: number;
  east: number;
}

/** Chart units per minute of longitude. */
const UNITS_PER_MIN = 20;

/** Mercator projection of a chart area into SVG units (x right, y down, north up). */
export class MercatorProjection {
  readonly width: number;
  readonly height: number;
  private readonly psiNorth: number;

  constructor(readonly bounds: Bounds) {
    this.psiNorth = mercatorPsi(toRad(bounds.north));
    this.width = (bounds.east - bounds.west) * 60 * UNITS_PER_MIN;
    this.height = this.toXY({ lat: bounds.south, lon: bounds.west }).y;
  }

  toXY(p: LatLon): Point {
    return {
      x: (p.lon - this.bounds.west) * 60 * UNITS_PER_MIN,
      y: toDeg(this.psiNorth - mercatorPsi(toRad(p.lat))) * 60 * UNITS_PER_MIN,
    };
  }

  fromXY(pt: Point): LatLon {
    const psi = this.psiNorth - toRad(pt.y / (60 * UNITS_PER_MIN));
    return {
      lat: toDeg(2 * Math.atan(Math.exp(psi)) - Math.PI / 2),
      lon: this.bounds.west + pt.x / (60 * UNITS_PER_MIN),
    };
  }
}
