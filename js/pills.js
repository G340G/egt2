// v50 — SATRAGNOSIUM. The house's pills, and what they come in.
//
// Built from how real oral solid medicines look and are packed (nothing here is a real product):
//  · Shapes and colours follow the FDA Structured Product Labeling vocabulary used to identify pills
//    (SPL SHAPE: round, oval, capsule, oblong/caplet, hexagon…; SPL COLOR; a score line; an imprint):
//    https://www.fda.gov/drugs/data-standards-manual-monographs/data-standards-manual-monographs-spl-shape-drugs
//    https://www.fda.gov/drugs/data-standards-manual-monographs/data-standards-manual-monographs-spl-color
//    and NLM Pillbox's coded fields (shape, colour, score, imprint).
//  · Containers follow common pharmacy packaging: the blister card (thermoformed PVC over an aluminium
//    lidding foil, by far the most common unit-dose pack in Europe), the amber plastic dispensing vial with a
//    child-resistant cap (Poison Prevention Packaging Act, 1970), the brown glass bottle with an aluminium
//    screw cap and a paper label, the white HDPE tub, and the printed carton the blister comes in.
//    https://en.wikipedia.org/wiki/Drug_packaging · https://www.ncbi.nlm.nih.gov/books/NBK559201/
//  · Labels are in the Italian layout of an AIC carton: name, strength, dosage form, "uso orale",
//    "medicinale soggetto a prescrizione medica", lot and expiry.
import * as THREE from 'three';

export const NAME = 'SATRAGNOSIUM';
const std = (color, rough = .45, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...o });

// ---- the pills ------------------------------------------------------------------------------------
// each kind: the SPL shape, the colours, the size in mm (as a real tablet would be), a score, a coating
export const PILLS = {
  round:    { shape: 'ROUND',   colors: [0xf2efe6],           mm: [9, 9, 3.6],   score: true,  sheen: .55, imprint: 'S 40' },   // plain white, biconvex, scored
  oval:     { shape: 'OVAL',    colors: [0xe8a0a0],           mm: [12, 7, 4.4],  score: false, sheen: .25, imprint: 'SG' },     // film-coated, pink
  caplet:   { shape: 'OBLONG',  colors: [0xe9cf5a],           mm: [16, 7, 5],    score: true,  sheen: .3,  imprint: '' },       // yellow caplet
  capsule:  { shape: 'CAPSULE', colors: [0xa8241c, 0xeee6d2], mm: [19, 6.9, 6.9],score: false, sheen: .12, imprint: '' },       // size 1 hard gelatin, red cap / ivory body
  capBlue:  { shape: 'CAPSULE', colors: [0x2c4c9a, 0xe6c94a], mm: [18, 6.4, 6.4],score: false, sheen: .12, imprint: '' },       // blue / yellow
  dragee:   { shape: 'ROUND',   colors: [0x5f8a5a],           mm: [7, 7, 4.6],   score: false, sheen: .08, imprint: '' },       // sugar-coated, green
  softgel:  { shape: 'OVAL',    colors: [0xc88a2a],           mm: [14, 9, 8],    score: false, sheen: .05, imprint: '', clear: true },  // translucent amber softgel
  hexagon:  { shape: 'HEXAGON', colors: [0xe07a3a],           mm: [8, 8, 3.2],   score: false, sheen: .35, imprint: '' }        // orange
};

const pillGeo = {};
function geoFor(kind) {
  if (pillGeo[kind]) return pillGeo[kind];
  const P = PILLS[kind], [L, W, T] = P.mm.map(v => v / 1000); let g;
  if (P.shape === 'CAPSULE') { g = new THREE.CapsuleGeometry(W / 2, L - W, 6, 12); g.rotateZ(Math.PI / 2); }
  else if (P.shape === 'HEXAGON') { g = new THREE.CylinderGeometry(W / 2, W / 2, T, 6); g.scale(1, 1, 1); }
  else {   // a biconvex tablet: a squashed sphere, stretched to oval or oblong
    g = new THREE.SphereGeometry(.5, 18, 10); g.scale(L, T, W);
    if (P.shape === 'OBLONG') { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setX(i, Math.sign(x) * Math.min(Math.abs(x) * 1.35, L / 2)); } g.computeVertexNormals(); }
  }
  return pillGeo[kind] = g;
}
const pillMats = {};
export function pillMesh(kind = 'round') {
  const P = PILLS[kind], key = kind;
  if (!pillMats[key]) pillMats[key] = P.colors.map(c => std(c, P.sheen, P.clear ? { transparent: true, opacity: .78, emissive: 0x3a1a04, emissiveIntensity: .25 } : {}));
  const M = pillMats[key], g = new THREE.Group();
  if (P.shape === 'CAPSULE') {   // two halves: the cap is the shorter, wider one
    const [L, W] = P.mm.map(v => v / 1000);
    const cap = new THREE.Mesh(new THREE.CapsuleGeometry(W / 2 * 1.04, L * .42 - W, 6, 12), M[0]); cap.rotation.z = Math.PI / 2; cap.position.x = -L * .22; g.add(cap);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(W / 2, L * .58 - W, 6, 12), M[1]); body.rotation.z = Math.PI / 2; body.position.x = L * .17; g.add(body);
  } else {
    g.add(new THREE.Mesh(geoFor(kind), M[0]));
    if (P.score) { const [L, , T] = P.mm.map(v => v / 1000); const s = new THREE.Mesh(new THREE.BoxGeometry(L * .02 + .0004, .0004, P.mm[1] / 1000 * .92), std(0x777068, .8)); s.position.y = T / 2 - .00005; g.add(s); }
  }
  g.userData.kind = kind; return g;
}

