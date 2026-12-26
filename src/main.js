(function(){
const panels = /* @json content/use-cases.json */;
const usd = n => '$' + Math.round(n).toLocaleString('en-US');
function calc(){
  const g = k => Number(document.querySelector('[data-in="'+k+'"]').value) || 0;
  const spend=g('spend'), engineers=g('engineers'), rate=g('rate'), hours=g('hours'), triage=g('triage'), waste=g('waste'), price=g('price');
  const hoursBack = engineers*hours*4.33*triage/100, eng = hoursBack*rate, aws = spend*waste/100, monthly = eng+aws;
  const v = {spendFmt:usd(spend), engineers:engineers, rateFmt:usd(rate), hours:hours, triage:triage, waste:waste,
    hoursFmt:Math.round(hoursBack).toLocaleString('en-US'), engFmt:usd(eng), awsFmt:usd(aws), monthlyFmt:usd(monthly), annualFmt:usd(monthly*12),
    roiText: price>0 ? (monthly/price).toFixed(1)+'\u00d7' : 'Add price',
    paybackText: price>0 && monthly>0 ? Math.max(1, Math.round(price/(monthly/30)))+' days' : '\u2014'};
  document.querySelectorAll('[data-c]').forEach(el => { const k = el.getAttribute('data-c'); if (k in v) el.textContent = v[k]; });
}
document.querySelectorAll('[data-in]').forEach(el => el.addEventListener('input', calc));
function showTab(k){
  const p = panels[k];
  document.querySelector('[data-uc]').style.setProperty('--pc', p.color);
  document.querySelectorAll('[data-p]').forEach(el => { const f = el.getAttribute('data-p'); if (f in p && typeof p[f] === 'string') el.textContent = p[f]; });
  const b = document.getElementById('uc-benefits'); b.innerHTML = '';
  p.benefits.forEach(t => { const d = document.createElement('div'); d.style.cssText='display:flex;gap:12px;align-items:flex-start';
    const a = document.createElement('span'); a.style.cssText='color:'+p.color+';font-weight:700'; a.textContent='\u2192';
    const s = document.createElement('span'); s.style.fontWeight='600'; s.textContent=t; d.append(a,s); b.append(d); });
  const mock = document.getElementById('uc-mock'); mock.classList.remove('swap'); void mock.offsetWidth; mock.classList.add('swap');
  document.querySelectorAll('[data-tab]').forEach(btn => { const on = btn.getAttribute('data-tab') === k;
    btn.setAttribute('aria-selected', on ? 'true' : 'false');
    btn.style.cssText = on ? 'background: var(--text); color: var(--bg); border: 1px solid var(--text)' : 'background: transparent; color: var(--muted); border: 1px solid var(--border2)'; });
}
document.querySelectorAll('[data-tab]').forEach(btn => btn.addEventListener('click', () => showTab(btn.getAttribute('data-tab'))));
showTab('incidents'); calc();

/* Mobile menu */
const menuBtn = document.querySelector('.menu-btn'), pnav = document.getElementById('pnav');
const setMenu = open => { pnav.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', String(open)); menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); };
menuBtn.addEventListener('click', () => setMenu(!pnav.classList.contains('open')));
pnav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && pnav.classList.contains('open')) { setMenu(false); menuBtn.focus(); } });

