import type { Region, Scenario } from '../scenario';
import { plottingSheetRegion } from './plottingSheet';

/**
 * A fictional sound. Coordinates are in the open Atlantic so the geography is clearly invented.
 */
export const merrowSoundRegion: Region = {
  id: 'merrow-sound',
  name: 'Merrow Sound',
  chartBounds: { south: 47.4, north: 47.75, west: -14.3, east: -13.8 },
  variationDeg: -4,
  land: [
    {
      name: 'Mainland',
      polygon: [
        { lat: 47.69, lon: -14.3 },
        { lat: 47.684, lon: -14.24 },
        { lat: 47.695, lon: -14.2 },
        { lat: 47.672, lon: -14.15 },
        { lat: 47.69, lon: -14.1 },
        { lat: 47.68, lon: -14.05 },
        { lat: 47.66, lon: -14.0 },
        { lat: 47.64, lon: -13.95 },
        { lat: 47.62, lon: -13.9 },
        { lat: 47.58, lon: -13.87 },
        { lat: 47.54, lon: -13.855 },
        { lat: 47.5, lon: -13.85 },
        { lat: 47.5, lon: -13.8 },
        { lat: 47.75, lon: -13.8 },
        { lat: 47.75, lon: -14.3 },
      ],
    },
    {
      name: 'Skerrow Island',
      polygon: [
        { lat: 47.575, lon: -14.125 },
        { lat: 47.58, lon: -14.095 },
        { lat: 47.568, lon: -14.07 },
        { lat: 47.552, lon: -14.08 },
        { lat: 47.55, lon: -14.11 },
      ],
    },
  ],
  landmarks: [
    {
      id: 'merrow-head',
      name: 'Merrow Head Lt',
      kind: 'lighthouse',
      pos: { lat: 47.678, lon: -14.15 },
      visibleRangeNm: 14,
    },
    {
      id: 'skerrow',
      name: 'Skerrow Beacon',
      kind: 'beacon',
      pos: { lat: 47.566, lon: -14.097 },
      visibleRangeNm: 8,
    },
    {
      id: 'st-brannoc',
      name: 'St Brannoc Spire',
      kind: 'spire',
      pos: { lat: 47.69, lon: -14.06 },
      visibleRangeNm: 10,
    },
    {
      id: 'gull-tower',
      name: 'Gull Haven Water Tower',
      kind: 'tower',
      pos: { lat: 47.65, lon: -13.93 },
      visibleRangeNm: 10,
    },
  ],
};

/** Prototype voyage: Port Merrow to Gull Haven. */
export const merrowSound: Scenario = {
  ...merrowSoundRegion,
  id: 'merrow-sound-1',
  title: 'Merrow Sound: Passage to Gull Haven',
  briefing:
    'You left Port Merrow and took a departure fix at 08:00 off the south-west entrance of the ' +
    'sound. Take the boat to the fairway off Gull Haven, about 16 nm to the north-east. ' +
    'There is no GPS. Keep a dead-reckoning plot, take bearings of charted marks when you can ' +
    'see them, and declare fixes on the chart. Skerrow Island lies close to the direct track.',
  seed: 20261128,
  start: { lat: 47.45, lon: -14.25 },
  destination: { name: 'Gull Haven fairway', pos: { lat: 47.625, lon: -13.935 }, radiusNm: 0.75 },
  startClockMin: 8 * 60,
  deviation: { a: 0.5, b: 2, c: -1 },
  vessel: { maxSpeedKn: 7 },
  forecast: { current: { setDeg: 340, driftKn: 0.5 }, leewayDeg: -3 },
  truth: {
    current: { setDeg: 335, driftKn: 0.8 },
    leewayDeg: -3,
    logError: 0.05,
    helmSigmaDeg: 2,
    bearingSigmaDeg: 1,
  },
};

export const REGIONS: Record<string, Region> = {
  [merrowSoundRegion.id]: merrowSoundRegion,
  [plottingSheetRegion.id]: plottingSheetRegion,
};

/** Fairway off Gull Haven, used as a destination by daily templates. */
export const GULL_HAVEN_FAIRWAY = {
  name: 'Gull Haven fairway',
  pos: { lat: 47.625, lon: -13.935 },
};
