// EPISTASSI — the heads. Sculpted from the MakeHuman base and its shape targets (CC0) by
// scripts/build-heads.py: one topology for everybody, a different skull, nose, mouth and skin for each.
// Here they are put together: the face with its facial actions, the eyes, the lashes, and hair laid
// strand by strand (cards) over the real shape of that head. One head is five or six draws instead of
// the forty separate shapes it used to be.
import * as THREE from 'three';

const BASE = new URL('../assets/heads/', import.meta.url);
let META = null, BIN = null;
try {
  const [m, b] = await Promise.all([fetch(new URL('heads.json', BASE)).then(r => r.ok ? r.json() : null), fetch(new URL('heads.bin', BASE)).then(r => r.ok ? r.arrayBuffer() : null)]);
  if (m && b) { META = m; BIN = b; }
} catch (e) { /* the old modelled heads are used instead */ }
export const HEADS_READY = !!META;

const Q16 = .3 / 32767, ss = THREE.MathUtils.smoothstep, L = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
const bell = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash = (str) => { let h = 7; for (const c of str) h = h * 31 + c.charCodeAt(0) | 0; return h; };
const DY = .11;                       // the skull mesh sits at y .11 in the head, as the old one did

let shared = null, EGG = null, EGGM = null;
function common() {
  if (shared) return shared;
  const n = META.count, uv16 = new Uint16Array(BIN, META.uv, n * 2), uv = new Float32Array(n * 2); for (let i = 0; i < n * 2; i++) uv[i] = uv16[i] / 65535;
  const t16 = new Int16Array(BIN, META.template, n * 3), T = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) T[i] = t16[i] * Q16;
  const weld = new Uint16Array(BIN, META.weld, n), part = new Uint8Array(BIN, META.part, n);
  const all = new Uint16Array(BIN, META.index[0], META.index[1] + META.index[2]), index = all, lash = new Uint16Array(BIN, META.lash[0], META.lash[1]);
  const names = Object.keys(META.morphs), M = names.map(k => { const [a, b, c] = META.morphs[k]; return { hot: new Uint16Array(BIN, a, c), d: new Int16Array(BIN, b, c * 3) }; });
  const dense = M.map(m => { const a = new Float32Array(n * 3); m.hot.forEach((v, i) => { for (let k = 0; k < 3; k++) a[v * 3 + k] = m.d[i * 3 + k] * .05 / 32767; }); return a; });
  const loader = new THREE.TextureLoader(), tex = (f, srgb) => { const t = loader.load(new URL(f, BASE).href); t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  // the nape belongs to the neck: a face that hangs below the hairline there would stand off it like a collar
  const nape = (i) => { let y = 0, z = 0; for (let k = 0; k < 3; k++) { y += T[index[i + k] * 3 + 1] / 3; z += T[index[i + k] * 3 + 2] / 3; } return z < -.008 && y < .058; };
  return (shared = { n, uv, T, weld, part, index, lash, names, M, dense, tex, nor: tex('skin-n.jpg'), skins: {}, morphN: null, shown: index.filter((v, i) => part[index[i - i % 3]] !== 1 && !(i < META.index[1] && part[index[i - i % 3]] === 2 && T[index[i - i % 3] * 3 + 1] < .02) && !(i < META.index[1] && nape(i - i % 3))) });
}
// normals across the UV seams: the copies of one point share theirs
function weldedNormals(pos, index, weld) {
  const n = pos.length / 3, N = new Float32Array(n * 3), W = new Float32Array(n * 3);
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 3, b = index[i + 1] * 3, c = index[i + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const v of [index[i], index[i + 1], index[i + 2]]) { const w = weld[v] * 3; W[w] += x; W[w + 1] += y; W[w + 2] += z; }
  }
  for (let i = 0; i < n; i++) { const w = weld[i] * 3, l = Math.hypot(W[w], W[w + 1], W[w + 2]) || 1; for (let k = 0; k < 3; k++) N[i * 3 + k] = W[w + k] / l; }
  return N;
}
function headData(name) {
  const C = common(), H = META.heads[name], p16 = new Int16Array(BIN, H.pos, C.n * 3), pos = new Float32Array(C.n * 3); for (let i = 0; i < C.n * 3; i++) pos[i] = p16[i] * Q16;
  for (let i = 0; i < C.n; i++) pos[i * 3 + 1] -= DY;
  const nor = weldedNormals(pos, C.index, C.weld);
  if (!C.morphN) C.morphN = C.dense.map(d => { const q = pos.slice(); for (let i = 0; i < q.length; i++) q[i] += d[i]; const m = weldedNormals(q, C.index, C.weld); for (let i = 0; i < m.length; i++) m[i] -= nor[i]; return m; });
  return { C, H, pos, nor };
}

