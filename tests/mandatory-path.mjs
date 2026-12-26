#!/usr/bin/env node
// =============================================================================
// The mandatory path, played end to end by a bot, with the house alive.
//
//   npm run test:path                 the whole chain, from the porch to an ending
//   npm run test:path -- --until=ditch     stop once the ditch is done
//   npm run test:path -- --busy       keep the house permanently busy while the
//                                      two from the house should come to the ditch
//   npm run test:path -- --idle       first sit in the house for 25 minutes of game time
//   npm run test:path -- --watch      say every 20 seconds what it is waiting for
//   npm run test:path -- --headed     watch it in a window
//
//   npm run test:path -- --profile=300  from 300 s of game time on, also say where the time goes
//
// What it does: serves the repository on a local static server, opens the game
// in Chromium (Playwright) with ?test, and walks the one road to the record
// (STORY.md): the newspaper, the santella, the porch, the three objects of the house, the knife and the tape, the
// night Il Primo goes out for a smoke and "where is he?", the porch, the
// church and its candles, the Widow and the Discman, the dark room, the ditch,
// the hospital drive, Il Primo's ledger, the earplugs, and the platter.
//
// Nothing in the game is switched off. The house's social life, the tragedies
// and the timers all run as in play; the bot only stands where a player would
// stand and presses E (it calls the same inspectTarget the E key calls), closes
// papers, answers dialogue and table questions with the first answer (it names
// somebody when asked where Il Primo is), keys the escapes a blow asks for, and waits.
// Each step has a time limit in game seconds; a step that never comes is
// reported with the objective text and the story flags at that moment, and a
// screenshot is saved in tests/output/.
//
// Speed: the page clock is driven by Playwright (page.clock), the WebGL draw is
// skipped (the update loop still runs every frame) and frames are 40 ms, so the
// whole chain takes about four minutes of real time instead of most of an hour.
//
// Offline: Three.js 0.160.0 is served from node_modules/three when it is
// installed (npm install), otherwise it is fetched from jsDelivr as the game
// does. Every other outside request (fonts, archival photos) is dropped.
// =============================================================================
import http from 'node:http';
import { quietPointer } from './pointer.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'tests', 'output');
const args = Object.fromEntries(process.argv.slice(2).map(a => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
const UNTIL = args.until || 'ending';        // ditch | hospital | ending
const BUSY = !!args.busy;

// ---- Playwright: the project's own copy, or one installed globally -------------------------------
const require = createRequire(import.meta.url);
let playwright;
for (const where of [ROOT, process.env.PLAYWRIGHT_PATH, '/opt/node-tools/node_modules/playwright'].filter(Boolean)) {
  try { playwright = require(require.resolve('playwright', { paths: [where] })); break; } catch (e) { /* next */ }
}
if (!playwright) { console.error('Playwright not found. Run: npm install && npx playwright install chromium'); process.exit(2); }
const THREE_DIR = (() => { try { return path.resolve(path.dirname(require.resolve('three', { paths: [ROOT] })), '..'); } catch (e) { return null; } })();

// ---- a static server for the repository --------------------------------------------------------
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.aiff': 'audio/aiff', '.json': 'application/json', '.md': 'text/plain' };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.join(ROOT, rel.endsWith('/') ? rel + 'index.html' : rel);
  if (!file.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
  fs.readFile(file, (err, body) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream' }); res.end(body);
  });
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;

// ---- the browser -------------------------------------------------------------------------------
const browser = await playwright.chromium.launch({
  headless: !args.headed,
  args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
  ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {})
});
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
const pageErrors = [];
page.on('pageerror', e => pageErrors.push(e.message));
page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR_/.test(m.text())) pageErrors.push(m.text()); });
await page.route(u => u.origin !== BASE && !/cdn\.jsdelivr\.net\/npm\/three@/.test(u.href), r => r.abort());
await page.route(/cdn\.jsdelivr\.net\/npm\/three@0\.160\.0\//, r => {
  if (!THREE_DIR) return r.continue();
  const sub = new URL(r.request().url()).pathname.replace(/^\/npm\/three@0\.160\.0\//, '');
  r.fulfill({ path: path.join(THREE_DIR, sub), contentType: 'text/javascript' });
});
await page.clock.install();
await quietPointer(page); await page.addInitScript(() => {
  // 40 ms frames: the game caps a frame at 40 ms, so this is the most game time a frame can carry
  window.requestAnimationFrame = (cb) => setTimeout(() => cb(performance.now()), 40);
  window.cancelAnimationFrame = (h) => clearTimeout(h);
});
await page.goto(`${BASE}/index.html?test`);
for (let i = 0; i < 240 && !(await page.evaluate(() => !!window.__epi)); i++) await page.clock.runFor(500);
if (!(await page.evaluate(() => !!window.__epi))) { console.error('The game did not load.', pageErrors.join('\n')); await finish(2); }

