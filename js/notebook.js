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
  'santella-road': { soon: 60, p: 'Light her lamp before you come up. She likes to see who it is.', n: 'the santella on the roadside — light her lamp first' },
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
  'clue-voicemail': { p: 'There is a machine in that house that still plays. The boy left it.', x: 'His silver thing is on the table. Take it. I can’t hear it any more.', c: 'Aurelio left his Discman with the widow. On her table.', d: 'The widow has Aurelio’s CD player. Pino has the disc. Ask him outside.', n: 'Aurelio’s CD player, on the widow’s table' },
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
  'service': { soon: 5, c: 'Is there a light on in the church? There shouldn’t be.', d: 'They have started without you.', n: 'the church. The windows are lit, and nobody said anything about a service' },
  'house-plugs': { soon: 25, p: 'Come back to the table. Listen to the room.', c: 'Come and sit. Just listen. Nobody will say anything.', f: 'Back to the table. Listen.', d: 'They want you at the table. Listening. Don’t put anything in your ears.', n: 'back to the table — listen to the room' },
  'listen': { p: 'The platter is in the cellar. It has been waiting for you.', c: 'The record is in the cellar. You don’t have to.', f: 'The White. The cellar. Now you can.', d: 'The black record in the cellar. Go on, then.', o: 'the record. cellar. put your hand on it.', n: 'the black platter in the cellar' }
};
// v70: what he writes against a thing once it is over (the page called Tonight)
const PAST = {
  'clue-clipping': 'the newspaper in the mailbox, 1977', 'santella-road': 'lit her lamp on the road', 'house': 'the man on the porch let me in',
  'talk-list': 'sat with Ines', 'clue-list': 'the seating list. My name was on it already', 'talk-fork': 'stood by Ottavio', 'clue-fork': 'Ottavio’s tuning fork', 'clue-beam': 'read the beam on the floor. Counted the names',
  'house-game': 'the knife, the tape recorder, the table', 'empty-chair': 'he went out for a smoke. They all looked at his chair', 'porch': 'the watch, the step, the footprints. They stop',
  'talk-mass': 'Don Remo talked', 'clue-mass': 'the Mass register', 'candles': 'three candles. Something opened under the house', 'talk-photo': 'the Widow talked', 'talk-voicemail': 'the Widow talked',
  'clue-photo': 'the photograph she burned and kept', 'clue-voicemail': 'Aurelio’s CD player', 'darkroom': 'his archive, all six', 'house-canal': 'looked into the ditch', 'house-hospital': 'drove to the hospital and back',
  'clue-butcher-ledger': 'his ledger. No animals in it. Everybody, by the second', 'service': 'went in. The windows were lit', 'house-plugs': 'listened to the room', 'listen': 'the white'
};
const ACTS = [
  { upTo: 2, t: 'The fourteenth place', over: 'They sat me down. The chair was already warm.' },
  { upTo: 7, t: 'He went out for a smoke', over: 'I looked for him everywhere he had been. He had been everywhere.' },
  { upTo: 99, t: 'What is left', over: '' }
];
const FOUND = { clipping: 'the newspaper, 1977', list: 'the seating list', fork: 'the tuning fork', beam: 'the carved beam', mass: 'the Mass register', photo: 'the burned photograph', voicemail: 'Aurelio’s CD player', 'butcher-ledger': 'the butcher’s ledger' };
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
const her = (k) => ['ines', 'anna', 'livia', 'marta', 'widow'].includes(k);

