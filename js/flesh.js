// v46 — FLESH. One painted look for every body in the game: the beef in the slaughterhouse, the body
// under the willow, Aurelio's bones at the table, the head, the choir in the cemetery and the
// wounds from the games.
//
// References (see ART_DIRECTION.md): Rembrandt, "Slaughtered Ox" (1655, Louvre); Chaïm Soutine,
// "Carcass of Beef" (c. 1925, several versions); Francis Bacon, "Figure with Meat" (1954, Art Institute
// of Chicago) and "Painting 1946" (MoMA). For the anatomy of a dressed side: the USDA Farmers'
// Bulletin "Beef Slaughtering, Cutting, Preserving, and Cooking on the Farm" (public domain, Project
// Gutenberg #62848) and the USDA AMS beef carcass grading standards.
// Nothing is copied from a painting: everything is drawn here from the palette and the brushwork —
// raw vermilion and crimson dragged over cream fat, cold blue-violet in the hollows, ochre on the
// bone, black and Prussian blue behind, and the paint left thick and directional.
import * as THREE from 'three';

let seedState = 1;
const rnd = () => ((seedState = (seedState * 9301 + 49297) % 233280) / 233280);
const R = (a, b) => a + rnd() * (b - a);
const pickOf = (a) => a[Math.floor(rnd() * a.length)];
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, { repeat = false, srgb = true } = {}) {
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const jitter = (c, j) => [c[0] + R(-j, j), c[1] + R(-j, j), c[2] + R(-j, j)];

// A loaded brush dragged along a path: the stroke is a band of thin hairs, each a little different,
// so the paint reads as laid on rather than printed.
function drag(g, pts, width, col, alpha, hairs = 9) {
  for (let h = 0; h < hairs; h++) {
    const off = (h / (hairs - 1) - .5) * width, c = jitter(col, 26), a = alpha * R(.45, 1);
    g.strokeStyle = rgba(c, a); g.lineWidth = Math.max(1, width / hairs * R(1.1, 2.2)); g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath();
    pts.forEach(([x, y], i) => {
      const nx = i < pts.length - 1 ? pts[i + 1][1] - y : y - pts[i - 1][1], ny = i < pts.length - 1 ? -(pts[i + 1][0] - x) : -(x - pts[i - 1][0]);
      const l = Math.hypot(nx, ny) || 1, px = x + nx / l * off + R(-1, 1), py = y + ny / l * off + R(-1, 1);
      i ? g.lineTo(px, py) : g.moveTo(px, py);
    });
    g.stroke();
  }
}
function path(x, y, len, ang, bend = .3, n = 6) {
  const p = []; let a = ang; for (let i = 0; i < n; i++) { p.push([x, y]); a += R(-bend, bend); x += Math.cos(a) * len / n; y += Math.sin(a) * len / n; } return p;
}

const PAL = {
  // Rembrandt's warm meat and Soutine's raw red
  meat: [[150, 24, 18], [186, 40, 22], [205, 70, 30], [120, 18, 22], [168, 52, 40], [226, 110, 52]],
  fat: [[236, 212, 160], [222, 190, 128], [246, 232, 196], [210, 168, 104]],
  cold: [[70, 60, 120], [52, 50, 96], [96, 70, 120], [40, 46, 70]],   // Bacon's blue-violet in the hollows
  dark: [[26, 10, 12], [14, 10, 18], [40, 14, 12]],
  bone: [[226, 214, 180], [200, 180, 136], [170, 146, 100], [236, 226, 200]],
  ochre: [[180, 128, 52], [150, 98, 40], [204, 160, 86]],
  bruise: [[96, 72, 104], [120, 90, 96], [84, 96, 110], [140, 112, 96]],
  dead: [[156, 142, 124], [132, 124, 112], [176, 160, 136], [110, 110, 104]]
};

// ---- the side of beef: the striated outside, the open cavity, the ribs as cream bars ----------------
// The canvas wraps once around the side, the cavity in the middle third (u .33–.66), the
// spine down its centre. v runs from the hocks (top) to the neck (bottom).
export function meatTexture(seed = 1) {
  seedState = seed * 7919 % 233280 || 1;
  const W = 512, H = 1024, [c, g] = canvas(W, H), [bc, bg] = canvas(W / 2, H / 2);
  g.fillStyle = 'rgb(92,18,16)'; g.fillRect(0, 0, W, H);
  // underpainting: broad warm masses
  for (let i = 0; i < 90; i++) drag(g, path(R(0, W), R(0, H), R(80, 260), Math.PI / 2 + R(-.5, .5), .25), R(30, 80), pickOf(PAL.meat), R(.25, .55), 14);
  // the outside: fat cap and marbling, combed vertically
  for (let i = 0; i < 160; i++) { const x = rnd() < .5 ? R(0, W * .3) : R(W * .7, W); drag(g, path(x, R(0, H), R(60, 220), Math.PI / 2 + R(-.25, .25), .15), R(6, 26), pickOf(PAL.fat), R(.3, .75), 8); }
  // the cavity: deep red with blue-violet shadow, the membrane catching light
  for (let i = 0; i < 70; i++) drag(g, path(R(W * .33, W * .66), R(H * .1, H * .95), R(40, 160), Math.PI / 2 + R(-.6, .6), .4), R(14, 46), pickOf(rnd() < .35 ? PAL.cold : PAL.meat), R(.3, .7), 10);
  // the ribs: cream bars across the cavity, each with a dark gap below
  const ribs = 13;
  for (let i = 0; i < ribs; i++) {
    const y = H * (.42 + i * .042), sag = R(-12, 12);
    drag(g, [[W * .34, y + sag], [W * .42, y - 6], [W * .5, y + 2], [W * .58, y - 4], [W * .66, y + sag]], R(12, 20), pickOf(PAL.fat), .85, 10);
    drag(g, [[W * .35, y + 16 + sag], [W * .5, y + 18], [W * .65, y + 14 + sag]], R(8, 14), pickOf(PAL.dark), .55, 6);
  }
  // the spine: a ladder of bone down the middle of the cavity
  for (let y = H * .05; y < H * .98; y += R(18, 30)) drag(g, path(W * .5 + R(-6, 6), y, R(14, 24), R(-.3, .3), .1, 3), R(16, 26), pickOf(PAL.bone), .75, 7);
  // Soutine's hot accents and Bacon's knife-flat wipes
  for (let i = 0; i < 46; i++) drag(g, path(R(0, W), R(0, H), R(30, 90), R(0, Math.PI * 2), .6), R(4, 12), pickOf([[255, 120, 40], [250, 200, 120], [240, 60, 40]]), R(.4, .8), 5);
  for (let i = 0; i < 14; i++) { g.save(); g.globalCompositeOperation = 'multiply'; drag(g, path(R(0, W), R(0, H), R(60, 200), Math.PI / 2 + R(-.3, .3), .1), R(20, 60), pickOf(PAL.cold), R(.2, .4), 6); g.restore(); }
  // the hocks: white tendon and the cut bone at the top
  for (let i = 0; i < 26; i++) drag(g, path(R(0, W), R(0, H * .12), R(20, 70), Math.PI / 2 + R(-.4, .4), .3), R(5, 14), pickOf(PAL.bone), R(.5, .9), 5);
  // bump: brightness of the paint is its height, smeared a little
  bg.filter = 'blur(1px)'; bg.drawImage(c, 0, 0, W / 2, H / 2);
  const map = tex(c), bump = tex(bc, { srgb: false });
  return { map, bump };
}

// ---- dead skin: grey-yellow, bruised violet and green, the red coming through where it broke --------
export function deadSkinTexture(seed = 2) {
  seedState = seed * 6007 % 233280 || 1;
  const W = 256, H = 256, [c, g] = canvas(W, H);
  g.fillStyle = 'rgb(128,118,100)'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 60; i++) drag(g, path(R(0, W), R(0, H), R(30, 110), R(0, 6.28), .5), R(10, 34), pickOf(PAL.dead), R(.3, .6), 9);
  for (let i = 0; i < 24; i++) drag(g, path(R(0, W), R(0, H), R(20, 70), R(0, 6.28), .6), R(8, 26), pickOf(PAL.bruise), R(.3, .6), 8);
  for (let i = 0; i < 14; i++) drag(g, path(R(0, W), R(0, H), R(10, 50), R(0, 6.28), .7), R(3, 10), pickOf(PAL.meat), R(.45, .85), 5);
  for (let i = 0; i < 10; i++) drag(g, path(R(0, W), R(0, H), R(10, 40), R(0, 6.28), .7), R(2, 6), pickOf(PAL.dark), R(.4, .7), 4);
  return tex(c, { repeat: true });
}

