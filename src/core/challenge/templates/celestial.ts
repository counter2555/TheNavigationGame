import { angleDiff, formatBearing, normalizeDeg, toRad } from '../../angle';
import { rhumbBearing, rhumbDestination, rhumbDistanceNm, type LatLon } from '../../geo';
import { keyedInt, keyedNormal, keyedPick, keyedRange } from '../../noise';
import { parseIsoDate } from '../../daily';
import { plottingSheetRegion } from '../../scenarios/plottingSheet';
import type { Clue, HelperLine } from '../types';
import {
  clock,
  findMark,
  fmtPos,
  isOpenWater,
  leastSquaresFix,
  randomPoint,
  type ChallengeTemplate,
} from './common';
import { bearingLine, build } from './simple';

/** e.g. 52.2383 → "52°14.3′" */
export function fmtDegMin(deg: number): string {
  const tenths = Math.round(Math.abs(deg) * 600);
  const d = Math.floor(tenths / 600);
  const m = (tenths - d * 600) / 10;
  return `${deg < 0 ? '−' : ''}${String(d)}°${m.toFixed(1).padStart(4, '0')}′`;
}

/** Round to a tenth of a minute of arc, as a sextant or almanac would give it. */
const roundTenthMinute = (deg: number): number => Math.round(deg * 600) / 600;

