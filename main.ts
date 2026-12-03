// Rhyme Riot — the hand-in program (Node 22, standard library only).
// The game is this directory's game/ folder, plain static files a desktop
// browser loads offline (game/index.html and its ES modules, no library and
// no network request). This program copies game/ and screenshots/ from
// beside this file to /output and writes /output/dossier.json, the summary
// the judge reads, with the vendored make.fun library.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files, in
// all, or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(
    join(out, 'dossier.json'),
    buildDossier(out, caps),
  );
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, err));
  process.exitCode = 1;
}

// Every refusal buildDossier would make of the handed-in tree, one line
// each, where buildDossier itself stops at the first: a cap with the path
// over it and what was measured, or another rule a file breaks. It reads
// only directory listings and each screenshot's first 8 bytes.
function refusalReport(dir: string, err: Error): string {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');
  const gameDir = join(dir, 'game');
  let entries = 0;
  let bytes = 0;
  let indexBytes = -1;
  const walk = (path: string, rel: string) => {
    for (const name of readdirSync(path)) {
      const child = join(path, name);
      const childRel = rel === '' ? name : `${rel}/${name}`;
      const stat = lstatSync(child);
      entries += 1;
      if (stat.isDirectory()) {
        walk(child, childRel);
      } else {
        bytes += stat.size;
        if (childRel === 'index.html') indexBytes = stat.size;
        if (Buffer.byteLength(childRel, 'utf8') > GAME_PATH_MAX_BYTES) {
          found.push(`game path over ${n(GAME_PATH_MAX_BYTES)} bytes: ${childRel}`);
        }
      }
    }
  };
  walk(gameDir, '');
  if (entries > 993) found.push(`game/ holds ${n(entries)} files and directories (cap 993)`);
  if (bytes > 50331648) found.push(`game/ holds ${n(bytes)} bytes (cap 48 MiB)`);
  if (indexBytes > INDEX_HTML_MAX_BYTES) found.push(`game/index.html is ${n(indexBytes)} bytes (cap ${n(INDEX_HTML_MAX_BYTES)})`);
  const shotsDir = join(dir, 'screenshots');
  if (existsSync(shotsDir)) {
    const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.'));
    if (shots.length > DOSSIER_MAX_IMAGES) found.push(`${n(shots.length)} screenshots (cap ${DOSSIER_MAX_IMAGES})`);
    for (const name of shots) {
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > 262144) found.push(`screenshots/${name} is ${n(size)} bytes (cap 256 KiB)`);
    }
  }
  found.push(`buildDossier refused: ${err.message}`);
  return found.join('\n');
}

// Referenced so the import does not read as unused.
void DOSSIER_MAX_BYTES;