// ---- bone: ochre and cream laid flat with the knife, earth in the cracks -------------------------
export function boneTexture(seed = 3, { meat = 0 } = {}) {
  seedState = seed * 4421 % 233280 || 1;
  const W = 256, H = 256, [c, g] = canvas(W, H);
  g.fillStyle = 'rgb(196,178,136)'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 50; i++) drag(g, path(R(0, W), R(0, H), R(30, 120), R(0, 6.28), .25), R(10, 30), pickOf(PAL.bone), R(.35, .7), 9);
  for (let i = 0; i < 22; i++) drag(g, path(R(0, W), R(0, H), R(20, 80), R(0, 6.28), .4), R(6, 18), pickOf(PAL.ochre), R(.3, .55), 7);
  for (let i = 0; i < 16; i++) drag(g, path(R(0, W), R(0, H), R(10, 60), R(0, 6.28), .8), R(1.5, 4), [44, 30, 20], R(.45, .8), 3);
  // what is left on it: dried meat in strings
  for (let i = 0; i < meat * 30; i++) drag(g, path(R(0, W), R(0, H), R(14, 60), R(0, 6.28), .5), R(4, 14), pickOf([[110, 26, 20], [74, 20, 18], [140, 60, 40]]), R(.55, .9), 5);
  return tex(c, { repeat: true });
}

