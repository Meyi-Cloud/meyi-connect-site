// Static batching: merges every mesh that never moves into one mesh per material, once, after the scene is built.
// The estate is made of a few hundred small parts (slabs, status lights, wall blocks, far accounts). Drawn one by
// one that was ~600 draw calls a frame including the shadow pass; merged it is a few dozen.
//
// Anything with userData.dyn on itself or an ancestor is left alone (it moves, scales or hides at runtime).
// Materials are shared, not copied, so animating a material's colour or opacity still works after merging.
import { BufferGeometry, LineSegments, Mesh, type Material, type Object3D } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type Group = { mat: Material; cast: boolean; recv: boolean; line: boolean; geos: BufferGeometry[]; objs: Object3D[] };

const isDynamic = (o: Object3D | null) => { for (; o; o = o.parent) if (o.userData.dyn) return true; return false; };

export function bakeStatic(root: Object3D, keep: <T extends BufferGeometry>(g: T) => T) {
  root.updateMatrixWorld(true);
  const groups = new Map<string, Group>();

  root.traverse(o => {
    const mesh = o as Mesh, line = (o as LineSegments).isLineSegments === true;
    if ((!mesh.isMesh && !line) || (mesh as { isInstancedMesh?: boolean }).isInstancedMesh || Array.isArray(mesh.material) || isDynamic(o)) return;
    const mat = mesh.material as Material;
    const key = `${mat.uuid}|${mesh.castShadow}|${mesh.receiveShadow}|${line}`;
    let g = groups.get(key);
    if (!g) groups.set(key, (g = { mat, cast: mesh.castShadow, recv: mesh.receiveShadow, line, geos: [], objs: [] }));
    // World-space copy with only the attributes the untextured materials use, all non-indexed so they merge.
    const src = mesh.geometry, geo = src.index ? src.toNonIndexed() : src.clone();
    for (const name of Object.keys(geo.attributes)) if (name !== 'position' && name !== 'normal') geo.deleteAttribute(name);
    geo.clearGroups();
    geo.applyMatrix4(o.matrixWorld);
    g.geos.push(geo); g.objs.push(o);
  });

  for (const g of groups.values()) {
    if (g.objs.length < 2) { g.geos.forEach(x => x.dispose()); continue; } // nothing to gain
    const merged = mergeGeometries(g.geos, false);
    g.geos.forEach(x => x.dispose());
    if (!merged) continue;
    const out = g.line ? new LineSegments(keep(merged), g.mat) : new Mesh(keep(merged), g.mat);
    out.castShadow = g.cast; out.receiveShadow = g.recv;
    out.matrixAutoUpdate = false; out.updateMatrix();
    root.add(out);
    g.objs.forEach(o => o.removeFromParent());
  }

  // Groups emptied by the merge no longer need their matrices recomputed every frame.
  // (Groups only: lights and their targets move without a dyn flag.)
  root.traverse(o => { if ((o as { isGroup?: boolean }).isGroup && !isDynamic(o)) o.matrixAutoUpdate = false; });
}
