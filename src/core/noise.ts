import { createRng } from './rng';

/** 32-bit FNV-1a hash of a string. */
export function hashString(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * Keyed noise: the value depends only on the seed and the key, never on how many random
 * numbers were drawn before. Two players who take the same bearing at the same time get
 * exactly the same reading, whatever else they did first.
 */
export function keyedUniform(seed: number, ...key: (string | number)[]): number {
  return createRng(hashString(`${String(seed)}|${key.join('|')}`)).next();
}

/** Normally distributed keyed noise with mean 0. */
export function keyedNormal(seed: number, sd: number, ...key: (string | number)[]): number {
  const u = 1 - keyedUniform(seed, ...key, 'u');
  const v = keyedUniform(seed, ...key, 'v');
  return sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** Keyed uniform value in [min, max). */
export function keyedRange(
  seed: number,
  min: number,
  max: number,
  ...key: (string | number)[]
): number {
  return min + (max - min) * keyedUniform(seed, ...key);
}

/** Keyed integer in [min, max]. */
export function keyedInt(
  seed: number,
  min: number,
  max: number,
  ...key: (string | number)[]
): number {
  return Math.min(max, Math.floor(keyedRange(seed, min, max + 1, ...key)));
}

/** Keyed pick from a list. */
export function keyedPick<T>(seed: number, items: readonly T[], ...key: (string | number)[]): T {
  const item = items[keyedInt(seed, 0, items.length - 1, ...key)];
  if (item === undefined) throw new Error('keyedPick: empty list');
  return item;
}