// ---- the bot, inside the page ------------------------------------------------------------------
await page.evaluate((busy) => {
  const E = window.__epi, $ = (id) => document.getElementById(id);
  const draw = E.renderer.render;
  E.renderer.render = () => {};   // the update loop runs; only the draw is skipped
  // and the page is not composited for nobody: no canvas, no moving interface (four times faster)
  const still = document.createElement('style'); still.textContent = '#world{display:none!important}*,*::before,*::after{animation:none!important;transition:none!important}'; document.head.appendChild(still);
  window.__draw = (on) => { E.renderer.render = on ? draw : () => {}; still.disabled = !!on; };
  const zoneName = () => Object.entries(E.zones).find(([, z]) => z.group.visible)?.[0];
  const B = window.__bot = {
    answers: [], zone: zoneName,
    find: (zn, id) => E.zones[zn]?.interactables.find(i => i.id === id),
    // through a door of the house: the same spawn a door into that place uses
    go(zn) {
      if (zoneName() === zn) return;
      for (const z of Object.values(E.zones)) for (const i of z.interactables) if (i.type === 'door' && i.destination === zn) { E.enterZone(zn, i.spawn); return; }
    },
    // stand within reach of a thing and press E on it
    use(zn, id) {
      B.go(zn); const it = B.find(zn, id); if (!it) return `not in ${zn}: ${id}`;
      const pt = it.type === 'npc' ? it.object.position : (it.point || it.object.position), a = E.playerAnchor.position;
      const d = Math.min(1.2, (it.radius || 3) * .6), dx = a.x - pt.x, dz = a.z - pt.z, L = Math.hypot(dx, dz) || 1;
      a.set(pt.x + dx / L * d, 0, pt.z + dz / L * d);
      E.inspectTarget(it); return 'ok';
    },
    atTable() { const T = E.storyRef.tableSeats; E.playerAnchor.position.set(T.top[0] + 1.2, 0, T.top[1] + 2.4); },
    state() {
      const R = E.emptying().RITE;
      return { zone: zoneName(), objective: $('objective-text').textContent, flags: [...E.storyFlags], clues: [...E.collected],
        input: E.tragedyBusy().input, ditch: R.ditch?.phase || null, hospital: R.hospital?.phase || null,
        ended: $('death-screen').classList.contains('active') ? 'death: ' + $('death-title').textContent : $('ending-screen').classList.contains('active') ? 'ending' : null };
    },
    // whatever is open on the screen: papers are closed, questions get the first answer
    popups() {
      const did = [];
      if (E.docOpen()) { E.closeDocument(); did.push('closed a paper'); }
      const opts = [...$('dialogue-options').querySelectorAll('button')];
      if ($('subtitle-wrap').classList.contains('visible') && opts.length) {
        const pick = opts.find(b => b.id === 'dialogue-end') || opts[0];
        did.push(`${$('speaker').textContent}: ${pick.textContent.replace(/^\[.*?\]/, '')}`); pick.click();
      }
      const so = [...$('social').querySelectorAll('button')];
      if ($('social').classList.contains('visible') && so.length) {
        const title = $('social').querySelector('.social-title')?.textContent || '';
        const b = (B.prefer && so.find(x => B.prefer.test(x.textContent.replace(/^\d\s*/, '')))) || so[0];
        B.answers.push([title, b.textContent]); did.push(`${title}: ${b.textContent.replace(/^\d/, '')}`); b.click();
      }
      // a blow coming: the bot reads the prompt like a player would, and then keys the escape it asks for
      const RX = E.peril.reflex;
      if (RX && !RX.done) {
        if (RX.chain) { const w = RX.chain.steps[RX.chain.i]; if (w) { E.reflexKey(w[0]); did.push('escape: ' + w[0]); } }
        else if (RX.t >= RX.open && RX.t <= RX.close) { const k = Object.keys(RX.def.keys)[0]; E.reflexKey(k); did.push('reflex: ' + k); }
      }
      // v62: held under at the ditch: fight (A, D), and when the hand finds the stake, use it
      const Dr = E.emptying().RITE.drown;
      if (Dr?.ph === 'under') { const m = E.emptying(); if (Dr.found) { m._drownKey('KeyE'); did.push('the stake'); } else { m._drownKey(Dr.last === 'L' ? 'KeyD' : 'KeyA'); } }
      // the intruder in the dark room: into the wardrobe, doors shut, torch off; out when he has gone
      const obj = $('objective-text').textContent;
      if (/^HIDE: THE WARDROBE/.test(obj) && zoneName() === 'darkroom') {
        if (!E.WARD.inside) { E.wardrobeIn(); did.push('into the wardrobe'); }
        else if (!E.wardHidden()) { if (E.torch) { E.toggleFlashlight(); did.push('torch off'); } else { E.wardrobeKey(); did.push('wardrobe shut'); } }
      } else if (E.WARD.inside && !/KEEP STILL/.test(obj)) { E.wardrobeKey(); did.push('out of the wardrobe'); }
      return did;
    }
  };
  // --busy: the rest of the house never stops (a session at the table, a gathering, somebody's plot),
  // as in real play; v57 waited for it to stop before the two came down to the ditch
  if (busy) { const X = E.society().ext, was = X.busy; X.busy = () => { const R = E.emptying().RITE; return (!!R.ditch && !R.canalDone) || (R.canalDone && !R.hospital) || (R.hospitalDone && !R.plugs && !R.plugsDone) || was(); }; }
  E.startGame();
}, BUSY);

