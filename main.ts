// The entrypoint the grader runs (Node 22, standard library only): this repository's game is already
// the playable thing, so the program's one job is to hand it in. It copies game/ and screenshots/
// into /output (or $MAKEFUN_OUTPUT_DIR outside the grader) and writes dossier.json, the summary the
// judge reads, with the vendored make.fun library.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const game = join(here, 'game');
const shots = join(here, 'screenshots');

// The scorer's own limits, so a local run refuses what the sealed gate would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

if (!existsSync(game)) {
  console.error(`main.ts: ${game} is missing; the game is the repository's game/ directory`);
  process.exit(1);
}
if (!existsSync(shots)) {
  console.error(`main.ts: ${shots} is missing; the judge sees the game through its screenshots`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(game, join(out, 'game'), { recursive: true });
cpSync(shots, join(out, 'screenshots'), { recursive: true });

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`handed in: ${join(out, 'game')}, ${join(out, 'screenshots')}, ${join(out, 'dossier.json')} (${Buffer.byteLength(dossier)} bytes)`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: the dossier was refused: ${err.message}`);
    process.exit(1);
  }
  throw err;
}
