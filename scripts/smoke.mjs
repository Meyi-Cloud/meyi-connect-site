// Smoke test for the static export in out/: serves it like CloudFront does (scripts/serve.mjs) and checks
// what visitors, crawlers and share previews depend on. Exits non-zero on the first failed check.
//
//   node scripts/smoke.mjs                       # test out/ locally (run after npm run build)
//   node scripts/smoke.mjs https://<domain>      # test a deployed site (used by release.sh after upload)
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const remote = process.argv[2]?.replace(/\/$/, '');
const PORT = 4174;
const base = remote || `http://localhost:${PORT}`;

let server = null, failed = 0, warned = 0;
const ok = (cond, msg) => { console.log(`${cond ? '  ok ' : '  FAIL'} ${msg}`); if (!cond) failed++; };
const soft = (cond, msg) => { console.log(`${cond ? '  ok ' : '  warn'} ${msg}`); if (!cond) warned++; }; // reported, not fatal
const get = async (path, init) => {
  const r = await fetch(base + path, { redirect: 'manual', ...init });
  return { status: r.status, headers: r.headers, body: init?.method === 'HEAD' ? '' : await r.text() };
};

try {
  if (!remote) {
    server = spawn(process.execPath, [join(root, 'scripts', 'serve.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
    for (let i = 0; i < 50; i++) { try { await fetch(base + '/robots.txt'); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
  }
  console.log(`smoke: ${base}`);

  const home = await get('/');
  ok(home.status === 200, `GET / returns 200 (got ${home.status})`);
  const h = home.body;
  ok(/<title>[^<]{10,70}<\/title>/.test(h), 'has a <title> of 10–70 characters');
  const desc = h.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '';
  ok(desc.length >= 50 && desc.length <= 160, `meta description is 50–160 characters (${desc.length})`);
  ok(/<link rel="canonical" href="https:\/\/[^"]+"/.test(h), 'has a canonical URL');
  ok((h.match(/<h1[\s>]/g) || []).length === 1, 'has exactly one <h1>');
  ok(h.includes('Your AWS, watched 24x7 by AI agents.'), 'hero heading is in the server HTML');
  ok(/<html[^>]* lang="en"/.test(h), 'declares lang="en"');

  const og = h.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
  ok(!!og && /og:image:width" content="1200"/.test(h) && /og:image:height" content="630"/.test(h), 'og:image is set with 1200×630 size');
  if (og) {
    const img = await get(new URL(og).pathname, { method: 'HEAD' });
    const size = Number(img.headers.get('content-length') || 0);
    ok(img.status === 200, `og:image file is served (${img.status})`);
    ok(size > 0 && size < 300_000, `og:image is under 300 KB for WhatsApp previews (${Math.round(size / 1024)} KB)`);
  }

  const ld = h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
  let types = [];
  try { types = JSON.parse(ld)['@graph'].map(n => n['@type']); } catch { /* reported below */ }
  ok(['Organization', 'SoftwareApplication', 'FAQPage'].every(t => types.includes(t)), `structured data parses (${types.join(', ') || 'none'})`);

  const missing = await get('/this-page-does-not-exist');
  ok(missing.status === 404, `unknown path returns 404 (got ${missing.status})`);
  ok(missing.body.includes('noindex'), '404 page is noindex');

  const robots = await get('/robots.txt');
  ok(robots.status === 200 && /Sitemap: https:\/\//.test(robots.body), 'robots.txt is served and points to the sitemap');
  const sitemap = await get('/sitemap.xml');
  ok(sitemap.status === 200 && sitemap.body.includes('<loc>'), 'sitemap.xml is served');

  for (const a of ['/assets/favicon.svg', '/assets/apple-touch-icon.png', '/assets/meyi-connect-product-tour-poster.webp']) {
    ok((await get(a, { method: 'HEAD' })).status === 200, `${a} is served`);
  }

  if (remote) { // security headers come from a CloudFront response headers policy (recommended; see README)
    soft(/max-age=\d+/.test(home.headers.get('strict-transport-security') || ''), 'HSTS header present');
    soft(!!home.headers.get('content-security-policy'), 'Content-Security-Policy header present');
    soft((home.headers.get('x-content-type-options') || '') === 'nosniff', 'X-Content-Type-Options: nosniff');
    soft(/DENY|SAMEORIGIN/.test(home.headers.get('x-frame-options') || ''), 'X-Frame-Options set');
  }
} catch (err) {
  ok(false, `smoke test crashed: ${err.message}`);
} finally {
  // Wait for the local server to stop before exiting (calling process.exit() mid-shutdown crashes Node on Windows).
  if (server) await new Promise(r => { server.once('exit', r); server.kill(); });
}

console.log(failed ? `smoke: ${failed} check(s) failed` : `smoke: all checks passed${warned ? ` (${warned} warning(s))` : ''}`);
process.exitCode = failed ? 1 : 0;