// ---- the driver --------------------------------------------------------------------------------
const T0 = Date.now(); let gameT = 0;
const stamp = () => `${String(Math.round(gameT)).padStart(5)} s game · ${String(Math.round((Date.now() - T0) / 1000)).padStart(4)} s real`;
const state = () => page.evaluate(() => window.__bot.state());
class Stuck extends Error {}

// let the game run, answering what opens, until the goal holds or the time (game seconds) runs out
let beat = Date.now();
async function until(label, goal, { max = 180, chunk = 500, endOk = false, quiet = false } = {}) {
  for (let s = 0, step = chunk; ; s += step / 1000) {
    if (await page.evaluate(goal)) { if (!quiet) console.log(`  ✓ ${label.padEnd(44)} ${stamp()}`); return; }
    const st = await state();
    if (st.ended && !endOk) throw new Stuck(`${label}: the game ended (${st.ended})`);
    if (s >= max) throw new Stuck(`${label}: not reached in ${max} s of game time`);
    for (const d of await page.evaluate(() => window.__bot.popups())) console.log(`      · ${d.slice(0, 90)}`);
    // while a blow is coming the bot looks four times a second, like a person: an escape step is open for .8 s
    step = (await page.evaluate(() => !!window.__epi.peril.reflex && !window.__epi.peril.reflex.done)) ? Math.min(250, chunk) : chunk;
    await page.clock.runFor(step); gameT += step / 1000;
    if (args.profile && Date.now() - beat > 20000 && gameT > +args.profile) { const c = await page.context().newCDPSession(page); await c.send('Profiler.enable'); await c.send('Profiler.start'); await page.clock.runFor(400); gameT += .4; const { profile } = await c.send('Profiler.stop'); await c.detach(); const dt = profile.timeDeltas, by = {}, nd = new Map(profile.nodes.map(n => [n.id, n])); profile.samples.forEach((id, i) => { const f = nd.get(id).callFrame, k = f.functionName + ' ' + f.url.split('/').pop() + ':' + (f.lineNumber + 1); by[k] = (by[k] || 0) + dt[i] / 1000; }); Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 14).forEach(([k, v]) => console.log('        ' + v.toFixed(0).padStart(6) + ' ms  ' + k)); }
    if (args.watch && Date.now() - beat > 20000) { beat = Date.now(); console.log(`      … ${label}: ${stamp()} · ${JSON.stringify(await page.evaluate(() => { const E = window.__epi, q = (f) => { try { const v = f(); return typeof v === 'object' && v ? v.id ?? v.phase ?? v.type ?? '{}' : v; } catch (e) { return '?'; } }; return { zone: q(() => window.__bot.zone()), death: q(() => E.deaths().on), night: q(() => E.primoNight()), armed: q(() => E.tragedy.armed), act: q(() => E.tragedyBusy().input), busy: q(() => JSON.stringify(E.tragedyBusy())) }; }))}`); }
  }
}

