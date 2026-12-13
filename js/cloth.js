// =============================================================================
// EPISTASSI — CLOTH (v59)
// The hanging parts of what people wear: coat skirts, cassocks, dresses, and the
// aprons (Franco's butcher's half-apron, Anna's long one). Before this they were
// rigid shells swung by an angle, and the thighs walked straight through them.
// Now each is a small grid of particles, pinned along its top edge to the hips,
// integrated with Verlet in world space (so it lags, swings and settles when the
// body turns or stops), held to its length by distance constraints, pulled gently
// back toward its sewn shape, and pushed out of capsules round the thighs and
// shins — the knee drives the cloth forward, and it falls back behind the leg.
//
// Method: position-based dynamics after Jakobsen, "Advanced Character Physics"
// (GDC 2001) and Müller et al., "Position Based Dynamics" (2007): Verlet step,
// a few relaxation passes over constraints, collision as projection.
// =============================================================================
import * as THREE from 'three';

const _v = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _ab = new THREE.Vector3(), _inv = new THREE.Matrix4();

// Rebuild an open CylinderGeometry with enough rows to bend, keeping every other parameter.
export function clothGeometry(geo, rows = 7, minRadial = 14) {
  const p = geo.parameters || {};
  return new THREE.CylinderGeometry(p.radiusTop, p.radiusBottom, p.height, Math.max(minRadial, p.radialSegments || 12), rows, true, p.thetaStart ?? 0, p.thetaLength ?? Math.PI * 2);
}

