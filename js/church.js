// EPISTASSI — the nave. Built after the brick Gothic of the plain: the supports are those of Sant'Andrea in
// Vercelli (a round core with eight thin shafts that climb to the ribs, red members on bare white walls), the
// three naves divided by pointed arches those of San Francesco in Piacenza, the flat east end with three lancets
// and a wheel that of the Cistercian houses. Lower than the French would have it; and nobody has mended it.
import * as THREE from 'three';

export const NAVE = { px: 5.3, wall: 8.83, bays: [12, 6.2, .4, -5.4, -11.2, -17], spring: 6.7, rise: 4.5, aSpring: 3.5, aRise: 2.15 };
// half of a pointed arch: 1 at the crown (s = 0), 0 at the springing (|s| = 1)
const K = .55, point = (s) => { const x = Math.min(1, Math.abs(s)); return Math.sqrt(Math.max(0, (1 + K) ** 2 - (x + K) ** 2)) / Math.sqrt((1 + K) ** 2 - K * K); };

// one quadripartite bay: four cells that meet on the diagonals
function web(w, l, rise, n = 12) {
  const P = [], U = [], I = [];
  for (let c = 0; c < 4; c++) { const b = P.length / 3;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const r = i / n, t = (j / n * 2 - 1) * r, a = c & 1 ? t : c === 0 ? r : -r, z = c & 1 ? (c === 1 ? r : -r) : t; P.push(a * w / 2, rise * point(t), z * l / 2); U.push(a * w / 4.4, z * l / 4.4 + rise * point(t) / 4.4); }
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = b + i * (n + 1) + j; I.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  return g;
}
class Rib extends THREE.Curve { constructor(ax, az, y, rise) { super(); Object.assign(this, { ax, az, y, rise }); } getPoint(t, o = new THREE.Vector3()) { const s = t * 2 - 1; return o.set(this.ax * s, this.y + this.rise * point(s), this.az * s); } }
// a pointed opening, as a hole in a wall drawn flat
function lancet(cx, sill, spring, half, rise, C = THREE.Path) { const h = new C(); h.moveTo(cx - half, sill); h.lineTo(cx - half, spring); for (let i = 1; i <= 16; i++) { const s = -1 + i / 8; h.lineTo(cx + s * half, spring + rise * point(s)); } h.lineTo(cx + half, sill); h.closePath(); return h; }
const circle = (cx, cy, r, C = THREE.Path) => { const h = new C(); h.absarc(cx, cy, r, 0, Math.PI * 2, true); return h; };

