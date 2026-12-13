// =============================================================================
// EPISTASSI — THE NOTEBOOK (v59)
// There is no objective panel any more. Nobody in this house hands out quests:
// Tobia finds out what comes next by asking people, and he writes down what they
// said, and in whose words. Some of them tell him the truth. Some of them send him
// somewhere they will be waiting. Who does which is decided by who they are (the
// profile in people.js) and by what Tobia has done to them (trust, grievance,
// fear in society.js), and it can be learnt: the ones who lie speak for Il Primo,
// hurry him, and do not look at him while they say it.
//
//   ask(npc)     Tobia speaks to someone: they may tell him (true or false)
//   tick(dt)     the house notices when he is lost: an overheard word, then a
//                second one, then his own deduction (never a dead end)
//   text(step)   what the notebook shows for the current step
//   assist       a setting: the old, explicit directions come back
// =============================================================================
import { SOCIAL } from './people.js';

const CIRCLE = { dario: 'f', walter: 'f', marta: 'f', franco: 'f', ines: 'c', anna: 'c', livia: 'c', sergio: 'd', pino: 'd', gabri: 'd', ottavio: 'o', primo: 'p', remo: 'x', widow: 'x' };
const NAME = { ines: 'Ines', ottavio: 'Ottavio', anna: 'Anna', dario: 'Dario', sergio: 'Sergio', marta: 'Marta', pino: 'Pino', gabri: 'Gabri', walter: 'Walter', livia: 'Livia', franco: 'Franco', primo: 'Il Primo', remo: 'Don Remo', widow: 'The Widow' };
const nm = (k) => NAME[k] || k;

