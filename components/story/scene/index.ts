// The 3D story scene. Loaded lazily (dynamic import) by StoryController after the page has painted.
//
//   const scene = createScene({ canvas, stage, tags });
//   scene.draw(s, seconds, calm);   // s = story position, 0 .. CHAPTERS - 1
//   scene.dispose();
//
// The scene only draws. Scroll handling, chapter text, the clock and the sky colour live in StoryController,
// so the story still reads when WebGL is unavailable.
import {
  Color, DirectionalLight, HemisphereLight, Material, Matrix4, Mesh, PCFShadowMap, PerspectiveCamera, Quaternion, Raycaster, Scene,
  Vector2, Vector3, WebGLRenderer, type Object3D,
} from 'three';
import { CHAPTERS, bump, clamp, ease, mix, ramp } from '../timeline';
import { buildActors } from './actors';
import { bakeStatic } from './batch';
import { buildEstate } from './estate';
import { Bin, createKit } from './kit';
import { FrameWatch, quality, type Tier } from './quality';

/** Camera: one shot per chapter, [position, target]. The camera eases between neighbouring shots. */
const SHOT: [number[], number[]][] = [
  [[31, 25, 42], [0, 1.5, -2]],      // On watch: the whole estate
  [[17, 14, 41], [2.8, 3.9, 2.6]],   // Alarms
  [[13, 11, 38], [2, 4.7, 3]],       // One incident
  [[3, 9.5, 34], [4.2, 3.6, 3]],     // Investigate: along the traffic path
  [[17, 8, 19], [7.6, 2.8, 3.2]],    // Root cause: close on the database
  [[-19, 21, 36], [-1.5, 0.8, 1.5]], // Security: the wall and the open gate
  [[-24, 11, 17], [-6.6, 2.6, -5.4]],// Cost: the server fleet
  [[-32, 31, 44], [0, 0, -3]],       // Morning: wide again
];

/** Labels pinned to the model: [text, world position, from s, to s, style]. All data is illustrative. */
const TAGS: [string, number[], number, number, string?][] = [
  ['Load balancer: 5xx errors high', [-9, 4.9, 3.4], 0.75, 1.35, 'bad'],
  ['Checkout API: p99 latency high', [-1, 3.4, 5], 0.75, 1.35, 'bad'],
  ['Orders DB: connections high', [8, 5.4, 3.4], 0.75, 1.35, 'bad'],
  ['INC-2048', [-1, 9.4, 3.4], 1.75, 2.35, 'hot'],
  ['Checkout API, deployed 02:05', [-1, 3.9, 3.4], 2.65, 3.35],
  ['Orders DB', [8, 6, 3.4], 2.65, 3.35],
  ['Missing index: orders.customer_id', [8, 6.9, 3.4], 3.75, 4.35, 'bad'],
  ['Port 22 open to 0.0.0.0/0', [-4.5, 3.6, 7.4], 4.85, 5.4, 'hot'],
  ['Size they need', [-7, 3.1, -2.6], 5.85, 6.35],
  ['Size you pay for', [-7, 7.1, -7.2], 5.7, 6.35, 'hot'],
];

/** Story positions where hover tooltips are allowed (the calm, wide shots). */
const HOVER_OK = (s: number) => s < 0.4 || s > 6.7;

export type StoryScene = {
  tier: Tier;
  draw(s: number, seconds: number, calm: boolean): void;
  resize(): void;
  dispose(): void;
};

