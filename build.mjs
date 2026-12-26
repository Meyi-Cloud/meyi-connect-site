// Builds index.html from the files in src/.
//
//   node build.mjs          write index.html
//   node build.mjs --check  exit 1 if index.html is not up to date with src/
//
// Directives, resolved relative to src/ and nested as deep as needed:
//   <!-- @include path -->   in HTML: insert a file
//   /* @include path */     in CSS or JS: insert a file
//   /* @json path */        in JS: insert a JSON file as a value
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const src = join(root, 'src');
const target = join(root, 'index.html');
const banner = '<!-- Built from src/ by build.mjs. Edit the files in src/, then run: node build.mjs -->\n';

const read = (rel, chain) => {
  const file = resolve(src, rel);
  if (!file.startsWith(src)) throw new Error(`${rel}: outside src/`);
  if (!existsSync(file)) throw new Error(`${rel}: not found (included from ${chain.at(-1) ?? 'build'})`);
  if (chain.includes(rel)) throw new Error(`include loop: ${[...chain, rel].join(' -> ')}`);
  return readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
};

const expand = (rel, chain = []) =>
  read(rel, chain)
    .replace(/<!-- @include (\S+) -->|\/\* @include (\S+) \*\//g, (_, a, b) =>
      expand(a ?? b, [...chain, rel]).replace(/\n$/, ''))
    .replace(/\/\* @json (\S+) \*\//g, (_, p) => {
      const text = read(p, [...chain, rel]);
      try { return JSON.stringify(JSON.parse(text), null, 2); }
      catch (e) { throw new Error(`${p}: invalid JSON: ${e.message}`); }
    });

const page = expand('page.html');
const html = page.replace(/^(<!doctype html>\n)/i, `$1${banner}`);

if (process.argv.includes('--check')) {
  const current = existsSync(target) ? readFileSync(target, 'utf8').replace(/\r\n/g, '\n') : '';
  if (current !== html) {
    console.error('index.html is out of date. Run: node build.mjs');
    process.exit(1);
  }
  console.log('index.html is up to date.');
} else {
  writeFileSync(target, html);
  console.log(`Built index.html (${(Buffer.byteLength(html) / 1024).toFixed(1)} KB)`);
}
