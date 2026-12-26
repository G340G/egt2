#!/usr/bin/env node
// Photographs of the running game: every place and person, or whatever a list of shots asks for.
//   npm run photos -- [--out=dir] [--only=name] [--shots=file.json] [--size=960x540] [--plain]
// A shot: { name, zone, at:[x,z] , eye:[x,y,z], look:[x,y,z], fov, wait: game seconds, run: "js run in the page (E = __epi)", torch }
import http from 'node:http';
import { quietPointer } from './pointer.mjs'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), args = Object.fromEntries(process.argv.slice(2).map(a => { const [k, ...v] = a.replace(/^--/, '').split('='); return [k, v.join('=') || true]; }));
const require = createRequire(import.meta.url); let playwright; for (const w of [ROOT, process.env.PLAYWRIGHT_PATH, '/opt/node-tools/node_modules/playwright'].filter(Boolean)) { try { playwright = require(require.resolve('playwright', { paths: [w] })); break; } catch (e) { /* next */ } }
if (!playwright) { try { playwright = require('playwright'); } catch (e) { console.error('Playwright not found'); process.exit(2); } }
const THREE_DIR = process.env.THREE_DIR || (() => { try { return path.resolve(path.dirname(require.resolve('three', { paths: [ROOT] })), '..'); } catch (e) { return null; } })();
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.json': 'application/json', '.bin': 'application/octet-stream' };
const server = http.createServer((q, r) => { const rel = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = path.join(ROOT, rel.endsWith('/') ? rel + 'index.html' : rel); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); r.end(b); }); });
await new Promise(r => server.listen(0, '127.0.0.1', r)); const BASE = `http://127.0.0.1:${server.address().port}`, OUT = path.resolve(args.out || path.join(ROOT, 'tests/output/photos')); fs.mkdirSync(OUT, { recursive: true });
const DEFAULT = [
  { name: 'road', zone: 'road' }, { name: 'home', zone: 'home' }, { name: 'church', zone: 'church' }, { name: 'abattoir', zone: 'abattoir' }, { name: 'cellar', zone: 'cellar' }, { name: 'darkroom', zone: 'darkroom' }, { name: 'forest', zone: 'forest' }, { name: 'ruin', zone: 'ruin' },
];
const SHOTS = (args.shots ? JSON.parse(fs.readFileSync(args.shots, 'utf8')) : DEFAULT).filter(s => !args.only || new RegExp(args.only).test(s.name)), [W, H] = (args.size || '960x540').split('x').map(Number);
const browser = await playwright.chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
async function take(S) {
  const t0 = Date.now(), ctx = await browser.newContext({ viewport: { width: W, height: H } }), page = await ctx.newPage(); let errs = 0; page.on('pageerror', e => { if (errs++ < 4) console.log('  !', S.name, e.message, (e.stack || '').split('\n')[1] || ''); });
  await page.route(u => u.origin !== BASE, r => { const m = r.request().url().match(/cdn\.jsdelivr\.net\/npm\/three@[\d.]+\/(.*)$/); if (m && THREE_DIR) r.fulfill({ path: path.join(THREE_DIR, m[1].split('?')[0]), contentType: 'text/javascript' }); else if (m) r.continue(); else r.abort(); });
  await page.clock.install(); await quietPointer(page); if (args.scramble) await page.addInitScript({ path: fileURLToPath(new URL('./scramble.js', import.meta.url)) }); await page.addInitScript(() => { window.requestAnimationFrame = (cb) => setTimeout(() => cb(performance.now()), 40); window.cancelAnimationFrame = (h) => clearTimeout(h); });
  await page.goto(`${BASE}/index.html?test${args.query ? '&' + args.query : ''}`, { timeout: 120000 }); for (let i = 0; i < 240 && !(await page.evaluate(() => !!window.__epi)); i++) await page.clock.runFor(500);
  await page.evaluate(() => { const E = window.__epi; E._r = E.renderer.render; E.renderer.render = () => {}; E.startGame(); });
  await page.clock.runFor(S.intro ? S.intro * 1000 : 5000); if (!S.intro) for (let i = 0; i < 8; i++) { await page.evaluate(() => { window.__epi.skip?.(); if (window.__epi.docOpen()) window.__epi.closeDocument(); }); await page.clock.runFor(500); }
  const run = (js) => page.evaluate((js) => new Function('E', js)(window.__epi), js);
  if (args.time) console.log('   boot', S.name, Math.round((Date.now() - t0) / 1000), 's');
  if (S.zone) { await page.evaluate(({ z, at }) => { const E = window.__epi, s = E.zones[z]?.spawn || { x: 0, z: 0 }; E.society().S.introDone = true; E.enterZone(z, at ? [at[0], 0, at[1]] : [s.x, s.y || 0, s.z]); }, { z: S.zone, at: S.at }); await page.clock.runFor(3500); }
  if (S.pause) await page.clock.pauseAt(await page.evaluate(() => Date.now() + 4000));   // the game's clock only moves when it is told to
  let n = 0; for (const s of S.steps || [S]) {
    if (s.run) { const v = await run(s.run); if (v !== undefined) console.log('  ·', S.name, JSON.stringify(v)); } await page.clock.runFor((s.wait ?? 2) * 1000);
    // flat: only what is written on the screen (the notebook, a box), without drawing the room behind it
    if (s.flat) { await new Promise(r => setTimeout(r, 1500)); const f = path.join(OUT, `${S.name}-${s.name || n}.png`); n++; await page.screenshot({ path: f, timeout: 90000 }); console.log(`${path.basename(f)}  flat  ${Math.round((Date.now() - t0) / 1000)} s`); continue; }
    if (args.nopic) continue; if (s.eye) await page.evaluate((s) => { const E = window.__epi, T = E.emptying()._tp(), V = E.playerAnchor.position.constructor; T.dbgShot = { pos: new V(...s.eye), look: new V(...s.look), fov: s.fov || 55, hide: true }; }, s); if (s.post) { const v = await run(s.post); if (args.time) console.log("  ·", s.name, JSON.stringify(v)); } await page.clock.runFor(S.pause ? 80 : 700);
    const info = await page.evaluate((plain) => { const E = window.__epi, R = E.renderer; R.render = E._r; let c = 0, tr = 0; R.info.autoReset = false; R.info.reset(); return { plain }; }, !!args.plain);
    await page.clock.runFor(130); await new Promise(r => setTimeout(r, 300)); await page.evaluate((one) => { window.__epi.renderer.info.reset(); window._n = 0; window._one = one; const E = window.__epi, r = E.renderer.shadowMap, f = r.render; }, !!S.pause); const tr0 = Date.now(); await page.clock.runFor(S.pause ? 42 : 162); const ms = Math.round((Date.now() - tr0) / (S.pause ? 1 : 4));
    const st = await page.evaluate(() => { const i = window.__epi.renderer.info.render; return `${Math.round(i.calls / (window._one ? 1 : 4))} draws ${Math.round(i.triangles / (window._one ? 1000 : 4000))}k tris a frame`; }) + ` ${ms} ms`;
    if (s.hud === false || S.hud === false) await page.addStyleTag({ content: 'body > *:not(canvas):not(script){visibility:hidden!important}' });
    if (args.nopic) continue; const f = path.join(OUT, `${S.name}${S.steps ? '-' + (s.name || n) : ''}.png`); n++; await page.screenshot({ path: f, timeout: 90000 }); await page.evaluate(() => { window.__epi.renderer.render = () => {}; }); console.log(`${path.basename(f)}  ${st}  ${Math.round((Date.now() - t0) / 1000)} s`);
  }
  await ctx.close();
}
const q = SHOTS.slice(); await Promise.all(Array.from({ length: +args.jobs || 4 }, async () => { while (q.length) { const s = q.shift(); try { await take(s); } catch (e) { console.log('✗', s.name, e.message.split('\n')[0]); } } }));
await browser.close(); server.close();
