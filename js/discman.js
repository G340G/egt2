// =============================================================================
// EPISTASSI — AURELIO'S DISCMAN (v62)
// The answering machine in the empty house is gone. On the widow's table there is a
// portable CD player instead, the round silver kind with the earphones wound round
// it: Aurelio used to sit on her step with it and never say what he was listening to.
// It is empty. The disc is Pino's to give: he burned it for Aurelio in the van, from
// the cellar sessions. DRUMSS 17·12, in marker. Only drums, and somebody counting in.
//
// L puts the earphones on and takes them off. While they are on, the music is all
// there is: the house is muffled to almost nothing, his nerves come down (and his
// handwriting steadies), and he cannot hear anyone come up behind him. Wearing them
// at the table, in front of them, is noticed: that is what the other one used to do.
// In the room under the cellar the batteries die. Down there only that room's sound.
// =============================================================================
const SRC = './assets/drumss%20-%2017_12_26%2C%2022.32.m4a';

export function createDiscman(G) {
  const D = { player: false, disc: false, on: false, at: 0, listened: 0, pinoAt: 0, pinoPlaced: false, noticed: 0, firstNote: false, given: false };
  let el = null;
  const audioEl = () => { if (el) return el; el = new Audio(SRC); el.preload = 'auto'; el.loop = true; el.volume = 0; el.addEventListener('error', () => console.warn('Discman: the disc could not be loaded', SRC)); return el; };
  function hud() {
    let h = document.getElementById('discman');
    if (!h) { h = document.createElement('div'); h.id = 'discman'; h.innerHTML = '<i></i><span></span><b></b>'; document.getElementById('hud')?.appendChild(h); }
    const show = D.player || D.disc;
    h.classList.toggle('visible', !!show && G.running());
    h.classList.toggle('on', D.on);
    h.querySelector('i').textContent = D.on ? '▶' : '◉';
    h.querySelector('span').textContent = D.player && D.disc ? 'DRUMSS 17·12' : D.player ? 'DISCMAN — NO DISC' : 'A CD-R — NOTHING TO PLAY IT ON';
    h.querySelector('b').textContent = D.player && D.disc ? (D.on ? '[L] EARPHONES OFF' : '[L] EARPHONES ON') : '';
  }
  function set(on, why) {
    on = !!on; if (on === D.on) return;
    if (on && !(D.player && D.disc)) return;
    if (on && G.zone() === 'darkroom') { G.line('(You press play. The display shows a single dash and goes out. The batteries were full on the stairs.)'); return; }
    const a = audioEl(), A = G.audio();
    D.on = on; D.at = G.elapsed();
    if (on) {
      a.volume = 0; const p = a.play(); if (p?.catch) p.catch(() => {});
      fade(a, Math.min(1, .9 * (G.musicVolume?.() ?? 1)), 1.2);
      A?.setMuffle?.(true, .6); A?.setPhones?.(true);
      if (!D.firstNote) { D.firstNote = true; setTimeout(() => G.notebook?.()?.thought('Drums. Only drums. Somebody counts in under the hiss — uno, due — and then there is nobody counting.'), 9000); }
    } else {
      fade(a, 0, .5, () => a.pause());
      A?.setMuffle?.(false, .9); A?.setPhones?.(false);
      if (why) G.line(why);
    }
    hud();
  }
  function fade(a, to, sec, done) {
    const from = a.volume, t0 = performance.now();
    const step = () => { const k = Math.min(1, (performance.now() - t0) / (sec * 1000)); try { a.volume = from + (to - from) * k; } catch (e) {} if (k < 1) requestAnimationFrame(step); else done?.(); };
    step();
  }
  function key(code) {
    if (code !== 'KeyL' || !(D.player && D.disc)) return false;
    set(!D.on); return true;
  }
  // ---- Pino, outside, with the disc --------------------------------------------------------------------
  const PINO_SPOT = [-25.6, -.2, Math.PI * .5];   // by the gatepost of the empty house, where the door lets out
  function canGive() { return !D.disc && G.alive('pino'); }
  function give(npc) {
    if (!canGive()) return false;
    D.asked = true;   // offered once; again only after he has walked away
    const hasPlayer = D.player;
    G.choice(npc, hasPlayer
      ? '(He is leaning on the gatepost with a cigarette, and he holds a CD case out before you are close enough to take it.) You found his Discman. Then you’d better have this. He burned it in my van, on the laptop. Drums. Only drums. He played them in the cellar with the door shut, so Il Primo wouldn’t hear the counting.'
      : '(He holds a CD case out to you without looking at it.) This was Aurelio’s. Drums, nothing else — he played them in the cellar with the door shut. The widow has his Discman, in the empty house. Don’t play it at the table.',
    [['(Take the disc.)', () => taken(npc, '')], ['“Why give it to me?”', () => taken(npc, 'PINO: Because nobody in that house can stand to hear him. You didn’t know him. You can.')]]);
    return true;
  }
  function taken(npc, then) {
    if (D.disc) return;
    D.disc = true; D.given = true; hud();
    if (then) G.line(then);
    G.journal({ id: 'cd-drumss', title: 'A CD-R from Pino', description: 'A burned CD-R in a cracked jewel case. On the disc, in black marker, in a hand I have seen on a seating list: DRUMSS 17·12. Pino says Aurelio recorded it in the cellar with the door shut. A week before the ditch.', kind: 'object', zone: 'road' });
    G.nbSeed?.('cd', 'pino', D.player ? 'a CD from Pino — Aurelio’s drums. L, to listen' : 'a CD from Pino. The widow has the Discman to play it on');
    G.affect?.('pino', { t: .3 }, 'Pino gave you Aurelio’s disc.');
    setTimeout(() => { const n = G.npcOf('pino'); if (n && D.pinoPlaced) { n.hunting = false; G.returnHome?.(n); } }, 6000);
  }
  function tick(dt) {
    hud();
    if (!G.running()) { if (D.on) set(false); return; }
    // he has the player and walks out of the widow's door: Pino is at the gate
    if (D.player && !D.disc && !D.pinoPlaced && G.zone() === 'road' && G.canAct() && G.alive('pino') && !G.busy?.()) {
      const p = G.pos(); if (Math.hypot(p.x + 28, p.z + 2) < 9) { D.pinoPlaced = true; G.sendTo('pino', 'road', PINO_SPOT[0], PINO_SPOT[1], PINO_SPOT[2]); const n = G.npcOf('pino'); if (n) { n.hunting = true; n.posed = false; } D.pinoAt = G.elapsed(); }
    }
    if (D.pinoPlaced && !D.disc && G.zone() === 'road' && G.canAct()) {
      const n = G.npcOf('pino'), p = G.pos();
      const d = n?.object?.visible ? Math.hypot(n.object.position.x - p.x, n.object.position.z - p.z) : 99;
      if (d > 4) D.asked = false; else if (d < 2.6 && !D.asked) give(n);
    }
    if (!D.on) return;
    D.listened += dt;
    if (G.zone() === 'darkroom') { set(false, '(The earphones crackle once and go dead. The display shows a single dash. The batteries were full on the stairs.)'); return; }
    G.calm?.(dt * .02);   // his nerves come down while it plays
    // at the table, in front of them, it is noticed: that is what the other one did
    if (G.zone() === 'home' && G.elapsed() - D.noticed > 70) {
      const k = G.nearestMember?.(5.5);
      if (k) { D.noticed = G.elapsed(); G.affect?.(k, { g: .18 }, 'You sat in their kitchen with earphones in, the way Aurelio used to.'); G.line(G.noticeLine?.(k) || '(Somebody at the table says something to you. You see the mouth move.)'); }
    }
  }
  return { D, key, tick, set, give, canGive, hud, found: () => { D.player = true; hud(); if (!D.disc) G.nbSeed?.('cd', 'tobia', 'Aurelio’s Discman, empty. Somebody has the disc'); }, stop: () => set(false) };
}
