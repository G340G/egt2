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
  // the slope from the neck to the shoulder, and a rounder, narrower cap to the arm: cut straight from the body in its
  // A pose they come out as a coat hanger once the arms hang down
  if (name !== 'hand' && name !== 'trousers' && name !== 'belt') { const ss = THREE.MathUtils.smoothstep, bell = (v, c, w) => Math.exp(-(((v - c) / w) ** 2)); for (let i = 0; i < n * 3; i += 3) { const x = Math.abs(pos[i]), y = pos[i + 1]; if (y < .5 || x > .32) continue; pos[i + 1] += .017 * bell(x, .092, .042) * ss(y, .545, .59) - .012 * bell(x, .215, .05) * ss(y, .505, .56); pos[i + 2] *= 1 - .1 * bell(x, .225, .05); } }
  // arms, not bolsters: thinner than they were cut between the shoulder and the elbow, by how much the vertex belongs to the arm
  if (name !== 'hand' && name !== 'trousers' && name !== 'belt') { const thin = body === 'f' ? .1 : .19, S = new Uint8Array(BIN, q.si, n * 4), W = new Uint8Array(BIN, q.sw, n * 4), p = new THREE.Vector3(), sm = THREE.MathUtils.smoothstep;
    ['sh0', 'sh1'].forEach(b => { const at = META.bones.indexOf(b), M = new THREE.Matrix4().fromArray(META.bodies[body].inv[b]), I = M.clone().invert(); for (let i = 0; i < n; i++) { let w = 0; for (let k = 0; k < 4; k++) if (S[i * 4 + k] === at) w += W[i * 4 + k] / 255; if (w < .02) continue; p.fromArray(pos, i * 3).applyMatrix4(M); const t = -p.y, k = 1 - thin * w * sm(t, -.06, .05) * (1 - .8 * sm(t, .2, .31)); p.x *= k; p.z *= k; p.applyMatrix4(I).toArray(pos, i * 3); } }); }
  // the nape of the two men's bodies is cut 8 to 20 mm behind their collars: it is drawn in until the cloth goes round it
  if (name === 'neck' && body !== 'f') { const Y = [.49, .52, .54, .56, .58, .6, .62, .645], F = [.86, .88, .78, .7, .74, .82, .94, 1]; for (let i = 0; i < n * 3; i += 3) { const y = pos[i + 1], z = pos[i + 2]; if (z >= 0 || y >= Y[7]) continue; let j = 0; while (j < 6 && y > Y[j + 1]) j++; pos[i + 2] = z * THREE.MathUtils.lerp(F[j], F[j + 1], THREE.MathUtils.clamp((y - Y[j]) / (Y[j + 1] - Y[j]), 0, 1)); } }
  const u16 = new Uint16Array(BIN, q.uv, n * 2), uv = new Float32Array(n * 2); for (let i = 0; i < n * 2; i++) uv[i] = u16[i] / 65535 * 4 - 1;
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(BIN, q.nor, n * 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(BIN, q.si, n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(BIN, q.sw, n * 4), 4, true));
  if (name === 'neck') { const c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const y = pos[i * 3 + 1], z = pos[i * 3 + 2], a = THREE.MathUtils.lerp(1, .38, THREE.MathUtils.smoothstep(y, .605, .662) * THREE.MathUtils.clamp(.62 + z * 14, .12, 1)) * THREE.MathUtils.lerp(.8, 1, THREE.MathUtils.smoothstep(y, .52, .57)); c[i * 3] = a; c[i * 3 + 1] = a * a * .1 + a * .9; c[i * 3 + 2] = a * a * .2 + a * .8; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  let ix = new Uint16Array(BIN, q.index[0], q.index[1]);
  if (name === 'neck') return (cache[key] = raise(g, pos, ix, n));
  // what is worn under something open is only cut where it shows: under the cloth it would come through when an arm moves
  const inner = name === 'front' ? .098 : 0; if (inner) { const keep = []; for (let i = 0; i < ix.length; i += 3) { let hid = true; for (let j = 0; j < 3; j++) { const v = ix[i + j] * 3; if (Math.abs(pos[v]) < inner || pos[v + 1] > .56) hid = false; } if (!hid) keep.push(ix[i], ix[i + 1], ix[i + 2]); } ix = new Uint16Array(keep); }
  untwist(g, body, pos, n);
  g.setIndex(new THREE.BufferAttribute(ix, 1)); return (cache[key] = g);
}
// the neck goes on up inside the head, narrowing: from no side is there air between the two when the head turns or tips
function raise(g, pos, ix, n) {
  let mx = -9; for (let i = 0; i < n; i++) mx = Math.max(mx, pos[i * 3 + 1]);
  const seen = new Map(), rim = []; for (let i = 0; i < n; i++) if (pos[i * 3 + 1] > mx - .002) { const a = Math.atan2(pos[i * 3], pos[i * 3 + 2] + .018), k = Math.round(a * 60); if (!seen.has(k)) { seen.set(k, 1); rim.push({ i, a }); } } rim.sort((a, b) => a.a - b.a);
  const R = [[0, 1, 0], [.014, .985, 0], [.034, .95, -.003], [.06, .84, -.008], [.085, .6, -.012]], m = rim.length, N = n + m * R.length, P = new Float32Array(N * 3), out = {}; P.set(pos);
  for (const [k, sz, nm] of [['normal', 4, 1], ['uv', 2, 0], ['skinIndex', 4, 0], ['skinWeight', 4, 1], ['color', 3, 0]]) { const A = g.attributes[k]; if (!A) continue; const B = new A.array.constructor(N * sz); B.set(A.array); R.forEach((r, j) => rim.forEach((v, q) => { for (let c = 0; c < sz; c++) B[(n + j * m + q) * sz + c] = A.array[v.i * sz + c]; })); out[k] = new THREE.BufferAttribute(B, sz, !!nm); }
  R.forEach((r, j) => rim.forEach((v, q) => { const o = (n + j * m + q) * 3; P[o] = pos[v.i * 3] * r[1]; P[o + 1] = mx + r[0]; P[o + 2] = (pos[v.i * 3 + 2] + .018) * r[1] - .018 + r[2]; }));
  const I = Array.from(ix); for (let j = 0; j < R.length - 1; j++) for (let q = 0; q < m; q++) { const a = n + j * m + q, b = n + j * m + (q + 1) % m, c = a + m, d = b + m; I.push(a, b, c, b, d, c); }
  const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.BufferAttribute(P, 3)); for (const k in out) h.setAttribute(k, out[k]); h.setIndex(I); return h;
}
// An upper arm that turns about its own length does not take the shoulder with it: the turn is spread down the arm over
// two more joints (none at the cap, half way, all of it at the elbow), or crossed arms swell at the shoulder
const TW = () => META.bones.length;
function untwist(g, body, pos, n) {
  const si = g.attributes.skinIndex.array.slice(), sw = g.attributes.skinWeight.array.slice(), p = new THREE.Vector3(); let any = false;
  ['sh0', 'sh1'].forEach((b, a) => {
    const at = META.bones.indexOf(b); if (at < 0) return; const M = new THREE.Matrix4().fromArray(META.bodies[body].inv[b]);
    for (let i = 0; i < n; i++) {
      let s = -1, f = -1; for (let k = 0; k < 4; k++) { if (sw[i * 4 + k] && si[i * 4 + k] === at) s = i * 4 + k; else if (!sw[i * 4 + k]) f = i * 4 + k; } if (s < 0) continue;
      p.fromArray(pos, i * 3).applyMatrix4(M); const t = Math.min(1, Math.max(0, (-p.y - .02) / .25)) * 2, w = sw[s], lo = Math.min(1, Math.floor(t)), u = t - lo, J = [TW() + a * 2, TW() + a * 2 + 1, at], w1 = Math.round(w * u);
      if (f < 0) { si[s] = J[Math.round(t)]; any = true; continue; } si[s] = J[lo]; sw[s] = w - w1; si[f] = J[lo + 1]; sw[f] = w1; any = true;
    }
  });
  if (any) { g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); }
}
class Turn extends THREE.Bone { constructor(sh, k) { super(); this.of = sh; this.k = k; } updateMatrixWorld(f) { const r = this.of.rotation; this.position.copy(this.of.position); this.rotation.set(r.x, r.y * this.k, r.z, r.order); this.updateMatrix(); super.updateMatrixWorld(true); } updateWorldMatrix(a, b) { const r = this.of.rotation; this.position.copy(this.of.position); this.rotation.set(r.x, r.y * this.k, r.z, r.order); super.updateWorldMatrix(a, b); } }
const JACKETS = ['cardigan', 'jacket', 'blazer', 'coat', 'work'];

