// v55 — trees of the lower Po plain, built from what they are actually like (sources in README, v55):
//  · Populus nigra, the native black poplar: 20-30 m, a broad, irregular crown with weak apical dominance
//    when old; heavy low limbs that spread and then sweep upward; dark grey-brown bark, deeply fissured,
//    with knobbly bosses and burrs on the trunk (which the hybrid poplars do not have).
//  · P. nigra 'Italica', the Lombardy poplar ("cipressino"): the same leaf on a columnar, fastigiate tree,
//    branches held almost vertical from low down.
//  · P. × canadensis (clone I-214) in a pioppeto: straight boles pruned clear of branches to about 6 m,
//    smooth pale grey bark with dark diamond lenticels, fissured only at the foot; a narrow, open crown.
//  · Salix alba, the white willow, kept "a capitozza" (pollarded) in rows along the scoli: a short bole,
//    a swollen knuckled head from generations of cutting, a fan of straight rods; bark grey-olive with deep
//    long fissures; narrow leaves, grey-green above and silky white beneath. Old heads go hollow.
//  · Quercus robur (farnia) and field maple, the trees left standing in the hedgerows and field edges.
// The crown is never a ball: it is a few dark masses, and around them leaf cards cut out against the
// fog, so the outline is ragged and the light comes through it. Late October: some leaves have turned.
import * as THREE from 'three';

