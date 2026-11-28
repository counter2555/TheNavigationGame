import { keyedUniform } from '../noise';
import type { Capability, KitItem } from './types';

export interface KitItemInfo {
  label: string;
  provides: Capability[];
  /** What the item does on the chart. */
  description: string;
}

export const KIT_ITEMS: Record<KitItem, KitItemInfo> = {
  plotter: {
    label: 'Plotter',
    provides: ['draw-bearing'],
    description: 'Lines show their true direction and snap to whole degrees.',
  },
  protractor: {
    label: 'Protractor',
    provides: ['draw-bearing'],
    description: 'Lines show their true direction, but you have to hit the angle yourself.',
  },
  'scale-rule': {
    label: 'Scale rule',
    provides: ['measure-distance'],
    description: 'Lines show their length and snap to 0.1 nm.',
  },
  dividers: {
    label: 'Dividers',
    provides: ['measure-distance'],
    description: 'Measure the distance between two points without drawing.',
  },
};

export const ALL_KIT_ITEMS = Object.keys(KIT_ITEMS) as KitItem[];

function covers(kit: readonly KitItem[], needed: readonly Capability[]): boolean {
  return needed.every((cap) => kit.some((item) => KIT_ITEMS[item].provides.includes(cap)));
}

/**
 * Draw today's kit: each item may be "lost overboard", but only if every capability the
 * challenge needs is still covered by another item. Deterministic for a seed.
 */
export function drawKit(
  seed: number,
  needed: readonly Capability[],
  dropChance: number,
): { kit: KitItem[]; missing: KitItem[] } {
  const kit = [...ALL_KIT_ITEMS];
  const missing: KitItem[] = [];
  for (const item of ALL_KIT_ITEMS) {
    if (keyedUniform(seed, 'kit', item) >= dropChance) continue;
    const without = kit.filter((k) => k !== item);
    if (covers(without, needed)) {
      kit.splice(kit.indexOf(item), 1);
      missing.push(item);
    }
  }
  return { kit, missing };
}

export function kitCovers(kit: readonly KitItem[], needed: readonly Capability[]): boolean {
  return covers(kit, needed);
}