/* Demo animation: six scenes on a loop. Pauses off screen, on the Pause button, and starts paused for reduced motion. */
(function demo(){
  const root = document.querySelector('[data-demo]'); if (!root) return;
  const scenes = [...root.querySelectorAll('.scene')], steps = [...root.querySelectorAll('.dstep')];
  const pp = root.querySelector('[data-demo-pp]'), pathEl = root.querySelector('[data-demo-path]');
  const durations = [4000, 4200, 4800, 4800, 3800, 5000];
  const paths = ['alarms', 'incidents/INC-2048', 'incidents/INC-2048/rca', 'incidents/INC-2048/rca', 'incidents/INC-2048', 'incidents'];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cur = -1, timer = null, sub = null, playing = !reduced, visible = false;

  const stopSub = () => { if (sub) { clearInterval(sub); sub = null; } };
  function extras(scene) {
    stopSub();
    const tick = scene.querySelector('[data-tick]'), sla = scene.querySelector('[data-sla]');
    if (tick) { const to = +tick.dataset.tick; if (reduced) { tick.textContent = to; return; }
      let n = 0; tick.textContent = '0'; sub = setInterval(() => { n++; tick.textContent = n; if (n >= to) stopSub(); }, 150); }
    if (sla) { let s = 14 * 60 + 59; const f = () => { sla.textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
      f(); if (!reduced) sub = setInterval(() => { s = Math.max(0, s - 1); f(); }, 1000); }
  }
  function show(i) {
    cur = i;
    scenes.forEach((s, j) => { s.classList.toggle('on', j === i); s.setAttribute('aria-hidden', String(j !== i)); });
    steps.forEach((b, j) => { b.classList.toggle('on', j === i); b.classList.toggle('done', j < i); b.setAttribute('aria-selected', String(j === i));
      b.style.setProperty('--dur', durations[j] + 'ms'); });
    pathEl.textContent = paths[i];
    extras(scenes[i]);
    schedule();
  }
  function schedule() {
    clearTimeout(timer); timer = null;
    if (playing && visible) timer = setTimeout(() => show((cur + 1) % scenes.length), durations[cur]);
  }
  function setPlaying(on) {
    playing = on; root.classList.toggle('paused', !on);
    pp.textContent = on ? 'Pause' : 'Play'; pp.setAttribute('aria-label', on ? 'Pause animation' : 'Play animation');
    if (on && cur >= 0) show(cur); else if (!on) { clearTimeout(timer); timer = null; }
  }
  steps.forEach((b, j) => b.addEventListener('click', () => show(j)));
  pp.addEventListener('click', () => setPlaying(!playing));
  // Restart the current scene when the demo scrolls back into view; stop the timer while it is off screen.
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(es => es.forEach(e => { visible = e.isIntersecting; if (visible) show(cur < 0 ? 0 : cur); else { clearTimeout(timer); timer = null; stopSub(); } }), { threshold: 0.35 }).observe(root);
  } else { visible = true; }
  show(reduced ? 3 : 0);
  setPlaying(playing);
})();

/* Motion */
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
  // Reveal headings and cards as each section scrolls into view (the hero stays static).
  const targets = document.querySelectorAll('section:not(#top) .kicker, section:not(#top) .h2, section:not(#top) .lead, section:not(#top) .card, section:not(#top) .flow > div, section:not(#top) .tile, section:not(#top) details, [data-count]');
  const seen = new Set();
  targets.forEach(el => {
    if ([...seen].some(p => p.contains(el))) return; // animate the outer element only
    seen.add(el); el.classList.add('rv');
    const sibs = [...el.parentElement.children].filter(c => seen.has(c));
    el.style.transitionDelay = Math.min(sibs.indexOf(el), 5) * 70 + 'ms';
  });
  const ro = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); } }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  seen.forEach(el => ro.observe(el));

  // Count up the metrics band.
  const counters = document.querySelectorAll('[data-count]');
  counters.forEach(el => { el.dataset.final = el.textContent; el.textContent = el.textContent.replace(/\d+/g, '0'); });
  const co = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; co.unobserve(e.target);
    const el = e.target, final = el.dataset.final, t0 = performance.now(), dur = 1400;
    const step = now => { const p = Math.min(1, (now - t0) / dur), k = 1 - Math.pow(1 - p, 3);
      el.textContent = final.replace(/\d+/g, n => Math.round(Number(n) * k)); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }), { threshold: 0.5 });
  counters.forEach(el => co.observe(el));

  // Highlight the agent rows in turn while "How it works" is on screen.
  const rows = [...document.querySelectorAll('.arow')]; let i = 0, timer = null;
  const tick = () => { rows.forEach((r, j) => r.classList.toggle('on', j === i)); i = (i + 1) % rows.length; };
  new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting && !timer) { tick(); timer = setInterval(tick, 1600); }
    else if (!e.isIntersecting && timer) { clearInterval(timer); timer = null; rows.forEach(r => r.classList.remove('on')); }
  })).observe(document.getElementById('platform'));
}
})();
