import type { Region } from '../scenario';

/**
 * An empty plotting sheet in the open ocean, used for celestial puzzles: only the latitude
 * and longitude scales, no land and no marks.
 */
export const plottingSheetRegion: Region = {
  id: 'ocean-sheet',
  name: 'Plotting sheet, North Atlantic',
  chartBounds: { south: 44.8, north: 45.2, west: -31.3, east: -30.7 },
  variationDeg: 0,
  land: [],
  landmarks: [],
};