let seedState = 1;
export function rng(seed) { let s = (seed * 2654435761 >>> 0) || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const R = () => { seedState = (seedState * 1664525 + 1013904223) >>> 0; return seedState / 4294967296; };

// ---- textures, drawn once -------------------------------------------------------------------------
const TEX = {};
function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
function leafShape(g, kind, s) {
  g.beginPath();
  if (kind === 'poplar') {          // deltoid-rhomboid, long-pointed tip, the base cut nearly straight
    g.moveTo(0, -s * 1.1); g.quadraticCurveTo(s * .75, -s * .1, s * .62, s * .32); g.quadraticCurveTo(0, s * .5, -s * .62, s * .32); g.quadraticCurveTo(-s * .75, -s * .1, 0, -s * 1.1);
  } else if (kind === 'willow') {   // narrow lanceolate
    g.moveTo(0, -s * 1.3); g.quadraticCurveTo(s * .22, 0, 0, s * 1.2); g.quadraticCurveTo(-s * .22, 0, 0, -s * 1.3);
  } else if (kind === 'oak') {      // lobed, short-stalked
    for (let i = 0; i <= 12; i++) { const t = i / 12, y = -s + t * 2 * s, w = Math.sin(t * Math.PI) * s * .55 * (1 + .28 * Math.sin(t * 22)); i ? g.lineTo(w, y) : g.moveTo(0, y); }
    for (let i = 12; i >= 0; i--) { const t = i / 12, y = -s + t * 2 * s, w = Math.sin(t * Math.PI) * s * .55 * (1 + .28 * Math.sin(t * 22 + 1)); g.lineTo(-w, y); }
  } else {                          // field maple: small, five-lobed, roundish
    for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI * 2, r = s * (.7 + .3 * Math.abs(Math.sin(a * 2.5))); i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(r, 0); }
  }
  g.closePath();
}
// a cluster of leaves on a twig, with an alpha cut-out; 2×2 atlas of variations
export function leafTex(kind) {
  if (TEX['l' + kind]) return TEX['l' + kind];
  const pal = {
    poplar: [['#2b3524', '#333f29', '#3b4630', '#26301f'], ['#7a6a2a', '#8c7a34', '#6b5a24']],      // dark glossy green, some gone to ochre
    willow: [['#4e5a48', '#5b6754', '#66705d'], ['#9aa294', '#aab1a2', '#8e9787']],                // grey-green, and the silky white undersides
    oak: [['#2e3824', '#384229', '#2a3120'], ['#6e5a2c', '#5e4a26']],
    maple: [['#33402a', '#3d4a2f', '#2f3a26'], ['#857036', '#6f5e2c']]
  }[kind] || [['#2f3a28'], ['#555']];
  const turned = { poplar: .26, willow: .45, oak: .18, maple: .22 }[kind] ?? .2;
  const c = canvas(256, 256, (g) => {
    for (let q = 0; q < 4; q++) {
      const ox = (q % 2) * 128, oy = (q >> 1) * 128;
      g.save(); g.beginPath(); g.rect(ox, oy, 128, 128); g.clip();
      // the twig
      g.strokeStyle = kind === 'willow' ? '#6a5a32' : '#3a3024'; g.lineWidth = 2; g.beginPath(); g.moveTo(ox + 64, oy + 124); g.quadraticCurveTo(ox + 60 + (q - 1.5) * 8, oy + 70, ox + 64 + (q - 1.5) * 10, oy + 14); g.stroke();
      const n = kind === 'willow' ? 34 : kind === 'maple' ? 22 : 18;
      for (let i = 0; i < n; i++) {
        const t = R(), x = ox + 64 + (q - 1.5) * 10 * t + (R() - .5) * (kind === 'willow' ? 70 : 96) * (.4 + .6 * Math.sin(t * Math.PI)), y = oy + 120 - t * 108 + (R() - .5) * 16;
        const s = (kind === 'willow' ? 11 : kind === 'maple' ? 9 : 12) * (.7 + R() * .5);
        g.save(); g.translate(x, y); g.rotate((R() - .5) * 2.4 + (x - ox - 64) * .01);
        const set = R() < turned ? pal[1] : pal[0]; g.fillStyle = set[(R() * set.length) | 0];
        leafShape(g, kind, s); g.fill();
        g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = .8; g.beginPath(); g.moveTo(0, s); g.lineTo(0, -s); g.stroke();
        g.restore();
      }
      g.restore();
    }
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2;
  return (TEX['l' + kind] = t);
}
// bark: vertical fissures (deep and dark for the black poplar and the willow), lenticels on the hybrid
export function barkTex(kind) {
  if (TEX['b' + kind]) return TEX['b' + kind];
  const base = { nigra: '#3d3830', italica: '#433d33', hybrid: '#8a887c', willow: '#5d5847', oak: '#4a443a', maple: '#5a5246' }[kind] || '#4a443a';
  const c = canvas(128, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${R() < .5 ? '255,255,240' : '0,0,0'},${R() * .06})`; g.fillRect(R() * w, R() * h, 2 + R() * 4, 2 + R() * 6); }
    if (kind === 'hybrid') {
      // smooth, pale, with dark diamond lenticels; fissured only near the foot (the bottom of the texture)
      for (let i = 0; i < 160; i++) { const x = R() * w, y = R() * h * .8, sw = 1.5 + R() * 2; g.fillStyle = `rgba(40,38,32,${.18 + R() * .2})`; g.beginPath(); g.moveTo(x, y - sw * .5); g.lineTo(x + sw, y); g.lineTo(x, y + sw * .5); g.lineTo(x - sw, y); g.closePath(); g.fill(); }   // small, faint, wider than tall
      for (let i = 0; i < 12; i++) { let x = R() * w; g.strokeStyle = 'rgba(20,18,14,.6)'; g.lineWidth = 1 + R() * 2; g.beginPath(); g.moveTo(x, h); for (let y = h; y > h * .72; y -= 6) { x += (R() - .5) * 3; g.lineTo(x, y); } g.stroke(); }
    } else {
      const n = { nigra: 15, italica: 13, willow: 17, oak: 14, maple: 10 }[kind] || 12, deep = kind === 'maple' ? .45 : .85;
      for (let i = 0; i < n; i++) {
        let x = (i + R() * .6) / n * w; const wd = 2 + R() * (kind === 'maple' ? 2 : 5);
        g.strokeStyle = `rgba(12,10,8,${deep})`; g.lineWidth = wd; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, -4);
        for (let y = -4; y < h + 8; y += 8) { x += (R() - .5) * (kind === 'oak' ? 7 : 4); g.lineTo(x, y); if (R() < .05) { g.stroke(); g.beginPath(); g.moveTo(x + (R() - .5) * 10, y + 6); } }
        g.stroke();
        g.strokeStyle = 'rgba(255,250,230,.07)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + wd + 1, 0); g.lineTo(x + wd + 2, h); g.stroke();   // the lit edge of the ridge
      }
      if (kind === 'willow') for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(15,12,8,.55)'; g.lineWidth = 1.5; const x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 14, y + 10 + R() * 14); g.stroke(); }   // the willow's interlacing ridges
    }
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return (TEX['b' + kind] = t);
}
const MATS = {};
export function barkMat(kind, rep = [1, 3]) {
  const id = kind + rep.join('x'); if (MATS['b' + id]) return MATS['b' + id];
  const t = barkTex(kind).clone(); t.needsUpdate = true; t.repeat.set(rep[0], rep[1]);
  return (MATS['b' + id] = new THREE.MeshStandardMaterial({ map: t, color: 0xffffff, roughness: 1 }));
}
export function cardMat(kind) {
  if (MATS['c' + kind]) return MATS['c' + kind];
  return (MATS['c' + kind] = new THREE.MeshStandardMaterial({ map: leafTex(kind), alphaTest: .42, side: THREE.DoubleSide, roughness: .92, metalness: 0 }));
}
export function massMat(kind) {
  if (MATS['m' + kind]) return MATS['m' + kind];
  const col = { poplar: 0x1f271b, willow: 0x3c4538, oak: 0x1f2619, maple: 0x252e1e }[kind] ?? 0x222a1c;
  return (MATS['m' + kind] = new THREE.MeshStandardMaterial({ color: col, roughness: 1, flatShading: true }));
}

// ---- geometry ---------------------------------------------------------------------------------------
// n leaf cards on the shell of an ellipsoid, normals bent outward so the clump shades as one soft mass
export function cardsGeo(n, rx, ry, rz, size, rand = R, upBias = 0) {
  const pos = [], nor = [], uv = [], idx = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), nn = new THREE.Vector3(), o = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    let u = rand() * 2 - 1, th = rand() * Math.PI * 2; u = Math.min(1, u + upBias);
    const sr = Math.sqrt(1 - u * u), sh = .55 + rand() * .5;
    o.set(Math.cos(th) * sr * rx * sh, u * ry * sh, Math.sin(th) * sr * rz * sh);
    nn.copy(o).normalize(); if (!isFinite(nn.x)) nn.set(0, 1, 0);
    // a random plane through o
    a.set(rand() - .5, rand() - .5, rand() - .5).normalize(); b.crossVectors(a, nn).normalize(); if (b.lengthSq() < .1) b.set(1, 0, 0); c.crossVectors(b, a).normalize();
    const s = size * (.7 + rand() * .6), q = (rand() * 4) | 0, u0 = (q % 2) * .5, v0 = (q >> 1) * .5, base = pos.length / 3;
    for (const [i1, j1] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      pos.push(o.x + (b.x * i1 + c.x * j1) * s * .5, o.y + (b.y * i1 + c.y * j1) * s * .5, o.z + (b.z * i1 + c.z * j1) * s * .5);
      nor.push(nn.x, nn.y * .6 + .4, nn.z); uv.push(u0 + (i1 + 1) * .25, v0 + (j1 + 1) * .25);
    }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeBoundingSphere(); return g;
}
// one crown mass: a dark, lumpy core (so you never see through to the sky where it is thick) and cards around it
export function clump(kind, r, rand = R, { sy = 1, cards = 26, card = 1.15, core = true } = {}) {
  const g = new THREE.Group();
  if (core) {
    const ig = new THREE.IcosahedronGeometry(r * .72, 1), P = ig.attributes.position;
    for (let i = 0; i < P.count; i++) { const k = .78 + rand() * .4; P.setXYZ(i, P.getX(i) * k, P.getY(i) * k * sy, P.getZ(i) * k); }
    ig.computeVertexNormals(); const m = new THREE.Mesh(ig, massMat(kind)); g.add(m);
  }
  const cm = new THREE.Mesh(cardsGeo(cards, r, r * sy, r, card * r * .55 + .35, rand), cardMat(kind)); g.add(cm);
  return g;
}
// a limb from a to b that bends: out first, then up, the way a poplar's low limbs go
export function limb(parent, a, b, r0, r1, mat, bend = .25) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), M = A.clone().lerp(B, .5); M.y -= bend * A.distanceTo(B) * .5;
  const curve = new THREE.QuadraticBezierCurve3(A, M, B), geo = new THREE.TubeGeometry(curve, 6, 1, 6, false);
  // taper: scale each ring by its place along the tube
  const P = geo.attributes.position, seg = 7, ring = 7;
  for (let i = 0; i < seg; i++) { const t = i / (seg - 1), c = curve.getPoint(t), rr = r0 + (r1 - r0) * t; for (let j = 0; j < ring; j++) { const k = i * ring + j; if (k >= P.count) break; P.setXYZ(k, c.x + (P.getX(k) - c.x) * rr, c.y + (P.getY(k) - c.y) * rr, c.z + (P.getZ(k) - c.z) * rr); } }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat); m.castShadow = true; parent.add(m); return m;
}
// a trunk that is not a cylinder: fluted, swelling at the foot
export function trunkGeo(h, rTop, rBot, flutes = 7, fl = .07, seg = 8) {
  const g = new THREE.CylinderGeometry(rTop, rBot, h, 14, seg), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(z, x), t = (y + h / 2) / h, foot = 1 + Math.max(0, .35 - t) * 1.2, k = (1 + Math.sin(a * flutes + t * 2) * fl * (1.2 - t) + Math.sin(a * 3 + y * .7) * .04) * foot; P.setX(i, x * k); P.setZ(i, z * k); }
  g.computeVertexNormals(); return g;
}

// ---- the trees ----------------------------------------------------------------------------------------
// The old black poplar, with burrs, the crown a broken dome made of several heads on the big limbs.
export function blackPoplar(seed = 1, { h = 24, lean = .05 } = {}) {
  const rand = rng(seed), T = new THREE.Group(), bark = barkMat('nigra', [2, 4]);
  const bole = 9.5, tr = new THREE.Mesh(trunkGeo(bole, .52, .78, 7, .09), bark); tr.position.y = bole / 2; tr.castShadow = true; T.add(tr);
  // burrs and bosses on the bole: the mark of the native tree
  for (let i = 0; i < 13; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(.16 + rand() * .2, 1), bark), a = rand() * 6.28, y = .8 + rand() * 7.8, rr = .62 + (1 - y / bole) * .16; b.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr); b.scale.set(1, .65 + rand() * .3, 1); T.add(b);
    if (rand() < .4) for (let j = 0; j < 5; j++) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(.006, .012, .3 + rand() * .4, 3), bark); sp.position.copy(b.position).add(new THREE.Vector3(Math.cos(a) * .2, .1 + rand() * .2, Math.sin(a) * .2)); sp.rotation.set((rand() - .5), 0, (rand() - .5) * 1.2); T.add(sp); } }   // epicormic sprouts
  // the limbs: two heavy low ones that go out and sweep up, then the leaders
  const ends = [];
  const L = [[.0, 6.2, 7.5, 1.0, .34], [2.4, 6.8, 7, .9, .3], [4.3, 8.4, 6.2, .75, .27], [1.2, 9.2, 6.5, .55, .26], [3.3, 9.4, 6, .5, .25], [5.5, 9.3, 5.4, .45, .22], [.6, 9.6, 5.5, .2, .24]];
  for (const [a0, y, len, tilt, r] of L) {
    const a = a0 + (rand() - .5) * .4, out = Math.sin(tilt) * len, up = Math.cos(tilt) * len + (tilt > .7 ? 3.4 : 1.5);
    const A = [Math.cos(a) * .3, y, Math.sin(a) * .3], B = [Math.cos(a) * out, y + up, Math.sin(a) * out];
    limb(T, A, B, r, r * .35, bark, tilt > .7 ? .35 : .1); ends.push(B);
    // second order: two forks from the end, upward
    for (let j = 0; j < 2; j++) { const b2 = a + (j ? .5 : -.5), C = [B[0] + Math.cos(b2) * 1.8, B[1] + 2.6 + rand() * 1.5, B[2] + Math.sin(b2) * 1.8]; limb(T, B, C, r * .35, r * .14, bark, .05); ends.push(C); }
  }
  // the crown: heads on the limb ends, a little gap here and there where a limb died back
  for (const [x, y, z] of ends) { if (rand() < .1) continue; const c = clump('poplar', 2 + rand() * 1.3, rand, { sy: .85, cards: 34 }); c.position.set(x, y + .6, z); c.rotation.y = rand() * 6; T.add(c); }
  for (let i = 0; i < 4; i++) { const c = clump('poplar', 2.4, rand, { sy: .8, cards: 30 }); const a = rand() * 6.28; c.position.set(Math.cos(a) * 1.5, h - 4 + rand() * 2, Math.sin(a) * 1.5); T.add(c); }
  // a few dead twigs above the leaves, bare: the top of an old poplar is always half dead
  for (let i = 0; i < 6; i++) { const a = rand() * 6.28, x = Math.cos(a) * (1 + rand() * 3), z = Math.sin(a) * (1 + rand() * 3); limb(T, [x, h - 3.5, z], [x * 1.2 + (rand() - .5), h + .5 + rand() * 2, z * 1.2], .06, .015, bark, 0); }
  T.rotation.z = lean; T.userData.tree = true; return T;
}
// the Lombardy poplar: a column of leaves, branches upright almost from the ground
export function lombardy(seed = 1, { h = 20 } = {}) {
  const rand = rng(seed), T = new THREE.Group(), bark = barkMat('italica', [1, 4]);
  const tr = new THREE.Mesh(trunkGeo(h * .82, .1, .32, 9, .06, 6), bark); tr.position.y = h * .41; T.add(tr);
  // upright branches, hugging the stem
  for (let i = 0; i < 9; i++) { const a = rand() * 6.28, y = 1.6 + rand() * h * .55, L = 2 + rand() * 3; limb(T, [Math.cos(a) * .15, y, Math.sin(a) * .15], [Math.cos(a) * .6, y + L, Math.sin(a) * .6], .07, .02, bark, -.05); }
  const n = 7;
  for (let i = 0; i < n; i++) { const t = i / (n - 1), w = (1.25 - Math.pow(t - .3, 2) * 1.4) * (.9 + rand() * .2), c = clump('poplar', w, rand, { sy: 1.7, cards: 24, card: 1.3 }); c.position.set((rand() - .5) * .3, 2.3 + t * (h - 3.6), (rand() - .5) * .3); T.add(c); }
  T.userData.tree = true; return T;
}
// a hybrid poplar in the plantation: clear bole to ~6 m, the crown narrow and open
export function hybridPoplar(seed = 1, { h = 21 } = {}) {
  const rand = rng(seed), T = new THREE.Group(), bark = barkMat('hybrid', [2, 6]);
  const tr = new THREE.Mesh(trunkGeo(h * .86, .1, .27, 5, .03, 6), bark); tr.position.y = h * .43; T.add(tr);
  // the pruning scars on the clear bole, where the side branches were cut off flush
  for (let i = 0; i < 7; i++) { const a = rand() * 6.28, y = 1.5 + rand() * 4.3, s = new THREE.Mesh(SCAR_G, SCAR_M); s.position.set(Math.cos(a) * .25, y, Math.sin(a) * .25); s.lookAt(Math.cos(a) * 2, y, Math.sin(a) * 2); T.add(s); }
  for (let i = 0; i < 8; i++) { const a = i * 2.39 + rand(), y = 6 + i * (h - 9) / 8, L = 2.2 + rand() * 1.6 - i * .12; const B = [Math.cos(a) * L * .7, y + L * .8, Math.sin(a) * L * .7]; limb(T, [0, y, 0], B, .09 - i * .006, .025, bark, .05);
    const c = clump('poplar', 1.25 + rand() * .5, rand, { sy: 1.1, cards: 18, core: i > 1 }); c.position.set(B[0], B[1] + .3, B[2]); T.add(c); }
  const top = clump('poplar', 1.5, rand, { sy: 1.4, cards: 20 }); top.position.y = h - 1.2; T.add(top);
  T.userData.tree = true; return T;
}
const SCAR_G = new THREE.CircleGeometry(.035, 7), SCAR_M = new THREE.MeshStandardMaterial({ color: 0x3a3630, roughness: 1 });
// the pollarded white willow: bole, knuckled head, hollow; a fan of straight rods with narrow silver leaves
export function pollardWillow(seed = 1, { bole = 2.3, cut = 2 } = {}) {
  const rand = rng(seed), T = new THREE.Group(), bark = barkMat('willow', [2, 2]);
  const b = new THREE.Mesh(trunkGeo(bole, .46, .56, 5, .12, 5), bark); b.position.y = bole / 2; b.rotation.z = (rand() - .5) * .16; b.castShadow = true; T.add(b);
  // the cavity: years of rain into the cut head
  const hole = new THREE.Mesh(new THREE.CircleGeometry(.18, 9), new THREE.MeshBasicMaterial({ color: 0x050403 })); const ha = rand() * 6.28; hole.position.set(Math.cos(ha) * .5, bole * .55, Math.sin(ha) * .5); hole.scale.set(.8, 1.6, 1); hole.lookAt(Math.cos(ha) * 3, bole * .55, Math.sin(ha) * 3); T.add(hole);
  // the head: knuckles where the rods have been cut back again and again
  const head = new THREE.Group(); head.position.y = bole + .05; T.add(head);
  for (let i = 0; i < 7; i++) { const k = new THREE.Mesh(new THREE.IcosahedronGeometry(.26 + rand() * .14, 1), bark), a = rand() * 6.28; k.position.set(Math.cos(a) * .34, rand() * .25, Math.sin(a) * .34); k.scale.set(1.1, .8, 1.1); head.add(k); }
  const rodMat = new THREE.MeshStandardMaterial({ color: cut > 1 ? 0x6b5a2e : 0x5a4c2a, roughness: .9 });   // last year's rods are yellow-brown, the ones after go grey
  const tips = [];
  for (let i = 0; i < 30; i++) {
    const a = rand() * 6.28, t = .08 + rand() * .55, L = (1.4 + rand() * 1.8) * (cut * .5 + .5), base = [Math.cos(a) * .3, .2, Math.sin(a) * .3];
    const tip = [base[0] + Math.cos(a) * Math.sin(t) * L, .2 + Math.cos(t) * L, base[2] + Math.sin(a) * Math.sin(t) * L];
    limb(head, base, tip, .028, .008, rodMat, -.04); tips.push([tip, a, t, L]);
  }
  // the leaves along the upper half of the rods, narrow, turning
  for (const [tip, a, t, L] of tips) { if (rand() < .35) continue; const c = new THREE.Mesh(cardsGeo(5, .3, L * .28, .3, .5, rand), cardMat('willow')); c.position.set(tip[0] - Math.cos(a) * Math.sin(t) * L * .25, tip[1] - Math.cos(t) * L * .25, tip[2] - Math.sin(a) * Math.sin(t) * L * .25); head.add(c); }
  T.userData.tree = true; return T;
}
// an old white willow never cut: leaning toward the water, a loose grey crown
export function whiteWillow(seed = 1, { h = 17, lean = .22 } = {}) {
  const rand = rng(seed), T = new THREE.Group(), bark = barkMat('willow', [2, 4]);
  const tr = new THREE.Mesh(trunkGeo(6, .42, .62, 6, .1, 6), bark); tr.position.y = 3; T.add(tr);
  const ends = [];
  for (let i = 0; i < 5; i++) { const a = i * 1.3 + rand(), L = 5 + rand() * 3, B = [Math.cos(a) * L * .55, 6 + L * .8, Math.sin(a) * L * .55]; limb(T, [0, 5.6, 0], B, .26, .08, bark, -.1); ends.push(B); }
  for (const [x, y, z] of ends) for (let j = 0; j < 2; j++) { const c = clump('willow', 1.8 + rand(), rand, { sy: .8, cards: 30, card: 1.2 }); c.position.set(x + (rand() - .5) * 2, y + j * 1.2, z + (rand() - .5) * 2); T.add(c); }
  T.rotation.z = lean; T.userData.tree = true; return T;
}