export function raiseNave(z, G) {
  const g = new THREE.Group(); g.name = 'nave'; z.group.add(g);
  const { M, mat, TEX, canvasTex, look, lamp } = G, N = NAVE, B = N.bays;
  // limewash, a hundred coats of it, with the damp coming through
  const wash = canvasTex(512, 512, (c, w, h) => { let st = 9091; const r = () => ((st = (st * 9301 + 49297) % 233280) / 233280); c.fillStyle = '#d9d3c5'; c.fillRect(0, 0, w, h); const at = (x, y, f) => { for (const a of [-w, 0, w]) for (const b of [-h, 0, h]) { c.save(); c.translate(x + a, y + b); f(); c.restore(); } };
    for (let i = 0; i < 60; i++) { const R = 30 + r() * 90, k = r(), al = .05 + r() * .1; at(r() * w, r() * h, () => { const g = c.createRadialGradient(0, 0, 0, 0, 0, R); const q = k < .4 ? '122,112,92' : k < .7 ? '92,98,92' : '240,236,226'; g.addColorStop(0, `rgba(${q},${al})`); g.addColorStop(1, `rgba(${q},0)`); c.fillStyle = g; c.fillRect(-R, -R, R * 2, R * 2); }); }
    for (let i = 0; i < 1500; i++) { c.fillStyle = r() < .5 ? 'rgba(96,86,70,.13)' : 'rgba(248,244,234,.13)'; c.fillRect(r() * w, r() * h, 1 + r() * 9, 1 + r() * 2); }
    c.strokeStyle = 'rgba(70,60,48,.32)'; c.lineWidth = 1; for (let i = 0; i < 7; i++) { let x = 60 + r() * 390, y = 40 + r() * 200; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 14; k++) { x += (r() - .5) * 22; y += r() * 18; c.lineTo(x, y); } c.stroke(); } });
  wash.wrapS = wash.wrapT = THREE.RepeatWrapping;
  const lime = mat(0xf0ebe0, 1, { map: wash, normalMap: TEX.plasterN, normalScale: .16 }), web1 = mat(0xe4decf, 1, { map: wash, normalMap: TEX.plasterN, normalScale: .12 }); web1.side = THREE.DoubleSide;
  const brick = mat(0x9b7a69, .95, { map: TEX.brick, normalMap: TEX.brickN }), red = mat(0x9a5a42, .92, { map: TEX.stone, normalMap: TEX.stoneN }), pale = mat(0xa8a08f, .9, { map: TEX.stone, normalMap: TEX.stoneN }), lead = mat(0x17181a, .6, { metalness: .5 });
  const put = (geo, m, x = 0, y = 0, zz = 0, cast = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, zz); o.castShadow = cast; o.receiveShadow = true; g.add(o); return o; };
  const metre = (geo, k = 2.2) => { const u = geo.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / k, u.getY(i) / k); return geo; };
  const wall = (shape, d, m) => Object.assign(new THREE.Mesh(metre(new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 20 })), m), { castShadow: true, receiveShadow: true });
  const rect = (x0, y0, x1, y1) => { const s = new THREE.Shape(); s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, y1); s.lineTo(x0, y1); s.closePath(); return s; };

  // the glass: grey and green quarries, a few reds, dirt in the leads, one night behind all of them
  TEX.wash = wash;
  const pane = (seed) => canvasTex(256, 512, (c, w, h) => { let st = seed * 977 + 13; const r = () => ((st = (st * 9301 + 49297) % 233280) / 233280);
    c.fillStyle = '#0a0c0e'; c.fillRect(0, 0, w, h); const S = 32;
    for (let y = -S; y < h + S; y += S) for (let x = -S; x < w + S; x += S) { const v = r(), o = (y / S & 1) * S / 2, f = .45 + r() * .55 * (1 - y / h * .45); c.fillStyle = v < .06 ? '#050505' : v < .13 ? `rgb(${120 * f | 0},${26 * f | 0},${20 * f | 0})` : v < .2 ? `rgb(${150 * f | 0},${112 * f | 0},${50 * f | 0})` : `rgb(${88 * f | 0},${112 * f | 0},${124 * f | 0})`;
      c.beginPath(); c.moveTo(x + o + S / 2, y + 2); c.lineTo(x + o + S - 2, y + S / 2 + 2); c.lineTo(x + o + S / 2, y + S + 2); c.lineTo(x + o + 2, y + S / 2 + 2); c.fill(); }
    const d = c.createLinearGradient(0, h, 0, 0); d.addColorStop(0, 'rgba(8,8,6,.8)'); d.addColorStop(.35, 'rgba(8,8,6,.1)'); d.addColorStop(1, 'rgba(8,8,6,.3)'); c.fillStyle = d; c.fillRect(0, 0, w, h); });
  const glasses = [1, 2, 3].map(s => { const t = pane(s); return new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1.15, 1.3, 1.45), side: THREE.DoubleSide }); });
  const glaze = (w, h, x, y, zz, ry, k) => { const o = put(new THREE.PlaneGeometry(w, h), glasses[k % 3], x, y, zz, false); o.rotation.y = ry; o.receiveShadow = false; return o; };

  // floor: brick laid flat in the aisles, worn slabs down the middle, the dead of the parish under them
  put(metre(new THREE.BoxGeometry(18, .28, 29.4)), brick, 0, -.142, -2.5, false); { const u = g.children.at(-1).geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 18, u.getY(i) * 29.4); }
  for (let i = 0; i < 19; i++) for (const s of [-1, 0, 1]) { const o = put(new THREE.BoxGeometry(.86, .03, 1.46), pale, s * .88, .002 + ((i * 7 + s * 3) % 5) * .0012, 11 - i * 1.5, false); o.rotation.y = ((i * 13 + s * 5) % 7 - 3) * .003; }
  const slab = canvasTex(256, 512, (c, w, h) => { c.fillStyle = '#8d877a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${i % 2 ? 40 : 190},${i % 2 ? 36 : 184},${i % 2 ? 30 : 170},.1)`; c.fillRect((i * 97) % w, (i * 211) % h, 3 + i % 9, 2); } c.strokeStyle = 'rgba(30,26,20,.75)'; c.lineWidth = 5; c.strokeRect(16, 16, w - 32, h - 32); c.lineWidth = 3; c.beginPath(); c.moveTo(128, 60); c.lineTo(128, 190); c.moveTo(88, 98); c.lineTo(168, 98); c.stroke(); c.fillStyle = 'rgba(30,26,20,.8)'; c.font = '600 25px Georgia'; c.textAlign = 'center'; ['HIC IACET', 'QVI AVDIVIT', '·', 'MCDXIII'].forEach((t, i) => c.fillText(t, 128, 260 + i * 44)); const d = c.createRadialGradient(128, 300, 20, 128, 300, 190); d.addColorStop(0, 'rgba(190,184,168,.75)'); d.addColorStop(1, 'rgba(190,184,168,0)'); c.fillStyle = d; c.fillRect(0, 0, w, h); });
  for (const [x, zz] of [[0, 7.4], [0, -5.6], [-6.9, .6], [7, 6.4]]) { const o = put(new THREE.PlaneGeometry(1.05, 2.1), mat(0xffffff, .7, { map: slab }), x, .024, zz, false); o.rotation.x = -Math.PI / 2; }

  // the arcade: pointed arches on clustered piers, and above them the wall with its small round lights
  for (const s of [-1, 1]) {
    // the wall stands on the arches, and the arches on the piers: nothing of it comes down to the floor but the two ends
    const S = new THREE.Shape(), bays = []; for (let i = 0; i < 5; i++) bays.push([-(B[i] + B[i + 1]) / 2, Math.abs(B[i] - B[i + 1]) / 2 - .42]); bays.sort((a, b) => a[0] - b[0]);
    S.moveTo(-12, -.6); S.lineTo(bays[0][0] - bays[0][1], -.6);
    for (const [c, half] of bays) { for (const v of lancet(c, N.aSpring - .01, N.aSpring, half, 2.75).getPoints(16).filter(v => v.y >= N.aSpring - .002).sort((a, b) => a.x - b.x)) S.lineTo(v.x, v.y); S.holes.push(circle(c, 8.75, .72)); }
    S.lineTo(bays[4][0] + bays[4][1], -.6); S.lineTo(17, -.6); S.lineTo(17, 11.3); S.lineTo(-12, 11.3); S.closePath();
    const w = wall(S, .62, lime); w.rotation.y = Math.PI / 2; w.position.set(s * N.px - .31, 0, 0); g.add(w);
    for (let i = 0; i < 5; i++) { const c = (B[i] + B[i + 1]) / 2, half = Math.abs(B[i] - B[i + 1]) / 2 - .42;
      for (const off of [-.33, .33]) put(new THREE.TubeGeometry(new Rib(0, half + .06, N.aSpring, 2.83), 28, .1, 7), red, s * N.px + off, 0, c);
      put(new THREE.TubeGeometry(new Rib(0, half - .04, N.aSpring, 2.69), 28, .13, 7), brick, s * N.px, 0, c);
      glaze(1.5, 1.5, s * (N.px + .05), 8.75, c, Math.PI / 2, i + (s > 0)); const ring = put(new THREE.TorusGeometry(.76, .09, 7, 30), red, s * (N.px - .3), 8.75, c); ring.rotation.y = Math.PI / 2;
      for (let k = 0; k < 4; k++) { const f = put(new THREE.TorusGeometry(.25, .035, 6, 18), pale, s * (N.px - .16), 8.75 + Math.sin(k * Math.PI / 2 + Math.PI / 4) * .36, c + Math.cos(k * Math.PI / 2 + Math.PI / 4) * .36, false); f.rotation.y = Math.PI / 2; } }
    // a string course, broken off where the water came through
    for (let i = 0; i < 5; i++) if (!(s > 0 && i === 2)) put(new THREE.BoxGeometry(.16, .13, 5.5), red, s * (N.px - .36), 6.62, (B[i] + B[i + 1]) / 2);
  }
  const shaft = (x, zz, y0, y1, r = .085, m = red) => put(new THREE.CylinderGeometry(r, r, y1 - y0, 9), m, x, (y0 + y1) / 2, zz);
  const capital = (x, y, zz, r, m = pale) => { const o = put(new THREE.LatheGeometry([[r * .8, 0], [r * .92, .05], [r * .82, .09], [r * .92, .2], [r * 1.2, .33], [r * 1.36, .36], [r * 1.36, .45], [0, .45]].map(p => new THREE.Vector2(...p)), 16), m, x, y, zz); return o; };
  for (const s of [-1, 1]) for (let i = 1; i < 5; i++) {
    const x = s * N.px, zz = B[i]; put(new THREE.CylinderGeometry(.36, .36, N.aSpring - .3, 18), brick, x, N.aSpring / 2 + .1, zz); { const u = g.children.at(-1).geometry.attributes.uv; for (let q = 0; q < u.count; q++) u.setXY(q, u.getX(q) * 1.1, u.getY(q) * 1.5); }
    put(new THREE.CylinderGeometry(.6, .66, .2, 8), pale, x, .1, zz); put(new THREE.CylinderGeometry(.5, .58, .14, 16), pale, x, .27, zz);
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; shaft(x + Math.cos(a) * .38, zz + Math.sin(a) * .38, .3, N.aSpring - .3); }
    capital(x, N.aSpring - .4, zz, .5); z.solids.push({ minX: x - .55, maxX: x + .55, minZ: zz - .55, maxZ: zz + .55 });
    // the shafts that go on up the wall and open into the vault
    for (const d of [-.17, 0, .17]) shaft(s * (N.px - .4 + Math.abs(d) * .3), zz + d, N.aSpring, N.spring - .1, d ? .065 : .1);
    capital(s * (N.px - .4), N.spring - .32, zz, .25);
    // responds on the aisle wall
    shaft(s * N.wall, zz, 0, N.aSpring - .1, .13); shaft(s * N.wall, zz - .17, 0, N.aSpring - .1, .07); shaft(s * N.wall, zz + .17, 0, N.aSpring - .1, .07); capital(s * N.wall, N.aSpring - .35, zz, .24);
  }
  // the vaults
  const aw = N.wall - N.px, ax = (N.wall + N.px) / 2;
  for (let i = 0; i < 5; i++) {
    const c = (B[i] + B[i + 1]) / 2, l = Math.abs(B[i] - B[i + 1]), W = N.px * 2 - .62;
    put(web(W, l, N.rise), web1, 0, N.spring, c); for (const k of [-1, 1]) put(new THREE.TubeGeometry(new Rib(W / 2, k * l / 2, N.spring - .04, N.rise), 36, .095, 7), red, 0, 0, c, false);
    const boss = put(new THREE.CylinderGeometry(.3, .22, .2, 14), pale, 0, N.spring + N.rise - .13, c, false); boss.name = 'boss';
    for (const s of [-1, 1]) { put(web(aw, l, N.aRise, 9), web1, s * ax, N.aSpring, c); for (const k of [-1, 1]) put(new THREE.TubeGeometry(new Rib(aw / 2, k * l / 2, N.aSpring - .03, N.aRise), 24, .065, 6), red, s * ax, 0, c, false); put(new THREE.CylinderGeometry(.18, .13, .13, 12), pale, s * ax, N.aSpring + N.aRise - .09, c, false); }
    if (i) { for (const o of [-.13, .13]) put(new THREE.TubeGeometry(new Rib(W / 2, 0, N.spring - .1, N.rise), 40, .13, 7), brick, 0, 0, B[i] + o, false); for (const s of [-1, 1]) put(new THREE.TubeGeometry(new Rib(aw / 2, 0, N.aSpring - .05, N.aRise), 24, .1, 6), brick, s * ax, 0, B[i], false); }
  }
  // the outer walls, a lancet to a bay
  for (const s of [-1, 1]) {
    const S = rect(-12, 0, 17.2, 6); for (let i = 0; i < 5; i++) S.holes.push(lancet(-(B[i] + B[i + 1]) / 2, 2.0, 3.9, .52, .95));
    const w = wall(S, .4, lime); w.rotation.y = Math.PI / 2; w.position.set(s > 0 ? N.wall : -N.wall - .4, 0, 0); g.add(w);
    // the damp has eaten the plaster to the height of a man
    { const o = put(new THREE.PlaneGeometry(29, 1.25), G.rot(brick, s), s * (N.wall - .006), .62, -2.5, false); o.rotation.y = -s * Math.PI / 2; }
    for (let i = 0; i < 5; i++) { const c = (B[i] + B[i + 1]) / 2, x = s * (N.wall + .24); glaze(1.1, 2.9, x, 3.45, c, Math.PI / 2, i * 2 + (s > 0)); put(new THREE.BoxGeometry(.08, 2.2, .07), pale, x - s * .06, 3.0, c, false); { const o = put(new THREE.TorusGeometry(.2, .035, 6, 18), pale, x - s * .06, 4.35, c, false); o.rotation.y = Math.PI / 2; } put(new THREE.BoxGeometry(.5, .1, 1.24), pale, s * (N.wall + .1), 1.98, c, false); put(new THREE.TubeGeometry(new Rib(0, .56, 3.9, 1.0), 16, .05, 6), red, s * N.wall, 0, c, false); }
  }
  // the east end, flat: three lancets, a wheel
  { const S = rect(-9.2, 0, 9.2, 11.4); S.holes.push(lancet(0, 3.5, 6.2, .62, 1.15), lancet(-2.3, 3.5, 5.5, .55, 1.0), lancet(2.3, 3.5, 5.5, .55, 1.0), circle(0, 9.05, 1.05)); const w = wall(S, .45, lime); w.position.set(0, 0, -17.2); g.add(w);
    glaze(1.3, 4, 0, 5.4, -17.05, 0, 1); glaze(1.15, 3.2, -2.3, 5.0, -17.05, 0, 2); glaze(1.15, 3.2, 2.3, 5.0, -17.05, 0, 0); glaze(2.2, 2.2, 0, 9.05, -17.05, 0, 1);
    for (const [x, h, sp, r] of [[0, .66, 6.2, 1.2], [-2.3, .59, 5.5, 1.05], [2.3, .59, 5.5, 1.05]]) put(new THREE.TubeGeometry(new Rib(h, 0, sp, r), 18, .07, 7), red, x, 0, -16.72, false), [-1, 1].forEach(k => shaft(x + k * h, -16.72, 3.4, sp, .06));
    wheel(0, 9.05, -16.8, 1.05); }
  function wheel(x, y, zz, r) { put(new THREE.TorusGeometry(r + .06, .11, 8, 40), red, x, y, zz, false); put(new THREE.TorusGeometry(r * .3, .04, 6, 20), pale, x, y, zz - .08, false); for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, o = put(new THREE.CylinderGeometry(.03, .03, r * .7, 6), pale, x + Math.cos(a) * r * .64, y + Math.sin(a) * r * .64, zz - .08, false); o.rotation.z = a - Math.PI / 2; } }
  // the west wall, with the door in it
  { const S = rect(-9.2, -.6, 9.2, 11.4); S.holes.push(lancet(0, -.01, 2.6, 1.02, 1.35), circle(0, 8.6, 1.35)); const w = wall(S, .45, lime); w.position.set(0, 0, 11.86); g.add(w); glaze(2.8, 2.8, 0, 8.6, 12.1, Math.PI, 2); wheel(0, 8.6, 11.9, 1.35); put(new THREE.TubeGeometry(new Rib(1.12, 0, 2.6, 1.45), 22, .1, 7), red, 0, 0, 11.84, false); }

  // thirteen saints behind the altar. Someone has taken a hammer to the faces; the last place is fresh plaster
  const saints = canvasTex(2048, 420, (c, w, h) => { let st = 4711; const r = () => ((st = (st * 9301 + 49297) % 233280) / 233280); c.clearRect(0, 0, w, h); const n = 14, q = w / n;
    c.fillStyle = 'rgba(150,132,102,.75)'; c.fillRect(0, 8, w, h - 16);
    for (let i = 0; i < n; i++) { const x = (i + .5) * q, last = i === n - 1; c.save(); c.beginPath(); c.moveTo(x - q * .42, h - 12); c.lineTo(x - q * .42, 120); c.quadraticCurveTo(x - q * .34, 40, x, 20); c.quadraticCurveTo(x + q * .34, 40, x + q * .42, 120); c.lineTo(x + q * .42, h - 12); c.closePath(); c.fillStyle = last ? '#b9b3a4' : `rgba(${40 + r() * 16 | 0},${50 + r() * 16 | 0},${62 + r() * 18 | 0},.85)`; c.fill(); c.strokeStyle = 'rgba(112,44,28,.9)'; c.lineWidth = 6; c.stroke(); c.clip();
      if (!last) { c.fillStyle = ['#6d2f22', '#4b4a36', '#7a5a30', '#3b3d45', '#5b2f34'][i % 5]; c.beginPath(); c.moveTo(x - 26, 150); c.bezierCurveTo(x - 58, 200, x - 52, 330, x - 46, h); c.lineTo(x + 46, h); c.bezierCurveTo(x + 52, 330, x + 58, 200, x + 26, 150); c.fill(); c.strokeStyle = 'rgba(20,14,10,.55)'; c.lineWidth = 2; for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(x - 24 + k * 9, 168); c.quadraticCurveTo(x - 34 + k * 13, 290, x - 36 + k * 15, h); c.stroke(); }
        c.fillStyle = 'rgba(178,134,60,.85)'; c.beginPath(); c.arc(x, 112, 37, 0, 7); c.fill(); c.fillStyle = '#a98c6b'; c.beginPath(); c.ellipse(x, 116, 19, 26, 0, 0, 7); c.fill(); c.fillStyle = '#a98c6b'; c.beginPath(); c.ellipse(x + (i % 2 ? 9 : -9), 222, 8, 17, (i % 2 ? .4 : -.4), 0, 7); c.fill();
        for (let k = 0; k < 9; k++) { c.fillStyle = `rgba(${196 + r() * 22 | 0},${188 + r() * 20 | 0},${170 + r() * 20 | 0},1)`; c.beginPath(); const a = r() * 6.3, d = r() * 17; c.moveTo(x + Math.cos(a) * d, 114 + Math.sin(a) * d); for (let m = 0; m < 6; m++) c.lineTo(x + Math.cos(a) * d + (r() - .5) * 26, 114 + Math.sin(a) * d + (r() - .5) * 26); c.fill(); } }
      c.restore(); }
    c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 120; i++) { const x = r() * w * .9, y = Math.pow(r(), .5) * h; c.globalAlpha = .3 + r() * .7; c.beginPath(); c.ellipse(x, h - (h - y) * .5 + 40, 6 + r() * 40, 4 + r() * 20, r() * 3, 0, 7); c.fill(); } });
  { const m = mat(0xffffff, .95, { map: saints }); m.transparent = true; m.polygonOffset = true; m.polygonOffsetFactor = -2; put(new THREE.PlaneGeometry(10.2, 2.1), m, 0, 2.2, -16.73, false); }
  look(z.group, 3.9, 1.7, -16.3, 'The painted saints', 'Fourteen niches, thirteen saints. The faces have been taken off with a hammer, one by one, patiently. The fourteenth is smooth new plaster. It is still damp.', 2.4);

  // the altar they use: a block of the same stone as the piers, cut with blind arches, on one step; the cloth is always clean
  { const z0 = -12, W2 = 1.62; put(new THREE.BoxGeometry(4.6, .1, 2.1), pale, 0, .05, z0); put(new THREE.BoxGeometry(W2 * 2, .16, 1.18), pale, 0, .18, z0); put(new THREE.BoxGeometry(W2 * 2 - .22, .68, .98), pale, 0, .58, z0); put(new THREE.BoxGeometry(W2 * 2 + .06, .15, 1.24), pale, 0, .995, z0);
    for (let k = 0; k < 7; k++) { const x = -1.32 + k * .44, a = put(new THREE.TubeGeometry(new Rib(.17, 0, .62, .17), 14, .022, 5), pale, x, 0, z0 + .5, false); a.castShadow = true; for (const s of [-1, 1]) put(new THREE.CylinderGeometry(.022, .022, .36, 7), pale, x + s * .17, .44, z0 + .5); const q = put(new THREE.PlaneGeometry(.31, .46), M.black, x, .5, z0 + .494, false); q.receiveShadow = false; }
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const x = s * (.62 + k * .4), h = .5 - k * .07, brass = mat(0x8a6a34, .42, { metalness: .75 }), wax = mat(0xe0d7bd, .6), zz = z0 - .42; put(new THREE.LatheGeometry([[0, 0], [.085, 0], [.08, .03], [.03, .06], [.018, .14], [.034, .19], [.016, .24], [.014, h - .05], [.045, h - .02], [.045, h], [0, h]].map(p => new THREE.Vector2(...p)), 14), brass, x, 1.07, zz); put(new THREE.CylinderGeometry(.017, .02, .3 - k * .06, 8), wax, x, 1.07 + h + .15 - k * .03, zz);
      if (k !== (s > 0 ? 1 : 2)) { const f = put(new THREE.SphereGeometry(.013, 6, 5), new THREE.MeshStandardMaterial({ color: 0x221a10, emissive: 0xffa24a, emissiveIntensity: 3.4 }), x, 1.07 + h + .335 - k * .06, zz, false); f.scale.y = 2.2; } }
    const l = new THREE.PointLight(0xffd6a4, 17, 8, 1.6); l.position.set(0, 2.15, z0 + .5); g.add(l); G.flicker({ light: l, base: 17, flicker: .06, phase: 1.3 }); }
  // the confessional: a box of black oak with a shut door, and a lattice where the voice comes out. It is empty inside, and it is not deep
  { const x = 6.5, zz = -9.35, W2 = .72, H = 2.35, oak = M.darkWood; for (const s of [-1, 1]) { put(G.box(.1, H, .1), oak, x + s * W2, H / 2, zz); put(G.box(.06, H, 1.1), oak, x + s * W2, H / 2, zz - .55); put(new THREE.ConeGeometry(.07, .3, 4), oak, x + s * W2, H + .2, zz); } put(G.box(W2 * 2, H, .06), oak, x, H / 2, zz - 1.1); put(G.box(W2 * 2 + .16, .1, 1.25), oak, x, H + .03, zz - .52);
    put(G.box(W2 * 2 - .1, 1.1, .05), oak, x, .57, zz); put(G.box(W2 * 2 - .1, .42, .05), oak, x, 2.11, zz); for (const s of [-1, 1]) put(G.box(.26, .8, .05), oak, x + s * .54, 1.5, zz); for (let k = 0; k < 4; k++) put(G.box(.22, .82, .03), M.wood, x - .45 + k * .3, .57, zz + .035);
    put(new THREE.TubeGeometry(new Rib(.42, 0, 1.92, .36), 18, .026, 6), M.wood, x, 0, zz + .05); for (let k = -5; k <= 5; k++) for (const s of [-1, 1]) { const c0 = k * .155, lo = Math.max(-.41, c0 - .4), hi = Math.min(.41, c0 + .4); if (hi - lo < .02) continue; const m = (lo + hi) / 2, a = put(new THREE.CylinderGeometry(.0085, .0085, (hi - lo) * Math.SQRT2, 5), oak, x + m, 1.5 + s * (m - c0), zz + s * .009, false); a.rotation.z = -s * Math.PI / 4; }
    z.solids.push({ minX: 5.7, maxX: 7.3, minZ: -10.5, maxZ: -9.25 }); }

  // pews: boards on carved ends, the backs worn by hands
  for (let row = 0; row < 5; row++) for (const s of [-1, 1]) { const x = s * 3.35, zz = 5 - row * 3.7, w = 2.35, E = new THREE.Shape(); E.moveTo(-.3, 0); E.lineTo(.27, 0); E.lineTo(.27, .46); E.quadraticCurveTo(.12, .56, -.13, .6); E.lineTo(-.2, 1.0); E.quadraticCurveTo(-.27, 1.13, -.34, 1.0); E.lineTo(-.3, 0);
    for (const k of [-1, 1]) { const e = put(new THREE.ExtrudeGeometry(E, { depth: .055, bevelEnabled: true, bevelSize: .01, bevelThickness: .01, bevelSegments: 1 }), M.darkWood, x + k * w / 2 - .03, 0, zz); e.rotation.y = Math.PI / 2; const c = put(new THREE.TorusGeometry(.085, .014, 5, 16), M.wood, x + k * (w / 2 + .035), .74, zz + .2, false); c.rotation.y = Math.PI / 2; c.visible = false; }
    put(G.box(w, .045, .42), M.darkWood, x, .45, zz - .03); const b = put(G.box(w, .46, .035), M.darkWood, x, .79, zz + .235); b.rotation.x = .1; put(G.box(w, .05, .075), M.wood, x, 1.04, zz + .27); put(G.box(w, .035, .16), M.darkWood, x, .14, zz + .5); }
  // an organ, with one pipe gone
  { const o = new THREE.Group(); o.position.set(-6.9, 0, -14.4); o.rotation.y = .5; g.add(o); const add = (geo, m, x, y, zz) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, zz); q.castShadow = q.receiveShadow = true; o.add(q); return q; }, tin = mat(0x8d8c84, .42, { metalness: .8 });
    add(new THREE.BoxGeometry(2.7, 1.25, 1), M.darkWood, 0, .62, 0); add(new THREE.BoxGeometry(2.9, .1, 1.1), M.darkWood, 0, 1.3, 0); add(new THREE.BoxGeometry(1.3, .07, .34), mat(0xcfc6ae, .6), 0, .92, .6); add(new THREE.BoxGeometry(1.4, .06, .4), M.darkWood, 0, .87, .6); for (let k = 0; k < 14; k++) add(new THREE.BoxGeometry(.035, .03, .2), M.black, -.6 + k * .092, .97, .56);
    for (let k = 0; k < 13; k++) { if (k === 8) continue; const h = 1.0 + 1.35 * (1 - Math.abs(k - 6) / 7), x = -1.2 + k * .2; add(new THREE.CylinderGeometry(.082, .082, h, 12), tin, x, 1.5 + h / 2, .12); add(new THREE.CylinderGeometry(.082, .03, .16, 12), tin, x, 1.42, .12); add(new THREE.BoxGeometry(.08, .045, .02), M.black, x, 1.62, .2); }
    for (const x of [-1.38, 1.38]) add(new THREE.BoxGeometry(.12, 2.9, .9), M.darkWood, x, 2.0, -.02); add(new THREE.BoxGeometry(2.88, 2.8, .06), M.darkWood, 0, 2.0, -.42); z.solids.push({ minX: -8.3, maxX: -5.6, minZ: -15.3, maxZ: -13.6 }); }

  // what they did not take away, they covered
  const sheet = mat(0xd2cdc0, .96, { map: wash, normalMap: TEX.plasterN, normalScale: .1 }); sheet.side = THREE.DoubleSide;
  const veiled = (x, zz, h, seed, plinth = true) => { const o = new THREE.Group(); o.position.set(x, plinth ? .52 : 0, zz); if (plinth) { put(new THREE.BoxGeometry(.8, .5, .8), pale, x, .25, zz); z.solids.push({ minX: x - .42, maxX: x + .42, minZ: zz - .42, maxZ: zz + .42 }); }
    const nr = 30, ny = 26, P = [], U = [], I = []; for (let j = 0; j <= ny; j++) { const v = j / ny, y = h * (1 - v), hd = Math.min(1, v / .13); let r = v < .13 ? .105 * Math.sqrt(1 - (1 - hd) ** 2) : v < .2 ? .105 + (v - .13) * .3 : v < .3 ? .126 + (v - .2) * 1.35 : .26 + (v - .3) * .16;
        for (let i = 0; i <= nr; i++) { const a = i / nr * Math.PI * 2, f = Math.max(0, v - .24), k = r * (1 + f * .34 * Math.sin(a * 7 + seed) + f * .16 * Math.sin(a * 13 + seed * 2.3 + v * 3)), flat = v > .16 ? .74 : 1; P.push(Math.cos(a) * k, y, Math.sin(a) * k * flat + (v < .2 ? .035 : 0)); U.push(i / nr * 1.2, v * 1.6); } }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nr; i++) { const q = j * (nr + 1) + i; I.push(q, q + 1, q + nr + 1, q + 1, q + nr + 2, q + nr + 1); } const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I); geo.computeVertexNormals(); const q = new THREE.Mesh(geo, sheet); q.castShadow = q.receiveShadow = true; o.add(q); o.userData.sheet = q; g.add(o); return o; };
  const covered = [veiled(-7.9, 9.0, 1.62, 1), veiled(-7.9, 3.4, 1.7, 2), veiled(7.9, 3.4, 1.58, 3), veiled(7.9, -2.6, 1.68, 4), veiled(-7.9, -8.4, 1.64, 5)]; covered.forEach(o => { o.rotation.y = o.position.x > 0 ? -Math.PI / 2 : Math.PI / 2; });
  // the sixth has no plinth. It is not there the first time
  const sixth = veiled(7.75, 9.1, 1.74, 6, false); sixth.rotation.y = -2.1; sixth.visible = false; sixth.userData.noBatch = true;

  // water on the floor under the break in the vault, with rubble; candles that somebody keeps
  // rain that came through the vault: thin, uneven, and mostly the reflection of something else
  const wet = mat(0x1b1a19, .05, { metalness: .35 }); wet.transparent = true; wet.opacity = .5; wet.depthWrite = false;
  for (const [x, zz, r, e] of [[1.9, -1.6, .85, 1.5], [2.8, -.7, .4, 1.2], [-6.6, 6.7, .7, 1.4]]) { const sh = new THREE.Shape(); for (let k = 0; k <= 60; k++) { const a = k / 60 * Math.PI * 2, q = r * (.72 + .16 * Math.sin(a * 2 + x) + .11 * Math.sin(a * 5 + zz * 3) + .07 * Math.sin(a * 9 + x * 4)); sh[k ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q * e); } const o = put(new THREE.ShapeGeometry(sh), wet, x, .026, zz, false); o.rotation.x = -Math.PI / 2; }
  for (let i = 0; i < 16; i++) { const a = i * 2.4, d = .2 + (i * 37 % 17) / 17 * .9, o = put(new THREE.DodecahedronGeometry(.05 + (i * 13 % 7) * .018, 0), i % 3 ? brick : lime, 4.1 + Math.cos(a) * d * .6, .05, -2.5 + Math.sin(a) * d); o.rotation.set(i, i * 2, 0); }
  { const x = 7.7, zz = .55, iron = lead, fl = new THREE.MeshStandardMaterial({ color: 0x221a10, emissive: 0xffa24a, emissiveIntensity: 3.2 }), wax = mat(0xd9cfb4, .6); put(new THREE.BoxGeometry(.9, .04, .5), iron, x, .92, zz); for (const [a, b] of [[-.4, -.2], [.4, -.2], [-.4, .2], [.4, .2]]) put(new THREE.CylinderGeometry(.014, .014, .92, 6), iron, x + a, .46, zz + b); for (let k = 0; k < 13; k++) { const h = .05 + (k * 29 % 11) * .012, cx = x - .36 + (k % 5) * .18, cz = zz - .15 + (k / 5 | 0) * .15; put(new THREE.CylinderGeometry(.018, .02, h, 8), wax, cx, .94 + h / 2, cz, false); if (k % 3 !== 1) { const f = put(new THREE.SphereGeometry(.012, 6, 5), fl, cx, .965 + h, cz, false); f.scale.y = 2.2; } } z.solids.push({ minX: x - .5, maxX: x + .5, minZ: zz - .3, maxZ: zz + .3 });
    const l = new THREE.PointLight(0xffbf86, 15, 9, 1.7); l.position.set(x - .1, 1.25, zz); g.add(l); G.flicker({ light: l, base: 15, flicker: .13, bulb: fl, phase: 2.2 }); }
  // the corona over the nave: a wheel of iron on a chain, most of its candles out
  { const y = 4.3, zz = .4; put(new THREE.TorusGeometry(1.0, .03, 6, 40), lead, 0, y, zz).rotation.x = Math.PI / 2; for (let k = 0; k < 3; k++) { const a = k * 2.094, p = new THREE.CatmullRomCurve3([new THREE.Vector3(Math.cos(a), y, zz + Math.sin(a)), new THREE.Vector3(0, y + 1.5, zz)]); put(new THREE.TubeGeometry(p, 1, .01, 4), lead, 0, 0, 0, false); } put(new THREE.CylinderGeometry(.012, .012, 5.3, 5), lead, 0, y + 4.1, zz, false);
    const fl = new THREE.MeshStandardMaterial({ color: 0x221a10, emissive: 0xffa24a, emissiveIntensity: 3 }), wax = mat(0xd9cfb4, .6); for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, x = Math.cos(a), q = zz + Math.sin(a); put(new THREE.CylinderGeometry(.02, .022, .16, 7), wax, x, y + .1, q, false); if ([0, 1, 5, 6, 10].includes(k)) { const f = put(new THREE.SphereGeometry(.014, 6, 5), fl, x, y + .21, q, false); f.scale.y = 2.2; } }
    const l = new THREE.PointLight(0xffdcbc, 62, 19, 1.55); l.position.set(0, y - .15, zz); g.add(l); G.flicker({ light: l, base: 62, flicker: .07, bulb: fl, phase: 4.1 }); }
  // the night outside: cold, from the clear side, and it does not reach the floor of the other aisle
  const moon = new THREE.SpotLight(0xa9bfd0, 620, 36, .62, .7, 1.25); moon.position.set(0, 9.8, -16.2); moon.target.position.set(0, 0, -3.5); g.add(moon, moon.target);
  const west = new THREE.PointLight(0x96adbe, 60, 19, 1.5); west.position.set(-3, 8.6, 5.6); g.add(west); const east = new THREE.PointLight(0x96adbe, 52, 18, 1.5); east.position.set(3, 8.6, -7.4); g.add(east);
  G.shaft(z.group, new THREE.Vector3(0, 9.0, -16.6), new THREE.Vector3(0, 0, -8.5), 2.3, 0xaec3d4, .05);
  for (const [i, s] of [[1, 1], [3, 1]]) { const c = (B[i] + B[i + 1]) / 2; G.shaft(z.group, new THREE.Vector3(s * 5.0, 8.75, c), new THREE.Vector3(-s * 3.4, 0, c - 1), 1.3, 0xa9bdcc, .045); }
  // the candles at the altar reach the painted wall
  { const l = new THREE.PointLight(0xffc890, 26, 11, 1.5); l.position.set(0, 2.6, -13.6); g.add(l); G.flicker({ light: l, base: 26, flicker: .08, phase: .7 }); }
  z.nave = { group: g, covered, sixth, moon, glasses }; return z.nave;
}

