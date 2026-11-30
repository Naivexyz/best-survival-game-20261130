// Emberfall Vale — a make.fun best-survival-game entry (Node 22, standard
// library only). The game is plain static files under game/ (index.html plus
// ES modules, no library, no network request) and 3-4 screenshots under
// screenshots/ (the first by name is the cover). This program hands them in:
// it copies game/ and screenshots/ from beside this file into the output
// directory and writes /output/dossier.json with the vendored make.fun
// library, which is the summary the judge reads.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Copy the game and its screenshots into the output directory first, so the
// dossier is built from exactly what is handed in.
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: text_max_bytes shapes the dossier's bytes, the
// rest refuse an entry the scorer would refuse (more than 4 screenshots or
// one over 256 KiB; more than 993 files in game/ or 48 MiB of game files).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(listProblems(out));
  process.exitCode = 1;
}

// A short plain-language list of what is wrong, for a local run: the counts
// and sizes buildDossier checks, so a refusal names the file that broke it.
function listProblems(dir: string): string {
  const lines: string[] = [];
  const gameDir = join(dir, 'game');
  let files = 0;
  let bytes = 0;
  const walk = (d: string): void => {
    for (const entry of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (entry.isFile()) {
        files += 1;
        bytes += statSync(p).size;
      }
    }
  };
  try {
    walk(gameDir);
    lines.push(`game/: ${files} files, ${bytes} bytes`);
    const index = join(gameDir, 'index.html');
    if (existsSync(index)) lines.push(`game/index.html: ${statSync(index).size} bytes`);
  } catch {
    lines.push('game/: cannot be read');
  }
  try {
    const shots = readdirSync(join(dir, 'screenshots'))
      .filter((n) => !n.startsWith('.'))
      .sort();
    lines.push(`screenshots/: ${shots.length} file(s): ${shots.join(', ')}`);
    for (const name of shots) {
      lines.push(`  ${name}: ${statSync(join(dir, 'screenshots', name)).size} bytes (max ${DOSSIER_MAX_BYTES})`);
    }
  } catch {
    lines.push('screenshots/: cannot be read');
  }
  lines.push(`caps: at most ${DOSSIER_MAX_IMAGES} screenshots, 993 game files, 48 MiB of game files`);
  return lines.join('\n');
}
