// =============================================================================
// EPISTASSI — THE EMPTY CHAIR (v60)
// Il Primo leaves the table on the first night, after the knife and the tape. The lamp goes out for
// four seconds; when it comes back his chair is empty, his earplugs are in his bowl, his coat is on the
// hook, his car is in the yard. Nobody saw him go. The rest of the night is the house without him.
//
// What Tobia says when Dario asks "where is he?" decides who comes for him:
//   · "He left"         → the faithful take it as blasphemy; Franco (or Walter) comes for him.
//   · names a member    → the faithful take that member out to the wall. Tobia can run and stop it.
//   · "I don't know"    → the doubters decide it was him; Pino comes for him with the wrench.
// Later, what he found at the Widow's (Il Primo's voice, tonight) can be told or kept.
// The answer to the disappearance is in the slaughterhouse ledger (see STORY.md).
// =============================================================================
export function createVanishing(G) {
  const V = { phase: 'before', t: 0, gameAt: null, blamed: null, answer: null, told: null, scene: null };
  const X = () => G.society()?.ext;
  const later = (sec, fn) => G.later(sec, fn);
  const FAITHFUL = ['franco', 'walter', 'dario', 'marta'], DOUBTERS = ['pino', 'sergio', 'gabri'];
  const alive = (k) => !!X()?.alive?.(k);
  const nm = (k) => X()?.nm?.(k) || k;
  const presentKeys = () => (X()?.present?.() || []).map(q => q.key).filter(k => k !== 'primo');

  // ---- the blackout and the empty chair ------------------------------------------------------
  function tick(dt) {
    if (!G.running()) return;
    const R = G.rite();
    if (V.phase === 'before') {
      if (!R?.gameDone) return;
      if (V.gameAt === null) V.gameAt = G.now();
      // he goes while Tobia is out of the room, or, if Tobia never leaves, in the dark
      if (G.zone() !== 'home') { V.phase = 'gone-unseen'; vanish(); return; }
      if (G.now() - V.gameAt > 24 && G.canAct() && !G.busy()) { V.phase = 'blackout'; V.t = 0; blackout(); }
      return;
    }
    if (V.phase === 'gone-unseen' && G.zone() === 'home' && G.canAct() && !G.busy()) { V.phase = 'chair'; V.t = 0; emptyChair(false); return; }
    if (V.phase === 'asked' && V.after) V.after(dt);
    if (V.phase !== 'before') toldTick();
  }
  function blackout() {
    G.block(true); G.clearLines();
    G.dark(true); G.dropOut(4.2); G.audio()?.mechanicalNoise?.(.18, 120, 1, .12, 0);
    later(1.6, () => G.audio()?.mechanicalTone?.(60, 58, 1.4, 'sine', .03, 0));
    later(4.2, () => { vanish(); G.dark(false); G.audio()?.mechanicalNoise?.(.08, 2400, 3, .06, 0); V.phase = 'chair'; V.t = 0; emptyChair(true); });
  }
  function vanish() {
    if (G.flags().has('primo-gone')) return;
    G.flags().add('primo-gone'); G.hidePrimo(); G.bowlPlugs();
    X()?.truths?.().push('Il Primo left the table on the first night. Nobody saw him go.');
  }
  // the frame: down the long axis of the table to the head chair, empty, the lamp centred over it
  function emptyChair(dark) {
    G.block(false);
    const T = G.seats(); if (!T) { ask(); return; }
    const head = [T.north[0], T.north[1]], from = G.v3(T.top[0], 1.32, T.top[1] + 3.35), to = G.v3(head[0], .95, head[1]);
    const lines = [
      [.4, dark ? '(The lamp comes back on. Il Primo\'s chair is empty.)' : '(Il Primo\'s chair is empty. It has been pushed in.)'],
      [3.6, '(His earplugs are in his bowl, orange and round. The soup has not been touched.)'],
      [7.4, alive('dario') ? 'DARIO: He does not leave the table. In nine years he has never once left the table.' : 'INES: He does not leave the table. He never leaves the table.'],
      [11.6, '(His coat is on the hook by the door. Through the window, his car, frosted over. Nobody stands up.)']
    ];
    G.story({ type: 'v8', t: 0, i: 0, lines, quiet: true, skip: (s) => { s.t = Math.max(s.t, 15.6); }, update: (s) => {
      const k = Math.min(1, s.t / 15);
      G.shot(from.clone().lerp(G.v3(T.top[0], 1.25, T.top[1] + 2.1), k * k * (3 - 2 * k)), to, 30 - k * 4);
      if (s.t > 15.8 && !s.done) { s.done = true; G.endStory(); G.journal({ id: 'empty-chair', title: 'The empty chair', description: 'The lamp went out for four seconds. When it came back Il Primo was not at the table. His earplugs were in his bowl. His coat on the hook, his car in the yard, no footprints in the frost but mine. Nobody stood up.', kind: 'witness account', zone: 'home' }); later(.6, ask); }
    } });
  }

  // ---- the question --------------------------------------------------------------------------
  function asker() { return ['dario', 'walter', 'franco', 'ines'].find(k => alive(k)) || null; }
  function scapegoat() {
    const here = presentKeys(); const pool = ['sergio', 'pino', 'gabri', 'anna', 'livia', 'ottavio'].filter(k => alive(k));
    return pool.find(k => here.includes(k)) || pool[0] || null;
  }
  function ask() {
    V.phase = 'asking'; const a = asker(), goat = scapegoat(); V.goat = goat;
    G.line(a ? `${nm(a).toUpperCase()}: You were the last one by the door, Tobia. Where is he?` : 'VOICE: Where is he?');
    const opts = [
      ['“He left. I heard the gate.”', () => answer('left')],
      ...(goat ? [[`“Ask ${nm(goat)}. ${goat === 'anna' || goat === 'livia' ? 'She' : 'He'} was up when the lamp went.”`, () => answer('named')]] : []),
      ['“I don\'t know.”', () => answer('unknown')]
    ];
    G.queue(() => G.offer('WHERE IS HE?', '', opts, { timeout: 18, onTimeout: () => answer('unknown') }));
  }
  function answer(how) {
    if (V.answer) return; V.answer = how; V.phase = 'asked'; G.flags().add('doubt-answered'); G.flags().add('doubt-' + how);
    const x = X(); if (!x) return;
    if (how === 'left') {
      G.line('(Nobody answers. Walter puts down his spoon. Franco looks at the door, and then at you, for a long time.)');
      FAITHFUL.forEach(k => x.affect(k, { g: 1.3 }, 'You said Il Primo walked out on Il Bianco.'));
      DOUBTERS.forEach(k => x.affect(k, { t: .4 }));
      x.truths().push('You told the table Il Primo left on his own. The faithful heard blasphemy.');
      const k = ['franco', 'walter', 'dario'].find(alive);
      if (k) { x.click(k, 'He said Il Primo walked out on Il Bianco. He would never. Somebody made him go.'); hunter(k, 70); }
      G.journal({ id: 'doubt', title: 'Where is he?', description: 'I said he left. I said I heard the gate. I did not hear the gate. Franco has not stopped looking at me.', kind: 'what you said', zone: 'home' });
    } else if (how === 'named') {
      const goat = V.goat; V.blamed = goat; G.flags().add('blamed-' + goat);
      G.line(`(Everyone at the table turns to look at ${nm(goat)}. ${nm(goat)} laughs, once, and stops.)`);
      FAITHFUL.forEach(k => x.affect(k, { t: .5 }));
      x.affect(goat, { g: 2.2, f: .8 }, `You told the table ${nm(goat)} was up when Il Primo went.`);
      ['sergio', 'pino', 'gabri', 'ines', 'anna', 'livia'].filter(k => k !== goat && (x.circle(k) === x.circle(goat))).forEach(k => x.affect(k, { g: 1 }, `You gave them ${nm(goat)}.`));
      x.truths().push(`You told the table ${nm(goat)} was up when the lamp went out. You did not see that.`);
      G.journal({ id: 'doubt', title: 'Where is he?', description: `I gave them ${nm(goat)}. I do not know why I said it. It was the first name in my mouth.`, kind: 'what you said', zone: 'home' });
      // when Tobia is next out of the house, the faithful take the one he named out to the wall
      V.after = (() => { let w = 0; return (dt) => { w += dt; if (V.fed || w < 45) return; const by = ['walter', 'franco', 'dario'].find(k => alive(k) && k !== goat); if (!by || !alive(goat)) { V.fed = true; return; }
        if ((G.zone() === 'road' && w > 45) || w > 160) { V.fed = true; x.feud(by, goat, `what Tobia said at the table about ${nm(goat)} and Il Primo`); G.flags().add('scapegoat-taken'); } }; })();
    } else {
      G.line('(Sergio looks at Pino. Pino looks at your hands. Nobody says anything more about it, which is worse.)');
      DOUBTERS.forEach(k => x.affect(k, { g: 1.2 }, 'He was the last at the door and he says he does not know.'));
      FAITHFUL.forEach(k => x.affect(k, { g: .4 }));
      x.truths().push('You said you did not know where Il Primo went. The doubters decided you did.');
      const k = ['pino', 'walter', 'franco'].find(alive);
      if (k) { x.click(k, 'The new one was last at the door when Il Primo went. He knows.'); hunter(k, 110); }
      G.journal({ id: 'doubt', title: 'Where is he?', description: 'I said I did not know. Pino has been watching my hands ever since, as if they were the answer.', kind: 'what you said', zone: 'home' });
    }
    G.notebook?.('vanish', how);
  }
  // the one who decided comes after him once he is outside, on his own
  function hunter(k, delay) {
    let w = 0; const prev = V.after;
    V.after = (dt) => { prev?.(dt); w += dt; if (V.hunted || w < delay) return; if (G.zone() === 'home') return; V.hunted = true; X()?.hunt?.(k); G.flags().add('hunted-' + k); };
  }

  // ---- what he found at the Widow's: told or kept ----------------------------------------------
  function toldTick() {
    if (V.told || !G.got('voicemail') || G.zone() !== 'home' || !G.canAct() || G.busy() || !G.flags().has('doubt-answered')) return;
    const k = ['sergio', 'ottavio', 'pino', 'gabri', 'ines'].find(q => alive(q) && presentKeys().includes(q)); if (!k) return;
    V.told = 'asking'; const x = X();
    G.line(`${nm(k).toUpperCase()}: (low, not looking at you) You were at the Widow's. What did you find out there?`);
    G.queue(() => G.offer(nm(k).toUpperCase(), '', [
      ['“His voice. On her machine. Tonight.”', () => { V.told = 'truth'; G.flags().add('told-voice');
        G.line(`(${nm(k)} closes ${k === 'ines' ? 'her' : 'his'} eyes. Behind you, Dario has heard. Dario says, to the table: "Then he is calling us.")`);
        x.affect(k, { t: 1.2 }); ['ines', 'anna', 'livia'].forEach(q => x.affect(q, { t: .5 })); ['dario', 'walter', 'franco'].forEach(q => x.affect(q, { g: .6 }, 'He heard Il Primo and kept it for the doubters.'));
        x.truths().push('You told them Il Primo\'s voice was on the Widow\'s machine, tonight.'); }],
      ['“Nothing. An old woman and a telephone.”', () => { V.told = 'kept'; G.flags().add('kept-voice'); x.affect(k, { t: -.4 }); x.truths().push(`You told ${nm(k)} there was nothing at the Widow's.`); }]
    ], { timeout: 14, onTimeout: () => { V.told = 'kept'; G.flags().add('kept-voice'); } }));
  }

  return { tick, V, vanish, _blackout: () => { V.gameAt = -1e9; }, _answer: answer, _ask: ask };
}