// v70 — THE SIXTH. Five statues stand under sheets along the aisles. When Tobia has spoken to the priest and gone up
// towards the altar there is a sixth, by the door, without a plinth. It only ever moves when he is not looking, it
// never runs, and it never touches him. When the candles are lit there is a sheet on the floor.
export function createSixth(z, G) {
  const N = z.nave, o = N.sixth, THREE = G.THREE, W = [[7.75, 9.1], [7.3, 5.9], [6.7, 2.6], [5.0, .3], [2.0, 1.2], [.55, -1.5], [.35, -4.4], [-.4, -7.1]], S = { k: -1, cool: 0, away: 0, over: false, item: null }, v = new THREE.Vector3(), f = new THREE.Vector3(), e = new THREE.Vector3();
  const seen = (x, zz) => { G.camera.getWorldPosition(e); G.camera.getWorldDirection(f); v.set(x - e.x, 1.1 - e.y, zz - e.z); const d = v.length(); return d < .1 || v.dot(f) / d > .42; };
  const mark = (x, zz) => { if (!S.item) S.item = G.look(z.group, x, 1.1, zz, 'A statue under a sheet', '', 2.1); S.item.point.set(x, 1.1, zz); };
  function put(k) { S.k = k; const [x, zz] = W[k], p = G.pos(); o.visible = true; o.position.set(x, 0, zz); o.rotation.y = Math.atan2(p.x - x, p.z - zz); mark(x, zz); S.item.text = k < 3 ? 'The others are on plinths. This one is standing on the floor. The hem of the sheet is wet.' : 'You stand in front of it and hold your breath. Under the sheet, so does somebody else.'; if (k) G.sound(k / W.length); }
  function heap() {   // nobody in it
    const [x, zz] = W[Math.max(0, S.k)], geo = new THREE.PlaneGeometry(1.7, 1.5, 72, 64); geo.rotateX(-Math.PI / 2);
    // cloth that fell straight down: rings of folds around where the head was, a long side trailing off
    const p = geo.attributes.position, fold = (v) => 1 - Math.abs(Math.sin(v)); for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getZ(i), an = Math.atan2(b, a), r = Math.hypot(a, b), n = Math.sin(a * 5.1 + 1.7) * .5 + Math.sin(b * 4.3 - a * 2.2) * .5, k = Math.max(0, 1 - r / .85);
      const sq = .5 + .16 * n + r * .12, h1 = fold(r * 17 + n * 2.4 + an * 1.0) * .075, h2 = fold(a * 7 - b * 11 + n * 3) * .06, h3 = fold(b * 19 + a * 6 + n * 2) * .022;
      p.setXYZ(i, a * sq + .05 * Math.sin(b * 6) + Math.max(0, a - .45) * .5, .012 + (h1 + h2) * (.25 + k * 1.15) + h3 * (.35 + k) + k * k * .06, b * sq + .06 * Math.sin(a * 5 + 1)); } geo.computeVertexNormals();
    const h = new THREE.Mesh(geo, o.isMesh ? o.material : (() => { let m = null; o.traverse(q => { if (!m && q.isMesh) m = q.material; }); return m; })()); h.position.set(x, 0, zz); h.castShadow = h.receiveShadow = true; z.group.add(h); o.visible = false; S.over = true; mark(x, zz); S.item.title = 'A sheet on the floor'; S.item.point.y = .3; S.item.text = 'It is still warm where a face would have been. You count the statues along the walls. Five. You count them again.';
  }
  return { S, put, heap, tick(dt) {
    if (S.over || G.busy()) return; const p = G.pos(), up = p.z < -4.2, now = S.k >= 0 && seen(...W[S.k]); S.cool -= dt; S.away = now ? 0 : S.away + dt;
    if (G.done()) { if (S.k >= 0 && !now && S.away > .6) heap(); return; }
    if (!G.ready() || S.cool > 0 || S.away < .5) return; const n = S.k + 1; if (n >= W.length || (n === 0 && !up)) return; const [x, zz] = W[n]; if (seen(x, zz) || Math.hypot(p.x - x, p.z - zz) < 2.3) return; put(n); S.cool = n < 2 ? 12 : 7;
  } };
}
