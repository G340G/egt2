// EPISTASSI — the clothes. Cut by scripts/build-garments.py from the MakeHuman body (CC0) and skinned to the
// joints the rig already has: every pose, walk and habit moves real cloth with shoulders, armpits and
// elbows, where there used to be tubes and balls. Shared geometry; one skeleton and six or seven draws each.
import * as THREE from 'three';

const BASE = new URL('../assets/heads/', import.meta.url); let META = null, BIN = null;
try {
  const [m, b] = await Promise.all([fetch(new URL('garments.json', BASE)).then(r => r.ok ? r.json() : null), fetch(new URL('garments.bin', BASE)).then(r => r.ok ? r.arrayBuffer() : null)]);
  if (m && b) { META = m; BIN = b; }
} catch (e) { /* the lofted bodies are used instead */ }
export const GARMENTS_READY = !!META;

const cache = {};
function part(body, name) {
  const key = body + name; if (cache[key]) return cache[key];
  const q = META.bodies[body].parts[name]; if (!q) return null; const g = new THREE.BufferGeometry(), n = q.n;
  const p16 = new Int16Array(BIN, q.pos, n * 3), pos = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) pos[i] = p16[i] * 1.2 / 32767;
  const u16 = new Uint16Array(BIN, q.uv, n * 2), uv = new Float32Array(n * 2); for (let i = 0; i < n * 2; i++) uv[i] = u16[i] / 65535 * 4 - 1;
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(BIN, q.nor, n * 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(BIN, q.si, n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(BIN, q.sw, n * 4), 4, true));
  if (name === 'neck') { const c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const y = pos[i * 3 + 1], z = pos[i * 3 + 2], a = THREE.MathUtils.lerp(1, .38, THREE.MathUtils.smoothstep(y, .605, .662) * (z > 0 ? 1 : .6)) * THREE.MathUtils.lerp(.8, 1, THREE.MathUtils.smoothstep(y, .52, .57)); c[i * 3] = a; c[i * 3 + 1] = a * a * .1 + a * .9; c[i * 3 + 2] = a * a * .2 + a * .8; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(BIN, q.index[0], q.index[1]), 1)); return (cache[key] = g);
}
const JACKETS = ['cardigan', 'jacket', 'blazer', 'coat', 'work'];

// m: { top, under, legs, skin } materials; how: 'leather' is a jacket hanging open over what was there
export function dress(P, kind, m) {
  const s = P.spec, W = s.w, k = P.k, body = s.female ? 'f' : s.heavy || W > 1.12 ? 'h' : 'm', inv = META.bodies[body].inv;
  if (!P.skeleton) {
    const [a0, a1] = P.arms, [l0, l1] = P.legs, bones = [P.hips, P.spine, P.chest, P.neck, a0.sh, a0.el, a0.wr, a1.sh, a1.el, a1.wr, l0.th, l0.kn, l0.an, l1.th, l1.kn, l1.an], S = new THREE.Matrix4().makeScale(W, k, W);
    for (const a of P.arms) for (const f of [a.H.thumb, ...a.H.fingers]) bones.push(f.base, f.mid, f.tip);
    P.skeleton = new THREE.Skeleton(bones, META.bones.map(b => { const q = new THREE.Matrix4().fromArray(inv[b]); return /^(f|w)/.test(b) ? q : q.premultiply(S); }));
  }
  (P.garment || []).forEach(o => o.removeFromParent()); P.garment = [];
  const I = new THREE.Matrix4(), add = (name, mat) => { const g = part(body, name); if (!g) return null; const o = new THREE.SkinnedMesh(g, mat); o.name = name; o.bind(P.skeleton, I); o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .95 * k, 0), 1.45 * k); o.castShadow = /chest|belly|sleeve|trousers|bare/.test(name); o.receiveShadow = true; P.root.add(o); P.garment.push(o); return o; };
  const both = (mat) => { const q = mat.clone(); q.side = THREE.DoubleSide; q.shadowSide = THREE.DoubleSide; return q; };
  P.trousers = add('trousers', m.legs); if (P.neckMesh) P.neckMesh.visible = false; { const nm = P.neckMat || (P.neckMat = m.skin.clone()); nm.vertexColors = true; nm.color.copy(m.skin.color); add('neck', nm).castShadow = false; } P.handMesh = add('hand', P.handMesh?.material || m.skin);
  for (const a of P.arms) { const gone = []; a.wr.traverse(o => { if (o.isMesh && o.material === m.skin && !o.isSkinnedMesh) gone.push(o); }); gone.forEach(o => { if (o === a.H.palm) o.geometry = new THREE.BufferGeometry(); else o.removeFromParent(); }); }
  if (kind === 'leather') {
    P.shirt = add('shirt_chest', m.under); P.belly = add('shirt_belly', m.under); add('c_shirt', both(m.under)); P.jacketMesh = add('open_chest', m.top); add('open_belly', m.top); P.sleeves = add('open_sleeve', m.top); add('open_lapel', m.face || m.top); add('open_collar', both(m.face || m.top)); add('belt', m.face || m.top); add('open_zip', m.steel || m.top);
    P.chestMesh = m.shirtFirst ? P.shirt : P.jacketMesh; P.layer = .02;
  } else if (JACKETS.includes(kind)) {
    P.chestMesh = add('v_chest', m.top); P.belly = add('v_belly', m.top); P.sleeves = add('v_sleeve', m.top); add('front', m.under);
    if (kind !== 'cardigan') add('v_collar', P.lapelMat = both(m.top)); if (kind === 'blazer' || kind === 'coat') add('v_lapel', m.top); add(kind === 'cardigan' ? 'c_crew' : 'c_shirt', both(m.under)); P.layer = .02;
  } else {
    P.chestMesh = add('shirt_chest', m.top); P.belly = add('shirt_belly', m.top); P.layer = 0;
    if (kind === 'tee') { P.sleeves = add('tee_sleeve', m.top); add('bare_upper', m.skin); P.bareArms = add('bare_fore', m.skin); } else P.sleeves = add('shirt_sleeve', m.top);
    const c = both(m.top); if (kind === 'shirt') add('c_shirt', c); else if (kind === 'track') add('c_stand', c); else if (kind === 'cassock') { add('c_roman', c); add('c_tab', both(m.under)); } else add(kind === 'knit' && !s.female ? 'c_roll' : 'c_crew', c);
    P.collarMats = [c];
  }
  if (P.belt) P.belt.visible = false;
  return P.garment;
}
// the lofted body underneath is no longer drawn (its joints, and what hangs on them, still are)
export function undressLoft(list) { list.forEach(o => { o.visible = false; o.userData.loft = true; }); }
