// Small helpers shared by the scene modules: materials, a rounded box, and a disposal list.
import {
  BufferGeometry, ExtrudeGeometry, Material, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, Shape, Texture,
  type MeshStandardMaterialParameters,
} from 'three';

/** Everything the scene allocates on the GPU, so dispose() can free it all. */
export class Bin {
  private items = new Set<{ dispose(): void }>();
  keep<T extends BufferGeometry | Material | Texture>(x: T): T { this.items.add(x); return x; }
  dispose() { this.items.forEach(x => x.dispose()); this.items.clear(); }
}

export type Kit = ReturnType<typeof createKit>;

export function createKit(bin: Bin, shadows: boolean, detail: number) {
  const mat = (color: number, o: MeshStandardMaterialParameters = {}) =>
    bin.keep(new MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.05, ...o }));
  const glow = (color: number, opacity = 1) => bin.keep(new MeshBasicMaterial({ color, transparent: true, opacity }));

  /** Detail scales curve segments: 1 on capable devices, lower on phones. */
  const seg = (n: number) => Math.max(6, Math.round(n * detail));

  const cache = new Map<string, BufferGeometry>();
  /** A box with rounded corners in plan and a small bevel on the edges. Origin at the bottom centre. */
  function rbox(w: number, h: number, d: number, r = 0.18) {
    const key = [w, h, d, r].join();
    const hit = cache.get(key); if (hit) return hit;
    const b = Math.min(0.06, h / 4), x = w / 2 - b, z = d / 2 - b, q = Math.min(r, x, z), s = new Shape();
    s.moveTo(-x + q, -z); s.lineTo(x - q, -z); s.quadraticCurveTo(x, -z, x, -z + q); s.lineTo(x, z - q);
    s.quadraticCurveTo(x, z, x - q, z); s.lineTo(-x + q, z); s.quadraticCurveTo(-x, z, -x, z - q); s.lineTo(-x, -z + q);
    s.quadraticCurveTo(-x, -z, -x + q, -z);
    const g = new ExtrudeGeometry(s, { depth: h - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: detail < 1 ? 1 : 2, curveSegments: detail < 1 ? 3 : 5 });
    g.rotateX(-Math.PI / 2); g.translate(0, b, 0);
    cache.set(key, bin.keep(g));
    return g;
  }

  /** Adds a mesh to a parent at a position. Casts and receives shadows when shadows are on. */
  function add(g: BufferGeometry, m: Material, parent: Object3D, x = 0, y = 0, z = 0) {
    const o = new Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = shadows;
    parent.add(o);
    return o;
  }

  const M = {
    plate: mat(0xdfe8fa), pad: mat(0xc3d3f3), body: mat(0xf3f7ff), blue: mat(0x3f6fd6), deep: mat(0x2450ad), wire: mat(0x7f9fe0),
  };

  return { bin, mat, glow, seg, rbox, add, M, keep: bin.keep.bind(bin) };
}