// ---- v60: the notebook is a notebook ----------------------------------------------------------------
// Where each step happens, for the map he draws at the back. The map is not a map: it is who sent him where.
const PLACE = { house: 'house', 'talk-list': 'table', 'clue-list': 'table', 'talk-fork': 'table', 'clue-fork': 'table', 'clue-beam': 'table', 'clue-clipping': 'mailbox', 'talk-mass': 'church', 'clue-mass': 'church', candles: 'church', 'church-collapse': 'church', 'talk-photo': 'ruin', 'clue-photo': 'ruin', 'talk-voicemail': 'ruin', 'clue-voicemail': 'ruin', cd: 'ruin', 'clue-butcher-ledger': 'abattoir', forest: 'abattoir', tea: 'abattoir', carcasses: 'abattoir', darkroom: 'darkroom', 'house-game': 'table', 'house-canal': 'ditch', 'house-hospital': 'hospital', 'house-plugs': 'table', service: 'church', listen: 'cellar' };
const OUT_PLACE = { diesel: 'shed', lamp: 'graves', phone: 'poplars', thermos: 'church' };
const ZONE_PLACE = { home: 'house', church: 'church', abattoir: 'abattoir', ruin: 'ruin', cellar: 'cellar', darkroom: 'darkroom', road: 'road' };
// across the two back pages: x 0..200, y 0..100. Roughly where things are on the plain, as he remembers it.
export const SPOT = { house: [100, 44, 'the house'], table: [114, 55, 'the table'], cellar: [92, 63, 'cellar'], darkroom: [88, 80, 'the room underneath'], church: [50, 18, 'church'], mailbox: [136, 34, 'mailbox'], road: [126, 24, 'the road'], abattoir: [164, 48, 'slaughterhouse'], ruin: [36, 66, 'the empty house'], ditch: [62, 88, 'the ditch'], hospital: [178, 12, 'hospital'], shed: [154, 78, 'the shed'], graves: [26, 34, 'graves'], poplars: [150, 20, 'poplars'] };

// What he noticed while a liar said it. He writes it in the margin without knowing what it means.
const SAW = { dario: 'He answered before I finished asking. He was looking at the door.', walter: 'He looked past my shoulder the whole time.', franco: 'He didn’t look up from the knife. Too fast.', gabri: 'He smiled at the wrong moment.', marta: 'She said it to the beam, not to me.', any: 'Too quick. As if it was ready before I asked.' };
// and what he noticed about the ones who did not lie (so that a margin note is not, by itself, an accusation)
const SAW_TRUE = { ines: 'She kept her voice under the radio.', anna: 'She didn’t stop stirring.', livia: 'She wrote it. She wouldn’t say it.', sergio: 'He lit a cigarette first. Steady hands.', pino: 'He said it to the engine, not to me.', gabri: 'He looked at me, for once.', ottavio: 'On the back of a bill, in pencil.', dario: 'He prayed first. Then he looked at me.', walter: 'He thought about it first. He was exact.', franco: 'He wiped the board first.', marta: 'She stopped carving to say it.', primo: 'He smiled. He always smiles.', remo: 'He said it like a reading.', widow: 'She didn’t ask who sent me.' };
const FEAR = [
  'I keep writing their names as if I will need them later.',
  'The fog doesn’t move. It waits at the windows.',
  'Everybody here knows where I am supposed to be, except me.',
  'My nose is dry. I keep checking.',
  'Thirteen chairs. I counted fourteen. I counted again: thirteen.',
  'Did I lock the car? I don’t remember the car.',
  'No signal. I keep looking anyway.',
  'There is a radio playing in a room that has no radio.',
  'They are kind to me. That is the worst of it.',
  'If I stop writing I will start believing them.',
  'I dreamt of this page before I wrote on it.'
];
const DOUBT = ['I believe it. I think I believe it.', 'Why tell me? What does it cost them?', 'Write it down. Don’t think about it yet.', 'Nobody here says anything only once.', 'Ask somebody else. Somebody who doesn’t like them.'];
const DONE = { 'talk-list': 'She looked at me as if she were measuring me for something.', 'talk-fork': 'He put his hand flat on my chest to hear me. I let him.', 'clue-beam': 'Names, carved. I looked for mine twice.', 'clue-clipping': '1977. The paper is newer than it should be.', 'clue-mass': 'Thirteen absent, every Sunday since.', candles: 'The third one was already warm.', 'clue-butcher-ledger': 'Weights. Not animals.', darkroom: 'I don’t want to write what was down there.', 'house-canal': 'I don’t want to write what was in the water.', 'house-hospital': 'Nobody said thank you. Nobody said anything at all.' };

