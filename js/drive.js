// v47 — LA PROVINCIALE. The road to the hospital: a narrow provincial road on top of an embankment in
// the Bassa, the low flat plain of the Po, at night, in fog. It is built after:
//  - Pupi Avati's "gotico padano" (La casa dalle finestre che ridono, 1976; Zeder, 1983; the Rai series
//    Gotico padano): the Emilian plain itself as the source of dread, a country of portici, dovecote
//    towers, roadside shrines and people standing still at the edge of the light;
//  - Luigi Ghirri's photographs and Gianni Celati's "Verso la foce" and his film "Strada provinciale delle
//    anime": embankments (argini), poplar plantations in rows, ditches, signs, fog that takes the horizon;
//  - the Italian road rules for what a driver actually sees there (Regolamento del Codice della Strada,
//    art. 173): white edge posts with a black band and a reflector, at most 50 m apart on a straight and
//    closer on a bend in proportion to its radius, set at the outer edge of the shoulder; red-and-white
//    chevrons on the outside of sharp bends; extra-urban lane lines 4.5 m dashes with 7.5 m gaps;
//    old roadside plane trees with a white band painted round the trunk so they show at night.
// The road is narrow (two lanes of 2.5 m, half a metre of gravel) and it stands two metres above the
// fields on its bank. Leave the gravel and the car goes down the bank into the ditch.
import * as THREE from 'three';

export const ROAD = { half: 2.55, shoulder: 3.1, lane: 1.3, bankFoot: 6.6, ditch: 8.6, field: -1.42 };

// ---------------------------------------------------------------------------------------------------
let seed = 41; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
const R = (a, b) => a + rnd() * (b - a);
function cv(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
function tx(c, rx = 1, ry = 1, srgb = true) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t; }
const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: .95 }, o));

