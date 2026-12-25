// EPISTASSI — drawing less. A place here is made of thousands of small things, each with its own material:
// on the lane, 5,400 meshes, one draw call apiece, and again for every shadow. What does not move is
// gathered into a few large meshes (one per kind of material and patch of ground). The originals stay in
// the scene, unseen by the camera, so the rest of the game can go on finding, moving and hiding them: the
// moment one of them changes (its place, its material, whether it is visible) it is taken out of the
// merged mesh and drawn by itself again.
import * as THREE from 'three';

const STORE = 5;                                  // the layer the gathered originals wait on
const plain = THREE.Material.prototype.onBeforeCompile, CELL = 18;
const id = (t) => t ? t.uuid : '';

export function createBatcher({ scene, enabled = true }) {
  const done = new Map(), watch = []; let cur = null, job = null, wi = 0, again = 0; const stats = { gathered: 0, batches: 0, released: 0 };
  const visibleIn = (o, root) => { for (let p = o; p; p = p.parent) { if (!p.visible) return false; if (p === root) return true; } return true; };
  function eligible(o) {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh ||  o.userData.cloth || o.renderOrder || o.layers.mask !== 1 && o.layers.mask !== 3) return false;
    const m = o.material, g = o.geometry; if (!m || Array.isArray(m) || m.transparent || !m.visible || m.alphaTest > 0 && !m.map || m.wireframe || !m.colorWrite) return false;
    if (!(m.isMeshStandardMaterial || m.isMeshBasicMaterial || m.isMeshLambertMaterial) || m.isMeshPhysicalMaterial || m.onBeforeCompile !== plain || m.polygonOffset || m.displacementMap || m.lightMap || m.aoMap) return false;
    if (o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender || g.morphAttributes.position || !g.attributes.position || g.attributes.position.isInterleavedBufferAttribute || g.attributes.position.count > 9000 || g.drawRange.start !== 0 || g.drawRange.count !== Infinity || g.groups.length > 1 && Array.isArray(m)) return false;
    if (g.userData.dynamic || g.attributes.position.usage !== THREE.StaticDrawUsage) return false;
    return true;
  }
  const matKey = (m) => [m.type, m.side, m.flatShading ? 1 : 0, m.fog ? 1 : 0, m.toneMapped ? 1 : 0, m.alphaTest, id(m.map), id(m.normalMap), id(m.roughnessMap), id(m.metalnessMap), id(m.bumpMap), m.bumpMap ? m.bumpScale : 0, id(m.emissiveMap), m.normalMap ? m.normalScale.x : 0, m.roughness?.toFixed(1), m.metalness?.toFixed(1), m.emissive && m.emissiveIntensity > 0 && m.emissive.getHex() ? m.emissive.getHex() + ':' + m.emissiveIntensity.toFixed(2) : 0, id(m.envMap)].join('|');
  const sig = (o) => { const m = o.material; return [m.color ? m.color.r + m.color.g * 7 + m.color.b * 49 : 0, m.emissive ? (m.emissive.r + m.emissive.g * 7 + m.emissive.b * 49) * m.emissiveIntensity : 0, m.opacity]; };

  const local = (o) => { const p = o.position, q = o.quaternion, k = o.scale; return p.x * 11 + p.y * 13 + p.z * 17 + q.x * 5 + q.y * 7 + q.z * 19 + q.w * 3 + k.x + k.y * 23 + k.z * 29; };
  const chain = (o, root) => { let s = 0, f = 1; for (let p = o; p && p !== root; p = p.parent) { s += local(p) * f; f *= 1.37; } return s; };

  // two looks at the place, a second apart: what has moved in between is not furniture
  function enter(group) {
    cur = group; again = done.has(group) ? 1 : 5; if (!enabled || done.has(group)) { job = null; return; }
    job = { group, t: 0, phase: 0, seen: new Map() };
  }
  function collect() {
    const { group, seen } = job, buckets = new Map(), v = new THREE.Vector3();
    group.updateWorldMatrix(true, true);
    const each = (o, f) => { if (o.userData.noBatch || !o.visible) return; f(o); for (const c of o.children) each(c, f); };
    // a tree sways as one piece: what hangs from something that moves is gathered into the thing that moves
    const mover = (o) => { for (let p = o; p && p !== group; p = p.parent) { const a = seen.get(p); if (a === undefined || Math.abs(local(p) - a) > 1e-6) return p; } return null; };
    each(group, o => { if (!eligible(o) || !seen.has(o) || o.matrixWorld.determinant() < 0) return; const r = mover(o); if (r === o) return;
      v.setFromMatrixPosition(o.matrixWorld); const k = [matKey(o.material), o.castShadow ? 1 : 0, o.receiveShadow ? 1 : 0, r ? r.id : Math.floor(v.x / CELL), r ? '' : Math.floor(v.z / CELL)].join('#'); let b = buckets.get(k); if (!b) { buckets.set(k, b = []); b.root = r || group; } b.push(o); });
    job.list = [...buckets.values()].filter(b => b.length > 1); if (job.list.length < 3) again = 60; job.phase = 2;
  }
  function build(list) {
    const root = list.root, inv = new THREE.Matrix4().copy(root.matrixWorld).invert(); let nv = 0, ni = 0; for (const o of list) { const g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = new Float32Array(nv * 3), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), M = new THREE.Matrix4(), N = new THREE.Matrix3(), p = new THREE.Vector3(); let v0 = 0, i0 = 0; const items = [];
    for (const o of list) {
      const g = o.geometry, P = g.attributes.position, Q = g.attributes.normal, U = g.attributes.uv, C = o.material.vertexColors ? g.attributes.color : null, c = o.material.color, n = P.count; M.multiplyMatrices(inv, o.matrixWorld); N.getNormalMatrix(M);
      for (let i = 0; i < n; i++) {
        p.fromBufferAttribute(P, i).applyMatrix4(M); const a = (v0 + i) * 3; pos[a] = p.x; pos[a + 1] = p.y; pos[a + 2] = p.z;
        if (Q) { p.fromBufferAttribute(Q, i).applyMatrix3(N).normalize(); nor[a] = p.x; nor[a + 1] = p.y; nor[a + 2] = p.z; } else nor[a + 1] = 1;
        if (U) { uv[(v0 + i) * 2] = U.getX(i); uv[(v0 + i) * 2 + 1] = U.getY(i); }
        col[a] = c.r * (C ? C.getX(i) : 1); col[a + 1] = c.g * (C ? C.getY(i) : 1); col[a + 2] = c.b * (C ? C.getZ(i) : 1);
      }
      const ic = g.index ? g.index.count : n; for (let i = 0; i < ic; i++) idx[i0 + i] = v0 + (g.index ? g.index.getX(i) : i);
      items.push({ o, i0, ic, m: o.material, g, s: sig(o) }); v0 += n; i0 += ic;
    }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); G.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); G.setAttribute('color', new THREE.BufferAttribute(col, 3)); G.setIndex(new THREE.BufferAttribute(idx, 1)); G.computeBoundingSphere();
    const m = list[0].material.clone(); m.vertexColors = true; m.color.setRGB(1, 1, 1);
    const B = new THREE.Mesh(G, m); B.name = 'gathered'; B.castShadow = list[0].castShadow; B.receiveShadow = list[0].receiveShadow; B.matrixAutoUpdate = false; B.raycast = () => {}; B.userData.noBatch = true; root.add(B); stats.batches++;
    for (const it of items) { it.B = B; it.root = root; it.zone = job.group; it.w = chain(it.o, root); it.mask = it.o.layers.mask; it.o.layers.mask = 1 << STORE; watch.push(it); stats.gathered++; }
  }
  function release(it) {
    const ix = it.B.geometry.index; ix.array.fill(ix.array[it.i0], it.i0, it.i0 + it.ic); ix.addUpdateRange ? ix.addUpdateRange(it.i0, it.ic) : 0; ix.needsUpdate = true;
    it.o.layers.mask = it.mask; it.gone = true; stats.released++;
  }
  const same = (it) => {
    const o = it.o; if (o.material !== it.m || o.geometry !== it.g || o.layers.mask !== 1 << STORE || !visibleIn(o, it.root)) return false;
    let p = o; while (p && p !== it.root) p = p.parent; if (!p) return false;             // taken out of the scene
    if (Math.abs(chain(o, it.root) - it.w) > 1e-5) return false; const m = o.material, s = it.s; return (m.color ? m.color.r + m.color.g * 7 + m.color.b * 49 : 0) === s[0] && (m.emissive ? (m.emissive.r + m.emissive.g * 7 + m.emissive.b * 49) * m.emissiveIntensity : 0) === s[1] && m.opacity === s[2];
  };
  return {
    stats, STORE, eligible,
    // hidden places are not walked through every frame
    enter,
    tick(dt) {
      // what was hidden or not there yet the first time (the opening hides half the lane) is looked for again
      if (!job && enabled && cur && (again -= dt) < 0) { let n = 0; const count = (o) => { if (!o.visible || o.userData.noBatch || n > 40) return; if (eligible(o)) n++; for (const c of o.children) count(c); }; count(cur); again = n > 40 ? 4 : 15; if (n > 40) job = { group: cur, t: 0, phase: 0, seen: new Map() }; }
      if (job) {
        job.t += dt;
        if (job.phase === 0 && job.t > .15) { job.group.traverse(o => { job.seen.set(o, local(o)); }); job.phase = 1; }
        else if (job.phase === 1 && job.t > 1.1) collect();
        else if (job.phase === 2) { const t0 = performance.now(); while (job.list.length && performance.now() - t0 < 5) build(job.list.pop()); if (!job.list.length) { done.set(job.group, true); job = null; } }
      }
      // everything gathered in the place he is in is looked at about ten times a second
      const n = Math.min(watch.length, Math.ceil(watch.length / 5)); let dead = 0;
      for (let k = 0; k < n; k++) { wi = (wi + 1) % watch.length; const it = watch[wi]; if (it.gone) { dead++; continue; } if (it.zone === cur && !same(it)) release(it); }
      if (dead > 200) { for (let i = watch.length - 1; i >= 0; i--) if (watch[i].gone) watch.splice(i, 1); wi = 0; }
    },
  };
}