const canAct = () => window.__epi.tragedyBusy().input && !window.__epi.WARD.inside;
// press E on one thing, as often as it takes, until its goal holds
async function task(label, zone, id, goal, { max = 120, tries = 6 } = {}) {
  for (let k = 0; ; k++) {
    if (await page.evaluate(goal)) { console.log(`  ✓ ${label.padEnd(44)} ${stamp()}`); return; }
    if (k >= tries) throw new Stuck(`${label}: still not done after pressing E ${tries} times on ${zone}/${id}`);
    await until(`(free to act for: ${label})`, canAct, { max: 400, chunk: 1000, quiet: true });
    const r = await page.evaluate(([z, i]) => window.__bot.use(z, i), [zone, id]);
    if (r !== 'ok') throw new Stuck(`${label}: ${r}`);
    try { await until(label, goal, { max: max / tries, quiet: true }); } catch (e) { if (/ended/.test(e.message)) throw e; }
  }
}
const flag = (f) => new Function(`return window.__epi.storyFlags.has(${JSON.stringify(f)})`);
// the bot is put next to what it uses, so it would never notice being stuck: after each clue it has to walk
async function find(label, zone, id) {
  await task(label, zone, id, clue(id));
  await until(`(free to walk after: ${label})`, canAct, { max: 60, quiet: true });
  const at = () => page.evaluate(() => { const p = window.__epi.playerAnchor.position; return [p.x, p.z]; });
  const a = await at(); let far = 0;
  for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) {
    await page.keyboard.down(k); await page.clock.runFor(400); await page.keyboard.up(k); const b = await at(); far = Math.max(far, Math.hypot(b[0] - a[0], b[1] - a[1])); if (far > .3) break;
  }
  if (far < .1 && await page.evaluate(canAct)) throw new Stuck(`${label}: Tobia cannot walk away from it (moved ${far.toFixed(2)} m)`);
}
const clue = (c) => new Function(`return window.__epi.collected.has(${JSON.stringify(c)})`);
const rite = (expr) => new Function(`const R = window.__epi.emptying().RITE; return !!(${expr});`);
const inZone = (z) => new Function(`return window.__bot.zone() === ${JSON.stringify(z)}`);
// through a door, and then a moment to look round, as a person does: what the house has ready for him happens on arrival
async function door(from, to) {
  await task(`walk: ${from} → ${to}`, from, 'door_' + to, inZone(to));
  await page.evaluate(() => { window.__bot.calm = 0; });
  await until(`(looking round: ${to})`, () => { const q = window.__epi.tragedyBusy(), B = window.__bot, on = q.input && !q.lines && !q.scene; B.calm = on ? (B.calm || 0) + 1 : 0; return B.calm > 5; }, { max: 40, quiet: true }).catch(e => { if (/ended/.test(e.message)) throw e; });
}
const atTable = () => page.evaluate(() => window.__bot.atTable());
const section = (t) => console.log(`\n${t}`);

