// What moves in the story: three agents with light beams, twelve alarms that fold into one incident,
// the heat under the database and the posture-scan sheet.
import {
  AdditiveBlending, BoxGeometry, CanvasTexture, ConeGeometry, CylinderGeometry, DoubleSide, Group, InstancedMesh, Mesh, MeshBasicMaterial,
  OctahedronGeometry, PlaneGeometry, PointLight, Scene, SphereGeometry, SpotLight, TorusGeometry, Vector3,
} from 'three';
import type { Kit } from './kit';

export function buildActors(S: Scene, k: Kit, spotlights: boolean) {
  const { add, rbox, glow, keep, mat, seg } = k;

  // A vertical gradient for the agents' light beams
  const bc = document.createElement('canvas'); bc.width = 4; bc.height = 128;
  const g2 = bc.getContext('2d')!, l = g2.createLinearGradient(0, 0, 0, 128);
  l.addColorStop(0, 'rgba(255,255,255,.75)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = l; g2.fillRect(0, 0, 4, 128);
  const beamT = keep(new CanvasTexture(bc)), beamG = keep(new ConeGeometry(1, 1, seg(48), 1, true)); beamG.translate(0, -0.5, 0);
  const bodyG = keep(new OctahedronGeometry(0.62, 0)), haloG = keep(new TorusGeometry(1, 0.06, 10, seg(48)));

  // Without SpotLights: a soft additive disc on the ground under each agent (radial gradient, no lighting maths).
  let poolT: CanvasTexture | null = null, poolG: PlaneGeometry | null = null;
  if (!spotlights) {
    const pc = document.createElement('canvas'); pc.width = pc.height = 64;
    const p2 = pc.getContext('2d')!, rg = p2.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.55, 'rgba(255,255,255,.45)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
    p2.fillStyle = rg; p2.fillRect(0, 0, 64, 64);
    poolT = keep(new CanvasTexture(pc)); poolG = keep(new PlaneGeometry(1, 1)); poolG.rotateX(-Math.PI / 2);
  }

  // Agents: alert pipeline (blue), posture scan (green), cost agent (orange)
  const agents = [0x8fb6ff, 0x6fe3c0, 0xff9a6b].map((c, i) => {
    const g = new Group(); g.userData.dyn = true; S.add(g);
    // Agents patrol all the time, so they cast no shadow: the shadow map is then only redrawn when the story moves.
    const b = add(bodyG, mat(0xffffff, { emissive: c, emissiveIntensity: 0.8, flatShading: true }), g); b.scale.y = 0.72; b.castShadow = false;
    const h = add(haloG, mat(0xffffff, { emissive: c, emissiveIntensity: 0.5 }), g); h.rotation.x = Math.PI / 2; h.castShadow = false;
    const bm = keep(new MeshBasicMaterial({ color: c, map: beamT, transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending }));
    const beam = new Mesh(beamG, bm); g.add(beam);
    let sp: SpotLight | null = null, pool: Mesh | null = null, pm: MeshBasicMaterial | null = null;
    if (spotlights) { sp = new SpotLight(c, 0, 40, 0.36, 0.7, 1.2); S.add(sp, sp.target); }
    else {
      pm = keep(new MeshBasicMaterial({ color: c, map: poolT, transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending }));
      pool = new Mesh(poolG!, pm); pool.userData.dyn = true; pool.renderOrder = 1; S.add(pool);
    }
    return { g, b, h, beam, bm, sp, pool, pm, p: new Vector3((i - 1) * 8, 10, 0) };
  });

  // Twelve alarms rise from the load balancer, the containers and the database
  const redM = glow(0xff4d4d), stemM = glow(0xff6b6b, 0.55);
  const alG = keep(new SphereGeometry(0.3, 18, 14)), stG = keep(new CylinderGeometry(0.03, 0.03, 1, 6));
  const src = [[-9, 4.4], [-1, 3.2], [8, 4.6]];
  // One instanced mesh for the twelve balls and one for their stems (2 draw calls instead of 24).
  const balls = new InstancedMesh(alG, redM, 12), stems = new InstancedMesh(stG, stemM, 12);
  [balls, stems].forEach(o => { o.frustumCulled = false; o.userData.dyn = true; S.add(o); });
  const alarms = [...Array(12)].map((_, i) => {
    const [sx, sy] = src[i % 3], a = i * 2.4;
    return { base: [sx, sy, 3.4], top: [sx + Math.cos(a) * 1.9, sy + 1.3 + (i * 7 % 5) * 0.62, 3.4 + Math.sin(a) * 1.5], d: i / 12 };
  });

  // ...and fold into one incident block, INC-2048
  const incM = mat(0xff5a3c, { emissive: 0xff3a2a, emissiveIntensity: 0.55, transparent: true });
  const inc = add(rbox(3.4, 0.6, 2, 0.4), incM, S, -1, 8, 3.4); inc.rotation.x = 0.9; inc.castShadow = false; inc.userData.dyn = true;
  const heat = new PointLight(0xff2a14, 0, 16, 1.4); heat.position.set(8, 5, 5.4); S.add(heat);

  // Posture scan: a sheet of light crossing the estate
  const scanM = keep(new MeshBasicMaterial({ color: 0x6fe3c0, transparent: true, opacity: 0, side: DoubleSide, depthWrite: false, blending: AdditiveBlending }));
  const scan = new Mesh(keep(new PlaneGeometry(21, 6.5)), scanM); scan.rotation.y = Math.PI / 2; scan.position.set(0, 3.7, -1.6); scan.userData.dyn = true; S.add(scan);
  const scanLM = glow(0xb8ffe6, 0), scanL = new Mesh(keep(new BoxGeometry(0.09, 0.09, 21)), scanLM); scanL.userData.dyn = true; S.add(scanL);

  return { agents, alarms, balls, stems, inc, heat, scan, scanM, scanL, scanLM };
}

export type Actors = ReturnType<typeof buildActors>;