// ---- blood, as paint: a heavy wet body, a flung arc, the drips dragged out of it -------------------
export function bloodTexture(seed = 4, { kind = 'pool', size = 256 } = {}) {
  seedState = seed * 3301 % 233280 || 1;
  const W = size, H = size, [c, g] = canvas(W, H), cx = W / 2, cy = H / 2;
  const wet = [[120, 8, 10], [150, 14, 12], [96, 6, 10], [176, 30, 18]];
  const n = kind === 'drop' ? 6 : 22;
  for (let i = 0; i < n; i++) {
    const a = R(0, 6.28), d = Math.pow(rnd(), .8) * W * (kind === 'drop' ? .16 : .3);
    drag(g, path(cx + Math.cos(a) * d * .3, cy + Math.sin(a) * d * .3, d + R(6, 30), a, .35, 5), R(W * .05, W * .14) * (kind === 'drop' ? .8 : 1), pickOf(wet), R(.6, .95), 10);
  }
  // flung beads along one side, and the cold edge where it dries dark
  if (kind !== 'drop') for (let i = 0; i < 40; i++) { const a = R(-.7, .7) + Math.PI * .25, d = R(W * .3, W * .47), r = R(1, 5) * (1 - d / W); g.fillStyle = rgba(pickOf(wet), R(.6, .95)); g.beginPath(); g.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r * 1.8, r, a, 0, 7); g.fill(); }
  g.save(); g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 10; i++) drag(g, path(R(0, W), R(0, H), R(20, 70), R(0, 6.28), .4), R(4, 12), pickOf([[40, 8, 12], [60, 30, 70]]), R(.3, .6), 6);
  for (let i = 0; i < 8; i++) drag(g, path(R(W * .3, W * .7), R(H * .3, H * .7), R(10, 30), R(0, 6.28), .4), R(2, 5), [230, 120, 100], R(.25, .45), 3);   // the wet light on it
  g.restore();
  return tex(c);
}

