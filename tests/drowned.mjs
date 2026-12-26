#!/usr/bin/env node
// =============================================================================
// Killed at the ditch, and awake on the porch: does he get his arms and legs back?
//
//   npm run test:drowned
//   npm run test:drowned -- --root=/another/copy     the same test on another copy of the game
//
// The two hold Tobia under, he does not fight, he drowns, and the player presses "open your eyes".
// It passes when the controls answer, the murk is off the screen, nothing of the scene is left in
// the road, and he can walk. A second case wins the fight and checks the same things.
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
const GAME = path.resolve(String(args.root || ROOT));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.aiff': 'audio/aiff', '.json': 'application/json', '.md': 'text/plain' };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.join(GAME, rel.endsWith('/') ? rel + 'index.html' : rel);
  if (!file.startsWith(GAME)) { res.writeHead(403); res.end(); return; }
  fs.readFile(file, (err, body) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream' }); res.end(body);
  });
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;

const browser = await playwright.chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

async function play(fight) {
  const ctx = await browser.newContext({ viewport: { width: 640, height: 360 } }), page = await ctx.newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.route(u => u.origin !== BASE, r => { const m = r.request().url().match(/cdn\.jsdelivr\.net\/npm\/three@[\d.]+\/(.*)$/); if (m && THREE_DIR) r.fulfill({ path: path.join(THREE_DIR, m[1].split('?')[0]), contentType: 'text/javascript' }); else if (m) r.continue(); else r.abort(); });
  await page.clock.install();
  await quietPointer(page); await page.addInitScript(() => { window.requestAnimationFrame = (cb) => setTimeout(() => cb(performance.now()), 40); window.cancelAnimationFrame = (h) => clearTimeout(h); });
  await page.goto(`${BASE}/index.html?test`, { timeout: 120000 });
  for (let i = 0; i < 240 && !(await page.evaluate(() => !!window.__epi)); i++) await page.clock.runFor(500);
  const run = (ms) => page.clock.runFor(ms);
  const free = async () => { for (let i = 0; i < 40 && await page.evaluate(() => !window.__epi.tragedyBusy().input); i++) { await page.evaluate(() => { const E = window.__epi; E.skip?.(); if (E.docOpen()) E.closeDocument(); const b = [...document.querySelectorAll('#dialogue-options button')]; (b.find(x => x.id === 'dialogue-end') || b[0])?.click(); }); await run(700); } };
  await page.evaluate(() => { const E = window.__epi; E.renderer.render = () => {}; E.startGame(); }); await run(22000);
  await page.evaluate(() => { const E = window.__epi, R = E.emptying().RITE;
    ['santella-road', 'primo-first-contact', 'visited-home', 'talked-ines', 'talked-ottavio', 'talked-remo', 'talked-widow', 'altar-lit', 'darkroom-cleared', 'primo-gone', 'doubt-answered', 'porch-watch', 'prints-end'].forEach(f => E.storyFlags.add(f));
    Object.assign(R, { gameDone: 'refused', gameDoneAt: -1000, hospital: { phase: 'done' }, hospitalDone: true, plugsDone: true });
    E.society().S.introDone = true; E.enterZone('home', [0, 0, 5]); });
  await run(4000); await free();
  await page.evaluate(() => window.__epi.enterZone('road', [-10, 0, -24])); await run(3000); await free();
  const kids = () => page.evaluate(() => window.__epi.zones.road.group.children.length), before = await kids();
  const who = await page.evaluate(() => window.__epi.emptying()._drown());
  let over = false, gone = false, side = 0;
  for (let i = 0; i < 400 && !over && !gone; i++) {
    const s = await page.evaluate(({ fight, side }) => { const E = window.__epi, R = E.emptying()._drownR(); if (R && fight && R.ph === 'under') E.emptying()._drownKey(R.found ? 'KeyE' : side ? 'KeyA' : 'KeyD'); return { ph: R?.ph || '', over: document.getElementById('death-screen').classList.contains('active') }; }, { fight, side: side ^= 1 });
    over = s.over; gone = !s.ph; await run(250);
  }
  if (over) { await page.evaluate(() => document.getElementById('cometo-death').click()); await run(12000); } else await run(3000);
  await free(); await run(33000); await free();
  const s = await page.evaluate((who) => { const E = window.__epi, d = document.getElementById('drown'), c = d && getComputedStyle(d);
    return { input: E.tragedyBusy().input, murk: !!d && c.display !== 'none' && c.visibility !== 'hidden' && +c.opacity > .05 && d.classList.contains('on'), order: who.map(k => E.society().S && E.society().ext.npcOf(k)?.object.rotation.order).filter(o => o && o !== 'XYZ').length, p: E.playerAnchor.position.toArray() }; }, who);
  await page.keyboard.down('KeyW'); await run(1500); await page.keyboard.up('KeyW'); await run(200);
  const q = await page.evaluate(() => window.__epi.playerAnchor.position.toArray()), walked = Math.hypot(q[0] - s.p[0], q[2] - s.p[2]), left = await kids() - before;
  await ctx.close();
  const bad = [(fight ? over : !over) && (fight ? 'he drowned anyway' : 'he never drowned'), !s.input && 'the controls do not answer', s.murk && 'the murk is still on the screen', s.order && 'the attackers are still leaning', walked < .8 && `he walked ${walked.toFixed(1)} m`, errs[0]].filter(Boolean);
  console.log(`${bad.length ? '  ✗' : '  ✓'} ${fight ? 'fights and lives' : 'drowns and wakes'}: walked ${walked.toFixed(1)} m, ${left} things more in the road${bad.length ? '\n      ' + bad.join('; ') : ''}`);
  return !bad.length;
}
const res = await Promise.all([play(false), play(true)]);
console.log(`\n${res.every(Boolean) ? 'PASS' : 'FAIL'}: ${res.filter(Boolean).length} of ${res.length}`);
await browser.close(); server.close(); process.exit(res.every(Boolean) ? 0 : 1);