// ---- eyes ------------------------------------------------------------------------------------------
const IRIS = {};
function eyeTexture(hex, tired = .5) {
  const key = hex + '_' + tired; if (IRIS[key]) return IRIS[key];
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), R = rng(hex + 3), X = 128, Y = 128;
  // the texture is laid on the front of the ball: the pupil in the middle, the whites going pink and grey to the edge
  const w = g.createRadialGradient(X, Y, 20, X, Y, 128); w.addColorStop(0, '#d9d3c8'); w.addColorStop(.42, '#cfc6b9'); w.addColorStop(.62, '#a98d80'); w.addColorStop(1, '#5b3a34'); g.fillStyle = w; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 26 * (.5 + tired); i++) { const a = R() * 6.283; let r = 118; g.strokeStyle = `rgba(150,36,28,${.12 + R() * .3})`; g.lineWidth = .6 + R() * .9; g.beginPath(); g.moveTo(X + Math.cos(a) * r, Y + Math.sin(a) * r); let b = a; while (r > 52 + R() * 26) { r -= 7; b += (R() - .5) * .16; g.lineTo(X + Math.cos(b) * r, Y + Math.sin(b) * r); } g.stroke(); }
  const col = new THREE.Color(hex), css = (k) => { const q = col.clone().multiplyScalar(k); return `rgb(${q.r * 255 | 0},${q.g * 255 | 0},${q.b * 255 | 0})`; }, ir = 40;
  const ig = g.createRadialGradient(X, Y, 8, X, Y, ir); ig.addColorStop(0, css(2.3)); ig.addColorStop(.55, css(1.7)); ig.addColorStop(.84, css(1.1)); ig.addColorStop(1, 'rgba(10,8,8,.95)'); g.fillStyle = ig; g.beginPath(); g.arc(X, Y, ir, 0, 7); g.fill();
  for (let i = 0; i < 130; i++) { const a = R() * 6.283, r0 = 13 + R() * 6, r1 = 24 + R() * 14; g.strokeStyle = R() < .5 ? `rgba(255,235,200,${R() * .22})` : `rgba(0,0,0,${R() * .35})`; g.lineWidth = .8; g.beginPath(); g.moveTo(X + Math.cos(a) * r0, Y + Math.sin(a) * r0); g.lineTo(X + Math.cos(a + .04) * r1, Y + Math.sin(a + .04) * r1); g.stroke(); }
  g.fillStyle = '#050404'; g.beginPath(); g.arc(X, Y, 15, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (IRIS[key] = t);
}
let EYE_GEO = null;
function eyeGeometry() {
  if (EYE_GEO) return EYE_GEO;
  const g = new THREE.SphereGeometry(1, 20, 14), p = g.attributes.position, u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.acos(clamp(z, -1, 1)) / 1.75, r = Math.hypot(x, y) || 1, k = Math.min(1, a) * .5; u.setXY(i, .5 + x / r * k, .5 + y / r * k); if (z > .86) p.setZ(i, z + (z - .86) * .35); }
  return (EYE_GEO = g);
}