// ---- the choir: Bacon's figure behind the shuttering — a dark suit, the head smeared sideways,
// the mouth open, and the whole figure seen through vertical streaks of paint. ---------------------
export function ghostTexture(seed = 5) {
  seedState = seed * 2851 % 233280 || 1;
  const W = 256, H = 512, [c, g] = canvas(W, H), cx = W / 2;
  // the body: violet-black jacket, white collar, hands on the knees
  for (let i = 0; i < 40; i++) drag(g, path(cx + R(-50, 50), R(H * .32, H * .5), R(120, 250), Math.PI / 2 + R(-.25, .25), .15), R(16, 40), pickOf([[30, 24, 52], [44, 34, 74], [20, 18, 30], [64, 46, 96]]), R(.5, .85), 10);
  drag(g, [[cx - 26, H * .3], [cx, H * .34], [cx + 26, H * .3]], 14, [232, 228, 214], .9, 8);
  // the head: flesh pinks and greys wiped sideways with a dry brush, the eyes lost in it
  const hy = H * .19;
  for (let i = 0; i < 26; i++) drag(g, path(cx + R(-30, 10), hy + R(-34, 34), R(30, 74), R(-.35, .35), .25, 4), R(6, 16), pickOf([[214, 170, 150], [190, 140, 130], [150, 150, 160], [230, 206, 186], [120, 90, 110]]), R(.5, .85), 8);
  for (let i = 0; i < 6; i++) drag(g, path(cx + R(-30, 0), hy + R(-24, 10), R(40, 90), R(-.15, .15), .1, 3), R(3, 8), [40, 30, 40], R(.35, .6), 4);
  // the shuttering: thin vertical streaks over everything, pale and dark
  for (let i = 0; i < 70; i++) { const x = R(0, W); drag(g, [[x, R(0, H * .2)], [x + R(-2, 2), R(H * .6, H)]], R(1, 3), pickOf([[240, 236, 226], [180, 190, 200], [20, 20, 30]]), R(.08, .28), 2); }
  // fade the edges so the figure stands in the fog, not on a card
  const fade = g.createRadialGradient(cx, H * .45, W * .15, cx, H * .45, W * .62);
  fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(1, 'rgba(0,0,0,0)');
  g.globalCompositeOperation = 'destination-in'; g.fillStyle = fade; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
  return tex(c);
}

// ---- Bacon's backdrop: deep colour, vertical striations, a cream line of the space-frame ----------
export function shutterTexture(seed = 6, base = [16, 14, 22]) {
  seedState = seed * 1777 % 233280 || 1;
  const W = 512, H = 512, [c, g] = canvas(W, H);
  g.fillStyle = rgba(base, 1); g.fillRect(0, 0, W, H);
  for (let i = 0; i < 120; i++) { const x = R(0, W); drag(g, [[x, 0], [x + R(-6, 6), H * .5], [x + R(-8, 8), H]], R(2, 10), pickOf([[30, 26, 46], [10, 8, 14], [58, 40, 70], [44, 18, 22]]), R(.25, .6), 4); }
  for (let i = 0; i < 26; i++) { const x = R(0, W); drag(g, [[x, R(0, H * .4)], [x, R(H * .6, H)]], R(1, 2.5), pickOf([[210, 200, 180], [160, 150, 170]]), R(.12, .3), 2); }
  return tex(c, { repeat: true });
}

// ---- materials ------------------------------------------------------------------------------------
// The grade in the game darkens shadows hard, so the paint carries a little of its own light, the way
// a Rembrandt carcass glows out of a dark barn.
export function paintMat(map, { bump = null, glow = .22, rough = .62, color = 0xffffff, side = THREE.FrontSide, transparent = false, opacity = 1 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color, map, roughness: rough, metalness: 0, side, transparent, opacity });
  if (bump) { m.bumpMap = bump; m.bumpScale = 2.2; }
  if (glow > 0) { m.emissive = new THREE.Color(0xffffff); m.emissiveMap = map; m.emissiveIntensity = glow; }
  return m;
}
const cache = {};
export function fleshMats() {
  if (cache.m) return cache.m;
  const dead = deadSkinTexture(2), bone = boneTexture(3), boneMeat = boneTexture(9, { meat: 1 }), blood = bloodTexture(4);
  cache.m = {
    dead: paintMat(dead, { glow: .12, rough: .8 }),
    bone: paintMat(bone, { glow: .14, rough: .7 }),
    boneMeat: paintMat(boneMeat, { glow: .16, rough: .65 }),
    meat: paintMat(meatTexture(11).map, { glow: .2, rough: .5 }),
    blood: paintMat(blood, { glow: .25, rough: .3 }),
    bloodTex: blood
  };
  return cache.m;
}

