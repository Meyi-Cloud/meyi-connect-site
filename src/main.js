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
  // Fill each slider's track up to its value.
  document.querySelectorAll('input[type=range][data-in]').forEach(r => { const p = (r.value - r.min) / (r.max - r.min) * 100; r.style.setProperty('--p', p + '%'); });
}
document.querySelectorAll('[data-in]').forEach(el => el.addEventListener('input', calc));
function showTab(k){
  const p = panels[k];
  document.querySelector('[data-uc]').style.setProperty('--pc', p.color);
  document.querySelectorAll('[data-p]').forEach(el => { const f = el.getAttribute('data-p'); if (f in p && typeof p[f] === 'string') el.textContent = p[f]; });
  const b = document.getElementById('uc-benefits'); b.innerHTML = '';
  p.benefits.forEach(t => { const d = document.createElement('div'); d.className = 'uc-benefit';
    const a = document.createElement('span'); a.className = 'chk'; a.setAttribute('aria-hidden', 'true'); a.textContent = '\u2713';
    const s = document.createElement('span'); s.textContent = t; d.append(a, s); b.append(d); });
  document.querySelectorAll('#uc-mock, .uc-copy').forEach(el => { el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap'); });
  document.querySelectorAll('[data-tab]').forEach(btn => { const on = btn.getAttribute('data-tab') === k;
    btn.setAttribute('aria-selected', on ? 'true' : 'false'); btn.classList.toggle('on', on); });
}
document.querySelectorAll('[data-tab]').forEach(btn => btn.addEventListener('click', () => showTab(btn.getAttribute('data-tab'))));
showTab('incidents'); calc();

/* Theme toggle: saves the choice; with no saved choice, follows the system setting live. */
(function theme(){
  const btn = document.querySelector('[data-theme-toggle]'), meta = document.querySelector('meta[name="theme-color"]');
  const root = document.documentElement, mq = window.matchMedia('(prefers-color-scheme: light)');
  const apply = t => { root.setAttribute('data-theme', t);
    btn.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#05070d' : '#ffffff'); };
  apply(root.getAttribute('data-theme') || 'dark');
  btn.addEventListener('click', () => { const t = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('meyi-theme', t); } catch (e) {} apply(t); });
  const sys = () => { let saved = null; try { saved = localStorage.getItem('meyi-theme'); } catch (e) {} if (!saved) apply(mq.matches ? 'light' : 'dark'); };
  if (mq.addEventListener) mq.addEventListener('change', sys);
})();

/* Sticky nav state, reading progress and the back-to-top button */
(function scroll(){
  const head = document.querySelector('[data-head]'), bar = document.querySelector('.progress i');
  const top = document.querySelector('[data-to-top]'), ring = top && top.querySelector('.tt-prog'), pct = top && top.querySelector('.tt-pct');
  let queued = false, shown = false;
  const update = () => { queued = false; const y = window.scrollY, max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? Math.min(1, y / max) : 0;
    head.classList.toggle('scrolled', y > 12); if (bar) bar.style.transform = 'scaleX(' + p + ')';
    if (!top) return;
    // Show after the first screen. Hidden, it is out of the tab order.
    const show = y > innerHeight * 0.8;
    if (show !== shown) { shown = show; top.classList.toggle('show', show); top.tabIndex = show ? 0 : -1; }
    ring.style.strokeDashoffset = 100 - p * 100;
    pct.textContent = Math.round(p * 100) + '%';
    top.classList.toggle('done', p > 0.985);
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener('resize', update);
  update();
  if (!top) return;
  top.addEventListener('click', () => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    top.classList.remove('launch'); void top.offsetWidth; top.classList.add('launch');
    setTimeout(() => top.classList.remove('launch'), 650);
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    // Keyboard users land at the top of the page, not on a button that is about to hide.
    const brand = document.querySelector('.site-head .brand'); if (brand) brand.focus({ preventScroll: true });
  });
})();

/* Spotlight that follows the pointer on cards */
if (window.matchMedia('(hover: hover)').matches) {
  document.addEventListener('pointermove', e => {
    const c = e.target.closest && e.target.closest('.card'); if (!c) return;
    const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });
}

/* Mobile menu */
const menuBtn = document.querySelector('.menu-btn'), pnav = document.getElementById('pnav');
const setMenu = open => { pnav.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', String(open)); menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); };
menuBtn.addEventListener('click', () => setMenu(!pnav.classList.contains('open')));
pnav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && pnav.classList.contains('open')) { setMenu(false); menuBtn.focus(); } });

