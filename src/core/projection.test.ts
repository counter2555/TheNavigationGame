import { describe, expect, it } from 'vitest';
import { MercatorProjection } from './projection';

describe('MercatorProjection', () => {
  const proj = new MercatorProjection({ south: 47.4, north: 47.75, west: -14.3, east: -13.8 });

  it('maps the north-west corner to the origin', () => {
    const p = proj.toXY({ lat: 47.75, lon: -14.3 });
    expect(p.x).toBeCloseTo(0, 9);
    expect(p.y).toBeCloseTo(0, 9);
  });

  it('round-trips positions', () => {
    const pos = { lat: 47.5123, lon: -14.0456 };
    const back = proj.fromXY(proj.toXY(pos));
    expect(back.lat).toBeCloseTo(pos.lat, 9);
    expect(back.lon).toBeCloseTo(pos.lon, 9);
  });

  it('stretches latitude by about sec(lat), as a Mercator chart should', () => {
    const lonMinute = proj.toXY({ lat: 47.5, lon: -14.3 + 1 / 60 }).x;
    const a = proj.toXY({ lat: 47.5, lon: -14 }).y;
    const b = proj.toXY({ lat: 47.5 + 1 / 60, lon: -14 }).y;
    expect((a - b) / lonMinute).toBeCloseTo(1 / Math.cos((47.5 * Math.PI) / 180), 2);
  });
});