// ---- hair ------------------------------------------------------------------------------------------
let STRANDS = null, SHEET = null;
function strandTexture() {
  if (STRANDS) return STRANDS;
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d'), R = rng(99); g.clearRect(0, 0, 1024, 256);
  // four locks side by side: full at the root, splitting toward the tip. White, so that the colour comes from the person
  for (let k = 0; k < 4; k++) for (let i = 0; i < 92; i++) {
    const X = k * 256, x0 = X + 16 + R() * 224, start = Math.pow(R(), 1.6) * 46, end = 256 * (.5 + .5 * Math.pow(R(), .55)), v = 96 + R() * 159 | 0, bend = (R() - .5) * 44, mid = X + 128; g.lineWidth = 2 + R() * 3;
    const pull = k === 3 ? .2 : .5; let px = null, py = 0; for (let y = start; y <= end; y += 8) { const t = y / 256, x = clamp(L(x0, mid, t * t * pull) + bend * t * t, X + 6, X + 250); if (px !== null) { g.strokeStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(px, py); g.lineTo(x, y + .5); g.stroke(); } px = x; py = y; }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; return (STRANDS = t);
}
function sheetTexture() {
  if (SHEET) return SHEET;
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'), R = rng(31); g.fillStyle = '#5a5a5a'; g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 620; i++) { const v = 50 + R() * 190 | 0; g.strokeStyle = `rgba(${v},${v},${v},.7)`; g.lineWidth = .7 + R(); const x = R() * 256; g.beginPath(); g.moveTo(x, -4); g.bezierCurveTo(x + (R() - .5) * 14, 40, x + (R() - .5) * 14, 90, x, 132); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.6, 1); return (SHEET = t);
}
// the hair's own sheen runs across the strand, not along it (a cheap Kajiya-Kay on top of the standard light)
function hairMaterial(color, opts = {}) {
  const m = new THREE.MeshStandardMaterial({ color, map: strandTexture(), vertexColors: true, alphaTest: .42, side: THREE.DoubleSide, roughness: .62, metalness: 0, ...opts });
  return m;
}
export function headShape(D) {   // the distance from the centre of the skull to the skin, in every direction
  const NT = 26, NP = 52, G = new Float32Array(NT * NP), c = new THREE.Vector3(0, .165 - DY, -.012), { pos, C } = D;
  for (let i = 0; i < C.n; i++) { if (C.part[i] === 2) continue; const x = pos[i * 3] - c.x, y = pos[i * 3 + 1] - c.y, z = pos[i * 3 + 2] - c.z, r = Math.hypot(x, y, z); if (Math.abs(x) > .078 && y < 0) continue; const a = Math.min(NT - 1, Math.acos(y / r) / Math.PI * NT | 0), b = ((Math.atan2(x, z) / Math.PI * .5 + .5) * NP | 0) % NP; G[a * NP + b] = Math.max(G[a * NP + b], r); }
  for (let k = 0; k < 8; k++) for (let a = 0; a < NT; a++) for (let b = 0; b < NP; b++) if (!G[a * NP + b]) { let s = 0, n = 0; for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = a + da, w = (b + db + NP) % NP; if (q >= 0 && q < NT && G[q * NP + w]) { s += G[q * NP + w]; n++; } } if (n) G[a * NP + b] = s / n; }
  const at = (a, b) => G[clamp(a, 0, NT - 1) * NP + ((b % NP) + NP) % NP];
  const R = (x, y, z) => { const r = Math.hypot(x, y, z) || 1, a = Math.acos(y / r) / Math.PI * NT - .5, b = (Math.atan2(x, z) / Math.PI * .5 + .5) * NP - .5, a0 = Math.floor(a), b0 = Math.floor(b), u = a - a0, v = b - b0; return L(L(at(a0, b0), at(a0, b0 + 1), v), L(at(a0 + 1, b0), at(a0 + 1, b0 + 1), v), u); };
  return { c, R };
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _n = new THREE.Vector3(), _d = new THREE.Vector3(), _s = new THREE.Vector3();
class Cards {
  constructor(shape, R) { this.s = shape; this.R = R; this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.root = []; }
  // one lock: it leaves the skin at `root`, follows `dir(p, t, n)` and never goes through the head
  add(root, vertex, { len, width, seg = 6, off = .003, lift = 0, dir, curl = 0, curlF = 9, tone = 1, tip = .35, flat = 0, variant = null, free = false }) {
    const { c, R } = this.s, rnd = this.R, p = root.clone(), base = this.p.length / 3, k = variant ?? (rnd() * 4 | 0), ph = rnd() * 6.28, st = len / seg, q = new THREE.Vector3(), prev = new THREE.Vector3(); if (!free) { _b.copy(p).sub(c); const r = _b.length(); p.copy(c).addScaledVector(_b, (r + off) / r); }
    for (let j = 0; j <= seg; j++) {
      const t = j / seg; _n.copy(p).sub(c).normalize(); dir(_d.set(0, 0, 0), p, t, _n); _d.normalize(); prev.copy(p);
      _s.crossVectors(_d, _n).normalize(); q.copy(p); if (curl) { const a = ph + t * curlF; q.addScaledVector(_s, Math.sin(a) * curl * ss(t, 0, .4)).addScaledVector(_n, (Math.cos(a) + 1) * curl * .8 * ss(t, 0, .3)); }
      const w = width * (1 - (1 - tip) * t * t) * .5, sh = tone * L(.5, 1, ss(t, 0, .35)) * (.9 + .1 * Math.sin(ph + t * 5));
      for (const e of [-1, 1]) { this.p.push(q.x + _s.x * w * e, q.y + _s.y * w * e, q.z + _s.z * w * e); _a.copy(_n).addScaledVector(_s, e * .45).normalize(); this.n.push(_a.x, _a.y, _a.z); this.u.push((k + (e + 1) / 2) / 4, t * .97 + .01); this.c.push(sh, sh, sh); this.root.push(vertex); }
      if (j < seg) { const i = base + j * 2; this.i.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); p.addScaledVector(_d, st); if (!free) { _b.copy(p).sub(c); const r = _b.length(), want = R(_b.x, _b.y, _b.z) + off + lift * Math.sin(Math.min(1, t * 1.2 + .2) * Math.PI * .5) ; const f = flat && p.y + DY > .118 ? flat : 0; if (r < want || f) p.copy(c).addScaledVector(_b, (r < want ? want : L(r, want, f)) / r); } }
    }
  }
  mesh(mat, C) {   // with C, the lock moves with the face it grows from (beards)
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i);
    if (C) { g.morphTargetsRelative = true; g.morphAttributes.position = C.dense.map(d => { const a = new Float32Array(this.root.length * 3); this.root.forEach((v, i) => { a[i * 3] = d[v * 3]; a[i * 3 + 1] = d[v * 3 + 1]; a[i * 3 + 2] = d[v * 3 + 2]; }); return new THREE.BufferAttribute(a, 3); }); }
    const m = new THREE.Mesh(g, mat); m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; return m;
  }
}
// where hair grows, in the coordinates of the average face: the hairline at the brow, round the ear, down to the nape
const scalpAt = (x, y, z, hi = 0) => { const ax = Math.abs(x); if (z > .012) return y - (.196 + hi + .010 * bell(ax, .03, .02) - .062 * ss(ax, .046, .066)); return Math.min(y - (.075 + .05 * ss(z, -.03, .012)), ax > .071 && z > -.03 && y < .15 ? -1 : 1); };
function sampler(D, R, test) {   // random points of the skin where test(x, y, z of the template) holds
  const { C, pos, nor } = D, tris = [], area = []; let sum = 0;
  for (let i = 0; i < META.index[1]; i += 3) {
    const [a, b, c] = [C.index[i], C.index[i + 1], C.index[i + 2]]; if (C.part[a] === 2) continue; const m = [0, 1, 2].map(k => (C.T[a * 3 + k] + C.T[b * 3 + k] + C.T[c * 3 + k]) / 3); if (!test(...m)) continue;
    _a.fromArray(pos, a * 3); _b.fromArray(pos, b * 3).sub(_a); _d.fromArray(pos, c * 3).sub(_a); sum += _b.cross(_d).length(); tris.push([a, b, c, m]); area.push(sum);
  }
  if (!tris.length) return null;
  return () => { const x = R() * sum; let lo = 0, hi = area.length - 1; while (lo < hi) { const m = lo + hi >> 1; area[m] < x ? lo = m + 1 : hi = m; } const [a, b, c, m] = tris[lo]; let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const w = 1 - u - v, f = (A, o) => A[a * 3 + o] * w + A[b * 3 + o] * u + A[c * 3 + o] * v; return { p: new THREE.Vector3(f(pos, 0), f(pos, 1), f(pos, 2)), n: new THREE.Vector3(f(nor, 0), f(nor, 1), f(nor, 2)), t: [f(C.T, 0), f(C.T, 1), f(C.T, 2)], v: w > u && w > v ? a : u > v ? b : c, m }; };
}
// a close cap of hair under the locks, so that no skin shows between them
function underCap(D, thick, mat, test, tone = .55) {
  const { C, pos, nor } = D, map = new Map(), p = [], n = [], u = [], col = [], idx = [];
  const T = C.T, inside = (v) => test(T[v * 3], T[v * 3 + 1], T[v * 3 + 2]);
  const vert = (v) => { if (map.has(v)) return map.get(v); const k = p.length / 3, d = clamp((inside(v) - .005) / .012, 0, 1), h = -.0025 + (thick + .0025) * d; p.push(pos[v * 3] + nor[v * 3] * h, pos[v * 3 + 1] + nor[v * 3 + 1] * h, pos[v * 3 + 2] + nor[v * 3 + 2] * h); n.push(nor[v * 3], nor[v * 3 + 1], nor[v * 3 + 2]); const q = Math.atan2(pos[v * 3], pos[v * 3 + 2]); u.push(q * 1.1, (pos[v * 3 + 1] % .2) * 1.2 + .12); col.push(tone, tone, tone); map.set(v, k); return k; };
  for (let i = 0; i < META.index[1]; i += 3) { const t = [C.index[i], C.index[i + 1], C.index[i + 2]]; if (C.part[t[0]] === 2 || t.every(v => inside(v) < 0)) continue; idx.push(...t.map(vert)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m;
}
const capMat = (color) => new THREE.MeshStandardMaterial({ color, map: sheetTexture(), vertexColors: true, roughness: .8 });
const down = new THREE.Vector3(0, -1, 0);

// a direction laid flat on the head at p; below the ears hair simply hangs
const lay = (d, n) => { const k = d.dot(n); if (k > 0) d.addScaledVector(n, -k * .97); return d; };
const hang = (d, p, x, side, back, out = .05) => { const y = p.y + DY, s = Math.sign(x.t[0] + side) || 1, over = ss(y, .115, .175); d.set(s * (1.15 * Math.pow(over, 1.5) + out * (1 - over)), -.35 - (1 - over), -back * (.3 + over) * (x.t[2] > .03 ? .9 : 1)); return d; };
const STYLES = {
  // n locks, their length and width; how far the hair stands off the head; the flow
  short: { n: 820, len: .052, w: .013, off: .006, lift: .005, flow: (d, p, t, n, x) => lay(d.set(x.t[0] * 4 + .25, x.t[1] < .17 ? -.9 : .05, x.t[1] < .17 ? -.6 : x.t[2] > .02 ? .25 : -1), n) },
  back: { n: 860, len: .07, w: .013, off: .004, lift: .005, flow: (d, p, t, n, x) => lay(d.set(x.t[0] * 2, x.t[1] < .17 ? -.75 : -.05, -1), n) },
  crop: { n: 900, len: .016, w: .009, off: .002, lift: .001, cap: .003, flow: (d, p, t, n, x) => lay(d.set(x.t[0] * 3, -.4, x.t[2] > 0 ? .7 : -.5), n).addScaledVector(n, .3) },
  knot: { n: 760, len: .15, w: .014, off: .003, lift: .002, seg: 9, flow: (d, p, t, n) => lay(d.set(0, .1 - DY, -.12).sub(p), n), bun: [0, .102 - DY, -.122, .033] },
  curls: { n: 1000, len: .055, w: .012, off: .004, lift: .008, curl: .0055, cf: 9, cap: .009, flow: (d, p, t, n, x) => lay(d.set(x.t[0] * 9 + .1, -.55, x.t[2] * 6 + .1), n).addScaledVector(n, .28 - t * .5) },
  tight: { n: 1000, len: .03, w: .010, off: .002, lift: .003, curl: .0035, cf: 8, cap: .005, flow: (d, p, t, n, x) => lay(d.set(x.t[0] * 7, -.5, x.t[2] * 5), n).addScaledVector(n, .16 - t * .4) },
  // drawn back off the face under a scarf; it has been a long day and some of it has come out
  pulled: { n: 900, len: .085, w: .010, off: .003, lift: .004, seg: 8, cap: .003, part: .012, wisps: 26, flow: (d, p, t, n, x) => lay(d.set((x.t[0] - .012) * 9, .05 - (x.t[1] < .17 ? .5 : 0), -1), n) },
  // long, a parting on the left, put behind one ear and let fall on the other side
  tucked: { n: 1050, len: .27, w: .013, off: .004, lift: .004, seg: 13, part: -.018, wisps: 30, flow: (d, p, t, n, x) => { const s = x.t[0] > -.018 ? 1 : -1, y = p.y + DY, over = ss(y, .115, .175); if (p.z > -.022 && y > .1) d.set(s * (s > 0 ? .75 : 1.0) * Math.pow(over, 1.4), s > 0 ? -.16 : -.42, s > 0 ? -1 : -.62); else d.set(s * .1 * over, -1, -.12); return lay(d, n); } },
  // long and pushed back with the fingers, many times a day: off the brow, behind the ears, some of it already on its way back
  pushed: { n: 1200, len: .23, w: .0105, off: .007, lift: .012, seg: 13, curl: .0034, cf: 7, cap: .005, hi: .007, wisps: 16, flow: (d, p, t, n, x) => { const y = p.y + DY; if (p.z > -.05 && y > .1) d.set(x.t[0] * 5, y > .2 ? .12 : -.14, -1); else d.set(Math.sign(x.t[0]) * .14, -1, y > .1 ? -.35 : -.08); return lay(d, n); } },
  receding: { n: 760, len: .055, w: .011, off: .003, lift: .003, flow: (d, p, t, n, x) => lay(d.set(x.t[0] * 2, x.t[1] < .17 ? -.75 : -.05, -1), n), hi: .017, skip: (x, R) => x.t[1] > .19 && x.t[2] > -.03 && R() < .6 },
  bald: { n: 520, len: .03, w: .009, off: .002, lift: .001, cap: .002, flow: (d, p, t, n, x) => lay(d.set(x.t[0] * 2, -.8, -1), n), only: (x, y, z) => .172 - y },
  fringe: { n: 900, len: .095, w: .013, off: .005, lift: .006, seg: 8, hi: -.003, flow: (d, p, t, n, x) => x.t[2] > -.02 && x.t[1] > .175 ? lay(d.set(-.55 - x.t[0] * 3, -.3 - t * 1.2, .8 - t * .8), n) : lay(d.set(x.t[0] * 4, -1, -.35), n) },
  long: { n: 1000, len: .27, w: .016, off: .004, lift: .003, seg: 12, flow: (d, p, t, n, x) => lay(hang(d, p, x, .004, .55), n) },
  bob: { n: 1000, len: .185, w: .016, off: .005, lift: .005, seg: 10, flow: (d, p, t, n, x) => { lay(hang(d, p, x, -.014, .3, .0), n); if (t > .75) d.x -= Math.sign(x.t[0] - .014) * .35; return d; } },
  longcurls: { n: 1150, len: .24, w: .015, off: .006, lift: .006, seg: 13, curl: .007, cf: 15, cap: .008, flow: (d, p, t, n, x) => lay(hang(d, p, x, .004, .5), n) },
};
const STYLE_OF = { short: 'short', crop: 'crop', bleach: 'crop', knot: 'knot', curls: 'curls', pulled: 'pulled', receding: 'receding', bald: 'bald', overeye: 'fringe', fringe: 'fringe', long: 'long', bob: 'bob', longcurls: 'longcurls', collar: 'back', longtop: 'back' };

function addHair(head, D, style, color, roots, R, face) {
  if (style === 'scarf') { addHair(head, D, 'pulled', color, roots, R, face); return addScarf(head, D); }
  const S = STYLES[face?.style || STYLE_OF[style] || 'short'], shape = D.shape, base = new THREE.Color(color), mat = hairMaterial(0xffffff), hi = S.hi || 0;
  // nobody's hairline is ruled: it wanders by a centimetre, and it is a little higher at the parting
  const h0 = R() * 6, edge = (x) => .0052 * Math.sin(x * 88 + h0) + .0034 * Math.sin(x * 223 + h0 * 2.3) + .0022 * Math.sin(x * 511 + h0 * 5);
  const test = (x, y, z) => { let v = scalpAt(x, y, z, hi); if (z > .012) v += edge(x) * (face?.fringe ? .4 : 1) - (S.part != null ? .007 * bell(x, S.part, .008) : 0); return S.only ? Math.min(v, S.only(x, y, z)) : v; };
  const cap = underCap(D, S.cap ?? .004, capMat(new THREE.Color(color).multiplyScalar(.8)), test); cap.position.y = DY; cap.castShadow = false; head.add(cap);
  const pick = sampler(D, R, (x, y, z) => test(x, y, z) > .001); if (!pick) return;
  const K = new Cards(shape, R); let made = 0;
  for (let i = 0; i < S.n * 2 && made < S.n; i++) {
    const x = pick(); if (S.skip?.(x, R)) continue; made++;
    // at the nape short hair lies down on the neck: nothing sticks out behind
    const front = x.t[2] > .02 && x.t[1] > .185 && !face?.fringe, nape = S.len < .1 && x.t[2] < -.02 && x.t[1] < .115, len = S.len * (.72 + R() * .5) * (front && S.len < .1 ? .85 : nape ? .42 : 1);
    K.add(x.p, x.v, { len, width: S.w * (.7 + R() * .6), seg: S.seg || 6, off: (S.cap ?? .004) + .0012 + S.off * (.15 + R() * .9), flat: S.curl ? .35 : .75, lift: S.lift * (.3 + R()), curl: S.curl ? S.curl * (.6 + R() * .7) : 0, curlF: (S.cf || 9) * (.8 + R() * .4), tone: .62 + R() * .55, dir: (d, p, t, n) => { S.flow(d, p, t, n, x); d.normalize(); if (nape) { d.set(x.t[0] * 2, -1, .32).normalize(); return d; } d.x += (x.v % 7 - 3) * .035; return d; } });
  }
  // no hem is one line: single hairs below it, and the finest of them at the brow and the temples
  const loose = sampler(D, R, (x, y, z) => { const v = test(x, y, z); return v > .0005 && v < .009; }); if (loose) for (let i = 0; i < (S.len < .02 ? 90 : 200); i++) { const x = loose(), back = x.t[2] < .012; K.add(x.p, x.v, { len: (back ? .013 + S.len * .12 : .009 + S.len * .1) * (.6 + R()), width: .0022 + R() * .002, seg: 4, off: .0012, flat: .9, lift: .0015 * R(), curl: S.curl ? S.curl * .5 : .0006, curlF: 6, tone: .7 + R() * .5, dir: (d, p, t, n) => { S.flow(d, p, t, n, x); d.normalize(); d.x += (R() - .5) * .25; return d.normalize(); } }); }
  if (S.len > .09 && !S.bun) for (let i = 0; i < 130; i++) { const x = pick(); K.add(x.p, x.v, { len: S.len * (1.02 + R() * .22), width: S.w * (.16 + R() * .16), seg: (S.seg || 6) + 2, off: (S.cap ?? .004) + .0012 + S.off * (.3 + R()), flat: .72, lift: S.lift * R(), curl: S.curl ? S.curl * (.6 + R() * .7) : .0012, curlF: (S.cf || 5), tone: .6 + R() * .5, dir: (d, p, t, n) => { S.flow(d, p, t, n, x); d.normalize(); d.x += (x.v % 7 - 3) * .04; return d; } }); }
  // strands that have got away: at the temples and in front of the ears
  for (let i = 0, left = S.wisps || 0; i < 6000 && left > 0; i++) { const x = pick(); if (x.t[2] < .02 || Math.abs(x.t[0]) < .035) continue; left--; const sd = Math.sign(x.t[0]); K.add(x.p, x.v, { len: .05 + R() * .06, width: .0024 + R() * .003, seg: 9, off: .003, lift: .004, curl: .002 + R() * .003, curlF: 5, tone: .7 + R() * .4, free: true, dir: (d, p, t, n) => d.set(sd * (.55 - t * .6) + n.x * .25, -1, .35 - t * .5 + n.z * .15) }); }
  if (S.bun) { const [bx, by, bz, br] = S.bun, bs = { c: new THREE.Vector3(bx, by, bz), R: () => br }; const B = new Cards(bs, R); for (let i = 0; i < 90; i++) { const a = R() * 6.28, z = R() * 2 - 1, r = Math.sqrt(1 - z * z), p = new THREE.Vector3(bx + Math.cos(a) * r * br, by + Math.sin(a) * r * br, bz + z * br), sp = R() < .5 ? 1 : -1; B.add(p, 0, { len: .07, width: .016, seg: 7, off: R() * .004, flat: .99, tone: .6 + R() * .5, dir: (d, q, t, n) => d.set(-n.y * sp, n.x * sp, .35) }); }
    for (const [k, v] of [['p', B.p], ['n', B.n], ['u', B.u], ['c', B.c]]) { if (k === 'p') B.off = K.p.length / 3; K[k].push(...v); } K.i.push(...B.i.map(q => q + B.off)); K.root.push(...B.root); }
  // colour: every lock a little different, dark where it leaves the head; bleached hair has its own roots
  const rc = roots != null ? new THREE.Color(roots) : null; for (let i = 0; i < K.c.length; i += 3) { const s = K.c[i], v = K.u[i / 3 * 2 + 1], q = rc ? ss(v, .04, .3) : 1; for (let k = 0; k < 3; k++) { const c = base.toArray()[k] * q + (rc ? rc.toArray()[k] * (1 - q) : 0); K.c[i + k] = c * s; } }
  const m = K.mesh(mat); m.position.y = DY; head.add(m); return m;
}
function addScarf(head, D) {   // a cotton scarf tied at the nape: the head itself, a few millimetres out, with folds
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), R = rng(5); g.fillStyle = '#5a463b'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 128; i += 2) { g.fillStyle = `rgba(0,0,0,${R() * .16})`; g.fillRect(0, i, 128, 1); g.fillRect(i, 0, 1, 128); } for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = 'rgba(196,170,138,.55)'; const X = x * 32 + (y % 2) * 16 + 8, Y = y * 32 + 12; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(X + Math.cos(k * 1.256) * 3.4, Y + Math.sin(k * 1.256) * 3.4, 1.9, 0, 7); g.fill(); } }
  const map = new THREE.CanvasTexture(c); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(2.4, 9); map.colorSpace = THREE.SRGBColorSpace;
  const cloth = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 1, side: THREE.DoubleSide });
  const m = underCap(D, .011, cloth, (x, y, z) => { const ax = Math.abs(x); return z > .0 ? Math.min(y - (.186 - .085 * ss(ax, .04, .078)), .034 + .006 * Math.sin(x * 60) - z) : y - (.055 + .04 * ss(z, -.06, 0)); }, .95), p = m.geometry.attributes.position, nr = m.geometry.attributes.normal, col = m.geometry.attributes.color;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = Math.sin(y * 210 + z * 130 + Math.sin(x * 50) * 1.4) * .0014 * ss(-z, -.06, .04); p.setXYZ(i, x + nr.getX(i) * f, y + nr.getY(i) * f, z + nr.getZ(i) * f); const s = .82 + f * 130; col.setXYZ(i, s, s, s); }
  m.geometry.computeVertexNormals(); m.position.y = DY; head.add(m);
  for (const sd of [-1, 1]) { const t = new THREE.Mesh(new THREE.ConeGeometry(.02, .11, 7, 3, true), cloth); t.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(t.geometry.attributes.position.count * 3).fill(.8), 3)); t.position.set(sd * .014, .012, -.088); t.rotation.set(.18, 0, sd * .2 + Math.PI * 0); t.scale.z = .35; head.add(t); }
  const k = new THREE.Mesh(new THREE.SphereGeometry(.016, 8, 6), cloth); k.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(k.geometry.attributes.position.count * 3).fill(.85), 3)); k.position.set(0, .062, -.088); k.scale.set(1.3, 1, .8); head.add(k);
  return m;
}
export function addBeard(P, color, o = {}) {
  const D = P.headData; if (!D) return false; const R = rng(hash(P.key) + 5), K = new Cards(D.shape, R), len = o.len ?? .022, grey = o.grey || 0;
  const grows = (x, y, z) => { const ax = Math.abs(x); if (z < -.004) return false; const top = .0735 + .046 * ss(ax, .036, .064), chin = y < top && y > .012 + (z < .03 ? .018 : 0), mou = ax < .0265 + .003 && y > .0725 && y < .0845; const lip = ax < .0285 && y > .0515 && y < .0745; return z > -.004 && ((chin && !lip) || (mou && !o.chinOnly)); };
  const pick = sampler(D, R, o.moustache ? (x, y, z) => Math.abs(x) < .029 && y > .0725 && y < .0845 && z > .05 : grows); if (!pick) return false;
  const base = new THREE.Color(color), white = new THREE.Color(0xb8b0a4), n = o.n ?? 620;
  for (let i = 0; i < n; i++) { const x = pick(), mou = x.t[1] > .0725 && Math.abs(x.t[0]) < .03 && x.t[2] > .05, sd = Math.sign(x.t[0]) || 1, a0 = K.c.length; K.add(x.p.addScaledVector(x.n, -.0008), x.v, { len: (mou ? .0095 : len) * (.6 + R() * .7), width: .0055 * (.7 + R() * .6), seg: 4, tone: .6 + R() * .6, free: true, curl: o.curl || .0012, curlF: 5, dir: (d, p, t, nn) => { nn.copy(x.n); return mou ? d.set(sd * 1.1, -.55, .1).addScaledVector(x.n, .1) : d.set(x.t[0] * 3, -1, .2).addScaledVector(x.n, .42 - t * .35); } }); const c = R() < grey ? white : base; for (let k = a0; k < K.c.length; k += 3) { const s = K.c[k]; K.c[k] = c.r * s; K.c[k + 1] = c.g * s; K.c[k + 2] = c.b * s; } }
  const m = K.mesh(hairMaterial(0xffffff), D.C); m.position.y = DY; P.head.add(m); P.faces.push(m); return true;
}