async function run() {
  section('ACT I — THE PORCH AND THE TABLE');
  await until('the title is gone, Tobia can move', canAct, { max: 60 });
  await find('clue: the 1977 newspaper', 'road', 'clipping');
  await task('the santella on the road: her lamp', 'road', 'santella-road', flag('santella-road'));
  await task('Il Primo on the porch', 'road', 'npc_the_first', flag('primo-first-contact'));
  await task('into the farmhouse', 'road', 'door_home', flag('visited-home'));
  await task('talk to Ines', 'home', 'npc_ines', flag('talked-ines'));
  await find('clue: the seating list', 'home', 'list');
  await task('talk to Ottavio', 'home', 'npc_ottavio', flag('talked-ottavio'));
  await find('clue: the tuning fork', 'home', 'fork');
  await find('clue: the carved beam', 'home', 'beam');

  // --idle: twenty-five minutes of doing nothing in the house. The deaths he is owed must still be there afterwards
  if (args.idle) { const t0 = gameT; await until('twenty-five minutes of sitting about', new Function(`return (window.__idle = (window.__idle || 0) + 1) > ${25 * 60}`), { max: 1600, chunk: 1000 }); console.log('      · meanwhile: ' + await page.evaluate(() => window.__epi.tragedy.log.map(a => a.slice(0, 2).join(' ')).join(', '))); }

  section('THE KNIFE AND THE TAPE');
  await atTable();
  await until('Dario sets the recorder on the table', rite('R.game || R.gameDone'), { max: 300, chunk: 1000 });
  await until('the knife is laid in front of Tobia', rite('R.game?.phase === "offer" || R.gameDone'), { max: 300, chunk: 1000 });
  await until('he does not take it; the knife goes back', rite('R.gameDone'), { max: 120, chunk: 1000 });

  section('THE NIGHT HE WENT OUT FOR A SMOKE');
  await page.evaluate(() => { window.__bot.prefer = /^“Ask /; });   // name somebody: the house turns on them, not on the bot
  await until('Il Primo goes out for a smoke', flag('primo-gone'), { max: 400, chunk: 1000 });
  // somebody else is spoken to while it is being asked, which empties the queue of lines: it must be asked again
  await until('"where is he?" is asked', () => window.__epi.vanishing().V.phase !== 'before', { max: 150 });
  await page.evaluate(() => { if (!window.__epi.storyFlags.has('doubt-answered')) window.__epi.clearLines(); });
  await until('"where is he?" is answered', flag('doubt-answered'), { max: 150, chunk: 1000 });

  section('ACT II — THE ROAD, THE CHURCH, THE WIDOW');
  await door('home', 'road');
  await task('his watch on the porch table', 'road', 'primo-watch', flag('porch-watch'));
  await task('where the wet footprints stop', 'road', 'primo-prints-end', flag('prints-end'));
  await door('road', 'church');
  await task('talk to Don Remo', 'church', 'npc_don_remo', flag('talked-remo'));
  await find('clue: the mass register', 'church', 'mass');
  for (const c of ['candle_-1.2_-14.4', 'candle_0_-14.4', 'candle_1.2_-14.4'])
    await task(`light ${c.replace('candle_', 'the candle at ')}`, 'church', c, new Function(`return !!window.__bot.find('church', ${JSON.stringify(c)})?.candle?.lit`));
  await until('the altar is lit', flag('altar-lit'), { max: 10 });
  await door('church', 'road');
  await door('road', 'ruin');
  await task('talk to the widow', 'ruin', 'npc_the_widow', flag('talked-widow'));
  await find('clue: the burned photograph', 'ruin', 'photo');
  await find('clue: the Discman', 'ruin', 'voicemail');
  await door('ruin', 'road');
  await until('seven clues: the hatch opens', () => window.__epi.collected.size >= 7, { max: 5 });

  section('THE ARCHIVE (THE DARK ROOM)');
  await door('road', 'home');
  await door('home', 'cellar');
  await door('cellar', 'darkroom');
  for (const r of ['dark-heater', 'dark-earplugs', 'dark-book', 'dark-reel', 'dark-report', 'dark-script'])
    await task(`record: ${r.replace('dark-', 'the ')}`, 'darkroom', r, flag(r), { max: 300 });
  if (!/^6 \/ 6/.test(await page.evaluate(() => document.getElementById('evidence-count').textContent))) throw new Stuck('the dark room does not count its records');
  await until('the dark room is searched', flag('darkroom-cleared'), { max: 300, chunk: 1000 });
  await task('walk: darkroom → cellar', 'darkroom', 'door_cellar', inZone('cellar'), { max: 400 });
  await door('cellar', 'home');
  await door('home', 'road');

  section('KILLED, AND BACK');
  await opensHisEyes('a hand in the house', () => { const S = window.__epi.society(), k = ['walter', 'dario', 'franco', 'livia'].find(k => S.ext.alive(k)); S._kill(k, 'hands'); });
  await opensHisEyes('an accident', () => window.__epi.triggerDeath('THE TEST', 'He stopped.'));

  section('THE DITCH');
  await task('look into the water by the white stake', 'road', 'canal-rope', rite('R.ropeFound'));
  await until('the paper on the rope is read', rite('R.ditch'), { max: 120 });
  await until('two from the house come down', rite('R.ditch && R.ditch.phase !== "wait"'), { max: 120 });
  await until('the question at the bank', rite('R.ditch && R.ditch.phase !== "come" && R.ditch.phase !== "wait" || R.canalDone'), { max: 150 });
  await until('the ditch is done', rite('R.canalDone'), { max: 150 });
  if (UNTIL === 'ditch') return;

  section('THE HOSPITAL (THE CAR)');
  await task('walk: road → home', 'road', 'door_home', inZone('home'));
  // v68: Walter starts to say something, and the question is lost behind another one. He must answer again
  if (await page.evaluate(() => window.__epi.society().ext.alive('walter') && !window.__epi.society()._req.active && !window.__epi.society()._req.reqs.walter)) {
    await page.evaluate(() => { const S = window.__epi.society(); S._req.reqs.walter = { state: 'beckon' }; S._startTalk('walter'); window.__epi.clearLines(); });
    await until('a lost conversation lets go', () => !window.__epi.society()._req.active, { max: 40 });
  }
  // and an attack that another scene was cut into (at the ditch) must not hold the house for good
  await page.evaluate(() => { const S = window.__epi.society(); if (!S._req.scene) { S._req.scene = 'strike'; S.violence().V.scene = { k: 'walter', kind: 'grip' }; } });
  await until('an attack cut short lets go', () => !window.__epi.society()._req.scene, { max: 60 });
  await atTable();
  await until('somebody goes down at the table', rite('R.hospital'), { max: 300, chunk: 1000 });
  await until('carried out to the car; the drive begins', rite('R.hospital?.phase === "drive"'), { max: 200, chunk: 1000 });
  await until('the drive ends', rite('R.hospitalDone'), { max: 240, chunk: 1000 });
  await door('road', 'home');
  await atTable();
  await until('the table is told', rite('R.hospital?.phase === "reported"'), { max: 120, chunk: 1000 });
  if (UNTIL === 'hospital') return;

  section('ACT III — THE LEDGER, THE HOOKS, THE PLATTER');
  await door('home', 'road');
  await door('road', 'abattoir');
  await find('clue: Il Primo’s ledger (tonight)', 'abattoir', 'butcher-ledger');
  await door('abattoir', 'road');
  // v70: the church windows are lit, and nobody said anything about a service
  await until('from the road, the church windows are lit', flag('service-lit'), { max: 20 });
  // whoever hurries straight home: the table waits for the service
  await task('walk: road → home (in a hurry)', 'road', 'door_home', inZone('home')); await atTable();
  { await until('seventy seconds at the table', new Function('return (window.__hurry = (window.__hurry || 0) + 1) > 140'), { max: 90 }); }
  if (await page.evaluate(rite('R.plugs || R.plugsDone'))) throw new Stuck('the earplugs began before the service');
  await door('home', 'road');
  await door('road', 'church');
  await until('the service, whoever is left to hold it', flag('service-seen'), { max: 90 });
  await until('and he can leave', canAct, { max: 120, chunk: 1000 });
  await door('church', 'road');
  await until('the church comes down behind him', flag('church-collapsed'), { max: 60 });
  await until('three of the others’ deaths have been seen', () => window.__epi.tragedy.witnessed >= 3, { max: 90 }).catch(() => {});
  const T = await page.evaluate(() => { const t = window.__epi.tragedy; return { witnessed: t.witnessed, log: t.log }; });
  console.log('      · the deaths: ' + T.log.map(([m, id, z]) => `${id} (${m}, ${z})`).join(', '));
  if (T.witnessed < 3) throw new Stuck(`only ${T.witnessed} of the others’ deaths were seen; a playthrough must show three at least`);
  await door('road', 'home');
  await atTable();
  await page.evaluate(() => { window.__bot.prefer = /^“Ask |leave them out/i; });
  await until('the earplugs: the fall, and the cellar', rite('R.plugsDone'), { max: 500, chunk: 1000 });
  await until('nothing left in the house', () => window.__epi.emptying().pending().length === 0, { max: 60 });
  if (!(await page.evaluate(inZone('cellar')))) await door('home', 'cellar');
  await task('listen to the White', 'cellar', 'listen', flag('listened-to-white'));
  await until('an ending', () => !!window.__bot.state().ended, { max: 400, chunk: 1000, endOk: true });
  const st = await state(); if (st.ended !== 'ending') throw new Stuck(`expected an ending, got ${st.ended}`);
}

