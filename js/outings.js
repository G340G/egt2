// =============================================================================
// EPISTASSI — OUTINGS (v59)
// The house sends Tobia out. Small jobs, asked across the table or by the
// stove, that take him into the plain: diesel for Pino's van, a votive lamp on a
// grave for Anna, a phone Gabri lost in the field, a thermos for the priest.
// He goes, finds the thing, comes back. The notebook keeps what was asked and by
// whom. Someone who means him harm can send him out too, and be there first.
//
// Each outing: k (who asks), ask (their words), n (what Tobia writes), zone/at
// (where the thing is), prompt, take (what he finds), back (their words when he
// returns it), fx (what it does to them).
// =============================================================================
const OUT = {
  diesel: { k: 'pino', zone: 'road', at: [50.5, -49.5], prompt: '[ E ] THE JERRYCAN',
    ask: 'Do me a favour. The van’s dry. There’s a jerrycan by the shed past the poplars, east, where the lamp is. Diesel. Bring it, and don’t tell Walter what it’s for.',
    n: 'diesel for Pino’s van — the jerrycan by the shed east, past the poplars',
    take: '(A green jerrycan, full, heavy. It smells of diesel, and under the diesel of something sweet, like a church.)',
    back: '(He takes it without looking at it, and puts it in the van, behind the seat.) Good. Now you know where it is too.', fx: { t: 1 } },
  lamp: { k: 'anna', zone: 'road', at: [36.2, 11.4], prompt: '[ E ] THE GRAVE LIGHT',
    ask: 'His lamp has gone out. The red one. At the cemetery by the factory, the first row, the stone with no photograph. Light it for me. I can’t go there.',
    n: 'light the red lamp on Anna’s husband’s grave — the cemetery by the factory, first row',
    take: '(A red plastic grave light on a stone with no photograph and no name. Only a date, this year’s, cut so fresh the dust is still in it. You light it. It catches on the second match.)',
    back: '(She nods, once, and goes back to the pot.) Was the name still there? (She does not wait for the answer.)', fx: { t: 1.2 } },
  phone: { k: 'gabri', zone: 'road', at: [54.5, 6.5], prompt: '[ E ] A PHONE IN THE GRASS',
    ask: 'I lost my phone. In the field, out by the big poplars, east. It keeps ringing and nobody can find it. You find it. You find things.',
    n: 'Gabri’s phone — in the grass under the poplars, east',
    take: '(A grey phone with a cracked screen, in the wet grass. 1 NEW MESSAGE. The sender is AURELIO. It says: sono ancora sotto. — I am still under.)',
    back: '(He snatches it and reads the screen and goes white, and then he laughs too loud.) Somebody’s joke. Somebody’s fucking joke. (He does not put the phone down for the rest of the night.)', fx: { t: .8, f: .3 } },
  thermos: { k: 'ines', zone: 'church', at: [2.2, -7.2], prompt: '[ E ] LEAVE THE THERMOS FOR DON REMO',
    ask: 'Take this to Don Remo at the church. Tea. He doesn’t eat, he hasn’t eaten since Aurelio. Leave it by the altar rail if he isn’t there.',
    n: 'Ines’s thermos for Don Remo — the church, by the altar rail',
    take: '(You set the thermos on the altar rail. Somebody has already left a cup there, still warm, with a lipstick mark on the rim.)',
    back: '(She takes your cold hands in her warm ones for a second.) Did he drink it? (She doesn’t want to know.)', fx: { t: 1 } }
};

