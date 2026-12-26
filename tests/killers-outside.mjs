#!/usr/bin/env node
// =============================================================================
// Outside the farmhouse, does somebody who has decided to kill Tobia really try?
//
//   npm run test:killers                       every case, four at a time
//   npm run test:killers -- --only=franco      only the cases with this in their name
//
// Each case opens a fresh game, makes one person decide, puts Tobia in one place and leaves him
// there: he presses nothing but the key that answers a blow. It passes when they attack him, he
// lives, and they come back for a second attempt. Cases: person, place, when they decide (before
// he goes out, or while he is already out), and what he looks at (them, elsewhere, or both).
// =============================================================================
import http from 'node:http';
import { quietPointer } from './pointer.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = Object.fromEntries(process.argv.slice(2).map(a => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));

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

const CASES = `dario,road,outside,mix  sergio,road,before,watch  gabri,road,outside,still  marta,road,before,watch  anna,road,outside,mix
  franco,road,before,mix  pino,road,outside,watch  ines,road,outside,still  walter,road,before,mix
  franco,church,before,mix  pino,ruin,before,watch  gabri,cellar,before,still  ines,abattoir,before,mix  anna,church,outside,still  walter,ruin,before,watch`
  .trim().split(/\s+/).filter(c => !args.only || c.includes(args.only));
const FIRST = 120, SECOND = 260;   // game seconds, from standing there and from the first attempt
const browser = await playwright.chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

async function play(c) {
  const [k, zone, when, look] = c.split(','), ctx = await browser.newContext({ viewport: { width: 640, height: 360 } }), page = await ctx.newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.route(u => u.origin !== BASE, r => { const m = r.request().url().match(/cdn\.jsdelivr\.net\/npm\/three@[\d.]+\/(.*)$/); if (m && THREE_DIR) r.fulfill({ path: path.join(THREE_DIR, m[1].split('?')[0]), contentType: 'text/javascript' }); else if (m) r.continue(); else r.abort(); });
  await page.clock.install();
  await quietPointer(page); await page.addInitScript(() => { window.requestAnimationFrame = (cb) => setTimeout(() => cb(performance.now()), 40); window.cancelAnimationFrame = (h) => clearTimeout(h); });
  await page.goto(`${BASE}/index.html?test`, { timeout: 120000 });
  for (let i = 0; i < 240 && !(await page.evaluate(() => !!window.__epi)); i++) await page.clock.runFor(500);
  const run = (ms) => page.clock.runFor(ms);
  const free = async () => { for (let i = 0; i < 40 && await page.evaluate(() => !window.__epi.tragedyBusy().input); i++) { await page.evaluate(() => { const E = window.__epi; E.skip?.(); if (E.docOpen()) E.closeDocument(); const b = [...document.querySelectorAll('#dialogue-options button')]; (b.find(x => x.id === 'dialogue-end') || b[0])?.click(); }); await run(700); } };
  await page.evaluate(() => { const E = window.__epi; E.renderer.render = () => {}; E.startGame(); }); await run(22000);
  // the missions are over with: what is left is the house and him
  await page.evaluate(() => { const E = window.__epi, R = E.emptying().RITE;
    ['santella-road', 'primo-first-contact', 'visited-home', 'talked-ines', 'talked-ottavio', 'talked-remo', 'talked-widow', 'altar-lit', 'darkroom-cleared', 'primo-gone', 'doubt-answered', 'porch-watch', 'prints-end', 'visited-abattoir'].forEach(f => E.storyFlags.add(f));
    ['clipping', 'list', 'fork', 'beam', 'mass', 'photo', 'voicemail'].forEach(x => E.collected.add(x));
    Object.assign(R, { gameDone: 'refused', gameDoneAt: -1000, canalDone: true, canalAt: -1000, hospital: { phase: 'done' }, hospitalDone: true, plugsDone: true });
    E.society().S.introDone = true; E.enterZone('home', [0, 0, 5]); });
  await run(4000); await free();
  const decide = () => page.evaluate((k) => window.__epi.society()._click(k, 'a test'), k);
  const go = () => page.evaluate((z) => { const E = window.__epi, s = E.zones[z].spawn; E.enterZone(z, z === 'road' ? [0, 0, -3] : [s.x, s.y || 0, s.z]); }, zone);
  if (when === 'before') { await decide(); await run(16000); await go(); } else { await go(); await run(3000); await free(); await decide(); }
  await run(1500); await free();
  const tries = [], log = []; let last = '', inAct = false, t0 = 0, dead = false;
  for (let t = 0; t < (tries.length ? t0 + SECOND : FIRST) && tries.length < 2 && !dead; ) {
    const s = await page.evaluate(({ k, look, t }) => {
      const E = window.__epi, S = E.society(), R = S._req, m = R.motives[k], n = S.ext.npcOf(k), p = E.playerAnchor.position, o = n.object.position, V = S.violence().V, h = m?.hunt, RX = E.peril.reflex;
      if (h?.where && look !== 'still' && (look === 'watch' || t % 20 < 10)) E.look.yaw = Math.atan2(-(o.x - p.x), -(o.z - p.z));
      if (RX && !RX.done) { if (RX.chain) { const w = RX.chain.steps[RX.chain.i]; if (w) E.reflexKey(w[0]); } else if (RX.t >= RX.open && RX.t <= RX.close) E.reflexKey(Object.keys(RX.def.keys)[0]); }
      return { act: V.scene?.kind || (V.van && V.van.phase !== 'parked' ? 'van' : ''), rx: !!RX && !RX.done, over: E.tragedyBusy().fate || !!S.S.ending, st: `${m?.alive ? m.kind : 'given up'} ${h?.state || m?.v?.stage || '-'} ${h?.where || ''}`.trim(), d: Math.hypot(o.x - p.x, o.z - p.z).toFixed(1) };
    }, { k, look, t });
    if (s.act && !inAct) { tries.push(`${s.act} at ${Math.round(t)} s`); t0 = t; }
    inAct = !!s.act; dead = s.over && !inAct;
    if (s.st !== last) { last = s.st; log.push(`${Math.round(t)}s ${s.st} ${s.d}m`); }
    const ms = s.rx || s.act ? 120 : 500; await run(ms); t += ms / 1000;
  }
  await ctx.close();
  const gap = tries.length > 1 ? parseInt(tries[1].split(' at ')[1]) - parseInt(tries[0].split(' at ')[1]) : 0, ok = gap > 12 && !errs.length;   // and not twice in one breath
  console.log(`${ok ? '  ✓' : '  ✗'} ${c.padEnd(28)} ${tries.join(', then ') || 'NOBODY CAME'}${ok ? '' : `\n      ${log.slice(-10).join(' | ')}${errs.length ? '\n      ' + errs[0] : ''}`}`);
  return ok;
}
const queue = CASES.slice(), res = [];
await Promise.all([0, 1, 2, 3].map(async () => { while (queue.length) res.push(await play(queue.shift())); }));
console.log(`\n${res.every(Boolean) ? 'PASS' : 'FAIL'} — ${res.filter(Boolean).length} of ${res.length}`);
await browser.close(); server.close(); process.exit(res.every(Boolean) ? 0 : 1);