/* Book a demo: every [data-book] link opens the scheduler dialog. Without <dialog> support, the link goes to the booking page. */
(function book(){
  const dlg = document.querySelector('[data-book-dialog]');
  if (!dlg || typeof dlg.showModal !== 'function') return;
  const frame = dlg.querySelector('.book-frame'), iframe = frame.querySelector('iframe'), slow = dlg.querySelector('.book-slow');
  const done = dlg.querySelector('.book-done'), reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let slowTimer = null, opener = null;
  // The HubSpot scheduler loads on first open only, so the page itself stays light and sets no HubSpot cookies until then.
  const load = () => {
    if (iframe.src) return;
    iframe.addEventListener('load', () => { frame.classList.add('loaded'); clearTimeout(slowTimer); }, { once: true });
    iframe.src = iframe.dataset.src;
    slowTimer = setTimeout(() => { slow.hidden = false; }, 9000);
  };
  const open = () => {
    if (dlg.open) return;
    load(); done.hidden = true; dlg.classList.remove('closing');
    opener = document.activeElement;
    document.documentElement.classList.add('book-open');
    dlg.showModal();
    dlg.querySelector('.book-title').focus(); // start at the heading, not on a link
  };
  const close = () => {
    if (!dlg.open || dlg.classList.contains('closing')) return;
    const finish = () => { dlg.classList.remove('closing'); dlg.close(); };
    if (reduced.matches) return finish();
    dlg.classList.add('closing'); setTimeout(finish, 240);
  };
  dlg.addEventListener('close', () => { document.documentElement.classList.remove('book-open'); if (opener && opener.focus) opener.focus(); });
  dlg.addEventListener('cancel', e => { e.preventDefault(); close(); }); // Esc: animate out too
  dlg.addEventListener('click', e => { if (e.target === dlg) close(); }); // click on the backdrop
  dlg.querySelectorAll('[data-book-close]').forEach(b => b.addEventListener('click', close));
  document.querySelectorAll('[data-book]').forEach(a => a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button > 0) return; // let "open in new tab" work
    e.preventDefault(); a.focus(); open();
  }));
  // HubSpot tells the page when a meeting is booked; show the confirmation. Only the flag is read, not the visitor's details.
  addEventListener('message', e => {
    let host = ''; try { host = new URL(e.origin).hostname; } catch (_) { return; }
    if (!/(^|\.)hubspot\.com$/.test(host) || !e.data || !e.data.meetingBookSucceeded) return;
    done.hidden = false; done.querySelector('.book-done-title').focus();
  });
})();

/* Demo section: switch between the product tour video and the interactive walkthrough. */
(function media(){
  const tabs = [...document.querySelectorAll('[data-media]')]; if (!tabs.length) return;
  const vid = document.querySelector('[data-vid] video'), cover = document.querySelector('[data-vid-play]');
  function select(tab, focus) {
    tabs.forEach(t => {
      const on = t === tab, panel = document.getElementById(t.getAttribute('aria-controls'));
      t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
      if (on && panel.hidden) { panel.hidden = false; panel.classList.remove('swap'); void panel.offsetWidth; panel.classList.add('swap'); }
      if (!on) panel.hidden = true;
    });
    if (tab.dataset.media !== 'tour' && vid) vid.pause();
    if (focus) tab.focus();
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', e => {
      const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!k) return;
      e.preventDefault(); select(tabs[(i + k + tabs.length) % tabs.length], true);
    });
  });
  if (!vid) return;
  // With JavaScript, show a large play button over the poster; the native controls appear once it plays.
  vid.controls = false; cover.hidden = false;
  const play = () => { vid.controls = true; cover.hidden = true; vid.play().catch(() => { cover.hidden = false; }); };
  cover.addEventListener('click', play);
  vid.addEventListener('play', () => { cover.hidden = true; vid.controls = true; });
  vid.addEventListener('ended', () => { cover.querySelector('.vid-cta').textContent = 'Watch again'; cover.hidden = false; vid.controls = false; });
  // Pause when the video is scrolled out of view.
  if ('IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting && !vid.paused) vid.pause(); }), { threshold: 0.2 }).observe(vid);
  // The hero's "Watch the tour" link opens the tour tab and starts playing after the scroll.
  document.querySelectorAll('[data-play-tour]').forEach(a => a.addEventListener('click', () => {
    select(tabs.find(t => t.dataset.media === 'tour'));
    setTimeout(play, 700);
  }));
})();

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
  const targets = document.querySelectorAll(['.kicker', '.h2', '.lead', '.card', '.flow > div', '.metric', '.wtile', '.faq details', '.badge-panel', '.demo', '.tabrail', '.label'].map(s => 'main section:not(#top) ' + s).join(', '));
  const seen = new Set();
  targets.forEach(el => {
    if ([...seen].some(p => p.contains(el))) return; // animate the outer element only
    seen.add(el); el.classList.add('rv');
    const sibs = [...el.parentElement.children].filter(c => seen.has(c));
    el.style.transitionDelay = Math.min(sibs.indexOf(el), 5) * 70 + 'ms';
  });
  // After the reveal, drop the classes so hover effects use their own timing again.
  const pending = new Set(seen);
  const reveal = el => { if (!pending.delete(el)) return; el.classList.add('in'); ro.unobserve(el);
    setTimeout(() => { el.classList.remove('rv', 'in'); el.style.transitionDelay = ''; }, 1200); };
  const ro = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) reveal(e.target); }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  seen.forEach(el => ro.observe(el));
  // AWS badges rise in one by one. Only position and opacity move; the artwork itself is never altered.
  document.querySelectorAll('.badges').forEach(b => {
    [...b.children].forEach((img, i) => img.style.setProperty('--i', i));
    b.classList.add('anim');
    const show = () => { b.classList.add('show'); window.removeEventListener('scroll', check); bo.disconnect(); };
    const check = () => { if (b.getBoundingClientRect().top < innerHeight * 0.9) show(); };
    const bo = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) show(); }, { threshold: 0.4 });
    bo.observe(b); window.addEventListener('scroll', check, { passive: true });
  });
  // Safety net: anything a fast scroll or an anchor jump skipped past is revealed too.
  let sweepQueued = false;
  addEventListener('scroll', () => { if (sweepQueued || !pending.size) return; sweepQueued = true;
    requestAnimationFrame(() => { sweepQueued = false; pending.forEach(el => { if (el.getBoundingClientRect().top < innerHeight) reveal(el); }); }); }, { passive: true });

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