// ---- the head ---------------------------------------------------------------------------------------
const FACE = { first: { style: 'back', eyes: 0x5d6a63 }, tobia: { eyes: 0x4b3a26 }, ines: { eyes: 0x4a3524 }, ottavio: { eyes: 0x6c7a80 }, anna: { eyes: 0x4d4430 }, dario: { eyes: 0x5f7480 }, sergio: { eyes: 0x4a3a2a, style: 'pushed' }, marta: { eyes: 0x66724f }, pino: { eyes: 0x3f3020 }, gabri: { eyes: 0x5a6e62, fringe: true }, walter: { eyes: 0x5b6a70, style: 'tight' }, livia: { eyes: 0x6f8088, style: 'tucked' }, franco: { eyes: 0x3d2c1e }, don_remo: { eyes: 0x788489 }, the_widow: { eyes: 0x6a6f6a } };
export const skinOf = (P) => META && META.heads[P.headName] ? META.heads[P.headName].skin : null, skinRelief = () => common().nor;
export function headFor(key, female) {
  if (!META) return null; if (META.heads[key]) return key;
  const list = Object.keys(META.heads).filter(k => META.heads[k].female === !!female && !['first', 'tobia'].includes(k)); return list[Math.abs(hash(key)) % list.length];
}
export function buildHead(P, head, spec) {
  const name = headFor(P.key, spec.female); if (!name) return false;
  const D = headData(name), { C, H, pos, nor } = D, face = FACE[name] || {}; D.shape = headShape(D);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(C.uv, 2)); g.setIndex(new THREE.BufferAttribute(C.shown, 1));
  g.morphTargetsRelative = true; g.morphAttributes.position = C.dense.map(a => new THREE.BufferAttribute(a, 3)); g.morphAttributes.normal = C.morphN.map(a => new THREE.BufferAttribute(a, 3));
  const map = C.skins[name] || (C.skins[name] = C.tex(name + '.jpg', true));
  const mat = new THREE.MeshStandardMaterial({ map, normalMap: C.nor, normalScale: new THREE.Vector2(.55 + H.age / 90, .55 + H.age / 90), roughness: .56 });
  const skull = new THREE.Mesh(g, mat); skull.position.y = DY; skull.castShadow = true; skull.receiveShadow = false; head.add(skull); g.computeBoundingSphere(); g.boundingSphere.radius *= 1.1;
  P.skull = skull; P.headMat = mat; P.headGeo = g; P.headData = D; P.faces = [skull]; P.headName = name; P.bigHead = true;
  // the lashes move with the lids
  { const lg = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) lg.setAttribute(k, g.attributes[k]); lg.setIndex(new THREE.BufferAttribute(C.lash, 1)); lg.morphTargetsRelative = true; lg.morphAttributes.position = g.morphAttributes.position; const lm = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ color: 0x0e0a08, side: THREE.DoubleSide, transparent: true, opacity: spec.female ? .62 : .3, depthWrite: false })); lm.position.y = DY; lm.castShadow = false; lm.frustumCulled = false; head.add(lm); P.lashes = lm; P.faces.push(lm); }
  // in the shadow maps a head is an egg: nine thousand triangles with twenty-eight reads each are not worth a shadow
  { const sh = new THREE.Mesh(EGG || (EGG = new THREE.SphereGeometry(1, 12, 9)), EGGM || (EGGM = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }))); sh.scale.set(.078, .118, .098); sh.position.set(0, .12, 0); sh.castShadow = true; head.add(sh); P.headShade = sh; skull.castShadow = false; }
  // the eyes
  const em = new THREE.MeshStandardMaterial({ map: eyeTexture(spec.eyes ?? face.eyes ?? 0x4a3a2a, .6), roughness: .16, metalness: 0 });
  P.eyes = H.eyes.map((e) => { const m = new THREE.Mesh(eyeGeometry(), em); m.scale.setScalar(H.er * .86); m.position.set(e[0], e[1], e[2] + H.er * .1); m.castShadow = false; head.add(m); return m; });
  P.gaze = { x: 0, y: 0, tx: 0, ty: 0, t: 0 };
  // what the rest of the game asks of a face: ears for glasses and earrings, a mouth for smoke
  const mouth = new THREE.Group(); mouth.position.set(0, .062, surf(P, 0, .062) + .001); head.add(mouth); P.mouth = mouth; P.lids = []; P.lips = []; P.brows = [];
  const ex = Math.max(...Array.from({ length: C.n }, (_, i) => Math.abs(pos[i * 3 + 1] + DY - .125) < .01 && Math.abs(pos[i * 3 + 2]) < .02 ? Math.abs(pos[i * 3]) : 0)) || .075; P.ears = [-1, 1].map(s => ({ position: new THREE.Vector3(s * (ex - .012), .125, -.002), visible: true }));
  P.hairMesh = STYLES[face.style || STYLE_OF[spec.hair[0]]]?.bun || spec.hair[0] === 'scarf' ? null : addHair(head, D, spec.hair[0], spec.hair[1], spec.hair[2], rng(hash(name)), face);
  if (!P.hairMesh) addHair(head, D, spec.hair[0], spec.hair[1], spec.hair[2], rng(hash(name)), face);
  P.weights = Object.fromEntries(C.names.map((k, i) => [k, i])); P.w = new Float32Array(C.names.length); return true;
}
function surf(P, x, y) { const p = P.headGeo.attributes.position; let b = .08, best = 9; for (let i = 0; i < p.count; i++) { if (p.getZ(i) < .05) continue; const d = Math.hypot(p.getX(i) - x, p.getY(i) + DY - y); if (d < best) { best = d; b = p.getZ(i); } } return b; }

