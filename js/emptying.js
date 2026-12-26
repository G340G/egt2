// =============================================================================
// v41 — RITES OF EMPTYING. Il Bianco is an album that does not exist; the house
// approaches it by emptying things: the body, the self, the group, the sound.
// This module holds the third-person prototype (Tobia's body and an authored
// camera), Tobia's bodily state, the sound of Il Bianco, Aurelio at the table,
// the finger game and the killing at the canal. See ART_DIRECTION.md.
// =============================================================================
import { makePerson, updatePerson } from './rig.js';
import { armAngles } from './expression.js';
import { poseHand, reachArm } from './anatomy.js';
import { bloodTexture, paintDrop, fleshMats } from './flesh.js';
import { ROAD, headBeams } from './drive.js';
import { pillMesh, amberVial, scatter as scatterPills } from './pills.js';
import * as TREES from './trees.js';
import { easeParam } from './pace.js';
import { createPrimoNight } from './primo.js';

export function createEmptying(G) {
  const THREE = G.THREE, cam = G.camera, anchor = G.anchor;
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const soc = () => G.society(), X = () => G.society()?.ext;
  const now = () => G.elapsed();
  const ease = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  const later = (s, fn) => setTimeout(fn, s * 1000 / (G.speed?.() || 1));

  // ---------------------------------------------------------------------------------------------
  // state
  // ---------------------------------------------------------------------------------------------
  let viewThird = true; try { viewThird = localStorage.getItem('epi-view') !== 'first'; } catch (e) {}   // third person is the default view
  const TP = { on: viewThird, mode: 'fp', last: 'fp', pos: V(), look: V(), fov: 60, cut: null, witness: null, speaker: null, speakerUntil: 0, tableT: 0, saved: null, dt: 1 / 60, lx: null, lz: null, idleT: 0, yaw: 0 };
  // what has happened to Tobia's body; it stays
  const BODY = { stain: 0, hand: 0, drank: 0, sickAt: null, sickT: 0, sick: 0, implicated: 0, vomited: false, wet: 0 };
  // Il Bianco: a level that only rises, a hiss bed, and the moments when every sound stops
  const BI = { level: .12, bed: null, nextDrop: 70, drop: 0, nextFrag: 35, dropping: false };
  const RITE = { game: null, gameDone: null, gameDoneAt: null, canal: null, canalDone: false, aurelio: null, tapes: null, smirk: 'no', knife: null };

  // ---------------------------------------------------------------------------------------------
  // Tobia's body. The same articulated rig as everybody in the house: he walks like them.
  // Early 2000s, provincial: a worn olive work jacket over a grey sweatshirt, dark jeans, grey trainers.
  // ---------------------------------------------------------------------------------------------
  const SPEC = { label: 'TOBIA', h: 1.77, w: .93, skin: 0xd4b8a2, hair: ['short', 0x2a2119], top: [0x3f4236, 'jacket', 0x8c8a82], legs: 0x283244, shoes: 0x66625c, f0: 118 };
  let P = null; const stains = []; let bandage = null;
  function body() {
    if (P) return P;
    P = makePerson('tobia', SPEC); P.look = null; P.lookW = 0; P.pose = 'stand'; P.root.visible = false; G.scene.add(P.root);
    // blood that has come out of his nose stays on the front of the sweatshirt
    P.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(P.chestMesh), front = box.max.z + .004, top = box.max.y - .05, cx = (box.min.x + box.max.x) / 2;
    const bm = new THREE.MeshStandardMaterial({ map: paintDrop(0), color: 0x9a6a6a, roughness: .55, transparent: true, opacity: .88, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const spots = [[0, 0, .05], [.025, -.06, .035], [-.02, -.1, .03], [.01, -.16, .045], [-.035, -.2, .028], [.03, -.25, .022], [0, -.31, .038]];
    spots.forEach(([dx, dy, r], i) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 10), bm); m.scale.set(1, 1.5 + (i % 3) * .4, 1); const w = V(cx + dx, top + dy, front); P.chest.worldToLocal(w); m.position.copy(w); m.visible = false; P.chest.add(m); stains.push(m); });
    // a strip of kitchen cloth round the left hand, tied off, with the blood coming through
    const wr = P.arms[1].wr; bandage = new THREE.Group();
    const cloth = new THREE.Mesh(new THREE.CylinderGeometry(.046, .05, .075, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0xcfc8b4, roughness: 1, side: THREE.DoubleSide })); cloth.position.y = -.055; bandage.add(cloth);
    const seep = new THREE.Mesh(new THREE.SphereGeometry(.03, 8, 6), new THREE.MeshStandardMaterial({ color: 0x5a1009, roughness: .6 })); seep.scale.set(1, .7, .35); seep.position.set(0, -.06, .045); bandage.add(seep);
    bandage.visible = false; wr.add(bandage);
    return P;
  }

  // ---------------------------------------------------------------------------------------------
  // the third-person camera: close follow, authored framings, and first person kept for the body
  // ---------------------------------------------------------------------------------------------
  const UP = V(0, 1, 0), E = V(), F = V(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion();
  const headOf = (n) => n?.rig?.head ? n.rig.head.getWorldPosition(V()).add(V(0, .05, 0)) : (n?.object ? n.object.getWorldPosition(V()).setY(1.6) : V());
  function tobiaHead() { const p = anchor.position, s = soc()?.seated; return s ? V(s.x - s.face[0] * .05, 1.2, s.z - s.face[1] * .05) : V(p.x, 1.66, p.z); }
  function zoneObj() { return G.zoneObj(); }
  // the camera never goes through a wall: march from the pivot toward where it wants to be
  function clear(pivot, want, pad = .2) {
    const Z = zoneObj(); if (!Z) return want.clone();
    // above waist height only walls block the lens, not tables, beds or chairs
    const b = Z.bounds, high = Math.min(pivot.y, want.y) > 1.15, S = (Z.solids || []).filter(o => { if (!high) return true; const w = o.maxX - o.minX, d = o.maxZ - o.minZ; return Math.min(w, d) < .6 || Math.max(w, d) > 6.5; });
    const inside = (x, z) => x > b.minX + pad && x < b.maxX - pad && z > b.minZ + pad && z < b.maxZ - pad && !S.some(o => x > o.minX - pad && x < o.maxX + pad && z > o.minZ - pad && z < o.maxZ + pad);
    let ok = 0; const N = 28;
    for (let i = 1; i <= N; i++) { const t = i / N, x = pivot.x + (want.x - pivot.x) * t, z = pivot.z + (want.z - pivot.z) * t; if (!inside(x, z)) break; ok = t; }
    const out = pivot.clone().lerp(want, Math.max(0, ok - .02));
    const roofed = ['home', 'church', 'abattoir', 'cellar', 'darkroom', 'ruin'].includes(G.zoneName());
    if (roofed) out.y = Math.min(out.y, 2.4);
    return out;
  }
  function talkTarget() { const t = G.talkTarget?.(); return t?.object ? t : null; }
  function tableSpeaker() {
    const s = soc(); if (!s?.seated) return null; const H = tobiaHead();
    let best = null, bt = .05;
    for (const p of G.people()) { const r = p.npc.rig; if (!r || !(r.talk > bt)) continue; const d = p.npc.object.getWorldPosition(V()).distanceTo(H); if (d < 5) { best = p.npc; bt = r.talk; } }
    return best;
  }
  function pickMode() {
    if (FIND.on) return FIND.on.third ? 'find' : 'fp';
    if (RITE.plugs && ['fall', 'wake'].includes(RITE.plugs.phase)) return 'fp';
    if (RITE.game?.phase === 'beer') return 'fp';   // the cutscene holds its own camera
    if (RITE.game?.phase === 'play' || RITE.game?.shot) return 'game';
    if (!TP.on) return 'fp';
    if (G.subjective()) return 'fp';          // cinematics, the death fall, documents, reflexes
    if (G.bleeding()) return 'fp';            // a nosebleed is lived from inside
    if (BODY.sickT > 0) return 'sick';
    if (TP.witness) return 'witness';
    if (TP.cut && now() < TP.cut.until) return 'cut';
    if (talkTarget()) return 'talk';
    if (soc()?.seated) return 'table';
    return 'follow';
  }
  function desired(mode) {
    cam.getWorldPosition(E); cam.getWorldDirection(F);
    const fl = V(F.x, 0, F.z); if (fl.lengthSq() < 1e-5) fl.set(0, 0, -1); fl.normalize();
    const right = V(-fl.z, 0, fl.x), base = anchor.position, H = tobiaHead();
    if (mode === 'table' && !soc()?.seated) mode = 'follow';
    if (mode === 'talk' && !talkTarget()) mode = 'follow';
    if (mode === 'cut' && !TP.cut) mode = 'follow';
    if (mode === 'witness' && !TP.witness) mode = 'follow';
    if (mode === 'find') { if (FIND.on) return findCam(); mode = 'follow'; }
    if (mode === 'game' && !RITE.game) mode = 'follow';
    if (mode === 'follow' || mode === 'sick') {
      // v59: the frame follows the space. How much room there is round Tobia (six probes against the walls, and
      // whether there is a sky) sets how far back the lens sits: tight over the shoulder in a corridor or the
      // dark room, further back and higher on the plain, where he is a small upright thing in the fog. Standing
      // still out there, the camera keeps drifting back until the land takes the frame.
      const zn = G.zoneName(), sky = !['home', 'church', 'abattoir', 'cellar', 'darkroom', 'ruin'].includes(zn);
      if ((TP.probeT = (TP.probeT || 0) - TP.dt) <= 0) {
        TP.probeT = .25; let sum = 0; const o = V(base.x, 1.5, base.z);
        for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, q = clear(o, o.clone().add(V(Math.sin(a) * 7, 0, Math.cos(a) * 7)), .15); sum += Math.hypot(q.x - o.x, q.z - o.z); }
        TP.roomRaw = THREE.MathUtils.clamp((sum / 6 - 1.4) / 4.6, 0, 1) * (sky ? 1 : .7) + (sky ? .3 : 0);
      }
      TP.room = (TP.room ?? .5) + ((TP.roomRaw ?? .5) - (TP.room ?? .5)) * Math.min(1, TP.dt * .7);
      const mv = TP.lastBase ? Math.hypot(base.x - TP.lastBase.x, base.z - TP.lastBase.z) / Math.max(TP.dt, 1e-3) : 0; TP.lastBase = base.clone();
      TP.still = mv < .25 ? (TP.still || 0) + TP.dt : Math.max(0, (TP.still || 0) - TP.dt * 3);
      const r = Math.min(1.3, TP.room), linger = sky && zn !== 'provinciale' ? THREE.MathUtils.smoothstep(TP.still, 3, 12) : 0, dark = zn === 'darkroom' ? 1 : 0;
      const pitch = Math.asin(THREE.MathUtils.clamp(F.y, -1, 1));
      const dist = (mode === 'sick' ? 1.3 : THREE.MathUtils.lerp(1.2, 3.4, r) + linger * 1.6 - dark * .15 - (mv > 3 ? .25 : 0)) + Math.max(0, -pitch) * .35;
      const h = THREE.MathUtils.lerp(1.62, 2.2, Math.min(1, r)) + linger * .45 + Math.max(0, -pitch) * .75 - Math.max(0, pitch) * .55;
      const side = THREE.MathUtils.lerp(.3, .5, Math.min(1, r));
      const pivot = V(base.x + right.x * side, h, base.z + right.z * side);
      const pos = clear(V(base.x, h, base.z), pivot.clone().addScaledVector(fl, -dist));
      const fov = THREE.MathUtils.lerp(52, 62, Math.min(1, r)) + linger * 4 - dark * 4;
      return { pos, look: E.clone().addScaledVector(F, 7).addScaledVector(right, .3).add(V(0, -linger * .6, 0)), fov, rate: 10 - linger * 7 };
    }
    if (mode === 'table') {
      const s = soc().seated, T = G.seats(), f = V(s.face[0], 0, s.face[1]), perp = V(-f.z, 0, f.x), c = V(T.top[0], T.topY, T.top[1]);
      const sp = TP.speaker && now() < TP.speakerUntil && TP.speaker.object?.visible ? TP.speaker : null;
      if (sp) {   // over his shoulder, on whoever is speaking
        const N = headOf(sp), dir = N.clone().sub(H).setY(0).normalize(), side = V(-dir.z, 0, dir.x), sgn = side.dot(c.clone().sub(H)) > 0 ? -1 : 1;
        return { pos: clear(H, H.clone().addScaledVector(dir, -.78).addScaledVector(side, .36 * sgn).add(V(0, .14, 0))), look: N.clone().lerp(H, .12), fov: 38, rate: 2.2, key: 'sp' + sp.name };
      }
      // the establishing frame: Tobia small at his end of the table, inside its lines; it closes in, slowly
      TP.tableT += TP.dt;
      const sgn = perp.dot(V(0, 0, 0).sub(c)) > 0 ? 1 : -1;
      const pos = clear(H, H.clone().addScaledVector(f, -1.5).addScaledVector(perp, 1.2 * sgn).setY(1.95));
      return { pos, look: H.clone().lerp(c, .5).setY(.98), fov: Math.max(38, 47 - TP.tableT * .3), rate: 1.1, key: 'est' };
    }
    if (mode === 'talk') {
      const n = talkTarget(), N = headOf(n), dir = N.clone().sub(H).setY(0); if (dir.lengthSq() < 1e-4) dir.copy(fl); dir.normalize();
      const side = V(-dir.z, 0, dir.x);
      return { pos: clear(H, H.clone().addScaledVector(dir, -.85).addScaledVector(side, .42).add(V(0, .1, 0))), look: H.clone().lerp(N, .86), fov: 40, rate: 3, key: 'talk' + n.name };
    }
    if (mode === 'cut') {
      const O = TP.cut.at.clone(), dir = O.clone().sub(base).setY(0); if (dir.lengthSq() < 1e-4) dir.copy(fl); dir.normalize();
      const side = V(-dir.z, 0, dir.x);
      // from his side of the thing, just over his hand, looking down at it
      const pos = clear(V(base.x, 1.5, base.z), O.clone().addScaledVector(dir, -.5).addScaledVector(side, .14).setY(Math.max(O.y + .48, .62)));
      return { pos, look: O, fov: 38, rate: 3.5, key: 'cut' + TP.cut.id };
    }
    if (mode === 'witness') {
      const W = TP.witness.at.clone(), dir = W.clone().sub(base).setY(0).normalize(), side = V(-dir.z, 0, dir.x);
      const pos = clear(V(base.x, 1.45, base.z), V(base.x, 1.42, base.z).addScaledVector(dir, -1.0).addScaledVector(side, .55));
      return { pos, look: W.clone().setY(TP.witness.y ?? .95), fov: TP.witness.fov || 28, rate: 1.4, key: 'wit' };
    }
    if (mode === 'game') {
      // v60: every shot of the game is on the axis of the hand, symmetrical: the spread fingers in the middle of the
      // frame, the gaps running straight away from the lens, the one light falling on them from above. Close and
      // steep while Tobia plays; wider while he watches, so the face of the one whose hand it is sits at the top.
      const g = RITE.game, P = (g.phase === 'play' || g.phase === 'after') ? g.pn?.rig : g.turn === 'g' ? g.gn?.rig : g.fn?.rig;
      const F = P && P._clothF !== undefined ? handFrame(P) : null;
      if (!F) { const at = g.camAt || g.handAt || H; return { pos: clear(H, at.clone().add(V(0, .9, 0)).addScaledVector(g.camFrom || V(0, 0, 1), .7)), look: at.clone(), fov: 34, rate: 2.5, key: 'game0' }; }
      if (g.phase === 'play' || (g.phase === 'after' && g.cut && g.t < 3)) {
        // v65: the lens looks at the fingers, not at the wrist, and leaves room under their tips for the beat
        const pos = F.mid.clone().addScaledVector(F.fwd, .4).add(V(0, .46, 0));
        return { pos, look: F.mid.clone().addScaledVector(F.fwd, .06), fov: 36, rate: 8, key: 'gameplay' };
      }
      const pos = F.mid.clone().addScaledVector(F.fwd, 1.05).add(V(0, .62, 0));
      return { pos, look: F.mid.clone().addScaledVector(F.fwd, -.28).add(V(0, .2, 0)), fov: 30, rate: 3, key: 'game' + (g.turn || '') };
    }
    return null;
  }

  // ---------------------------------------------------------------------------------------------
  // per frame: the body, the mode, Il Bianco, the rites
  // ---------------------------------------------------------------------------------------------
  function update(dt) {
    TP.dt = dt;
    const Pb = body(), p = anchor.position;
    const jump = TP.lx === null ? 0 : Math.hypot(p.x - TP.lx, p.z - TP.lz); TP.lx = p.x; TP.lz = p.z;
    const moved = jump > 1.2 ? 0 : jump, s = soc()?.seated;
    cam.getWorldDirection(F); const eyeYaw = Math.atan2(F.x, F.z);
    const drv = RITE.hospital?.phase === 'drive' ? G.car?.()?.car : null;
    if (drv) { drv.updateMatrixWorld(true); Pb.root.position.copy(V(-.42, .02, .62).applyMatrix4(drv.matrixWorld)); Pb.root.rotation.set(0, drv.rotation.y + Math.PI, 0); Pb.pose = 'sit'; TP.idleT = 0; }
    else if (s) { Pb.root.position.set(s.x + s.face[0] * .06, 0, s.z + s.face[1] * .06); Pb.root.rotation.y = Math.atan2(s.face[0], s.face[1]); Pb.root.rotation.z = 0; Pb.pose = 'sit'; TP.idleT = 0; }
    else {
      Pb.root.position.set(p.x, 0, p.z);
      // v59: he walks where he is going. The body turns to the direction of travel (a step sideways or back is
      // a turn, not a slide), with hysteresis so a stop is a stop; standing, he turns to where the camera looks
      // only when it looks well away; and he leans into a turn a little, more when running.
      const sp = moved / Math.max(dt, 1e-3); TP.mv = (TP.mv ?? 0) + (sp - (TP.mv ?? 0)) * Math.min(1, dt * 8);
      const walking = TP.walking ? TP.mv > .14 : TP.mv > .32; TP.walking = walking;
      let want = eyeYaw;
      if (walking && jump > 1e-4) { const hx = p.x - (TP.px ?? p.x), hz = p.z - (TP.pz ?? p.z); if (Math.hypot(hx, hz) > 1e-4) TP.head = Math.atan2(hx, hz); want = TP.head ?? eyeYaw; }
      TP.px = p.x; TP.pz = p.z;
      let dy = want - Pb.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      if (walking || Math.abs(dy) > .7) Pb.root.rotation.y += dy * Math.min(1, dt * (walking ? (TP.mv > 2.6 ? 9 : 6.5) : 3));
      const bank = walking ? THREE.MathUtils.clamp(-dy * TP.mv * .05, -.09, .09) : 0; Pb.root.rotation.z += (bank - Pb.root.rotation.z) * Math.min(1, dt * 6);
      TP.idleT = walking ? 0 : TP.idleT + dt;
      // the sceptic stands with his arms folded; once he has taken part, his arms hang
      Pb.pose = now() < (TP.reachUntil || 0) ? 'reach' : TP.idleT > 1.6 && BODY.implicated < 1 && !BODY.hand && TORCH.k < .01 && !TORCH.want ? 'fold' : 'stand';
    }
    Pb.extWalk = { on: !s && !drv && moved / Math.max(dt, 1e-3) > .3, dist: s || drv ? 0 : moved };
    findTick(dt, Pb);   // v60: the find takes the body over
    Pb.tremble = BODY.hand ? .5 : (BODY.sick > 0 ? 1 : 0);
    torchWant(!!(s || drv || FIND.on)); if (!s && !drv) wadeTick(dt, Pb); waterTick(dt); TORCH.walk = Pb.extWalk.on ? (TORCH.walk || 0) + moved : TORCH.walk;
    Pb.holdArm = TORCH.k > .3 ? 0 : -1; Pb.holdShape = 'hold';
    updatePerson(Pb, dt, now(), cam.getWorldPosition(V()));
    torchArm(Pb, dt);
    findHands(dt, Pb);
    if (RITE.game?.tobiaArms) RITE.game.tobiaArms(Pb, dt);
    if (RITE.drown?.pose) RITE.drown.pose(Pb, dt);
    if (drv) driveArms(Pb, drv);
    if (BODY.sickT > 0) { const k = Math.sin(Math.min(1, (6 - BODY.sickT) / 1.2) * Math.PI / 2) * (BODY.sickT < 1 ? BODY.sickT : 1); Pb.spine.rotation.x += .95 * k; Pb.head.rotation.x = Pb.head.rotation.x * (1 - k) + .35 * k; }
    // the body remembers
    const nStain = Math.round(Math.min(1, BODY.stain) * stains.length); stains.forEach((m, i) => { m.visible = i < nStain; });
    if (bandage) bandage.visible = BODY.hand > 0;
    if (G.bleeding() && !TP.wasBleeding) { BODY.stain = Math.min(1, BODY.stain + .3); raise(.03); }
    TP.wasBleeding = G.bleeding();
    // the mode
    const mode = pickMode();
    if (mode !== TP.mode) { TP.last = TP.mode; TP.mode = mode; TP.snap = true; if (mode === 'table') TP.tableT = 0; }
    if (mode === 'table') { const sp = tableSpeaker(); if (sp && sp !== TP.speaker && now() > TP.speakerUntil - 1.2) { TP.speaker = sp; TP.speakerUntil = now() + 3.2; } }
    if (TP.witness && now() > TP.witness.until) TP.witness = null;
    biancoTick(dt); bodyTick(dt); gameTick(dt); canalTick(dt); smirkTick(); canalReportTick(); hospitalTick(dt); plugsTick(dt);
  }

  // ---------------------------------------------------------------------------------------------
  // v52: Tobia's torch. A 1970s two-D-cell metal torch, in his right hand when it is on and in his
  // jacket pocket when it is off. Switching on: the hand goes to the pocket, comes out with it, raises it,
  // and only then does it light. Switching off: the light goes, then the torch goes back in the pocket.
  // Anything that needs both hands (sitting at the table, the wheel, the knife game, carrying Lorenzo,
  // being sick) puts it away first, and it comes back out after.
  // ---------------------------------------------------------------------------------------------
  const TORCH = { k: 0, want: false, lit: 0, mesh: null, lens: null, beam: null, glass: null, hidden: false };
  // carried low at his side the way a torch is carried: arm down and a little forward, thumb forward, the barrel
  // coming out of the fist on the thumb side
  const POCKET = { shX: .12, shZ: -.02, elX: -.62, wrX: .25, wrY: 0, wrZ: 0 }, HELD = { shX: -.3, shZ: .08, elX: -.55, wrX: 0, wrY: -1.3, wrZ: -.55 };   // v63: neutral forearm, palm to the thigh, thumb (and barrel) forward TORCH.HELD = HELD; TORCH.POCKET = POCKET;
  function torchMesh() {
    if (TORCH.mesh) return TORCH.mesh;
    const g = new THREE.Group();
    const chrome = new THREE.MeshStandardMaterial({ color: 0x8c8a84, roughness: .32, metalness: .85 }), black = new THREE.MeshStandardMaterial({ color: 0x1b1a18, roughness: .55, metalness: .4 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(.0155, .0155, .17, 14), chrome); body.rotation.x = Math.PI / 2; body.position.z = -.015; g.add(body);
    for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(.016, .0018, 4, 14), black); r.position.z = -.07 + i * .014; g.add(r); }   // the knurled grip
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(.019, .017, .016, 14), black); cap.rotation.x = Math.PI / 2; cap.position.z = -.108; g.add(cap);
    const sw = new THREE.Mesh(new THREE.BoxGeometry(.009, .007, .022), black); sw.position.set(0, .0165, .03); g.add(sw);   // the slide switch, under the thumb
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(.027, .018, .035, 14), chrome); neck.rotation.x = Math.PI / 2; neck.position.z = .087; g.add(neck);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(.028, .028, .022, 16), chrome); head.rotation.x = Math.PI / 2; head.position.z = .115; g.add(head);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(.024, 18), new THREE.MeshBasicMaterial({ color: 0x2a2a26, toneMapped: false })); glass.position.z = .1265; g.add(glass);
    const lens = new THREE.Object3D(); lens.position.z = .135; g.add(lens);
    // the beam you can see in the damp night air: a faint cone out of the lens
    const cone = (r, L) => { const q = new THREE.ConeGeometry(r, L, 24, 6, true); q.translate(0, -L / 2, 0);   // brightest at the lens, nothing at the far end (additive: black is clear)
      const P = q.attributes.position, col = []; for (let i = 0; i < P.count; i++) { const f = Math.pow(1 - Math.min(1, -P.getY(i) / L), 2.2); col.push(f, f * .95, f * .85); }
      q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); q.rotateX(-Math.PI / 2); return q; };
    const bm = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const beam = new THREE.Mesh(cone(.55, 3.4), bm), beam2 = new THREE.Mesh(cone(.28, 2.6), bm); beam.add(beam2);
    beam.position.z = .13; beam.renderOrder = 3; g.add(beam);
    g.traverse(o => { if (o.isMesh && o !== beam) o.castShadow = true; });
    g.visible = false; G.scene.add(g);
    Object.assign(TORCH, { mesh: g, lens, beam, glass }); return g;
  }
  function torchWant(seatedOrDriving) {
    const H = RITE.hospital?.phase, busy = seatedOrDriving || !!RITE.game || H === 'carry' || H === 'left' || H === 'drive' || BODY.sickT > 0 || !!G.wardInside?.();
    TORCH.want = !!G.torchOn?.() && !busy;
  }
  const sm = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  function torchArm(Pb, dt) {
    const m = torchMesh(), on = !!G.torchOn?.();
    // off first, then away; out first, then on
    if (TORCH.want) TORCH.k = Math.min(1, TORCH.k + dt / .75); else if (TORCH.lit < .05) TORCH.k = Math.max(0, TORCH.k - dt / .65);
    const tl = TORCH.want && on && TORCH.k > .97 ? 1 : 0;
    TORCH.lit += (tl - TORCH.lit) * Math.min(1, dt * (tl ? 9 : 30)); if (TORCH.lit < .01) TORCH.lit = 0;
    const k = TORCH.k;
    if (k <= 0) { m.visible = false; return; }
    const A = Pb.arms[0], a = sm(k / .38), b = sm((k - .38) / .62);
    // the gaze pitch: the torch goes where he looks
    cam.getWorldDirection(F); const pitch = Math.asin(Math.max(-1, Math.min(1, F.y)));
    const sway = Pb.extWalk?.on ? Math.sin((TORCH.walk || 0) / 1.12 * Math.PI) * .09 : 0;   // the arm still swings a little with the stride
    const H2 = { ...HELD, shX: HELD.shX - Math.max(-.5, Math.min(.6, pitch)) * .6 + sway * b };
    const tgt = k <= .38 ? POCKET : Object.fromEntries(Object.keys(POCKET).map(q => [q, POCKET[q] + (H2[q] - POCKET[q]) * b]));
    const w = k <= .38 ? a : 1, mx = (c, t) => c + (t - c) * w;
    A.sh.rotation.x = mx(A.sh.rotation.x, tgt.shX); A.sh.rotation.z = mx(A.sh.rotation.z, tgt.shZ); A.sh.rotation.y = mx(A.sh.rotation.y, 0);
    A.el.rotation.x = mx(A.el.rotation.x, tgt.elX); A.wr.rotation.x = mx(A.wr.rotation.x, tgt.wrX); A.wr.rotation.y = mx(A.wr.rotation.y, tgt.wrY); A.wr.rotation.z = mx(A.wr.rotation.z, tgt.wrZ);
    // in the hand (out of the pocket from a third of the way), the barrel through the fist. v63: the barrel
    // lies across the palm inside the curled fingers, thumb wrapped over it, and comes out on the thumb
    // side (it used to come out of the little-finger side, which made the hand look put on backwards);
    // where he aims it, the wrist turns the fist to the beam, the beam is not swung out of the fist
    m.visible = k > .3;
    Pb.root.updateMatrixWorld(true);
    const sd = A.sd, ang = 15 * Math.PI / 180, barrelL = V(-sd * Math.cos(ang), -Math.sin(ang), 0);
    const qW = A.wr.getWorldQuaternion(new THREE.Quaternion()), barrelW = barrelL.clone().applyQuaternion(qW).normalize();
    const fwd = V(Math.sin(Pb.root.rotation.y), 0, Math.cos(Pb.root.rotation.y));
    const aim = cam.getWorldPosition(V()).addScaledVector(F, 9).sub(A.wr.getWorldPosition(V())).normalize(); if (aim.dot(fwd) < .2) aim.copy(fwd);
    const want = barrelW.clone().lerp(aim, (TORCH.aimW ?? .35) * b).normalize();
    // a heavy metal thing in a loose hand: the beam lags a turn and settles, it does not snap
    if (!TORCH.dir || k < .32) TORCH.dir = want.clone(); else TORCH.dir.lerp(want, 1 - Math.exp(-dt * 11)).normalize();
    { const fix = new THREE.Quaternion().setFromUnitVectors(barrelW, TORCH.dir), lim = 1.3, an = 2 * Math.acos(Math.min(1, Math.abs(fix.w)));
      const w2 = b * (an > lim ? lim / an : 1); fix.slerp(new THREE.Quaternion(), 1 - w2);   // only as far as a wrist turns
      const qP = A.wr.parent.getWorldQuaternion(new THREE.Quaternion()); A.wr.quaternion.copy(qP.invert().multiply(fix.multiply(qW))); A.wr.updateMatrixWorld(true); }
    poseHand(A.H, 'hold', 1, dt, sd);
    const grip = V(0, -.078, -.032).applyMatrix4(A.wr.matrixWorld), axis = barrelL.clone().transformDirection(A.wr.matrixWorld);
    // the knurled grip (z -.07 to 0 on the barrel) is what the fingers close on
    m.position.copy(grip).addScaledVector(axis, .035); m.lookAt(m.position.clone().add(axis));
    TORCH.dir.copy(axis);
    TORCH.glass.material.color.setHex(TORCH.lit > .5 ? 0xfff4dc : 0x2a2a26);
    TORCH.beam.material.opacity = .05 * TORCH.lit;
  }

  // render-time only: the eye (the game's camera) stays where it is for every system; only the
  // picture is taken from somewhere else, and everything is put back after the frame
  function renderPre() {
    const mode = TP.mode, Pb = body();
    TP.saved = null;
    if (TP.shot || TP.dbgShot) {   // v62: a held cutscene shot, in the world, whatever the lens mode; the eye's own lights stay off
      const S = TP.dbgShot || TP.shot, sv = TP.saved = { pos: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov, kids: [] }, L = G.camKids();
      worldShot(S.pos, S.look, S.fov, S.roll || 0); cam.updateMatrixWorld(true);
      Pb.root.visible = !S.hide; Pb.head.visible = !S.hide; if (TORCH.mesh) TORCH.mesh.visible = !!TP.dbgShot && !S.hide && TORCH.k > .3;   // (a test shot keeps it, to look at the grip)
      for (const c of cam.children) { sv.kids.push([c, c.position.clone(), c.visible]); if (c === L.torch || c === L.torch?.target || L.hide.includes(c)) c.visible = false; else if (c === L.fill) { sv.fillI = c.intensity; c.intensity *= .3; } }
      return;
    }
    if (mode === 'fp') {
      if (FIND.on && !FIND.on.third) eyeHold();
      Pb.root.visible = false; if (TORCH.mesh) TORCH.mesh.visible = false;   // the eye's own torch is the camera's
      const Hd = RITE.hospital;
      if (Hd?.phase === 'drive') {   // his own body at the wheel: from his eyes, no head; in the held shots, all of him
        Pb.root.visible = true; Pb.head.visible = !!Hd.shot;
        const L = G.camKids(); TP.saved = { fovOnly: cam.fov, kids: cam.children.map(c => [c, c.visible]) };
        for (const c of cam.children) if (c !== L.fill && (Hd.shot || L.hide.includes(c) || c === L.torch || c === L.torch?.target)) c.visible = false;   // no torch in the car: the dashboard lights his hands
        if (Hd.shot) { cam.fov = Hd.shot.kind === 'hands' ? 44 : 30; cam.updateProjectionMatrix(); }
        return;
      }
      if (BODY.hand > 0 || BODY.sick > 0) { // a hand that will not keep still is felt in the eye too
        TP.saved = { tremor: true, rx: cam.rotation.x, rz: cam.rotation.z };
        const a = (BODY.hand ? .0016 : 0) + BODY.sick * .006, t = now();
        cam.rotation.x += Math.sin(t * 23.1) * a; cam.rotation.z += Math.sin(t * 17.3 + 1) * a * .7;
      }
      return;
    }
    const D = TP.debugCam ? { ...TP.debugCam, key: 'dbg' } : desired(mode); if (!D) return;   // debugCam: a test's fixed lens
    const key = mode + (D.key || '');
    if (TP.snap || key !== TP.key || TP.pos.distanceTo(D.pos) > 6) { TP.pos.copy(D.pos); TP.look.copy(D.look); TP.fov = D.fov; TP.snap = false; }
    else { const k = 1 - Math.exp(-TP.dt * D.rate); TP.pos.lerp(D.pos, k); TP.look.lerp(D.look, k); TP.fov += (D.fov - TP.fov) * k; }
    TP.key = key;
    const sv = TP.saved = { pos: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov, kids: [] };
    cam.position.copy(TP.pos).sub(anchor.position);
    M4.lookAt(TP.pos, TP.look, UP); cam.quaternion.setFromRotationMatrix(M4);
    if (Math.abs(cam.fov - TP.fov) > .01) { cam.fov = TP.fov; cam.updateProjectionMatrix(); }
    cam.updateMatrixWorld(true);
    Pb.root.visible = true;
    const hp = Pb.head.getWorldPosition(V());
    Pb.head.visible = mode !== 'game' || RITE.game?.phase !== 'play'; if (TP.pos.distanceTo(hp) < .5) Pb.head.visible = false;
    // what he holds and the torch: in his hands, not floating where the eye used to be
    const L = G.camKids(), hand = Pb.arms[0].wr.getWorldPosition(V()), fwd = TP.look.clone().sub(hand).normalize();
    for (const c of cam.children) {
      sv.kids.push([c, c.position.clone(), c.visible]);
      if (L.hide.includes(c)) { c.visible = false; continue; }
      if (TP.key === 'gamegameplay' && (c === L.torch || c === L.fill || c.isLight)) { c.visible = false; continue; }   // v50: no torch or lens fill a hand's length from the fingers
      if (c === L.torch) { sv.torchI = c.intensity; c.intensity *= TORCH.lit; c.position.copy(cam.worldToLocal(TORCH.mesh?.visible ? TORCH.lens.getWorldPosition(V()) : hand.clone().addScaledVector(fwd, .1))); continue; }   // v52: the beam comes out of the torch in his hand, or not at all
      if (c === L.fill && !TORCH.lit) { sv.fillI = c.intensity; c.intensity *= .45; continue; }
      if (c === L.torch.target) { c.position.copy(cam.worldToLocal(TORCH.mesh?.visible && TORCH.dir ? TORCH.lens.getWorldPosition(V()).addScaledVector(TORCH.dir, 10) : E.clone().addScaledVector(F, 8))); continue; }   // v53: the light goes where the torch points
      if (c === L.fill) continue;   // the soft fill stays with the lens: it lets his back read in the dark
      c.position.copy(cam.worldToLocal(hand.clone().addScaledVector(fwd, .12)));
    }
    if (L.torch) { L.torch.updateMatrixWorld(true); L.torch.target.updateMatrixWorld(true); }
    occlusion(sv, mode);
  }
  // somebody standing between the lens and Tobia fades to a ghost for the frame (never the person he is talking to)
  const occ = new Map();
  function occlusion(sv, mode) {
    sv.faded = [];
    if (mode === 'game') return;
    const Z = zoneObj(); if (!Z) return;
    const H = mode === 'witness' && TP.witness ? TP.witness.at.clone().setY(1.1) : tobiaHead(), C = TP.pos;
    const sx = H.x - C.x, sz = H.z - C.z, L2 = sx * sx + sz * sz, Ln = Math.sqrt(L2); if (Ln < .3) return;
    const keep = new Set([talkTarget(), TP.speaker].filter(Boolean));
    if (RITE.canal) { const A = X()?.npcOf(RITE.canal.a), B = X()?.npcOf(RITE.canal.b); if (mode === 'witness') { keep.add(A); keep.add(B); } }
    if (RITE.ditch?.who && RITE.ditch.phase !== 'done') for (const k of RITE.ditch.who) keep.add(X()?.npcOf(k));
    const tr = performance.now(), dt = Math.min(.1, (tr - (occlusion.last || tr)) / 1000); occlusion.last = tr;   // real time: a fade is for the eye
    for (const n of Z.interactables) {
      if (n.type !== 'npc' || !n.object?.visible || keep.has(n)) { if (occ.has(n)) occ.get(n).k = 1; continue; }
      const o = n.object.position, t = ((o.x - C.x) * sx + (o.z - C.z) * sz) / L2;
      const along = t * Ln, px = C.x + sx * t - o.x, pz = C.z + sz * t - o.z, perp = Math.hypot(px, pz);
      const blocks = along > -.2 && along < Ln - .35 && perp < .5;
      let r = occ.get(n); if (!r) { if (!blocks) continue; r = { k: 1 }; occ.set(n, r); }
      r.k += ((blocks ? .18 : 1) - r.k) * Math.min(1, dt * 9);
      if (r.k > .985) { occ.delete(n); continue; }
      n.object.traverse((m) => {
        if (!m.isMesh || !m.visible) return;
        for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
          if (!mat || mat._occ) continue; mat._occ = true;
          sv.faded.push([mat, mat.transparent, mat.opacity, mat.depthWrite]);
          mat.transparent = true; mat.opacity = mat.opacity * r.k; mat.depthWrite = r.k > .6;
        }
      });
    }
  }
  function renderPost() {
    const sv = TP.saved; if (!sv) return; TP.saved = null;
    if (sv.tremor) { cam.rotation.x = sv.rx; cam.rotation.z = sv.rz; return; }
    if (sv.fovOnly !== undefined) { cam.fov = sv.fovOnly; cam.updateProjectionMatrix(); for (const [c, v] of sv.kids || []) c.visible = v; return; }
    cam.position.copy(sv.pos); cam.quaternion.copy(sv.q);
    if (cam.fov !== sv.fov) { cam.fov = sv.fov; cam.updateProjectionMatrix(); }
    for (const [c, pos, vis] of sv.kids) { c.position.copy(pos); c.visible = vis; }
    { const L = G.camKids(); if (sv.torchI !== undefined) L.torch.intensity = sv.torchI; if (sv.fillI !== undefined) L.fill.intensity = sv.fillI; }
    for (const [mat, tr, op, dw] of sv.faded || []) { mat.transparent = tr; mat.opacity = op; mat.depthWrite = dw; delete mat._occ; }
    body().head.visible = true;
  }
  // a hand reaching for a thing: a close shot of the thing, for a moment, then back
  function cutaway(item) {
    if (!TP.on || !item || item.type === 'npc' || item.type === 'door') return;
    const at = item.object?.parent ? item.object.getWorldPosition(V()) : item.point ? V().copy(item.point) : null; if (!at) return;
    TP.cut = { at, id: item.id || '', until: now() + 2.4 }; TP.reachUntil = now() + 1.6;
  }
  function setThird(on) { TP.on = !!on; try { localStorage.setItem('epi-view', on ? 'third' : 'first'); } catch (e) {} TP.snap = true; G.toast?.(on ? 'THIRD PERSON — V FOR FIRST PERSON' : 'FIRST PERSON — V FOR THIRD'); }

  // ---------------------------------------------------------------------------------------------
  // Il Bianco: hiss, a fragment from nowhere, and the moments when every sound stops
  // ---------------------------------------------------------------------------------------------
  function raise(v) { BI.level = Math.min(1, BI.level + v); }
  function bed() {
    const A = G.audio(); if (!A?.ctx || !A.ready || !A.master) return null; if (BI.bed) return BI.bed;
    const ctx = A.ctx, L = ctx.sampleRate * 4, buf = ctx.createBuffer(1, L, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * (.6 + .4 * Math.sin(i / L * Math.PI * 2 * 7));
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2400;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7200;
    const g = ctx.createGain(); g.gain.value = 0;
    const lfo = ctx.createOscillator(); lfo.frequency.value = .53; const lg = ctx.createGain(); lg.gain.value = 900; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();   // wow and flutter
    src.connect(hp); hp.connect(lp); lp.connect(g); g.connect(A.master); src.start();
    BI.bed = { g, ctx }; return BI.bed;
  }
  function fragment() {
    const A = G.audio(); if (!A?.ctx || !A.ready) return; const pan = (Math.random() - .5) * 1.6, v = .012 + BI.level * .02;
    [196, 233, 220, 175].forEach((f, i) => later(i * .55, () => A.mechanicalTone(f * .944, f * .93, .62, 'triangle', v, pan)));
    later(4 * .55, () => A.mechanicalNoise(1.1, 700, .6, v * 1.6, pan));   // the fifth note is breath
  }
  // every sound in the world stops for a second; then it comes back as if nothing happened. The music does not
  // (v68): on the beats of the knife game it went off and on like a bad contact
  function dropOut(sec = 1.2) {
    const A = G.audio(); if (!A?.ctx || !A.master || BI.dropping) return; BI.dropping = true;
    const t = A.ctx.currentTime, g = A.master.gain, keep = A.effectsLevel();
    g.cancelScheduledValues(t); g.setValueAtTime(Math.max(.0001, g.value), t); g.exponentialRampToValueAtTime(.0001, t + .04);
    later(sec, () => { const t2 = A.ctx.currentTime; g.cancelScheduledValues(t2); g.setValueAtTime(.0001, t2); g.exponentialRampToValueAtTime(Math.max(.0002, keep), t2 + .25); BI.dropping = false; });
    BI.lastDrop = now();
  }
  function biancoTick(dt) {
    const B = bed(); if (B) easeParam(B.g.gain, BI.dropping ? 0 : .004 + BI.level * .03, B.ctx, .4);
    if (!G.running()) return;
    BI.nextFrag -= dt; BI.nextDrop -= dt;
    if (BI.nextFrag <= 0) { BI.nextFrag = 80 - BI.level * 50 + Math.random() * 40; fragment(); }
    if (BI.nextDrop <= 0) { BI.nextDrop = 150 - BI.level * 110 + Math.random() * 60; if (BI.level > .2 && !G.subjective()) dropOut(.8 + BI.level * 1.1); }
  }

  // ---------------------------------------------------------------------------------------------
  // the body after the glass: sickness, and the house reading it
  // ---------------------------------------------------------------------------------------------
  function bodyTick(dt) {
    if (BODY.sickT > 0) { BODY.sickT -= dt; BODY.sick = Math.max(BODY.sick, .7); if (BODY.sickT <= 0) BODY.sick = .25; }
    else if (BODY.sick > 0) BODY.sick = Math.max(0, BODY.sick - dt * .004);
    if (BODY.sickAt !== null && now() > BODY.sickAt && G.canAct() && !BODY.vomited) vomit();
  }
  function vomit() {
    BODY.vomited = true; BODY.sickAt = null; BODY.sickT = 6; raise(.08);
    const A = G.audio(); [0, 1.4, 2.6].forEach((t, i) => later(t, () => { A?.mechanicalNoise(.5 + i * .1, 260, .7, .16, 0); A?.mechanicalTone(140, 70, .45, 'sawtooth', .03, 0); }));
    G.peril?.shake?.(.25);
    later(2.7, () => {   // what comes out stays on the floor where he was
      const Z = zoneObj(); if (!Z) return; const p = anchor.position; cam.getWorldDirection(F); F.y = 0; F.normalize();
      const m = new THREE.Mesh(new THREE.CircleGeometry(.32, 18), new THREE.MeshStandardMaterial({ map: splashTex('vomit'), transparent: true, roughness: .35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
      m.rotation.x = -Math.PI / 2; m.position.set(p.x + F.x * .55, .012, p.z + F.z * .55); m.scale.set(1.2, .8, 1); Z.group.add(m);
    });
    if (G.zoneName() === 'home') later(5, () => {
      const pr = X()?.present?.().filter(q => q.key !== 'primo') || []; if (!pr.length) return;
      const by = { faithful: [], carers: [], doubters: [] }; pr.forEach(q => { const c = X().circle(q.key); if (c) by[c].push(q.key); });
      const R = { faithful: (k) => `(${X().nm(k)} watches you empty yourself onto the floor, and nods, slowly, as if you had answered something.)`, carers: (k) => `(${X().nm(k)} brings a cloth and kneels in it without looking at your face.)`, doubters: (k) => `${X().nm(k).toUpperCase()}: Grappa and that tape. Bravo.` };
      const c = ['faithful', 'carers', 'doubters'].find(c => by[c].length); if (!c) return; const k = by[c][0];
      G.line(R[c](k)); X().affect(k, c === 'faithful' ? { t: .4 } : c === 'carers' ? { t: .3 } : { g: .2 }, c === 'faithful' ? 'You emptied yourself on the floor in front of them.' : null);
      BODY.implicated += .25;
    });
  }
  function splashTex(kind) {
    if (kind === 'blood') return bloodTexture(70 + Math.floor(Math.random() * 1000), { size: 128 });   // v46: painted
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    for (let i = 0; i < 60; i++) { const a = Math.random() * 6.28, d = Math.pow(Math.random(), .6) * 52, r = 3 + Math.random() * 14 * (1 - d / 60);
      g.fillStyle = kind === 'beer' ? `rgba(${190 + Math.random() * 40 | 0},${140 + Math.random() * 40 | 0},${50 + Math.random() * 30 | 0},${.35 + Math.random() * .4})` : kind === 'vomit' ? `rgba(${120 + Math.random() * 40 | 0},${100 + Math.random() * 30 | 0},${50 + Math.random() * 20 | 0},${.5 + Math.random() * .4})` : `rgba(${70 + Math.random() * 40 | 0},${8 + Math.random() * 10 | 0},${6},${.55 + Math.random() * .4})`;
      g.beginPath(); g.arc(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, r, 0, 7); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  // ---------------------------------------------------------------------------------------------
  // Aurelio at the table: a chair set for him at the corner, his bowl kept full, his jacket over
  // his shoulders. He has no head. His head is under the willow, and Dario has asked for it.
  // ---------------------------------------------------------------------------------------------
  function buildAurelio() {
    const Z = G.home(), T = G.seats(); if (!Z || !T || RITE.aurelio) return;
    const L = 4.6, cx = T.top[0], cz = T.top[1], g = new THREE.Group(); g.position.set(cx + .78, 0, cz - L / 2 - .3); g.rotation.y = Math.atan2(cx - g.position.x, cz - g.position.z) * .55; Z.group.add(g);
    const bone = fleshMats().boneMeat, old = fleshMats().bone;   // v46: painted bone, with what is left of him on it
    const cyl = (r1, r2, h, m = bone) => new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 8), m);
    const add = (o, x, y, z, rx = 0, ry = 0, rz = 0, par = g) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; par.add(o); return o; };
    // the chair: a kitchen chair, not one of the plastic ones
    const wood = new THREE.MeshStandardMaterial({ color: 0x4a3324, roughness: .9 });
    add(new THREE.Mesh(new THREE.BoxGeometry(.44, .04, .42), wood), 0, .45, 0); add(new THREE.Mesh(new THREE.BoxGeometry(.44, .5, .03), wood), 0, .72, -.2);
    for (const sx of [-.19, .19]) for (const sz of [-.18, .18]) add(cyl(.018, .018, .45, wood), sx, .225, sz);
    // pelvis, spine, ribs: sitting the way a man sits who has been sitting a long time
    add(new THREE.Mesh(new THREE.TorusGeometry(.1, .03, 6, 12), bone), 0, .52, -.04, Math.PI / 2.4);
    const spine = new THREE.Group(); spine.position.set(0, .54, -.07); spine.rotation.x = .16; g.add(spine);
    for (let i = 0; i < 12; i++) add(new THREE.Mesh(new THREE.SphereGeometry(.022, 6, 5), bone), 0, .03 + i * .042, 0, 0, 0, 0, spine);
    for (let i = 0; i < 6; i++) { const r = add(new THREE.Mesh(new THREE.TorusGeometry(.115 - Math.abs(i - 2) * .008, .009, 4, 16, Math.PI * 1.55), bone), 0, .2 + i * .045, .02, Math.PI / 2, 0, Math.PI * .72, spine); r.scale.set(1, .85, 1); }
    add(new THREE.Mesh(new THREE.BoxGeometry(.028, .18, .02), bone), 0, .3, .12, -.12, 0, 0, spine);   // sternum
    const neck = add(cyl(.016, .02, .08), 0, .58, -.01, 0, 0, 0, spine);   // the neck ends in nothing
    // v46: dried meat still hanging off the ribs and the neck, in strings, as Bacon hung it
    { const meat = fleshMats().meat; for (let i = 0; i < 7; i++) { const len = .05 + Math.random() * .12; add(cyl(.006 + Math.random() * .008, .002, len, meat), (Math.random() - .5) * .2, .22 + Math.random() * .34 - len / 2, .06 + Math.random() * .05, (Math.random() - .5) * .3, 0, (Math.random() - .5) * .4, spine); }
      add(new THREE.Mesh(new THREE.SphereGeometry(.03, 7, 5), meat), 0, .62, -.01, 0, 0, 0, spine).scale.set(1.2, .5, 1.1); }
    // arms: upper arms hanging, forearms on the thighs, the hands open
    for (const sd of [-1, 1]) {
      add(new THREE.Mesh(new THREE.SphereGeometry(.03, 6, 5), bone), sd * .16, .5, 0, 0, 0, 0, spine);
      add(cyl(.016, .013, .28), sd * .17, .36, .02, .15, 0, sd * .05, spine);
      add(cyl(.012, .01, .25), sd * .13, .5, .2, Math.PI / 2 - .2, 0, 0);
      for (let f = 0; f < 4; f++) add(cyl(.004, .003, .07), sd * .13 + (f - 1.5) * .014, .49, .35, Math.PI / 2 - .3, 0, 0);
      // legs: femur forward, tibia down to the floor
      add(cyl(.02, .017, .4), sd * .09, .5, .16, Math.PI / 2, 0, 0); add(new THREE.Mesh(new THREE.SphereGeometry(.026, 6, 5), bone), sd * .09, .5, .36);
      add(cyl(.016, .013, .44), sd * .09, .27, .37); add(new THREE.Mesh(new THREE.BoxGeometry(.06, .025, .16), old), sd * .09, .02, .42);
    }
    // his jacket, over the shoulders, the sleeves empty
    const jk = new THREE.MeshStandardMaterial({ color: 0x3a3730, roughness: 1, side: THREE.DoubleSide });
    const back = add(new THREE.Mesh(new THREE.PlaneGeometry(.46, .5), jk), 0, .36, -.1, .14, 0, 0, spine);
    for (const sd of [-1, 1]) add(new THREE.Mesh(new THREE.PlaneGeometry(.12, .48), jk), sd * .2, .34, .02, .1, sd * 1.25, 0, spine);
    // his bowl, full, and a spoon nobody has moved
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(.085, .05, .055, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0xe2ddd0, roughness: .4, side: THREE.DoubleSide }));
    const bw = V(cx + .38, T.topY + .03, cz - L / 2 + .2); Z.group.add(bowl); bowl.position.copy(bw);
    const soup = new THREE.Mesh(new THREE.CircleGeometry(.078, 16), new THREE.MeshStandardMaterial({ color: 0x8a6a3a, roughness: .25 })); soup.rotation.x = -Math.PI / 2; soup.position.copy(bw).add(V(0, .02, 0)); Z.group.add(soup);
    Z.solids.push({ minX: g.position.x - .3, maxX: g.position.x + .3, minZ: g.position.z - .3, maxZ: g.position.z + .3 });
    g.updateMatrixWorld(true);
    const entry = { id: 'aurelio', type: 'social', object: back, point: g.position.clone().setY(.9), radius: 1.6,
      get prompt() { return RITE.aurelio?.whole ? '[ E ] AURELIO' : '[ E ] THE CHAIR AT THE CORNER'; },
      run: () => { G.attend?.(neck.getWorldPosition(V()), { dur: 2.6, fov: 36, tag: 'aurelio' }); G.line(RITE.aurelio.whole ? '(Aurelio, at his corner, with his head on again. Somebody has turned it toward the stove.)' : '(A chair at the corner. A jacket over the shoulders. His bowl is full and it is still warm.)'); raise(.02); } };
    Z.interactables.push(entry);
    RITE.aurelio = { g, neck, entry, whole: false, bowl };
  }
  // after the kiss, Dario sets the head where it belongs
  function completeAurelio() {
    const A = RITE.aurelio; if (!A || A.whole || G.skull.state() === 'held') return;
    A.neck.updateMatrixWorld(true); const w = A.neck.getWorldPosition(V()).add(V(0, .12, 0));
    G.skull.place(G.home().group, w.x, w.y, w.z, A.g.rotation.y); A.whole = true; raise(.1);
    X()?.truths?.().push('Dario put the head on Aurelio, at the corner of the table. They eat with him now.');
  }

  // the tapes: three cans, three hands, one of them his name
  function buildTapes() {
    const Z = G.home(), T = G.seats(); if (!Z || !T || RITE.tapes) return;
    const g = new THREE.Group(); g.position.set(T.top[0] + .3, T.topY, T.top[1] - 1.7); Z.group.add(g);
    const tin = new THREE.MeshStandardMaterial({ color: 0x77736a, roughness: .45, metalness: .6 });
    for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .022, 22), tin); c.position.set(i * .015, .011 + i * .024, i * .01); c.rotation.y = i * .7; c.castShadow = true; g.add(c);
      const lab = new THREE.Mesh(new THREE.PlaneGeometry(.07, .025), new THREE.MeshStandardMaterial({ color: 0xd9d0b8, roughness: 1 })); lab.rotation.x = -Math.PI / 2; lab.position.set(i * .015, .0235 + i * .024, i * .01); g.add(lab); }
    let read = 0;
    const entry = { id: 'tapes', type: 'social', object: g, point: g.position.clone(), radius: 1.5, get prompt() { return read ? '[ E ] THREAD ONE' : '[ E ] THREE TAPES'; },
      run: () => {
        if (!read) { read = 1; G.passNote('tapes', { hand: 'tape', lines: ['IL BIANCO — prova 3 (A.)', 'IL BIANCO / non c’è', 'TOBIA'], sign: '' }); raise(.04); return; }
        // he threads the one with his name: eleven minutes of hiss, then nothing
        G.line('(You thread the one with your name on it. The reels turn. Hiss.)'); raise(.06);
        const B = bed(); if (B) easeParam(B.g.gain, .06, B.ctx, .6);
        later(5, () => { dropOut(2.2); const pr = X()?.present?.() || []; const walter = pr.find(q => q.key === 'walter'), gabri = pr.find(q => q.key === 'gabri');
          later(2.4, () => G.line(walter ? '(Walter has stopped chewing. He starts again when the sound comes back.)' : gabri ? '(Gabri has his ear down by the speaker, and his eyes shut.)' : '(Nobody looks at the machine.)')); });
      } };
    Z.interactables.push(entry); RITE.tapes = { g, entry };
  }

  // ---------------------------------------------------------------------------------------------
  // THE FINGER GAME. A hand flat on the cloth, a knife, a tape loop. The knife goes between the
  // fingers on every beat of the tape. When the tape goes silent (Il Bianco) the knife stays still.
  // Whoever moves in the silence lets it in. Nobody says what "it" is.
  // ---------------------------------------------------------------------------------------------
  const SEQ = [1, 1, 1, 1, 0, 1, 1, 1, 0, 0, 1, 1, 1, 0, 1, 1, 1, 1];   // 1 = a beat on the tape, 0 = the silence
  // v50: a kitchen knife as it is made (after common forged chef's / utility knives): a flat-ground blade whose edge
  // sweeps up to the point, a steel bolster, a two-scale wooden handle with three brass rivets. Point at the origin.
  function knifeMesh() {
    const g = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: 0xc9ccd0, roughness: .2, metalness: .9 });
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(-.016, .03, -.0155, .07); sh.lineTo(-.0155, .155); sh.lineTo(.0115, .155); sh.lineTo(.0115, .05); sh.quadraticCurveTo(.0105, .016, 0, 0);
    const bg = new THREE.ExtrudeGeometry(sh, { depth: .0018, bevelEnabled: true, bevelThickness: .0006, bevelSize: .0008, bevelSegments: 1, curveSegments: 10 }); bg.translate(0, 0, -.0009);
    const blade = new THREE.Mesh(bg, steel); g.add(blade);
    const bloodM = new THREE.MeshStandardMaterial({ map: paintDrop(1), color: 0x7a1010, roughness: .35, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    for (const sd of [-1, 1]) { const bl = new THREE.Mesh(new THREE.PlaneGeometry(.03, .07), bloodM); bl.position.set(-.002, .035, sd * .0016); bl.rotation.y = sd < 0 ? Math.PI : 0; g.add(bl); }
    const bol = new THREE.Mesh(new THREE.BoxGeometry(.03, .012, .012), steel); bol.position.set(-.002, .161, 0); g.add(bol);
    const wood = new THREE.MeshStandardMaterial({ color: 0x3a2416, roughness: .62 }), brass = new THREE.MeshStandardMaterial({ color: 0xb08a48, roughness: .3, metalness: .85 });
    const hd = new THREE.Mesh(new THREE.CapsuleGeometry(.011, .095, 4, 10), wood); hd.scale.set(1.15, 1, .78); hd.position.set(-.002, .222, 0); g.add(hd);
    for (const y of [.19, .222, .254]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(.0028, .0028, .021, 8), brass); r.rotation.x = Math.PI / 2; r.position.set(-.002, y, 0); g.add(r); }
    g.userData.bloodM = bloodM;
    g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
  }
  function reelMesh() {
    const g = new THREE.Group(), dark = new THREE.MeshStandardMaterial({ color: 0x23211e, roughness: .6 }), al = new THREE.MeshStandardMaterial({ color: 0x9a978f, roughness: .35, metalness: .7 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(.38, .09, .28), dark); box.position.y = .045; g.add(box);
    const reels = []; for (const sx of [-.1, .1]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .008, 20), al); r.position.set(sx, .1, -.02); g.add(r); reels.push(r); const hub = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .012, 12), new THREE.MeshStandardMaterial({ color: 0x4a3a2a })); hub.position.copy(r.position).add(V(0, .004, 0)); g.add(hub); }
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.008, 6, 4), new THREE.MeshBasicMaterial({ color: 0x401008 })); lamp.position.set(.15, .092, .11); g.add(lamp);
    g.userData = { reels, lamp }; return g;
  }
  const npcKey = (n) => n?.socialKey || (n?.name || '').toLowerCase();
  function seatedNpc(k) { const pr = X()?.present?.() || []; const T = G.seats(); const q = pr.find(q => q.key === k && q.npc.seated === true && q.npc.rig && (() => { const o = q.npc.object.getWorldPosition(V()); return Math.abs(o.x - T.top[0]) < 1.4 && Math.abs(o.z - T.top[1]) < 3.1; })()); return q ? q.npc : null; }
  function firstOf(list) { for (const k of list) { const n = seatedNpc(k); if (n) return [k, n]; } return [null, null]; }
  // an arm laid on the cloth (i = 1, the left), or the right arm over it with the knife
  function layArm(Pr, i, f, a, e, sup, w = 0) { const q = armAngles(i, f, a, 0, e, sup, w), A = Pr.arms[i]; A.sh.rotation.set(q.shX, q.shY, q.shZ); A.el.rotation.x = q.elX; A.wr.rotation.x = q.wrX; A.wr.rotation.y = q.wrY; }
  function override(n, fn) { const R = n.rig; if (!R || R._prevIdle !== undefined) return; R._prevIdle = R.idle; R.idle = (P, t, dt) => { R._prevIdle?.(P, t, dt); fn(P, t, dt); }; }
  function release(n) { const R = n?.rig; if (!R) return; delete R._clothF; delete R._hf; if (R._prevIdle === undefined) return; R.idle = R._prevIdle; delete R._prevIdle; }
  // the left hand flat on the cloth, whatever the chair and the body: the shoulder is searched until the wrist sits on the table
  function handOnCloth(P) {
    if (P._clothF !== undefined) { layArm(P, 1, P._clothF, 6, 32, -1.0, -6); poseHand(P.arms[1].H, 'spread', 1, 1, 1); layArm(P, 0, 46, 4, 58, -.4, 10); return; }
    const T = G.seats(), want = (T?.topY ?? .76) + .028, A = P.arms[1];
    const yAt = (f) => { layArm(P, 1, f, 6, 32, -1.0, -6); A.wr.updateWorldMatrix(true, false); return A.wr.getWorldPosition(V()).y; };
    let lo = 25, hi = 95; const ylo = yAt(lo), yhi = yAt(hi), up = yhi > ylo;
    let f = (up ? ylo : yhi) >= want ? (up ? lo : hi) : (up ? yhi : ylo) <= want ? (up ? hi : lo) : null;
    if (f === null) { for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2, y = yAt(m); if ((y < want) === up) lo = m; else hi = m; } f = (lo + hi) / 2; }
    yAt(f); P._clothF = f; delete P._hf;
    P._clothErr = A.wr.getWorldPosition(V()).y - want;
    poseHand(A.H, 'spread', 1, 1, 1); layArm(P, 0, 46, 4, 58, -.4, 10);
  }
  function handFrame(P) {
    // v65: the frame follows the hand as it really lies (the shoulders behind it turn and breathe), a little late,
    // so that lens, light and knife all go where the fingers are and not where they were when it came down
    const T = now(); if (P._hf && P._hf.T === T) return P._hf;
    const w = P.arms[1].wr.getWorldPosition(V()), el = P.arms[1].el.getWorldPosition(V()), fwd = w.clone().sub(el).setY(0).normalize();
    const H = P._hf || (P._hf = { w: w.clone(), fwd: fwd.clone(), lat: V(), mid: V() }), k = H.T === undefined ? 1 : Math.min(1, (T - H.T) * 7); H.T = T;
    H.w.lerp(w, k); H.fwd.lerp(fwd, k).normalize(); H.lat.set(-H.fwd.z, 0, H.fwd.x); H.mid.copy(H.w).addScaledVector(H.fwd, .085).setY(G.seats().topY + .006);
    return H;
  }
  function gaps(P) {   // the four spaces between the fingers of the left hand, on the cloth
    const F = handFrame(P);
    return [-.042, -.014, .014, .042].map(o => F.mid.clone().addScaledVector(F.lat, o));
  }
  function startGame() {
    if (RITE.game || RITE.gameDone) return false;
    const T = G.seats(); if (!T) return false;
    const [fk, fn] = firstOf(['franco', 'walter', 'marta', 'dario']); const [gk, gn] = firstOf(['gabri', 'pino', 'livia', 'sergio', 'ines', 'anna']);
    if (!fn || !gn) return false;
    const reel = reelMesh(); reel.position.set(T.top[0], T.topY, T.top[1] + .55); G.home().group.add(reel);
    const knife = knifeMesh(); knife.visible = false; G.home().group.add(knife);
    RITE.game = { phase: 'setup', t: 0, fk, fn, gk, gn, reel, knife, beat: 0, nextBeat: 0, bpm: 76, hits: 0, misses: 0, cut: null, interv: false };
    G.block(true); G.clearLines();
    G.line(`(Dario sets the tape recorder on the cloth between the bowls and threads a reel. ${X().nm(fk)} pushes his plate away and lays his hand flat beside it.)`);
    raise(.04); return true;
  }
  function tapeBeat(on) {
    const A = G.audio(); if (!A?.ctx) return;
    if (on) { A.mechanicalTone(98, 60, .16, 'square', .035, 0); A.mechanicalNoise(.06, 3800, 3, .05, 0); }
  }
  // one turn: the knife goes round the gaps of the hand on every beat; in the silence it should stay
  function turnTick(g, P, dt, auto) {
    const G4 = gaps(P), k = g.knife; k.visible = true;
    g.reel.userData.reels.forEach(r => { r.rotation.y += dt * (BI.dropping ? 0 : 6); });
    g.clock = (g.clock || 0) + dt; const spb = 60 / g.bpm;
    if (g.clock >= g.nextBeat) {
      const on = SEQ[g.beat % SEQ.length]; g.cur = { on, at: g.clock, idx: g.beat }; g.beat++; g.nextBeat = g.clock + spb; g.bpm = Math.min(150, g.bpm + 4.5);
      g.reel.userData.lamp.material.color.setHex(on ? 0xff5a28 : 0x401008);
      if (on) tapeBeat(true); else { dropOut(spb * .92); }
      if (auto) { const ev = auto(g.cur); if (ev === 'strike') strike(g, G4, true); else if (ev === 'cut') wound(g, G4); }
    }
    const tgt = g.lastGap !== undefined ? G4[g.lastGap] : G4[0];
    const lift = Math.max(0, 1 - (g.clock - (g.strikeAt ?? -9)) / .12);
    const hover = .06 + .05 * (1 - lift);
    k.position.copy(tgt).add(V(0, g.cut ? .0 : hover * (1 - lift * .95), 0)); k.rotation.set(.12, 0, 0);
    return G4;
  }
  function strike(g, G4, ok) { g.lastGap = [0, 1, 2, 3, 2, 1][g.hits % 6]; g.strikeAt = g.clock; g.hits++; G.audio()?.mechanicalNoise(.05, 2600, 4, .09, 0); G.audio()?.mechanicalTone(420, 260, .05, 'square', .02, 0); }
  function wound(g, G4) {
    const at = G4[1].clone().lerp(G4[2], .5); g.knife.position.copy(at); g.cut = at; g.strikeAt = g.clock;
    G.audio()?.mechanicalNoise(.12, 900, 2, .2, 0); G.audio()?.mechanicalTone(80, 40, .3, 'sine', .08, 0);
    const m = new THREE.Mesh(new THREE.CircleGeometry(.07, 14), new THREE.MeshStandardMaterial({ map: splashTex('blood'), transparent: true, roughness: .4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
    m.rotation.x = -Math.PI / 2; m.position.copy(at).add(V(0, .002, 0)); G.home().group.add(m); (RITE.stains || (RITE.stains = [])).push(m);   // the cloth is never washed
    raise(.12);
  }
  function gameTick(dt) {
    const g = RITE.game;
    if (!g) { if (RITE.keySpot?.visible) { keyLight(false); quietTable(false); } return; }
    g.t += dt;
    if (g.phase !== 'beer' && g.phase !== 'offer') { if (!g.dark) { g.dark = true; quietTable(true, false); } keyLight(true, g); }
    else if (g.dark) { g.dark = false; keyLight(false); quietTable(false); }
    const nm = (k) => X().nm(k);
    if (g.phase === 'setup') {
      override(g.fn, handOnCloth); g.handAt = g.fn.rig.arms[1].wr.getWorldPosition(V()); g.camAt = g.handAt; g.camFrom = V(-Math.sign(g.handAt.x - G.seats().top[0]), 0, .35).normalize(); g.turn = 'f'; g.shot = true;
      if (g.t > 3.5) { g.phase = 'franco'; g.t = 0; g.clock = 0; g.nextBeat = .6; g.beat = 0; g.bpm = 84; }
      return;
    }
    if (g.phase === 'franco') {   // he has done this before: every beat, never in the silence
      g.handAt = g.fn.rig.arms[1].wr.getWorldPosition(V()); g.camAt = g.handAt;
      turnTick(g, g.fn.rig, dt, (c) => c.on ? 'strike' : null);
      if (g.beat >= 12 && g.clock > g.nextBeat - .05) {
        g.phase = 'gabri'; g.t = 0; release(g.fn); g.knife.visible = false; g.beat = 0; g.clock = 0; g.nextBeat = 1.6; g.bpm = 90; g.lastGap = undefined;
        G.line(`(${nm(g.fk)} wipes the blade on his sleeve and slides it across to ${nm(g.gk)}. ${nm(g.gk)} drinks first. Ines pours it; nobody asks her to.)`);
        // he can take his wrist
        g.wrist = { id: 'gabri-wrist', type: 'social', object: g.gn.object, point: g.gn.object.position, radius: 2.8, prompt: `[ E ] TAKE ${nm(g.gk).toUpperCase()}'S WRIST`, run: () => intervene() };
        G.home().interactables.push(g.wrist); G.block(false); g.shot = true;
      }
      return;
    }
    if (g.phase === 'gabri') {   // he keeps going into the silence, on purpose; unless somebody stops him
      override(g.gn, handOnCloth); g.handAt = g.gn.rig.arms[1].wr.getWorldPosition(V()); g.camAt = g.handAt; g.camFrom = V(-Math.sign(g.handAt.x - G.seats().top[0]), 0, .35).normalize(); g.turn = 'g';
      if (g.t < 1.4) return;
      const G4 = turnTick(g, g.gn.rig, dt, (c) => c.on ? 'strike' : (g.beat > 9 && !g.cut ? 'cut' : null));
      if (g.cut && !g.gabriCut) {
        g.gabriCut = true; g.gn.forceEmo = { joy: .3, sad: .4 }; g.gn.wounded = 'hand';
        later(.6, () => G.line(`(${nm(g.gk)} looks at his hand as if it were somebody else's. He smiles. Marta is already drawing it.)`));
        later(3, () => endGabri(false));
      }
      return;
    }
    if (g.phase === 'offer') {
      g.knife.visible = true; g.knife.position.copy(g.offerAt); g.knife.rotation.set(-Math.PI / 2, 0, .4);
      const p = anchor.position, c = G.seats().top; const far = Math.hypot(p.x - c[0], p.z - c[1]) > 6.5;
      if (far || g.t > 40) refuse(far ? 'left' : 'waited');
      return;
    }
    if (g.phase === 'play') { playTick(g, dt); return; }
    if (g.phase === 'beer') return;
  }
  function intervene() {
    const g = RITE.game; if (!g || g.phase !== 'gabri' || g.cut) return;
    g.interv = true; RITE.gabriStopped = true; release(g.gn); g.knife.visible = false;
    G.line(`(You have his wrist. The tape goes on turning. ${X().nm(g.gk)} does not pull away, and does not look at you. Dario stops the machine.)`);
    X().affect(g.gk, { t: .6, g: .5 }, 'You took his wrist in the middle of the game.'); ['dario', 'walter', 'marta', 'franco'].forEach(k => X().affect(k, { g: .5 }, 'You stopped the game at the table.'));
    later(3.5, () => endGabri(true));
  }
  function endGabri(stopped) {
    const g = RITE.game; if (!g || g.phase !== 'gabri') return;
    { const L = G.home().interactables, ix = L.indexOf(g.wrist); if (ix >= 0) L.splice(ix, 1); }
    release(g.gn); g.knife.visible = false;
    if (!stopped) { BODY.implicated += .5; X().set('game-watched'); }
    // the knife comes to him: it is laid in front of his place, handle first
    const T = G.seats(); g.offerAt = V(T.top[0] + .12, T.topY + .008, T.top[1] + 4.6 / 2 - .45);
    g.phase = 'offer'; g.t = 0; g.shot = false; g.turn = 'o';
    g.offer = { id: 'the-knife', type: 'social', object: g.knife, point: g.offerAt, radius: 2.2, prompt: '[ E ] LAY YOUR HAND ON THE CLOTH', run: () => play() };
    G.home().interactables.push(g.offer);
    later(.8, () => G.line(stopped ? '(Dario starts the tape again. The knife is laid in front of your place, handle toward you.)' : '(The knife is laid in front of your place, handle toward you. Somebody has filled your glass.)'));
  }
  function dropOffer(g) { const L = G.home().interactables, i = L.indexOf(g.offer); if (i >= 0) L.splice(i, 1); }
  function refuse(how) {
    const g = RITE.game; if (!g || g.phase !== 'offer') return; dropOffer(g); g.knife.visible = false;
    RITE.gameDone = 'refused'; RITE.gameDoneAt = now(); RITE.game = null; g.reel.userData.lamp.material.color.setHex(0x401008); G.block(false);
    ['dario', 'walter', 'marta', 'franco'].forEach(k => X().affect(k, { g: .6 }, 'You would not lay your hand on the cloth.')); ['ines', 'sergio', 'livia'].forEach(k => X().affect(k, { t: .3 }));
    G.journal({ id: 'finger-game', title: 'The knife and the tape', description: BODY.implicated < 1 ? 'A dare at a table, with a tape recorder for a priest. Drink, then a knife between the fingers, and stop when the tape stops. I did not put my hand down. Hysteria, I wrote. Group pressure.' : 'I did not put my hand down. I am not sure that is the same as not taking part.', kind: 'witness account', zone: 'home' });
    if (how !== 'left') later(4, () => hemorrhage('self')); else RITE.hemoPending = 'self';
    G.line(how === 'left' ? '(When you come back the knife is gone, and the recorder, and nobody mentions it.)' : '(Dario takes the knife back without a word and wipes it on the cloth.)');
  }
  // ---------------------------------------------------------------------------------------------
  // v45 — TOBIA'S TURN. Not his own hand: the knife is his, the hand on the cloth is the one who played
  // first. The blade sweeps over the fingers, faster after every stab; SPACE / E brings it down. Between
  // the fingers is a point. On a finger is a wound that he will carry, bandaged, and remember. Eight
  // points and the loser pays the way the house pays: beer, and everything that comes back up.
  // ---------------------------------------------------------------------------------------------
  const KNIFE = { need: 8, amp: .07, gaps: [-.042, -.014, .014, .042], fingers: [-.056, -.028, 0, .028, .056] };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const kTol = (g) => Math.max(.0058, .0086 - g.hits * .0004);
  function play() {
    const g = RITE.game; if (!g || g.phase !== 'offer') return;
    dropOffer(g);
    // the hand on the cloth: the one who played first, if he is still at the table; otherwise whoever will
    let pk = g.fk, pn = seatedNpc(g.fk); if (!pn) { [pk, pn] = firstOf(['franco', 'walter', 'marta', 'dario', 'pino', 'sergio'].filter(k => k !== g.gk || !g.gabriCut)); }
    if (!pn) { refuse('waited'); return; }
    Object.assign(g, { pk, pn, phase: 'play', t: 0, clock: 0, beat: 0, nextBeat: 1.4, bpm: 84, hits: 0, misses: 0, cut: null, sw: 0, speed: .085, down: null, idle: 0, nag: 0, shot: true, turn: 'p' });
    override(pn, handOnCloth); g.handAt = pn.rig.arms[1].wr.getWorldPosition(V());
    g.camFrom = V(-Math.sign(g.handAt.x - G.seats().top[0]), 0, .3).normalize();
    BODY.drank += 1; BODY.sickAt = now() + 70; BODY.implicated += 1; G.block(true);
    G.clearLines?.(); g.say = `The grappa first. ${X().nm(pk)} spreads his fingers on the cloth. "Your knife, my hand. Eight. Between, not on."`;
    knifeHud(true, g); quietTable(true);
  }
  // v50: while Tobia plays, nothing in the frame but the hand, the knife and the cloth: the table candles' flames
  // (which sat right in the shot and blew it out) are snuffed, and the subtitles step out of the way
  const T0 = () => G.seats();
  function keyLight(on, g) {
    if (on && !RITE.keySpot) { const L = new THREE.SpotLight(0xffd9a8, 0, 3.2, .42, .55, 1.6); L.castShadow = true; L.shadow.mapSize.set(1024, 1024); L.shadow.bias = -.0015; G.home().group.add(L, L.target); RITE.keySpot = L; }
    const L = RITE.keySpot; if (!L) return; L.intensity = on ? 9 : 0; L.visible = on;
    if (on && g) { const P = g.phase === 'play' ? g.pn?.rig : g.turn === 'g' ? g.gn?.rig : g.fn?.rig; const F = P && P._clothF !== undefined ? handFrame(P) : null;
      const at = F ? F.mid : g.handAt; if (at) { L.position.set(at.x, at.y + 1.55, at.z); L.target.position.copy(at); } }
  }
  function quietTable(on, text = true) {
    const T = G.seats(); if (!T) return;
    G.home().group.children.forEach(o => { if (Math.abs(o.position.y - T.topY) < .05 && Math.hypot(o.position.x - T.top[0], o.position.z - T.top[1]) < 2 && o.children.some(c => c.isPointLight)) o.children.forEach(c => { if (c.isMesh && c.material?.isMeshBasicMaterial) c.visible = !on; if (c.isPointLight) { if (on && c.userData.i0 === undefined) c.userData.i0 = c.intensity; c.intensity = on ? c.userData.i0 * .1 : c.userData.i0 ?? c.intensity; } }); });
    // and the pendant over the table is turned down to a glow, so the skin and the cloth are not burnt white
    G.home().group.traverse(o => { if (!o.isPointLight || o.position.y < 1.5 && o.parent === G.home().group) return; const w = o.getWorldPosition(V()); if (w.y < 1.6 || Math.hypot(w.x - T.top[0], w.z - T.top[1]) > 2.4) return;
      if (on && o.userData.i0 === undefined) o.userData.i0 = o.intensity; if (o.userData.i0 !== undefined) o.intensity = on ? o.userData.i0 * .22 : o.userData.i0; });
    if (!text && on) return;
    const sw = document.getElementById('subtitle-wrap'); if (sw) sw.style.visibility = on ? 'hidden' : '';
    const pr = document.getElementById('prompt'); if (pr) pr.style.visibility = on ? 'hidden' : '';
  }
  function bladeAt(g, sOff) {   // a point over the cloth across the spread hand: sOff is sideways, + toward his thumb
    const F = handFrame(g.pn.rig); return F.mid.clone().addScaledVector(F.lat, sOff);
  }
  function playTick(g, dt) {
    const n = g.pn; if (!n?.rig) { finishPlay('faltered'); return; }
    g.handAt = n.rig.arms[1].wr.getWorldPosition(V()); g.camAt = g.handAt;
    g.reel.userData.reels.forEach(r => { r.rotation.y += dt * 6; });
    g.clock += dt; if (g.clock >= g.nextBeat) { g.nextBeat = g.clock + 60 / g.bpm; tapeBeat(true); g.reel.userData.lamp.material.color.setHex(0xff5a28); later(.08, () => g.reel?.userData.lamp.material.color.setHex(0x401008)); }
    const A = KNIFE.amp;
    if (g.t > 1.4 && !g.down) g.sw += dt * g.speed;
    const per = 4 * A, ph = ((g.sw % per) + per) % per; g.s = ph < 2 * A ? -A + ph : 3 * A - ph;
    // v50: it hovers a hand's height over the fingers and rocks a little with the sweep; SPACE drives it down
    // in a few hundredths of a second, the point bites into the wood and stands there quivering, then comes up
    if (n.rig._clothF === undefined) { g.knife.visible = false; return; }
    const hov = .068 + Math.sin(g.sw * 90) * .004; let y = hov, wob = 0;
    if (g.down) { const u = g.t - g.down.at; y = u < .055 ? hov * (1 - (u / .055) ** 2) : u < .34 ? -.004 : Math.min(hov, (u - .34) * .55); wob = u > .055 && u < .34 ? Math.sin((u - .055) * 70) * .09 * Math.exp(-(u - .055) * 9) : 0; if (u > .5) g.down = null; }
    const k = g.knife; k.visible = true; k.position.copy(bladeAt(g, g.down ? g.down.s : g.s)).add(V(0, y, 0));
    { const f = handFrame(n.rig).fwd; k.rotation.set(0, Math.atan2(f.x, f.z) + Math.PI / 2, 0, 'YXZ'); k.rotation.x = g.down ? wob : -.1 + (g.s || 0) * .8; k.rotation.z = g.down ? 0 : -(g.s || 0) * 1.6; }
    // he waits, and then he does not
    if (!g.down && g.t > 1.4) { g.idle += dt; if (g.idle > 7 && !g.nag) { g.nag = 1; g.say = `${X().nm(g.pk).toUpperCase()}: Go on, then. It doesn't bite. Not you.`; } if (g.idle > 30) finishPlay('faltered'); }
    knifeHud(true, g);
  }
  function onKey(code) {
    if (RITE.drown) return drownKey(code);
    const g = RITE.game; if (!g || g.phase !== 'play') return false;
    if (code !== 'Space' && code !== 'KeyE') return false;
    if (g.t < 1.4 || g.down) return true;
    const s0 = g.s, A = G.audio(); g.down = { at: g.t, s: s0 }; g.idle = 0;
    const dGap = Math.min(...KNIFE.gaps.map(o => Math.abs(s0 - o)));
    if (Math.abs(s0) > .064) {   // past the hand: the point goes into the cloth, nobody counts it
      A?.mechanicalNoise(.05, 1400, 3, .06, 0); g.misses++;
      if (g.misses === 1 || g.misses === 4) g.say = `The point goes into the cloth, a hand's width from his little finger. ${X().nm(g.pk)} laughs through his nose.`;
      return true;
    }
    if (dGap < kTol(g)) {
      g.hits++; g.speed *= 1.14; g.bpm = Math.min(160, g.bpm + 7);
      A?.mechanicalNoise(.05, 2600, 4, .1, 0); A?.mechanicalTone(420, 260, .05, 'square', .022, 0);
      if (g.hits === 3) g.say = pick(['Somebody at the end of the table has started counting under their breath.', `${X().nm(g.pk)} has stopped smiling. His hand does not move.`]);
      if (g.hits === 6) g.say = 'Faster now. Nobody is eating.';
      if (g.hits >= KNIFE.need) later(.5, () => finishPlay('won'));
      return true;
    }
    woundHim(g, s0); later(.2, () => finishPlay('wounded')); return true;
  }
  // the knife in a finger: his blood on the cloth, a bandage he keeps, and a grudge
  function woundHim(g, s0) {
    const at = bladeAt(g, s0); g.cut = at; const A = G.audio();
    A?.mechanicalNoise(.12, 900, 2, .2, 0); A?.mechanicalTone(80, 40, .3, 'sine', .08, 0);
    const m = new THREE.Mesh(new THREE.CircleGeometry(.07, 14), new THREE.MeshStandardMaterial({ map: splashTex('blood'), transparent: true, roughness: .4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
    m.rotation.x = -Math.PI / 2; m.position.copy(at).add(V(0, .002, 0)); G.home().group.add(m); (RITE.stains || (RITE.stains = [])).push(m);
    const k = g.pk, n = g.pn, nm = X().nm(k), finger = ['thumb', 'first finger', 'middle finger', 'ring finger', 'little finger'][KNIFE.fingers.reduce((bi, o, i) => Math.abs(o - s0) < Math.abs(KNIFE.fingers[bi] - s0) ? i : bi, 0)];
    n.forceEmo = { anger: .9, sad: .3 }; n.wounded = 'hand'; G.peril?.shake?.(.45); raise(.1);
    { const f = handFrame(n.rig).fwd; spurts(at, -f.z * Math.sign(s0 || 1), f.x * Math.sign(s0 || 1)); }
    if (g.knife.userData.bloodM) g.knife.userData.bloodM.opacity = .95; G.peril?.splat?.(.7);
    A?.mechanicalNoise(.5, 300, .8, .12, 0); later(.15, () => G.audio()?.mechanicalTone(520, 300, .6, 'sawtooth', .03, 0));   // the chair goes back; he makes a sound
    g.say = null; knifeHud(false);   // the spurts are the picture; the words come after
    later(2.6, () => { quietTable(false); G.line(`${nm.toUpperCase()}: ${pick(['Porco Giuda!', 'Madonna— cazzo!', 'Porca puttana!'])} ${pick(['My hand. You put it through my hand.', 'Look what you did. Look at it.'])}`); });
    RITE.wounded = { k, finger, at: now(), seen: 0 };
    X().affect(k, { g: 1.6 }, `You put the knife through ${nm}'s ${finger} at the table.`);
    X().note?.(k, `Tobia put the knife through ${nm}'s ${finger} in the game. ${nm} has not let anybody forget it.`);
    ['ines', 'anna'].forEach(q => X().affect(q, { f: .3 })); ['franco', 'walter', 'dario'].filter(q => q !== k).forEach(q => X().affect(q, { t: .3 }));
    X().truths().push(`Tobia played the knife on ${nm}'s hand and put it through the ${finger}.`);
    bandageOn(n);
  }
  // v50: a finger opened at the joint does not drip, it pulses: a few spurts in time with the heart, then a run
  const SPURT = { list: [], drops: [], geo: null, mat: null };
  function spurts(at, dirX, dirZ) {
    if (!SPURT.geo) { SPURT.geo = new THREE.SphereGeometry(.0038, 6, 4); SPURT.mat = new THREE.MeshBasicMaterial({ color: 0x8c0c0c }); }
    for (let p = 0; p < 5; p++) SPURT.list.push({ at: at.clone(), t: -p * .42, n: p < 3 ? 26 : 10, done: false, dx: dirX, dz: dirZ, k: 1 - p * .17 });
  }
  function spurtTick(dt) {
    const T = G.seats(); if (!T || (!SPURT.list.length && !SPURT.drops.length)) return;
    for (const s of SPURT.list) { s.t += dt; if (s.done || s.t < 0) continue; s.done = true;
      for (let i = 0; i < s.n; i++) { const m = new THREE.Mesh(SPURT.geo, SPURT.mat); m.position.copy(s.at).add(V(0, .006, 0)); G.home().group.add(m); const sp = (.45 + Math.random() * .9) * s.k;
        SPURT.drops.push({ m, v: V(s.dx * sp * .7 + (Math.random() - .5) * .5, (.9 + Math.random() * 1.1) * s.k, s.dz * sp * .7 + (Math.random() - .5) * .5), life: 0 }); }
      G.audio()?.mechanicalNoise(.07, 700, 1.4, .05 * s.k, 0); }
    SPURT.list = SPURT.list.filter(s => !s.done);
    for (const d of SPURT.drops) { d.life += dt; d.v.y -= 9.8 * dt; d.m.position.addScaledVector(d.v, dt); d.m.scale.set(1, 1, 1 + Math.min(2.5, d.v.length() * .6)); d.m.lookAt(d.m.position.clone().add(d.v));
      if (d.m.position.y <= T.topY + .002 && d.v.y < 0) { d.dead = true; G.home().group.remove(d.m);
        if ((RITE.stains || []).length < 90 && Math.random() < .7) { const r = .006 + Math.random() * .016, s2 = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshStandardMaterial({ map: paintDrop(Math.floor(Math.random() * 3)), transparent: true, roughness: .4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); s2.rotation.set(-Math.PI / 2, 0, Math.random() * 6); s2.position.copy(d.m.position).setY(T.topY + .003); G.home().group.add(s2); (RITE.stains || (RITE.stains = [])).push(s2); } }
      else if (d.life > 3) { d.dead = true; G.home().group.remove(d.m); } }
    SPURT.drops = SPURT.drops.filter(d => !d.dead);
  }
  function bandageOn(n) {
    const wr = n?.rig?.arms?.[1]?.wr; if (!wr || n._bandage) return;
    const b = new THREE.Group();
    { const wrap = new THREE.Mesh(new THREE.CylinderGeometry(.044, .048, .07, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0xd8d0bb, roughness: 1, side: THREE.DoubleSide })); wrap.position.set(0, -.06, 0); b.add(wrap); }
    const seep = new THREE.Mesh(new THREE.SphereGeometry(.026, 8, 6), fleshMats().blood); seep.scale.set(1, .7, .35); seep.position.set(0, -.065, .042); b.add(seep);
    wr.add(b); n._bandage = b;
  }
  // he carries it: the bandage stays on, and when Tobia comes close, the hand goes under the table, or he says so
  function carryTick() {
    const W = RITE.wounded; if (!W) return; const n = X()?.npcOf(W.k); if (!n || !X().alive(W.k)) return;
    bandageOn(n);
    if (!n.object.visible || !G.canAct() || now() - W.at < 60 || now() - (W.seenAt || -1e9) < 150 || W.seen >= 4) return;
    const o = n.object.getWorldPosition(V()); if (Math.hypot(o.x - anchor.position.x, o.z - anchor.position.z) > 2.6) return;
    W.seenAt = now(); W.seen++; const nm = X().nm(W.k);
    G.line(pick([`(${nm} moves the bandaged hand off the table when you come near.)`, `${nm.toUpperCase()}: (holding up the bandage) The ${W.finger}. I can't close it. Every morning I try.`, `${nm.toUpperCase()}: Not that close. Not you.`, `(${nm} is doing something one-handed, badly, and will not let anybody help.)`]));
  }
  function knifeHud(on, g) {
    let el = document.getElementById('knife-hud');
    if (!el && on) {
      el = document.createElement('div'); el.id = 'knife-hud';
      el.style.cssText = 'position:fixed;left:50%;bottom:1.2%;transform:translateX(-50%);width:min(360px,90vw);padding:6px 10px 5px;background:rgba(6,5,4,.55);border:1px solid rgba(220,200,170,.22);font:11px/1.3 "IBM Plex Mono",monospace;color:#d8cdb8;letter-spacing:.08em;z-index:40;pointer-events:none;text-align:center';
      el.innerHTML = '<div style="position:relative;height:22px;margin-bottom:4px" class="kb"></div><div class="kt"></div>';
      const bar = el.querySelector('.kb');
      KNIFE.fingers.forEach(o => { const f = document.createElement('div'); f.style.cssText = `position:absolute;top:3px;height:17px;width:11%;left:${(o + .075) / .15 * 100}%;transform:translateX(-50%);background:#8a6a55;border-radius:5px 5px 2px 2px`; bar.appendChild(f); });
      const mk = document.createElement('div'); mk.className = 'km'; mk.style.cssText = 'position:absolute;top:0;height:22px;width:2px;background:#e8e2d6;box-shadow:0 0 6px #fff'; bar.appendChild(mk);
      document.body.appendChild(el);
    }
    if (!el) return; el.style.display = on ? 'block' : 'none'; if (!on || !g) return;
    const mk = el.querySelector('.km'); mk.style.left = `${(((g.down ? g.down.s : g.s) || 0) + .075) / .15 * 100}%`; mk.style.background = g.down ? '#ff5a28' : '#e8e2d6';
    el.querySelector('.kt').textContent = `SPACE / E — DOWN BETWEEN HIS FINGERS · ${g.hits} / ${KNIFE.need}`;
    let sy = el.querySelector('.ks'); if (!sy) { sy = document.createElement('div'); sy.className = 'ks'; sy.style.cssText = 'margin-top:5px;font:italic 13px/1.35 Georgia,serif;letter-spacing:0;color:#cbbfa8;min-height:1.2em'; el.appendChild(sy); }
    sy.textContent = g.say || '';
  }
  function finishPlay(how) {
    const g = RITE.game; if (!g || g.phase !== 'play') return;
    knifeHud(false); g.tobiaArms = null; later(how === 'wounded' ? 3 : 0, () => quietTable(false));
    const nm = X().nm(g.pk);
    if (how === 'won') { beerScene(g); return; }
    g.phase = 'after'; g.t = 0; RITE.gameDone = how; RITE.gameDoneAt = now(); G.block(false);
    later(how === 'wounded' ? 3.2 : 1, () => { g.shot = false; release(g.pn); RITE.game = null; g.knife.visible = false; g.reel.userData.lamp.material.color.setHex(0x401008); });
    if (how === 'wounded') {
      later(1.6, () => G.line(`(Ines is already there with the tea towel. ${nm} lets her tie it and does not take his eyes off you.)`));
      later(4.4, () => G.line('(Il Primo writes something in the ledger. Dario stops the tape.)'));
      later(9, () => hemorrhage(RITE.wounded?.k === 'franco' ? 'cut' : 'self'));
    } else {
      later(5, () => hemorrhage('self'));
      G.line(`(You put the knife down. ${nm} takes his hand back and looks at you the way you look at a dog that will not jump.)`);
      ['dario', 'walter', 'marta'].forEach(k => X().affect(k, { g: .5 }, 'You gave up the knife before the count was done.'));
    }
    G.journal({ id: 'finger-game', title: 'The knife and the tape', description: how === 'wounded' ? `It was my knife and ${nm}'s hand. I was not fast enough, or I was too fast. The ${RITE.wounded?.finger || 'finger'}. He keeps it bandaged. He keeps it where I can see it.` : 'They gave me the knife and his hand and I put the knife down. I can explain it. Grappa, a tape loop, a group that needs proof of belonging. It does not feel explained.', kind: 'witness account', zone: 'home' });
  }

  // ---------------------------------------------------------------------------------------------
  // THE PRICE OF LOSING: beer, the loser drinks for the winner, the table shouts, and it comes back up.
  // ---------------------------------------------------------------------------------------------
  function beerBottle() {
    const b = new THREE.Group(), glass = new THREE.MeshStandardMaterial({ color: 0x4a2a0c, roughness: .18, metalness: .1, transparent: true, opacity: .88 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(.032, .032, .15, 12), glass); body.position.y = .075; b.add(body);
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(.012, .032, .05, 12), glass); sh.position.y = .175; b.add(sh);
    const nk = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .05, 10), glass); nk.position.y = .225; b.add(nk);
    const lab = new THREE.Mesh(new THREE.CylinderGeometry(.0325, .0325, .06, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0xc9b98a, roughness: .9 })); lab.position.y = .07; b.add(lab);
    return b;
  }
  function beerScene(g) {
    g.phase = 'beer'; g.shot = false; release(g.pn); g.knife.visible = false;
    const n = g.pn, k = g.pk, NM = X().nm(k).toUpperCase(), T = G.seats(), Z = G.home().group;
    const others = (X().present?.() || []).filter(q => q.key !== k && q.key !== 'primo').map(q => q.key);
    const loud = ['sergio', 'pino', 'franco', 'walter'].find(q => others.includes(q)) || others[0];
    const LD = loud ? X().nm(loud).toUpperCase() : 'SOMEBODY';
    const bottles = []; for (let i = 0; i < 6; i++) { const b = beerBottle(); b.position.set(T.top[0] - .25 + (i % 3) * .14, T.topY, T.top[1] + .9 + Math.floor(i / 3) * .14); b.visible = false; Z.add(b); bottles.push(b); }
    const headOf = () => n.object.getWorldPosition(V()).add(V(0, n.seated === false ? 1.6 : 1.15, 0));   // as the table intro frames them
    // seated, his rotation is not his facing: he faces the table. 'side' is where he turns to be sick, off the end of his chair
    const h0 = headOf(), face = V(T.top[0] - h0.x, 0, 0); if (face.lengthSq() < 1e-4) face.set(0, 0, 1); face.normalize();
    const yaw = Math.atan2(face.x, face.z), side = V(0, 0, h0.z > T.top[1] ? 1 : -1), spew = face.clone().multiplyScalar(-.85).addScaledVector(side, .25).normalize();   // away from the table, behind his chair
    const save = { p: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov };
    let drink = null, drops = [], puddle = null;
    const shotAt = (pos, look, fov) => { cam.position.copy(pos).sub(anchor.position); M4.lookAt(pos, look, UP); cam.quaternion.setFromRotationMatrix(M4); if (Math.abs(cam.fov - fov) > .1) { cam.fov = fov; cam.updateProjectionMatrix(); } };
    const lines = [
      [.3, `${NM}: Porca miseria. Porco Giuda ladro. Eight. Eight, the bastard, and not a scratch on me.`],
      [4.2, `${LD}: Birra! Rules are rules — the hand pays. Il perdente beve per il vincitore, cazzo!`],
      [8.2, '(The bottles come out of the crate under the sink, warm. One goes in front of you. Three go in front of him.)'],
      [11.6, '(GIÙ! GIÙ! GIÙ! — the whole table, fists on the wood, even the ones who never shout.)'],
      [17.2, `${NM}: (wiping his chin) Madonna santa… Vaffanculo. Vaffanculo a tutti, e a te, e al tuo coltello.`],
      [21.4, '(Dario does not laugh. "Not at this table," he says. "Not in front of his chair." Il Primo writes a number in the ledger.)']
    ];
    G.clearLines(); G.block(true);
    G.story({ type: 'v8', t: 0, i: 0, lines: [], quiet: true, skip: (s) => { s.t = Math.max(s.t, 24.5); }, update: (s, dt) => {
      s.t += dt; const t = s.t, A = G.audio();
      while (lines.length && t >= lines[0][0]) G.line(lines.shift()[1]);
      const hd = headOf(), c = V(T.top[0], T.topY + .2, T.top[1]);
      if (t > 7.6) bottles.forEach(b => { b.visible = true; });
      if (t > 8.2 && !s.drank) { s.drank = true; BODY.drank += 1; BODY.sickAt = Math.min(BODY.sickAt ?? 1e9, now() + 50); }
      // the chant: thumps on the table
      if (t > 11.6 && t < 15 && Math.floor(t * 2.4) !== s.thump) { s.thump = Math.floor(t * 2.4); A?.mechanicalTone(90, 50, .12, 'sine', .07, (Math.random() - .5) * .6); A?.mechanicalNoise(.05, 500, 1, .06, 0); }
      // he drinks: a bottle at his mouth, tipping up
      if (t > 11.8 && t < 15.4) { if (!drink) { drink = bottles[1]; drink.parent.remove(drink); Z.add(drink); } const u = Math.min(1, (t - 11.8) / 3.4); drink.position.copy(hd).addScaledVector(face, .08).add(V(0, -.07, 0)); drink.rotation.set(0, yaw, 0); drink.rotateX(-(1.2 + u * 1.2)); }
      if (t > 15.4 && drink && !s.down) { s.down = true; drink.position.set(c.x + .05, T.topY, c.z + .4); drink.rotation.set(0, 0, 1.57); drink.position.y = T.topY + .032; }
      // and it comes back: a stream of beer and foam to the floor, and a puddle that stays
      if (t > 15.4 && t < 17.6) {
        if (!s.retch) { s.retch = true; [0, .5, 1.1].forEach(d => later(d, () => { A?.mechanicalNoise(.5, 260, .7, .18, 0); A?.mechanicalTone(140, 70, .45, 'sawtooth', .03, 0); })); n.forceEmo = { disgust: .9, sad: .3 }; n.lookAt = hd.clone().addScaledVector(spew, .8).setY(.1); n.stareUntil = G.elapsed?.() + 6; }
        for (let i = 0; i < 3; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(.012 + Math.random() * .01, 5, 4), new THREE.MeshStandardMaterial({ color: Math.random() < .35 ? 0xe8e0c4 : 0xc8962c, roughness: .3, transparent: true, opacity: .85 }));
          d.position.copy(hd).addScaledVector(spew, .12).add(V(0, -.1, 0)); d.userData.v = spew.clone().multiplyScalar(.9 + Math.random() * .5).add(V((Math.random() - .5) * .3, .2, (Math.random() - .5) * .3)); Z.add(d); drops.push(d); }
      }
      for (const d of drops) { if (d.position.y <= .01) continue; d.userData.v.y -= 9.8 * dt; d.position.addScaledVector(d.userData.v, dt); if (d.position.y <= .01) { d.position.y = .01; d.scale.set(1.6, .2, 1.6);
        if (!puddle) { puddle = new THREE.Mesh(new THREE.CircleGeometry(.36, 18), new THREE.MeshStandardMaterial({ map: splashTex('beer'), transparent: true, roughness: .2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); puddle.rotation.x = -Math.PI / 2; puddle.position.set(d.position.x, .012, d.position.z); puddle.scale.set(1.3, .9, 1); Z.add(puddle); } } }
      if (t > 16 && t < 22 && Math.floor(t * 1.3) !== s.laughN) { s.laughN = Math.floor(t * 1.3); [0, .14, .3].forEach(d => later(d, () => A?.mechanicalTone(320 - d * 300, 180, .09, 'sawtooth', .018, (Math.random() - .5) * .8))); }
      // the pictures
      if (t < 4) shotAt(hd.clone().addScaledVector(face, .95).add(V(0, .02, 0)), hd, 34);
      else if (t < 11.4) shotAt(V(T.top[0], 1.95, T.top[1] + 3.3), c, 52);
      else if (t < 15.4) shotAt(hd.clone().addScaledVector(face, 1.1).add(V(.25, .12, 0)), hd.clone().add(V(0, -.05, 0)), 38);
      else if (t < 20.5) { const fl = hd.clone().addScaledVector(spew, .7).setY(.05); shotAt(hd.clone().addScaledVector(face, -1.7).addScaledVector(side, 1.2).setY(1.55), fl.lerp(hd, .4), 52); }
      else shotAt(V(T.top[0] - 1.6, 1.7, T.top[1] + 2.2), c, 50);
      if (t > 25) {
        TP.shot = null; cam.position.copy(save.p); cam.quaternion.copy(save.q); cam.fov = save.fov; cam.updateProjectionMatrix();
        drops.forEach(d => { if (d.position.y > .02) d.parent?.remove(d); });
        G.endStory(); G.resetLook?.(); G.block(false); TP.snap = true;
        RITE.gameDone = 'clean'; RITE.won = true; RITE.gameDoneAt = now(); RITE.game = null; g.reel.userData.lamp.material.color.setHex(0x401008);
        n.forceEmo = null; n.lookAt = null;
        X().affect(k, { g: .4 }, `${X().nm(k)} lost to you at the knife and drank for it in front of everyone.`); ['franco', 'walter', 'pino', 'sergio'].filter(q => q !== k).forEach(q => X().affect(q, { t: .5 }));
        X().affect('dario', { g: .2 }); X().truths().push(`Tobia won the knife game on ${X().nm(k)}'s hand: eight, clean. ${X().nm(k)} drank the beer and brought it back up on the floor.`);
        later(5, () => hemorrhage('self'));
        G.journal({ id: 'finger-game', title: 'The knife and the tape', description: `Eight, between his fingers, and not one on them. Then the beer, the shouting, ${X().nm(k)} sick on the floor and swearing at all of us. For an hour it was only a stupid evening in a farmhouse. I keep wanting it to have been only that.`, kind: 'witness account', zone: 'home' });
      }
    } });
  }

  // ---------------------------------------------------------------------------------------------
  // v62 — FRANCO'S HAND. Whatever happened with the knife, it ends the same way: with Franco's blood
  // on the table. If Tobia opened his hand, Franco unwraps the tea towel and shows it to them all;
  // if Tobia did not, Franco does it himself, through the back of the hand and into the wood, to show
  // the guest what the game is for. It does not drip: it pumps, in time with him, and he holds it up
  // to the lamp like a butcher showing a cut. Il Primo goes on peeling a pear.
  // Framed the way the table is lit, by its candles and one low lamp: a close shot that slowly opens
  // out (a reverse zoom, the lens doing the moving, the camera never), and a tableau held still from
  // the end of the table, everybody in their places, the way the house would want it painted.
  // ---------------------------------------------------------------------------------------------
  // a camera placed in the world, whatever it hangs from (the anchor, the head bob, a committed lurch)
  function worldShot(pos, look, fov, roll = 0) {
    const par = cam.parent; par?.updateWorldMatrix(true, false);
    M4.lookAt(pos, look, UP); Q.setFromRotationMatrix(M4); if (roll) Q.multiply(worldShot.r.setFromAxisAngle(worldShot.z, roll));
    if (par) { cam.position.copy(par.worldToLocal(pos.clone())); const pq = par.getWorldQuaternion(new THREE.Quaternion()); cam.quaternion.copy(pq.invert().multiply(Q)); }
    else { cam.position.copy(pos); cam.quaternion.copy(Q); }
    if (Math.abs(cam.fov - fov) > .05) { cam.fov = fov; cam.updateProjectionMatrix(); }
  }
  worldShot.r = new THREE.Quaternion(); worldShot.z = new THREE.Vector3(0, 0, 1);
  function hemorrhage(how) {
    if (RITE.hemoDone || !G.seats()) return;
    // only at the table, with nothing else happening: otherwise it waits for him to come back and sit
    if (G.zoneName() !== 'home' || !G.canAct() || RITE.game || soc()?._req?.scene) { RITE.hemoPending = how; return; }
    RITE.hemoPending = null;
    let k = 'franco', n = seatedNpc('franco');
    if (!n) { const w = RITE.wounded?.k; if (w && seatedNpc(w)) { k = w; n = seatedNpc(w); } }
    if (!n?.rig) return;
    const cut = RITE.wounded?.k === k; RITE.hemoDone = true;
    const T = G.seats(), Z = G.home().group, P = n.rig, NM = X().nm(k).toUpperCase(), primo = G.first?.();
    const head = () => P.head ? P.head.getWorldPosition(V()) : n.object.getWorldPosition(V()).add(V(0, 1.15, 0));
    const palm = () => { const w = P.arms[1].wr.getWorldPosition(V()), el = P.arms[1].el.getWorldPosition(V()); return w.addScaledVector(w.clone().sub(el).normalize(), .07); };
    const h0 = head(), face = V(T.top[0] - h0.x, 0, 0); if (face.lengthSq() < 1e-4) face.set(1, 0, 0); face.normalize();
    const side = V(0, 0, h0.z > T.top[1] ? -1 : 1), c = V(T.top[0], T.topY + .2, T.top[1]);
    const knife = knifeMesh(); knife.visible = false; Z.add(knife); if (knife.userData.bloodM) knife.userData.bloodM.opacity = .95;
    const save = { p: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov };
    const shotAt = (pos, look, fov) => { TP.shot = { pos, look, fov }; };
    // the blood: drops thrown in pulses with the heart, a run down the wrist, and a pool on the cloth that grows and stays
    const dropGeo = new THREE.SphereGeometry(.0055, 6, 4), dropMat = new THREE.MeshStandardMaterial({ color: 0x7e0a08, roughness: .18, metalness: .05, emissive: 0x1a0000 });
    const drops = []; let pool = null, plate = null;
    const spray = (at, dir, n0, sp) => { for (let i = 0; i < n0; i++) { const m = new THREE.Mesh(dropGeo, dropMat); m.position.copy(at); m.scale.setScalar(.6 + Math.random() * 1.3); Z.add(m);
      drops.push({ m, v: dir.clone().multiplyScalar(sp * (.55 + Math.random() * .7)).add(V((Math.random() - .5) * .5, Math.random() * .4, (Math.random() - .5) * .5)), life: 0 }); } };
    const stain = (p, r) => { if ((RITE.stains || []).length > 140) return; const s2 = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshStandardMaterial({ map: paintDrop(Math.floor(Math.random() * 3)), transparent: true, roughness: .25, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); s2.rotation.set(-Math.PI / 2, 0, Math.random() * 6); s2.position.copy(p).setY(T.topY + .003); Z.add(s2); (RITE.stains || (RITE.stains = [])).push(s2); };
    const lines = how === 'self' ? [
      [.4, `${NM}: (He takes the knife off the cloth before anybody can move it.) Between, not on. You lot think that’s the game. Guarda.`],
      [6.2, `${NM}: (holding it up to the lamp, turning it like a cut on the block) Look at it go. Look. That’s the pump. That’s me, that is — that’s all of me, coming out the front.`],
      [11.4, `${NM}: (squeezing the fist, so it runs into his plate) Not on the cloth. Ines — the bowl. Don’t waste it.`],
      [15.6, 'IL PRIMO: (peeling a pear, the peel coming away in one long curl; he does not look up) Use the bread, Franco. We don’t throw bread away in this house.'],
      [19.6, 'IL PRIMO: And hold it above the heart. Or don’t. It is your hand.'],
      [22.4, '(Franco tears the bread, wipes the plate with it, and eats it. Nobody else at the table moves.)']
    ] : [
      [.4, `${NM}: (He unwinds the tea towel from his hand, slowly, one turn at a time, and drops it on the bread.) No. No, you look. Everybody look. The guest did this.`],
      [6.2, `${NM}: (holding it up to the lamp, turning it like a cut on the block) Look at it go. That’s the pump. Every time my heart goes — there. And there.`],
      [11.4, `${NM}: (squeezing the fist, so it runs into his plate) Ines. The bowl. It’s not going on the cloth, it’s going where it’s some use.`],
      [15.6, 'IL PRIMO: (peeling a pear, the peel coming away in one long curl; he does not look up) Use the bread, Franco. We don’t throw bread away in this house.'],
      [19.6, 'IL PRIMO: And hold it above the heart. Or don’t. It is your hand.'],
      [22.4, '(Franco tears the bread, wipes the plate with it, and eats it. Then he looks at you, chewing, all the way to the end.)']
    ];
    if (!primo?.object?.visible) for (const L of lines) L[1] = L[1].replace('IL PRIMO: (peeling a pear, the peel coming away in one long curl; he does not look up)', 'IL PRIMO: (from the dark of the doorway, not coming in; you can hear him peeling something)');
    G.clearLines(); G.block(true); quietTable(true); { const sw = document.getElementById('subtitle-wrap'); if (sw) sw.style.visibility = ''; } override(n, (P2, t2) => hemoPose(P2, RITE.hemoT || 0, how));
    RITE.hemoT = 0;
    G.story({ type: 'v8', t: 0, i: 0, lines: [], quiet: true, skip: (st) => { st.t = Math.max(st.t, 25.5); }, update: (st, dt) => {
      const t = st.t, A = G.audio(); RITE.hemoT = t;
      while (lines.length && t >= lines[0][0]) G.line(lines.shift()[1]);
      const pa = palm(), hd = head();
      // the knife, his own: through the back of the hand and into the wood, at once, and out again
      if (how === 'self') {
        if (t > .9 && t < 4.6) { knife.visible = true; const u = t - 2.2; const y = u < 0 ? .22 - Math.max(0, -u) * .0 : u < .05 ? .22 * (1 - u / .05) : 0; knife.position.copy(pa).add(V(0, y - .02, 0)); knife.rotation.set(Math.PI, 0, .3); }
        if (t > 2.25 && !st.slam) { st.slam = true; A?.mechanicalNoise(.08, 700, 2, .4, 0); A?.mechanicalTone(70, 36, .4, 'sine', .22, 0); G.peril?.shake?.(.9); G.peril?.splat?.(.5); spray(pa, V(0, 1, 0), 40, 1.6); stain(pa, .05); }
        if (t > 4.6 && knife.visible) { knife.visible = false; A?.mechanicalNoise(.2, 1200, 2, .12, 0); }
      } else if (t > 1 && !st.slam) { st.slam = true; A?.mechanicalNoise(.3, 300, .7, .1, 0); }
      // the pump: in time with a heart at about 100, harder when the hand is up
      if (t > 2.3 && t < 22) {
        const beat = Math.floor((t - 2.3) * 1.7); if (beat !== st.beat) { st.beat = beat; const up = t > 5.6 && t < 11.2;
          spray(pa, (up ? V(face.x * .4, 1, side.z * .3) : V(face.x * .6, .7, side.z * .6)).normalize(), up ? 30 : 18, up ? 2.3 : 1.3);
          A?.mechanicalTone(54, 38, .14, 'sine', .14, 0); A?.mechanicalNoise(.06, 500, 1.2, .07, 0); }
        // and between beats it runs: a string of drops off the heel of the hand
        if (Math.random() < dt * 34) spray(pa.clone().add(V(0, -.02, 0)), V(0, -1, 0), 1, .2);
      }
      if (t > 11.2 && t < 15.2 && Math.random() < dt * 50) spray(pa.clone().add(V(0, -.03, 0)), V(0, -1, 0), 2, .5);   // squeezed into the plate
      for (const d of drops) { if (d.dead) continue; d.life += dt; d.v.y -= 9.8 * dt; d.m.position.addScaledVector(d.v, dt);
        d.m.scale.y = 1 + Math.min(2.2, d.v.length() * .5);
        if (d.m.position.y <= T.topY + .004 && d.v.y < 0) { d.dead = true; Z.remove(d.m); if (Math.random() < .45) stain(d.m.position, .008 + Math.random() * .02);
          if (!pool) { pool = new THREE.Mesh(new THREE.CircleGeometry(.1, 24), new THREE.MeshStandardMaterial({ map: splashTex('blood'), color: 0x9a1a12, transparent: true, roughness: .12, metalness: .1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); pool.rotation.x = -Math.PI / 2; pool.position.set(d.m.position.x, T.topY + .004, d.m.position.z); pool.scale.setScalar(.2); Z.add(pool); (RITE.stains || (RITE.stains = [])).push(pool); }
          else pool.scale.setScalar(Math.min(2.6, pool.scale.x + .012)); }
        else if (d.life > 2.5) { d.dead = true; Z.remove(d.m); } }
      // the pictures. 1: the hand, close, and the lens slowly letting go of it
      if (t < 5.6) { const z = Math.min(1, t / 5.6); shotAt(pa.clone().addScaledVector(face, .62).add(V(0, .3, 0)).addScaledVector(side, -.2), pa.clone().add(V(0, .02, 0)), 18 + z * 20); }
      // 2: Franco and his hand up at the lamp, from across the table, a little below him
      else if (t < 11.2) shotAt(hd.clone().addScaledVector(face, .95).add(V(0, -.12, 0)).addScaledVector(side, .38), hd.clone().lerp(pa, .5), 40);
      // 3: the fist over the plate
      else if (t < 15.4) shotAt(pa.clone().addScaledVector(face, .22).add(V(0, .46, 0)).addScaledVector(side, .42), pa.clone().add(V(0, -.12, 0)), 36);
      // 4: Il Primo and the pear, close, unbothered
      else if (t < 21.8 && primo?.object?.visible) { const ph = primo.rig?.head?.getWorldPosition(V()) || primo.object.getWorldPosition(V()).add(V(0, 1.15, 0)); const pf = V(T.top[0] - ph.x, 0, T.top[1] - ph.z).normalize(), pr = V(-pf.z, 0, pf.x); shotAt(ph.clone().addScaledVector(pf, .62).add(V(0, .04, 0)).addScaledVector(pr, .22), ph.clone().add(V(0, -.2, 0)), 34); }
      // 5: the tableau from the end of the table, everybody still, and the lens opening out
      else { const t0 = primo?.object?.visible ? 21.8 : 15.4, z = Math.min(1, Math.max(0, (t - t0) / (26 - t0))); shotAt(V(T.top[0], 1.52, T.top[1] + 3.6), V(T.top[0], T.topY + .25, T.top[1]), 26 + z * 22); }
      if (t > 26) {
        TP.shot = null; cam.position.copy(save.p); cam.quaternion.copy(save.q); cam.fov = save.fov; cam.updateProjectionMatrix();
        drops.forEach(d => { if (!d.dead) Z.remove(d.m); }); Z.remove(knife); release(n); quietTable(false); n.wounded = 'hand'; bandageOn(n);
        G.endStory(); G.resetLook?.(); G.block(false); TP.snap = true; RITE.hemoT = 0; RITE.hemoEndAt = now();
        BODY.implicated += .25; raise(.1); G.flags?.()?.add('franco-hand');
        X().truths().push(how === 'self' ? 'After the knife game Franco put the knife through his own hand to show the guest what it was for, and held it up to the lamp while it pumped. Il Primo told him to use the bread.' : 'Franco unwrapped the hand Tobia had opened and held it up to the lamp while it pumped into his plate. Il Primo told him to use the bread.');
        G.journal({ id: 'franco-hand', title: 'Franco’s hand', description: (how === 'self' ? 'Franco took the knife and put it through the back of his own hand, into the table, to show me what the game was for. ' : 'Franco unwrapped the hand I had opened and made all of us look. ') + 'It did not drip. It pumped, in time with him, and he held it up to the lamp and turned it like a cut of meat. He squeezed it into his plate. Il Primo, peeling a pear, told him to use the bread. He did. He ate it.', kind: 'witness account', zone: 'home' });
      }
    } });
  }
  // Franco's arms for the scene: the hand pinned flat, then up to the lamp, then the fist over the plate, then the bread
  function hemoPose(P, t, how) {
    if (t < 5.6) { handOnCloth(P); if (how !== 'self' && t > 1) poseHand(P.arms[1].H, 'spread', 1, 1, 1); return; }
    if (t < 11.2) { layArm(P, 1, 118, 8, 112, .2, -20); poseHand(P.arms[1].H, 'spread', 1, 1, 1); layArm(P, 0, 30, 6, 70, -.4, 0); return; }
    if (t < 15.4) { layArm(P, 1, 62, 4, 96, -.6, 10); poseHand(P.arms[1].H, 'fist', 1, 1, 1); return; }
    layArm(P, 1, 48, 4, 70, -.8, 0); layArm(P, 0, 58, 2, 112, -.3, 0);
  }

  // ---------------------------------------------------------------------------------------------
  // THE CANAL. Two of them on the bank of the drainage canal, in the fog, close, a hand at the back
  // of the neck. Then it is over in the time it takes to put a sack down. Il Primo on the bridge.
  // ---------------------------------------------------------------------------------------------
  // v53: the canal is a scolo di bonifica behind the farmhouse, sunk in the field the way the Bassa drains are:
  // a trapezoid with 1:1 banks, about 4.4 m across at the top, 1.4 m deep, a metre-wide bed, knee-deep still water
  // (cf. the Scolo Biache section: 4 m mouth, 1:1 banks, 1.8 m deep, 2 m bed; scoli run 0.6-1.3 m deep). It runs
  // east-west and goes under the lane through a concrete culvert with two pipes (a tombino). On its near bank a
  // single old black poplar (Populus nigra: 21-27 m, dark furrowed bark, a broad irregular crown); along the far
  // bank a filare of cipressini (P. nigra 'Italica', the Lombardy poplar), and beyond them a pioppeto, hybrid poplars
  // in a grid, bare trunks pruned high, standing in the fog. Three pollarded willows on the near bank. Mist lies on
  // the water. You can climb down into it: the water slows you, splashes, and closes over your shins.
  const CZ = -56, TOPH = 2.2, BED = -1.4, BOTH = .8, WY = -.82, X0 = -100, X1 = 26, ROADX = 6.6;
  const SPOT = { x: -44, z: CZ + TOPH + .4 };            // the big poplar and the stake with the rope
  const KS = { x: -61, z: CZ + TOPH + .4 };            // where the two go down to the water: between the willows, west, in sight of the poplar
  let poplars = null, primoFig = null, water = null, canalMist = [];
  // the ground under a point: 0 on the field and the lane, the bank slope, the bed
  function groundAt(x, z) {
    if (x < X0 || x > X1 || Math.abs(x) < ROADX) return { h: 0, depth: 0 };
    const d = Math.abs(z - CZ); if (d >= TOPH) return { h: 0, depth: 0 };
    const h = -Math.min(-BED, TOPH - d); return { h, depth: Math.max(0, WY - h) };
  }
  function buildCanal() {
    const Z = G.zones()?.road; if (!Z || poplars) return; poplars = new THREE.Group(); Z.group.add(poplars);
    // the field is cut: the floor gets a hole where the ditch runs, everything that was standing there goes
    const floor = Z.group.children.find(o => o.isMesh && o.geometry?.type === 'PlaneGeometry' && Math.abs(o.position.y + .025) < 1e-4 && o.geometry.parameters.width > 200);
    if (floor) {
      const { width: W, height: H } = floor.geometry.parameters, fx = floor.position.x, fz = floor.position.z;
      const sh = new THREE.Shape(); sh.moveTo(-W / 2, -H / 2); sh.lineTo(W / 2, -H / 2); sh.lineTo(W / 2, H / 2); sh.lineTo(-W / 2, H / 2); sh.lineTo(-W / 2, -H / 2);
      const hole = new THREE.Path(), y0 = -(CZ + TOPH - fz), y1 = -(CZ - TOPH - fz);   // local y = -(world z)
      for (const [a, b] of [[X0, -ROADX], [ROADX, X1]]) { const hp = new THREE.Path(); hp.moveTo(a - fx, y0); hp.lineTo(a - fx, y1); hp.lineTo(b - fx, y1); hp.lineTo(b - fx, y0); hp.lineTo(a - fx, y0); sh.holes.push(hp); }
      const g = new THREE.ShapeGeometry(sh), P = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < P.count; i++) uv.setXY(i, (P.getX(i) + W / 2) / W, (P.getY(i) + H / 2) / H);
      floor.geometry.dispose(); floor.geometry = g;
    }
    Z.group.children.forEach(o => {
      if (o === poplars || !o.position) return; const q = o.position;
      if ((o.userData?.tree || (o.isMesh && q.y < .2 && o.geometry?.type === 'PlaneGeometry' && o !== floor)) && q.x > X0 - 2 && q.x < X1 + 4 && Math.abs(q.z - CZ) < TOPH + (o.userData?.tree ? 4 : .4) && Math.abs(q.x) > ROADX) o.visible = false;
      if (o.isMesh && Math.abs(q.x + 31) < .01 && Math.abs(q.z + 27) < .01 && q.y < 0) o.visible = false;   // the old flat canal plane
      // v57: whatever else of the farmland stood where the ditch is cut (crop rows, fence bars, reeds) would float over the water
      if (o !== floor && q.x > X0 - 2 && q.x < X1 + 4 && Math.abs(q.x) > ROADX && Math.abs(q.z - CZ) < TOPH + 1.2) { const R = o.isMesh ? (o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere))?.radius ?? 0 : 1; if (R < 8) o.visible = false; }
    });
    // the cut: two banks and a bed, the edge of the grass breaking a little, mud going down to the water
    const len = X1 - X0, segs = Math.round(len), prof = [[TOPH, 0], [TOPH - .35, -.3], [BOTH + .25, BED + .2], [BOTH, BED], [-BOTH, BED], [-BOTH - .25, BED + .2], [-TOPH + .35, -.3], [-TOPH, 0]];
    const pos = [], col = [], idx = [], grassC = new THREE.Color(0x3c4430), mudC = new THREE.Color(0x2a241d), wetC = new THREE.Color(0x1a1714);
    for (let si = 0; si <= segs; si++) {
      const x = X0 + len * si / segs, n1 = Math.sin(x * .73) * .5 + Math.sin(x * 1.91 + 2) * .5;
      prof.forEach(([dz, y], k) => { const edge = k === 0 || k === prof.length - 1, wob = edge ? 0 : n1 * .12 * (k < 4 ? 1 : -1);
        pos.push(x, y + (edge ? -.025 : 0), CZ + dz + wob);
        const c = y > -.35 ? grassC : y > WY + .1 ? mudC : wetC; col.push(c.r, c.g, c.b); });
    }
    const np = prof.length; for (let si = 0; si < segs; si++) for (let k = 0; k < np - 1; k++) { const a = si * np + k, b = a + 1, c = a + np, d = c + 1; idx.push(a, b, c, b, d, c); }
    const cutG = new THREE.BufferGeometry(); cutG.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cutG.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); cutG.setIndex(idx); cutG.computeVertexNormals();
    const cut = new THREE.Mesh(cutG, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })); cut.receiveShadow = true; poplars.add(cut);
    for (const xe of [X0, X1]) { const wall = new THREE.Mesh(new THREE.PlaneGeometry(TOPH * 2, -BED), new THREE.MeshStandardMaterial({ color: 0x5f5e58, roughness: .95, side: THREE.DoubleSide })); wall.rotation.y = Math.PI / 2; wall.position.set(xe, BED / 2, CZ); poplars.add(wall); }
    // the water: still, the pale night sky in it, a little see-through
    water = new THREE.Mesh(new THREE.PlaneGeometry(len, (TOPH + BED - WY) * 2 + .5), new THREE.MeshStandardMaterial({ color: 0x223034, emissive: 0x36424a, roughness: .08, metalness: .3, transparent: true, opacity: .9 }));
    water.rotation.x = -Math.PI / 2; water.position.set((X0 + X1) / 2, WY, CZ); water.renderOrder = 1; poplars.add(water);
    const weed = new THREE.MeshStandardMaterial({ color: 0x4a5a2a, roughness: .9 }), wHalf = TOPH + WY - .05;
    for (let i = 0; i < 160; i++) { const d = new THREE.Mesh(new THREE.CircleGeometry(.05 + Math.random() * .2, 6), weed); d.rotation.x = -Math.PI / 2; const x = X0 + Math.random() * len; if (Math.abs(x) < ROADX + .5) continue; d.position.set(x, WY + .004, CZ + (Math.random() < .5 ? -1 : 1) * (wHalf - Math.random() * .35)); poplars.add(d); }
    // reeds (Phragmites) in the wet margin, in clumps
    const reed = new THREE.MeshStandardMaterial({ color: 0x6a6448, roughness: 1 }), plume = new THREE.MeshStandardMaterial({ color: 0x5a4c3e, roughness: 1 });
    for (let c = 0; c < 46; c++) { const cx = X0 + 6 + Math.random() * (len - 8); if (Math.abs(cx) < ROADX + 2 || Math.abs(cx - SPOT.x) < 3 || Math.abs(cx - KS.x) < 2.5) continue; const sd = Math.random() < .5 ? -1 : 1;
      for (let i = 0; i < 9; i++) { const hgt = 1.3 + Math.random() * .9, r = new THREE.Mesh(new THREE.BoxGeometry(.018, hgt, .018), reed); r.position.set(cx + (Math.random() - .5) * 1.4, WY + hgt / 2 - .05, CZ + sd * (wHalf - .1 - Math.random() * .3)); r.rotation.z = (Math.random() - .5) * .3; r.rotation.x = (Math.random() - .5) * .25; poplars.add(r);
        if (i % 3 === 0) { const pl = new THREE.Mesh(new THREE.ConeGeometry(.04, .22, 5), plume); pl.position.set(0, hgt / 2 + .08, 0); pl.rotation.x = Math.PI; r.add(pl); } } }
    // the culvert under the lane: a concrete box with two pipe mouths, low parapets either side of the asphalt
    const conc = new THREE.MeshStandardMaterial({ color: 0x6b6a64, roughness: .95 }), dark = new THREE.MeshBasicMaterial({ color: 0x050505 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(ROADX * 2 - .2, -BED + .05, TOPH * 2 + .2), conc); box.position.set(0, BED / 2 - .035, CZ); poplars.add(box);
    for (const sx of [-1, 1]) {
      for (const dz of [-.55, .55]) { const m = new THREE.Mesh(new THREE.CircleGeometry(.42, 18), dark); m.position.set(sx * (ROADX - .09), WY + .12, CZ + dz); m.rotation.y = sx * Math.PI / 2; poplars.add(m); }
      const par = new THREE.Mesh(new THREE.BoxGeometry(.3, .7, TOPH * 2 + 1.4), conc); par.position.set(sx * (ROADX - .35), .35, CZ); par.castShadow = true; poplars.add(par);
      Z.solids.push({ minX: sx * (ROADX - .35) - .15, maxX: sx * (ROADX - .35) + .15, minZ: CZ - TOPH - .7, maxZ: CZ + TOPH + .7 });
      Z.solids.push({ minX: sx > 0 ? ROADX - .1 : -ROADX - .4, maxX: sx > 0 ? ROADX + .4 : -ROADX + .1, minZ: CZ - 1.6, maxZ: CZ + 1.6 });   // you do not crawl into the pipes
    }
    // one lamp on the bridge, a sodium lamp on a wooden pole, its light on the water going west
    const iron = new THREE.MeshStandardMaterial({ color: 0x2a2622, roughness: .6, metalness: .6 }), lx = -ROADX - .9, lz = CZ + TOPH + 1.2;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.07, .1, 6.5, 7), new THREE.MeshStandardMaterial({ color: 0x3a3026, roughness: 1 })); pole.position.set(lx, 3.25, lz); poplars.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(.06, .06, 1.4), iron); arm.position.set(lx, 6.3, lz - .65); poplars.add(arm);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(.26, .2, 12, 1, true), iron); shade.position.set(lx, 6.15, lz - 1.3); poplars.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(.08, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffb24a, toneMapped: false })); bulb.position.set(lx, 6.05, lz - 1.3); poplars.add(bulb);
    const lamp = new THREE.SpotLight(0xff9a3a, 240, 30, .8, .7, 1.5); lamp.position.set(lx, 6.0, lz - 1.3); lamp.target.position.set(SPOT.x + 1, WY, CZ); poplars.add(lamp); poplars.add(lamp.target);
    Z.solids.push({ minX: lx - .15, maxX: lx + .15, minZ: lz - .15, maxZ: lz + .15 });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(.6, .4), new THREE.MeshStandardMaterial({ map: plateTexture(), roughness: .6 })); plate.position.set(lx, 1.6, lz + .11); poplars.add(plate);
    { const c = document.createElement('canvas'); c.width = 32; c.height = 128; const g = c.getContext('2d');
      g.filter = 'blur(2.5px)'; for (let y = 0; y < 128; y += 2) { const f = 1 - y / 128, w = 3 + Math.random() * 14 * f; g.fillStyle = `rgba(255,${150 + 60 * f | 0},70,${.45 * f * f})`; g.fillRect(16 - w / 2 + (Math.random() - .5) * 5, y, w, 3); }
      const r = new THREE.Mesh(new THREE.PlaneGeometry(.9, 6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      r.rotation.x = -Math.PI / 2; r.rotation.z = -Math.PI / 2; r.position.set(lx - 3.4, WY + .006, CZ + .3); r.renderOrder = 2; poplars.add(r); }
    const bark = new THREE.MeshStandardMaterial({ color: 0x3e3a33, roughness: 1 }), barkPale = new THREE.MeshStandardMaterial({ color: 0x6d6a5f, roughness: 1 }), leaf = new THREE.MeshStandardMaterial({ color: 0x2c3528, roughness: 1 }), leafPale = new THREE.MeshStandardMaterial({ color: 0x3d4536, roughness: 1 });
    // v55: the trees rebuilt from what they are (js/trees.js; sources in the README)
    // the black poplar: old, broad, burred, a crown of several heads on heavy limbs, leaning a little toward the water
    const big = TREES.blackPoplar(7, { h: 21, lean: .05 }); big.position.set(SPOT.x - 3.4, 0, CZ + TOPH + 2.4); big.rotation.x = -.04; poplars.add(big);
    Z.solids.push({ minX: big.position.x - .95, maxX: big.position.x + .95, minZ: big.position.z - .95, maxZ: big.position.z + .95 });
    // the cipressini along the far bank: Lombardy poplars, columns of leaves
    // v56: only a short stretch of them, west of the poplar, so the sky stays open behind the house from the lane
    for (let x = X0 + 30; x < SPOT.x - 9; x += 7.5) { if (Math.abs(x) < ROADX + 2) continue; const h = 16 + ((x * 7.3) % 1 + 1) % 1 * 6, zz = CZ - TOPH - 1.6;
      const t = TREES.lombardy(Math.round(x * 13) + 900, { h }); t.position.set(x, 0, zz); t.rotation.y = x; poplars.add(t);
      Z.solids.push({ minX: x - .3, maxX: x + .3, minZ: zz - .3, maxZ: zz + .3 }); }
    // the pioppeto beyond: hybrid poplars (I-214) in a 6 m grid, boles pruned clear to six metres
    for (let x = -70; x <= -34; x += 6) for (let zz = -67; zz >= -73; zz -= 6) { const h = 19 + Math.random() * 3, j = (Math.random() - .5) * .3;   // v56: smaller, further off, half in the fog
      const t = TREES.hybridPoplar(Math.round(x * 31 - zz * 7), { h }); t.position.set(x + j, 0, zz + j); t.rotation.y = Math.random() * 6; poplars.add(t);
      Z.solids.push({ minX: x + j - .3, maxX: x + j + .3, minZ: zz + j - .3, maxZ: zz + j + .3 }); }
    // pollarded white willows on the near bank, a capitozza; and one old willow never cut, leaning over the water
    [[SPOT.x + 14, 2.3, 2], [SPOT.x + 21, 2.1, 1], [SPOT.x - 10, 2.5, 3]].forEach(([x, bole, cut], i) => { const w = TREES.pollardWillow(40 + i * 17, { bole, cut }); w.position.set(x, 0, CZ + TOPH + 1.3); w.rotation.y = i * 2.1; poplars.add(w);
      Z.solids.push({ minX: x - .55, maxX: x + .55, minZ: w.position.z - .55, maxZ: w.position.z + .55 }); });
    { const w = TREES.whiteWillow(77, { h: 17, lean: .2 }); w.position.set(SPOT.x - 18, 0, CZ + TOPH + 1.6); w.rotation.y = -Math.PI / 2; poplars.add(w); Z.solids.push({ minX: SPOT.x - 18.7, maxX: SPOT.x - 17.3, minZ: w.position.z - .7, maxZ: w.position.z + .7 }); }
    // mist lying on the water and drifting east, thicker over the pioppeto
    const mt = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); for (let i = 0; i < 26; i++) { const x = 20 + Math.random() * 88, y = 40 + Math.random() * 48, r = 14 + Math.random() * 26, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    for (let i = 0; i < 70; i++) { const over = i >= 52, m = new THREE.Sprite(new THREE.SpriteMaterial({ map: mt, color: 0xa08c6c, transparent: true, depthWrite: false, opacity: 0 }));
      const x = over ? -72 + Math.random() * 40 : X0 + 20 + Math.random() * (len - 20); if (!over && Math.abs(x) < ROADX) continue;
      m.position.set(x, over ? 1 + Math.random() * 3 : WY + .25 + Math.random() * .7, over ? -64 - Math.random() * 10 : CZ + (Math.random() - .5) * 2.6);
      const sc = over ? 11 + Math.random() * 7 : 5 + Math.random() * 4; m.scale.set(sc, sc * (over ? .3 : .22), 1); m.renderOrder = 4;
      m.userData = { base: over ? .1 : .16, ph: Math.random() * 6.28, sp: .12 + Math.random() * .18, over }; poplars.add(m); canalMist.push(m); }
    // Il Primo is a shape on the bridge, nothing more
    primoFig = new THREE.Group(); const dk = new THREE.MeshStandardMaterial({ color: 0x0d0c0b, roughness: 1 });
    const bd = new THREE.Mesh(new THREE.CapsuleGeometry(.24, 1.1, 4, 8), dk); bd.position.y = .85; primoFig.add(bd); const hd = new THREE.Mesh(new THREE.SphereGeometry(.13, 8, 6), dk); hd.position.y = 1.95; primoFig.add(hd);
    primoFig.position.set(-ROADX + .9, 0, CZ - .4); primoFig.visible = false; Z.group.add(primoFig);
    G.setGround?.(groundAt);
    splashInit(); buildRope(Z);
  }
  // ---- v54: the rope in the ditch, under the big poplar ----------------------------------------------
  // A chestnut stake driven into the bank, its top painted white like the field markers, and a hemp rope
  // tied to it going down into the water. Under the duckweed the other end is a running loop, pulled tight
  // and cut. Looking into the water is the clue; the canal comes after it.
  function buildRope(Z) {
    const sx = SPOT.x + .6, sz = CZ + TOPH - .25, wood = new THREE.MeshStandardMaterial({ color: 0x4a3d2e, roughness: 1 });
    const stake = new THREE.Mesh(new THREE.CylinderGeometry(.045, .055, 1.15, 7), wood); stake.position.set(sx, .2, sz); stake.rotation.z = .12; stake.rotation.x = -.18; poplars.add(stake);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(.047, .047, .16, 7), new THREE.MeshStandardMaterial({ color: 0xe8e4d8, emissive: 0x2a2924, roughness: .6 })); cap.position.set(sx + .09, .72, sz - .1); cap.rotation.copy(stake.rotation); poplars.add(cap);
    const hemp = new THREE.MeshStandardMaterial({ color: 0xa8966c, roughness: 1 }), wet = new THREE.MeshStandardMaterial({ color: 0x4a4232, roughness: .45 });
    // from the stake down the bank and under the surface, sagging
    const pts = [V(sx + .04, .35, sz - .02), V(sx - .1, -.05, sz - .45), V(sx - .35, -.55, sz - .95), V(sx - .55, WY + .02, sz - 1.35), V(sx - .75, WY - .1, sz - 1.75)];
    const curve = new THREE.CatmullRomCurve3(pts), above = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, .016, 6), hemp); poplars.add(above);
    // v55: tied to it with cotton thread, just above the water, a square of paper folded small in a cigarette cellophane
    const pp = curve.getPoint(.66), paper = new THREE.Group(); paper.position.copy(pp).add(V(0, -.07, 0)); poplars.add(paper);
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(.075, .095), new THREE.MeshStandardMaterial({ color: 0xd6ccb0, emissive: 0x2c2a22, roughness: .95, side: THREE.DoubleSide }));
    sheet.rotation.set(-.35, .5, .12); paper.add(sheet);
    const cello = new THREE.Mesh(new THREE.PlaneGeometry(.088, .108), new THREE.MeshStandardMaterial({ color: 0xe8eef0, transparent: true, opacity: .22, roughness: .15, side: THREE.DoubleSide, depthWrite: false }));
    cello.rotation.copy(sheet.rotation); cello.position.set(.002, .002, .004); paper.add(cello);
    const thread = new THREE.Mesh(new THREE.CylinderGeometry(.002, .002, .07, 3), new THREE.MeshStandardMaterial({ color: 0xe2dccb })); thread.position.set(0, .06, 0); paper.add(thread);
    RITE.ropePaper = paper;
    // the loop under the water: you see it as a paler ring through the duckweed
    const loop = new THREE.Mesh(new THREE.TorusGeometry(.17, .016, 6, 20), wet); loop.position.set(sx - .85, WY - .09, sz - 1.95); loop.rotation.x = -Math.PI / 2 + .3; poplars.add(loop);
    const knot = new THREE.Mesh(new THREE.SphereGeometry(.04, 8, 6), wet); knot.position.set(sx - .75, WY - .08, sz - 1.78); poplars.add(knot);
    for (let i = 0; i < 6; i++) { const d = new THREE.Mesh(new THREE.CircleGeometry(.05 + Math.random() * .12, 6), new THREE.MeshStandardMaterial({ color: 0x4a5a2a, roughness: .9 })); d.rotation.x = -Math.PI / 2; d.position.set(sx - .9 + (Math.random() - .5) * .8, WY + .005, sz - 1.9 + (Math.random() - .5) * .6); poplars.add(d); }
    Z.solids.push({ minX: sx - .12, maxX: sx + .12, minZ: sz - .12, maxZ: sz + .12 });
    const at = V(sx - .8, WY, sz - 1.85);
    const entry = { id: 'canal-rope', type: 'social', object: loop, point: at.clone().setY(WY + .1), radius: 4.2,
      get prompt() { return RITE.ropeFound ? '[ E ] THE STAKE' : '[ E ] LOOK INTO THE WATER'; },
      run: () => {
        if (RITE.ropeFound) { G.line('(The rope is still tied to the stake. Somebody knew to tie it where it would not be seen from the road.)'); return; }
        if (!RITE.gameDone || !G.flags?.()?.has('primo-gone')) { G.attend?.(at.clone(), { dur: 2.2, fov: 40, tag: 'rope' }); G.line('(A rope tied to the stake on the bank, going down into the water, and something pale tied to it, just above the surface. It is too cold to put your arm in. Not yet.)'); return; }
        takeRope(at, loop, knot);
      } };
    Z.interactables.push(entry); RITE.ropeEntry = entry;
  }
  function takeRope(at, loop, knot) {
    RITE.ropeFound = true; RITE.ropeAt = now();
    G.attend?.(at.clone(), { dur: 4.2, fov: 34, strength: 1, pri: 3, force: true, tag: 'rope' }); TP.reachUntil = now() + 2.4;
    splash(at.x + .1, at.z + .1, .55);
    later(1.1, () => { loop.position.y = WY + .06; loop.rotation.x = -.6; knot.position.y = WY + .07; splash(at.x, at.z, .35); G.audio()?.mechanicalNoise(.6, 420, .6, .08, 0); });
    later(1.4, () => G.line('(You put your arm into the water to the elbow. Under the duckweed the rope ends in a running loop, the size of a neck, pulled tight and then cut. There is hair in the knot: grey, fine, long. Aurelio wore his long.)'));
    // v55: the paper tied to it. Aurelio's hand; the house says he did it himself, here, with this
    later(4.6, () => { if (RITE.ropePaper) RITE.ropePaper.visible = false; G.paper?.(true); G.line('(Tied to the rope with cotton thread, a square of paper folded small inside a cigarette cellophane. It has been wet and dried many times.)'); });
    later(6.4, () => {
      G.passNote('aurelio-poem', { hand: 'aurelio', lines: POEM, sign: '', worn: true });
      G.journal({ id: 'aurelio-poem', title: 'The paper on the rope', description: 'Folded in cellophane, tied to the rope in the ditch with cotton thread. Aurelio’s hand, the ink gone grey-blue: “' + POEM.join(' / ') + '”', kind: 'recovered document', zone: 'road' });
    });
    G.journal({ id: 'canal-rope', title: 'The rope in the ditch', description: 'Behind the farmhouse, in the scolo under the big poplar: a hemp rope tied to a stake on the bank, going down into the water. Under the surface, a running loop the size of a neck, pulled tight, then cut. Dark hair in the knot, long, like Aurelio’s. Somebody tied it to the stake on the bank and left it there.', kind: 'evidence', zone: 'road' });
    raise(.06); G.toast?.('THE ROPE IN THE DITCH — ADDED TO THE JOURNAL');
    RITE.ropeLoop = loop; RITE.ditch = { phase: 'wait', t: 0 };
  }
  function plateTexture() {
    const c = document.createElement('canvas'); c.width = 240; c.height = 160; const g = c.getContext('2d');
    g.fillStyle = '#e8e2cf'; g.fillRect(0, 0, 240, 160); g.strokeStyle = '#2a4a7a'; g.lineWidth = 8; g.strokeRect(6, 6, 228, 148);
    g.fillStyle = '#2a4a7a'; g.textAlign = 'center'; g.font = 'bold 19px sans-serif'; g.fillText('CONSORZIO', 120, 46); g.fillText('DI BONIFICA', 120, 70);
    g.font = 'bold 26px sans-serif'; g.fillText('SCOLO', 120, 108); g.font = '15px sans-serif'; g.fillText('CAVO FOSSETTA', 120, 136);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  // ---- the water when somebody goes into it: droplets thrown up and falling back, rings spreading, the sound ----
  const SPL = { pts: null, n: 420, pos: null, vel: null, life: null, i: 0, rings: [], ri: 0, prevDepth: 0, stepAcc: 0, ys: 0 };
  function splashInit() {
    const g = new THREE.BufferGeometry(); SPL.pos = new Float32Array(SPL.n * 3).fill(-999); SPL.vel = new Float32Array(SPL.n * 3); SPL.life = new Float32Array(SPL.n);
    g.setAttribute('position', new THREE.BufferAttribute(SPL.pos, 3));
    SPL.pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xaab4b2, size: .03, transparent: true, opacity: .8, depthWrite: false })); SPL.pts.frustumCulled = false; poplars.add(SPL.pts);
    for (let i = 0; i < 14; i++) { const r = new THREE.Mesh(new THREE.RingGeometry(.95, 1, 40), new THREE.MeshBasicMaterial({ color: 0x9aa39f, transparent: true, opacity: 0, depthWrite: false })); r.rotation.x = -Math.PI / 2; r.visible = false; r.userData = { t: 9 }; r.renderOrder = 3; poplars.add(r); SPL.rings.push(r); }
  }
  function splash(x, z, k, loud = 1) {
    if (!SPL.pts) return;
    const n = Math.round(10 + k * 46);
    for (let j = 0; j < n; j++) { const i = SPL.i = (SPL.i + 1) % SPL.n, a = Math.random() * 6.28, r = Math.random() * .18 * (.5 + k), sp = (.4 + Math.random() * 1.1) * (.5 + k);
      SPL.pos.set([x + Math.cos(a) * r, WY + .02, z + Math.sin(a) * r], i * 3); SPL.vel.set([Math.cos(a) * sp, 1.1 + Math.random() * 2.6 * (.4 + k), Math.sin(a) * sp], i * 3); SPL.life[i] = 1; }
    for (let q = 0; q < (k > .6 ? 2 : 1); q++) { const R = SPL.rings[SPL.ri = (SPL.ri + 1) % SPL.rings.length]; R.position.set(x, WY + .008, z); R.userData = { t: -q * .25, max: .5 + k * 1.3 }; R.visible = true; }
    const A = G.audio(), v = (.05 + k * .12) * loud;
    if (v > .005) { A?.mechanicalNoise(.18 + k * .25, 900 + Math.random() * 500, .7, v, 0); A?.mechanicalNoise(.35 + k * .3, 260, .5, v * .7, 0); }
  }
  function waterTick(dt) {
    if (!poplars) return;
    const t = now();
    for (const m of canalMist) { const u = m.userData; m.position.x += u.sp * dt; if (!u.over && m.position.x > X1 - 4) m.position.x = X0 + 20; if (!u.over && Math.abs(m.position.x) < ROADX + 1) m.position.x = ROADX + 1.2; if (u.over && m.position.x > -28) m.position.x = -72;
      const cd = cam.getWorldPosition(E).distanceTo(m.position), near = Math.min(1, Math.max(0, (cd - 2.5) / 5));   // it thins to nothing as you walk into it
      m.material.opacity = u.base * near * (.65 + .35 * Math.sin(t * .2 + u.ph)) * (u.over ? 1 : Math.min(1, (X1 - m.position.x) / 8)); }
    if (SPL.pts) {
      const P = SPL.pos, Vv = SPL.vel; let any = false;
      for (let i = 0; i < SPL.n; i++) { if (SPL.life[i] <= 0) continue; any = true; const o = i * 3; Vv[o + 1] -= 9.8 * dt; Vv[o] *= 1 - dt * .8; Vv[o + 2] *= 1 - dt * .8; P[o] += Vv[o] * dt; P[o + 1] += Vv[o + 1] * dt; P[o + 2] += Vv[o + 2] * dt;
        if (P[o + 1] < WY) { SPL.life[i] = 0; P[o + 1] = -999; } }
      if (any) SPL.pts.geometry.attributes.position.needsUpdate = true;
      for (const R of SPL.rings) { const u = R.userData; if (!R.visible) continue; u.t += dt; if (u.t < 0) { R.material.opacity = 0; continue; } const f = u.t / 1.6; if (f >= 1) { R.visible = false; continue; } const s = .08 + u.max * (1 - Math.pow(1 - f, 2)); R.scale.set(s, s, s); R.material.opacity = .28 * (1 - f) * (1 - f); }
    }
  }
  // Tobia in the ditch: down the bank, into the water up to the shins; a splash going in and at every step
  function wadeTick(dt, Pb) {
    const p = anchor.position, here = G.zoneName() === 'road', gnd = here ? groundAt(p.x, p.z) : { h: 0, depth: 0 };
    SPL.ys += (gnd.h - SPL.ys) * Math.min(1, dt * 9); if (!here) SPL.ys = 0;
    Pb.root.position.y = SPL.ys;
    const jump = Math.hypot(p.x - (SPL.lx ?? p.x), p.z - (SPL.lz ?? p.z)); SPL.lx = p.x; SPL.lz = p.z;
    if (gnd.depth > .04 && SPL.prevDepth <= .04 && jump < 1) splash(p.x, p.z, Math.min(1, .5 + jump / Math.max(dt, 1e-3) * .15), 1.3);
    else if (gnd.depth > .04 && jump < 1) { SPL.stepAcc += jump; if (SPL.stepAcc > .55) { SPL.stepAcc = 0; splash(p.x + (Math.random() - .5) * .3, p.z + (Math.random() - .5) * .3, .25 + Math.min(.4, jump / Math.max(dt, 1e-3) * .1)); } }
    SPL.prevDepth = gnd.depth;
  }
  function canalPair() {
    const alive = (k) => X()?.alive(k) && X().npcOf(k);
    const pick = (list) => list.find(alive);
    // what he did at the table decides who is emptied next
    // refused: one of those who were glad he refused; stopped Gabri: Gabri, who was not allowed to finish; played: the one who never plays
    const v = RITE.gameDone === 'refused' ? pick(['sergio', 'pino', 'livia']) : RITE.gabriStopped ? pick(['gabri', 'livia']) : pick(['ottavio', 'livia', 'pino']);
    const a = pick(['walter', 'franco', 'dario'].filter(k => k !== v));
    return v && a ? [a, v] : null;
  }
  function canalTick(dt) {
    buildCanal();
    const C = RITE.canal;
    if (!C) {
      // v55: after the rope, nobody is killed on the bank any more: two of them come down from the house to see what he is doing
      ditchTick(dt);
      return;
    }
    const A = X().npcOf(C.a), B = X().npcOf(C.b); if (!A || !B) { RITE.canal = null; return; }
    C.t += dt;
    const p = anchor.position, d = Math.hypot(p.x - KS.x, p.z - KS.z), here = G.zoneName() === 'road';
    const bp = B.object.position, ap = A.object.position;
    if (C.phase === 'close') {
      // tenderness first: the hand at the back of the neck, the foreheads nearly touching
      const u = ease(C.t / 3);
      ap.x = C.ax + (bp.x + .42 - C.ax) * u * .6; ap.z = C.az + (bp.z - C.az) * u * .6;
      override(A, (P) => { const q = armAngles(0, 95, 22, 10, 70, .2, 0); P.arms[0].sh.rotation.set(q.shX, q.shY, q.shZ); P.arms[0].el.rotation.x = q.elX; P.head.rotation.x += .18; });
      B.talkT = C.t < 4 ? .4 : 0;
      if (here && d < 70 && !C.seen0) { C.seen0 = true; TP.witness = { at: V(KS.x, 0, KS.z), fov: Math.max(22, 36 - d * .15), until: now() + 13 }; G.attend?.(V(KS.x, 1.1, KS.z), { dur: 6, strength: .55, fov: Math.max(26, 46 - d * .3), pri: 3, tag: 'canal' }); primoFig.visible = true; }
      if (C.t > 7) { C.phase = 'act'; C.t = 0; C.from = bp.clone(); release(A); G.peril?.pose?.(A, 'gripBehind', 'gripBehind', 1); dropOut(3.2); C.dist = here ? d : 999; if (here && d < 60) { G.attend?.(V(KS.x - .6, .3, KS.z), { dur: 3.4, strength: .8, fov: Math.max(24, 40 - d * .25), pri: 3, force: true, tag: 'canal-act' }); G.peril?.shock?.(.3); } }
      return;
    }
    if (C.phase === 'act') {   // in the silence: he turns him to the water and puts him down into it
      const u = ease(C.t / .9);
      // v53: the water is to the south, down the bank: he goes in face first and lies under the surface
      B.object.rotation.y = Math.PI; B.object.rotation.x = -1.42 * u; B.object.position.set(C.from.x, (WY - .02) * u, C.from.z - .95 * u);
      ap.z = C.az - .25 * u; A.object.rotation.y = Math.PI; A.object.rotation.x = -.45 * u;
      if (C.t > .75 && !C.splashed) { C.splashed = true; splash(C.from.x, CZ + .3, 1, here ? Math.max(.15, 1.4 - d * .02) : 0); splash(C.from.x - .4, CZ - .4, .7, 0); }
      B.raiseK = C.t < 3 ? .3 + Math.sin(C.t * 11) * .12 : 0;
      if (C.t > 1 && !C.splash) { C.splash = true; later(3.2, () => G.audio()?.mechanicalNoise(1.4, 520, .5, here ? Math.max(.04, .3 - d * .004) : .02, -.4)); }
      if (C.t > 4.2) { C.phase = 'still'; C.t = 0; B.raiseK = 0; }
      return;
    }
    if (C.phase === 'still') {
      if (C.t < .1) { A.object.rotation.x = 0; G.peril?.pose?.(A, null); A.posed = true; }
      // he looks up, toward the road, toward Tobia, and holds it
      if (here) { A.lookAt = tobiaHead(); A.stareUntil = now() + 6; }
      if (C.t > 1 && !C.looked) { C.looked = true; if (here && d < 45) { C.noticed = true; X().affect(C.a, { f: .6, g: .6 }, `You saw ${X().nm(C.a)} at the canal.`); TP.witness = { at: ap.clone(), fov: Math.max(20, 30 - d * .12), until: now() + 3 }; G.attend?.(() => headOf(A), { dur: 2.6, fov: Math.max(20, 32 - d * .2), pri: 3, force: true, tag: 'canal-look' }); } }
      if (C.t > 4.5) finishCanal(C, A, B, here, d);
      return;
    }
    if (C.phase === 'after') {
      if (primoFig.visible && (C.t > 6 || (here && Math.hypot(p.x - primoFig.position.x, p.z - primoFig.position.z) < 22))) primoFig.visible = false;
      C.t += 0;
    }
  }
  // ---------------------------------------------------------------------------------------------
  // v55 — the ones who come down to the ditch. A few seconds after the rope comes out of the water,
  // a door at the back of the house, and two of them on the grass. They ask what he is doing. What
  // he says decides whether they walk back up, or come at him: the knife first, then the hands,
  // to put him in the water where the rope was. The ditch ends here; the hospital follows.
  // ---------------------------------------------------------------------------------------------
  const POEM = ['I sunk', 'As I levitate', 'Thanks to the friend', 'Stone I reconcile:', 'The milk of mine, water sundered!'];
  function ditchPair() {
    const ok = (k) => X()?.alive(k) && X().npcOf(k) && !X().dead?.()?.has?.(k);
    const a = ['dario', 'walter', 'franco', 'sergio', 'pino'].find(ok);
    const b = ['walter', 'franco', 'sergio', 'pino', 'ottavio', 'dario'].find(k => k !== a && ok(k));
    return a ? [a, b].filter(Boolean) : [];
  }
  const UPN = (k) => (X()?.nm(k) || k).toUpperCase();
  function ditchSay(k, t) { G.line(`${UPN(k)}: ${t}`); }
  function faceTo(n, x, z, dt, k = 6) { const o = n.object.position; let r = Math.atan2(x - o.x, z - o.z) - n.object.rotation.y; r = Math.atan2(Math.sin(r), Math.cos(r)); n.object.rotation.y += r * Math.min(1, dt * k); }
  // a step toward (x, z) at sp m/s, slowed in the water like he is, the body down the bank with the ground
  function stepN(n, x, z, sp, dt) {
    const o = n.object.position, dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz), g = groundAt(o.x, o.z);
    const v = sp * (1 - .55 * Math.min(1, g.depth / .5)), st = Math.min(d, v * dt);
    if (d > .05) { o.x += dx / d * st; o.z += dz / d * st; }
    n.walking = d > .08; faceTo(n, x, z, dt, 8);
    o.y = groundAt(o.x, o.z).h;
    if (g.depth > .04 && Math.random() < dt * 2.2 * sp) splash(o.x, o.z, .25, .6);
    return d;
  }
  function ditchStart() {
    const D = RITE.ditch, pair = ditchPair();
    if (!pair.length) { ditchEnd('nobody'); return; }
    // through the back door, where he is not looking: the corner of the house he has his back to
    const dir = cam.getWorldDirection(V()), p = anchor.position;
    const spots = [[-8.6, -22.4], [8.6, -22.4], [0, -22.6]].map(([x, z]) => ({ x, z, see: ((x - p.x) * dir.x + (z - p.z) * dir.z) / Math.max(.1, Math.hypot(x - p.x, z - p.z)) }));
    spots.sort((u, w) => u.see - w.see); const S0 = spots[0];
    D.who = pair; D.phase = 'come'; D.t = 0;
    pair.forEach((k, i) => {
      X().sendTo(k, 'road', S0.x + i * .9, S0.z - i * .6, Math.PI);
      const n = X().npcOf(k); if (!n) return;
      n.hunting = true; n.posed = true; n.seated = false; n.lookAt = null; n.walking = true; n.forceEmo = null;
    });
    G.audio()?.mechanicalNoise(.5, 180, .8, .1, -.3);
    G.line(`(Behind you, up by the house, a door. ${pair.length > 1 ? 'Two of them' : X().nm(pair[0])} coming down through the wet grass, not talking.)`);
  }
  function ditchTick(dt) {
    const D = RITE.ditch; if (!D || D.phase === 'done' || RITE.canalDone) return;
    D.t += dt;
    const here = G.zoneName() === 'road', p = anchor.position;
    if (D.phase === 'wait') {
      // a few seconds after the paper, once he has read it
      // v58: only what really stops it: the paper still open, or a strike happening. The rest of the house being busy
      // (a session at the table, a gathering, somebody's plot) must not hold it up: in play it never ends
      const since = now() - RITE.ropeAt, rq = soc()?._req?.scene;
      if (since > 10 && rq !== 'strike' && rq !== 'dead' && (G.canAct() || since > 30) && !G.docOpen?.()) ditchStart();
      return;
    }
    const ns = (D.who || []).map(k => X().npcOf(k)), alive = D.who.filter(k => X().alive(k) && X().npcOf(k));
    if (!alive.length) { ditchEnd('nobody'); return; }
    if (D.phase === 'come' || D.phase === 'ask') D.who.forEach((k, i) => { const n = ns[i]; if (n && (!n.object.visible || n.object.parent !== G.zoneGroup?.('road') && G.zoneGroup)) { X().sendTo(k, 'road', n.object.position.x, n.object.position.z, n.object.rotation.y); n.hunting = true; n.posed = true; } });
    if (D.phase === 'come') {
      // they come to him, wherever he is on this side of the house; if he has gone back in, they wait at the stake
      const tx = here ? p.x : SPOT.x + .6, tz = here ? Math.max(p.z + 1.8, CZ + TOPH + .6) : CZ + TOPH + 1;
      let near = 0;
      D.who.forEach((k, i) => { const n = ns[i]; if (!n) return; const side = i ? 1.3 : -.4;
        const d = stepN(n, tx + side, tz + i * .5, 1.7, dt); n.lookAt = here ? tobiaHead() : null;
        if (d < .3 || Math.hypot(n.object.position.x - p.x, n.object.position.z - p.z) < 2.6) { n.walking = false; faceTo(n, p.x, p.z, dt); near++; } });
      const free = (G.canAct() && !soc()?.S?.ui) || D.t > 60;   // v58: never wait on the rest of the house forever
      if (here && near && Math.hypot(ns[0].object.position.x - p.x, ns[0].object.position.z - p.z) < 3.4 && free && !G.docOpen?.()) ditchAsk(D, ns);
      else if (here && D.t > 70 && !G.docOpen?.()) { ns.forEach((n, i) => { if (n) { n.object.position.set(p.x + (i ? 1.6 : -.6), 0, Math.max(p.z + 2.2, CZ + TOPH + .8)); n.object.position.y = groundAt(n.object.position.x, n.object.position.z).h; } }); ditchAsk(D, ns); }
      return;
    }
    if (D.phase === 'ask') {
      ns.forEach(n => { if (n) { n.walking = false; faceTo(n, p.x, p.z, dt); n.lookAt = tobiaHead(); } });
      // whatever took the question away (a door, a blow, somebody else talking), it has had its answer: he walked off, or he said nothing
      if (D.t > 4) { if (soc()?.S?.ui?.title === 'THE DITCH') D.lost = 0; else if ((D.lost = (D.lost || 0) + dt) > 4 && !soc()?.S?.ui) { if (here) ditchCalm(D, 'silent'); else ditchWrong(D, 'walked'); } }
      return;
    }
    if (D.phase === 'after' && D.t > 3.5 && !soc()?._req?.scene) ditchEnd(D.how);
  }
  function ditchAsk(D, ns) {
    D.phase = 'ask'; D.t = 0; D.cold = ditchCold(D.who);
    const [a, b] = D.who, A = X().nm(a);
    if (D.cold) later(1.2, () => { if (RITE.ditch === D && D.phase === 'ask') G.line(`(${b ? 'Neither of them' : A} looks at the rope any more. They are looking at you, and at the water, and at you.)`); });
    G.attend?.(() => headOf(ns[0]), { dur: 2.4, fov: 34, strength: .7, pri: 3, tag: 'ditch' });
    ditchSay(a, pick([`(a little out of breath from the bank) What are you doing down there, Tobia? (${pr3(a).His} eyes go to the rope in your hand, and stay there.)`, `Tobia. (${pr3(a).He} looks at the rope. At the paper.) Where did you find that?`]));
    later(2.4, () => {
      if (RITE.ditch !== D || D.phase !== 'ask') return;
      soc().offerExt('THE DITCH', `${A}${b ? ' and ' + X().nm(b) : ''}, at the top of the bank. They are looking at the rope.`, [
        ['“It’s nothing. A rope. I’ll put it back where it was.”', () => ditchCalm(D, 'back')],
        ['“‘The milk of mine, water sundered.’ He went in by himself.”', () => ditchCalm(D, 'faith')],
        ['“Somebody held him under. There’s hair in the knot.”', () => ditchWrong(D, 'accuse')],
        ['“I’m taking this to the carabinieri.”', () => ditchWrong(D, 'police')]
      ], { timeout: 16, onTimeout: () => ditchCalm(D, 'silent'), leave: () => ditchWrong(D, 'walked') });
    });
  }
  function ditchCalm(D, how) {
    if (D.cold) { ditchWrong(D, { back: 'kept', faith: 'mouth', silent: 'silent' }[how] || how); return; }   // v62: past a point, nothing he says is the right thing
    const [a, b] = D.who, A = X().nm(a);
    D.phase = 'after'; D.t = 0; D.how = how;
    if (how === 'back') {
      ditchSay(a, 'Put it back, then. (He watches you do it, all the way down into the water.) Nobody needs to find things twice.');
      later(.8, () => { const L = RITE.ropeLoop; if (L) { L.position.y = WY - .09; L.rotation.x = -Math.PI / 2 + .3; } splash(SPOT.x - .2, CZ + TOPH - 2.1, .3); });
      D.who.forEach(k => X().affect(k, { t: .25 }, 'You put the rope back in the ditch when you were asked.'));
    } else if (how === 'faith') {
      ditchSay(a, `(${pr3(a).His} face opens.) You read it. (To ${b ? X().nm(b) : 'nobody'}, quietly:) He read it.`);
      if (b) later(2.6, () => ditchSay(b, 'Nobody held him. He went down to be completed. Give it to me now, Tobia. Gently.'));
      D.who.forEach(k => X().affect(k, { t: .45, g: -.3 }, 'At the ditch you said Aurelio’s words back to them.'));
      D.t = -2.5;
    } else {
      ditchSay(a, `(${pr3(a).He} takes the rope out of your hand without asking, and the paper with it.) Give it here. You’re cold. Go inside.`);
      D.who.forEach(k => X().affect(k, { g: .3 }, 'At the ditch you said nothing, and let them take the rope.'));
    }
    G.journal({ id: 'ditch-who', title: 'Who came down to the ditch', description: `${A}${b ? ' and ' + X().nm(b) : ''} came down from the house while I had the rope in my hand. ` + ({ back: 'I said it was nothing and put it back in the water. They watched me do it.', faith: 'I said Aurelio’s words back to them. They took the rope from me as if it were something holy.', silent: 'I said nothing. They took it out of my hand.' }[how]), kind: 'what happened', zone: 'road' });
  }
  function ditchWrong(D, how) {
    const [a, b] = D.who;
    D.phase = 'drown';
    ditchSay(a, { accuse: '(Very quietly.) Say it again. Say who.', police: '(Something goes out of ' + pr3(a).his + ' face.) No. No, you’re not.', walked: 'Where are you going with that? Tobia. TOBIA.', mouth: '(' + pr3(a).His + ' face closes like a door.) Don’t. Don’t you say his words. Not in your mouth.', kept: 'You’d put it back. (' + pr3(a).He + ' almost smiles.) You’d put it back and then you’d come back for it.', silent: '(Nobody says anything for a long time. Then:) No. You don’t get to say nothing. He said nothing too, at the end.' }[how] || 'No.');
    if (b) later(1.3, () => ditchSay(b, pick(['Not him too. Not another one asking.', 'He knows. Look at him. He knows.', 'Then it has to be the water. It has to be the same water.'])));
    G.peril?.shock?.(.35); raise(.12);
    later(2.8, () => { if (RITE.ditch === D && D.phase === 'drown' && !RITE.drown) drownStart(D, how); });
  }
  // ---------------------------------------------------------------------------------------------
  // v62 — THE WATER. If the ones who come down to the ditch have stopped trusting him, or he says the
  // wrong thing, they do not stab him and run: they put him in the water where the rope was.
  // Why him: for them Aurelio did not drown, he went down "to be completed" ("I sunk / as I levitate").
  // That belief only holds if nobody held him. Tobia has the rope with hair in the knot and the poem in
  // his head: he is the one piece of the world that says otherwise. A group that has agreed on a
  // miracle cannot argue with a witness, it can only remove him (Festinger, Riecken & Schachter, When
  // Prophecy Fails, 1956: disconfirmation hardens the believers). And the way they remove him is the
  // way they explain Aurelio: if the guest goes in too, it is the water that calls people, not hands.
  // Everybody's hands, nobody's hands, unanimity restored by one more body (Girard, Violence and the
  // Sacred, 1972; The Scapegoat, 1982). He survives only by doing to one of them what was done to Aurelio.
  // Framed like a painting of the period: a static, symmetric picture from across the water, one lantern,
  // the lens slowly letting go; a narrator who knows how it ends and is too polite to say so plainly.
  // ---------------------------------------------------------------------------------------------
  function ditchStanding(k) { const r = soc()?.S?.rel?.[k]; return r ? r.trust - r.grievance - r.fear * .5 : 0; }
  function ditchCold(who) { const v = (who || []).map(ditchStanding); return v.length > 0 && v.reduce((a, b) => a + b, 0) / v.length < -.45; }   // Dario and Walter start near -.33: it takes trust lost, not their temper
  let blCard = null, drownEl = null;
  function narrator(text, dur = 6) {
    if (!blCard) { blCard = document.createElement('div'); blCard.id = 'bl-card'; document.body.appendChild(blCard); }
    blCard.textContent = text; blCard.classList.add('on'); clearTimeout(narrator.t); narrator.t = setTimeout(() => blCard?.classList.remove('on'), dur * 1000);
  }
  function drownHud(on, breath = 1, key = '', murk = 0) {
    if (!drownEl) { drownEl = document.createElement('div'); drownEl.id = 'drown'; drownEl.innerHTML = '<div class="murk"></div><div class="dr-bar"><i></i></div><div class="dr-key"></div>'; document.body.appendChild(drownEl); }
    drownEl.classList.toggle('on', on); if (!on) return;
    drownEl.querySelector('.murk').style.opacity = murk.toFixed(3);
    drownEl.querySelector('.dr-bar i').style.width = (Math.max(0, breath) * 100).toFixed(1) + '%';
    drownEl.querySelector('.dr-bar').classList.toggle('low', breath < .3);
    const k = drownEl.querySelector('.dr-key'); if (k.textContent !== key) k.textContent = key;
  }
  function lanternMesh() {
    const g = new THREE.Group(), iron = new THREE.MeshStandardMaterial({ color: 0x24211d, roughness: .55, metalness: .6 });
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, .13, 10), new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xff9a40, emissiveIntensity: 2.2, transparent: true, opacity: .8 })); g.add(glass);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(.07, .06, 10), iron); cap.position.y = .095; g.add(cap);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(.065, .07, .03, 10), iron); base.position.y = -.08; g.add(base);
    const bail = new THREE.Mesh(new THREE.TorusGeometry(.055, .004, 4, 14, Math.PI), iron); bail.position.y = .125; g.add(bail);
    const L = new THREE.PointLight(0xffa25a, 70, 16, 1.15); g.add(L); g.userData.light = L; return g;
  }
  function stakeMesh() {   // a surveyor's stake from the bank: white paint, a red band, the point black with mud
    const g = new THREE.Group();
    const wood = new THREE.Mesh(new THREE.BoxGeometry(.034, .5, .034), new THREE.MeshStandardMaterial({ color: 0xe9e4d6, roughness: .85 })); wood.position.y = .25; g.add(wood);
    const band = new THREE.Mesh(new THREE.BoxGeometry(.036, .07, .036), new THREE.MeshStandardMaterial({ color: 0xa8231b, roughness: .7 })); band.position.y = .4; g.add(band);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(.024, .09, 4), new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: .9 })); tip.rotation.y = Math.PI / 4; tip.position.y = -.045; tip.rotation.x = Math.PI; g.add(tip);
    const gore = new THREE.Mesh(new THREE.BoxGeometry(.037, .16, .037), new THREE.MeshStandardMaterial({ color: 0x5e0705, roughness: .15, metalness: .1, emissive: 0x160000 })); gore.position.y = .07; g.add(gore);
    return g;
  }
  function drownStart(D, how) {
    const who = (D.who || []).filter(k => X().alive(k) && X().npcOf(k)); if (!who.length) { ditchEnd('nobody'); return; }
    const a = who[0], b = who[1] || who[0], single = a === b, A = X().nm(a), B = X().nm(b), na = X().npcOf(a), nb = X().npcOf(b);
    const Z = G.zones()?.road?.group; if (!Z) { ditchEnd('nobody'); return; }
    D.phase = 'drown'; D.t = 0; D.how = how;
    const why = { accuse: 'At the ditch, with the rope in his hand, he said that somebody held Aurelio under.', police: 'At the ditch he said he was taking the rope to the carabinieri.', walked: 'At the ditch he walked away from us with the rope.', mouth: 'At the ditch he said Aurelio’s words, and they were not his to say.', kept: 'At the ditch he said he would put the rope back. Nobody believed him.', silent: 'At the ditch he said nothing at all, and we knew what that meant.' }[how] || 'At the ditch.';
    who.forEach(k => { const n0 = X().npcOf(k); if (n0.object.parent !== Z || !n0.object.visible) X().sendTo(k, 'road', SPOT.x + 1.1, CZ + 3, Math.PI); });
    who.forEach(k => { X().affect(k, { g: 1.2 }, why); const n = X().npcOf(k); n.hunting = true; n.posed = true; n.seated = false; n.walking = false; n.forceEmo = { anger: .7, contempt: .6 }; });
    // where: under the poplar, where the rope was. The picture is cut to it, as a painting is hung
    const ax = SPOT.x + 1.1, zT = CZ + .75, zB = CZ + 1.25, Pb = body(), A0 = G.audio();
    anchor.position.x = ax; anchor.position.z = zT + .2;
    const lantern = lanternMesh(); Z.add(lantern); const fill = new THREE.PointLight(0x8c9cb0, 22, 14, 1.2); fill.position.set(ax - 1.5, 2.6, CZ - 1.2); Z.add(fill); const stake = stakeMesh(); stake.visible = false; Z.add(stake);
    const dropGeo = new THREE.SphereGeometry(.0045, 6, 4), dropMat = new THREE.MeshStandardMaterial({ color: 0x780806, roughness: .15, emissive: 0x1a0000 }), drops = [];
    const spray = (at, dir, n0, sp) => { for (let i = 0; i < n0; i++) { const m = new THREE.Mesh(dropGeo, dropMat); m.position.copy(at); m.scale.setScalar(.6 + Math.random() * 1.4); Z.add(m); drops.push({ m, v: dir.clone().multiplyScalar(sp * (.5 + Math.random() * .8)).add(V((Math.random() - .5) * .6, Math.random() * .5, (Math.random() - .5) * .6)), life: 0 }); } };
    const cloud = new THREE.Mesh(new THREE.CircleGeometry(.5, 28), new THREE.MeshStandardMaterial({ map: splashTex('blood'), color: 0x8a0c08, transparent: true, opacity: 0, roughness: .1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
    cloud.rotation.x = -Math.PI / 2; cloud.position.set(ax + .3, WY + .006, CZ + .5); cloud.scale.setScalar(.2); Z.add(cloud);
    const grass = [];   // what he leaves on the bank, going up it: it stays
    const R = RITE.drown = { a, b, single, ph: 'grab', t: 0, th: 0, lift: 0, breath: 1, last: '', struggles: 0, stakeAt: Infinity, beat: 0, bt: 0, hit: null };
    const dif = G.difficulty?.() ?? 1, drain = .078 + dif * .012;
    for (const n of [na, nb]) n.object.rotation.order = 'YXZ';
    // v63: the camera is an operator in the ditch with them, not a painting on the far bank: it is already
    // moving when the picture comes up (in medias res), follows on a spring, breathes in the hand, rolls a
    // little off the horizon when it is close, and is knocked when something hits. The one with the lantern
    // stands back up the bank, out of the struggle, so the frame has air in it.
    const AX = ax + 2.25, AZ = CZ + 3.15;
    const OP = R.op = { p: null, l: null, f: 40, r: 0, tt: 0, kick: 0 };
    const wob = (t, s) => Math.sin(t * 1.31 * s + .4) * .5 + Math.sin(t * 2.87 * s + 1.7) * .3 + Math.sin(t * 6.13 * s + 2.2) * .2;
    const operate = (dt, tp, tl, tf, o = {}) => {
      OP.tt += dt; OP.kick = Math.max(0, OP.kick - dt * 2.4);
      const k = 1 - Math.exp(-dt * (o.k ?? 2.2)), kl = 1 - Math.exp(-dt * (o.kl ?? 3.4));
      if (!OP.p || o.snap) { OP.p = tp.clone(); OP.l = tl.clone(); OP.f = tf; OP.r = o.roll || 0; }
      else { OP.p.lerp(tp, k); OP.l.lerp(tl, kl); OP.f += (tf - OP.f) * k; OP.r += ((o.roll || 0) - OP.r) * k; }
      const T = OP.tt, hh = (o.hh ?? .02) + OP.kick * .05, jp = V(wob(T, 1), wob(T + 7, 1.1), wob(T + 13, .9)).multiplyScalar(hh), jl = V(wob(T + 3, 1.3), wob(T + 5, 1.2), wob(T + 11, 1)).multiplyScalar(hh * 1.7);
      TP.shot = { pos: OP.p.clone().add(jp), look: OP.l.clone().add(jl), fov: OP.f, roll: OP.r + wob(T + 17, .7) * hh * .9, hide: o.hide };
    };
    // Tobia's body: kneeling in the bed of the ditch, the legs in the mud, pushed forward from the hips until the head is under
    R.pose = (P) => { P.root.rotation.order = 'YXZ'; P.root.position.set(ax, -1.78, zT); P.root.rotation.set(R.th, Math.PI, 0); P.pose = 'stand'; };
    const tHead = () => V(ax, -1.78 + 1.6 * Math.cos(R.th), zT - 1.6 * Math.sin(R.th));
    // v63: the lantern is held out over the water by its bail, at arm's length, in the hand (it used to float near a posed arm)
    const holdLantern = (P, dt) => { const ch = P.chest.getWorldPosition(V()), lat = P.arms[0].sh.getWorldPosition(V()).sub(ch).setY(0).normalize(), y = na.object.rotation.y, fw = V(Math.sin(y), 0, Math.cos(y));
      const W = na.object.position.clone().addScaledVector(fw, .5).addScaledVector(lat, .16).add(V(0, 1.3 * (na.rig?.k || 1), 0)); reachArm(P, 0, W, lat.clone().add(V(0, -.4, 0)), 1); poseHand(P.arms[0].H, 'grip', 1, dt, P.arms[0].sd);
      if (!R.lanternDown) { P.arms[0].wr.updateMatrixWorld(true); lantern.position.copy(V(0, -.09, -.02).applyMatrix4(P.arms[0].wr.matrixWorld)).add(V(0, -.18, 0)); } };
    // v63: dragging him by the collar: both hands in it, behind and below, the arms straight with his weight
    const dragCollar = (P, dt) => { const col = (nb.rig?.neck || nb.object).getWorldPosition(V()), ch = P.chest.getWorldPosition(V());
      for (const j of [0, 1]) { const lat = P.arms[j].sh.getWorldPosition(V()).sub(ch).setY(0).normalize(); reachArm(P, j, col.clone().addScaledVector(lat, .07).add(V(0, .05, 0)), lat.clone().add(V(0, -.3, 0)), 1); poseHand(P.arms[j].H, 'fist', 1, dt, P.arms[j].sd); } };
    // v63: the holder's hands are on the back of his neck, really on it (two-bone IK to the nape), elbows out
    // and up over it, fingers closed; they were posed in the air in front of the holder's own chin
    const holdNeck = (P, dt) => { const nape = (Pb.neck || Pb.head).getWorldPosition(V()), toB = nb.object.position.clone().sub(nape).setY(0).normalize(), ch = P.chest.getWorldPosition(V());
      for (const j of [0, 1]) { const lat = P.arms[j].sh.getWorldPosition(V()).sub(ch).setY(0).normalize(), T = nape.clone().addScaledVector(lat, .06).addScaledVector(toB, .085).add(V(0, .06, 0));
        reachArm(P, j, T, lat.clone().add(V(0, .75, 0)).addScaledVector(toB, .35), 1); poseHand(P.arms[j].H, 'grip', 1, dt, P.arms[j].sd); } };
    const neck = () => (nb.rig?.head ? nb.rig.head.getWorldPosition(V()) : nb.object.position.clone().add(V(0, 1.6, 0))).add(V(.06, -.03, .01));
    const lines = [
      [.6, () => narrator('It is a peculiarity of people who have agreed upon a miracle that they will forgive a man anything except a question; and no question is so dangerous as one asked with the rope still in your hand.', 7.5)],
      [1.4, () => ditchSay(a, single ? '(Very gently, the way you talk to an animal you are about to kill.) You read it. It’s in you now, his words. In a mouth that asks questions. They can’t stay there.' : 'You read it. It’s in you now, his words — in a mouth that asks questions. They can’t stay there, Tobia.')],
      [4.6, () => ditchSay(b, 'If you go in too, then he went in by himself. Then nobody held him. Do you see? Then nobody ever held anybody.')],
      [7.4, () => ditchSay(a, '(Holding the lantern out over the water, so it can be seen.) It’s all right. It’s the same water. He’s in it.')]
    ];
    G.clearLines(); G.block(true); A0?.mechanicalNoise(.6, 160, .7, .12, 0);
    G.story({ type: 'v8', t: 0, i: 0, lines: [], quiet: true, skippable: false, skip: () => {}, update: (st, dt) => {
      R.t += dt; const t = st.t, AU = G.audio();
      while (lines.length && t >= lines[0][0]) lines.shift()[1]();
      // where everybody is, every frame: nobody walks in a painting
      // the one holding him stands in the ditch beside him, bent over, both hands on the back of his neck
      const bx = ax + .36, wz = CZ + .95, fallen = R.fall || 0;
      if (R.ph !== 'drag') {
        // v63: he stands behind and over Tobia (it said 'a knee in your back' and he stood beside him, out of reach,
        // bending backwards: the Euler order was XYZ). The bend is solved each frame so that his shoulders come
        // down to a forearm's length above the nape and his hands can really be on it.
        const nape = (Pb.neck || Pb.head).getWorldPosition(V()), Hs = 1.5 * (nb.rig?.k || 1);
        let lean, bz, by;
        if (R.ph === 'strike') { lean = Math.max(-.25, (R.lean0 ?? .82) - R.t * 1.2); bz = R.bz0 ?? wz; by = groundAt(bx, bz).h; }
        else { const g = (z) => { const h = groundAt(bx, z).h; return h < WY - .1 ? h - .34 : h; }; /* in the water his feet sink into the same mud as Tobia's knees */ let z = nape.z + 1, c = 1, best = 1e9;
          // where to stand: down the bank until the shoulders can come to the nape (sampled, the least error)
          for (let zz = nape.z + .35; zz < nape.z + 1.6; zz += .05) { const y = g(zz); if (y > WY - .3 && best < 1e8) continue; const cc = THREE.MathUtils.clamp((nape.y + .36 - y) / Hs, .35, 1), sz = zz - Hs * Math.sqrt(1 - cc * cc), sy = y + Hs * cc, e = Math.hypot(sz - nape.z - .26, sy - nape.y - .36); if (e < best - .01) { best = e; z = zz; c = cc; } }
          const k = R.bz0 == null ? 1 : Math.min(1, dt * 4); bz = R.bz0 == null ? z : R.bz0 + (z - R.bz0) * k; lean = R.lean0 == null ? Math.acos(c) : R.lean0 + (Math.acos(c) - R.lean0) * k; by = g(bz); R.lean0 = lean; R.bz0 = bz; }
        const wz2 = bz + fallen * .55;
        nb.object.position.set(ax - .12, by + fallen * .06, wz2); nb.object.rotation.order = 'YXZ'; nb.object.rotation.set(lean * (1 - fallen) - 1.45 * fallen, Math.PI, 0);
        if (R.ph === 'grab' || R.ph === 'under' || (R.ph === 'strike' && R.t < .3)) nb.armPose = holdNeck;
      }
      if (!single && R.ph !== 'drag') { na.object.position.set(AX, groundAt(AX, AZ).h, AZ); na.object.rotation.set(0, Math.PI - .45, 0); na.armPose = holdLantern; na.lookAt = tHead(); }
      if (!R.lanternDown && (single || R.ph === 'drag')) { const hold = single ? V(ax - .9, groundAt(ax - .9, CZ + 2.3).h + .06, CZ + 2.3) : na.object.position.clone().add(V(-.22, 1.18, -.42)); lantern.position.copy(hold); }
      const L = lantern.userData.light; L.intensity = 70 * (.92 + Math.sin(t * 13) * .04 + Math.sin(t * 7.3) * .04);
      // the blood: drops off the stake and the neck, into the water and onto the grass
      for (const d of drops) { if (d.dead) continue; d.life += dt; d.v.y -= 9.8 * dt; d.m.position.addScaledVector(d.v, dt); d.m.scale.y = 1 + Math.min(2.4, d.v.length() * .5);
        const gy = Math.max(WY, groundAt(d.m.position.x, d.m.position.z).h);
        if (d.m.position.y <= gy + .004 && d.v.y < 0) { d.dead = true; Z.remove(d.m); if (gy > WY + .01 && grass.length < 60 && Math.random() < .5) { const s2 = new THREE.Mesh(new THREE.CircleGeometry(.012 + Math.random() * .03, 8), new THREE.MeshStandardMaterial({ map: splashTex('blood'), transparent: true, roughness: .2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); s2.rotation.x = -Math.PI / 2; s2.position.set(d.m.position.x, gy + .01, d.m.position.z); Z.add(s2); grass.push(s2); } else cloud.scale.setScalar(Math.min(4.2, cloud.scale.x + .006)); }
        else if (d.life > 3) { d.dead = true; Z.remove(d.m); } }
      // 1. THE PICTURE: from across the water, low, square to the bank; the lens opens out slowly
      if (R.ph === 'grab') {
        R.th = Math.min(1.19, Math.max(0, (t - 2.2) / 6) ** 1.4 * 1.19);
        if (t > 3 && Math.random() < dt * 3) splash(ax, zT - .9, .3, .7);
        // already in it when the picture comes up: over the holder's shoulder, close, looking down at the back
        // of his neck and the hands on it; then round and down with them to the waterline as his face goes in
        // (he kneels facing the water, -z; the holder is behind him, up the bank, +z): first from the side, in
        // profile, both of them; then round toward the water and down, to his face; then at the waterline,
        // the surface he is being pushed into and the holder's arms going down into it
        const hd = tHead(), nk = neck(), mid = hd.clone().lerp(nk, .45), lo = (v) => { v.y = Math.max(WY + .16, v.y); return v; };
        if (t < 3.2) { const u = t / 3.2; operate(dt, lo(V(ax + 2.05 - u * .3, nk.y + .3 - u * .08, zT - .95 - u * .35)), mid, 40, { snap: t < .05, hh: .026, roll: -.04, k: 2.2 }); }
        else if (t < 6.6) { const u = (t - 3.2) / 3.4, e = u * u * (3 - 2 * u), ph = 1.75 + e * .85, r0 = 1.95 - e * .5; operate(dt, lo(hd.clone().add(V(Math.sin(ph) * r0, .5 - e * .38, Math.cos(ph) * r0))), mid.clone().lerp(hd, .35 + e * .45), 40 - e * 6, { hh: .022 + e * .01, roll: .035 * e, k: 1.6 }); }
        else { const u = Math.min(1, (t - 6.6) / 2.9), surf = V(hd.x, WY + .04, hd.z); operate(dt, lo(V(hd.x + .95 - u * .2, WY + .42 - u * .22, hd.z - .85 + u * .15)), surf.lerp(nk, .28 - u * .18), 36 - u * 8, { hh: .03 + u * .02, roll: -.05 - u * .04, k: 2 }); }
        if (t > 9.5) { R.ph = 'under'; R.t = 0; R.stakeAt = 6.2; splash(ax, zT - 1.3, 1, 1.6); AU?.mechanicalNoise(.5, 260, .7, .3, 0); AU?.setMuffle?.(true, .2); G.peril?.shake?.(.6); G.line(single ? `(${A} puts a knee in your back and your face in the water.)` : `(${B} puts a knee in your back and your face in the water. Up on the bank, ${A} holds the lantern out so there is light to do it by.)`); }
        return;
      }
      // 2. UNDER: his eyes, his breath. A and D, one then the other, to fight; the hand finds the stake in the mud
      if (R.ph === 'under') {
        R.breath -= dt * drain * (R.lift > 0 ? .4 : 1); R.lift = Math.max(0, R.lift - dt);
        R.th = 1.19 - (R.lift > 0 ? .3 * Math.sin(Math.min(1, R.lift / .45) * Math.PI) : 0);
        const hd = tHead(), above = hd.y > WY + .04;
        if (above && !R.gasped) { R.gasped = true; R.breath = Math.min(1, R.breath + .05); AU?.mechanicalNoise(.25, 900, .9, .14, 0); splash(ax, hd.z, .55, 1.2); } if (!above) R.gasped = false;
        if (R.struggles >= 7 && R.stakeAt > R.t + 1) R.stakeAt = R.t + 1;
        if (R.t > R.stakeAt && !R.found) { R.found = true; AU?.mechanicalNoise(.2, 300, 1, .1, -.4); G.line('(Your hand, in the mud of the bank, closes round something square and smooth: the white stake. The one the rope was tied to.)'); }
        R.bt += dt * (1.4 + (1 - R.breath) * 1.8); if (R.bt > 1) { R.bt = 0; AU?.mechanicalTone(52, 34, .16, 'sine', .14 + (1 - R.breath) * .14, 0); if (Math.random() < .5) AU?.mechanicalNoise(.18, 180 + Math.random() * 120, .5, .06, 0); }
        TP.shot = { pos: hd.clone().add(V(0, .05, 0)), look: hd.clone().add(V(Math.sin(t * 9) * .05 * R.lift, -.75, -.55)), fov: 76 - (1 - R.breath) * 18, hide: true, roll: Math.sin(t * 7.3) * .09 * R.lift * 2 + Math.sin(t * 1.7) * .03 * (1 - R.breath) };
        drownHud(true, R.breath, R.found ? 'E — THE STAKE' : 'A  D  A  D — FIGHT', above ? .25 : .62 + (1 - R.breath) * .36);
        if (R.breath <= 0) { R.ph = 'dead'; R.t = 0; G.line('(The water stops being cold.)'); AU?.mechanicalNoise(1.2, 120, .5, .25, 0); }
        return;
      }
      if (R.ph === 'dead') {
        drownHud(true, 0, '', Math.min(1, .9 + R.t * .1)); TP.shot = { pos: tHead(), look: tHead().add(V(0, -.8, -.5)), fov: 52, hide: true };
        if (R.t > 2.6 && !R.died) { R.died = true; AU?.setMuffle?.(false, .2); G.die?.('IN THE SCOLO', 'They held you until the water stopped moving, and a while after, to be sure. In the morning the house agreed that you had gone in by yourself, to be with him. Nobody had to lie. By then they all believed it.'); }
        return;
      }
      // 3. THE STAKE: up out of the water, and into the side of his neck, under the ear
      if (R.ph === 'strike') {
        const s = R.t; R.th = Math.max(.12, 1.19 - s * 3.2);
        const nk = neck(), from = tHead().add(V(.55, .05, .2));   // his right arm, swung: the point goes in at the side of the neck
        if (s < .14) { stake.visible = true; const q = s / .14, dir = nk.clone().sub(from).normalize(); stake.position.copy(from.clone().lerp(nk, .45 + q * .55)).addScaledVector(dir, -.12); stake.lookAt(stake.position.clone().add(dir)); stake.rotateX(-Math.PI / 2); }
        if (s >= .14 && !R.hit) { R.hit = true; AU?.mechanicalNoise(.09, 520, 2.2, .45, 0); AU?.mechanicalTone(84, 40, .45, 'sine', .3, 0); AU?.setMuffle?.(false, .1); G.peril?.shake?.(1); G.peril?.splat?.(.9); spray(nk, V(-.4, .6, -1).normalize(), 70, 3); drownHud(false); G.line(`(${B} makes a sound that is not a word. ${pr3(b).His} hand goes to ${pr3(b).his} neck and comes away full, and ${pr3(b).he} looks at it the way Franco looked at his.)`); }
        if (R.hit) { const dir = nk.clone().sub(from).normalize(); stake.position.copy(nk).addScaledVector(dir, .07); stake.lookAt(stake.position.clone().add(dir)); stake.rotateX(-Math.PI / 2); }   // the point in, the white wood standing out of him
        // the pump: a heart going fast, out through the hole round the wood; harder each time he pulls at it
        if (R.hit) { R.beat += dt * 2.1; if (R.beat > 1) { R.beat = 0; spray(nk, V(.7 + Math.random() * .3, .5, -.5).normalize(), 40, 2.6); AU?.mechanicalTone(60, 40, .12, 'sine', .12, 0); if (s < 2) G.peril?.splat?.(.25); } if (Math.random() < dt * 30) spray(nk.clone().add(V(0, -.05, 0)), V(0, -1, 0), 1, .3); }
        cloud.material.opacity = Math.min(.9, s * .16); cloud.scale.setScalar(Math.min(4.2, Math.max(cloud.scale.x, .3 + s * .45)));
        nb.lookAt = from; if (s > .3) G.peril?.pose?.(nb, 'skullRaise', 'skullRaise', 1);
        if (s > 2.2) R.fall = Math.min(1, (s - 2.2) / 1.1) ** 2; if (s > 3.3 && !R.splashed) { R.splashed = true; splash(bx, wz + .9, 1, 1.8); AU?.mechanicalNoise(.6, 300, .6, .3, 0); }
        // out of the water with the arm: the lens comes up off his face and swings with the stake into the neck,
        // is knocked when it goes in, then creeps round to the wound while it pumps; as the holder goes over,
        // it sinks with them to the waterline and stays there, close, unsteady, while the water reddens
        if (s < .14) { const q = s / .14; operate(dt, tHead().add(V(.12, .12, -.08)).lerp(from, q * .45), nk.clone().lerp(stake.position, .3), 46 - q * 6, { snap: s < dt * 1.5, hh: .04, roll: .14 * (1 - q), k: 9, kl: 12 }); }
        else if (s < 2.3) { if (!R.kicked) { R.kicked = true; OP.kick = 1; } const u = (s - .14) / 2.16, e = u * u * (3 - 2 * u); operate(dt, nk.clone().add(V(.9 - .38 * e, .06 + .08 * e, -.62 + .3 * e)), nk.clone().add(V(-.1, -.12, 0)), 38 - e * 9, { hh: .028 - e * .01, roll: -.05, k: 3 }); }
        else { const hn = (nb.rig?.head ? nb.rig.head.getWorldPosition(V()) : nb.object.position.clone().add(V(0, 1.4, 0))), u = Math.min(1, (s - 2.3) / 2.2), e = u * u * (3 - 2 * u);
          operate(dt, V(bx - 1.25 - e * .45, Math.max(WY + .3, hn.y + .25 - e * .55), wz - .55 - e * .35), hn.clone().lerp(V(bx, WY + .1, wz + .6), e * .5), 36 - e * 4, { hh: .018 + e * .008, roll: .05 * e, k: 1.3 }); }
        if (s > 7) { R.ph = 'drag'; R.t = 0; R.from = nb.object.position.clone(); narrator('The stake had been put in the bank by the Consorzio to measure the water. That night it measured something else: about a hand’s breadth of ' + B + ', and the time it takes a heart to empty a man onto the grass — which is longer than one would think, and was, on this occasion, long enough.', 9); }
        return;
      }
      // 4. AFTER: the same picture as before, the lens letting go; one of them dragging the other up the bank by the collar
      if (R.ph === 'drag') {
        const s = R.t, k = Math.min(1, Math.max(0, (s - 2) / 8));
        if (!single) {
          if (s < 2) { { const u = Math.min(1, s / 2), e = u * u * (3 - 2 * u); na.object.position.lerpVectors(V(AX, groundAt(AX, AZ).h, AZ), V(bx + .3, groundAt(bx + .3, wz + 1.6).h, wz + 1.6), e); na.object.rotation.set(0, Math.atan2(bx + .3 - AX, wz + 1.6 - AZ), 0); } na.walking = true; if (s > 1.2 && !R.lanternDown) { R.lanternDown = true; lantern.position.set(ax + 1.1, groundAt(ax + 1.1, CZ + 2.3).h + .07, CZ + 2.3); } }
          else { const zz = wz + 1.6 + k * 3.6; na.object.position.set(bx + .3, groundAt(bx + .3, zz).h, zz); na.object.rotation.set(0, 0, 0); na.walking = s < 10; na.armPose = dragCollar; if (!R.said) { R.said = true; ditchSay(a, `(Down the bank, into the water to the knee, not looking at you. ${pr3(a).He} takes ${B} by the collar and pulls.) Press on it. Press, I said. — No. Don’t you touch ${pr3(b).him}. You’ve done enough touching.`); } }
        } else if (!R.lanternDown) R.lanternDown = true;
        const zz = wz + .95 + k * 3.4; nb.object.position.set(bx + (single ? 0 : .1), groundAt(bx, zz).h + .05, zz - (single ? 0 : .7)); nb.object.rotation.set(single ? 1.2 : -1.45, single ? 0 : Math.PI, 0);
        if (k > 0 && k < 1 && Math.random() < dt * 22) spray(neck(), V(0, -1, 0), 2, .4);
        cloud.material.opacity = Math.min(.82, .82 * (1 - Math.max(0, s - 9) / 8));
        // a low tracking shot up the bank in front of them, going backward as they come, the collar and the
        // heels in the grass; from 8 s it lifts off them and lets go, and they are small against the poplar
        { const zz2 = wz + .95 + k * 3.4, gp = V(bx + .9, groundAt(bx + .9, zz2 + 1.9).h + .42, zz2 + 1.9), lf = Math.max(0, (s - 8) / 4.5), e = lf * lf * (3 - 2 * lf);
          operate(dt, gp.add(V(.6 * e, 1.6 * e, 1.8 * e)), V(bx + .1, groundAt(bx, zz2).h + .25 + .3 * (1 - e), zz2 - .35), 40 - e * 6, { hh: .016 - e * .008, roll: -.03 * (1 - e), k: 1.1 }); }
        if (s > 12.5) drownEnd();
        return;
      }
    } });
    R.key = (code) => {
      if (R.ph !== 'under') return R.ph === 'strike' || R.ph === 'drag' || R.ph === 'grab';
      const side = code === 'KeyA' || code === 'ArrowLeft' ? 'L' : code === 'KeyD' || code === 'ArrowRight' ? 'R' : '';
      if (side && side !== R.last) { R.last = side; R.struggles++; R.lift = .45; G.peril?.shake?.(.25); splash(ax + (side === 'L' ? -.3 : .3), zT - 1.2, .45, 1); G.audio()?.mechanicalNoise(.15, 600, .8, .1, side === 'L' ? -.5 : .5); return true; }
      if ((code === 'KeyE' || code === 'Space') && R.found) { R.ph = 'strike'; R.t = 0; return true; }
      return !!side || code === 'KeyE' || code === 'Space';
    };
    // v71.1: what has to be undone however it ends. Drowned and awake on the porch, none of it was: the keys never came back
    R.clear = (lampFor) => {
      TP.shot = null; drownHud(false); Pb.root.rotation.set(0, Pb.root.rotation.y, 0); Pb.root.rotation.order = 'XYZ'; RITE.drown = null;
      drops.forEach(d => { if (!d.dead) Z.remove(d.m); }); Z.remove(stake); Z.remove(fill);
      const out = () => { lantern.userData.light.intensity = 0; Z.remove(lantern); }; if (lampFor) later(lampFor, out); else out();
      for (const n of [na, nb]) { n.object.rotation.set(0, n.object.rotation.y, 0); n.object.rotation.order = 'XYZ'; G.peril?.pose?.(n, null); }
      G.block(false);
    };
    function drownEnd() {
      G.audio()?.setMuffle?.(false, .4); R.clear(30);
      nb.wounded = 'neck'; RITE.ditchVictim = b;
      anchor.position.set(ax, anchor.position.y, CZ + 1.35);
      G.endStory(); G.resetLook?.(); TP.snap = true;
      G.flags?.()?.add('ditch-blood'); G.peril?.splat?.(.8); BODY.implicated += .5; raise(.18);
      X().affect(b, { f: 1.2, g: 1 }, 'At the ditch Tobia put the white stake into your neck.'); if (!single) X().affect(a, { f: .8, g: .6 }, `At the ditch Tobia put the stake into ${B}’s neck.`);
      X().truths().push(`At the ditch ${single ? B : A + ' and ' + B} tried to drown Tobia where Aurelio was found, so that Aurelio would have gone in by himself. Tobia put the surveyor’s stake into ${B}’s neck.`);
      G.journal({ id: 'ditch-blood', title: 'The stake', description: `They put my face in the water where the rope was. ${single ? '' : A + ' held the lantern so there would be light to do it by. '}${B} said that if I went in too, then Aurelio went in by himself. My hand found the stake in the mud and I put it into the side of ${B}’s neck, under the ear. It did not bleed. It emptied. ${single ? pr3(b).He + ' crawled up the bank on ' + pr3(b).his + ' own' : A + ' dragged ' + pr3(b).him + ' up the bank by the collar'} and the water round my knees went the colour of the wine at the table.`, kind: 'what happened', zone: 'road' });
      D.who = who; ditchEnd('struck');
    }
  }
  function drownKey(code) { return RITE.drown?.key ? RITE.drown.key(code) : false; }
  // v70: killed at the ditch, and awake on the porch: whatever happened down there has happened
  function comeTo() {
    RITE.drown?.clear?.(0); G.block(false); const D = RITE.ditch; if (D && D.phase !== 'done' && !RITE.canalDone && D.phase !== 'wait') ditchEnd('fled');
    TP.shot = null; TP.snap = true; const P = body(); if (P?.root) P.root.rotation.set(0, P.root.rotation.y, 0);
  }
  function ditchEnd(how) {
    const D = RITE.ditch || (RITE.ditch = {}); if (D.phase === 'done') return;
    D.phase = 'done'; D.how = how;
    RITE.canalDone = true; RITE.canalAt = now(); RITE.ditchHow = how;
    for (const k of D.who || []) {
      const n = X().npcOf(k); if (!n) continue;
      const m = soc()?._req?.motives?.[k]; if (m?.ditch) { m.alive = false; delete m.afterText; delete m.firstAfter; delete m.title; }
      n.forceEmo = null; n.stareUntil = 0; n.lookAt = null; G.peril?.pose?.(n, null);
      if (!X().alive(k)) continue;
      later(2 + Math.random(), () => { const q = X().npcOf(k); if (!q) return; G.peril?.unwield?.(q); q.posed = false; q.walking = false;
        X().walkTo(k, [[q.object.position.x, Math.max(q.object.position.z, CZ + TOPH + 1)], [-10, -24], [-9.5, -6.5], [0, -6.8]], () => { const r = X().npcOf(k); if (r) { r.hunting = false; X().returnHome(r); } }); });
    }
    // v59: what comes next is said by somebody, not shown: one of them, going back up the field
    { const a = (D.who || []).find(k => X().alive(k)); const calm = how !== 'attacked' && how !== 'fled';
      if (a && calm) later(6, () => { ditchSay(a, '(Over ' + pr3(a).his + ' shoulder, already walking.) Come up to the house when you’re done. Somebody isn’t well. You’ve got the car.'); G.nbSeed?.('house-hospital', a, 'somebody isn’t well, up at the house. I have the car'); });
      else if (how === 'struck') later(16, () => { G.line?.('(From the house, across the field, somebody is shouting for the car. Your car. Somebody will have to drive ' + X().nm(RITE.ditchVictim || a || '') + ', later, when the towel stops working, and it is going to be you.)'); G.nbSeed?.('house-hospital', 'tobia', 'They will want the car. For the neck. I did that'); });
      else later(14, () => { G.line?.('(From the house, across the field, somebody is shouting for the car. Your car.)'); G.nbSeed?.('house-hospital', 'tobia', 'Somebody at the house is shouting for the car. My car'); }); }
    if (how === 'attacked' || how === 'fled') G.journal({ id: 'ditch-who', title: 'Who came down to the ditch', description: `${(D.who || []).map(k => X().nm(k)).join(' and ')} came down from the house while I had the rope in my hand. I said the wrong thing. They came at me by the water where Aurelio was found.` + (how === 'fled' ? ' I ran. They let me go: they know where I sleep.' : ''), kind: 'what happened', zone: 'road' });
    raise(.08);
  }
  function startCanal(live) {
    const pair = canalPair(); if (!pair) { RITE.canalDone = true; return; }
    const [a, b] = pair, ext = X();
    ext.sendTo(b, 'road', KS.x, KS.z, Math.PI / 2); ext.sendTo(a, 'road', KS.x + 1.6, KS.z + .3, -Math.PI / 2);
    const A = ext.npcOf(a), B = ext.npcOf(b); for (const n of [A, B]) { n.hunting = true; n.posed = true; n.seated = false; n.lookAt = null; }
    A.lookAt = V(KS.x, 1.55, KS.z); B.lookAt = V(KS.x + 1.6, 1.6, KS.z + .3);
    RITE.canal = { a, b, phase: 'close', t: 0, ax: KS.x + 1.6, az: KS.z + .3, live };
    if (!live) { RITE.canal.phase = 'act'; RITE.canal.t = 0; RITE.canal.from = B.object.position.clone(); }
  }
  function finishCanal(C, A, B, here, d) {
    C.phase = 'after'; C.t = 0; RITE.canalDone = true; RITE.canalAt = now(); release(A);
    const nm = X().nm, seen = here && d < 25 ? 'all' : here && d < 70 ? 'some' : 'none';
    RITE.canalSeen = seen; RITE.canalNoticed = !!C.noticed;
    const how = seen === 'all' ? `I saw it from the road. They stood very close. ${nm(C.a)} had his hand on the back of ${nm(C.b)}'s neck, and then ${nm(C.b)} was in the water. ${nm(C.a)} looked up at me.` : seen === 'some' ? `From the road, in the fog: two shapes on the bank, very close, then one. Then nothing.` : `I was not there. Somebody was on the bank of the canal, and then nobody.`;
    const text = `${nm(C.a)} and ${nm(C.b)} went down to the canal. ${nm(C.a)} came back.` + ' ' + how;
    X().killed({ a: C.a, b: C.b, why: 'the canal', witnessed: seen !== 'none', heard: false, spot: { x: KS.x, z: CZ }, text, quietMark: true,
      placeMark: { prompt: '[ E ] THE BANK', line: `(${nm(C.b)} is face down where the bank goes into the water. The water is not deep. It never was. One of his shoes is still on the grass, set straight, as if somebody had put it there.)` } });
    BODY.implicated += seen === 'all' ? .5 : .25;
    G.journal({ id: 'canal', title: 'The canal', description: (BODY.implicated < 1 ? 'There will be an explanation. A fight, drink, an accident on the bank. ' : '') + how, kind: 'witness account', zone: 'road' });
    // the killer goes back to the house the long way, by the road, as if from an errand
    later(3, () => { const n = X().npcOf(C.a); if (!n) return; n.posed = false; X().walkTo(C.a, [[KS.x + 2, KS.z + 4], [-10, -24], [-9.5, -6.5], [0, -6.8]], () => { const m = X().npcOf(C.a); if (m) { m.hunting = false; X().returnHome(m); } }); });
    raise(.22); RITE.smirk = 'due';
  }
  // the next time he sits down at the table: Il Primo, from the dark end, the corner of the mouth
  function smirkTick() {
    if (RITE.smirk !== 'due' || G.zoneName() !== 'home' || !soc()?.seated || !G.canAct()) return;
    if (G.flags().has('primo-gone')) { RITE.smirk = 'done'; RITE.smirkAt = -1e9; return; }   // v60: his chair is empty by now
    const f = G.first?.(); if (!f?.rig || !f.object.visible) return;
    RITE.smirk = 'done'; RITE.smirkAt = now();
    later(2, () => { f.rig.smile = .38; G.attend?.(() => headOf(f), { dur: 3.2, fov: 24, strength: 1, pri: 3, force: true, tag: 'primo-smirk' }); later(3.4, () => { f.rig.smile = 0; }); });
  }


  // ---------------------------------------------------------------------------------------------
  // what he saw at the canal: the next time he sits at the table, after Il Primo's smile, he can say it
  // ---------------------------------------------------------------------------------------------
  function canalReportTick() {
    if (!RITE.canalDone || RITE.canalTold || !RITE.canalSeen || RITE.canalSeen === 'none') return;
    if (G.zoneName() !== 'home' || !soc()?.seated || !G.canAct() || X()?.busy() || soc()?.S?.ui) return;
    if (RITE.smirk === 'due' || now() - (RITE.smirkAt ?? -1e9) < 8) return;
    const C = RITE.canal; if (!C) return;
    RITE.canalTold = 'asking';
    const a = C.a, b = C.b, A = X().nm(a), B = X().nm(b), pa = pr3(a), pb = pr3(b), all = RITE.canalSeen === 'all';
    const present = () => (X().present() || []).map(q => q.key).filter(k => k !== 'primo' && k !== a);
    const silent = (why) => {
      RITE.canalTold = 'nothing'; BODY.implicated += .5;
      X().truths().push(all ? `You saw ${A} put ${B} in the canal, and said nothing.` : `You saw two shapes on the canal bank become one, and said nothing.`);
      if (RITE.canalNoticed && X().alive(a)) { X().affect(a, { t: .5 }, 'You kept quiet about the canal.'); later(4, () => { if (G.zoneName() === 'home') G.line(`(${A} fills your glass without being asked.)`); }); }
    };
    const opts = all ? [
      [`“I saw ${A} put ${B} in the canal.”`, () => {
        RITE.canalTold = 'table';
        X().truths().push(`You told the table you saw ${A} drown ${B} in the canal.`);
        if (X().alive(a)) { X().affect(a, { g: 1.6, f: .5 }, 'You told the table what you saw at the canal.'); soc()?.clickExt?.(a, 'He told the whole table about the canal.'); }
        for (const k of present()) X().affect(k, X().circle(k) === X().circle(a) ? { g: .4 } : { t: .3, f: .3 });
        G.line(`(Nobody stops eating. ${A} puts ${pa.his} spoon down, and picks it up again.)`);
        later(4, () => G.line(G.flags().has('primo-gone') ? '(Dario looks at the empty chair, as if it had spoken.) Dario: The water is not deep there. It never was.' : 'Il Primo: The water is not deep there. It never was.'));
        raise(.06);
      }],
      [G.flags().has('primo-gone') ? 'Tell Dario, later, when nobody is listening.' : 'Tell Il Primo, later, when nobody is listening.', () => {
        const gone = G.flags().has('primo-gone'), who = gone ? 'Dario' : 'Il Primo';
        RITE.canalTold = 'primo'; BODY.implicated += .5;
        X().truths().push(`You told ${who} what you saw at the canal, and nobody else.`);
        G.line(gone ? '(Later, by the stove, you tell Dario. He nods as if you had read him a time.) Dario: He would have written that down.' : '(Later, by the stove, you tell Il Primo. He listens with his head on one side.) Il Primo: Then you were there too.');
        later(40, () => { if (!X().alive(a)) return; X().affect(a, { g: .8, f: .2 }, `${who} told him that you saw.`); if (G.zoneName() === 'home') G.line(`(${A} stops behind your chair for a moment, and goes on.)`); });
      }],
      ['Say nothing.', () => silent()]
    ] : [
      ['“Somebody went into the canal tonight.”', () => {
        RITE.canalTold = 'vague';
        X().truths().push('You told the table you saw somebody go into the canal.');
        for (const k of present()) X().affect(k, { f: .3 });
        if (X().alive(a)) X().affect(a, { g: .5 }, 'You said something about the canal.');
        G.line('(Somebody says it is the fog. People see things in it. Nobody asks who.)');
      }],
      ['Say nothing.', () => silent()]
    ];
    soc()?.offerExt?.('THE CANAL', all ? `(${B}'s place is laid. ${A} is two chairs down from you, eating.)` : `(${B}'s place is laid. Nobody mentions it.)`, opts,
      { timeout: 25, onTimeout: () => silent(), leave: () => silent() });
  }
  // ---------------------------------------------------------------------------------------------
  // shared: a veil over the whole picture (black for a cut, white for Il Bianco), and pronouns
  // ---------------------------------------------------------------------------------------------
  let veil = null, mist = null;
  function veilTo(color, op, sec) {
    if (typeof document === 'undefined') return;
    if (!veil) { veil = document.createElement('div'); veil.id = 'empty-veil'; Object.assign(veil.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '30', opacity: '0', background: '#000' }); document.body.appendChild(veil); }
    veil.style.transition = `opacity ${sec}s linear`; veil.style.background = color; void veil.offsetWidth; veil.style.opacity = String(op);
  }
  // breath on the inside of a windscreen: it closes in from the edges
  function mistTo(op) {
    if (typeof document === 'undefined') return;
    if (!mist) { mist = document.createElement('div'); mist.id = 'empty-mist'; Object.assign(mist.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '29', opacity: '0', transition: 'opacity 1.2s linear', background: 'radial-gradient(ellipse at 50% 46%, rgba(210,214,212,0) 34%, rgba(196,201,199,.55) 68%, rgba(186,190,188,.86) 100%)' }); document.body.appendChild(mist); }
    mist.style.opacity = String(op);
  }
  const FEM = new Set(['marta', 'livia', 'ines', 'anna']);
  const pr3 = (k) => FEM.has(k) ? { he: 'she', He: 'She', him: 'her', his: 'her', His: 'Her' } : { he: 'he', He: 'He', him: 'him', his: 'his', His: 'His' };

  // ---------------------------------------------------------------------------------------------
  // THE HOSPITAL JOURNEY. Somebody goes down after the table. Tobia can take them in his car.
  // The road only goes one way in this fog; the passenger's breathing is the only sound; it stops.
  // He keeps driving until he stops the car himself. What he says at the house afterwards is kept.
  // ---------------------------------------------------------------------------------------------
  function hospitalCandidate() {
    const C = RITE.canal || {}, bad = new Set([C.a, C.b, 'primo']);
    const ok = (k) => !bad.has(k) && X()?.alive(k) && X().npcOf(k) && G.people().some(q => q.key === k);
    // the hand opened at the table goes bad; otherwise the glass does its work on somebody else
    if (RITE.ditchVictim && ok(RITE.ditchVictim)) return [RITE.ditchVictim, 'neck'];   // v62: the stake goes bad first
    if (RITE.gameDone && !RITE.gabriStopped && ok('gabri')) return ['gabri', 'hand'];
    const k = ['ottavio', 'pino', 'livia', 'sergio', 'marta', 'dario', 'franco', 'walter'].find(ok); if (k) return [k, 'glass'];
    // v48: the hospital cannot be skipped, so if the usual ones are gone it is whoever is left at the table
    const any = (k) => k !== 'primo' && X()?.alive(k) && X().npcOf(k) && G.people().some(q => q.key === k);
    const k2 = ['ines', 'gabri', 'aurelio', C.a, C.b, ...G.people().map(q => q.key)].filter(Boolean).find(any); return k2 ? [k2, 'glass'] : null;
  }
  // v68: the missions the road depends on prefer a quiet house, but do not wait for one for ever
  const HOLD = { t: 0, none: 0 };
  function myTurn(dt, grace = 12) {
    if (!X()?.busy()) return true; if (X().grave?.()) return false;
    HOLD.t += dt; return HOLD.t > grace;
  }
  function takeTurn() { HOLD.t = 0; HOLD.none = 0; soc()?.cancelInteraction?.(); }
  function hospitalTick(dt) {
    const H = RITE.hospital;
    if (!H) {
      if (!RITE.canalDone || now() - (RITE.canalAt || 0) < 50 || G.zoneName() !== 'home' || !G.canAct() || RITE.plugs || soc()?.S?.ui || !myTurn(dt)) return;
      if (RITE.canalTold === 'asking' || (RITE.canalSeen && RITE.canalSeen !== 'none' && !RITE.canalTold && now() - (RITE.canalAt || 0) < 150)) return;   // what he saw is asked first
      const c = hospitalCandidate();   // v48: never passed while there is anybody at the table
      if (!c) { if ((HOLD.none += dt) > 45) { HOLD.none = 0; RITE.hospital = { phase: 'reported', driven: true }; RITE.hospitalDone = true; RITE.hospitalAt = now(); G.line('(The chairs. The bowls, full. There is nobody left in this house to be ill.)'); } return; }
      takeTurn(); collapse(c[0], c[1]); return;
    }
    if (H.phase === 'down' && !X()?.alive(H.k)) { clearOd(); RITE.hospital = null; return; }   // gone before you took them: somebody else will fall
    if (H.phase === 'down' && H.offerAt === Infinity && !soc()?.S?.ui) H.offerAt = now() + 6;   // the question was lost behind something else: it is asked again
    if (H.phase === 'down' && now() > (H.offerAt ?? Infinity) && G.zoneName() === 'home' && G.canAct() && !soc()?.S?.ui && myTurn(dt)) { takeTurn(); offerHospital(); }
    if (H.phase === 'down') { const n = X()?.npcOf(H.k); if (n) { n.object.rotation.x = -1.45; n.object.rotation.y = H.yaw; n.object.position.set(H.at.x, .06, H.at.z); n.posed = true; n.seated = false; n.walking = false; n.raiseK = 0; } }
    if (H.phase === 'report-due' && G.zoneName() === 'home' && G.canAct() && now() > (H.reportAt || 0) && !soc()?.S?.ui && myTurn(dt)) { takeTurn(); report(); }
  }
  function collapse(k, why) {
    const n = X().npcOf(k), T = G.seats(), o = n.object.position, c = V(T.top[0], 0, T.top[1]), out = o.clone().sub(c).setY(0); if (out.lengthSq() < 1e-4) out.set(1, 0, 0); out.normalize();
    const at = o.clone().addScaledVector(out, 1.0); at.x = Math.max(G.home().bounds.minX + .9, Math.min(G.home().bounds.maxX - .9, at.x));
    RITE.hospital = { phase: 'down', k, why, at, yaw: Math.atan2(out.x, out.z), t0: now() };
    n.seated = false; n.posed = true; n.lookAt = null; n.talkT = 0;
    G.audio()?.mechanicalNoise(.4, 380, 1.1, .2, 0); dropOut(.9); raise(.06);
    G.attend?.(V(at.x, .3, at.z), { dur: 3, strength: .8, fov: 34, pri: 3, force: true, tag: 'collapse' });
    const N = X().nm(k), p = pr3(k);
    // v50: never said, only shown: the bottle open on the tiles and nothing in it, the pills that missed, the foam
    odProps(n, at, out);
    const line = why === 'neck'
      ? `(${N} is on the floor by ${p.his} chair. The tea towel round ${p.his} neck has gone black and stiff. Nobody called a doctor: a doctor asks how. All evening ${p.he} has been taking the pills for it, with the wine. The bottle under ${p.his} chair is open, and empty.)`
      : why === 'hand'
      ? `(${N} is on the floor between the chairs. The cloth round ${p.his} hand has gone black. All evening ${p.he} has been taking the pills for it, a few at a time, with the wine. The bottle under ${p.his} chair is open, and empty.)`
      : `(${N} is on the floor by ${p.his} chair. ${p.His} lips are grey and there is something white at the corner of ${p.his} mouth. ${p.He} still has the glass in ${p.his} hand. Under the chair, an amber bottle on its side, and two pink ovals on the tiles.)`;
    RITE.hospital.line = line; RITE.hospital.offerAt = now() + 2.4;   // offered from hospitalTick, and again if you walk off
  }
  function odProps(n, at, out) {
    // between the chair and where they lie, toward the table, where whoever stands over them will see it
    const H = RITE.hospital, grp = G.home().group, props = [], lat = V(-out.z, 0, out.x), P = (a, l) => at.clone().addScaledVector(out, -a).addScaledVector(lat, l);
    const v = amberVial({ empty: true, open: true }); const vp = P(.5, .32); v.rotation.set(0, Math.random() * 6, Math.PI / 2, 'YXZ'); v.position.set(vp.x, .018, vp.z); grp.add(v); props.push(v);
    const cap = v.userData.cap, cp = P(.3, .6); cap.position.set(cp.x, .008, cp.z); grp.add(cap); props.push(cap);
    props.push(...scatterPills(grp, P(.62, .05), 3, ['oval', 'oval', 'capsule']));
    // foam: a few white bubbles of saliva at the mouth
    const fm = new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: .25, transparent: true, opacity: .9 }), foam = new THREE.Group();
    for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.004 + Math.random() * .005, 8, 6), fm); b.position.set((Math.random() - .5) * .035, (Math.random() - .5) * .012, (Math.random() - .5) * .01); foam.add(b); }
    foam.position.set(.018, -.085, .1); n.rig?.head?.add(foam); props.push(foam);
    H.props = props;
  }
  function clearOd() { (RITE.hospital?.props || []).forEach(o => o.parent?.remove(o)); if (RITE.hospital) RITE.hospital.props = []; }
  // v48: the drive is required. Walter says to let them sleep; there is no answer but the car.
  function offerHospital() {
    const H = RITE.hospital, N = X().nm(H.k), p = pr3(H.k); H.offerAt = Infinity; H.asked = (H.asked || 0) + 1;
    const line = H.asked > 1 ? `(${N} is still on the floor. Nobody has moved ${p.him}. Walter says it passes. It is not passing.)` : H.line;
    soc()?.offerExt?.(N.toUpperCase(), line, [
      [`Carry ${p.him} out to your car.`, () => beginHospital()]
    ], { timeout: 24, onTimeout: () => notYet(), leave: () => notYet() });
  }
  function notYet() {
    const H = RITE.hospital; if (!H || H.phase !== 'down') return; H.offerAt = now() + 14;
    if (!H.toldWait) { H.toldWait = true; G.line(`(Walter says to let ${pr3(H.k).him} sleep it off. He picks the amber bottle up off the floor, looks at it, and puts it in his pocket. You know what you saw.)`); }
    raise(.03); BODY.implicated += .1;
  }
  function hideMember(k) { clearOd(); const n = X()?.npcOf(k); if (!n) return; n.object.visible = false; n.fate = 'gone'; n.posed = false; n.seated = false; n.object.rotation.x = 0; }
  function leaveThem(silent) {
    const H = RITE.hospital; if (!H || H.phase !== 'down') return; H.phase = 'left';
    const k = H.k, N = X().nm(k), p = pr3(k);
    G.line(`(Walter and Franco carry ${N} up the stairs. Walter says it passes. ${G.flags().has('primo-gone') ? 'Nobody looks at the empty chair.' : 'Il Primo does not get up.'})`);
    later(5, () => { hideMember(k); soc()?.memberGone?.(k); });
    X().truths().push(silent ? `You stood there while ${N} lay on the floor, and said nothing.` : `You let them carry ${N} upstairs to sleep.`);
    later(40, () => {
      G.journal({ id: 'hospital', title: N, description: `They said ${p.he} would sleep it off. In the morning ${p.his} place was laid and ${p.his} bowl was filled, and nobody went up the stairs.`, kind: 'witness account', zone: 'home' });
      if (G.zoneName() === 'home') G.line(`(${N}'s bowl is full. Ines fills it again anyway.)`);
      RITE.hospitalDone = true; RITE.hospitalAt = now(); raise(.12);
    });
    BODY.implicated += .5;
  }
  const SEAT_D = V(-.4, 1.42, .66), SEAT_P = V(.42, .02, .62), FACE_CAM = V(.22, 1.08, -.26), HANDS_CAM = V(.24, 1.32, -.5);
  function beginHospital() {
    const H = RITE.hospital, c = G.car?.(); if (!H || H.phase !== 'down') return;
    if (!c) { H.offerAt = now() + 14; G.line('(The car is not at the house.)'); return; }
    H.phase = 'carry'; G.block(true); veilTo('#000', 1, 1.1);
    const k = H.k, n = X().npcOf(k), N = X().nm(k);
    later(1.3, () => {
      hideMember(k);
      // the same body, sat in the passenger seat
      const Pp = makePerson(n.rig?.key || k, n.rig?.spec); Pp.look = null; Pp.lookW = 0; Pp.pose = 'sit'; c.car.add(Pp.root);
      Pp.root.position.copy(SEAT_P); Pp.root.rotation.y = Math.PI; Pp.root.scale.setScalar(.96);
      { const ev = amberVial({ empty: true, open: true }); ev.scale.setScalar(1.1); ev.rotation.set(.3, 0, 1.2); ev.position.set(.06, .58, .22); Pp.root.add(ev); }   // v50: in the lap, empty
      for (const o of c.car.children) if (Math.abs(o.position.x - .43) < .02 && Math.abs(o.position.z - .42) < .02 && Math.abs(o.position.y - .96) < .02) o.visible = false;   // the thermos on the seat: the seat is taken
      const fl = G.flags(), dead = fl.has('car-dead'); if (dead) fl.delete('car-dead');
      // v47: the drive is on its own road now, the provinciale across the Bassa (js/drive.js)
      const RD = G.provinciale(); G.enterZone('provinciale', [0, 0, 0]);
      const loc = G.el('location'); if (loc) loc.textContent = 'S.P. 41 DELLE VALLI / THE BASSA, AT NIGHT';
      H.carParent = c.car.parent; RD.zone.group.add(c.car);
      const p0 = RD.world(RD.start, ROAD.lane), h0 = RD.at(RD.start).h;
      c.car.position.copy(p0); c.car.rotation.set(0, h0 + Math.PI, 0); c.car.updateMatrixWorld(true);
      c.car.traverse(o => { if (o.isMesh && o.material?.transparent && o.material.opacity > .3 && o.material.opacity < .6 && !o.userData.glass0) { o.userData.glass0 = o.material; o.material = o.material.clone(); o.material.opacity = .1; o.material.color.set(0x8a9aa0); } });   // v47: you can see out of it
      const sw = steeringOf(c.car); if (sw) { sw.position.set(-.42, 1.0, .06); sw.rotation.x = .5; sw.material = sw.material.clone(); sw.material.color.set(0x4a4038); sw.material.roughness = .4; } c.cabin?.show(true);
      if (!c.car.userData.dashLight) { const dl = new THREE.PointLight(0xd88a2a, 0, 1.8, 2); dl.position.set(-.3, .98, -.28); c.car.add(dl); c.car.userData.dashLight = dl; }   // the wheel where a driver's hands are, not at arm's length and more
      const fog = G.scene.fog, A = G.audio();
      Object.assign(H, { phase: 'drive', road: RD, pos: V(p0.x, 0, p0.z), h: h0, s: RD.start, lat: ROAD.lane, steer: 0, pitch: 0, roll: 0, crash: null, P: Pp, v: 0, x: 0, drift: 0, yaw: 0, dist: 0, nextBreath: 1.5, breaths: 0, dead: null, stillT: 0, shot: null, shots: [], fog0: fog?.density ?? .017, fov0: cam.fov, eng: null, verge: 0, wraps: 0 });
      G.story({ type: 'v8', t: 0, i: 0, lines: [], quiet: true, skippable: false, update: (s, dt) => driveTick(s, dt) }); document.getElementById('skip-hint')?.classList.remove('visible');   // v48: the drive is not skipped
      veilTo('#000', 0, 1.6);
      later(.4, () => { A?.mechanicalNoise(.18, 900, 2, .2, -.3); });
      later(1.1, () => { if (dead) G.line('(Pino puts the rotor arm in your hand. He does not look at you.)'); A?.starter?.(); });
      later(5, () => { if (H.phase === 'drive') G.toast?.('W / S  SPEED  ·  A / D  STEER  ·  HOLD E  LOOK ACROSS AT ' + X().nm(k).toUpperCase()); });
      later(2.4, () => { if (H.phase !== 'drive') return; H.eng = A?.engineStart?.() || null; c.heads.forEach(h => { h.intensity = 1000; h.distance = 95; h.angle = .62; h.penumbra = .85; h.decay = 1.15; h.target.position.z = -28; h.target.position.y = -1.2; h.visible = true; }); headBeams(c.car).forEach(b => b.visible = true); c.dashGlow.material.color.set(0xd88a2a); if (c.car.userData.dashLight) c.car.userData.dashLight.intensity = 2.2; G.toast?.('W / ↑ ACCELERATE · S / ↓ BRAKE · A D / ← → STEER · E LOOK ACROSS — STAY ON THE ROAD'); });
      G.block(false);
    });
  }
  // his hands on the wheel: each arm searches its own shoulder and elbow toward a point on the rim, and keeps the last answer
  function steeringOf(car) { return car.userData.steer || (car.userData.steer = car.children.find(o => o.geometry?.type === 'TorusGeometry' && Math.abs((o.geometry.parameters?.radius || 0) - .2) < 1e-3 && Math.abs(o.geometry.parameters?.tube - .016) < 1e-3)); }
  function rimPoint(wheel, ang) { wheel.updateWorldMatrix(true, false); const r = .2; return V(Math.cos(ang) * r, Math.sin(ang) * r, .012).applyMatrix4(wheel.matrixWorld); }
  function reach(P, i, target, st) {
    const A = P.arms[i], cost = () => { layArm(P, i, st.f, st.a, st.e, st.sup, 0); A.wr.updateWorldMatrix(true, false); return A.wr.getWorldPosition(V()).distanceTo(target); };
    let best = cost();
    for (let pass = 0; pass < 4; pass++) for (const k of ['f', 'a', 'e', 'sup']) for (const d of (k === 'sup' ? [.15, -.15] : [10, -10, 4, -4, 1.5, -1.5])) {
      const keep = st[k]; st[k] = k === 'sup' ? Math.max(-1.5, Math.min(1.2, keep + d)) : Math.max(k === 'e' ? 0 : -20, Math.min(k === 'f' ? 140 : 100, keep + d)); const c = cost(); if (c < best - 1e-4) best = c; else st[k] = keep;
    }
    layArm(P, i, st.f, st.a, st.e, st.sup, 0); st.err = best;
    poseHand(A.H, 'grip', 1, 1, 1);
  }
  const ARM = [{ f: 70, a: 15, e: 25, sup: -.3 }, { f: 70, a: 15, e: 25, sup: -.3 }];
  function driveArms(Pb, car) {
    const w = steeringOf(car), H = RITE.hospital; if (!w) return;
    w.rotation.z = -(H.wheel || 0);
    // ten to two; the body's right hand (arm 0) on the driver's right of the rim
    reach(Pb, 0, rimPoint(w, Math.PI * .2), ARM[0]);   // points on the rim itself: they go round when it turns
    reach(Pb, 1, rimPoint(w, Math.PI * .8), ARM[1]);
    H.armErr = Math.max(ARM[0].err, ARM[1].err);
  }
  function driveTick(s, dt) {
    const H = RITE.hospital, c = G.car(), car = c.car, K = G.keys?.() || new Set(), A = G.audio(), t = s.t;
    if (!H || H.phase !== 'drive') return;
    anchor.position.set(0, 0, 0);
    if (H.skip && H.dead === null) { s.t = Math.max(s.t, 71.5); H.skip = false; }
    if (H.crash) { crashTick(H, car, c, dt); return; }
    // v47: a car you drive. Throttle, brake and a steering wheel that turns the front wheels (a
    // bicycle model: the yaw rate is speed × tan(steer) / wheelbase), less lock at speed, weight
    // that leans in the bends, the camber pulling a little toward the ditch. Keyboard or a gamepad.
    const pad = (navigator.getGamepads?.() || [])[0] || null, ax = (i) => pad ? (Math.abs(pad.axes[i] || 0) > .12 ? pad.axes[i] : 0) : 0, bt = (i) => pad?.buttons?.[i]?.value || 0;
    const on = !!H.eng, thr = on ? Math.max(K.has('KeyW') || K.has('ArrowUp') ? 1 : 0, bt(7), Math.max(0, -ax(1))) : 0, brk = Math.max(K.has('KeyS') || K.has('ArrowDown') ? 1 : 0, bt(6), Math.max(0, ax(1) * 1.2));
    const keySteer = (K.has('KeyA') || K.has('ArrowLeft') ? 1 : 0) - (K.has('KeyD') || K.has('ArrowRight') ? 1 : 0), padSteer = -ax(0);
    const want = padSteer || keySteer, rate = padSteer ? 6 : keySteer ? (Math.sign(keySteer) !== Math.sign(H.steer) && Math.abs(H.steer) > .05 ? 3.6 : 1.6) : 4.2;   // the wheel self-centres; a counter-steer is quick   // keys turn the wheel at a hand's speed; let go and it comes back
    H.steer += Math.max(-rate * dt, Math.min(rate * dt, want - H.steer));
    const v = H.v, RD = H.road, edge = Math.abs(H.lat) > ROAD.half;
    const acc = thr * 3.3 * (1 - v / 27) - brk * 8.5 - .3 - v * v * .0011 - (edge ? 2.2 + v * .15 : 0);
    H.v = Math.max(0, Math.min(26, v + acc * dt));
    const lock = .45 / (1 + H.v * H.v / 45), delta = H.steer * lock, yawRate = H.v * Math.tan(delta) / 2.6;
    H.h += yawRate * dt;
    const fw = V(Math.sin(H.h), 0, Math.cos(H.h)), rt = V(-Math.cos(H.h), 0, Math.sin(H.h));
    H.drift += ((Math.sin(t * .37) * .6 + Math.sin(t * 1.1 + 1) * .3) - H.drift) * dt * .5;   // the camber and the wind off the fields
    H.pos.addScaledVector(fw, H.v * dt).addScaledVector(rt, H.drift * .22 * Math.min(1, H.v / 8) * dt);
    const lc = RD.locate(H.pos.x, H.pos.z, H.s); H.s = lc.s; H.lat = lc.lat; H.dist += H.v * dt;
    // the gravel: it shakes the wheel and drags the car; past it, the bank
    if (edge && H.v > 1) { H.verge -= dt; if (H.verge <= 0) { H.verge = .12; A?.mechanicalNoise(.14, 260, .9, .07 + H.v * .006, H.lat > 0 ? .6 : -.6); G.peril?.shake?.(.05 + H.v * .004); } H.steer += (Math.random() - .5) * .25 * dt * H.v; }
    // v63: past the gravel there is no wall. Fast, it goes over the lip at once; slow, the front wheels
    // drop off the edge and the bank takes it all the same, unless he is already steering back onto the road
    const out = Math.abs(H.lat) - (ROAD.shoulder + .12), outward = Math.abs(H.lat) > Math.abs(H.latPrev ?? H.lat) + 1e-4; H.latPrev = H.lat;
    if (out > 0 && (H.v > 1.6 || (H.v > .3 && outward) || out > .9)) { startCrash(H, 'bank', Math.sign(H.lat)); return; }
    // the lorry in the other lane
    const T = RD.truck; if (T.on && Math.abs(T.s - H.s) < 4.6 && H.lat < .7) { startCrash(H, 'truck', -1); return; }
    if (T.on && T.s - H.s < 60 && T.s > H.s && !T.honked && H.lat < 1.0) { T.honked = true; A?.mechanicalTone?.(330, 311, 1.4, 'sawtooth', .05, -.3); }
    // the road only goes one way: past the end of it is the start of it again
    if (H.s > RD.L - 40) { const o = RD.world(40, H.lat); H.pos.set(o.x, 0, o.z); H.h = RD.at(40).h + (H.h - lc.h); H.s = 40; H.wraps++; dropOut(.7); }
    car.position.set(H.pos.x, 0, H.pos.z);
    H.pitch += ((-acc * .006) - H.pitch) * Math.min(1, dt * 3); H.roll += ((-yawRate * H.v * .004) - H.roll) * Math.min(1, dt * 3);
    car.rotation.set(H.pitch, H.h + Math.PI, H.roll + Math.sin(t * 13) * .002 * (on ? 1 : 0) + (edge ? Math.sin(t * 31) * .012 : 0));
    car.userData.wheels?.forEach(w => { w.rotation.x -= H.v * dt * 3; });
    H.wheel = delta * 9;
    if (G.scene.fog) G.scene.fog.density += (RD.fogAt(H.s) * (1 + Math.max(0, t - 30) / 200) - G.scene.fog.density) * Math.min(1, dt * .8);
    RD.update(dt, t, { s: H.s });
    H.eng?.setRpm?.(800 + (H.v % 7.5) / 7.5 * 2600 * Math.min(1, H.v / 2) + thr * 300);
    if (c.cabin) c.cabin.update(dt, { on, v: H.v, rpm: 800 + (H.v % 7.5) / 7.5 * 2600 * Math.min(1, H.v / 2) + thr * 300, lean: yawRate * H.v * .06, acc, belt: true, radio: t > 26 && t < 40 ? 'RDS  PTY' : 'FM 98.5', clock: '3:17' });
    G.carEntry?.();
    // the passenger: breathing, the head on the glass
    const Pp = H.P; Pp.pose = 'sit';
    updatePerson(Pp, dt, now(), cam.getWorldPosition(V()));
    const life = H.dead === null ? 1 : 0, breathT = H.dead === null ? (t % 99) : 0;
    Pp.head.rotation.z = -.3; Pp.head.rotation.x = H.dead === null ? .12 + Math.sin(t * .8) * .02 : .55;   // absolute: the rig eases toward its own target
    Pp.spine.rotation.x += life ? Math.max(0, Math.sin(breathT * 2.3)) * .02 : .12;
    if (H.dead === null) {
      H.nextBreath -= dt;
      if (H.nextBreath <= 0) { const gap = 2.4 + Math.min(1, t / 70) * 4.6; H.nextBreath = gap; H.breaths++;
        const v = .05 + Math.min(1, t / 70) * .02; A?.mechanicalNoise(.75, 900, .9, v, .35); later(.9, () => A?.mechanicalNoise(1.1, 420, .7, v * 1.2, .35));
        if (t > 40) later(1.4, () => A?.mechanicalTone(92, 70, .5, 'sawtooth', .012, .35)); }
      if (t > 30 && !H.said) { H.said = true; G.line(`(${X().nm(H.k)} says something. It is not a word.)`); }
      if (t > 18 && !H.saidB) { H.saidB = true; G.line(`(In ${pr3(H.k).his} lap, the amber bottle, the cap off. It rolls when you brake. Nothing rattles in it.)`); }
      if (t > 48 && !H.saidC) { H.saidC = true; G.line(`(The streetlight goes across ${pr3(H.k).his} face. The pupils are pinpoints. They do not move for the light.)`); }
      if (t >= 72) { H.dead = t; dropOut(2.6); raise(.18); BODY.implicated += .5; G.line(`(The breathing beside you has stopped. You do not need to look. You look anyway.)`); }
    } else if (t - H.dead > 6) {
      // he keeps driving; it is over when he stops the car
      H.stillT = H.v < .4 ? H.stillT + dt : 0;
      if (H.stillT > 2.4 || t - H.dead > 32) endHospital(s);
    }
    // v51: the picture stays on the road. Nothing cuts away from it; E (held) is a look across at the passenger seat
    while (H.shots.length && t - H.shots[0][0] > 3) H.shots.shift();   // a shot that is late (after a skip) is not taken
    if (!H.shot && H.shots.length && t >= H.shots[0][0]) { const [, kind] = H.shots.shift(); H.shot = { until: t + 2.4, kind }; }
    if (H.shot && t > H.shot.until) H.shot = null;
    car.updateMatrixWorld(true);
    if (H.shot) {
      const hands = H.shot.kind === 'hands', w = steeringOf(car);
      const pos = (hands ? HANDS_CAM : FACE_CAM).clone().applyMatrix4(car.matrixWorld), hd = hands && w ? w.getWorldPosition(V()) : Pp.head.getWorldPosition(V()).add(V(0, .04, 0));
      cam.position.copy(pos); M4.lookAt(pos, hd, UP); cam.quaternion.setFromRotationMatrix(M4);
      mistTo(0);
    } else {
      const seat = SEAT_D.clone().applyMatrix4(car.matrixWorld), sh = on ? .002 + H.v * .0003 : 0;
      cam.position.copy(seat); cam.position.x += (Math.random() - .5) * sh; cam.position.y += (Math.random() - .5) * sh * 1.4;
      H.lk = (H.lk || 0) + ((K.has('KeyE') ? -1.05 : 0) - (H.lk || 0)) * Math.min(1, dt * 4);   // E: a look across at the passenger seat
      cam.rotation.order = 'YXZ'; cam.rotation.set(-.035 + (H.lk || 0) * .1, car.rotation.y + (H.lk || 0), car.rotation.z * 2);
      mistTo(Math.min(.3, .08 + t * .004));   // the glass fogs a little, never enough to hide the road
      if (Math.abs(cam.fov - 68) > .1) { cam.fov = 68; cam.updateProjectionMatrix(); }
    }
  }
  // the speed, small, under the windscreen, as the needle would read it
  function speedo(v) {
    let el = document.getElementById('speedo');
    if (!el) { el = document.createElement('div'); el.id = 'speedo'; el.style.cssText = 'position:fixed;left:50%;bottom:9%;transform:translateX(-50%);font:600 15px/1 "IBM Plex Mono",monospace;letter-spacing:.2em;color:#d88a2a;text-shadow:0 0 6px #6a3008;z-index:40;pointer-events:none;opacity:.85'; document.body.appendChild(el); }
    el.style.display = v === null || RITE.hospital?.shot ? 'none' : 'block'; if (v !== null) el.textContent = Math.round(v * 3.6) + ' km/h';
  }
  // ---- off the road: down the bank and into the ditch, or into the lorry. It is not survivable. ----
  function startCrash(H, kind, side) {
    const A = G.audio(); H.crash = { kind, side, t: 0, v0: Math.max(H.v, kind === 'bank' ? 2.6 : 6), p0: H.pos.clone(), hit: false };
    A?.mechanicalNoise(.9, 2400, 1.6, .18, side * .5);   // the tyres on the grass, then nothing under them
    H.eng?.setRpm?.(4200); G.block(true); speedo(null);
  }
  function crashGlass() {
    let el = document.getElementById('crash-glass'); if (el) return el;
    el = document.createElement('canvas'); el.id = 'crash-glass'; el.width = 960; el.height = 540;
    el.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:45;pointer-events:none;opacity:0;transition:opacity .08s';
    const g = el.getContext('2d'), cx = 960 * (.45 + Math.random() * .1), cy = 540 * .38;
    // the star where the head went in, and the cracks running out of it
    g.strokeStyle = 'rgba(235,240,240,.75)'; g.lineWidth = 1.2;
    for (let i = 0; i < 34; i++) { const a = Math.random() * 6.28; let x = cx, y = cy; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { x += Math.cos(a + (Math.random() - .5) * .5) * (20 + Math.random() * 70); y += Math.sin(a + (Math.random() - .5) * .5) * (20 + Math.random() * 70); g.lineTo(x, y); } g.stroke(); }
    for (let r = 18; r < 260; r += 22 + Math.random() * 30) { g.beginPath(); for (let a = 0; a < 6.4; a += .35) g.lineTo(cx + Math.cos(a) * r * (1 + (Math.random() - .5) * .3), cy + Math.sin(a) * r * .8 * (1 + (Math.random() - .5) * .3)); g.strokeStyle = `rgba(230,235,235,${.5 - r / 700})`; g.stroke(); }
    // and on the inside of the glass, his blood, painted (js/flesh.js)
    for (let i = 0; i < 3; i++) { const b = bloodTexture(300 + i + Math.floor(Math.random() * 99), { size: 256 }).image; const w = 260 + Math.random() * 220; g.globalAlpha = .9; g.drawImage(b, cx - w / 2 + (Math.random() - .5) * 120, cy - w / 2 + (Math.random() - .5) * 80, w, w); }
    g.globalAlpha = 1; document.body.appendChild(el); return el;
  }
  function crashTick(H, car, c, dt) {
    const C = H.crash, A = G.audio(); C.t += dt; const t = C.t;
    const rt = V(-Math.cos(H.h), 0, Math.sin(H.h)), fw = V(Math.sin(H.h), 0, Math.cos(H.h));
    if (C.kind === 'bank') {
      // over the lip, nose down, rolling toward the water; then into it
      const k = Math.min(1, t / 1.1), e = k * k;
      const pos = C.p0.clone().addScaledVector(fw, C.v0 * .55 * Math.min(t, 1.4)).addScaledVector(rt, C.side * (3.8 * k + (t > 1.1 ? .3 : 0)));
      const sink = t < 1.1 ? 0 : Math.min(1.1, (t - 1.1) * .25);
      car.position.set(pos.x, ROAD.field * e - sink, pos.z);
      car.rotation.set(.55 * e + (t > 1.1 ? .1 : 0), H.h + Math.PI + C.side * .25 * e, -C.side * (1.05 * e + (t > 1.1 ? .2 : 0)));
    } else {
      // the lorry: the bonnet folds, the car is pushed back and round
      const k = Math.min(1, t / .5); car.position.set(C.p0.x - fw.x * 3 * k, 0, C.p0.z - fw.z * 3 * k); car.rotation.set(-.08 * k, H.h + Math.PI + .9 * k * C.side, .1 * k);
    }
    const hitAt = C.kind === 'bank' ? 1.1 : .02;
    if (!C.hit && t >= hitAt) {
      C.hit = true; G.peril?.shake?.(1.4); G.glitch?.(2.2);
      A?.mechanicalNoise(.6, 120, 2.2, .45, 0); A?.mechanicalNoise(.4, 3200, 1.2, .3, 0); A?.mechanicalTone?.(70, 30, .8, 'sine', .3, 0);
      H.eng?.stop?.(); H.eng = null; c.heads.forEach(h => { h.intensity = 40; }); headBeams(car).forEach(b => b.visible = false);
      const gl = crashGlass(); gl.style.opacity = '1'; veilTo('#5a0000', .55, .08); later(.25, () => veilTo('#5a0000', .15, .6));
      if (C.kind === 'bank') later(.9, () => { A?.setMuffle?.(true, 1.5); A?.mechanicalNoise(3, 300, .6, .12, 0); });   // the water comes in through the dashboard
      H.P.spine.rotation.x += .6;
    }
    // the camera: his head goes forward into the wheel and the glass, and comes back wrong
    const seat = SEAT_D.clone().applyMatrix4(car.matrixWorld); car.updateMatrixWorld(true);
    const jolt = C.hit ? Math.max(0, 1 - (t - hitAt) * 2.5) : 0;
    cam.position.copy(seat).addScaledVector(fw, .35 * jolt);
    cam.rotation.order = 'YXZ'; cam.rotation.set(-.07 + car.rotation.x * .8 + .3 * jolt + (C.hit ? .25 : 0), car.rotation.y + (C.hit ? .2 * C.side : 0), car.rotation.z * 1.2 + (C.hit ? -.25 * C.side : 0));
    if (C.hit && C.kind === 'bank') { if (G.scene.fog) { G.scene.fog.color.lerp(new THREE.Color(0x0a1410), dt * .8); G.scene.fog.density = Math.min(.5, G.scene.fog.density + dt * .08); } }
    if (t > hitAt + 3.4 && !C.black) { C.black = true; veilTo('#000', 1, 1.6); }
    if (t > hitAt + 5.2 && !C.done) { C.done = true; finishCrash(H, C); }
  }
  function finishCrash(H, C) {
    H.phase = 'dead'; document.getElementById('crash-glass')?.remove(); G.audio()?.setMuffle?.(false, .5);
    const N = X().nm(H.k), p = pr3(H.k), km = Math.round(H.dist / 100) / 10;
    X().truths?.().push(C.kind === 'bank' ? `Tobia drove ${N} off the provinciale into the ditch.` : `Tobia drove into the lorry with ${N} beside him.`);
    G.end({ id: 'ditch', title: C.kind === 'bank' ? 'The Ditch' : 'The Lorry',
      copy: C.kind === 'bank' ? `The car went down the bank and into the ditch nose first, and turned over in the black water. The windscreen came in. They found it in the morning, with ${N} still belted into the passenger seat, ${p.his} head on the glass, as if ${p.he} had slept the whole way. The sign two hundred metres back said OSPEDALE 4 km. It always says four.` : `The lorry did not brake. Nobody on the provinciale at that hour brakes. ${N} was in the passenger seat. The driver said he never saw a car, only the fog light up, and a face.`,
      small: `S.P. 41 delle Valli, ${km} km from the house.`, voice: 'He was taking someone to the hospital. There is no hospital on that road.',
      ledger: [`You were driving ${N} to the hospital.`, 'In ' + p.his + ' lap, an empty bottle of SATRAGNOSIUM.', `${km} km on the provinciale, in fog.`, C.kind === 'bank' ? (Math.abs(H.road.at(H.s).k) > 1 / 90 ? 'You left the road at a bend with a shrine at it.' : 'You left the road on a straight, where the fog came across it.') : 'You were on the wrong side of the line when the lorry came.', 'What would have stopped it: slower. Or leaving ' + p.him + ' at the house, where someone could have called a doctor.'] });
    G.endStory(); later(2.3, () => veilTo('#000', 0, 2.4));   // the ending screen comes up out of the black
  }
  function endHospital(s) {
    const H = RITE.hospital; if (!H || H.phase !== 'drive') return; H.phase = 'ending';
    veilTo('#000', 1, 1.4); mistTo(0);
    later(1.6, () => {
      const c = G.car(), car = c.car; H.eng?.stop?.(); H.eng = null; c.cabin?.show(false);
      c.heads.forEach(h => { h.intensity = 0; h.visible = false; }); c.dashGlow.material.color.set(0x1a1408); if (car.userData.dashLight) car.userData.dashLight.intensity = 0;
      car.traverse(o => { if (o.userData.glass0) { o.material = o.userData.glass0; o.userData.glass0 = null; } });
      (H.carParent || G.zones().road.group).add(car); headBeams(car).forEach(b => b.visible = false); speedo(null);
      G.enterZone('road', [3.6 - 1.9, 0, 9.4]);
      car.position.set(3.6, 0, 9); car.rotation.set(0, 0, 0); c.at = 'porch'; G.carEntry?.();
      cam.fov = H.fov0; cam.updateProjectionMatrix();
      G.endStory();
      anchor.position.set(car.position.x - 1.9, 0, car.position.z + .4); cam.position.set(0, 1.63, 0); cam.rotation.set(-.05, 0, 0); G.resetLook?.();
      // the passenger stays where they are
      const N = X().nm(H.k), p = pr3(H.k), entry = G.zones().road.interactables.find(i => i.id === 'tobia-car');
      if (entry) { entry.prompt = `[ E ] ${N.toUpperCase()}`; entry.run = () => G.line(`(${N} is still in the passenger seat, ${p.his} head on the glass. The window has misted on ${p.his} side only. You do not get in.)`); }
      soc()?.memberGone?.(H.k);
      const loops = H.wraps ? ` I drove past the end of the lane ${H.wraps === 1 ? 'once' : H.wraps + ' times'}, and it was the start of the lane.` : '';
      G.journal({ id: 'hospital', title: N, description: `I took ${N} to the hospital. There is no hospital on this road. The bottle in ${p.his} lap was empty, and the pupils were pinpoints: I know what that is, I have read it in a hundred case notes. ${p.His} breathing got longer, and then there was the engine.${loops} I kept driving. I do not know for how long.` + (BODY.implicated < 1 ? ' Somebody will know what it was. A doctor would have known.' : ''), kind: 'witness account', zone: 'road' });
      H.phase = 'report-due'; H.reportAt = 0; H.driven = true; RITE.hospitalDone = true; RITE.hospitalAt = now();
      veilTo('#000', 0, 2.2);
    });
  }
  // at the house, what he says about it is kept
  function report() {
    const H = RITE.hospital; H.phase = 'reported';
    const k = H.k, N = X().nm(k), p = pr3(k), present = (X().present() || []).map(q => q.key).filter(q => q !== 'primo');
    later(2.2, () => soc()?.offerExt?.('THE TABLE', `(Nobody asks. ${N}'s place is laid. Ines has filled ${p.his} bowl.)`, [
      [`“${N} died in my car.”`, () => { X().truths().push(`You told them ${N} died in your car on the road.`); present.forEach(q => X().affect(q, X().circle(q) === X().circle(k) ? { g: .5, f: .2 } : { t: .3, f: .3 })); G.line('(Livia puts her spoon down. Dario nods, as if he had been told the time.)'); BODY.implicated += .25; }],
      [`“${p.He}'s at the hospital.”`, () => { X().truths().push(`You said ${N} was at the hospital. ${p.He} was in your car.`); later(70, () => { const w = ['pino', 'walter', 'franco'].find(q => X().alive(q)); if (w) { X().affect(w, { g: 1.4, t: -.6 }, `${X().nm(w)} went out to look in your car.`); if (G.zoneName() === 'home') G.line(`(${X().nm(w)} comes in from the yard and looks at you for a long time. He has been out to the car.)`); } }); }],
      ['Say nothing. Sit down.', () => { X().truths().push(`You did not tell them where ${N} was.`); present.forEach(q => X().affect(q, { f: .3 })); }]
    ], { timeout: 20, onTimeout: () => { X().truths().push(`You did not tell them where ${N} was.`); }, leave: () => { X().truths().push(`You walked away from the table rather than say where ${N} was.`); present.forEach(q => X().affect(q, { f: .2 })); } }));
  }

  // ---------------------------------------------------------------------------------------------
  // THE EARPLUGS. Everybody at the table has them in; only Tobia does not. He finds them one ear at
  // a time. Il Bianco gets louder and the silences get longer. The front door does not open. The
  // cellar hatch does. The fall is first person and slow, into the dark, and he wakes in the cellar.
  // ---------------------------------------------------------------------------------------------
  const HATCH = { x: 8.7, z: -6.2 };
  const earOf = (n) => n?.rig?.head ? n.rig.head.localToWorld(V(.1, .11, 0)) : headOf(n);
  function plugsTick(dt) {
    const Pl = RITE.plugs;
    if (!Pl) {
      if (RITE.plugsDone || !RITE.hospitalDone || (G.gotLedger && !G.gotLedger()) || now() - (RITE.hospitalAt || 0) < 60) return;
      if (G.zoneName() !== 'home' || !G.canAct() || RITE.hospital?.phase === 'report-due' || soc()?.S?.ui || !myTurn(dt)) return;
      const few = G.people().length < 4; if (few && (HOLD.none += dt) < 30) return;   // v68: a house with three people left in it still has a table
      if (!G.people().length) { HOLD.none = 0; RITE.plugsDone = true; G.line('(Nobody at the table. Below, under the boards, something has begun to turn.)'); return; }
      takeTurn(); startPlugs();
      return;
    }
    Pl.t += dt;
    if (Pl.phase === 'notice' || Pl.phase === 'stand') {
      // the silences lengthen
      Pl.nextDrop -= dt; if (Pl.nextDrop <= 0) { Pl.drops++; Pl.nextDrop = 9 - Math.min(4, Pl.drops * .6); dropOut(Math.min(4.5, 1.1 + Pl.drops * .45)); }
      BI.level = Math.min(1, BI.level + dt * .004);
    }
    // v64: everyone has orange foam in except Tobia, who has his: Il Primo's pair, from beside his plate
    if (Pl.phase === 'notice' && !Pl.asked && Pl.t > 2.5 && G.flags?.()?.has('primo-gone') && !soc()?.S?.ui) {
      Pl.asked = true; const B = X()?.belong?.('earplugs'), where = B?.state === 'carried' ? 'in your pocket' : 'beside your plate, where he put them';
      soc()?.offerExt?.('HIS EARPLUGS', `(Everyone at the table has orange foam in their ears. Everyone but you. His are ${where}: the orange pair, still the shape of his ears.)`, [
        ['Leave them out.', () => { X()?.truths?.()?.push('Everyone at the table had their earplugs in. You had his, and left them out.'); }],
        ['Put them in.', () => watcher(Pl)]
      ], { timeout: 22, onTimeout: () => {} });
    }
    if (Pl.phase === 'watcher') {
      // the plugs are in. Nothing: not the fridge, not his breath. They get up and come and look at him, close
      const p = anchor.position, mem = Pl.all.filter(n => n.object.visible), B = G.home().bounds;
      mem.forEach((n, i) => { const a = i / Math.max(1, mem.length) * Math.PI * 2, r = .85 + (i % 2) * .5;
        const tx = Math.max(B.minX + .5, Math.min(B.maxX - .5, p.x + Math.cos(a) * r)), tz = Math.max(B.minZ + .5, Math.min(B.maxZ - .5, p.z + Math.sin(a) * r));
        X().crowdStep(n, tx, tz, .7, dt, mem, { delay: n._plugDelay || 0, stop: .1, face: p }); n.lookAt = tobiaHead(); n.stareUntil = now() + 2; });
      if (Pl.t > 3 && !Pl.w1) { Pl.w1 = true; G.line('(Through the foam, nothing. Not the fridge. Not the clock on the wall. Not your own breath. They are all looking at you now: not at your face. At your ears.)'); }
      if (Pl.t > 8 && !Pl.w2) { Pl.w2 = true; G.line('(You are the one who watches now. You see their mouths move. You see Franco pick up the knife. You hear it arrive a second late, the way he always said it would.)'); G.peril?.shake?.(.6); }
      if (Pl.t > 12.5 && !Pl.w3) { Pl.w3 = true; G.block(true); veilTo('#000', 1, 1.2);
        later(1.4, () => G.end({ id: 'watcher', title: 'The Watcher', copy: 'You put his earplugs in. In the silence they were very gentle with you. They stood round your chair so close you could not see the table, and nobody said anything you could hear, and when it was done Ines put your bowl beside Aurelio’s and set the place again.', small: 'ENDING / THE WATCHER', voice: 'He wore them so the sound could not make a claim on him. It made one on you.',
          ledger: ['Everyone at the table had their earplugs in.', 'You had his. You put them in.', 'The house did the rest without a sound.'] }));
        later(4, () => { veilTo('#000', 0, 2.4); G.audio()?.setMuffle?.(false, 1); }); }
      return;
    }
    if (Pl.phase === 'notice') {
      if (Pl.t > Pl.next && Pl.shot < Pl.order.length) {
        const n = Pl.order[Pl.shot++], e = earOf(n); Pl.next = Pl.t + 6;
        TP.witness = { at: e, y: e.y, fov: 16, until: now() + 2.6, close: true };
        G.attend?.(() => earOf(n), { dur: 2.4, strength: 1, fov: 18, pri: 3, force: true, tag: 'plug' });
        G.audio()?.mechanicalNoise(.08, 3200, 3, .015, 0);
      }
      if (Pl.shot >= Pl.order.length && Pl.t > Pl.next) standUp(Pl);
      return;
    }
    if (Pl.phase === 'stand') {
      // the hatch swings open on its own
      const d = G.cellarDoor?.(), pv = d?.doorPivot; if (pv) { if (Pl.pivot0 === undefined) Pl.pivot0 = pv.rotation.y; pv.rotation.y += ((d.openAngle ?? -1.08) - pv.rotation.y) * Math.min(1, dt * 1.2); }
      const p = anchor.position, away = V(p.x - HATCH.x, 0, p.z - HATCH.z); if (away.lengthSq() < 1e-4) away.set(-1, 0, 0); away.normalize();
      const side = V(-away.z, 0, away.x), B = G.home().bounds, mem = Pl.order.filter(n => n !== Pl.primo);
      mem.forEach((n, i) => {
        if (!n.object.visible) return;
        const o = n.object.position, off = (i - (mem.length - 1) / 2) * .62;
        const tx = Math.max(B.minX + .5, Math.min(B.maxX - .5, p.x + away.x * 1.35 + side.x * off)), tz = Math.max(B.minZ + .5, Math.min(B.maxZ - .5, p.z + away.z * 1.35 + side.z * off));
        // v63: each gets up out of the chair in turn, steps back into the aisle and comes round the table
        // at a slow walk, a body's width from the next, and stops in a line between him and the front door
        X().crowdStep(n, tx, tz, .62, dt, mem, { delay: n._plugDelay || 0, stop: .1, face: p, avoid: p, avoidR: 1.05 });
        n.lookAt = tobiaHead(); n.stareUntil = now() + 2;
      });
      if (Math.hypot(p.x - HATCH.x, p.z - HATCH.z) < 1.5 && G.canAct()) fall('went');
      else if (Pl.t > 120) fall('blank');
      return;
    }
    if (Pl.phase === 'fall') {
      const k = ease(Pl.t / 2.4); cam.position.y = 1.63 - 2.6 * k; cam.rotation.x = -.25 - .9 * k;
      if (Pl.t > 3.4 && !Pl.landed) { Pl.landed = true; wake(); }   // v65: straight down into the dark of the cellar. No white room
      return;
    }
    if (Pl.phase === 'wake') {
      const k = ease(Pl.t / 3.6); cam.position.y = .35 + (1.63 - .35) * k;
      if (Pl.t > 3.8 && !Pl.up) { Pl.up = true; G.block(false); RITE.plugs = null; RITE.plugsDone = true; }
    }
  }
  function watcher(Pl) {
    if (!Pl || Pl.phase === 'fall') return;
    Pl.phase = 'watcher'; Pl.t = 0; TP.witness = null; G.flags?.()?.add('earplugs-in'); X()?.truths?.()?.push('You put Il Primo’s earplugs in. The house killed you in the silence.');
    const B = X()?.belong?.('earplugs'); if (B?.mesh) B.mesh.visible = false;
    G.audio()?.setMuffle?.(true, .4); dropOut(14); BI.level = 1;
    let beat = 0; for (const n of Pl.all) { X().keepHome?.(n); X().crowdReset?.(n); n._plugDelay = beat; beat += .3 + Math.random() * .4; n.posed = true; if (!n.seated) n.object.position.y = 0; }
  }
  function startPlugs() {
    const ps = G.people().map(q => q.npc).filter(n => n.object?.visible), primo = G.first?.();
    const p = anchor.position, d = (n) => n.object.position.distanceTo(p);
    const order = ps.filter(n => n !== primo).sort((a, b) => d(a) - d(b)).slice(0, 3); if (primo && ps.includes(primo)) order.push(primo);
    for (const n of ps) G.setEarplugs?.(n, true);   // silently: it has already happened when he looks
    RITE.plugs = { phase: 'notice', t: 0, all: ps, order, primo, shot: 0, next: 3, drops: 0, nextDrop: 5 };
    { const R = soc()?._req; if (R) R.trap = null; }   // v64: a promise to meet somebody somewhere is void now: the house has its own plans for him
    raise(.1);
  }
  function standUp(Pl) {
    Pl.phase = 'stand'; Pl.t = 0;
    // v63: they do not all stand on one frame; the nearest first, the rest a beat apart (crowdStep unseats them)
    let beat = 0; const up = (n) => { X().keepHome?.(n); X().crowdReset?.(n); n._plugDelay = beat; beat += .45 + Math.random() * .5; n.posed = true; if (!n.seated) n.object.position.y = 0; };
    for (const n of Pl.order) { if (n === Pl.primo) continue; up(n); }
    // the rest of the house stands too
    for (const n of Pl.all) { if (n === Pl.primo || Pl.order.includes(n)) continue; up(n); Pl.order.push(n); }
    Pl.order = Pl.order.filter(n => n === Pl.primo || n.posed); if (Pl.primo) { Pl.order = Pl.order.filter(n => n !== Pl.primo); Pl.order.push(Pl.primo); }
    G.audio()?.doorCreak?.(); later(.2, () => G.audio()?.mechanicalNoise(.6, 220, .8, .08, .6));
  }
  // during the earplugs: nobody hears him, and the only door that opens is the hatch
  function intercept(item) {
    const Pl = RITE.plugs; if (!Pl || (Pl.phase !== 'notice' && Pl.phase !== 'stand')) return false;
    if (item?.type === 'npc') {
      const k = npcKey(item), N = k === 'primo' ? 'Il Primo' : X()?.nm(k) || item.name, p = pr3(k);
      G.line(k === 'primo' ? '(Il Primo looks at your mouth, as you might look at a radio with the sound turned down.)' : `(${N} watches your mouth move. ${p.He} does not hear you. There is orange foam in ${p.his} ear.)`);
      dropOut(.6); return true;
    }
    if (item?.type === 'door') {
      if (item.destination === 'cellar' && Pl.phase === 'stand') { fall('went'); return true; }
      if (item.destination === 'cellar') { G.line('(The hatch does not lift. Not yet.)'); return true; }
      G.line('(The door gives a centimetre and stops. Somebody is leaning on it from the other side.)'); G.audio()?.mechanicalNoise(.2, 300, 1, .1, 0); return true;
    }
    return false;
  }
  function fall(how) {
    const Pl = RITE.plugs; if (!Pl || Pl.phase === 'fall') return;
    Pl.phase = 'fall'; Pl.t = 0; Pl.how = how; G.block(true); TP.witness = null;
    if (how === 'blank') veilTo('#000', 1, .2); else veilTo('#000', 1, 2.2);
    anchor.position.set(HATCH.x - .6, 0, HATCH.z); cam.rotation.y = -Math.PI / 2; dropOut(4.5);
  }
  function wake() {
    const Pl = RITE.plugs; if (!Pl) return;
    G.enterZone('cellar', [0, 0, 5.5]); Pl.phase = 'wake'; Pl.t = 0; G.block(true);
    cam.position.set(0, .35, 0); cam.rotation.set(.3, 0, .2); G.resetLook?.();
    veilTo('#000', 0, 3.2);
    G.bleed?.(); G.audio()?.mechanicalTone(4100, 4000, 9, 'sine', .01, 0);
    BI.level = Math.max(.4, BI.level - .4);
    for (const n of Pl.all) { G.setEarplugs?.(n, false); n.walking = false; if (n.posed && n !== Pl.primo) { n.posed = false; n.lookAt = null; X()?.returnHome?.(n); } }
    const d = G.cellarDoor?.(); if (d?.doorPivot && Pl.pivot0 !== undefined) d.doorPivot.rotation.y = Pl.pivot0;
    BODY.implicated += .5; X()?.set?.('earplugs-vigil');
    X()?.truths()?.push(Pl.how === 'went' ? 'Everyone at the table had earplugs in. You did not. You went down the hatch.' : 'Everyone at the table had earplugs in. You did not. You do not remember the hatch.');
    const mem = Pl.how === 'went'
      ? ['I went down the hatch on my own. I remember choosing it.', 'I also remember a hand, flat, between my shoulder blades.', 'There is no ladder under the hatch. There are eleven steps. I counted them coming up, not going down.']
      : ['I do not remember going to the hatch.', 'They were standing round me, close, all of them, with the orange in their ears.', 'Somebody says I walked. My knees say I did not.'];
    G.journal({ id: 'earplugs', title: 'The earplugs', description: mem.join(' ') + ' When I could see again I was on the cellar floor, and the platter was turning.', kind: 'witness account', zone: 'cellar' });
  }

  // ---------------------------------------------------------------------------------------------
  // v50 — SATRAGNOSIUM. The house takes it the way it takes bread: at the table, without comment, from
  // the dresser. Now and then somebody does it where Tobia can see. Once, somebody asks him outside for
  // it; what he does by the wall is remembered either way.
  // ---------------------------------------------------------------------------------------------
  const PILL_LINES = [
    (n, p) => `(${n} shakes two pink ovals out of a brown bottle into ${p.his} palm and swallows them dry. Nobody looks up.)`,
    (n, p) => `(${n} breaks a white tablet along its score with a thumbnail and takes half. The other half goes back into ${p.his} shirt pocket.)`,
    (n, p) => `(${n} takes a red-and-white capsule with the wine. Ines moves the bottle out of reach, and then puts it back.)`,
    (n, p) => `(${n} pushes three yellow tablets through the foil, one, two, three, onto the cloth. Puts one back. Takes two.)`,
    (n) => `(The amber bottle goes down the table hand to hand, the way the salt does. ${n} takes one and passes it on. It does not come to you.)`,
    (n, p) => `(${n} counts little green sugared ones into ${p.his} spoon, like sugar, and drinks the soup over them.)`
  ];
  const PILL_KIND = ['oval', 'round', 'capsule', 'caplet', 'capsule', 'dragee'];
  function pillTick(dt) {
    const Pl = RITE.pills || (RITE.pills = { next: now() + 240 + Math.random() * 120, n: 0, offer: null, used: new Set() });
    offerTick(dt);
    if (now() < Pl.next || Pl.n >= 7 || G.zoneName() !== 'home' || !G.canAct() || X()?.busy?.() || RITE.game || RITE.plugs || RITE.hospital?.phase === 'down' || soc()?.S?.ui || G.linesBusy?.()) return;
    const ks = (X()?.present() || []).map(q => q.key).filter(k => k !== 'primo' && seatedNpc(k)); if (ks.length < 3) { Pl.next = now() + 30; return; }
    const k = ks[Math.floor(Math.random() * ks.length)], n = seatedNpc(k), i = Pl.n % PILL_LINES.length; Pl.n++; Pl.next = now() + 260 + Math.random() * 200;
    takePill(n, PILL_KIND[i]);
    G.attend?.(() => n.rig?.arms[0].wr.getWorldPosition(V()) || n.object.position.clone().setY(1.3), { dur: 2.4, fov: 34, strength: .6, tag: 'pill-table' });
    (G.ambient || G.line)(PILL_LINES[i](X().nm(k), pr3(k)));
    if (Pl.n === 1) G.journal({ id: 'satragnosium', title: 'SATRAGNOSIUM', description: 'They take something at the table, all of them, at different times, without remarking on it. Pills from the dresser: the same name on every box, SATRAGNOSIUM. Group habituation, I would have written. Shared self-medication. Nobody has asked me if I want one. Yet.', kind: 'witness account', zone: 'home' });
  }
  // the hand to the mouth: a pill in the fingers, the arm comes up, the head goes back a little, and the hand comes down empty
  function takePill(n, kind = 'oval') {
    if (!n?.rig || n._pill) return; const pill = pillMesh(kind); pill.scale.setScalar(1.6); pill.position.set(0, -.09, .02); n.rig.arms[0].wr.add(pill); n._pill = { t: 0, pill };
    override(n, (P, t, dt) => { const u = n._pill; if (!u) return; u.t += dt; const k = u.t < .5 ? u.t / .5 : u.t < 1.3 ? 1 : Math.max(0, 1 - (u.t - 1.3) / .6), e = k * k * (3 - 2 * k);
      const q = armAngles(0, 20 + 78 * e, 8 + 14 * e, 12, 40 + 95 * e, .3, 0); P.arms[0].sh.rotation.set(q.shX, q.shY, q.shZ); P.arms[0].el.rotation.x = q.elX; P.head.rotation.x -= .16 * (u.t > .9 && u.t < 1.5 ? 1 : 0);
      if (u.t > 1.1) u.pill.visible = false;
      if (u.t > 2.1) { u.pill.parent?.remove(u.pill); n._pill = null; release(n); } });
    G.audio()?.mechanicalNoise(.04, 3200, 4, .03, 0);
  }
  // ---- the invitation: one of them asks Tobia outside, and has something for him by the wall ----
  const WALL = { x: -6.2, z: 1.8 };
  function offerTick(dt) {
    const Pl = RITE.pills, O = Pl.offer;
    if (!O) {
      if (Pl.n < 1 || now() < (Pl.next0 || 0) || G.zoneName() !== 'home' || !G.canAct() || X()?.busy?.() || RITE.game || soc()?.S?.ui || G.linesBusy?.() || RITE.hospital?.phase === 'drive') return;
      if (!Pl.next0) { Pl.next0 = now() + 90 + Math.random() * 120; return; }
      const k = ['pino', 'gabri', 'sergio', 'walter', 'franco', 'marta', 'livia'].find(q => X().alive(q) && seatedNpc(q) && !Pl.used.has(q)); if (!k) { Pl.next0 = now() + 120; return; }
      Pl.used.add(k); const N = X().nm(k), p = pr3(k);
      Pl.offer = { k, phase: 'ask', t: 0, asks: 1 };
      soc()?.offerExt?.(N.toUpperCase(), `(${N} leans over on ${p.his} way past your chair, close.) Come outside a minute. By the wall. Not in here.`, [
        ['Go outside with ' + p.him + '.', () => goOut(Pl.offer)], ['“Not now.”', () => notNow(Pl.offer)]
      ], { timeout: 20, onTimeout: () => notNow(Pl.offer), leave: () => notNow(Pl.offer) });
      return;
    }
    O.t += dt;
    if (O.phase === 'offer' && O.t > 45 && !soc()?.S?.ui) { refusePills(O, 'wall'); return; }   // v68: the question was lost: he does not stand there with his hand out for the rest of the night
    if (O.phase === 'ask' && O.t > 160 && !soc()?.S?.ui) { Pl.offer = { done: true }; return; }
    if (O.phase === 'wait') {
      const n = X().npcOf(O.k); if (!n || !X().alive(O.k)) { Pl.offer = { done: true }; return; }
      if (now() > O.until) { O.phase = 'stood-up'; X().affect(O.k, { g: .6 }, `${X().nm(O.k)} waited for you by the wall with something in ${pr3(O.k).his} hand, and you did not come.`); later(4, () => { const m = X().npcOf(O.k); if (m) X().walkTo(O.k, [[0, -6.8]], () => X().returnHome(m)); }); return; }
      if (G.zoneName() !== 'road') return;
      O.t = 0; const a = anchor.position; if (Math.hypot(a.x - WALL.x, a.z - WALL.z) < 2.8 && G.canAct()) wallScene(O);
    }
  }
  function notNow(O) {
    if (!O || O.phase !== 'ask') return; const N = X().nm(O.k);
    if (O.asks < 2) { O.asks++; O.phase = 'ask'; X().affect(O.k, { g: .3 }); G.line(`(${N} straightens up and goes on to the kitchen. A minute later ${pr3(O.k).he} is back behind your chair.)`);
      later(50, () => { if (RITE.pills?.offer !== O || O.phase !== 'ask') return; soc()?.offerExt?.(N.toUpperCase(), `(Quieter.) Outside. Two minutes. It's for you, not for me.`, [['Go outside.', () => goOut(O)], ['“I said not now.”', () => refusePills(O, 'twice')]], { timeout: 20, onTimeout: () => refusePills(O, 'twice'), leave: () => refusePills(O, 'twice') }); });
      return; }
    refusePills(O, 'twice');
  }
  function goOut(O) {
    if (!O || O.phase !== 'ask') return; O.phase = 'wait'; O.until = now() + 150; const N = X().nm(O.k);
    G.line(`(${N} gets up first and goes out through the kitchen door. The door stays open a hand's width.)`);
    later(3, () => { X().sendTo(O.k, 'road', WALL.x - .4, WALL.z - .5, Math.PI * .25); const n = X().npcOf(O.k); if (n) { n.hunting = false; n.lookAt = null; } });
    G.toast?.('OUTSIDE — BY THE WALL IN THE YARD');
  }
  function wallScene(O) {
    O.phase = 'offer'; const k = O.k, n = X().npcOf(k), N = X().nm(k), p = pr3(k);
    G.attend?.(() => n.rig?.head?.getWorldPosition(V()) || n.object.position.clone().setY(1.6), { dur: 3.4, fov: 44, tag: 'pills-face', force: true });
    // the bottle and two in the palm
    const vial = amberVial(); vial.scale.setScalar(1.15); vial.rotation.z = .5; vial.position.set(.02, -.1, .03); n.rig?.arms[1].wr.add(vial); O.vial = vial;
    const pa = pillMesh('oval'), pb = pillMesh('capsule'); [pa, pb].forEach((q, i) => { q.scale.setScalar(1.7); q.position.set(-.01 + i * .02, -.095, .04); n.rig?.arms[0].wr.add(q); }); O.palm = [pa, pb];
    override(n, (P) => { const q = armAngles(0, 38, 6, 20, 92, -1.1, 0); P.arms[0].sh.rotation.set(q.shX, q.shY, q.shZ); P.arms[0].el.rotation.x = q.elX; const r = armAngles(1, 22, 4, 10, 70, -.2, 0); P.arms[1].sh.rotation.set(r.shX, r.shY, r.shZ); P.arms[1].el.rotation.x = r.elX; });
    G.audio()?.mechanicalNoise(.06, 2200, 3, .04, 0);
    G.line(`(${N} unscrews the amber bottle and shakes two into ${p.his} palm: a pink oval and a red-and-white capsule. On the label, typed: SATRAGNOSIUM.)`);
    later(2.6, () => soc()?.offerExt?.(N.toUpperCase(), `For the nerves. Everybody in there takes them. You'll sleep tonight, for once. (${p.He} holds out ${p.his} hand, flat.)`, [
      ['Take them.', () => swallow(O)], ['“No. I’m all right.”', () => refusePills(O, 'wall')]
    ], { timeout: 25, onTimeout: () => refusePills(O, 'wall'), leave: () => refusePills(O, 'wall') }));
  }
  function clearHands(O) { const n = X().npcOf(O.k); O.vial?.parent?.remove(O.vial); O.palm?.forEach(q => q.parent?.remove(q)); if (n) release(n); }
  function swallow(O) {
    if (O.phase !== 'offer') return; O.phase = 'taken'; clearHands(O); const N = X().nm(O.k), A = G.audio();
    X().affect(O.k, { t: 1 }, 'You took what was in the bottle, by the wall.'); X().truths().push(`Tobia swallowed the SATRAGNOSIUM ${N} gave him by the wall.`); BODY.implicated += .5;
    G.line('(Dry. They catch, and go down. The yard is very quiet.)');
    const fatal = Math.random() < (BODY.drank > 0 ? .42 : .3) + (RITE.pills.took ? .25 : 0); RITE.pills.took = (RITE.pills.took || 0) + 1;
    later(7, () => {
      G.mosh?.(.55, 10); A?.mechanicalNoise(1.2, 180, .6, .07, 0); G.peril?.shake?.(.15);
      later(10, () => { if (fatal) { overdose(N); return; }
        G.mosh?.(.82, 55); G.line('(The yard does not refresh. The wall stays where it was when you turn your head, and then slides after you.)');
        for (let i = 0; i < 9; i++) later(i * 6 + Math.random() * 3, () => { A?.mechanicalNoise(.4 + Math.random() * .8, 120 + Math.random() * 3000, .5 + Math.random(), .05 + Math.random() * .06, (Math.random() - .5) * 1.6); if (Math.random() < .5) A?.mechanicalTone(40 + Math.random() * 90, 30, .9, 'sawtooth', .025, 0); });
        later(30, () => G.line(`${N.toUpperCase()}: (from very far off) See? You'll sleep.`));
        later(62, () => G.journal({ id: 'satragnosium-taken', title: 'By the wall', description: `${N} gave me two, by the wall in the yard. A pink one and a capsule. For an hour the picture would not change when I moved: the yard stayed, in blocks, and slid after me, and everything hissed. I took them so that I would be one of them. It worked, for an hour.`, kind: 'witness account', zone: 'road' }));
        later(64, () => { const n = X().npcOf(O.k); if (n) X().walkTo(O.k, [[0, -6.8]], () => X().returnHome(n)); RITE.pills.offer = { done: true }; });
      });
    });
  }
  // he does not take it: what was offered as a kindness is now a thing Tobia knows. Either the one who offered
  // settles it himself, or he takes it to the others and they settle it together.
  function refusePills(O, how) {
    if (!O || (O.phase !== 'offer' && O.phase !== 'ask')) return; const atWall = O.phase === 'offer'; O.phase = 'refused'; clearHands(O);
    const k = O.k, N = X().nm(k), p = pr3(k);
    X().affect(k, { g: atWall ? 2.6 : 1.6, f: .3 }, atWall ? `You refused the pills ${N} held out to you by the wall.` : `You would not go outside with ${N}.`);
    X().truths().push(atWall ? `${N} offered Tobia SATRAGNOSIUM by the wall and he refused it.` : `Tobia would not go outside with ${N}.`);
    G.line(atWall ? `(${N} closes ${p.his} hand. ${p.He} puts the two back in the bottle one at a time and screws the cap down hard.) ${pick(['Right. Right. So now you know what we take.', 'Fine. You go and sleep, then. If you can.'])}` : `(${N} says nothing. Later you see ${p.him} talking to Walter by the stove, and Walter looking at you.)`);
    const why = `Tobia would not take what ${N} offered. Now he knows what is in the bottles, and he is not one of us.`;
    if (Math.random() < .5) { later(atWall ? 6 : 40, () => { soc()?._motive?.(k, 'stalk', why); if (atWall) soc()?._hunt?.(k); }); }
    else {
      const allies = (X().present() || []).map(q => q.key).filter(q => q !== k && q !== 'primo' && X().alive(q) && X().circle(q) === X().circle(k)).slice(0, 2);
      [k, ...allies].forEach((q, i) => later(20 + i * 25, () => soc()?._motive?.(q, i === 0 ? 'knife' : 'stalk', why, true)));
      later(90, () => { if (G.zoneName() === 'home') soc()?._plot?.(); });
      if (atWall) later(5, () => { const n = X().npcOf(k); if (n) X().walkTo(k, [[0, -6.8]], () => X().returnHome(n)); });
    }
    RITE.pills.offer = { done: true };
  }
  // too many: the picture stops, the heart does what it likes, and the ground comes up
  function overdose(N) {
    const A = G.audio(); G.block(true); G.mosh?.(1, 40); G.clearLines?.();
    G.line('(Something in the chest, a long way down. The yard comes apart in squares.)');
    let beat = .7; const thump = () => { if (!RITE.od) return; A?.mechanicalTone(52, 38, .18, 'sine', .14, 0); beat = Math.max(.22, beat * .86); if (RITE.od.t < 9) later(beat, thump); };
    RITE.od = { t: 0 }; thump();
    G.story({ type: 'v8', t: 0, i: 0, lines: [], quiet: true, skippable: false, update: (s, dt) => {
      const u = RITE.od; u.t += dt; const k = Math.min(1, Math.max(0, (u.t - 3) / 3.2));
      cam.position.y = 1.63 - 1.38 * k * k; cam.rotation.order = 'YXZ'; cam.rotation.z = 1.35 * k; cam.rotation.x = -.05 - .3 * k;
      if (u.t > 6.4 && !u.black) { u.black = true; veilTo('#000', 1, 2.6); A?.mechanicalNoise(2.6, 90, .5, .08, 0); }
      if (u.t > 10 && !u.end) { u.end = true; RITE.od = null; G.endStory?.();
        G.end({ id: 'satragnosium', title: 'Satragnosium', copy: `Two, by the wall, because ${N} held them out and everybody in the house takes them. It was not the two. It was the two on top of everything else in you that evening, and a heart that was already tired. They found you in the wet grass by the wall in the morning. Ines put a blanket over you before anybody called anyone, and the bottle was back in the dresser by then.`, small: 'THE YARD, BY THE WALL', voice: 'He was given something for his nerves. It worked.',
          ledger: [`${N} gave you two SATRAGNOSIUM by the wall.`, 'You took them, dry.', 'Your heart stopped in the yard.', 'What would have stopped it: “No.” — and knowing that “no” also has a price in this house.'] });
        later(2.4, () => veilTo('#000', 0, 2.4)); } } });
  }

  // ---------------------------------------------------------------------------------------------
  // when the game may start by itself: in the house, at the table, a while after he arrived
  // ---------------------------------------------------------------------------------------------
  let armedAt = null, fewT = 0;
  // v45: these are not optional. The record in the cellar will not play until each has happened; asking for it
  // early only brings the next one closer. A mission that can no longer happen (too few left alive) is passed.
  const MISSIONS = [
    ['game', () => !!RITE.gameDone, 'THE KNIFE AND THE TAPE — SIT AT THE TABLE IN THE HOUSE. WAIT FOR THE RECORDER.'],
    ['canal', () => !!RITE.canalDone, 'THE DITCH — BEHIND THE FARMHOUSE, ACROSS THE FIELD TO THE SOUTH-WEST: THE DITCH UNDER THE BIG POPLAR. LOOK DOWN INTO THE WATER BY THE WHITE STAKE (E).'],
    ['hospital', () => RITE.hospitalDone && RITE.hospital?.driven && RITE.hospital?.phase !== 'report-due', 'THE HOSPITAL — GO BACK TO THE HOUSE. SOMEBODY IS NOT WELL. TAKE THEM IN THE CAR.'],
    ['plugs', () => !!RITE.plugsDone, 'THE EARPLUGS — GO BACK TO THE TABLE. LISTEN TO THE ROOM.']
  ];
  function pending() { return MISSIONS.filter(([, done]) => !done()).map(([id, , hint]) => ({ id, hint })); }
  // v51: what the house needs from Tobia this minute, if anything is under way (for the objective panel)
  function urgent() {
    const H = RITE.hospital, N = (k) => X()?.nm(k)?.toUpperCase() || '';
    if (H?.phase === 'down') return `${N(H.k)} IS ON THE FLOOR BY THE TABLE. CARRY ${pr3(H.k).him.toUpperCase()} OUT TO YOUR CAR.`;
    if (H?.phase === 'carry' || H?.phase === 'drive') return 'DRIVE TO THE HOSPITAL. KEEP TO THE ROAD. HOLD E TO LOOK ACROSS.';
    if (H?.phase === 'report-due') return 'GO BACK INTO THE HOUSE. THEY ARE AT THE TABLE.';
    if (RITE.game) return RITE.game.phase === 'offer' ? 'THE KNIFE IS ON THE CLOTH. STEP UP AND LAY YOUR HAND DOWN (E), OR WALK AWAY.' : 'THE KNIFE AND THE TAPE. STAY AT THE TABLE.';
    const Dt = RITE.ditch;
    if (Dt && !RITE.canalDone) {
      if (Dt.phase === 'drown') return 'THEY ARE PUTTING YOU IN THE WATER. FIGHT (A / D), AND FIND THE STAKE (E).';
      if (Dt.phase === 'ask') return 'THEY WANT TO KNOW WHAT YOU ARE DOING WITH THE ROPE. ANSWER THEM.';
      if (Dt.phase === 'come') return 'STAY BY THE DITCH. THEY HAVE COME DOWN FROM THE HOUSE TO SEE WHAT YOU ARE DOING.';
      if (Dt.phase === 'after') return 'BY THE DITCH. LET THEM GO BACK UP TO THE HOUSE.';
      return 'STAY BY THE DITCH. READ WHAT WAS TIED TO THE ROPE.';
    }
    if (RITE.canalTold === 'asking') return 'THEY ARE ASKING WHAT YOU SAW AT THE CANAL. ANSWER THEM.';
    if (RITE.plugs) return RITE.plugs.phase === 'stand' ? 'THE HATCH IS OPEN. IT IS THE ONLY DOOR THAT IS.' : 'AT THE TABLE. LISTEN TO THE ROOM.';
    const O = RITE.pills?.offer; if (O?.phase === 'wait') return `${N(O.k)} IS WAITING FOR YOU BY THE WALL IN THE YARD.`;
    return null;
  }
  function hasten() {
    const nx = pending()[0]; if (!nx) return;
    if (nx.id === 'game' && armedAt !== null) armedAt = Math.min(armedAt, now() + 8);
    
    if (nx.id === 'hospital' && RITE.canalAt != null) RITE.canalAt = Math.min(RITE.canalAt, now() - 40);
  }
  function fewTick(dt) {   // nobody left to play with: the mission is passed rather than waited for forever
    const few = G.zoneName() === 'home' && (X()?.present()?.length || 0) < 4;
    fewT = few ? fewT + dt : 0; if (fewT < 90) return;
    if (!RITE.gameDone && !RITE.game) { RITE.gameDone = 'none'; RITE.gameDoneAt = now() - 200; }
    fewT = 0;
  }
  function autoTick() {
    if (RITE.game || RITE.gameDone) return;
    if (!G.introDone() || G.zoneName() !== 'home' || !G.canAct() || X()?.busy()) return;
    if (G.gameReady && !G.gameReady()) return;   // v60: the knife comes out once the first three clues are found
    if (armedAt === null) { armedAt = now() + 40; return; }
    const p = anchor.position, T = G.seats(); if (!T) return;
    if (now() > armedAt && Math.hypot(p.x - T.top[0], p.z - T.top[1]) < 4.2 && (X()?.present()?.length || 0) >= 4) startGame();
  }
  function onEnterZone(name) { if (name === 'home') { buildAurelio(); buildTapes(); if (RITE.hospital?.phase === 'report-due') RITE.hospital.reportAt = now() + 1.5; } TP.snap = true; }

  // ---------------------------------------------------------------------------------------------
  // The find (v60, rebuilt in v66). Every clue is picked up by hand, in one unbroken shot. He takes the free
  // place nearest the thing, leans over it (or goes down on one knee), and his right hand gets to it before it
  // moves; it comes up in that hand, the left one closes on the other side, and he holds it under his face.
  // The thing follows one path and both hands follow the thing (two-bone IK), so nothing floats and nothing
  // passes through a palm. In first person it comes up to the eye instead.
  // ---------------------------------------------------------------------------------------------
  const FIND = { on: null, rel: null };
  const BODY_R = .37;   // a little more than the radius he walks with (.34): where a find leaves him, he can always walk away from
  const freeAt = (Z, x, z, r = BODY_R) => { const b = Z?.bounds; return !(b && (x < b.minX + .02 || x > b.maxX - .02 || z < b.minZ + .02 || z > b.maxZ - .02)) && !(Z?.solids || []).some(o => x + r > o.minX && x - r < o.maxX && z + r > o.minZ && z - r < o.maxZ); };
  const freeLine = (Z, a, b) => { const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / .08)); for (let i = 1; i <= n; i++) if (!freeAt(Z, a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n, .34)) return false; return true; };
  // where he stands to pick it up: arm's length from it, on free floor, on his own side of the furniture
  function standFor(Z, at, base, low) {
    const want = low ? .56 : .66, a0 = Math.atan2(base.x - at.x, base.z - at.z); let best = null, cost = 99;
    for (let i = 0; i < 24; i++) for (let d = want; d <= 1.3; d += .06) {
      const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 12, q = V(at.x + Math.sin(a) * d, 0, at.z + Math.cos(a) * d); if (!freeAt(Z, q.x, q.z)) continue;
      const c = (d - want) * 3.2 + Math.hypot(q.x - base.x, q.z - base.z) * .5 + (freeLine(Z, base, q) ? 0 : 1.6); if (c < cost) { cost = c; best = q; } break;
    }
    return best;
  }
  function find(item, done) {
    const obj = item?.object;
    if (!obj?.parent || FIND.on) { done(); return; }
    // seated, he takes what is within reach; anything further down the table, he gets up for
    { const q = soc()?.seated, at = obj.getWorldPosition(V()); if (q && (Math.hypot(at.x - q.x, at.z - q.z) > .95 || at.y < .5)) soc().standExt?.(); }
    const Z = zoneObj(), at = obj.getWorldPosition(V()), here = anchor.position.clone(), low = at.y < .45, seated = !!soc()?.seated, third = TP.on;
    let base = here.clone(), to = here.clone();
    if (!seated && third) {
      to = standFor(Z, at, here, low) || to;
      const back = here.clone().sub(to).setY(0); if (back.length() > .5) back.setLength(.5); base = to.clone().add(back); if (!freeAt(Z, base.x, base.z, .34) || !freeLine(Z, base, to)) base = to.clone();
    } else if (!seated) {
      const d = at.clone().sub(here).setY(0), far = d.length(); if (far > 1e-3) d.normalize();
      for (let k = .05; k <= far - (low ? .5 : .78); k += .05) { const q = here.clone().addScaledVector(d, k); if (!freeAt(Z, q.x, q.z)) break; to = q; }
    }
    const dir = at.clone().sub(to).setY(0); if (dir.lengthSq() < 1e-4) { cam.getWorldDirection(dir); dir.setY(0); } dir.normalize();
    const light = new THREE.PointLight(0xffc68c, 0, 2.6, 1.6); G.scene.add(light);
    // off something as high as his chest he takes it with a step back, so it does not come down through the box
    let away = to.clone(); if (third && !seated && at.y > 1.1) for (let k = .06; k <= .42; k += .06) { const q = to.clone().addScaledVector(dir, -k); if (!freeAt(Z, q.x, q.z)) break; away = q; }
    const sz = new THREE.Box3(); obj.traverse(o => { if (o.isMesh) sz.expandByObject(o); }); sz.getSize(E);
    const big = Math.max(E.x, E.z) > .55;   // a beam is not picked up: he goes down to it and puts his hand on it
    G.scene.attach(obj); FIND.rel = null; const glints = []; obj.traverse(o => { if (o.isPointLight) { o.userData.i0 ??= o.intensity; glints.push(o); } });
    const flat = item.kind === 'paper', half = flat ? .15 : item.kind === 'book' ? .12 : .065;
    const f = FIND.on = { item, obj, at, dir, base, to, away, step: base.distanceTo(to), from: obj.position.clone(), q0: obj.quaternion.clone(), light, t: 0, dur: big ? 3.6 : 4.4, done, low, seated, big, third, flat, half, lean: 0, w: [0, 0], lift: 0, glints, yaw: Math.atan2(dir.x, dir.z) };
    if (third && !seated) { body().rise = null; body()._lastPose = 'stand'; anchor.position.x = base.x; anchor.position.z = base.z; body().root.rotation.y = f.yaw; }
    if (third) f.lens = findLens(f);
    G.block?.(true); G.hud?.(false); TP.snap = true;
    const A = G.audio(); if (A?.ctx) { later(1.4, () => A.mechanicalNoise(.22, flat ? 3200 : 900, .8, .035, 0)); later(1.7, () => { A.mechanicalTone(220, 218, 2.6, 'sine', .012, 0); A.mechanicalTone(329.6, 327, 2.2, 'sine', .007, 0); }); }
  }
  // before the body moves: where he is, how far down he is, where he looks
  function findTick(dt, Pb) {
    const f = FIND.on;
    if (!f) {   // letting go: the arms and the back come down by themselves, not in one frame
      const r = FIND.rel; if (!r) return false; r.k = Math.max(0, r.k - dt / .5); const w = sm(r.k);
      Pb.bend = r.bend * w; Pb.cradle = r.cradle * w; Pb.reachLean = 0; if (!r.k) { FIND.rel = null; Pb.kneel = false; } return false;
    }
    f.t += dt; const t = f.t, walk = Math.min(1, t / .75), end = f.big ? sm((t - f.dur + .8) / .8) : 0;
    if (!f.seated) { const w = sm(walk); anchor.position.x = f.base.x + (f.to.x - f.base.x) * w; anchor.position.z = f.base.z + (f.to.z - f.base.z) * w; const b = sm((t - 1.55) / .8); anchor.position.x += (f.away.x - f.to.x) * b; anchor.position.z += (f.away.z - f.to.z) * b; }
    Pb.noGesture = true;
    const down = sm((t - .5) / .75) * (f.big ? 1 - end : 1 - sm((t - 1.5) / .95)); f.down = down;
    if (f.third) {
      if (!f.seated) {
        Pb.root.position.set(anchor.position.x, 0, anchor.position.z); Pb.root.rotation.y = f.yaw; Pb.root.rotation.z = 0; Pb.pose = 'stand'; Pb.kneel = f.low;
        const bk = f.to.distanceTo(f.away) * (sm((t - 1.55) / .8) - sm((t - dt - 1.55) / .8));
        Pb.extWalk = bk > 1e-5 ? { on: true, dist: -bk } : { on: walk < 1 && f.step > .12, dist: walk < 1 ? f.step * (sm(walk) - sm(Math.max(0, t - dt) / .75)) : 0 };
      }
      Pb.bend = f.seated ? 0 : down; Pb.reachLean = f.lean * down;
      Pb.cradle = f.big ? 0 : sm((t - 1.6) / .8); Pb.look = t > .35 ? f.obj.position : null; Pb.lookW = 1;
    }
    return true;
  }
  // after the body has moved: the hands go to the thing, the thing goes where the hands take it
  const basis = (x, y, z) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  function setHand(A, q, w) { A.sh.updateWorldMatrix(true, true); const p = A.wr.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q); A.wr.quaternion.slerp(p, w); A.wr.updateMatrixWorld(true); }
  function findHands(dt, Pb) {
    const f = FIND.on; if (!f) return; const t = f.t, up = V(0, 1, 0);
    if (!f.third) f.lift = f.big ? 0 : sm((t - .5) / 1.1);
    else {
      const yaw = Pb.root.rotation.y, fw = V(Math.sin(yaw), 0, Math.cos(yaw)), X = V(Math.cos(yaw), 0, -Math.sin(yaw));
      Pb.root.updateMatrixWorld(true);
      const S = Pb.arms.map(a => a.sh.getWorldPosition(V())), mid = S[0].clone().add(S[1]).multiplyScalar(.5);
      // up in an arc: off the table first, then toward him
      const k = f.lift = f.big ? 0 : sm((t - 1.45) / .95), hold = mid.clone().addScaledVector(fw, .35).add(V(0, f.flat ? -.2 : -.25, 0));
      const q = f.obj.position; q.copy(f.from).lerp(hold, k); q.y += Math.sin(Math.PI * k) * .05;
      if (k > .95) { const b = Math.sin(t * 1.7) * .004; q.y += b; }
      f.obj.quaternion.copy(f.q0).slerp(heldQ(f, fw, 0), k);
      // the grips: over the near edge of it to begin with; then from both sides, behind the sheet or under the thing
      const n = up.clone().applyQuaternion(f.obj.quaternion);
      for (const i of [0, 1]) {
        const A = Pb.arms[i], lat = X.clone().multiplyScalar(A.sd), inw = lat.clone().negate();
        const w = f.w[i] = i === 0 ? sm((t - .7) / .65) * (f.big ? 1 - sm((t - f.dur + .8) / .7) : 1) : f.big ? 0 : sm((t - 1.75) / .65);
        if (w <= 0) continue;
        // taking: palm down, fingers forward and a little down onto it
        const f0 = fw.clone().addScaledVector(up, f.big ? -.12 : -.42).normalize(), y0 = f0.clone().negate(), x0 = V().crossVectors(y0, up).normalize(), z0 = V().crossVectors(x0, y0);
        const p0 = f.big ? f.at.clone().addScaledVector(fw, -.1).setY(f.at.y + .2) : q.clone().addScaledVector(lat, f.flat ? .05 : .01).addScaledVector(f0, -.15).add(V(0, .015, 0));
        let p = p0, r = basis(x0, y0, z0);
        if (!f.big) {
          let f1, z1, p1;
          if (f.flat) { f1 = inw.clone().multiplyScalar(.8).addScaledVector(fw, .3).addScaledVector(up, .35).normalize(); z1 = n.clone().negate(); z1.addScaledVector(f1, -z1.dot(f1)).normalize(); p1 = q.clone().addScaledVector(lat, f.half - .045).addScaledVector(f1, -.115).addScaledVector(z1, .017); }
          else { f1 = inw.clone().multiplyScalar(.62).addScaledVector(fw, .75).normalize(); z1 = up.clone().negate(); z1.addScaledVector(f1, -z1.dot(f1)).normalize(); p1 = q.clone().addScaledVector(lat, f.half * .55).addScaledVector(f1, -.085).add(V(0, -.024, 0)); }
          const y1 = f1.clone().negate(), x1 = V().crossVectors(y1, z1), g = i === 0 ? sm((k - .25) / .6) : 1;
          p = p0.lerp(p1, g); r.slerp(basis(x1, y1, z1), g);
        }
        // he leans exactly as far as his arm is short
        if (i === 0 && t < 1.5) { const short = S[0].distanceTo(p) - .54; f.lean = THREE.MathUtils.clamp(f.lean + short * dt * 7, f.seated ? 0 : -.3, f.seated ? .75 : .6); f.short = short; }
        reachArm(Pb, i, p, lat.clone().multiplyScalar(.7).add(V(0, -.8, 0)).addScaledVector(fw, -.35), w); setHand(A, r, w);
        poseHand(A.H, f.big ? 'open' : f.flat ? 'relaxed' : 'open', 1, dt, A.sd);
      }
    }
    // one light, low and warm, under the thing: his hands and the underside of his face
    const D = f.dir;
    if (f.big) f.light.position.copy(f.at).lerp(V(anchor.position.x, 0, anchor.position.z), .45).setY(f.at.y + .42);
    else f.light.position.copy(f.obj.position).addScaledVector(D, f.third ? .26 : -.05).add(V(0, f.third ? .3 - .4 * f.lift : -.12, 0));
    f.light.intensity = (f.big ? 3 : f.third ? .8 + .35 * f.lift : .8 - .55 * f.lift) * sm((t - .2) / .8);
    if (!f.big) for (const o of f.glints) o.intensity = o.userData.i0 * (1 - f.lift);   // the glow that shows where it lies stays behind: held up, it burned a disc on his chest
    if (t >= f.dur) endFind();
  }
  // first person: up to the eye, set against the lens as it is drawn (its sway and step included), so it holds still
  function eyeHold() {
    const f = FIND.on; cam.updateMatrixWorld(true); cam.getWorldPosition(E); cam.getWorldDirection(F);
    const up = V(0, 1, 0).applyQuaternion(cam.getWorldQuaternion(new THREE.Quaternion())), hold = E.clone().addScaledVector(F, .44).addScaledVector(up, -.05 + Math.sin(f.t * 1.7) * .003);
    f.obj.position.copy(f.from).lerp(hold, f.lift); f.obj.quaternion.copy(f.q0).slerp(heldQ(f, V(F.x, 0, F.z).normalize(), 1), f.lift);
    if (!f.big) f.light.position.copy(f.obj.position).addScaledVector(F, -.12).addScaledVector(up, -.2);
  }
  // how it lies in his hands: its face turned up to his, its top away from him
  function heldQ(f, fw, eye) {
    const a = eye ? 1.25 : f.flat ? .85 : .5, n = V(0, Math.cos(a), 0).addScaledVector(fw, -Math.sin(a)), z = V().crossVectors(V().crossVectors(V(0, 1, 0), fw), n);
    if (z.dot(fw) > 0) z.negate(); return basis(V().crossVectors(n, z), n, z);
  }
  function endFind() {
    const f = FIND.on; if (!f) return; FIND.on = null;
    G.scene.remove(f.light); f.light.dispose?.();
    const Pb = body(); FIND.rel = f.third ? { k: 1, bend: Pb.bend || 0, cradle: Pb.cradle || 0 } : null; Pb.noGesture = false; Pb.look = null; Pb.lookW = 0; Pb.reachLean = 0; Pb.extWalk = { on: false, dist: 0 };
    if (f.third && !f.seated) { cam.rotation.set(-.12, Math.atan2(-f.dir.x, -f.dir.z), 0, 'YXZ'); G.resetLook?.(); }   // the view comes back over his own shoulder
    G.block?.(false); G.hud?.(true); TP.snap = true;
    f.done();
  }
  // The lens is square to him across the thing. If something stands there (the post under the mailbox, a wall) it
  // goes round him in even steps until both the thing and his face can be seen, from the start and to the end.
  function findLens(f) {
    const Z = zoneObj(), me = body().root, R0 = f.seated ? me.position.clone() : f.away, ray = new THREE.Raycaster(); ray.layers.enable(5); ray.camera = cam;
    const opaque = (h) => { if (!h.object.isMesh || h.object.material?.transparent && h.object.material.opacity < .5 || h.object.material?.depthWrite === false) return false; for (let q = h.object; q; q = q.parent) if (!q.visible || q === me || q === f.obj) return false; return true; };
    const open = (a, b) => { const d = b.clone().sub(a), L = d.length(); ray.set(a, d.normalize()); ray.far = L; return !ray.intersectObject(Z.group, true).some(opaque); };
    let best = null, cost = 99;
    for (const dist of [1, .72]) for (const off of [0, .45, -.45, .9, -.9, 1.35, -1.35]) {
      const c = Math.abs(off) + (1 - dist) * 1.2; if (c >= cost) continue;
      const L = { off, dist }, A = findFrame(f, L, R0, 0), B = findFrame(f, L, R0, 1), face = V(R0.x, f.seated ? 1.22 : 1.62, R0.z), hands = V(R0.x, f.seated ? .98 : 1.18, R0.z).addScaledVector(f.dir, .36);
      let bad = 0; if (!open(f.at.clone().add(V(0, .05, 0)), A.pos)) bad += 2; if (!open(face, A.pos)) bad++; if (!f.big) { if (!open(face, B.pos)) bad += 2; if (!open(hands, B.pos)) bad++; }
      if (c + bad * 2 < cost) { cost = c + bad * 2; best = L; }
    }
    return best;
  }
  // k: 0 across the thing, him coming down into the frame toward it; 1 on what he holds, and his face over it
  function findFrame(f, L, R0, k) {
    const a = f.yaw + L.off, w = V(Math.sin(a), 0, Math.cos(a)), O = f.at, S = f.seated;
    const A = O.clone().addScaledVector(w, (f.low ? 1.55 : 1.2) * L.dist).setY(f.low ? .8 : O.y + .64), la = O.clone().lerp(V(R0.x, 0, R0.z), .4).setY(f.low ? .62 : S ? .98 : O.y + .3);
    const C = V(R0.x, 0, R0.z).addScaledVector(f.dir, .2), B = C.clone().addScaledVector(w, 1.42 * L.dist).setY(S ? 1.16 : O.y > 1.1 ? 1.92 : 1.42), lb = C.clone().setY(S ? 1.1 : O.y > 1.1 ? 1.4 : 1.36);   // over a box as high as his chest the lens looks down a little
    return { pos: A.lerp(B, k), look: la.lerp(lb, k) };
  }
  function findCam() {
    const f = FIND.on, R0 = f.seated ? body().root.position : f.away, L = f.lens || { off: 0, dist: 1 };
    const k = f.big ? 0 : sm((f.t - 1.35) / 1.25), D = findFrame(f, L, R0, k), push = f.t / f.dur;
    return { pos: D.pos, look: D.look, fov: (f.low ? 48 : 44) + (36 - 44) * k - (f.big ? 7 : 3) * push + (1 - L.dist) * 34, rate: 9, key: 'find' };
  }

  // v64: the night Il Primo disappears (js/primo.js)
  const PN = createPrimoNight(G, { TP, RITE, X, soc, later, veilTo, dropOut, now, tobiaHead, headOf, npcKey, anchor, cam, override, release, SPOT, WY, CZ });
  return {
    update: (dt) => { update(dt); PN.update(dt); spurtTick(dt); pillTick(dt); autoTick(); carryTick(); fewTick(dt); if (RITE.hemoPending && !RITE.hemoDone && G.zoneName() === 'home' && G.canAct() && soc()?.seated && !RITE.game) hemorrhage(RITE.hemoPending === true ? 'self' : RITE.hemoPending); if (RITE.aurelio && !RITE.aurelio.whole && X()?.has('skull-given')) completeAurelio(); },
    renderPre, renderPost, onKey, cutaway, setThird, onEnterZone, intercept: (it) => intercept(it) || PN.intercept(it), primo: PN, find, get finding() { return !!FIND.on; },
    get third() { return TP.on; }, get busy() { return !!(RITE.game && RITE.game.phase !== 'offer' && RITE.game.phase !== 'gabri'); }, get mode() { return TP.mode; },
    TP, BODY, BI, RITE, raise, dropOut, pending, hasten,
    urgent: () => urgent(),
    _pillNow: () => { const Pl = RITE.pills || (RITE.pills = { next: 0, n: 0, offer: null, used: new Set() }); Pl.next = 0; }, _offerNow: () => { const Pl = RITE.pills; Pl.n = Math.max(1, Pl.n); Pl.next0 = 1; Pl.offer = null; }, _pills: () => RITE.pills, _swallow: () => swallow(RITE.pills.offer), _refusePills: () => refusePills(RITE.pills.offer, 'wall'), _od: (N) => overdose(N || 'Pino'),
    comeTo, bodyRoot: () => body()?.root, _start: startGame, _canal: (live = true) => startCanal(live), _ditch: () => RITE.ditch, _ditchStart: () => { RITE.ditch = RITE.ditch || { phase: 'wait', t: 0 }; ditchStart(); }, _drown: (how = 'accuse') => { const D = RITE.ditch || (RITE.ditch = {}); D.who = ditchPair(); D.phase = 'drown'; drownStart(D, how); return D.who; }, _drownKey: (c) => drownKey(c), _dbgShot: (o) => { TP.dbgShot = o ? { pos: V(...o.pos), look: V(...o.look), fov: o.fov } : null; }, _drownR: () => RITE.drown, _cold: (w) => ditchCold(w || ditchPair()), _toOffer: () => { const g = RITE.game; if (!g) return false; release(g.fn); g.phase = 'gabri'; endGabri(true); return RITE.game?.phase; }, _play: () => play(), _knife: () => KNIFE, _press: () => onKey('Space'), _wounded: () => RITE.wounded, _refuse: () => refuse('waited'), _vomit: () => vomit(), _aurelio: () => { buildAurelio(); buildTapes(); return !!RITE.aurelio; }, _complete: () => completeAurelio(), _body: () => P, _torch: () => TORCH, _splash: (x, z, k) => splash(x, z, k), _ground: (x, z) => groundAt(x, z), _audio: () => G.audio(), _occ: () => occ,
    _collapse: () => { const c = hospitalCandidate(); if (c) collapse(c[0], c[1]); return c; }, _hospital: () => beginHospital(), _hospR: () => RITE.hospital, _tp: () => TP, _leave: () => leaveThem(false), _endDrive: () => { const s = { t: 0 }; endHospital(s); },
    _now: () => now(), _find: () => FIND.on && { t: FIND.on.t, obj: FIND.on.obj.position.toArray(), lens: FIND.on.lens, short: FIND.on.short, lean: FIND.on.lean, step: FIND.on.step, body: body().root.position.toArray(), cam: TP.pos.toArray(), look: TP.look.toArray(), seated: !!soc()?.seated }, _hemo: (how = 'self') => { RITE.hemoDone = false; hemorrhage(how); }, _faceCam: FACE_CAM, _handsCam: HANDS_CAM, _plugs: () => startPlugs(), _fall: (how = 'went') => fall(how), _stand: () => RITE.plugs && standUp(RITE.plugs)
  };
}
