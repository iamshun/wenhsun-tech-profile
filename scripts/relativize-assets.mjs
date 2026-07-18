import { readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';

const root = new URL('../dist/', import.meta.url).pathname;

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await walk(full));
    else if (entry.isFile() && entry.name.endsWith('.html')) files.push(full);
  }
  return files;
}

function prefixFor(file) {
  const fromDir = dirname(file);
  let prefix = relative(fromDir, root).replaceAll('\\', '/');
  if (!prefix) return './';
  if (!prefix.endsWith('/')) prefix += '/';
  return prefix;
}

const files = await walk(root);
for (const file of files) {
  const prefix = prefixFor(file);
  let html = await readFile(file, 'utf8');
  html = html
    .replaceAll('href="/_astro/', `href="${prefix}_astro/`)
    .replaceAll('src="/_astro/', `src="${prefix}_astro/`)
    .replaceAll('src="/scripts/', `src="${prefix}scripts/`)
    .replaceAll('href="/"', `href="${prefix}"`)
    .replaceAll('href="/og.svg"', `href="${prefix}og.svg"`)
    .replaceAll('content="/og.svg"', `content="${prefix}og.svg"`)
    .replaceAll('content="/og.png"', `content="${prefix}og.png"`);
  await writeFile(file, html);
  console.log(`relativized ${relative(root, file) || 'index.html'} -> ${prefix}`);
}
