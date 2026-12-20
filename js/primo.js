// v64 — THE NIGHT IL PRIMO DISAPPEARS.
// The end of Act I: after the knife and the tape, at the table, he sets his orange earplugs beside
// Tobia's plate, whispers something nobody hears (the whole house drops out), says he is going out
// for a smoke, leaves his black leather jacket on his chair and goes out in his shirt. He does not
// come back. Act II is the evidence and what each of them says he whispered; Act III is his place.
// Nothing here ever says what happened to him.
//
// Built inside emptying.js (it shares the held-shot camera, the drop-out and the house's hands).
export function createPrimoNight(G, H) {
  const THREE = G.THREE, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const { TP, RITE, X, soc, later, veilTo, dropOut, now, tobiaHead, headOf, npcKey } = H;
  const flags = () => G.flags();
  const has = (f) => flags().has(f), set = (f) => flags().add(f);
  const P = { scene: null, jacket: null, window: null, porch: null, prints: null, lighter: null, cup: null, bridge: null, whispers: {}, asked: new Set(), ev: { where: [], jacket: [] } };
  const leather = () => P.leatherM || (P.leatherM = new THREE.MeshStandardMaterial({ color: 0x131211, roughness: .4, metalness: .12 }));
  const steel = () => P.steelM || (P.steelM = new THREE.MeshStandardMaterial({ color: 0xb9b6ae, roughness: .25, metalness: .9 }));

  // ---------------------------------------------------------------------------------------------
  // what each of them says he whispered (the doc's table); Marta says nothing
  // ---------------------------------------------------------------------------------------------
  const WHISPER = {
    ottavio: { claim: '“Le mani.” The hands.', line: 'OTTAVIO: (He holds his own hands up, palms out, and looks at them as if they belonged to somebody at another table.) “Le mani.” That is what he said. The hands. Only that.', more: 'OTTAVIO: Whose hands, I don’t know. I have been looking at mine all night.' },
    ines: { claim: '“Thank you for coming.”', line: 'INES: He said, “Thank you for coming.” (She smooths the cloth where his plate is.) He always says it. He said it to every one of us, once.', more: 'INES: The first night. At the door. Before we had told him our names.' },
    dario: { claim: '“It has started in you.”', line: 'DARIO: (smiling) “It has started in you.” I heard it from across the table. I hear things from across tables.', more: 'DARIO: He didn’t say what. He never says what. That is how you know it is true.' },
    sergio: { claim: '“Run.”', line: 'SERGIO: “Run.” (He drinks.) One word. I am telling you because nobody else in this house will.', more: 'SERGIO: Or he said nothing and I am telling you what I would have said. Either way.' },
    marta: { claim: '(Marta said nothing. She carved an open mouth on the beam.)', line: '(Marta does not answer. She takes the little knife out of her apron and, on the carved beam, beside the thirteen faces, she cuts a mouth. Open. No face around it yet.)', more: '(She blows the shavings off the beam and goes back to the sink.)', silent: true },
    livia: { claim: '“He said your name. Twice.” (on a napkin)', line: '(Livia does not speak. She writes on a paper napkin, in her small capitals, and pushes it across to you:) HE SAID YOUR NAME. TWICE.', more: '(Underneath, smaller:) THE SECOND TIME IT WAS NOT A QUESTION.', silent: true },
    walter: { claim: '“He didn’t say anything.”', line: 'WALTER: He didn’t say anything. I was watching his mouth. (He looks down at your boots, then at his own.)', more: 'WALTER: I changed my boots. These ones were wet.' }
  };

  // ---------------------------------------------------------------------------------------------
  // the props
  // ---------------------------------------------------------------------------------------------
  // his jacket: hung by the shoulders over a chair back, or folded once over it
  function jacketMesh(folded = false) {
    const g = new THREE.Group(), L = leather(), S = steel();
    if (!folded) {
      const back = new THREE.Mesh(new THREE.BoxGeometry(.46, .56, .03), L); back.position.set(0, -.26, -.035); back.rotation.x = .06; g.add(back);
      for (const sd of [-1, 1]) {
        const sh = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .2, 10, 1, false, 0, Math.PI), L); sh.rotation.set(0, 0, Math.PI / 2); sh.position.set(sd * .14, .0, .0); sh.scale.set(1, 1, 1.2); g.add(sh);
        const sl = new THREE.Mesh(new THREE.CapsuleGeometry(.055, .46, 4, 8), L); sl.position.set(sd * .25, -.3, -.02); sl.rotation.z = sd * .05; g.add(sl);
        const front = new THREE.Mesh(new THREE.BoxGeometry(.17, .5, .02), L); front.position.set(sd * .13, -.25, .06); front.rotation.x = -.1; g.add(front);
        const lap = new THREE.Mesh(new THREE.BoxGeometry(.1, .16, .012), L); lap.position.set(sd * .1, -.06, .075); lap.rotation.set(-.15, 0, sd * .5); g.add(lap);
      }
      const col = new THREE.Mesh(new THREE.TorusGeometry(.08, .02, 5, 14, Math.PI), L); col.position.set(0, .03, .01); col.rotation.x = -Math.PI / 2; g.add(col);
      const zip = new THREE.Mesh(new THREE.BoxGeometry(.008, .42, .006), S); zip.position.set(.05, -.24, .072); zip.rotation.z = .08; g.add(zip);
      const belt = new THREE.Mesh(new THREE.BoxGeometry(.46, .045, .035), L); belt.position.set(0, -.52, -.03); g.add(belt);
      const buckle = new THREE.Mesh(new THREE.TorusGeometry(.017, .003, 4, 4), S); buckle.position.set(.1, -.52, .075); buckle.rotation.z = Math.PI / 4; g.add(buckle);
    } else {
      // folded once, lengthwise, over the top of the back: a thick black fold, the sleeves tucked under
      const fold = new THREE.Mesh(new THREE.CapsuleGeometry(.06, .4, 4, 10), L); fold.rotation.z = Math.PI / 2; fold.scale.set(1, 1, .6); g.add(fold);
      for (const sd of [-1, 1]) { const hang = new THREE.Mesh(new THREE.BoxGeometry(.44, .22, .025), L); hang.position.set(0, -.11, sd * .045); hang.rotation.x = sd * .1; g.add(hang); }
      const zip = new THREE.Mesh(new THREE.BoxGeometry(.4, .006, .006), S); zip.position.set(0, -.2, .06); g.add(zip);
    }
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return g;
  }
  // the north chair (his end) and the south chair (Tobia's), found by their place
  function chairAt(x, z) { const g = G.home().group; let best = null, bd = .3; for (const c of g.children) { if (!c.isGroup || c.position.y !== 0) continue; const d = Math.hypot(c.position.x - x, c.position.z - z); if (d < bd) { bd = d; best = c; } } return best; }
  function hangJacket(on) {
    const T = G.seats(); if (!T) return;
    if (!P.jacket) { P.jacket = jacketMesh(false); const c = chairAt(T.north[0], T.north[1]); if (c) { P.jacket.position.set(0, .91, -.17); c.add(P.jacket); } else { P.jacket.position.set(T.north[0], .91, T.north[1] - .17); G.home().group.add(P.jacket); } }
    P.jacket.visible = on;
  }
  function foldJacket(on) {
    const T = G.seats(); if (!T) return;
    if (!P.folded) { P.folded = jacketMesh(true); const c = chairAt(T.south[0], T.south[1]); if (c) { P.folded.position.set(0, .92, -.17); c.add(P.folded); } else { P.folded.position.set(T.south[0], .92, T.south[1] + .17); G.home().group.add(P.folded); } }
    P.folded.visible = on;
  }
  // the dark window behind his shoulder (the west wall, by Tobia's end): black glass, the lamp in it,
  // and for a few seconds, standing at the porch door behind you, a pair of work boots
  function buildWindow() {
    if (P.window) return P.window;
    const g = new THREE.Group(); g.position.set(-9.8, 1.55, 3.85); g.rotation.y = Math.PI / 2; G.home().group.add(g);
    const wood = new THREE.MeshStandardMaterial({ color: 0x5a4532, roughness: .85 });
    const W = 1.05, Hh = 1.3;
    for (const [w, h, x, y] of [[W + .12, .07, 0, Hh / 2], [W + .12, .07, 0, -Hh / 2], [.07, Hh, -W / 2, 0], [.07, Hh, W / 2, 0], [.04, Hh, 0, 0], [W, .04, 0, .1]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, .07), wood); b.position.set(x, y, .02); g.add(b); }
    const sill = new THREE.Mesh(new THREE.BoxGeometry(W + .25, .05, .2), wood); sill.position.set(0, -Hh / 2 - .04, .08); g.add(sill);
    const glassTex = G.canvasTex(256, 320, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#07090c'); gr.addColorStop(1, '#0c0e10'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
      // the room's lamp, a smear in the old glass
      const r = c.createRadialGradient(w * .7, h * .22, 2, w * .7, h * .22, 46); r.addColorStop(0, 'rgba(255,214,150,.85)'); r.addColorStop(1, 'rgba(255,214,150,0)'); c.fillStyle = r; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(200,210,220,.06)'; for (let i = 0; i < 14; i++) { c.beginPath(); c.moveTo(Math.random() * w, 0); c.lineTo(Math.random() * w, h); c.stroke(); } });
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(W, Hh), new THREE.MeshStandardMaterial({ map: glassTex, roughness: .08, metalness: .5, emissive: 0xffffff, emissiveMap: glassTex, emissiveIntensity: .6 }));
    glass.position.z = -.005; g.add(glass);
    // the reflection: from the knees down, work boots, mud on the toecaps, standing still at a door
    const bootsTex = G.canvasTex(256, 320, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(40,34,28,1)';
      const leg = (x) => { c.fillRect(x, h * .12, 30, h * .62); c.beginPath(); c.moveTo(x - 6, h * .72); c.lineTo(x + 34, h * .72); c.lineTo(x + 56, h * .86); c.lineTo(x - 6, h * .86); c.closePath(); c.fill(); c.fillStyle = 'rgba(95,80,60,1)'; c.fillRect(x - 6, h * .84, 62, 8); c.fillStyle = 'rgba(40,34,28,1)'; };
      leg(w * .32); leg(w * .55);
      const gr = c.createLinearGradient(0, 0, 0, h * .3); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.globalCompositeOperation = 'destination-out'; c.fillStyle = gr; c.fillRect(0, 0, w, h * .3); });
    const boots = new THREE.Mesh(new THREE.PlaneGeometry(.55, .7), new THREE.MeshBasicMaterial({ map: bootsTex, transparent: true, opacity: 0, depthWrite: false, color: 0xc9c2b4 }));
    boots.position.set(-.18, -.27, .004); g.add(boots);
    P.window = { g, boots };
    return P.window;
  }
  // his shirt: the jacket comes off (the leather shell and its steel hide; the sleeves go white)
  function shirtsleeves(n) {
    const R = n?.rig; if (!R) return;
    const lea = R.leather, white = new THREE.MeshStandardMaterial({ color: 0xe9e5dc, roughness: .86 });
    const inArm = (o) => { for (let q = o; q; q = q.parent) if ((R.arms || []).some(a => a.sh === q)) return true; return false; };
    n.object.traverse(o => {
      if (!o.isMesh || !o.material || o.userData.shirt) return; const m = o.material, hex = m.color?.getHex?.();
      const shell = m === lea || hex === 0x1d1b19 || hex === 0x151413 || hex === 0x23262b || hex === 0x1d2330;
      if (inArm(o)) { if (shell && o.geometry?.type !== 'TorusGeometry' && o.geometry?.type !== 'CylinderGeometry') { o.material = white; o.userData.shirt = true; } else if (shell || (hex === 0xb9b6ae && m.metalness > .8)) { o.visible = false; o.userData.shirt = true; } return; }
      if (shell || (hex === 0xb9b6ae && m.metalness > .8 && o.geometry?.type !== 'SphereGeometry')) { o.visible = false; o.userData.shirt = true; }
    });
  }

  // ---------------------------------------------------------------------------------------------
  // THE DISAPPEARANCE — the cutscene at the table
  // ---------------------------------------------------------------------------------------------
  function ready() {
    if (has('primo-gone') || P.scene || !RITE.gameDone || RITE.game) return false;
    const since = RITE.hemoDone ? now() - (RITE.hemoEndAt ?? now()) : now() - (RITE.gameDoneAt ?? now());
    if (since < (RITE.hemoDone ? 14 : 24) || RITE.hemoPending) return false;
    if (G.zoneName() !== 'home' || !G.canAct() || soc()?._req?.scene || soc()?.S?.ui || X()?.busy?.()) return false;
    const p = H.anchor.position, T = G.seats(); if (!T) return false;
    return Math.hypot(p.x - T.top[0], p.z - T.top[1]) < 5.5 || since > 90;
  }
  function start() {
    const T = G.seats(), n = G.primoNpc?.(); if (!T) return;
    const cam = H.cam, save = { p: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov };
    buildWindow(); G.clearLines?.(); G.block(true);
    const tx = T.top[0], tz = T.top[1];
    const S = P.scene = { t: 0, phase: 'rise', pt: 0, n, save, T, i: 0, said: new Set(), path: [[tx - 1.4, tz - 2.7], [tx - 1.45, tz + 2.45], [tx - .58, tz + 2.72]], leg: 0, out: [[tx - .5, tz + 3.7], [-2.2, 7.4], [0, 8.4]], oleg: 0 };
    if (n) {
      n.object.visible = true; n.seated = false; n.object.position.set(tx + .2, 0, tz - 2.95); n.object.rotation.y = 0; n.walking = false; n.lookAt = null;
      const L = G.home().interactables, ix = L.indexOf(n); if (ix >= 0) L.splice(ix, 1);
      H.override?.(n, (Pr) => { const k = S.lean || 0; if (Pr.spine) Pr.spine.rotation.x += .55 * k; if (Pr.head) Pr.head.rotation.x += .25 * k; });
    }
    G.story({ type: 'v8', t: 0, i: 0, lines: [], quiet: true, skip: (st) => { finish(); }, update: (st, dt) => tick(dt) });
    G.audio()?.setDuck?.(.6, 1.2);
  }
  const shot = (pos, look, fov, roll = 0) => { TP.shot = { pos, look, fov, roll, hide: true }; };
  const say = (S, key, at, text) => { if (S.pt >= at && !S.said.has(key)) { S.said.add(key); G.line(text); } };
  function tick(dt) {
    const S = P.scene; if (!S) return; S.t += dt; S.pt += dt;
    const n = S.n, T = S.T, tx = T.top[0], tz = T.top[1];
    const head = () => n ? headOf(n) : V(tx, 1.6, tz - 2.9);
    const plate = V(tx + .14, T.topY, tz + 2.0);
    const next = (ph) => { S.phase = ph; S.pt = 0; };
    if (S.phase === 'rise') {
      // at his end of the table, from across it: he stands, takes the jacket off and hangs it on his chair
      const h = head(); shot(V(tx + .35, 1.38, tz - .6), h.clone().add(V(0, -.18, 0)), 34);
      say(S, 'r1', .4, '(Il Primo folds his napkin and puts it down beside his glass. He stands. Nobody else moves.)');
      say(S, 'r2', 2.6, '(He takes off the black leather jacket and hangs it over the back of his chair, by the shoulders, carefully, the way you leave a thing you are coming back for.)');
      if (S.pt > 3.4 && !S.off) { S.off = true; hangJacket(true); shirtsleeves(n); G.audio()?.mechanicalNoise(.5, 900, .6, .03, 0); }
      if (S.pt > 6.6) next('walk');
      return;
    }
    if (S.phase === 'walk') {
      // down the length of the table behind their chairs, one hand trailing along the backs, counting
      const k = Math.min(1, S.pt / 9);
      shot(V(tx + 1.55, 1.7, tz + 3.9), V(tx - .6, .95, tz + .4 - k * 1.2), 48 - k * 6);
      say(S, 'w1', .6, '(He comes down the room behind their chairs, one hand trailing along the backs of them. Twelve chairs. He touches every one, like a man counting.)');
      if (n) { const w = S.path[S.leg]; if (w) { if (G.walk(n, w[0], w[1], 1.15, dt, S.leg === S.path.length - 1)) S.leg++; } else n.walking = false; }
      if ((n ? S.leg >= S.path.length : S.pt > 6) || S.pt > 14) { if (n) { const w = S.path[S.path.length - 1]; n.object.position.set(w[0], 0, w[1]); n.walking = false; } next('plugs'); }
      return;
    }
    if (n && S.phase !== 'exit' && S.phase !== 'after') { const th = tobiaHead(); G.turnN(n, th.x, th.z, dt, 5); }
    if (S.phase === 'plugs') {
      shot(plate.clone().add(V(.42, .34, .3)), plate.clone().add(V(.08, 0, -.02)), 30);
      if (n?.rig) n.rig.pose = S.pt > .8 && S.pt < 2.6 ? 'reach' : 'stand';
      say(S, 'p1', .3, '(He takes the orange earplugs out of his shirt pocket and sets them down beside your plate, side by side, the way you would put down a key.)');
      if (S.pt > 1.8 && !S.put) { S.put = true; const B = X()?.belong?.('earplugs'); if (B) X().putBelong('earplugs', plate.clone().add(V(.17, .012, .06)), 'mine'); G.audio()?.mechanicalNoise(.05, 2600, 3, .012, 0); }
      if (S.pt > 5) next('whisper');
      return;
    }
    if (S.phase === 'whisper') {
      // he bends to your ear. Everything stops: the room, the fridge, the rain, the White. The window behind him
      S.lean = Math.min(1, S.pt / 1.2) * (S.pt < 6.4 ? 1 : Math.max(0, 1 - (S.pt - 6.4) / 1));
      const th = tobiaHead(), h = head();
      shot(th.clone().add(V(.22, .02, .25)), h.clone().lerp(V(-9.8, 1.4, 3.85), .22), 46, -.03);
      if (S.pt > .9 && !S.drop) { S.drop = true; dropOut(5.6); G.line('( … )'); }
      const W = P.window; if (W) W.boots.material.opacity = Math.max(0, Math.min(1, (S.pt - 2.2) / .8)) * Math.max(0, Math.min(1, (5.2 - S.pt) / .6)) * .8;
      if (S.pt > 7.6) { if (W) W.boots.material.opacity = 0; S.lean = 0; next('smoke'); }
      return;
    }
    if (S.phase === 'smoke') {
      const h = head(); shot(V(tx + .7, 1.3, tz + 1.4), h.clone().add(V(0, -.05, 0)), 30);
      say(S, 's1', .5, 'IL PRIMO: Vado a fumare.');
      say(S, 's2', 3.2, 'IL PRIMO: Ab Dedus Spiegl Cabdaimon.');
      if (S.pt > 6.4) next('exit');
      return;
    }
    if (S.phase === 'exit') {
      // out, in his shirt; the door does not close all the way
      shot(V(tx + 1.2, 1.65, tz + 1.4), V(-.6, 1.2, 8.5), 44);
      say(S, 'e1', .4, '(He goes out in his shirt. Nobody says anything about the cold.)');
      if (n) { const w = S.out[S.oleg]; if (w) { if (G.walk(n, w[0], w[1], 1.2, dt, S.oleg === S.out.length - 1)) S.oleg++; } else if (n.object.visible) { n.object.visible = false; G.audio()?.doorCreak?.(); later(.6, () => G.audio()?.mechanicalNoise(.4, 320, .8, .06, 0)); } }
      if ((!n || !n.object.visible) && !S.gone) { S.gone = true; S.goneAt = S.pt; }
      if (S.gone && S.pt - S.goneAt > 2.2) next('after');
      else if (S.pt > 16) { if (n) n.object.visible = false; S.gone = true; S.goneAt = S.pt; }
      say(S, 'e2', S.gone ? S.goneAt + .5 : 99, '(The door does not close all the way. A line of fog comes in along the floor and lies down under the table.)');
      return;
    }
    if (S.phase === 'after') {
      const face = (k) => { const m = X()?.npcOf?.(k); return m?.object?.visible ? headOf(m) : null; };
      const ines = face('ines'), dario = face('dario'), walter = face('walter');
      const c = V(tx, T.topY + .3, tz);
      if (S.pt < 5.2 && ines) shot(ines.clone().add(V(ines.x > tx ? -.9 : .9, -.05, .25)), ines.clone().add(V(0, -.2, 0)), 34);
      else if (S.pt >= 5.2 && S.pt < 8.6 && dario) shot(dario.clone().add(V(dario.x > tx ? -.75 : .75, -.04, .2)), dario, 26);
      else if (S.pt >= 8.6 && S.pt < 12.4 && walter) shot(walter.clone().add(V(walter.x > tx ? -1.1 : 1.1, .1, .5)), walter.clone().add(V(0, -.3, 0)), 38);
      else shot(V(tx, 1.62, tz + 3.7), c, 30 + Math.min(1, Math.max(0, (S.pt - 12.4) / 4)) * 16);
      say(S, 'a1', .3, '(Ines gets up and takes his plate. Halfway to the sink she stops. She brings it back and puts it down exactly where it was, and turns his glass so the handle of the jug is toward his chair.)');
      say(S, 'a2', 5.4, '(Dario smiles at his soup.)');
      say(S, 'a3', 8.8, 'WALTER: (getting up) I’m going to change my boots. (He goes up the stairs. You hear him on them for a long time.)');
      say(S, 'a4', 12.8, '(His chair. His jacket on it. His end of the table. Nobody looks at it, and nobody looks anywhere else.)');
      if (S.pt > 17.5) finish();
    }
  }
  function finish() {
    const S = P.scene; if (!S) return; P.scene = null;
    const n = S.n, cam = H.cam;
    TP.shot = null; cam.position.copy(S.save.p); cam.quaternion.copy(S.save.q); cam.fov = S.save.fov; cam.updateProjectionMatrix();
    if (n) { H.release?.(n); n.object.visible = false; n.walking = false; n.fate = 'gone'; const L = G.home().interactables, ix = L.indexOf(n); if (ix >= 0) L.splice(ix, 1); }
    if (!S.off) { hangJacket(true); }
    if (!S.put) { const B = X()?.belong?.('earplugs'); if (B) { const T = S.T; X().putBelong('earplugs', V(T.top[0] + .31, T.topY + .012, T.top[1] + 2.06), 'mine'); } }
    if (P.window) P.window.boots.material.opacity = 0;
    G.endStory(); G.resetLook?.(); G.block(false); TP.snap = true; G.audio()?.setDuck?.(1, 1.5);
    set('primo-gone'); set('first-tea'); set('first-dead'); set('institution-survives'); P.goneAt = now();
    X()?.truths?.()?.push('After the knife and the tape Il Primo set his orange earplugs beside Tobia’s plate, whispered something to him that nobody heard, said he was going out for a smoke, and went out in his shirt. He left his jacket on his chair. He did not come back.');
    G.journal({ id: 'primo-smoke', title: 'He went out for a smoke', description: 'Il Primo went out for a smoke.', kind: 'witness account', zone: 'home' });
    G.journal({ id: 'primo-whisper', title: 'What he whispered', description: 'He bent down to my ear and said something, and every sound in the house stopped while he said it. I did not hear it. I was the only one close enough to hear it. ( … )', kind: 'witness account', zone: 'home' });
    question();
    G.toast?.('IL PRIMO WENT OUT FOR A SMOKE.');
    G.nbSeed?.('house', 'primo', 'Il Primo went out for a smoke. He left his jacket on his chair');
    buildPorch(); buildPrints(); buildCup();
  }

  // ---------------------------------------------------------------------------------------------
  // THE LANTERN OF QUESTIONS: a page for each question, the evidence on both sides; never an answer
  // ---------------------------------------------------------------------------------------------
  function question() {
    const ev = P.ev;
    const side = (arr, s) => arr.filter(e => e[0] === s).map(e => '— ' + e[1]).join(' ');
    const forW = side(ev.where, '+'), agW = side(ev.where, '-');
    G.journal({ id: 'q-where', title: 'Question: did he go out on his own?', kind: 'question', zone: 'road',
      description: 'He said he was going out for a smoke. ' + (forW ? 'FOR: ' + forW + ' ' : '') + (agW ? 'AGAINST: ' + agW : 'Nothing against it yet. Go and look at the porch.') });
    const heard = Object.entries(P.whispers);
    G.journal({ id: 'q-whisper', title: 'Question: what did he say to me?', kind: 'question', zone: 'home',
      description: heard.length ? heard.map(([k, w]) => `${X()?.nm?.(k) || k}: ${w}`).join(' · ') + ' — I heard: ( … )' : 'I did not hear it. Each of them was further away than I was. Ask them.' });
    if (ev.jacket.length) G.journal({ id: 'q-jacket', title: 'Question: who has his jacket?', kind: 'question', zone: 'home', description: ev.jacket.map(e => '— ' + e).join(' ') });
  }
  function evidence(list, side, text) { if (P.ev[list].some(e => e[1] === text || e === text)) return; P.ev[list].push(list === 'jacket' ? text : [side, text]); question(); }

  // ---------------------------------------------------------------------------------------------
  // THE PORCH: his watch on the table stopped at 03:17, the lantern turned low, a half-smoked cigarette
  // still burning on the step, and wet footprints that go toward the ditch and stop in the fog
  // ---------------------------------------------------------------------------------------------
  function buildPorch() {
    const Z = G.zones().road; if (!Z || P.porch) return;
    const g = new THREE.Group(); Z.group.add(g); P.porch = { g, puffs: [] };
    // the watch, face up on the iron table beside the book
    const watch = new THREE.Group(); watch.position.set(-1.12, .742, -5.94); g.add(watch);
    const face = G.canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#e8e2d2'; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill(); c.strokeStyle = '#222'; c.lineWidth = 3; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; c.beginPath(); c.moveTo(64 + Math.sin(a) * 50, 64 - Math.cos(a) * 50); c.lineTo(64 + Math.sin(a) * 58, 64 - Math.cos(a) * 58); c.stroke(); }
      const hand = (a, l, wd) => { c.lineWidth = wd; c.beginPath(); c.moveTo(64, 64); c.lineTo(64 + Math.sin(a) * l, 64 - Math.cos(a) * l); c.stroke(); };
      hand((3 + 17 / 60) / 12 * Math.PI * 2, 30, 5); hand(17 / 60 * Math.PI * 2, 46, 3); c.strokeStyle = '#8a1a12'; hand(41 / 60 * Math.PI * 2, 50, 1); });
    const dial = new THREE.Mesh(new THREE.CircleGeometry(.019, 24), new THREE.MeshStandardMaterial({ map: face, roughness: .3 })); dial.rotation.x = -Math.PI / 2; dial.position.y = .006; watch.add(dial);
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(.02, .003, 6, 24), steel()); bezel.rotation.x = -Math.PI / 2; bezel.position.y = .006; watch.add(bezel);
    for (const sd of [-1, 1]) { const strap = new THREE.Mesh(new THREE.BoxGeometry(.016, .004, .07), leather()); strap.position.set(0, .002, sd * .055); watch.add(strap); }
    watch.rotation.y = -.5;
    // the lantern on the step, turned down to a bead
    const lan = new THREE.Group(); lan.position.set(-.85, .02, -7.55); g.add(lan);
    const tin = new THREE.MeshStandardMaterial({ color: 0x3a3a34, roughness: .6, metalness: .5 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(.08, .09, .06, 12), tin); base.position.y = .03; lan.add(base);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(.06, .07, .16, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0xd8c8a0, transparent: true, opacity: .35, roughness: .1, side: THREE.DoubleSide })); glass.position.y = .14; lan.add(glass);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(.08, .07, 12), tin); cap.position.y = .26; lan.add(cap);
    const flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: G.softTex(), color: 0xff9a40, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false })); flame.scale.set(.03, .045, 1); flame.position.y = .12; lan.add(flame);
    const ll = new THREE.PointLight(0xff9a50, 1.1, 3.2, 2); ll.position.y = .15; lan.add(ll);
    // the cigarette on the edge of the step, half smoked, still alight
    const cig = new THREE.Group(); cig.position.set(.42, .045, -7.35); cig.rotation.y = .7; g.add(cig);
    const paper = new THREE.Mesh(new THREE.CylinderGeometry(.0042, .0042, .03, 8), new THREE.MeshStandardMaterial({ color: 0xeee8da, roughness: .8 })); paper.rotation.z = Math.PI / 2; paper.position.x = .01; cig.add(paper);
    const filt = new THREE.Mesh(new THREE.CylinderGeometry(.0044, .0044, .018, 8), new THREE.MeshStandardMaterial({ color: 0xc08a4a, roughness: .8 })); filt.rotation.z = Math.PI / 2; filt.position.x = -.014; cig.add(filt);
    const ember = new THREE.Sprite(new THREE.SpriteMaterial({ map: G.softTex(), color: 0xff6a2a, transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false })); ember.scale.set(.03, .03, 1); ember.position.x = .027; cig.add(ember);
    for (let i = 0; i < 10; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: G.softTex(), color: 0xc8c8c4, transparent: true, opacity: 0, depthWrite: false })); g.add(s); P.porch.puffs.push({ s, life: 9, v: V() }); }
    Object.assign(P.porch, { watch, lan, flame, ll, cig, ember, emitT: 0, burn: 0 });
    const add = (id, obj, point, radius, prompt, run) => { const e = { id, type: 'social', object: obj, point, radius, prompt, run }; Z.interactables.push(e); return e; };
    add('primo-watch', watch, V(-1.12, .76, -5.94), 2.2, '[ E ] A WRISTWATCH', () => {
      set('porch-watch'); G.attend?.(V(-1.12, .76, -5.94), { dur: 2.6, fov: 22, tag: 'watch' });
      G.line('(His wristwatch, on the porch table beside the book, face up, the strap open. It has stopped. Three seventeen. The second hand is stopped on the forty-one.)');
      evidence('where', '-', 'His watch was on the porch table, stopped at 03:17. He never takes it off.');
    });
    add('primo-cig', cig, V(.42, .1, -7.35), 1.8, '[ E ] A CIGARETTE ON THE STEP', () => {
      set('porch-cig'); G.line('(A cigarette on the edge of the step, half smoked. It is still alight. Somebody put it down to have both hands free, and meant to pick it up again.)');
      evidence('where', '+', 'A half-smoked cigarette, still burning on the step. He did go out to smoke.');
    });
    add('primo-lantern', lan, V(-.85, .2, -7.55), 1.8, '[ E ] THE LANTERN', () => {
      set('porch-lantern'); G.line('(The porch lantern, turned down so far the flame is a bead. You can see where the wick has been wound down by a thumb that knew how.)');
      evidence('where', '+', 'The lantern on the step was turned down, carefully, by someone who meant to come back to it.');
    });
  }
  // the footprints: wet, his, toward the ditch, ending forty metres out; held close in the torch, a second,
  // larger set beside them
  function buildPrints() {
    const Z = G.zones().road; if (!Z || P.prints) return;
    const pts = [[.2, -7.2], [-2.6, -6.6], [-6.2, -7.6], [-9.6, -10.4], [-13.2, -14.2], [-16.8, -18.6], [-20.2, -23.4], [-23.4, -28.8], [-25.6, -33.6]];
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z))), len = curve.getLength(), n = Math.floor(len / .72);
    const tex = (big) => G.canvasTex(64, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = big ? 'rgba(20,18,14,.9)' : 'rgba(150,160,165,.42)'; c.beginPath(); c.ellipse(w / 2, h * .32, w * (big ? .36 : .3), h * .24, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(w / 2, h * .76, w * (big ? .28 : .23), h * .15, 0, 0, 7); c.fill();
      if (big) { c.fillStyle = 'rgba(0,0,0,.6)'; for (let i = 0; i < 6; i++) c.fillRect(w * .22, h * (.15 + i * .06), w * .56, 3); } });
    const mA = new THREE.MeshStandardMaterial({ map: tex(false), transparent: true, roughness: .05, metalness: .3, emissive: 0x1a1d20, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });   // wet: a sheen on the dark grass
    const mB = new THREE.MeshStandardMaterial({ map: tex(true), transparent: true, opacity: 0, roughness: .1, metalness: .15, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
    const geoA = new THREE.PlaneGeometry(.13, .29), geoB = new THREE.PlaneGeometry(.17, .36), big = [];
    for (let i = 1; i < n; i++) {
      const u = i / n, p = curve.getPointAt(u), t = curve.getTangentAt(u), side = V(-t.z, 0, t.x), yaw = Math.atan2(t.x, t.z), lr = i % 2 ? 1 : -1;
      const fade = Math.min(1, (1 - u) * 6);   // the last few go faint, then nothing
      const a = new THREE.Mesh(geoA, fade < 1 ? mA.clone() : mA); a.rotation.set(-Math.PI / 2, 0, -yaw + Math.PI); a.position.copy(p).addScaledVector(side, lr * .1).setY(.013); if (fade < 1) a.material.opacity = fade; Z.group.add(a);
      if (i % 2 === 0 && u > .08) { const b = new THREE.Mesh(geoB, mB.clone()); b.rotation.copy(a.rotation); b.position.copy(p).addScaledVector(side, .5 + lr * .12).setY(.014); b.userData.fade = Math.min(1, (1 - u) * 4); Z.group.add(b); big.push(b); }
    }
    const end = curve.getPointAt(.97);
    P.prints = { curve, big, end, start: curve.getPointAt(.04) };
    Z.interactables.push({ id: 'primo-prints', type: 'social', object: Z.group, point: P.prints.start.clone().setY(.2), radius: 2.0, prompt: '[ E ] WET FOOTPRINTS', run: () => {
      set('porch-prints'); G.line('(Wet footprints going off the step and along the front of the house, then out across the field, toward the ditch. Ordinary shoes. Indoor shoes. Nobody goes out in those on purpose.)');
      evidence('where', '+', 'His footprints go from the step toward the ditch. Only his, as far as I could see from the porch.');
    } });
    Z.interactables.push({ id: 'primo-prints-end', type: 'social', object: Z.group, point: end.clone().setY(.2), radius: 2.6, prompt: '[ E ] WHERE THEY STOP', run: () => {
      set('prints-end'); G.attend?.(end.clone(), { dur: 3, fov: 34, tag: 'prints' });
      G.line('(They stop here. Forty metres out. The last two are shallower, as if he had been walking on his toes. Then nothing: wet grass in every direction, and the fog standing up off it like a wall.)');
      evidence('where', '-', 'His footprints stop forty metres out in the field. They do not turn, and they do not come back.');
      if (P.secondSeen) evidence('where', '-', 'Beside his, held close in the torch: a second set. Bigger. Work boots, the tread full of mud.');
      else later(3.2, () => G.line('(It is very dark. With the torch held close to the ground you could see more.)'));
    } });
  }
  function printsTick(dt) {
    const Pr = P.prints; if (!Pr || G.zoneName() !== 'road') return;
    const p = H.anchor.position, torch = G.torchOn?.();
    for (const b of Pr.big) { const d = Math.hypot(b.position.x - p.x, b.position.z - p.z); const want = torch ? Math.max(0, 1 - d / 3.2) * .9 * b.userData.fade : 0; b.material.opacity += (want - b.material.opacity) * Math.min(1, dt * 4);
      if (b.material.opacity > .45 && !P.secondSeen) { P.secondSeen = true; set('second-prints'); G.line('(In the torch, held close: beside his footprints, a second set. Larger. Work boots, the tread packed with mud. They walk with his, step for step, as far as the light goes.)'); evidence('where', '-', 'Beside his, held close in the torch: a second set. Bigger. Work boots, the tread full of mud.'); } }
  }
  function porchTick(dt) {
    const Q = P.porch; if (!Q || G.zoneName() !== 'road') return;
    Q.burn += dt; const alive = Q.burn < 420; Q.ember.material.opacity = alive ? .5 + Math.sin(now() * 7) * .2 : 0;
    Q.flame.material.opacity = .55 + Math.sin(now() * 11) * .12; Q.ll.intensity = .9 + Math.sin(now() * 13) * .15;
    Q.emitT -= dt; if (alive && Q.emitT <= 0) { Q.emitT = .5; const pf = Q.puffs.find(x => x.life > 6); if (pf) { pf.life = 0; Q.ember.getWorldPosition(pf.s.position); pf.v.set((Math.random() - .5) * .05, .12, (Math.random() - .5) * .05); } }
    for (const pf of Q.puffs) { if (pf.life > 6) { pf.s.material.opacity = 0; continue; } pf.life += dt; pf.s.position.addScaledVector(pf.v, dt); pf.v.x += Math.sin(now() + pf.life) * dt * .02; const k = pf.life / 6; pf.s.scale.setScalar(.03 + pf.life * .07); pf.s.material.opacity = Math.sin(Math.min(1, k) * Math.PI) * .2; }
  }

  // ---------------------------------------------------------------------------------------------
  // THE DITCH: his lighter, in the duckweed under the poplar
  // ---------------------------------------------------------------------------------------------
  function buildLighter() {
    const Z = G.zones().road; if (!Z || P.lighter || !H.SPOT) return;
    const at = V(H.SPOT.x - 1.25, H.WY + .012, H.SPOT.z - 1.55);
    const g = new THREE.Group(); g.position.copy(at); g.rotation.set(.08, .9, .15); Z.group.add(g);
    const body = new THREE.Mesh(new THREE.BoxGeometry(.038, .055, .013), new THREE.MeshStandardMaterial({ color: 0xa8a49a, roughness: .25, metalness: .9 })); body.position.y = .01; g.add(body);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(.038, .02, .013), new THREE.MeshStandardMaterial({ color: 0x8e8a80, roughness: .3, metalness: .9 })); lid.position.set(0, .048, 0); lid.rotation.z = .5; g.add(lid);
    const glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: G.softTex(), color: 0xdfe6e8, transparent: true, opacity: .25, blending: THREE.AdditiveBlending, depthWrite: false })); glint.scale.set(.08, .08, 1); glint.position.y = .04; g.add(glint);
    P.lighter = { g, glint, at };
    Z.interactables.push({ id: 'primo-lighter', type: 'social', object: g, point: at.clone().setY(H.WY + .15), radius: 3.6, prompt: '[ E ] SOMETHING IN THE DUCKWEED', run: () => {
      if (P.lighterTaken) return; P.lighterTaken = true; g.visible = false; set('primo-lighter'); { const L = Z.interactables, i = L.findIndex(e => e.id === 'primo-lighter'); if (i >= 0) L.splice(i, 1); }
      G.attend?.(at.clone(), { dur: 2.6, fov: 30, tag: 'lighter' });
      G.line('(In the duckweed under the poplar, caught on the stems: a steel lighter, the lid open. You know it. You watched it light the cigarette on the porch the first night. It is cold, and there is water inside the chimney.)');
      G.journal({ id: 'primo-lighter', title: 'His lighter', description: 'Il Primo’s steel lighter, in the duckweed in the ditch under the big poplar, near the stake with Aurelio’s rope. The lid open, water in the chimney.', kind: 'evidence', zone: 'road' });
      evidence('where', '-', 'His lighter was in the ditch under the poplar, in the duckweed, by the stake with Aurelio’s rope.');
      evidence('where', '+', 'A man who goes out to smoke takes his lighter. It went where he went.');
    } });
  }

  // ---------------------------------------------------------------------------------------------
  // WHAT HE WHISPERED: each of them, the first time Tobia speaks to them after
  // ---------------------------------------------------------------------------------------------
  function intercept(item) {
    if (!has('primo-gone') || item?.type !== 'npc' || RITE.plugs) return false;
    const k = npcKey(item), W = WHISPER[k]; if (!W || P.asked.has(k)) return false;
    if (!X()?.alive?.(k)) return false;
    P.asked.add(k);
    const opts = [[W.silent ? 'Wait.' : '“Are you sure?”', () => { G.line(W.more); }], ['Leave it.', () => {}]];
    if (G.choice) G.choice(item, W.line, opts); else G.line(W.line);
    P.whispers[k] = W.claim; if (k === 'marta') set('marta-mouth');
    if (k === 'sergio') evidence('where', '-', 'Sergio says he told me to run.');
    if (k === 'ines') evidence('where', '+', 'Ines says it was what he always says. As if nothing were different.');
    question();
    return true;
  }

  // ---------------------------------------------------------------------------------------------
  // 03:17: Ines pours tea at his place. Drinking it, or sitting in his chair, is a claim on it.
  // ---------------------------------------------------------------------------------------------
  function buildCup() {
    const T = G.seats(), Z = G.home(); if (!T || P.cup) return;
    const at = V(T.top[0] - .16, T.topY, T.top[1] - 1.95);
    const cup = G.cup?.(Z.group, at.x, at.y, at.z); if (!cup) return; cup.scale.setScalar(.55);
    const steam = []; for (let i = 0; i < 6; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: G.softTex(), color: 0xe0ddd6, transparent: true, opacity: 0, depthWrite: false })); Z.group.add(s); steam.push({ s, life: Math.random() * 3 }); }
    P.cup = { cup, steam, at, full: true, pouredAt: now() };
    Z.interactables.push({ id: 'primo-cup', type: 'social', object: cup, point: at.clone().add(V(0, .1, 0)), radius: 1.8, get prompt() { return P.cup.full ? '[ E ] TEA AT HIS PLACE' : '[ E ] HIS PLACE'; }, run: () => {
      const C = P.cup, pres = (X()?.present?.() || []).map(q => q.key);
      const look = C.full ? '(A cup of tea at his place, poured, still steaming. Nobody is going to drink it. His jacket is on the back of the chair.)' : '(His place. The cup is empty. His jacket is on the back of the chair.)';
      const opts = [];
      if (C.full) opts.push(['Drink it.', () => { C.full = false; set('drank-his-tea'); G.line('(It is sweet. Sweeter than you take it. He took it like that.) (Nobody says anything. Ines watches you put the cup down.)');
        pres.forEach(q => X()?.affect?.(q, q === 'dario' ? { g: 1.2 } : q === 'ines' ? { t: .3 } : { g: .4 }, 'You drank the tea Ines had poured at Il Primo’s place.')); X()?.truths?.()?.push('You drank the tea poured at Il Primo’s place.'); }]);
      opts.push(['Sit in his chair.', () => { set('sat-his-chair'); G.line('(You sit in his chair, against his jacket. From here the whole table is in front of you, and every one of them can see you. Somebody stops eating. You get up again.)');
        pres.forEach(q => X()?.affect?.(q, q === 'dario' || q === 'sergio' ? { g: 1.4 } : { g: .5, f: .2 }, 'You sat in Il Primo’s chair.')); X()?.truths?.()?.push('You sat in Il Primo’s chair while his jacket was still on it.'); }]);
      opts.push(['Leave it.', () => {}]);
      soc()?.offerExt?.('HIS PLACE', look, opts);
    } });
  }
  function cupTick(dt) {
    const C = P.cup; if (!C) return;
    // every night at three seventeen she pours it again: here, whenever he comes back in after a while
    if (!C.full && G.zoneName() !== 'home') C.away = true;
    if (!C.full && C.away && G.zoneName() === 'home') { C.away = false; C.full = true; C.pouredAt = now(); later(1.5, () => { if (G.zoneName() === 'home') G.line('(At his place there is a cup of tea again, poured, steaming. Ines does not look up.)'); }); }
    if (G.zoneName() !== 'home') return;
    for (const st of C.steam) { st.life += dt; if (st.life > 3) { st.life = 0; st.s.position.copy(C.at).add(V((Math.random() - .5) * .03, .07, (Math.random() - .5) * .03)); }
      st.s.position.y += dt * .07; const k = st.life / 3; st.s.scale.setScalar(.02 + k * .06); st.s.material.opacity = C.full ? Math.sin(k * Math.PI) * .18 : 0; }
  }

  // ---------------------------------------------------------------------------------------------
  // THE JACKET: gone from his chair after the ditch; a man in a black leather jacket on the canal bridge;
  // at the end of Act II, folded over Tobia's chair
  // ---------------------------------------------------------------------------------------------
  function jacketTick(dt) {
    if (!has('primo-gone')) return;
    const home = G.zoneName() === 'home';
    if (!P.jacket && home && !has('jacket-missing')) hangJacket(true);
    if (RITE.canalDone && !has('jacket-missing') && !home) { set('jacket-missing'); hangJacket(false); }
    if (has('jacket-missing') && !P.toldMissing && home && G.canAct()) { P.toldMissing = true; hangJacket(false); later(1.2, () => G.line('(His chair. His jacket is not on it. Nobody has moved the chair.)')); evidence('jacket', null, 'After the ditch his jacket was gone from his chair. Nobody in the house was wearing it.'); }
    if (RITE.hospitalDone && has('jacket-missing') && !has('jacket-back') && home && G.canAct() && RITE.hospital?.phase !== 'report-due') {
      set('jacket-back'); foldJacket(true);
      later(1.6, () => { G.line('(Your chair. Over the back of it, folded once, the black leather jacket. It is cold, and wet along the fold, as if it had been out all night.)'); });
      evidence('jacket', null, 'When I came back from the hospital road, his jacket was folded over the back of my chair. Wet along the fold.');
      G.journal({ id: 'jacket-back', title: 'The jacket on my chair', description: 'His jacket, folded once over the back of my chair at the end of the table. Cold, wet along the fold. Nobody saw who put it there. Everybody saw it.', kind: 'evidence', zone: 'home' });
    }
    // the bridge: while the jacket is missing, a man in black leather stands on the canal bridge, and is not
    // there when you get close
    if (has('jacket-missing') && !has('jacket-back') && G.zoneName() === 'road' && H.CZ !== undefined) {
      if (!P.bridge) { const fig = G.extraFigure?.(G.zones().road.group, -5.7, H.CZ - .4, 'The First', 0x0d0d0d, 1); if (fig) { fig.object.rotation.y = 0; P.bridge = fig; fig.object.visible = false; fig.object.traverse(o => { if (o.isMesh) o.castShadow = false; }); } }
      const B = P.bridge; if (B) { const p = H.anchor.position, d = Math.hypot(p.x - B.object.position.x, p.z - B.object.position.z);
        if (!B.object.visible && d > 28 && d < 75 && (P.bridgeNext ?? 0) < now()) { B.object.visible = true; B.shownAt = now(); }
        if (B.object.visible) { G.turnN?.(B, p.x, p.z, dt, 2); if (d < 22 || now() - B.shownAt > 24) { B.object.visible = false; P.bridgeNext = now() + 40; if (!P.bridgeSeen) { P.bridgeSeen = true; evidence('jacket', null, 'On the canal bridge, in the fog: a man in a black leather jacket, standing still, facing the house. When I got near, there was nobody on the bridge.'); } } } }
    } else if (P.bridge?.object.visible) P.bridge.object.visible = false;
  }

  // ---------------------------------------------------------------------------------------------
  // ACT III: Ines takes his seat
  // ---------------------------------------------------------------------------------------------
  function inesTick() {
    if (!has('jacket-back') || has('ines-seat') || G.zoneName() !== 'home' || !G.canAct() || soc()?._req?.scene || soc()?.S?.ui) return;
    const n = X()?.npcOf?.('ines'); if (!n || !X().alive('ines') || !n.object.visible) return;
    const T = G.seats(); set('ines-seat');
    G.peril?.seat?.(n, T.north[0], T.north[1] - .05, 0); n.homeSeat = [T.north[0], T.north[1] - .05, 0];
    if (P.cup) P.cup.full = false;
    G.attend?.(() => headOf(n), { dur: 3.4, strength: 1, fov: 34, pri: 3, force: true, tag: 'ines-seat' });
    G.line('(Ines comes round the table with her bowl and sits down in his chair. She does not move his place setting. She eats from her own bowl beside it.)');
    later(4.5, () => G.line('(Dario puts his spoon down. Then he picks it up again.)'));
    X()?.truths?.()?.push('When his jacket came back, Ines took Il Primo’s seat at the end of the table.');
  }

  // ---------------------------------------------------------------------------------------------
  // the epilogue every death and every ending is given: after, the house goes on
  // ---------------------------------------------------------------------------------------------
  function epilogue(kind = 'death') {
    if (!has('primo-gone')) return null;
    const after = [
      'His place at the end of the table is cleared, and then set again.',
      'Beside Aurelio’s bowl there is another bowl.',
      has('marta-mouth') ? 'Marta finishes the fourteenth face on the beam, round the open mouth.' : 'Marta finishes the fourteenth face on the beam.',
      'Ines turns the lantern on the porch down low.',
      'The fog. The lane. Under the porch lamp, someone else is waiting.',
      'A new guest’s car comes up the lane with its headlights on.'
    ];
    const names = ['ottavio', 'ines', 'dario', 'sergio', 'marta', 'livia', 'walter'];
    const whispers = names.map(k => `${X()?.nm?.(k) || k}: ${P.whispers[k] || '—'}`);
    return { after, whispers };
  }

  return {
    update(dt) {
      if (!P.scene && ready()) start();
      if (has('primo-gone')) { if (!P.porch) buildPorch(); if (!P.prints) buildPrints(); if (!P.cup) buildCup(); if (G.zones().road && H.SPOT) buildLighter(); }
      porchTick(dt); printsTick(dt); cupTick(dt); jacketTick(dt); inesTick();
    },
    intercept, epilogue, shirt: (n) => shirtsleeves(n), whispers: () => P.whispers, get busy() { return !!P.scene; }, _start: start, _P: P, _finish: finish
  };
}
