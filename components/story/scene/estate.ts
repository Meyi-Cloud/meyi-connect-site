// The AWS estate: account plates, the resources on them, the security-group wall and the wires between them.
// All shapes are generated here; there are no model files to download.
import {
  Box3, BoxGeometry, BufferGeometry, Color, CurvePath, CylinderGeometry, EdgesGeometry, Group, InstancedMesh, LineBasicMaterial, LineCurve3,
  LineSegments, Matrix4, Mesh, PlaneGeometry, Quaternion, Scene, ShadowMaterial, SphereGeometry, Vector3, type Material, type Object3D,
} from 'three';
import { clamp, ease, mix } from '../timeline';
import type { Kit } from './kit';

/** A traffic dot: which wire it runs on, its phase along the wire, and its slot in an instanced mesh. */
type Dot = { c: CurvePath<Vector3>; f: number; hot: boolean; i: number };
const ZERO = new Vector3(0, 0, 0), NO_TURN = new Quaternion();

export function buildEstate(S: Scene, k: Kit, shadows: boolean) {
  const { add, rbox, glow, keep, seg, M } = k;
  const hit: Group[] = []; // resources with a hover tooltip

  const group = (x: number, z: number, name: string, info: string) => {
    const g = new Group(); g.position.set(x, 0.5, z); g.userData = { name, info }; S.add(g); hit.push(g); return g;
  };

  // Ground only catches shadow, so the page colour shows through.
  const floor = new Mesh(keep(new PlaneGeometry(300, 300)), keep(new ShadowMaterial({ opacity: 0.3 })));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.02; floor.receiveShadow = shadows; S.add(floor);

  // Main account plate and its districts
  add(rbox(28, 0.5, 21, 1.4), M.plate, S, 0, 0, -1.6);
  const pad = (w: number, d: number, x: number, z: number) => add(rbox(w, 0.14, d, 0.6), M.pad, S, x, 0.5, z);
  pad(24, 5.6, 0, 3.4); pad(9.6, 7, -7, -5.6); pad(6, 7, 2.2, -5.6); pad(6, 7, 9.4, -5.6);

  // Status lights on servers and containers
  const ledG = keep(new BoxGeometry(0.22, 0.07, 0.04)), ledM = glow(0xbfe0ff);
  const led = (p: Object3D, x: number, y: number, z: number, w = 0.22) => {
    const o = new Mesh(ledG, ledM); o.scale.x = w / 0.22; o.position.set(x, y, z); p.add(o);
  };

  // Load balancer: a gate the traffic passes through
  const alb = group(-9, 3.4, 'Elastic Load Balancing', 'CloudWatch alarms on errors and latency');
  add(rbox(0.9, 3, 1, 0.2), M.blue, alb, 0, 0.1, -1.35); add(rbox(0.9, 3, 1, 0.2), M.blue, alb, 0, 0.1, 1.35);
  add(rbox(1.1, 0.8, 3.9, 0.25), M.body, alb, 0, 3.05, 0);

  // Containers
  const ecs = group(-1, 3.4, 'Amazon ECS', 'Alarms, logs and deployments for the checkout API');
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) for (let n = 0; n < 2; n++) {
    if (n && i === 2 && j === 0) continue;
    const b = add(rbox(1.35, 1.15, 1.35, 0.2), (i + j + n) % 3 ? M.body : M.blue, ecs, (i - 1) * 1.55, 0.14 + n * 1.25, (j - 0.5) * 1.6);
    if (j) for (let l = 0; l < 3; l++) led(b, -0.35 + l * 0.35, 0.6, 0.69);
  }

  // Database: a stack of platters whose lid lifts to show the cause
  const rds = group(8, 3.4, 'Amazon RDS', 'Connections, CPU and slow queries on the orders database');
  const discG = keep(new CylinderGeometry(1.75, 1.75, 0.82, seg(48))), ringG = keep(new CylinderGeometry(1.62, 1.62, 0.2, seg(48)));
  const discs: Mesh[] = [], ringM = glow(0x7fb0ff, 0.9);
  for (let i = 0; i < 4; i++) {
    const d = add(discG, i % 2 ? M.blue : M.body, rds, 0, 0.58 + i, 0); d.userData.dyn = true; discs.push(d);
    if (i < 3) { const r = new Mesh(ringG, ringM); r.position.set(0, 1.08 + i, 0); rds.add(r); }
  }

  // Server fleet: racks of slabs. The top slabs are the unused capacity that turns into an outline.
  const fleet = group(-7, -5.6, 'Amazon EC2', 'CPU use, open ports and rightsizing for the api-worker fleet');
  // Slabs that stay are ordinary meshes (merged later). Unused slabs shrink away, so they and their lights are
  // instanced: three draw calls for all 27 instead of 135 meshes.
  const waste: { x: number; y: number; z: number; n: number; blue: boolean }[] = [];
  const slabG = rbox(1.7, 0.5, 1.7, 0.2), edge = keep(new EdgesGeometry(keep(new BoxGeometry(1.6, 0.5, 1.6))));
  const ghostM = keep(new LineBasicMaterial({ color: 0xffb08a, transparent: true, opacity: 0 }));
  for (let i = 0; i < 6; i++) {
    const x = (i % 3 - 1) * 2.9, z = (i < 3 ? -1 : 1) * 1.6, h = i < 3 ? 9 : 7, keepN = i < 3 ? 4 : 3;
    for (let n = 0; n < h; n++) {
      const y = 0.14 + n * 0.58;
      if (n >= keepN) {
        waste.push({ x, y, z, n: (n - keepN) / (h - keepN), blue: n % 4 === 3 });
        const g = new LineSegments(edge, ghostM); g.position.set(x, 0.4 + n * 0.58, z); fleet.add(g);
        continue;
      }
      const b = add(slabG, n % 4 === 3 ? M.blue : M.body, fleet, x, y, z);
      for (let l = 0; l < 4; l++) led(b, -0.5 + l * 0.33, 0.27, 0.86, 0.16);
    }
  }
  const instanced = (g: BufferGeometry, m: Material, n: number, cast: boolean) => {
    const o = new InstancedMesh(g, m, n); o.castShadow = cast && shadows; o.receiveShadow = shadows;
    o.frustumCulled = false; o.userData.dyn = true; fleet.add(o); return o;
  };
  const nBlue = waste.filter(w => w.blue).length;
  const wBody = instanced(slabG, M.body, waste.length - nBlue, true), wBlue = instanced(slabG, M.blue, nBlue, true);
  const wLed = instanced(ledG, ledM, waste.length * 4, false);
  const ledLocal = [0, 1, 2, 3].map(l => new Matrix4().compose(new Vector3(-0.5 + l * 0.33, 0.27, 0.86), NO_TURN, new Vector3(0.16 / 0.22, 1, 1)));
  const m4 = new Matrix4(), m4b = new Matrix4(), pos = new Vector3(), scl = new Vector3();
  let lastCut = -1;
  /** Unused capacity shrinks and lifts away as the cost chapter plays (cut 0..1). */
  const setWaste = (cut: number) => {
    if (cut === lastCut) return; lastCut = cut;
    let ib = 0, iu = 0;
    waste.forEach((w, k) => {
      const c = clamp(cut * 1.6 - (1 - w.n) * 0.6), sz = c < 0.99 ? Math.max(0.001, 1 - ease(c)) : 0;
      m4.compose(pos.set(w.x, w.y + c * 0.4, w.z), NO_TURN, sz ? scl.setScalar(sz) : ZERO);
      (w.blue ? wBlue : wBody).setMatrixAt(w.blue ? iu++ : ib++, m4);
      for (let l = 0; l < 4; l++) wLed.setMatrixAt(k * 4 + l, m4b.multiplyMatrices(m4, ledLocal[l]));
    });
    wBody.instanceMatrix.needsUpdate = wBlue.instanceMatrix.needsUpdate = wLed.instanceMatrix.needsUpdate = true;
  };
  setWaste(0);

  // Functions and storage
  const fn = group(2.2, -5.6, 'AWS Lambda', 'CloudWatch alarms and cost per function');
  const hexG = keep(new CylinderGeometry(0.85, 0.85, 1, 6));
  [1.2, 2.2, 1.5, 3, 1.1, 1.9, 1.4].forEach((h, i) => {
    const x = i < 3 ? (i - 1) * 1.75 : i < 5 ? (i - 3.5) * 1.75 : (i - 5.5) * 1.75, z = i < 3 ? 0 : i < 5 ? -1.6 : 1.6;
    add(hexG, i % 3 ? M.body : M.blue, fn, x, 0.14 + h / 2, z).scale.y = h;
  });
  const s3 = group(9.4, -5.6, 'Amazon S3', 'Public access, encryption and storage cost');
  const buG = keep(new CylinderGeometry(1.15, 0.85, 1.7, seg(32))), lidG = keep(new CylinderGeometry(1, 1, 0.05, seg(32)));
  [[-1.3, -1.5], [1.3, -1.5], [-1.3, 1.4], [1.3, 1.4]].forEach(([x, z], i) => {
    add(buG, i % 3 ? M.body : M.blue, s3, x, 1, z);
    add(lidG, M.deep, s3, x, 1.84, z).castShadow = false;
  });

  // Security group: a low wall in front, with one open gate (port 22)
  const wall = group(0, 7.4, 'Security group sg-web', 'Checked in every posture scan');
  for (let x = -12; x <= 12; x += 1.5) { if (Math.abs(x + 4.5) < 0.1) continue; add(rbox(1.36, 0.95, 0.42, 0.12), M.deep, wall, x, 0, 0); }
  const gateM = glow(0xff6b35, 0), gate = new Mesh(keep(new PlaneGeometry(1.4, 2.2)), gateM);
  gate.position.set(-4.5, 1.1, 0); wall.add(gate);
  const spillM = glow(0xff6b35, 0), spill = new Mesh(keep(new PlaneGeometry(1.4, 5)), spillM);
  spill.rotation.x = -Math.PI / 2; spill.position.set(-4.5, 0.54, 9); spill.scale.y = 0.01; spill.userData.dyn = true; S.add(spill);

  // Other member accounts in the organization
  const far = [[-23, -12], [-24, 4], [22, -15], [24, 1], [2, -24], [-10, -25]];
  far.forEach(([x, z], i) => {
    const g = new Group(); g.position.set(x, 0, z); S.add(g);
    add(rbox(8, 0.4, 7, 0.9), M.plate, g);
    for (let n = 0; n < 7; n++) {
      const h = 0.8 + ((n * 7 + i * 5) % 5) * 0.62;
      add(rbox(1.3, 1, 1.3, 0.2), (n + i) % 4 ? M.body : M.blue, g, (n % 3 - 1) * 2.2, 0.4, (Math.floor(n / 3) - 1) * 1.9).scale.y = h;
    }
  });

  // Wires, with traffic running along them
  const dots: Dot[] = [], dotG = keep(new SphereGeometry(0.13, 10, 8));
  let nHot = 0, nCool = 0;
  const wire = (pts: number[][], n: number, hot = false) => {
    const c = new CurvePath<Vector3>();
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      c.add(new LineCurve3(new Vector3(a[0], a[1], a[2]), new Vector3(b[0], b[1], b[2])));
      const L = Math.hypot(b[0] - a[0], b[2] - a[2]);
      const o = add(keep(new BoxGeometry(L + 0.16, 0.06, 0.16)), M.wire, S, (a[0] + b[0]) / 2, a[1] - 0.05, (a[2] + b[2]) / 2);
      o.rotation.y = -Math.atan2(b[2] - a[2], b[0] - a[0]); o.castShadow = false;
    }
    for (let i = 0; i < n; i++) dots.push({ c, f: i / n, hot, i: hot ? nHot++ : nCool++ });
  };
  const y = 0.72;
  wire([[-13.2, y, 3.4], [-3.2, y, 3.4]], 6, true); wire([[1.2, y, 3.4], [6.4, y, 3.4]], 4, true); // the traffic path: ALB -> ECS -> RDS
  wire([[-1, y, 1.6], [-1, y, -0.9], [-7, y, -0.9], [-7, y, -2.4]], 5);
  wire([[-1, y, -0.9], [2.2, y, -0.9], [2.2, y, -2.4]], 3);
  wire([[2.2, y, -0.9], [9.4, y, -0.9], [9.4, y, -2.4]], 4);
  far.slice(0, 4).forEach(([x, z]) => {
    const sx = Math.sign(x);
    wire([[x - sx * 4, 0.1, z], [sx * 17, 0.1, z], [sx * 17, 0.1, -1.6], [sx * 14, 0.1, -1.6]], 4);
  });

  // Traffic dots: two instanced meshes, the incident path (turns red) and everything else.
  const hotM = glow(0xd8e8ff), coolM = glow(0xd8e8ff);
  const dotMesh = (m: typeof hotM, n: number) => { const o = new InstancedMesh(dotG, m, n); o.frustumCulled = false; o.userData.dyn = true; S.add(o); return o; };
  const hotI = dotMesh(hotM, nHot), coolI = dotMesh(coolM, nCool), ca = new Color(), dp = new Vector3(), dm = new Matrix4();
  /** Moves the dots along their wires; the incident path slows and turns red while `hot`. */
  const setTraffic = (tt: number, hot: number, day: number) => {
    coolM.color.set(0xe2edff).lerp(ca.set(0x2f62d6), day);
    hotM.color.copy(coolM.color).lerp(ca.set(0xff5a4a), hot);
    const vHot = mix(0.11, 0.03, hot);
    for (const d of dots) {
      d.c.getPoint((d.f + tt * (d.hot ? vHot : 0.07)) % 1, dp);
      (d.hot ? hotI : coolI).setMatrixAt(d.i, dm.makeTranslation(dp.x, dp.y, dp.z));
    }
    hotI.instanceMatrix.needsUpdate = coolI.instanceMatrix.needsUpdate = true;
  };

  // Hover targets as boxes, measured now: the parts are merged into shared meshes afterwards (batch.ts).
  const hitBoxes = hit.map(g => ({ box: new Box3().setFromObject(g), name: g.userData.name as string, info: g.userData.info as string }));

  return { floor, discs, ringM, setWaste, ghostM, gateM, spillM, spill, setTraffic, ledM, hitBoxes };
}

export type Estate = ReturnType<typeof buildEstate>;
