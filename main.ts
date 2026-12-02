// Tidebreak Harbor entrypoint (Node 22, standard library only).
// The game is the static site under game/: a desktop browser opens
// game/index.html and plays offline, no build step and no network request.
// This program hands the entry in: it copies game/ and screenshots/ beside
// this file into the output directory and writes dossier.json with the
// vendored make.fun library, exactly as the scorer rebuilds it.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play it locally with `node serve.ts`, then open http://localhost:8080.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function requireEntryFolders(): void {
  for (const folder of ['game', 'screenshots']) {
    if (!existsSync(join(repoRoot, folder))) {
      console.error(`main.ts: ${folder}/ is missing beside main.ts; the entry cannot be handed in`);
      process.exit(1);
    }
  }
  const shots = readdirSync(join(repoRoot, 'screenshots')).filter((name) => !name.startsWith('.'));
  if (shots.length < 3 || shots.length > 4) {
    console.error(`main.ts: screenshots/ holds ${shots.length} images; the bounty takes 3 or 4`);
    process.exit(1);
  }
}

requireEntryFolders();
mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });

// The scorer's caps for this bounty: only text_max_bytes shapes the dossier
// bytes; the rest make this program refuse what the scorer would refuse.
const scorerCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, scorerCaps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exit(1);
  }
  throw err;
}
