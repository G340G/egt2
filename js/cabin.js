// EPISTASSI — inside the car. A small hatchback of 1999 seen from the driver's seat: dials that work, a radio
// with the hour on it, the heater, a mirror, wipers that take the fog off the glass. It is the only room in
// the game with its own light, and it is there only while somebody is sitting in it.
import * as THREE from 'three';

const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const tx = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

export function furnishCar(car, { box, mat, steering }) {
  if (car.userData.cabin) return car.userData.cabin;
  const g = new THREE.Group(); g.name = 'cabin'; g.visible = false; g.userData.noBatch = true; car.add(g);
  const grain = (() => { const c = cv(128, 128), x = c.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 5200; i++) { x.fillStyle = `rgba(${i & 1 ? 255 : 0},${i & 1 ? 255 : 0},${i & 1 ? 255 : 0},.13)`; x.fillRect(i * 37 % 128, i * 71 % 131 % 128, 1 + i % 2, 1); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5); return t; })();
  const skin = new THREE.MeshStandardMaterial({ color: 0x24262a, roughness: .74, bumpMap: grain, bumpScale: .5 }), hard = new THREE.MeshStandardMaterial({ color: 0x33353a, roughness: .66, bumpMap: grain, bumpScale: .4 }), gloss = mat(0x0a0b0c, .2, { metalness: .3 }), cloth = mat(0x3a3c40, .98), metal = mat(0x8d9092, .3, { metalness: .85 });
  const put = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = false; o.receiveShadow = true; g.add(o); return o; };
  // the dashboard: one long section drawn from the side, swept across the car, with the hood over the dials
  const sec = new THREE.Shape(); sec.moveTo(-.78, .74); sec.lineTo(-.78, 1.1); sec.quadraticCurveTo(-.5, 1.135, -.3, 1.105); sec.quadraticCurveTo(-.2, 1.09, -.19, 1.05); sec.lineTo(-.235, .9); sec.quadraticCurveTo(-.25, .8, -.38, .74); sec.closePath();
  { const geo = new THREE.ExtrudeGeometry(sec, { depth: 1.5, bevelEnabled: false, curveSegments: 10 }); const o = put(geo, skin, .75, 0, 0, 0, -Math.PI / 2, 0); o.rotation.y = -Math.PI / 2; o.scale.x = 1; }
  { const hood = new THREE.Shape(); hood.absellipse(0, 0, .235, .115, Math.PI * -.02, Math.PI * 1.02, false); hood.lineTo(-.215, -.004); hood.absellipse(0, 0, .213, .096, Math.PI * 1.0, 0, true); hood.closePath(); put(new THREE.ExtrudeGeometry(hood, { depth: .075, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 2, curveSegments: 20 }), skin, -.4, 1.112, -.335); }
  // the dials
  const dc = cv(640, 288), dt = tx(dc), dials = new THREE.MeshBasicMaterial({ map: dt, color: 0x0c0c0c, toneMapped: false }); put(new THREE.PlaneGeometry(.42, .19), dials, -.4, 1.106, -.292, -.3);
  // the centre: vents, a radio, the heater, a cigarette lighter somebody has used
  put(box(.34, .34, .05), hard, .06, .93, -.205, -.16);
  const vent = (x, y, z, w = .13) => { put(box(w, .075, .02), gloss, x, y, z, -.1); for (let i = 0; i < 4; i++) put(box(w - .012, .006, .022), hard, x, y - .026 + i * .017, z + .008, -.5); put(box(.01, .06, .024), hard, x, y, z + .011, -.1); };
  vent(-.015, 1.045, -.172); vent(.135, 1.045, -.172); vent(.66, 1.035, -.185, .12); vent(-.69, 1.035, -.185, .1);
  put(box(.29, .085, .03), gloss, .06, .955, -.172, -.16); const rc = cv(256, 64), rt = tx(rc), radio = new THREE.MeshBasicMaterial({ map: rt, color: 0x0a0a0a, toneMapped: false }); put(new THREE.PlaneGeometry(.15, .036), radio, .06, .967, -.1535, -.16);
  for (const x of [-.055, .175]) put(new THREE.CylinderGeometry(.017, .019, .024, 18), metal, x, .958, -.152, Math.PI / 2 - .16); for (let i = 0; i < 6; i++) put(box(.02, .011, .012), hard, .0 + i * .024, .93, -.153, -.16);
  const glowDot = new THREE.MeshBasicMaterial({ color: 0x140c04, toneMapped: false }); for (let i = 0; i < 3; i++) { put(new THREE.CylinderGeometry(.026, .029, .026, 20), hard, -.03 + i * .09, .86, -.172, Math.PI / 2 - .16); put(box(.004, .018, .004), glowDot, -.03 + i * .09, .868, -.157, -.16); }
  put(box(.5, .15, .012), hard, .46, .92, -.215, -.2); put(box(.09, .012, .012), metal, .46, .975, -.203, -.2);
  // the doors, the pillars, the roof lining, the visors
  for (const s of [-1, 1]) { put(box(.05, .5, 1.5), cloth, s * .735, .86, .3); put(box(.06, .05, 1.52), skin, s * .725, 1.115, .3); put(box(.09, .05, .4), hard, s * .7, .92, .35); put(box(.05, .06, 1.7), skin, s * .7, 1.74, .45); const p = put(new THREE.CapsuleGeometry(.036, .82, 4, 8), hard, s * .715, 1.43, -.5, -.62, 0, s * .05); p.scale.z = 1.7; put(box(.05, .64, .09), hard, s * .725, 1.42, .72); put(box(.4, .012, .15), cloth, s * .36, 1.755, -.12, .12); }
  put(box(1.44, .03, 1.7), cloth, 0, 1.79, .66); put(box(1.44, .045, .06), skin, 0, 1.775, -.24);
  // the mirror, with the road going away in it, and what hangs from it
  put(box(.2, .062, .022), skin, .02, 1.655, -.16, .16, -.28); const mc = cv(128, 40), mx = mc.getContext('2d'); { const q = mx.createLinearGradient(0, 0, 0, 40); q.addColorStop(0, '#05070a'); q.addColorStop(.6, '#0e151d'); q.addColorStop(1, '#060606'); mx.fillStyle = q; mx.fillRect(0, 0, 128, 40); mx.fillStyle = '#0a0d10'; mx.fillRect(12, 6, 26, 34); mx.fillRect(86, 6, 26, 34); } const glassM = new THREE.MeshBasicMaterial({ map: tx(mc), color: 0xb0b0b0 }); put(new THREE.PlaneGeometry(.18, .046), glassM, .017, 1.655, -.147, .16, -.28);
  put(new THREE.CylinderGeometry(.006, .006, .09, 5), skin, .02, 1.72, -.18, .4);
  const charm = new THREE.Group(); charm.position.set(.02, 1.625, -.15); g.add(charm); { const cord = new THREE.Mesh(new THREE.CylinderGeometry(.0012, .0012, .1, 4), gloss); cord.position.y = -.05; charm.add(cord); const medal = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, .0025, 20), metal); medal.rotation.x = Math.PI / 2; medal.position.y = -.112; charm.add(medal); for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.0035, 6, 5), metal); b.position.y = -.02 - i * .011; charm.add(b); } }
  // the glass itself: frost in the corners, the arc the wipers have cleaned
  { const c = cv(512, 256), x = c.getContext('2d'); let st = 77; const r = () => ((st = (st * 9301 + 49297) % 233280) / 233280); for (let i = 0; i < 2600; i++) { const a = r() * 6.283, e = 1 - Math.pow(r(), 2.6) * .42, px = 256 + Math.cos(a) * 300 * e, py = 128 + Math.sin(a) * 158 * e; x.strokeStyle = `rgba(190,206,222,${.05 + r() * .16})`; x.lineWidth = .6; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 4; k++) x.lineTo(px + (r() - .5) * 24, py + (r() - .5) * 24); x.stroke(); }
    x.globalCompositeOperation = 'source-over'; for (let i = 0; i < 80; i++) { x.fillStyle = `rgba(200,214,226,${r() * .07})`; x.beginPath(); x.arc(r() * 512, r() * 256, 1 + r() * 2, 0, 7); x.fill(); } for (const cx of [150, 372]) { x.strokeStyle = 'rgba(200,214,226,.05)'; for (let k = 0; k < 9; k++) { x.lineWidth = 1; x.beginPath(); x.arc(cx, 256, 90 + k * 14, Math.PI * 1.05, Math.PI * 1.9); x.stroke(); } }
    const m = new THREE.MeshBasicMaterial({ map: tx(c), transparent: true, depthWrite: false, fog: false, color: 0x6d7c8c }); const o = put(new THREE.PlaneGeometry(1.46, .82), m, 0, 1.44, -.52, -.62); o.renderOrder = 6; g.userData.frost = m; }
  const wipers = [-.34, .3].map(x => { const w = new THREE.Group(); w.position.set(x, 1.135, -.79); w.rotation.x = -.62; const a = new THREE.Mesh(box(.012, .5, .012), gloss); a.position.y = .25; w.add(a); g.add(w); return w; });
  const lamp = new THREE.PointLight(0x9fd0a0, 0, 1.5, 1.8); lamp.position.set(-.4, 1.2, .02); g.add(lamp); const lamp2 = new THREE.PointLight(0xffa040, 0, 1.2, 1.8); lamp2.position.set(.12, 1.08, .06); g.add(lamp2);

  // drawing the instruments ------------------------------------------------------------------------
  const X = dc.getContext('2d'), GREEN = '#a9e6b0', AMB = '#ffab4a';
  function dial(cx, cy, R, a0, a1, marks, label, val, red) {
    X.strokeStyle = 'rgba(169,230,176,.35)'; X.lineWidth = 2; X.beginPath(); X.arc(cx, cy, R, a0, a1); X.stroke(); X.textAlign = 'center'; X.textBaseline = 'middle';
    marks.forEach((m, i) => { const a = a0 + (a1 - a0) * i / (marks.length - 1), c = Math.cos(a), s = Math.sin(a), hot = red && i >= red; X.strokeStyle = hot ? '#ff4030' : GREEN; X.lineWidth = 4; X.beginPath(); X.moveTo(cx + c * R, cy + s * R); X.lineTo(cx + c * (R - 13), cy + s * (R - 13)); X.stroke(); if (m !== '') { X.fillStyle = hot ? '#ff4030' : GREEN; X.font = `600 ${R > 70 ? 19 : 15}px "Arial Narrow",Arial,sans-serif`; X.fillText(m, cx + c * (R - 30), cy + s * (R - 30)); } });
    X.fillStyle = 'rgba(169,230,176,.7)'; X.font = '13px Arial'; X.fillText(label, cx, cy + R * .46); const a = a0 + (a1 - a0) * Math.max(0, Math.min(1, val)); X.strokeStyle = '#ff5a2c'; X.lineWidth = 5; X.lineCap = 'round'; X.beginPath(); X.moveTo(cx - Math.cos(a) * 12, cy - Math.sin(a) * 12); X.lineTo(cx + Math.cos(a) * (R - 16), cy + Math.sin(a) * (R - 16)); X.stroke(); X.lineCap = 'butt'; X.fillStyle = '#15110d'; X.beginPath(); X.arc(cx, cy, 11, 0, 7); X.fill();
  }
  const A0 = Math.PI * .78, A1 = Math.PI * 2.22, S = { t: 0, next: 0, on: 0, km: 187403, v: 0, rpm: 0, sway: 0, sv: 0 };
  function draw(st) {
    X.fillStyle = '#060807'; X.fillRect(0, 0, 640, 288); if (S.on > .04) { X.globalAlpha = S.on; const g1 = X.createRadialGradient(320, 150, 20, 320, 150, 330); g1.addColorStop(0, 'rgba(40,70,46,.55)'); g1.addColorStop(1, 'rgba(10,16,12,0)'); X.fillStyle = g1; X.fillRect(0, 0, 640, 288);
      dial(196, 152, 112, A0, A1, ['0', '20', '40', '60', '80', '100', '120', '140', '160', '180'], 'km/h', S.v * 3.6 / 180); dial(446, 152, 112, A0, A1, ['0', '1', '2', '3', '4', '5', '6', '7'], 'giri x1000', S.rpm / 7000, 6); dial(321, 70, 44, Math.PI * 1.1, Math.PI * 1.9, ['E', '', 'F'], '', .13); dial(321, 236, 44, Math.PI * 1.1, Math.PI * 1.9, ['C', '', 'H'], '', .42);
      X.fillStyle = AMB; X.font = '600 17px "Courier New",monospace'; X.textAlign = 'center'; X.fillText(String(Math.floor(S.km)).padStart(6, '0'), 196, 236); X.fillStyle = '#ffb02c'; X.font = '600 15px Arial'; if (st.warn !== false) X.fillText('⛽', 321, 100); if (st.belt) { X.fillStyle = '#ff3020'; X.fillText('●  CINTURA', 446, 236); } X.fillStyle = '#58a8ff'; X.fillText('≣D', 321, 150); X.globalAlpha = 1; }
    dt.needsUpdate = true; const y = rc.getContext('2d'); y.fillStyle = '#0a0602'; y.fillRect(0, 0, 256, 64); if (S.on > .04) { y.globalAlpha = S.on; y.fillStyle = AMB; y.font = '600 34px "Courier New",monospace'; y.textBaseline = 'middle'; y.fillText(st.radio || 'FM 98.5', 12, 34); y.font = '600 22px "Courier New",monospace'; y.fillText(st.clock || '3:17', 190, 34); y.globalAlpha = 1; } rt.needsUpdate = true;
  }
  const C = {
    g, S, lamp,
    show(on) { g.visible = on; for (const o of car.children) if (o.userData.oldDash) o.visible = !on; },
    update(dt, st) {
      if (!g.visible) return; S.t += dt; S.on += ((st.on ? 1 : 0) - S.on) * Math.min(1, dt * 5); S.v = st.v || 0; S.rpm += ((st.rpm || 0) - S.rpm) * Math.min(1, dt * 8); S.km += S.v * dt / 1000;
      if ((S.next -= dt) < 0) { S.next = .08; draw(st); } const f = S.on * (1 - (st.dim || 0)); dials.color.setScalar(.05 + 1.9 * f); radio.color.setScalar(.05 + 1.25 * f); glowDot.color.setRGB(1.1 * f + .05, .55 * f + .03, .12 * f + .01); lamp.intensity = .62 * f; lamp2.intensity = .34 * f;
      // the medal swings against the bends; the wipers go over every few seconds
      S.sv += (-(S.sway - (st.lean || 0)) * 42 - S.sv * 2.2) * dt; S.sway += S.sv * dt; charm.rotation.z = S.sway; charm.rotation.x = -(st.acc || 0) * .03 + Math.sin(S.t * 3.1) * .02 * Math.min(1, S.v / 5);
      const w = st.on ? S.t % 5.2 : 9, k = w < 1.5 ? Math.sin(w / 1.5 * Math.PI) : 0; wipers.forEach(o => { o.rotation.z = Math.PI / 2 - .1 - k * 1.55; });
    },
  };
  car.userData.cabin = C; return C;
}
