// Fails the build if the page ships more JavaScript than agreed, or if required export files are missing.
//   initial JS: scripts referenced by out/index.html (gzip)       budget  INITIAL_KB
//   largest lazy chunk (the three.js scene) (gzip)                 budget  LAZY_KB
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

// About 165 KB of the initial JS is the Next.js + React 19 runtime itself; the page code is the rest.
const INITIAL_KB = 190, LAZY_KB = 220;
const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'out');
const fail = msg => { console.error(`budget: ${msg}`); process.exitCode = 1; };

for (const f of ['index.html', '404.html', 'robots.txt', 'sitemap.xml']) if (!existsSync(join(out, f))) fail(`out/${f} is missing`);

const html = readFileSync(join(out, 'index.html'), 'utf8');
const gz = p => gzipSync(readFileSync(p)).length / 1024;
const initial = [...new Set([...html.matchAll(/src="(\/_next\/static\/[^"]+\.js)"/g)].map(m => m[1]))];
const initialKb = initial.reduce((n, src) => n + gz(join(out, src)), 0);

const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const chunks = walk(join(out, '_next', 'static')).filter(p => p.endsWith('.js'));
const initialSet = new Set(initial.map(s => join(out, s)));
const lazy = chunks.filter(p => !initialSet.has(p)).map(p => ({ p, kb: gz(p) })).sort((a, b) => b.kb - a.kb);
const lazyKb = lazy[0]?.kb ?? 0;

console.log(`budget: initial JS ${initialKb.toFixed(1)} KB gzip (${initial.length} files, limit ${INITIAL_KB})`);
console.log(`budget: largest lazy chunk ${lazyKb.toFixed(1)} KB gzip (limit ${LAZY_KB})`);
if (initialKb > INITIAL_KB) fail(`initial JS over budget`);
if (lazyKb > LAZY_KB) fail(`lazy chunk over budget`);
if (/three/i.test(initial.join(' '))) fail('three.js is in the initial bundle; it must load lazily');
