import { describe, expect, it } from 'vitest';
import { merrowSound } from './scenarios/merrowSound';
import { formatClock, Voyage } from './voyage';

describe('Voyage', () => {
  it('formats the ship clock', () => {
    expect(formatClock(8 * 60, 0)).toBe('08:00');
    expect(formatClock(8 * 60, 95 * 60)).toBe('09:35');
    expect(formatClock(23 * 60 + 30, 3600)).toBe('00:30');
  });

  it('keeps the truth hidden until the voyage ends', () => {
    const v = new Voyage(merrowSound);
    v.setOrders({ compassCourse: 55, speedKn: 6 });
    v.advance(30);
    expect(() => v.debrief()).toThrow();
    const view = v.view();
    expect(view).not.toHaveProperty('pos');
    expect(JSON.stringify(view)).not.toContain('truePos');
  });

  it('logs orders and runs', () => {
    const v = new Voyage(merrowSound);
    v.setOrders({ compassCourse: 55, speedKn: 6 });
    v.advance(60);
    const view = v.view();
    expect(view.clock).toBe('09:00');
    expect(view.log.map((e) => e.remark)).toEqual([
      'Departure fix taken. Log set to 0.0.',
      'New orders: steer 055°C at 6 kn.',
      'Ran 60 min.',
    ]);
    expect(view.logReading).toBe(6.3);
  });

  it('scores declared fixes against the truth', () => {
    const v = new Voyage(merrowSound);
    v.setOrders({ compassCourse: 55, speedKn: 6 });
    v.advance(60);
    const fix = v.declareFix(merrowSound.start); // a deliberately bad fix
    v.end();
    const d = v.debrief();
    expect(d.fixes).toHaveLength(1);
    expect(d.fixes[0]?.id).toBe(fix.id);
    expect(d.fixes[0]?.errorNm).toBeGreaterThan(5);
    expect(d.stars).toBe(0);
    expect(d.trueTrack.length).toBe(121);
  });

  it('refuses bearings on marks that are out of sight', () => {
    const v = new Voyage(merrowSound);
    expect(() => v.takeBearing('merrow-head')).toThrow(/not in sight/);
  });

  it('ends the voyage when running aground', () => {
    const v = new Voyage(merrowSound);
    v.setOrders({ compassCourse: 30, speedKn: 7 });
    v.advance(6 * 60);
    expect(v.view().aground).toBe(true);
    expect(v.view().ended).toBe(true);
    expect(() => {
      v.advance(10);
    }).toThrow();
  });
});
