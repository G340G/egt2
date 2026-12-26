// =============================================================================
// EPISTASSI — THE SEVEN DEATHS (v70)
// Each killing plays whole, in the room where it happens, with Tobia standing there. The rules of the picture:
// the camera is on a stand (it can creep in, it never shakes), one lamp, the thing itself in the middle of the
// frame; it does not cut away when it gets bad, it stays a little longer than is comfortable. At the worst of it
// the picture turns to engraving, black ink on white paper, and comes back (see engrave() in game.js).
// Nothing here is supernatural: a cleaver, a wall, a burin, a gas heater, a coil of wire, a canal, a folded cloth.
//   play(id, then)   the scene; `then` runs when it is over (or skipped)
//   rest(id)         what is left there afterwards, whether anybody watched or not
// =============================================================================
export function createDeaths(G) {
  const THREE = G.THREE, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const ease = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x), lerp = (a, b, k) => a + (b - a) * k, rnd = (a, b) => a + Math.random() * (b - a);
  const M = {}, mt = (k, f) => M[k] || (M[k] = f());
  const wet = () => mt('wet', () => new THREE.MeshPhysicalMaterial({ color: 0x520404, emissive: 0x380000, roughness: .16, metalness: 0, clearcoat: .8, clearcoatRoughness: .2 }));
  // fire, drawn once: three sheets of tongues that lean and tear, white at the root and red where they end
  const fireTex = [0, 1, 2].map(k => { let tex = null; return () => tex ||= (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'), R = mulberry(41 + k * 17); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 46; i++) { const u = (i + R()) / 46, mid = 1 - Math.abs(u - .5) * 2, x = 34 + u * 188, h = (50 + R() * 150) * (.35 + .65 * mid), w = 7 + R() * 15 * (.5 + mid * .6), lean = (R() - .5) * 46, y = 250; const gr = g.createLinearGradient(0, y, 0, y - h); gr.addColorStop(0, 'rgba(255,226,170,0)'); gr.addColorStop(.1, 'rgba(255,214,140,.30)'); gr.addColorStop(.45, 'rgba(255,128,36,.24)'); gr.addColorStop(1, 'rgba(150,20,4,0)'); g.fillStyle = gr; g.filter = 'blur(' + (1 + R() * 2.4) + 'px)'; g.beginPath(); g.moveTo(x - w, y); g.bezierCurveTo(x - w * 1.5, y - h * .4, x + lean * .4 - w * .3, y - h * .6, x + lean, y - h); g.bezierCurveTo(x + lean * .5 + w * .5, y - h * .55, x + w * 1.6, y - h * .35, x + w, y); g.fill(); }
    const o = new THREE.CanvasTexture(cv); o.colorSpace = THREE.SRGBColorSpace; return o; })(); });
  const mulberry = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const cloth = () => mt('cloth', () => { const m = new THREE.MeshStandardMaterial({ color: 0xbdb5a3, roughness: .95, side: THREE.DoubleSide }); return m; });
  const pool = () => mt('pool', () => new THREE.MeshPhysicalMaterial({ map: G.paintPool(1), color: 0x8a4a48, emissive: 0x140000, transparent: true, depthWrite: false, roughness: .14, clearcoat: .7, polygonOffset: true, polygonOffsetFactor: -4 }));
  const zg = (n) => G.zones()[n].group, A = () => G.audio();
  // burnt: everything on him goes matt and black, cloth and skin alike
  function burn(n) { n.rig?.root.traverse(o => { if (!o.isMesh || Array.isArray(o.material) || o.userData.live) return; const m = o.material.clone(); m.color?.multiplyScalar(.16); m.emissive?.setHex(0); if ('roughness' in m) m.roughness = 1; if ('metalness' in m) m.metalness = 0; if ('clearcoat' in m) m.clearcoat = 0; if ('sheen' in m) m.sheen = 0; m.envMapIntensity = 0; o.userData.live = o.material; o.material = m; }); }
  // which of somebody's arms is nearer to a place, and that hand brought to it
  const nearArm = (P, T) => { const v = [0, 1].map(i => P.arms[i] ? P.arms[i].sh.getWorldPosition(V(0, 0, 0)).distanceTo(T) : 9); return v[0] <= v[1] ? 0 : 1; };
  const wieldArm = (P, n) => { let i = 0; P.arms.forEach((A, k) => A.sh.traverse(o => { if (o === n.wielding) i = k; })); return i; };
  const DOWN = V(0, -1, 0), SEAT = V(0, -.4, .3);
  const headOf = (n) => { const v = V(0, 0, 0); (n.rig?.head || n.object).getWorldPosition(v); return v; };
  const CX = 1.25, MX = -3.5;   // the bay in the cellar; the place at the long table
  const st = { on: null, left: {}, tap: 0, tapN: 0 };

  // ---- the hands of the scene -----------------------------------------------------------------
  function kit(zone) {
    const g = new THREE.Group(); g.userData.noBatch = true; g.name = 'death'; zg(zone).add(g);
    const c = { g, zone, cast: [], drops: [], runs: [], fl: [] };
    c.add = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    c.lamp = (col, k, from, to, { ang = .5, dist = 16, pen = .6, shadow = true } = {}) => { const l = new THREE.SpotLight(col, k, dist, ang, pen, 1.35); l.position.copy(from); l.target.position.copy(to); if (shadow && G.shadows()) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -.0006; l.shadow.normalBias = .02; } g.add(l, l.target); return l; };
    c.glow = (col, k, at, dist = 6) => { const l = new THREE.PointLight(col, k, dist, 1.6); l.position.copy(at); g.add(l); return l; };
    // a living member brought here for the scene (and sent home after it)
    c.bring = (name, x, z, yaw) => { const n = G.cultist(name); if (!n || n.fate !== 'present') return null; G.send(name.toLowerCase(), zone, x, z, yaw); G.stand(n); n.object.position.set(x, 0, z); n.object.rotation.set(0, yaw, 0); n.posed = true; n.walking = false; n.object.visible = true; c.cast.push(n); return n; };
    // blood that comes down a face of stone: narrow, uneven, each at its own speed, with a bead at the end
    c.run = (x0, x1, y, z, len, n, t0, rotY = 0) => { for (let i = 0; i < n; i++) { const w = rnd(.008, .032), x = lerp(x0, x1, (i + rnd(.1, .9)) / n), L = len * rnd(.35, 1), geo = new THREE.PlaneGeometry(w, 1, 1, 6); geo.translate(0, -.5, 0); { const p = geo.attributes.position; for (let q = 0; q < p.count; q++) p.setX(q, p.getX(q) * (.82 + .16 * Math.sin(p.getY(q) * 5 + i) + .3 * Math.max(0, p.getY(q) + .16) / .16)); }
        const o = c.add(geo, wet(), x, y, z + i * .0003); o.rotation.y = rotY; o.castShadow = false; o.scale.y = .001; const bead = c.add(new THREE.SphereGeometry(w * .62, 7, 6), wet(), x, y, z + .002); bead.castShadow = false; bead.scale.z = .5; bead.visible = false; c.runs.push({ o, bead, L, t0: t0 + rnd(0, 2.2), sp: rnd(.12, .5), y }); } };
    c.pool = (x, y, z, r, t0, dur) => { const o = c.add(new THREE.CircleGeometry(1, 26), pool(), x, y, z); o.rotation.x = -Math.PI / 2; o.rotation.z = rnd(0, 6); o.castShadow = false; o.scale.setScalar(.001); c.runs.push({ pool: o, r, t0, dur }); return o; };
    c.spurt = (at, dir, n, k = 1) => { const geo = mt('dg', () => new THREE.SphereGeometry(.0085, 6, 5)); for (let i = 0; i < n; i++) { const o = c.add(geo, wet(), at.x, at.y, at.z); o.castShadow = false; c.drops.push({ o, v: V(dir.x * k + rnd(-.7, .7), dir.y * k + rnd(-.3, .9), dir.z * k + rnd(-.7, .7)), life: 0 }); } };
    c.flame = (x, y, z, s) => { const m = new THREE.SpriteMaterial({ map: fireTex[c.fl.length % 3](), color: [0xffb070, 0xffd8a0, 0xff8a58][c.fl.length % 3], blending: THREE.AdditiveBlending, transparent: true, opacity: .9, depthWrite: false }), o = new THREE.Sprite(m); o.position.set(x, y, z); o.scale.setScalar(s); g.add(o); c.fl.push({ o, y, s, ph: rnd(0, 9) }); return o; };
    c.tick = (t, dt) => {
      for (const r of c.runs) { const u = t - r.t0; if (u <= 0) continue; if (r.pool) { r.pool.scale.setScalar(Math.max(.001, r.r * Math.pow(Math.min(1, u / r.dur), .45))); continue; } const k = r.L * (1 - Math.exp(-u * r.sp)); r.o.scale.y = Math.max(.001, k); r.bead.visible = true; r.bead.position.y = r.y - k; }
      for (const d of c.drops) { d.life += dt; d.v.y -= 9.8 * dt; d.o.position.addScaledVector(d.v, dt); d.o.scale.set(1, 1, 1 + Math.min(4, d.v.length())); d.o.lookAt(d.o.position.x + d.v.x, d.o.position.y + d.v.y, d.o.position.z + d.v.z); if (d.o.position.y < .02 || d.life > 2) { d.dead = true; g.remove(d.o); } } c.drops = c.drops.filter(d => !d.dead);
      for (const f of c.fl) { const q = Math.sin(t * 9 + f.ph) * .5 + Math.sin(t * 15.7 + f.ph * 2) * .5; const fh = f.s * (1.15 + .2 * q); f.o.position.y = f.y * .3 + fh * .47; f.o.scale.set(f.s * (.86 - .08 * q) * (f.ph > 4.5 ? -1 : 1), fh, 1); }
    };
    return c;
  }
  // a sheet over somebody lying down: high at the chest and the feet, flat between
  function sheet(len = 2.05, w = .98) {
    const geo = new THREE.PlaneGeometry(len, w, 46, 22); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) / len * 2, z = p.getZ(i) / w * 2, prof = .17 * Math.exp(-(((x + .72) / .13) ** 2)) + .2 * Math.exp(-(((x + .3) / .3) ** 2)) + .11 * Math.exp(-(((x - .3) / .4) ** 2)) + .2 * Math.exp(-(((x - .86) / .08) ** 2)); p.setY(i, prof * Math.exp(-((z / .62) ** 2)) + .008 * Math.sin(x * 23 + z * 9) * (1 - Math.abs(z)) + (Math.abs(z) > .82 ? -(Math.abs(z) - .82) * .5 : 0)); }
    geo.computeVertexNormals(); const o = new THREE.Mesh(geo, cloth()); o.castShadow = o.receiveShadow = true; return o;
  }
  // skin, close enough to be a landscape, with what is being cut into it
  function skinPage() {
    const cv = document.createElement('canvas'); cv.width = 1400; cv.height = 560; const x = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const base = document.createElement('canvas'); base.width = 1400; base.height = 560; { const b = base.getContext('2d'); b.fillStyle = '#b58a70'; b.fillRect(0, 0, 1400, 560); for (let i = 0; i < 90; i++) { const X = rnd(0, 1400), Y = rnd(0, 560), R = rnd(40, 180), q = b.createRadialGradient(X, Y, 0, X, Y, R); const col = ['150,82,70', '196,160,134', '120,104,110'][i % 3]; q.addColorStop(0, `rgba(${col},.14)`); q.addColorStop(1, `rgba(${col},0)`); b.fillStyle = q; b.fillRect(X - R, Y - R, 2 * R, 2 * R); } for (let i = 0; i < 9000; i++) { b.fillStyle = Math.random() < .5 ? 'rgba(80,44,34,.12)' : 'rgba(240,214,192,.1)'; b.fillRect(rnd(0, 1400), rnd(0, 560), 1.6, 1.6); } b.strokeStyle = 'rgba(60,34,26,.22)'; b.lineWidth = 1; for (let i = 0; i < 80; i++) { const X = rnd(0, 1400), Y = rnd(0, 560); b.beginPath(); b.moveTo(X, Y); b.quadraticCurveTo(X + 12, Y + rnd(-9, 9), X + rnd(18, 40), Y + rnd(-14, 14)); b.stroke(); } }
    const text = ['a summer kitchen', 'my mother’s hands, flour', 'the sun on the tiles', 'a dog, asleep, and'], n = text.join('').length, drips = [];
    x.font = 'italic 82px Georgia, serif'; const W = text.map(s => x.measureText(s).width); let last = -1, tip = [120, 130];
    function paint(k) {
      const upto = Math.floor(n * Math.min(1, k)); if (upto === last && Math.random() > .25) return tip; x.drawImage(base, 0, 0); let c = upto;
      text.forEach((line, i) => { const s = line.slice(0, Math.max(0, c)); c -= line.length; if (!s) return; const y = 130 + i * 122; x.font = 'italic 82px Georgia, serif'; x.save(); x.shadowColor = 'rgba(150,20,14,.85)'; x.shadowBlur = 22; x.fillStyle = '#6d0f0b'; x.fillText(s, 110, y); x.restore(); x.strokeStyle = 'rgba(232,180,160,.55)'; x.lineWidth = 1.4; x.strokeText(s, 108.6, y - 1.6); x.fillStyle = '#2a0404'; x.font = 'italic 80px Georgia, serif'; x.fillText(s, 111, y + .6); if (s.length < line.length || i === text.length - 1) tip = [110 + x.measureText(s).width, y]; });
      if (upto !== last) { last = upto; if (Math.random() < .8) drips.push({ x: tip[0] - rnd(0, 200), y: tip[1] - rnd(0, 20), l: 0, m: rnd(30, 260), w: rnd(2.5, 7) }); }
      for (const d of drips) { d.l += (d.m - d.l) * .03; x.strokeStyle = '#6a0b08'; x.lineWidth = d.w; x.lineCap = 'round'; x.beginPath(); x.moveTo(d.x, d.y); x.quadraticCurveTo(d.x + 5, d.y + d.l * .5, d.x + 2, d.y + d.l); x.stroke(); x.fillStyle = '#7d120d'; x.beginPath(); x.arc(d.x + 2, d.y + d.l, d.w * .9, 0, 7); x.fill(); x.fillStyle = 'rgba(255,220,210,.6)'; x.beginPath(); x.arc(d.x + .8, d.y + d.l - 1.5, d.w * .22, 0, 7); x.fill(); }
      tex.needsUpdate = true; return tip;
    }
    const geo = new THREE.CylinderGeometry(.21, .21, .5, 40, 1, true, -1.0, 2.0); geo.rotateZ(Math.PI / 2); const u = geo.attributes.uv, p = geo.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / .5 + .5, .5 + Math.atan2(p.getY(i), Math.abs(p.getZ(i))) / 2);
    return { mesh: new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map: tex, roughness: .5, clearcoat: .25, clearcoatRoughness: .5, side: THREE.DoubleSide })), paint };
  }

  // ---- the scenes -----------------------------------------------------------------------------
  // shots: [at, eye, look, fov, { eye2, look2, fov2 (where it creeps to), tobia (he is in the frame) }]
  const SC = {
    // Franco lies down on the altar like a side of beef and tells them where to cut
    franco() {
      const c = kit('church'), f = G.cultist('Franco'), k = c.bring('Dario', 1.75, -11.4, -1.9) || c.bring('Walter', 1.75, -11.4, -1.9), R = G.remo();
      const H = new THREE.Group(); H.position.set(0, 0, -12); H.rotation.y = Math.PI / 2; c.g.add(H); G.lay(f, H, .95); f.rig.eyesShut = 0; f.forceEmo = { joy: .15, sad: .2 };
      const seats = ['Ines', 'Walter', 'Marta', 'Anna', 'Ottavio', 'Pino'].filter(n => n !== (k && k.name)), sit = []; [-.78, .78, -1.56, 1.56].forEach((x) => { while (seats.length) { const n = c.bring(seats.shift(), x, -8.4, Math.PI); if (n) { G.seat(n, x, -8.4, Math.PI); n.posed = true; sit.push(n); break; } } });
      const r0 = R?.object ? { p: R.object.position.clone(), y: R.object.rotation.y } : null; if (r0) { R.posed = true; R.object.position.set(-.1, 0, -13.2); R.object.rotation.y = 0; }
      if (k) { G.wield(k, 'cleaver'); G.pose(k, 'knifeHold', 'knifeHold', 1); k.forceEmo = { sad: .2, contempt: .1 }; }
      const lamp = c.lamp(0xffdcae, 95, V(.4, 4.5, -8.8), V(0, 1.0, -12), { ang: .5 }); c.glow(0xffb468, 9, V(0, 2.1, -12.9), 6);
      const drape = c.add(new THREE.BoxGeometry(1.9, .012, 1.22), cloth(), -.1, 1.075, -11.96); const front = c.add(new THREE.PlaneGeometry(1.9, .5, 14, 1), cloth(), -.1, .83, -11.34); { const p = front.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 17) * .012); front.geometry.computeVertexNormals(); }
      const neck = V(-.52, 1.22, -11.93), cut = c.add(new THREE.SphereGeometry(.05, 12, 8), wet(), -.55, 1.25, -11.86); cut.scale.set(.32, .8, 1.35); cut.visible = false;
      const soak = c.add(new THREE.CircleGeometry(1, 26), pool(), -.45, 1.084, -11.75); soak.rotation.x = -Math.PI / 2; soak.scale.setScalar(.001); soak.castShadow = false;
      c.run(-1.0, .15, 1.075, -11.32, 1.0, 22, 18.4); c.pool(-.4, .03, -11.0, .85, 22, 14);
      let kt = 0; f.bodyPose = (P) => { if (kt > 18 && kt < 24) P.legs.forEach((l, i) => { const w = Math.abs(Math.sin(kt * (7 + i * 2.3))) * (1 - (kt - 18) / 6); l.th.rotation.x = -.34 * w; l.kn.rotation.x = .6 * w; }); }; const kick = (t) => { kt = t; };
      return { c, at: V(-.9, 0, -3.2), face: V(0, 1.2, -12), dur: 40, engrave: [[18.05, 24.6, 1, 1.05]],
        shots: [[0, V(-1.75, 1.72, -1.4), V(.1, 1.35, -12), 40, { eye2: V(-1.6, 1.7, -2.0), tobia: true }], [5.2, V(0, 1.45, -7.35), V(0, 1.42, -12), 48, { eye2: V(0, 1.45, -8.0) }], [11, V(-.62, 2.12, -11.5), V(-.6, 1.2, -11.98), 34, { eye2: V(-.62, 1.98, -11.56) }], [15.4, V(-.1, 1.42, -9.2), V(-.1, 1.4, -12.2), 46, { eye2: V(-.2, 1.4, -9.7) }], [24.6, V(-.42, .74, -10.3), V(-.42, .72, -11.4), 44, { eye2: V(-.42, .66, -10.45) }], [30.6, V(0, 1.62, -12.95), V(0, 1.14, -8.4), 50, { eye2: V(0, 1.6, -12.75) }], [36, V(-1.2, 1.7, -2.1), V(0, 1.3, -12), 34, { tobia: true }]],
        lines: [[1.2, 'DON REMO: Hoc est enim corpus meum.'], [6.2, 'FRANCO: Twenty years I did this to them. They never once lay still.'], [11.4, 'FRANCO: Not there. A finger lower. Between the two bones, and then you lean.'], [25.6, '(It runs along the edge of the cloth, and finds the corner, and goes down.)'], [31, '(A telephone buzzes in somebody’s coat. They let it finish.)'], [36.6, 'TOBIA: He folded his glasses first. He put them where nobody would step on them.']],
        update(t, dt) {
          if (R?.object) G.raise(R, t < 5 ? 0 : t < 15 ? ease((t - 5) / 2) * .8 : .8 - .8 * ease((t - 15) / 1.5));
          if (k) { const p = k.object.position; if (t > 13.4 && t < 30.4) { p.set(-.5, 0, -12.82); k.object.rotation.y = -.04; if (R?.object) R.object.position.x = .62; } if (t > 30.4) { p.set(1.95, 0, -12.7); k.object.rotation.y = -.5; if (R?.object) R.object.position.x = t > 35.8 ? -.1 : 1.3; }
            if (t > 16.2 && t < 18) G.pose(k, 'knifeHold', 'wrenchHigh', (t - 16.2) / 1.3 > 1 ? 1 : (t - 16.2) / 1.3); else if (t >= 18 && t < 20.4) G.pose(k, 'wrenchHigh', 'chop', Math.min(1, (t - 18) / .13)); else if (t >= 20.4 && t < 21.5) G.pose(k, 'chop', 'wrenchHigh', Math.min(1, (t - 20.4) / .8)); else if (t >= 21.5 && t < 27) G.pose(k, 'wrenchHigh', 'chop', Math.min(1, (t - 21.5) / .13)); else if (t >= 27) G.pose(k, 'chop', 'knifeHold', Math.min(1, (t - 27) / 1.2)); }
          this.hit(t, 18.1, () => { A()?.killingAudio?.(); G.impact('flesh'); cut.visible = true; c.spurt(neck, V(.2, 2.2, 1.6), 46, 1); f.forceEmo = { fear: .6, surprise: .6 }; });
          this.hit(t, 21.6, () => { G.impact('flesh'); G.impact('wood'); cut.scale.set(.6, 1.2, 1.7); c.spurt(neck, V(-.3, 1.6, 1.3), 34, 1); f.rig.eyesShut = .35; });
          for (let i = 0; i < 5; i++) this.hit(t, 19 + i * .52, () => c.spurt(neck, V(.1, 1.7 - i * .3, 1.2 - i * .2), 12 - i * 2, 1));
          if (t > 18.1) soak.scale.setScalar(.55 * Math.pow(Math.min(1, (t - 18.1) / 9), .5)); kick(t);
          this.hit(t, 31, () => A()?.phoneBuzz?.()); if (t > 37.6) sit.forEach(n => { n.lookAt = V(-.9, 1.6, -3.2); });
          lamp.intensity = 95 + (t > 24 ? 0 : Math.sin(t * 6) * 2);
        }, sound() { A()?.organ?.([138.6, 164.8, 207.6, 277.2], 16); },
        end() { if (r0) { G.raise(R, 0); R.object.position.copy(r0.p); R.object.rotation.y = r0.y; R.posed = false; } } };
    },
    // Ines builds a wall. Anna is on the inside of it, and is pleased
    anna() {
      const c = kit('cellar'), n = G.cultist('Anna'), I = c.bring('Ines', CX + .68, -5.98, Math.PI + .55);
      G.stand(n); c.g.add(n.object); G.seat(n, CX, -7.42, 0); n.posed = true; n.object.visible = true; n.forceEmo = { joy: .35, sad: .2 }; c.add(new THREE.BoxGeometry(.44, .42, .36), mt('st', () => new THREE.MeshStandardMaterial({ color: 0x4a3524, roughness: .9 })), CX, .21, -7.48);
      const W = alcove(c.g, false), bowl = c.add(new THREE.SphereGeometry(.085, 18, 10, 0, 6.3, 1.5, 1.6), cloth(), CX, 0, -6.4); bowl.visible = false; const hb = c.add(new THREE.BoxGeometry(.222, .13, .12), mt('hbr', () => new THREE.MeshStandardMaterial({ map: G.tex.stone, color: 0xa58474, roughness: .95 })), CX, 0, -6.4); hb.visible = false;
      const lamp = c.lamp(0xffe2c0, 64, V(CX - 1.0, 2.5, -4.5), V(CX, 1.0, -7), { ang: .55, dist: 11 }), inside = c.glow(0xffc088, 1.8, V(CX, 1.75, -7.2), 2.2), seen = c.glow(0xffd8ac, 0, V(CX - .3, 1.5, -6.5), 1.6);
      const face = V(CX, 1.17, -7.3), rows = (t) => t < 5 ? 5 : t < 10.5 ? 5 + (t - 5) * .35 : t < 16.5 ? 8 + (t - 10.5) * .3 : t < 24 ? 11 : 11 + Math.min(1, (t - 24) / 10); let last = 0;
      return { c, at: V(-1.75, 0, -3.7), face: V(CX, 1.1, -7), dur: 47, engrave: [[24.4, 35.4, .85]],
        shots: [[0, V(-2.75, 1.76, -2.95), V(.95, 1.05, -7), 44, { eye2: V(-2.6, 1.74, -3.1), tobia: true }], [5, V(CX, 1.35, -4.15), V(CX, 1.0, -7), 50], [10.5, V(CX, 1.35, -4.15), V(CX, 1.0, -7), 50], [16.5, V(CX, 1.3, -5.75), V(CX, 1.2, -7.3), 34, { eye2: V(CX, 1.27, -6.0) }], [24, V(CX - .03, 1.05, -7.52), V(CX, 1.25, -6.74), 46, { eye2: V(CX - .02, 1.08, -7.4) }], [36, V(CX, 1.35, -4.15), V(CX, 1.0, -7), 50, { eye2: V(CX, 1.35, -3.7) }]],
        lines: [[1.4, 'ANNA: Is it warm, on your side?'], [5.8, 'INES: It is warm, Anna. Sit up straight.'], [11.2, 'ANNA: You always lay a table so well.'], [17.2, 'ANNA: Four winters I have been waiting to be asked for something.'], [20.8, '(Ines hands her a bowl through the gap. Anna says thank you.)'], [27, 'ANNA: I can still see your hands.'], [31.5, 'ANNA: I can still see a bit.'], [38, 'INES: There. (She wets a finger and goes over the last joint.) Now it is a wall.'], [42.4, '(From inside, a spoon, going round a bowl.)']],
        update(t) {
          const r = rows(t), nn = Math.floor(r * 5); W.set(t > 36 ? 99 : nn); if (nn !== last) { last = nn; if (t < 36) { A()?.mechanicalNoise(.16, 900, 2.4, .09, 0); setTimeout(() => A()?.mechanicalNoise(.05, 240, 2, .16, 0), 190); } }
          if (I) { const q = (t * .62) % 1; if (t < 36) G.pose(I, q < .5 ? 'layLow' : 'layHigh', q < .5 ? 'layHigh' : 'layLow', (q % .5) * 2); else G.pose(I, 'layHigh', 'cupOffer', Math.min(1, (t - 36) / 2)); const mid = t >= 24 && t < 36; I.object.position.set(CX + (mid ? .02 : .68), mid ? -.07 : 0, mid ? -6.1 : -5.98); I.object.rotation.y = Math.PI + (mid ? 0 : .55); I.lookAt = mid ? V(CX, 1.0, -7.4) : null; seen.intensity = mid ? 2.6 * Math.max(.1, 1 - (t - 24) / 14) : 0; if (t > 40.5) { const u = ease((t - 40.5) / 4); I.object.position.set(CX + lerp(.68, 1.5, u), 0, lerp(-5.98, -4.3, u)); I.object.rotation.y = lerp(Math.PI + .55, Math.PI * 2 + .5, u); } }
          // the bowl goes through the gap from her hand into Anna's
          const pass = t > 18.6 && t < 24; bowl.visible = pass; if (pass) { const u = ease((t - 18.6) / 3); bowl.position.set(CX, 1.19 - .16 * ease((t - 22.4) / 1.4), lerp(-6.2, -7.12, u)); }
          const inside2 = t >= 24 && t < 36, push = ease((t - 30) / 5.6), side = 1 - ease((t - 26.5) / 3.6), BR = V(CX + .235 * side, 1.247, lerp(-6.47, -6.67, push)); hb.visible = inside2 || (t < 16.4 && (t * .62) % 1 < .5);
          if (I) I.bodyPose = (P) => {
            if (inside2) { P.spine.rotation.x += .16; P.head.rotation.x += .1; [0, 1].forEach(i => { const s = P.arms[i].sh.getWorldPosition(V(0, 0, 0)).x > CX ? 1 : -1; const sill = s < 0 ? 1 - ease((t - 30.2) / 1.2) : 0, T = BR.clone().add(V(s * .1 - .02, -.05, .1)).lerp(V(CX - .035, 1.235, -6.6), sill); G.reach(P, i, T, V(s * .6, -1, .2)); }); hb.position.copy(BR); hb.rotation.set(0, 0, 0); }
            else if (pass && bowl.position.z > -6.86) { const T = bowl.position.clone().add(V(.085, .01, .1)); G.reach(P, nearArm(P, T), T, DOWN); }
            else if (hb.visible) { P.root.updateMatrixWorld(true); const h = [0, 1].map(i => P.arms[i].wr.getWorldPosition(V(0, 0, 0))).sort((a, b) => b.y - a.y)[0]; hb.position.copy(h).add(V(-.02, -.06, -.07)); hb.rotation.y = I.object.rotation.y; }
          };
          n.bodyPose = pass && t > 20.6 ? (P) => { const k = ease((t - 20.6) / .9); [0, 1].forEach(i => { const s = P.arms[i].sh.getWorldPosition(V(0, 0, 0)).x > CX ? 1 : -1; G.reach(P, i, bowl.position.clone().add(V(s * .09, -.03, -.06)), V(s * .6, -1, -.2), k); }); } : null;
          n.object.visible = !(t >= 24 && t < 36); n.lookAt = t > 16 ? V(CX, 1.4, -6) : I ? headOf(I) : face; inside.intensity = t < 24 ? 1.8 : 8 * Math.max(.12, 1 - (t - 24) / 10.5); lamp.intensity = t > 24 && t < 36 ? 40 : 64;
          for (const s of [42.4, 43.3, 44.3, 45.6]) this.hit(t, s, () => A()?.mechanicalNoise(.22, 2600, 9, .028, 0));
        }, end() { n.object.visible = false; W.dispose(); } };
    },
    // the engraver is engraved
    marta() {
      const c = kit('cellar'), n = G.cultist('Marta'), L = c.bring('Livia', MX - .62, -1.72, .3);
      const H = new THREE.Group(); H.position.set(MX, 0, -1); H.rotation.y = Math.PI / 2; c.g.add(H); G.lay(n, H, .757 - .12); n.forceEmo = { joy: .3 }; n.rig.eyesShut = 0;
      if (L) { G.wield(L, 'burin'); L.forceEmo = { contempt: .1 }; }
      const lamp = c.lamp(0xffe2bc, 74, V(MX + .1, 2.9, -.35), V(MX - .3, .85, -1), { ang: .5, dist: 8 }), page = skinPage(); page.mesh.position.set(0, 2.55, 3.4); page.mesh.visible = false; c.g.add(page.mesh);
      const pl = c.lamp(0xfff0e0, 0, V(-.75, 3.3, 4.3), V(0, 2.55, 3.55), { ang: .5, dist: 4, shadow: false });
      const tool = new THREE.Group(), steel = mt('steel', () => new THREE.MeshStandardMaterial({ color: 0xc9c8c0, metalness: .85, roughness: .28 })), hd = mt('hd', () => new THREE.MeshStandardMaterial({ color: 0x4a2c18, roughness: .55 })); tool.visible = false; c.g.add(tool);
      { const part = (g, m, y) => { const o = new THREE.Mesh(g, m); o.position.y = y; o.castShadow = true; tool.add(o); }; part(new THREE.CylinderGeometry(.0042, .0004, .012, 4), steel, .006); part(new THREE.CylinderGeometry(.0042, .0042, .075, 4), steel, .049); part(new THREE.CylinderGeometry(.0085, .0065, .02, 14), mt('brass', () => new THREE.MeshStandardMaterial({ color: 0x9a7a3c, metalness: .8, roughness: .4 })), .094); part(new THREE.CapsuleGeometry(.0135, .05, 5, 16), hd, .135); tool.quaternion.setFromUnitVectors(V(0, 1, 0), V(.66, .42, .62).normalize()); }
      c.run(MX - .7, MX + .5, .742, -.435, .62, 13, 17); c.pool(MX - .2, .02, -.1, .6, 20, 16);
      // the sleeve is rolled, and the page is her arm: it lies across her, and the point stands on it
      n.rig.root.updateWorldMatrix(true, true); const far = n.rig.arms.map((A, i) => [A.sh.getWorldPosition(V(0, 0, 0)).z, i]).sort((a, b) => a[0] - b[0])[0][1], WR = V(MX - .16, 1.03, -.86);
      const pg = new THREE.CylinderGeometry(.055, .046, .222, 26, 1, true); { const u = pg.attributes.uv; for (let i = 0; i < u.count; i++) { const a = u.getX(i), b = u.getY(i); u.setXY(i, 1 - b, (a * 2) % 1.0001); } } const FA = n.rig.arms[far]; FA.el.scale.set(.7, 1, .7); FA.wr.scale.set(1.36, 1, 1.36); const patch = new THREE.Mesh(pg, page.mesh.material); patch.position.y = -.158; patch.castShadow = true; n.rig.arms[far].el.add(patch);
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(.057, .013, 8, 22), mt('knit', () => new THREE.MeshStandardMaterial({ color: 0x4d4128, roughness: 1 }))); cuff.rotation.x = Math.PI / 2; cuff.position.y = -.044; n.rig.arms[far].el.add(cuff);
      n.bodyPose = (P) => G.reach(P, far, WR, V(-.3, .2, -1)); const nib = V(0, 0, 0);
      return { c, at: V(MX + 2.62, 0, 1.75), face: V(MX - .2, 1, -1), dur: 44, engrave: [[17.4, 23.2, .92], [33.8, 36, .8]],
        shots: [[0, V(MX + 2.7, 1.76, 3.5), V(MX + .1, 1.0, -1), 42, { eye2: V(MX + 2.6, 1.74, 3.35), tobia: true }], [5.5, V(MX - .5, 1.42, 1.0), V(MX - .42, 1.12, -1.2), 40, { eye2: V(MX - .5, 1.38, .72) }], [12, V(0, 2.56, 4.12), V(0, 2.555, 3.4), 27, { eye2: V(.02, 2.55, 4.02) }], [23.2, V(MX - .22, 1.6, -.2), V(MX - .5, .98, -1.02), 36, { eye2: V(MX - .28, 1.5, -.3) }], [31.6, V(0, 2.52, 4.0), V(.03, 2.51, 3.4), 21, { eye2: V(.04, 2.5, 3.92) }], [36, V(MX, 1.45, 2.7), V(MX, 1.05, -1), 42, { eye2: V(MX, 1.42, 2.3) }]],
        lines: [[1.2, 'LIVIA: From the beginning. Slowly. I want to get the light right.'], [6, 'MARTA: A summer kitchen. I am small. The table is higher than I am.'], [12.8, 'MARTA: My mother’s hands. Flour to the wrist.'], [17.4, 'MARTA: The sun on the tiles. You could smell them.'], [24, 'MARTA: There was a dog asleep, and… he was called…'], [28.6, 'LIVIA: What was he called?'], [32.6, '(Livia keeps the point where it is, and waits for the word.)'], [37, 'MARTA: Was it mine? The kitchen?'], [40, '(Livia wipes the burin on her sleeve. She finishes the sentence herself.)']],
        update(t, dt) {
          const macro = (t >= 12 && t < 23.2) || (t >= 31.6 && t < 36); page.mesh.visible = tool.visible = macro; pl.intensity = macro ? 15 : 0; lamp.intensity = macro ? 6 : 74 + Math.sin(t * 7) * 2;
          const k = t < 23.2 ? (t - 11) / 13.6 : .97 + Math.min(.03, (t - 31.6) / 150); if (t > 5.5 && !macro) page.paint(Math.max(.05, Math.min(1, k))); if (macro) { const p = page.paint(k), a = (.5 - p[1] / 560) * 2, r = .2105; tool.position.set((p[0] / 1400 - .5) * .5 + Math.sin(t * 21) * .001, 2.55 + Math.sin(a) * r + Math.cos(t * 17) * .001, 3.4 + Math.cos(a) * r); }
          if (L) { if (t > 3) G.pose(L, 'write', 'write2', .5 + .5 * Math.sin(t * 2.3)); else G.pose(L, 'knifeHold', 'write', Math.max(0, (t - 1.5) / 1.5)); if (t > 39.5) G.pose(L, 'write', 'knifeHold', Math.min(1, (t - 39.5) / 1.5)); patch.updateWorldMatrix(true, false); nib.set(0, .02 + .05 * Math.sin(t * .4), 0).applyMatrix4(patch.matrixWorld); L.bodyPose = (P) => { P.spine.rotation.x += .2; P.chest.rotation.x += .12; if (t > 3 && t < 39.5) { const i = L.wielding ? wieldArm(P, L) : 0, W = L.wielding, d = V(-.3 + .05 * Math.sin(t * 5.2), .82, -.48).normalize(), hp = nib.clone().addScaledVector(d, .15), T = hp.clone().addScaledVector(d, .06); for (let k = 0; k < 3; k++) { G.reach(P, i, T, V(-.2, -1, -.3)); if (!W) break; W.updateWorldMatrix(true, false); T.add(hp).sub(W.getWorldPosition(V(0, 0, 0))); }
            if (W) { W.parent.updateWorldMatrix(true, false); W.quaternion.copy(W.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), d.clone().negate()))); }
            const o = 1 - i; if (P.arms[o]) G.reach(P, o, WR.clone().add(V(.02, .05, -.05)), V(.3, -1, -.3)); } }; L.lookAt = headOf(n); }
          if (macro && Math.random() < dt * 5) A()?.mechanicalNoise(rnd(.05, .16), rnd(2600, 4200), 6, .035, 0);
          if (t > 24) n.forceEmo = { fear: .25 * Math.min(1, (t - 24) / 5), sad: .4 }; if (t > 39) n.rig.eyesShut = Math.min(.45, (t - 39) * .3);
        }, end() { patch.removeFromParent(); cuff.removeFromParent(); FA.el.scale.setScalar(1); FA.wr.scale.setScalar(1); } };
    },
    // the arithmetic works
    walter() {
      const c = kit('road'), n = G.cultist('Walter'); G.stand(n); c.g.add(n.object); n.object.visible = true; n.posed = true; n.object.position.set(11.4, 0, 6.6); n.object.rotation.y = Math.PI / 2;
      const note = c.add(new THREE.BoxGeometry(.13, .19, .015), cloth(), 0, 0, 0), S = G.shed() || [], inner = c.glow(0xffd9a0, 0, V(15.2, 1.6, 6.2), 9), key = c.lamp(0xc4d6e4, 170, V(4, 5, 14), V(13, 1, 6), { ang: .45, dist: 24 }), fire = c.glow(0xff7a2a, 0, V(17.5, 2.6, 6), 46);
      const door = c.add(new THREE.BoxGeometry(.06, 2.1, 1.15), mt('dk', () => new THREE.MeshStandardMaterial({ color: 0x0b0a09, roughness: 1 })), 15.96, 1.05, 6.4), slit = c.add(new THREE.BoxGeometry(.07, 1.9, .05), new THREE.MeshBasicMaterial({ color: 0x000000 }), 15.94, 1.05, 5.86);
      const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: G.softTex(), color: 0xffe0b0, blending: THREE.AdditiveBlending, transparent: true, opacity: 0, depthWrite: false })); flash.position.set(18, 3, 5.5); flash.scale.setScalar(34); c.g.add(flash);
      const char = mt('char', () => new THREE.MeshStandardMaterial({ color: 0x0f0c0a, roughness: .98 })), deb = Array.from({ length: 46 }, (_, i) => { const o = c.add(new THREE.BoxGeometry(rnd(.1, 1.1), rnd(.03, .09), rnd(.1, .5)), char, 18, 2, 5); o.visible = false; return { o, v: V(rnd(-9, 5), rnd(3, 13), rnd(-7, 7)), r: V(rnd(-6, 6), rnd(-6, 6), rnd(-6, 6)) }; });
      const smoke = Array.from({ length: 16 }, () => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: G.softTex(), color: 0x201d1b, transparent: true, opacity: 0, depthWrite: false })); o.position.set(rnd(15, 22), rnd(1, 4), rnd(1, 9)); o.userData.sp = rnd(.5, 1.3); c.g.add(o); return o; });
      let boom = false;
      return { c, at: V(5.4, 0, 9.4), face: V(15, 1.4, 6.2), dur: 50, engrave: [[13, 15.6, 1], [31.6, 36.4, .75]],
        shots: [[0, V(4.2, 1.75, 10.9), V(12.6, 1.35, 6.4), 40, { eye2: V(4.4, 1.72, 10.7), tobia: true }], [4.6, V(9.4, 1.5, 6.5), V(12, 1.45, 6.6), 40, { eye2: V(9.7, 1.5, 6.5) }], [9.4, V(4.6, 1.7, 7.2), V(16, 1.9, 6.0), 36], [21.5, V(6.6, 1.35, 6.4), V(16, 1.35, 6.2), 34, { eye2: V(6.3, 1.3, 6.4) }], [31.6, V(8.05, 1.0, 6.4), V(9.9, .98, 6.4), 38, { eye2: V(8.2, .95, 6.4) }], [41, V(4.2, 1.75, 10.9), V(11, .9, 6.4), 42, { tobia: true }]],
        lines: [[1, 'WALTER: Ninety grams a metre, four metres, and the delay is eleven seconds. Count it with me.'], [5.4, 'WALTER: If it is ten, I have carried a one.'], [9.8, '(He pulls the door to behind him, so as not to let the cold in.)'], [16.4, '(The sound gets there after the light.)'], [23, '(Something moves in the doorway that is not there any more.)'], [32.4, 'WALTER: Ten.'], [35.4, 'WALTER: Write down ten.'], [42, '(He sits very straight, with the notebook on his knees. It takes a long time for anybody to understand that he has stopped.)']],
        update(t, dt) {
          const p = n.object.position, inn = t > 7.6 && t < 21.5;
          if (t < 7.6) { note.visible = true; G.pose(n, 'write', 'write2', .5 + .5 * Math.sin(t * 1.4)); { const y0 = n.object.rotation.y; note.position.set(p.x + Math.sin(y0) * .36, 1.09, p.z + Math.cos(y0) * .36); } note.rotation.order = 'YXZ'; note.rotation.set(-.95, n.object.rotation.y, 0); if (t > 4.6) { n.lookAt = V(9.4, 1.5, 6.5); n.object.rotation.y = lerp(n.object.rotation.y, -Math.PI / 2, Math.min(1, dt * 3)); } }
          else if (t < 9.4) { n.lookAt = null; G.pose(n, null); note.visible = false; n.object.rotation.y = Math.PI / 2; p.x = 11.4 + (t - 7.6) * 1.4; }
          else if (t < 12) { p.x = Math.min(15.6, p.x + dt * 1.5); n.object.rotation.y = Math.PI / 2; if (p.x > 15.4) n.object.visible = false; }
          if (t > 11.2 && t < 13) { inner.intensity = 10; slit.material.color.setHex(0xffd090); } else { inner.intensity = 0; slit.material.color.setHex(0); }
          this.hit(t, 13, () => { boom = true; S.forEach(m => m.visible = false); door.visible = slit.visible = false; deb.forEach(d => d.o.visible = true); for (let i = 0; i < 15; i++) c.flame(rnd(15.5, 21), rnd(0, .5), rnd(1.5, 9), rnd(1.4, 3.6)); for (let i = 0; i < 5; i++) { const b = c.add(new THREE.BoxGeometry(.16, rnd(1, 3.4), .16), char, 16 + i * 1.9, 1, i % 2 ? .4 : 9.4); b.rotation.z = rnd(-.3, .3); } });
          this.hit(t, 14.1, () => { A()?.mechanicalNoise(3.4, 70, .5, .8, 0); A()?.mechanicalTone(58, 20, 3, 'sine', .5, 0); G.shake(1.1); A()?.setMuffle?.(true, .2); }); this.hit(t, 27, () => A()?.setMuffle?.(false, 5));
          if (boom) { const u = t - 13; flash.material.opacity = Math.max(0, 1 - u / 1.1); flash.scale.setScalar(20 + u * 26); fire.intensity = u < .5 ? 900 * (1 - u) : 130 + Math.sin(t * 11) * 18 + Math.sin(t * 23) * 9; for (const d of deb) if (d.o.position.y > .05 || d.v.y > 0) { d.v.y -= 9.8 * dt; d.o.position.addScaledVector(d.v, dt); d.o.rotation.x += d.r.x * dt; d.o.rotation.y += d.r.y * dt; if (d.o.position.y < .05) { d.o.position.y = .04; d.v.set(0, 0, 0); d.r.set(0, 0, 0); d.o.rotation.x = d.o.rotation.z = 0; } } smoke.forEach((o, i) => { o.position.y += o.userData.sp * dt; if (o.position.y > 11) o.position.y = 1; o.scale.setScalar(2.5 + o.position.y * .7); o.material.opacity = Math.min(1, u) * .5 * Math.max(0, 1 - o.position.y / 11); }); }
          // he walks out of it. Nobody helps, because nobody understands what they are looking at
          if (t > 22.5) { if (!this.out) { this.out = true; n.object.visible = true; p.set(16.6, 0, 6.4); burn(n); }
            n.object.rotation.y = -Math.PI / 2; if (t < 31.2) { const w = (t - 22.5) / 8.7; n.walking = true; p.x = lerp(16.6, 9.9, w); p.z = 6.4 + Math.sin(t * 2.1) * .07; } else { n.walking = false; if (!this.sat) { this.sat = true; G.sitGround(n); note.visible = true; } note.position.set(p.x - .34, .33, p.z); note.rotation.set(-1.2, -Math.PI / 2, 0); } }
          if (t > 37) { n.rig.eyesShut = 0; n.forceEmo = {}; }
        } };
    },
    // a car goes for a swim
    gabri() {
      const c = kit('road'), n = G.cultist('Gabri'), car = G.car(); c.g.add(car); car.position.set(-20.4, 0, 8); car.rotation.y = Math.PI / 2; G.stand(n); car.add(n.object); G.seat(n, -.42, .62, Math.PI); n.object.position.y = .17; n.object.scale.setScalar(.9); n.object.visible = true; n.posed = true; n.forceEmo = { joy: .3 };
      const I = c.bring('Ines', -20.1, 9.4, Math.PI + .1), th = I ? G.thermos(c.g, -20.35, 1.02, 8.95) : null; if (th) th.scale.setScalar(.42);
      const dome = new THREE.PointLight(0xffd6a0, 5, 3, 1.5); dome.position.set(0, 1.42, .1); car.add(dome); const dial = new THREE.PointLight(0xffc890, 0, 2.2, 1.4); dial.position.set(-.3, 1.0, -.12); car.add(dial); const hl = [-.58, .58].map(x => { const l = new THREE.SpotLight(0xfff0d0, 90, 26, .42, .6, 1.2); l.position.set(x, .72, -1.9); l.target.position.set(x * 1.3, -.4, -10); car.add(l, l.target); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: G.softTex(), color: 0xfff0d0, blending: THREE.AdditiveBlending, transparent: true, opacity: .7, depthWrite: false })); s.position.set(x, .72, -1.95); s.scale.setScalar(.7); car.add(s); return { l, s }; });
      const moon = c.lamp(0x9fb4c6, 85, V(-14, 6, 15), V(-22, .6, 8), { ang: .5, dist: 24 }), far = c.lamp(0xa8bccc, 0, V(-33, 5.5, 0), V(-25.5, .5, 8), { ang: .62, dist: 22, shadow: false });
      const under = new THREE.Mesh(new THREE.CircleGeometry(2.6, 30), new THREE.MeshBasicMaterial({ map: G.softTex(), color: 0xd8e0a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); under.rotation.x = -Math.PI / 2; under.position.set(-29.5, .02, 8); c.g.add(under);
      const rings = Array.from({ length: 5 }, (_, i) => { const o = new THREE.Mesh(new THREE.RingGeometry(.985, 1, 64), new THREE.MeshBasicMaterial({ color: 0xc8d2d6, transparent: true, opacity: 0, depthWrite: false })); o.rotation.x = -Math.PI / 2; o.position.set(-28.6, .025, 8); c.g.add(o); return { o, i }; });
      // the glass, the water, his face: seen from right outside his window
      const line = c.add(new THREE.PlaneGeometry(3, 1.4), new THREE.MeshStandardMaterial({ color: 0x18221f, transparent: true, opacity: .62, roughness: 1, metalness: 0, depthWrite: false })); line.visible = false; line.castShadow = false; const edge = new THREE.Mesh(new THREE.PlaneGeometry(3, .0045, 90, 1), new THREE.MeshBasicMaterial({ color: 0xdfe8e6, transparent: true, opacity: .85, depthWrite: false })); edge.position.set(0, .7, .004); line.add(edge); { const q = edge.geometry.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, q.getY(i) + Math.sin(q.getX(i) * 21) * .004 + Math.sin(q.getX(i) * 47) * .002); } const face = c.lamp(0xe8efec, 0, V(-25.9, .35, 10.7), V(-28.25, .72, 8.4), { ang: .3, dist: 9, shadow: false });
      const glass = []; car.traverse(o => { if (o.isMesh && !Array.isArray(o.material) && o.material.transparent) glass.push(o); });
      return { c, at: V(-14.6, 0, 11.4), face: V(-21, 1, 8), dur: 48, engrave: [[29.6, 34.6, .9]],
        shots: [[0, V(-13.2, 1.8, 12.4), V(-21, .95, 8), 40, { eye2: V(-13.5, 1.76, 12.15), tobia: true }], [5, V(-20.66, 1.1, 7.45), V(-20.0, 1.255, 8.6), 31, { eye2: V(-20.6, 1.1, 7.55) }], [14.4, V(-30.6, .62, 2.6), V(-21.6, .74, 8.3), 44, { eye2: V(-30.3, .46, 3.3), look2: V(-27.6, .42, 8.2) }], [27.4, V(-28.4, .72, 9.6), V(-28.27, .79, 8.4), 28, { eye2: V(-28.3, .42, 9.5), look2: V(-28.26, .32, 8.4), fov2: 30 }], [36, V(-13.2, 1.8, 12.4), V(-27.5, .4, 8), 38, { tobia: true }]],
        lines: [[1.2, 'INES: Drink it while it is hot.'], [5.8, 'GABRI: Is everyone looking at me?'], [9.2, 'INES: Everyone.'], [11.6, 'GABRI: Good. (He sits up, and puts his hands on the wheel, ten to two.)'], [16, '(Ines reaches in past him and lets off the handbrake.)'], [29, '(He knocks. He is not frightened yet. He thinks somebody has shut it by mistake.)'], [38, '(The lights stay on for a while, under there.)'], [43.4, 'INES: He never did like to go to bed. Come in, Tobia. You will catch cold.']],
        update(t, dt) {
          const p = car.position; dial.intensity = t > 5 && t < 14.4 ? 1.8 : 0;   // inside, with the door open, it is the warmest place on the road
          if (t > 17.5) { const u = t - 17.5, x = Math.min(8.4, .16 * u * u); p.x = -20.4 - x; const w = Math.max(0, Math.min(1, (x - 3.2) / 4)); const sink = ease((t - 24.2) / 12); p.y = -.32 * ease(w) - .95 * sink; car.rotation.z = 0; car.rotation.x = 0; car.rotation.order = 'YXZ'; car.rotation.x = -.13 * ease(w) + .05 * sink; }
          this.hit(t, 16.2, () => { A()?.mechanicalNoise(.12, 700, 4, .22, 0); if (I) G.pose(I, 'reachOut', 'reachOut', 1); }); this.hit(t, 18.4, () => { if (I) G.pose(I, null); }); this.hit(t, 22.6, () => { A()?.mechanicalNoise(2.6, 420, .6, .42, 0); });
          if (I && t < 16) G.pose(I, 'cupOffer', 'cupOffer', 1); if (th) th.visible = t < 16;
          rings.forEach(r => { const u = ((t - 22.8 - r.i * 1.1) % 5.5); const on = t > 22.8 + r.i * 1.1; r.o.material.opacity = on ? .13 * (1 - u / 5.5) : 0; r.o.scale.setScalar(1 + u * 1.7); });
          under.position.x = p.x - 3.2; under.material.opacity = t > 25 && !(t >= 27.4 && t < 36) ? .5 * Math.min(1, (t - 25) / 3) * (t > 43 ? Math.max(0, 1 - (t - 43) / 1.2) * (Math.sin(t * 40) > 0 ? 1 : .4) : 1) : 0; hl.forEach(h => { h.l.intensity = t > 25 ? 12 : 90; h.s.material.opacity = t > 24.6 ? 0 : .7; }); dome.intensity = t > 36 ? 1.2 : t > 5 && t < 14.4 ? 6 : 5; moon.intensity = t >= 27.4 && t < 36 ? 0 : 85;
          far.intensity = t > 14.4 && t < 27.4 ? 120 : 0; const close = t >= 27.4 && t < 36; line.visible = close; glass.forEach(o => o.visible = !close); face.intensity = close ? 30 * (1 - .75 * ease((t - 33) / 3)) : 0; if (close) { line.position.set(-28.2, -.34 + .34 * ease((t - 27.4) / 8), 8.98); n.lookAt = V(-28.4, .7, 9.9); n.object.rotation.y = lerp(Math.PI * 1.25, Math.PI * 1.5 - .12, ease((t - 27.5) / .9)); G.pose(n, 'palmUp', 'palmUp2', .5 + .5 * Math.sin(t * 6)); n.forceEmo = t < 31 ? { surprise: .5 } : { fear: 1, surprise: .4 }; } else if (t < 14) n.lookAt = I ? headOf(I) : null;
          for (let i = 0; i < 7; i++) this.hit(t, 28 + i * (i < 3 ? 1 : .62) + (i > 2 ? 1 : 0), () => { A()?.mechanicalNoise(.09, 190, 2, .3, 0); A()?.mechanicalTone(120, 70, .12, 'sine', .14, 0); }); this.hit(t, 27.4, () => { A()?.setMuffle?.(true, .3); G.wetHair(n, true); }); this.hit(t, 36, () => A()?.setMuffle?.(false, 1.5)); this.hit(t, 44.2, () => A()?.mechanicalNoise(.4, 160, 1, .1, 0));
        }, end() { G.wetHair(n, false); n.object.scale.setScalar(1); car.remove(n.object); } };
    },
    // a stove in a shut box. It is the winter of 1977 again, one person wide
    livia() {
      const c = kit('church'), n = G.cultist('Livia'), k = c.bring('Dario', 5.55, -8.7, Math.PI - .5), x = 6.5; G.stand(n); c.g.add(n.object); n.object.position.set(x, 0, -9.95); n.object.rotation.y = 0; n.posed = true; n.object.visible = true; n.forceEmo = { joy: .1, sad: .2 };
      const tape = mt('tape', () => new THREE.MeshStandardMaterial({ color: 0x9a8a5e, roughness: .5 })), strips = [[-.52, 1.1, .06, 1.9], [.52, 1.1, .06, 1.9], [0, .16, 1.1, .06], [0, 2.02, 1.1, .06]].map(([dx, y, w, h]) => { const o = c.add(new THREE.BoxGeometry(w, h, .008), tape, x + dx, y, -9.265); o.visible = false; return o; });
      const heat = c.add(new THREE.PlaneGeometry(.5, .3), new THREE.MeshBasicMaterial({ color: 0x000000 }), x, .82, -10.28), glow = c.glow(0xff7a30, 0, V(x + .12, .98, -9.5), 4), out = c.lamp(0xffd3a0, 26, V(4.6, 2.5, -6.2), V(6.4, 1.3, -9.4), { ang: .5, dist: 9 }); const others = ['Franco', 'Walter', 'Ines'].map((nm, i) => c.bring(nm, [8.0, 8.2, 4.7][i], [-7.7, -8.7, -9.5][i], [-2.4, -2.0, 1.9][i])).filter(Boolean);
      return { c, at: V(3.1, 0, -5.4), face: V(6.5, 1.4, -9.4), dur: 50, engrave: [[33, 39.6, .85]],
        shots: [[0, V(2.0, 1.76, -4.0), V(6.2, 1.3, -9.3), 42, { eye2: V(2.2, 1.74, -4.25), tobia: true }], [6, V(6.5, 1.5, -7.5), V(6.5, 1.38, -9.4), 42, { eye2: V(6.5, 1.5, -7.75) }], [13.6, V(6.525, 1.685, -8.55), V(6.51, 1.585, -9.4), 40, { eye2: V(6.525, 1.685, -8.72) }], [26, V(6.05, 1.44, -10.4), V(6.62, 1.5, -8.6), 58, { eye2: V(6.1, 1.42, -10.38) }], [33, V(6.525, 1.685, -8.62), V(6.51, 1.58, -9.4), 34, { eye2: V(6.525, 1.67, -8.74), look2: V(6.51, 1.55, -9.4) }], [40, V(6.5, 1.5, -6.6), V(6.5, 1.25, -9.4), 42, { eye2: V(6.5, 1.5, -6.2) }]],
        lines: [[1.2, 'DARIO: It is only so the sound stays in. (He goes round the door with parcel tape, very neatly.)'], [6.8, 'LIVIA: You have put the stove in here with me.'], [9.8, 'DARIO: You said your throat was cold.'], [14.4, '(She sings. It is what she came for.)'], [21, 'DARIO: Good. Again from the turn. Slower.'], [27, 'LIVIA: I have a headache, Dario.'], [30, 'DARIO: So did they. (He looks at his watch.)'], [34, '(She gets as far as the turn. She goes back, and gets as far as the turn.)'], [41, '(He waits another minute, with his ear on the wood. Then he hums the note she was looking for.)']],
        update(t, dt) {
          strips.forEach((o, i) => { o.visible = t > 1 + i * 1.2; this.hit(t, 1 + i * 1.2, () => A()?.mechanicalNoise(.5, 2300, 3, .1, .2)); }); if (k) { if (t < 6) G.pose(k, 'layLow', 'layHigh', .5 + .5 * Math.sin(t * 2.6)); else G.pose(k, null); if (t > 6 && t < 40) { k.object.position.set(5.35, 0, -8.35); k.object.rotation.y = Math.PI - .75; } if (t > 40) { k.object.position.set(5.75, 0, -8.95); k.object.rotation.y = Math.PI - .5; } }
          const h = ease((t - 3) / 9), fl = .92 + .08 * Math.sin(t * 13); heat.material.color.setRGB(1.0 * h * fl, .32 * h * fl, .07 * h); glow.intensity = 3.4 * h * fl; out.intensity = 26 - 14 * ease((t - 13) / 4);
          this.hit(t, 14.2, () => A()?.choir?.([293.7, 349.2, 329.6, 293.7, 277.2, 293.7, 440, 392], 12, true)); this.hit(t, 27.8, () => A()?.choir?.([392, 349.2, 329.6, 293.7], 5, true)); this.hit(t, 33.6, () => A()?.choir?.([277.2, 261.6, 246.9], 5, true)); this.hit(t, 43.4, () => A()?.mechanicalTone(293, 291, 2.4, 'triangle', .05, .2));
          if ((t > 14 && t < 26) || (t > 27.8 && t < 38)) n.rig.talk = .2; n.lookAt = t < 26 ? V(6.5, 1.5, -7) : V(6.0, 1.5, -8); const w = ease((t - 27) / 12), dn = ease((t - 38.2) / 1.5); n.object.rotation.z = Math.sin(t * .9) * .06 * w; n.object.position.y = -.78 * dn; n.rig.eyesShut = .3 * w + .7 * ease((t - 34) / 4); this.hit(t, 39.4, () => { G.impact('body'); });
          others.forEach((o, i) => { o.lookAt = V(6.5, 1.5, -9.4); });
        }, end() { n.object.visible = false; } };
    },
    // the only gentle one. It takes longer than the others
    sergio() {
      const c = kit('road'), n = G.cultist('Sergio'), x = -5.4, z = -4.8; G.chair(c.g, x, z, 0, 1); G.stand(n); c.g.add(n.object); G.seat(n, x, z + .05, 0); n.object.position.y = .075; n.posed = true; n.object.visible = true; n.forceEmo = { sad: .25 };
      const I = c.bring('Ines', x + .78, z + .35, -1.9), sun = c.lamp(0xffd9a0, 0, V(x + .3, 3.4, z + 8), V(x, 1.0, z), { ang: .3, dist: 18, pen: .8 }); c.lamp(0xa9bccb, 150, V(x - 5, 5, z + 6), V(x, 1, z), { ang: .4, dist: 18, shadow: false });
      { // a blanket over his knees, hanging to the shins
        const g = new THREE.PlaneGeometry(.62, 1, 34, 44), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / .31, v = .5 - p.getY(i), over = Math.max(0, v - .46), lap = Math.min(v, .46), knee = Math.max(0, Math.cos(u * 3.1 + Math.PI)) * .045, side = Math.max(0, Math.abs(u) - .72); p.setXYZ(i, u * (.29 + over * .1) + Math.sin(v * 9 + u * 3) * .006, 0.735 + knee - over * .92 - side * .34 + Math.sin(u * 11 + v * 5) * .007, lap * .98 + Math.min(.085, over * .9) + Math.sin(u * 9 + 1) * over * .07); } g.computeVertexNormals();
        c.add(g, mt('rug', () => new THREE.MeshStandardMaterial({ color: 0x4a4038, roughness: 1, side: THREE.DoubleSide })), x, 0, z + .17); }
      const ng = new THREE.PlaneGeometry(.2, .2, 30, 30); { const p = ng.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / .1, v = p.getY(i) / .1, r = Math.min(1.2, Math.hypot(u, v)); p.setXYZ(i, u * .1, v * .112, .124 - r * r * .062 + (1 - Math.min(1, r)) * .014 * Math.cos(v * 4) + Math.sin(u * 5 + v * 2) * .0035 * r + Math.sin(v * 9 - u * 3) * .0025); } ng.computeVertexNormals(); }
      const napkin = c.add(ng, cloth(), x, 1.18, z + .2); napkin.visible = false;
      return { c, at: V(-2.2, 0, -1.9), face: V(x, 1.1, z), dur: 52, engrave: [[25.4, 34, .6]],
        shots: [[0, V(-1.0, 1.76, -.5), V(-5.3, 1.05, -4.7), 40, { eye2: V(-1.2, 1.74, -.75), tobia: true }], [6, V(x + .3, 1.3, z + 2.55), V(x + .22, 1.1, z), 42, { eye2: V(x + .25, 1.28, z + 2.35) }], [18, V(x, 1.3, z + 2.35), V(x, 1.18, z), 38, { eye2: V(x, 1.28, z + 1.95) }], [34, V(x + .7, .22, z + 1.7), V(x, .14, z + .5), 36, { eye2: V(x + .65, .2, z + 1.6) }], [41, V(x, 1.3, z + 3.3), V(x, 1.05, z), 42, { eye2: V(x, 1.32, z + 3.7) }]],
        lines: [[1.4, 'SERGIO: I stopped believing years ago. I stayed for the company.'], [6.8, 'INES: You said you wanted to sit in the sun once more.'], [10.2, 'SERGIO: It is the middle of the night, Ines.'], [13.2, 'INES: (She turns Franco’s lamp on him.) There. Shut your eyes. It is the same.'], [18.8, 'SERGIO: It is, you know. It is nearly the same.'], [23, '(She folds the napkin in three, and then once more.)'], [36, '(His heels go on for a while without him.)'], [42, 'INES: (She counts to sixty after he has stopped. Then she tidies his hair.) He was always cold.']],
        update(t) {
          sun.intensity = 230 * ease((t - 13.8) / .5); this.hit(t, 13.8, () => A()?.mechanicalNoise(.05, 1800, 5, .2, 0)); n.rig.eyesShut = t > 15.6 ? 1 : 0; if (t > 15.6 && t < 25) n.forceEmo = { joy: .4 };
          if (I) { const o = I.object; if (t > 19.6 && t < 22.4) { const u = ease((t - 19.6) / 2.6); o.position.set(lerp(x + .78, x + .03, u), 0, lerp(z + .35, z - .46, u) - Math.sin(u * 3.14) * .12); o.rotation.y = lerp(-1.9, 0, u); } if (t > 24.4 && t < 41) { G.pose(I, 'reachOut', 'smother', ease((t - 24.4) / 1)); I.lookAt = V(x, 1.1, z + 4); I.forceEmo = { sad: .3 }; } if (t > 41) G.pose(I, 'smother', 'stroke', .7 + .3 * Math.sin(t * 1.5)); }
          napkin.visible = t > 25.2 && t < 41; if (napkin.visible) { const h = headOf(n); n.rig.head.updateWorldMatrix(true, false); n.rig.head.getWorldQuaternion(napkin.quaternion); napkin.position.copy(h).add(V(0, .082, .012).applyQuaternion(napkin.quaternion)); napkin.scale.setScalar(1 + .03 * Math.sin(t * 5.2) * Math.max(0, 1 - (t - 26) / 12)); }
          const f = t > 26 && t < 39.4 ? Math.exp(-(t - 26) / 7) : 0; n.bodyPose = (P) => { if (f > .02) P.legs.forEach((l, i) => { l.kn.rotation.x -= f * (.5 + .45 * Math.sin(t * (8 - i * 2.6))); }); }; if (f > 0) G.pose(n, 'gripUp', 'gripUp2', .5 + .5 * Math.sin(t * 7)); this.hit(t, 39.5, () => G.pose(n, null)); n.object.rotation.z = f * .03 * Math.sin(t * 9);
          for (let i = 0; i < 9; i++) this.hit(t, 26.4 + i * (1 + i * .07), () => A()?.mechanicalNoise(.18, 600, 1.2, .12 * (1 - i * .08), 0));
          if (t > 41) { n.object.rotation.x = 0; n.rig.head.rotation.x = .5; }
        } };
    }
  };
  // ---- what stays ----------------------------------------------------------------------------
  // the bay under the vault in the cellar, and the brickwork in it, one brick at a time
  function alcove(g, whole) {
    const brick = mt('brick', () => new THREE.MeshStandardMaterial({ map: G.tex.brick, normalMap: G.tex.brickN, color: 0x8f8c86, roughness: .95 })), mortar = mt('mort', () => new THREE.MeshStandardMaterial({ color: 0x8f877a, roughness: 1 })), R = new THREE.Group(); g.add(R);
    for (const s of [-1, 1]) { const o = new THREE.Mesh(G.box(.34, 2.1, 1.3), brick); o.position.set(CX + s * .74, 1.05, -7.25); o.castShadow = o.receiveShadow = true; R.add(o); } const top = new THREE.Mesh(G.box(1.82, .36, 1.3), brick); top.position.set(CX, 2.12, -7.25); top.castShadow = true; R.add(top);
    const N = 65, im = new THREE.InstancedMesh(new THREE.BoxGeometry(.222, .13, .12), mt('one', () => new THREE.MeshStandardMaterial({ map: G.tex.stone, color: 0xa58474, roughness: .95 })), N), mo = new THREE.Mesh(new THREE.BoxGeometry(1.14, 1, .085), mortar); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; const m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), col = new THREE.Color();
    // the last brick is the one at the height of the eyes
    const order = []; for (let r = 0; r < 13; r++) for (let k = 0; k < 5; k++) order.push([r, k]); const eyes = order.findIndex(([r, k]) => r === 8 && k === 2), last = order.splice(eyes, 1)[0]; order.push(last);
    order.forEach(([r, k], i) => { e.set(rnd(-.02, .02), rnd(-.03, .03), rnd(-.015, .015)); m.compose(V(CX - .47 + k * .235 + (r % 2 ? .02 : -.02), .075 + r * .146, -6.74 + rnd(-.007, .007)), q.setFromEuler(e), V(1, 1, 1)); im.setMatrixAt(i, m); col.setHSL(.03, .2, rnd(.42, .62)); im.setColorAt(i, col); }); R.add(im); mo.position.set(CX, 0, -6.74); R.add(mo); mo.receiveShadow = true;
    const set = (n) => { n = Math.max(0, Math.min(N, n)); im.count = n; const rows = Math.floor(Math.min(n, 64) / 5), full = n >= N, h = full ? 1.94 : Math.min(8, rows) * .146; mo.scale.y = Math.max(.01, h); mo.position.y = h / 2; }; set(whole ? 99 : 0); return { R, set, dispose() { g.remove(R); } };
  }
  function covered(zone, x, y, z, yaw) { const o = sheet(); o.position.set(x, y, z); o.rotation.y = yaw; o.userData.noBatch = true; zg(zone).add(o); const s = new THREE.Mesh(new THREE.CircleGeometry(.3, 24), pool()); s.rotation.x = -Math.PI / 2; s.position.set(-.5, .235, .06); s.scale.set(.8, .7, 1); o.add(s); return o; }
  const REST = {
    franco(n) { G.stand(n); const H = new THREE.Group(); H.position.set(0, 0, -12); H.rotation.y = Math.PI / 2; zg('church').add(H); G.lay(n, H, .95); n.object.position.y = -40; n.object.visible = false; covered('church', 0, 1.09, -12, 0); return ['church', V(-.2, 1.2, -11.2)]; },
    anna(n) { n.object.visible = false; alcove(zg('cellar'), true).R.userData.noBatch = true; G.zones().cellar.solids.push({ minX: .2, maxX: 2.3, minZ: -8, maxZ: -6.55 }); st.tap = 200; return ['cellar', V(CX, 1.1, -6.6)]; },
    marta(n) { G.stand(n); const H = new THREE.Group(); H.position.set(MX, 0, -1); H.rotation.y = Math.PI / 2; zg('cellar').add(H); G.lay(n, H, .757 - .12); n.object.position.y = -40; n.object.visible = false; covered('cellar', MX, .76, -1, 0); return ['cellar', V(MX, 1, -.6)]; },
    walter(n) { burn(n); G.stand(n); zg('road').add(n.object); n.object.position.set(9.9, 0, 6.4); n.object.rotation.y = -Math.PI / 2; G.sitGround(n); n.object.visible = true; (G.shed() || []).forEach(m => m.visible = false); const g = new THREE.Group(), char = mt('char', () => new THREE.MeshStandardMaterial({ color: 0x0f0c0a, roughness: .98 })); g.name = 'shed-ruin'; zg('road').add(g); for (let i = 0; i < 26; i++) { const o = new THREE.Mesh(new THREE.BoxGeometry(rnd(.4, 2.6), rnd(.06, .16), rnd(.1, .5)), char); o.position.set(rnd(15, 31), .05 + rnd(0, .2), rnd(0, 10)); o.rotation.set(rnd(-.1, .1), rnd(0, 6), rnd(-.12, .12)); g.add(o); } for (let i = 0; i < 7; i++) { const o = new THREE.Mesh(new THREE.BoxGeometry(.18, rnd(1.2, 3.6), .18), char); o.position.set(16 + i * 2.4, 1, i % 2 ? -.6 : 10.4); o.rotation.z = rnd(-.25, .25); g.add(o); } return ['road', V(9.9, .7, 6.4)]; },
    gabri(n) { n.object.visible = false; const car = G.car(); zg('road').add(car); car.position.set(-28.8, -1.27, 8); car.rotation.order = 'YXZ'; car.rotation.set(-.08, Math.PI / 2, 0); return ['road', V(-23.6, .4, 8)]; },
    livia(n) { G.stand(n); zg('church').add(n.object); n.object.visible = false; const tape = mt('tape', () => new THREE.MeshStandardMaterial({ color: 0x9a8a5e, roughness: .5 })); for (const [dx, y, w, h] of [[-.52, 1.1, .06, 1.9], [.52, 1.1, .06, 1.9], [0, .16, 1.1, .06], [0, 2.02, 1.1, .06]]) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, .008), tape); o.position.set(6.5 + dx, y, -9.265); zg('church').add(o); } return ['church', V(6.5, 1.2, -8.9)]; },
    sergio(n) { G.chair(zg('road'), -5.4, -4.8, 0, 1); G.stand(n); zg('road').add(n.object); G.seat(n, -5.4, -4.75, 0); n.object.position.y = .075; n.rig && (n.rig.eyesShut = 1); n.object.visible = true; return ['road', V(-5.4, .8, -4.6)]; }
  };
  function rest(id) { const n = G.cultist(id[0].toUpperCase() + id.slice(1)); if (!n || st.left[id]) return null; const w = REST[id](n); st.left[id] = w; n.posed = true; n.walking = false; n.lookAt = null; n.dead = true; n.fate = 'dead'; n.forceEmo = {}; G.pose(n, null); if (id !== 'walter') n.bodyPose = null; if (n.rig) { n.rig.talk = 0; n.rig.rise = 0; } return w; }

  // ---- the projector --------------------------------------------------------------------------
  function play(id, then) {
    const make = SC[id]; if (!make || st.on) return false; let S; try { S = make(); } catch (e) { console.error(e); return false; }
    const save = G.keep(), hits = new Set(); st.on = id; let done = false; S.hit = (t, at, f) => { const k = at.toFixed(2) + f.toString().length; if (t >= at && !hits.has(k)) { hits.add(k); if (t < at + 1.5) f(); } };
    const finish = (cut) => { if (done) return; done = true; wet().emissiveIntensity = 1; G.engrave(0); G.shot(null); try { S.end?.(); } catch (e) { console.error(e); } S.c.cast.forEach(n => { G.unwield(n); G.pose(n, null); n.lookAt = null; n.bodyPose = null; n.forceEmo = null; n.posed = false; if (n.rig) n.rig.eyesShut = 0; G.home(n); }); const n = G.cultist(id[0].toUpperCase() + id.slice(1)); n.object.parent?.remove(n.object); zg(S.c.zone).add(n.object); n.object.rotation.set(0, 0, 0); n.bodyPose = null; S.c.g.parent?.remove(S.c.g); S.c.g.traverse(o => { if (o.isMesh) o.geometry?.dispose?.(); if (o.isLight) o.shadow?.map?.dispose?.(); }); A()?.setMuffle?.(false, .6); st.on = null; st.finish = null; if (!cut) { G.endStory(); G.restore(save, S.at, S.face); } then?.(Math.round(st.scene?.away || 0)); };
    st.finish = finish; S.sound?.(); G.place(S.at, S.face);
    st.scene = { type: 'v8', t: 0, dur: S.dur, i: 0, lines: S.lines, death: id, skippable: true, update(s, dt) {
      const t = s.t; let i = 0; while (i + 1 < S.shots.length && t >= S.shots[i + 1][0]) i++; const [a, eye, look, fov, o = {}] = S.shots[i], b = S.shots[i + 1]?.[0] ?? S.dur, u = Math.min(1, (t - a) / (b - a));
      G.shot({ pos: o.eye2 ? eye.clone().lerp(o.eye2, u) : eye.clone(), look: o.look2 ? look.clone().lerp(o.look2, u) : look.clone(), fov: o.fov2 ? lerp(fov, o.fov2, u) : fov, hide: !o.tobia });
      G.place(S.at, S.face); try { S.update(t, dt); S.c.tick(t, dt); } catch (e) { if (!s.err) { s.err = true; console.error(e); } }
      // the one thing he can do is not look. It does not stop, and he hears all of it
      const down = G.held('KeyE'); s.dn = Math.max(0, Math.min(1, (s.dn || 0) + (down ? dt * 3.2 : -dt * 2.4))); if (down) s.away = (s.away || 0) + dt; if (t > 4 && !s.told) { s.told = true; G.hint(); }
      if (s.dn > .02) { const f = S.face.clone().sub(S.at).setY(0).normalize(), e = S.at.clone().setY(1.6), q = ease(s.dn); G.shot({ pos: e.addScaledVector(f, .05), look: S.at.clone().addScaledVector(f, lerp(2.4, .55, q)).setY(lerp(1.0, 0, q)), fov: 52, hide: true }); G.engrave(0, true); s.shot = -1; return t >= S.dur ? finish() : undefined; }
      let k = 0, gain; for (const [x, y, z, w] of S.engrave || []) if (t >= x && t < y) { k = z; gain = w; } wet().emissiveIntensity = k > .3 ? 8 : 1; G.engrave(k, s.shot !== i, gain); s.shot = i;
      if (t >= S.dur) finish();
    }, skip() { finish(); } };
    G.story(st.scene); return true;
  }
  // behind the new wall, for as long as it lasts
  function tick(dt) { if (st.tap <= 0 || G.zoneName() !== 'cellar' || st.on) return; st.tap -= dt; st.tapT = (st.tapT ?? 6) - dt; if (st.tapT > 0) return; st.tapN++; st.tapT = 7 + st.tapN * 3.2; for (let i = 0; i < Math.max(1, 4 - Math.floor(st.tapN / 3)); i++) setTimeout(() => A()?.mechanicalNoise(.07, 230, 3, .15, .4), i * 420); }
  // for the tests: run the scene forward to a moment without drawing anything in between
  function seek(t) { const s = st.scene; while (st.on && s.t < t) { const d = Math.min(.08, t - s.t); s.t += d; s.update(s, d); while (s.i < s.lines.length && s.t >= s.lines[s.i][0]) s.i++; } return s && s.t; }
  return { play, abort: () => st.finish?.(true), rest, tick, seek, scenes: Object.keys(SC), get on() { return st.on; }, left: st.left };
}
