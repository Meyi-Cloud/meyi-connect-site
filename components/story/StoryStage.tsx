'use client';
// Sticky stage for the story: maps scroll position to story time, fades chapters, runs the clock and
// the sky colour, and drives the 3D scene. The scene (three.js) is imported only after the page has
// painted and only while the story is on screen.
//
// Rendering stops when the story scrolls out of view or the tab is hidden. With reduced motion the
// story snaps to whole chapters and the scene draws only when the chapter changes.
import { useEffect, useRef, type ReactNode } from 'react';
import { CHAPTERS, DAY_AT, TICKS, clamp, clockAt, ramp, skyAt } from './timeline';
import type { StoryScene } from './scene';

const HEADER = 72;

function webglOk() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}

export default function StoryStage({ children }: { children: ReactNode }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tagsRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef<HTMLDivElement>(null);
  const ticksRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = stageRef.current!, story = stage.parentElement!, root = document.documentElement;
    const chs = [...stage.querySelectorAll<HTMLElement>('.ch')];
    const ticks = [...ticksRef.current!.querySelectorAll<HTMLButtonElement>('button')];
    const still = matchMedia('(prefers-reduced-motion: reduce)');

    const span = () => Math.max(1, story.offsetHeight - innerHeight);
    const goal = () => clamp((scrollY - story.offsetTop) / span()) * (CHAPTERS - 1);

    // Page state for story position s: sky, ink colour, chapter opacity, clock, progress ticks.
    let lastCur = -1, lastDay: boolean | null = null;
    const page = (s: number) => {
      const day = s > DAY_AT;
      stage.style.setProperty('--sky', skyAt(s));
      if (day !== lastDay) {
        lastDay = day;
        const ink = day ? '#0a2463' : '#ffffff';
        stage.style.setProperty('--on', ink); root.style.setProperty('--head-ink', ink);
      }
      chs.forEach((c, i) => {
        // Fully visible until 0.42 from its own chapter, gone at the midpoint where the next takes over,
        // so there is no stretch of scroll with no text (the old 0.24–0.46 window left a blank gap).
        const o = 1 - ramp(Math.abs(s - i), 0.42, 0.5);
        c.style.opacity = String(o); c.toggleAttribute('data-off', o < 0.5);
      });
      timeRef.current!.textContent = clockAt(s);
      const cur = Math.round(s);
      ticks.forEach((b, i) => {
        b.style.setProperty('--f', clamp(s - i + 0.5) * 100 + '%');
        if (cur !== lastCur) { if (i === cur) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); }
      });
      lastCur = cur;
    };

    // Jump buttons under the clock
    const jumps = ticks.map((b, i) => {
      const go = () => scrollTo({ top: story.offsetTop + (span() * i) / (CHAPTERS - 1), behavior: still.matches ? 'auto' : 'smooth' });
      b.addEventListener('click', go);
      return () => b.removeEventListener('click', go);
    });

    // The 3D scene, loaded after first paint
    let scene: StoryScene | null = null, disposed = false;
    const load = () => {
      if (disposed) return;
      if (!webglOk()) { stage.classList.add('no-gl'); return; }
      import('./scene')
        .then(m => {
          if (disposed) return;
          scene = m.createScene({ canvas: canvasRef.current!, stage, tags: tagsRef.current! });
          stage.dataset.tier = scene.tier;
          stage.classList.add('gl-ready');
          lastDrawn = NaN;
          start();
        })
        .catch(err => { console.warn('3D view unavailable', err); stage.classList.add('no-gl'); });
    };
    const hasIdle = 'requestIdleCallback' in window; // missing in older Safari
    const idle = hasIdle ? requestIdleCallback(load, { timeout: 1500 }) : window.setTimeout(load, 300);

    // Loop: only while the story is on screen
    // Story time follows the scroll with an eased lag. The easing is time-based (not per frame), so a
    // slow device that drops frames stays just as close behind the scroll as a fast one.
    // While the scroll is still, only the ambient motion (patrolling agents, traffic dots) changes: draw that at
    // about 30 fps to save battery. While scrolling, draw every frame.
    const IDLE_MS = 1000 / 30 - 2;
    let s = goal(), raf = 0, running = false, lastDrawn = NaN, lastMs = 0, lastDrawMs = 0, lastPage = NaN;
    const loop = (ms: number) => {
      raf = requestAnimationFrame(loop);
      const g = goal(), calm = still.matches;
      const dt = lastMs ? Math.min(0.25, (ms - lastMs) / 1000) : 1 / 60; lastMs = ms;
      const k = 1 - Math.exp(-7 * dt); // about 0.11 per frame at 60 fps
      s = calm ? Math.round(g) : Math.abs(g - s) < 0.0005 ? g : s + (g - s) * k;
      if (s !== lastPage) { page(s); lastPage = s; } // no style writes while nothing moves
      if (scene && !document.hidden && (!calm || lastDrawn !== s)) {
        if (!calm && s === lastDrawn && ms - lastDrawMs < IDLE_MS) return; // idle: ~30 fps
        try { scene.draw(s, ms / 1000, calm); lastDrawn = s; lastDrawMs = ms; }
        catch (err) { console.warn('3D view stopped', err); scene.dispose(); scene = null; stage.classList.add('no-gl'); }
      }
    };
    const start = () => { if (!running) { running = true; lastMs = 0; raf = requestAnimationFrame(loop); } };
    const stop = () => { running = false; cancelAnimationFrame(raf); };

    // Header: transparent with story-coloured ink while over the story, flat white after it.
    root.dataset.head = 'story';
    const io = new IntersectionObserver(([e]) => {
      root.dataset.head = e.isIntersecting ? 'story' : 'flat';
      if (e.isIntersecting) start(); else stop();
    }, { rootMargin: `-${HEADER}px 0px 0px 0px` });
    io.observe(story);

    const onResize = () => { scene?.resize(); lastDrawn = NaN; lastPage = NaN; };
    const onMotion = () => { lastDrawn = NaN; };
    addEventListener('resize', onResize);
    still.addEventListener('change', onMotion);
    page(s);

    return () => {
      disposed = true; stop(); io.disconnect(); jumps.forEach(off => off());
      removeEventListener('resize', onResize); still.removeEventListener('change', onMotion);
      if (hasIdle) cancelIdleCallback(idle); else clearTimeout(idle);
      scene?.dispose(); scene = null;
      delete root.dataset.head; root.style.removeProperty('--head-ink');
    };
  }, []);

  return (
    <div className="stage" ref={stageRef}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="A miniature 3D model of an AWS estate: a load balancer, containers, a database, servers, functions and storage, watched by three hovering AI agents"
      />
      <div className="scrim" aria-hidden="true" />
      <div className="tags" ref={tagsRef} aria-hidden="true" />
      {children}
      <div className="clock">
        <div className="wrap">
          <div className="time" ref={timeRef} aria-hidden="true">02:04</div>
          <div className="ticks" ref={ticksRef} role="group" aria-label="Jump to a moment in the night">
            {TICKS.map(t => <button type="button" key={t}><span>{t}</span></button>)}
          </div>
        </div>
      </div>
      <div className="sample">Demo scenario, not real customer data</div>
    </div>
  );
}
