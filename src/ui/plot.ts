import type { KitItem } from '../core/challenge/types';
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

export type Tool = 'pan' | 'line' | 'dividers' | 'dr' | 'point' | 'erase';

export interface ToolInfo {
  id: Tool;
  label: string;
  key: string;
  hint: string;
}

/** Point tool: places the answer (daily) or a fix (voyage). Label and hint are set per screen. */
export const TOOL_INFO: Record<Tool, ToolInfo> = {
  pan: {
    id: 'pan',
    label: 'Pan',
    key: 'p',
    hint: 'Drag to move the chart. Scroll or pinch to zoom.',
  },
  line: {
    id: 'line',
    label: 'Pencil',
    key: 'l',
    hint: 'Drag to draw a line. Lines snap to charted marks; hold Shift to draw freely.',
  },
  dividers: {
    id: 'dividers',
    label: 'Dividers',
    key: 'v',
    hint: 'Drag between two points to measure the distance.',
  },
  dr: { id: 'dr', label: 'DR +', key: 'd', hint: 'Tap to mark a DR position.' },
  point: { id: 'point', label: 'Fix ○', key: 'f', hint: 'Tap to mark a position.' },
  erase: { id: 'erase', label: 'Eraser', key: 'e', hint: 'Tap a line or mark to remove it.' },
};

/** How the pencil behaves, depending on the kit. */
export interface LineAids {
  angle: 'snap' | 'readout' | 'none';
  distance: 'snap' | 'readout' | 'none';
}

export const FULL_AIDS: LineAids = { angle: 'snap', distance: 'snap' };

export function aidsForKit(kit: readonly KitItem[]): LineAids {
  return {
    angle: kit.includes('plotter') ? 'snap' : kit.includes('protractor') ? 'readout' : 'none',
    distance: kit.includes('scale-rule') ? 'snap' : 'none',
  };
}

/** Fixed chart annotations from the briefing (departure fix, DR, destination). */
export interface ChartMark {
  pos: LatLon;
  label: string;
  kind: 'fix' | 'dr' | 'destination';
  /** Destination circle radius in nm. */
  radiusNm?: number;
}

/** Positions placed by the player through the point tool. */
export interface Pin {
  id: number;
  pos: LatLon;
  label: string;
  kind: 'fix' | 'answer' | 'pending';
  erasable: boolean;
}

/** What the reveal shows: the truth and how far off the player was. */
export interface Reveal {
  track: LatLon[];
  points: { pos: LatLon; label: string }[];
  errors: { a: LatLon; b: LatLon }[];
}