/** Approximate solar declination for a date (good to a few tenths of a degree). */
export function sunDeclination(isoDate: string): number {
  const { y, m, d } = parseIsoDate(isoDate);
  const dayOfYear = (Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 86_400_000;
  return 23.44 * Math.sin((2 * Math.PI * (284 + dayOfYear)) / 365);
}

/** An east–west line across the chart at the given latitude. */
function latitudeLine(lat: number, bounds: { west: number; east: number }): HelperLine {
  return { a: { lat, lon: bounds.west }, b: { lat, lon: bounds.east } };
}

/** Where a bearing line from a mark crosses a latitude (rhumb line, so latitude changes linearly). */
function crossLatitude(mark: LatLon, bearingToMark: number, lat: number): LatLon | null {
  const theta = bearingToMark + 180;
  const c = Math.cos(toRad(theta));
  if (Math.abs(c) < 0.2) return null;
  const dist = ((lat - mark.lat) * 60) / c;
  return dist > 0 ? rhumbDestination(mark, theta, dist) : null;
}

function latitudeFromClue(clue: Clue): number | null {
  if (clue.kind === 'noon-sun') return 90 - clue.altitude + clue.declination;
  if (clue.kind === 'polaris') return clue.altitude;
  return null;
}

// --- Latitude by noon sun or Polaris, crossed with a bearing --------------------------------

export const simpleLatitude: ChallengeTemplate = {
  id: 'simple-latitude',
  needs: [],

  generate(ctx, attempt) {
    const { seed, region } = ctx;
    const key = (...k: (string | number)[]) => ['slat', attempt, ...k];
    const truth = randomPoint(region, seed, ...key('pos'));
    if (!isOpenWater(region, truth, 0.8)) return null;

    // A mark whose bearing line cuts the latitude line at a good angle.
    const marks = region.landmarks.filter((l) => {
      if (rhumbDistanceNm(truth, l.pos) > l.visibleRangeNm) return false;
      return Math.abs(Math.cos(toRad(rhumbBearing(truth, l.pos)))) >= 0.5;
    });
    if (marks.length === 0) return null;
    const mark = keyedPick(seed, marks, ...key('mark'));
    const body = keyedPick(seed, ['sun', 'polaris'] as const, ...key('body'));

    let latClue: Clue;
    let time: string;
    if (body === 'sun') {
      time = clock(12 * 60 + keyedInt(seed, 5, 40, ...key('t')));
      const declination = roundTenthMinute(sunDeclination(ctx.date));
      const altitude = roundTenthMinute(
        90 - truth.lat + declination + keyedNormal(seed, 0.25 / 60, 'sextant', 'sun'),
      );
      const lat = 90 - altitude + declination;
      latClue = {
        kind: 'noon-sun',
        time,
        altitude,
        declination,
        text:
          `Noon sight: the sun was due south at an altitude of ${fmtDegMin(altitude)}. ` +
          `Its declination today is ${declination >= 0 ? 'N' : 'S'} ${fmtDegMin(Math.abs(declination))}.`,
        lines: [latitudeLine(lat, region.chartBounds)],
      };
    } else {
      time = clock(keyedInt(seed, 111, 129, ...key('t')) * 10);
      const altitude = roundTenthMinute(
        truth.lat + keyedNormal(seed, 0.3 / 60, 'sextant', 'polaris'),
      );
      latClue = {
        kind: 'polaris',
        time,
        altitude,
        text: `Polaris, the Pole Star, stood ${fmtDegMin(altitude)} above the horizon (already corrected).`,
        lines: [latitudeLine(altitude, region.chartBounds)],
      };
    }

    const bearing =
      Math.round(
        normalizeDeg(rhumbBearing(truth, mark.pos) + keyedNormal(seed, 0.7, 'brg', mark.id)),
      ) % 360;
    const brgClue: Clue = {
      kind: 'bearing',
      time,
      mark: mark.name,
      bearing,
      text: `${mark.name} bears ${formatBearing(bearing)}.`,
      lines: [bearingLine(mark.pos, bearing, rhumbDistanceNm(truth, mark.pos))],
    };

    const lat = latitudeFromClue(latClue);
    const expert = lat === null ? null : crossLatitude(mark.pos, bearing, lat);
    if (!expert) return null;
    const expertError = rhumbDistanceNm(expert, truth);
    const latText = fmtDegMin(lat ?? 0);

    return build(ctx, {
      template: this.id,
      title: body === 'sun' ? 'Noon sight and a bearing' : 'Polaris and a bearing',
      disciplines: [body === 'sun' ? 'sun' : 'stars', 'bearings'],
      briefing:
        body === 'sun'
          ? 'At local noon the sun stands due south. Then your latitude = 90° − the sun’s altitude + its declination (north is plus). Draw that latitude as an east–west line (start the pencil on the side scale) and cross it with the bearing.'
          : 'Polaris stands almost exactly above the North Pole, so its altitude is your latitude. Draw that latitude as an east–west line (start the pencil on the side scale) and cross it with the bearing.',
      time,
      clues: [latClue, brgClue],
      knownPositions: [],
      truth,
      tolerance: Math.max(0.25, Math.ceil(expertError * 1.5 * 20) / 20),
      explanation: `Your latitude was ${latText}N. Where that line crosses the bearing from ${mark.name}, there was the ship.`,
      solution: [
        body === 'sun' && latClue.kind === 'noon-sun'
          ? `Latitude = 90° − ${fmtDegMin(latClue.altitude)} ${latClue.declination >= 0 ? '+' : '−'} ${fmtDegMin(Math.abs(latClue.declination))} (${latClue.declination >= 0 ? 'north declination is added' : 'south declination is subtracted'}) = ${latText}N.`
          : `Latitude = altitude of Polaris = ${latText}N.`,
        `Start the pencil on the latitude scale at the side of the chart and slide it to ${latText}N.`,
        `${brgClue.text} Draw the line from the mark on ${formatBearing(bearing + 180)}.`,
        `They cross at ${fmtPos(expert)}.`,
      ],
    });
  },

  solve(challenge, region) {
    const latClue = challenge.clues.find((c) => latitudeFromClue(c) !== null);
    const brg = challenge.clues.find((c) => c.kind === 'bearing');
    const lat = latClue ? latitudeFromClue(latClue) : null;
    if (lat === null || brg?.kind !== 'bearing') throw new Error('Incomplete puzzle');
    const pos = crossLatitude(findMark(region, brg.mark).pos, brg.bearing, lat);
    if (!pos) throw new Error('Lines do not cross');
    return [{ type: 'position', pos }];
  },
};

// --- Star fix with the intercept method -----------------------------------------------------

const STARS = [
  'Vega',
  'Arcturus',
  'Capella',
  'Deneb',
  'Altair',
  'Sirius',
  'Rigel',
  'Aldebaran',
  'Spica',
  'Regulus',
  'Antares',
  'Procyon',
] as const;

/** The line of position for an intercept: through the intercept point, at right angles. */
function interceptLines(ap: LatLon, azimuth: number, interceptNm: number): HelperLine[] {
  const foot = rhumbDestination(
    ap,
    interceptNm >= 0 ? azimuth : azimuth + 180,
    Math.abs(interceptNm),
  );
  const lop = {
    a: rhumbDestination(foot, azimuth + 90, 5),
    b: rhumbDestination(foot, azimuth - 90, 5),
  };
  return Math.abs(interceptNm) >= 0.05 ? [{ a: ap, b: foot }, lop] : [lop];
}

export const simpleStars: ChallengeTemplate = {
  id: 'simple-stars',
  needs: [],
  region: plottingSheetRegion,

  generate(ctx, attempt) {
    const { seed, difficulty } = ctx;
    const region = plottingSheetRegion;
    const key = (...k: (string | number)[]) => ['sst', attempt, ...k];
    const truth = randomPoint(region, seed, ...key('pos'));
    if (!isOpenWater(region, truth, 4)) return null;

    // Assumed position: a round position a few miles away, as navigators choose it.
    const offset = rhumbDestination(
      truth,
      keyedRange(seed, 0, 360, ...key('ap-brg')),
      keyedRange(seed, 2, 5, ...key('ap-dist')),
    );
    const ap = { lat: Math.round(offset.lat * 60) / 60, lon: Math.round(offset.lon * 60) / 60 };
    if (!isOpenWater(region, ap, 2)) return null;

    const count = 3;
    const azimuths: number[] = [];
    for (let i = 0; i < count; i++) azimuths.push(keyedInt(seed, 0, 71, ...key('az', i)) * 5);
    for (let i = 0; i < count; i++) {
      for (let j = i + 1; j < count; j++) {
        const d = Math.abs(angleDiff(azimuths[i] ?? 0, azimuths[j] ?? 0)) % 180;
        if (Math.min(d, 180 - d) < 40) return null;
      }
    }
    const names = [...STARS];
    const stars = azimuths.map((_, i) => {
      const name = keyedPick(seed, names, ...key('star', i));
      names.splice(names.indexOf(name), 1);
      return name;
    });

    const toTruthBrg = rhumbBearing(ap, truth);
    const toTruthDist = rhumbDistanceNm(ap, truth);
    const sigma = difficulty >= 3 ? 0.35 : 0.25;
    const clues: Clue[] = azimuths.map((azimuth, i) => {
      const exact = toTruthDist * Math.cos(toRad(toTruthBrg - azimuth));
      const interceptNm = Math.round((exact + keyedNormal(seed, sigma, 'sextant', i)) * 10) / 10;
      const star = stars[i] ?? 'Star';
      return {
        kind: 'intercept',
        time: '',
        body: star,
        azimuth,
        interceptNm,
        text: `${star}: azimuth ${formatBearing(azimuth)}, intercept ${Math.abs(interceptNm).toFixed(1)} nm ${interceptNm >= 0 ? 'toward' : 'away'}.`,
        lines: interceptLines(ap, azimuth, interceptNm),
      };
    });
    const time = clock(keyedInt(seed, 114, 126, ...key('t')) * 10);
    for (const c of clues) c.time = time;

    const expert = solveIntercepts(ap, clues);
    const expertError = rhumbDistanceNm(expert, truth);

    return build(ctx, {
      template: this.id,
      title: 'Three-star fix at twilight',
      disciplines: ['stars'],
      briefing:
        'Evening twilight in mid-ocean: no land, only stars and a sharp horizon. You have worked out three star sights against the assumed position (AP) on the chart. For each star, go from the AP along its azimuth for the intercept distance (the opposite way if it says “away”), then draw a line at right angles. Where the lines meet, there you are.',
      time,
      clues,
      knownPositions: [{ label: 'AP', pos: ap, kind: 'dr' }],
      truth,
      tolerance: Math.max(0.3, Math.ceil(expertError * 1.5 * 20) / 20),
      explanation:
        'Each star gives a line of position at right angles to its azimuth. Three lines make a small triangle; the ship is inside or close to it.',
      solution: [
        ...clues.map((c) =>
          c.kind === 'intercept'
            ? `${c.body}: from the AP, ${Math.abs(c.interceptNm).toFixed(1)} nm towards ${formatBearing(c.interceptNm >= 0 ? c.azimuth : c.azimuth + 180)}, then a line ${formatBearing(c.azimuth + 90)}/${formatBearing(c.azimuth + 270)}.`
            : '',
        ),
        `The lines meet near ${fmtPos(expert)}.`,
      ],
    });
  },

  solve(challenge) {
    const ap = challenge.knownPositions[0]?.pos;
    if (!ap) throw new Error('No AP');
    return [{ type: 'position', pos: solveIntercepts(ap, challenge.clues) }];
  },
};

function solveIntercepts(ap: LatLon, clues: readonly Clue[]): LatLon {
  return leastSquaresFix(
    clues.flatMap((c) => {
      if (c.kind !== 'intercept') return [];
      const foot = rhumbDestination(
        ap,
        c.interceptNm >= 0 ? c.azimuth : c.azimuth + 180,
        Math.abs(c.interceptNm),
      );
      return [{ mark: foot, trueBearing: c.azimuth + 90 }];
    }),
  );
}
