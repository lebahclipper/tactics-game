// Ember Banner — make.fun turn-based tactics entry (Node 22, standard library only).
// The game itself is the static site under game/ (canvas 2D, classic scripts,
// no network requests). This program hands it in: it copies game/ and
// screenshots/ beside this file into the output directory and writes
// dossier.json with the vendored make.fun library, exactly as the kit asks.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally: node serve.ts   then open the printed localhost address.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: 160 KiB of dossier text, at most 4 screenshots of
// 256 KiB each, and game/ bounded to 993 entries / 48 MiB / 1000-byte paths.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntryTree(): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
}

// Fail loudly before copying if the entry is incomplete, so a missing
// screenshot or a renamed index.html is caught locally, not by the gate.
function verifyEntryFiles(): void {
  const required = ['game/index.html', 'game/src/main.js', 'game/src/render.js', 'screenshots'];
  for (const rel of required) {
    if (!existsSync(join(here, rel))) {
      throw new Error('Ember Banner entry is missing ' + rel);
    }
  }
  const shots = readdirSync(join(here, 'screenshots'))
    .filter((name) => /\.(png|jpe?g)$/i.test(name) && !name.startsWith('.'));
  if (shots.length < 3 || shots.length > 4) {
    throw new Error('Ember Banner needs 3 or 4 screenshots, found ' + shots.length);
  }
}

verifyEntryFiles();
copyEntryTree();
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('Ember Banner: game/, screenshots/ and dossier.json written to ' + out);
} catch (err) {
  if (err instanceof DossierError) {
    console.error('Ember Banner: dossier refused — ' + err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
