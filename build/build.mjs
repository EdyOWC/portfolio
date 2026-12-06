import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { buildAll, hydrate, setBase } from './render.mjs';
import { createHash } from 'node:crypto';

const root = resolve(process.argv[2] || '.');
const dist = join(root, 'dist');

const data = JSON.parse(readFileSync(join(root, 'content.json'), 'utf8'));

// essays live in texts/<name>.md
const texts = {};
const textDir = join(root, 'texts');
if (existsSync(textDir)) {
  for (const f of readdirSync(textDir)) {
    if (f.endsWith('.md')) texts[f.replace(/\.md$/, '')] = readFileSync(join(textDir, f), 'utf8');
  }
}
hydrate(data, texts);

// BASE_PATH comes from the Pages workflow: '' on a custom domain,
// '/portfolio' on the github.io project URL.
setBase(process.env.BASE_PATH || data.site.basePath || '');

// Which referenced images actually exist? Knowing lets the templates pick a
// real photograph for the hero and skip <img> tags that would 404.
const has = (rel) => !!rel && existsSync(join(root, 'static', rel.replace(/^\//, '')));
data.pages.forEach(p => { p.hasCover = has(p.cover); });
data.site.assetExists = has;

if (existsSync(dist)) rmSync(dist, { recursive: true });
mkdirSync(dist, { recursive: true });

// copy static assets first so generated files can overwrite where needed
cpSync(join(root, 'static'), dist, { recursive: true });

/* stamp css/js with a short hash so a changed file is never served stale */
const stamp = (rel) => {
  const f = join(root, 'static', rel);
  if (!existsSync(f)) return '';
  return createHash('sha1').update(readFileSync(f)).digest('hex').slice(0, 8);
};
data.site.assetStamp = { css: stamp('assets/site.css'), js: stamp('assets/site.js') };

const files = buildAll(data);
for (const [path, contents] of Object.entries(files)) {
  const full = join(dist, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, contents, 'utf8');
}

/* Works that ship as their own finished page: drop the file in at the page's
   URL, and take the staging copy back out so it is only served once. */
let raw = 0;
for (const p of data.pages) {
  if (!p.rawPage) continue;
  const src = join(root, 'static', p.rawPage);
  if (!existsSync(src)) { console.warn(`! missing rawPage: ${p.rawPage}`); continue; }
  const full = join(dist, p.slug, 'index.html');
  mkdirSync(dirname(full), { recursive: true });
  cpSync(src, full);
  raw++;
}
if (existsSync(join(dist, 'raw'))) rmSync(join(dist, 'raw'), { recursive: true });

console.log(`built ${Object.keys(files).length + raw} files -> ${dist}`);