// mesh: a Mesh whose geometry came from clothGeometry (rows+1 rings of radial+1 vertices, top ring first).
// legs: [{ th, kn, an }] (the rig's leg joints); W: body width factor.
export class Cloth {
  constructor(mesh, legs, { W = 1, k = 1, stiff = .1, drag = .05, thigh = .082, shin = .058, closed = null } = {}) {
    this.mesh = mesh; this.legs = legs; this.W = W; this.k = k;
    const g = mesh.geometry, P = g.parameters;
    this.cols = P.radialSegments + 1; this.rows = P.heightSegments + 1;
    this.closed = closed ?? (Math.abs((P.thetaLength ?? Math.PI * 2) - Math.PI * 2) < 1e-3);
    const pos = g.attributes.position; this.n = pos.count;
    this.rest = new Float32Array(pos.array);           // local rest shape
    this.p = new Float32Array(this.n * 3); this.q = new Float32Array(this.n * 3);
    this.stiff = stiff; this.drag = drag; this.rT = thigh * W; this.rS = shin * W;
    // rest lengths: down each column, and along each row
    this.dv = new Float32Array(this.n); this.dh = new Float32Array(this.n);
    const R = this.rest, L = (i, j) => Math.hypot(R[i * 3] - R[j * 3], R[i * 3 + 1] - R[j * 3 + 1], R[i * 3 + 2] - R[j * 3 + 2]);
    for (let r = 1; r < this.rows; r++) for (let c = 0; c < this.cols; c++) { const i = r * this.cols + c; this.dv[i] = L(i, i - this.cols); }
    for (let r = 0; r < this.rows; r++) for (let c = 1; c < this.cols; c++) { const i = r * this.cols + c; this.dh[i] = L(i, i - 1); }
    mesh.frustumCulled = false;
    this.ready = false; this.frame = 0; this.sleep = 0;
  }
  reset() {
    const M = this.mesh.matrixWorld, R = this.rest;
    for (let i = 0; i < this.n; i++) { _v.set(R[i * 3], R[i * 3 + 1], R[i * 3 + 2]).applyMatrix4(M); this.p[i * 3] = this.q[i * 3] = _v.x; this.p[i * 3 + 1] = this.q[i * 3 + 1] = _v.y; this.p[i * 3 + 2] = this.q[i * 3 + 2] = _v.z; }
    this.ready = true;
  }
  // capsules round the thighs and shins, in world space
  capsules() {
    const out = this._caps || (this._caps = []); out.length = 0;
    for (const l of this.legs) {
      const h = l.th.getWorldPosition(new THREE.Vector3()), kn = l.kn.getWorldPosition(new THREE.Vector3()), an = l.an.getWorldPosition(new THREE.Vector3());
      out.push([h, kn, this.rT], [kn, an, this.rS]);
    }
    return out;
  }
  step(dt) {
    const mesh = this.mesh; if (!mesh.visible) return;
    mesh.updateWorldMatrix(true, false);
    const M = mesh.matrixWorld;
    if (!this.ready) this.reset();
    // a jump (a cut, a teleport, a door): start again from the sewn shape
    _v.set(this.rest[0], this.rest[1], this.rest[2]).applyMatrix4(M);
    if (Math.hypot(_v.x - this.p[0], _v.y - this.p[1], _v.z - this.p[2]) > .6) this.reset();
    dt = Math.min(dt, 1 / 30);
    const cols = this.cols, rows = this.rows, R = this.rest, p = this.p, q = this.q, g = -9.8 * dt * dt, keep = 1 - this.drag;
    for (let r = 0; r < rows; r++) {
      const down = r / (rows - 1), shape = this.stiff * (1 - down * .6) + .035;   // stiffer near the waist
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c, o = i * 3;
        _v.set(R[o], R[o + 1], R[o + 2]).applyMatrix4(M);
        if (r === 0) { q[o] = p[o] = _v.x; q[o + 1] = p[o + 1] = _v.y; q[o + 2] = p[o + 2] = _v.z; continue; }
        const x = p[o], y = p[o + 1], z = p[o + 2];
        p[o] += (x - q[o]) * keep + (_v.x - x) * shape;
        p[o + 1] += (y - q[o + 1]) * keep + g + (_v.y - y) * shape;
        p[o + 2] += (z - q[o + 2]) * keep + (_v.z - z) * shape;
        q[o] = x; q[o + 1] = y; q[o + 2] = z;
      }
    }
    const caps = this.capsules();
    for (let it = 0; it < 3; it++) {
      // lengths down the columns (the cloth does not stretch) and along the rows
      for (let r = 1; r < rows; r++) for (let c = 0; c < cols; c++) { const i = r * cols + c; this.solve(i - cols, i, this.dv[i], r === 1 ? 0 : .5); }
      for (let r = 1; r < rows; r++) for (let c = 1; c < cols; c++) { const i = r * cols + c; this.solve(i - 1, i, this.dh[i], .5, .7); }
      // the legs push it
      for (let i = cols; i < this.n; i++) for (const [a, b, rad] of caps) this.collide(i, a, b, rad + .012);
    }
    // the seam of a closed tube: its two edge columns are the same points
    if (this.closed) for (let r = 1; r < rows; r++) { const a = r * cols, b = a + cols - 1; for (let d = 0; d < 3; d++) { const m = (p[a * 3 + d] + p[b * 3 + d]) / 2; p[a * 3 + d] = p[b * 3 + d] = m; } }
    // back into the mesh
    _inv.copy(M).invert();
    const pos = mesh.geometry.attributes.position, arr = pos.array;
    for (let i = 0; i < this.n; i++) { _v.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]).applyMatrix4(_inv); arr[i * 3] = _v.x; arr[i * 3 + 1] = _v.y; arr[i * 3 + 2] = _v.z; }
    pos.needsUpdate = true;
    if ((this.frame++ & 1) === 0) mesh.geometry.computeVertexNormals();
  }
  // move i (and j, unless pinned) so their distance is d. wj: share of the move on j's side.
  solve(j, i, d, wj, stretch = 1) {
    const p = this.p, a = j * 3, b = i * 3, dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], len = Math.hypot(dx, dy, dz) || 1e-6;
    if (stretch < 1 && len < d && len > d * stretch) return;   // rows may bunch a little (folds), never stretch
    const diff = (len - d) / len;
    const mi = 1 - wj, mj = wj;
    p[b] -= dx * diff * mi; p[b + 1] -= dy * diff * mi; p[b + 2] -= dz * diff * mi;
    if (mj > 0 && j >= this.cols) { p[a] += dx * diff * mj; p[a + 1] += dy * diff * mj; p[a + 2] += dz * diff * mj; }
  }
  collide(i, a, b, rad) {
    const p = this.p, o = i * 3;
    _ab.subVectors(b, a); const L2 = _ab.lengthSq() || 1e-6;
    _v.set(p[o], p[o + 1], p[o + 2]);
    let t = _a.subVectors(_v, a).dot(_ab) / L2; t = Math.max(0, Math.min(1, t));
    _b.copy(a).addScaledVector(_ab, t);
    const dx = _v.x - _b.x, dy = _v.y - _b.y, dz = _v.z - _b.z, d = Math.hypot(dx, dy, dz);
    if (d >= rad) return;
    if (d < 1e-5) { p[o + 2] += rad; return; }
    const s = rad / d;
    p[o] = _b.x + dx * s; p[o + 1] = _b.y + dy * s; p[o + 2] = _b.z + dz * s;
  }
}
