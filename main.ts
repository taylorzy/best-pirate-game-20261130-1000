import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const project = fileURLToPath(new URL('.', import.meta.url));
const destination = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');
const limits = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function copyReleaseTree(name: string) {
  const source = join(project, name);
  const target = join(destination, name);
  const distance = relative(source, target);
  if (!distance || (!isAbsolute(distance) && !distance.startsWith('..' + sep) && distance !== '..')) {
    throw new Error(`Release folder overlaps ${name}`);
  }
  if (existsSync(target) && readdirSync(target).length) {
    throw new Error(`Choose an empty output folder to avoid stale files in ${name}`);
  }
  cpSync(source, target, { recursive: true, errorOnExist: true, force: false });
}

function packageGame() {
  const pictures = readdirSync(join(project, 'screenshots'), { withFileTypes: true });
  if (pictures.length < 3 || pictures.length > limits.screenshots.max ||
      pictures.some(file => !file.isFile() || !/^[a-z0-9][a-z0-9._-]*\.(png|jpe?g)$/i.test(file.name))) {
    throw new Error('Select three or four browser captures in screenshots/ before packaging.');
  }
  mkdirSync(destination, { recursive: true });
  copyReleaseTree('game');
  copyReleaseTree('screenshots');
  const dossier = buildDossier(destination, limits);
  writeFileSync(join(destination, 'dossier.json'), dossier);
  console.log(`Packaged ${pictures.length} gameplay views at ${destination}`);
}

packageGame();