// v70: killed, and then not: the button under a death puts him back on the porch with nothing undone
async function opensHisEyes(label, how) {
  const before = await page.evaluate(() => ({ clues: window.__epi.collected.size, flags: window.__epi.storyFlags.size }));
  await page.evaluate(how); await until(`${label}: he is dead`, () => !!window.__bot.state().ended, { max: 90, endOk: true });
  await page.clock.runFor(3000); gameT += 3;
  const id = await page.evaluate(() => { const b = ['cometo-death', 'cometo-ending'].map(i => document.getElementById(i)).find(b => b.style.display !== 'none' && b.closest('.active')); return b?.id; });
  if (!id) throw new Stuck(`${label}: no way back is offered`);
  // with the mouse, on an ordinary screen: a button that cannot be reached is not a button
  await page.setViewportSize({ width: 1280, height: 720 }); const box = await page.evaluate((id) => { const b = document.getElementById(id), r = b.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { x: r.x + r.width / 2, y: r.y + r.height / 2, on: b === e || b.contains(e), h: innerHeight }; }, id);
  if (!box.on || box.y > box.h - 10) throw new Stuck(`${label}: the button is off the screen or covered (${JSON.stringify(box)})`);
  await page.mouse.click(box.x, box.y); await page.setViewportSize({ width: 640, height: 360 });
  await until(`${label}: he opens his eyes on the porch`, () => !window.__bot.state().ended && window.__bot.zone() === 'road' && window.__epi.tragedyBusy().input, { max: 60, endOk: true });
  const now = await page.evaluate(() => { const E = window.__epi, S = E.society(); return { clues: E.collected.size, flags: E.storyFlags.size, hunted: !!S.S.ending || !!E.peril.reflex, V: S._req.scene || null }; });
  if (now.clues < before.clues || now.flags < before.flags) throw new Stuck(`${label}: something was undone (${JSON.stringify([before, now])})`);
  if (now.hunted) throw new Stuck(`${label}: he is still being killed`);
  const a = await page.evaluate(() => { const p = window.__epi.playerAnchor.position; return [p.x, p.z]; }); await page.keyboard.down('KeyS'); await page.clock.runFor(1200); await page.keyboard.up('KeyS');
  const b = await page.evaluate(() => { const p = window.__epi.playerAnchor.position; return [p.x, p.z]; }); if (Math.hypot(a[0] - b[0], a[1] - b[1]) < .3) throw new Stuck(`${label}: he cannot walk away`);
}