// FACS intensities to the sculpted actions; everything eased, nothing snaps except a blink
export function moveFace(P, au, open, blink, dt, t = 0) {
  const g = (k) => au[k] || 0, W = P.w, I = P.weights, r = Math.min(1, dt * 11);
  const set = (k, v, q = r) => { const i = I[k]; W[i] += (clamp(v, 0, 1.15) - W[i]) * q; };
  set('au1', g(1) * .9); set('au2', g(2) * .85); set('au4', g(4) * .95); set('au5', g(5) * .85 * (1 - blink)); set('au7', Math.min(.75, g(6) * .3 + g(7) * .5 + g('droop') * .3 + g(4) * .12) * (1 - blink));
  set('blink', Math.max(blink, g('droop') * .26), Math.min(1, dt * 30)); set('au10', g(9) * .8 + g(10) * .7 + g('contempt') * .35); set('au12', g(12) * .85 + g('contempt') * .3); set('au15', g(15) * .8); set('au20', g(20) * .8); set('au23', g(23) * .8 * (1 - open));
  const m = Math.min(1, dt * 20); set('open', open * .55 + g(26) * .12, m); set('part', g(12) > .7 ? .55 * g(12) : 0); set('pucker', open > .05 ? (Math.sin(t * 9.1 + P.t0) * .5 + .5) * .38 : 0, m);
  for (const f of P.faces) { const inf = f.morphTargetInfluences; if (inf) for (let i = 0; i < W.length; i++) inf[i] = W[i]; }
}
// the eyes find the camera before the head does, and wander off it when nobody is being addressed
const _w = new THREE.Vector3();
export function moveEyes(P, target, dt, held = 0) {
  if (!P.eyes) return; const G = P.gaze; G.t -= dt;
  if (target) { P.head.worldToLocal(_w.copy(target)); _w.y -= .13; const z = Math.max(.05, _w.z); G.lx = clamp(Math.atan2(_w.x, z), -.5, .5); G.ly = clamp(-Math.atan2(_w.y, Math.hypot(_w.x, z)), -.32, .32); }
  if (G.t < 0) { G.t = .35 + Math.random() * (held > .5 ? 1.6 : 2.6); const a = held > .5 ? .035 : .3; G.tx = (Math.random() - .5) * a * 2; G.ty = (Math.random() - .5) * a; }
  const x = (target ? (G.lx || 0) * held : 0) + G.tx, y = (target ? (G.ly || 0) * held : 0) + G.ty, k = Math.min(1, dt * 26); G.x += (x - G.x) * k; G.y += (y - G.y) * k;
  for (const e of P.eyes) e.rotation.set(G.y, G.x, 0);
}
// wet hair pushed off the face: what hangs in front of the brow goes to the temples and stays there
export function wetHair(P, on) {
  const m = P?.hairMesh; if (!m) return; const a = m.geometry.attributes.position, U = m.userData; if (!U.dry) U.dry = a.array.slice(); a.array.set(U.dry);
  if (on) for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i) + DY, z = a.getZ(i); if (z < .015 || y > .205) continue; const d = clamp((.205 - y) / .03, 0, 1), s = x + .012 < 0 ? -1 : 1; a.setXYZ(i, x + (s * (.074 + Math.abs(x) * .12) - x) * d, a.getY(i), z + (Math.min(z, .035 + .02 * Math.sin(i)) - z) * d); }
  a.needsUpdate = true;
}