function asphaltTex() {
  return tx(cv(256, 512, (g, w, h) => {
    g.fillStyle = '#5c5c58'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const v = 60 + rnd() * 60 | 0; g.fillStyle = `rgba(${v},${v},${v - 3},${.3 + rnd() * .5})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); }
    // tar patches and the long crack down the middle where the two halves were laid
    for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(18,18,18,${.4 + rnd() * .4})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 10 + rnd() * 40, 20 + rnd() * 80, rnd() * 3, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(12,12,12,.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(w / 2, 0); for (let y = 0; y < h; y += 16) g.lineTo(w / 2 + (rnd() - .5) * 10, y); g.stroke();
    for (let i = 0; i < 14; i++) { g.strokeStyle = 'rgba(15,15,15,.7)'; g.lineWidth = 1; g.beginPath(); let x = rnd() * w, y = rnd() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (rnd() - .5) * 30; y += rnd() * 20; g.lineTo(x, y); } g.stroke(); }
    // the edges crumble into the gravel
    for (let y = 0; y < h; y += 3) { g.fillStyle = 'rgba(70,66,58,.8)'; g.fillRect(0, y, rnd() * 10, 3); g.fillRect(w - rnd() * 10, y, 10, 3); }
  }), 1, 1);
}
// lines: worn white paint, the edge line continuous, the centre 4.5 m dash / 7.5 m gap (12 m period)
function lineTex(dashed) {
  return tx(cv(32, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const on = dashed ? h * 4.5 / 12 : h;
    for (let y = 0; y < on; y++) for (let x = 4; x < w - 4; x++) if (rnd() < .78) { const v = 200 + rnd() * 40 | 0; g.fillStyle = `rgba(${v},${v},${v - 10},${.6 + rnd() * .4})`; g.fillRect(x, y, 1, 1); }
  }), 1, 1);
}
function grassTex(dark = false) {
  return tx(cv(256, 256, (g, w, h) => {
    g.fillStyle = dark ? '#1d2318' : '#2a2f1f'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 7000; i++) { const v = rnd(); g.fillStyle = v < .5 ? `rgba(${60 + rnd() * 40},${66 + rnd() * 40},${36 + rnd() * 20},.6)` : `rgba(${100 + rnd() * 50},${92 + rnd() * 40},${60 + rnd() * 20},.5)`; g.fillRect(rnd() * w, rnd() * h, 1, 2 + rnd() * 5); }
  }), 1, 1);
}
function gravelTex() {
  return tx(cv(64, 256, (g, w, h) => { g.fillStyle = '#4a463e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { const v = 50 + rnd() * 90 | 0; g.fillStyle = `rgb(${v},${v - 4},${v - 10})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } }), 1, 1);
}
function fieldTex() {
  // ploughed clods in long furrows, stubble, puddles
  return tx(cv(256, 256, (g, w, h) => {
    g.fillStyle = '#24201a'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) { g.fillStyle = `rgba(${44 + rnd() * 20},${38 + rnd() * 14},${28},.8)`; g.fillRect(0, y, w, 4 + rnd() * 2); }
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${120 + rnd() * 60},${110 + rnd() * 50},${70},${rnd() * .5})`; g.fillRect(rnd() * w, rnd() * h, 1, 3); }
  }), 60, 60);
}
function textTex(lines, { bg = '#1f4aa0', fg = '#f2f2ee', w = 256, h = 128, border = true, font = 'bold 34px sans-serif', h2 = null } = {}) {
  return tx(cv(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    if (border) { g.strokeStyle = fg; g.lineWidth = 5; g.strokeRect(7, 7, w - 14, h - 14); }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((l, i) => { g.font = i === 0 && h2 ? h2 : font; g.fillText(l, w / 2, h * (i + 1) / (lines.length + 1)); });
    // dirt and a little rust from the bolts
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(40,30,20,${rnd() * .25})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
  }), 1, 1);
}

// a bare tree drawn branch by branch, dark wood with the frost lying along the upper side of it
function frostTree(sd, upright) {
  const c = cv(512, 512, (g, w, h) => { let q = sd * 977; const r = () => ((q = (q * 9301 + 49297) % 233280) / 233280); g.lineCap = 'round';
    const br = (x, y, a, len, wd, n) => { const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; g.strokeStyle = '#4b4a4a'; g.lineWidth = wd; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); g.strokeStyle = `rgba(214,224,234,${n < 3 ? .95 : .6})`; g.lineWidth = Math.max(.9, wd * .42); g.beginPath(); g.moveTo(x, y - wd * .28); g.lineTo(x2, y2 - wd * .28); g.stroke(); if (!n) return; const k = n > 3 ? 3 : 2 + (r() < .45); for (let i = 0; i < k; i++) { let b = a + (r() - .5) * (upright ? .75 : 1.35); if (upright) b += (-Math.PI / 2 - b) * .35; br(x2, y2, b, len * (.66 + r() * .24), wd * .64, n - 1); } };
    if (upright) { br(w / 2, h, -Math.PI / 2, 60, 9, 5); for (let y = h - 50; y > 120; y -= 26) for (const s of [-1, 1]) br(w / 2, y, -Math.PI / 2 + s * (.35 + r() * .25), 44, 3.4, 3); g.strokeStyle = '#4b4a4a'; g.lineWidth = 6; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 90); g.stroke(); }
    else for (let i = 0; i < 5; i++) br(w / 2, h - 6, -Math.PI / 2 + (i - 2) * .36 + (r() - .5) * .2, 92, 13, 6); });
  const t = tx(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return new THREE.MeshStandardMaterial({ map: t, alphaTest: .3, side: THREE.DoubleSide, roughness: 1, color: 0xd4dbe2 });
}
function tuftTex() { const t = tx(cv(128, 96, (g, w, h) => { for (let i = 0; i < 70; i++) { const x = 20 + rnd() * 88, k = (rnd() - .5) * 46, y = 6 + rnd() * 50; g.strokeStyle = rnd() < .5 ? '#c9cfce' : rnd() < .5 ? '#8f8a74' : '#6a674f'; g.lineWidth = 1 + rnd() * 1.6; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + k * .2, h * .6, x + k, y); g.stroke(); } })); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; }
function fogTexG() { return tx(cv(64, 64, (g, w, h) => { const gr = g.createRadialGradient(32, 32, 1, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, 'rgba(255,240,210,.5)'); gr.addColorStop(1, 'rgba(255,240,210,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }), 1, 1); }
// ---------------------------------------------------------------------------------------------------
// The alignment: straights and circular bends, as a road engineer would lay them; a sample every metre.
const SEGS = [[120, 0], [70, 1 / 260], [170, 0], [74, -1 / 70], [40, 0], [58, 1 / 62], [160, 0], [96, -1 / 160], [210, 0], [66, 1 / 45], [110, 0], [52, -1 / 95], [52, 1 / 95], [250, 0], [84, -1 / 55], [190, 0], [110, 1 / 210], [200, 0]];
function alignment() {
  const P = [], H = [], K = []; let x = 0, z = 0, h = 0;
  for (const [len, k] of SEGS) for (let i = 0; i < len; i++) { P.push(new THREE.Vector2(x, z)); H.push(h); K.push(k); h += k; x += Math.sin(h); z += Math.cos(h); }
  return { P, H, K, L: P.length };
}

export function buildProvinciale({ newZone, enterZone }) {
  seed = 41;
  const A = alignment(), L = A.L;
  const z = newZone('provinciale', 0x26364a, .024, { minX: -300, maxX: 700, minZ: -200, maxZ: 1700 }, [0, 0, 0]);
  const G = z.group;
  // the zone's own floor becomes the fields, two metres below the road
  G.children.filter(o => o.isMesh && o.geometry?.type === 'PlaneGeometry').forEach(o => { o.position.y = ROAD.field - .02; o.material = std({ map: fieldTex(), color: 0xaab0b4 }); });
  z.ambient.intensity = .62; z.ambient.color.set(0x7c94b4); z.ambient.groundColor.set(0x222830); z.moon.intensity = .12; z.moon.color.set(0x9aa8b8);
  const at = (s) => { const i = Math.max(0, Math.min(L - 1, Math.floor(s))); return { p: A.P[i], h: A.H[i], k: A.K[i], i }; };
  const right = (h) => new THREE.Vector2(-Math.cos(h), Math.sin(h));
  const world = (s, lat, y = 0) => { const a = at(s), r = right(a.h); return new THREE.Vector3(a.p.x + r.x * lat, y, a.p.y + r.y * lat); };

  // ribbons along the road: [lateral from, lateral to, y from, y to], with v running along the road
  function ribbon(la, lb, ya, yb, mat, vLen = 8, step = 2) {
    const n = Math.floor((L - 1) / step) + 1, pos = new Float32Array(n * 2 * 3), uv = new Float32Array(n * 2 * 2), idx = [];
    for (let j = 0; j < n; j++) {
      const i = Math.min(L - 1, j * step), p = A.P[i], r = right(A.H[i]);
      pos.set([p.x + r.x * la, ya, p.y + r.y * la, p.x + r.x * lb, yb, p.y + r.y * lb], j * 6);
      uv.set([0, i / vLen, 1, i / vLen], j * 4);
      if (j < n - 1) { const a = j * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; G.add(m); return m;
  }
  const asphalt = std({ map: asphaltTex(), roughness: .8, color: 0xd0ccc4 });
  ribbon(ROAD.half, -ROAD.half, .02, .02, asphalt, 8);
  const edge = std({ map: lineTex(false), transparent: true, roughness: .6, emissive: 0xffffff, emissiveIntensity: .35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  edge.emissiveMap = edge.map;
  ribbon(ROAD.half - .08, ROAD.half - .22, .03, .03, edge, 6); ribbon(-ROAD.half + .22, -ROAD.half + .08, .03, .03, edge, 6);
  const centre = edge.clone(); centre.map = lineTex(true); centre.emissiveMap = centre.map;
  ribbon(.06, -.06, .03, .03, centre, 12, 1);
  const gravel = std({ map: gravelTex(), color: 0xc4bcb0 });
  ribbon(ROAD.shoulder, ROAD.half, .0, .015, gravel, 3); ribbon(-ROAD.half, -ROAD.shoulder, .015, .0, gravel, 3);
  // the bank, steep, grass gone to seed, down to the ditch
  const bank = std({ map: grassTex(), color: 0xe2e6e4 });
  ribbon(ROAD.bankFoot, ROAD.shoulder, ROAD.field + .05, 0, bank, 4); ribbon(-ROAD.shoulder, -ROAD.bankFoot, 0, ROAD.field + .05, bank, 4);
  // the ditches: black water with the fog in it
  const water = std({ color: 0x0c1012, roughness: .06, metalness: .55, envMapIntensity: .4 });
  ribbon(ROAD.ditch, ROAD.bankFoot, ROAD.field + .03, ROAD.field + .03, water, 10, 3); ribbon(-ROAD.bankFoot, -ROAD.ditch, ROAD.field + .03, ROAD.field + .03, water, 10, 3);
  const reeds = std({ map: grassTex(true), color: 0x8a8a70 });
  ribbon(ROAD.ditch + 1.4, ROAD.ditch, ROAD.field + .02, ROAD.field + .35, reeds, 4, 3); ribbon(-ROAD.ditch, -ROAD.ditch - 1.4, ROAD.field + .35, ROAD.field + .02, reeds, 4, 3);

  // ---- instanced furniture ------------------------------------------------------------------------
  const dummy = new THREE.Object3D();
  function instanced(geo, mat, list, place) {
    const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((it, i) => { place(dummy, it); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); }); m.castShadow = false; G.add(m); return m;
  }
  // edge posts: Art. 173 spacing — 50 m on the straight, closer in a bend
  const spacing = (k) => { const r = k ? 1 / Math.abs(k) : 1e9; return r <= 30 ? 6 : r <= 50 ? 8 : r <= 100 ? 12 : r <= 200 ? 20 : r <= 400 ? 30 : 50; };
  const posts = []; for (let s = 6; s < L - 2;) { posts.push(s); s += spacing(A.K[Math.floor(s)]); }
  const postPlaces = []; posts.forEach(s => { postPlaces.push([s, ROAD.shoulder + .05, 1]); postPlaces.push([s, -ROAD.shoulder - .05, -1]); });
  const placeOnRoad = (d, [s, lat], y = 0, rotOff = 0) => { const w = world(s, lat, y), a = at(s); d.position.copy(w); d.rotation.set(0, a.h + rotOff, 0); d.scale.set(1, 1, 1); };
  instanced(new THREE.BoxGeometry(.1, 1.05, .12), std({ color: 0xe8e6de, roughness: .5, emissive: 0x8a8a84, emissiveIntensity: .5 }), postPlaces, (d, it) => { placeOnRoad(d, it, .52); });
  instanced(new THREE.BoxGeometry(.104, .25, .124), std({ color: 0x101010 }), postPlaces, (d, it) => { placeOnRoad(d, it, .9); });
  // the reflectors: they burn when the headlights find them (a little light of their own so they read in fog)
  const reflR = new THREE.MeshBasicMaterial({ color: 0xffa020 }), reflL = new THREE.MeshBasicMaterial({ color: 0xf0f0ff });
  const reflGeo = new THREE.BoxGeometry(.06, .14, .02);
  instanced(reflGeo, reflR, postPlaces.filter(p => p[2] > 0), (d, it) => { placeOnRoad(d, it, .9); d.translateZ(-.07); });
  instanced(reflGeo, reflL, postPlaces.filter(p => p[2] < 0), (d, it) => { placeOnRoad(d, it, .9); d.translateZ(-.07); });
  // chevrons on the outside of the sharp bends, facing the oncoming driver (red, white arrows)
  const chevTex = tx(cv(64, 64, (g, w, h) => { g.fillStyle = '#b01818'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4f2ea'; g.beginPath(); g.moveTo(14, 8); g.lineTo(40, 32); g.lineTo(14, 56); g.lineTo(26, 56); g.lineTo(52, 32); g.lineTo(26, 8); g.fill(); }), 1, 1);
  const chevs = []; for (let s = 0; s < L; s += 1) { const k = A.K[s]; if (k && 1 / Math.abs(k) < 100 && s % 9 === 0) chevs.push([s, k > 0 ? ROAD.shoulder + .3 : -ROAD.shoulder - .3, k]); }
  const chevMat = new THREE.MeshStandardMaterial({ map: chevTex, emissive: 0xffffff, emissiveMap: chevTex, emissiveIntensity: .35, roughness: .4, side: THREE.DoubleSide });
  instanced(new THREE.PlaneGeometry(.6, .6), chevMat, chevs, (d, it) => { placeOnRoad(d, it, 1.1, Math.PI); if (it[2] < 0) d.scale.x = -1; });
  instanced(new THREE.CylinderGeometry(.03, .03, 1.1, 5), std({ color: 0x777 }), chevs, (d, it) => placeOnRoad(d, it, .55));

  // old plane trees with the white band, in two avenues; too close to the road, as they always are
  const planes = []; for (const [a, b] of [[330, 560], [1240, 1520]]) for (let s = a; s < b; s += R(8, 11)) { planes.push([s, ROAD.shoulder + .9 + R(0, .3)]); planes.push([s + R(-2, 2), -ROAD.shoulder - .9 - R(0, .3)]); }
  const bandTex = tx(cv(64, 128, (g, w, h) => { g.fillStyle = '#4a443a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 600; i++) { g.fillStyle = `rgba(${90 + rnd() * 60},${86 + rnd() * 50},${70},.5)`; g.fillRect(rnd() * w, rnd() * h, 3, 2); } g.fillStyle = '#e6e2d6'; g.fillRect(0, h * .55, w, h * .2); for (let i = 0; i < 200; i++) { g.fillStyle = 'rgba(60,56,48,.6)'; g.fillRect(rnd() * w, h * .55 + rnd() * h * .2, 2, 2); } }), 1, 1);
  instanced(new THREE.CylinderGeometry(.24, .36, 5.6, 9), std({ map: bandTex, color: 0x8a8680 }), planes, (d, it) => { placeOnRoad(d, it, 2.8 - .05); d.rotation.z = R(-.05, .05); });
  // it is January: nothing has leaves, and the fog has frozen on every twig (galaverna)
  const crown = frostTree(3, false), tall = frostTree(8, true), cross = (w, h) => { const a = new THREE.PlaneGeometry(w, h), b = a.clone().rotateY(Math.PI / 2), c = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) { const A = a.attributes[k], B = b.attributes[k], o = new Float32Array(A.array.length * 2); o.set(A.array); o.set(B.array, A.array.length); c.setAttribute(k, new THREE.BufferAttribute(o, A.itemSize)); } c.setIndex([...a.index.array, ...[...b.index.array].map(i => i + 4)]); return c; };
  instanced(cross(9, 9), crown, planes, (d, it) => { placeOnRoad(d, it, 9); d.rotation.y += R(0, 3); d.scale.setScalar(R(.85, 1.2)); });
  // poplar plantations: dead-straight rows in the fields, out of the fog and back into it
  const poplars = [];
  for (const [s0, s1, side, l0, l1] of [[40, 300, 1, 22, 80], [600, 820, -1, 18, 70], [900, 1150, 1, 30, 95], [1600, 1950, -1, 24, 90], [1980, 2100, 1, 20, 60]]) for (let s = s0; s < s1; s += 6) for (let l = l0; l < l1; l += 6) poplars.push([s, side * l]);
  instanced(new THREE.CylinderGeometry(.12, .18, 6, 5), std({ color: 0x3a3a34 }), poplars, (d, it) => placeOnRoad(d, it, ROAD.field + 3));
  instanced(cross(4.6, 13), tall, poplars, (d, it) => { placeOnRoad(d, it, ROAD.field + 9.4); d.rotation.y += R(0, 3); d.scale.set(1, R(.85, 1.15), 1); });
  // the lone trees that stand near the road, and the dead grass along the gravel, stiff and white
  const lone = []; for (let s = 24; s < L; s += R(16, 34)) lone.push([s, (rnd() < .5 ? -1 : 1) * R(8.8, 15)]);
  instanced(new THREE.CylinderGeometry(.1, .2, 3.4, 6), std({ color: 0x3b3a38 }), lone, (d, it) => placeOnRoad(d, it, ROAD.field + 1.6)); instanced(cross(7, 7), crown, lone, (d, it) => { placeOnRoad(d, it, ROAD.field + 5.4); d.rotation.y += R(0, 3); d.scale.setScalar(R(.7, 1.1)); });
  const tufts = []; for (let s = 2; s < L; s += .8) for (const k of [-1, 1]) if (rnd() < .8) tufts.push([s + R(-.4, .4), k * (ROAD.shoulder + R(.1, 1.5))]);
  const grassy = new THREE.MeshStandardMaterial({ map: tuftTex(), alphaTest: .4, side: THREE.DoubleSide, roughness: 1, color: 0xc2c8c8 }); instanced(cross(.8, .55), grassy, tufts, (d, it) => { const l = Math.abs(it[1]); placeOnRoad(d, it, .2 + (l > ROAD.shoulder ? (l - ROAD.shoulder) / (ROAD.bankFoot - ROAD.shoulder) * ROAD.field : 0)); d.rotation.y += R(0, 3); d.scale.setScalar(R(.6, 1.35)); });
  // power line on wooden poles, wires sagging between them
  const poles = []; for (let s = 10; s < L - 10; s += 45) poles.push([s, 12]);
  instanced(new THREE.CylinderGeometry(.11, .14, 8.5, 6), std({ color: 0x2a2218 }), poles, (d, it) => placeOnRoad(d, it, ROAD.field + 4.25));
  instanced(new THREE.BoxGeometry(1.6, .1, .1), std({ color: 0x2a2218 }), poles, (d, it) => { placeOnRoad(d, it, ROAD.field + 8.1, Math.PI / 2); });
  { const wireMat = new THREE.LineBasicMaterial({ color: 0x0c0c0c }); for (const off of [-.7, .7]) { const pts = []; poles.forEach(([s, l], i) => { const a = world(s, l + off, ROAD.field + 8.2); pts.push(a); if (i < poles.length - 1) { const b = world(poles[i + 1][0], l + off, ROAD.field + 8.2); const m = a.clone().lerp(b, .5); m.y -= .9; pts.push(m); } }); G.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat)); } }
  // hay bales in white plastic, and round ones in rows
  const bales = []; for (let i = 0; i < 46; i++) bales.push([R(20, L - 20), (rnd() < .5 ? -1 : 1) * R(14, 60)]);
  instanced(new THREE.CylinderGeometry(.75, .75, 1.2, 12), std({ color: 0xd8d8cc, roughness: .35 }), bales, (d, it) => { placeOnRoad(d, it, ROAD.field + .75); d.rotation.z = Math.PI / 2; d.rotation.y += R(0, 3); });

  // ---- buildings and the things at the side of the road --------------------------------------------
  const brick = std({ color: 0x6a4a38 }), plaster = std({ color: 0x8a7e6a }), roof = std({ color: 0x4a2e22 }), dark = std({ color: 0x0a0a0a }), lit = new THREE.MeshBasicMaterial({ color: 0xffb060 });
  function box(parent, w, h, d, m, x, y, zz, ry = 0) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, zz); b.rotation.y = ry; parent.add(b); return b; }
  function placeGroup(s, lat, y = ROAD.field, face = 0) { const g = new THREE.Group(); g.position.copy(world(s, lat, y)); g.rotation.y = at(s).h + face; G.add(g); return g; }
  // the corte: house and barn under one roof, the portico of arches, the dovecote tower, one window lit
  function cascina(s, lat, litWin = true) {
    const g = placeGroup(s, lat, ROAD.field, lat > 0 ? -Math.PI / 2 : Math.PI / 2);
    box(g, 22, 7, 9, plaster, 0, 3.5, 0); const rf = box(g, 23, .4, 10.5, roof, 0, 7.3, 0); rf.rotation.x = 0;
    for (let i = 0; i < 4; i++) { const arch = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 9.2, 14, 1, false, 0, Math.PI), dark); arch.rotation.z = Math.PI / 2; arch.rotation.y = Math.PI / 2; arch.position.set(-9 + i * 3.4 + 12, 3.2, 0); g.add(arch); box(g, 2.8, 3.2, 9.2, dark, -9 + i * 3.4 + 12, 1.6, 0); }
    box(g, 4, 13, 4, brick, -9, 6.5, 0); const cap = new THREE.Mesh(new THREE.ConeGeometry(3.2, 2, 4), roof); cap.position.set(-9, 14, 0); cap.rotation.y = Math.PI / 4; g.add(cap);
    for (let i = 0; i < 6; i++) box(g, .3, .25, .1, dark, -9.8 + (i % 3) * .8, 11 + Math.floor(i / 3) * .6, -2.05);   // the pigeon holes
    for (let i = 0; i < 4; i++) box(g, .9, 1.2, .1, i === 1 && litWin ? lit : dark, -5 + i * 2.2, 4.6, -4.55);
    return g;
  }
  cascina(240, -52); cascina(700, 66, false); cascina(1150, -40); cascina(1760, 58);
  // the maestà: a brick pillar with a niche, a Madonna, plastic flowers and a red lamp, at the start of a bad bend
  const lamps = [];
  function maesta(s, lat) {
    const g = placeGroup(s, lat, 0, Math.PI);
    box(g, .7, 2.2, .5, brick, 0, 1.1, 0); const cap = new THREE.Mesh(new THREE.ConeGeometry(.55, .5, 4), roof); cap.position.y = 2.45; cap.rotation.y = Math.PI / 4; g.add(cap);
    box(g, .46, .6, .05, dark, 0, 1.55, -.24); const fig = new THREE.Mesh(new THREE.CapsuleGeometry(.07, .25, 3, 6), std({ color: 0x8aa0c0, emissive: 0x223044, emissiveIntensity: .5 })); fig.position.set(0, 1.55, -.2); g.add(fig);
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .12, 8), new THREE.MeshBasicMaterial({ color: 0xff2810 })); lamp.position.set(.12, 1.32, -.27); g.add(lamp); lamps.push(lamp);
    for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(.04, 5, 4), new THREE.MeshBasicMaterial({ color: [0xd02040, 0xf0e0f0, 0xe0c020][i % 3] })); f.position.set(-.15 + i * .07, 1.28, -.28); g.add(f); }
    return g;
  }
  // the bends sharper than 70 m get a shrine before them (where someone once did not make it)
  let segS = 0; const sharp = []; for (const [len, k] of SEGS) { if (k && 1 / Math.abs(k) < 70) sharp.push([segS, k]); segS += len; }
  sharp.forEach(([s, k]) => maesta(s - 14, k > 0 ? -(ROAD.shoulder + .8) : ROAD.shoulder + .8));
  // the cemetery: a long wall, cypresses, the lumini red behind it
  { const g = placeGroup(980, -34, ROAD.field, Math.PI / 2);
    box(g, 30, 2.6, .4, plaster, 0, 1.3, 0); box(g, 30, 2.6, .4, plaster, 0, 1.3, 14); box(g, .4, 2.6, 14, plaster, -15, 1.3, 7); box(g, .4, 2.6, 14, plaster, 15, 1.3, 7);
    box(g, 3, 3.4, .5, brick, 0, 1.7, -.05);
    for (let i = 0; i < 10; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(.8, 9, 7), std({ color: 0x10130c })); c.position.set(-13 + i * 2.9, 4.5, 1.5); g.add(c); }
    for (let i = 0; i < 40; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(.05, 5, 4), new THREE.MeshBasicMaterial({ color: 0xff3018 })); l.position.set(R(-14, 14), R(.2, 1.6), R(2, 13)); g.add(l); lamps.push(l); } }
  // the campanile far out over the fields, and its church
  { const g = placeGroup(1220, 170, ROAD.field, 0); box(g, 5, 34, 5, brick, 0, 17, 0); const sp = new THREE.Mesh(new THREE.ConeGeometry(3.6, 7, 4), roof); sp.position.y = 37.5; sp.rotation.y = Math.PI / 4; g.add(sp); box(g, 16, 12, 30, plaster, 12, 6, 0); box(g, 1, 1.4, .2, lit, 0, 26, -2.6); }
  // signs: the hospital is always four kilometres, then three, then four again
  function sign(s, lat, lines, opts = {}) { const g = placeGroup(s, lat, 0, Math.PI); const t = textTex(lines, opts); const m = new THREE.Mesh(new THREE.PlaneGeometry(opts.pw || 1.8, opts.ph || .9), new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .3, roughness: .5 })); m.position.y = 2.1; g.add(m); box(g, .06, 2.1, .06, std({ color: 0x666 }), 0, 1.05, .03); return g; }
  sign(100, ROAD.shoulder + .6, ['H', 'OSPEDALE  4 km'], { h2: 'bold 54px sans-serif' });
  sign(870, ROAD.shoulder + .6, ['H', 'OSPEDALE  3 km'], { h2: 'bold 54px sans-serif' });
  sign(1640, ROAD.shoulder + .6, ['H', 'OSPEDALE  4 km'], { h2: 'bold 54px sans-serif' });
  sign(30, ROAD.shoulder + .6, ['S.P. 41', 'DELLE VALLI'], { bg: '#f2f0e8', fg: '#1a1a1a', font: 'bold 30px sans-serif', pw: 1.4, ph: .7 });
  sign(1100, -(ROAD.shoulder + .6), ['NEBBIA', 'per 12 km'], { bg: '#f4f0e0', fg: '#b01818', font: 'bold 30px sans-serif', pw: 1.1, ph: .8 });
  // km stones: white, red cap, the number of the road and the kilometre
  for (let s = 50, km = 14; s < L; s += 500, km++) { const g = placeGroup(s, ROAD.shoulder + .3, 0, Math.PI); const t = textTex(['SP41', String(km)], { bg: '#ecebe2', fg: '#222', w: 64, h: 96, border: false, font: 'bold 22px sans-serif' }); const st = new THREE.Mesh(new THREE.BoxGeometry(.3, .6, .18), [std({ color: 0xecebe2 }), std({ color: 0xecebe2 }), std({ color: 0xb01818 }), std({ color: 0xecebe2 }), std({ map: t }), std({ map: t })]); st.position.y = .3; g.add(st); }
  // a nutria on the road, and a bicycle left against a pole, and a man standing at the shrine
  { const g = placeGroup(452, ROAD.lane + .3, .02, 0); const b = new THREE.Mesh(new THREE.CapsuleGeometry(.14, .32, 3, 6), std({ color: 0x3a2a1c })); b.rotation.z = Math.PI / 2; b.position.y = .12; g.add(b); const tail = new THREE.Mesh(new THREE.CylinderGeometry(.03, .01, .4, 4), std({ color: 0x2a1e14 })); tail.rotation.x = Math.PI / 2; tail.position.set(.1, .06, .35); g.add(tail); const st = new THREE.Mesh(new THREE.CircleGeometry(.4, 12), new THREE.MeshBasicMaterial({ color: 0x3a0806, transparent: true, opacity: .7, depthWrite: false })); st.rotation.x = -Math.PI / 2; st.position.y = .005; g.add(st); }
  let watcher = null;
  if (sharp[1]) { const [s, k] = sharp[1]; const g = placeGroup(s - 18, k > 0 ? -(ROAD.shoulder + .7) : ROAD.shoulder + .7, 0, Math.PI); const coat = std({ color: 0x15151a }); const body = new THREE.Mesh(new THREE.CapsuleGeometry(.22, 1.1, 4, 8), coat); body.position.y = .85; g.add(body); const head = new THREE.Mesh(new THREE.SphereGeometry(.13, 10, 8), std({ color: 0xd8d0c4, emissive: 0x2a2620, emissiveIntensity: .6 })); head.position.y = 1.67; g.add(head); watcher = { g, s: s - 18, gone: false }; }

  // ---- fog banks: slow white sheets lying in the ditches and across the road ------------------------
  const fogTex = tx(cv(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(150,170,190,.5)'); gr.addColorStop(1, 'rgba(150,170,190,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }), 1, 1, true);
  const banks = [];
  for (let i = 0; i < 70; i++) { const s = R(10, L - 10), lat = R(-14, 14); const m = new THREE.Mesh(new THREE.PlaneGeometry(R(10, 22), R(6, 12)), new THREE.MeshBasicMaterial({ map: fogTex, transparent: true, opacity: R(.25, .55), depthWrite: false, fog: true })); m.rotation.x = -Math.PI / 2; m.position.copy(world(s, lat, Math.abs(lat) < 4 ? R(.3, 1.2) : ROAD.field + R(.2, .8))); m.rotation.z = R(0, 3); m.renderOrder = 2; G.add(m); banks.push({ m, ph: R(0, 6) }); }
  // the density of the fog along the road: thicker in the low stretches by the water
  const fogAt = (s) => .014 + .012 * Math.max(0, Math.sin(s / 140 + 1.2)) + .022 * Math.max(0, Math.sin(s / 61 + 4)) ** 4;   // 50 m of sight on a clear stretch, 20 m in a bank

  // ---- one lorry coming the other way, in its own lane, lights first ---------------------------------
  const truck = new THREE.Group(); G.add(truck); truck.visible = false;
  { box(truck, 2.4, 2.8, 6.5, std({ color: 0x3a3e40 }), 0, 1.9, 0); box(truck, 2.3, 1.6, 1.8, std({ color: 0x6a1c18 }), 0, 1.4, -4); for (const x of [-.8, .8]) { const l = new THREE.Mesh(new THREE.CircleGeometry(.16, 12), new THREE.MeshBasicMaterial({ color: 0xfff4d0 })); l.position.set(x, 1.0, -4.92); l.rotation.y = Math.PI; truck.add(l); } const glare = new THREE.Mesh(new THREE.PlaneGeometry(5, 2.4), new THREE.MeshBasicMaterial({ map: fogTexG(), color: 0xfff2d0, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); glare.position.set(0, 1.0, -5.1); glare.rotation.y = Math.PI; truck.add(glare); }
  const T = { s: 0, on: false, v: 15, next: [] };   // v55: no traffic for now (the lorries at 520 m and 1380 m are switched off while the drive is tuned)
  const TRAFFIC = [520, 1380];

  function locate(x, zz, hint = 0) {
    let best = hint, bd = 1e9; const lo = Math.max(0, Math.floor(hint) - 40), hi = Math.min(L - 1, Math.floor(hint) + 40);
    for (let i = lo; i <= hi; i++) { const d = (A.P[i].x - x) ** 2 + (A.P[i].y - zz) ** 2; if (d < bd) { bd = d; best = i; } }
    const p = A.P[best], r = right(A.H[best]); return { s: best, lat: (x - p.x) * r.x + (zz - p.y) * r.y, h: A.H[best], k: A.K[best] };
  }
  function update(dt, t, car) {
    lamps.forEach((l, i) => { l.material.color.setRGB(1, .14 + Math.sin(t * 7 + i) * .05 + Math.sin(t * 13.1 + i * 2) * .04, .06); });
    banks.forEach(b => { b.m.rotation.z += dt * .01; b.m.material.opacity = Math.max(.08, b.m.material.opacity + Math.sin(t * .3 + b.ph) * .0006); });
    // the lorry: it appears 170 m ahead in the other lane and passes; its lights blind for a moment
    if (!T.on && T.next.length && car.s > T.next[0] - 170) { T.next.shift(); T.on = true; T.s = Math.min(L - 2, car.s + 170); truck.visible = true; }
    if (T.on) { T.s -= T.v * dt; const w = world(T.s, -ROAD.lane, 0); truck.position.copy(w); truck.rotation.y = at(T.s).h; if (T.s < car.s - 30 || T.s < 2) { T.on = false; truck.visible = false; } }
    if (watcher && !watcher.gone && car.s > watcher.s + 4) { watcher.gone = true; watcher.g.visible = false; }   // in the mirror he is not there
  }
  return { zone: z, L, at, world, locate, update, fogAt, truck: T, ROAD, start: 22 };
}

// the headlights: two pale cones of lit fog in front of the car
export function headBeams(car) {
  if (car.userData.beams) return car.userData.beams;
  const tex = tx(cv(16, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.25, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }), 1, 1, false);
  const mat = new THREE.MeshBasicMaterial({ color: 0xe6ecff, map: tex, transparent: true, opacity: .05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const out = [];
  for (const x of [-.62, .62]) { const c = new THREE.Mesh(new THREE.ConeGeometry(2.6, 24, 18, 1, true), mat); c.rotation.x = Math.PI / 2 - .05; c.position.set(x, .6, -1.95 - 12); car.add(c); out.push(c); }
  car.userData.beams = out; return out;
}
