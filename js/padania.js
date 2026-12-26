// =============================================================================
// EPISTASSI — LA BASSA (v65)
// The plain outside the farmhouse, composed. Three things only:
//
//   FOG       it lies on the fields in sheets, waist high, and drifts; it is thicker the lower the eye looks across
//             it, it opens round whoever stands in it, and every lamp lights the piece of it that is under it.
//   THE AXIS  the road is a nave: lamps and pollarded mulberries in pairs, the farmhouse at the end, and behind its
//             roof, on the same line, a bell tower with no church under it. Its clock is lit. It says 03:17.
//   SANTELLE  three roadside shrines, each at the end of its own axis (js: SITES). Each holds one thing back:
//             the road       on the left verge, between two mulberries, the arches behind her: a Madonna with her face scraped away, thirteen tin hearts; later there are fourteen
//             the ditch      a Madonna whose nose has bled down the plaster
//             the graveyard  no Madonna: the pale shape where she was, and a tape reel in her place
//             E lights the lamp and holds the frame. After Il Primo goes out, somebody has put them all out again.
//
// The one on the road has to be lit before Il Primo will open the door. The others are not needed.
// Nothing here explains itself.
// =============================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
function rng(seed) { let s = (seed * 2654435761) >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

export function createPadania(G) {
  const { M, addBox, addLamp, addLightShaft, canvasTex, softTex, solid } = G;
  const Z = G.zones().road, root = new THREE.Group(); root.name = 'LA_BASSA'; Z.group.add(root);
  const lamps = [];   // [x, z, reach, r, g, b] the fog knows where the light is
  const S = { shrines: {}, relit: new Set(), out: false };

  // ---- the fog -----------------------------------------------------------------------------------------------
  const noise = (() => {
    const N = 256, r = rng(77), c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N), acc = new Float32Array(N * N);
    let amp = 1, tot = 0;
    for (let cells = 4; cells <= 64; cells *= 2) {   // value noise that wraps, five octaves
      const L = Array.from({ length: cells * cells }, r), sz = N / cells;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const fx = x / sz, fy = y / sz, ix = fx | 0, iy = fy | 0; let u = fx - ix, v = fy - iy; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
        const a = L[iy * cells + ix], b = L[iy * cells + (ix + 1) % cells], d = L[((iy + 1) % cells) * cells + ix], e = L[((iy + 1) % cells) * cells + (ix + 1) % cells];
        acc[y * N + x] += (a + (b - a) * u + (d - a) * v + (a - b - d + e) * u * v) * amp;
      }
      tot += amp; amp *= .52;
    }
    for (let i = 0; i < N * N; i++) { const k = Math.round(acc[i] / tot * 255); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = k; im.data[i * 4 + 3] = 255; }
    g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  })();
  const NL = 9, fogU = { uNoise: { value: noise }, uT: { value: 0 }, uAmt: { value: 1 }, uCol: { value: new THREE.Color(.05, .055, .055) }, uL: { value: Array.from({ length: NL }, () => new THREE.Vector4()) }, uC: { value: Array.from({ length: NL }, () => new THREE.Color(0, 0, 0)) } };
  const sheets = (group, w, d, x, z, list) => list.forEach(([y, tau, off], i) => {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { ...fogU, uTau: { value: tau }, uOff: { value: off } },
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform sampler2D uNoise; uniform float uT, uAmt, uTau, uOff; uniform vec3 uCol; uniform vec4 uL[${NL}]; uniform vec3 uC[${NL}]; varying vec3 vW;
        void main(){
          vec3 E = vW - cameraPosition; float d = length(E), graze = abs(E.y) / max(d, .001);
          vec2 p = vW.xz + uOff;
          float n = texture2D(uNoise, p * .013 + vec2(uT * .0021, uT * .0009)).r * .62 + texture2D(uNoise, p * .041 - vec2(uT * .0031, -uT * .0016)).r * .38;
          float body = smoothstep(.40, .66, n);
          float tau = uTau * uAmt * (.12 + body * 1.5) / max(graze, .045);                     // the longer the eye travels in it, the more of it there is
          float a = (1.0 - exp(-tau)) * smoothstep(.8, 6.5, d) * (1.0 - smoothstep(46.0, 82.0, d));   // it opens round you; far off the air itself takes over
          vec3 c = uCol;
          for (int i = 0; i < ${NL}; i++) { vec2 q = vW.xz - uL[i].xy; c += uC[i] * exp(-dot(q, q) / max(uL[i].z, .01)); }
          gl_FragColor = vec4(c, a);
        }` });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); mesh.rotation.x = -Math.PI / 2; mesh.position.set(x, y, z); mesh.renderOrder = 5 + i; mesh.frustumCulled = false; group.add(mesh); return mesh;
  });
  sheets(root, 170, 170, 0, 0, G.low ? [[.3, .055, 0], [.9, .035, 67]] : [[.16, .034, 0], [.42, .032, 31], [.74, .027, 67], [1.08, .022, 103], [2.5, .008, 151]]);
  // and a little of it has got into the church, and lies between the pews
  const Ch = G.zones().church; if (Ch) sheets(Ch.group, 17.4, 28.6, 0, -2.5, [[.14, .05, 11], [.4, .03, 47]]);
  // the light under a lamp: a halo in the air and the pool it makes in the fog
  const halo = (x, y, z, color, size, k) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color, transparent: true, opacity: k, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.position.set(x, y, z); s.scale.setScalar(size); s.renderOrder = 9; root.add(s); return s; };
  const pool = (x, z, reach, color, k) => { const c = new THREE.Color(color).multiplyScalar(k); lamps.push({ x, z, reach, c, k: 1 }); return lamps[lamps.length - 1]; };

  // ---- the axis ----------------------------------------------------------------------------------------------
  // lamps in pairs, facing each other across the road
  // what a lamp does to a wet road: a pool under it, and its own light drawn out long towards whoever is looking
  const flat = (w, l, x, z, color, k) => { const m = new THREE.MeshBasicMaterial({ map: softTex(), color, transparent: true, opacity: k, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); m.userData.k = k; const o = new THREE.Mesh(new THREE.PlaneGeometry(w, l), m); o.rotation.x = -Math.PI / 2; o.position.set(x, .03, z); o.renderOrder = 2; o.userData.noBatch = true; root.add(o); return m; };
  const onRoad = (lx, z, s) => [flat(12, 12, lx - s * 2.2, z, 0xd87c34, .62), flat(1.9, 16, lx - s * 1.6, z, 0xffa850, .6), flat(.6, 10, lx - s * 1.7, z, 0xffdca8, .55)];
  // the edge lines, nearly worn away: they are what says that it is a road and which way it goes
  { const lt = canvasTex(32, 1024, (g, w, h) => { g.clearRect(0, 0, w, h); for (let y = 0; y < h; y += 2) { const a = .55 + .35 * Math.sin(y * .021) * Math.sin(y * .087 + 1); for (let x = 3; x < w - 3; x += 2) if (Math.random() < a) { g.fillStyle = `rgba(214,206,184,${(.35 + Math.random() * .5).toFixed(2)})`; g.fillRect(x, y, 2, 2); } } }); lt.wrapS = lt.wrapT = THREE.RepeatWrapping; lt.repeat.set(1, 7);
    const lm = new THREE.MeshStandardMaterial({ map: lt, transparent: true, depthWrite: false, roughness: .8, emissive: 0x2a2620, emissiveMap: lt }); for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(.17, 74), lm); o.rotation.x = -Math.PI / 2; o.position.set(s * 5.35, .024, 28); root.add(o); } }
  const nave = [];   // the pairs, for whoever wants to put them out (js/dread.js)
  for (const zz of [40, 22, 4]) { const pair = []; pair.out = false; nave.push(pair); for (const s of [-1, 1]) {
    const lm = addLamp(root, s * 6.95, 4.3, zz, { style: 'post', rotY: -s * Math.PI / 2, color: 0xffa250, intensity: 17, distance: 16, flicker: .03 });
    const lx = s * 6.13, h = halo(lx, 4.15, zz, 0xf4a65c, 4.6, .2), far = halo(lx, 3.7, zz, 0xd8883c, 13, .15), sh = addLightShaft(root, V(lx, 4.2, zz), V(lx, 0, zz), 2.1, 0xffa860, .022), pl = pool(lx, zz, 11, 0xf0924a, .17), wet = onRoad(lx, zz, s);
    pair.push({ x: lx, z: zz, set(k) { if (lm.entry) lm.entry.k = k; h.material.opacity = .2 * k; far.material.opacity = .15 * k; wet.forEach(m => { m.opacity = m.userData.k * k; }); pl.k = k; const o = sh?.mesh || sh; if (o && 'visible' in o) o.visible = k > .05; } });
  } }
  // the newspaper in the mailbox, until he takes it: the one pale thing on the left of the road
  const post = { halo: halo(-7.22, 1.5, 20.1, 0xf2d6a0, 1.5, 0), pool: pool(-7.1, 20.2, 4, 0xe8b878, .16), light: new THREE.PointLight(0xffd9a0, 0, 3.4, 1.5), k: 1 }; post.light.position.set(-6.9, 1.95, 20.5); root.add(post.light);
  pool(0, -7.4, 12, 0xf0924a, .15);   // the porch
  pool(35.2, -17, 10, 0xf0924a, .05); pool(38.8, -17, 10, 0xf0924a, .05);   // the church lanterns
  // pollarded mulberries (gelsi a capitozza), cut every winter to the same fist
  const mulberry = (seed) => {
    const r = rng(seed), parts = [], put = (g, m) => { g.applyMatrix4(m); parts.push(g.index ? g.toNonIndexed() : g); };
    const bole = new THREE.CylinderGeometry(.17, .27, 2.0, 9, 5), P = bole.attributes.position;
    for (let i = 0; i < P.count; i++) { const y = P.getY(i), a = Math.atan2(P.getZ(i), P.getX(i)), k = 1 + Math.sin(a * 3 + y * 1.7 + seed) * .13 + Math.sin(a * 5 - y * 3) * .06; P.setX(i, P.getX(i) * k + Math.sin(y * 1.3 + seed) * .06); P.setZ(i, P.getZ(i) * k); }
    bole.computeVertexNormals(); put(bole, new THREE.Matrix4().makeTranslation(0, 1, 0));
    const heads = [[0, 2.08, 0, .34]]; for (let i = 0; i < 4; i++) { const a = i * 1.57 + r() * .6; heads.push([Math.cos(a) * .36, 2.2 + r() * .22, Math.sin(a) * .36, .17 + r() * .07]); }
    for (const [x, y, z, s] of heads) { const g = new THREE.IcosahedronGeometry(s, 1), Q = g.attributes.position; for (let i = 0; i < Q.count; i++) { const k = 1 + Math.sin(Q.getX(i) * 31 + seed) * Math.cos(Q.getY(i) * 27) * .16; Q.setXYZ(i, Q.getX(i) * k, Q.getY(i) * k, Q.getZ(i) * k); } g.computeVertexNormals(); put(g, new THREE.Matrix4().makeTranslation(x, y, z)); }
    for (let i = 0; i < 26; i++) {   // the year's rods: straight, thin, all angry
      const h = heads[1 + i % 4], a = Math.atan2(h[2], h[0]) + (r() - .5) * 1.5, tilt = .18 + r() * .62, L = 1.1 + r() * 1.0, g = new THREE.CylinderGeometry(.006, .021, L, 4); g.translate(0, L / 2, 0);
      const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)).normalize());
      put(g, new THREE.Matrix4().compose(V(h[0], h[1] + .05, h[2]), q, V(1, 1, 1)));
    }
    return mergeGeometries(parts);
  };
  { const bark = new THREE.MeshStandardMaterial({ color: 0x523c28, roughness: 1, map: M.darkWood.map }), at = [];
    for (const zz of [52, 46, 34, 28, 16, 10]) for (const s of [-1, 1]) at.push([s * 10, zz, s]);
    for (let k = 0; k < 2; k++) { const L = at.filter((_, i) => (i >> 1) % 2 === k), im = new THREE.InstancedMesh(mulberry(3 + k * 11), bark, L.length); im.castShadow = im.receiveShadow = true;
      // the two sides of the road mirror each other
      L.forEach(([x, z, s], i) => { im.setMatrixAt(i, new THREE.Matrix4().compose(V(x, 0, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), (z * .7) % 6.28), V(s, 1, 1).multiplyScalar(1.06 + (z % 5) * .03))); solid(Z, x, z, .6, .6); });
      root.add(im); } }
  // the bell tower, on the road's own line, behind the farmhouse
  const tower = new THREE.Group(); tower.position.set(0, 0, -35); root.add(tower); solid(Z, 0, -35, 4.8, 4.8);
  { const W = 4.0, H = 17; const b = M.brick;
    addBox(tower, 0, H / 2, 0, W, H, W, b); for (const sx of [-1, 1]) addBox(tower, sx * (W / 2 - .3), H / 2, W / 2 + .06, .6, H, .16, b);
    for (const y of [5.6, 11.2, H]) addBox(tower, 0, y, 0, W + .44, .24, W + .44, M.stone);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) addBox(tower, sx * (W / 2 - .35), H + 1.75, sz * (W / 2 - .35), .7, 3.3, .7, b);   // the open cell
    for (const [x, z, w, d] of [[0, W / 2 - .3, .42, .5], [0, -W / 2 + .3, .42, .5], [W / 2 - .3, 0, .5, .42], [-W / 2 + .3, 0, .5, .42]]) addBox(tower, x, H + 1.6, z, w, 3, d, M.stone);
    addBox(tower, 0, H + 3.5, 0, W + .4, .4, W + .4, M.stone);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(W * .74, 4.2, 4), M.darkWall); sp.rotation.y = Math.PI / 4; sp.position.y = H + 5.8; tower.add(sp);
    addBox(tower, 0, H + 8.5, 0, .1, 1.3, .1, M.iron); addBox(tower, 0, H + 8.7, 0, .7, .1, .1, M.iron);
    // from the road it is a shape in the air and nothing else; the brick comes out of it as you walk round the house
    const gs = []; tower.updateMatrixWorld(true); const inv = tower.matrixWorld.clone().invert(); tower.children.forEach(m => { const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); q.applyMatrix4(inv.clone().multiply(m.matrixWorld)); gs.push(q); });
    S.shape = new THREE.Mesh(mergeGeometries(gs), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, fog: false })); S.shape.scale.set(1.004, 1.001, 1.004); tower.add(S.shape);
    const face = canvasTex(256, 256, (c) => { c.clearRect(0, 0, 256, 256); const gr = c.createRadialGradient(128, 128, 10, 128, 128, 122); gr.addColorStop(0, '#fff2cf'); gr.addColorStop(.8, '#e6cf96'); gr.addColorStop(1, '#8d7a50'); c.fillStyle = gr; c.beginPath(); c.arc(128, 128, 122, 0, 7); c.fill();
      c.translate(128, 128); c.strokeStyle = c.fillStyle = '#17130c'; for (let i = 0; i < 12; i++) { c.save(); c.rotate(i * Math.PI / 6); c.fillRect(-(i % 3 ? 4 : 7), -112, i % 3 ? 8 : 14, i % 3 ? 22 : 32); c.restore(); }
      c.lineCap = 'round'; const hand = (deg, L, w) => { const a = deg * Math.PI / 180; c.lineWidth = w; c.beginPath(); c.moveTo(-Math.sin(a) * 14, Math.cos(a) * 14); c.lineTo(Math.sin(a) * L, -Math.cos(a) * L); c.stroke(); };
      hand((3 + 17 / 60) * 30, 58, 15); hand(17 * 6, 92, 9); });   // 03:17
    const clock = new THREE.Mesh(new THREE.CircleGeometry(1.15, 40), new THREE.MeshBasicMaterial({ map: face, color: 0xb09a68, transparent: true, fog: false })); clock.position.set(0, H - 2.3, W / 2 + .12); tower.add(clock); S.clock = clock;
    halo(0, H - 2.3, -35 + W / 2 + .7, 0xd9b878, 9, .13); }
  // the barchessa: five arches, a lamp in the middle one, across the field on the left: the santella stands in front of its middle arch
  { const g = new THREE.Group(); g.position.set(-31.5, 0, 13); g.rotation.y = Math.PI / 2; root.add(g); const W = 18, H = 4.6, sh = new THREE.Shape([[-W / 2, 0], [W / 2, 0], [W / 2, H], [-W / 2, H]].map(p => new THREE.Vector2(...p)));
    for (let i = -2; i <= 2; i++) { const x = i * 3.45, r = 1.2, h = new THREE.Path(); h.moveTo(x - r, .02); h.lineTo(x - r, 2.3); h.absarc(x, 2.3, r, Math.PI, 0, true); h.lineTo(x + r, .02); h.closePath(); sh.holes.push(h); }
    const geo = new THREE.ExtrudeGeometry(sh, { depth: .5, bevelEnabled: false, curveSegments: 14 }), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2.2, uv.getY(i) / 2.2);
    const front = new THREE.Mesh(geo, M.brick); front.castShadow = front.receiveShadow = true; g.add(front);
    addBox(g, 0, H / 2, -5.4, W, H, .4, M.darkWall); for (const s of [-1, 1]) addBox(g, s * (W / 2 - .2), H / 2, -2.6, .4, H, 5.4, M.darkWall);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 1.2, .22, 7.6), M.rust); roof.position.set(0, H + .75, -2.45); roof.rotation.x = .2; roof.castShadow = true; g.add(roof);
    const gel = canvasTex(256, 384, (c, w, h) => { c.clearRect(0, 0, w, h); const s = 32; for (let y = 0; y < h / s; y++) for (let x = 0; x < w / s; x++) if ((x + y) % 2 || y % 4 === 3) { c.fillStyle = ['#6d5346', '#624a3e', '#745a4a'][(x * 7 + y * 3) % 3]; c.fillRect(x * s + 1, y * s + 1, s - 2, s - 2); } });
    for (const i of [-2, 2]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(2.42, 3.55), new THREE.MeshStandardMaterial({ map: gel, alphaTest: .5, roughness: 1, side: THREE.DoubleSide })); p.position.set(i * 3.45, 1.76, .1); g.add(p); }
    addLamp(g, 0, 3.0, -2.6, { style: 'pendant', color: 0xffa250, intensity: 5, distance: 11, flicker: .05 }); pool(-32.5, 13, 16, 0xf0924a, .14); halo(-32.9, 2.5, 13, 0xf4a65c, 7, .3);
    solid(Z, -34.1, 13, 6.0, 18.4); }
  // crows on the crossarms
  { const cr = mergeGeometries([new THREE.SphereGeometry(.1, 8, 6).scale(.8, .85, 1.7), new THREE.SphereGeometry(.062, 8, 6).translate(0, .1, .13), new THREE.ConeGeometry(.02, .09, 5).rotateX(Math.PI / 2).translate(0, .095, .22), new THREE.BoxGeometry(.07, .02, .2).translate(0, -.02, -.22)].map(x => x.toNonIndexed()));
    const at = [[10.0, 42], [10.35, 42], [11.9, 42], [14.8, 25], [16.4, 25], [16.8, 25], [10.6, 8]], im = new THREE.InstancedMesh(cr, M.black, at.length); at.forEach(([x, z], i) => im.setMatrixAt(i, new THREE.Matrix4().compose(V(x, 9.86, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), -.5 - (i % 3) * .4), V(1, 1, 1)))); root.add(im); }

  // ---- the santelle ------------------------------------------------------------------------------------------
  function fresco(kind) {
    return canvasTex(512, 768, (c, w, h) => {
      const r = rng(kind.length * 13 + 5), wash = (x, y, rx, ry, col, a) => { const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(rx, ry); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); };
      c.fillStyle = '#7e8a86'; c.fillRect(0, 0, w, h); wash(w / 2, h * .3, 330, 380, '#b9a77c', .7);
      const lady = () => { c.beginPath(); c.moveTo(w * .5, h * .13); c.bezierCurveTo(w * .7, h * .13, w * .7, h * .32, w * .76, h * .46); c.bezierCurveTo(w * .88, h * .66, w * .9, h, w * .92, h); c.lineTo(w * .08, h); c.bezierCurveTo(w * .1, h, w * .12, h * .66, w * .24, h * .46); c.bezierCurveTo(w * .3, h * .32, w * .3, h * .13, w * .5, h * .13); c.closePath(); };
      if (kind === 'gone') { lady(); c.fillStyle = '#c4bca6'; c.fill(); }
      else {
        c.strokeStyle = '#c49a45'; c.lineWidth = 9; c.beginPath(); c.arc(w / 2, h * .255, 128, 0, 7); c.stroke(); c.globalAlpha = .28; c.fillStyle = '#d9b45c'; c.fill(); c.globalAlpha = 1;
        lady(); const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#2e4560'); g.addColorStop(.5, '#3c5876'); g.addColorStop(1, '#1d2c40'); c.fillStyle = g; c.fill();
        c.save(); lady(); c.clip(); c.lineWidth = 7; for (let i = -5; i <= 5; i++) { c.strokeStyle = i % 2 ? 'rgba(14,22,34,.55)' : 'rgba(120,148,170,.28)'; c.beginPath(); c.moveTo(w / 2 + i * 14, h * .42); c.quadraticCurveTo(w / 2 + i * 34, h * .7, w / 2 + i * 48, h); c.stroke(); }
        c.fillStyle = '#7a2f2a'; c.beginPath(); c.moveTo(w * .4, h * .41); c.lineTo(w * .6, h * .41); c.lineTo(w * .68, h); c.lineTo(w * .32, h); c.fill(); c.restore();
        // the face: long, tilted a little, the lids down; painted by somebody who had seen one good painting
        const cx = w / 2, cy = h * .268; c.save(); c.translate(cx, cy); c.rotate(.07);
        c.fillStyle = '#141c28'; c.beginPath(); c.ellipse(0, -6, 74, 104, 0, 0, 7); c.fill();   // the dark inside the veil
        c.fillStyle = '#b99c78'; c.fillRect(-24, 50, 48, 62);
        c.fillStyle = '#cdb492'; c.beginPath(); c.moveTo(0, -84); c.bezierCurveTo(50, -84, 58, -30, 52, 12); c.bezierCurveTo(46, 52, 22, 84, 0, 86); c.bezierCurveTo(-22, 84, -46, 52, -52, 12); c.bezierCurveTo(-58, -30, -50, -84, 0, -84); c.fill();
        const dab = (x, y, rx, ry, col, al) => { c.save(); c.globalAlpha = al; c.translate(x, y); c.scale(rx, ry); const q = c.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, col); q.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = q; c.fillRect(-1, -1, 2, 2); c.restore(); };
        dab(36, 10, 34, 84, '#5e4430', .75); dab(-46, 6, 18, 70, '#6e5038', .55); for (const s of [-1, 1]) dab(s * 23, -8, 24, 19, '#4e3626', .8); dab(0, 74, 34, 16, '#6e5038', .5); dab(-14, -46, 30, 24, '#e8d8b8', .5); dab(-22, 24, 15, 15, '#b06a50', .32);
        c.lineCap = 'round'; for (const s of [-1, 1]) { c.fillStyle = '#c3a783'; c.beginPath(); c.ellipse(s * 23, -8, 15, 8, s * .08, 0, 7); c.fill(); c.strokeStyle = '#2c1c12'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(s * 9, -5); c.quadraticCurveTo(s * 23, 5, s * 37, -5); c.stroke(); c.strokeStyle = 'rgba(60,40,26,.7)'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(s * 9, -24); c.quadraticCurveTo(s * 24, -31, s * 39, -18); c.stroke(); }
        c.strokeStyle = 'rgba(74,50,34,.85)'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(8, -20); c.quadraticCurveTo(5, 6, 9, 26); c.quadraticCurveTo(3, 32, -6, 28); c.stroke();
        c.fillStyle = '#83413a'; c.beginPath(); c.moveTo(-14, 47); c.quadraticCurveTo(-5, 42, 0, 45); c.quadraticCurveTo(5, 42, 14, 47); c.quadraticCurveTo(0, 57, -14, 47); c.fill(); c.strokeStyle = '#3f1c18'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-14, 47); c.quadraticCurveTo(0, 50, 14, 47); c.stroke();
        c.restore();
        c.fillStyle = '#c0a27f'; for (const s of [-1, 1]) { c.save(); c.translate(w / 2 + s * 15, h * .56); c.rotate(s * -.22); c.beginPath(); c.ellipse(0, 0, 17, 58, 0, 0, 7); c.fill(); c.restore(); }   // the hands, joined
        // the heart outside the chest, seven thin blades
        c.fillStyle = '#5c1210'; c.beginPath(); c.arc(w / 2 - 13, h * .455, 17, 0, 7); c.arc(w / 2 + 13, h * .455, 17, 0, 7); c.fill(); c.beginPath(); c.moveTo(w / 2 - 28, h * .462); c.lineTo(w / 2, h * .505); c.lineTo(w / 2 + 28, h * .462); c.fill(); c.strokeStyle = '#b9b29c'; c.lineWidth = 3; for (let i = 0; i < 7; i++) { const a = -Math.PI + .25 + i * (Math.PI - .5) / 6; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * 10, h * .462 + Math.sin(a) * 8); c.lineTo(w / 2 + Math.cos(a) * 74, h * .462 + Math.sin(a) * 60); c.stroke(); }
        if (kind === 'scraped') { c.lineCap = 'round'; for (let i = 0; i < 90; i++) { const x = w / 2 + (r() - .5) * 104, y = h * .27 + (r() - .5) * 150; c.strokeStyle = ['#b3aa95', '#c2b9a4', '#9b927e'][i % 3]; c.lineWidth = 3 + r() * 8; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 34, y + 14 + r() * 38); c.stroke(); } }
        if (kind === 'bleeding') { for (const [x0, L, lw] of [[-6, 380, 15], [6, 280, 11], [0, 460, 7]]) { c.strokeStyle = 'rgba(66,8,4,.94)'; c.lineCap = 'round'; c.lineWidth = lw; let x = w / 2 + x0, y = h * .302; c.beginPath(); c.moveTo(x, y); while (y < h * .298 + L) { x += (r() - .5) * 5; y += 12; c.lineTo(x, y); } c.stroke(); } }
      }
      for (let i = 0; i < 46; i++) { c.fillStyle = `rgba(${176 + r() * 24 | 0},${166 + r() * 22 | 0},${146 + r() * 20 | 0},${.35 + r() * .5})`; c.beginPath(); const x = r() * w, y = r() < .55 ? h * (.62 + r() * .38) : r() * h, s = 5 + r() * 32; for (let k = 0; k < 8; k++) c.lineTo(x + Math.cos(k * .785) * s * (.5 + r() * .7), y + Math.sin(k * .785) * s * (.5 + r() * .7)); c.fill(); }   // plaster let go
      c.strokeStyle = 'rgba(30,26,20,.6)'; c.lineWidth = 2; for (let i = 0; i < 9; i++) { let x = r() * w, y = r() * h; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 14; k++) { x += (r() - .5) * 40; y += r() * 26; c.lineTo(x, y); } c.stroke(); }
      const sm = c.createLinearGradient(0, h, 0, h * .45); sm.addColorStop(0, 'rgba(12,10,8,.72)'); sm.addColorStop(1, 'rgba(12,10,8,0)'); c.fillStyle = sm; c.fillRect(0, 0, w, h);   // the smoke of all the lamps before this one
    });
  }
  const tin = new THREE.MeshStandardMaterial({ color: 0xa39e90, roughness: .4, metalness: .35 }), newTin = new THREE.MeshStandardMaterial({ color: 0xf2eee2, roughness: .2, metalness: .3, emissive: 0x8f8a78 });
  const heartGeo = (() => { const s = new THREE.Shape(); s.moveTo(0, -.05); s.bezierCurveTo(-.062, -.002, -.045, .045, -.018, .042); s.quadraticCurveTo(0, .04, 0, .022); s.quadraticCurveTo(0, .04, .018, .042); s.bezierCurveTo(.045, .045, .062, -.002, 0, -.05); return new THREE.ExtrudeGeometry(s, { depth: .006, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 1 }); })();
  const SITES = {
    road: { at: [-7.95, 13], yaw: Math.PI / 2, kind: 'scraped', words: 'O · VOI · CHE · PASSATE' },
    ditch: { at: null, yaw: 0, kind: 'bleeding', words: 'PER · GRAZIA · RICEVUTA' },
    graves: { at: [51.2, 18], yaw: -Math.PI / 2, kind: 'gone', words: 'ORA · PRO · NOBIS · 1977' }
  };
  function santella(id, { at, yaw, kind, words }) {
    const g = new THREE.Group(); g.position.set(at[0], 0, at[1]); g.rotation.y = yaw; root.add(g);
    const W = 1.3, D = .8, r = rng(id.length * 31);
    addBox(g, 0, .09, .06, W + .5, .18, D + .55, M.stone); addBox(g, 0, .55, 0, W + .16, .8, D + .1, M.brick); addBox(g, 0, .98, .02, W + .28, .09, D + .24, M.stone);
    // the body, one wall with an arched niche cut in it
    const H = 1.72, sh = new THREE.Shape([[-W / 2, 0], [W / 2, 0], [W / 2, H], [0, H + .52], [-W / 2, H]].map(p => new THREE.Vector2(...p))), nr = .37, h = new THREE.Path(); h.moveTo(-nr, .2); h.lineTo(-nr, 1.18); h.absarc(0, 1.18, nr, Math.PI, 0, true); h.lineTo(nr, .2); h.closePath(); sh.holes.push(h);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: .46, bevelEnabled: false, curveSegments: 16 }), body = new THREE.Mesh(geo, M.oldPlaster); body.position.set(0, 1.02, D / 2 - .46); body.castShadow = body.receiveShadow = true; g.add(body);
    addBox(g, 0, 1.02 + H / 2, -D / 4 + .02, W, H, D / 2 - .06, M.oldPlaster);
    const fr = new THREE.Mesh(new THREE.PlaneGeometry(nr * 2, 1.4), new THREE.MeshStandardMaterial({ map: fresco(kind), roughness: 1 })); fr.position.set(0, 1.02 + .2 + .7, .004); g.add(fr);
    addBox(g, 0, 1.2, D / 2 - .1, nr * 2 + .16, .05, .34, M.stone);
    // coppi: a little roof of old tiles, and the iron cross
    const tile = new THREE.CylinderGeometry(.075, .085, .56, 7, 1, true, 0, Math.PI); const tiles = [];
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) for (let k = 0; k < 2; k++) { const t = tile.clone().toNonIndexed(); t.rotateY(-Math.PI / 2 * 0); t.rotateX(-Math.PI / 2); t.rotateY(Math.PI / 2); t.rotateX(0); t.applyMatrix4(new THREE.Matrix4().compose(V(s * (.2 + k * .4), 0, 0).add(V(0, 1.02 + H + .55 - (.2 + k * .4) * .8 + r() * .012, -.42 + i * .145)), new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -s * .675), V(1, 1, 1))); tiles.push(t); }
    const tm = new THREE.Mesh(mergeGeometries(tiles), new THREE.MeshStandardMaterial({ color: 0x8a5a44, roughness: 1, map: M.brick.map, side: THREE.DoubleSide })); tm.castShadow = true; g.add(tm);
    for (const s of [-1, 1]) addBox(g, s * .41, 1.02 + H + .19, .02, 1.02, .05, D + .3, M.darkWall, { rotation: [0, 0, -s * .675] });
    addBox(g, 0, 3.55, .1, .035, .55, .035, M.iron); addBox(g, 0, 3.62, .1, .3, .035, .035, M.iron);
    // the grate, and the words
    const bars = []; for (const i of [-1.5, -.5, .5, 1.5]) bars.push(new THREE.CylinderGeometry(.008, .008, Math.abs(i) > 1 ? 1.22 : 1.33, 5).translate(i * .176, 1.88, D / 2 - .02).toNonIndexed()); for (const y of [1.42, 1.98]) bars.push(new THREE.CylinderGeometry(.008, .008, nr * 2, 5).rotateZ(Math.PI / 2).translate(0, y, D / 2 - .02).toNonIndexed());
    g.add(new THREE.Mesh(mergeGeometries(bars), M.iron));
    const wt = canvasTex(1024, 96, (c, w, hh) => { c.clearRect(0, 0, w, hh); c.fillStyle = 'rgba(38,30,22,.82)'; c.font = '56px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(words, w / 2, hh / 2); c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 160; i++) { c.globalAlpha = r(); c.fillRect(r() * w, r() * hh, r() * 14, r() * 6); } });
    const wm = new THREE.Mesh(new THREE.PlaneGeometry(1.16, .11), new THREE.MeshStandardMaterial({ map: wt, transparent: true, roughness: 1, depthWrite: false })); wm.position.set(0, 1.115, D / 2 + .004); g.add(wm);
    // tin hearts either side of the niche: thirteen at the road. The fourteenth is not there yet
    const hearts = []; const spots = []; for (let i = 0; i < 7; i++) for (const s of [-1, 1]) spots.push([s * (.51 + (i % 2) * .035), 1.32 + i * .19]);
    const nH = id === 'road' ? 14 : id === 'ditch' ? 6 : 4; spots.slice(0, nH).forEach(([x, y], i) => { const m = new THREE.Mesh(heartGeo, i === 13 ? newTin : tin); m.position.set(x, y, D / 2 + .004); m.rotation.z = (r() - .5) * .3; m.visible = i !== 13; g.add(m); hearts.push(m); });
    // on the sill: a red lamp, and dry flowers in jars, one either side
    const cup = new THREE.MeshStandardMaterial({ color: 0x4a0d08, emissive: 0xff2a10, emissiveIntensity: 0, roughness: .25, transparent: true, opacity: .88 }), lampM = new THREE.Mesh(new THREE.CylinderGeometry(.045, .036, .12, 12), cup); lampM.position.set(0, 1.285, D / 2 - .06); g.add(lampM);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(.03, .047, .03, 12), M.bronze); cap.position.set(0, 1.36, D / 2 - .06); g.add(cap);
    const light = new THREE.PointLight(0xffa066, .001, 7, 1.5); light.position.set(0, 1.62, D / 2 + .5); g.add(light);
    const dry = []; for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = r() * 6.28, L = .16 + r() * .16, q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(Math.cos(a) * .32, 1, Math.sin(a) * .2).normalize()), m4 = new THREE.Matrix4().compose(V(s * .24, 1.31, D / 2 - .07), q, V(1, 1, 1)); dry.push(new THREE.CylinderGeometry(.003, .003, L, 3).translate(0, L / 2, 0).applyMatrix4(m4).toNonIndexed(), new THREE.IcosahedronGeometry(.017 + r() * .012, 0).translate(0, L, 0).applyMatrix4(m4)); }
    dry.forEach(d => { d.deleteAttribute('uv'); }); g.add(new THREE.Mesh(mergeGeometries(dry), new THREE.MeshStandardMaterial({ color: 0x5a4a38, roughness: 1 })));
    for (const s of [-1, 1]) { const j = new THREE.Mesh(new THREE.CylinderGeometry(.035, .03, .1, 10), M.glass); j.position.set(s * .24, 1.275, D / 2 - .07); g.add(j); }
    if (kind === 'gone') { const reel = new THREE.Group(); reel.position.set(0, 1.62, D / 2 - .27); reel.rotation.x = -.12; g.add(reel); const fm = new THREE.MeshStandardMaterial({ color: 0xb8b2a2, roughness: .6, metalness: .25, side: THREE.DoubleSide }); for (const [r0, r1] of [[.172, .2], [.028, .062]]) { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 40), fm); m.position.z = .036; reel.add(m); } for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.034, .13), fm); m.position.set(Math.sin(i * 2.094) * .115, Math.cos(i * 2.094) * .115, .035); m.rotation.z = -i * 2.094; reel.add(m); } const tp = new THREE.Mesh(new THREE.CylinderGeometry(.165, .165, .026, 32), new THREE.MeshStandardMaterial({ color: 0x24140e, roughness: .85 })); tp.rotation.x = Math.PI / 2; tp.position.z = .017; reel.add(tp); }
    const sw = Math.abs(Math.sin(yaw)) > .5; solid(Z, at[0], at[1], sw ? D + .5 : W + .4, sw ? W + .4 : D + .5);
    const f = V(Math.sin(yaw), 0, Math.cos(yaw)), P = pool(at[0] + f.x * .9, at[1] + f.z * .9, 5, 0xff4a1c, .2); P.k = 0;
    const H1 = halo(at[0] + f.x * .55, 1.42, at[1] + f.z * .55, 0xff4a20, 1.5, 0);
    const o = S.shrines[id] = { id, low: id === 'road' ? .3 : 0, g, light, cup, hearts, pool: P, halo: H1, f, at: V(at[0], 0, at[1]), k: 0, want: 0, seen: 0 };
    Z.interactables.push({ id: 'santella-' + id, type: 'story', object: g, point: V(at[0] + f.x * .7, 1.2, at[1] + f.z * .7), radius: 2.6, get prompt() { return o.want ? '[ E ] THE SANTELLA' : '[ E ] LIGHT THE LAMP'; }, run: () => look(o) });
    return o;
  }
  santella('road', SITES.road); santella('graves', SITES.graves);
  // the third goes in with the ditch, which is dug later: looking down on the white stake
  function atDitch(x, z) { if (S.shrines.ditch) return; SITES.ditch.at = [x, z]; santella('ditch', SITES.ditch); }

  const TEXT = {
    road: () => S.out && !S.told14
      ? (S.told14 = true, ['(The lamp is out. The glass is still warm. You count the tin hearts, because there is nothing else to do with your eyes.)', '(Fourteen. The last one is new. The tin is so clean you can see somebody in it, and it has no name yet.)'])
      : ['(A santella. The Madonna of the Seven Sorrows, and somebody has scraped her face off with a key, carefully, down to the plaster.)', S.out ? '(Fourteen tin hearts. The last one has no name.)' : '(Thirteen tin hearts, one for each of them. P.G.R., 1977: for a grace received. There is a nail for one more.)'],
    ditch: () => ['(She has bled from the nose. It is the iron in the wall, coming through with the damp. It is only the iron.)', S.out ? '(The lamp was out. You did not hear anybody walk down here.)' : '(She was put here to watch the water. The whitewash is fresh. Whoever looks after her has large hands, and left them on the wall.)'],
    graves: () => ['(No Madonna. The plaster is paler where she stood. In her place somebody has set a reel of tape, upright, with fresh flowers that are already dry.)', S.out ? '(The reel has turned since you were here. A quarter. No more than that.)' : '(They kneel to it. The stone in front is worn in two places, a knee and a knee.)']
  };
  // a votive picture is seen from the front, dead centre, and slowly
  function look(o) {
    const lines = TEXT[o.id](), relight = !o.want, c = o.at.clone(), f = o.f, tb = 1.8 + Math.max(3.4, G.readMs(lines[0]) / 1000), end = tb + 1.4 + Math.max(3.4, G.readMs(lines[1]) / 1000); let struck = false, a = false, b = false;
    G.block(true); G.clearLines?.();
    const done = () => { if (o.done) return; o.done = true; o.want = 1; o.seen++; G.shot(null); G.endStory(); G.block(false); G.calm?.(); G.flags().add('santella-' + o.id); if (S.out) S.relit.add(o.id);
      if (o.seen === 1) G.journal({ id: 'santella-' + o.id, title: { road: 'The santella on the road', ditch: 'The santella at the ditch', graves: 'The santella in the graveyard' }[o.id], description: { road: 'The Madonna on the road has no face. Somebody took it off with a key. Thirteen tin hearts, and a nail for one more.', ditch: 'The Madonna at the ditch has bled from the nose down the whole of her dress. It is the iron in the wall.', graves: 'There is no Madonna in the graveyard. There is a reel of tape where she was, and people have been kneeling to it.' }[o.id], kind: 'witness account', zone: 'road' });
      if (o.id === 'road' && S.told14 && !S.j14) { S.j14 = true; G.journal({ id: 'santella-fourteen', title: 'The fourteenth heart', description: 'There were thirteen hearts on the santella. After he went out for a smoke I counted fourteen. The new one has no name on it.', kind: 'witness account', zone: 'road' }); } };
    o.done = false;
    G.story({ type: 'v8', t: 0, i: 0, lines: [], quiet: true, skip: done, update: (s) => {
      const t = s.t, wide = t < tb, d = wide ? 7.8 - t / tb * .9 : 3.05 - (t - tb) / (end - tb) * .4;
      G.shot(wide ? { pos: V(c.x + f.x * d, 1.42, c.z + f.z * d), look: V(c.x, 1.56, c.z), fov: 34, hide: true } : { pos: V(c.x + f.x * d, 1.78, c.z + f.z * d), look: V(c.x, 1.78, c.z), fov: 34, hide: true });
      if (relight && t > .9 && !struck) { struck = true; G.audio()?.mechanicalNoise?.(.35, 2400, 1.2, .035, 0); o.want = 1; }
      if (t > 1.2 && !a) { a = true; G.line(lines[0]); } if (t > tb + .2 && !b) { b = true; G.line(lines[1]); }
      if (t > end) done(); } });
  }

  // ---- every frame -------------------------------------------------------------------------------------------
  const cam = V(0, 0, 0), order = [];
  function tick(dt, t, dread) {
    if (!S.out && G.flags().has('primo-gone')) { S.out = true; S.shrines.road.hearts[13].visible = true; for (const o of Object.values(S.shrines)) o.want = o.low = 0; }
    if (!Z.group.visible && !Ch?.group.visible) return;
    fogU.uT.value = t; const want = .8 + dread * .45 + (S.out ? .25 : 0) - (Z.group.visible ? 0 : .45); fogU.uAmt.value += (want - fogU.uAmt.value) * Math.min(1, dt * .3);
    const F = G.scene.fog?.color, bg = G.scene.background; if (F) fogU.uCol.value.copy(bg?.isColor ? bg : F).multiplyScalar(Z.group.visible ? 1.3 : 1.35);
    { G.camera.getWorldPosition(cam); const d = Math.hypot(cam.x, cam.z + 35), k = Math.max(0, Math.min(1, (d - 30) / 16)); S.shape.material.opacity = k * .8; S.shape.visible = k > .01; if (F) S.shape.material.color.copy(bg?.isColor ? bg : F).multiplyScalar(.5); }
    { const on = Z.interactables.some(i => i.id === 'clipping') ? 1 : 0; post.k += (on - post.k) * Math.min(1, dt * 1.5); const b = post.k * (.85 + Math.sin(t * 1.4) * .15); post.halo.material.opacity = b * .3; post.pool.k = b; post.light.intensity = b * 1.7; }
    for (const o of Object.values(S.shrines)) { const to = Math.max(o.want, o.low * (.55 + .45 * Math.sin(t * 2.3) * Math.sin(t * .9)));   /* the road's lamp is guttering when he comes: a red point on the verge */ o.k += (to - o.k) * Math.min(1, dt * 1.6); const fl = o.k * (.86 + Math.sin(t * 7.3 + o.at.x) * .07 + Math.sin(t * 17.1) * .05); o.light.intensity = Math.max(.001, fl * 3.6); o.cup.emissiveIntensity = fl * 2.4; o.halo.material.opacity = fl * .34; o.pool.k = fl; }
    if (!Z.group.visible) { for (const c of fogU.uC.value) c.setRGB(0, 0, 0); return; }
    // the nine pools of light nearest the eye
    G.camera.getWorldPosition(cam); order.length = 0; for (const l of lamps) { l.d = (l.x - cam.x) ** 2 + (l.z - cam.z) ** 2; order.push(l); } order.sort((p, q) => p.d - q.d);
    const far = order[NL]?.d || 1e9;   // the one that is about to be dropped has already faded
    for (let i = 0; i < NL; i++) { const l = order[i]; if (l) { fogU.uL.value[i].set(l.x, l.z, l.reach, 0); fogU.uC.value[i].copy(l.c).multiplyScalar(l.k * Math.min(1, Math.max(0, (1 - l.d / far) * 3))); } else fogU.uC.value[i].setRGB(0, 0, 0); }
  }
  return { nave, fresco, tick, atDitch, S, root, _look: (id) => look(S.shrines[id]) };
}