// m: { top, under, legs, skin } materials; how: 'leather' is a jacket hanging open over what was there
export function dress(P, kind, m) {
  const s = P.spec, W = s.w, k = P.k, body = s.female ? 'f' : s.heavy || W > 1.12 ? 'h' : 'm', inv = META.bodies[body].inv;
  if (!P.skeleton) {
    const [a0, a1] = P.arms, [l0, l1] = P.legs, bones = [P.hips, P.spine, P.chest, P.neck, a0.sh, a0.el, a0.wr, a1.sh, a1.el, a1.wr, l0.th, l0.kn, l0.an, l1.th, l1.kn, l1.an], S = new THREE.Matrix4().makeScale(W, k, W);
    for (const a of P.arms) for (const f of [a.H.thumb, ...a.H.fingers]) bones.push(f.base, f.mid, f.tip);
    const names = [...META.bones]; [a0, a1].forEach((a, i) => { for (const k2 of [0, .5]) { const t = new Turn(a.sh, k2); a.sh.parent.add(t); bones.push(t); names.push('sh' + i); } });
    P.skeleton = new THREE.Skeleton(bones, names.map(b => { const q = new THREE.Matrix4().fromArray(inv[b]); return /^(f|w)/.test(b) ? q : q.premultiply(S); }));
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