async function finish(code) { await browser.close().catch(() => {}); server.close(); process.exit(code); }

console.log(`EPISTASSI — the mandatory path${BUSY ? ' (house kept busy)' : ''}, until: ${UNTIL}${THREE_DIR ? '' : ' (Three.js from jsDelivr)'}`);
try {
  await run();
  const errs = [...new Set(pageErrors)];
  if (errs.length) console.log(`\n${errs.length} script error(s) in the page while playing:\n  ` + errs.slice(0, 10).join('\n  '));
  console.log(`\nPASS — ${stamp()}`);
  await finish(errs.length ? 1 : 0);
} catch (e) {
  const st = await state().catch(() => null);
  console.log(`\nFAIL — ${e.message}`); console.log('  deaths:    ' + await page.evaluate(() => JSON.stringify(window.__epi.tragedy.log)).catch(() => '?'));
  if (st) console.log(`  where:     ${st.zone}\n  objective: ${st.objective}\n  ditch: ${st.ditch} · hospital: ${st.hospital} · free to act: ${st.input}\n  flags:     ${st.flags.join(' ')}`);
  console.log('  the house: ' + await page.evaluate(() => { const S = window.__epi.society(), R = S._req, E = window.__epi.emptying().RITE; return JSON.stringify({ busy: S.ext.busy(), grave: S.ext.grave?.(), active: R.active, scene: R.scene, priv: R.priv?.phase, kissing: R.kissing, intruder: R.intruder?.phase, feud: R.feud?.phase, gather: !!S.S.gather.active, ui: S.S.ui?.title, plugs: E.plugs?.phase, canalSeen: E.canalSeen, canalTold: E.canalTold, people: S.ext.present().map(q => q.key) }); }).catch(e => e.message));
  if (pageErrors.length) console.log('  page errors:\n    ' + [...new Set(pageErrors)].slice(0, 10).join('\n    '));
  fs.mkdirSync(OUT, { recursive: true });
  await page.evaluate(() => window.__draw(true)).catch(() => {}); await page.clock.runFor(200).catch(() => {});
  await page.screenshot({ path: path.join(OUT, 'fail.png') }).catch(() => {});
  if (st) fs.writeFileSync(path.join(OUT, 'fail.json'), JSON.stringify(st, null, 2));
  if (!(e instanceof Stuck)) console.log(e.stack);
  await finish(1);
}