// What people say about each step. c = carers, f = faithful, d = doubters, p = Il Primo (never lies,
// never answers straight), x = the outsiders (the priest, the widow). n is what Tobia writes down:
// short, in his own hand, with the name of whoever said it in front.
const LEADS = {
  'house': { soon: 4, p: 'Come up to the house. Somebody has to open the door for you, and tonight it is me.', n: 'a man under the porch lamp, waiting for me' },
  'talk-list': { soon: 10, p: 'Ines is at the table. Let her look at you before you look at anything.', c: 'I am at the table. Come and sit with me before they start on you.', f: 'Ines first. She decides who eats.', d: 'Talk to Ines. She is the only one here who will tell you to go home.', n: 'speak to Ines first — the table' },
  'clue-list': { p: 'There is a list on the table of who sits where. Nobody has crossed you out yet.', c: 'The seating list is on the table. Take it. Better you have it than Dario.', f: 'Read the list on the table. Find where you sit.', d: 'There’s a list on the table. Your name’s on it already. Nobody asked you.', n: 'a seating list on the table, with my name' },
  'talk-fork': { p: 'Ottavio listens with his hands. Let him listen to you.', c: 'Go and stand by Ottavio at the harpsichord. Let him feel you there.', f: 'Ottavio. At the harpsichord. He keeps the record.', d: 'The deaf one at the harpsichord. He knows more than all of us.', o: 'harpsichord. me. come.', n: 'Ottavio, at the harpsichord' },
  'clue-fork': { p: 'Ottavio tunes the house with a fork. He will not miss it for an hour.', c: 'His tuning fork, on the side table. He would want you to hold it.', d: 'There’s a tuning fork on the side table. Ask yourself what a deaf man tunes.', o: 'the fork. side table. hold it to your teeth.', n: 'a tuning fork on the side table, by the harpsichord' },
  'clue-beam': { p: 'There is a beam on the floor. Somebody has carved it. Read it lying down.', f: 'Marta’s beam is on the floor by the table. Every name is on it.', c: 'Don’t step on the beam on the floor. Read it. Then don’t tell her you did.', d: 'The carved beam by the table. Count the names. Then count us.', n: 'the carved beam on the floor by the table' },
  'clue-clipping': { p: 'The post still comes to this road. Old post, mostly.', c: 'There’s a newspaper in the mailbox by the road. Somebody keeps putting it back.', d: 'Look in the mailbox by the road. The one paper nobody throws away.', n: 'the mailbox by the road — an old newspaper' },
  'talk-mass': { p: 'Don Remo is still in his church. He has not been told yet that it is empty.', c: 'Go to the church. Talk to Don Remo. He is kind, still.', f: 'The priest. Ask him why he still wears it.', d: 'The priest in the church. He’ll talk. They always talk.', n: 'Don Remo, in the church' },
  'clue-mass': { p: 'Read what the priest writes down. Not what he says.', x: 'The register is on the lectern. Read it, if you must.', c: 'Don Remo keeps the Mass register on the lectern.', d: 'The book on the lectern. Who came, who didn’t.', n: 'the Mass register on the lectern' },
  'talk-photo': { p: 'There is a woman in the empty house who stayed. Ask her what she kept.', c: 'The widow in the empty house. Bring her something. She won’t eat it.', d: 'The widow in the ruined house. She’s the only one who’s not one of us.', n: 'the widow, in the empty house' },
  'clue-photo': { p: 'She burned a photograph and kept it.', x: 'The photograph is on the table. What is left of it.', c: 'She has a burned photograph on the table.', n: 'a burned photograph on the widow’s table' },
  'talk-voicemail': { p: 'There is a woman in the empty house who stayed. Ask her what she kept.', c: 'The widow in the empty house.', n: 'the widow, in the empty house' },
  'clue-voicemail': { p: 'There is a machine in that house that still answers.', x: 'Play the machine. I can’t any more.', d: 'The answering machine in the widow’s house. Press play.', n: 'the answering machine in the widow’s house' },
  'candles': { p: 'The altar has three candles. Light them in any order. It will not matter, and it will.', x: 'Three candles on the altar. Light them, all three.', c: 'Don Remo says the altar has to be lit. All three.', f: 'The three candles on the altar. Every one.', n: 'three candles on the altar, all of them' },
  'clue-butcher-ledger': { p: 'Franco keeps a ledger in the slaughterhouse. Everybody is in it, by weight.', f: 'The ledger at the slaughterhouse. North-west wall. It’s all in there.', c: 'Franco has a book at the slaughterhouse. Don’t let him see you read it.', d: 'East along the boardwalk, the slaughterhouse. There’s a ledger.', n: 'a ledger at the slaughterhouse, east along the boardwalk' },
  'darkroom': { p: 'Under the cellar there is a room nobody goes into. The door is open now.', c: 'The side door in the cellar is open. Don’t go down without a light.', f: 'The room under the cellar. Aurelio’s things.', d: 'Through the kitchen hatch, the cellar, the side door. Take a torch.', o: 'cellar. side door. dark. six papers.', n: 'the room under the cellar — the side door' },
  'church-collapse': { soon: 30, p: 'Go and look at the church from the road. Look at it for a long time.', c: 'Don’t go near the church tonight. Look at it from the road if you must.', d: 'Stand on the road and watch the church. Something’s going to give.', n: 'watch the church from the road' },
  'forest': { soon: 5, p: 'I have the car. Come out with me.', n: 'Il Primo, with the car, at the slaughterhouse' },
  'tea': { soon: 20, p: 'I will be beside the hooks. Ask me about the sound I would not hear.', c: 'He wants you at the slaughterhouse, by the hooks. I’ll bring tea.', n: 'Il Primo, by the hooks — ask him about the sound' },
  'carcasses': { soon: 10, p: 'The bodies are hanging. Somebody has to decide. It might as well be the one who isn’t one of them.', n: 'decide about the hanging bodies' },
  'house-game': { soon: 30, p: 'Sit at the table tonight. Wait for the recorder.', f: 'Sit at the table. When the tape starts, you’ll know.', c: 'They want you at the table tonight. Don’t drink everything they pour.', d: 'There’s a game at the table tonight. With a knife. Don’t play.', n: 'sit at the table and wait for the recorder' },
  'house-canal': { p: 'Aurelio liked the water behind the house. Under the big tree.', c: '(Not looking at you.) Don’t go behind the house, to the ditch under the big poplar. Not in the dark.', f: 'Aurelio left something in the scolo. Behind the house, south-west. By the white stake.', d: 'Behind the house, across the field: the ditch under the big poplar. Look in the water.', o: 'ditch. poplar. behind house. look down.', n: 'the ditch behind the house, under the big poplar — look into the water' },
  'house-hospital': { soon: 15, p: 'Somebody is not well. You have a car.', c: 'Go back to the house. Somebody is on the floor. Please.', f: 'Somebody is sick at the table. You drive. Take them.', d: 'One of them’s collapsed. Get them to the hospital before Il Primo says not to.', n: 'somebody is sick at the house — the car, the hospital' },
  'house-plugs': { soon: 25, p: 'Come back to the table. Listen to the room.', c: 'Come and sit. Just listen. Nobody will say anything.', f: 'Back to the table. Listen.', d: 'They want you at the table. Listening. Don’t put anything in your ears.', n: 'back to the table — listen to the room' },
  'listen': { p: 'The platter is in the cellar. It has been waiting for you.', c: 'The record is in the cellar. You don’t have to.', f: 'The White. The cellar. Now you can.', d: 'The black record in the cellar. Go on, then.', o: 'the record. cellar. put your hand on it.', n: 'the black platter in the cellar' }
};
// Tobia's own words when nobody has told him anything about what comes next.
const VAGUE = [
  'Nobody has told me what happens next. Someone here knows. Ask — alone, if they will only talk alone.',
  'They are waiting for me to do something, and nobody will say what. Ask one of them.',
  'I don’t know where to go. Somebody in this house does.'
];
// The false directions. Whoever gives one is waiting there, or sends someone.
const LIES = [
  { zone: 'cellar', say: ['Il Primo wants you in the cellar. Now — before the others come back.', 'Go down to the cellar. He said you. Alone. Go on.'], n: 'Il Primo wants me in the cellar, alone, now' },
  { zone: 'abattoir', say: ['Il Primo is waiting for you at the slaughterhouse. He said to come alone. Hurry.', 'The slaughterhouse. He’s there. He asked for you by name.'], n: 'Il Primo is waiting at the slaughterhouse, alone' },
  { zone: 'church', say: ['Don Remo asked for you. In the church. Go now, he won’t wait.', 'The church. Somebody left something for you on the altar. Go before Dario finds it.'], n: 'somebody is waiting for me in the church, now' },
  { zone: 'ruin', say: ['There’s something for you in the empty house. Under the stairs. Go before dark.', 'The empty house. He wants you there. Don’t tell Ines.'], n: 'something for me in the empty house, before dark' }
];
// how each of them says it: a stage direction. The liars' tells are learnable: they speak for Il Primo,
// they hurry you, and they look anywhere but at you.
const TELL = {
  lie: { dario: '(He answers before you have finished asking. His eyes are on the door.)', walter: '(He looks past your shoulder the whole time.)', franco: '(He keeps cutting. He doesn’t look up. Too quickly:)', gabri: '(He smiles at the wrong moment, and looks at the fridge.)', marta: '(She says it to the beam, not to you.)' },
  true: { ines: '(Quietly, watching the door.)', anna: '(Without stopping the ladle.)', livia: '(A napkin, pushed across to you:)', sergio: '(He lights a cigarette first. Then, low:)', pino: '(From under the bonnet:)', gabri: '(He looks straight at you, for once.)', ottavio: '(He writes on the back of a bill:)', dario: '(He finishes his prayer first. Then, looking at you:)', walter: '(He thinks about it. Then, exactly:)', franco: '(He wipes the board with the flat of his hand. Then:)', marta: '(She stops carving.)', anna_: '' }
};
const pick = (a, s) => a[Math.abs(Math.floor(s)) % a.length];