// ---- labels ---------------------------------------------------------------------------------------
const labelCache = {};
export function labelTexture(variant = 'compresse', w = 512, h = 256) {
  const key = variant + w; if (labelCache[key]) return labelCache[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const V = {
    compresse: { band: '#2f4f86', form: 'compresse rivestite con film', str: '40 mg', n: '28 compresse' },
    capsule: { band: '#8a2a20', form: 'capsule rigide', str: '75 mg', n: '20 capsule' },
    gocce: { band: '#4a6a3a', form: 'gocce orali, soluzione', str: '5 mg/ml', n: 'flacone da 30 ml' },
    perle: { band: '#a8701c', form: 'capsule molli', str: '250 mg', n: '30 capsule molli' },
    vial: { band: '#ffffff', form: 'una compressa la sera', str: '40 mg', n: 'Sig. Ines B. — Dr. Remo' }
  }[variant] || {};
  g.fillStyle = '#efe9dc'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(120,100,70,${Math.random() * .05})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }   // paper, handled
  if (variant !== 'vial') { g.fillStyle = V.band; g.fillRect(0, h * .62, w, h * .1); g.fillStyle = V.band; g.fillRect(0, 0, w * .03, h); }
  g.fillStyle = '#16140f'; g.font = `bold ${Math.round(h * .2)}px "Helvetica Neue",Arial,sans-serif`; g.textBaseline = 'top';
  g.fillText(NAME, w * .07, h * .1, w * .86);
  g.font = `${Math.round(h * .1)}px "Helvetica Neue",Arial,sans-serif`; g.fillText(`${V.str}  ${V.form}`, w * .07, h * .36, w * .86);
  g.font = `${Math.round(h * .075)}px "Helvetica Neue",Arial,sans-serif`; g.fillText(V.n + '  ·  uso orale', w * .07, h * .5, w * .86);
  g.fillStyle = variant === 'vial' ? '#16140f' : '#fff'; g.font = `${Math.round(h * .06)}px Arial,sans-serif`;
  g.fillText(variant === 'vial' ? 'NON SUPERARE LA DOSE' : 'Medicinale soggetto a prescrizione medica', w * .07, h * .64, w * .86);
  g.fillStyle = '#3a342a'; g.font = `${Math.round(h * .055)}px "Courier New",monospace`; g.fillText(`Lotto 0${Math.floor(Math.random() * 9000 + 1000)}   Scad. 03/1979`, w * .07, h * .82, w * .86);
  // a pencil tally on the edge: somebody counts these
  g.strokeStyle = 'rgba(40,36,30,.55)'; g.lineWidth = 2; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(w * .8 + i * 9, h * .84); g.lineTo(w * .8 + i * 9 + (i === 4 ? 40 : 0) - (i === 4 ? 36 : 0), h * .95); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return labelCache[key] = t;
}

