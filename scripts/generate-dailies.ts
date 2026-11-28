/**
 * Generates and validates daily puzzles into public/daily/NNNN.json.
 *
 * Published puzzles are never overwritten (pass --force to replace them), so engine changes
 * cannot change a puzzle that players may already have seen.
 *
 * Usage: npm run dailies -- [count=60] [--force]
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { generateDaily, validateChallenge } from '../src/core/challenge/generate';
import { puzzleFileName } from '../src/core/daily';

const args = process.argv.slice(2);
const force = args.includes('--force');
const count = Number(args.find((a) => /^\d+$/.test(a)) ?? 60);
const outDir = join(import.meta.dirname, '..', 'public', 'daily');
mkdirSync(outDir, { recursive: true });

let written = 0;
let kept = 0;
for (let n = 1; n <= count; n++) {
  const file = join(outDir, puzzleFileName(n));
  if (existsSync(file) && !force) {
    kept++;
    continue;
  }
  const challenge = generateDaily(n);
  const problems = validateChallenge(challenge);
  if (problems.length > 0) {
    console.error(`#${String(n)} is invalid:\n  ${problems.join('\n  ')}`);
    process.exit(1);
  }
  writeFileSync(file, `${JSON.stringify(challenge, null, 2)}\n`);
  written++;
}

writeFileSync(join(outDir, 'manifest.json'), `${JSON.stringify({ latest: count }, null, 2)}\n`);
console.log(
  `Daily puzzles: ${String(written)} written, ${String(kept)} kept, ${String(count)} available.`,
);
