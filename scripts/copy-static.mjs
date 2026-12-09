import { cp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = join(root, 'dist');
const manifest = join(root, '.site-output');
const builtEntries = await readdir(output);
const previousEntries = new Set((await readFile(manifest, 'utf8')).split('\n').filter(Boolean));
const rootEntries = new Set(await readdir(root));

for (const entry of previousEntries) {
  if (entry === '.' || entry === '..' || entry !== basename(entry)) {
    throw new Error(`Invalid static output entry: ${entry}`);
  }
}

for (const entry of builtEntries) {
  if (rootEntries.has(entry) && !previousEntries.has(entry)) {
    throw new Error(`Static output would overwrite a source entry: ${entry}`);
  }
}

const ownedEntries = new Set([...previousEntries, ...builtEntries]);
await writeFile(manifest, `${[...ownedEntries].sort().join('\n')}\n`);

for (const entry of ownedEntries) {
  await rm(join(root, entry), { recursive: true, force: true });
}

for (const entry of builtEntries) {
  await cp(join(output, entry), join(root, entry), { recursive: true });
}

await writeFile(manifest, `${builtEntries.sort().join('\n')}\n`);