export function createOutings(G) {
  const O = { offered: new Set(), active: null, done: new Set(), marks: {} };
  const now = () => G.elapsed();

  // Somebody speaks to Tobia with nothing more urgent to say: they may ask him for something.
  function offer(npc, k) {
    if (O.active || !k) return false;
    const id = Object.keys(OUT).find(i => OUT[i].k === k && !O.offered.has(i) && !O.done.has(i)); if (!id) return false;
    if (!G.zoneReady?.(OUT[id].zone)) return false;
    O.offered.add(id);
    const D = OUT[id];
    G.choice(npc, D.ask, [
      ['“All right.”', () => accept(id, k)],
      ['“Not tonight.”', () => { G.affect?.(k, { g: .2 }, `${G.nm(k)} asked you for something small and you said no.`); G.closeLine?.('(A shrug that is not a shrug.)'); }]
    ]);
    return true;
  }
  function accept(id, k) {
    const D = OUT[id];
    O.active = { id, k, at: now(), got: false, trap: !!G.lying?.(k) };
    G.note?.('outing', k, D.n, id);
    place(id);
  }
  function place(id) {
    const D = OUT[id], Z = G.zoneObj?.(D.zone); if (!Z) return;
    const THREE = G.THREE, g = new THREE.Group(); g.position.set(D.at[0], 0, D.at[1]);
    // what is waiting there: small, plain, findable by its own light or sound
    if (id === 'diesel') { const c = new THREE.Mesh(new THREE.BoxGeometry(.34, .44, .17), new THREE.MeshStandardMaterial({ color: 0x2f4a2a, roughness: .6, metalness: .3 })); c.position.y = .22; g.add(c); const h = new THREE.Mesh(new THREE.TorusGeometry(.07, .015, 5, 10, Math.PI), c.material); h.position.y = .46; g.add(h); }
    if (id === 'lamp') { const l = new THREE.Mesh(new THREE.CylinderGeometry(.05, .045, .14, 10), new THREE.MeshStandardMaterial({ color: 0x7a0e0a, emissive: 0x200000, roughness: .4, transparent: true, opacity: .9 })); l.position.y = .5; g.add(l); const st = new THREE.Mesh(new THREE.BoxGeometry(.5, .8, .1), new THREE.MeshStandardMaterial({ color: 0x8d8a82, roughness: .95 })); st.position.set(0, .4, -.12); g.add(st); O.marks.flame = l; }
    if (id === 'phone') { const ph = new THREE.Mesh(new THREE.BoxGeometry(.05, .012, .11), new THREE.MeshStandardMaterial({ color: 0x5a5d5e, roughness: .4 })); ph.position.y = .03; g.add(ph); const sc = new THREE.Mesh(new THREE.PlaneGeometry(.036, .04), new THREE.MeshBasicMaterial({ color: 0x8fd07a })); sc.rotation.x = -Math.PI / 2; sc.position.set(0, .037, -.012); g.add(sc); const glow = new THREE.PointLight(0x9fe08a, .6, 2.2, 2); glow.position.y = .12; g.add(glow); O.marks.screen = glow; }
    if (id === 'thermos') { const t = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .26, 12), new THREE.MeshStandardMaterial({ color: 0x7a1f19, roughness: .5 })); t.position.y = .95; t.visible = false; g.add(t); O.marks.thermos = t; }
    Z.group.add(g);
    const entry = { id: 'outing-' + id, type: 'social', object: g, point: g.position.clone().setY(.4), radius: 2.2, prompt: D.prompt, run: () => take(id, entry, Z) };
    Z.interactables.push(entry); O.entry = entry; O.obj = g;
  }
  function take(id, entry, Z) {
    const A = O.active; if (!A || A.id !== id || A.got) return;
    const D = OUT[id]; A.got = true;
    const i = Z.interactables.indexOf(entry); if (i >= 0) Z.interactables.splice(i, 1);
    if (id === 'thermos') O.marks.thermos.visible = true; else if (id !== 'lamp') O.obj.visible = false;
    if (id === 'lamp') { const L = new G.THREE.PointLight(0xff3a1a, .8, 3, 2); L.position.set(0, .62, 0); O.obj.add(L); O.marks.flame.material.emissive.setHex(0xff2a10); }
    G.line(D.take);
    G.note?.('outing', 'tobia', (id === 'thermos' || id === 'lamp' ? `Done. Tell ${G.nm(A.k)}` : `Found it. Take it back to ${G.nm(A.k)}`), id);
    G.audio?.()?.stinger?.(.18);
    // the one who sent him was not sending him for this
    if (A.trap) setTimeout(() => { if (G.zone() === D.zone) G.springTrap?.(A.k, D.zone, null); }, 4000);
  }
  // Tobia speaks to the one who sent him, having done it
  function report(npc, k) {
    const A = O.active; if (!A || A.k !== k || !A.got) return false;
    const D = OUT[A.id];
    G.say(npc, D.back);
    G.affect?.(k, D.fx, `You did what ${G.nm(k)} asked: ${D.n.split(' — ')[0]}.`);
    G.journal?.({ id: 'outing-' + A.id, title: ({ diesel: 'Diesel for the van', lamp: 'The red lamp', phone: 'Gabri’s phone', thermos: 'Tea for the priest' })[A.id], description: D.take.replace(/^\(|\)$/g, '') + ' ' + D.back.replace(/^\(|\)$/g, ''), kind: 'what happened', zone: D.zone });
    O.done.add(A.id); O.active = null; G.note?.('outing', 'tobia', '', A.id);
    return true;
  }
  function tick(dt) {
    // the lost phone rings while it is out there, louder as he gets near
    if (O.active?.id === 'phone' && !O.active.got && O.obj && G.zone() === 'road') {
      O.ring = (O.ring || 0) - dt;
      if (O.ring <= 0) { O.ring = 6.5; const d = G.distTo?.(O.obj.position) ?? 99; if (d < 45) G.ring?.(Math.max(.05, 1 - d / 45)); }
      if (O.marks.screen) O.marks.screen.intensity = .3 + (Math.sin(now() * 6) > 0 ? .5 : 0);
    }
  }
  const status = () => O.active ? { ...O.active, n: OUT[O.active.id].n } : null;
  return { offer, report, tick, status, O, OUT, _accept: accept };
}
