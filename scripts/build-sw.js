import { copyFile, readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../dist/', import.meta.url));
async function walk(dir) {
  const result = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    result.push(...(entry.isDirectory() ? await walk(path) : [path]));
  }
  return result;
}
await copyFile(
  new URL('../node_modules/@fontsource/patrick-hand/LICENSE', import.meta.url),
  join(root, 'patrick-hand-LICENSE.txt'),
);
const paths = (await walk(root)).sort();
const hash = createHash('sha256');
for (const path of paths) hash.update(await readFile(path));
const files = [
  './',
  ...paths
    .map((p) => './' + relative(root, p).replaceAll('\\', '/'))
    .filter((p) => p !== './sw.js'),
];
const sw = join(root, 'sw.js');
await writeFile(
  sw,
  (await readFile(sw, 'utf8'))
    .replace('__BUILD_CACHE__', 'paper-pencil-games-' + hash.digest('hex').slice(0, 12))
    .replace('__BUILD_FILES__', JSON.stringify(files)),
);
