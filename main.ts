// Hand-in program: copies game/ and screenshots/ to the output directory and writes
// dossier.json with the kit's buildDossier, byte for byte as the grader rebuilds it.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output: an absolute path is used
// as-is, a relative path resolves from the repository root, unset means /output.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));

function outputDir(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  if (!fromEnv) return '/output';
  return isAbsolute(fromEnv) ? fromEnv : resolve(repoRoot, fromEnv);
}

const out = outputDir();
mkdirSync(out, { recursive: true });

for (const part of ['game', 'screenshots']) {
  const src = join(repoRoot, part);
  if (!existsSync(src)) throw new Error(`missing ${part}/ in repository`);
  cpSync(src, join(out, part), { recursive: true });
}

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`dossier.json written (${Buffer.byteLength(dossier)} bytes) to ${out}`);
