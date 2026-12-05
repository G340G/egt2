// =============================================================================
// v41 — RITES OF EMPTYING. Il Bianco is an album that does not exist; the house
// approaches it by emptying things: the body, the self, the group, the sound.
// This module holds the third-person prototype (Tobia's body and an authored
// camera), Tobia's bodily state, the sound of Il Bianco, Aurelio at the table,
// the finger game and the killing at the canal. See ART_DIRECTION.md.
// =============================================================================
import { makePerson, updatePerson } from './rig.js';
import { armAngles } from './expression.js';
import { poseHand } from './anatomy.js';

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
  let viewThird = false; try { viewThird = localStorage.getItem('epi-view') === 'third'; } catch (e) {}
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
    const bm = new THREE.MeshStandardMaterial({ color: 0x3d0b08, roughness: .55, transparent: true, opacity: .88, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const spots = [[0, 0, .05], [.025, -.06, .035], [-.02, -.1, .03], [.01, -.16, .045], [-.035, -.2, .028], [.03, -.25, .022], [0, -.31, .038]];
    spots.forEach(([dx, dy, r], i) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 10), bm); m.scale.set(1, 1.5 + (i % 3) * .4, 1); const w = V(cx + dx, top + dy, front); P.chestMesh.worldToLocal(w); m.position.copy(w); m.visible = false; P.chestMesh.add(m); stains.push(m); });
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
    if (mode === 'game' && !RITE.game) mode = 'follow';
    if (mode === 'follow' || mode === 'sick') {
      const pitch = Math.asin(THREE.MathUtils.clamp(F.y, -1, 1));
      const dist = (mode === 'sick' ? 1.5 : 2.0) + Math.max(0, -pitch) * .35, h = 1.74 + Math.max(0, -pitch) * .75 - Math.max(0, pitch) * .55;
      const pivot = V(base.x + right.x * .36, h, base.z + right.z * .36);
      const pos = clear(V(base.x, h, base.z), pivot.clone().addScaledVector(fl, -dist));
      return { pos, look: E.clone().addScaledVector(F, 7).addScaledVector(right, .3), fov: 60, rate: 10 };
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
      return { pos, look: W.clone().setY(.95), fov: TP.witness.fov || 28, rate: 1.4, key: 'wit' };
    }
    if (mode === 'game') {
      const g = RITE.game, at = g.camAt || g.handAt || H;
      if (g.phase === 'play') {  // his own eyes, down at his own hand
        const s = soc()?.seated, f = s ? V(s.face[0], 0, s.face[1]) : V(0, 0, -1);
        const eye = H.clone().addScaledVector(f, .32).add(V(0, .2, 0)); return { pos: eye, look: at.clone(), fov: 46, rate: 6, key: 'gameplay' };
      }
      const pos = clear(H, at.clone().add(V(0, .72, 0)).addScaledVector(g.camFrom || V(0, 0, 1), .62));
      return { pos, look: at.clone(), fov: 36, rate: 2.5, key: 'game' + (g.turn || '') };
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
    if (s) { Pb.root.position.set(s.x + s.face[0] * .06, 0, s.z + s.face[1] * .06); Pb.root.rotation.y = Math.atan2(s.face[0], s.face[1]); Pb.pose = 'sit'; TP.idleT = 0; }
    else {
      Pb.root.position.set(p.x, 0, p.z);
      let dy = eyeYaw - Pb.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      const walking = moved / Math.max(dt, 1e-3) > .3;
      if (walking || Math.abs(dy) > .7) Pb.root.rotation.y += dy * Math.min(1, dt * (walking ? 7 : 3));
      TP.idleT = walking ? 0 : TP.idleT + dt;
      // the sceptic stands with his arms folded; once he has taken part, his arms hang
      Pb.pose = now() < (TP.reachUntil || 0) ? 'reach' : TP.idleT > 1.6 && BODY.implicated < 1 && !BODY.hand ? 'fold' : 'stand';
    }
    Pb.extWalk = { on: !s && moved / Math.max(dt, 1e-3) > .3, dist: s ? 0 : moved };
    Pb.tremble = BODY.hand ? .5 : (BODY.sick > 0 ? 1 : 0);
    updatePerson(Pb, dt, now(), cam.getWorldPosition(V()));
    if (RITE.game?.tobiaArms) RITE.game.tobiaArms(Pb, dt);
    if (BODY.sickT > 0) { const k = Math.sin(Math.min(1, (6 - BODY.sickT) / 1.2) * Math.PI / 2) * (BODY.sickT < 1 ? BODY.sickT : 1); Pb.spine.rotation.x += .95 * k; Pb.head.rotation.x += .35 * k; }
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
    biancoTick(dt); bodyTick(dt); gameTick(dt); canalTick(dt); smirkTick();
  }

  // render-time only: the eye (the game's camera) stays where it is for every system; only the
  // picture is taken from somewhere else, and everything is put back after the frame
  function renderPre() {
    const mode = TP.mode, Pb = body();
    TP.saved = null;
    if (mode === 'fp') {
      Pb.root.visible = false;
      if (BODY.hand > 0 || BODY.sick > 0) { // a hand that will not keep still is felt in the eye too
        TP.saved = { tremor: true, rx: cam.rotation.x, rz: cam.rotation.z };
        const a = (BODY.hand ? .0016 : 0) + BODY.sick * .006, t = now();
        cam.rotation.x += Math.sin(t * 23.1) * a; cam.rotation.z += Math.sin(t * 17.3 + 1) * a * .7;
      }
      return;
    }
    const D = desired(mode); if (!D) return;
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
      if (c === L.torch) { c.position.copy(cam.worldToLocal(hand.clone().addScaledVector(fwd, .1))); continue; }
      if (c === L.torch.target) { c.position.copy(cam.worldToLocal(E.clone().addScaledVector(F, 8))); continue; }
      if (c === L.fill) continue;   // the soft fill stays with the lens: it lets his back read in the dark
      c.position.copy(cam.worldToLocal(hand.clone().addScaledVector(fwd, .12)));
    }
    if (L.torch) { L.torch.updateMatrixWorld(true); L.torch.target.updateMatrixWorld(true); }
  }
  function renderPost() {
    const sv = TP.saved; if (!sv) return; TP.saved = null;
    if (sv.tremor) { cam.rotation.x = sv.rx; cam.rotation.z = sv.rz; return; }
    cam.position.copy(sv.pos); cam.quaternion.copy(sv.q);
    if (cam.fov !== sv.fov) { cam.fov = sv.fov; cam.updateProjectionMatrix(); }
    for (const [c, pos, vis] of sv.kids) { c.position.copy(pos); c.visible = vis; }
    body().head.visible = true;
  }
  // a hand reaching for a thing: a close shot of the thing, for a moment, then back
  function cutaway(item) {
    if (!TP.on || !item || item.type === 'npc' || item.type === 'door') return;
    const at = item.object?.parent ? item.object.getWorldPosition(V()) : item.point ? V().copy(item.point) : null; if (!at) return;
    TP.cut = { at, id: item.id || '', until: now() + 2.4 }; TP.reachUntil = now() + 1.6;
  }
  function setThird(on) { TP.on = !!on; try { localStorage.setItem('epi-view', on ? 'third' : 'first'); } catch (e) {} TP.snap = true; G.toast?.(on ? 'THIRD PERSON (PROTOTYPE) — V TO RETURN' : 'FIRST PERSON — V FOR THIRD'); }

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
  // every sound in the world stops for a second; then it comes back as if nothing happened
  function dropOut(sec = 1.2) {
    const A = G.audio(); if (!A?.ctx || !A.master || BI.dropping) return; BI.dropping = true;
    const t = A.ctx.currentTime, g = A.master.gain, keep = A.effectsLevel(), duck = A.duck;
    g.cancelScheduledValues(t); g.setValueAtTime(Math.max(.0001, g.value), t); g.exponentialRampToValueAtTime(.0001, t + .04);
    A.setDuck(.0001, .05);
    later(sec, () => { const t2 = A.ctx.currentTime; g.cancelScheduledValues(t2); g.setValueAtTime(.0001, t2); g.exponentialRampToValueAtTime(Math.max(.0002, keep), t2 + .25); A.setDuck(duck || 1, .3); BI.dropping = false; });
    BI.lastDrop = now();
  }
  function biancoTick(dt) {
    const B = bed(); if (B) B.g.gain.setTargetAtTime(BI.dropping ? 0 : .004 + BI.level * .03, B.ctx.currentTime, .4);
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
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    for (let i = 0; i < 60; i++) { const a = Math.random() * 6.28, d = Math.pow(Math.random(), .6) * 52, r = 3 + Math.random() * 14 * (1 - d / 60);
      g.fillStyle = kind === 'vomit' ? `rgba(${120 + Math.random() * 40 | 0},${100 + Math.random() * 30 | 0},${50 + Math.random() * 20 | 0},${.5 + Math.random() * .4})` : `rgba(${70 + Math.random() * 40 | 0},${8 + Math.random() * 10 | 0},${6},${.55 + Math.random() * .4})`;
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
    const bone = new THREE.MeshStandardMaterial({ color: 0xc9bc9a, roughness: .82 }), old = new THREE.MeshStandardMaterial({ color: 0x9d8f6c, roughness: .9 });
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
        const B = bed(); if (B) B.g.gain.setTargetAtTime(.06, B.ctx.currentTime, .6);
        later(5, () => { dropOut(2.2); const pr = X()?.present?.() || []; const walter = pr.find(q => q.key === 'walter'), gabri = pr.find(q => q.key === 'gabri');
          later(2.4, () => G.line(walter ? '(Walter has stopped chewing. He starts again when the sound comes back.)' : gabri ? '(Gabri has her ear down by the speaker, and her eyes shut.)' : '(Nobody looks at the machine.)')); });
      } };
    Z.interactables.push(entry); RITE.tapes = { g, entry };
  }

  // ---------------------------------------------------------------------------------------------
  // THE FINGER GAME. A hand flat on the cloth, a knife, a tape loop. The knife goes between the
  // fingers on every beat of the tape. When the tape goes silent (Il Bianco) the knife stays still.
  // Whoever moves in the silence lets it in. Nobody says what "it" is.
  // ---------------------------------------------------------------------------------------------
  const SEQ = [1, 1, 1, 1, 0, 1, 1, 1, 0, 0, 1, 1, 1, 0, 1, 1, 1, 1];   // 1 = a beat on the tape, 0 = the silence
  function knifeMesh() {
    const g = new THREE.Group();
    const blade = new THREE.Mesh(new THREE.BoxGeometry(.018, .2, .003), new THREE.MeshStandardMaterial({ color: 0xc8ccd0, roughness: .22, metalness: .85 })); blade.position.y = .1; g.add(blade);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(.0095, .03, 4), blade.material); tip.rotation.z = Math.PI; tip.position.y = -.012; tip.scale.z = .2; g.add(tip);
    const hd = new THREE.Mesh(new THREE.BoxGeometry(.026, .11, .02), new THREE.MeshStandardMaterial({ color: 0x2b1d14, roughness: .7 })); hd.position.y = .255; g.add(hd);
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
  function release(n) { const R = n?.rig; if (!R || R._prevIdle === undefined) return; R.idle = R._prevIdle; delete R._prevIdle; }
  function handOnCloth(P) { layArm(P, 1, 58, 6, 32, -1.0, -6); poseHand(P.arms[1].H, 'spread', 1, 1, 1); layArm(P, 0, 46, 4, 58, -.4, 10); }
  function gaps(P) {   // the four spaces between the fingers of the left hand, on the cloth
    const T = G.seats(), w = P.arms[1].wr.getWorldPosition(V()), el = P.arms[1].el.getWorldPosition(V());
    const fwd = w.clone().sub(el).setY(0).normalize(), lat = V(-fwd.z, 0, fwd.x), y = T.topY + .006;
    return [-.042, -.014, .014, .042].map(o => w.clone().addScaledVector(fwd, .085).addScaledVector(lat, o).setY(y));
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
    const g = RITE.game; if (!g) return;
    g.t += dt;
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
        // he can take her wrist
        g.wrist = { id: 'gabri-wrist', type: 'social', object: g.gn.object, point: g.gn.object.position, radius: 2.8, prompt: `[ E ] TAKE ${nm(g.gk).toUpperCase()}'S WRIST`, run: () => intervene() };
        G.home().interactables.push(g.wrist); G.block(false); g.shot = true;
      }
      return;
    }
    if (g.phase === 'gabri') {   // she keeps going into the silence, on purpose; unless somebody stops her
      override(g.gn, handOnCloth); g.handAt = g.gn.rig.arms[1].wr.getWorldPosition(V()); g.camAt = g.handAt; g.camFrom = V(-Math.sign(g.handAt.x - G.seats().top[0]), 0, .35).normalize(); g.turn = 'g';
      if (g.t < 1.4) return;
      const G4 = turnTick(g, g.gn.rig, dt, (c) => c.on ? 'strike' : (g.beat > 9 && !g.cut ? 'cut' : null));
      if (g.cut && !g.gabriCut) {
        g.gabriCut = true; g.gn.forceEmo = { joy: .3, sad: .4 }; g.gn.wounded = 'hand';
        later(.6, () => G.line(`(${nm(g.gk)} looks at her hand as if it were somebody else's. She smiles. Marta is already drawing it.)`));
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
    if (g.phase === 'play') {
      const Pb = body();
      g.tobiaArms = (P) => handOnCloth(P);
      g.handAt = Pb.arms[1].wr.getWorldPosition(V()); g.camAt = g.handAt.clone().add(V(0, -.02, 0));
      if (g.t < 1.2) return;
      turnTick(g, Pb, dt, null);
      // a beat on the tape that went by without the knife
      if (g.cur && g.cur.on && !g.cur.answered && g.clock - g.cur.at > .3) { g.cur.answered = true; g.misses++; if (g.misses >= 3) finishPlay('faltered'); }
      if (g.beat >= SEQ.length && g.clock > g.nextBeat - .05 && g.phase === 'play') finishPlay('clean');
      return;
    }
  }
  function intervene() {
    const g = RITE.game; if (!g || g.phase !== 'gabri' || g.cut) return;
    g.interv = true; RITE.gabriStopped = true; release(g.gn); g.knife.visible = false;
    G.line(`(You have her wrist. The tape goes on turning. ${X().nm(g.gk)} does not pull away, and does not look at you. Dario stops the machine.)`);
    X().affect(g.gk, { t: .6, g: .5 }, 'You took her wrist in the middle of the game.'); ['dario', 'walter', 'marta', 'franco'].forEach(k => X().affect(k, { g: .5 }, 'You stopped the game at the table.'));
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
    G.line(how === 'left' ? '(When you come back the knife is gone, and the recorder, and nobody mentions it.)' : '(Dario takes the knife back without a word and wipes it on the cloth.)');
  }
  function play() {
    const g = RITE.game; if (!g || g.phase !== 'offer') return;
    dropOffer(g); const ext = X();
    if (!soc()?.seated) { const mine = soc()?.S?.seats?.find(s => s.mine); if (mine) mine.entry.run(); }
    g.camFrom = V(1, 0, .25).normalize(); g.phase = 'play'; g.t = 0; g.clock = 0; g.beat = 0; g.nextBeat = 1.4; g.bpm = 78; g.hits = 0; g.misses = 0; g.cut = null; g.lastGap = undefined; g.shot = true;
    BODY.drank += 1; BODY.sickAt = now() + 70; BODY.implicated += 1; G.block(true);
    G.line('(The grappa first. Then your hand, flat on the cloth. On the tape. Never in the silence.)');
  }
  function onKey(code) {
    const g = RITE.game; if (!g || g.phase !== 'play' || g.t < 1.2) return false;
    if (code !== 'Space' && code !== 'KeyE') return false;
    const c = g.cur, spb = 60 / g.bpm, G4 = gaps(body());
    const near = c && g.clock - c.at < .28 && !c.answered;
    const nearNext = g.nextBeat - g.clock < .12 && SEQ[g.beat % SEQ.length] === 1;
    if ((near && c.on) || nearNext) { if (near) c.answered = true; else g.early = true; strike(g, G4, true); return true; }
    // in the silence, or off the tape: the knife comes down on the hand
    wound(g, G4); BODY.hand = 1; G.peril?.splat?.(.5); G.peril?.shake?.(.35);
    finishPlay('cut'); return true;
  }
  function finishPlay(how) {
    const g = RITE.game; if (!g || g.phase !== 'play') return;
    g.phase = 'after'; g.tobiaArms = null; RITE.gameDone = how; RITE.gameDoneAt = now(); G.block(false);
    const sceptic = BODY.implicated < 1.6;
    later(how === 'cut' ? 2.6 : 1, () => { g.shot = false; RITE.game = null; g.knife.visible = false; g.reel.userData.lamp.material.color.setHex(0x401008); });
    if (how === 'cut') {
      later(.8, () => G.line('(It goes in between the bones at the back of the hand. It does not hurt yet. Dario stops the tape.)'));
      later(3.4, () => G.line('(Ines ties a strip of tea towel round it. Walter says something to Il Primo that you do not hear. Il Primo does not answer.)'));
      ['dario', 'walter', 'marta'].forEach(k => X().affect(k, { t: .8 }, 'You bled on the cloth in the game. They say you opened.')); ['ines', 'anna'].forEach(k => X().affect(k, { f: .4 }));
      X().truths().push('Tobia put his hand on the cloth and the knife went into it, in the silence.');
    } else if (how === 'clean') {
      G.line('(The tape runs out. Your hand is whole. Franco claps once, slowly. Nobody else does.)');
      ['franco', 'walter'].forEach(k => X().affect(k, { t: .5 })); X().affect('gabri', { g: .4 }, 'You did it clean, after she bled.');
      X().truths().push('Tobia played the knife game on the tape and did not bleed.');
    } else {
      G.line('(You lift your hand. Dario stops the tape and looks at you the way you look at a dog that will not jump.)');
      ['dario', 'walter', 'marta'].forEach(k => X().affect(k, { g: .5 }, 'You lifted your hand off the cloth before the tape had finished.'));
    }
    G.journal({ id: 'finger-game', title: 'The knife and the tape', description: (sceptic ? 'I can explain it. Grappa, a tape loop, a group that needs proof of belonging. ' : 'I put my hand on the cloth. ') + (how === 'cut' ? 'The knife came down in the silence. I moved. I do not know why I moved; nothing told me to.' : how === 'clean' ? 'On every beat, never in the silence. My hand is whole. I keep looking at it.' : 'I lifted my hand. I told myself it was sense. It felt like being found out.'), kind: 'witness account', zone: 'home' });
  }

  // ---------------------------------------------------------------------------------------------
  // THE CANAL. Two of them on the bank of the drainage canal, in the fog, close, a hand at the back
  // of the neck. Then it is over in the time it takes to put a sack down. Il Primo on the bridge.
  // ---------------------------------------------------------------------------------------------
  const SPOT = { x: -23.6, z: -31 };
  let poplars = null, primoFig = null;
  function buildCanal() {
    const Z = G.zones()?.road; if (!Z || poplars) return; poplars = new THREE.Group(); Z.group.add(poplars);
    const bark = new THREE.MeshStandardMaterial({ color: 0x4d4b42, roughness: 1 }), leaf = new THREE.MeshStandardMaterial({ color: 0x3b4334, roughness: 1 });
    for (let i = 0; i < 9; i++) { const z = -48 + i * 3.4, x = -21.4 + (i % 2) * .3, h = 13 + (i * 37 % 5);   // a row of poplars along the bank (Guidi's Po Valley)
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(.09, .16, h, 6), bark); tr.position.set(x, h / 2, z); poplars.add(tr);
      const cr = new THREE.Mesh(new THREE.ConeGeometry(1.1, h * .62, 7), leaf); cr.position.set(x, h * .66, z); cr.scale.set(1, 1, .8); poplars.add(cr); }
    const reed = new THREE.MeshStandardMaterial({ color: 0x6a6448, roughness: 1 });
    for (let i = 0; i < 40; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(.025, 1 + Math.random() * .7, .025), reed); r.position.set(-24.3 + Math.random() * .9, .5, SPOT.z - 6 + Math.random() * 12); r.rotation.z = (Math.random() - .5) * .3; poplars.add(r); }
    // Il Primo is a shape on the bridge, nothing more
    primoFig = new THREE.Group(); const dk = new THREE.MeshStandardMaterial({ color: 0x0d0c0b, roughness: 1 });
    const bd = new THREE.Mesh(new THREE.CapsuleGeometry(.24, 1.1, 4, 8), dk); bd.position.y = .85 + .62; primoFig.add(bd); const hd = new THREE.Mesh(new THREE.SphereGeometry(.13, 8, 6), dk); hd.position.y = 1.95 + .62; primoFig.add(hd);
    primoFig.position.set(-27.5, 0, -7.6); primoFig.visible = false; Z.group.add(primoFig);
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
      if (!RITE.gameDone || RITE.canalDone || now() - RITE.gameDoneAt < 40 || X()?.busy()) return;
      const onRoad = G.zoneName() === 'road', p = anchor.position, d = Math.hypot(p.x - SPOT.x, p.z - SPOT.z);
      if (onRoad && d > 12 && d < 75 && G.canAct()) startCanal(true);
      else if (!onRoad && now() - RITE.gameDoneAt > 240) startCanal(false);
      return;
    }
    const A = X().npcOf(C.a), B = X().npcOf(C.b); if (!A || !B) { RITE.canal = null; return; }
    C.t += dt;
    const p = anchor.position, d = Math.hypot(p.x - SPOT.x, p.z - SPOT.z), here = G.zoneName() === 'road';
    const bp = B.object.position, ap = A.object.position;
    if (C.phase === 'close') {
      // tenderness first: the hand at the back of the neck, the foreheads nearly touching
      const u = ease(C.t / 3);
      ap.x = C.ax + (bp.x + .42 - C.ax) * u * .6; ap.z = C.az + (bp.z - C.az) * u * .6;
      override(A, (P) => { const q = armAngles(0, 95, 22, 10, 70, .2, 0); P.arms[0].sh.rotation.set(q.shX, q.shY, q.shZ); P.arms[0].el.rotation.x = q.elX; P.head.rotation.x += .18; });
      B.talkT = C.t < 4 ? .4 : 0;
      if (here && d < 70 && !C.seen0) { C.seen0 = true; TP.witness = { at: V(SPOT.x, 0, SPOT.z), fov: Math.max(22, 36 - d * .15), until: now() + 13 }; G.attend?.(V(SPOT.x, 1.1, SPOT.z), { dur: 6, strength: .55, fov: Math.max(26, 46 - d * .3), pri: 3, tag: 'canal' }); primoFig.visible = true; }
      if (C.t > 7) { C.phase = 'act'; C.t = 0; C.from = bp.clone(); release(A); G.peril?.pose?.(A, 'gripBehind', 'gripBehind', 1); dropOut(3.2); C.dist = here ? d : 999; if (here && d < 60) { G.attend?.(V(SPOT.x - .6, .3, SPOT.z), { dur: 3.4, strength: .8, fov: Math.max(24, 40 - d * .25), pri: 3, force: true, tag: 'canal-act' }); G.peril?.shock?.(.3); } }
      return;
    }
    if (C.phase === 'act') {   // in the silence: he turns him to the water and puts him down into it
      const u = ease(C.t / .9);
      B.object.rotation.y = -Math.PI / 2; B.object.rotation.x = -1.42 * u; B.object.position.set(C.from.x - .75 * u, .05 * u, C.from.z);
      ap.x = C.from.x - .1 * u; A.object.rotation.y = -Math.PI / 2; A.object.rotation.x = .5 * u;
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
  function startCanal(live) {
    const pair = canalPair(); if (!pair) { RITE.canalDone = true; return; }
    const [a, b] = pair, ext = X();
    ext.sendTo(b, 'road', SPOT.x, SPOT.z, Math.PI / 2); ext.sendTo(a, 'road', SPOT.x + 1.6, SPOT.z + .3, -Math.PI / 2);
    const A = ext.npcOf(a), B = ext.npcOf(b); for (const n of [A, B]) { n.hunting = true; n.posed = true; n.seated = false; n.lookAt = null; }
    A.lookAt = V(SPOT.x, 1.55, SPOT.z); B.lookAt = V(SPOT.x + 1.6, 1.6, SPOT.z + .3);
    RITE.canal = { a, b, phase: 'close', t: 0, ax: SPOT.x + 1.6, az: SPOT.z + .3, live };
    if (!live) { RITE.canal.phase = 'act'; RITE.canal.t = 0; RITE.canal.from = B.object.position.clone(); }
  }
  function finishCanal(C, A, B, here, d) {
    C.phase = 'after'; C.t = 0; RITE.canalDone = true; release(A);
    const nm = X().nm, seen = here && d < 25 ? 'all' : here && d < 70 ? 'some' : 'none';
    const how = seen === 'all' ? `I saw it from the road. They stood very close. ${nm(C.a)} had his hand on the back of ${nm(C.b)}'s neck, and then ${nm(C.b)} was in the water. ${nm(C.a)} looked up at me.` : seen === 'some' ? `From the road, in the fog: two shapes on the bank, very close, then one. Then nothing.` : `I was not there. Somebody was on the bank of the canal, and then nobody.`;
    const text = `${nm(C.a)} and ${nm(C.b)} went down to the canal. ${nm(C.a)} came back.` + ' ' + how;
    X().killed({ a: C.a, b: C.b, why: 'the canal', witnessed: seen !== 'none', heard: false, spot: { x: SPOT.x - .8, z: SPOT.z }, text, quietMark: true,
      placeMark: { prompt: '[ E ] THE BANK', line: `(${nm(C.b)} is face down where the bank goes into the water. The water is not deep. It never was. One of his shoes is still on the grass, set straight, as if somebody had put it there.)` } });
    BODY.implicated += seen === 'all' ? .5 : .25;
    G.journal({ id: 'canal', title: 'The canal', description: (BODY.implicated < 1 ? 'There will be an explanation. A fight, drink, an accident on the bank. ' : '') + how, kind: 'witness account', zone: 'road' });
    // the killer goes back to the house the long way, by the road, as if from an errand
    later(3, () => { const n = X().npcOf(C.a); if (!n) return; n.posed = false; X().walkTo(C.a, [[SPOT.x + 4, SPOT.z + 6], [-6, -12], [0, -6.8]], () => { const m = X().npcOf(C.a); if (m) { m.hunting = false; X().returnHome(m); } }); });
    raise(.22); RITE.smirk = 'due';
  }
  // the next time he sits down at the table: Il Primo, from the dark end, the corner of the mouth
  function smirkTick() {
    if (RITE.smirk !== 'due' || G.zoneName() !== 'home' || !soc()?.seated || !G.canAct()) return;
    const f = G.first?.(); if (!f?.rig || !f.object.visible) return;
    RITE.smirk = 'done';
    later(2, () => { f.rig.smile = .38; G.attend?.(() => headOf(f), { dur: 3.2, fov: 24, strength: 1, pri: 3, force: true, tag: 'primo-smirk' }); later(3.4, () => { f.rig.smile = 0; }); });
  }

  // ---------------------------------------------------------------------------------------------
  // when the game may start by itself: in the house, at the table, a while after he arrived
  // ---------------------------------------------------------------------------------------------
  let armedAt = null;
  function autoTick() {
    if (RITE.game || RITE.gameDone) return;
    if (!G.introDone() || G.zoneName() !== 'home' || !G.canAct() || X()?.busy()) return;
    if (armedAt === null) { armedAt = now() + 150; return; }
    const p = anchor.position, T = G.seats(); if (!T) return;
    if (now() > armedAt && Math.hypot(p.x - T.top[0], p.z - T.top[1]) < 4.2 && (X()?.present()?.length || 0) >= 4) startGame();
  }
  function onEnterZone(name) { if (name === 'home') { buildAurelio(); buildTapes(); } TP.snap = true; }

  return {
    update: (dt) => { update(dt); autoTick(); if (RITE.aurelio && !RITE.aurelio.whole && X()?.has('skull-given')) completeAurelio(); },
    renderPre, renderPost, onKey, cutaway, setThird, onEnterZone,
    get third() { return TP.on; }, get busy() { return !!(RITE.game && RITE.game.phase !== 'offer' && RITE.game.phase !== 'gabri'); }, get mode() { return TP.mode; },
    TP, BODY, BI, RITE, raise, dropOut,
    _start: startGame, _canal: (live = true) => startCanal(live), _play: () => play(), _refuse: () => refuse('waited'), _vomit: () => vomit(), _aurelio: () => { buildAurelio(); buildTapes(); return !!RITE.aurelio; }, _complete: () => completeAurelio(), _body: () => P, _audio: () => G.audio()
  };
}