// ---- the side of beef -----------------------------------------------------------------------------
// Hung by the hind legs from a spreader, the legs flung apart in a V, the body opened toward the room:
// the rump heavy at the top, the ribs in the middle, the neck and the fore-shanks hanging at the bottom.
// The surface is pushed in and out with noise so nothing is smooth, like paint built up with a knife.
function limb(a, b, r0, r1, mat, seg = 9) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
  const geo = new THREE.CylinderGeometry(r1, r0, len, seg, 6), pos = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); const k = 1 + Math.sin(v.y * 19 + v.x * 30) * .07 + Math.sin(v.y * 7 - v.z * 25) * .06; pos.setXYZ(i, v.x * k, v.y, v.z * k); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat); m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); m.castShadow = true; return m;
}
export function beefSide({ seed = 1, height = 2.6, mats = null } = {}) {
  const tx = meatTexture(seed);
  const M = mats || { meat: paintMat(tx.map, { bump: tx.bump, glow: .34, rough: .45 }), fat: paintMat(boneTexture(seed + 20, { meat: .8 }), { glow: .2, rough: .55, color: 0xd9b48c }) };
  const g = new THREE.Group();
  seedState = seed * 911 % 233280 || 1; const ph = [R(0, 9), R(0, 9), R(0, 9)], lean = R(-.06, .06);
  // body: the hanging profile from the rump (top) to the neck (bottom), broad and shallow, then opened
  const prof = [[.02, 0], [.22, .03], [.34, .12], [.37, .26], [.33, .42], [.29, .56], [.31, .7], [.33, .84], [.3, .98], [.25, 1.12], [.19, 1.26], [.13, 1.38], [.05, 1.47]];
  const top = height * .27, s = (height - top) / 1.47;
  const pts = prof.map(([r, y]) => new THREE.Vector2(r * s, -y * s));
  const geo = new THREE.LatheGeometry(pts, 44, 0, Math.PI * 2);
  const pos = geo.attributes.position, uv = geo.attributes.uv, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const a = Math.atan2(v.x, v.z), r = Math.hypot(v.x, v.z), yN = -v.y / (1.47 * s);
    let x = Math.sin(a) * r, z = Math.cos(a) * r * .46;
    const front = Math.max(0, Math.cos(a)), open = THREE.MathUtils.smoothstep(yN, .18, .32) * (1 - THREE.MathUtils.smoothstep(yN, .86, .98));
    z -= Math.pow(front, 2.4) * r * .7 * open;
    const n = Math.sin(yN * 23 + a * 3 + ph[0]) * .5 + Math.sin(yN * 51 + a * 7 + ph[1]) * .3 + Math.sin(yN * 9 - a * 5 + ph[2]) * .45;
    const k = 1 + n * .07;
    pos.setXYZ(i, x * k + lean * yN * s, v.y, z * k);
    uv.setX(i, ((a / (Math.PI * 2)) + 1.5) % 1);
  }
  geo.computeVertexNormals();
  const body = new THREE.Mesh(geo, M.meat); body.position.y = -top; body.castShadow = true; g.add(body);
  // ribs: irregular, half sunk in the meat, some broken short
  for (let i = 0; i < 11; i++) {
    const yN = .34 + i * .046, y = -top - s * yN, w = s * (.27 + Math.sin(i * .5) * .02) * (rnd() < .2 ? .6 : 1), sag = R(-.04, .04);
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(-w, sag, -.02), new THREE.Vector3(-w * .5, R(-.03, .02), -.09), new THREE.Vector3(0, R(-.02, .02), -.12), new THREE.Vector3(w * .5, R(-.03, .02), -.09), new THREE.Vector3(w * R(.6, 1), -sag, -.02)]);
    const rib = new THREE.Mesh(new THREE.TubeGeometry(c, 12, R(.011, .019), 5), M.fat); rib.position.set(lean * yN * s, y, s * .1); g.add(rib);
  }
  // the spine: knuckled, down the back of the cavity
  for (let i = 0; i < 16; i++) { const yN = .2 + i * .048, k = new THREE.Mesh(new THREE.SphereGeometry(R(.035, .05), 7, 5), M.fat); k.scale.set(1.3, .7, .8); k.position.set(lean * yN * s + R(-.01, .01), -top - s * yN, s * .015); g.add(k); }
  // hind legs: the rump carried up and apart into the gambrel, thick at the thigh
  const hooks = [];
  for (const sd of [-1, 1]) {
    const hip = [sd * s * .17, -top - s * .07, 0], hock = [sd * s * .46, -.02, R(-.03, .03)];
    g.add(limb(hip, hock, s * .17, s * .06, M.meat));
    const bone = new THREE.Mesh(new THREE.SphereGeometry(s * .055, 8, 6), M.fat); bone.position.set(...hock); bone.scale.set(1, 1.4, .9); g.add(bone);
    hooks.push(new THREE.Vector3(hock[0], 0, 0));
  }
  // fore-shanks hanging at the bottom, bent at the knee, one longer than the other
  for (const sd of [-1, 1]) {
    const y0 = -top - s * 1.18, kneeY = y0 - s * R(.16, .22), end = kneeY - s * R(.14, .26);
    g.add(limb([sd * s * .1, y0, .02], [sd * s * .24, kneeY, .1], s * .085, s * .05, M.meat, 7));
    g.add(limb([sd * s * .24, kneeY, .1], [sd * s * .27, end, .05], s * .05, s * .035, M.meat, 7));
    const k = new THREE.Mesh(new THREE.SphereGeometry(s * .04, 7, 5), M.fat); k.position.set(sd * s * .27, end, .05); g.add(k);
  }
  // a flap of hide and fat peeled down from one flank, as in Soutine
  const flapGeo = new THREE.PlaneGeometry(s * .32, s * .62, 6, 10), fp = flapGeo.attributes.position;
  for (let i = 0; i < fp.count; i++) { v.fromBufferAttribute(fp, i); const t = (v.y / (s * .62)) + .5; fp.setXYZ(i, v.x + Math.sin(v.y * 9) * .03, v.y, Math.sin(t * 3.1) * .12 + Math.sin(v.x * 20) * .02); }
  flapGeo.computeVertexNormals();
  const flapMat = M.meat.clone(); flapMat.side = THREE.DoubleSide;
  const flap = new THREE.Mesh(flapGeo, flapMat); const fsd = rnd() < .5 ? -1 : 1;
  flap.position.set(fsd * s * .36, -top - s * .62, s * .05); flap.rotation.set(-.2, fsd * .5, fsd * -.15); g.add(flap);
  g.userData.hooks = hooks; g.userData.length = height;
  return g;
}

