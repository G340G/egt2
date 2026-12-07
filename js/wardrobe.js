// v50 — the wardrobe in the dark room, and what the man with the lantern carries.
//
// Real objects, real proportions:
//  · the wardrobe: a two-door Italian armadio of the 1950s–60s in walnut veneer, louvred ("a persiana")
//    in the upper two thirds of each door. Carcass depth 600 mm, the usual depth for clothes on a rail
//    (an adult hanger is about 450 mm wide, so less than 600 mm is too tight for coats); 1040 mm wide, 1960 mm high on a
//    plinth. Louvre blades about 30 mm deep at 35° and a 36 mm pitch, so a person inside sees out in thin
//    bands and a light outside comes in the same way.
//  · the lantern: a tubular "hurricane" kerosene lantern (the Dietz / Feuerhand pattern: a glass globe
//    between two side tubes that feed air to the burner, a fount underneath, a wire guard and a bail):
//    about 265 mm high, 150 mm wide and 135 mm deep (Feuerhand Baby Special 276, still made to the old pattern). A naked flame behind glass: warm, low, flickering, and it throws the
//    guard's shadow.
//  · the cassette player: the first-generation personal stereo (Sony TPS-L2, 1979: 133.5 × 88 × 29 mm, 390 g,
//    blue and silver, with a pair of light on-ear headphones with foam pads, about 38 g).
import * as THREE from 'three';

const std = (c, r = .6, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: 0 }, o));
const box = (g, w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); return b; };

