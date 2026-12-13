// Bannerfall Tactics entrypoint: copy game/ and screenshots/ into the output
// directory and write the dossier the judge reads. Node 22 standard library only.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function emptyDirectory(dir: string): void {
  // Empty the contents only — never remove the output directory itself.
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
    return;
  }
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function copyTree(name: string): void {
  const source = join(repoRoot, name);
  if (!existsSync(source)) {
    throw new Error(`Bannerfall Tactics: missing ${name}/ beside main.ts`);
  }
  cpSync(source, join(outputDir, name), { recursive: true });
  console.log(`  copied ${name}/ (${readdirSync(source).length} top-level entries)`);
}

emptyDirectory(outputDir);
copyTree('game');
copyTree('screenshots');

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
if (dossier.length > 1.5 * 1024 * 1024) {
  throw new Error(`Bannerfall Tactics: dossier.json is ${dossier.length} bytes, over the 1.5 MiB gate`);
}
writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log(`Bannerfall Tactics: wrote game, screenshots and dossier.json (${dossier.length} bytes) to ${outputDir}`);
