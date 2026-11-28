import type { LatLon } from '../core/geo';

/** Player's pencil work on the chart. Pure UI state: the simulation never sees it. */
export interface PencilLine {
  id: number;
  a: LatLon;
  b: LatLon;
}

export interface DrMark {
  id: number;
  pos: LatLon;
  label: string;
}

export type Tool = 'pan' | 'ruler' | 'dr' | 'fix' | 'erase';

export const TOOLS: { id: Tool; label: string; key: string; hint: string }[] = [
  { id: 'pan', label: 'Pan', key: 'p', hint: 'Drag to move the chart. Scroll to zoom.' },
  {
    id: 'ruler',
    label: 'Ruler',
    key: 'r',
    hint: 'Drag to draw a pencil line. Snaps to 1° and 0.1 nm and to charted marks; hold Shift for free.',
  },
  { id: 'dr', label: 'DR +', key: 'd', hint: 'Click to plot a dead-reckoning position.' },
  {
    id: 'fix',
    label: 'Fix ○',
    key: 'f',
    hint: 'Click to declare where you are now. Fixes are scored after the voyage.',
  },
  { id: 'erase', label: 'Eraser', key: 'e', hint: 'Click a line, DR mark or fix to remove it.' },
];