// walnut: a canvas grain, so the veneer reads in the lantern light
function walnutTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#5a3a22'; g.fillRect(0, 0, 128, 512);
  for (let i = 0; i < 90; i++) { const x = Math.random() * 128, w = .6 + Math.random() * 2.2; g.strokeStyle = `rgba(${30 + Math.random() * 30},${16 + Math.random() * 14},${8 + Math.random() * 8},${.25 + Math.random() * .4})`; g.lineWidth = w; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= 512; y += 32) g.lineTo(x + Math.sin(y * .013 + i) * (3 + Math.random() * 4), y); g.stroke(); }
  for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(25,12,5,.35)'; g.lineWidth = 1; const cx = Math.random() * 128, cy = Math.random() * 512; for (let r = 4; r < 22; r += 3) { g.beginPath(); g.ellipse(cx, cy, r * .5, r * 1.8, 0, 0, Math.PI * 2); g.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function buildWardrobe(group, x, z, yaw = 0) {
  const W = 1.04, D = .6, H = 1.96, PL = .08, T = .02;
  const root = new THREE.Group(); root.position.set(x, 0, z); root.rotation.y = yaw; group.add(root);
  const tex = walnutTexture(), wood = std(0x8a6040, .55, { map: tex }), dark = std(0x2a1a10, .8), inner = std(0x6e5a44, .9);
  // carcass: plinth, sides, top with a cornice, bottom, back
  box(root, W - .04, PL, D - .04, dark, 0, PL / 2, -.01);
  box(root, T, H - PL, D, wood, -W / 2 + T / 2, PL + (H - PL) / 2, 0); box(root, T, H - PL, D, wood, W / 2 - T / 2, PL + (H - PL) / 2, 0);
  box(root, W + .04, .045, D + .04, wood, 0, H + .022, 0); box(root, W, T, D, wood, 0, H - T / 2, 0);
  box(root, W - 2 * T, T, D - T, inner, 0, PL + T / 2, -T / 2); box(root, W - 2 * T, H - PL, T, inner, 0, PL + (H - PL) / 2, -D / 2 + T / 2);
  // inside: a rail, two coats and a dress on wire hangers pushed to the sides, a shoebox
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(.011, .011, W - 2 * T, 10), std(0x9a9890, .35, { metalness: .8 })); rail.rotation.z = Math.PI / 2; rail.position.set(0, 1.72, -.04); root.add(rail);
  [[-.36, 0x2a2620, .5], [-.27, 0x3d3226, .45], [.33, 0x1d2228, .55]].forEach(([cx, c, w]) => {
    const coat = new THREE.Group(); coat.position.set(cx, 1.72, -.04); root.add(coat);
    const hk = new THREE.Mesh(new THREE.TorusGeometry(.025, .003, 5, 10, Math.PI * 1.4), rail.material); hk.position.y = .02; hk.rotation.y = Math.PI / 2; coat.add(hk);
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(.05, .2, .1, 10, 1, false), std(c, .95)); sh.scale.z = .35; sh.position.y = -.1; sh.rotation.y = Math.PI / 2; coat.add(sh);
    const bd = new THREE.Mesh(new THREE.CylinderGeometry(.2, .24, w * 2.1, 10, 1, true), std(c, .95, { side: THREE.DoubleSide })); bd.scale.z = .3; bd.position.y = -.15 - w * 1.05; bd.rotation.y = Math.PI / 2; coat.add(bd);
  });
  box(root, .32, .12, .2, std(0x8a7a5e, .9), .28, PL + T + .06, -.12);
  // doors: hinged at the outer edges, louvred above, a fielded panel below; a brass key in the right one
  const doors = [];
  for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(s * (W / 2 - T), PL + .01, D / 2); root.add(piv);
    const door = new THREE.Group(); door.position.x = -s * (W / 2 - T) / 2; piv.add(door);
    const dw = W / 2 - T - .004, dh = H - PL - .04, st = .06, td = .022;
    box(door, st, dh, td, wood, -dw / 2 + st / 2, dh / 2, 0); box(door, st, dh, td, wood, dw / 2 - st / 2, dh / 2, 0);
    box(door, dw, st, td, wood, 0, dh - st / 2, 0); box(door, dw, st * 1.3, td, wood, 0, st * .65, 0); box(door, dw, st, td, wood, 0, .62, 0);
    box(door, dw - 2 * st, .62 - st * 1.8, .012, wood, 0, .31 + st * .2, -.002);   // the lower panel
    // the louvres: blades between the middle rail and the top rail
    const y0 = .62 + st / 2 + .02, y1 = dh - st - .02, n = Math.floor((y1 - y0) / .036);
    for (let i = 0; i < n; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(dw - 2 * st + .004, .005, .03), wood); b.position.set(0, y0 + i * .036 + .018, 0); b.rotation.x = .61; b.castShadow = true; door.add(b); }
    if (s > 0) { const esc = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .004, 12), std(0xb08a3a, .3, { metalness: .9 })); esc.rotation.x = Math.PI / 2; esc.position.set(-dw / 2 + .035, .98, td / 2 + .002); door.add(esc);
      const key = new THREE.Group(); key.position.set(-dw / 2 + .035, .98, td / 2 + .004); door.add(key);
      { const shank = new THREE.Mesh(new THREE.BoxGeometry(.004, .004, .03), esc.material); shank.position.z = .015; key.add(shank); }
      const bow = new THREE.Mesh(new THREE.TorusGeometry(.011, .0025, 5, 12), esc.material); bow.position.z = .036; key.add(bow); }
    const knob = new THREE.Mesh(new THREE.SphereGeometry(.013, 10, 8), std(0xb08a3a, .3, { metalness: .9 })); knob.position.set(-s * (dw / 2 - .035), .98, td / 2 + .01); door.add(knob);
    doors.push({ piv, s });
  }
  const w = { root, doors, k: 0, target: 0, inside: false, W, D, H,
    // where the eye goes, inside: back from the doors, at a standing eye height under the top
    eye: () => root.localToWorld(new THREE.Vector3(0, 1.58, .13)),
    front: () => root.localToWorld(new THREE.Vector3(0, 0, D / 2 + .75)),
    out: () => new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)),
    solid: (() => { const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw)), hx = (W * c + D * s) / 2 + .02, hz = (W * s + D * c) / 2 + .02; return { minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz }; })(),
    update(dt) { w.k += (w.target - w.k) * Math.min(1, dt * (w.target > w.k ? 3.2 : 4.2)); for (const d of doors) d.piv.rotation.y = d.s * w.k * 1.75; },
    closed: () => w.k < .04 && w.target === 0
  };
  return w;
}