export function createScene({ canvas, stage, tags }: { canvas: HTMLCanvasElement; stage: HTMLElement; tags: HTMLElement }): StoryScene {
  const q = quality();
  const bin = new Bin();
  const R = new WebGLRenderer({ canvas, antialias: q.antialias, alpha: true, powerPreference: 'high-performance' });
  R.setPixelRatio(q.dpr);
  R.shadowMap.enabled = q.shadows;
  R.shadowMap.type = PCFShadowMap;
  R.shadowMap.autoUpdate = false; // redrawn only when the story position changes (see draw)

  const S = new Scene(), cam = new PerspectiveCamera(28, 1, 0.5, 220);
  const hemi = new HemisphereLight(0x9db8ff, 0x0a1c50, 1), sun = new DirectionalLight(0xffffff, 1);
  sun.castShadow = q.shadows;
  sun.shadow.mapSize.set(q.shadowSize, q.shadowSize);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 26, bottom: -26, near: 1, far: 120 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
  S.add(hemi, sun, sun.target);

  const kit = createKit(bin, q.shadows, q.detail);
  const E = buildEstate(S, kit, q.shadows);
  const A = buildActors(S, kit, q.spotlights);
  bakeStatic(S, kit.keep); // merge everything that never moves: ~600 draw calls a frame down to a few dozen

  // Labels: plain DOM elements positioned over the canvas each frame
  const tagEls = TAGS.map(([text, p, a, b, cls]) => {
    const e = document.createElement('div');
    e.className = 'tag' + (cls ? ' ' + cls : ''); e.textContent = text; tags.append(e);
    return { e, p: new Vector3(p[0], p[1], p[2]), a, b, on: false, w: 0 };
  });
  const tip = document.createElement('div'); tip.className = 'tag tip'; tags.append(tip);
  let tipFor: (typeof E.hitBoxes)[number] | null = null;

  // Size and framing
  let W = 0, H = 0;
  const resize = () => {
    W = stage.clientWidth; H = stage.clientHeight; if (!W || !H) return;
    R.setSize(W, H, false); cam.aspect = W / H;
    // Slide the model clear of the text: to the right on wide screens, up on phones.
    if (W > 820) cam.setViewOffset(W, H, -W * 0.2, H * 0.015, W, H); else cam.setViewOffset(W, H, 0, H * 0.245, W, H);
  };
  resize();

  // Pointer: gentle parallax plus tooltips on the calm shots (mouse and trackpad only)
  let mx = 0, my = 0, px = 0, py = 0, mouse: [number, number, number, number] | null = null;
  const hover = matchMedia('(hover: hover)').matches;
  const onMove = (e: PointerEvent) => {
    const r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    mx = x / W - 0.5; my = y / H - 0.5; mouse = [mx * 2, -my * 2, x, y];
  };
  const onLeave = () => { mouse = null; mx = my = 0; };
  if (hover) { stage.addEventListener('pointermove', onMove, { passive: true }); stage.addEventListener('pointerleave', onLeave); }
  const ray = new Raycaster(), ndc = new Vector2();

  // Step quality down if frames are slow: first the pixel ratio, then shadows.
  const watch = new FrameWatch(step => {
    if (step === 1 && R.getPixelRatio() > 1) { R.setPixelRatio(1); resize(); return; }
    if (R.shadowMap.enabled) {
      R.shadowMap.enabled = false; sun.castShadow = false;
      S.traverse((o: Object3D) => { const m = (o as Mesh).material as Material | Material[] | undefined; if (m) [m].flat().forEach(x => (x.needsUpdate = true)); });
    }
  });

  const cp = new Vector3(), ct = new Vector3(), v = new Vector3(), w = new Vector3(), ca = new Color();
  const shot = (s: number, j: 0 | 1, out: Vector3) => {
    const k = Math.min(CHAPTERS - 2, Math.floor(s)), t = ramp(s - k, 0.12, 0.88);
    const a = SHOT[k][j], b = SHOT[k + 1][j];
    return out.set(a[0], a[1], a[2]).lerp(w.set(b[0], b[1], b[2]), t);
  };
  const textEdge = () => (W > 820 ? Math.max(28, W / 2 - 592) + 475 : 10); // labels stay clear of the chapter text
  let frame = 0, shadowS = NaN, watchS = NaN;
  const am = new Matrix4(), aq = new Quaternion(), as = new Vector3(), NONE = new Vector3(0, 0, 0);

  function draw(s: number, time: number, calm: boolean) {
    if (!W) resize();
    const tt = calm ? 0 : time, day = ramp(s, 6.3, 6.85), dawn = ramp(s, 5, 6.2) * (1 - day);

    // Light: blue night, warm dawn, white day
    hemi.intensity = mix(mix(0.95, 1.5, dawn), 2.1, day);
    hemi.color.set(0x8fadff).lerp(ca.set(0xffffff), day); hemi.groundColor.set(0x0b2060).lerp(ca.set(0xc9d6ee), day);
    sun.intensity = mix(mix(0.75, 1.5, dawn), 2.5, day);
    sun.color.set(0x86a6ff).lerp(ca.set(0xffc6a2), dawn).lerp(ca.set(0xfff4e6), day);
    sun.position.set(mix(-18, -30, ramp(s, 4.5, 7)), mix(30, 24, ramp(s, 4.5, 7)), 14);
    (E.floor.material as Material & { opacity: number }).opacity = mix(0.34, 0.16, day);

    // Alarms rise in turn, then fold into the incident
    const fold = ramp(s, 1.4, 1.85), pulse = calm ? 1 : 0.75 + 0.25 * Math.sin(time * 7);
    A.alarms.forEach(({ base, top, d }, i) => {
      const up = ramp(s, 0.42 + d * 0.4, 0.62 + d * 0.4), bob = Math.sin(tt * 2 + d * 20) * 0.1;
      v.set(base[0], base[1], base[2]).lerp(w.set(top[0], top[1], top[2]), up); v.y += bob;
      const f = clamp(fold * 1.5 - d * 0.5); v.lerp(w.set(-1, 8, 3.4), ease(f));
      const on = up > 0.01 && f < 0.99, stem = on && f < 0.05; // hidden instances get a zero scale
      A.balls.setMatrixAt(i, am.compose(v, aq, on ? as.setScalar(Math.max(0.001, up * (1 - 0.5 * f) * (0.85 + 0.2 * pulse))) : NONE));
      A.stems.setMatrixAt(i, am.compose(w.set(v.x, (v.y + base[1] - 0.6) / 2, v.z), aq, stem ? as.set(1, Math.max(0.01, v.y - base[1] + 0.6), 1) : NONE));
    });
    A.balls.instanceMatrix.needsUpdate = A.stems.instanceMatrix.needsUpdate = true;
    const iv = bump(s, 1.62, 1.88, 3.8, 4.1);
    A.inc.visible = iv > 0.01; A.inc.scale.setScalar(Math.max(0.001, iv * mix(1, 0.62, ramp(s, 2.4, 2.8))));
    A.inc.position.set(mix(-1, 8, ramp(s, 2.7, 3.6)), mix(8, 7.6, ramp(s, 2.7, 3.6)) + Math.sin(tt * 1.6) * 0.12, 3.4);
    A.inc.rotation.y = Math.sin(tt * 0.7) * 0.12;

    // Trouble in the database, then the lid lifts, then calm
    const hot = bump(s, 0.7, 1.1, 4.45, 4.8);
    E.ringM.color.set(0x8fbaff).lerp(ca.set(0xff4a3a), hot * (0.7 + 0.3 * pulse)); A.heat.intensity = hot * 26 * pulse;
    const lift = bump(s, 3.45, 3.95, 4.35, 4.7);
    E.discs.forEach((d, i) => (d.position.y = 0.58 + i + (i > 1 ? lift * (i - 1) * 0.62 : 0)));
    E.setTraffic(tt, hot, day);
    E.ledM.color.set(0xcfe6ff).lerp(ca.set(0x2f62d6), day);

    // Scan, gate and savings
    const sc = bump(s, 4.4, 4.6, 5.35, 5.55), sx = mix(-14, 14, clamp((s - 4.45) / 1));
    A.scan.position.x = sx; A.scanM.opacity = sc * 0.2; A.scanL.position.set(sx, 0.72, -1.6); A.scanLM.opacity = sc;
    const g = bump(s, 4.72, 4.95, 5.45, 5.7);
    E.gateM.opacity = g * (0.55 + 0.3 * pulse); E.spillM.opacity = g * 0.5; E.spill.scale.y = Math.max(0.01, g * 0.6);
    E.setWaste(ramp(s, 5.55, 6.05));
    E.ghostM.opacity = ramp(s, 5.6, 5.9) * mix(0.95, 0, day);

    // Agents patrol; each takes the lead in its chapter
    const lead: [number, number, number, number][] = [
      [bump(s, 2.4, 2.7, 4.4, 4.8), mix(-9, 8, ramp(s, 2.6, 3.45)), 8.6, 3.4], // RCA follows the traffic path
      [bump(s, 4.4, 4.75, 5.4, 5.7), -4.5, 8.4, 7.2],                          // scan stops at the open gate
      [bump(s, 5.4, 5.8, 6.4, 6.8), -7, 10.4, -5.6],                           // cost agent over the fleet
    ];
    A.agents.forEach((a, i) => {
      const th = tt * 0.16 + i * 2.094 + 0.6, [l, x, y, z] = lead[i];
      v.set(Math.cos(th) * 9.5, 9.8 + Math.sin(tt * 0.8 + i * 2) * 0.35, -1.4 + Math.sin(th) * 5.4).lerp(w.set(x, y + Math.sin(tt * 1.1) * 0.15, z), l);
      if (frame < 2) a.p.copy(v);
      a.p.lerp(v, calm ? 1 : 0.14); a.g.position.copy(a.p);
      a.b.rotation.y = tt * 0.8; a.h.rotation.y = Math.sin(tt + i) * 0.12;
      const others = lead.reduce((m, qq, j) => (j === i ? m : Math.max(m, qq[0])), 0);
      const dim = (1 - day) * mix(1, 0.45, clamp(others));
      a.beam.scale.set(3, a.p.y - 0.55, 3); a.bm.opacity = 0.42 * dim;
      if (a.sp) { a.sp.position.copy(a.p); a.sp.target.position.set(a.p.x, 0, a.p.z); a.sp.intensity = 150 * dim; }
      if (a.pool && a.pm) { // stand-in for the SpotLight: a pool the size of the beam's footprint, just above the plate
        const r = Math.tan(0.36) * a.p.y * 2.1; a.pool.position.set(a.p.x, 0.67, a.p.z); a.pool.scale.set(r, 1, r); a.pm.opacity = 0.75 * dim;
      }
    });

    // Camera, with a little parallax from the pointer
    shot(s, 0, cp); shot(s, 1, ct); px += (mx - px) * 0.05; py += (my - py) * 0.05;
    const wide = W > 820 ? Math.max(1, 1.5 / cam.aspect) : clamp(1.02 / cam.aspect, 1.2, 2.3);
    cp.sub(ct).multiplyScalar(wide);
    cp.applyAxisAngle(w.set(0, 1, 0), calm ? 0 : -px * 0.28 + Math.sin(time * 0.12) * 0.05);
    cp.y += calm ? 0 : py * 3; cp.add(ct);
    cam.position.copy(cp); cam.lookAt(ct);

    // Labels
    const edge = textEdge();
    tagEls.forEach(t => {
      const on = s > t.a && s < t.b;
      if (on !== t.on) { t.on = on; t.e.style.opacity = on ? '1' : '0'; if (on) t.w = t.e.offsetWidth; } // measure once, not every frame
      if (!on) return;
      v.copy(t.p).project(cam);
      const half = t.w / 2;
      const x = clamp((v.x * 0.5 + 0.5) * W, half + edge, W - half - 10), y = Math.max(124, (-v.y * 0.5 + 0.5) * H); // stay below the header
      t.e.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
    });

    // Tooltips on hover, only on the wide calm shots
    if (mouse && frame % 4 === 0 && HOVER_OK(s)) {
      ndc.set(mouse[0], mouse[1]); ray.setFromCamera(ndc, cam);
      let best: typeof tipFor = null, bestD = Infinity;
      for (const h of E.hitBoxes) {
        if (!ray.ray.intersectBox(h.box, v)) continue;
        const dd = v.distanceToSquared(ray.ray.origin); if (dd < bestD) { bestD = dd; best = h; }
      }
      if (best !== tipFor) { // rebuild the tooltip only when the target changes
        tipFor = best;
        if (best) { tip.textContent = best.name; const i = document.createElement('span'); i.textContent = best.info; tip.append(i); }
      }
      if (best) tip.style.transform = `translate(${Math.min(mouse[2] + 18, W - 260)}px,${Math.max(80, mouse[3] - 60)}px)`;
      tip.style.opacity = best ? '1' : '0';
    } else if (!mouse || !HOVER_OK(s)) tip.style.opacity = '0';

    if (R.shadowMap.enabled && s !== shadowS) { R.shadowMap.needsUpdate = true; shadowS = s; } // nothing that casts moves otherwise
    R.render(S, cam);
    frame++;
    // Judge speed only on frames drawn while scrolling: idle frames are capped at ~30 fps on purpose (StoryStage).
    if (!calm && !q.forced) { if (s !== watchS) watch.tick(performance.now()); else watch.reset(); watchS = s; }
    if (q.forced && frame % 30 === 1) { stage.dataset.calls = String(R.info.render.calls); stage.dataset.tris = String(R.info.render.triangles); }
  }

  function dispose() {
    if (hover) { stage.removeEventListener('pointermove', onMove); stage.removeEventListener('pointerleave', onLeave); }
    tagEls.forEach(t => t.e.remove()); tip.remove();
    bin.dispose();
    R.dispose(); R.forceContextLoss();
  }

  return { tier: q.tier, draw, resize, dispose };
}