export function createNotebook(G) {
  const NB = {
    notes: [],          // { step, from, text, lie, at, lieZone }
    told: new Set(),    // step:person — who has already said something about this step
    liars: new Set(),   // found out
    trap: null,         // { k, zone, at, stepId, sprung }
    stepId: null, stepSince: 0, lastNoteAt: -1e9, overheard: 0, deduced: false, seq: 0
  };
  const now = () => G.elapsed();
  const soc = () => G.society?.();
  const rel = (k) => soc()?.S?.rel?.[k];
  const standing = (k) => { const r = rel(k); return r ? r.trust - r.grievance - r.fear * .5 : 0; };
  const alive = (k) => soc()?.ext?.alive?.(k) ?? true;

  // Is k lying to Tobia today? Only the ones capable of hurting him lie, and only when they have a reason.
  function lying(k) {
    if (k === 'primo' || CIRCLE[k] === 'x' || CIRCLE[k] === 'o') return false;
    const P = SOCIAL[k], r = rel(k); if (!P || !r) return false;
    if (G.assist?.()) return false;
    if (P.believer && r.grievance > 1.2) return true;
    return P.violence >= .6 && standing(k) < -.3;
  }
  // Would k rather not say it in front of the others? (the carers, and anyone who trusts him but fears the house)
  function shy(k) { return CIRCLE[k] === 'c' || (CIRCLE[k] === 'd' && (rel(k)?.fear || 0) > .6); }

  function voiceFor(k, L) {
    const c = CIRCLE[k];
    if (c === 'p') return L.p || null;
    if (c === 'x') return L.x || L.c || null;
    if (c === 'o') return L.o || null;
    return L[c] || L.c || L.d || L.f || null;
  }
  function format(k, line) {
    if (k === 'livia') return line.toLowerCase().replace(/[“”]/g, '');
    return line;
  }
  function addNote(step, from, text, lie, lieZone) {
    const e = { step, from, text, lie: !!lie, lieZone: lieZone || null, at: now(), i: ++NB.seq };
    NB.notes.push(e); NB.lastNoteAt = now(); if (NB.notes.length > 60) NB.notes.shift();
    G.onNote?.(e);
    return e;
  }

  // ---- Tobia asks someone --------------------------------------------------------------------------
  // Returns true when this person had something to say about what comes next (shown, written down).
  function ask(npc, key, step, others) {
    if (!step || !key) return false;
    const L = LEADS[step.id]; if (!L) return false;
    const tag = step.id + ':' + key; if (NB.told.has(tag)) return false;
    const k = key;
    // a lie: only about the real step, and only once per person per step
    if (lying(k) && alive(k) && !NB.trap) {
      const choices = LIES.filter(l => l.zone !== step.zone && l.zone !== G.zone());
      const lie = pick(choices, NB.seq + k.length * 3);
      if (lie) {
        NB.told.add(tag);
        const line = pick(lie.say, NB.seq + k.length);
        G.leadDialogue(npc, (TELL.lie[k] ? TELL.lie[k] + ' ' : '') + line);
        addNote(step.id, k, lie.n, true, lie.zone);
        NB.trap = { k, zone: lie.zone, at: now(), stepId: step.id, sprung: false };
        return true;
      }
    }
    const line = voiceFor(k, L); if (!line) return false;
    // the carers will not say it in front of the others
    if (others > 0 && shy(k) && k !== 'primo') {
      if (NB.told.has(tag + ':shy')) return false;
      NB.told.add(tag + ':shy');
      G.leadDialogue(npc, k === 'livia' ? '(She looks at the others, and folds the napkin away before you can read it.)' : k === 'ottavio' ? '(He looks at the others, and puts the pencil back in his pocket.)' : '(A glance at the others.) Not here. Later — when it’s only us.');
      addNote(step.id, k, 'wouldn’t say, not in front of the others. Get ' + (['ines', 'anna', 'livia', 'marta'].includes(k) ? 'her' : 'him') + ' alone', false);
      return true;
    }
    NB.told.add(tag);
    const pre = TELL.true[k] && CIRCLE[k] !== 'p' ? TELL.true[k] + ' ' : '';
    G.leadDialogue(npc, pre + format(k, line));
    addNote(step.id, k, L.n, false);
    // a private word costs something: the others notice who he goes off with
    if (others === 0 && k !== 'primo' && CIRCLE[k] !== 'x') G.privateCost?.(k);
    return true;
  }

  // ---- The house notices that he is lost -----------------------------------------------------------
  function tick(dt, step, people) {
    if (!step) return;
    if (step.id !== NB.stepId) { NB.stepId = step.id; NB.stepSince = now(); NB.overheard = 0; NB.deduced = false; }
    const since = now() - NB.stepSince, mine = NB.notes.filter(n => n.step === step.id && !n.lie);
    const L = LEADS[step.id];
    if (!L || !G.canOverhear?.()) return;
    // nothing true heard about it for a while: an overheard word, from an honest one if there is one
    const wait = mine.length ? 240 : (L.soon ?? 75);
    if (NB.overheard < 2 && since > wait + NB.overheard * 150 && now() - NB.lastNoteAt > 60) {
      const honest = (people || []).filter(k => !lying(k) && voiceFor(k, L)).sort((a, b) => standing(b) - standing(a));
      const k = honest[0] || (L.p ? 'primo' : null);
      NB.overheard++;
      if (k) {
        const line = format(k, voiceFor(k, L));
        G.overhear(k, line);
        addNote(step.id, k, L.n + (NB.overheard > 1 ? ' (heard again)' : ''), false);
        NB.told.add(step.id + ':' + k);
      }
      return;
    }
    // still lost: he works it out himself. The notebook says it plainly, in his hand.
    if (!NB.deduced && since > 420) { NB.deduced = true; addNote(step.id, 'tobia', plain(step.text), false); }
  }
  // the old explicit direction, in Tobia's hand: no shouting, no keys
  function plain(t) {
    return String(t || '').replace(/\s*\((?:[A-Z]|E|F|Q|SHIFT)\)/g, '').replace(/\s*—\s*/g, ' — ').toLowerCase().replace(/(^|[.!?]\s+)([a-z])/g, (m, a, b) => a + b.toUpperCase())
      .replace(/\b(ines|ottavio|dario|walter|franco|marta|anna|livia|sergio|pino|gabri|tobia|aurelio|il primo|don remo|the widow|the white|il bianco)\b/gi, (w) => w.split(' ').map(x => x[0].toUpperCase() + x.slice(1)).join(' '));
  }

  // ---- The trap --------------------------------------------------------------------------------------
  function trapTick(dt) {
    const T = NB.trap; if (!T || T.sprung) return;
    if (now() - T.at > 360 || !alive(T.k)) { NB.trap = null; return; }
    if (G.zone() !== T.zone) { T.inT = 0; T.entry = null; return; }
    if (!T.entry) T.entry = G.pos?.();
    T.inT = (T.inT || 0) + dt;
    const p = G.pos?.(), far = p && T.entry ? Math.hypot(p.x - T.entry.x, p.z - T.entry.z) : 9;
    if (T.inT < 5 || far < 4) return;   // he waits at the door Tobia came in by, once Tobia is inside
    T.sprung = true;
    NB.liars.add(T.k);
    const ok = G.springTrap?.(T.k, T.zone, T.entry);
    addNote(T.stepId, 'tobia', `${nm(T.k)} lied. Nobody was waiting here${ok ? ' — except ' + nm(T.k) : ''}.`, false);
    G.journal?.({ id: 'lie-' + T.k, title: nm(T.k) + ' lied', description: `${nm(T.k)} sent me to the ${({ cellar: 'cellar', abattoir: 'slaughterhouse', church: 'church', ruin: 'empty house' })[T.zone]} and said Il Primo wanted me there. Nobody wanted me there.${ok ? ' Only ' + nm(T.k) + ', who had got there first.' : ''} I should have looked at where ${['marta'].includes(T.k) ? 'her' : 'his'} eyes were.`, kind: 'what happened', zone: T.zone });
    later(30, () => { if (NB.trap === T) NB.trap = null; });
  }
  const later = (s, fn) => setTimeout(fn, s * 1000);

  // ---- What the notebook shows -----------------------------------------------------------------------
  function text(step, ids) {
    if (!step) return null;
    if (G.assist?.()) return step.text;
    const live = new Set(ids || [step.id]);
    // the latest thing he was told that is still undone (including what a liar told him, until it is found out)
    const cand = NB.notes.filter(n => live.has(n.step) || (n.lie && NB.trap && !NB.trap.sprung && n.from === NB.trap.k)).sort((a, b) => b.i - a.i)[0];
    const out = NB.out ? '\n— ' + (NB.out.from === 'tobia' ? '' : nm(NB.out.from) + ' asked: ') + NB.out.t + '.' : '';
    if (!cand) return pick(VAGUE, Math.floor((NB.stepSince || 0) / 37)) + out;
    const who = cand.from === 'tobia' ? '' : nm(cand.from) + (NB.liars.has(cand.from) && !cand.lie ? ' (who lied to me before)' : '') + ': ';
    return who + cand.text.charAt(0).toUpperCase() + cand.text.slice(1) + (cand.from === 'tobia' ? '' : '.') + out;
  }

  // the errand he is on, if any (outings.js), shown under what comes next
  function outing(from, t) { NB.out = t ? { from, t } : null; if (t) addNote('outing', from, t, false); }
  function seed(step, from, t) { addNote(step, from, t, false); NB.told.add(step + ':' + from); }
  return { outing, seed, ask, tick: (dt, step, people) => { tick(dt, step, people); trapTick(dt); }, text, notes: () => NB.notes, NB, LEADS, lying, plain };
}