// ---- v62: his readings. He does not only write down what they said: he writes down what he thinks they meant.
// When he is steady, that is mostly the same thing. When his nerves are gone, his nose is bleeding, or the night
// has worn on, he starts reading things into them, in the same confident hand. Some of those readings send him
// somewhere nobody sent him, and the house is not safe in the places nobody sent him.
const MISREAD = [
  { zone: 'cellar', t: (w) => `${w} said it, but ${w === 'Il Primo' ? 'his' : 'the'} eyes went to the hatch. The cellar. That is what it means. Tonight, before they think of it`, x: 'the cellar' },
  { zone: 'abattoir', t: (w) => `Everything ${w} says comes back to the hooks. It is the slaughterhouse. Go and look at the hooks`, x: 'the slaughterhouse' },
  { zone: 'church', t: (w) => `${w} looked at the church through the window while saying it. The church, then. Under the roof`, x: 'the church' },
  { zone: 'ruin', t: (w) => `What ${w} really meant: the empty house. The widow knows. Go back before dark`, x: 'the empty house' }
];
const HEDGE = ['(I’m sure. Almost sure.)', '(That is what it means. It has to.)', '(Don’t ask anybody. They’ll lie.)', '(I worked it out. Nobody told me.)'];
const DRIFT = ['The water. Everything anybody says here is about the water.', 'Thirteen and one. I keep writing the one.', 'He is still underneath. I know which room.', 'The tape stops and something comes in. It came in.'];

