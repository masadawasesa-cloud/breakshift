// BREAKSHIFT — entry program (Node 22, standard library only).
//
// The game itself is the static site in game/ (open game/index.html in a
// desktop browser; it runs fully offline). This program is the hand-in:
// it copies game/ and screenshots/ into the output directory and writes
// dossier.json there with the vendored make.fun library, which is also
// where the competition's caps are enforced — at most 4 screenshots of
// at most 256 KiB each, at most 993 entries and 48 MiB under game/, no
// game/ path over 1000 bytes, index.html at most 1 MiB.
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts     # /output is the default
//   node serve.ts                           # play it on localhost:8080
//
// If the dossier build refuses the entry, every problem found is printed
// to stderr and the exit code is 1: run it locally before submitting,
// because the grader does not show you a failed run's output.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outDir, { recursive: true });
cpSync(join(root, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(root, 'screenshots'))) {
  cpSync(join(root, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, CAPS));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('BREAKSHIFT: no dossier written. Problems found:');
  for (const line of findProblems(outDir)) console.error('  - ' + line);
  console.error('First refusal from buildDossier: ' + err.message);
  process.exitCode = 1;
}

// Walk the copied tree and list every breach of the caps above, so a
// refused entry can be fixed in one pass instead of one refusal at a
// time. Only names and sizes are read, never file contents.
function findProblems(dir: string): string[] {
  const problems: string[] = [];
  const gameDir = join(dir, 'game');
  let entries = 0;
  let bytes = 0;
  let indexBytes = -1;
  const walk = (sub: string): void => {
    for (const e of readdirSync(sub === '' ? gameDir : join(gameDir, sub), { withFileTypes: true })) {
      const rel = sub === '' ? e.name : sub + '/' + e.name;
      entries++;
      if (Buffer.byteLength(rel) > (CAPS.game_path_max_bytes ?? 1000)) {
        problems.push(`game/${rel}: path over ${CAPS.game_path_max_bytes} bytes`);
      }
      if (e.isDirectory()) walk(rel);
      else if (e.isFile()) {
        const size = lstatSync(join(gameDir, rel)).size;
        bytes += size;
        if (rel === 'index.html') indexBytes = size;
      } else {
        problems.push(`game/${rel}: not a plain file or directory`);
      }
    }
  };
  if (!existsSync(gameDir)) problems.push('game/ is missing');
  else {
    walk('');
    if (entries > (CAPS.game_max_files ?? 993)) problems.push(`game/ holds ${entries} entries (max ${CAPS.game_max_files})`);
    if (bytes > (CAPS.game_max_bytes ?? 50331648)) problems.push(`game/ totals ${bytes} bytes (max ${CAPS.game_max_bytes})`);
    if (indexBytes < 0) problems.push('game/index.html is missing');
    else if (indexBytes > 1048576) problems.push(`game/index.html is ${indexBytes} bytes (max 1048576)`);
  }
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) problems.push('screenshots/ is missing');
  else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) problems.push('screenshots/ holds no image');
    if (shots.length > (CAPS.screenshots?.max ?? 4)) problems.push(`screenshots/ holds ${shots.length} files (max ${CAPS.screenshots?.max})`);
    for (const name of shots) {
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > (CAPS.screenshots?.max_bytes ?? 262144)) {
        problems.push(`screenshots/${name} is ${size} bytes (max ${CAPS.screenshots?.max_bytes})`);
      }
    }
  }
  return problems;
}