// the hurricane lantern; returns the group, its flame light, the flame mesh and the bail (for hanging it from a hand)
export function hurricaneLantern() {
  const g = new THREE.Group(), tin = std(0x7a2a1e, .55, { metalness: .5 }), steel = std(0x6a6a62, .4, { metalness: .85 });
  // fount (fuel tank) and burner
  const fount = new THREE.Mesh(new THREE.CylinderGeometry(.06, .068, .05, 20), tin); fount.position.y = .025; g.add(fount);
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(.03, .052, .025, 16), steel); cone.position.y = .062; g.add(cone);
  // globe: blown glass, barrel-shaped
  const prof = []; for (let i = 0; i <= 10; i++) { const t = i / 10; prof.push(new THREE.Vector2(.034 + Math.sin(t * Math.PI) * .03, .075 + t * .11)); }
  const globe = new THREE.Mesh(new THREE.LatheGeometry(prof, 24), new THREE.MeshPhysicalMaterial({ color: 0xffe6c8, roughness: .08, transmission: .2, transparent: true, opacity: .28, side: THREE.DoubleSide, depthWrite: false })); g.add(globe);
  // the flame: a small teardrop, unlit, bright
  const flame = new THREE.Mesh(new THREE.SphereGeometry(.011, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffb35a, toneMapped: false })); flame.scale.set(1, 2.3, 1); flame.position.y = .108; g.add(flame);
  const core = new THREE.Mesh(new THREE.SphereGeometry(.005, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff1d0, toneMapped: false })); core.scale.set(1, 2, 1); core.position.y = .104; g.add(core);
  // the side tubes and the top (chimney cap)
  for (const s of [-1, 1]) { const tube = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .2, 8), tin); tube.position.set(s * .072, .135, 0); g.add(tube); }
  const top = new THREE.Mesh(new THREE.CylinderGeometry(.04, .07, .035, 20), tin); top.position.y = .205; g.add(top);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(.022, .03, .02, 14), tin); cap.position.y = .232; g.add(cap);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(.16, .008, .014), tin); bar.position.y = .222; g.add(bar);
  // the wire guard: four vertical wires round the globe
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + .4, wire = new THREE.Mesh(new THREE.CylinderGeometry(.0018, .0018, .12, 4), steel); wire.position.set(Math.cos(a) * .066, .13, Math.sin(a) * .066); g.add(wire); }
  // bail: a wire half-hoop, hinged on the side tubes
  const bail = new THREE.Mesh(new THREE.TorusGeometry(.075, .0022, 5, 24, Math.PI), steel); bail.position.y = .225; g.add(bail);
  // the halo the eye sees round a naked flame in a dark room
  { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,190,110,.9)'); gr.addColorStop(.25, 'rgba(255,140,60,.35)'); gr.addColorStop(1, 'rgba(255,120,40,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); halo.scale.setScalar(.34); halo.position.y = .11; g.add(halo); g.userData.halo = halo; }
  const light = new THREE.PointLight(0xffa04a, 60, 12, 2); light.position.y = .2; light.castShadow = false; g.add(light);
  Object.assign(g.userData, { flame, core, light, bailTop: .3 });
  return g;
}

// the personal stereo, its headphones and the thin wire between them
export function cassettePlayer() {
  const g = new THREE.Group(), blue = std(0x2f4f78, .45, { metalness: .3 }), silver = std(0xb8bcc0, .3, { metalness: .8 }), black = std(0x141414, .6);
  const body = new THREE.Mesh(new THREE.BoxGeometry(.0888, .1335, .029), silver); g.add(body);
  const face = new THREE.Mesh(new THREE.BoxGeometry(.084, .09, .002), blue); face.position.set(0, -.012, .0152); g.add(face);
  const win = new THREE.Mesh(new THREE.BoxGeometry(.06, .036, .002), new THREE.MeshStandardMaterial({ color: 0x222830, roughness: .1, transparent: true, opacity: .75 })); win.position.set(0, -.005, .0165); g.add(win);
  for (const s of [-1, 1]) { const reel = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .002, 12), std(0xe8e4dc, .5)); reel.rotation.x = Math.PI / 2; reel.position.set(s * .017, -.005, .0172); g.add(reel); g.userData['reel' + s] = reel; }
  for (let i = 0; i < 5; i++) { const k = new THREE.Mesh(new THREE.BoxGeometry(.012, .008, .012), silver); k.position.set(-.032 + i * .016, .07, 0); g.add(k); }
  const phones = new THREE.Group();
  const band = new THREE.Mesh(new THREE.TorusGeometry(.095, .004, 5, 24, Math.PI), silver); phones.add(band);
  for (const s of [-1, 1]) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(.026, .026, .012, 16), black); cup.rotation.z = Math.PI / 2; cup.position.set(s * .095, -.005, 0); phones.add(cup);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .016, 16), std(0xd8641c, .95)); pad.rotation.z = Math.PI / 2; pad.position.set(s * .082, -.005, 0); phones.add(pad); }
  g.userData.phones = phones;
  return g;
}
