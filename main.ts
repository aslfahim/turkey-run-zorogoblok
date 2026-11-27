// Cornfield Maze — a turkey escape game for turkey-run-game-01 (Node 22,
// standard library only). The playable game is the static files under game/
// (index.html plus its ES modules, no library and no network request), and
// this program hands it in: it copies game/ and screenshots/ from beside
// this file into the output directory and writes dossier.json there with the
// vendored make.fun library, which is the summary the judge reads.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

if (!existsSync(join(repoRoot, 'game', 'index.html'))) {
  throw new Error('game/index.html is missing — nothing to hand in');
}
mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

// The gate's own caps, so this program refuses an entry the scorer would
// refuse: at most 4 screenshots, each at most 256 KiB; game/ at most 993
// files and 48 MiB in all, no path under it over 1000 bytes; the dossier's
// source text capped at 160 KiB.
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

const dossierBytes = statSync(join(outputDir, 'dossier.json')).size;
console.log(`handed in game/ + screenshots/ to ${outputDir} (dossier.json ${dossierBytes} bytes)`);
