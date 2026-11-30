// Ember Isle — make.fun entry hand-in (Node 22, standard library only).
//
// This program copies the game and its screenshots into the output directory
// and writes the dossier the judge reads, using the kit's vendored library.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(src, dest) {
  const stat = lstatSync(src);
  if (stat.isSymbolicLink()) throw new Error(`refusing to copy symlink: ${src}`);
  if (stat.isDirectory()) {
    mkdirSync(dest, { recursive: true });
    for (const entry of readdirSync(src)) copyTree(join(src, entry), join(dest, entry));
    return;
  }
  if (stat.isFile()) {
    copyFileSync(src, dest);
    return;
  }
  throw new Error(`refusing to copy special file: ${src}`);
}

// Every reason buildDossier could refuse, found by walking the output tree
// ourselves first — buildDossier stops at its first refusal, we list them all.
function findRefusals(dir) {
  const problems = [];
  const num = (v) => v.toLocaleString('en-US');
  const gameDir = join(dir, 'game');
  if (!existsSync(gameDir) || !lstatSync(gameDir).isDirectory()) {
    problems.push('dossier: game/ is missing or not a directory');
  } else {
    let entries = 0;
    let bytes = 0;
    const stack = [''];
    const seenIndex = { found: false, bytes: 0 };
    while (stack.length > 0) {
      const rel = stack.pop();
      const abs = rel === '' ? gameDir : join(gameDir, rel);
      for (const e of readdirSync(abs, { withFileTypes: true })) {
        const p = rel === '' ? e.name : `${rel}/${e.name}`;
        if (Buffer.byteLength(p) > CAPS.game_path_max_bytes) {
          problems.push(`dossier cap: game/${p} is a path of ${num(Buffer.byteLength(p))} bytes (max ${num(CAPS.game_path_max_bytes)})`);
        }
        entries++;
        const st = lstatSync(join(gameDir, p));
        if (st.isDirectory()) stack.push(p);
        else if (st.isFile()) {
          bytes += st.size;
          if (p === 'index.html') {
            seenIndex.found = true;
            seenIndex.bytes = st.size;
          }
        } else {
          problems.push(`dossier: game/${p} is a symbolic link or special file`);
        }
      }
    }
    if (entries > CAPS.game_max_files) problems.push(`dossier cap: game/ has ${num(entries)} entries (max ${num(CAPS.game_max_files)})`);
    if (bytes > CAPS.game_max_bytes) problems.push(`dossier cap: game/ files total ${num(bytes)} bytes (max ${num(CAPS.game_max_bytes)})`);
    if (!seenIndex.found) problems.push('dossier: game/index.html is missing');
    else if (seenIndex.bytes > 1048576) problems.push(`dossier cap: game/index.html is ${num(seenIndex.bytes)} bytes (max 1,048,576)`);
  }
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir) || !lstatSync(shotsDir).isDirectory()) {
    problems.push('dossier: screenshots/ is missing or not a directory');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) problems.push('dossier: screenshots/ holds no image');
    if (shots.length > CAPS.screenshots.max) problems.push(`dossier cap: screenshots/ has ${num(shots.length)} files (max ${num(CAPS.screenshots.max)})`);
    for (const name of shots) {
      const p = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`dossier: screenshots/${name}: bad name (letters, digits, . _ -, 1-128 chars)`);
      }
      if (lstatSync(p).size > CAPS.screenshots.max_bytes) {
        problems.push(`dossier cap: screenshots/${name} is ${num(lstatSync(p).size)} bytes (max ${num(CAPS.screenshots.max_bytes)})`);
      }
    }
  }
  return problems;
}

mkdirSync(outDir, { recursive: true });
copyTree(join(repoRoot, 'game'), join(outDir, 'game'));
if (existsSync(join(repoRoot, 'screenshots'))) {
  copyTree(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'));
} else {
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(outDir, CAPS);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  if (Buffer.byteLength(dossier) > DOSSIER_MAX_BYTES) {
    throw new Error(`dossier.json is ${Buffer.byteLength(dossier)} bytes (max ${DOSSIER_MAX_BYTES})`);
  }
  console.log(`dossier.json written (${Buffer.byteLength(dossier)} bytes, ${DOSSIER_MAX_IMAGES} images max)`);
} catch (err) {
  if (!(err instanceof DossierError) && !/dossier\.json is/.test(err.message)) throw err;
  const found = findRefusals(outDir);
  console.error(`main.ts: no dossier.json written: buildDossier refuses this entry${found.length ? ` (${found.length} reason${found.length === 1 ? '' : 's'})` : ''}:`);
  for (const line of found) console.error(`  ${line}`);
  console.error(`(buildDossier stopped at the first it met: ${err.message})`);
  process.exitCode = 1;
}