// ---- the containers -------------------------------------------------------------------------------
function wrapLabel(r, h, tex, arc = Math.PI * 1.3) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.004, r * 1.004, h, 24, 1, true, -arc / 2 + Math.PI / 2, arc), std(0xffffff, .8, { map: tex })); return m; }
// the amber dispensing vial, child-resistant push-and-turn cap, a typed pharmacy label
export function amberVial({ empty = false, open = false } = {}) {
  const g = new THREE.Group(), r = .016, h = .07;
  { const m_ = new THREE.Mesh(new THREE.CylinderGeometry(r, r * .97, h, 20), std(0xb05a10, .2, { transparent: true, opacity: .72 })); m_.position.set(0, h / 2, 0); g.add(m_); }
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.12, r * 1.12, .016, 20), std(0xf2f0ea, .5)); cap.position.y = h + .008; g.add(cap); g.userData.cap = cap;
  if (open) { g.remove(cap); cap.position.set(0, 0, 0); }
  if (!open) for (let i = 0; i < 24; i++) { const rib = new THREE.Mesh(new THREE.BoxGeometry(.0012, .014, .0016), cap.material); const a = i / 24 * Math.PI * 2; rib.position.set(Math.cos(a) * r * 1.13, h + .008, Math.sin(a) * r * 1.13); rib.rotation.y = -a; g.add(rib); }
  const lab = wrapLabel(r, h * .62, labelTexture('vial')); lab.position.y = h * .48; g.add(lab);
  if (!empty) for (let i = 0; i < 9; i++) { const p = pillMesh('round'); p.position.set((Math.random() - .5) * r, .006 + i * .0035, (Math.random() - .5) * r); p.rotation.set(Math.random(), Math.random() * 6, Math.random()); g.add(p); }
  return g;
}
// brown glass bottle for drops (flacone), aluminium screw cap
export function glassBottle() {
  const g = new THREE.Group(), pts = [[0, 0], [.019, 0], [.02, .004], [.02, .058], [.017, .068], [.009, .076], [.0085, .086], [0, .086]].map(([x, y]) => new THREE.Vector2(x, y));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 24), std(0x4a2408, .08, { transparent: true, opacity: .85, metalness: .1 })));
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(.0105, .0105, .016, 18), std(0xb8bcc0, .3, { metalness: .85 })); cap.position.y = .093; g.add(cap);
  const lab = wrapLabel(.0202, .038, labelTexture('gocce')); lab.position.y = .034; g.add(lab);
  return g;
}
// white HDPE tub with a ribbed screw lid
export function tub() {
  const g = new THREE.Group(), r = .024, h = .062;
  { const m_ = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), std(0xf0eee8, .55)); m_.position.set(0, h / 2, 0); g.add(m_); }
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.03, r * 1.03, .014, 24), std(0xe8e6e0, .6)); lid.position.y = h + .007; g.add(lid);
  const lab = wrapLabel(r, h * .7, labelTexture('perle')); lab.position.y = h * .45; g.add(lab);
  return g;
}
// a blister card: aluminium lidding foil under clear PVC pockets, some pushed through
export function blister(kind = 'oval', { cols = 2, rows = 7, empty = 5 } = {}) {
  const g = new THREE.Group(), P = PILLS[kind], pl = Math.max(P.mm[0], P.mm[1]) / 1000, pitch = pl + .006, W = cols * pitch + .01, L = rows * (P.mm[1] / 1000 + .007) + .012;
  const foil = new THREE.Mesh(new THREE.BoxGeometry(W, .0008, L), std(0xc8ccd0, .28, { metalness: .9 })); g.add(foil);
  const print = new THREE.Mesh(new THREE.PlaneGeometry(W * .96, L * .96), std(0xffffff, .5, { map: labelTexture(kind.startsWith('cap') ? 'capsule' : 'compresse', 256, 128), transparent: true, opacity: .35 })); print.rotation.x = Math.PI / 2; print.position.y = -.0005; g.add(print);
  const pvc = std(0xffffff, .05, { transparent: true, opacity: .28 }); let n = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = -W / 2 + .005 + pitch / 2 + c * pitch, z = -L / 2 + .006 + (P.mm[1] / 1000 + .007) * (r + .5), gone = n++ < empty;
    const pocket = new THREE.Mesh(new THREE.SphereGeometry(.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), pvc); pocket.scale.set(P.mm[0] / 1000 * 1.15, P.mm[2] / 1000 * 1.5, P.mm[1] / 1000 * 1.2); pocket.position.set(x, .0004, z); g.add(pocket);
    if (gone) { const tear = new THREE.Mesh(new THREE.PlaneGeometry(P.mm[0] / 1000, P.mm[1] / 1000), std(0x8a8e92, .6, { metalness: .6, side: THREE.DoubleSide })); tear.rotation.x = Math.PI / 2 + .5; tear.position.set(x, -.001, z); g.add(tear); pocket.scale.y *= .5; }
    else { const p = pillMesh(kind); p.position.set(x, .0016, z); g.add(p); }
  }
  return g;
}
// the carton the blisters came in
export function carton(variant = 'compresse') {
  const g = new THREE.Group(), tex = labelTexture(variant), side = std(0xefe9dc, .7), face = std(0xffffff, .7, { map: tex });
  const box = new THREE.Mesh(new THREE.BoxGeometry(.11, .022, .05), [side, side, face, side, side, side]); box.position.y = .011; g.add(box);
  return g;
}
// a few loose ones on the wood, as if somebody had counted them out and been called away
export function scatter(group, at, n = 7, kinds = ['round', 'oval', 'capsule', 'dragee', 'caplet']) {
  const out = [];
  for (let i = 0; i < n; i++) { const p = pillMesh(kinds[i % kinds.length]); p.position.set(at.x + (Math.random() - .5) * .14, at.y + .003, at.z + (Math.random() - .5) * .1); p.rotation.y = Math.random() * 6; group.add(p); out.push(p); }
  return out;
}
