import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkgDir = join(root, 'node_modules', 'stockfish');
const srcDir = existsSync(join(pkgDir, 'bin')) ? join(pkgDir, 'bin') : join(pkgDir, 'src');
const outDir = join(root, 'public', 'stockfish');

mkdirSync(outDir, { recursive: true });

const files = readdirSync(srcDir);
const liteSingleJs = files.find((f) => /lite-single.*\.js$/.test(f));
const liteSingleWasm = files.find((f) => /lite-single.*\.wasm$/.test(f));

if (!liteSingleJs || !liteSingleWasm) {
  throw new Error(`Could not locate lite-single Stockfish files in ${srcDir}`);
}

copyFileSync(join(srcDir, liteSingleJs), join(outDir, 'stockfish.js'));
copyFileSync(join(srcDir, liteSingleWasm), join(outDir, 'stockfish.wasm'));

console.log(`Synced Stockfish WASM: ${liteSingleJs} + ${liteSingleWasm} -> public/stockfish/`);
