// Lantern Coast Courier — entry program (Node 22, standard library only).
// The game is the static site under game/ beside this file; the program
// copies game/ and screenshots/ into $MAKEFUN_OUTPUT_DIR and writes
// dossier.json there with the vendored make.fun library, so the judge reads
// exactly the files a player opens in a desktop browser. Deterministic:
// same input tree, byte-identical output tree, every run.
import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR;
if (!out) {
  throw new Error('MAKEFUN_OUTPUT_DIR is not set; refusing to guess an output directory');
}

mkdirSync(out, { recursive: true });
try { chmodSync(out, 0o755); } catch { /* grader owns /output; never fail on its mode */ }

function copyTree(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  try { chmodSync(to, 0o755); } catch { /* see above */ }
  cpSync(from, to, { recursive: true });
  // Normalise modes so the grader (uid 65534) can read everything and two
  // runs produce identical trees regardless of the source umask.
  const walk = (dir: string): void => {
    for (const name of readdirSync(dir).sort()) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) {
        try { chmodSync(path, 0o755); } catch { /* best effort */ }
        walk(path);
      } else {
        try { chmodSync(path, 0o644); } catch { /* best effort */ }
      }
    }
  };
  walk(to);
}

copyTree(join(here, 'game'), join(out, 'game'));
if (existsSync(join(here, 'screenshots'))) {
  copyTree(join(here, 'screenshots'), join(out, 'screenshots'));
} else {
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  try { chmodSync(join(out, 'screenshots'), 0o755); } catch { /* best effort */ }
}

// Caps mirror the kit starter: at most 4 screenshots of 256 KiB, a bounded
// game tree, and a dossier text budget the judge can actually read.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const dossier = buildDossier(out, caps);
const dossierPath = join(out, 'dossier.json');
writeFileSync(dossierPath, dossier);
try { chmodSync(dossierPath, 0o644); } catch { /* best effort */ }
console.log(`Lantern Coast Courier: game, screenshots and dossier.json (${dossier.length} bytes) written to ${out}`);