// ---- Bacon's space-frame: the thin cream lines of a box drawn in perspective around a figure ----------
export function spaceFrame(w, h, d, color = 0xe8dcc0) {
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .55 });
  const e = [[[-1, 0, -1], [1, 0, -1]], [[1, 0, -1], [1, 0, 1]], [[1, 0, 1], [-1, 0, 1]], [[-1, 0, 1], [-1, 0, -1]], [[-1, 0, -1], [-1, 1, -1]], [[1, 0, -1], [1, 1, -1]], [[-1, 1, -1], [1, 1, -1]], [[-1, 0, 1], [-1, .62, 1]]];
  for (const [a, b] of e) {
    const A = new THREE.Vector3(a[0] * w / 2, a[1] * h, a[2] * d / 2), B = new THREE.Vector3(b[0] * w / 2, b[1] * h, b[2] * d / 2);
    const len = A.distanceTo(B), bar = new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, len, 4), m);
    bar.position.copy(A).add(B).multiplyScalar(.5); bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); g.add(bar);
  }
  return g;
}

// ---- cloth that has been on a body: the weave, then bruise-violet and old blood dragged through it ----
export function stainCloth(baseTex, seed = 7, amount = 1) {
  seedState = seed * 5003 % 233280 || 1;
  const src = baseTex.image, W = 256, H = 256, [c, g] = canvas(W, H);
  if (src) g.drawImage(src, 0, 0, W, H); else { g.fillStyle = '#77756c'; g.fillRect(0, 0, W, H); }
  for (let i = 0; i < 14 * amount; i++) drag(g, path(R(0, W), R(0, H), R(30, 120), R(0, 6.28), .4), R(10, 34), pickOf([[90, 70, 60], [70, 60, 80], [110, 96, 70]]), R(.2, .4), 9);
  for (let i = 0; i < 9 * amount; i++) drag(g, path(R(0, W), R(H * .2, H), R(20, 90), Math.PI / 2 + R(-.6, .6), .4), R(6, 22), pickOf([[110, 20, 16], [72, 14, 14], [140, 40, 26]]), R(.45, .8), 8);
  for (let i = 0; i < 6 * amount; i++) drag(g, path(R(0, W), R(0, H), R(10, 40), R(0, 6.28), .6), R(2, 6), [30, 10, 10], R(.5, .8), 4);
  const t = tex(c, { repeat: true }); t.repeat.copy(baseTex.repeat || new THREE.Vector2(1, 1)); return t;
}
// three shared painted drops/pools, so a trail of blood costs nothing
const drops = [], pools = [];
export function paintDrop(i = 0) { i %= 3; return drops[i] || (drops[i] = bloodTexture(60 + i, { kind: 'drop', size: 64 })); }
export function paintPool(i = 0) { i %= 3; return pools[i] || (pools[i] = bloodTexture(40 + i)); }
