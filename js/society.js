// =============================================================================
// EPISTASSI — THE ROOM (v21)
// Nobody hunts Tobia. But at any moment one of the people around him might
// decide that he has to disappear, and nobody will necessarily stop them.
//
//   01 RELATIONSHIPS  trust, grievance and fear, per person, never shown
//   02 GESTURES       objects that belong to someone; every touch has witnesses
//   03 TESTIMONY      questions as traps; silence, leaving and lying are answers
//   04 EPISTAXIS      tension becomes a nosebleed; tissues; the world turns to flesh
//   05 IL PRIMO       arranges who meets whom, never touches the knife
//
// Every consequence is recorded with its cause, so an ending can be read back
// afterwards: not random, only unpredictable.
// =============================================================================
import { SOCIAL, BIANCO } from './people.js';
import { createViolence } from './violence.js';
import { armAngles } from './expression.js';
import { hurricaneLantern, cassettePlayer } from './wardrobe.js';

const NAMES = { ines: 'Ines', ottavio: 'Ottavio', anna: 'Anna', dario: 'Dario', sergio: 'Sergio', marta: 'Marta', pino: 'Pino', gabri: 'Gabri', walter: 'Walter', livia: 'Livia', franco: 'Franco', primo: 'Il Primo', tobia: 'Tobia' };
const nm = (k) => NAMES[k] || k;
const UP = (k) => nm(k).toUpperCase();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---- What a gesture means, to whom ------------------------------------------------
// truth: what Tobia actually did. worse: what it becomes when a careless or hostile
// person retells it. fx: per-witness change { t: trust, g: grievance, f: fear }.
const ACTS = {
  'earplugs-look': { truth: 'picked up Il Primo’s earplugs and turned them over', worse: 'earplugs-take', fx: { dario: { g: 1.1 }, walter: { g: .6 }, gabri: { t: .4 }, sergio: { t: .3 }, ines: { f: .2 } }, base: { g: .2 } },
  'earplugs-take': { truth: 'put Il Primo’s earplugs in his pocket', fx: { dario: { g: 2.6 }, walter: { g: 1.6 }, gabri: { t: .8 }, sergio: { t: .5 }, marta: { g: .4 }, ines: { f: .6 }, anna: { g: .6 } }, base: { g: .6 } },
  'earplugs-move': { truth: 'moved Il Primo’s earplugs over to his own place', worse: 'earplugs-take', fx: { dario: { g: 1.8 }, walter: { g: 1 }, gabri: { t: .5 }, sergio: { t: .4 } }, base: { g: .4 } },
  'earplugs-return': { truth: 'gave Il Primo back his earplugs', fx: { dario: { g: -.7, t: .2 }, walter: { g: -.5 } }, base: { t: .15 } },
  'earplugs-putback': { truth: 'put the earplugs back where they had been', fx: { dario: { g: -.3 } }, base: {} },
  'chair-aurelio': { truth: 'sat down in Aurelio’s chair', fx: { dario: { g: 1.6 }, franco: { f: .8, g: .4 }, ines: { f: .5 }, anna: { g: .5 }, marta: { t: .3 }, sergio: { t: .2 }, walter: { g: .7 }, livia: { f: .4 } }, base: { g: .2 } },
  'bowl-eat': { truth: 'ate from the bowl Anna fills for her husband', fx: { anna: { g: 2.2 }, ines: { t: .5 }, franco: { t: .6 }, dario: { g: .5 }, sergio: { t: .3 } }, base: {} },
  'bowl-move': { truth: 'moved the husband’s bowl out of its place', worse: 'bowl-eat', fx: { anna: { g: 1.2 }, franco: { t: .3 }, ines: { g: .3 } }, base: {} },
  'photo-look': { truth: 'took Gabri’s photograph off the fridge and looked at it', worse: 'photo-take', fx: { gabri: { g: 1.4 }, ines: { g: .7 } }, base: { g: .1 } },
  'photo-take': { truth: 'took Gabri’s photograph', fx: { gabri: { g: 3.2 }, ines: { g: 1.6 }, walter: { g: .2 } }, base: { g: .4 } },
  'photo-tear': { truth: 'tore Gabri’s photograph in half', fx: { gabri: { g: 4.5 }, ines: { g: 2.2 }, franco: { g: .6 } }, base: { g: .9, f: .4 } },
  'photo-return': { truth: 'gave Gabri his photograph back', fx: { gabri: { g: -1.6, t: 1.2 }, ines: { g: -.8, t: .6 } }, base: {} },
  'photo-putback': { truth: 'put the photograph back on the fridge', fx: { gabri: { g: -.5 } }, base: {} },
  'keys-take': { truth: 'took Walter’s van keys out of the dresser', fx: { walter: { g: 3.4 }, dario: { g: 1.4 }, pino: { t: .9 }, sergio: { t: .3 } }, base: { g: .5, f: .3 } },
  'keys-putback': { truth: 'put Walter’s keys back in the dresser', fx: { walter: { g: -1 } }, base: {} },
  'keys-return': { truth: 'gave Walter his keys back', fx: { walter: { g: -1.6, t: .4 } }, base: {} },
  'knife-take': { truth: 'took the bread knife off the kitchen table', fx: { franco: { f: .8 }, ines: { f: .9 }, gabri: { f: .7, g: .5 }, dario: { f: .5, g: .6 }, walter: { g: .8 } }, base: { f: .7 } },
  'knife-move': { truth: 'put the bread knife up on the fridge, out of reach', fx: { ines: { t: .3 }, franco: { g: .3 } }, base: {} },
  'knife-putback': { truth: 'put the bread knife back on the kitchen table', fx: {}, base: { f: -.3 } },
  'blood-sleeve': { truth: 'wiped his bleeding nose on his sleeve', fx: { franco: { t: -.3 }, ines: { t: .1 }, gabri: { t: -.2 } }, base: {} },
  'refuse-gathering': { truth: 'did not come to the table when he was called', fx: {}, base: {} },
  'walked-off': { truth: 'walked away in the middle of being asked something', fx: {}, base: { g: .4 } },
  // v34 — the head from the grave under the willow. 'reads' is what the same deed becomes in the mouth of
  // each circle: the faithful, the carers, the doubters (Ottavio, who hears nothing, tells it as it was).
  'skull-carry': { truth: 'walked into the house carrying a head out of the grave', reads: { faithful: ['carried it in through the door like a loaf. Not afraid of it at all'], carers: ['brought a dead man’s head into the kitchen. Where we eat', 'had earth from the willow all over his hands, and that in them'], doubters: ['is digging up the dead now. For them'] }, fx: { dario: { t: .5 }, walter: { t: .2 }, marta: { t: .2 }, franco: { f: .6 }, ines: { f: .5 }, anna: { g: .4, f: .3 }, sergio: { t: -.3, f: .3 }, gabri: { f: .6 }, pino: { f: .3 }, livia: { f: .4 } }, base: { f: .2 } },
  'skull-give': { truth: 'gave Dario the head from the grave, and watched him kiss it', reads: { faithful: ['gave it to Dario without asking what it was for. He understands', 'brought Dario the head, and stood there, and didn’t look away once'], carers: ['put a dead man’s head into Dario’s hands and watched him kiss it', 'does whatever Dario asks. They all do, the first week'], doubters: ['is Dario’s now. He fetches for him', 'dug a man up and gave Dario his face to kiss'] }, fx: { dario: { t: 1.4 }, walter: { t: .6 }, marta: { t: .4 }, franco: { f: .5 }, ines: { f: .5, t: -.2 }, anna: { f: .4 }, livia: { f: .5 }, sergio: { t: -.8 }, pino: { t: -.5, f: .3 }, gabri: { f: .7 } }, base: {} },
  'skull-refuse': { truth: 'would not bring Dario what was under the willow', worse: 'skull-betray', reads: { faithful: ['said no to Dario. To his face. Thinks he’s above it', 'thinks the willow is his business and not ours'], carers: ['was too frightened to touch it. You could see it in his hands', 'said no. I think he was afraid'], doubters: ['told Dario no. About time somebody did'] }, fx: { dario: { g: 1.2 }, walter: { g: .5 }, marta: { g: .2 }, sergio: { t: .5 }, pino: { t: .3 }, ines: { t: .2 } }, base: {} },
  'skull-delay': { truth: 'said he would bring Dario the head, and never did', worse: 'skull-betray', reads: { faithful: ['promised Dario, and let him wait at the window all evening'], carers: ['said yes to Dario just to get away from him'], doubters: ['said yes and then didn’t. Clever'] }, fx: { dario: { g: 1.3 }, walter: { g: .5 } }, base: {} },
  'skull-betray': { truth: 'went back to the willow and covered the head over so Dario could not have it', reads: { faithful: ['went out in the dark and buried it again, so Dario couldn’t have it'], carers: ['buried it again. Somebody had to'], doubters: ['put the poor bastard back in the ground. Good'] }, fx: { dario: { g: 2 }, walter: { g: 1 }, franco: { g: .4 }, sergio: { t: .4 } }, base: { g: .3 } }
};
ACTS['private-overheard'] = { truth: 'went off to whisper in the larder', reads: { faithful: ['went off into the larder to whisper. Ask yourself who with'], carers: ['had a secret in the larder. Everybody has one'], doubters: ['was in the larder with somebody, plotting. Good luck to him'] }, fx: { dario: { g: .4 }, walter: { g: .3 }, sergio: { t: .2 } }, base: { g: .1 } };
ACTS['darkroom-found'] = { truth: 'was found in the room under the cellar, in the dark', reads: { faithful: ['was down in the room under the cellar, going through Aurelio’s things in the dark'], carers: ['got himself shut in the room under the cellar. In the dark. Poor thing'], doubters: ['found the room under the cellar. Of course he did. Somebody had to'] }, fx: { walter: { g: .6 }, dario: { g: .5, t: .2 }, marta: { g: .4 }, franco: { f: .4 }, ines: { f: .3 } }, base: { g: .2 } };
// v34: how the older deeds sound in each circle's mouth
Object.assign(ACTS['knife-take'], { reads: { faithful: ['took the bread knife and kept it. He wanted us to see him do it'], carers: ['took the knife. I think he is frightened of one of us'], doubters: ['took the bread knife. Can you blame him, in this house'] } });
Object.assign(ACTS['keys-take'], { reads: { faithful: ['went through Walter’s dresser and took the van keys. A thief, then'], carers: ['took the keys. He wants to go home, that’s all'], doubters: ['took the keys to the van. About time someone used them'] } });
Object.assign(ACTS['chair-aurelio'], { reads: { faithful: ['sat in Aurelio’s chair as if it had been kept for him'], carers: ['sat in the wrong chair. Nobody told him'], doubters: ['sat in the dead man’s chair and nothing happened. Nothing at all'] } });
Object.assign(ACTS['earplugs-look'], { reads: { faithful: ['had his hands on Il Primo’s earplugs'], carers: ['picked up the earplugs, the way a child picks things up'], doubters: ['looked at the famous earplugs. Two bits of foam'] } });
Object.assign(ACTS['walked-off'], { reads: { faithful: ['turned his back on us in the middle of a question'], carers: ['walked away. He was tired'], doubters: ['walked off when they started on him. Good'] } });
const VEGLIA_ACTS = {
  'veglia-speak': { truth: 'said at the veglia that he did what he did', reads: { faithful: ['stood up at the veglia and as good as told us he was proud of it'], carers: ['told the truth at the veglia. That was brave, or stupid'], doubters: ['said it to their faces at the veglia. Good for him'] }, fx: { dario: { g: .4 }, walter: { g: .3 }, sergio: { t: .4 }, pino: { t: .3 }, gabri: { t: .3 }, ines: { f: .1 } }, base: {} },
  'veglia-bread': { truth: 'broke the bread at the veglia', reads: { faithful: ['broke the bread at the veglia. He knew what it meant'], carers: ['broke the bread. I don’t think he knew what it meant'], doubters: ['broke their bread for them, like a good boy'] }, fx: { dario: { t: .5 }, walter: { t: .4 }, marta: { t: .3 }, franco: { t: .2 }, sergio: { t: -.3 }, pino: { t: -.2 } }, base: {} },
  'veglia-knife': { truth: 'picked up the knife at the veglia, and put it down again', reads: { faithful: ['reached for the knife at the veglia. We all saw where his hand went'], carers: ['picked the knife up and put it down. His hand was shaking'], doubters: ['picked up the knife. Just to show them he could'] }, fx: { dario: { f: .4, g: .4 }, walter: { g: .5 }, franco: { f: .5 }, ines: { f: .6 }, anna: { f: .5 }, gabri: { f: .5 }, sergio: { t: .2 } }, base: { f: .3 } },
  'veglia-silence': { truth: 'said nothing at the veglia', reads: { faithful: ['said nothing at the veglia. He accepted it'], carers: ['said nothing. He didn’t understand what was happening'], doubters: ['kept his mouth shut. Smart'] }, fx: {}, base: {} }
};
Object.assign(ACTS, VEGLIA_ACTS);
// v34: circles of influence, not factions. Who someone tends to stand near, and the way they hear things.
const FEM = new Set(['ines', 'anna', 'marta', 'livia']);
const CIRCLE = { dario: 'faithful', walter: 'faithful', marta: 'faithful', franco: 'faithful', ines: 'carers', anna: 'carers', livia: 'carers', sergio: 'doubters', pino: 'doubters', gabri: 'doubters', ottavio: null };
const VERB = { 'earplugs-take': 'took Il Primo’s earplugs. Pocketed them', 'photo-take': 'took the boy’s photograph', 'bowl-eat': 'ate out of the dead man’s bowl' };

export function createSociety(G) {
  const THREE = G.THREE, now = () => G.elapsed();
  const S = {
    rel: {}, between: {}, episodes: [], rumours: [], heardTold: [], testimony: [], confid: {}, conflicts: [], truths: [],
    belong: {}, carried: new Set(), seats: [], seated: null, placeDenied: false,
    tension: 0, gestures: 0, answers: 0, refused: 0,
    bleed: { on: false, level: 0, distort: 0, t: 0, dur: 0, cd: 38, tissues: 4, stain: 0, wipe: 0, wipeDur: 0, wipeKind: null, seen: new Set(), drip: 0, breath: 0, hand: 0, told: false, offerCd: 0 },
    gather: { cd: 75, n: 0, active: null, primed: false },
    kitchen: { cd: 160, scene: null, protectorUsed: false },
    ui: null, allLookUntil: 0, doorAt: 0, doorWarned: 0, talkStop: 0, primoNotes: [], promised: null, ending: null, built: false, flagsSeen: new Set(), lastRumourAt: -999
  };
  const keys = Object.keys(SOCIAL);
  keys.forEach(k => { S.rel[k] = { trust: (SOCIAL[k].care - .45) * 1.2, grievance: 0, fear: 0, marked: false, causes: [], silent: false }; });
  S.rel.primo = { trust: 0, grievance: 0, fear: 0, causes: [] };
  S.bleed.tissues = [5, 5, 4, 3][G.difficulty()] ?? 4;

  // ---- people, positions, witnesses -------------------------------------------------
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  function present() { return G.zone() === 'home' ? G.people() : []; }
  function who(key) { return G.people().find(p => p.key === key) || null; }
  function posOf(p) { return p.npc.object.getWorldPosition(new THREE.Vector3()); }
  function standing(k) { const r = S.rel[k]; return r ? r.trust - r.grievance - r.fear * .5 : 0; }
  function playerPos() { return G.playerAnchor.position; }
  function dist2(p) { const a = posOf(p), b = playerPos(); return Math.hypot(a.x - b.x, a.z - b.z); }
  // Someone sees a gesture if it happens in front of them and not too far; anyone very close
  // senses it whatever way they face. Speech is heard closer, and never by Ottavio.
  function witnesses(at, { speech = false, range = 7.5 } = {}) {
    const out = [];
    for (const p of present()) {
      const o = p.npc.object, a = o.getWorldPosition(tmp), dx = at.x - a.x, dz = at.z - a.z, d = Math.hypot(dx, dz);
      if (speech) { if (d < 4.8 && !SOCIAL[p.key]?.deaf) out.push(p.key); continue; }
      if (d > range) continue;
      const yaw = o.rotation.y, fx = Math.sin(yaw), fz = Math.cos(yaw), dot = (fx * dx + fz * dz) / (d || 1);
      if (d < 2.2 || dot > -.25) out.push(p.key);
    }
    return out;
  }
  function playerLooksAt(p) { G.camera.getWorldDirection(tmp2); const a = posOf(p), b = playerPos(), dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz) || 1; return (tmp2.x * dx + tmp2.z * dz) / (Math.hypot(tmp2.x, tmp2.z) * d) > .93; }

  // ---- 01 relationships ------------------------------------------------------------
  function affect(k, fx, cause, scale = 1) {
    const r = S.rel[k]; if (!r || !fx) return;
    if (fx.t) r.trust = clamp(r.trust + fx.t * scale, -4, 4);
    if (fx.g) r.grievance = clamp(r.grievance + fx.g * scale, 0, 8);
    if (fx.f) r.fear = clamp(r.fear + fx.f * scale, 0, 4);
    if (cause && ((fx.g || 0) * scale > .25 || (fx.f || 0) * scale > .4)) r.causes.push({ text: cause, w: (fx.g || 0) * scale + (fx.f || 0) * scale * .6, at: now() });
    // v35: the player sees it move
    if (cause && k !== 'primo') { const g = (fx.g || 0) * scale, t = (fx.t || 0) * scale, f = (fx.f || 0) * scale, tone = g >= .35 ? 'cold' : f >= .35 ? 'fear' : t >= .35 ? 'warm' : t <= -.35 ? 'cold' : null; if (tone) (S.markQ = S.markQ || []).push({ k, tone, why: cause.replace(/^[A-Z][a-z]+ saw you as you /, 'Seen: you ') }); }
  }
  function fxFor(k, act) { const A = ACTS[act]; if (!A) return null; if (A.fx[k]) return A.fx[k]; const b = A.base || {}, L = SOCIAL[k]?.loyalty ?? .5; return { t: b.t, g: b.g ? b.g * (.5 + L) : 0, f: b.f }; }

  // A gesture: who saw it, what each of them made of it, and who they will tell.
  function gesture(act, { extra = '', seenBy = null, speech = false } = {}) {
    const A = ACTS[act]; if (!A) return [];
    S.gestures++;
    const seen = seenBy || witnesses(playerPos(), { speech });
    const ep = { id: S.episodes.length, act, truth: A.truth + extra, t: now(), witnesses: seen.slice() };
    S.episodes.push(ep);
    if (act === 'bowl-eat' && has('anna-asked')) { set('anna-kept'); affect('anna', { t: 2.4, g: -2 }); note('anna', 'You ate from Anna’s husband’s bowl because she asked you to.'); }
    for (const k of seen) {
      if (k === 'primo') { S.primoNotes.push(act); continue; }
      if (act === 'bowl-eat' && k === 'anna' && has('anna-asked')) continue;
      affect(k, fxFor(k, act), `${nm(k)} saw you as you ${A.truth}${extra}.`);
      // they will tell someone: later, and maybe not the same story
      const c = SOCIAL[k]?.confidant; if (c && !SOCIAL[k].mute) S.rumours.push({ at: now() + 40 + Math.random() * 80, teller: k, listener: c, ep, act });
      else if (c && SOCIAL[k].mute) S.rumours.push({ at: now() + 120 + Math.random() * 90, teller: k, listener: c, ep, act, napkin: true });
    }
    if (seen.length) tense(.05 + seen.length * .02);
    if (['earplugs-take', 'earplugs-move', 'chair-aurelio'].includes(act) && seen.includes('dario') && (S.rel.dario.marked || S.rel.dario.grievance > 2.2)) click('dario', act === 'chair-aurelio' ? 'You sat in Aurelio’s chair, bleeding. Dario saw the marked one take the place of the first one to be full, and decided it was a sign that it must be finished.' : 'You put your hands on Il Primo’s earplugs. To Dario it was a desecration by the one already chosen.');
    if (['photo-take', 'photo-tear'].includes(act) && seen.includes('gabri')) click('gabri', act === 'photo-tear' ? 'He watched you tear the only face that ever looked at him.' : 'He watched you put his mother in your pocket.');
    if (act === 'bowl-eat' && seen.includes('anna') && !has('anna-asked')) click('anna', 'You ate a dead man’s supper in front of his widow, without being asked. For four winters nobody had touched it.');
    if (act === 'keys-take' && seen.includes('walter')) click('walter', 'You took his keys while he was looking at you. A task with a variable in it cannot be finished.');
    return seen;
  }
  function tellRumour(r) {
    if (R.kissing || R.veglia) { r.at = now() + 30; return; }   // v34: nobody gossips through a silence
    const T = who(r.teller), L = who(r.listener);
    if (!T || !L) { if (Math.random() < .5) r.at = now() + 60; else r.dead = true; return; }
    const tr = S.rel[r.teller], A = ACTS[r.act];
    const worse = A.worse && (Math.random() < SOCIAL[r.teller].distorts || tr.grievance > 2);
    const told = worse ? A.worse : r.act, B = ACTS[told];
    const circle = CIRCLE[r.teller], reading = circle && B.reads?.[circle] ? pick(B.reads[circle]) : null;
    const phrase = VERB[told] || reading || B.truth;
    affect(r.listener, fxFor(r.listener, told), `${nm(r.teller)} told ${nm(r.listener)} that you ${reading || B.truth}${worse ? ' (you had not)' : ''}.`, .6);
    if (reading) S.versions = (S.versions || []).concat({ act: told, teller: r.teller, listener: r.listener, text: reading, t: now() });
    S.heardTold.push({ teller: r.teller, listener: r.listener, act: told, worse, t: now() });
    S.lastRumourAt = now();
    // secondhand: the listener may pass it on once more, worse again
    const c2 = SOCIAL[r.listener]?.confidant; if (!r.second && c2 && c2 !== r.teller && Math.random() < .55) S.rumours.push({ at: now() + 60 + Math.random() * 90, teller: r.listener, listener: c2, ep: r.ep, act: told, second: true });
    // Tobia overhears his own story, told wrong, if he is near enough
    S.overheard = S.overheard || new Set(); const hk = told + (reading ? '|' + circle : ''), heardBefore = S.overheard.has(hk);
    if (G.zone() === 'home' && !heardBefore) {
      const d = dist2(T); if (d < 10) S.overheard.add(hk);
      if (d < 6.5) (G.ambient || G.line)(r.napkin ? `(${nm(r.teller)} slides a napkin to ${nm(r.listener)}. ${nm(r.listener)} reads it and looks at you.)` : `${UP(r.teller)} (low, to ${nm(r.listener)}): ${pick(['He', 'The guest', 'Him. The new one. He'])} ${phrase}. ${pick(['I saw it.', 'Don’t say I said.', 'Ask him.', ''])}`.trim());
      else if (d < 10) (G.ambient || G.line)(`(By the ${pick(['stove', 'dresser', 'table'])}, two voices drop when you look over.)`);
      if (d < 10) tense(.12);
    }
  }
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  // ---- 02 objects that belong to someone --------------------------------------------
  function buildWorld() {
    if (S.built || !G.home()) return; S.built = true;
    const z = G.home(), g = z.group, T = G.seats(); if (!T) return;
    const topY = T.topY, M = G.mat;
    // Il Primo’s orange earplugs, on the cloth at his end of the table.
    const plugs = new THREE.Group(); [-1, 1].forEach(sd => { const p = new THREE.Mesh(new THREE.CapsuleGeometry(.009, .016, 4, 8), M(0xd9661c, .8, { emissive: 0x2a0d00 })); p.rotation.z = Math.PI / 2 + sd * .3; p.position.set(sd * .018, .009, sd * .006); plugs.add(p); });
    addBelonging('earplugs', plugs, [T.top[0] + .26, topY, T.top[1] - 1.95], 'primo', 'THE ORANGE EARPLUGS');
    // The husband’s bowl: Anna fills it every evening; the place at the far end, nobody sits.
    const bowl = new THREE.Group(); const cer = M(0xe8e2d4, .28); const b = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(.03, 0), new THREE.Vector2(.06, .005), new THREE.Vector2(.08, .03), new THREE.Vector2(.085, .05), new THREE.Vector2(.078, .052)], 20), cer); bowl.add(b);
    const soup = new THREE.Mesh(new THREE.CircleGeometry(.074, 20), M(0x8a5a2a, .3)); soup.rotation.x = -Math.PI / 2; soup.position.y = .04; bowl.add(soup); S.soup = soup;
    const spoon = new THREE.Mesh(new THREE.BoxGeometry(.012, .004, .17), M(0xb8b6ae, .28, { metalness: .85 })); spoon.position.set(.1, .002, 0); bowl.add(spoon);
    addBelonging('bowl', bowl, [T.west[5][0] + .62, topY, T.west[5][1]], 'anna', 'A FULL BOWL AT AN EMPTY PLACE');
    // Gabri’s photograph, propped on the fridge.
    const photo = new THREE.Mesh(new THREE.PlaneGeometry(.09, .11), new THREE.MeshStandardMaterial({ map: G.photoTex(), roughness: .8, side: THREE.DoubleSide }));
    const ph = new THREE.Group(); ph.add(photo); photo.position.y = .055; photo.rotation.x = -.18; S.photoMesh = photo;
    addBelonging('photo', ph, [-6.0, 1.585, -8.0], 'gabri', 'A PHOTOGRAPH ON THE FRIDGE');
    // Walter’s van keys: v30, on a cup hook inside the dresser, behind the right-hand lower door.
    // You have to open the door to see them.
    // v33: a van key ring of the late seventies, as in period photographs of Fiat and Volkswagen keys: a
    // split steel ring; the ignition key with a black plastic head and a blade cut with a row of notches
    // and a groove along its side (about 6 cm); an all-steel door key with a stamped oval bow; a small
    // brass padlock key; and an oxblood leather fob with a stitched edge. Profiles are extruded, not boxes.
    const kg = new THREE.Group();
    const nickel = M(0xb8b4a8, .28, { metalness: .9 }), brass = M(0xb08d4a, .3, { metalness: .85 }), plastic = M(0x141312, .45), leather = M(0x5a1c16, .7);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.013, .0016, 6, 20), nickel); kg.add(ring);
    const keyBlade = (len, teeth) => { const sh = new THREE.Shape(); sh.moveTo(0, -.0035); sh.lineTo(len - .004, -.0035); sh.lineTo(len, 0); sh.lineTo(len - .004, .0035); let x = len - .006; for (let t = 0; t < teeth; t++) { sh.lineTo(x, .0035); sh.lineTo(x - .0018, .0025 + (t % 2) * .0008); sh.lineTo(x - .0036, .0035); x -= .0042; } sh.lineTo(0, .0035); sh.closePath(); return new THREE.ExtrudeGeometry(sh, { depth: .0018, bevelEnabled: false }); };
    const key = (headGeo, headMat, len, teeth, angle, drop) => { const k = new THREE.Group(); const h = new THREE.Mesh(headGeo, headMat); k.add(h); const b = new THREE.Mesh(keyBlade(len, teeth), nickel); b.position.set(.009, 0, -.0009); k.add(b); const groove = new THREE.Mesh(new THREE.BoxGeometry(len * .8, .0007, .0004), M(0x6e6a60, .5, { metalness: .8 })); groove.position.set(.009 + len * .42, 0, .0011); k.add(groove); const hole = new THREE.Mesh(new THREE.TorusGeometry(.0022, .0008, 4, 10), nickel); hole.position.set(-.006, 0, 0); k.add(hole); k.rotation.z = -Math.PI / 2 + angle; k.position.set(0, -.013 - drop, 0); return k; };
    const ign = new THREE.Shape(); ign.moveTo(-.009, -.008); ign.lineTo(.009, -.006); ign.quadraticCurveTo(.011, 0, .009, .006); ign.lineTo(-.009, .008); ign.quadraticCurveTo(-.012, 0, -.009, -.008);
    const k1 = key(new THREE.ExtrudeGeometry(ign, { depth: .004, bevelEnabled: true, bevelSize: .0008, bevelThickness: .0008, bevelSegments: 1 }), plastic, .032, 5, .12, 0); k1.children[0].position.z = -.002; kg.add(k1);
    const oval = new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, .0016, 18), nickel); oval.rotation.x = Math.PI / 2; oval.scale.set(1, 1, .8);
    const k2 = key(oval.geometry, nickel, .026, 4, -.18, .002); k2.children[0].rotation.x = Math.PI / 2; k2.children[0].scale.set(1.15, 1, .85); kg.add(k2);
    const k3 = key(new THREE.CylinderGeometry(.005, .005, .0012, 12).rotateX(Math.PI / 2), brass, .013, 2, .4, -.004); k3.children[1].material = brass; k3.scale.setScalar(.85); kg.add(k3);
    const fobS = new THREE.Shape(); fobS.moveTo(-.007, 0); fobS.lineTo(.007, 0); fobS.lineTo(.009, -.04); fobS.quadraticCurveTo(0, -.048, -.009, -.04); fobS.closePath();
    const fob = new THREE.Mesh(new THREE.ExtrudeGeometry(fobS, { depth: .003, bevelEnabled: true, bevelSize: .0006, bevelThickness: .0006, bevelSegments: 1 }), leather); fob.rotation.z = .5; fob.position.set(.006, -.012, -.006); kg.add(fob);
    const stitch = new THREE.Mesh(new THREE.TorusGeometry(.0065, .0004, 3, 16), M(0xd8c8a0, .8)); stitch.rotation.z = .5; stitch.position.set(.017, -.031, -.002); stitch.scale.set(1, 1.6, 1); kg.add(stitch);
    const Dr = G.dresser?.(), hk = Dr ? Dr.hookWorld() : new THREE.Vector3(-8.76, .7, -4.38);
    kg.scale.setScalar(1.4); kg.rotation.y = Math.PI / 2;
    const KB = addBelonging('keys', kg, [hk.x, hk.y - .02, hk.z], 'walter', 'KEYS ON A HOOK');
    if (Dr) {
      setEntry(KB, false);
      const door = Dr.doors[0], at = new THREE.Vector3(Dr.frontX + .25, .55, -3.8 - .3);
      const doorEntry = { id: 'dresser-door', type: 'social', object: door, point: at, radius: 1.9, get prompt() { return door.userData.target ? '[ E ] CLOSE THE DRESSER DOOR' : '[ E ] OPEN THE DRESSER DOOR'; }, run: () => {
        const open = !door.userData.target; door.userData.target = open ? 1 : 0; G.audio()?.doorCreak?.();
        if (open) { G.line(KB.state === 'here' ? pick(['(Jars of something pickled. A biscuit tin. On a cup hook on the inside wall, a ring of keys with a red leather tag.)', '(The smell of old flour and mouse. Behind the jars, on a hook, a set of van keys.)']) : '(Jars. A biscuit tin. An empty cup hook.)'); if (KB.state === 'here') setEntry(KB, true); }
        else setEntry(KB, false);
      } };
      G.home().interactables.push(doorEntry);
    }
    // The kitchen table, the loaf, and an ordinary bread knife. Nothing marks it.
    const kt = new THREE.Group(); kt.position.set(-8.05, 0, -6.35); g.add(kt);
    const wood = M(0x5a4430, .8); const top = new THREE.Mesh(new THREE.BoxGeometry(1.1, .05, .7), wood); top.position.y = .86; kt.add(top);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(.05, .84, .05), wood); leg.position.set(sx * .5, .42, sz * .3); kt.add(leg); }
    const board = new THREE.Mesh(new THREE.BoxGeometry(.38, .025, .24), M(0x9a7a52, .7)); board.position.set(-.15, .9, 0); kt.add(board);
    const loaf = new THREE.Mesh(new THREE.CapsuleGeometry(.07, .16, 6, 10), M(0xb88a4e, .85)); loaf.rotation.z = Math.PI / 2; loaf.scale.set(1, 1, .8); loaf.position.set(-.18, .96, 0); kt.add(loaf);
    z.solids.push({ minX: -8.62, maxX: -7.48, minZ: -6.72, maxZ: -5.98 });
    const knife = new THREE.Group(); const blade = new THREE.Mesh(new THREE.BoxGeometry(.24, .003, .03), M(0xc8c6be, .2, { metalness: .9 })); blade.position.x = .12; knife.add(blade);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(.11, .018, .024), M(0x2a1e14, .6)); handle.position.x = -.05; knife.add(handle); knife.rotation.y = .5;
    addBelonging('knife', knife, [-7.85, .89, -6.3], 'kitchen', 'A BREAD KNIFE');
    // A coat that turns up over your chair when there is no longer a place for you.
    const coat = new THREE.Mesh(new THREE.BoxGeometry(.46, .5, .07), M(0x2a2622, 1)); coat.visible = false; g.add(coat); S.coat = coat;
    // The chairs you can take. Aurelio’s is the one between Dario and Sergio: nothing says so.
    const L = 4.6, south = [T.top[0], T.top[1] + L / 2 + .5];
    const defs = [['west', 4], ['west', 5], ['east', 1], ['east', 4], ['east', 5], ['south', 0]];
    for (const [side, k] of defs) {
      const [x, zz] = side === 'south' ? south : T[side][k];
      const face = side === 'west' ? [1, 0] : side === 'east' ? [-1, 0] : [0, -1];
      const seat = { id: side + k, side, k, x, z: zz, face, aurelio: side === 'east' && k === 1, mine: side === 'south', chair: findChair(g, x, zz) };
      const marker = new THREE.Mesh(new THREE.SphereGeometry(.12, 6, 4), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); marker.position.set(x, .7, zz); g.add(marker);
      seat.entry = { id: 'seat-' + seat.id, type: 'social', object: marker, point: marker.position, radius: 1.9, prompt: '[ E ] SIT', run: () => sit(seat) };
      z.interactables.push(seat.entry); S.seats.push(seat);
    }
    S.place = findPlaceSetting(g, T.top[0], T.topY, T.top[1] + L / 2 - .22);
  }
  function findChair(g, x, z) { return g.children.find(c => c.isGroup && Math.abs(c.position.x - x) < .02 && Math.abs(c.position.z - z) < .02 && c.position.y === 0) || null; }
  function nearestChair(g, x, z) { let best = null, bd = .35; for (const c of g.children) { if (!c.isGroup || c.position.y !== 0) continue; const d = Math.hypot(c.position.x - x, c.position.z - z); if (d < bd && c.children.length > 8) { bd = d; best = c; } } return best; }
  function findPlaceSetting(g, x, y, z) { return g.children.find(c => c.isGroup && Math.abs(c.position.x - x) < .02 && Math.abs(c.position.z - z) < .02 && Math.abs(c.position.y - y) < .03) || null; }
  function addBelonging(id, mesh, at, owner, title) {
    const z = G.home(); mesh.position.set(at[0], at[1], at[2]); z.group.add(mesh);
    const B = { id, mesh, owner, title, origin: new THREE.Vector3(...at), state: 'here', where: 'origin', handled: 0 };
    B.entry = { id: 'belong-' + id, type: 'social', object: mesh, point: mesh.position, radius: 2.1, prompt: '[ E ] ' + title, run: () => handle(B) };
    z.interactables.push(B.entry);
    // a second, invisible marker at the original spot, for putting things back
    const spot = new THREE.Mesh(new THREE.SphereGeometry(.08, 6, 4), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); spot.position.copy(B.origin); z.group.add(spot);
    B.spot = { id: 'spot-' + id, type: 'social', object: spot, point: spot.position, radius: 2.0, prompt: '[ E ] WHERE IT WAS', run: () => handle(B, true), hidden: true };
    S.belong[id] = B; return B;
  }
  function setSpot(B, on) { const list = G.home().interactables, i = list.indexOf(B.spot); if (on && i < 0) list.push(B.spot); if (!on && i >= 0) list.splice(i, 1); }
  function setEntry(B, on) { const list = G.home().interactables, i = list.indexOf(B.entry); if (on && i < 0) list.push(B.entry); if (!on && i >= 0) list.splice(i, 1); }
  function myPlace() { const T = G.seats(); return new THREE.Vector3(T.top[0] + .14, T.topY, T.top[1] + 4.6 / 2 - .3); }
  function take(B) { B.mesh.visible = false; B.state = 'carried'; S.carried.add(B.id); setEntry(B, false); setSpot(B, true); }
  function putAt(B, v, where) { B.mesh.position.copy(v); B.mesh.visible = true; B.state = 'here'; B.where = where; S.carried.delete(B.id); setEntry(B, true); setSpot(B, where !== 'origin'); }
  function handle(B, atSpot = false) {
    if (B.id === 'bowl' && B.state === 'here' && !S.carried.has('bowl')) return bowlTouch(B);
    const carried = S.carried.has(B.id);
    if (atSpot && carried) {
      return offer(B.title, B.id === 'knife' ? '(The bread board. The place where it was.)' : '(The place where it was. Nobody has put anything else there.)', [
        ['Put it back.', () => { putAt(B, B.origin, 'origin'); gesture(B.id + '-putback'); }],
        ['Keep it.', () => {}]]);
    }
    if (atSpot) return;
    const T = {
      earplugs: { look: '(Orange foam, soft. Still warm, as if they have just come out of somebody’s ears.)', opts: [['Pick them up and look.', () => { gesture('earplugs-look'); G.line('(Orange foam. Warm. They smell faintly of wax and of somebody else.)'); }], ['Put them in your pocket.', () => { take(B); gesture('earplugs-take'); }], ['Move them to your own place.', () => { putAt(B, myPlace().add(new THREE.Vector3(.12, 0, -.05)), 'mine'); gesture('earplugs-move'); }], ['Leave them.', () => {}]] },
      bowl: { look: '(A full bowl, still warm, at a place nobody sits. A spoon laid across it, the way a man lays a spoon down when he means to come back.)', opts: [['Eat from it.', () => { gesture('bowl-eat'); if (S.soup) S.soup.visible = false; G.line('(It is good. It is exactly as warm as yours.)'); }], ['Move it out of the way.', () => { putAt(B, B.origin.clone().add(new THREE.Vector3(.18, 0, .3)), 'moved'); gesture('bowl-move'); }], ['Leave it.', () => {}]] },
      photo: { look: '(A photograph, a woman on a beach, the colours gone orange. On the back, in a child’s hand: MAMMA 2009.)', opts: [['Take it down and look.', () => { gesture('photo-look'); G.line('(She is laughing at whoever holds the camera. There is a thumbprint worn into the corner.)'); }], ['Put it in your pocket.', () => { take(B); gesture('photo-take'); }], ['Tear it.', () => { B.mesh.visible = false; B.state = 'torn'; setEntry(B, false); gesture('photo-tear', { seenBy: witnesses(playerPos()) }); S.truths.push('You tore Gabri’s photograph.'); G.line('(It tears more easily than you expected.)'); }], ['Leave it.', () => {}]] },
      keys: { look: '(Van keys on a ring with a leather tag. Somebody has written WALTER on the tag, and under it, smaller, NOT YOURS.)', opts: [['Take them.', () => { take(B); gesture('keys-take'); G.flags.add('tobia-has-keys'); }], ['Leave them.', () => {}]] },
      knife: { look: '(A bread knife. The loaf is half cut. That is all.)', opts: [['Take it.', () => { take(B); gesture('knife-take'); }], ['Put it up on the fridge.', () => { putAt(B, new THREE.Vector3(-6.1, 1.6, -8.25), 'fridge'); gesture('knife-move'); }], ['Leave it.', () => {}]] }
    }[B.id];
    if (!T) return;
    B.handled++;
    if (B.where === 'mine' && B.id === 'earplugs' && !carried) {
      if (G.flags.has('primo-gone')) return offer(B.title, '(His earplugs. He set them beside your plate before he went out. Orange foam, still the shape of his ears.)', [
        ['Put them in your pocket.', () => { take(B); gesture('earplugs-take'); }],
        ['Put them at his end of the table.', () => { putAt(B, B.origin, 'origin'); gesture('earplugs-putback'); }],
        ['Leave them where he put them.', () => {}]]);
      return offer(B.title, '(The earplugs are at your place, beside your bowl. You did not put them there.)', [
        ['Take them to Il Primo.', () => { const p = who('primo'); take(B); S.carried.delete(B.id); B.state = 'returned'; B.mesh.visible = false; setEntry(B, false); gesture('earplugs-return'); if (p) G.line('IL PRIMO: (He weighs them in his palm and smiles.) You found them. Where?'); }],
        ['Put them back at his end of the table.', () => { putAt(B, B.origin, 'origin'); gesture('earplugs-putback'); }],
        ['Put them in your pocket.', () => { take(B); gesture('earplugs-take'); }],
        ['Leave them where they are.', () => {}]]);
    }
    offer(B.title, T.look, T.opts);
  }
  // Giving a carried thing back to its owner happens face to face.
  function returnTo(npcKey) {
    const ids = [...S.carried].filter(id => S.belong[id].owner === npcKey || (id === 'earplugs' && npcKey === 'primo'));
    return ids[0] || null;
  }

  // ---- seats: sitting beside someone is already a sentence ------------------------
  function neighbours(seat) {
    const out = [];
    for (const p of present()) {
      const a = posOf(p);
      if (seat.side === 'south') { if (Math.hypot(a.x - seat.x, a.z - seat.z) < 1.6) out.push(p.key); continue; }
      const sameSide = Math.abs(a.x - seat.x) < .45, dz = Math.abs(a.z - seat.z);
      if (sameSide && dz > .3 && dz < 1.0) out.push(p.key);
      else if (!sameSide && Math.abs(a.x - seat.x) < 2.2 && dz < .4 && p.npc.seated) out.push(p.key); // across the table
    }
    return out;
  }
  function sit(seat) {
    if (S.seated || !G.canAct()) return;
    if (seat.mine && S.placeDenied) { G.line('(Somebody’s coat is over the back of the chair. There is no bowl. There is no place for you.)'); tense(.2); return; }
    S.seated = seat; seat.entry.prompt = '[ E ] STAND UP';
    G.playerAnchor.position.set(seat.x - seat.face[0] * .08, 0, seat.z - seat.face[1] * .08);
    G.camera.rotation.set(-.12, Math.atan2(-seat.face[0], -seat.face[1]), 0, 'YXZ'); G.look.yaw = 0; G.look.pitch = 0;
    G.audio()?.mechanicalNoise(.22, 520, .9, .05, 0);
    const near = neighbours(seat);
    if (seat.aurelio) {
      gesture('chair-aurelio', { seenBy: witnesses(playerPos(), { range: 9 }) });
      // the conversation stops for perhaps two seconds, then goes on as if it never stopped
      S.allLookUntil = now() + 2.6; G.clearLines(); G.audio()?.setMuffle?.(true, .2);
      setTimeout(() => G.audio()?.setMuffle?.(false, 1.2), 2300);
      setTimeout(() => (G.ambient || G.line)(pick(['FRANCO: —so the coffee, anyway. Anna’s coffee.', 'SERGIO: …and then the bus never came. Where was I.', 'ANNA: More bread. Who wants more bread.'])), 2500);
      tense(.28);
    }
    for (const k of near) {
      const st = standing(k);
      if (st <= -1.5) { setTimeout(() => moveAway(k, seat), 1800 + Math.random() * 1600); affect(k, { g: .2 }); }
      else affect(k, { t: .3 });
      if (!seat.aurelio) S.gestures += .25;
    }
    S.seatedNear = near;
    if (seat.id === 'west5' && has('anna-asked') && S.gather.active) { set('anna-kept'); affect('anna', { t: 2, g: -1.5 }); say(null, 'Anna watches you sit in his place. She puts the ladle down and does not pick it up again for a long time.'); }
  }
  function stand() {
    const seat = S.seated; if (!seat) return; S.seated = null; seat.entry.prompt = '[ E ] SIT';
    G.playerAnchor.position.set(seat.x - seat.face[0] * .75, 0, seat.z - seat.face[1] * .75);
    G.camera.position.y = 1.63;
  }
  // Someone moves their chair away from yours. No word.
  function moveAway(k, seat) {
    const p = who(k); if (!p || S.seated !== seat) return;
    const o = p.npc.object, dir = Math.sign(o.position.z - seat.z) || 1, chair = nearestChair(G.home().group, o.position.x, o.position.z);
    // v63: only as far as the next person along the row allows: a shoulder's width, never into them
    let room = .36; for (const q of present()) { if (q.key === k || !q.npc.object.visible) continue; const a = q.npc.object.position; if (Math.abs(a.x - o.position.x) < .5 && Math.sign(a.z - o.position.z) === dir) room = Math.min(room, Math.abs(a.z - o.position.z) - .62); }
    room = Math.max(0, room); if (room < .08) return;
    const steps = 40; let i = 0;
    const tick = () => { i++; o.position.z += dir * room / steps; o.rotation.y += (seat.side === 'west' ? 1 : -1) * .012 * dir; if (chair) chair.position.z += dir * room / steps; if (i < steps) requestAnimationFrame(tick); };
    tick(); G.audio()?.mechanicalNoise(.5, 260, .7, .06, 0);
    S.episodes.push({ act: 'chair-moved', truth: `${nm(k)} moved their chair away from yours`, t: now(), witnesses: [] });
    tense(.18);
  }

  // ---- 03 conversations as traps ------------------------------------------------------
  // A non-modal question: the world keeps moving, Tobia can still walk. Walking away is an
  // answer; not answering in time is an answer.
  function offer(title, line, opts, { timeout = 0, onTimeout = null, leave = null, speaker = null } = {}) {
    closeUI();
    const el = G.el('social'); if (!el) return;
    const at = playerPos().clone();
    S.ui = { opts, t: 0, timeout, onTimeout, leave, at, title };
    el.innerHTML = `<div class="social-title">${title}</div>${line ? `<div class="social-line">${line}</div>` : ''}<div class="social-opts">${opts.map((o, i) => `<button data-i="${i}"><b>${i + 1}</b>${o[0]}</button>`).join('')}</div>${timeout ? '<i class="social-time"></i>' : ''}`;
    el.classList.add('visible');
    el.querySelectorAll('button').forEach(b => b.addEventListener('click', () => choose(Number(b.dataset.i))));
    if (speaker && line) G.voice(line, speaker);
  }
  function choose(i) { const u = S.ui; if (!u || !u.opts[i]) return; closeUI(); u.opts[i][1](); }
  function closeUI() { S.ui = null; const el = G.el('social'); if (el) { el.classList.remove('visible'); el.innerHTML = ''; } }
  function updateUI(dt) {
    const u = S.ui; if (!u) return;
    u.t += dt;
    if (u.timeout) { const bar = G.el('social')?.querySelector('.social-time'); if (bar) bar.style.transform = `scaleX(${Math.max(0, 1 - u.t / u.timeout)})`; if (u.t >= u.timeout) { closeUI(); u.onTimeout?.(); return; } }
    const p = playerPos(); if (Math.hypot(p.x - u.at.x, p.z - u.at.z) > (u.leave ? 2.8 : 3.6)) { closeUI(); u.leave?.(); }
  }

  // Questions. motive: protect | test | accuse | probe. Each answer is read by who asks,
  // and by whoever happens to be listening.
  function ask(asker, topic) {
    const def = TOPICS[topic]?.(asker); if (!def) return false;
    const p = who(asker); if (!p) return false;
    S.asked = S.asked || new Set(); S.asked.add(asker + ':' + topic);
    tense(.15);
    const listeners = witnesses(posOf(p), { speech: true }).filter(k => k !== asker);
    const resolve = (kind, text) => {
      S.answers++; S.testimony.push({ topic, to: asker, kind, t: now(), listeners });
      if (text) G.line('TOBIA: ' + text);
      def.on[kind]?.(listeners);
      if (kind === 'silence') { tense(.05); G.line(pick(['(You say nothing. The question stays on the table between the glasses.)', '(Nothing. Somebody scrapes a chair.)'])); }
      if (kind === 'leave') { gesture('walked-off', { seenBy: [asker, ...listeners] }); }
    };
    G.line(`${UP(asker)}: ${def.q}`);
    G.queueAction(() => offer(UP(asker), '', def.opts.map(([label, kind, said]) => [label, () => resolve(kind, said)]), { timeout: 14, onTimeout: () => resolve('silence'), leave: () => resolve('leave') }));
    return true;
  }
  // What Tobia knows, what he did, and what each answer costs.
  const TOPICS = {
    aurelio: (a) => {
      const told = G.flags.has('remo-confessed'); const motive = { dario: 'test', ines: 'protect', marta: 'probe', walter: 'test' }[a] || 'probe';
      const opts = told ? [['“Franco said Don Aurelio wired the latch himself.”', 'truth', 'Franco said Don Aurelio wired the latch himself.'], ...(has('franco-asked') ? [['“Sergio told me.”', 'sergio', 'Sergio told me.']] : []), ['“Somebody said it was the cold that winter.”', 'alter', 'Somebody said it was the cold.'], ['“I don’t remember who said what.”', 'forget', 'I don’t remember.'], ['“Is there more bread?”', 'subject', 'Is there more bread?']]
        : [['“Nobody has told me anything.”', 'truth', 'Nobody has told me anything.'], ['“Il Primo told me.”', 'lie', 'Il Primo told me.'], ['“Is there more bread?”', 'subject', 'Is there more bread?']];
      return { q: pick(['Did he tell you what happened? To Aurelio.', 'Has anyone told you about Aurelio? Who.']), opts, on: {
        sergio: () => { namedSergio(); affect(a, { t: .3 }); },
        truth: (L) => { if (told && has('franco-asked')) namedFranco(a); if (told) { betray('franco', a, 'you repeated what Franco told you about Don Aurelio, to ' + nm(a), L); if (motive === 'test') affect(a, { t: .5 }); if (motive === 'protect') affect(a, { f: .6 }, 'You repeated a confidence to Ines; she decided you repeat things.'); } else affect(a, { t: .2 }); },
        alter: () => { exposeLater(a, 'franco', 'aurelio', 'You told ' + nm(a) + ' it was the cold. Franco had told you otherwise, and somebody had heard him tell you.'); if (motive === 'protect') affect(a, { t: .5 }); },
        lie: () => { set('lied-aurelio'); affect(a, { g: .3 }); S.truths.push('You told ' + nm(a) + ' that Il Primo had told you about Aurelio. He had not.'); exposeLater(a, 'primo', 'aurelio', 'You said Il Primo had told you. Il Primo said he had not.'); },
        forget: () => { set('lied-aurelio'); affect(a, motive === 'test' ? { g: .4 } : { t: .2 }, motive === 'test' ? 'You told ' + nm(a) + ' you could not remember. ' + nm(a) + ' did not believe you.' : null); },
        subject: () => affect(a, motive === 'protect' ? { t: .3 } : { g: .5 }, motive === 'protect' ? null : 'You changed the subject when ' + nm(a) + ' asked about Aurelio.'),
        silence: () => affect(a, motive === 'protect' ? { t: .2 } : { g: .7 }, motive === 'protect' ? null : 'You said nothing when ' + nm(a) + ' asked about Aurelio. ' + nm(a) + ' read it as knowing.'),
        leave: () => affect(a, { g: .9 }, 'You walked away when ' + nm(a) + ' asked about Aurelio.')
      } };
    },
    report: (a) => ({ q: 'What has Sergio been telling you? You were outside a long time, the two of you.', opts: [['“The vents were taped. He thinks it was the gas.”', 'truth', 'The vents were taped. He thinks it was the gas.'], ['“He talks about the weather.”', 'alter', 'He talks about the weather.'], ['“I don’t remember.”', 'forget', 'I don’t remember.']], on: {
      truth: (L) => { betray('sergio', a, 'you told ' + nm(a) + ' what Sergio had told you about the vents', L); affect(a, { t: .3 }); },
      alter: () => exposeLater(a, 'sergio', 'report', 'You told ' + nm(a) + ' that Sergio talks about the weather. Someone had heard what Sergio really said.'),
      forget: () => affect(a, { g: .4 }, 'You told ' + nm(a) + ' you did not remember what Sergio said.'),
      silence: () => affect(a, { g: .6 }, 'You would not say what Sergio had told you.'),
      leave: () => affect(a, { g: .8 }, 'You walked away when ' + nm(a) + ' asked about Sergio.') } }),
    earplugs: (a) => {
      const B = S.belong.earplugs, have = S.carried.has('earplugs'), moved = B.where === 'mine';
      const opts = have ? [['“Yes. I have them.”', 'truth', 'Yes. I have them.'], ['“No.”', 'lie', 'No.'], ['“Why would I have them?”', 'subject', 'Why would I have them?']]
        : [['“No.”', 'truth', 'No.'], ...(moved ? [['“They’re at my place. I don’t know how.”', 'odd', 'They’re at my place. I don’t know how.']] : []), (G.flags.has('primo-gone') ? ['“He left them at my place.”', 'odd', 'He left them at my place.'] : ['“Ask Il Primo.”', 'subject', 'Ask Il Primo.'])];
      return { q: pick(['Have you seen his earplugs? The orange ones. They were on the table.', 'Somebody has moved his earplugs. Have you seen them?']), opts, on: {
        truth: () => { if (have) { affect(a, { g: .8, t: .4 }, 'You admitted to ' + nm(a) + ' that you had Il Primo’s earplugs.'); } else affect(a, { t: .1 }); },
        lie: () => { affect(a, { t: -.1 }); exposeLater(a, null, 'earplugs', 'You told ' + nm(a) + ' you had not seen the earplugs. They were in your pocket.', true); },
        odd: () => affect(a, { g: .6 }, 'You told ' + nm(a) + ' the earplugs had appeared at your place by themselves.'),
        subject: () => affect(a, { g: .6 }, 'You told ' + nm(a) + ' to ask Il Primo about his own earplugs.'),
        silence: () => affect(a, { g: .9 }, 'You said nothing when ' + nm(a) + ' asked about the earplugs.'),
        leave: () => affect(a, { g: 1.1 }, 'You walked away when ' + nm(a) + ' asked about the earplugs.') } };
    },
    photo: (a) => { const have = S.carried.has('photo'), torn = S.belong.photo.state === 'torn'; return { q: 'Were you at the fridge? There was a picture there. On the top.', opts: [[have ? '“I have it. Here.”' : '“I looked at it.”', 'truth', have ? 'I have it. Here.' : 'I looked at it.'], ['“What picture?”', 'lie', 'What picture?']], on: {
      truth: () => { if (have) { const B = S.belong.photo; S.carried.delete('photo'); B.state = 'returned'; gesture('photo-return', { seenBy: [a, ...witnesses(playerPos())] }); } else affect(a, torn ? { g: 1.5 } : { g: .2, t: .3 }, torn ? 'You told Gabri you had only looked at the photograph. It was torn.' : null); },
      lie: () => exposeLater(a, null, 'photo', 'You told Gabri you had not seen the photograph.', have || torn),
      silence: () => affect(a, { g: 1.0 }, 'You said nothing when Gabri asked about his photograph.'),
      leave: () => affect(a, { g: 1.3 }, 'You walked away from Gabri when he asked about the photograph.') } }; },
    keys: (a) => { const have = S.carried.has('keys'); return { q: 'Somebody has my keys. The van keys. They were on the hook in the dresser.', opts: [[have ? '“I have them.”' : '“I haven’t seen them.”', 'truth', have ? 'I have them.' : 'I haven’t seen them.'], [have ? '“I haven’t seen them.”' : '“Pino was by the dresser.”', 'lie', have ? 'I haven’t seen them.' : 'Pino was by the dresser.']], on: {
      truth: () => { if (have) { S.carried.delete('keys'); G.flags.delete('tobia-has-keys'); gesture('keys-return', { seenBy: [a] }); } },
      lie: () => { if (have) exposeLater(a, null, 'keys', 'You told Walter you had not seen his keys.', true); else { conflict('walter', 'pino', 'you told Walter that Pino had been at the dresser'); S.truths.push('You told Walter that Pino had been at the dresser. He had not.'); } },
      silence: () => affect(a, { g: 1 }, 'You said nothing when Walter asked about his keys.'),
      leave: () => affect(a, { g: 1.4 }, 'You walked away when Walter asked about his keys.') } }; },
    blood: (a) => ({ q: pick(['Whose blood is that? On your sleeve.', 'What is that on your sleeve?']), opts: [['“Mine. My nose.”', 'truth', 'Mine. My nose.'], ['“Wine.”', 'lie', 'Wine.']], on: {
      truth: () => { if (SOCIAL[a]?.believer) { S.rel[a].marked = true; affect(a, { g: .6 }, 'Dario decided your blood was a sign.'); } else affect(a, { t: .2 }); },
      lie: () => { if (S.bleed.seen.size) exposeLater(a, [...S.bleed.seen][0], 'blood', 'You told ' + nm(a) + ' the blood on your sleeve was wine. ' + nm([...S.bleed.seen][0]) + ' had watched you bleed.'); },
      silence: () => affect(a, { g: .5, f: .3 }, 'You would not say whose blood was on your sleeve.'),
      leave: () => affect(a, { g: .7 }, 'You walked away when ' + nm(a) + ' asked about the blood.') } })
  };
  // Repeating what one person told you, to another: the group starts turning on itself.
  function betray(owner, toWhom, what, listeners) {
    conflict(toWhom, owner, what);
    S.truths.push(`Your words: ${what}.`);
    const reach = [toWhom, ...listeners];
    if (reach.includes(SOCIAL[owner]?.confidant) || Math.random() < .65) setTimeout(() => affect(owner, { g: 2.2, t: -1.2 }, `${nm(owner)} found out that ${what}.`), 60000 + Math.random() * 50000);
  }
  function conflict(a, b, why) { const k = a + '>' + b; S.between[k] = (S.between[k] || 0) + 1; S.conflicts.push({ a, b, why, t: now() }); }
  // A lie is safe until the person who knows meets the person who asked.
  function exposeLater(asker, knower, topic, cause, certain = false) {
    const ep = S.episodes.slice().reverse().find(e => e.witnesses.some(w => w !== asker && w !== 'primo'));
    if (!certain && !knower && !ep) return;
    setTimeout(() => {
      const holder = S.carried.has(topic) || (topic === 'earplugs' && S.belong.earplugs.where === 'mine');
      if (certain && !holder && topic !== 'photo') return;
      affect(asker, { g: 1.8, t: -.8 }, cause); if ((SOCIAL[asker]?.violence ?? 0) >= .6 && S.rel[asker].grievance > 2) click(asker, cause + ' A lie, found out, is a door left open.');
      if (G.zone() === 'home' && who(asker) && dist2(who(asker)) < 7) G.line(`${UP(asker)}: ${pick(['(He looks at you for a long time and says nothing.)', 'You said no. I remember you said no.', 'Somebody told me something about you. I am not going to say who.'])}`);
    }, 50000 + Math.random() * 70000);
  }

  // ---- 04 epistaxis --------------------------------------------------------------
  function tense(v) { S.tension = clamp(S.tension + v * .78, 0, 1.2); }
  const B = S.bleed;
  function startBleed() {
    B.on = true; B.t = 0; B.dur = 40 + Math.random() * 24; B.level = Math.max(B.level, .05); B.hand = 1; B.seen = new Set(); B.offered = false;
    G.line(pick(['(Something warm on your lip.)', '(A drop. Your hand goes to your nose before you decide to lift it.)', '(The taste of a coin.)']));
    G.audio()?.mechanicalTone(1300, 900, .05, 'sine', .02, 0);
    if (!B.told) { B.told = true; G.journal({ id: 'epistassi', title: 'Epistassi', description: 'My nose bleeds when a room closes around me. Not when anyone touches me: when nobody does. A tissue takes a few seconds, and the house does not wait for me. A sleeve takes less, and then everyone can see it.', kind: 'symptom', zone: 'home' }); G.el('bleed-help')?.classList.add('visible'); setTimeout(() => G.el('bleed-help')?.classList.remove('visible'), 9000); }
    showPacket(5);
  }
  function wipe(kind) {
    if (!B.on && B.level < .05) { if (kind === 'tissue') { showPacket(3); G.line('(You touch your lip. Dry. For now.)'); } return; }
    if (B.wipe > 0 || !G.canAct()) return;
    if (kind === 'tissue' && B.tissues <= 0) { showPacket(3); G.line('(The packet is empty. You turn it inside out anyway.)'); tense(.06); return; }
    B.wipeKind = kind; B.wipeDur = kind === 'tissue' ? 3.4 : 1.4; B.wipe = B.wipeDur; B.wipeStart = now();
    if (kind === 'tissue') { B.tissues--; showPacket(4); } else { B.stain++; gesture('blood-sleeve'); }
    const w = G.el('wipe'); if (w) { w.className = ''; void w.offsetWidth; w.style.setProperty('--dur', B.wipeDur + 's'); w.className = 'active ' + kind; }
    G.audio()?.mechanicalNoise(B.wipeDur * .8, kind === 'tissue' ? 2400 : 900, .6, .05, 0);
    if (kind === 'tissue') whileYouWipe();
  }
  function endWipe() {
    const w = G.el('wipe'); if (w) w.className = '';
    if (B.wipeKind === 'tissue') { B.level = 0; B.t = Math.max(B.t, B.dur * .55); }
    else B.level *= .45;
    B.wipeKind = null;
  }
  function showPacket(sec) {
    const el = G.el('tissues'); if (!el) return;
    el.innerHTML = `<i class="pack ${B.tissues ? '' : 'empty'}">${Array.from({ length: B.tissues }, (_, i) => `<s style="left:${8 + i * 7}px;transform:rotate(${(i % 2 ? 4 : -3)}deg)"></s>`).join('')}</i>`;
    el.classList.add('visible'); clearTimeout(showPacket.t); showPacket.t = setTimeout(() => { if (!B.on) el.classList.remove('visible'); }, sec * 1000);
  }
  // You are occupied by your own body, and the room is not.
  function whileYouWipe() {
    const opts = [];
    const E = S.belong.earplugs;
    if (G.zone() !== 'home') return;
    if (E && E.state === 'here' && E.where === 'origin' && who('marta') && !S.martaTook) opts.push(() => { S.martaTook = true; E.mesh.visible = false; E.state = 'gone'; setEntry(E, false); S.truths.push('Marta took Il Primo’s earplugs from the table while you were wiping your nose.'); S.frameAt = now() + 80 + Math.random() * 60; S.missingEarplugs = now(); });
    opts.push(() => setTimeout(() => (G.ambient || G.line)(pick(['SERGIO: …and that is why nobody opens the cellar window. (Laughter. You missed the first half.)', 'ANNA: …so that is decided, then. (You do not know what was decided.)', 'DARIO: …and the guest too, when it is time. (He stops when you lower the tissue.)'])), 2400));
    pick(opts)();
  }
  function updateBleed(dt) {
    const inPlay = G.canAct() || B.wipe > 0;
    if (B.wipe > 0) { B.wipe -= dt; if (B.wipe <= 0) endWipe(); }
    if (B.on && inPlay) {
      B.t += dt;
      const ending = B.t > B.dur;
      if (!ending) B.level = Math.min(1, B.level + dt * (.022 + S.tension * .02)); else B.level = Math.max(0, B.level - dt * .06);
      if (ending && B.level <= .01) { B.on = false; B.cd = 42; G.el('tissues')?.classList.remove('visible'); }
      G.blood.bleedT = B.level > .12 ? 1 : 0;
      // the body, close: breath, a swallow, the drip
      B.breath -= dt; if (B.breath <= 0) { B.breath = 3.6 - B.level * 1.4; const a = G.audio(); a?.mechanicalNoise(1.1, 420, .7, .025 + B.level * .035, 0); setTimeout(() => a?.mechanicalNoise(1.3, 300, .6, .02 + B.level * .03, 0), 1300); if (Math.random() < .25 + B.level * .3) setTimeout(() => { a?.mechanicalTone(150, 70, .16, 'sine', .05, 0); a?.mechanicalNoise(.05, 3000, 3, .02, 0); }, 2300); }
      B.drip -= dt; if (B.drip <= 0) { B.drip = 2.6 - B.level * 1.6; G.audio()?.mechanicalTone(1500, 950, .04, 'sine', .012 + B.level * .02, (Math.random() - .5) * .2); }
      // the people around notice
      if (B.level > .3 && G.zone() === 'home') noticeBlood();
      G.audio()?.setMuffle?.(B.level > .55, 1.5);
    } else { G.blood.bleedT = 0; if (!B.on) B.level = Math.max(0, B.level - dt * .1); }
    // distortion trails the blood, and leaves slowly
    const want = B.wipe > 0 && B.wipeKind === 'tissue' ? B.level * .5 : B.level;
    B.distort += (want - B.distort) * Math.min(1, dt * (want > B.distort ? .35 : .18));
    B.hand = Math.max(0, B.hand - dt * .7); G.el('hand')?.style.setProperty('opacity', String(Math.sin(Math.min(1, B.hand) * Math.PI) * .9));
    if (!B.on) { B.cd -= dt; if (B.cd <= 0 && S.tension > .56 && G.canAct() && (G.zone() === 'home' || S.tension > .8)) startBleed(); }
    if (B.on) G.el('nosebleed')?.classList.toggle('active', B.level > .12);
  }
  function noticeBlood() {
    for (const k of witnesses(playerPos(), { range: 4.2 })) {
      if (B.seen.has(k) || k === 'primo') continue; B.seen.add(k);
      const line = { dario: 'DARIO: (very quietly, not to you) There. You see. It marks the ones it wants.', franco: 'FRANCO: (He looks at your face and puts his fork down.) Cristo santo.', sergio: 'SERGIO: Head forward. Forward, not back. Here — pinch it.', gabri: '(Gabri stares at the blood and does not look away.)', marta: 'MARTA: Do not drip on the floor. It goes into the wood.', walter: '(Walter looks at your nose, then at the floor under you, then at the door.)', anna: 'ANNA: Not on the cloth. Not on the cloth.', pino: 'PINO: You need air. Outside. Come on.', livia: '(Livia hums the four notes very softly, the way you hum to a child.)', ottavio: '(Ottavio looks at your mouth, then at your hand, and folds his arms.)' }[k];
      if (k === 'dario') { S.rel.dario.marked = true; S.rel.dario.causes.push({ text: 'Dario watched you bleed and decided it was a sign.', w: .8, at: now() }); }
      if (k === 'franco') affect('franco', { t: -.3 });
      if (k === 'sergio') affect('sergio', { t: .3 });
      if (line) setTimeout(() => G.line(line), 300 + Math.random() * 900);
      if (k === 'ines' && !B.offered && standing('ines') > -1 && B.tissues < 6) { B.offered = true; setTimeout(() => offerTissue(), 1600); }
    }
  }
  function offerTissue() {
    if (!who('ines') || dist2(who('ines')) > 5) return;
    const seen = witnesses(playerPos());
    offer('INES', 'Here. Not your sleeve. (She holds out a folded tissue, already warm from her pocket.)', [
      ['Take it.', () => { B.tissues++; showPacket(3); affect('ines', { t: .8 }); if (seen.includes('gabri')) affect('gabri', { g: .5 }, 'Gabri watched Ines take care of you.'); }],
      ['“I’m fine.”', () => { affect('ines', { t: -.4, g: .2 }); G.line('INES: (She puts it back in her pocket.) Of course you are.'); }]
    ], { timeout: 11, onTimeout: () => affect('ines', { t: -.2 }), speaker: 'Ines' });
  }

  // ---- 05 Il Primo arranges --------------------------------------------------------
  function primoPresent() { return who('primo'); }
  function gatherStart() {
    const P = primoPresent(); if (!P) return;
    S.gather.n++; S.gather.active = { t: 0, beats: [], sat: false, calledAt: now() };
    const A = S.gather.active, add = (at, fn) => A.beats.push({ at, fn });
    const plugs = S.belong.earplugs, havePlugs = plugs.state === 'here' && plugs.where === 'origin';
    // He decides who sits where, and whether there is a place for you at all.
    const excl = exclusion();
    S.placeDenied = excl > .45;
    if (S.placeDenied && S.place) { S.place.visible = false; if (S.coat) { const T = G.seats(); S.coat.position.set(T.top[0], .78, T.top[1] + 4.6 / 2 + .62); S.coat.visible = true; } }
    tense(S.gather.n === 1 ? .38 : .18);
    G.line(pick(['IL PRIMO: We eat. Everyone.', 'IL PRIMO: The table, please. All of us.', 'IL PRIMO: Sit down, all of you. It is getting cold.']));
    // v34: no earplug business at the table. The plugs stay a thing on the cloth that people notice or move.
    if (!havePlugs) S.missingEarplugs = true;
    // the arrangement
    if (S.placeDenied) add(4.5, () => { G.line('(There is no place set for you. A coat is over the back of your chair. Nobody mentions it.)'); tense(.3); });
    else if (S.gather.n === 2) add(4.5, () => { G.line('IL PRIMO: Tobia. There. (He points at the empty chair between Dario and Sergio.) Nobody is using it tonight.'); A.pointed = 'east1'; });
    else { const worst = present().filter(p => p.key !== 'primo').sort((a, b) => standing(a.key) - standing(b.key))[0]; if (worst && S.gather.n > 2) add(4.5, () => G.line(`IL PRIMO: Tobia, sit near ${nm(worst.key)}. You two have not talked.`)); }
    // the situation he lets happen
    const sit = chooseSituation();
    add(14, () => sit());
    add(40, () => { if (!A.sat && G.zone() === 'home' && !S.seated) { gesture('refuse-gathering', { seenBy: present().map(p => p.key) }); S.refused++; for (const p of present()) affect(p.key, { g: .3 * (SOCIAL[p.key]?.loyalty ?? .5) }, p.key === 'primo' ? null : 'You did not come to the table when Il Primo called everyone.'); } });
    add(58, () => { S.gather.active = null; gatherEnded(); if (!S.plotN) S.plotAt = Math.min(S.plotAt || 1e9, now() + 70); if (S.placeDenied && S.place) { /* the place stays gone */ } });
  }
  function chooseSituation() {
    { const fs = feudSign(); if (fs) return fs; }
    { const sp = requestSituation(); if (sp) return sp; }
    const n = S.gather.n, list = [];
    const has = (k) => !!who(k);
    if (n === 1 && has('franco') && has('anna')) return () => humiliation('franco', 'anna', 'FRANCO: Anna made the coffee again. Madonna, dishwater with ambitions.', 'ANNA: (She says nothing. She refills his cup.)');
    if (S.missingEarplugs && !S.asked?.has('dario:earplugs') && has('dario')) list.push(() => ask('dario', 'earplugs'));
    if (G.flags.has('sergio-truth') && !S.asked?.has('walter:report') && has('walter')) list.push(() => ask('walter', 'report'));
    if (!S.asked?.has('dario:aurelio') && has('dario') && n >= 2) list.push(() => ask('dario', 'aurelio'));
    if (B.stain >= 2 && has('dario') && !S.asked?.has('dario:blood')) list.push(() => ask('dario', 'blood'));
    if (has('sergio') && has('dario') && !S.cigOffered) list.push(() => cigarette());
    if (has('dario') && has('sergio') && !S.didHumil?.has('dario')) list.push(() => humiliation('dario', 'sergio', 'DARIO: Sergio believes in nothing. He stays for the soup.', 'SERGIO: The soup is very good.'));
    if (has('walter') && has('gabri') && !S.didHumil?.has('walter')) list.push(() => humiliation('walter', 'gabri', 'WALTER: Twenty-one, and he sits by the fridge like a dog waiting for a door.', '(Gabri looks at his hands.)'));
    if (has('ines') && has('sergio') && !S.helped) list.push(() => helpRequest());
    if (has('sergio') && !S.primoStopped && G.flags.has('sergio-truth')) list.push(() => primoIntervenes());
    return list.length ? pick(list) : () => (G.ambient || G.line)(pick(['ANNA: More bread. Who wants more.', 'DARIO: Can you hear it tonight? Under the fog. Il Bianco is close.', 'MARTA: Another beam this week. Il Bianco does not wait for the wood to dry.', 'INES: Eat. Il Bianco fills the empty ones first.']));
  }
  // Somebody is humiliated in public. Defending them, laughing, or looking at your plate are all things you did.
  function humiliation(agg, vic, line, reply) {
    (S.didHumil = S.didHumil || new Set()).add(agg);
    G.line(line); G.line(reply);
    G.queueAction(() => offer('', '', [
      [`“Leave ${nm(vic)} alone.”`, () => { G.line(`TOBIA: Leave ${nm(vic)} alone.`); const seen = present().map(p => p.key); affect(vic, { t: 1.4 }); affect(agg, { g: 1.2 }, `You defended ${nm(vic)} against ${nm(agg)} at the table.`); if (S.rel[agg].grievance > 1.8 && (SOCIAL[agg]?.violence ?? 0) > .6) click(agg, `You shamed ${nm(agg)} in front of Il Primo, at the table, for a stranger.`); S.primoNotes.push('defend'); seen.forEach(k => { if (k !== agg && k !== vic && SOCIAL[k]?.protects?.includes(vic)) affect(k, { t: .5 }); }); }],
      ['Laugh.', () => { G.line('(You laugh. Two others laugh with you, a beat late.)'); affect(agg, { t: .6 }); affect(vic, { g: 1.2 }, `You laughed when ${nm(agg)} humiliated ${nm(vic)}.`); if (vic === 'gabri') click('gabri', 'You laughed with Walter when Walter called him a dog by the fridge. He had thought you were the one who looked at him.'); }],
      ['(Look at your plate.)', () => { affect(vic, { t: -.5 }); }]
    ], { timeout: 12, onTimeout: () => { affect(vic, { t: -.6 }); S.truths.push(`You said nothing when ${nm(agg)} humiliated ${nm(vic)}.`); } }));
  }
  function cigarette() {
    S.cigOffered = true;
    G.line('SERGIO: (He holds the pack out to you across the table.) Go on.');
    G.line('(Dario watches your hand. His face does something you cannot read.)');
    G.queueAction(() => offer('SERGIO', '', [['Take one.', () => { affect('sergio', { t: .8 }); affect('dario', { g: .5 }, 'You took a cigarette from Sergio in front of Dario.'); conflict('dario', 'sergio', 'Sergio offered you a cigarette'); }], ['“No, thanks.”', () => { affect('sergio', { t: -.2 }); affect('dario', { t: .2 }); }]], { timeout: 11, onTimeout: () => affect('sergio', { t: -.3 }) }));
  }
  // Helping is inconvenient: while you carry the pot, Sergio says the important thing.
  function helpRequest() {
    S.helped = true;
    G.line('INES: Tobia. The pot. I cannot lift it alone.');
    G.queueAction(() => offer('INES', '', [['Go and help her.', () => { affect('ines', { t: 1 }); S.gestures++; G.line('(You carry the pot. By the time you are back, Sergio is finishing something.) SERGIO: …and that is why the vents. Anyway.'); }], ['“In a minute.”', () => { affect('ines', { t: -.3 }); G.line('SERGIO: (low, to you) Listen. The cellar vents were taped from the inside. I have the report. Not here.'); G.flags.add('sergio-truth'); }]], { timeout: 10, onTimeout: () => affect('ines', { t: -.5 }) }));
  }
  // He stops a revelation, not to protect anyone: he wants to see what happens without it.
  function primoIntervenes() {
    S.primoStopped = true;
    G.line('SERGIO: The thing nobody says about the cellar is that the vents—');
    G.line('IL PRIMO: Not now, Sergio. (He does not raise his voice.) Let him find it.');
    G.line('(Sergio drinks. Nobody looks at anybody.)');
    S.truths.push('Il Primo stopped Sergio telling you about the vents. He wanted you to find it yourself.');
  }
  function exclusion() {
    const ps = present().filter(p => p.key !== 'primo'); if (!ps.length) return 0;
    return ps.filter(p => standing(p.key) <= -1).length / ps.length + S.refused * .1;
  }
  // What Il Primo says, now and then: he knows, and does not say how.
  function primoAside() {
    const n = S.primoNotes;
    if (n.includes('chair-aurelio') && !S.pa1) { S.pa1 = true; return 'You sat in a chair tonight. I was not watching you. I was watching who watched you. '; }
    if ((n.includes('earplugs-take') || n.includes('earplugs-look')) && !S.pa2) { S.pa2 = true; return 'You have been near my earplugs. Keep them, if you like. I hear perfectly well without them; that is the problem. '; }
    if (n.includes('defend') && !S.pa3) { S.pa3 = true; return 'You defended someone at dinner. Generous. Now two people will remember it, and one of them will not forgive it. '; }
    if (S.heardTold.length >= 3 && !S.pa4) { S.pa4 = true; return 'They talk about you when you are in the other room. I do not join in. I only listen to what changes in the telling. '; }
    return '';
  }

  function inKitchen() { const p = playerPos(); return G.zone() === 'home' && p.x < -4.6 && p.z < -4.9; }

  // ---- arriving, doors, gaze, barks --------------------------------------------------
  function onEnterZone(name) {
    if (R.motives) { stalkersOnEnter(name); trapsOnEnter(name); vio().onEnter(name); }
    if (name !== 'home') { if (S.seated) S.seated = null; closeUI(); return; }
    buildWorld(); bowlVisit();
    const cold = present().filter(p => p.key !== 'primo' && standing(p.key) <= -1).length;
    if ((now() - S.lastRumourAt < 120 && S.heardTold.length) || cold >= 4) {
      S.allLookUntil = now() + 3.2; S.talkStop = now();
      setTimeout(() => (G.ambient || G.line)(pick(['(The talk stops when you come in. Somebody puts a glass down. After a while, the weather.)', '(A conversation by the stove ends in the middle of a word.)', '(Everyone is suddenly busy with their plates.)'])), 600);
      tense(.15);
    }
    if (S.frameAt && !S.framed && now() > S.frameAt) frame();
  }
  // The earplugs come back — at your place. Someone has told a different version.
  function frame() {
    const E = S.belong.earplugs; if (!E || E.state !== 'gone') return;
    S.framed = true; putAt(E, myPlace().add(new THREE.Vector3(.12, 0, -.05)), 'mine'); E.state = 'here';
    S.truths.push('Marta put the earplugs at your place. When Dario asked her, she said she had seen you with them.');
    affect('dario', { g: 1.2 }, 'Marta told Dario she had seen you with Il Primo’s earplugs (she had taken them herself).');
    conflict('dario', 'tobia', 'the earplugs');
  }
  function doorGate(item) {
    if (R.armed?.kind === 'cellar' && G.zone() === 'cellar') { G.line('(The hatch will not lift. Something heavy is on it.)'); tense(.1); return true; }
    if (item.destination !== 'home' || G.zone() === 'home') return false;
    const cold = keys.filter(k => standing(k) <= -1.2).length;
    if (cold < (S.vegliaAgainst ? 3 : 5)) return false;
    if (now() < S.doorAt) { G.line('(Nothing. The bolt does not move.)'); return true; }
    if (S.doorWarned && now() - S.doorWarned < 200) return false;
    S.doorWarned = now(); S.doorAt = now() + 9; tense(.25);
    const friend = keys.filter(k => standing(k) >= 1).sort((a, b) => standing(b) - standing(a))[0];
    G.line('(The door is shut. You hear the bolt go across on the other side. Then nothing.)');
    setTimeout(() => G.line(friend ? `(After a long time the bolt slides back. ${nm(friend)} opens the door and goes back in without a word.)` : '(After a long time the bolt slides back by itself. Nobody is behind it.)'), 8200);
    return true;
  }
  function gazeFor(npc) {
    const k = npc.socialKey; if (!k || G.zone() !== 'home') return null;
    if (now() < S.allLookUntil) return 1;
    if (k === 'primo') return S.gather.active ? 1 : null;
    const st = standing(k), p = { npc };
    if (st <= -1) return playerLooksAt(p) ? 0 : 1;         // they look at you only when you are not looking
    if (st >= 1.5) return null;
    return null;
  }
  function barkFor(npc) {
    const k = npc.socialKey, s = SOCIAL[k]; if (!s) return null;
    { const m = live(k); if (m && m.hidden && Math.random() < .7) return pick(s.warm); }
    const st = standing(k);
    if (st <= -2.2) return `(${nm(k)} does not answer.)`;
    if (st <= -1) return pick(s.cold);
    if (st >= 1.5 && Math.random() < .6) return pick(s.warm);
    return null;
  }
  // Talking to someone who has gone cold: nobody answers.
  function dialogueGate(npc) {
    const k = npc.socialKey; if (!k || k === 'primo') return null;
    if (npc._skipGate) { npc._skipGate = false; return null; }
    if (requestGate(npc)) return 'handled';
    const give = returnTo(k);
    if (give) { offer(UP(k), '', [[`Give back the ${({ photo: 'photograph', keys: 'keys', earplugs: 'earplugs' })[give]}.`, () => { S.carried.delete(give); const B = S.belong[give]; B.state = 'returned'; gesture(give + '-return'); G.line(`${UP(k)}: ${give === 'photo' ? '(He takes it without looking at it and puts it inside his jacket.)' : '(A look you cannot read.) Where were they.'}`); }], ['Say nothing about it.', () => {}]]); return 'handled'; }
    if (standing(k) <= -2.2 && npc.talkedOnce) return pick([`(${nm(k)} does not answer. ${pick(['They keep eating.', 'They look past you.', 'They get up and go to the sink.'])})`, `(You ask. ${nm(k)} turns to say something to somebody else.)`]);
    return null;
  }
  function onDialogueChoice(npc) { const k = npc.socialKey; if (!k) return; S.lastTalkAt = now(); vio().noteTalk?.(k); errandTalk(k); S.gestures += .5; witnesses(playerPos(), { speech: true }).forEach(w => { if (w !== k && SOCIAL[w]?.loyalty > .8 && standing(k) < 0) affect(w, { g: .15 }); }); }

  // ---- confidences: what people told Tobia, and who heard them tell it ---------------
  function watchFlags() {
    const F = G.flags;
    const conf = [['remo-confessed', 'franco', 'aurelio'], ['sergio-truth', 'sergio', 'report'], ['pino-told-go', 'pino', 'road']];
    for (const [flag, from, topic] of conf) if (F.has(flag) && !S.flagsSeen.has(flag)) {
      S.flagsSeen.add(flag); const heard = witnesses(playerPos(), { speech: true }).filter(k => k !== from);
      S.confid[topic] = { from, heard, t: now() };
      heard.forEach(k => { if (SOCIAL[k]?.loyalty > .7) { conflict(k, from, `${nm(from)} told you about ${topic === 'aurelio' ? 'Don Aurelio' : 'the vents'}`); affect(k, { g: .4 }, `${nm(k)} overheard ${nm(from)} confide in you.`); } });
    }
  }

  // ---- the end: it emerges --------------------------------------------------------------
  function computeEnding() {
    if (S.ending) return S.ending;
    const ps = keys.filter(k => k !== 'primo');
    const avg = ps.reduce((a, k) => a + standing(k), 0) / ps.length, hostile = ps.filter(k => standing(k) <= -1).length;
    const protector = ps.find(k => standing(k) >= 2);
    const conflictN = Object.values(S.between).reduce((a, b) => a + b, 0) + R.dead.size * 1.5;
    const deaths = [...R.dead].map(k => R.log.find(l => l.k === k && /\./.test(l.text) && S.truths.includes(l.text))?.text).filter(Boolean);
    const keysHeld = S.carried.has('keys') || G.flags.has('pino-left-alive');
    const left = S.promised && !G.flags.has('took-' + S.promised) ? S.promised : (ps.find(k => standing(k) >= 2.2 && SOCIAL[k].care > .5) || null);
    const entangle = S.gestures + S.answers * .8;
    const L = [];
    const causes = (filter) => ps.flatMap(k => S.rel[k].causes.filter(filter || (() => true)).map(c => ({ ...c, k }))).sort((a, b) => b.w - a.w);
    let E;
    if ((avg <= -.8 && hostile >= 5 && !protector) || S.placeDenied && hostile >= 4) {
      L.push(...causes().slice(0, 5).map(c => c.text)); if (S.placeDenied) L.push('By the last dinner there was no place set for you. Nobody had decided it out loud.'); if (S.refused) L.push(`You did not come to the table ${S.refused === 1 ? 'once' : S.refused + ' times'}.`);
      E = { id: 'exclusion', title: 'The Exclusion', small: 'ENDING · THE EXCLUSION', copy: 'Sunday came. Pino and Walter brought the cars round to the lane and everybody got in. Walter counted the seats twice, out loud, and both times the number came out one short. Nobody needed to raise a hand to you. The cars simply left, and the fog closed behind the tail-lights, and the porch lamp went out on a timer nobody had set.', voice: 'Nobody hunted you. Nobody had to.', choice: 'preserve', finale: [[1.2, 'Voice: Sunday. The cars on the lane, engines running.'], [8.5, 'Walter: That is everyone.'], [14.5, 'Tobia: I am on the porch. I am standing right here.'], [20.5, 'Tobia: The tail-lights go. The lamp goes out.']] };
    } else if (conflictN >= 3) {
      L.push(...deaths); const cs = S.conflicts.slice(-5).map(c => `${nm(c.a)} turned against ${c.b === 'tobia' ? 'you' : nm(c.b)}: ${c.why}.`); L.push(...cs);
      E = { id: 'disintegration', title: 'The Disintegration', small: 'ENDING · THE DISINTEGRATION', copy: 'It did not end in the cellar. It ended in the kitchen, the yard, the lane: people who had shared a table for years stopped speaking, then stopped sleeping in the same house. Franco left at night. Dario locked himself in with the record. Somebody hurt somebody in the barn and nobody would say who. You watched it come apart along the lines you had drawn without knowing you were drawing them.', voice: 'You did not break them. You only repeated things.', choice: 'expose' };
    } else if (keysHeld && left) {
      L.push(`You had ${S.carried.has('keys') ? 'Walter’s keys' : 'a seat in Pino’s van'}.`, `${nm(left)} ${S.promised === left ? 'had asked you to take them, and you had said yes' : 'trusted you more than anyone in the house'}.`, ...causes().slice(0, 3).map(c => c.text));
      E = { id: 'abandonment', title: 'The Abandonment', small: 'ENDING · THE ABANDONMENT', copy: `You drove before dawn and did not look back, the way Pino said. You were three villages away before you thought of ${nm(left)}. You told yourself there had not been room. There had been room. Later you would read that the farmhouse had been found empty, except for one person, and the name was ${nm(left)}.`, voice: 'You survived. Someone paid for the seat.', choice: 'preserve' };
    } else if (entangle < 6) {
      L.push('You touched almost nothing. You answered almost nothing.', ...S.truths.slice(0, 4));
      E = { id: 'departure', title: 'The Departure', small: 'ENDING · THE DEPARTURE', copy: 'The fog lifted for an hour on the Monday and you walked down the lane to the provinciale, and a bus came, and you got on it. You never understood what had happened in the house, or whether anything had. Il Primo was on the porch when you left. He raised his hand, not to wave: to keep the light out of his eyes.', voice: 'An escape is not a victory. He is still there.', choice: 'preserve' };
    } else {
      L.push(...causes().slice(0, 3).map(c => c.text), ...S.truths.slice(-4));
      if (!L.length) L.push('Nothing you did was decisive. Everything you did was noticed.', 'Il Primo arranged the table every evening, and then put his earplugs in.');
      E = { id: 'witness', title: 'The Witness', small: 'ENDING · THE WITNESS', copy: 'You stayed until the end. You saw every chair empty, one by one, and every reason, and you understood at last that Il Primo had not done anything. He had arranged who sat where, and when the bread was cut, and who was asked which question in front of whom. Then he put his earplugs in and waited. He obtained exactly what he wanted without once having to act.', voice: 'He did not need a monster. He had people.', choice: 'fill' };
    }
    if (S.heardTold.some(h => h.worse)) L.push('Somebody had been telling your story differently. You heard part of it once, by the stove.');
    E.ledger = [...new Set(L)].slice(0, 8);
    S.ending = E; return E;
  }


  // ===================================================================================
  // v24 — REQUESTS, PROMISES, MOTIVES. THE CULT EATS ITSELF.
  // Nobody hunts Tobia. People come to him with things they cannot do alone: a thermos, a
  // van, a lie, an hour in the cellar. Each of them has a reason for choosing him, a fear,
  // and an idea of what his answer will prove. Accepting can betray one person; refusing
  // can betray another; doing nothing is read as something. Violence exists only where one
  // particular person has one particular reason, and it happens only in that person's own
  // place: Ines's cup, Gabri's fridge light, Walter's charges, Franco's board, Dario's cellar.
  // Every one of those moments can be prevented, by something that person needed.
  // ===================================================================================
  const R = { reqs: {}, active: null, beckon: null, cd: 45, promises: [], motives: {}, dead: new Set(), carry: new Set(), flags: new Set(), log: [], npc: {}, moves: [], timers: [], van: null, rotorIn: true, rotorBy: null, scene: null };
  S.req = R;
  const has = (f) => R.flags.has(f), set = (f) => R.flags.add(f);
  const zoneOf = (name) => G.zones()[name];
  const say = (k, t) => G.line(k ? `${UP(k)}: ${t}` : `(${t})`);
  const me = (t) => G.line('TOBIA: ' + t);
  const note = (k, text) => R.log.push({ k, text, at: now() });
  const later = (sec, fn) => R.timers.push({ at: now() + sec, fn });
  function ch(opts, { timeout = 16, silence = null, leave = null, title = '' } = {}) { G.queueAction(() => offer(title, '', opts, { timeout, onTimeout: silence || (() => {}), leave: leave || silence })); }
  function npcOf(k) { if (k === 'primo') return G.firstNpc(); const p = G.people().find(x => x.key === k); if (p) R.npc[k] = p.npc; return R.npc[k] || null; }
  function alive(k) { if (R.dead.has(k)) return false; const n = npcOf(k); return !!n && (!n.fate || n.fate === 'present' || n.fate === 'queued'); }
  function sameZone(n) { const Z = zoneOf(G.zone()); return n && n.object.visible && Z && n.object.parent === Z.group; }
  function near(k, r) { const n = npcOf(k); if (!sameZone(n)) return false; const o = n.object.getWorldPosition(new THREE.Vector3()), p = playerPos(); return Math.hypot(o.x - p.x, o.z - p.z) < r; }
  function alone(r = 5, except = []) { return !present().some(p => !except.includes(p.key) && dist2(p) < r); }
  // bodies: people leave the table and go somewhere you can see them go
  function keepHome(n) { if (!n._home) n._home = { x: n.object.position.x, z: n.object.position.z, y: n.object.position.y, r: n.object.rotation.y, seated: !!n.seated, parent: n.object.parent }; }
  function returnHome(n) { if (n?._chairMoved) { const c = n._chairMoved, r = c.userData.rest; if (r) c.position.set(r.x, 0, r.z); if (n._crowd?.chairR0 !== undefined) c.rotation.y = n._crowd.chairR0; n._chairMoved = null; } if (n) n._crowd = null; const h = n._home; if (!h) return; if (n.object.parent !== h.parent) { n.object.parent?.remove(n.object); h.parent.add(n.object); } n.object.position.set(h.x, h.y, h.z); n.object.rotation.y = h.r; n.seated = h.seated; n.walking = false; n.object.visible = true; n.borrowed = false; n.lookAt = null; }
  function sendTo(k, zoneName, x, z, yaw) { const n = npcOf(k); if (!n) return; keepHome(n); const zg = zoneOf(zoneName).group; if (n.object.parent !== zg) { n.object.parent?.remove(n.object); zg.add(n.object); } n.object.position.set(x, 0, z); n.object.rotation.y = yaw; n.seated = false; n.posed = false; n.walking = false; n.object.visible = true; n.borrowed = zoneName !== 'home'; }
  function walkTo(k, path, then) { const n = npcOf(k); if (!n) return; keepHome(n); const fromChair = !!n.seated && n.object.parent === zoneOf('home')?.group; path = fromTable(n, path); n.seated = false; n.posed = false; R.moves = R.moves.filter(m => m.k !== k); if (fromChair) { n._crowd = { v: 0, t: 0 }; } R.moves.push({ k, n, path: path.slice(), then, rise: fromChair ? 0 : null }); }
  // Leaving people approach the front door from one side (x ±1.15, z 6.7), out of the line
  // of the doorway, and only step through it when Tobia is not standing there. The last two
  // waypoints are flagged 'door' so the walker loop can hold them at the side point.
  function leaveHouse(k, then) { const n = npcOf(k); if (!n) return; const o = n.object.position, side = aisleX(o.x), sx = o.x < 0 ? -1.15 : 1.15; walkTo(k, [...(o.z < 5 && o.x < -4 ? [[side, o.z], [side, 6.5]] : []), [sx, 6.7], [0, 7.9, 'door'], [0, 8.7, 'door']], () => { n.object.visible = false; n.borrowed = true; then?.(); }); }
  function doorwayOccupied() { if (G.zone() !== 'home') return false; const p = playerPos(); return Math.abs(p.x) < 1.5 && p.z > 5.9 && p.z < 9.2; }
  // a member dies, and everyone has to live at the same table with it
  function memberDies(k, line, journalText) {
    if (R.dead.has(k)) return; R.dead.add(k); const n = npcOf(k);
    if (n) { n.fate = 'dead'; const L = G.home().interactables, i = L.indexOf(n); if (i >= 0) L.splice(i, 1); if (n.object.visible && G.body) G.body(n); else n.object.visible = false; }   // v60: the body stays where it fell
    S.truths.push(journalText); note(k, journalText);
    if (G.zone() === 'home') G.line(line); else later(1, () => { R.pendingNews = (R.pendingNews || []).concat(line); });
    G.journal({ id: 'dead-' + k, title: `${nm(k)}`, description: journalText, kind: 'the table', zone: 'home' });
    keys.forEach(x => { if (x !== k && !R.dead.has(x)) affect(x, { f: .3 }); });
    tense(.35);
  }
  // ---- motives: one person, one reason, one place -----------------------------------
  const PLACE = { cup: 'ines', fridge: 'gabri', lead: 'walter', cleaver: 'franco', cord: 'dario' };
  function motive(k, kind, why, hidden = false) {
    if (R.dead.has(k) || R.motives[k]?.alive) return;
    if (kind === 'cleaver') kind = 'knife';
    const prev = R.motives[k];
    R.motives[k] = { k, kind, why, hidden, alive: true, born: now(), placed: false, v: prev?.v && prev.v.stage === 'after' ? { stage: 'carry', t: 0 } : undefined, retries: prev?.retries || 0 };
    S.truths.push(`${nm(k)} decided you had to disappear. ${why}`); note(k, why);
    onDecided(k, R.motives[k]);
    S.plotAt = Math.min(S.plotAt || 1e9, now() + 240);   // v39: the whisper and the knife come first; the table plot only much later
    if (R.napkins && alive('livia')) later(30, () => napkin(k, kind));
  }
  function defuse(k, how) { const m = R.motives[k]; if (!m || !m.alive) return; m.alive = false; m.defused = how; S.truths.push(how); note(k, how); const n = npcOf(k); if (n) { n.hunting = false; if (m.hunt) offH(m); if (m.placed || m.hunt) returnHome(n); } }
  function live(k) { const m = R.motives[k]; return m && m.alive && !R.dead.has(k) ? m : null; }
  function napkin(k, kind) {
    const words = { cup: 'not the cup', fridge: 'not in the fridge light', lead: 'do not hold anything for him', cleaver: 'he is asking to be asked', cord: 'do not kneel' }[kind] || 'do not be alone. do not go where they send you';
    S.napkinText = `(A napkin at your place, Livia's small capitals:) ${nm(k).toUpperCase()} — ${words}`;
    if (G.zone() === 'home') G.line(S.napkinText); else R.pendingNews = (R.pendingNews || []).concat(S.napkinText);
  }
  // ---- the request engine -------------------------------------------------------------
  // Someone catches Tobia's eye. They do not come to him from nowhere: he has to go to them,
  // or let them come across the room. Ignoring them is an answer too.
  // v28: the van stands in the yard from the first time Tobia has been inside the house (never in the
  // opening walk); it only becomes something to open once Pino has mentioned it.
  function yardVanOn() { if (!R.van || R.van.visible || R.vanGone) return; R.van.visible = true; const Z = zoneOf('road'); R.van.updateWorldMatrix(true, true); const b = new THREE.Box3().setFromObject(R.van); R.vanSolid = { minX: b.min.x + .05, maxX: b.max.x - .05, minZ: b.min.z + .05, maxZ: b.max.z - .05 }; Z.solids.push(R.vanSolid); }
  function yardVanOff() { R.vanGone = true; if (R.van) R.van.visible = false; const Z = zoneOf('road'), i = R.vanSolid ? Z.solids.indexOf(R.vanSolid) : -1; if (i >= 0) Z.solids.splice(i, 1); }
  function showVan() { if (!R.van || R.vanOpen) return; R.vanOpen = true; yardVanOn(); zoneOf('road').interactables.push(R.vanEntry); }
  function beckon(id) {
    if (id === 'pino') showVan();
    const q = REQ[id]; R.reqs[id] = Object.assign(R.reqs[id] || {}, { state: 'beckon', at: now() }); if (id === 'skull' && !R.reqs[id].given) Object.assign(R.reqs[id], { given: true, nature: 'errand', causes: [], snapAt: -1e9 }); R.beckon = { id, k: q.k, t: 0 };
    if (q.arranged && alive('primo')) say('primo', q.arranged);
    say(null, q.beckon); S.beckonK = q.k;
  }
  function startTalk(id) { S.lastTalkAt = now(); if (PRIVATE[REQ[id]?.k] && id === REQ[id].k && !R.priv) { privateWalk(id); return; } R.beckon = null; S.beckonK = null; R.active = id; R.reqs[id].state = 'talk'; const q = REQ[id]; G.attend?.(() => headK(q.k), { dur: 2.2, fov: 60, tag: 'talk-face' }); q.talk(); }
  function endTalk(id, outcome) { if (R.priv && R.priv.id === id) { const k = R.priv.k; R.priv = null; later(3, () => walkBackHome(k)); } if (R.reqs[id]) { R.reqs[id].state = 'done'; R.reqs[id].outcome = outcome; } if (R.active === id) R.active = null; R.cd = 70 + Math.random() * 40; tableReact(id, outcome); }
  function promise(id, k, text, check) { R.promises.push({ id, k, text, check, state: 'open', at: now() }); }
  const REQ = {
    // INES — the thermos. Why Tobia: Gabri refuses everything from her and wants to be seen by
    // the new one. What she wants: him to sleep, and, she will not say it, to go gently. What she
    // fears: that he will go badly, alone, at night. What his answer proves: that he is one of the warm ones.
    thermos: { k: 'ines', arranged: 'Ines would like a word with you. In the kitchen, I think.', beckon: 'Ines, by the stove, holds up a thermos and looks at you. Then at the fridge, where Gabri sits.',
      ready: () => S.introDone && now() > 90 && alive('ines') && alive('gabri'),
      talk() {
        G.attend?.(() => headK('ines'), { dur: 2.6, fov: 60, tag: 'ines-face' });
        say('ines', '(She looks at the fridge, where Gabri sits, and back at you.) From you he would take it.');
        G.queueAction(() => offerThermos());
      } },
    // ANNA — the place. Why Tobia: a stranger does not carry her husband's memory; anyone else
    // sitting there would be taking his place. Fear: the table noticing. Proves: that she may stop.
    anna: { k: 'anna', beckon: 'Anna, ladle in hand, nods you over to the far end of the table, where the full bowl is.',
      ready: () => S.introDone && now() > 150 && alive('anna') && !R.active,
      talk() {
        say('anna', '(Her hand rests by the rim of the bowl, not quite touching it.) Four winters.');
        say('anna', 'You didn’t know him. Eat it. All of it.');
        ch([
          ['“All right. Tonight.”', () => { me('All right. Tonight.'); set('anna-asked'); affect('anna', { t: .6 }); promise('anna', 'anna', 'eat from her husband’s bowl', () => has('anna-kept') ? 'kept' : null); endTalk('anna', 'accepted'); }],
          ['“What happened to him?”', () => { me('What happened to him?'); say('anna', 'He walked out to the canal on a Tuesday. (She looks at the trowel on the dresser and then away from it.) The trowel came home. He didn’t.');
            ch([['“I’ll sit there.”', () => { me('I’ll sit there.'); set('anna-asked'); promise('anna', 'anna', 'eat from her husband’s bowl', () => has('anna-kept') ? 'kept' : null); endTalk('anna', 'accepted'); }], ['“I can’t take a dead man’s place.”', () => { me('I can’t take a dead man’s place.'); say('anna', 'Nobody can. That’s the trouble.'); affect('anna', { t: -.4, g: .6 }, 'You would not sit in Anna’s husband’s place. She will fill the bowl for another forty years, if she lives that long.'); endTalk('anna', 'refused'); }]]); }],
          ['“Ask Franco. He drinks your coffee every morning.”', () => { me('Ask Franco. He drinks your coffee every morning.'); say('anna', '(Something crosses her face that is almost a laugh.) Franco. (She goes back to the pot without answering.)'); conflict('anna', 'franco', 'you said Franco should take her husband’s place'); affect('franco', { g: .4 }); endTalk('anna', 'redirected'); }],
          ['“No.”', () => { me('No.'); affect('anna', { t: -.5, g: .5 }, 'You said no to Anna.'); endTalk('anna', 'refused'); }]
        ], { silence: () => { say(null, 'Anna waits. Then she ladles the soup into his bowl, as always.'); endTalk('anna', 'silent'); } });
      } },
    // PINO — the way out. Why Tobia: because if someone is in the passenger seat he cannot turn
    // back at the combine; because Tobia is not one of them yet. Fear: turning back a third time.
    // Proves: that he is not the only one who wants to live. Implicated: Gabri (who talks), Dario.
    pino: { k: 'pino', beckon: 'Pino jerks his head at the door. Outside, the van in the yard is ticking as it cools.',
      ready: () => S.gather.n >= 1 && alive('pino') && !G.flags.has('pino-left-alive'),
      talk() {
        say('pino', '(He does not come out from under the bonnet.) Sunday they play the record. I won’t be in the room.');
        say('pino', '(He wipes his hands, slowly, finger by finger.) The passenger seat. After dinner. Not a word to Dario.');
        const yes = () => { set('pino-yes'); affect('pino', { t: 1.4 }); note('pino', 'You told Pino you would come with him.'); promise('pino', 'pino', 'meet him at the van after dinner', () => has('van-came') ? 'kept' : has('pino-gone') || has('pino-turned') ? 'broken' : null); endTalk('pino', 'accepted'); };
        ch([
          ['“Yes. I’ll come.”', () => { me('Yes. I’ll come.'); say('pino', '(He breathes out like a man putting down a load.) After dinner. Don’t pack. Packing is how they know.'); yes(); }],
          ['“Why me?”', () => { me('Why me?'); say('pino', 'Because in a week you’d say no.'); ch([['“All right.”', () => { me('All right.'); yes(); }], ['“Then I’m saying no now.”', () => { me('Then I’m saying no now.'); say('pino', 'Right. (He looks at the door a long time.)'); affect('pino', { t: -.3 }); set('pino-no'); endTalk('pino', 'refused'); }]]); }],
          ['“Only if Gabri comes too.”', () => { me('Only if Gabri comes too.'); say('pino', 'He’ll have told Ines before we reach the gate. (A long pause.) …Fine. You tell him. Not me.'); set('pino-yes'); set('pino-gabri'); affect('pino', { t: .6 }); promise('pino', 'pino', 'meet him at the van after dinner', () => has('van-came') ? 'kept' : has('pino-gone') || has('pino-turned') ? 'broken' : null); endTalk('pino', 'bargained'); }],
          ['“I can’t.”', () => { me('I can’t.'); say('pino', 'No. Nobody can. That’s how it works here.'); affect('pino', { t: -.4 }); set('pino-no'); endTalk('pino', 'refused'); }],
          ['“Let me think about it.”', () => { me('Let me think about it.'); say('pino', 'Think fast.'); set('pino-maybe'); endTalk('pino', 'postponed'); }]
        ], { silence: () => { say(null, 'Pino nods as if you had said no, and goes back in.'); set('pino-no'); endTalk('pino', 'silent'); } });
      } },
    // WALTER — the count. Why Tobia: Pino would hear Walter at the van; a stranger nobody watches.
    // What he wants: a task done properly, fourteen on Sunday, because Il Primo said fourteen. Fear:
    // the afternoon after, with nothing to measure. Proves: that Tobia can be given weight.
    walter: { k: 'walter', beckon: 'Walter is at the dresser, coiling a measuring tape. He looks at you and then at the door Pino went out of.',
      ready: () => R.reqs.pino?.state === 'done' && alive('walter') && alive('pino') && !G.flags.has('pino-left-alive'),
      talk() {
        say('walter', '(He lets the tape snap back into its case.) Fourteen, on Sunday. Pino is out at that van every night.');
        say('walter', 'Under the bonnet. The black cap. It lifts straight out. He would let you near.');
        const agree = () => { set('walter-yes'); affect('walter', { t: 1 }); note('walter', 'You agreed to take the rotor out of Pino’s van for Walter.'); promise('walter', 'walter', 'take the rotor arm out of Pino’s van', () => R.rotorBy === 'tobia' ? 'kept' : has('pino-gone') || has('van-came') ? 'broken' : null); endTalk('walter', 'accepted'); };
        ch([
          ['“All right.”', () => { me('All right.'); say('walter', 'Good hands. (He means it as the highest thing he can say.)'); agree(); }],
          ['“Why does it matter to you?”', () => { me('Why does it matter to you?'); say('walter', 'Because he asked me. Because it’s a task. (He looks at his hands.) I’m good at tasks. Afterwards there’s nothing.'); ch([['“I’ll do it.”', () => { me('I’ll do it.'); agree(); }], ['“Find another task.”', () => { me('Find another task.'); affect('walter', { t: -.5 }); set('walter-no'); endTalk('walter', 'refused'); }]]); }],
          ['“I’ll watch him instead. If he goes, I’ll tell you.”', () => { me('I’ll watch him instead. If he goes, I’ll tell you.'); say('walter', '(He thinks about it like a load calculation.) …Before he goes. Not after.'); set('walter-inform'); affect('walter', { t: .5 }); promise('walter', 'walter', 'tell him before Pino left', () => has('told-walter') ? 'kept' : has('pino-gone') || has('van-came') ? 'broken' : null); endTalk('walter', 'bargained'); }],
          ['“No.”', () => { me('No.'); say('walter', 'Then I’ll do it myself. (No anger. A man adjusting a plan.)'); set('walter-no'); endTalk('walter', 'refused'); }]
        ], { silence: () => { say('walter', 'All right. I’ll do it myself.'); set('walter-no'); endTalk('walter', 'silent'); } });
      } },
    // GABRI — take me with you. He heard Pino through the wall. Why Tobia: Tobia looked at him.
    // Fear: being left in the fridge light. Proves: that someone chose him. Contradicts Pino.
    gabri: { k: 'gabri', beckon: 'Gabri, at the fridge, is looking at you. He taps the chair beside him: come.',
      ready: () => (has('pino-yes') || has('pino-maybe')) && alive('gabri') && !has('gabri-asleep'),
      talk() {
        say('gabri', '(fast, low) I heard Pino. Take me. I won’t talk.');
        ch([
          ['“Yes. You’re coming.”', () => { me('Yes. You’re coming.'); say('gabri', '(He laughs, then puts his hand over his mouth.) Nobody’s ever—. Okay. Okay.'); set('gabri-promised'); affect('gabri', { t: 2 }); promise('gabri', 'gabri', 'take him with you', () => has('gabri-came') ? 'kept' : has('tobia-left') ? 'broken' : null); endTalk('gabri', 'accepted'); }],
          ['“There’s no room.”', () => { me('There’s no room.'); say('gabri', 'There’s always room for the thing nobody looks at.'); affect('gabri', { t: -.8, g: .8 }, 'You told Gabri there was no room for him.'); endTalk('gabri', 'refused'); }],
          ['“Ask Pino yourself.”', () => { me('Ask Pino yourself.'); say('gabri', 'Okay. (He is already standing up.)'); later(25, () => { if (alive('pino') && !has('pino-gone')) { set('pino-exposed'); affect('pino', { g: 1.4, t: -1 }, 'Gabri came to Pino asking to be taken. Pino knew who had told him.'); say('pino', '(from the hall, to Gabri) Who told you? (Then, seeing you:) Right.'); set('pino-turned-plan'); } }); endTalk('gabri', 'redirected'); }],
          ['“I’m not going anywhere.”', () => { me('I’m not going anywhere.'); say('gabri', 'Liar. (He smiles.) It’s fine. Everyone lies to me. It’s like a compliment.'); set('gabri-lied'); endTalk('gabri', 'lied'); }]
        ], { silence: () => { say('gabri', '(He turns back to the fridge.) Right. The light’s enough for one.'); affect('gabri', { g: .5 }); endTalk('gabri', 'silent'); } });
      } },
    // FRANCO — the account. Why Tobia: he is the only other person who knows. Fear: Dario; being
    // the next figure on Marta's beam. Proves: that Tobia will protect him. Implicated: Sergio.
    franco: { k: 'franco', beckon: 'Franco wipes down the board with the flat of his hand, and without looking up says your name.',
      ready: () => S.gather.n >= 1 && alive('franco') && alive('sergio') && alive('dario'),
      talk() {
        if (!G.flags.has('remo-confessed')) { say('franco', '(His thumb goes along the edge of the board.) The north latch. The priest wired it. I held the door.'); G.flags.add('remo-confessed'); }
        else say('franco', '(low) That thing I told you. About the priest and the latch.');
        say('franco', 'When Dario asks who told you, say Sergio. Sergio he forgives.');
        ch([
          ['“All right. I’ll say Sergio.”', () => { me('All right. I’ll say Sergio.'); set('franco-asked'); set('franco-lie-yes'); affect('franco', { t: 1.4 }); note('franco', 'You agreed to tell Dario that Sergio told you about Aurelio.'); promise('franco', 'franco', 'tell Dario it was Sergio', () => has('named-sergio') ? 'kept' : has('named-franco') ? 'broken' : null); endTalk('franco', 'accepted'); }],
          ['“Why would Dario hurt you?”', () => { me('Why would Dario hurt you?'); say('franco', 'Because I held the door for the priest, and Dario thinks the priest is a saint. Since I was fifteen I’ve been cutting meat so my hands would have something else to remember.'); set('franco-asked');
            ch([['“I’ll say Sergio.”', () => { me('I’ll say Sergio.'); set('franco-lie-yes'); affect('franco', { t: 1.2 }); promise('franco', 'franco', 'tell Dario it was Sergio', () => has('named-sergio') ? 'kept' : has('named-franco') ? 'broken' : null); endTalk('franco', 'accepted'); }], ['“I’ll say I don’t remember.”', () => { me('I’ll say I don’t remember.'); say('franco', 'He’ll hear my name in that.'); set('franco-forget'); endTalk('franco', 'bargained'); }], ['“I won’t put it on Sergio.”', () => { me('I won’t put it on Sergio.'); say('franco', '(He goes back to the board.) No. You’d rather put it on me.'); affect('franco', { g: .8, f: .6 }, 'You would not lie for Franco.'); endTalk('franco', 'refused'); }]]); }],
          ['“I won’t lie for you.”', () => { me('I won’t lie for you.'); say('franco', 'Then don’t. (The cleaver comes down very evenly.) Just remember I asked.'); set('franco-asked'); affect('franco', { g: .8, f: .6 }, 'You would not lie for Franco.'); endTalk('franco', 'refused'); }],
          ['“I’ll say I don’t remember.”', () => { me('I’ll say I don’t remember.'); say('franco', 'He’ll hear my name in that.'); set('franco-asked'); set('franco-forget'); endTalk('franco', 'bargained'); }]
        ], { silence: () => { say('franco', '(He lets it go, the way he lets his jokes go.)'); set('franco-asked'); endTalk('franco', 'silent'); } });
      } },
    // IL PRIMO, then DARIO — the cellar. Il Primo offers the opportunity; Dario asks. Why Tobia:
    // the others stopped looking at Dario years ago, and Tobia bleeds. What Dario wants: to be
    // completed by Il Bianco with someone watching. Fear: that nobody will look when it matters.
    dario: { k: 'dario', arranged: 'Dario has asked for the cellar tonight. He wants to listen to the record with nothing in his ears. He shouldn’t be alone. I would not hear anything useful.', beckon: 'Dario stands in the hall by the cellar hatch, hands folded, waiting for you to notice him.',
      ready: () => S.gather.n >= 2 && alive('dario') && (S.asked?.has('dario:aurelio') || S.gather.n >= 3),
      talk() {
        say('dario', '(He looks at the hatch, not at you.) Sit with me down there. After dinner.');
        say('dario', '(He touches his own upper lip, where yours bleeds.) Someone should see it.');
        ch([
          ['“I’ll come.”', () => { me('I’ll come.'); say('dario', '(For a second he looks nineteen.) Thank you.'); set('dario-yes'); affect('dario', { t: 1.5 }); promise('dario', 'dario', 'sit with him in the cellar', () => has('cellar-came') ? 'kept' : has('cellar-over') ? 'broken' : null); endTalk('dario', 'accepted'); }],
          ['“Don’t do it, Dario.”', () => { me('Don’t do it, Dario.'); say('dario', 'Everyone says that. Nobody says I’ll watch.'); affect('dario', { g: .6 }, 'You told Dario not to do it, instead of saying you would watch.'); set('dario-no'); endTalk('dario', 'refused'); }],
          ['“Only if Sergio comes too.”', () => { me('Only if Sergio comes too.'); say('dario', 'Sergio would smoke on the stairs and laugh. (Coldly.) Forget I asked.'); affect('dario', { g: .5 }); conflict('dario', 'sergio', 'you wanted Sergio to watch Dario'); set('dario-no'); endTalk('dario', 'bargained'); }],
          ['“No.”', () => { me('No.'); affect('dario', { g: .7 }, 'You would not sit with Dario.'); set('dario-no'); endTalk('dario', 'refused'); }]
        ], { silence: () => { say('dario', 'You can’t even look at me while you say no.'); affect('dario', { g: .9 }, 'You said nothing when Dario asked you to watch him.'); set('dario-no'); endTalk('dario', 'silent'); } });
      } },
    // DARIO — the head. Why Tobia: he is the one who opened the grave under the willow. What Dario wants
    // with it: he does not say, and nobody explains. What the answer proves: different things to different people.
    skull: { k: 'dario', beckon: 'Dario is at the window that faces the willow. When you look at him, he looks at your hands.',
      ready: () => S.introDone && G.flags.has('grave-body-seen') && alive('dario') && !live('dario') && ['grave', 'held'].includes(G.skull.state()),
      talk() {
        R.skullAskedAt = now();
        if (G.skull.state() === 'held') { say('dario', '(He looks at what you are holding for a long time.) You brought him up.'); say('dario', 'Give him to me.'); }
        else { say('dario', 'You dug under the willow.'); say('dario', '(He does not ask what you found.) Bring me his head. Carefully. Don’t wrap it in anything.'); }
        const yes = () => { set('skull-yes'); affect('dario', { t: .5 }); promise('skull', 'dario', 'bring him the head from under the willow', () => has('skull-given') ? 'kept' : (has('skull-reburied') || has('skull-taken-back') || now() - R.skullAskedAt > 520) ? 'broken' : null); endTalk('skull', 'accepted'); if (G.skull.state() === 'held') later(1.2, () => giveSkull()); };
        const no = (how) => { set('skull-no'); endTalk('skull', how); gesture('skull-refuse', { seenBy: witnesses(playerPos(), { speech: true }).concat('dario').filter((k, i, a) => a.indexOf(k) === i) }); note('dario', how === 'silent' ? 'You said nothing when Dario asked for the head from the grave.' : 'You would not bring Dario the head from the grave.'); };
        ch([
          ['“All right.”', () => { me('All right.'); say(null, 'Dario nods, once, and goes back to the window.'); yes(); }],
          ['“What do you want it for?”', () => { me('What do you want it for?'); say('dario', pick(['(He thinks about it, honestly.) To hold it.', 'You ask what everything is for. Even the bread.', '(He smiles, not at you.) He was cold out there.'])); ch([['“All right.”', () => { me('All right.'); yes(); }], ['“No.”', () => { me('No.'); say('dario', '(He nods as if you had said something else.) Fine.'); no('refused'); }]], { silence: () => no('silent') }); }],
          ['“No.”', () => { me('No.'); say('dario', '(He nods as if you had said something else.) Fine.'); no('refused'); }]
        ], { silence: () => { say(null, 'Dario waits. Then he turns back to the window.'); no('silent'); } });
      } },
    // MARTA — the beam. Why Tobia: the fourteenth figure wears his coat. Fear: forgetting; Il Primo
    // reading the beam. Implicated: Livia, who must not know. Marta misremembers whatever he says.
    marta: { k: 'marta', beckon: 'Marta, burin behind her ear, beckons with two fingers and points at the ceiling.',
      ready: () => S.gather.n >= 1 && alive('marta') && now() > 260,
      talk() {
        say('marta', '(She points up at the beam with the burin.) Fourteen. I don’t remember cutting the last. It has your coat.');
        ch([
          ['“Show me.”', () => { me('Show me.'); say('marta', 'In the cellar. Look up when you get to the bottom of the stairs.'); set('beam-open'); affect('marta', { t: 1 }); endTalk('marta', 'accepted'); }],
          ['“I don’t want to know.”', () => { me('I don’t want to know.'); say('marta', 'Nobody does. (Later she tells Livia you promised to come, and didn’t.)'); later(40, () => { if (alive('livia')) affect('livia', { t: -.6 }, 'Marta told Livia you broke a promise to her. You had made none.'); }); set('beam-open'); endTalk('marta', 'refused'); }],
          ['“Tell Il Primo yourself.”', () => { me('Tell Il Primo yourself.'); say('marta', 'He already knows. He likes it. That’s why.'); set('beam-open'); endTalk('marta', 'redirected'); }]
        ], { silence: () => { set('beam-open'); endTalk('marta', 'silent'); } });
      } },
    // LIVIA — the napkin. Why Tobia: he has not asked her to sing. What she offers: to tell him who
    // has decided, if he keeps her voice secret. Fear: being asked to perform.
    livia: { k: 'livia', beckon: 'Livia slides a folded napkin across the table toward your place, and waits.',
      ready: () => S.gather.n >= 2 && alive('livia'),
      talk() {
        say(null, 'The napkin: i am the voice in the confessional. if you never tell anyone, i will tell you who has decided. i always know. they hum.');
        ch([
          ['(Fold it and nod.)', () => { say(null, 'Livia closes her eyes, once, like a held note.'); R.napkins = true; affect('livia', { t: 1.4 }); Object.values(R.motives).filter(m => m.alive).forEach(m => later(8, () => napkin(m.k, m.kind))); endTalk('livia', 'accepted'); }],
          ['(Push it back.)', () => { say(null, 'She takes it back and tears it very small.'); affect('livia', { t: -.2 }); endTalk('livia', 'refused'); }],
          ['“Sing it instead.”', () => { me('Sing it instead.'); say(null, 'Her face shuts like a lid. She does not look at you again tonight.'); affect('livia', { t: -1.2, g: .6 }, 'You asked Livia to sing.'); endTalk('livia', 'insulted'); }]
        ], { silence: () => { say(null, 'The napkin stays between you until Anna clears it with the plates.'); endTalk('livia', 'silent'); } });
      } }
  };
  const ORDER = ['thermos', 'skull', 'anna', 'pino', 'walter', 'franco', 'gabri', 'marta', 'dario', 'livia'];
  // ---- the objects that carry these promises ------------------------------------------
  function leaveThermos() { R.thermosLeft = now(); set('thermos-left'); }
  function buildRequestWorld() {
    if (R.built || !zoneOf('road') || !G.home()) return; R.built = true;
    const M = G.mat, home = G.home();
    // a basin on the kitchen table, for pouring things away
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(.16, .11, .1, 18, 1, true), M(0xdedad0, .4, { side: THREE.DoubleSide })); basin.position.set(-7.62, .92, -6.48); home.group.add(basin);
    home.interactables.push({ id: 'basin', type: 'social', object: basin, point: basin.position, radius: 1.8, get prompt() { return VIO?.poisoned() ? '[ E ] THE BASIN — GET IT OUT' : R.carry.has('thermos') ? '[ E ] THE BASIN' : '[ E ] A BASIN'; }, run: () => { if (vio().poisoned()) { vio().purge(); return; } if (!R.carry.has('thermos')) { G.line('(Enamel, chipped. Somebody has scrubbed it very hard.)'); return; } offer('THE BASIN', '(The thermos is warm against your ribs.)', [['Pour it away.', () => { R.carry.delete('thermos'); { const th = G.thermos?.(); if (th) { G.place(th, G.home().group, -7.36, .93, -6.62, 0); th.rotation.z = Math.PI * .5; } G.attend?.(new THREE.Vector3(-7.62, .95, -6.48), { dur: 2.4, fov: 46, tag: 'basin' }); } set('thermos-poured'); S.gestures++; G.line('(It smells of honey and of a pharmacy. It goes down the drain in a long thread.)'); const seen = witnesses(playerPos()); if (seen.includes('ines')) { affect('ines', { g: 1.2, t: -1 }, 'Ines watched you pour her thermos down the drain.'); set('ines-saw-pour'); } }], ['Keep it.', () => {}]]); } });
    // Pino's van, parked in the yard outside the farmhouse door
    // hidden until Pino first mentions it, so it never sits in the opening shot
    const v = G.buildVan(zoneOf('road').group); v.position.set(6.2, 0, -1.6); v.rotation.y = Math.PI * .5; v.traverse(o => { if (o.isSpotLight) o.intensity = 0; }); v.visible = false; R.van = v;
    R.vanEntry = { id: 'van', type: 'social', object: v, point: new THREE.Vector3(5.0, 0, -1.6), radius: 3.2, get prompt() { return '[ E ] PINO’S VAN'; }, run: () => vanBonnet() };
    // the beam in the cellar ceiling, where Marta carves them before they go
    const cz = zoneOf('cellar'); if (cz) { const beam = new THREE.Mesh(new THREE.SphereGeometry(.2, 6, 4), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); beam.position.set(2.5, 2.6, 2.5); cz.group.add(beam); cz.interactables.push({ id: 'beam', type: 'social', object: beam, point: beam.position, radius: 3.6, get prompt() { return has('beam-open') ? '[ E ] LOOK UP — THE BEAM' : '[ E ] LOOK UP'; }, run: () => readBeam() }); }
  }
  function readBeam() {
    if (!has('beam-open')) { G.line('(A ceiling beam, carved all along its length with small figures. Too dark to see what they are doing.)'); return; }
    const figs = [];
    for (const k of R.dead) figs.push(`${nm(k)}, already finished, a smoothed hollow where the face was`);
    for (const m of Object.values(R.motives)) if (m.alive) figs.push({ cup: 'a woman bending over a seated man with a cup, her other hand on the back of his neck', fridge: 'a boy in a rectangle of light, holding something behind his back', lead: 'a man on a lane paying out a line toward a wall', cleaver: 'a man at a board, one hand raised, the other open as if asking a question', cord: 'a kneeling figure, and a second figure behind him, also kneeling' }[m.kind] || `${nm(m.k)}, standing in a doorway behind a smaller figure, hands not visible`);
    figs.push('and at the end, a figure in your coat, its nose cut deep so the grain runs red');
    G.line(`(The beam. Fourteen figures, cut in Marta’s hand. You make out: ${figs.slice(0, 4).join('; ')}.)`);
  }
  function vanBonnet() {
    const opts = [];
    if (R.rotorIn) opts.push(['Open the bonnet and lift out the rotor arm.', () => { R.rotorIn = false; R.rotorBy = 'tobia'; R.carry.add('rotor'); set('rotor-out'); note('pino', 'You took the rotor arm out of Pino’s van.'); G.line('(A black cap, a small brass-tipped rotor. It lifts out exactly as Walter said. It weighs nothing.)'); }]);
    if (!R.rotorIn && R.carry.has('rotor')) opts.push(['Put the rotor arm back.', () => { R.rotorIn = true; R.carry.delete('rotor'); set('rotor-back'); note('walter', 'You put the rotor arm back in Pino’s van.'); G.line('(It clicks home.)'); }]);
    opts.push(['Leave it.', () => {}]);
    offer('PINO’S VAN', '(A white van with Pino’s jacket on the passenger seat. The bonnet is not locked.)', opts);
  }
  // ---- what Tobia can do face to face: give, warn, confess -------------------------------
  function requestGate(npc) {
    const k = npc.socialKey; if (!k) return false;
    if (R.beckon && R.beckon.k === k) { startTalk(R.beckon.id); return true; }
    if (R.active) return true;
    // v37: what is in his hands comes first: handing something over is not a conversation
    if (k === 'gabri' && R.carry.has('thermos')) { giveThermos(); return true; }
    if (k === 'ines' && R.carry.has('thermos')) { R.carry.delete('thermos'); set('thermos-returned'); const th = G.thermos?.(); if (th) G.place(th, G.home().group, -7.85, .9, -6.15, .4); me('I couldn’t.'); say('ines', '(She takes it back without a word, and sets it down by the stove, and wipes her hands.)'); affect('ines', { t: -.4 }); return true; }
    { const gid = Object.keys(ERRAND).find(id => ERRAND[id].k === k && R.reqs[id]?.given && R.reqs[id].state === 'given');
      if (gid) { if (ERRAND[gid].gate && !ERRAND[gid].gate()) { G.line(ERRAND[gid].wait); return true; } startTalk(gid); return true; } }
    const opts = [];
    if (k === 'gabri' && has('gabri-asleep') && !has('gabri-woken')) { gabriAsleep(); return true; }
    if (k === 'dario' && G.skull.state() === 'held' && !has('skull-given')) opts.push(['Give him the head.', () => giveSkull()]);
    if (k === 'gabri' && (R.reqs.thermos && !has('warned-gabri') && !has('thermos-given'))) opts.push(['“Don’t drink anything Ines gives you.”', () => warnGabri()]);
    if (k === 'ines' && R.carry.has('thermos')) opts.push(['Give her the thermos back.', () => { R.carry.delete('thermos'); set('thermos-returned'); me('I couldn’t.'); say('ines', '(She takes it without a word. That evening she carries it to the fridge herself. Gabri won’t take it from her, as always.)'); affect('ines', { t: -.4 }); }]);
    if (k === 'ines' && live('ines') && !has('ines-apology')) opts.push(['“I’m sorry I told Gabri.”', () => { set('ines-apology'); me('I’m sorry I told Gabri.'); say('ines', '(She touches your face, briefly, the way she checks a fever.) You had to. Somebody had to say it out loud. (Her hand is shaking. It has never shaken before.)'); defuse('ines', 'You apologised to Ines before she brought you the cup.'); }]);
    if (k === 'sergio' && has('named-sergio') && !has('warned-sergio') && !R.dead.has('sergio')) opts.push(['“Stay away from Dario tonight.”', () => warnSergio()]);
    if (k === 'dario' && has('named-sergio') && !has('retracted') && !R.dead.has('sergio')) opts.push(['“It wasn’t Sergio who told me. I lied.”', () => retract()]);
    if (k === 'walter' && has('walter-inform') && has('pino-leaving') && !has('told-walter')) opts.push(['“Pino’s going. Now.”', () => { set('told-walter'); me('Pino’s going. Now.'); say('walter', '(He is already putting on his coat.) Thank you.'); affect('walter', { t: 1 }); walterStopsPino(); }]);
    if (k === 'pino' && has('pino-yes') && has('walter-yes') && !has('warned-pino') && !has('pino-gone')) opts.push(['“Walter wants your van not to start.”', () => warnPino()]);
    if (k === 'franco' && has('named-franco') && !has('franco-apology') && live('franco')) opts.push(['“I’m sorry I said your name.”', () => { set('franco-apology'); me('I’m sorry I said your name.'); say('franco', '(The joke he starts dies before the end.) Sorry. Vaffanculo with your sorry. Sorry is what you say to a customer.'); }]);
    if (!opts.length) return false;
    opts.push(['(Say something else.)', () => { R.passThrough = npc; }]);
    offer(UP(k), '', opts);
    return true;
  }
  // ---- v34: the head from the willow ----------------------------------------------------
  // The grave Tobia dug: the head can be lifted out, carried (people see it), given to Dario, or put back.
  function graveHeadEntry() {
    if (R.graveEntry || !G.flags.has('grave-body-seen')) return;
    const Z = zoneOf('road'), g = G.skull.grave().group; if (!Z || !g) return;
    const at = G.skull.at(new THREE.Vector3());
    R.graveEntry = { id: 'grave-head', type: 'social', object: g, point: new THREE.Vector3(at.x, .3, at.z), radius: 2.1,
      get prompt() { const st = G.skull.state(); return st === 'grave' ? '[ E ] THE HEAD' : st === 'held' ? '[ E ] PUT IT BACK' : '[ E ] THE GRAVE'; },
      run: () => {
        const st = G.skull.state();
        if (st === 'grave') offer('UNDER THE WILLOW', '(The cloth has fallen away from the head. The jaw is open. Earth in the eyes.)', [
          ['Lift it out.', () => { G.skull.lift(); set('skull-lifted'); G.line(pick(['(It is lighter than you expected, and colder. Earth runs out of it.)', '(Lighter than you expected. Something inside it shifts when you stand up.)'])); }],
          ['Leave it.', () => {}]]);
        else if (st === 'held') offer('UNDER THE WILLOW', '', [
          ['Put it back where it was.', () => { G.skull.rebury(); set('skull-reburied'); G.line('(You lay it back against the cloth, the way it was. The jaw does not close.)'); if (has('skull-yes') && !has('skull-given')) later(40, () => { set('skull-taken-back'); }); }],
          ['Keep it.', () => {}]]);
        else G.line('(The grave is open. The head is not in it.)');
      } };
    Z.interactables.push(R.graveEntry);
  }
  // Seen with it in the house: once, by whoever is looking.
  function skullSeen() {
    if (has('skull-seen') || G.skull.state() !== 'held' || G.zone() !== 'home' || !G.canAct()) return;
    const seen = witnesses(playerPos()).filter(k => k !== 'primo'); if (!seen.length) return;
    set('skull-seen'); gesture('skull-carry', { seenBy: seen });
    const R1 = { sergio: 'SERGIO: Madonna santa. Put that down, Tobia.', ines: '(Ines turns off the stove and stands with her back to you.)', franco: '(Franco crosses himself, quickly, the way you scratch.)', walter: '(Walter looks at Dario, not at you.)', anna: '(Anna puts a cloth over the bread.)', gabri: '(Gabri gets up and leaves the room.)', marta: '(Marta reaches for her pencil.)', pino: 'PINO: Porca miseria. In the house?', livia: '(Livia moves her chair a little further from yours.)', dario: '(Dario has stopped moving.)', ottavio: '(Ottavio keeps eating.)' };
    seen.slice(0, 2).forEach((k, i) => later(.8 + i * 2.6, () => G.ambient ? G.ambient(R1[k]) : G.line(R1[k])));
  }
  function giveSkull() {
    const n = npcOf('dario'); if (!n || G.skull.state() !== 'held' || R.kissing) return;
    const at = n.object.getWorldPosition(new THREE.Vector3());
    const seen = witnesses(at).filter(k => k !== 'dario');
    R.kissing = true; R.active = R.active || 'skull-kiss'; G.clearLines();
    if (!has('skull-yes')) set('skull-unasked');
    G.skull.kiss(n, { onEnd: () => afterKiss(seen) });
  }
  function afterKiss(seen) {
    R.kissing = false; if (R.active === 'skull-kiss') R.active = null;
    set('skull-given'); S.skullWitnesses = seen.slice();
    gesture('skull-give', { seenBy: seen.length ? seen : [] });
    // Dario: closer, and with a claim on Tobia that is not only warmth
    affect('dario', { t: 1.4, f: .2 }); S.rel.dario.claimed = true;
    note('dario', has('skull-unasked') ? 'You brought Dario the head from the grave before he had asked for it.' : 'You brought Dario the head from the grave, as he asked.');
    S.truths.push('Dario kissed the head you brought him from under the willow.' + (seen.length ? ` ${seen.map(nm).join(', ')} saw it.` : ' Nobody else saw it.'));
    G.journal({ id: 'the-head', title: 'The Head', description: 'I gave Dario the head from the grave under the willow. He held it for a long time. Then he kissed it, on the forehead. He did not say anything, and I did not ask.' + (seen.length ? ` ${seen.map(nm).join(', ')} ${seen.length > 1 ? 'were' : 'was'} in the room.` : ''), kind: 'witness account', zone: 'home' });
    const R2 = { sergio: 'SERGIO: (very quietly) Cazzo.', ines: '(Ines has stopped drying the plate in her hands.)', walter: '(Walter nods, once, as if something has been signed.)', marta: '(Marta is drawing, fast, without looking at the paper.)', franco: '(Franco laughs once, through his nose, and then does not.)', anna: '(Anna looks at you as if you were very far away.)', gabri: '(Gabri is looking at Dario’s mouth.)', pino: '(Pino goes out to the yard. You hear the van door.)', livia: '(Livia writes something on a napkin and folds it twice.)', ottavio: '(Ottavio did not look up.)' };
    seen.slice(0, 2).forEach((k, i) => later(2 + i * 3, () => R2[k] && G.line(R2[k])));
    if (!seen.length) later(3, () => G.line('(Dario does not look up. He stays as he is.)'));
  }

  // ---- v37: an interaction Tobia walks away from mid-sentence is let go cleanly: the choice on screen
  // closes without counting as an answer, and the request goes back to waiting for him (nothing is
  // decided, nobody is left frozen in a half-finished conversation).
  function cancelInteraction() {
    if (S.ui) closeUI();
    if (R.priv && R.priv.phase === 'talk') { R.priv.phase = 'wait'; R.priv.t = 0; R.priv.away = false; R.priv.cool = now() + 4; const n = npcOf(R.priv.k); if (n) n.talkT = 0; }
    else if (R.active && REQ[R.active] && !R.priv) {
      const id = R.active, q = R.reqs[id]; R.active = null;
      if (q && q.state === 'talk') { if (q.given) q.state = 'given'; else delete R.reqs[id]; }
      const n = npcOf(REQ[id].k); if (n) { n.lookAt = null; n.talkT = 0; }
      R.cd = Math.max(R.cd, 25);
    }
  }
  // v68: a conversation whose question never reached the screen (a door, a scene or another question took its
  // place) used to stay open for good: nobody answered E any more, and every mission that waits for a quiet
  // house waited for ever. If somebody is 'talking' and nothing is on screen or on its way to it, it is over.
  // The same for a scene that another one was cut into (an attack at the ditch, and then the water): it never
  // reached its own end, and the house was 'in the middle of something' until morning.
  const MODAL = new Set(['strike', 'pit', 'envy', 'veglia']);   // these hold the camera: if Tobia can walk, they are over
  function looseTick(dt) {
    const I = R.intruder; if (I && G.zone() !== 'darkroom' && (I.away = (I.away || 0) + dt) > 3) { G.darkness?.(0); endIntruder(false); }
    const talk = R.priv ? R.priv.phase === 'talk' : !!R.active && !R.kissing, scene = !!R.scene && R.scene !== 'dead';
    if (!(talk || scene) || S.ui || !G.canAct()) { R.looseT = 0; return; }
    if (G.linesBusy()) return;
    R.looseT = (R.looseT || 0) + dt; if (R.looseT < (R.scene === 'tea' || R.scene === 'purge' ? 60 : 5)) return;
    R.looseT = 0; if (talk) { cancelInteraction(); if (!R.priv) R.active = null; }
    if (!scene) return;
    if (R.scene === 'veglia') { vegliaAfter(); return; }
    if (MODAL.has(R.scene)) { const V = vio().V, n = V.scene && npcOf(V.scene.k); if (n) { n.armPose = null; n.lookAt = null; } V.scene = null; G.peril?.PERIL?.off?.set(0, 0, 0); }
    R.scene = null; Object.values(R.motives).forEach(m => { if (m.alive) m.born = now(); });
  }
  const inTalk = () => !!(R.active && REQ[R.active]) || R.priv?.phase === 'talk';
  // ---- v37: a private word is somewhere. Franco does not talk at the table: he goes to the larder
  // and waits there for Tobia to come. Whoever is near enough to hear, hears.
  const PRIVATE = {
    franco: { ask: '(not looking up from his plate) Not here. The larder.', spot: [-8.85, -7.55], yaw: Math.PI * .3,
      waitLine: 'Franco is in the larder corner, wiping his hands on a cloth that is already clean.', giveUp: 'Franco waits a long time in the larder, and then comes back and sits down, and does not look at you again tonight.' }
  };
  function privateWalk(id) {
    const q = REQ[id], P = PRIVATE[q.k], k = q.k, n = npcOf(k), Z = G.home(); if (!n || !Z) { q.talk(); return; }
    R.beckon = null; S.beckonK = null; R.active = id; R.reqs[id].state = 'talk';
    const f = navFree(Z, P.spot[0], P.spot[1]), g = navGrid(Z), spot = f ? { x: g.b.minX + f[0] * g.c, z: g.b.minZ + f[1] * g.c } : { x: P.spot[0], z: P.spot[1] };
    R.priv = { id, k, P, phase: 'lead', t: 0, spot, away: true };
    say(k, P.ask);
    later(1.2, () => { walkTo(k, pathFromSeat(n, spot), () => { if (R.priv?.k === k) { R.priv.phase = 'wait'; R.priv.t = 0; n.object.rotation.y = P.yaw; } }); });
  }
  function privTick(dt) {
    const V = R.priv; if (!V) return; V.t += dt; const n = npcOf(V.k);
    if (!n || !alive(V.k)) { R.priv = null; if (R.active === V.id) R.active = null; return; }
    const d = Math.hypot(n.object.position.x - playerPos().x, n.object.position.z - playerPos().z);
    if (V.phase === 'talk' && !V.handsDone && (V.t > 3.4 || S.ui)) { V.handsDone = true; G.attend?.(() => handK(V.k), { dur: 2.8, fov: 46, tag: 'private-hands', pri: 2, force: true }); }
    if (V.phase === 'lead') { if (d > 6 && Math.random() < dt * .6) { n.stareUntil = G.elapsed() + 1.2; } if (V.t > 45) V.phase = 'wait'; return; }
    if (V.phase === 'wait') {
      // he waits: looks at the door, then at Tobia, then at his hands
      n.lookAt = V.t % 7 < 2.5 ? new THREE.Vector3(-5.5, 1.4, -4.5) : V.t % 7 < 5 ? G.camera.getWorldPosition(new THREE.Vector3()) : null;
      if (!V.told && V.t > 2 && G.zone() === 'home' && d < 9) { V.told = true; (G.ambient || G.line)(`(${V.P.waitLine})`); }
      if (d > 2.6) V.away = true;
      if (d < 1.9 && V.away && now() > (V.cool || 0) && G.canAct() && !S.ui) { privBegin(V, n); return; }
      if (V.t > 75) { say(null, V.P.giveUp); affect(V.k, { g: .7 }, `${nm(V.k)} waited for you in the larder and you didn't come.`); const id = V.id; R.priv = null; R.active = null; endTalk(id, 'ignored'); walkBackHome(V.k); }
    }
  }
  function privBegin(V, n) {
    G.beginInteraction?.(n); V.phase = 'talk';
    const heard = witnesses(playerPos(), { speech: true }).filter(x => x !== V.k && x !== 'primo');
    n.lookAt = G.camera.getWorldPosition(new THREE.Vector3()); n.stareUntil = G.elapsed() + 20;
    // close, and closer: his face, then what his hands are doing while he talks
    G.attend?.(() => headK(V.k), { dur: 3.2, fov: 54, tag: 'private-face', force: true });
    V.t = 0; V.handsDone = false;
    if (heard.length) {
      V.overheard = heard; const w = heard[0];
      later(.6, () => G.line(`(${nm(V.k)} looks past you. ${nm(w)} is near enough to hear.)`));
      later(.8, () => G.attend?.(() => headK(w), { dur: 1.6, strength: .45, tag: 'overhearer', pri: 2 }));
      gesture('private-overheard', { seenBy: heard, extra: ` with ${nm(V.k)}` });
      later(6, () => snapErrand(V.id, 'talk', `${nm(w)} heard you and ${nm(V.k)} in the larder`));
    }
    REQ[V.id].talk();
  }
  // v38: people leave and come back to the table through the aisle behind the chairs, never along the table edge
  // past someone sitting, and they sit down from behind their own chair (Franco was walking through Anna)
  function aisleX(x) { const T = G.seats(); const cx = T ? T.top[0] : -6.5; return x < cx ? cx - 1.6 : cx + 1.5; }
  function pathFromSeat(n, to) { const o = n.object.position, a = { x: aisleX(o.x), z: o.z }, rest = navPath(G.home(), a, to) || [to]; return [[a.x, a.z], ...rest.map(p => [p.x, p.z])]; }
  // v49: whoever gets up from the table steps straight back from the chair into the aisle first, then goes round
  // the table; nobody slides along the row of chairs through the people sitting next to them
  function fromTable(n, path) {
    const T = G.seats(), o = n.object.position; if (!T || !path?.length || n.object.parent !== zoneOf('home')?.group) return path;
    const cx = T.top[0], cz = T.top[1], atRow = Math.abs(o.x - cx) < 1.25 && Math.abs(o.z - cz) < 2.9, atEnd = Math.abs(o.x - cx) < .7 && Math.abs(o.z - cz) < 3.4;
    if (!n.seated && !atRow && !atEnd) return path;
    const a = atRow && !atEnd ? { x: aisleX(o.x), z: o.z } : { x: o.x, z: o.z + Math.sign(o.z - cz) * .75 };
    const first = { x: path[0][0], z: path[0][1] }; if (Math.hypot(first.x - a.x, first.z - a.z) < .3) return path;
    const via = navPath(G.home(), a, first) || [];
    return [[a.x, a.z], ...via.map(p => [p.x, p.z]), ...path];
  }
  function walkBackHome(k) { const n = npcOf(k); if (!n || !n._home) { if (n) returnHome(n); return; } const h = n._home, a = { x: aisleX(h.x), z: h.z }, path = navPath(G.home(), n.object.position, a) || [a]; walkTo(k, [...path.map(p => [p.x, p.z]), [a.x, a.z]], () => returnHome(n)); }
  // ---- v37: the husband's bowl. Not a prop: a place at the table that is still being kept. It is never
  // quite as it was on the last visit; Anna watches hands that come near it; eating from it is done a
  // spoonful at a time, in front of whoever is there, and stopping halfway is also something you did.
  const BOWL_VARIANT = [
    { line: null, spoon: [.1, .002, 0, 0], cover: false },
    { line: null, spoon: [.02, .03, .02, 1.2], cover: false },
    { line: null, spoon: [.1, .002, 0, 0], cover: true },
    { line: null, spoon: [-.1, .002, .02, Math.PI], cover: false, shift: [.0, -.12] }
  ];
  function bowlVisit() {
    const B = S.belong.bowl; if (!B || B.state !== 'here' || B.where !== 'origin' || B.eaten) return;
    S.bowlVisits = (S.bowlVisits || 0) + 1; S.bowlNear = false;
    const v = BOWL_VARIANT[(S.bowlVisits - 1) % BOWL_VARIANT.length], m = B.mesh, sp = m.children.find(c => c.geometry?.type === 'BoxGeometry');
    if (sp) { sp.position.set(v.spoon[0], v.spoon[1], v.spoon[2]); sp.rotation.y = v.spoon[3]; sp.rotation.x = v.spoon[1] > .01 ? .55 : 0; }
    if (!S.bowlCover) { S.bowlCover = new THREE.Mesh(new THREE.CylinderGeometry(.095, .09, .012, 20), G.mat(0xe8e2d4, .3)); S.bowlCover.position.y = .058; m.add(S.bowlCover); }
    S.bowlCover.visible = v.cover;
    m.position.set(B.origin.x + (v.shift?.[0] || 0), B.origin.y, B.origin.z + (v.shift?.[1] || 0));
    // the eye goes to it, the first few times, before anything else in the room
    if (S.bowlVisits <= 3 || Math.random() < .35) later(1.3, () => { if (G.zone() === 'home' && G.canAct() && !S.ui && Math.hypot(m.position.x - playerPos().x, m.position.z - playerPos().z) < 9) G.attend?.(m.getWorldPosition(new THREE.Vector3()).setY(B.origin.y + .05), { dur: 2.4, strength: .4, fov: G.camera.fov - 8, tag: 'bowl-linger' }); });
  }
  function bowlTick(dt) {
    const B = S.belong.bowl; if (!B || G.zone() !== 'home' || B.eaten || B.state !== 'here') return;
    const d = Math.hypot(B.mesh.position.x - playerPos().x, B.mesh.position.z - playerPos().z);
    if (d < 1.5 && !S.bowlNear && alive('anna') && who('anna')) { S.bowlNear = true; const n = npcOf('anna'); if (n) n.stareUntil = G.elapsed() + 6; (G.ambient || G.line)(pick(['(Anna watches your hand, not your face.)', '(Across the table Anna has stopped chewing.)'])); }
    if (B.spoons > 0 && !B.eaten && d > 3.2) { B.awayT = (B.awayT || 0) + dt; if (B.awayT > 12 && !B.half) { B.half = true; if (alive('anna')) affect('anna', { g: has('anna-asked') ? 1.6 : 1, t: -.6 }, 'You ate some of her husband’s supper and left the rest.'); S.truths.push('You ate half of the husband’s supper and walked away from it.'); } }
  }
  function bowlTouch(B) {
    if (B.eaten || !S.soup?.visible) { G.line('(Empty. Somebody has wiped the rim with a thumb.)'); return; }
    if (S.bowlCover?.visible) { S.bowlCover.visible = false; G.line('(You lift the saucer off. Underneath, still warm.)'); gesture('bowl-move'); return; }
    B.spoons = (B.spoons || 0) + 1; B.awayT = 0;
    const at = B.mesh.getWorldPosition(new THREE.Vector3());
    G.attend?.(at.clone().setY(at.y + .04), { dur: 2.6, fov: 40, tag: 'bowl-spoon', force: true });
    G.audio()?.mechanicalNoise?.(.18, 3200, 4, .03, 0);
    if (S.soup) { S.soup.position.y = .04 - B.spoons * .009; S.soup.scale.setScalar(1 - B.spoons * .12); }
    const seen = witnesses(playerPos());
    if (B.spoons === 1) {
      G.line('(You pick up his spoon. It is heavier than yours.)');
      if (seen.includes('anna')) { later(1.4, () => G.line(pick(['(Anna’s hands go flat on the table.)', '(Anna puts down the ladle very gently, as if it might wake somebody.)']))); later(1.5, () => G.attend?.(() => handK('anna') || headK('anna'), { dur: 2.2, fov: 48, tag: 'anna-hands', pri: 2 })); }
      gesture('bowl-move', { seenBy: seen });
    } else if (B.spoons === 2) G.line(pick(['(It is exactly as warm as yours.)', '(You can feel them not looking.)']));
    else { B.eaten = true; S.soup.visible = false; gesture('bowl-eat', { seenBy: seen }); G.line('(The bowl is empty. You put his spoon down the way it was.)'); if (seen.includes('anna')) later(2, () => G.attend?.(() => headK('anna'), { dur: 2.4, fov: 52, tag: 'anna-after', pri: 2 })); }
  }
  // ---- v37: the thermos is a thing in the room -----------------------------------------
  // Ines does not put it in Tobia's hands. She sets the real thermos down in front of him and goes back to
  // the stove. Looking at it closely is how he learns what is in it; picking it up is how he says yes;
  // carrying it across the kitchen to Gabri is the errand; leaving it there is an answer too.
  const headK = (k) => { const n = k === 'primo' ? G.firstNpc() : npcOf(k); return n?.rig?.head?.getWorldPosition(new THREE.Vector3()) || (n ? n.object.position.clone().setY(1.55) : null); };
  const handK = (k) => { const n = npcOf(k); return n?.rig?.arms?.[0]?.wr?.getWorldPosition(new THREE.Vector3()) || null; };
  function offerThermos() {
    const th = G.thermos?.(), T = G.seats(); if (!th || !T) { R.carry.add('thermos'); set('thermos-accepted'); endTalk('thermos', 'accepted'); return; }
    const p = playerPos(), x = Math.max(T.top[0] - .4, Math.min(T.top[0] + .4, p.x)), z = Math.max(T.top[1] - 2.1, Math.min(T.top[1] + 2.1, p.z));
    G.place(th, G.home().group, x, T.topY, z, Math.random() * 6);
    { const L = G.home().interactables, lk = G.thermosLook?.(); const i = lk ? L.indexOf(lk) : -1; if (i >= 0) L.splice(i, 1); }
    say(null, 'She sets the thermos down on the table in front of you, and goes back to the stove. She does not put it in your hands.');
    G.attend?.(() => th.getWorldPosition(new THREE.Vector3()).setY(T.topY + .12), { dur: 2.2, fov: 54, tag: 'thermos-set-down' });
    R.thermosEntry = { id: 'thermos-obj', type: 'social', object: th, point: th.position, radius: 1.8, get prompt() { return has('thermos-knew') ? '[ E ] PICK IT UP' : '[ E ] THE THERMOS'; }, run: () => thermosTouch() };
    G.home().interactables.push(R.thermosEntry);
    leaveThermos();
    endTalk('thermos', 'offered');
  }
  function thermosTouch() {
    const th = G.thermos?.(); if (!th || R.carry.has('thermos') || has('thermos-given')) return;
    const at = th.getWorldPosition(new THREE.Vector3());
    if (!has('thermos-knew')) {
      set('thermos-knew'); G.attend?.(at.clone().setY(at.y + .1), { dur: 3, fov: 42, tag: 'thermos-close' });
      G.line('(Warm through the enamel. You unscrew the cup: camomile, honey, and under it something sharp, from a pharmacy.)');
      const n = npcOf('ines'); if (n && sameZone(n)) { n.stareUntil = G.elapsed() + 9; later(1.4, () => G.line('(At the stove, Ines has stopped stirring.)')); later(1.6, () => G.attend?.(() => headK('ines'), { dur: 1.8, strength: .4, tag: 'ines-watching' })); }
      return;
    }
    R.carry.add('thermos'); R.flags.delete('thermos-left'); set('thermos-accepted');
    G.hold?.(th, { x: .19, y: -.27, z: -.46, ry: .5, rx: -.15 });
    { const L = G.home().interactables, i = L.indexOf(R.thermosEntry); if (i >= 0) L.splice(i, 1); }
    affect('ines', { t: 1 }); note('ines', has('thermos-knew') ? 'You took the thermos from the table, knowing what was in it.' : 'You took the thermos for Gabri.');
    promise('thermos', 'ines', 'give Gabri the thermos', () => has('thermos-given') ? 'kept' : (has('thermos-poured') || has('thermos-returned')) ? 'broken' : null);
    tableReact('thermos', 'accepted');
    G.line('(It is heavier than it looks.)');
  }
  function giveThermos() {
    R.carry.delete('thermos'); set('thermos-given'); me('Ines made you this.');
    // into his hands: the real thermos, and then it stays where he puts it
    { const th = G.thermos?.(), n = npcOf('gabri'); if (th && n?.rig) { th.parent?.remove(th); n.rig.arms[0].wr.add(th); th.position.set(0, -.11, .05); th.rotation.set(-1.2, 0, 0); th.scale.setScalar(.5); G.peril.pose(n, 'cupOffer', 'cupOffer', 1); later(2.5, () => G.peril.pose(n, null)); later(9, () => { G.place(th, G.home().group, -6.05, 1.6, -8.05, .3); th.scale.setScalar(.55); }); }
      G.attend?.(() => handK('gabri'), { dur: 2.4, fov: 48, tag: 'gabri-hands', force: true }); later(2.4, () => G.attend?.(() => headK('gabri'), { dur: 2, fov: 56, tag: 'gabri-face' })); }
    say('gabri', 'For me? (He grins.) Nobody brings me anything. (He drinks half of it straight off, burning his mouth, laughing.)');
    note('gabri', has('thermos-knew') ? 'You gave Gabri the thermos, knowing what was in it.' : 'You gave Gabri the thermos Ines made.');
    later(30, () => { set('gabri-asleep'); const n = npcOf('gabri'); if (n) { n.raiseK = 0; n.lookAt = new THREE.Vector3(-6, 0, -6); } if (G.zone() === 'home' && near('gabri', 9)) say(null, 'Gabri has put his head down on his arms in the fridge light. His breathing is very slow.'); });
    later(200, () => { if (has('gabri-asleep') && !has('gabri-woken')) gabriDies(); });
  }
  function leftThermosDrunk() { if (!has('thermos-left') || has('thermos-given') || !alive('gabri')) return; set('thermos-given'); { const th = G.thermos?.(); if (th) G.place(th, G.home().group, -6.05, 1.6, -8.05, .3); const L = G.home().interactables, i = R.thermosEntry ? L.indexOf(R.thermosEntry) : -1; if (i >= 0) L.splice(i, 1); } set('thermos-by-nobody'); note('gabri', 'You left Ines’s thermos on the table. Gabri took it himself.'); later(30, () => set('gabri-asleep')); later(200, () => { if (has('gabri-asleep') && !has('gabri-woken')) gabriDies(); }); if (G.zone() === 'home') say(null, 'Gabri wanders over from the fridge, finds the thermos on the kitchen table, and takes it back to his chair.'); }
  function gabriAsleep() {
    offer('GABRI — ASLEEP', '(His lips are pale. When you say his name, nothing.)', [
      ['Shake him awake.', () => wakeGabri('you')],
      ['Call Sergio.', () => { if (!alive('sergio')) { G.line('(Sergio’s chair is empty.)'); return; } say('sergio', '(He comes at once, slaps Gabri’s face, hauls him to the sink.) Up. Up. Madonna — what did he drink? What did you give him?'); wakeGabri('sergio'); }],
      ['Call Ines.', () => { say('ines', '(She comes and sits beside him and puts her hand on his chest.) Shh. Let him. He’s not afraid. Look at him. (She does not get up again.)'); set('ines-sat'); }],
      ['Let him sleep.', () => { set('let-sleep'); note('gabri', 'You let Gabri sleep.'); }]
    ]);
  }
  function wakeGabri(by) {
    set('gabri-woken'); S.ui = null; const n = npcOf('gabri'); if (n) n.lookAt = null;
    say('gabri', '(He comes up gasping, and is sick in the basin, and holds on to the sink.) Cazzo— what was in it? What was in it?');
    const knew = has('thermos-knew'), gave = has('thermos-given') && !has('thermos-by-nobody');
    ch([
      ['“Ines put something in it. To make you sleep.”', () => { me('Ines put something in it. To make you sleep.'); say('gabri', '(He looks across the kitchen at Ines. She doesn’t look away.)'); conflict('gabri', 'ines', 'Gabri learned what was in the thermos'); set('gabri-knows-ines'); affect('gabri', { t: knew && gave ? .2 : 1 }); later(20, () => inesLosesGabri()); }],
      ...(gave ? [['“I didn’t know what was in it.”', () => { me('I didn’t know what was in it.'); if (knew) { set('lied-gabri'); later(70, () => { if (alive('gabri') && alive('sergio')) { note('gabri', 'Sergio told Gabri that you had asked Ines what was in it, before you brought it.'); motive('gabri', 'fridge', 'You brought him the thermos knowing what was in it, and then you told him you didn’t know. He had thought you were the one person who looked at him.', true); } }); } else affect('gabri', { t: 1.4 }); }]] : []),
      ['“Just tea. You were tired.”', () => { me('Just tea. You were tired.'); set('lied-gabri'); later(80, () => { if (alive('gabri') && alive('sergio')) { note('gabri', 'Sergio smelled the thermos and told Gabri what it was.'); if (gave) motive('gabri', 'fridge', 'You handed him a thermos that nearly finished him and told him it was just tea.', true); else affect('gabri', { g: 1 }); } }); }]
    ], { silence: () => { say('gabri', '(He looks at you for a long time.) You were watching me sleep.'); affect('gabri', { g: 1 }, 'When Gabri woke you would not tell him what was in the thermos.'); } });
  }
  function gabriDies() {
    if (R.dead.has('gabri')) return;
    const knew = has('thermos-knew');
    memberDies('gabri', '(Gabri does not wake. Ines sits with him in the fridge light with her hand on his chest until it stops. She says he looked seen.)', `Gabri did not wake up from the thermos ${has('thermos-by-nobody') ? 'left on the kitchen table' : 'you carried to him'}. Ines sat with him. ${knew ? 'You knew what was in it.' : 'You did not know what was in it, or you did not ask.'}`);
    affect('ines', { t: 1.5 }); affect('sergio', { g: 2, t: -1.5 }, 'Sergio blamed you for Gabri.');
  }
  function warnGabri() {
    set('warned-gabri'); me('Don’t drink anything Ines gives you.');
    say('gabri', '(He laughs. Then he doesn’t.) …What?');
    affect('gabri', { t: 1.5 }); note('ines', 'You warned Gabri about Ines’s thermos.');
    set('gabri-confront'); // he will say it in front of everyone at the next dinner
  }
  function inesLosesGabri() {
    if (!alive('ines')) return; affect('ines', { g: 2 }, 'Gabri learned from you what Ines had put in the thermos. He has not let her near him since.');
    if (!has('ines-apology')) motive('ines', 'cup', 'You took the boy from her and made her a poisoner in front of him. She decided, very calmly, that you should at least go gently.', true);
  }
  function publicConfrontation() {
    set('gabri-confronted');
    say('gabri', '(Loudly, to the whole table.) Ines. Were you going to put me to sleep? With the thermos? Cazzo, were you?');
    say(null, 'Every spoon stops. Ines folds her cloth in half, and in half again.');
    say('ines', '(Very quietly.) Who told you that.');
    say(null, 'Gabri looks at you. So does everyone else.');
    conflict('gabri', 'ines', 'Gabri accused Ines in front of the table'); affect('ines', { g: 2.2 }, 'You told Gabri about the thermos and he said it in front of everyone.');
    keys.forEach(k => { if (k !== 'ines' && k !== 'gabri' && alive(k)) affect(k, { f: .4 }); });
    if (!has('ines-apology')) motive('ines', 'cup', 'You took the boy from her and made her a poisoner in front of the whole table. She decided, very calmly, that you should at least go gently.', true);
  }
  // ---- the van, the count, the road -------------------------------------------------------
  function warnPino() { set('warned-pino'); me('Walter wants your van not to start.'); say('pino', '(Very still.) Walter. (He goes straight past you into the house.)'); later(15, () => { conflict('pino', 'walter', 'you told Pino what Walter had asked'); say(null, 'In the hall, Pino has Walter against the dresser by his coat. Nobody stops them. Il Primo watches from the table with his hands folded.'); set('walter-exposed'); if (has('walter-yes') || has('walter-inform')) motive('walter', 'lead', 'He gave you a task and you carried it straight to the man it was about. He was humiliated in the hall in front of Il Primo. He needs to know where the weight went, and it went to you.'); }); }
  function walterStopsPino() { set('pino-stopped'); later(10, () => { R.rotorIn = false; R.rotorBy = R.rotorBy || 'walter'; set('pino-turned'); note('pino', 'Walter reached the van before Pino did, because you told him.'); affect('pino', { g: 2.5, t: -2 }, 'You told Walter that Pino was leaving.'); pinoStuck(); }); }
  // after the dinner Pino goes out to the van; whoever is with him or against him is decided now
  function pinoGoes() {
    if (!alive('pino') || has('pino-gone') || has('pino-turned') || R.reqs.pino?.state !== 'done') return;
    if (!['accepted', 'bargained', 'postponed'].includes(R.reqs.pino.outcome)) { set('pino-turned'); later(40, () => { if (G.zone() === 'home') say(null, 'Pino went out to the van after dinner. Twenty minutes later he came back in and sat down without taking his jacket off.'); }); S.truths.push('Pino turned back at the combine a third time. Nobody was in the passenger seat.'); return; }
    if (has('pino-turned-plan')) { set('pino-turned'); say(null, 'Pino stays in his chair after dinner. He does not look at you.'); return; }
    set('pino-leaving');
    if (!has('walter-yes') && !has('walter-inform') && R.reqs.walter && alive('walter') && R.rotorIn) { R.rotorIn = false; R.rotorBy = 'walter'; note('walter', 'Walter took the rotor out of Pino’s van himself.'); later(20, () => primoRotor()); }
    if (G.zone() === 'home') say(null, 'Pino puts his jacket on and goes out to the yard. Nobody looks up except Walter.');
    leaveHouse('pino', () => { sendTo('pino', 'road', 4.6, -.2, Math.PI); R.pinoWait = now(); });
  }
  // Il Primo found a small part on the dresser. He does not know what it belongs to, he says.
  function primoRotor() { if (!alive('primo') || R.carry.has('rotor') || has('primo-rotor')) return; set('primo-rotor'); R.primoRotor = true; if (G.zone() === 'home') { say('primo', '(He holds out something small and black on his palm.) This was on the dresser. I think it belongs to a vehicle. I don’t know which. Do what you think is right.'); ch([['Take it.', () => { R.carry.add('rotor'); note('walter', 'Il Primo gave you the rotor Walter had taken.'); }], ['“Give it to Walter.”', () => { say(null, 'Il Primo puts it in his pocket and says nothing more about it.'); }]]); } }
  function vanScene() {
    if (has('van-scene')) return; set('van-scene'); set('van-came'); const promisedGabri = has('gabri-promised'), withGabri = promisedGabri && alive('gabri') && !has('gabri-asleep');
    if (!R.rotorIn) {
      say('pino', '(In the driver’s seat. He turns the key. Nothing. He turns it again.) …Porca puttana. It’s gone. The rotor. Somebody’s had the rotor.');
      const opts = [];
      if (R.carry.has('rotor')) opts.push(['(Give him the rotor.)', () => { R.carry.delete('rotor'); R.rotorIn = true; say('pino', '(He stares at it in your hand. He doesn’t ask.) Get in.'); vanChoice(withGabri); }]);
      if (R.rotorBy === 'tobia') opts.push(['“I took it.”', () => { me('I took it.'); say('pino', '(He gets out of the van very slowly. He doesn’t touch you. He walks back toward the house.) You could have just said no.'); affect('pino', { g: 3, t: -2 }, 'You told Pino you had taken the rotor out of his van.'); pinoStuck(true); }]);
      if (R.rotorBy === 'walter') opts.push(['“Walter took it.”', () => { me('Walter took it.'); say('pino', 'Walter.'); set('walter-exposed'); conflict('pino', 'walter', 'you told Pino Walter had taken the rotor'); if (has('walter-yes') || has('walter-inform')) later(20, () => motive('walter', 'lead', 'You took his task and then gave his name to the man it was about. The weight went somewhere. It went to you.')); pinoStuck(false); }]);
      opts.push(['“I don’t know.”', () => { me('I don’t know.'); if (R.rotorBy === 'tobia') { set('lied-pino'); later(60, () => { if (alive('walter')) { note('pino', 'Walter told Pino who had actually taken the rotor.'); affect('pino', { g: 3 }, 'Walter told Pino you took the rotor.'); } }); } pinoStuck(R.rotorBy === 'tobia'); }]);
      ch(opts, { silence: () => pinoStuck(R.rotorBy === 'tobia') });
      return;
    }
    say('pino', '(The engine is running. He leans across and opens the passenger door.) Get in. Now, before I think.'); vanChoice(withGabri);
  }
  function vanChoice(withGabri) {
    const opts = [['Get in.', () => { set('tobia-left'); if (withGabri) set('gabri-came'); departWithPino(withGabri); }]];
    if (has('gabri-promised') && !withGabri) opts.push(['“Wait. Gabri.”', () => { me('Wait. Gabri.'); say('pino', 'No. Porca miseria, no. (The door is still open.) Now or not.'); ch([['Get in.', () => { set('tobia-left'); departWithPino(false); ; later(20, () => { if (alive('pino')) click('pino', 'You took the rotor out of his van while he was saying goodbye to you. You were the only way out and you shut it.'); })}], ['“Go without me.”', () => { pinoLeavesAlone(); }]]); }]);
    opts.push(['“Go. I’m staying.”', () => { me('Go. I’m staying.'); pinoLeavesAlone(); }]);
    ch(opts, { silence: () => pinoLeavesAlone() });
  }
  function pinoLeavesAlone() {
    set('pino-gone'); G.flags.add('pino-left-alive'); say('pino', '(He looks at you once more, and pulls the door shut, and goes.)');
    const n = npcOf('pino'); if (n) { n.object.visible = false; n.fate = 'gone'; const L = G.home().interactables, i = L.indexOf(n); if (i >= 0) L.splice(i, 1); }
    yardVanOff();
    S.truths.push('Pino drove away before dawn, alone.');
    // the count is short, and Walter has to know where the weight went
    if (alive('walter') && (has('walter-yes') || has('walter-inform'))) later(25, () => motive('walter', 'lead', has('walter-yes') ? 'You told him you would take the rotor out, and Pino drove away. The count was short on the day Il Primo needed it whole. He needs to know where the weight went, and it went to you.' : 'You promised to tell him before Pino went, and you stood in the yard and watched him go.'));
    else if (alive('walter')) affect('walter', { g: .8 }, 'Pino drove away while you were in the yard.');
  }
  function pinoStuck(blamesTobia) {
    set('pino-turned'); const n = npcOf('pino'); if (n && n.borrowed) returnHome(n);
    if (blamesTobia && alive('pino')) later(150, () => { if (!alive('pino') || has('pino-gone')) return; memberDies('pino', '(Pino is not at breakfast. Later, Walter brings his jacket in from the edge of the wheat, where the track runs out at the canal.)', 'Pino walked out on the track through the wheat. This time he did not turn back at the combine. He had asked you for the way out.'); });
  }
  function departWithPino(withGabri) {
    S.ending = { id: withGabri ? 'departure' : (has('gabri-promised') || has('dario-yes') && !has('cellar-came') ? 'abandonment' : 'departure'), title: withGabri ? 'The Departure' : 'The Abandonment', small: withGabri ? 'ENDING · THE DEPARTURE' : 'ENDING · THE ABANDONMENT',
      copy: withGabri ? 'Pino drove with both hands on the wheel and did not turn back at the combine. Gabri slept against the window. None of you understood what you had left, only that it was behind you. Il Primo was on the porch as you passed, his hand raised against the headlights, the orange earplugs in.' : `Pino did not turn back at the combine. You watched the farmhouse go small in the mirror. ${has('gabri-promised') ? 'Gabri would be at the fridge, waiting for the sound of the van. You had told him yes.' : 'Behind you, thirteen people sat down to a table with one empty place.'} Il Primo was on the porch, his hand raised against the headlights, the orange earplugs in.`,
      voice: withGabri ? 'An escape is not a victory.' : 'You survived. Somebody else paid for the seat.', ledger: [...new Set(R.log.slice(-6).map(l => l.text).concat(S.truths.slice(-2)))] };
    G.end(S.ending, true);
  }
  // ---- the account: who told Tobia about Aurelio ----------------------------------------
  function namedFranco(asker) {
    set('named-franco'); note('franco', has('franco-lie-yes') ? 'You promised Franco you would say Sergio, then told Dario it was Franco.' : 'You told Dario it was Franco who told you about Aurelio.');
    later(30, () => { if (alive('franco')) { say(null, has('franco-lie-yes') ? 'Across the room Franco hears Dario say his name, and puts the cleaver down very carefully.' : 'Franco hears his name in Dario’s mouth.'); } });
    set('seat-dario-franco');
    if (has('franco-asked')) later(90, () => motive('franco', 'cleaver', has('franco-lie-yes') ? 'He asked you for one small lie and you promised it. Then you gave Dario his name. He has been afraid of Dario since the day Dario came; now he is more afraid of the one who talks.' : 'He asked you to protect him from Dario and you gave Dario his name instead. Fear makes him practical.', true));
  }
  function namedSergio() {
    set('named-sergio'); note('sergio', 'You told Dario it was Sergio who told you about Aurelio. It was not.'); conflict('dario', 'sergio', 'you told Dario that Sergio had talked');
    affect('franco', { t: 1 });
    // Dario will take Sergio to see the canal after the next dinner, unless something changes
    set('dario-sergio-plan');
  }
  function warnSergio() { set('warned-sergio'); me('Stay away from Dario tonight. He thinks you told me about the priest.'); say('sergio', '(He takes a long time to light his cigarette.) Cristo. And who told him that.'); affect('sergio', { g: 1.6, t: -1 }, 'Sergio worked out you had given Dario his name to protect someone else.'); say('sergio', 'Thirty years I didn’t go in. I can not go in for one more night.'); }
  function retract() { set('retracted'); me('It wasn’t Sergio who told me. I lied.'); say('dario', '(He looks at you the way he looks at the altar.) Then who.'); ch([['“Franco.”', () => { me('Franco.'); namedFranco('dario'); affect('dario', { g: .6 }, 'You lied to Dario about Sergio before you told him the truth.'); }], ['“I won’t say.”', () => { me('I won’t say.'); affect('dario', { g: 1.2 }, 'You admitted you had lied to Dario and would not say who had really told you.'); }]]); }
  function sergioCanal() {
    if (!has('dario-sergio-plan') || has('retracted') || has('warned-sergio') || !alive('sergio') || !alive('dario')) return;
    if (G.zone() === 'home' && canalComplicity()) return;
    set('sergio-gone-out'); if (G.zone() === 'home') say(null, 'After dinner Dario asks Sergio to come and look at the canal with him. Sergio laughs, and goes.');
    later(30, () => { if (!alive('sergio') || !alive('dario')) return; stageFeud('dario', 'sergio', 'you telling Dario that Sergio had talked about Aurelio. It had been Franco'); });
    later(140, () => { if (alive('sergio')) return;
      if (alive('franco')) later(60, () => motive('franco', 'cleaver', 'You said Sergio’s name because he asked you to. Then Sergio was in the canal. Franco cannot carry that, so he has put it down on you.', true)); });
  }
  // ---- the cellar ---------------------------------------------------------------------
  function darioGoesDown() {
    if (!alive('dario') || has('cellar-over') || !R.reqs.dario || R.reqs.dario.outcome !== 'accepted') return;
    set('dario-down'); if (G.zone() === 'home') say(null, 'Dario gets up from the table and goes to the cellar hatch. Il Primo watches him go.');
    leaveHouse('dario', () => { sendTo('dario', 'cellar', 0, -.6, Math.PI); });
    later(240, () => { if (!has('cellar-came') && !has('cellar-over')) { set('cellar-over'); const n = npcOf('dario'); if (n) returnHome(n); affect('dario', { g: 2 }, 'You promised to sit with Dario in the cellar and you did not come.'); if (G.zone() === 'home') say('dario', '(Back at the table, to nobody.) Nobody came.'); if (S.rel.dario.marked || has('lied-aurelio')) motive('dario', 'cord', 'You promised to watch him and left him alone with it. He has decided Il Bianco has started in you instead, and that he will be the one who sees it finish.'); } });
  }
  function cellarScene() {
    set('cellar-came'); set('cellar-over');
    say(null, 'Dario is kneeling at the turntable. The record turns without a sound. He has taken nothing out of his ears; there was nothing in them.');
    say('dario', 'Listen. (Nothing.) There. Do you hear it filling? (His nose has started to bleed. He doesn’t wipe it.)');
    say(null, 'He presses both hands over his own mouth and nose and holds them there.');
    ch([
      ['“Dario. I’m looking at you. I see you.”', () => { me('Dario. I’m looking at you. I see you.'); say(null, 'His hands come down. He starts to cry like someone who has been holding it since he was nineteen.'); affect('dario', { t: 3, g: -3 }); set('dario-seen'); returnHome(npcOf('dario')); }],
      ['(Hold his wrists.)', () => { say(null, 'He fights you, hard, then all at once he stops.'); affect('dario', { t: 1.5, g: -1 }); returnHome(npcOf('dario')); }],
      ['(Watch.)', () => { say(null, 'You watch. After a long time his hands relax. He is smiling.'); memberDies('dario', '(Dario is lying by the turntable when they come down for the record. He is smiling.)', 'Dario filled himself in the cellar with his hands over his mouth. You were there. You watched, because he asked you to.'); }],
      ['(Go back up the stairs.)', () => { say(null, 'You go. Behind you, the needle hisses in the run-out groove.'); memberDies('dario', '(Dario is lying by the turntable when they come down for the record. Nobody was with him.)', 'Dario filled himself in the cellar. You went down, saw what he was doing, and went back up.'); }]
    ], { timeout: 14, silence: () => memberDies('dario', '(Dario is lying by the turntable when they come down for the record. He is smiling.)', 'Dario filled himself in the cellar while you stood there and said nothing.') });
  }
  // ---- the five places where it can happen ----------------------------------------------
  function updateMotives(dt) {
    for (const m of Object.values(R.motives)) {
      if (!m.alive || R.dead.has(m.k) || R.scene) continue;
      const age = now() - m.born;
      if (m.kind === 'lead' && !m.placed && age > 30) { m.placed = true; if (G.zone() === 'home' && alive('primo')) say('primo', 'Walter has gone to the church with the charges. He asked if you would give him a hand. (He says it to his plate.)'); sendTo('walter', 'road', 33.5, -14.2, Math.PI * .9); }
      if (false && m.kind === 'cleaver' && !m.placed && age > 25 && G.zone() === 'home' && !S.ui) { m.placed = true; say(null, 'Franco gets up, takes the joint from the cold larder, and goes to the kitchen table to cut it.'); walkTo('franco', [[-8.1, npcOf('franco')?.object.position.z ?? 0], [-8.1, -5.2], [-8.05, -5.75]], () => { const n = npcOf('franco'); if (n) n.object.rotation.y = Math.PI; }); }
      if (m.kind === 'cord' && !m.placed && age > 40 && G.zone() === 'home' && !S.ui && near('dario', 12)) { m.placed = true; say('dario', '(He stops beside your chair.) Come down later. I’ll show you instead.'); later(6, () => leaveHouse('dario', () => sendTo('dario', 'cellar', 0, -.6, Math.PI))); }
      if (!G.canAct() || S.ui || G.linesBusy()) continue;
      if (m.kind === 'fridge' && age > 40 && G.zone() === 'home' && near('gabri', 3.2) && alone(5, ['gabri'])) { fridgeScene(m); return; }
      if (m.kind === 'lead' && m.placed && G.zone() === 'road' && near('walter', 7)) { leadScene(m); return; }
      if (m.kind === 'cord' && m.placed && G.zone() === 'cellar' && near('dario', 3.4)) { cordScene(m); return; }
    }
  }
  const mercy = () => G.difficulty() === 0;
  // ---- v29: the violence module, built on these helpers --------------------------------
  let VIO = null;
  function vio() {
    if (VIO) return VIO;
    // walk a body toward a point in a zone, around furniture, at a person's pace
    const stepTo = (n, tx, tz, sp, dt, zone) => { navStep(n, tx, tz, sp, dt, zone); };
    const wallNear = (pos, r) => { const Z = zoneOf(G.zone()); return !!Z && (solidAt(Z, pos.x, pos.z, r) || pos.x < Z.bounds.minX + r || pos.x > Z.bounds.maxX - r || pos.z < Z.bounds.minZ + r || pos.z > Z.bounds.maxZ - r); };
    const wallBehind = (dist) => { const Z = zoneOf(G.zone()), p = playerPos(); G.camera.getWorldDirection(tmp2); const x = p.x - tmp2.x * dist, z = p.z - tmp2.z * dist; return !Z || solidAt(Z, x, z, .3) || x < Z.bounds.minX || x > Z.bounds.maxX || z < Z.bounds.minZ || z > Z.bounds.maxZ; };
    VIO = createViolence({ G: Object.assign(Object.create(G), { anchor: G.playerAnchor }), S, R, THREE, SOCIAL, nm, UP, pick, now, say, me, ch, later, note, affect, conflict, defuse, kill, click, motive, live, alive, present, near, alone, playerPos, sees, attention: () => attention(), witnesses, CIRCLE, solidAt, zoneOf, sendTo, returnHome, keepHome, leaveHouse, walkTo, has, set, tense, startBleed, B, npcOf, inKitchen, playerLooksAt, dist2, closeUI, TOOL, mercy, sameZone, stand, stepTo, wallNear, wallBehind, crowdStep, crowdReset });
    return VIO;
  }
  function cupScene(m) {
    R.scene = 'cup'; const n = npcOf('ines'), p = playerPos();
    walkTo('ines', [[p.x + .8, p.z + .4]], () => {});
    say('ines', 'You look cold. Here — (A cup, steaming.) For the nose. Drink it while it’s warm.');
    ch([
      ['(Drink it.)', () => { if (mercy()) { say(null, 'Ines’s hand stops your wrist halfway. She takes the cup back without a word and pours it into the husband’s bowl.'); defuse('ines', 'Ines could not let you drink it.'); R.scene = null; return; } kill('ines', 'cup'); }],
      ['“You drink first.”', () => { me('You drink first.'); say(null, 'She holds the cup for a long moment. Then she sets it down on the table and sits, as if her legs have gone.'); say('ines', 'I can’t. I never can. I only ever do it for other people.'); defuse('ines', 'You asked Ines to drink first.'); R.scene = null; }],
      ['“Ines, I know what’s in it.”', () => { me('Ines, I know what’s in it.'); say('ines', '(She doesn’t move.) Then you know I meant it kindly.'); defuse('ines', 'You told Ines you knew what was in the cup.'); R.scene = null; }],
      ['(Leave it on the table.)', () => { say(null, 'She watches the cup go cold. Then she pours it into the husband’s bowl and goes back to the stove.'); m.born = now() + 60; R.scene = null; }]
    ], { timeout: 14, silence: () => { say(null, 'She lifts the cup to your mouth herself, the way she has lifted a hundred cups to a hundred mouths.'); if (mercy()) { defuse('ines', 'She could not finish it.'); R.scene = null; } else kill('ines', 'cup'); } });
  }
  function fridgeScene(m) {
    R.scene = 'fridge';
    say('gabri', '(Bright, too bright.) Sit with me. The light’s enough for two.');
    ch([
      ['(Sit down beside him.)', () => { if (mercy()) { say(null, 'His hand comes out from behind his back with the bread knife in it, and stays there, shaking. He puts it on the floor.'); defuse('gabri', 'Gabri could not do it.'); R.scene = null; return; } R.scene = null; say(null, 'You sit. The fridge hums. His hand comes out from behind his back.'); const n = npcOf('gabri'); if (n) G.peril.wield(n, 'knife'); vio().strike(m, 'thrust'); }],
      ['“I knew what was in the thermos, Gabri. I’m sorry.”', () => { me('I knew what was in the thermos, Gabri. I’m sorry.'); say(null, 'He looks at you as if nobody has ever told him the truth before. The bread knife, which was behind his back, goes on the floor between his feet.'); defuse('gabri', 'You told Gabri the truth about the thermos, at the fridge.'); R.scene = null; }],
      ['“Not now, Gabri.”', () => { me('Not now, Gabri.'); say('gabri', '(He laughs.) It’s never now.'); m.born = now(); R.scene = null; }]
    ], { timeout: 12, silence: () => { say('gabri', 'Sit.'); R.scene = null; m.born = now() - 30; affect('gabri', { g: .4 }, 'You stood there in the fridge light and said nothing to Gabri.'); } });
  }
  function leadScene(m) {
    R.scene = 'lead';
    say('walter', 'Good. Hands. (He holds out the end of a red lead.) Hold this. Stand there by the wall and don’t let it go slack. I’ll check the line and call you back.');
    ch([
      ['(Take the lead.)', () => { if (mercy()) { say(null, 'He walks fifty paces down the lane and stops, and stands there a long time, and then calls you back.'); defuse('walter', 'Walter called you back.'); R.scene = null; return; } R.scene = null; say(null, 'He walks away along the lane, paying out the line. You count. At forty, somewhere behind the church wall, a small dry click, and a hiss that runs along the wire toward your hand.'); vio().blast(m); }],
      ['“Hold it yourself.”', () => { me('Hold it yourself.'); say('walter', '(He coils it slowly.) Another time.'); m.born = now(); R.scene = null; }],
      ['“It wasn’t your fault, Walter. He was always going to go.”', () => { me('It wasn’t your fault, Walter. He was always going to go.'); say(null, 'Walter stands with the coil of red lead in both hands like someone told, at last, where the weight goes.'); defuse('walter', 'You told Walter where the weight had gone.'); returnHome(npcOf('walter')); R.scene = null; }]
    ], { timeout: 14, silence: () => { say(null, 'He puts the lead in your hand himself and walks away along the lane, measuring. Then, behind the church wall, a click, and a hiss that runs along the wire toward your hand.'); if (mercy()) { defuse('walter', 'He could not do it.'); R.scene = null; } else { R.scene = null; vio().blast(m); } } });
  }
  function cleaverScene(m) {
    R.scene = 'cleaver';
    say('franco', 'So the priest gets on the scooter— (He lets it die.) Come here. Hold the joint for me. Both hands.');
    ch([
      ['(Hold the joint.)', () => { if (mercy()) { say(null, 'The cleaver comes down an inch from your fingers and stays there.'); defuse('franco', 'Franco missed on purpose.'); R.scene = null; return; } kill('franco', 'cleaver'); }],
      ['“Why do you keep the knife so clean, Franco?”', () => { me('Why do you keep the knife so clean, Franco?'); say(null, 'Franco looks at the blade. Thirty years, and nobody has asked.'); say('franco', 'So it doesn’t look like what it is. (He puts it down.) Go on. Go and eat.'); defuse('franco', 'You asked Franco why he keeps the knife clean.'); R.scene = null; }],
      ...(has('named-franco') && !has('dario-sergio-plan') ? [['“Dario made me say it. I’m sorry.”', () => { me('Dario made me say it. I’m sorry.'); say('franco', 'Dario didn’t make you. (But he puts the cleaver down.) Madonna cane. Get out of my kitchen.'); defuse('franco', 'You apologised to Franco in the kitchen.'); R.scene = null; }]] : []),
      ['(Walk out of the kitchen.)', () => { m.born = now(); R.scene = null; }]
    ], { timeout: 12, leave: () => { m.born = now(); R.scene = null; }, silence: () => { if (mercy()) { defuse('franco', 'He couldn’t.'); R.scene = null; } else kill('franco', 'cleaver'); } });
  }
  function cordScene(m) {
    R.scene = 'cord';
    say('dario', '(He is kneeling at the turntable.) Kneel with me. Just for a moment. I want to show you what it is.');
    ch([
      ['(Kneel.)', () => { if (mercy()) { say(null, 'Something cold touches your throat and is taken away again. Behind you Dario is crying.'); defuse('dario', 'Dario could not finish it.'); R.scene = null; return; } R.scene = null; say(null, 'You kneel. The record turns. Behind you, the small sound of beads being wound round knuckles, twice.'); vio().strike(m, 'grip'); }],
      ['“Dario. I see you.”', () => { me('Dario. I see you.'); say(null, 'The rosary in his hands, wound twice round his knuckles, goes slack.'); defuse('dario', 'You told Dario you saw him, in the cellar.'); returnHome(npcOf('dario')); R.scene = null; }],
      ['(Go back up the stairs.)', () => { m.born = now(); R.scene = null; }]
    ], { timeout: 12, leave: () => { m.born = now(); R.scene = null; affect('dario', { g: .4 }, 'You walked away from Dario at the turntable.'); }, silence: () => { if (mercy()) { defuse('dario', 'He could not.'); R.scene = null; } else { R.scene = null; vio().strike(m, 'grip'); } } });
  }
  const DEATH = {
    cup: 'Ines held the cup to your mouth the way she had held it to a hundred mouths on the ward, and kept her other hand on the back of your neck, warm, until you were asleep, and then after. “There,” she said. “Nobody here fills alone.”',
    fridge: 'Gabri waited until you sat down in the fridge light. The bread knife was behind his back the whole time he was smiling. Afterwards he sat with you for an hour, talking, because for once someone was not going to leave.',
    lead: 'Walter walked back along the lane, paying out the line, measuring. You counted to sixty, then to a hundred. He did not call you back. He checked the line twice; he always checks it twice.',
    cleaver: 'Franco never finished the joke. Thirty years of clean cuts for strangers’ tables. Afterwards he washed the blade, and the board, and his hands, and sat down to eat.',
    cord: 'Dario prayed first, kneeling behind you, and then the rosary went round your throat, twice, the way he winds it round his knuckles at grace. He wanted to see Il Bianco finish in someone. He watched very carefully.',
    cloth: 'Ines came up behind you with the white cloth she is always folding and held it over your mouth and nose, and hummed, the way she does on the ward at four in the morning, until Il Bianco had filled you. Nobody here fills alone.',
    knife: 'You heard the floor once, behind you. Then the knife, which is an ordinary bread knife, the one on the kitchen table, the one everybody uses.',
    burin: 'Marta came from behind with her burin, the way she cuts a figure into the grain: one long stroke, and then the small careful ones. Afterwards she carved it, and in the carving it was you who had done something to her first.',
    hands: 'Hands, from behind, on your throat. No word. Somebody counting under their breath, the way a man counts a load.',
    belt: 'A belt, from behind, pulled tight by a man who had spent thirty years not going in. This time he went in.',
    cushion: 'A cushion from the settle, over your face, held by someone very light who hummed four notes and stopped on the fifth, where there is only breath.',
    van: 'The van came out of the fog with its lights off and did not brake. Afterwards they said it was the fog. Nobody on the provinciale could see anything that night.',
    gas: 'The hatch did not open. The vents had been taped over from outside. It was sweet, and then it was heavy, and then it was white. Sergio had always said that was all Il Bianco ever was.',
    collapse: 'The charges under the pews went at the second hiss. The church came down inward, the way Walter had measured it to, with you on the altar step looking for a tape measure that was never there.',
    butcher: 'Franco came across the kitchen talking about the joint, the way he talks about the joint every Sunday. The knife was the one from the board. He did it the way he does everything, without hurrying, with his weight behind it. Afterwards he washed the blade, and the board, and his hands, and sat down to eat, and asked Anna for the coarse salt.',
    wrench: 'Pino swung the wrench the way you swing it at a nut that has rusted on: with all of you, and your eyes shut. Afterwards he sat in the van with the door open for an hour and did not start it. Nobody went out to him.',
    pit: 'Walter slid the lid back over the cesspit, carefully, the way it should always have been. He said afterwards that he had been meaning to fix that lid for years. He said it at the table, and everybody agreed: years.',
    ditch: 'He came down the bank with the knife from the kitchen held low, the way you carry something you do not want the neighbours to see. You had the rope in your hand. Afterwards they put you in the water under the poplar, where the duckweed closes over by itself, and tied nothing to the stake.',
    ditchHands: 'Hands on the back of your neck, and the bank going out from under you, and the water, which is not deep, which was never deep. Somebody knelt on your back and counted. Aurelio’s paper went in with you and came apart.',
    hook: 'The hoist chain let go. The hook came down where you were standing, the one they hang the carcasses from, and Franco had oiled the ratchet that morning.'
  };
  function kill(k, kind, { noMercy = false } = {}) {
    if (mercy() && !noMercy) { say(null, `At the last moment ${nm(k)} cannot. ${pick(['Their hands drop.', 'They step back into the dark.', 'They are crying.'])}`); defuse(k, `${nm(k)} could not go through with it.`); R.scene = null; R.armed = null; G.el('gas')?.style.setProperty('opacity', '0'); return; }
    R.scene = 'dead'; S.killer = k; const m = R.motives[k];
    G.audio()?.killSting?.(); G.glitch?.(2);
    const lines = [m?.why || ''];
    lines.push(...R.log.filter(l => l.k === k).map(l => l.text).slice(-5));
    lines.push(...S.truths.filter(t => /Il Primo|watches|arranged/.test(t)).slice(-1));
    if (R.napkins && S.napkinText) lines.push('Livia had warned you. ' + S.napkinText.replace(/^\(A napkin[^)]*\)\s*/, ''));
    const could = ({ cup: 'An apology, before. Or asking her to drink first.', fridge: 'The truth about the thermos. He had never been told the truth.', lead: 'Telling him where the weight went. Or not holding anything for him.', cleaver: 'Anyone asking him why he keeps the knife so clean.', ditch: 'Putting the rope back in the water. Or saying his words back to them: they would have let you go up to the house.', ditchHands: 'Putting the rope back in the water. Or running, when the first one came down the bank.', cord: 'Being looked at. That was all he had ever asked for.', gas: 'Not going down. Or the vent, on the wall to the left.', collapse: 'Leaving at the first hiss.', hook: 'Stepping out from under the chain when it ratcheted.', butcher: 'Getting out of the way when the knife went back. Or not being alone in the kitchen with him. Or asking him why he keeps it so clean.', wrench: 'Getting down when the wrench went back over his shoulder. Or not letting him stand between you and the door.', pit: 'The smell of drains, and the plastic sagging in the torchlight. Or climbing, instead of waiting for help.', van: 'The van parked where nobody parks it. Moving out of its line when the engine started.', cup: 'Not drinking it. Or the basin, in time.', van: 'Stepping off the road when you heard the engine.' })[kind] || 'Turning round. Saying the one thing they needed to hear, face to face. Not being alone with them.';
    lines.push('What would have stopped it: ' + could);
    G.el('gas')?.style.setProperty('opacity', '0');
    S.ending = { id: 'assassination', title: { cup: 'The Cup', fridge: 'The Fridge Light', lead: 'The Line', cleaver: 'The Board', cord: 'The Cellar', cloth: 'The Cloth', knife: 'The Bread Knife', burin: 'The Burin', hands: 'Hands', belt: 'The Belt', cushion: 'The Cushion', van: 'The Road', gas: 'The Vents', collapse: 'The Church', hook: 'The Hook', ditch: 'The Ditch', ditchHands: 'The Ditch', butcher: 'The Board', wrench: 'The Wrench', pit: 'The Lid' }[kind] || 'The Assassination', small: 'ENDING · THE ASSASSINATION', copy: DEATH[kind] + (G.flags.has('primo-gone') ? alive('ines') ? ' Ines asked who had been with you, and wrote the name down on the seating list. Then she set your place.' : ' Somebody asked who had been with you, and wrote the name down on the seating list. Then they set your place.' : ' Il Primo had his earplugs in. When they told him, he asked who had been with you, and wrote the name down.'), voice: 'There was no monster. There was a reason, and nobody near you.', ledger: [...new Set(lines.filter(Boolean))].slice(0, 9) };
    // v40: he sees it, and then he goes down, and then it is dark: only then the ending
    const n = npcOf(k); if (G.peril?.deathFall && n && G.zone() !== 'void') { G.peril.deathFall({ n: kind === 'van' ? null : n, kind }, () => G.end(S.ending, true)); } else G.end(S.ending, true);
  }
  // ===================================================================================
  // v25 — THE CLICK. When something Tobia says or does makes a particular person decide he has
  // to disappear, that person stops being a face at the table. Their chair is empty. They are in
  // the rooms he walks into, behind him on the stairs, moving only when he is not looking. They
  // kill with what is in their own hands. They send him on errands into rooms that are already
  // set. And sometimes they ask him to hold the lamp while they kill somebody else.
  // ===================================================================================
  const HIDDEN = { ines: true, gabri: true, franco: true, anna: true, marta: true, livia: true };
  const TOOL = { ines: ['cloth', 'the white cloth she is always folding'], gabri: ['knife', 'the bread knife'], franco: ['cleaver', 'the cleaver'], anna: ['knife', 'the long kitchen knife'], marta: ['burin', 'her burin'], dario: ['cord', 'his rosary'], walter: ['hands', 'his hands'], pino: ['hands', 'his hands'], sergio: ['belt', 'his belt'], livia: ['cushion', 'a cushion from the settle'], ottavio: ['hands', 'his hands'] };
  const LIES = { franco: 'Looking for the lamp oil. You?', marta: 'The light is better for the beams in here.', gabri: 'I was just walking. Can’t I walk?', anna: 'Ines sent me to find you. Dinner.', dario: 'I was praying. You interrupted.', sergio: 'Thought I heard you. Wanted a smoke, that’s all.', livia: '(She hums the four notes and smiles.)', walter: 'Measuring. Somebody has to.', pino: 'Getting something from the van.', ines: 'There you are. You look pale. Come here, let me see your nose.', ottavio: '(He holds up his palm: listening to the floor.)' };
  // a sudden decision, made in a second, by one person, for one reason
  function click(k, why) {
    if (!k || k === 'primo' || G.difficulty() === 0 && false) return;
    if (R.dead.has(k) || live(k) || (SOCIAL[k]?.violence ?? 0) < .1) return;
    const plan = vio().planFor(k, 'stalk');
    motive(k, plan, why, plan === 'stalk' ? !!HIDDEN[k] : false);
    if (G.zone() === 'home' && near(k, 9)) G.line(pick([`(${nm(k)} looks at you, once, and then very carefully at nothing.)`, `(Something goes out of ${nm(k)}’s face, the way a light goes out in another room.)`, `(${nm(k)} laughs at something nobody said.)`]));
  }
  // ===================================================================================
  // v35 — ERRANDS. At the end of the first dinner everyone at the table asks Tobia for something, in
  // public, in words that sound ordinary. What each one really wants he finds out when he goes to them.
  // An errand can change while he carries it: it becomes a TEST (the requester and their people watch,
  // and whatever he does is weighed by the whole table) or a TRAP (the requester decides, and the
  // errand is where it happens). What turns it is always something Tobia did: who he was seen talking
  // to, how he answered when someone asked him straight out, what he was seen looking at.
  // ===================================================================================
  const ERRAND = {
    thermos: { k: 'ines', ask: 'INES: When you can, come to the stove. I need a pair of young hands.', label: 'a pair of hands at the stove', obj: ['basin', 'belong-photo'], dark: true },
    anna: { k: 'anna', ask: 'ANNA: There is a place at the end of this table that needs somebody. I’ll show you which.', label: 'a place at the table', obj: ['belong-bowl'] },
    pino: { k: 'pino', ask: 'PINO: My van’s making a noise. Come and listen to it, you’ve got young ears.', label: 'listen to the van', obj: ['van'], secret: true },
    walter: { k: 'walter', ask: 'WALTER: I’ll want you for a small job. Measuring. You have steady hands.', label: 'a small job, measuring', obj: ['van', 'dresser-door', 'belong-keys'], dark: true },
    franco: { k: 'franco', ask: 'FRANCO: Come by the board. I’ll show you how we cut, here. (Nobody laughs.)', label: 'at the board', obj: ['belong-knife'], dark: true },
    gabri: { k: 'gabri', ask: '(Gabri says nothing. He taps the chair beside him at the fridge, twice.)', label: 'the chair by the fridge', obj: ['belong-photo'], gate: () => has('pino-yes') || has('pino-maybe'), wait: 'GABRI: (He shakes his head.) Not yet. When it’s time, you’ll know.' },
    marta: { k: 'marta', ask: 'MARTA: I want to draw you. Come to the cellar stairs when the light is right.', label: 'the cellar stairs', obj: ['beam'] },
    dario: { k: 'dario', ask: 'DARIO: Sit with me one evening. That’s all. Just sit.', label: 'sit with him one evening', obj: ['beam', 'belong-earplugs'] },
    livia: { k: 'livia', ask: '(Livia slides a folded napkin to your place. It is blank, for now.)', label: 'the napkin', obj: [] },
    skull: { k: 'dario', label: 'the willow', obj: ['grave-head'] }
  };
  const rival = (a, b) => (CIRCLE[a] === 'faithful' && CIRCLE[b] === 'doubters') || (CIRCLE[a] === 'doubters' && CIRCLE[b] === 'faithful') || (S.between[a + '>' + b] || 0) + (S.between[b + '>' + a] || 0) > 0;
  const heP = (k) => (FEM.has(k) ? 'she' : 'he'), HeP = (k) => heP(k)[0].toUpperCase() + heP(k).slice(1);
  function errand(id) { const M = R.reqs[id]; return M && M.given ? M : null; }
  function assignErrands() {
    const given = [];
    for (const id of Object.keys(ERRAND)) { if (id === 'skull' || !alive(ERRAND[id].k)) continue; R.reqs[id] = Object.assign(R.reqs[id] || { state: 'given' }, { given: true, at: now(), nature: 'errand', causes: [], snapAt: -1e9 }); given.push(id); }
    R.cd = 150;
    G.journal({ id: 'errands', title: 'What they asked for', description: 'At the end of the first dinner every one of them asked me for something, out loud, in front of the others. ' + given.map(id => `${nm(ERRAND[id].k)}: ${ERRAND[id].label}.`).join(' ') + ' Il Primo said I did not have to do any of it, and that they would all know which.', kind: 'the house', zone: 'home' });
    errandsHud(true);
  }
  // the requester, or one of their own, sees it: the errand turns
  function snapErrand(id, cause, detail, severe = false) {
    const M = errand(id); if (!M || M.nature === 'trap' || M.closed) return false;
    if (now() - M.snapAt < 40) return false;
    const k = ERRAND[id].k; if (!alive(k) || live(k)) return false;
    const canTrap = (SOCIAL[k]?.violence ?? 0) >= .15;
    const next = M.nature === 'errand' ? (severe && canTrap ? 'trap' : 'test') : canTrap ? 'trap' : 'test';
    if (next === M.nature) return false;
    M.nature = next; M.snapAt = now(); M.causes.push({ cause, detail, t: now() });
    const n = npcOf(k), U = nm(k);
    if (next === 'test') {
      if (n) { n.stareUntil = G.elapsed() + 40; n.forceEmo = { contempt: .4, serene: .2 }; later(40, () => { if (n.forceEmo?.contempt === .4) n.forceEmo = null; }); }
      for (const p of present()) if (CIRCLE[p.key] === CIRCLE[k] && p.key !== k) p.npc.stareUntil = G.elapsed() + 25;
      G.line(pick([`(${U} has stopped what ${heP(k)} was doing. ${HeP(k)} is watching you now, and not hiding it.)`, `(${U} says something to the person beside ${FEM.has(k) ? 'her' : 'him'} without taking ${FEM.has(k) ? 'her' : 'his'} eyes off you.)`]));
      tense(.18); G.peril?.shock?.(.25);
    } else {
      if (n) { n.stareUntil = G.elapsed() + 6; n.forceEmo = { joy: .35, contempt: .5 }; }
      G.audio()?.mechanicalTone?.(46, 38, 3.2, 'sine', .09, 0); G.audio()?.mechanicalNoise?.(1.6, 220, .7, .05, 0);
      G.line(pick([`(${U} smiles at you for the first time. It does not reach ${FEM.has(k) ? 'her' : 'his'} eyes.)`, `(Somewhere in the house a drawer is opened and shut again, very carefully. When you look, ${U} is already looking back.)`, `(${U} turns away to the wall. ${HeP(k)} stays like that, quite still, for a long time.)`]));
      G.mark?.(`${U.toUpperCase()} — THE ERRAND IS A TRAP`, `${detail}. Whatever you do next for ${U}, ${heP(k)} will be ready.`, 'trap');
      tense(.35); G.peril?.shock?.(.55); G.glitch?.(.5); G.peril?.flash?.('collapse', 110);
      S.truths.push(`${U}'s errand (${ERRAND[id].label}) became a trap: ${detail}.`);
      // a trap set on something already agreed waits for him to go near it, or not for long
      if (R.reqs[id].state === 'done') M.springAt = now() + 40 + Math.random() * 30;
    }
    note(k, `${detail}. ${U}'s errand became a ${next}.`);
    errandsHud(true); return true;
  }
  function springTrap(id, where) {
    const M = errand(id); if (!M || M.sprung || M.nature !== 'trap') return;
    const k = ERRAND[id].k; if (!alive(k) || live(k)) return;
    M.sprung = true; M.springAt = null;
    click(k, `${nm(k)} turned the errand (${ERRAND[id].label}) into a trap: ${M.causes.map(c => c.detail).slice(-1)[0] || 'something you did'}.`);
    const m = R.motives[k]; if (m) { m.trap = true; m.bold = true; m.high = true; }
    G.mark?.(`${nm(k).toUpperCase()} HAS DECIDED`, where || `The errand was the trap. ${HeP(k)} is coming for you now.`, 'trap');
    // v36: it is seen to spring
    G.peril?.trapPulse?.(); G.peril?.flash?.('collapse', 160);
    const n = npcOf(k), here = n && sameZone(n) && n.object.visible;
    if (here) {
      const head = () => n.rig?.head?.getWorldPosition(new THREE.Vector3()) || n.object.position.clone().setY(1.6);
      for (let i = 1; i <= 30; i++) later(i * .03, () => { if (G.canAct() || !R.scene) G.aim(head(), .18); });   // his eyes go to them
      const tool = m ? arm(m, n) : null; n.forceEmo = { anger: 1, contempt: .4 }; n.stareUntil = G.elapsed() + 30; n.seated = false;
      G.line(`(${nm(k)} puts down what ${heP(k)} was holding${tool ? ` and takes up ${TOOL[k][1]}` : ''}. ${HeP(k)} looks at you.${G.zone() === 'home' ? ' Everyone else looks at their plates.' : ''})`);
      if (G.zone() === 'home') for (const p of present()) if (p.key !== k && p.key !== 'primo') { p.npc.stareUntil = 0; p.npc.lookAt = null; }
      // a hunter now, in this room, face to face
      if (m && m.kind === 'stalk' && !m.hunt) { keepHome(n); m.hunt = { state: 'stalk', where: null, t: 0, seenT: 0, cd: 2.5 }; placeH(m, G.zone(), n.object.position.x, n.object.position.z, n.object.rotation.y); m.hunt.state = 'stalk'; }
    } else G.line(pick([`(Somewhere in the house a chair goes over. Nobody picks it up.)`, `(A door bangs, far off in the house, and then another, nearer.)`]));
    tense(.5);
    errandsHud(true);
  }
  // every answer to an errand moves the whole table, not only the one who asked
  function tableReact(id, outcome) {
    const M = errand(id), E = ERRAND[id]; if (!M || !E || outcome === 'offered') return;
    const k = E.k, c = CIRCLE[k], test = M.nature === 'test';
    const good = ['accepted', 'bargained'].includes(outcome), bad = ['refused', 'silent', 'insulted', 'lied', 'ignored'].includes(outcome);
    const act = `errand-${id}-${outcome}-${test ? 't' : 'e'}`;
    if (!ACTS[act]) {
      const fx = {}, m = test ? 1.8 : 1;
      for (const x of keys) { if (x === k) continue; const same = CIRCLE[x] === c, riv = rival(k, x);
        if (good) fx[x] = same ? { t: .35 * m } : riv ? { g: .4 * m } : CIRCLE[x] === 'carers' && E.dark ? { f: .35 * m } : { t: .08 * m };
        else if (bad) fx[x] = same ? { g: .45 * m } : riv ? { t: .35 * m } : {};
        else fx[x] = same ? { g: .18 * m } : {}; }
      const who = nm(k), verb = good ? `said yes to ${who} (${E.label})` : bad ? `turned ${who} down (${E.label})` : `put ${who} off (${E.label})`;
      ACTS[act] = { truth: verb, fx, base: {}, reads: good ? { faithful: [`does whatever ${who} asks. Good`], carers: [`let ${who} put something on him he doesn’t understand`], doubters: [`is running ${who}’s errands now`] } : bad ? { faithful: [`turned ${who} down. In front of everyone`], carers: [`said no to ${who}. I don’t know if that was brave`], doubters: [`told ${who} where to put it`] } : { faithful: [`is making ${who} wait`], carers: [`hasn’t decided about ${who}`], doubters: [`is keeping ${who} hanging`] } };
    }
    const seen = (test ? present().map(p => p.key) : witnesses(playerPos(), { speech: true })).filter(x => x !== k && x !== 'primo');
    if (test) { S.allLookUntil = now() + 2.5; }
    gesture(act, { seenBy: seen });
    // the one who asked
    faceReact(k, good ? 'warm' : bad ? 'cold' : 'fear');
    if (M.nature === 'trap' && !M.sprung) later(3 + Math.random() * 3, () => springTrap(id, `You went to ${nm(k)} for the errand, and ${heP(k)} had already decided.`));
    errandsHud(true);
  }
  // the three things that turn an errand
  function errandTalk(k) {   // Tobia talks with k: whose errands does that compromise, and who saw?
    const heard = witnesses(playerPos(), { speech: true }), seen = witnesses(playerPos());
    for (const id of Object.keys(ERRAND)) {
      const M = errand(id), r = ERRAND[id].k; if (!M || r === k || !alive(r)) continue;
      const watcher = [r, ...keys.filter(x => CIRCLE[x] === CIRCLE[r] && x !== k)].find(x => seen.includes(x) || heard.includes(x)); if (!watcher) continue;
      const secretOut = ERRAND[id].secret && (has('pino-yes') || has('pino-maybe')) && ['dario', 'walter'].includes(k);
      if (!rival(r, k) && !secretOut) continue;
      snapErrand(id, 'talk', `${nm(watcher)} saw you talking with ${nm(k)}`, secretOut || (S.between[r + '>' + k] || 0) > 0);
    }
  }
  function onInspect(item) {
    const id0 = item?.id; if (!id0 || G.zone() === 'darkroom') return;
    const seen = witnesses(playerPos());
    for (const id of Object.keys(ERRAND)) {
      const M = errand(id), E = ERRAND[id]; if (!M || !E.obj.includes(id0)) continue;
      if (M.nature === 'trap' && !M.sprung && R.reqs[id].state === 'done') { springTrap(id, `You went back to ${item.title || 'it'}. ${nm(E.k)} was waiting for exactly that.`); continue; }
      const watcher = [E.k, ...keys.filter(x => CIRCLE[x] === CIRCLE[E.k])].find(x => seen.includes(x)); if (!watcher) continue;
      snapErrand(id, 'object', `${nm(watcher)} saw you at ${(item.title || item.prompt || 'it').replace(/^\[ E \] /, '').toLowerCase()}`, M.nature === 'test');
    }
  }
  // asked straight out: someone from another circle wants to know what the errand is
  function directAsk() {
    if (G.zone() !== 'home' || !G.canAct() || S.ui || R.scene || R.active || R.beckon || G.linesBusy() || S.gather.active || now() - (R.askedAt || -1e9) < 110 || !beatOK(50)) return;
    for (const id of Object.keys(ERRAND)) {
      const M = errand(id), E = ERRAND[id]; if (!M || M.askedBy || M.closed || !['done', 'talk'].includes(R.reqs[id].state) || R.reqs[id].outcome === 'refused') continue;
      const a = keys.find(x => x !== E.k && alive(x) && !live(x) && rival(E.k, x) && near(x, 3.2) && !SOCIAL[x]?.mute && !SOCIAL[x]?.deaf); if (!a) continue;
      M.askedBy = a; R.askedAt = now(); beat();
      const r = nm(E.k), n = npcOf(a); if (n) { n.lookAt = null; n.stareUntil = G.elapsed() + 20; }
      say(a, pick([`What did ${r} want with you? (Not unkindly. Not kindly either.)`, `You were a long time with ${r}. What did ${heP(E.k)} ask you for?`, `${r} asked you for something. Everybody saw. What was it?`]));
      ch([
        [`“${E.label[0].toUpperCase() + E.label.slice(1)}. That’s all.”`, () => { me(`${E.label[0].toUpperCase() + E.label.slice(1)}. That’s all.`); if (weightOf(a) > 1 || S.rel[a].trust < 0) { say(a, 'Of course.'); affect(a, { g: .4 }, `You gave ${nm(a)} the polite answer about ${r}'s errand. ${HeP(a)} didn't believe it.`); snapErrand(id, 'asked', `${nm(a)} asked you about it and did not believe your answer`); } else { say(a, '(A nod.) Fine.'); affect(a, { t: .2 }); } }],
        ['“Ask them yourself.”', () => { me('Ask them yourself.'); say(a, 'I might.'); affect(a, { g: .5 }, `You told ${nm(a)} to ask ${r} directly.`); later(30, () => { if (alive(E.k) && alive(a)) { conflict(a, E.k, 'the errand'); snapErrand(id, 'asked', `${nm(a)} went and asked ${r}, and told ${FEM.has(E.k) ? 'her' : 'him'} you had sent ${FEM.has(a) ? 'her' : 'him'}`); } }); }],
        ['(Tell the truth about it.)', () => { me(`${r} asked me for something I don't like.`); say(a, '(Very quietly.) Then don’t do it. And don’t tell anyone you told me.'); affect(a, { t: .7 }); later(20, () => { if (alive(E.k)) snapErrand(id, 'asked', `${nm(a)} repeated what you said about ${r}'s errand, and it reached ${r}`, true); }); }]
      ], { silence: () => { say(a, '(They wait. Then go back to what they were doing, and tell someone.)'); affect(a, { g: .4 }, `You would not tell ${nm(a)} what ${r} asked of you.`); snapErrand(id, 'asked', `${nm(a)} asked you about it and you said nothing`); } });
      return;
    }
  }
  function errandsTick(dt) {
    for (const id of Object.keys(ERRAND)) {
      const M = errand(id); if (!M) continue;
      if (M.nature === 'trap' && !M.sprung) {
        const k = ERRAND[id].k;
        if (M.springAt && now() > M.springAt) springTrap(id);
        else if (R.reqs[id].state === 'done' && near(k, 2.6) && G.canAct()) springTrap(id, `You went near ${nm(k)} again. ${HeP(k)} had been waiting for it.`);
      }
      // a test, while it lasts, is felt in the room: they look up when he moves
      if (M.nature === 'test' && G.zone() === 'home' && Math.random() < dt * .08) { const n = npcOf(ERRAND[id].k); if (n && sameZone(n)) n.stareUntil = G.elapsed() + 4; }
    }
    directAsk();
    R.errHudT = (R.errHudT || 0) - dt; if (R.errHudT <= 0) errandsHud(false);
  }
  function errandsHud(force) {
    R.errHudT = 1;
    const rows = Object.keys(ERRAND).filter(id => errand(id)).map(id => {
      const M = errand(id), q = R.reqs[id], E = ERRAND[id], pr = R.promises.find(p => p.id === id);
      let tag = '', tone = '';
      if (pr?.state === 'kept') { tag = 'DONE'; tone = 'done'; M.closed = true; }
      else if (pr?.state === 'broken') { tag = 'BROKEN'; M.closed = true; }
      else if (q.state === 'beckon') tag = 'ASKING FOR YOU';
      else if (q.state === 'ignored') tag = 'IGNORED';
      else if (q.state === 'done') tag = ['accepted', 'bargained', 'postponed'].includes(q.outcome) ? 'PROMISED' : (q.outcome || '').toUpperCase();
      if (!alive(E.k)) { tag = 'GONE'; tone = 'done'; }
      else if (M.nature === 'trap' && !M.closed) { tag = M.sprung ? 'DECIDED' : 'TRAP'; tone = 'trap'; }
      else if (M.nature === 'test' && !M.closed) { tag = (tag ? tag + ' · ' : '') + 'WATCHED'; tone = 'watched'; }
      return { who: nm(E.k).toUpperCase(), text: E.label, tag, tone };
    });
    const key = JSON.stringify(rows); if (!force && key === R.errHudKey) return; R.errHudKey = key; G.errands?.(rows);
  }
  // opinions moved: say so, briefly, in a corner. Several at once are one line.
  function flushMarks() {
    const Q = S.markQ; if (!Q?.length || now() - (S.markAt || 0) < .4) return; S.markQ = []; S.markAt = now();
    const by = {}; for (const m of Q) { (by[m.tone] = by[m.tone] || { names: [], why: m.why }); if (!by[m.tone].names.includes(m.k)) by[m.tone].names.push(m.k); }
    const words = { cold: 'against you', warm: 'on your side', fear: 'afraid of you' };
    for (const [tone, v] of Object.entries(by)) v.names.forEach(k => faceReact(k, tone));
    const cold = by.cold?.names.find(k => { const n = npcOf(k); return n && sameZone(n); }); if (cold) G.attend?.(() => headK(cold), { dur: 2.0, strength: .35, fov: G.camera.fov - 8, tag: 'cold-look' });   // v38: you see it on them
  }

  // ===================================================================================
  // v37 — THE GROUP AGAINST ITSELF. Quarrels Tobia set going (a name he gave, a question he sent
  // someone to ask, a secret he passed on) become feuds; a feud is first seen as exclusion at the
  // table, and then two of them go out to the wall in the yard. What Tobia sees of it depends on where
  // he is: the whole thing at a distance, a sound through the window and the end of it, or only the
  // empty place afterwards. He can run and pull them apart, if he is there in time. Not always.
  // ===================================================================================
  const KEEPSAKE = { sergio: 'his cigarettes and the brass lighter', gabri: 'his earphones, the wire knotted', pino: 'a van key on a bootlace', franco: 'the small knife he peels apples with', anna: 'her reading glasses, folded', marta: 'a pencil sharpened at both ends', walter: 'his folding rule', ines: 'a hairgrip and a sugar lump in a twist of paper', livia: 'a napkin folded into a bird', dario: 'his rosary', ottavio: 'his hearing trumpet, the tin one' };
  function feudCandidate() {
    if (R.feud || R.feudRipe || now() - (R.feudAt || -1e9) < 300) return null;
    const pairs = Object.entries(S.between).filter(([, c]) => c >= 2).map(([k]) => k.split('>')).filter(([a, b]) => b !== 'tobia' && a !== 'tobia' && alive(a) && alive(b) && !live(a) && (SOCIAL[a]?.violence ?? 0) >= .55 && b !== 'primo' && a !== 'primo');
    return pairs.sort((x, y) => (S.between[y.join('>')] || 0) - (S.between[x.join('>')] || 0))[0] || null;
  }
  function feudTick(dt) {
    if (!R.feud && !R.feudRipe) { R.feudCheck = (R.feudCheck || 0) - dt; if (R.feudCheck <= 0) { R.feudCheck = 20; const c = feudCandidate(); if (c) { const why = (S.conflicts.filter(x => x.a === c[0] && x.b === c[1]).slice(-1)[0]?.why) || 'something that was said'; R.feudRipe = { a: c[0], b: c[1], why, at: now() }; } } }
    if (R.feudRipe && !R.feud && now() - R.feudRipe.at > 240 && !R.scene && !S.gather.active) { const F = R.feudRipe; R.feudRipe = null; stageFeud(F.a, F.b, F.why); }
    const F = R.feud; if (!F) return;
    F.t += dt; const A = npcOf(F.a), B = npcOf(F.b); if (!A || !B) { R.feud = null; return; }
    const onRoad = G.zone() === 'road', p = playerPos(), bp = B.object.position, d = Math.hypot(bp.x - p.x, bp.z - p.z), ease = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
    if (F.phase === 'argue') {
      if (Math.floor(F.t * .8) % 2) A.talkT = Math.max(A.talkT || 0, .3); else B.talkT = Math.max(B.talkT || 0, .3);
      if (onRoad && d < 45 && !F.seenArgue && G.canAct()) { F.seenArgue = true; G.line(`(By the wall, ${nm(F.a)} and ${nm(F.b)}. You can't hear the words. ${nm(F.b)} laughs, once.)`); G.attend?.(bp.clone().setY(1.4), { dur: 1.8, strength: .3, tag: 'feud-argue' }); }
      if (F.t > 10) { F.phase = 'attack'; F.t = 0; F.from = { x: A.object.position.x, z: A.object.position.z };
        G.audio()?.mechanicalNoise?.(.25, 180, .8, onRoad ? Math.max(.05, .4 - d * .006) : .07, 0); G.audio()?.mechanicalTone?.(70, 40, .3, 'sine', onRoad ? .12 : .04, 0);
        if (onRoad && d < 55) { F.witnessed = true; G.attend?.(() => B.object.position.clone().setY(.6), { dur: 3, strength: .75, fov: Math.max(34, 60 - d), pri: 3, force: true, tag: 'feud-attack' }); G.peril?.shock?.(.45); later(.3, () => G.line(`(A sound like a sack put down too hard. When you turn, ${nm(F.a)} is on top of ${nm(F.b)}.)`)); }
        else if (G.zone() === 'home') { F.heard = true; G.line('(Outside, a shout, cut short. Nobody at the table looks up.)'); for (const q of present()) { q.npc.lookAt = null; q.npc.stareUntil = 0; } tense(.2); }
      }
      return;
    }
    if (F.phase === 'attack' || F.phase === 'struggle') {
      const u = ease(F.t / .7);
      B.object.rotation.x = -1.42 * u; B.object.position.y = .06 * u; B.raiseK = .35 + Math.sin(F.t * 9) * .15 * (F.t < 6 ? 1 : 0);
      A.object.position.x = F.from.x + (bp.x - F.from.x) * .6 * u; A.object.position.z = F.from.z + (bp.z - F.from.z) * .6 * u; A.object.rotation.x = .55 * u;
      if (F.t > .4 && !F.posed) { F.posed = true; G.peril.pose(A, 'gripBehind', 'gripBehind', 1); }
      if (F.t > .7) F.phase = 'struggle';
      // he can get there in time, if he runs
      if (onRoad && d < 2.8 && F.t < 7.5 && G.canAct()) { feudInterrupted(F, A, B); return; }
      if (F.t > 8) feudDone(F, A, B);
      return;
    }
    if (F.phase === 'after') {
      // the one who did it goes back to the house as if from an errand; the other stays where he is
      if (!F.walking) { F.walking = true; A.object.rotation.x = 0; G.peril.pose(A, null); A.posed = false; walkTo(F.a, [[0, -6.8]], () => { const n = npcOf(F.a); if (n) { n.hunting = false; returnHome(n); } }); if (F.witnessed) later(2.5, () => { if (G.zone() === 'road') G.line(`(${nm(F.a)} straightens his cuffs and walks back toward the house. ${Math.hypot(A.object.position.x - p.x, A.object.position.z - p.z) < 8 ? 'He nods to you as he passes.' : ''})`); }); }
      // v60: the body stays by the wall. It is not tidied away when Tobia looks somewhere else.
      if (F.t > 3 && !F.laid) { F.laid = true; B.hunting = false; B.object.rotation.x = 0; B.object.position.y = 0; if (G.body) G.body(B, 'road'); R.feud = null; }
    }
  }
  function stageFeud(a, b, why) {
    const Z = zoneOf('road'), A = npcOf(a), B = npcOf(b); if (!Z || !A || !B || !alive(a) || !alive(b)) return;
    R.feudAt = now();
    const f = navFree(Z, -6.2, 1.8), g = navGrid(Z), x = f ? g.b.minX + f[0] * g.c : -6.2, z = f ? g.b.minZ + f[1] * g.c : 1.8;
    if (G.zone() === 'home' && who(a) && who(b)) (G.ambient || G.line)(`(${nm(a)} asks ${nm(b)} to come outside a minute. ${nm(b)} goes. The door stays open a hand's width.)`);
    sendTo(a, 'road', x + .9, z, -Math.PI / 2); sendTo(b, 'road', x - .4, z, Math.PI / 2);
    for (const n of [A, B]) { n.hunting = true; n.posed = true; n.seated = false; n.lookAt = null; }
    A.lookAt = B.object.position.clone().setY(1.5); B.lookAt = A.object.position.clone().setY(1.5);
    R.feud = { a, b, why, phase: 'argue', t: 0, spot: { x, z } };
  }
  function feudInterrupted(F, A, B) {
    F.phase = 'stopped'; R.feud = null;
    G.peril.pose(A, null); A.object.rotation.x = 0; A.posed = false; A.lookAt = G.camera.getWorldPosition(new THREE.Vector3()); A.stareUntil = G.elapsed() + 8;
    G.line(`(You have hold of ${nm(F.a)}'s collar. He lets go at once, and stands, and looks at you as if you had interrupted him at prayer.)`);
    G.attend?.(() => headK(F.a), { dur: 2.4, fov: 50, pri: 3, force: true, tag: 'feud-stopped' });
    affect(F.a, { g: 1.6 }, `You pulled ${nm(F.a)} off ${nm(F.b)} by the wall.`); affect(F.b, { t: 2, f: .4 });
    S.truths.push(`By the wall in the yard you pulled ${nm(F.a)} off ${nm(F.b)}. Neither of them has mentioned it since.`);
    later(1.5, () => { walkTo(F.a, [[0, -6.8]], () => { const n = npcOf(F.a); if (n) { n.hunting = false; returnHome(n); } }); });
    later(3.5, () => { B.object.rotation.x = 0; B.object.position.y = 0; B.raiseK = 0; B.posed = false; G.line(`(${nm(F.b)} gets up on his hands and knees and coughs for a long time. He does not thank you.)`); later(5, () => walkTo(F.b, [[0, -6.8]], () => { const n = npcOf(F.b); if (n) { n.hunting = false; returnHome(n); } })); });
    G.journal({ id: 'feud-' + F.b, title: 'By the wall', description: `${nm(F.a)} took ${nm(F.b)} out to the wall in the yard. I ran, and pulled him off. Nobody has said a word about it.`, kind: 'witness account', zone: 'road' });
    R.feudAt = now();
  }
  function feudDone(F, A, B) {
    F.phase = 'after'; F.t = 0;
    // dead, and the house carries on: the body stays where it fell while Tobia is out there to see it
    R.dead.add(F.b); B.fate = 'dead'; B.raiseK = 0; { const L = G.home().interactables, i = L.indexOf(B); if (i >= 0) L.splice(i, 1); }
    const yours = /you/i.test(F.why);
    const how = F.witnessed ? 'I saw it from the yard, too far away to do anything, or not far enough.' : F.heard ? 'I heard it from the table. Nobody looked up, so I did not either.' : 'I was not there.';
    const text = F.text || `${nm(F.a)} took ${nm(F.b)} out to the wall in the yard and came back alone. ${how}${yours ? ` It started with ${F.why}.` : ''}`;
    S.truths.push(text); note(F.b, text);
    G.journal({ id: 'dead-' + F.b, title: nm(F.b), description: text, kind: 'the table', zone: 'road' });
    keys.forEach(x => { if (x !== F.b && !R.dead.has(x)) affect(x, { f: .3 }); });
    // those who were close to the dead one will not forget who did it
    keys.filter(x => x !== F.a && x !== F.b && alive(x) && (CIRCLE[x] === CIRCLE[F.b] || SOCIAL[F.b]?.confidant === x)).forEach(x => conflict(x, F.a, `what ${nm(F.a)} did to ${nm(F.b)} by the wall`));
    R.aftermath = { v: F.b, a: F.a, at: now(), spoken: 0, taken: false };
    buildAftermath(F.b, F.a, F.spot, F.placeMark);
    tense(.4); if (!F.quietMark) G.mark?.(`${nm(F.b).toUpperCase()} — GONE`, `${nm(F.a)} came back to the house alone.`, 'trap');
  }
  // what is left: the place at the table, the thing they always had with them, the wall
  function buildAftermath(v, a, spot, placeMark) {
    const T = G.seats(), n = npcOf(v), h = n?._home || { x: T.top[0], z: T.top[1] }, M = G.mat, g = G.home().group;
    const obj = new THREE.Mesh(new THREE.BoxGeometry(.09, .025, .055), M(0x8a2a1c, .6)); obj.position.set(h.x + (h.x < T.top[0] ? .45 : -.45), T.topY + .012, h.z); g.add(obj);
    const entry = { id: 'keepsake-' + v, type: 'social', object: obj, point: obj.position, radius: 1.7, get prompt() { return '[ E ] ' + (R.aftermath?.taken ? `${nm(v).toUpperCase()}'S THINGS — BY ${nm(a).toUpperCase()}'S PLATE` : `${nm(v).toUpperCase()}'S PLACE`); },
      run: () => { G.attend?.(obj.getWorldPosition(new THREE.Vector3()), { dur: 2.4, fov: 42, tag: 'keepsake' }); G.line(R.aftermath?.taken ? `(${KEEPSAKE[v] || 'Their things'}, by ${nm(a)}'s plate now. Nobody saw them move.)` : `(${nm(v)}'s place. ${KEEPSAKE[v] ? KEEPSAKE[v][0].toUpperCase() + KEEPSAKE[v].slice(1) : 'Their things'}, where they always were. Nobody has moved them.)`); const seen = witnesses(playerPos()); if (seen.includes(a)) later(1.2, () => G.line(`(${nm(a)} goes on eating.)`)); } };
    G.home().interactables.push(entry); R.keepsake = { obj, entry, v, a };
    const Z = zoneOf('road'); if (Z) { const mk = new THREE.Mesh(new THREE.SphereGeometry(.2, 6, 4), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); mk.position.set(spot.x, .4, spot.z); Z.group.add(mk); Z.interactables.push({ id: 'wall-' + v, type: 'social', object: mk, point: mk.position, radius: 2.4, prompt: placeMark?.prompt || '[ E ] BY THE WALL', run: () => { G.attend?.(mk.position.clone().setY(.1), { dur: 2.6, fov: 44, tag: 'wall' }); G.line(placeMark?.line || '(Two stones have come off the top of the wall. The grass is pressed flat in a shape, and already lifting.)'); } }); }
  }
  // afterwards: the thing changes hands; the house tells it three ways and none of them is the wall
  function aftermathTick() {
    const AF = R.aftermath; if (!AF) return;
    if (!AF.taken && now() - AF.at > 150 && G.zone() !== 'home' && R.keepsake && alive(AF.a)) { const n = npcOf(AF.a), h = n?._home; if (h) { const T = G.seats(); R.keepsake.obj.position.set(h.x + (h.x < T.top[0] ? .42 : -.42), T.topY + .012, h.z + .12); AF.taken = true; } }
    if (G.zone() !== 'home' || AF.spoken >= 3 || now() - (AF.lastSaid || -1e9) < 70 || !G.canAct() || S.ui || G.linesBusy()) return;
    const V = nm(AF.v), A = nm(AF.a);
    const versions = { faithful: [`${V} went to the station. He'd been saying so for weeks.`, `${V}? Gone home. To his sister's.`], carers: ['Leave it. Eat.', `Don't. Not ${V}. Not tonight.`], doubters: [`${V} didn't go anywhere. Ask ${A} where.`, `Funny how ${A}'s cuffs are wet.`] };
    const sp = present().filter(p => p.key !== AF.a && p.key !== 'primo' && CIRCLE[p.key] && dist2(p) < 5.5 && !(AF.used || []).includes(CIRCLE[p.key]))[0]; if (!sp) return;
    AF.used = (AF.used || []).concat(CIRCLE[sp.key]); AF.spoken++; AF.lastSaid = now();
    G.line(`${UP(sp.key)}: ${pick(versions[CIRCLE[sp.key]])}`);
    if (AF.spoken === 1 && alive(AF.a) && who(AF.a)) later(2.5, () => { G.line(`(${A} goes on eating.)`); G.attend?.(() => handK(AF.a) || headK(AF.a), { dur: 2, fov: 48, tag: 'killer-hands', pri: 2 }); });
  }
  // the sign before it: at dinner, nobody passes them anything
  function feudSign() { const F = R.feudRipe; if (!F || F.signed || !who(F.a) || !who(F.b)) return null; return () => { F.signed = true; S.excluded = F.b; say(null, `Nobody passes ${nm(F.b)} the bread. ${nm(F.a)} watches ${nm(F.b)} eat, and does not eat.`); G.attend?.(() => headK(F.a), { dur: 2, strength: .45, tag: 'feud-sign' }); const n = npcOf(F.b); if (n) n.forceEmo = { sad: .5, fear: .3 }; }; }
  // ===================================================================================
  // v38 — ONE AT A TIME. Nobody announces anything. Somebody is found somewhere, doing something,
  // and looks up when Tobia comes in: Ines at the stove, Pino under the bonnet of the van in the yard,
  // Marta at the foot of the cellar stairs looking up at the beam, Walter measuring the church. That
  // look is the errand. Going to them is how it begins. The next one only comes after this one is over,
  // and after a while of nothing.
  // ===================================================================================
  const DRIP = [
    { id: 'thermos', zone: 'home', spot: [-6.75, -6.2], look: [-6.9, 1.0, -7.7] },
    { id: 'pino', zone: 'road', spot: [4.75, -1.55], yaw: Math.PI / 2, look: [6.0, .95, -1.6], pose: 'reachOut', need: () => R.van?.visible },
    { id: 'marta', zone: 'cellar', spot: [2.0, 1.6], look: [2.5, 2.6, 2.5] },
    { id: 'walter', zone: 'church', spot: [0, -2.5], look: [0, 1.2, -9] },
    { id: 'franco', zone: 'home', spot: [-7.55, -5.25], look: [-7.85, .9, -6.3] },
    { id: 'anna', zone: 'home', spot: 'bowl' },
    { id: 'dario', zone: 'home', spot: [-4.8, -2.6], look: [-3.5, 1.4, -3.0] },
    { id: 'gabri', zone: 'home', spot: null },
    { id: 'livia', zone: 'home', spot: null }
  ];
  function beatOK(gap = 45) { return now() - (S.beatAt || -1e9) > gap; }
  function beat() { S.beatAt = now(); }
  function openErrands() { return Object.keys(ERRAND).filter(id => { const q = R.reqs[id]; return q?.given && ['given', 'talk', 'beckon'].includes(q.state); }); }
  function dripTick(dt) {
    const D = R.drip || (R.drip = { done: new Set(), cur: null });
    if (!D.cur) {
      if (!S.introDone || now() < (R.dripAt ?? 1e12) || openErrands().length || R.priv || !beatOK(50)) return;
      const next = DRIP.find(x => !D.done.has(x.id) && !R.reqs[x.id] && alive(REQ[x.id].k) && !live(REQ[x.id].k) && (ERRAND[x.id]?.gate?.() ?? true) && (x.need?.() ?? true));
      if (!next) return; D.cur = { ...next, phase: 'waiting', at: now() }; return;
    }
    const C = D.cur, k = REQ[C.id].k, n = npcOf(k);
    if (!n || !alive(k)) { D.done.add(C.id); D.cur = null; return; }
    if (C.phase === 'waiting') {
      if (G.zone() !== C.zone || !G.canAct() || R.scene) return;
      // they are already there when he arrives (elsewhere), or they get up and go there (in the house)
      if (C.zone !== 'home') {
        const Z = zoneOf(C.zone), f = navFree(Z, C.spot[0], C.spot[1]), g = navGrid(Z), x = f ? g.b.minX + f[0] * g.c : C.spot[0], z = f ? g.b.minZ + f[1] * g.c : C.spot[1];
        sendTo(k, C.zone, x, z, C.yaw ?? Math.atan2(C.look[0] - x, C.look[2] - z)); n.hunting = true;
        C.entry = { id: 'meet-' + k, type: 'social', object: n.object, point: n.object.position, radius: 2.6, prompt: '[ E ] ' + UP(k), run: () => { if (R.reqs[C.id]?.state === 'given') startTalk(C.id); } };
        Z.interactables.push(C.entry);
      } else if (C.spot) {
        const B = S.belong.bowl, to = C.spot === 'bowl' ? { x: B.mesh.position.x + .55, z: B.mesh.position.z + .15 } : { x: C.spot[0], z: C.spot[1] };
        if (!who(k)) return;
        keepHome(n); walkTo(k, pathFromSeat(n, to), () => { n.lookAt = C.spot === 'bowl' ? B.mesh.position.clone().setY(.8) : new THREE.Vector3(...C.look); });
      }
      if (C.look) n.lookAt = new THREE.Vector3(...C.look);
      if (C.pose) G.peril.pose(n, C.pose, C.pose, 1);
      C.phase = 'placed'; C.placedAt = now(); beat(); return;
    }
    if (C.phase === 'placed') {
      if (G.zone() !== C.zone) { if (C.zone !== 'home') dripHome(C, n); C.phase = 'waiting'; return; }
      const o = n.object.position, p = playerPos(), d = Math.hypot(o.x - p.x, o.z - p.z);
      G.camera.getWorldDirection(tmp2); const facing = (tmp2.x * (o.x - p.x) + tmp2.z * (o.z - p.z)) / (Math.hypot(tmp2.x, tmp2.z) * (d || 1));
      if (d < 7.5 && facing > .55) {
        // the look: they stop what they are doing and look up at him. That is all.
        C.phase = 'met'; C.metAt = now();
        R.reqs[C.id] = Object.assign(R.reqs[C.id] || {}, { state: 'given', given: true, at: now(), nature: 'errand', causes: [], snapAt: -1e9 });
        if (C.pose) G.peril.pose(n, null);
        n.lookAt = null; n.stareUntil = G.elapsed() + 8; n.talkT = 0;
        G.audio()?.mechanicalNoise?.(.15, 900, 1.5, .03, 0);
        G.attend?.(() => headK(k), { dur: 2, strength: .35, fov: G.camera.fov - 6, tag: 'drip-' + C.id });
        errandsHud(true);
      } else if (now() - C.placedAt > 200 && C.zone === 'home') { walkBackHome(k); C.phase = 'waiting'; C.at = now() + 60; }
      return;
    }
    if (C.phase === 'met') {
      const q = R.reqs[C.id];
      if (q.state === 'done' || q.state === 'ignored') { D.done.add(C.id); R.dripAt = now() + 110 + Math.random() * 60; if (C.zone !== 'home') later(6, () => dripHome(C, n)); else if (!R.priv) later(5, () => walkBackHome(k)); D.cur = null; return; }
      if (q.state === 'given' && now() - C.metAt > 160) { q.state = 'ignored'; affect(k, { g: .5 }, `${nm(k)} looked at you, waiting, and you did not go over.`); tableReact(C.id, 'ignored'); }
    }
  }
  function dripHome(C, n) { const Z = zoneOf(C.zone); if (C.entry && Z) { const i = Z.interactables.indexOf(C.entry); if (i >= 0) Z.interactables.splice(i, 1); C.entry = null; } if (n) { n.hunting = false; G.peril.pose(n, null); n.lookAt = null; returnHome(n); } }
  // opinions move on faces, not in a corner of the screen
  function faceReact(k, tone) {
    const n = npcOf(k); if (!n || !sameZone(n)) return;
    if (tone === 'cold') { n.forceEmo = { contempt: .55, anger: .25 }; n.stareUntil = G.elapsed() + 5; }
    else if (tone === 'warm') { n.forceEmo = { joy: .45, serene: .2 }; n.stareUntil = G.elapsed() + 1.5; }
    else if (tone === 'fear') { n.forceEmo = { fear: .6 }; n.stareUntil = 0; n.lookAt = n.object.position.clone().add(new THREE.Vector3(Math.random() - .5, .3, Math.random() - .5)); later(4, () => { n.lookAt = null; }); }
    later(6, () => { if (n.forceEmo && !live(k)) n.forceEmo = null; });
  }
  // ===================================================================================
  // v39 — HOW A DECISION TRAVELS. When someone decides against Tobia it is not announced. He may see
  // it: two heads close together, a mouth near an ear, both of them looking at him, and away. Later
  // one of them goes to the kitchen and comes back with the knife held low. Whoever was told now knows,
  // and what they do with it depends on what Tobia has become to them: a folded note under his plate
  // ("be careful", "not the cellar tonight"), or "meet me outside" — which, from the wrong hand, is
  // where it happens. Nothing explains which. The handwriting is the only signature.
  // ===================================================================================
  const KNIFE_TOOLS = ['knife', 'cleaver'];
  function ally(k) { const c = SOCIAL[k]?.confidant; if (c && alive(c) && who(c) && !live(c)) return c; return present().map(p => p.key).find(x => x !== k && x !== 'primo' && CIRCLE[x] === CIRCLE[k] && !live(x)) || null; }
  function onDecided(k, m) {
    if (!m || m.whispered) return; m.whispered = true;
    const a = ally(k); if (a) (S.plotKnown = S.plotKnown || {})[a] = { k, kind: m.kind, at: now(), noted: false };
    R.plotQ = (R.plotQ || []).concat({ k, a, m, at: now() + 3 + Math.random() * 6 });
  }
  function canSee(n, r = 12) { if (!n || !sameZone(n)) return false; const o = n.object.position, p = playerPos(), d = Math.hypot(o.x - p.x, o.z - p.z); if (d > r) return false; G.camera.getWorldDirection(tmp2); return (tmp2.x * (o.x - p.x) + tmp2.z * (o.z - p.z)) / (Math.hypot(tmp2.x, tmp2.z) * (d || 1)) > .35; }
  function plotTick(dt) {
    const Q = R.plotQ; if (!Q?.length) return; const P = Q[0];
    if (now() < P.at || G.zone() !== 'home' || R.scene || S.ui || !G.canAct()) return;
    Q.shift();
    const n = npcOf(P.k), an = P.a && npcOf(P.a); if (!n || !alive(P.k) || !who(P.k)) return;
    // the whisper: heads together, a mouth at an ear, then both of them look at him
    if (an && who(P.a)) {
      const hk = () => headK(P.k), ha = () => headK(P.a);
      n.lookAt = ha(); an.lookAt = hk(); n.object.rotation.x = .08; an.object.rotation.x = .06;
      for (let i = 0; i < 6; i++) later(i * .5, () => { n.talkT = Math.max(n.talkT || 0, .35); });
      G.audio()?.whisper?.(2.2, (Math.random() - .5) * .8);
      if (canSee(n) || canSee(an)) { G.attend?.(() => hk()?.clone().lerp(ha() || hk(), .5), { dur: 3.4, strength: .4, fov: G.camera.fov - 10, tag: 'whisper' }); G.fishPulse?.(.22, 3); }
      later(3.2, () => { n.lookAt = null; an.lookAt = null; n.object.rotation.x = 0; an.object.rotation.x = 0; n.stareUntil = G.elapsed() + 2.2; an.stareUntil = G.elapsed() + 2.8; an.forceEmo = { fear: .3, contempt: .2 }; later(2.8, () => { an.stareUntil = 0; an.lookAt = n.object.position.clone().setY(.6); later(3, () => { an.lookAt = null; }); }); });
      S.truths.push(`${nm(P.k)} said something into ${nm(P.a)}'s ear and they both looked at you.`);
    }
    // and then the weapon, fetched in plain sight, if it is a kitchen thing
    const tool = TOOL[P.k]?.[0], K = S.belong.knife;
    if (KNIFE_TOOLS.includes(tool) && P.m.kind !== 'knife' && K && K.state === 'here' && K.where !== 'tobia') later(6, () => fetchKnife(P.k, K));
    else if (P.m.kind !== 'knife') later(5, () => { if (!alive(P.k) || !who(P.k)) return; const t = arm(P.m, n); if (WIELD[t]) { G.audio()?.mechanicalNoise?.(.2, 1800, 2, .03, 0); S.truths.push(`${nm(P.k)} took out ${TOOL[P.k][1]} at the table, and kept it in ${FEM.has(P.k) ? 'her' : 'his'} lap.`); } if (canSee(n, 9)) { G.attend?.(() => handK(P.k) || hk2(P.k), { dur: 2.4, fov: G.camera.fov - 14, strength: .45, tag: 'hands-tool', pri: 2 }); G.fishPulse?.(.25, 3); } });
    tense(.2);
  }
  const hk2 = (k) => headK(k);
  function fetchKnife(k, K) {
    const n = npcOf(k); if (!n || !alive(k) || !who(k) || live(k)?.hunt?.where) return;
    keepHome(n); const board = { x: K.mesh.position.x + .55, z: K.mesh.position.z + .25 };
    walkTo(k, pathFromSeat(n, board), () => {
      if (K.state !== 'here') { walkBackHome(k); return; }
      K.mesh.visible = false; K.state = 'gone'; setEntry(K, false); S.knifeTakenBy = k;
      G.peril.wield(n, 'knife'); G.peril.pose(n, 'knifeHold', 'knifeHold', 1);
      G.audio()?.mechanicalNoise?.(.12, 3800, 3, .04, 0);
      if (canSee(n, 10)) { G.attend?.(() => handK(k), { dur: 2.6, strength: .5, fov: G.camera.fov - 14, tag: 'knife-taken', pri: 2 }); G.fishPulse?.(.3, 3.5); }
      later(1.5, () => walkBackHome(k));
      S.truths.push(`${nm(k)} took the bread knife from the board and went back to the table with it.`);
    });
  }
  // the board, afterwards: the knife's place is empty, and you can see whose plate it is under
  function boardTick() { const K = S.belong.knife; if (!K || K.state !== 'gone' || R.boardSeen || G.zone() !== 'home') return; const o = K.origin, p = playerPos(); if (Math.hypot(o.x - p.x, o.z - p.z) < 2.2) { if (!G.attend?.(o.clone(), { dur: 2.2, strength: .45, fov: G.camera.fov - 10, tag: 'empty-board' })) return; R.boardSeen = true; const t = S.knifeTakenBy; if (t && who(t)) later(2.3, () => G.attend?.(() => handK(t) || headK(t), { dur: 2, strength: .4, tag: 'under-the-table' })); } }
  function knifeTrace() { const K = S.belong.knife; if (!K || K.state !== 'gone' || !S.knifeTakenBy) return null; return `(The bread board. The knife is not on it. ${alive(S.knifeTakenBy) && who(S.knifeTakenBy) ? `${nm(S.knifeTakenBy)} has both hands under the table.` : ''})`; }
  // ---- notes ----------------------------------------------------------------------------
  const NOTE_WARN = [['be careful'], ['not the cellar tonight'], ['don’t eat what you didn’t see poured'], ['don’t sit with your back to the kitchen'], ['they have decided', 'don’t go out alone']];
  function noteTick(dt) {
    if (G.zone() !== 'home' || !G.canAct() || S.ui || R.scene || R.notePending || now() - (R.noteAt || -1e9) < 200 || !beatOK(45)) return;
    const K = S.plotKnown || {};
    for (const [w, info] of Object.entries(K)) {
      if (info.noted || !alive(w) || !who(w) || live(w) || !alive(info.k) || !live(info.k)) continue;
      const st = standing(w), sameSide = CIRCLE[w] === CIRCLE[info.k];
      let kind = null;
      if (st >= .6) kind = Math.random() < .5 ? 'warn' : 'meet';
      else if (st <= -.8 && sameSide && ['stalk', 'envy'].includes(R.motives[info.k]?.kind)) kind = 'lure';
      if (!kind) continue;
      info.noted = true; deliverNote(w, info, kind); return;
    }
  }
  function deliverNote(w, info, kind) {
    const n = npcOf(w); if (!n) return; R.noteAt = now(); beat();
    const p = playerPos(), to = { x: p.x + .7, z: p.z + .5 };
    R.notePending = { w, info, kind };
    keepHome(n);
    walkTo(w, pathFromSeat(n, to), () => {
      // he does not stop: something is pressed into Tobia's hand in passing, and he walks on
      G.paper?.(true); n.lookAt = null; n.stareUntil = 0;
      const id = 'note-' + w + '-' + Math.round(now());
      const hand = kind === 'lure' ? info.k : w;   // the lure is in the hand of the one who means it
      const lines = kind === 'warn' ? pick(NOTE_WARN) : ['meet me outside', 'by the wall in the yard. now'];
      const sign = kind === 'lure' ? '' : (Math.random() < .5 ? nm(w)[0] + '.' : '');
      G.passNote?.(id, { hand, lines, sign });
      R.notePending.id = id;
      G.attend?.(() => handK(w) || headK(w), { dur: 1.4, strength: .35, tag: 'note-passed' });
      later(1.6, () => readNote(id));   // a moment later it is in his hand, and he unfolds it
      later(1, () => walkBackHome(w));
      if (kind !== 'warn') R.meet = { w, k: info.k, honest: kind === 'meet', until: now() + 240, met: false };
    });
  }
  function readNote(id) {
    const P = R.notePending;
    G.openDoc?.(id); R.notePending = null;
    G.journal({ id, title: 'A folded note', description: 'Pressed into my hand by someone walking past. ' + (P?.kind === 'warn' ? 'A warning.' : 'Meet me outside, by the wall in the yard.') + ' I know whose hand it was. I do not know whose hand wrote it.', kind: 'recovered document', zone: 'home' });
  }
  // ---- the meeting outside ---------------------------------------------------------------
  function meetTick(dt) {
    const M = R.meet; if (!M || M.done) return;
    if (now() > M.until) { M.done = true; if (M.honest && alive(M.w)) affect(M.w, { t: -.4 }, `${nm(M.w)} waited for you by the wall and you did not come.`); return; }
    if (G.zone() !== 'road') return;
    const Z = zoneOf('road'), f = navFree(Z, -6.2, 1.8), g = navGrid(Z), spot = f ? { x: g.b.minX + f[0] * g.c, z: g.b.minZ + f[1] * g.c } : { x: -6.2, z: 1.8 };
    if (!M.placed) {
      M.placed = true;
      if (M.honest && alive(M.w)) { sendTo(M.w, 'road', spot.x, spot.z, Math.PI); const n = npcOf(M.w); if (n) { n.hunting = true; n.lookAt = new THREE.Vector3(0, 2.2, -7.4); } }
      else if (!M.honest && alive(M.k)) { const m = R.motives[M.k]; if (m && m.alive) { m.trap = true; m.bold = true; keepHome(npcOf(M.k)); m.hunt = { state: 'hide', where: null, t: 0, seenT: 0, cd: 1.5 }; const h = hidingSpot(Z, spot, [3, 6]) || spot; placeH(m, 'road', h.x, h.z, 0); m.hunt.state = 'hide'; } }
      return;
    }
    const p = playerPos(), d = Math.hypot(spot.x - p.x, spot.z - p.z);
    if (d < 3 && !M.met) {
      M.met = true; M.done = true;
      if (M.honest) {
        const n = npcOf(M.w), plot = R.motives[M.k];
        G.attend?.(() => headK(M.w), { dur: 2.6, fov: 52, tag: 'meet-face', force: true });
        say(M.w, pick([`(${HeP(M.w)} looks at the lit window, not at you.) ${nm(M.k)}. Sleep in the chair by the door.`, `(${HeP(M.w)} turns a cigarette round and round without lighting it.) ${nm(M.k)}. Don't be alone with ${FEM.has(M.k) ? 'her' : 'him'}.`]));
        if (plot) plot.cool = now() + 160; conflict(M.w, M.k, 'the wall'); affect(M.w, { t: .6 });
        if (Math.random() < .35) later(120, () => { if (R.motives[M.k]?.alive && alive(M.w)) { defuse(M.k, `${nm(M.w)} talked to ${nm(M.k)} about you, somewhere you could not hear.`); S.truths.push(`${nm(M.w)} and ${nm(M.k)} talked, somewhere you could not hear. Afterwards ${nm(M.k)} would not look at you, or at ${nm(M.w)}.`); } });
        later(6, () => { if (n) { n.hunting = false; walkTo(M.w, [[0, -6.8]], () => returnHome(n)); } });
      } else {
        // nobody is there. Then somebody is.
        G.fishPulse?.(.45, 4); G.audio()?.mechanicalNoise?.(.3, 260, .8, .08, (Math.random() - .5));
        G.line('(Nobody by the wall. The grass is wet and flattened. Behind you, a step.)');
      }
    }
  }
  // ---- v40: doing nothing wrong is not enough. A guest who speaks to nobody, is always out somewhere on his
  // own, and looks into everything without asking is read by the house: the faithful as someone taking Il
  // Bianco for himself, the carers as someone hiding something, the doubters as someone who will talk.
  // It accumulates in their own grievances (and so in the house's attention), slowly, and anything they
  // already hold makes it faster; talking to people, sitting at the table, staying in, brings it down.
  const UNSOCIAL = { faithful: ['He has not said a word to anyone. Il Bianco is talking to him instead.', 'He goes everywhere alone, as if he had been invited.'], carers: ['He does not eat with us. Something is wrong with him.', 'He looks at everything and asks nobody. What is he looking for?'], doubters: ['He is always out. Out where? Whose side is he on?', 'A man who talks to nobody is a man who will talk to the carabinieri.'] };
  function unsocialTick(dt) {
    if (!S.introDone || !G.welcomed() || S.ending) return;
    S.outT = (S.outT || 0) + (G.zone() !== 'home' ? dt : -dt * .5); S.outT = clamp(S.outT, 0, 600);
    R.unsocT = (R.unsocT || 0) - dt; if (R.unsocT > 0) return; R.unsocT = 30;
    const quiet = now() - Math.max(S.lastTalkAt || 0, S.introAt || 0), looks = (G.inspects?.() ?? 0) - (S.unsocLooks ?? 0); S.unsocLooks = G.inspects?.() ?? 0;
    const u = clamp((quiet - 150) / 300, 0, 1) + clamp(S.outT / 400, 0, .8) + Math.min(.5, looks * .05) + Math.min(.6, (S.refused || 0) * .2);
    if (u < .25) return;
    for (const k of keys) {
      if (!alive(k) || live(k) || k === 'primo') continue; const c = CIRCLE[k] || 'carers', w = { faithful: 1.3, carers: .8, doubters: .7 }[c] * (1 + Math.min(1.5, (S.rel[k]?.grievance || 0) * .25)) * (.6 + Math.random() * .8);
      affect(k, { g: .07 * u * w }, pick(UNSOCIAL[c]));
    }
  }
  // how thick it is: what the lens follows
  function dread() {
    const decided = Object.values(R.motives).filter(m => m.alive && !R.dead.has(m.k)), here = decided.filter(m => { const n = npcOf(m.k); return n && sameZone(n); });
    return Math.min(1, (attention().stage >= 3 ? .25 : 0) + decided.length * .12 + here.length * .25 + (R.feud ? .3 : 0) + (S.gather.active && S.placeDenied ? .2 : 0) + (S.veglia && R.veglia ? .4 : 0));
  }
  // ===================================================================================
  // v34 — COLLECTIVE ATTENTION. Not a meter and never on screen: a reading of what the house holds
  // about Tobia right now, made from what is already there (each person's trust, grievance and fear,
  // the stories going round, the questions put to him, decisions taken). Because it is read from the
  // relationships it goes back down when they do: an apology, a kept promise, time without new reasons.
  //   0 unseen · 1 noticed · 2 discussed · 3 tested · 4 weighed · 5 taken
  // People disagree: each circle has its own temperature, and only the stage is shared.
  // ===================================================================================
  const STAGES = ['unseen', 'noticed', 'discussed', 'tested', 'weighed', 'taken'];
  function weightOf(k) { const r = S.rel[k]; if (!r) return 0; return Math.max(0, r.grievance + r.fear * .4 - Math.max(0, r.trust) * .5); }
  function attention() {
    if (S._att && S._att.at === now()) return S._att;
    const ks = keys.filter(k => alive(k)), per = {}; let heat = 0, weighers = 0;
    for (const k of ks) { per[k] = weightOf(k); heat += per[k]; if (per[k] > 2) weighers++; }
    const talk = S.heardTold.filter(h => now() - h.t < 420).length, seen = S.episodes.filter(e => e.witnesses.length && now() - e.t < 600).length;
    const tested = (S.asked?.size || 0) + Object.values(R.reqs).filter(q => q.state === 'done' || q.state === 'ignored').length;
    let st = 0;
    if (seen || heat > .8) st = 1;
    if (st >= 1 && (talk >= 2 || heat > 3)) st = 2;
    if (st >= 2 && ((tested >= 2 && heat > 4) || heat > 6.5)) st = 3;
    if (st >= 3 && (heat > 9 || weighers >= 3)) st = 4;
    if (ks.some(k => live(k))) st = 5;
    const circles = {}; for (const c of ['faithful', 'carers', 'doubters']) { const m = ks.filter(k => CIRCLE[k] === c); circles[c] = m.length ? m.reduce((a, k) => a + per[k] - Math.max(0, S.rel[k].trust) * .3, 0) / m.length : 0; }
    S._att = { at: now(), stage: st, name: STAGES[st], heat, weighers, per, circles };
    if (st !== S.attStage) { S.attLog = (S.attLog || []).concat({ t: now(), from: S.attStage ?? 0, to: st }); S.attStage = st; }
    return S._att;
  }
  // grievance without new reasons cools, slowly; fear stays longer. Nobody cools while they have decided.
  function coolTick(dt) {
    for (const k of keys) { const r = S.rel[k]; if (!r || live(k)) continue; const lastCause = r.causes.length ? r.causes[r.causes.length - 1].at : -1e9; if (now() - lastCause > 120) { r.grievance = Math.max(0, r.grievance - dt * .0016); r.fear = Math.max(0, r.fear - dt * .0006); } }
  }

  // ---- v34: what the house's attention looks like. Nothing on screen: only where people go, what
  // they stop doing, and which chairs move.
  // Gossip happens somewhere. When a story is due to pass between two people who are both in the house
  // and both free, they get up and go to the stove to say it; when Tobia comes in, they stop.
  const HUDDLE = [[-6.95, -5.55, Math.PI * .75], [-6.35, -6.05, -Math.PI * .25]];
  function idleAtHome(k) { const n = npcOf(k); return n && sameZone(n) && G.zone() === 'home' && !n.walking && !n.posed && !n.hunting && !live(k) && !R.moves.some(m => m.k === k) && alive(k); }
  function huddleFor(r) {
    if (R.huddle || R.kissing || R.veglia || S.gather.active || R.scene || attention().stage < 2) return false;
    if (now() - (R.huddleAt || -1e9) < 150 || !beatOK(40) || !idleAtHome(r.teller) || !idleAtHome(r.listener)) return false; beat();
    if (inKitchen()) return false;
    const H = R.huddle = { r, ks: [r.teller, r.listener], arrived: 0, t: 0, state: 'go', told: false };
    H.ks.forEach((k, i) => { const n = npcOf(k), o = n.object.position, side = aisleX(o.x), [x, z, yaw] = HUDDLE[i];
      H[k] = [[side, o.z], [side, -4.6], [x, z]];
      walkTo(k, H[k], () => { n.object.rotation.y = yaw; n.lookAt = null; H.arrived++; }); });
    R.huddleAt = now(); return true;
  }
  function huddleTick(dt) {
    const H = R.huddle; if (!H) return;
    H.t += dt;
    const gone = H.ks.some(k => !alive(k));
    if (H.state === 'go') {
      if (H.arrived >= 2) { H.state = 'talk'; H.t = 0; const [a, b] = H.ks.map(npcOf); a.lookAt = b.rig?.head.getWorldPosition(new THREE.Vector3()); b.lookAt = a.rig?.head.getWorldPosition(new THREE.Vector3()); }
      else if (H.t > 40 || gone) return endHuddle(false);
      return;
    }
    if (H.state === 'talk') {
      const [a, b] = H.ks.map(npcOf);
      if (Math.floor(H.t * .7) % 2 === 0) a.talkT = Math.max(a.talkT || 0, .3); else b.talkT = Math.max(b.talkT || 0, .3);
      if (!H.told && H.t > 2.5) { H.told = true; H.r.done = true; tellRumour(H.r); }
      // Tobia walks in on it
      const d = Math.min(...H.ks.map(k => dist2({ npc: npcOf(k) })));
      if (G.zone() === 'home' && (inKitchen() || d < 3.4) && H.t > 1) {
        H.state = 'caught'; H.t = 0; [a, b].forEach(n => { n.talkT = 0; n.lookAt = null; n.stareUntil = G.elapsed() + 2.5; });
        (G.ambient || G.line)(pick([`(${nm(H.ks[0])} and ${nm(H.ks[1])} stop talking when you come in. ${nm(H.ks[1])} finds something to do with a cup.)`, `(By the stove ${nm(H.ks[0])} says something about the weather, a little too loudly.)`, `(${nm(H.ks[0])} and ${nm(H.ks[1])} look at you, and then at each other, and go back to the table one after the other.)`]));
        tense(.06); return;
      }
      if (H.t > 22 || gone) endHuddle(true);
      return;
    }
    if (H.state === 'caught' && H.t > 2.6) endHuddle(true);
  }
  function endHuddle(walkBack) {
    const H = R.huddle; R.huddle = null; if (!H) return;
    if (!H.told && H.r && !H.r.done) { H.r.done = true; tellRumour(H.r); }
    H.ks.forEach((k, i) => { const n = npcOf(k); if (!n) return; n.lookAt = null; n.talkT = 0; if (!alive(k) || live(k)) return; const back = (H[k] || []).slice(0, -1).reverse(); later(i * 1.4, () => walkBack && back.length ? walkTo(k, back, () => returnHome(n)) : returnHome(n)); });
  }
  // The chairs beside Tobia's place: pushed back from it when the people nearest are weighing him,
  // drawn in toward it when they are on his side.
  function chairsTick() {
    if (!S.seats?.length || G.zone() !== 'home') return;
    const A = attention(), warm = A.circles.carers < -.2 || A.circles.doubters < -.4, cold = A.stage >= 3;
    const want = cold && !warm ? 'away' : warm && A.stage <= 2 ? 'near' : 'rest';
    if (want === S.chairsAre) return;
    // they move when he is not looking at them
    const mine = S.seats.find(x => x.mine); if (!mine) return;
    for (const seat of S.seats) {
      if (seat.mine || seat.aurelio || !seat.chair || S.seated === seat) continue;
      const d = Math.hypot(seat.x - mine.x, seat.z - mine.z); if (d > 1.6) continue;
      const c = seat.chair, home = c.userData.home || (c.userData.home = { x: c.position.x, z: c.position.z, r: c.rotation.y });
      const v = [(seat.x - mine.x) / d, (seat.z - mine.z) / d];
      if (playerSeesPoint(new THREE.Vector3(c.position.x, .5, c.position.z))) return;
      const k = want === 'away' ? .32 : want === 'near' ? -.16 : 0;
      c.position.x = home.x + v[0] * k; c.position.z = home.z + v[1] * k; c.rotation.y = home.r + (want === 'away' ? .35 : want === 'near' ? -.2 : 0);
    }
    if (S.chairsAre && want === 'away') S.truths.push('The chairs either side of your place were moved away from it. Nobody said who moved them.');
    S.chairsAre = want;
  }
  function playerSeesPoint(v) { G.camera.getWorldDirection(tmp2); const b = playerPos(), dx = v.x - b.x, dz = v.z - b.z, d = Math.hypot(dx, dz) || 1; return d < 9 && (tmp2.x * dx + tmp2.z * dz) / (Math.hypot(tmp2.x, tmp2.z) * d) > .6; }
  // A private word, from someone who cares, when the house has started to weigh him: what is being said,
  // and that it is not what they saw. Once for each stage it reaches.
  function warningTick() {
    const A = attention(); if (A.stage < 3 || G.zone() !== 'home' || !G.canAct() || S.ui || R.scene || R.active || R.huddle || G.linesBusy()) return;
    S.warned = S.warned || {}; if (S.warned[A.stage] || !beatOK(60)) return;
    const k = ['ines', 'livia', 'anna', 'sergio', 'pino'].find(x => alive(x) && !live(x) && S.rel[x].trust > .9 && near(x, 2.3) && alone(4, [x, 'primo']));
    if (!k) return;
    S.warned[A.stage] = true; beat();
    const v = (S.versions || []).slice().reverse().find(x => CIRCLE[x.teller] === 'faithful' && x.listener !== k), own = v && S.episodes.find(e => e.act === v.act && e.witnesses.includes(k));
    const told = v ? `${nm(v.teller)} is telling people you ${v.text}.` : 'They talk about you in the kitchen when you are out.';
    const after = own ? ' That isn’t what I saw.' : v ? ' I wasn’t there. I don’t know.' : '';
    const tail = A.stage >= 4 ? pick([' If the bell goes tonight, sit where you are told.', ' If they call you to the table at a strange hour, go. Don’t make them come for you.']) : pick([' Don’t go out to the willow alone.', ' Eat what you’re given tonight.']);
    if (SOCIAL[k]?.mute) G.line(`(Livia passes you a napkin under the table, folded small: “${(told + after).toUpperCase()}”)`);
    else G.line(`${UP(k)}: (low, not looking at you) ${told}${after}${tail}`);
    note(k, `${nm(k)} warned you, quietly, what was being said about you.`);
  }

  // ===================================================================================
  // v34 — LA VEGLIA. When the house has weighed Tobia, the bell goes at the wrong hour and they sit
  // down together. Everyone says something that comes from what actually happened: what they saw,
  // what they were told, what they will not say. Il Primo says very little. There is no verdict; what
  // follows depends on who said what, and on what Tobia did at the table.
  // ===================================================================================
  function vegliaReady() { return !S.veglia && !R.ambush && !R.feud && !R.plotQ?.length && !R.notePending && !stalkers().some(m => m.hunt?.where === G.zone()) && attention().stage >= 4 && G.zone() === 'home' && G.canAct() && G.welcomed() && S.introDone && !S.ui && !R.scene && !R.active && !R.beckon && !R.huddle && !S.gather.active && !G.linesBusy() && !R.kissing && present().filter(p => p.key !== 'primo').length >= 5 && !!who('primo'); }
  const CONFESS = {
    ines: 'INES: I have sat with every one of them at the end. I would sit with him too. That’s all I’m going to say.',
    anna: 'ANNA: I set a place for him the first night. I would do it again. I don’t know any more if that is a kindness.',
    livia: '(Livia pushes a folded napkin into the middle of the table. Nobody opens it.)',
    sergio: 'SERGIO: He has done nothing any of us didn’t do the first week. Less. Madonna, we were worse.',
    pino: 'PINO: Leave the lad alone. Porca miseria, he walked in out of the fog.',
    gabri: 'GABRI: He talks to me. Nobody else here talks to me.',
    franco: 'FRANCO: (He tries a joke, and it does not come.) Ask me something else.',
    marta: 'MARTA: I have not carved him. I don’t know where he goes on the beam. That’s all.',
    walter: 'WALTER: I have measured him. He fits. I don’t know where yet.',
    dario: 'DARIO: I have nothing to say against him tonight.',
    ottavio: '(Ottavio says a date, the fourteenth of March, and nothing else. Nobody asks which year.)'
  };
  function vegliaVoices() {
    const ps = present().filter(p => p.key !== 'primo').map(p => p.key), out = [], used = new Set();
    const A = attention(), stance = (k) => Math.max(0, S.rel[k].trust) - A.per[k];
    const strong = (k, e) => { const f = fxFor(k, e.act) || {}; return Math.abs(f.g || 0) + Math.abs(f.t || 0) + Math.abs(f.f || 0); };
    const order = ps.slice().sort((a, b) => Math.abs(stance(b)) - Math.abs(stance(a)));
    for (const k of order) {
      if (out.length >= 6) break;
      const st = stance(k), c = CIRCLE[k];
      const seenEp = S.episodes.filter(e => e.witnesses.includes(k) && ACTS[e.act]).sort((a, b) => strong(k, b) - strong(k, a))[0];
      const heard = (S.versions || []).filter(v => v.listener === k).slice(-1)[0];
      let text = null, kind = 'ambiguous';
      if (k === 'ottavio') { text = CONFESS.ottavio; }
      else if (k === 'dario' && has('skull-given')) { text = pick(['DARIO: He brought me what was under the willow. He did not ask me why.', 'DARIO: He brought it to me in his hands. Nobody else would have.']); kind = 'recollection'; }
      else if (k === 'dario' && has('skull-no')) { text = 'DARIO: I asked him for one thing.'; kind = 'accusation'; }
      else if (st > .9 && CONFESS[k]) { text = CONFESS[k]; kind = 'confession'; }
      else if (seenEp && !used.has(seenEp.id)) { used.add(seenEp.id); const r = c && ACTS[seenEp.act].reads?.[c]; text = `${UP(k)}: ${st < -.5 ? 'I saw him. He ' : 'I was there. He '}${r ? pick(r) : ACTS[seenEp.act].truth}.`; kind = st < -.5 ? 'accusation' : 'recollection'; }
      else if (heard) { text = `${UP(k)}: ${nm(heard.teller)} says he ${heard.text}.`; kind = 'hearsay'; S._vegliaHeard = heard; }
      else if (CONFESS[k] && st > .3) { text = CONFESS[k]; kind = 'confession'; }
      if (!text) text = `(${nm(k)} looks at the bread for a long time and says nothing.)`;
      out.push({ k, text, kind, stance: st });
      // somebody who was there contradicts what was only heard
      if (kind === 'hearsay') { const H = S._vegliaHeard, w = S.episodes.find(e => e.act === H.act && e.witnesses.some(x => x !== H.teller && CIRCLE[x] !== CIRCLE[H.teller] && ps.includes(x))); const x = w && w.witnesses.find(x => x !== H.teller && CIRCLE[x] !== CIRCLE[H.teller] && ps.includes(x) && !out.some(o => o.k === x)); if (x && out.length < 6) out.push({ k: x, text: SOCIAL[x]?.mute ? `(${nm(x)} shakes her head, once, at ${nm(H.teller)}.)` : `${UP(x)}: That isn’t what happened. I was there.`, kind: 'contradiction', stance: Math.max(0, stance(x)) }); }
    }
    return out;
  }
  function vegliaProps(on) {
    const T = G.seats(); if (!T) return;
    if (!S.vprops) {
      const g = new THREE.Group(), M = G.mat; g.position.set(T.top[0], T.topY, T.top[1] - .2); G.home().group.add(g);
      const loaf = new THREE.Mesh(new THREE.CapsuleGeometry(.075, .18, 6, 12), M(0xa8783e, .85)); loaf.rotation.z = Math.PI / 2; loaf.scale.set(1, 1, .82); loaf.position.set(0, .06, -.32); g.add(loaf);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(.26, .003, .032), M(0xc8c6be, .2, { metalness: .9 })); blade.position.set(.1, .006, .02); const handle = new THREE.Mesh(new THREE.BoxGeometry(.12, .02, .026), M(0x2a1e14, .6)); handle.position.set(-.09, .011, .02);
      const knife = new THREE.Group(); knife.add(blade, handle); knife.rotation.y = .12; g.add(knife);
      // and a place with nothing at it: the cloth smoothed, a ring where a glass stood
      const ring = new THREE.Mesh(new THREE.RingGeometry(.035, .041, 24), new THREE.MeshBasicMaterial({ color: 0x8c8474, transparent: true, opacity: .5 })); ring.rotation.x = -Math.PI / 2; ring.position.set(0, .004, .42); g.add(ring);
      const piece = new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 6), M(0xa8783e, .85)); piece.scale.set(1.2, .7, 1); piece.position.set(0, .02, .42); piece.visible = false; g.add(piece);
      S.vprops = { g, loaf, knife, piece };
    }
    S.vprops.g.visible = on;
  }
  function veglia() {
    const A = attention(); S.veglia = { at: now(), stage: A.stage, heat: +A.heat.toFixed(2), voices: [], tobia: null, seat: null };
    R.veglia = true; R.scene = 'veglia'; closeUI();
    const T = G.seats(), V = (x, y, z) => new THREE.Vector3(x, y, z), center = V(T.top[0], 1.0, T.top[1]);
    const mine = S.seats.find(x => x.mine), aur = S.seats.find(x => x.aurelio), seatEye = (s) => V(s.x - s.face[0] * .02, 1.12, s.z - s.face[1] * .02);
    // everyone back to their own chair
    for (const p of present()) { const n = p.npc; if (n._home && !live(p.key)) returnHome(n); n.lookAt = null; }
    const voices = vegliaVoices(); S.veglia.voices = voices.map(v => ({ k: v.k, kind: v.kind, text: v.text }));
    let tobia = null;
    const steps = [
      { do: () => { G.audio()?.bell?.(3, .45); tense(.2); }, shot: { pos: V(T.top[0] + 2.6, 1.7, T.top[1] + 3.4), look: center, fov: 58 } },
      { say: '(A bell, somewhere in the house. It is not the hour for it. Chairs scrape. Nobody calls you; they wait.)' },
      { do: () => vegliaProps(true), shot: { pos: V(T.top[0], 1.85, T.top[1] + 3.0), look: V(T.top[0], .8, T.top[1] - .2), fov: 46 } },
      { wait: 2.2 },
      { shot: faceShot('primo', 1.9, 46), say: 'IL PRIMO: Sit, Tobia.' },
      { shot: { pos: V(T.top[0], 1.5, T.top[1] + 3.0), look: center, fov: 56 }, choose: [
        ['(Sit in the empty chair between Dario and Sergio.)', () => { if (aur) { seatAt(aur); S.veglia.seat = 'aurelio'; gesture('chair-aurelio', { seenBy: present().map(p => p.key) }); } }],
        ['(Sit at your own place.)', () => { if (mine) { seatAt(mine); S.veglia.seat = 'mine'; } }],
        ['(Stay standing.)', () => { S.veglia.seat = 'standing'; G.line('(You stay where you are. Nobody tells you again.)'); }]], silence: () => { S.veglia.seat = 'standing'; } },
      { wait: 1.6, shot: { pos: () => S.seated ? seatEye(S.seated) : V(T.top[0], 1.62, T.top[1] + 3.0), look: V(T.top[0], .85, T.top[1] - .2), fov: 50 } },
      ...voices.flatMap(v => [{ shot: faceShot(v.k, 1.45, 42), say: v.text }, { wait: .9 }]),
      { shot: faceShot('primo', 1.8, 40), say: 'IL PRIMO: (He looks at the bread, not at you.)' },
      { shot: { pos: () => S.seated ? seatEye(S.seated) : V(T.top[0], 1.62, T.top[1] + 3.0), look: V(T.top[0], .85, T.top[1] - .2), fov: 48 }, choose: [
        ['“I did what I did.”', () => { G.line('TOBIA: I did what I did.'); tobia = 'speak'; }],
        ['(Break the bread.)', () => { G.line('(You tear the end off the loaf. It is still warm. Somebody breathes out.)'); tobia = 'bread'; S.vprops.loaf.scale.x = .8; }],
        ['(Pick up the knife. Put it down again.)', () => { G.line('(The handle is warm from the room. You put it back exactly where it was. Every eye at the table follows your hand.)'); tobia = 'knife'; S.vprops.knife.rotation.y = -.4; }],
        ['(Say nothing.)', () => { tobia = 'silence'; }]], silence: () => { tobia = 'silence'; } },
      { do: () => { S.veglia.tobia = tobia || 'silence'; gesture('veglia-' + S.veglia.tobia, { seenBy: present().map(p => p.key) }); } },
      { shot: faceShot('primo', 1.7, 40), say: 'IL PRIMO: Thank you.' },
      { do: () => { S.vprops.piece.visible = true; }, shot: { pos: V(T.top[0] + .5, 1.18, T.top[1] + .78), look: V(T.top[0], T.topY + .02, T.top[1] + .2), fov: 30, speed: 30 } },
      { say: '(He tears a piece from the loaf and puts it down in the empty place. Nobody eats it. One by one they get up.)' },
      { wait: 1.4, shot: { pos: () => S.seated ? seatEye(S.seated) : V(T.top[0], 1.62, T.top[1] + 3.0), look: center, fov: 60 } }
    ];
    runScene(steps, { onEnd: (save) => { G.camera.rotation.z = 0; if (!S.seated) G.playerAnchor.position.copy(save.pos); G.resetLook(); vegliaAfter(); } });
  }
  function vegliaAfter() {
    R.veglia = false; R.scene = null;
    const VG = S.veglia; if (!VG) return;
    const sum = VG.voices.reduce((a, v) => a + Math.max(-2, Math.min(2, (present().some(p => p.key === v.k) ? (Math.max(0, S.rel[v.k]?.trust || 0) - weightOf(v.k)) : 0))), 0) + ({ speak: -.3, bread: .6, knife: -1, silence: 0 })[VG.tobia] + (VG.seat === 'aurelio' ? -.6 : VG.seat === 'standing' ? -.4 : 0);
    const out = VG.outcome = sum > 1.5 ? 'kept' : sum < -1.5 ? 'weighed' : 'divided';
    VG.sum = +sum.toFixed(2);
    const faithful = keys.filter(k => CIRCLE[k] === 'faithful' && alive(k)), carers = keys.filter(k => CIRCLE[k] === 'carers' && alive(k));
    const accuser = VG.voices.filter(v => ['accusation', 'hearsay'].includes(v.kind)).map(v => v.k).sort((a, b) => weightOf(b) - weightOf(a))[0];
    const defender = VG.voices.filter(v => ['confession', 'contradiction'].includes(v.kind)).map(v => v.k)[0];
    if (accuser && defender) conflict(defender, accuser, 'what was said at the veglia');
    if (out === 'kept') { faithful.forEach(k => affect(k, { g: -.8 })); carers.forEach(k => affect(k, { t: .3 })); S.placeDenied = false; if (S.place) S.place.visible = true; }
    if (out === 'weighed') {
      faithful.forEach(k => affect(k, { g: .6 }, 'At the veglia the table weighed you, and nobody spoke for you long enough.'));
      S.placeDenied = true; if (S.place) S.place.visible = false; if (S.coat) { const T = G.seats(); S.coat.position.set(T.top[0], .78, T.top[1] + 4.6 / 2 + .62); S.coat.visible = true; }
      S.vegliaAgainst = true;
      // the one who spoke hardest has said it aloud now, in front of everybody, and nobody stopped them
      if (accuser && S.rel[accuser].grievance >= 2.4) later(70, () => { if (!live(accuser) && alive(accuser)) click(accuser, `At the veglia ${nm(accuser)} said it aloud in front of everyone, and nobody stopped ${FEM.has(accuser) ? 'her' : 'him'}.`); });
    }
    if (out === 'divided') later(25, () => { S.warned = {}; });
    G.journal({ id: 'la-veglia', title: 'La Veglia', description: `The bell went at the wrong hour and they sat down together. ${VG.seat === 'aurelio' ? 'I sat in the empty chair between Dario and Sergio. ' : VG.seat === 'standing' ? 'I stayed standing. ' : 'I sat at my place. '}` + VG.voices.map(v => v.text.replace(/^([A-Z]+): /, (m, n) => n[0] + n.slice(1).toLowerCase() + ': ')).join(' ') + ` ${({ speak: 'I said I did what I did.', bread: 'I broke the bread.', knife: 'I picked up the knife and put it down.', silence: 'I said nothing.' })[VG.tobia]} Il Primo put a piece of bread in the empty place. Nobody said what had been decided.`, kind: 'witness account', zone: 'home' });
    S.truths.push(`There was a veglia. ${VG.voices.length} people spoke. Nobody said what had been decided.`);
    later(3, () => vegliaProps(true));
  }

  // ===================================================================================
  // v34 — THE ROOM UNDER THE CELLAR: somebody comes down. Not a thing that moves when it is not looked
  // at: one of the house, on an errand of their own, with a lantern. They time the empty reels with a
  // watch and write the number down. Tobia can turn the torch off, keep still and keep out of the light,
  // or be found; being found is a conversation, and it is remembered.
  // ===================================================================================
  const DR = { hatch: [0, 10.9], path: [[-3.1, 6.2], [-3.1, -5.6], [-1.8, -7.45]], back: [[-3.1, -5.6], [-3.1, 6.2], [0, 10.9]] };
  function darkFinds() { return ['dark-heater', 'dark-earplugs', 'dark-book', 'dark-reel', 'dark-report', 'dark-script'].filter(f => G.flags.has(f)).length; }
  function intruderWho() { return ['walter', 'dario', 'marta', 'franco'].filter(k => alive(k) && !live(k)).sort((a, b) => weightOf(b) - weightOf(a) + (b === 'walter' ? .5 : 0) - (a === 'walter' ? .5 : 0))[0] || null; }
  // v44: from difficulty 1 up, while somebody is down there only footsteps are heard, his and Tobia's; his grow
  // louder the closer he is, and come from his side. At difficulty 0 being found is not the end.
  const stepVol = (d) => .1 + 1.6 * Math.pow(1 - Math.min(d, 16) / 16, 1.7);
  function stepFrom(x, z, surface, i) {
    const p = playerPos(), d = Math.hypot(x - p.x, z - p.z), cam = G.camera.getWorldDirection(new THREE.Vector3());
    const rx = (x - p.x) / (d || 1), rz = (z - p.z) / (d || 1), side = cam.x * rz - cam.z * rx;   // + when he is to the right
    G.audio()?.footstep?.(surface, false, i, stepVol(d), Math.max(-.85, Math.min(.85, -side * .9)));
  }
  function intruderSteps(I, n) {
    const o = n.object.position; if (!I.stepAt) { I.stepAt = o.clone(); I.stepN = 0; return; }
    if (Math.hypot(o.x - I.stepAt.x, o.z - I.stepAt.z) > (I.phase === 'rush' ? .8 : .62)) { I.stepAt.copy(o); stepFrom(o.x, o.z, 'concrete', I.stepN++); }
  }
  function lanternBeam() {
    // a cone of lit fog in front of the lantern, so the light can be followed across the room
    const c = document.createElement('canvas'); c.width = 4; c.height = 64; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 64);
    gr.addColorStop(0, '#fff'); gr.addColorStop(.35, '#777'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, 4, 64);
    const tex = new THREE.CanvasTexture(c), beam = new THREE.Group();
    [[1.25, .2], [.62, .3]].forEach(([r, op]) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, 5.2, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xffbf73, alphaMap: tex, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      m.rotation.x = -Math.PI / 2; m.position.z = 2.6; beam.add(m); });
    beam.rotation.x = .2;   // aimed a little at the floor
    const spot = new THREE.SpotLight(0xffb066, 26, 13, .42, .5, 1.3); spot.position.set(0, 0, 0); spot.target.position.set(0, -1.1, 5); beam.add(spot); beam.add(spot.target);
    return beam;
  }
  function intruderTick(dt) {
    const I = R.intruder;
    G.audio()?.isolate?.(!!(I && I.iso && G.zone() === 'darkroom' && I.phase !== 'spared'));
    if (!I) {
      if (G.cut?.('intruder')) { R.darkQuiet = 0; return; }   // v46: the intruder is out of the game for now
      if (G.ward) { wardStart(dt); return; }
      if (G.zone() !== 'darkroom' || has('intruder-done') || G.flags.has('darkroom-cleared') || darkFinds() < 2 || !G.canAct() || S.ui || G.linesBusy()) { R.darkQuiet = 0; return; }
      R.darkQuiet = (R.darkQuiet || 0) + dt; if (R.darkQuiet < 4) return;   // a moment of quiet first, so the hatch is heard
      const k = intruderWho(); if (!k) return;
      R.intruder = { k, phase: 'hatch', t: 0, sus: 0, last: playerPos().clone() };
      G.audio()?.doorCreak?.(); later(1.6, () => G.audio()?.mechanicalNoise?.(.18, 420, 3, .16, 0));
      G.line('(Above you, the hatch. A bolt drawn back. Somebody is coming down the steps, slowly, with a light.)');
      return;
    }
    I.t += dt;
    const n = npcOf(I.k); if (!n || !alive(I.k)) { endIntruder(false); return; }
    if (I.v50) { wardTick(I, n, dt); return; }
    if (I.phase === 'hatch') {
      if (I.t > 1.2 && !I.step) { I.step = true; I.iso = G.difficulty() > 0; for (let i = 0; i < 9; i++) setTimeout(() => stepFrom(DR.hatch[0], DR.hatch[1] + 1.4 - i * .16, 'wood', i), 380 * i); }
      if (I.t > 4.2) {
        sendTo(I.k, 'darkroom', DR.hatch[0], DR.hatch[1], Math.PI); n.walkSpeed = .7;
        if (!I.lamp) { const L = new THREE.Group(); const glass = new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffc78a })); L.add(glass); const pl = new THREE.PointLight(0xffb066, 7, 7, 2); L.add(pl); L.position.set(.26, 1.02, .28); L.add(lanternBeam()); n.object.add(L); I.lamp = L; I.pl = pl; }
        I.phase = 'walk'; I.t = 0; walkTo(I.k, DR.path, () => { I.phase = 'errand'; I.t = 0; n.object.rotation.y = Math.PI; });
      }
      return;
    }
    if (I.pl) I.pl.intensity = 6.4 + Math.sin(I.t * 13) * .25 + Math.sin(I.t * 5.3) * .3;
    if (n.walking || I.phase === 'rush') intruderSteps(I, n);
    if ((I.phase === 'walk' || I.phase === 'errand' || I.phase === 'leave') && G.zone() === 'darkroom') {
      // does the light find him?
      const o = n.object.getWorldPosition(new THREE.Vector3()), p = playerPos(), dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz) || .01;
      const yaw = n.object.rotation.y, facing = (Math.sin(yaw) * dx + Math.cos(yaw) * dz) / d;
      const moved = Math.hypot(p.x - I.last.x, p.z - I.last.z) > dt * .6; I.last.copy(p);
      const torch = G.flashlight?.() ? 1 : 0;
      // inside the lantern's light he is seen quickly, faster if he moves or has his own torch on; a torch
      // across the room is a light where there should be none, and takes a few seconds to be sure of
      const lit = d < 1.5 || (d < 4.6 && facing > .2), far = torch && d < 12 && facing > -.2;
      I.sus = Math.max(0, I.sus + (lit ? dt * (.55 + (moved ? .9 : 0) + torch * .8) * (d < 2.5 ? 1.5 : 1) : far ? dt * (.4 + (moved ? .2 : 0)) : -dt * .25));
      if (I.sus > .55 && !I.noticed) { I.noticed = true; n.lookAt = p.clone().setY(1.5); G.line(pick(['(The lantern stops. It turns, slowly, toward where you are.)', '(Whoever it is has stopped breathing to listen.)'])); later(3, () => { if (R.intruder === I && !I.found) n.lookAt = null; }); }
      if (I.sus > 1.6) { found(I, n); return; }
    }
    if (I.phase === 'errand') {
      if (I.t > .5 && !I.watch) { I.watch = true; n.lookAt = new THREE.Vector3(-1.8, .9, -8.6); G.audio()?.mechanicalNoise?.(.9, 3200, 9, .015, 0); }
      if (I.t > 9 && !I.wrote) { I.wrote = true; G.audio()?.mechanicalNoise?.(1.1, 2600, 1.4, .03, 0); if (!I.noticed) G.line('(By the reels: a watch held up to the lamp, a pencil. Somebody writes a number down.)'); }
      if (I.t > 13) { I.phase = 'leave'; n.lookAt = null; walkTo(I.k, DR.back, () => endIntruder(false)); }
    }
  }
  const k0 = (I) => I.k;
  function found(I, n) {
    // v40: caught down there, there is no conversation. The lantern goes down on the floor and they come.
    if (G.difficulty() === 0) {
      // At the gentlest difficulty the light finds him and that is all: a long look, and they go back up.
      I.found = true; I.phase = 'spared'; R.moves = R.moves.filter(m => m.k !== I.k); n.walking = false; n.lookAt = G.camera.getWorldPosition(new THREE.Vector3());
      G.line(`(The lantern finds you. ${nm(I.k)} looks at you for a long time, and says nothing. Then the light lowers, and turns back to the steps.)`);
      later(3.5, () => { if (R.intruder !== I) return; n.lookAt = null; walkTo(I.k, DR.back, () => endIntruder(true)); });
      return;
    }
    I.found = true; I.phase = 'rush'; R.moves = R.moves.filter(m => m.k !== I.k); n.walking = false;
    const k = I.k, p = playerPos(); n.lookAt = G.camera.getWorldPosition(new THREE.Vector3()); n.stareUntil = G.elapsed() + 30; n.forceEmo = { anger: .8, contempt: .4 };
    if (I.lamp) { const w = I.lamp.getWorldPosition(new THREE.Vector3()); I.lamp.parent?.remove(I.lamp); zoneOf('darkroom').group.add(I.lamp); I.lamp.position.set(w.x, .08, w.z); }
    const tool = TOOL[k]?.[0], weapon = WIELD[tool] || 'cord'; G.peril.wield(n, weapon);
    G.peril?.shock?.(.6); G.fishPulse?.(.4, 5); G.audio()?.mechanicalNoise?.(.25, 300, .8, .1, 0);
    G.attend?.(() => handK(k) || headK(k), { dur: 1.6, fov: G.camera.fov - 16, strength: .7, pri: 3, force: true, tag: 'intruder-weapon' });
    R.motives[k] = R.motives[k] || { k, kind: 'stalk', why: `${nm(k)} found you in the room under the cellar, where nobody is supposed to have been.`, alive: true, born: now(), hidden: false };
    I.rushT = 0; I.weapon = weapon;
  }
  function rushTick(dt) {
    const I = R.intruder; if (!I || I.phase !== 'rush') return; const n = npcOf(I.k); if (!n) return;
    I.rushT += dt; const p = playerPos(), o = n.object.position, d = Math.hypot(o.x - p.x, o.z - p.z);
    if (I.rushT > .9) navStep(n, p.x, p.z, 3.4, dt, 'darkroom');
    if (d < 1.0 || I.rushT > 14) { G.audio()?.isolate?.(false); I.phase = 'killing'; R.intruder = null; set('intruder-done'); if (I.v50) { if (I.lamp) { const L = I.lamp; later(12, () => L.parent?.remove(L)); } later(10, () => G.darkness?.(0)); } kill(I.k, I.weapon === 'cord' ? 'cord' : I.weapon, { noMercy: true }); }
  }
  function endIntruder(wasFound) {
    const I = R.intruder; R.intruder = null; set('intruder-done'); G.audio()?.isolate?.(false); if (!I) return;
    if (I.v50) { wardEnd(I, wasFound); return; }
    const n = npcOf(I.k); if (I.lamp) { I.lamp.parent?.remove(I.lamp); I.pl?.dispose?.(); }
    if (n) { n.walkSpeed = null; n.lookAt = null; G.peril?.pose?.(n, null, null); returnHome(n); }
    if (!wasFound && !I.found) { G.audio()?.doorCreak?.(); later(1.2, () => G.line('(The hatch closes. No bolt this time. On the shelf by the reels there is a fresh pencil mark, a number, under all the others.)')); S.truths.push(`${nm(I.k)} came down to the room under the cellar while you were in it, timed the empty reels and wrote it down. ${FEM.has(I.k) ? 'She' : 'He'} did not see you.`); note(I.k, `${nm(I.k)} came down with a lantern while you hid in the dark.`); }
    else { S.truths.push(`${nm(I.k)} found you in the room under the cellar.`); G.line('(The light goes back up the steps. The hatch stays open.)'); }
  }


  // ===================================================================================
  // v50 — THE WARDROBE. He comes down with a hurricane lantern and the grey at the grating goes out: from
  // then on his flame is the only light in the room. There is one place to be: in the wardrobe by the
  // steps, the doors pulled shut, the torch off. From there, through the louvres, you watch him search; set
  // the lantern down on the concrete; put on a pair of headphones; and stand in front of the wardrobe saying
  // the same four words to the tape. Then he searches again, and goes up. Out of the wardrobe while he is in
  // the room, or while his steps are still on the boards above, and he comes for you.
  // ===================================================================================
  const WD = { hatch: [0, 10.9], look1: [1.5, 8.9], ward: [3.1, 10.05], listen: [2.55, 7.75], lamp: [2.95, 8.15], far: [[0.4, 6.2], [-3.1, 6.2], [-3.1, 1.2]], back: [[-3.1, 6.2], [0.6, 8.6]] };
  const WORDS = 'ab dedus spiegl cabdaimon';
  function wardStart(dt) {
    if (G.zone() !== 'darkroom' || has('intruder-done') || G.flags.has('darkroom-cleared') || darkFinds() < 2 || !G.canAct() || S.ui || G.linesBusy()) { R.darkQuiet = 0; return; }
    R.darkQuiet = (R.darkQuiet || 0) + dt; if (R.darkQuiet < 4) return;
    const k = intruderWho(); if (!k) return;
    R.intruder = { k, v50: true, phase: 'hatch', t: 0, exposed: 0, steps: 0 };
    G.audio()?.mechanicalNoise?.(.5, 160, .5, .14, 0); later(.6, () => G.audio()?.doorCreak?.()); later(2, () => G.audio()?.mechanicalNoise?.(.18, 420, 3, .16, 0));
    G.darkness?.(1);
    G.line('(Above you, the bolt on the hatch. The grey at the grating goes out: someone up there has closed the shutter. Somebody is coming down the steps with a light.)');
    G.toast?.('HIDE. THE WARDROBE BY THE STEPS — GET IN, PULL THE DOORS SHUT, TORCH OFF.');
  }
  // the lantern hangs from the hand by its bail, upright, swinging a little; or it stands on the floor
  function lanternFollow(I, n, dt) {
    const L = I.lamp; if (!L) return; const u = L.userData;
    const fl = .82 + Math.sin(I.t * 11.3) * .05 + Math.sin(I.t * 23.7) * .035 + (Math.random() - .5) * .05;
    u.light.intensity = I.lampI * fl; u.flame.scale.set(1, 2.3 + Math.sin(I.t * 17) * .25, 1);
    if (I.lampOn === 'hand') {
      const w = n.rig?.arms?.[0]?.wr?.getWorldPosition(new THREE.Vector3()) || n.object.position.clone().setY(.9);
      const v = I.lw ? w.clone().sub(I.lw).divideScalar(Math.max(dt, 1e-3)) : new THREE.Vector3(); I.lw = w.clone();
      I.sw = I.sw || { x: 0, z: 0, vx: 0, vz: 0 };   // a pendulum, driven by the hand
      for (const a of ['x', 'z']) { const S_ = I.sw; S_['v' + a] += (-S_[a] * 26 - S_['v' + a] * 3.2 - v[a] * 1.6) * dt; S_[a] += S_['v' + a] * dt; S_[a] = Math.max(-.5, Math.min(.5, S_[a])); }
      L.position.set(w.x, w.y - u.bailTop, w.z); L.rotation.set(I.sw.z, 0, -I.sw.x);
    }
  }
  function armPose(n, fn) { const Rg = n.rig; if (!Rg) return; if (Rg._wdIdle === undefined) Rg._wdIdle = Rg.idle; Rg.idle = (P, t, dt) => { Rg._wdIdle?.(P, t, dt); fn(P, t, dt); }; }
  function armFree(n) { const Rg = n?.rig; if (!Rg || Rg._wdIdle === undefined) return; Rg.idle = Rg._wdIdle; delete Rg._wdIdle; }
  // raise: 0 hanging at the side, 1 held up in front at the shoulder, 1.3 up to a face's height
  function lampArm(I, n) { armPose(n, (P, t, dt) => { I.rz = (I.rz || 0) + ((I.raise || 0) - (I.rz || 0)) * Math.min(1, dt * 2.2); const r = I.rz;
    const q = armAngles(0, 8 + 82 * r, 8 + 4 * r, 0, 12 + 30 * r, -.2, 0); P.arms[0].sh.rotation.set(q.shX, q.shY, q.shZ); P.arms[0].el.rotation.x = q.elX;
    if (I.pose === 'listen') { const h = armAngles(1, 46, 12, 18, 104, .4, 0); P.arms[1].sh.rotation.set(h.shX, h.shY, h.shZ); P.arms[1].el.rotation.x = h.elX; P.head.rotation.x += .26 + Math.sin(t * .0021) * .03; }
    if (I.pose === 'phones') { const h = armAngles(1, 150, 30, 0, 120, 0, 0); P.arms[1].sh.rotation.set(h.shX, h.shY, h.shZ); P.arms[1].el.rotation.x = h.elX; }
    if (I.pose === 'stoop') { P.spine.rotation.x += .7; P.head.rotation.x += .2; } }); }
  // the steps, by phase: the intruder's own, on concrete; on the wooden stair; overhead, fading
  function wardHidden() { return !!G.ward?.().hidden; }
  function wardTick(I, n, dt) {
    G.audio()?.isolate?.(G.difficulty() > 0 && G.zone() === 'darkroom' && !['gone'].includes(I.phase));
    lanternFollow(I, n, dt);
    const inRoom = ['arrive', 'look', 'ward', 'tolisten', 'listen', 'search', 'ward2', 'leave'].includes(I.phase), Wd = G.ward?.();
    if (n.walking) intruderSteps(I, n);
    // seen: in the room and not hidden. The torch through the slats is seen at once; out in the open, in a moment
    if (inRoom && G.zone() === 'darkroom' && I.phase !== 'arrive0') {
      const p = playerPos(), o = n.object.position, d = Math.hypot(p.x - o.x, p.z - o.z);
      if (!wardHidden()) { I.exposed += dt * (G.flashlight?.() ? 2.2 : 1) * (d < 3 ? 1.6 : 1); if (I.exposed > 1.3 && !I.gaveUp) { wardFound(I, n); return; } }
      else I.exposed = Math.max(0, I.exposed - dt * .5);
    }
    // out of the wardrobe while the steps are still above: he hears the doors, and comes back down
    if (I.phase === 'above' && G.zone() === 'darkroom' && !(Wd?.inside && Wd?.closed)) { wardReturn(I, n); return; }
    if (I.phase === 'hatch') {
      if (I.t > 1.4 && !I.step) { I.step = true; for (let i = 0; i < 14; i++) setTimeout(() => stepFrom(WD.hatch[0], WD.hatch[1] + 1.8 - i * .14, 'wood', i), 620 * i); }
      if (I.t > 9.5) {
        sendTo(I.k, 'darkroom', WD.hatch[0], WD.hatch[1], Math.PI); n.walkSpeed = .62; n.lookAt = null;
        const L = hurricaneLantern(); zoneOf('darkroom').group.add(L); I.lamp = L; I.lampOn = 'hand'; I.lampI = 42; I.raise = .15;
        if (G.shadows?.()) { const l = L.userData.light; l.castShadow = true; l.shadow.mapSize.set(512, 512); l.shadow.bias = -.004; l.shadow.radius = 3; l.shadow.camera.near = .05; l.shadow.camera.far = 9; }
        lampArm(I, n); n.forceEmo = { serene: .2, contempt: .2 };
        I.phase = 'arrive'; I.t = 0; walkTo(I.k, [[0.3, 9.7], WD.look1], () => { if (R.intruder !== I) return; I.phase = 'look'; I.t = 0; });
      }
      return;
    }
    if (I.phase === 'look') {
      // he stops and lifts the lantern and looks: left, the far partition, right
      I.raise = 1; const L = [[-3, 1.4, 7.5], [0, 1.2, 4], [4.2, 1.4, 8.5]], j = Math.min(2, Math.floor(I.t / 1.6)); n.lookAt = new THREE.Vector3(...L[j]);
      if (I.t > 1 && !I.breath) { I.breath = true; stepFrom(n.object.position.x, n.object.position.z, 'concrete', 1); }
      if (I.t > 5.2) { I.phase = 'toward'; n.lookAt = null; I.raise = .4; walkTo(I.k, [WD.ward], () => { if (R.intruder !== I) return; I.phase = 'ward'; I.t = 0; n.object.rotation.y = 0; }); }
      return;
    }
    if (I.phase === 'ward') {
      // in front of the doors, the lantern lifted to the slats: the light comes in, in bands
      I.raise = 1.25; I.lampI = 24; n.lookAt = new THREE.Vector3(3.1, 1.55, 11.2);
      if (I.t > .4 && !I.heart) { I.heart = true; for (let i = 0; i < 6; i++) setTimeout(() => G.audio()?.mechanicalTone?.(50, 36, .16, 'sine', .1, 0), i * 620); G.fishPulse?.(.18, 3.2); }
      if (I.t > 4.2) { I.lampI = 42; I.phase = 'tolisten'; n.lookAt = null; I.raise = .2; walkTo(I.k, [WD.listen], () => { if (R.intruder !== I) return; I.phase = 'listen'; I.t = 0; n.object.rotation.y = Math.atan2(3.1 - WD.listen[0], 11.4 - WD.listen[1]); }); }
      return;
    }
    if (I.phase === 'listen') {
      // the lantern down on the concrete at his feet; the player out of a pocket; the headphones on; the words
      const t = I.t;
      if (t > .2 && !I.down) { I.down = true; I.pose = 'stoop'; I.raise = .1; }
      if (t > 1.3 && I.lampOn === 'hand') { I.lampOn = 'floor'; I.lamp.position.set(WD.lamp[0], 0, WD.lamp[1]); I.lamp.rotation.set(0, .4, 0); G.audio()?.mechanicalNoise?.(.08, 1200, 3, .07, 0); }
      if (t > 2.1 && !I.up) { I.up = true; I.pose = null; I.raise = 0; }
      if (t > 3 && !I.wm) { I.wm = true; const W = cassettePlayer(); n.rig?.arms?.[1]?.wr?.add(W); W.position.set(0, -.07, .03); W.rotation.set(-.4, 0, 0); I.wmObj = W; I.pose = 'phones'; }
      if (t > 4.4 && !I.ph) { I.ph = true; const P = I.wmObj?.userData.phones; if (P && n.rig?.head) { n.rig.head.add(P); P.position.set(0, .085, -.01); I.phones = P; } G.audio()?.mechanicalNoise?.(.04, 2800, 5, .06, 0); }
      if (t > 5.6 && !I.play) { I.play = true; I.pose = 'listen'; G.audio()?.mechanicalNoise?.(.05, 3400, 6, .08, 0);   // the PLAY key
        G.line(`(${nm(I.k)} puts the lantern down at ${FEM.has(I.k) ? 'her' : 'his'} feet, and a pair of headphones on. A small blue machine in the hand. The click of the key. Something leaks out of the headphones: not music. A hiss, with a room in it.)`); }
      if (I.play && t > 6 && t < 26) {   // the hiss through the foam, and the little reels turning
        if (!I.leakAt || t > I.leakAt) { I.leakAt = t + .9 + Math.random() * .7; G.audio()?.mechanicalNoise?.(1.2, 5200 + Math.random() * 2200, 1.2, .018, .25); }
        const r = I.wmObj?.userData; if (r) { r['reel-1'].rotation.y += .05; r['reel1'].rotation.y += .05; } }
      I.said = I.said || 0;
      if (I.play && I.said < 4 && t > 8 + I.said * 4.2) { I.said++; G.audio()?.whisper?.(2.6, .2);
        if (I.said === 1) G.line(`${nm(I.k).toUpperCase()}: (under ${FEM.has(I.k) ? 'her' : 'his'} breath, to the tape) ${WORDS}.`);
        if (I.said === 3) G.line(`(Again. And again. ${WORDS}. In time with something you cannot hear.)`); }
      if (t > 26) { I.pose = 'phones'; if (I.phones) { I.phones.parent?.remove(I.phones); I.phones = null; } }
      if (t > 27.2) { I.pose = 'stoop'; I.wmObj?.parent?.remove(I.wmObj); I.wmObj = null; }
      if (t > 28.4 && I.lampOn === 'floor') { I.lampOn = 'hand'; I.lw = null; }
      if (t > 29.4) { I.pose = null; I.raise = .9; I.phase = 'search'; I.t = 0; walkTo(I.k, WD.far, () => { if (R.intruder !== I) return; I.t = 0; I.phase = 'back'; walkTo(I.k, [...WD.back, WD.ward], () => { if (R.intruder !== I) return; I.phase = 'ward2'; I.t = 0; n.object.rotation.y = 0; }); }); }
      return;
    }
    if (I.phase === 'search' || I.phase === 'back') { I.raise = .9; return; }
    if (I.phase === 'ward2') {
      // once more, closer: the lantern right at the slats. A hand flat on the door. Then nothing.
      I.raise = 1.3; I.lampI = 24; n.lookAt = new THREE.Vector3(3.1, 1.6, 11.3);
      if (I.t > 1.2 && !I.hand) { I.hand = true; G.audio()?.mechanicalNoise?.(.3, 500, 1.2, .05, 0); for (let i = 0; i < 8; i++) setTimeout(() => G.audio()?.mechanicalTone?.(50, 36, .16, 'sine', .12, 0), i * 520); }
      if (I.t > 5.6) { I.lampI = 42; I.phase = 'leave'; I.raise = .2; n.lookAt = null; walkTo(I.k, [[1.2, 10.2], WD.hatch], () => { if (R.intruder !== I) return; wardUp(I, n); }); }
      return;
    }
  }
  function wardUp(I, n) {
    // up the steps: the lantern goes with him, the stair creaks, the hatch, and then the boards overhead
    I.phase = 'above'; I.t = 0; armFree(n); if (I.lamp) { I.lamp.parent?.remove(I.lamp); I.lamp = null; }
    hideNpc(n);
    for (let i = 0; i < 10; i++) setTimeout(() => stepFrom(WD.hatch[0], WD.hatch[1] + .2 + i * .16, 'wood', i), 560 * i);
    later(5.8, () => { if (R.intruder !== I) return; G.audio()?.doorCreak?.(); later(.9, () => G.audio()?.mechanicalNoise?.(.18, 420, 3, .14, 0)); });
    // overhead: fewer and fainter, across the ceiling
    for (let i = 0; i < 12; i++) later(7 + i * .7, () => { if (R.intruder !== I || I.phase !== 'above') return; G.audio()?.footstep?.('wood', false, i, Math.max(.05, .7 - i * .06), (i % 2 ? .2 : -.2)); });
    later(16.5, () => { if (R.intruder !== I || I.phase !== 'above') return; I.phase = 'gone'; endIntruder(false); });
  }
  function hideNpc(n) { n.object.visible = false; n.walking = false; R.moves = R.moves.filter(m => m.n !== n); }
  function wardReturn(I, n) {
    // the steps above stop. Then they come back, fast
    I.phase = 'return'; G.line('(The steps above stop. Then they come back across the boards, fast, and down.)');
    for (let i = 0; i < 9; i++) setTimeout(() => stepFrom(WD.hatch[0], WD.hatch[1] + 1.5 - i * .17, 'wood', i), 190 * i);
    later(1.9, () => { if (R.intruder !== I) return; sendTo(I.k, 'darkroom', WD.hatch[0], WD.hatch[1] - .3, Math.PI); n.object.visible = true;
      const L = hurricaneLantern(); zoneOf('darkroom').group.add(L); I.lamp = L; I.lampOn = 'hand'; I.lampI = 42; lampArm(I, n); wardFound(I, n); });
  }
  function wardFound(I, n) {
    if (I.phones) { I.phones.parent?.remove(I.phones); I.phones = null; } I.wmObj?.parent?.remove(I.wmObj); I.wmObj = null;
    I.pose = null; I.raise = 1; if (I.lampOn === 'hand') { I.lampOn = 'floor'; const w = I.lamp?.position; if (w) I.lamp.position.set(w.x, 0, w.z); }
    armFree(n); found(I, n);
  }
  function wardEnd(I, wasFound) {
    const n = npcOf(I.k); armFree(n); if (I.lamp) { I.lamp.parent?.remove(I.lamp); } I.phones?.parent?.remove(I.phones); I.wmObj?.parent?.remove(I.wmObj);
    G.darkness?.(0);
    if (n) { n.walkSpeed = null; n.lookAt = null; n.forceEmo = null; n.object.visible = true; G.peril?.pose?.(n, null, null); returnHome(n); }
    if (!wasFound && !I.found) {
      later(1.5, () => G.line('(Nothing. Then the shutter above the grating opens again, and the grey comes back. On the concrete, a ring of soot where the lantern stood.)'));
      S.truths.push(`${nm(I.k)} came down to the room under the cellar with a lantern and a tape player, and stood in front of the wardrobe saying ${WORDS}. ${FEM.has(I.k) ? 'She' : 'He'} did not see you.`);
      note(I.k, `${nm(I.k)} came down with a lantern while you hid in the wardrobe.`);
      G.journal?.({ id: 'wardrobe', title: 'In the wardrobe', description: `${nm(I.k)} came down with a hurricane lantern. I was in the wardrobe by the steps with the doors pulled to, breathing through my sleeve. Through the slats: the lantern on the floor, headphones, a little blue tape player. ${FEM.has(I.k) ? 'She' : 'He'} said the same four words to it, over and over, facing my doors: ${WORDS}. I waited until there were no more steps above. I do not know how long that was.`, kind: 'witness account', zone: 'darkroom' });
    }
  }
  // ===================================================================================
  // v28 — PRESSURE. From the default difficulty up, the house does not wait for Tobia to steal
  // something before somebody decides he has to go. If nobody wants him dead for long enough,
  // somebody starts to, for one of two reasons that need no theft:
  //  · he will not take a side. A man who agrees with everybody belongs to nobody, and a man
  //    who belongs to nobody is the one who will talk to the carabinieri;
  //  · they are high. After the record the little brown bottle goes round the kitchen, and
  //    Il Bianco tells whoever drank most that the fourteenth chair has to be emptied.
  // The click comes with a visible sign at the table first, so it can be read and answered.
  // ===================================================================================
  const NEUTRAL = {
    dario: ['DARIO: (to his plate) He eats our bread and keeps his own counsel. Judas kept his own counsel.', 'You would not choose, at the table or anywhere. Dario has decided that a man who belongs to nobody will talk to somebody.'],
    walter: ['WALTER: Everybody else in this house is on one side of a line. You stand on the line. (He says it like a measurement.)', 'You never took a side. Walter does not leave an unknown load in a structure.'],
    franco: ['FRANCO: Every night the same face. Nods at me, nods at Dario, nods at the soup. Porca puttana, pick one. (Nobody laughs.)', 'You agreed with everyone, so Franco decided you would agree with the carabinieri too.'],
    marta: ['MARTA: I have carved thirteen faces. Yours won’t hold still. It looks at everyone the same.', 'You belonged to nobody. Marta cannot carve a man who belongs to nobody, so she has decided to finish him another way.'],
    gabri: ['GABRI: You’re nice to everybody. That’s worse. That’s what the ones who leave are like.', 'You were kind to everyone and chose no one. Gabri has decided you are about to leave without him.'],
    ines: ['INES: (touching your forehead with the back of her hand) You look so tired. Nobody should have to be this tired.', 'You belonged to nobody, and Ines has seen what that does to people on the ward. She has decided you are suffering, and that she can make it gentle.'],
    pino: ['PINO: You’ll tell them about the van. Everybody here tells everybody everything. (He doesn’t look up from his plate.)', 'You never said whose side you were on, so Pino decided you were on theirs. You will tell them about the van.']
  };
  const HIGH = {
    gabri: ['(Gabri’s pupils are huge and black. He is laughing at the fridge light. The brown bottle by the sink is half empty.)', 'GABRI: (too close, grinning) Il Bianco talks to me when I drink it. Guess who it talks about. Cazzo, guess.', 'He was out of his head on what goes round after the record, and Il Bianco told him the fourteenth chair has to be emptied.'],
    franco: ['(Franco is sweating. He has had the bottle and the grappa on top of it. He sharpens the cleaver on the step and keeps losing count of the strokes.)', 'FRANCO: (to nobody) Fourteen chairs. Thirteen arses. Somebody’s counting wrong.', 'He was drunk and high, and in the white noise in his head the extra chair was yours.'],
    marta: ['(Marta’s hands are shaking. She has taken the drops twice tonight. She is carving with her eyes shut.)', 'MARTA: (dreamy) The fourteenth figure is finished. I only have to make it true.', 'She was high on the drops, and the beam told her the fourteenth figure had to be made true.'],
    dario: ['(Dario has not blinked for a long time. The brown bottle is in his cassock pocket. His nose is bleeding and he is smiling.)', 'DARIO: Il Bianco filled me while you were asleep. It told me what you are.', 'He was high and praying, and Il Bianco told him you were what keeps it from coming.'],
    walter: ['(Walter has had the bottle. He is measuring the doorway again and again, and the numbers keep coming out different.)', 'WALTER: Two metres forty. Two metres forty-one. Something in this house is the wrong size. (He looks at you.)', 'He was high, and the house stopped adding up, and you were the extra figure.']
  };
  // v30: AB DEDUS SPIEGL CABDAMION is printed on one poster, and said aloud once in a whole game, by one
  // of them, under their breath, when they think nobody is listening. Then never again.
  function dedusOnce(dt) {
    if (R.dedusSaid || G.zone() !== 'home' || !G.canAct() || S.ui || R.scene || G.linesBusy() || S.gather?.active) return;
    R.dedusT = (R.dedusT || 0) + dt; if (R.dedusT < 70) return;
    const k = ['gabri', 'dario', 'marta', 'sergio', 'anna', 'walter', 'franco', 'ines', 'pino'].find(x => near(x, 3.2) && alive(x)); if (!k) return;
    R.dedusSaid = true;
    G.line(`${UP(k)}: (under ${['ines', 'anna', 'marta'].includes(k) ? 'her' : 'his'} breath, not to anyone) Ab dedus spiegl cabdamion.`);
    G.line(`(${nm(k)} stops, as if the words had come out of the wrong mouth, and does not look at you for the rest of the evening.)`);
  }
  // v34: pressure is no longer a clock. Somebody only comes to a decision when the house has already
  // weighed Tobia (collective attention at 'weighed') and that person has their own reasons on record:
  // things they saw or were told. Time only spaces such decisions out; it never causes one.
  function updatePressure(dt) {
    const d = G.difficulty(); if (d < 1 || !G.welcomed() || S.ending || (R.pressN || 0) >= 4 || vio().sinceSnap() < 120) return;
    if (attention().stage < 4) { R.calmT = 0; return; }
    if (Object.values(R.motives).some(m => m.alive && !R.dead.has(m.k))) { R.calmT = 0; return; }
    if (G.canAct()) R.calmT = (R.calmT || 0) + dt;
    const need = (R.pressN ? [0, 160, 120, 80] : [0, 200, 150, 100])[Math.min(3, d)];
    if (R.calmT < need || S.ui || R.scene || R.active || G.linesBusy() || S.gather?.active) return;
    const ok = (k) => alive(k) && !R.dead.has(k) && !live(k) && (SOCIAL[k]?.violence ?? 0) >= .3 && !R.motives[k]?.defused && S.rel[k] && S.rel[k].grievance >= 2.4 && S.rel[k].causes.length >= 2;
    // neutral: nobody in the house can count on him (no one trusts him much and he has hardly picked a quarrel)
    const ally = Math.max(0, ...Object.keys(S.rel).map(k => S.rel[k].trust || 0)), sides = Object.keys(S.between).filter(k => /tobia/.test(k)).length;
    const neutral = ally < 2.4 && sides < 2, wantHigh = R.lastPress === 'neutral' || (!neutral && R.lastPress !== 'high') || Math.random() < .35;
    const kind = wantHigh ? 'high' : 'neutral', pool = kind === 'high' ? HIGH : NEUTRAL;
    const cands = Object.keys(pool).filter(ok).sort((a, b) => (S.rel[b].grievance + SOCIAL[b].violence * 2 - S.rel[b].trust) - (S.rel[a].grievance + SOCIAL[a].violence * 2 - S.rel[a].trust));
    if (!cands.length) { R.calmT = need * .6; return; }
    const k = Math.random() < .7 ? cands[0] : pick(cands), L = pool[k];
    R.pressN = (R.pressN || 0) + 1; R.lastPress = kind; R.calmT = 0; vio().markSnap();
    if (G.zone() === 'home' && present().some(p => p.key === k)) L.slice(0, -1).forEach(l => G.line(l));
    else R.pendingNews = (R.pendingNews || []).concat(kind === 'high' ? [L[0]] : []);
    later(kind === 'high' ? 4 : 6, () => { click(k, L[L.length - 1]); if (R.motives[k]) R.motives[k].high = kind === 'high'; });
  }
  // ---- following ---------------------------------------------------------------------
  const solidAt = (Z, x, z, m = .3) => Z.solids.some(o => x + m > o.minX && x - m < o.maxX && z + m > o.minZ && z - m < o.maxZ);
  // ---- v36: finding the way. A coarse grid over each room's solids (35 cm cells, kept 30 cm clear of
  // furniture), A* across it, the path pulled taut wherever the line is clear. Followers go round the
  // table instead of pressing into it; anyone who stops moving looks for another way; anyone standing
  // inside furniture (a chair pushed in, a table edge) steps out onto clear floor first.
  const NAV = new WeakMap();
  function navGrid(Z) {
    const sig = Z.solids.length; let g = NAV.get(Z); if (g && g.sig === sig) return g;
    const b = Z.bounds || { minX: -12, maxX: 12, minZ: -12, maxZ: 12 }, c = .35, W = Math.ceil((b.maxX - b.minX) / c) + 1, H = Math.ceil((b.maxZ - b.minZ) / c) + 1, block = new Uint8Array(W * H);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) block[j * W + i] = solidAt(Z, b.minX + i * c, b.minZ + j * c, .3) ? 1 : 0;
    g = { sig, b, c, W, H, block }; NAV.set(Z, g); return g;
  }
  function clearLine(Z, a, b2, m = .26) { const d = Math.hypot(b2.x - a.x, b2.z - a.z), n = Math.max(1, Math.ceil(d / .2)); for (let i = 1; i <= n; i++) { const x = a.x + (b2.x - a.x) * i / n, z = a.z + (b2.z - a.z) * i / n; if (solidAt(Z, x, z, m)) return false; } return true; }
  function navFree(Z, x, z) { const g = navGrid(Z), { b, c, W, H, block } = g; const i0 = Math.round((x - b.minX) / c), j0 = Math.round((z - b.minZ) / c); for (let r = 0; r < 10; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue; const i = i0 + di, j = j0 + dj; if (i >= 0 && j >= 0 && i < W && j < H && !block[j * W + i]) return [i, j]; } return null; }
  function navPath(Z, from, to) {
    const g = navGrid(Z), { b, c, W, H, block } = g, free = (i, j) => i >= 0 && j >= 0 && i < W && j < H && !block[j * W + i];
    const s = navFree(Z, from.x, from.z), t = navFree(Z, to.x, to.z); if (!s || !t) return null;
    const N = W * H, gS = new Float32Array(N).fill(1e9), came = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
    const heap = [], push = (f, k) => { heap.push([f, k]); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    const si = s[1] * W + s[0], ti = t[1] * W + t[0]; gS[si] = 0; push(0, si);
    let it = 0;
    while (heap.length && it++ < 40000) {
      const [, cur] = pop(); if (closed[cur]) continue; closed[cur] = 1; if (cur === ti) break;
      const ci = cur % W, cj = (cur / W) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue; const ni = ci + di, nj = cj + dj; if (!free(ni, nj)) continue;
        if (di && dj && (!free(ci + di, cj) || !free(ci, cj + dj))) continue;   // no cutting corners of tables
        const nk = nj * W + ni; if (closed[nk]) continue; const ng = gS[cur] + (di && dj ? 1.414 : 1);
        if (ng < gS[nk]) { gS[nk] = ng; came[nk] = cur; push(ng + Math.hypot(t[0] - ni, t[1] - nj), nk); }
      }
    }
    if (ti !== si && came[ti] < 0) return null;
    const pts = []; for (let k = ti; k !== -1 && k !== si; k = came[k]) pts.push({ x: b.minX + (k % W) * c, z: b.minZ + ((k / W) | 0) * c }); pts.reverse(); pts.push({ x: to.x, z: to.z });
    const out = []; let a = { x: from.x, z: from.z }, i = 0;
    while (i < pts.length) { let j = pts.length - 1; while (j > i && !clearLine(Z, a, pts[j])) j--; out.push(pts[j]); a = pts[j]; i = j + 1; }
    return out;
  }
  function navStep(n, tx, tz, sp, dt, zoneName) {
    const Z = zoneOf(zoneName || G.zone()); if (!Z || !n) return null;
    if (n.rig?.rise) { n.walking = false; return null; }   // v63: up out of the chair first, then the feet move
    const o = n.object.position, N = n._nav || (n._nav = { path: null, at: -1e9, goal: { x: 1e9, z: 1e9 }, last: { x: o.x, z: o.z }, still: 0 });
    let wx = tx, wz = tz;
    // standing inside something: first out onto clear floor
    if (solidAt(Z, o.x, o.z, .05)) { const f = navFree(Z, o.x, o.z); if (f) { const g = navGrid(Z); wx = g.b.minX + f[0] * g.c; wz = g.b.minZ + f[1] * g.c; } }
    else if (!clearLine(Z, o, { x: tx, z: tz })) {
      if (!N.path || now() - N.at > .7 || Math.hypot(N.goal.x - tx, N.goal.z - tz) > .8 || N.still > .45) { N.path = navPath(Z, o, { x: tx, z: tz }); N.at = now(); N.goal = { x: tx, z: tz }; N.still = 0; }
      while (N.path && N.path.length > 1 && Math.hypot(N.path[0].x - o.x, N.path[0].z - o.z) < .3) N.path.shift();
      if (N.path?.length) { wx = N.path[0].x; wz = N.path[0].z; }
    } else N.path = null;
    const dx = wx - o.x, dz = wz - o.z, d = Math.hypot(dx, dz) || 1, st = Math.min(d, sp * dt), inside = solidAt(Z, o.x, o.z, .05);
    const nx = o.x + dx / d * st, nz = o.z + dz / d * st;
    if (inside || !solidAt(Z, nx, nz, .2)) { o.x = nx; o.z = nz; } else if (!solidAt(Z, nx, o.z, .2)) o.x = nx; else if (!solidAt(Z, o.x, nz, .2)) o.z = nz;
    else if (!solidAt(Z, nx, nz, .03)) { o.x = nx; o.z = nz; }   // hemmed in by a chair or a table edge: squeeze past it
    const mv = Math.hypot(o.x - N.last.x, o.z - N.last.z); N.still = st > .001 && mv < st * .25 ? N.still + dt : 0; N.last.x = o.x; N.last.z = o.z;
    n.walking = true; G.turn(n, wx, wz, dt, 5); return { x: wx, z: wz };
  }
  // v63: getting up and going somewhere, alone or with the rest of the house (the earplugs, a hunt, a
  // grievance that cannot sit still). Nobody slides out of a chair or through the table any more: the
  // turn comes when it comes (a beat apart, not all on one frame), the chair is pushed back as the body
  // rises out of it (the rig's own rise, hips and knees together), they step straight back into the
  // aisle, then go round the table on the nav grid, speeding up over the first steps and slowing into
  // the stop. They keep a body's width from each other and from Tobia, and wait behind whoever is
  // in front of them instead of walking through their back.
  function tableExit(n) {
    const T = G.seats(), o = n.object.position; if (!T || n.object.parent !== zoneOf('home')?.group) return null;
    const cx = T.top[0], cz = T.top[1], atRow = Math.abs(o.x - cx) < 1.25 && Math.abs(o.z - cz) < 2.9, atEnd = Math.abs(o.x - cx) < .7 && Math.abs(o.z - cz) < 3.4;
    if (!atRow && !atEnd) return null;
    return atRow && !atEnd ? { x: aisleX(o.x), z: o.z } : { x: o.x, z: o.z + Math.sign(o.z - cz) * .75 };
  }
  function pushChair(n, k) {
    // the chair goes back with the person as they get up out of it (and comes back with returnHome)
    const C = n._crowd; if (!C) return;
    if (C.chair === undefined) {
      const g = n.object.parent, o = n.object.position; let best = null, bd = .62;
      for (const c of g?.children || []) { if (!c.isGroup || c.position.y !== 0 || c.children.length <= 8 || c === n.object) continue; const d = Math.hypot(c.position.x - o.x, c.position.z - o.z); if (d < bd) { bd = d; best = c; } }
      C.chair = best; const T = G.seats();
      if (best) { best.userData.rest = best.userData.rest || { x: best.position.x, z: best.position.z }; const ex = tableExit(n), dx = ex ? ex.x - o.x : 0, dz = ex ? ex.z - o.z : 0, d = Math.hypot(dx, dz) || 1; C.chairDir = [dx / d, dz / d]; C.from = { x: best.position.x, z: best.position.z }; n._chairMoved = best; }
      C.body0 = { x: o.x, z: o.z }; if (!T) C.chairDir = C.chairDir || [0, 0];
    }
    const e = k * k * (3 - 2 * k), dir = C.chairDir || [0, 0];
    if (C.chair) { C.chair.position.x = C.from.x + dir[0] * .3 * e; C.chair.position.z = C.from.z + dir[1] * .3 * e; }
    n.object.position.x = C.body0.x + dir[0] * .14 * e; n.object.position.z = C.body0.z + dir[1] * .14 * e;
  }
  function chairAside(n, u) {
    const C = n._crowd; if (!C?.chair || !C.from) return; const T = G.seats(), dir = C.chairDir, sg = Math.sign(C.from.z - (T?.top[1] ?? 0)) || 1, e = u * u * (3 - 2 * u);
    const side = Math.abs(dir[0]) > Math.abs(dir[1]) ? [0, sg] : [sg, 0];
    C.chair.position.x = C.from.x + dir[0] * .3 + side[0] * .34 * e; C.chair.position.z = C.from.z + dir[1] * .3 + side[1] * .34 * e; C.chair.rotation.y = (C.chairR0 ??= C.chair.rotation.y) + .35 * e * sg;
  }
  function crowdStep(n, tx, tz, sp, dt, crowd = [], opt = {}) {
    const Z = zoneOf(G.zone()); if (!Z || !n?.object) return true;
    const o = n.object.position, C = n._crowd || (n._crowd = { v: 0, t: 0, delay: opt.delay || 0 });
    C.t += dt;
    if (C.delay > 0) { C.delay -= dt; n.walking = false; return false; }
    if (n.seated) { n.seated = false; C.rising = 0; if (n.rig?.rise) n.rig.rise.t = 0; }
    if (C.rising !== undefined && C.rising < 1) {
      // standing up: the rig rises in place; the chair and the body go back a hand's width together
      const dur = n.rig?.rise?.dur || 1.4; C.rising = Math.min(1, C.rising + dt / dur); pushChair(n, C.rising); n.walking = false; C.v = 0;
      if (C.rising < 1 || n.rig?.rise) return false;
    }
    if (n.rig?.rise) { n.walking = false; C.v = 0; return false; }
    if (C.out === undefined) C.out = tableExit(n);
    if (solidAt(Z, tx, tz, .22)) { const f = navFree(Z, tx, tz); if (f) { const g = navGrid(Z); tx = g.b.minX + f[0] * g.c; tz = g.b.minZ + f[1] * g.c; } }
    let gx = tx, gz = tz; const last = !C.out;
    if (C.out) {
      gx = C.out.x; gz = C.out.z; const rem = Math.hypot(gx - o.x, gz - o.z); C.outD0 = C.outD0 || Math.max(.2, rem);
      // stepping back past it, a hand turns the chair aside, toward the near end of the table
      chairAside(n, Math.min(1, (1 - rem / C.outD0) * 1.8));
      if (rem < .12) { C.out = null; gx = tx; gz = tz; }
    }
    const d = Math.hypot(gx - o.x, gz - o.z), stop = opt.stop ?? .08;
    // held up behind the others for a while, close enough: this is where they stand, not a treadmill
    if (!C.out && C.stuck > 1.6 && d < 2.6) { if (Math.hypot(tx - (C.gx ?? tx), tz - (C.gz ?? tz)) < .5) { n.walking = false; C.v = 0; if (opt.face) G.turn(n, opt.face.x, opt.face.z, dt, 4); return true; } C.stuck = 0; }
    C.gx = tx; C.gz = tz;
    if (!C.out && d <= stop) { n.walking = false; C.v = Math.max(0, C.v - dt * 3); if (opt.face) G.turn(n, opt.face.x, opt.face.z, dt, 4); return true; }
    let want = C.out ? Math.min(sp, .55) : Math.min(sp, Math.sqrt(2 * 1.2 * Math.max(0, d - stop)) + .05);
    const hx = (gx - o.x) / (d || 1), hz = (gz - o.z) / (d || 1);
    for (const m of crowd) {
      if (m === n || !m.object.visible || m.object.parent !== n.object.parent) continue;
      const q = m.object.position, rx = q.x - o.x, rz = q.z - o.z, rd = Math.hypot(rx, rz);
      if (rd < .9 && (rx * hx + rz * hz) / (rd || 1) > .82) want = Math.min(want, Math.max(.12, (rd - .5) * 1.6));
    }
    C.v = Math.min(want, C.v + 1.5 * dt); if (want < C.v) C.v = want;
    if (C.v < .015) { n.walking = false; G.turn(n, gx, gz, dt, 2); }
    else if (C.out) { const st = Math.min(d, C.v * dt); o.x += hx * st; o.z += hz * st; n.walking = true; G.turn(n, gx, gz, dt, 4); }
    else navStep(n, gx, gz, C.v, dt);
    // a body's width from everybody else, and from Tobia; never pushed into the furniture
    let sx = 0, sz = 0; const sep = (q, r) => { const dx = o.x - q.x, dz = o.z - q.z, dd = Math.hypot(dx, dz); if (dd < r && dd > 1e-4) { sx += dx / dd * (r - dd); sz += dz / dd * (r - dd); } };
    for (const m of crowd) if (m !== n && m.object.visible && m.object.parent === n.object.parent) sep(m.object.position, .58);
    if (opt.avoid) sep(opt.avoid, opt.avoidR || .75);
    if ((sx || sz) && !C.out) { const k = Math.min(1, dt * 6), nx = o.x + sx * k, nz = o.z + sz * k; if (!solidAt(Z, nx, nz, .12)) { o.x = nx; o.z = nz; } }
    const L = C.last || (C.last = { x: o.x, z: o.z }), made = Math.hypot(o.x - L.x, o.z - L.z); L.x = o.x; L.z = o.z;
    C.stuck = made < Math.max(.004, sp * dt * .25) ? (C.stuck || 0) + dt : Math.max(0, (C.stuck || 0) - dt * 2);
    return false;
  }
  // whoever is walking a path keeps a body's width from whoever is standing or walking in it (seated people
  // are behind their chairs, off the aisle); never into furniture
  function keepApart(n, dt) {
    const Z = zoneOf(G.zone()); if (!Z || !n.walking || n.object.parent !== Z.group) return;
    const o = n.object.position; let sx = 0, sz = 0;
    for (const q of present()) { const m = q.npc; if (m === n || m.seated || !m.object.visible || m.object.parent !== n.object.parent) continue; const dx = o.x - m.object.position.x, dz = o.z - m.object.position.z, d = Math.hypot(dx, dz); if (d < .55 && d > 1e-4) { sx += dx / d * (.55 - d); sz += dz / d * (.55 - d); } }
    if (!sx && !sz) return; const k = Math.min(1, dt * 5), nx = o.x + sx * k, nz = o.z + sz * k; if (!solidAt(Z, nx, nz, .12)) { o.x = nx; o.z = nz; }
  }
  function crowdReset(n) { if (n) { n._crowd = null; } }
  const los = (Z, a, b) => { for (let i = 1; i < 10; i++) { const x = a.x + (b.x - a.x) * i / 10, z = a.z + (b.z - a.z) * i / 10; if (solidAt(Z, x, z, 0)) return false; } return true; };
  function hidingSpot(Z, from, near_ = [7, 15]) {
    const b = Z.bounds; let best = null, bs = -1e9;
    for (let i = 0; i < 60; i++) { const x = b.minX + 1 + Math.random() * (b.maxX - b.minX - 2), z = b.minZ + 1 + Math.random() * (b.maxZ - b.minZ - 2); if (solidAt(Z, x, z, .45)) continue; const d = Math.hypot(x - from.x, z - from.z); if (d < 4) continue; let sc = -Math.abs(d - (near_[0] + near_[1]) / 2) * .4; if (!los(Z, from, { x, z })) sc += 5; if (solidAt(Z, x, z, 1.1)) sc += 2; if (sc > bs) { bs = sc; best = { x, z }; } }
    return best;
  }
  const visRange = () => (G.flashlight() ? 13 : 7.5) * (1 - .6 * B.distort) * (B.wipe > 0 ? 0 : 1);
  function sees(n) { const Z = zoneOf(G.zone()), o = n.object.position, p = playerPos(), d = Math.hypot(o.x - p.x, o.z - p.z); if (d > visRange()) return false; G.camera.getWorldDirection(tmp2); const dot = (tmp2.x * (o.x - p.x) + tmp2.z * (o.z - p.z)) / (Math.hypot(tmp2.x, tmp2.z) * (d || 1)); if (dot < (d < 2 ? .35 : .72)) return false; return los(Z, p, o); }
  const DIFF = (a) => a[Math.min(3, G.difficulty())];
  function envyDelay() { return DIFF([32, 14, 9, 6]) + Math.random() * DIFF([20, 10, 6, 4]); }
  function stalkers() { return Object.values(R.motives).filter(m => m.alive && !R.dead.has(m.k) && m.hunt); }
  function release(m) { m.hunt = { state: 'away', where: null, t: 0, seenT: 0, cd: 0 }; const n = npcOf(m.k); if (n) { keepHome(n); n.hunting = true; if (G.zone() === 'home' && sameZone(n)) leaveHouse(m.k, () => { n.object.visible = false; }); else n.object.visible = false; } }
  function placeH(m, zone, x, z, yaw) { sendTo(m.k, zone, x, z, yaw); const n = npcOf(m.k); n.hunting = true; n.borrowed = true; m.hunt.where = zone; m.hunt.t = 0; m.hunt.seenT = 0; const Z = zoneOf(zone); if (m.hunt.entry) { const L = m.hunt.entryZone.interactables, i = L.indexOf(m.hunt.entry); if (i >= 0) L.splice(i, 1); } m.hunt.entry = { id: 'stalk-' + m.k, type: 'social', object: n.object, point: n.object.position, radius: 2.6, prompt: '[ E ] SPEAK — ' + UP(m.k), run: () => faceH(m, true) }; m.hunt.entryZone = Z; Z.interactables.push(m.hunt.entry); }
  function offH(m) { const h = m.hunt; h.where = null; h.state = 'away'; const n = npcOf(m.k); if (n) { n.object.visible = false; n.walking = false; } if (h.entry) { const L = h.entryZone.interactables, i = L.indexOf(h.entry); if (i >= 0) L.splice(i, 1); h.entry = null; } }
  // v69: outside the farmhouse nobody waits for a door. Franco's board, Ines's kettle, Walter's pit and Pino's
  // van are plans for one place; when Tobia stays out, they put the plan down and come after him on foot.
  const OUTSIDE = new Set(['road', 'church', 'ruin', 'cellar', 'abattoir']), PLANNED = new Set(['knife', 'wrench', 'cup', 'pit']);
  const inView = (x, z) => { const p = playerPos(), d = Math.hypot(x - p.x, z - p.z) || 1; G.camera.getWorldDirection(tmp2); return (tmp2.x * (x - p.x) + tmp2.z * (z - p.z)) / d > .55; };
  // where somebody who has followed him comes from: the way in, if it is near and he is not looking at it;
  // otherwise out of the fog, a few steps past what he can see
  function comeIn(m) {
    const name = G.zone(), Z = zoneOf(name), p = playerPos(), sp = Z.spawn, others = stalkers().filter(o => o !== m && o.hunt.where === name).map(o => npcOf(o.k)?.object.position).filter(Boolean);
    const ok = (x, z, r = 0) => !solidAt(Z, x, z, .4) && Math.hypot(x - p.x, z - p.z) > 4 && !(r && inView(x, z)) && others.every(o => Math.hypot(o.x - x, o.z - z) > 1.6);
    if (Math.hypot(sp.x - p.x, sp.z - p.z) < 22) for (let t = 0; t < 24; t++) { const a = Math.random() * 6.28, r = 1.2 + Math.random() * 2.5, x = sp.x + Math.cos(a) * r, z = sp.z + Math.sin(a) * r; if (ok(x, z, 1)) return { x, z }; }
    let far = null; for (let t = 0; t < 14; t++) { const h = hidingSpot(Z, p, [9, 15]); if (!h) break; if (ok(h.x, h.z, 1)) return h; far = far || h; }
    return far || { x: sp.x, z: sp.z };
  }
  // the ditch, the earplugs and the night he went out belong to other people: nobody hunts through them
  const heldBack = () => !!(G.rite?.() || G.ditch?.());
  function outsideTick(dt) {
    const name = G.zone();
    if (heldBack()) { for (const m of stalkers()) if (m.hunt.where) { m.hunt.held ? 0 : (m.hunt.held = true, offH(m)); } return true; }
    if (!OUTSIDE.has(name) || !G.canAct() || R.scene || S.ui) return false;
    for (const m of Object.values(R.motives)) {
      if (!m.alive || R.dead.has(m.k) || !alive(m.k)) continue;
      const v29 = vio().V, driving = v29.van?.m === m || R.van2?.m === m, trap = R.armed?.k === m.k;
      if (driving) { // parked and waiting for him to walk into the headlights: not for ever
        if (v29.van?.phase === 'parked' && (m.parkT = (m.parkT || 0) + dt) > DIFF([60, 35, 25, 18])) { m.parkT = 0; vio().getOut(); if (m.hunt) m.hunt.vanAt = 0; } else continue; }
      if (trap) continue;
      if (!m.hunt) {
        if (!PLANNED.has(m.kind) || now() - m.born < 20 || now() < (m.cool || 0) || ['going', 'approach', 'smash', 'corner'].includes(m.v?.stage)) continue;
        if ((m.outT = (m.outT || 0) + dt) < DIFF([45, 28, 18, 12])) continue;
        const n = npcOf(m.k); if (!n) continue; m.outT = 0; keepHome(n); R.moves = R.moves.filter(mv => mv.k !== m.k);
        const here = sameZone(n), o = n.object.position, at = here ? { x: o.x, z: o.z } : comeIn(m);
        m.hunt = { state: 'stalk', where: null, t: 0, seenT: 0, cd: 1, out: true }; placeH(m, name, at.x, at.z, here ? n.object.rotation.y : 0); m.hunt.state = 'stalk'; cameIn(here); continue;
      }
      const h = m.hunt; h.held = false;
      if (h.where === name || h.vanAt || (h.state === 'follow' && h.followZone === name) || (R.trap && R.trap.zone === name && R.trap.k === m.k)) { h.awayT = 0; continue; }
      if ((h.awayT = (h.awayT || 0) + dt) < 3) continue;
      h.awayT = 0; h.where = null; h.state = 'follow'; h.followZone = name; h.followAt = now() + (m.kind === 'envy' ? envyDelay() : DIFF([16, 8, 5, 3]) + Math.random() * 10);
    }
    return false;
  }
  function cameIn(here) { if (here) return; if (G.zone() !== 'road') G.audio()?.doorCreak?.(); else G.audio()?.footstep?.('gravel', false, Math.random() < .5 ? -1 : 1); G.line(pick(G.zone() === 'road' ? ['(Somewhere behind you, gravel. Footsteps that stop when yours stop.)', '(A door, back at the house. Then somebody walking, without a torch.)', '(Somebody else is out here. Nobody says anything.)'] : ['(Behind you, the door. Somebody else has come in.)', '(A latch. Footsteps that stop when yours stop.)', '(The door again. Nobody says anything.)'])); }
  // too far behind, or caught on something: they know the ground better than he does
  function keepUp(m, n, o, d, dt) {
    const h = m.hunt; if (!h.at || Math.hypot(o.x - h.at.x, o.z - h.at.z) > .5) { h.at = { x: o.x, z: o.z }; h.still = 0; } else h.still = (h.still || 0) + dt;
    h.farT = d > 24 ? (h.farT || 0) + dt : 0;
    if (G.zone() === 'home' || inView(o.x, o.z) && d < 16 || !(h.farT > 5 || (h.still > 5 && d > 2.8 && h.cd <= 1.5))) return;
    const at = comeIn(m); o.set(at.x, 0, at.z); h.farT = h.still = 0; h.at = null; if (n._nav) n._nav.path = null; h.state = 'stalk';
  }
  function stalkersOnEnter(name) {
    for (const m of stalkers()) {
      const h = m.hunt; if (h.where && h.where !== name) offH(m);
      if (name === 'home' && PLANNED.has(m.kind)) {   // back under a roof, back to the plan
        const n = npcOf(m.k); m.hunt = null; m.outT = 0; if (m.v && m.v.stage !== 'after' && m.kind !== 'pit') m.v.stage = m.kind === 'cup' ? 'wait' : 'brew';
        if (n) { n.hunting = false; n.armPose = null; n.stareUntil = 0; G.peril.unwield(n); returnHome(n); } continue;
      }
      if (m.kind === 'envy') {
        const n = npcOf(m.k);
        if (name === 'home') { if (n) { n.hunting = false; n.borrowed = false; returnHome(n); n.object.visible = true; n.stareUntil = G.elapsed() + 25; n.forceEmo = { anger: .7, contempt: .45 }; } h.state = 'home'; h.where = null; continue; }
        if (n) { n.hunting = true; n.forceEmo = { anger: .85, contempt: .3 }; }
        const Z = zoneOf(name); if (!Z) continue;
        if (Math.random() < DIFF([.35, .55, .7, .85])) { const sp = hidingSpot(Z, playerPos()); if (sp) { placeH(m, name, sp.x, sp.z, Math.random() * 6.28); h.state = 'hide'; continue; } }
        h.state = 'follow'; h.followAt = now() + envyDelay(); h.followZone = name; continue;
      }
      if (R.trap && R.trap.zone === name && R.trap.k === m.k) continue;   // the trap places them itself
      const Z = zoneOf(name); if (!Z) continue;
      if ((m.k === 'pino' || m.k === 'walter') && name === 'road' && Math.random() < .5) { h.vanAt = now() + 10 + Math.random() * 20; continue; }
      const chance = .5 + Math.min(.3, S.rel[m.k].grievance * .04) + (B.on ? .15 : 0);
      if (Math.random() < chance) { const sp = hidingSpot(Z, playerPos()); if (sp) { placeH(m, name, sp.x, sp.z, Math.random() * 6.28); h.state = 'hide'; continue; } }
      h.state = 'follow'; h.followAt = now() + 9 + Math.random() * 18; h.followZone = name;
    }
  }
  function stepH(m, tx, tz, sp, dt) { navStep(npcOf(m.k), tx, tz, sp, dt, m.hunt.where); }
  // ---- v36: some of them do not need his back. The violent, the envious, and anyone whose errand was a
  // trap stop pretending once he has seen them: they walk at him, and the last steps are fast.
  function bold(m) { if (m.bold == null) m.bold = !!(m.trap || m.kind === 'envy' || (SOCIAL[m.k]?.violence ?? 0) >= .6 || (S.rel[m.k]?.grievance ?? 0) >= 4.5); return m.bold; }
  const WEAPON_LINE = { knife: 'the knife held low, against the leg', cleaver: 'the cleaver hanging from the fist', burin: 'the burin turned in the fingers', cord: 'the rosary wound twice round the knuckles', belt: 'the belt doubled in both hands', cloth: 'the white cloth stretched between both hands', hands: 'both hands open', cushion: 'a cushion held flat against the chest' };
  const WIELD = { knife: 'knife', cleaver: 'cleaver', cord: 'cord', belt: 'belt', cloth: 'cloth', burin: 'burin', cushion: 'cushion' };
  function arm(m, n) { const tool = TOOL[m.k]?.[0]; if (m.kind === 'wrench') G.peril.wield(n, 'wrench'); else if (m.kind === 'envy' && !WIELD[tool]) G.peril.wield(n, 'knife'); else if (WIELD[tool]) G.peril.wield(n, WIELD[tool]); return tool; }
  function frontal(m, n, d, p, dt) {
    const h = m.hunt;
    if (h.cd > 1.5 && d < 2.6) { n.walking = false; G.turn(n, p.x, p.z, dt, 3); n.lookAt = G.camera.getWorldPosition(new THREE.Vector3()); if (d < 1.4) stepH(m, n.object.position.x * 2 - p.x, n.object.position.z * 2 - p.z, .8, dt); return false; }
    if (!h.open) {
      h.open = true; h.raised = false; const tool = arm(m, n);
      n.forceEmo = { anger: 1, contempt: .3 }; n.stareUntil = G.elapsed() + 20;
      G.line(pick([`(${nm(m.k)} stops pretending. ${HeP(m.k)} comes straight at you, ${WEAPON_LINE[tool] || 'empty-handed'}.)`, `(${nm(m.k)} has seen you see ${FEM.has(m.k) ? 'her' : 'him'}. It makes no difference. ${HeP(m.k)} keeps coming.)`]));
      G.peril.shock(.55); G.audio()?.mechanicalTone?.(52, 44, 1.6, 'sawtooth', .05, 0); tense(.25);
      G.mark?.(`${nm(m.k).toUpperCase()} IS COMING FOR YOU`, 'Face to face. Get out of the way, or get something between you.', 'trap');
    }
    n.lookAt = G.camera.getWorldPosition(new THREE.Vector3());
    stepH(m, p.x, p.z, d > 2.7 ? 1.0 : 2.4, dt);
    if (d < 2.7 && !h.raised) { h.raised = true; G.audio()?.mechanicalNoise?.(.3, 1400, 1, .07, 0); if (n.wielding) G.peril.pose(n, 'knifeHold', 'knifeRaise', 1); }
    if (d < 1.25 && h.cd <= 0 && !S.ui) { h.cd = 9; h.open = false; strikeH(m); return true; }
    return false;
  }
  // ---- v36: the nosebleed. While the tissue is over his face he sees nothing, and anyone who has decided
  // and is near takes that moment, from in front as well as from behind. The tissue comes down and they
  // are already there.
  function wipeAmbush(dt) {
    if (B.wipe <= 0 || R.scene || S.ui) { if (R.ambush && R.ambush.n) R.ambush.n.walking = false; R.ambush = null; return false; }
    const p = playerPos();
    if (!R.ambush) {
      if (R.ambushTried === B.wipeStart) return false;
      R.ambushTried = B.wipeStart;
      const c = Object.values(R.motives).filter(m => m.alive && !R.dead.has(m.k) && alive(m.k) && !['cup', 'pit', 'van'].includes(m.kind) && !(m.cool > now()))
        .map(m => ({ m, n: npcOf(m.k) })).filter(x => x.n && sameZone(x.n) && x.n.object.visible)
        .map(x => ({ ...x, d: Math.hypot(x.n.object.position.x - p.x, x.n.object.position.z - p.z) })).filter(x => x.d < 7.5).sort((a, b) => a.d - b.d)[0];
      if (!c) return false;
      const wit = G.zone() === 'home' ? present().filter(x => x.key !== c.m.k && x.key !== 'primo' && !live(x.key) && dist2(x) < 4).length : 0;
      if (wit > 1 && !c.m.trap && !c.m.high) return false;
      R.ambush = { m: c.m, n: c.n, t: 0 }; keepHome(c.n); c.n.seated = false; c.n.posed = false; R.moves = R.moves.filter(mv => mv.k !== c.m.k); arm(c.m, c.n);
      G.audio()?.mechanicalNoise?.(.25, 500, 1.2, .09, (Math.random() - .5)); setTimeout(() => G.audio()?.footstep?.('wood', true, 1), 250);
    }
    const A = R.ambush, o = A.n.object.position, d = Math.hypot(o.x - p.x, o.z - p.z); A.t += dt;
    navStep(A.n, p.x, p.z, 3.1, dt); A.n.lookAt = G.camera.getWorldPosition(new THREE.Vector3());
    if (d < 1.25) {
      // the tissue comes down: he is right there, already moving
      B.wipe = 0; endWipe(); R.ambush = null;
      const n = A.n, m = A.m; G.turn(n, p.x, p.z, 1, 99); G.peril.shock(.8); G.glitch?.(.6);
      G.mark?.(`${nm(m.k).toUpperCase()} — WHILE YOU COULDN’T SEE`, 'You put the tissue to your face with them in the room.', 'trap');
      if (m.kind === 'wrench') vio().strike(m, 'wrench'); else if (m.kind === 'knife') vio().strike(m, 'knife'); else strikeH(m);
      return true;
    }
    return true;
  }
  function updateStalkers(dt) {
    if (wipeAmbush(dt)) return;
    for (const m of Object.values(R.motives)) {
      if (!m.alive || R.dead.has(m.k) || m.hunt) continue;
      if (['knife', 'wrench', 'cup', 'pit'].includes(m.kind)) continue;          // v29 plans act in person, not by stalking
      if (m.kind === 'envy' && G.zone() === 'home') {
        // v63b: at the table it does not wait for him to go out any more: after a few breaths it gets up and comes
        const n = npcOf(m.k); if (!n || !sameZone(n) || !n.object.visible || R.scene || S.ui || now() - m.born < DIFF([22, 12, 8, 5])) continue;
        keepHome(n); m.hunt = { state: 'stalk', where: null, t: 0, seenT: 0, cd: 2 }; placeH(m, 'home', n.object.position.x, n.object.position.z, n.object.rotation.y); m.hunt.state = 'stalk'; continue; }
      if (m.kind === 'envy') { if (now() - m.born < 3) continue; release(m); const n = npcOf(m.k); if (n) n.object.visible = false; m.hunt.state = 'follow'; m.hunt.followAt = now() + envyDelay(); m.hunt.followZone = G.zone(); continue; }
      // the face at the table lasts a while; the placed ones wait in their place first
      const wait = m.kind === 'stalk' ? (m.hidden ? 50 : 18) : 150;
      if (now() - m.born > wait && !(G.zone() === 'home' && near(m.k, 4))) { if (m.placed) { const n = npcOf(m.k); if (n) returnHome(n); } release(m); }
    }
    if (outsideTick(dt)) return;
    const act = G.canAct() || B.wipe > 0;
    for (const m of stalkers()) {
      const h = m.hunt; h.t += dt; h.cd = Math.max(0, h.cd - dt);
      if (h.state === 'follow' && now() >= h.followAt) { if (G.zone() !== h.followZone) h.state = 'away'; else if (act) { const at = comeIn(m); placeH(m, G.zone(), at.x, at.z, 0); h.state = 'stalk'; cameIn(false); } }
      if (h.vanAt && now() >= h.vanAt && G.zone() === 'road' && act) { h.vanAt = 0; vio().launchVan(m); }
      if (h.where !== G.zone() || !act || R.scene) { const n = npcOf(m.k); if (n?.walking && !R.moves.some(mv => mv.k === m.k)) n.walking = false; continue; }
      const n = npcOf(m.k), o = n.object.position, p = playerPos(), d = Math.hypot(o.x - p.x, o.z - p.z), seen = sees(n);
      keepUp(m, n, o, d, dt);
      // v32: they do not pile up: anyone else hunting in the same room pushes them apart
      for (const q of stalkers()) { if (q === m || q.hunt.where !== h.where) continue; const qo = npcOf(q.k)?.object.position; if (!qo) continue; const sx = o.x - qo.x, sz = o.z - qo.z, sd = Math.hypot(sx, sz); if (sd < 1.3) { const push = (1.3 - sd) * Math.min(1, dt * 4) / (sd || .01), Z = zoneOf(h.where); const nx = o.x + (sd ? sx : (Math.random() - .5)) * push, nz = o.z + (sd ? sz : (Math.random() - .5)) * push; if (!solidAt(Z, nx, nz, .25)) { o.x = nx; o.z = nz; } } }
      const others = G.zone() === 'home' ? present().filter(x => x.key !== m.k && !live(x.key) && dist2(x) < 6.5).length : 0;
      if (h.state === 'withdraw') { const away = { x: o.x + (o.x - p.x), z: o.z + (o.z - p.z) }; stepH(m, away.x, away.z, .9, dt); if (d > 9 || (!seen && d > 6) || (h.backT = (h.backT || 0) + dt) > 14) { h.backT = 0; reHideH(m); if (h.state === 'withdraw') h.state = 'stalk'; } continue; }
      if (seen && h.state === 'hide' && (bold(m) ? d < 14 : d < 7 || h.t > DIFF([14, 9, 6, 4]))) h.state = 'stalk';
      if (seen && bold(m) && (h.state === 'stalk' || h.state === 'faced') && !(others > 2 && !m.trap && m.kind !== 'envy' && !(h.facedAt && now() - h.facedAt > 8))) { if (frontal(m, n, d, p, dt)) return; continue; }
      if (seen && m.kind === 'envy' && G.difficulty() >= 2 && (h.state === 'stalk' || h.state === 'faced') && d > 1.2) { stepH(m, p.x, p.z, DIFF([0, 0, .35, .55]), dt); G.turn(n, p.x, p.z, dt, 3); if (d < 1.15 && h.cd <= 0 && !S.ui) { strikeH(m); return; } continue; }
      // v63b: looked at, a stalker no longer turns to stone for good: it keeps coming, slowly, staring, to the
      // face-off; once that has been and gone without being settled, it stops pretending (bold: see frontal)
      if (seen) { h.seenT += dt; G.turn(n, p.x, p.z, dt, 2);
        if (h.facedAt && now() - h.facedAt > 8 && !h.faced) m.bold = true;
        if (d > (m.bold ? 1.7 : 2.2)) stepH(m, p.x, p.z, .5 + Math.min(.4, h.seenT * .04), dt); else n.walking = false;
        if (h.state === 'stalk' && d < 3.2 && !h.faced && !S.ui) faceH(m, false); if (h.seenT > 14 && d > 6) { h.state = 'withdraw'; h.seenT = 0; } continue; }
      h.seenT = 0; if (d < 9) tense(dt * .012);
      if (h.state === 'hide' && (d < 9 || h.t > DIFF([14, 9, 6, 4]))) h.state = 'stalk';   // v63b: a hiding place is a few seconds, not half a minute standing in the open
      if (h.state === 'stalk' || h.state === 'faced') {
        // v63b: with the others close round him they do not do it in front of them, but they do not stop
        // either: they come to arm's length and wait there, and the moment he is alone it happens
        const crowd = others > 1 && !m.trap && m.kind !== 'envy' && !(h.facedAt && now() - h.facedAt > 8);
        if (crowd && d < 1.7) { n.walking = false; G.turn(n, p.x, p.z, dt, 3); continue; }
        // v63b: not ready to try again yet: they keep him in sight from a few steps off, never walk into him
        if (h.cd > 1.5 && d < 2.6) { n.walking = false; G.turn(n, p.x, p.z, dt, 3); if (d < 1.4) stepH(m, o.x + (o.x - p.x), o.z + (o.z - p.z), .8, dt); continue; }
        const sp = (1.05 + Math.min(.6, S.rel[m.k].grievance * .05)) * (B.wipe > 0 ? 2.2 : 1) * (now() < (h.boldUntil || 0) ? 1.5 : 1) * (m.kind === 'envy' ? (m.envySpeed || 1) * DIFF([.8, 1, 1.15, 1.3]) : 1);
        { const peers = stalkers().filter(q => q.hunt.where === h.where), idx = peers.indexOf(m), side = peers.length > 1 && d > 2.6 ? (idx % 2 ? 1 : -1) * (1 + Math.floor(idx / 2)) * 1.4 : 0, ux = (p.x - o.x) / (d || 1), uz = (p.z - o.z) / (d || 1); stepH(m, p.x - uz * side, p.z + ux * side, sp, dt); }
        if (d < 2.7) { h.cueT = (h.cueT || 0) - dt; if (h.cueT <= 0) { h.cueT = 2.2; G.audio()?.footstep?.('wood', false, Math.random() < .5 ? -1 : 1); if (Math.random() < .4) G.audio()?.mechanicalNoise(.8, 380, .7, .03, 0); } }
        if (d < 1.0 && h.cd <= 0 && !S.ui) { strikeH(m); return; }
      }
    }
    updateVan2(dt); updateTrap(dt);
  }
  function reHideH(m) { const Z = zoneOf(m.hunt.where), sp = hidingSpot(Z, playerPos(), [9, 16]); if (!sp) return; m.hunt.state = 'hide'; m.hunt.t = 0; const n = npcOf(m.k); n.walking = false; n.object.position.set(sp.x, 0, sp.z); }
  // face to face, they are ordinary; whatever they needed is still the way out
  function faceH(m, asked) {
    if (S.ui || R.scene) return; const h = m.hunt; h.faced = 1; h.facedAt = now(); h.state = 'faced';
    if (m.kind === 'envy') { vio().envyFace(m); h.state = 'stalk'; h.boldUntil = now() + 4; later(20, () => { h.faced = 0; }); return; }
    G.line(`${UP(m.k)}: ${LIES[m.k] || '…'}`);
    const opts = [], give = returnTo(m.k);
    if (give) opts.push([`Give back the ${({ photo: 'photograph', keys: 'keys', earplugs: 'earplugs' })[give]}.`, () => { S.carried.delete(give); defuse(m.k, `You gave ${nm(m.k)} back what you had taken.`); offH(m); returnHome(npcOf(m.k)); say(m.k, '(A long look.) Go and eat something.'); }]);
    const fix = { ines: '“I’m sorry, Ines. I took him from you.”', gabri: '“I’m sorry. I knew. I should have told you.”', walter: '“It wasn’t your fault, Walter. The weight went to me.”', franco: '“Why do you keep the knife so clean, Franco?”', dario: '“Dario. I see you.”', anna: '“I’m sorry about his bowl.”', marta: '“Carve me as I am, Marta. Not as they told you.”', pino: '“I know the way out. I’ll show you.”', sergio: '“You were right about Il Bianco.”', livia: '(Hum the four notes back to her.)' }[m.k];
    if (fix) opts.push([fix, () => { G.line('TOBIA: ' + fix.replace(/[“”]/g, '')); const ok = m.kind !== 'stalk' || (S.rel[m.k].grievance < 6.5 && SOCIAL[m.k].care >= .3) || ['dario', 'franco', 'walter'].includes(m.k); if (ok) { defuse(m.k, `You said the one thing ${nm(m.k)} needed to hear, face to face, in the dark.`); offH(m); returnHome(npcOf(m.k)); say(null, `${nm(m.k)} stands there a long time, then goes back to the house without a word.`); } else { say(null, `${nm(m.k)} smiles as if you had said something kind, and does not move.`); h.boldUntil = now() + 5; h.state = 'stalk'; } }]);
    if (S.carried.has('knife')) opts.push(['(Let them see the knife.)', () => { affect(m.k, { f: 1.4 }); h.cd = 30; say(null, `${nm(m.k)} sees it, and smiles, and steps back into the dark.`); later(1.5, () => reHideH(m)); }]);
    opts.push(['(Back away.)', () => { h.state = 'stalk'; h.cd = 6; }]);
    G.queueAction(() => offer(UP(m.k), '', opts, { timeout: 9, onTimeout: () => { h.state = 'stalk'; h.boldUntil = now() + 5; affect(m.k, { g: .35 }, `You stood in front of ${nm(m.k)} and said nothing.`); }, leave: () => { h.state = 'stalk'; h.cd = 4; affect(m.k, { g: .3 }, `You walked away from ${nm(m.k)} in the dark.`); note(m.k, `You walked away from ${nm(m.k)}. ${nm(m.k)} did not stop.`); } }));
    later(25, () => { h.faced = 0; });
  }
  // v29: a stalker who reaches Tobia attacks; Tobia can answer it (see violence.js)
  function strikeH(m) { const n = npcOf(m.k); if (n) arm(m, n); if (m.hunt) m.hunt.cd = Math.max(m.hunt.cd || 0, 12);   // one attempt at a time: a miss is not followed by another before they have stepped back
    if (m.kind === 'envy') { vio().strike(m, 'thrust'); return; } if (m.kind === 'wrench') { vio().strike(m, 'wrench'); return; } vio().strike(m, G.zone() !== 'home' && vio().strikeOf(m.k) === 'knife' ? 'thrust' : undefined); }
  // ---- the van, driven by a person with a reason ---------------------------------------
  function launchVan(m) {
    const Z = zoneOf('road'), p = playerPos(); G.camera.getWorldDirection(tmp2); const back = new THREE.Vector3(-tmp2.x, 0, -tmp2.z).normalize();
    // one van only: if Walter's van is parked by the lane, that is the one that comes; otherwise Pino's
    // from the yard; only if neither is there is a van brought out of the fog
    const parked = G.parkedVan?.(), yard = R.van?.visible ? R.van : null, v = parked || yard || G.buildVan(Z.group);
    const home = (parked || yard) ? { pos: v.position.clone(), rot: v.rotation.y } : null;
    if (parked || yard) { const d = Math.hypot(v.position.x - p.x, v.position.z - p.z); if (d < 14) v.position.set(p.x + back.x * 40, 0, p.z + back.z * 40); }
    else v.position.set(p.x + back.x * 46, 0, p.z + back.z * 46);
    v.traverse(o => { if (o.isSpotLight) o.intensity = 0; });
    R.van2 = { v, m, sp: 4, aim: new THREE.Vector3(p.x, 0, p.z), t: 0, passed: false, home };
    G.audio()?.mechanicalTone(55, 90, 6, 'sawtooth', .03, 0);
  }
  // a borrowed van goes back where it was parked, as if nothing had happened; a conjured one is removed
  function parkVan(V) { if (V.home) { V.v.position.copy(V.home.pos); V.v.rotation.y = V.home.rot; V.v.traverse(o => { if (o.isSpotLight) o.intensity = V.v.userData.parked ? 22 : 0; }); } else V.v.parent?.remove(V.v); }
  function updateVan2(dt) {
    const V = R.van2; if (!V) return;
    if (G.zone() !== 'road') { parkVan(V); R.van2 = null; return; }
    V.t += dt; const p = playerPos(), o = V.v.position;
    if (!V.passed) V.aim.lerp(new THREE.Vector3(p.x, 0, p.z), Math.min(1, dt * .9));
    V.sp = Math.min(19, V.sp + dt * 7);
    const dx = V.aim.x - o.x, dz = V.aim.z - o.z, d = Math.hypot(dx, dz) || 1;
    if (!V.dir) V.dir = new THREE.Vector3(dx / d, 0, dz / d);
    if (!V.passed) V.dir.lerp(new THREE.Vector3(dx / d, 0, dz / d), Math.min(1, dt * 1.6)).normalize();
    o.addScaledVector(V.dir, V.sp * dt); V.v.rotation.y = Math.atan2(V.dir.x, V.dir.z) + Math.PI;
    if (V.t > 1.2 && Math.random() < dt * 2) G.audio()?.mechanicalTone(70 + V.sp * 4, 60 + V.sp * 4, .4, 'sawtooth', .02 + Math.min(.05, 2 / Math.max(2, Math.hypot(p.x - o.x, p.z - o.z))), 0);
    if (Math.hypot(p.x - o.x, p.z - o.z) < 1.8 && !V.passed) { V.v.traverse(x => { if (x.isSpotLight) x.intensity = 90; }); R.van2 = null; kill(V.m.k, 'van'); return; }
    if (!V.passed && (V.dir.x * (p.x - o.x) + V.dir.z * (p.z - o.z)) < -1) { V.passed = true; G.line(pick(['(It goes past close enough to move your coat. No brake lights.)', '(Wind, metal, then the fog again. It did not stop.)'])); tense(.3); note(V.m.k, `${nm(V.m.k)} drove at you on the road, and missed.`); V.m.hunt && (V.m.hunt.vanAt = now() + 90 + Math.random() * 60); }
    if (V.t > 14) { parkVan(V); R.van2 = null; }
  }
  // ---- errands into rooms that are already set -------------------------------------------
  const LURE = {
    dario: ['cellar', 'Il Primo wants the record turned over. In the cellar. Now, before the others come down.'],
    walter: ['church', 'I left the tape measure on the altar step at the church. Fetch it for me? My knees.'],
    franco: ['abattoir', 'The joint for Sunday is in the cold room at the slaughterhouse. Bring it. It’s heavy, take your time.'],
    pino: ['road', 'Meet me out on the road, past the lamp. I’ll show you the track. Alone.'],
    gabri: ['ruin', 'There’s something in the empty house you have to see. Upstairs. I’ll wait for you there.'],
    ines: ['cellar', 'Fetch me the jar of honey from the cellar shelf, would you? My legs.'],
    anna: ['cellar', 'His trowel is in the cellar. Bring it up. I want it on the table tonight.'],
    marta: ['cellar', 'Go and look at the beam in the cellar. Look at it properly. Alone.'],
    sergio: ['road', 'Come out to the road. I’ve got something to show you about the report.'],
    livia: ['church', '(A napkin:) church. altar. come alone. i will sing it for you'],
    ottavio: ['cellar', '(He points down at the floor, then at you, then at the hatch.)']
  };
  const PLACE_NAME = { cellar: 'the cellar', church: 'the church', abattoir: 'the slaughterhouse', road: 'the road', ruin: 'the empty house' };
  function updateErrands(dt) {
    if (G.zone() !== 'home' || S.ui || !G.canAct() || S.gather.active || R.active || R.beckon || R.scene || G.linesBusy()) return;
    R.errandT = (R.errandT ?? 110) - dt; if (R.errandT > 0) return; R.errandT = 110 + Math.random() * 70;
    const killers = Object.values(R.motives).filter(m => m.alive && !R.dead.has(m.k));
    const friends = present().filter(p => p.key !== 'primo' && standing(p.key) > 1 && !live(p.key));
    let from, k, trap;
    if (killers.length && (Math.random() < .75 || !friends.length)) { const m = pick(killers); k = m.k; trap = true; const ally = present().find(p => p.key !== k && p.key !== 'primo' && S.between[p.key + '>tobia']); from = !m.hunt && who(k) ? k : (ally ? ally.key : (who(k) ? k : null)); if (!from) return; }
    else if (friends.length) { from = pick(friends).key; k = from; trap = false; }
    else return;
    const [zone, line] = LURE[k]; if (!zoneOf(zone) || (zone === 'abattoir' && !G.flags.has('visited-abattoir'))) return;
    const what = from === k ? line : `${nm(k)} wants you in ${PLACE_NAME[zone]}. Alone, ${['dario', 'walter', 'pino', 'franco', 'sergio', 'ottavio'].includes(k) ? 'he' : 'she'} said.`;
    G.line(`${UP(from)}: ${what}`);
    G.queueAction(() => offer(UP(from), '', [
      ['“All right.”', () => { R.trap = { zone, k, from, trap, what, until: now() + 150 }; }],
      ['“Why me?”', () => { say(from, pick(['Because you’re the one standing here.', 'Does it matter?', '(A shrug.) You were closest.'])); R.trap = { zone, k, from, trap, what, until: now() + 150 }; }],
      ['“Not now.”', () => { if (!trap) affect(from, { t: -.3 }); }]
    ], { timeout: 12 }));
  }
  // what is waiting in each room
  function trapsOnEnter(name) {
    const T = R.trap; if (!T || T.zone !== name || now() > T.until || G.rite?.()) return; R.trap = null;   // v64: not when the house itself put him there
    if (!T.trap) { R.friendNote = true; const ks = Object.values(R.motives).filter(m => m.alive).map(m => nm(m.k)); later(1.5, () => G.line(ks.length ? `(Nobody is here. On the floor by the door, a napkin in ${nm(T.from)}’s hand:) ${ks[0]} has decided. Do not be alone with ${ks[0]}.` : `(Nobody is here. ${nm(T.from)} has left a packet of tissues on the step.)`)); if (!ks.length) { B.tissues++; showPacket(3); } return; }
    const m = live(T.k); if (!m) return;
    note(T.k, `${nm(T.from)} sent you to ${PLACE_NAME[name]}: “${T.what}”`);
    R.armed = { kind: name, k: T.k, from: T.from, t: 0, what: T.what };
    if (name === 'cellar') { G.line('(Above you, the hatch drops shut. Something heavy is dragged across it.)'); G.audio()?.mechanicalNoise(.6, 180, .7, .12, 0); later(3, () => G.line('(A sweet, flat smell. The vents high in the wall have been taped over.)')); }
    else if (name === 'church') { later(2, () => { G.line('(A hiss, somewhere under the pews. A smell like a struck match that does not go out.)'); G.audio()?.mechanicalNoise(4, 3400, 2, .05, 0); }); }
    else if (name === 'abattoir') { later(2.5, () => { G.line('(Overhead, the hoist chain runs out a few links with a ratchet sound, and stops.)'); G.audio()?.mechanicalEvent?.('hoist'); }); }
    else if (name === 'road') { if (m.k === 'pino' || m.k === 'walter') { if (!m.hunt) release(m); m.hunt.vanAt = now() + 6; } else ambush(m, name); }
    else ambush(m, name);
  }
  function ambush(m, zone) { if (!m.hunt) release(m); const sp = zoneOf(zone).spawn; placeH(m, zone, sp.x + (Math.random() - .5) * 2, sp.z + 2.2, Math.PI); m.hunt.state = 'stalk'; m.hunt.boldUntil = now() + 6; }
  function updateTrap(dt) {
    const A = R.armed; if (!A) return;
    if (G.zone() !== A.kind) { if (A.kind === 'church' && A.t > 0) G.line('(Behind you, the church comes down inward. The sound arrives four seconds after the image.)'); R.armed = null; G.el('gas')?.style.setProperty('opacity', '0'); return; }
    if (!G.canAct()) return; A.t += dt; const p = playerPos();
    if (A.kind === 'cellar') {
      G.el('gas')?.style.setProperty('opacity', String(Math.min(.85, A.t / 32)));
      if (!A.vent) { const Z = zoneOf('cellar'), vent = new THREE.Mesh(new THREE.BoxGeometry(.5, .3, .05), G.mat(0x8a7a50, .8)); vent.position.set(-8.7, 2.3, -3); vent.rotation.y = Math.PI / 2; Z.group.add(vent); A.vent = { id: 'vent', type: 'social', object: vent, point: vent.position, radius: 2.6, prompt: '[ E ] TEAR THE TAPE OFF THE VENT', run: () => { G.line('(You claw the tape off. Cold air, and the sound of the yard.)'); Z.interactables.splice(Z.interactables.indexOf(A.vent), 1); vent.parent?.remove(vent); R.armed = null; G.el('gas')?.style.setProperty('opacity', '0'); note(A.k, 'You tore the tape off the cellar vent in time.'); later(4, () => G.line('(The hatch opens. Nobody is there.)')); } }; Z.interactables.push(A.vent); }
      if (A.t > 12 && !A.w1) { A.w1 = true; G.line('(Your head is heavy. Your nose is bleeding again and you did not feel it start.)'); if (!B.on) startBleed(); }
      if (A.t > 34) { R.armed = null; kill(A.k, 'gas'); }
    } else if (A.kind === 'church') { if (A.t > 13) { R.armed = null; kill(A.k, 'collapse'); } }
    else if (A.kind === 'abattoir') { const sp = zoneOf('abattoir').spawn; if (A.t > 5.5 && !A.drop) { A.drop = true; G.audio()?.mechanicalTone(300, 60, .5, 'sawtooth', .1, 0); if (Math.hypot(p.x - sp.x, p.z - sp.z) < 2.2) { R.armed = null; kill(A.k, 'hook'); } else { G.line('(The hook comes down where you were standing and swings, and swings.)'); R.armed = null; tense(.4); note(A.k, 'The hoist dropped where you had been standing.'); } } }
    else R.armed = null;
  }
  // ---- complicity: hold the lamp ------------------------------------------------------------
  function canalComplicity() {
    // instead of Sergio simply not coming back, Dario asks Tobia to come and hold the lamp
    if (!has('dario-sergio-plan') || has('retracted') || has('warned-sergio') || !alive('sergio') || !alive('dario') || has('canal-asked')) return false;
    set('canal-asked');
    say('dario', '(He stops beside you with a hurricane lamp.) Sergio wants to see the canal. Come with us. Hold the lamp. It’s dark on the bank.');
    ch([
      ['(Take the lamp and go.)', () => canalScene()],
      ['“Leave him alone, Dario.”', () => { me('Leave him alone, Dario.'); say('dario', 'You told me his name. (He goes out with Sergio anyway.)'); later(100, () => sergioCanalDies(false)); click('dario', 'You gave him Sergio’s name, and then tried to take it back in front of him. He decided you were the one who lies to him.'); }],
      ['“I’m not going.”', () => { me('I’m not going.'); later(100, () => sergioCanalDies(false)); }]
    ], { silence: () => later(100, () => sergioCanalDies(false)) });
    return true;
  }
  function canalScene() {
    // the east bank of the canal, facing the water; the only light is the lamp in Tobia's hand
    const T = { x: -24.9, z: 10 }, V = (x, y, z) => new THREE.Vector3(x, y, z);
    sendTo('sergio', 'road', T.x, T.z, -Math.PI / 2); sendTo('dario', 'road', T.x + .75, T.z + .15, -Math.PI / 2);
    const s = npcOf('sergio'), d = npcOf('dario');
    const lamp = new THREE.PointLight(0xffa850, 9, 9, 1.6); lamp.position.set(T.x + 2.4, 1.15, T.z + 1.1); lamp.castShadow = false;
    runScene([
      { do: () => { G.fade(true, .4); G.enter('road', [T.x + 3, 0, T.z + 1.6]); zoneOf('road').group.add(lamp); } }, { wait: .5 },
      { do: () => G.fade(false, 1), shot: { pos: V(T.x + 3.1, 1.5, T.z + 1.7), look: V(T.x + .3, .95, T.z), fov: 52 } },
      { say: 'SERGIO: (looking at the black water) Thirty years. I never came down here at night. Funny.' },
      { say: '(Dario sets his hand on the back of Sergio’s neck, gently, the way you steady a man on a slope.)' },
      { do: () => { if (s) s.seated = true; if (d) { d.raiseK = .3; d.lookAt = V(T.x, .7, T.z); } }, say: 'DARIO: Kneel, Sergio. You should hear it. Just this once.' },
      { say: '(The lamp is in your hand. It is the only light on the bank.)' },
      { choose: [
        ['(Hold the lamp steady.)', () => { say(null, 'You hold it steady. You see all of it. It takes much longer than you thought.'); later(.1, () => sergioCanalDies(true)); }],
        ['(Pull Dario off him.)', () => { say(null, 'You drop the lamp and drag Dario back by the collar. Sergio comes up out of the water coughing, and does not look at either of you.'); set('saved-sergio'); affect('sergio', { t: 2, g: -2 }); click('dario', 'You pulled him off Sergio on the bank, in the dark. He had been completing a man, and you stopped it. Now it has to be you.'); conflict('dario', 'sergio', 'the canal'); }],
        ['(Drop the lamp and run.)', () => { say(null, 'You run. Behind you, in the dark, the water is very loud and then very quiet.'); later(.1, () => sergioCanalDies(false)); click('dario', 'You saw what he did at the canal and ran. A witness who runs is a witness who talks.'); }]
      ], silence: () => sergioCanalDies(true) },
      { do: () => G.fade(true, .5) }, { wait: .6 },
      { do: () => { lamp.parent?.remove(lamp); if (d) { d.raiseK = 0; d.lookAt = null; returnHome(d); } if (s && !R.dead.has('sergio')) { s.seated = false; returnHome(s); } G.enter('road', [0, 0, -3.4]); G.fade(false, 1); } }
    ], { onEnd: () => { G.camera.rotation.set(0, 0, 0); G.resetLook(); } });
  }
  function sergioCanalDies(heldLamp) {
    if (!alive('sergio')) return;
    memberDies('sergio', '(Dario comes back alone, with wet shoes, and sits down and says grace over nothing.)', heldLamp ? 'Sergio drowned in the canal with Dario’s hand on the back of his neck. You held the lamp. You saw all of it. You had given Dario his name, and it was not his.' : 'Sergio went to look at the canal with Dario and did not come back. Dario believed Sergio had told you about Aurelio, because you said so.');
    if (heldLamp) { set('held-lamp'); S.truths.push('You held the lamp at the canal.'); }
    if (alive('franco')) later(50, () => motive('franco', 'cleaver', 'You said Sergio’s name because he asked you to. Then Sergio was in the canal. Franco cannot carry that, so he has put it down on you.', true));
  }
  function gabriComplicity() {
    // Ines sits with the sleeping boy and asks Tobia to hold his hand while she finishes it
    if (!has('ines-sat') || has('hand-asked') || !alive('gabri')) return; set('hand-asked');
    say('ines', '(Without looking up.) Hold his other hand. He should have someone’s hand. Nineteen years and nobody held it.');
    ch([
      ['(Hold his hand.)', () => { say(null, 'His hand is very warm, and then less warm. Ines hums. You do not let go.'); set('held-hand'); later(6, () => gabriDies()); S.truths.push('You held Gabri’s hand while Ines finished it.'); }],
      ['(Shake him awake.)', () => { say('ines', '(Her hand closes on your wrist, hard.) Don’t.'); wakeGabri('you'); click('ines', 'You woke the boy while she was making it gentle. You took the last kind thing she could do and broke it in her hands.'); }],
      ['(Leave the kitchen.)', () => { later(20, () => gabriDies()); }]
    ], { silence: () => later(10, () => gabriDies()) });
  }

  // ---- the dinner: what the requests do to the table ----------------------------------
  function requestSituation() {
    if (has('gabri-confront') && !has('gabri-confronted') && alive('gabri') && alive('ines')) return () => publicConfrontation();
    if (has('franco-asked') && !S.asked?.has('dario:aurelio') && alive('dario')) return () => ask('dario', 'aurelio');
    if (has('seat-dario-franco') && !has('seated-df') && alive('dario') && alive('franco')) return () => { set('seated-df'); say('primo', 'Dario, sit by Franco tonight. You two should talk more.'); say(null, 'Dario moves his plate next to Franco’s. Franco keeps eating.'); };
    if (has('anna-asked') && !has('anna-kept') && !has('anna-broke')) return () => { say('anna', '(She has set the full bowl at the far end of the table, and looks at you, and at it.)'); later(45, () => { if (!has('anna-kept')) { set('anna-broke'); affect('anna', { g: 1.5, t: -1.2 }, 'You promised Anna you would eat from her husband’s bowl, and in front of everyone you did not.'); } }); };
    return null;
  }
  function gatherEnded() { pinoGoes(); darioGoesDown(); sergioCanal(); if (R.feudRipe?.signed && !R.feud) { const F = R.feudRipe; R.feudRipe = null; later(25, () => stageFeud(F.a, F.b, F.why)); } }
  // ---- per frame ---------------------------------------------------------------------
  function updateRequests(dt) {
    if (!R.built) buildRequestWorld();
    for (const t of R.timers.slice()) if (now() >= t.at) { R.timers.splice(R.timers.indexOf(t), 1); t.fn(); }
    // v63: out of a chair, first: stand (the chair pushed back as the body comes up), then turn the chair out of the way, then go
    for (const mv of R.moves) if (mv.rise !== null && mv.rise !== undefined && mv.rise < 1.5 && mv.n._crowd) { const dur = mv.n.rig?.rise?.dur || 1.4; mv.rise += dt / (mv.rise < 1 ? dur : .5); pushChair(mv.n, Math.min(1, mv.rise)); if (mv.rise >= 1) chairAside(mv.n, Math.min(1, (mv.rise - 1) / .5)); mv.n.walking = false; }
    for (const mv of R.moves.slice()) { if (mv.rise !== null && mv.rise !== undefined && mv.rise < 1.5) continue; const tgt = mv.path[0]; if (!tgt) { R.moves.splice(R.moves.indexOf(mv), 1); mv.n.walking = false; mv.then?.(); continue; } if (tgt[2] === 'door' && !mv.through && doorwayOccupied()) { G.walk(mv.n, mv.n.object.position.x, mv.n.object.position.z, 0, dt); mv.n.walking = false; continue; } if (tgt[2] === 'door') mv.through = true; if (G.walk(mv.n, tgt[0], tgt[1], mv.n.walkSpeed || 1.1, dt, mv.path.length === 1)) mv.path.shift(); else keepApart(mv.n, dt); }
    for (const pr of R.promises) if (pr.state === 'open') { const r = pr.check(); if (r) { pr.state = r; note(pr.k, r === 'kept' ? `You kept your word to ${nm(pr.k)}: ${pr.text}.` : `You told ${nm(pr.k)} you would ${pr.text}, and you didn’t.`); if (r === 'broken') affect(pr.k, { g: 1.2, t: -1.2 }); if (r === 'broken' && pr.id === 'skull') gesture('skull-delay', { seenBy: ['dario'] }); } }
    if (R.pendingNews?.length && G.zone() === 'home') { R.pendingNews.forEach(l => G.line(l)); R.pendingNews = []; }
    if (has('thermos-left') && !has('thermos-given') && now() - R.thermosLeft > 100) leftThermosDrunk();
    // Pino waits at the van; the yard is where you choose
    if (has('pino-leaving') && !has('van-scene') && !has('pino-gone') && !has('pino-turned') && R.pinoWait) {
      if (G.zone() === 'road' && near('pino', 6) && G.canAct() && !S.ui) vanScene();
      else if (now() - R.pinoWait > 160) { if (!R.rotorIn) pinoStuck(false); else if (has('pino-yes')) { set('pino-turned'); const n = npcOf('pino'); if (n) returnHome(n); affect('pino', { g: 1.5 }, 'You told Pino you would come, and he sat in the van in the yard for an hour, and you didn’t.'); } else pinoLeavesAlone(); }
    }
    if (has('dario-down') && !has('cellar-came') && !has('cellar-over') && G.zone() === 'cellar' && near('dario', 4) && G.canAct() && !S.ui) cellarScene();
    if (R.van && !R.vanGone && !R.van.visible && G.flags.has('visited-home')) yardVanOn();
    dedusOnce(dt);
    graveHeadEntry(); skullSeen();
    plotTick(dt); noteTick(dt); meetTick(dt); boardTick(); dripTick(dt); privTick(dt); bowlTick(dt); feudTick(dt); aftermathTick(); errandsTick(dt); flushMarks(); coolTick(dt); attention(); huddleTick(dt); chairsTick(); warningTick(); intruderTick(dt); rushTick(dt); looseTick(dt); unsocialTick(dt);
    if (vegliaReady()) veglia();
    updateMotives(dt); updatePressure(dt); updateStalkers(dt); updateErrands(dt); vio().update(dt);
    if (has('dario-no') && S.rel.dario?.marked && !R.darioClick) { R.darioClick = true; later(60, () => click('dario', 'You bleed, and you would not watch him. He has decided Il Bianco must finish in you instead.')); }
    if (has('ines-sat') && !has('hand-asked') && G.zone() === 'home' && near('gabri', 4) && !S.ui && G.canAct()) gabriComplicity();
    // a request, when the house is quiet and nobody is already talking to you
    if (!R.active && !R.beckon && !R.scene && G.zone() === 'home' && G.canAct() && G.welcomed() && S.introDone && !S.gather.active && !S.ui && !G.linesBusy()) {
      R.cd -= dt; if (R.cd <= 0) { const id = ORDER.find(i => !R.reqs[i] && (!ERRAND[i] || i === 'skull') && REQ[i].ready()); if (id) beckon(id); else R.cd = 30; }
    }
    if (R.beckon) {
      R.beckon.t += dt; const b = R.beckon;
      if (near(b.k, 2.4) && G.canAct() && !S.ui && !G.linesBusy()) startTalk(b.id);
      else if (b.t > 110 || !alive(b.k)) { R.beckon = null; S.beckonK = null; R.reqs[b.id].state = 'ignored'; affect(b.k, { g: .5 }, `${nm(b.k)} wanted to ask you something and you never went over.`); tableReact(b.id, 'ignored'); R.cd = 60; if (b.id === 'pino') set('pino-no'); if (b.id === 'walter') set('walter-no'); if (b.id === 'franco') set('franco-asked'); }
    }
  }

  // ===================================================================================
  // v23 — CUTSCENES. A sequencer that waits for each line to be read and for each of
  // Tobia's answers before it moves on: nobody talks over anybody.
  // ===================================================================================
  function runScene(steps, { onEnd } = {}) {
    const sc = { steps, i: -1, mode: 'now', wait: 0, shot: null };
    const save = { pos: G.playerAnchor.position.clone(), rx: G.camera.rotation.x, ry: G.camera.rotation.y, fov: G.camera.fov };
    const next = () => {
      sc.i++; const st = sc.steps[sc.i];
      if (!st) { G.endScene(); G.fov(save.fov); onEnd?.(save); return; }
      if (st.shot) sc.shot = st.shot;
      if (st.say) { G.line(st.say); sc.mode = 'say'; }
      else if (st.choose) { sc.mode = 'say'; G.queueAction(() => { if (sc.skipped) return; offer('TOBIA', st.line || '', st.choose.map(([label, fn]) => [label, () => fn?.(sc)]), { timeout: 18, onTimeout: () => st.silence?.(sc) }); }); }
      else if (st.wait) { sc.mode = 'wait'; sc.until = performance.now() + st.wait * 1000; }
      else { st.do?.(sc); sc.mode = 'now'; }
    };
    // v30: Space skips the rest (the presentations included); every 'do' step still happens, nothing is said
    const skip = () => { if (sc.skipped) return; sc.skipped = true; G.clearLines?.(); closeUI(); for (let j = sc.i + 1; j < sc.steps.length; j++) sc.steps[j].do?.(sc); sc.i = sc.steps.length - 1; sc.mode = 'skip'; next(); };
    G.scene({ skippable: true, skip, update(s, dt) {
      if (sc.skipped) return;
      const sh = sc.shot; if (sh) { const pos = typeof sh.pos === 'function' ? sh.pos() : sh.pos; G.playerAnchor.position.set(pos.x, 0, pos.z); G.camera.position.set(0, pos.y, 0); const look = typeof sh.look === 'function' ? sh.look() : sh.look; if (look) G.aim(look, Math.min(1, dt * (sh.speed || 2.2))); if (sh.fov) G.fov(THREE.MathUtils.lerp(G.camera.fov, sh.fov, Math.min(1, dt * 1.5))); }
      if (sc.mode === 'now') next();
      else if (sc.mode === 'wait') { if (performance.now() >= sc.until) next(); }
      else if (sc.mode === 'say' && !G.linesBusy() && !S.ui) next();
    } });
    G.el('skip-hint')?.classList.add('visible');
    return sc;
  }
  // A shot of someone speaking: the camera in front of them, at their eye level, a little off-axis.
  const faceShot = (k, dist = 1.55, fov = 44) => {
    let fixed = null;
    const pos = () => { if (fixed) return fixed; const n = npcOf(k); if (!n) return G.playerAnchor.position.clone().setY(1.2); const o = n.object.getWorldPosition(new THREE.Vector3()), yaw = n.object.rotation.y, side = (k.length % 2 ? 1 : -1) * .35;
      // v65: the lens looks for a place from which the face can be seen, with nothing hanging in front of it
      const y = n.seated ? 1.2 : 1.55, grp = n.object.parent, B = G.home().bounds, ray = new THREE.Raycaster(); ray.layers.enable(5); ray.camera = G.camera; let best = null, cost = 99;
      const seen = (h) => { if (!h.object.isMesh || h.object.material?.opacity < .3) return false; for (let q = h.object; q; q = q.parent) if (q === n.object || !q.visible) return false; return true; };
      for (const [a, up, k] of [[side, 0, 1], [-side, 0, 1], [0, 0, 1], [side * 2, 0, 1], [-side * 2, 0, 1], [side, .35, .85], [-side, .35, .85], [0, .4, .75], [side * 3, .2, .8], [-side * 3, .2, .8]]) {
        const d = dist * k, to = new THREE.Vector3(o.x + Math.sin(yaw + a) * d, y + up, o.z + Math.cos(yaw + a) * d); if (to.x < B.minX + .4 || to.x > B.maxX - .4 || to.z < B.minZ + .4 || to.z > B.maxZ - .4) continue;
        let c = 0; const rx = Math.cos(yaw + a) * .28, rz = -Math.sin(yaw + a) * .28;
        for (const [sx, dy] of [[0, 0], [0, -.3], [-1, -.1], [1, -.1]]) {   // the face, the chest, and a little to either side of it
          const at = new THREE.Vector3(o.x + rx * sx, y + dy, o.z + rz * sx), v = at.sub(to), L = v.length(); ray.set(to, v.normalize()); ray.near = 0; ray.far = L - .12;
          const h = grp && ray.intersectObject(grp, true).find(seen); if (h && (!sx && !dy ? true : h.distance < .4)) c += !sx && !dy ? 3 : 1;
        }
        if (c < cost) { cost = c; best = to; } if (!c) break;
      }
      fixed = best || new THREE.Vector3(o.x + Math.sin(yaw + side) * dist, y, o.z + Math.cos(yaw + side) * dist); return fixed; };
    return { pos, look: headOf(k), fov, speed: 5 };
  };
  const headOf = (k) => () => { const p = k === 'primo' ? (G.firstNpc() && { npc: G.firstNpc() }) : who(k); if (!p) return null; const v = p.npc.object.getWorldPosition(new THREE.Vector3()); v.y += p.npc.seated ? 1.15 : 1.6; return v; };
  const INTRO = {
    walter: 'Walter. I measure. This house is exactly the size Il Bianco needs: thirteen. Fourteen, now.',
    franco: 'Franco. I cut meat. Thirty years, and I never heard a cow go as quiet as Aurelio went.',
    anna: 'Anna. I cook. My husband was full before any of them. I still fill his bowl, so Il Bianco has somewhere else to go.',
    marta: 'Marta. I carve their names into the beams when they are taken. There is a beam with a fresh cut. I do not remember making it.',
    dario: 'Dario. I keep the prayers. Il Bianco is not dying. It is being completed.',
    sergio: 'Sergio. I have opinions. My opinion is that Il Bianco is carbon monoxide and a priest with a good voice.',
    livia: '(Livia. She hums four notes and stops on the fifth, where there is only breath. That is Il Bianco, her eyes say.)',
    ines: 'Ines. I was a nurse. When Il Bianco comes for one of us, I sit with them. Nobody here fills alone.',
    gabri: 'Gabri. (He does not look up.) They say when it fills you, you finally feel seen.',
    pino: 'Pino. I drive. On the road you can outrun Il Bianco. In here you sit and wait for it.',
    ottavio: '(Ottavio. He cannot hear. He lays his palm on the table, as if Il Bianco might come up through the wood.)'
  };
  function introScene() {
    if (S.introDone || !G.seats() || !G.firstNpc()) return false;
    S.introDone = true; buildWorld();
    const mine = S.seats.find(x => x.mine), T = G.seats(), V = (x, y, z) => new THREE.Vector3(x, y, z);
    const seatEye = V(mine.x, 1.12, mine.z), center = V(T.top[0], 1.0, T.top[1]);
    const order = ['walter', 'franco', 'anna', 'marta', 'dario', 'sergio', 'livia', 'ines', 'gabri', 'pino', 'ottavio'].filter(k => who(k));
    const steps = [
      { shot: { pos: V(-3.9, 1.62, 5.7), look: center, fov: 60 }, say: 'IL PRIMO: Everyone. This is Tobia. The fog has closed the road; he eats with us tonight.' },
      { say: 'IL PRIMO: Sit there, Tobia. At the end. Ines set your place before you knocked.' },
      { do: () => { seatAt(mine); }, shot: { pos: seatEye, look: V(T.top[0], 1.05, T.top[1] - 2.2), fov: 62 } },
      { say: 'IL PRIMO: Say your names. Say them the way you say them here.' },
      ...order.map(k => ({ shot: faceShot(k), say: (INTRO[k].startsWith('(') ? '' : UP(k) + ': ') + INTRO[k] })),
      { shot: faceShot('primo', 1.9, 46), say: 'IL PRIMO: You hear it in all of them. Thirteen chairs, and a fourteenth place. We are here for one thing. Il Bianco.' },
      { shot: { pos: seatEye, look: headOf('primo'), fov: 60 }, choose: [['“What is Il Bianco?”', () => G.line('TOBIA: What is Il Bianco?')], ['“I only came because of the fog.”', () => { G.line('TOBIA: I only came because of the fog.'); G.line('IL PRIMO: Everyone comes because of the fog.'); }], ['(Say nothing.)', () => G.line('(You say nothing. Il Primo waits as if you had asked.)')]], silence: () => G.line('(You say nothing. Il Primo waits as if you had asked.)') },
      { shot: faceShot('dario'), say: 'DARIO: The White. The sound under every sound. Switch everything off — the fridge, the clock, your own blood — and listen. It is there.' },
      { shot: faceShot('ines', 1.7), say: 'INES: It comes in through the ears. The mouth. The nose. It fills you the way water fills a bottle. Slowly, and then all at once.' },
      { shot: faceShot('marta'), say: 'MARTA: Aurelio was the first. He listened until there was no room left in him. We found him at this table, smiling. Full.' },
      { shot: { pos: seatEye, look: headOf('marta'), fov: 58 }, choose: [['“Full… you mean he died.”', () => G.line('TOBIA: Full. You mean he died.')], ['“That’s an illness, not a god.”', (sc) => { G.line('TOBIA: That’s an illness, not a god.'); sc.steps.splice(sc.i + 1, 0, { shot: faceShot('sergio'), say: 'SERGIO: He’s not wrong, you know.' }, { shot: faceShot('dario'), say: '(Dario looks at Sergio for a long time. Then at you.)' }); affect('sergio', { t: .6 }); affect('dario', { g: .5 }, 'At your first dinner you called Il Bianco an illness, in front of Dario.'); }], ['(Say nothing.)', () => {}]] },
      { shot: faceShot('primo', 1.8, 44), say: 'IL PRIMO: I mean finished. Nothing left to want, nothing left to hear. Every chair at this table is waiting to be filled. That is what the table is for.' },
      { shot: { pos: seatEye, look: headOf('dario'), fov: 40 }, say: 'DARIO: (To you, quietly.) When it starts in someone, it has to come out somewhere. Usually the nose.' },
      { shot: { pos: seatEye, look: headOf('dario'), fov: 52 }, choose: [['“I get nosebleeds.”', () => { G.line('TOBIA: I get nosebleeds.'); S.rel.dario.marked = true; G.line('(Nobody says anything. Ines passes you the bread. Dario smiles for the first time.)'); }], ['“It won’t start in me.”', () => { G.line('TOBIA: It won’t start in me.'); G.line('DARIO: It always says that, at the beginning.'); }], ['(Say nothing.)', () => {}]] },
      { shot: { pos: seatEye, look: V(T.top[0], .85, T.top[1] + 1.4), fov: 62 }, say: 'IL PRIMO: Eat. It is still warm. Afterwards the guitar is on the table, if you want to make yourself useful.' },
      { shot: faceShot('primo', 1.8, 40), say: '(Il Primo tears the bread, and passes you the larger half.)' },
      { do: () => { R.dripAt = now() + 70; S.introAt = now(); } },
      { do: () => { G.flags.add('bianco-told'); G.journal({ id: 'il-bianco', title: 'Il Bianco', description: 'The White. They say it is the sound under every sound. It comes in through the ears, the mouth, the nose, and fills a person the way water fills a bottle, slowly and then all at once. When there is no room left, the person stops. They call it being full, or finished. Aurelio was the first: they found him at the table, smiling. The whole house is built around waiting for it. There is a pair of orange earplugs on the cloth at Il Primo’s end of the table. Nobody touches them. Dario says that when it starts in someone, it comes out through the nose.', kind: 'the house', zone: 'home' }); S.plotAt = now() + 240; } }
    ];
    runScene(steps, { onEnd: () => { G.camera.rotation.z = 0; G.resetLook(); } });
    return true;
  }
  function seatAt(seat) { S.seated = seat; seat.entry.prompt = '[ E ] STAND UP'; G.playerAnchor.position.set(seat.x - seat.face[0] * .08, 0, seat.z - seat.face[1] * .08); }

  // The Last Supper: you come in and they are arranged along one side of the table, leaning to
  // each other in threes, Il Primo at the centre. Then every head turns to you at once.
  const WHISPER = ['(whispers) …when he is full…', '(whispers) …Sunday. After the record…', '(whispers) …he bleeds already. You saw it at dinner…', '(whispers) …fourteen chairs. There were always going to be fourteen…', '(whispers) …who sits with him at the end…', '(whispers) …not in the house. Somewhere he will not be missed…'];
  function plotScene() {
    S.plotN = (S.plotN || 0) + 1; S.plotAt = now() + 420;
    const T = G.seats(), V = (x, y, z) => new THREE.Vector3(x, y, z), cz = T.top[1], cx = T.top[0];
    const primo = G.firstNpc(); const ps = present().filter(p => p.key !== 'primo').sort((a, b) => posOf(a).z - posOf(b).z);
    const all = [...ps.map(p => p.npc), ...(primo ? [primo] : [])];
    const saved = all.map(n => ({ n, pos: n.object.position.clone(), r: n.object.rotation.y, seated: n.seated, posed: n.posed, raise: n.raiseK || 0 }));
    const hunters = Object.values(R.motives).filter(m => m.alive && m.hidden && alive(m.k)).map(m => nm(m.k));
    const lines = [pick(WHISPER), pick(WHISPER), hunters.length ? `(${hunters[0]} leans to Il Primo’s ear. He does not answer. He only nods at the bread.)` : pick(WHISPER)];
    const arrange = () => {
      const half = Math.ceil(ps.length / 2), left = ps.slice(0, half), right = ps.slice(half);
      const slot = (n, z) => { n.object.position.set(cx - 1.18, 0, z); n.object.rotation.y = Math.PI / 2; n.seated = false; n.posed = false; n.walking = false; };
      left.forEach((p, i) => slot(p.npc, cz - .5 - (left.length - 1 - i) * .55));
      right.forEach((p, i) => slot(p.npc, cz + .5 + i * .55));
      if (primo) { slot(primo, cz); primo.raiseK = .22; primo.lookAt = V(cx, .8, cz); }
      // threes, leaning in to one another, one of each three with a hand raised
      const groups = []; for (let i = 0; i < left.length; i += 3) groups.push(left.slice(i, i + 3)); for (let i = 0; i < right.length; i += 3) groups.push(right.slice(i, i + 3));
      groups.forEach(g => { const mid = g[Math.floor(g.length / 2)]; g.forEach((p, i) => { p.npc.lookAt = i === Math.floor(g.length / 2) ? (g[0] !== p ? posOf(g[0]).setY(1.55) : V(cx, 1.4, cz)) : posOf(mid).setY(1.58); if (i === 0 && g.length > 1) p.npc.raiseK = .35; }); });
    };
    const restore = () => { saved.forEach(o => { o.n.object.position.copy(o.pos); o.n.object.rotation.y = o.r; o.n.seated = o.seated; o.n.posed = o.posed; o.n.raiseK = o.raise; o.n.lookAt = null; }); };
    const shot = { pos: V(cx + 3.3, 1.42, cz), look: V(cx - 1.0, 1.22, cz), fov: 64, speed: 6 };
    const steps = [
      { do: () => G.fade(true, .45) }, { wait: .6 },
      { do: () => { arrange(); G.fade(false, .9); for (let i = 0; i < 5; i++) setTimeout(() => G.audio()?.whisper?.(1.6, (Math.random() - .5) * 1.4), i * 700); }, shot },
      { wait: 1.2 }, { say: lines[0] }, { say: lines[1] }, { say: lines[2] },
      { do: () => { all.forEach(n => { n.lookAt = null; n.raiseK = 0; }); S.allLookUntil = now() + 9; G.audio()?.mechanicalNoise(.3, 240, .8, .05, 0); tense(.25); } },
      { say: '(The floor creaks under you. Every head at the table turns at the same moment.)' }, { wait: 1.6 },
      { say: 'IL PRIMO: Tobia. Sit with us. We were talking about the weather.' },
      { do: () => G.fade(true, .45) }, { wait: .6 },
      { do: () => { restore(); G.fade(false, .8); } }
    ];
    S.truths.push('One evening you walked in on them arranged along one side of the table, whispering. They said they were talking about the weather.');
    runScene(steps, { onEnd: (save) => { G.playerAnchor.position.copy(save.pos); G.camera.position.set(0, 1.63, 0); G.camera.rotation.set(save.rx, save.ry, 0); G.resetLook(); } });
  }

  // ---- per frame ---------------------------------------------------------------------
  function update(dt) {
    if (!S.built && G.home() && G.seats()) buildWorld();
    watchFlags();
    // rumours travel whether or not Tobia is in the room
    for (const r of S.rumours) if (!r.dead && !r.done && now() >= r.at && R.huddle?.r !== r) { if (!r.napkin && huddleFor(r)) continue; r.done = true; tellRumour(r); }
    S.rumours = S.rumours.filter(r => (!r.done && !r.dead) || R.huddle?.r === r);
    updateUI(dt); updateBleed(dt); updateRequests(dt);
    if (R.passThrough) { const n = R.passThrough; R.passThrough = null; n._skipGate = true; G.talk(n); }
    if (S.seated) { G.camera.position.y = 1.12; if (G.zone() !== 'home') S.seated = null; }
    // tension: hostile eyes, the room, the body
    if (G.zone() === 'home' && G.canAct()) {
      let stare = 0; for (const p of present()) { if (p.key === 'primo') continue; if (standing(p.key) <= -1 && dist2(p) < 6) stare++; }
      S.tension = clamp(S.tension + dt * (stare * .006 + (S.seated?.aurelio ? .004 : 0)) - dt * .007, 0, 1.2);
      if (S.gather.active) { const A = S.gather.active; if (!G.linesBusy() && !S.ui) A.t += dt; if (S.seated) A.sat = true; while (A.beats.length && A.beats[0].at <= A.t) A.beats.shift().fn(); }
      else if (G.welcomed() && !R.active && !R.beckon && !R.scene) { S.gather.cd -= dt; if (S.gather.cd <= 0 && !S.ui) { S.gather.cd = 210; gatherStart(); } }
      if (S.frameAt && !S.framed && now() > S.frameAt && !S.seated && !inKitchen()) frame();
      if (S.plotAt && now() > S.plotAt && beatOK(60) && (S.plotN || 0) < 3 && !S.gather.active && !R.scene && !R.active && !S.ui && !S.seated && !G.linesBusy() && present().length >= 6) plotScene();
    } else S.tension = clamp(S.tension - dt * .004, 0, 1.2);
    S.tension = clamp(S.tension + dt * Math.max(0, G.fear() - .45) * .02, 0, 1.2);
  }
  function onKey(code) {
    if (S.ui && /^Digit[1-5]$/.test(code)) { choose(Number(code.slice(-1)) - 1); return true; }
    if (code === 'KeyT') { wipe('tissue'); return true; }
    if (code === 'KeyV') { wipe('sleeve'); return true; }
    if (S.seated && (code === 'KeyE' || code === 'KeyW' || code === 'KeyS' || code === 'ArrowUp' || code === 'ArrowDown')) { stand(); return code === 'KeyE'; }
    return false;
  }

  return {
    S, update, onKey, onEnterZone, onInspect, cancelInteraction, inTalk, dread: () => dread(), doorGate, gazeFor, barkFor, dialogueGate, onDialogueChoice, primoAside, computeEnding, standing, tense,
    // v26: what the tragedy director needs to read and to touch
    meta: () => ({ gathers: S.gather.n, plots: S.plotN || 0 }),
    idle: () => !S.ui && !R.scene && !R.active && !R.beckon && !S.gather.active,
    memberGone: (k) => { if (R.dead.has(k)) return; R.dead.add(k); keys.forEach(x => { if (x !== k && !R.dead.has(x)) affect(x, { f: .3 }); }); },
    offerExt: (title, line, opts, o) => offer(title, line, opts, o), affectExt: (k, fx, cause) => affect(k, fx, cause), clickExt: (k, why) => { if (alive(k)) click(k, why); },
    get seated() { return S.seated; }, standExt: () => stand(), get busy() { return B.wipe > 0; }, tenseExt: (v) => tense(v), violence: () => vio(), get distort() { return B.distort; },
    // v41: what the rites of emptying (emptying.js) need from the house
    // v70: he has come to on the porch. Everybody who had made up their mind believes that it is done
    ext: { comeTo: () => {
      for (const k of Object.keys(R.motives)) if (R.motives[k]?.alive) defuse(k, `${nm(k)} believes it is done.`);
      if (R.intruder) { const I = R.intruder; if (I.lamp) I.lamp.parent?.remove(I.lamp); R.intruder = null; G.darkness?.(0); } G.audio()?.isolate?.(false);
      const V = vio().V; V.scene = null; if (V.poison) V.poison = null; vio().getOut?.(); R.scene = null; R.armed = null; S.ending = null; if (R.active) endTalk(R.active, 'redirected'); if (S.seated) stand();
      for (const k of keys) { const r = S.rel[k]; r.grievance = Math.min(r.grievance, 1); r.marked = false; } R.cd = Math.max(R.cd || 0, 60); R.quietUntil = now() + 150;
      const n = S.killer && alive(S.killer) && npcOf(S.killer); S.killer = null; if (n) { G.peril?.unwield?.(n); G.peril?.pose?.(n, null); n.armPose = null; n.forceEmo = null; n.hunting = false; n.posed = false; returnHome(n); }
    }, feud: (a, b, why) => stageFeud(a, b, why), hunt: (k) => { const m = R.motives[k]; if (!m || !m.alive || m.hunt) return false; release(m); return true; }, motive: (k) => R.motives[k] || null, click: (k, why) => { if (alive(k)) click(k, why); }, belong: (id) => S.belong[id], putBelong: (id, v, where) => { const B = S.belong[id]; if (B) putAt(B, v, where); }, npcOf: (k) => npcOf(k), alive: (k) => alive(k), present: () => present(), nm: (k) => nm(k), note: (k, t) => note(k, t), set: (f) => set(f), has: (f) => has(f), affect: (k, fx, cause) => affect(k, fx, cause), sendTo: (k, z, x, zz, yaw) => sendTo(k, z, x, zz, yaw), walkTo: (k, path, then) => walkTo(k, path, then), crowdStep: (n, x, z, sp, dt, crowd, opt) => crowdStep(n, x, z, sp, dt, crowd, opt), crowdReset: (n) => crowdReset(n), returnHome: (n) => returnHome(n), keepHome: (n) => keepHome(n), killed: (F) => feudDone(F, npcOf(F.a), npcOf(F.b)), tense: (v) => tense(v), truths: () => S.truths, circle: (k) => CIRCLE[k], dead: () => R.dead, busy: () => !!(S.ui || R.scene || R.active || R.kissing || S.gather.active || R.feud || R.intruder), grave: () => !!(R.kissing || R.intruder || R.scene === 'veglia' || R.scene === 'dead' || R.scene === 'strike') },
    // test hooks
    introScene, _kill: (k, kind) => kill(k, kind, { noMercy: true }), _leave: (k, then) => leaveHouse(k, then), _plot: () => plotScene(), _click: (k, w) => click(k, w || 'test'), _errand: () => { R.errandT = 0; }, _req: R, _gatherEnded: () => gatherEnded(), _beckon: (id) => beckon(id), _motive: (k, kind, why, hidden) => motive(k, kind, why, hidden), _set: set, _canAct: () => G.canAct(), _gesture: gesture, _ask: ask, _startBleed: startBleed, _gather: gatherStart, _affect: affect, _giveSkull: () => giveSkull(), _drip: () => R.drip, _unsoc: () => { R.unsocT = 0; unsocialTick(0); }, _intruderNow: () => R.intruder, _plotQ: () => R.plotQ, _note: () => R.notePending, _meet: () => R.meet, _deliver: (w, k, kind) => deliverNote(w, { k, kind: 'stalk', at: now(), noted: true }, kind), _knife: (k) => fetchKnife(k, S.belong.knife), _dripNow: () => { R.dripAt = 0; S.beatAt = -1e9; }, _feud: (a, b, why) => stageFeud(a, b, why || 'a test'), _feudState: () => R.feud, _aftermath: () => R.aftermath, _priv: () => R.priv, _hunt: (k) => { const m = R.motives[k], n = npcOf(k); if (!m || !n) return false; keepHome(n); m.hunt = { state: 'stalk', where: null, t: 0, seenT: 0, cd: 2 }; placeH(m, G.zone(), n.object.position.x, n.object.position.z, n.object.rotation.y); m.hunt.state = 'stalk'; return true; }, _bold: (k) => bold(R.motives[k]), _wipe: (k) => wipe(k), onInspect, _errand: errand, _snap: snapErrand, _spring: springTrap, _assign: assignErrands, _directAsk: () => { R.askedAt = -1e9; directAsk(); }, attention: () => attention(), _circle: CIRCLE, _veglia: () => veglia(), _vegliaWhy: () => Object.entries({ done: !S.veglia, stage: attention().stage >= 4, home: G.zone() === 'home', act: G.canAct(), welcomed: G.welcomed(), intro: S.introDone, ui: !S.ui, scene: !R.scene, active: !R.active, beckon: !R.beckon, huddle: !R.huddle, gather: !S.gather.active, lines: !G.linesBusy(), kiss: !R.kissing, people: present().filter(p => p.key !== 'primo').length >= 5, primo: !!who('primo') }).filter(([k, v]) => !v).map(([k]) => k), _vegliaVoices: () => vegliaVoices(), _huddle: (r) => huddleFor(r), _intruder: () => R.intruder, _reqGate: (n) => requestGate(n), _startTalk: (id) => startTalk(id)
  };
}