export function createNotebook(G) {
  const NB = {
    notes: [],          // { i, kind: lead|thought|margin|alien, step, from, text, lie, lieZone, struck, fix, mark, unread }
    told: new Set(), liars: new Set(), trap: null,
    stepId: null, stepSince: 0, lastNoteAt: -1e9, overheard: 0, deduced: false, seq: 0,
    drift: 0, misread: null, seenLive: new Set(), map: { nodes: {}, edges: [] }, stains: [], uncanny: new Set(), idleAt: 0, fears: 0, crossed: 0, contra: new Set(), out: null
  };
  const now = () => G.elapsed();
  const soc = () => G.society?.();
  const rel = (k) => soc()?.S?.rel?.[k];
  const standing = (k) => { const r = rel(k); return r ? r.trust - r.grievance - r.fear * .5 : 0; };
  const alive = (k) => soc()?.ext?.alive?.(k) ?? true;

  function lying(k) {
    if (k === 'primo' || CIRCLE[k] === 'x' || CIRCLE[k] === 'o') return false;
    const P = SOCIAL[k], r = rel(k); if (!P || !r) return false;
    if (G.assist?.()) return false;
    if (P.believer && r.grievance > 1.2) return true;
    return P.violence >= .6 && standing(k) < -.3;
  }
  function shy(k) { return CIRCLE[k] === 'c' || (CIRCLE[k] === 'd' && (rel(k)?.fear || 0) > .6); }
  function voiceFor(k, L) {
    const c = CIRCLE[k];
    if (c === 'p') return L.p || null;
    if (c === 'x') return L.x || L.c || null;
    if (c === 'o') return L.o || null;
    return L[c] || L.c || L.d || L.f || null;
  }
  function format(k, line) { return k === 'livia' ? line.toLowerCase().replace(/[“”]/g, '') : line; }

  // ---- writing --------------------------------------------------------------------------------------
  function entry(o) {
    const e = Object.assign({ i: ++NB.seq, at: now(), clock: G.clock?.() || '', hand: Math.max(0, Math.min(1, G.hand?.() ?? 0)), kind: 'lead', step: null, from: 'tobia', text: '', lie: false, lieZone: null, struck: null, fix: null, mark: null, unread: true, bled: (G.bleed?.() || 0) > .12 }, o);
    NB.notes.push(e); if (NB.notes.length > 400) NB.notes.shift();
    G.onNote?.(e);
    return e;
  }
  function addNote(step, from, text, lie, lieZone, place) {
    const e = entry({ kind: 'lead', step, from, text, lie: !!lie, lieZone: lieZone || null });
    NB.lastNoteAt = now();
    const where = lie ? lieZone : (place || PLACE[step]);
    if (where) { if (from === 'tobia') mapPlace(where); else mapLink(from, where, !!lie, e.i); }
    return e;
  }
  function thought(text, o = {}) { return entry(Object.assign({ kind: 'thought', text }, o)); }
  function margin(text, o = {}) { return entry(Object.assign({ kind: 'margin', text }, o)); }
  function alien(text) { return entry({ kind: 'alien', from: '?', text }); }
  // he goes back and changes a line: a line through it, and the correction written over the top
  function strike(e, how, fix) { if (!e || e.struck) return; e.struck = how; e.fix = fix || null; e.unreadFix = true; G.onNote?.({ kind: 'strike', e }); }
  function rewrite(e, text) { if (!e) return; e.was = e.text; e.text = text; e.unreadFix = true; G.onNote?.({ kind: 'rewrite', e }); }

  // ---- the map at the back ----------------------------------------------------------------------------
  function mapPlace(p, o = {}) {
    if (!SPOT[p]) return null; const N = NB.map.nodes;
    if (!N[p]) N[p] = { id: p, kind: 'place', label: SPOT[p][2], x: SPOT[p][0], y: SPOT[p][1], at: NB.seq, fresh: true };
    Object.assign(N[p], o); return N[p];
  }
  function mapPerson(k) {
    const N = NB.map.nodes; if (N[k]) return N[k];
    const home = SPOT[{ primo: 'house', remo: 'church', widow: 'ruin', franco: 'abattoir', pino: 'shed', ottavio: 'table' }[k] || 'table'];
    let h = 0; for (const c of k) h = (h * 31 + c.charCodeAt(0)) % 997;
    const a = h / 997 * Math.PI * 2, r = 16 + (h % 9);
    N[k] = { id: k, kind: 'person', label: nm(k), x: Math.max(14, Math.min(186, home[0] + Math.cos(a) * r * 1.6)), y: Math.max(8, Math.min(94, home[1] + Math.sin(a) * r)), at: NB.seq, fresh: true };
    return N[k];
  }
  function mapLink(k, p, lie, ref) {
    if (!mapPlace(p)) return; mapPerson(k);
    if (!NB.map.edges.some(x => x.a === k && x.b === p)) NB.map.edges.push({ a: k, b: p, lie: !!lie, ref, struck: false, fresh: true });
  }
  function mapAlien(id, label, to, x, y) {
    const N = NB.map.nodes; if (!N[id]) N[id] = { id, kind: 'alien', label, x, y, at: NB.seq, fresh: true };
    to.forEach(p => { mapPlace(p); NB.map.edges.push({ a: id, b: p, alien: true, fresh: true }); });
  }

  // ---- things in it he does not remember writing -----------------------------------------------------------
  const UNCANNY = [
    { id: 'since', when: () => NB.notes.filter(n => n.kind === 'lead').length >= 7, run: () => { const e = NB.notes.find(n => n.step === 'house'); if (e) rewrite(e, e.text + ', and he has been waiting since 1977'); later(14, () => thought('“Since 1977.” I didn’t write that. It is my handwriting.', { uncanny: true })); } },
    { id: 'poem', when: () => G.has?.('aurelio-poem'), run: () => { alien('sono ancora sotto'); mapAlien('aurelio', 'AURELIO', ['ditch', 'cellar'], 74, 74); later(20, () => thought('That isn’t my writing. It isn’t anybody’s writing, here.')); } },
    { id: 'thirteen', when: () => G.has?.('dark-report') || G.has?.('butcher-ledger') || G.has?.('beam'), run: () => { mapAlien('thirteen', '13', ['church', 'darkroom'], 66, 40); later(25, () => thought('I counted them on the beam, and in the ledger. I keep getting thirteen, and one.')); } },
    { id: 'me', when: () => NB.notes.length >= 26, run: () => { mapAlien('me', 'me', ['table', 'cellar'], 120, 66); later(10, () => thought('Somebody drew me on the map. At the table, in my chair. I would remember drawing myself.', { uncanny: true })); } },
    { id: 'white', when: () => G.has?.('aurelio-poem') && NB.notes.length >= 34, run: () => { mapAlien('white', 'THE WHITE', ['cellar', 'church', 'ditch'], 100, 92); alien('non ascoltare'); } }
  ];
  function uncannyTick() {
    for (const u of UNCANNY) if (!NB.uncanny.has(u.id) && u.when()) { NB.uncanny.add(u.id); u.run(); return; }
  }

  // ---- Tobia asks someone --------------------------------------------------------------------------
  function ask(npc, key, step, others) {
    if (!step || !key) return false;
    const L = LEADS[step.id]; if (!L) return false;
    const tag = step.id + ':' + key; if (NB.told.has(tag)) return false;
    const k = key;
    if (lying(k) && alive(k) && !NB.trap) {
      const choices = LIES.filter(l => l.zone !== step.zone && l.zone !== G.zone());
      const lie = pick(choices, NB.seq + k.length * 3);
      if (lie) {
        NB.told.add(tag);
        const line = pick(lie.say, NB.seq + k.length);
        G.leadDialogue(npc, (TELL.lie[k] ? TELL.lie[k] + ' ' : '') + line);
        const e = addNote(step.id, k, lie.n, true, lie.zone);
        margin(SAW[k] || SAW.any, { ref: e.i });
        NB.trap = { k, zone: lie.zone, at: now(), stepId: step.id, sprung: false, ref: e.i };
        return true;
      }
    }
    const line = voiceFor(k, L); if (!line) return false;
    if (others > 0 && shy(k) && k !== 'primo') {
      if (NB.told.has(tag + ':shy')) return false;
      NB.told.add(tag + ':shy');
      G.leadDialogue(npc, k === 'livia' ? '(She looks at the others, and folds the napkin away before you can read it.)' : k === 'ottavio' ? '(He looks at the others, and puts the pencil back in his pocket.)' : '(A glance at the others.) Not here. Later — when it’s only us.');
      addNote(step.id, k, 'wouldn’t say, not in front of the others. Get ' + (her(k) ? 'her' : 'him') + ' alone', false);
      return true;
    }
    NB.told.add(tag);
    const pre = TELL.true[k] && CIRCLE[k] !== 'p' ? TELL.true[k] + ' ' : '';
    G.leadDialogue(npc, pre + format(k, line));
    const e = addNote(step.id, k, L.n, false);
    // he writes what he saw about half the time, and what he is afraid of some of the rest
    if (!readInto(step, k, L, e)) { if (NB.seq % 2 === 0 && SAW_TRUE[k]) margin(SAW_TRUE[k], { ref: e.i }); else if (NB.seq % 5 === 1) thought(pick(DOUBT, NB.seq)); }
    // somebody told him something else about this, and has not been found out yet
    const T = NB.trap;
    if (T && !T.sprung && T.stepId === step.id && T.k !== k && !NB.contra.has(T.ref)) {
      NB.contra.add(T.ref);
      thought(`${nm(k)} says ${L.n.split(' — ')[0]}. ${nm(T.k)} said ${({ cellar: 'the cellar', abattoir: 'the slaughterhouse', church: 'the church', ruin: 'the empty house' })[T.zone]}. One of them is lying. Maybe both.`);
    }
    if (others === 0 && k !== 'primo' && CIRCLE[k] !== 'x') G.privateCost?.(k);
    return true;
  }

  // ---- what he reads into it ---------------------------------------------------------------------------------
  const rnd = () => { NB.rs = ((NB.rs || 7919) * 16807) % 2147483647; return NB.rs / 2147483647; };
  function readInto(step, k, L, lead) {
    if (G.assist?.()) return false;
    const h = G.hand?.() ?? 0; if (rnd() > .22 + h * .6) return false;
    const w = nm(k);
    if (h > .3 && rnd() < h * .9 && !NB.misread) {
      const opts = MISREAD.filter(m => m.zone !== step.zone && m.zone !== G.zone()); const m = opts[Math.floor(rnd() * opts.length)]; if (!m) return false;
      const e = entry({ kind: 'reading', step: step.id, from: 'tobia', text: m.t(w), misread: m.zone, ref: lead.i });
      if (h > .5) margin(HEDGE[Math.floor(rnd() * HEDGE.length)], { ref: e.i });
      NB.misread = { zone: m.zone, at: now(), stepId: step.id, ref: e.i, k, x: m.x }; mapPlace(m.zone);
      return true;
    }
    entry({ kind: 'reading', step: step.id, from: 'tobia', text: `So: ${L.n.split(' — ')[0]}. ${pick(['Go.', 'Don’t think about it, go.', 'That is all it means.', 'Simple. Too simple?'], NB.seq)}` });
    return true;
  }
  // he followed his own reading somewhere nobody sent him: the house is waiting there, one way or another
  function misreadTick(dt) {
    const T = NB.misread; if (!T || T.sprung) return;
    if (now() - T.at > 300) { NB.misread = null; return; }
    if (G.zone() !== T.zone) { T.inT = 0; T.entry = null; return; }
    if (!T.entry) T.entry = G.pos?.();
    T.inT = (T.inT || 0) + dt;
    const p = G.pos?.(), far = p && T.entry ? Math.hypot(p.x - T.entry.x, p.z - T.entry.z) : 9;
    if (T.inT < 7 || far < 4 || !G.canOverhear?.()) return;
    T.sprung = true;
    const what = G.hazard?.(T.zone, T.entry) || 'nothing';
    const e = NB.notes.find(n => n.i === T.ref);
    strike(e, 'lie', what === 'member' ? 'WRONG. Nobody said this. I said it, and somebody heard me think it.' : 'WRONG. Nobody meant this. I did.');
    later(4, () => thought(`${T.k === 'primo' ? 'He' : nm(T.k)} never said ${T.x}. I read it into ${T.k && her(T.k) ? 'her' : 'him'}. Check what I write. Check it the way I check them.`));
    later(40, () => { if (NB.misread === T) NB.misread = null; });
  }

  // ---- the house notices that he is lost; the notebook notices what is over -------------------------------
  function tick(dt, step, people) {
    if (!step) return;
    const zp = ZONE_PLACE[G.zone?.()]; if (zp) { const n = NB.map.nodes[zp]; if (n) n.visited = true; else if (zp !== 'road') mapPlace(zp, { visited: true }); }
    if (step.id !== NB.stepId) { NB.stepId = step.id; NB.stepSince = now(); NB.overheard = 0; NB.deduced = false; }
    // what is over gets a line through it, and sometimes a word about what it was like
    const live = new Set(step.ids || [step.id]); live.forEach(s => NB.seenLive.add(s));
    const over = new Set();
    for (const e of NB.notes) if (e.kind === 'lead' && !e.lie && !e.struck && e.step && e.step !== 'outing' && NB.seenLive.has(e.step) && !live.has(e.step)) { strike(e, 'done'); over.add(e.step); }
    over.forEach(s => { if (DONE[s]) thought(DONE[s]); });
    uncannyTick();
    // a long time with nothing written: what he is afraid of, in pencil
    if (now() - NB.lastNoteAt > 170 && now() - NB.idleAt > 170 && NB.fears < FEAR.length && G.canOverhear?.()) {
      NB.idleAt = now();
      if ((G.hand?.() ?? 0) > .5 && NB.drift < DRIFT.length && rnd() < .5) entry({ kind: 'reading', from: 'tobia', text: DRIFT[NB.drift++] }); else thought(FEAR[NB.fears++]);
    }
    const since = now() - NB.stepSince, mine = NB.notes.filter(n => n.kind === 'lead' && n.step === step.id && !n.lie);
    const L = LEADS[step.id];
    if (!L || !G.canOverhear?.()) return;
    const wait = mine.length ? 240 : (L.soon ?? 75);
    if (NB.overheard < 2 && since > wait + NB.overheard * 150 && now() - NB.lastNoteAt > 60) {
      const honest = (people || []).filter(k => !lying(k) && voiceFor(k, L)).sort((a, b) => standing(b) - standing(a));
      const k = honest[0] || (L.p ? 'primo' : null);
      NB.overheard++;
      if (k) {
        G.overhear(k, format(k, voiceFor(k, L)));
        addNote(step.id, k, L.n + (NB.overheard > 1 ? ' (heard it again, through the wall)' : ' (overheard)'), false);
        NB.told.add(step.id + ':' + k);
      }
      return;
    }
    if (!NB.deduced && since > 420) { NB.deduced = true; addNote(step.id, 'tobia', plain(step.text), false); thought('Nobody told me this. I worked it out. Or I remembered it.'); }
  }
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
    if (T.inT < 5 || far < 4) return;
    T.sprung = true;
    NB.liars.add(T.k);
    const ok = G.springTrap?.(T.k, T.zone, T.entry);
    const e = NB.notes.find(n => n.i === T.ref);
    strike(e, 'lie', `LIE. Nobody was waiting${ok ? ' — only ' + nm(T.k) : ''}.`);
    NB.map.edges.forEach(x => { if (x.ref === T.ref) { x.struck = true; x.fresh = true; } });
    const pn = NB.map.nodes[T.k]; if (pn) { pn.liar = true; pn.fresh = true; }
    // the others who told him the truth about this get underlined
    NB.notes.forEach(n => { if (n.kind === 'lead' && n.step === T.stepId && !n.lie && n.from !== 'tobia' && !n.mark) { n.mark = 'under'; n.unreadFix = true; } });
    thought(`${nm(T.k)} lied. ${pick(['I should have looked at where ' + (her(T.k) ? 'her' : 'his') + ' eyes were.', 'I wrote it down in the same ink as the true things. They look the same.', 'Go back. Check every line with ' + (her(T.k) ? 'her' : 'his') + ' name on it.'], T.k.length)}`);
    G.journal?.({ id: 'lie-' + T.k, title: nm(T.k) + ' lied', description: `${nm(T.k)} sent me to the ${({ cellar: 'cellar', abattoir: 'slaughterhouse', church: 'church', ruin: 'empty house' })[T.zone]} and said Il Primo wanted me there. Nobody wanted me there.${ok ? ' Only ' + nm(T.k) + ', who had got there first.' : ''}`, kind: 'what happened', zone: T.zone });
    later(30, () => { if (NB.trap === T) NB.trap = null; });
  }
  const later = (s, fn) => setTimeout(fn, s * 1000);

  // ---- What it says (Assist; tests; the latest live line) ----------------------------------------------
  function text(step, ids) {
    if (!step) return null;
    if (G.assist?.()) return step.text;
    const live = new Set(ids || [step.id]);
    const cand = NB.notes.filter(n => n.kind === 'lead' && !n.struck && (live.has(n.step) || (n.lie && NB.trap && !NB.trap.sprung && n.from === NB.trap.k))).sort((a, b) => b.i - a.i)[0];
    const out = NB.out ? '\n— ' + (NB.out.from === 'tobia' ? '' : nm(NB.out.from) + ' asked: ') + NB.out.t + '.' : '';
    if (!cand) return pick(VAGUE, Math.floor((NB.stepSince || 0) / 37)) + out;
    const who = cand.from === 'tobia' ? '' : nm(cand.from) + (NB.liars.has(cand.from) && !cand.lie ? ' (who lied to me before)' : '') + ': ';
    return who + cand.text.charAt(0).toUpperCase() + cand.text.slice(1) + (cand.from === 'tobia' ? '' : '.') + out;
  }
  const unread = () => NB.notes.filter(n => n.unread || n.unreadFix).length;
  function markRead() { NB.notes.forEach(n => { n.unread = false; n.unreadFix = false; }); Object.values(NB.map.nodes).forEach(n => { n.fresh = false; }); NB.map.edges.forEach(e => { e.fresh = false; }); }
  // the player's own marks: underline (believe it), a question mark, a line through it
  const MARKS = [null, 'under', 'q', 'x'];
  function cycleMark(i) {
    const e = NB.notes.find(n => n.i === i); if (!e || e.kind === 'alien') return null;
    e.mark = MARKS[(MARKS.indexOf(e.mark) + 1) % MARKS.length];
    if (e.mark === 'x' && NB.crossed++ === 0) later(25, () => thought('I crossed a line out. I don’t remember deciding to.'));
    return e.mark;
  }
  // the errand he is on (outings.js)
  function outing(from, t, id) {
    if (t) { NB.out = { from, t }; addNote('outing', from, t, false, null, OUT_PLACE[id]); }
    else { NB.out = null; NB.notes.forEach(e => { if (e.step === 'outing' && !e.struck) strike(e, 'done'); }); }
  }
  function seed(step, from, t) { addNote(step, from, t, false); NB.told.add(step + ':' + from); }
  return { outing, seed, ask, tick: (dt, step, people) => { tick(dt, step, people); trapTick(dt); misreadTick(dt); }, text, notes: () => NB.notes, NB, LEADS, PAST, ACTS, FOUND, lying, plain, unread, markRead, cycleMark, thought, margin, alien, nm, SPOT };
}
