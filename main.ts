// Canyon Courier — hand-in program (Node 22, standard library only).
//
// The game lives in this directory as plain static files (game/index.html and
// its ES modules, no library, no network request) plus 3-4 screenshots of the
// game itself. This program hands all of it in: it copies game/ and
// screenshots/ into the output directory and writes dossier.json there, the
// summary the judge reads, using the vendored make.fun library. It writes
// files and directories only — never changes modes, never deletes anything.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The repository root: the folder this file sits in.
const rootDir = fileURLToPath(new URL('.', import.meta.url));

// The grader gives us /output; a local run can point somewhere else.
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function copyTree(from, to) {
  if (!existsSync(from)) return;
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
copyTree(join(rootDir, 'game'), join(outputDir, 'game'));
copyTree(join(rootDir, 'screenshots'), join(outputDir, 'screenshots'));

// The dossier must be exactly what the library writes from the files above,
// inside the scorer's caps: at most 4 screenshots of 256 KiB, at most 993
// files and 48 MiB under game/, no path over 1000 bytes, dossier text capped
// at 160 KiB. The grader runs this program twice and both runs must write
// the same bytes, so nothing here depends on time, randomness or the machine.
writeFileSync(
  join(outputDir, 'dossier.json'),
  buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);
