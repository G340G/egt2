// =============================================================================
// EPISTASSI — THE NOTEBOOK, AS A NOTEBOOK (v60)
// A squared-off school notebook with an oilcloth cover. Nothing is shown on screen
// any more: when Tobia writes something down a small note says so, and the player
// opens it (N) to read it, in his hand, on ruled paper. What is over gets a line
// through it; what was a lie gets two, and the word written over the top. He writes
// what he noticed in the margin and what he is afraid of in pencil. Some lines are
// not in his hand. At the back, on squared paper, a map of who sent him where.
// If his nose bleeds while it is open, it bleeds on the paper, and it stays.
// =============================================================================
import { SPOT } from './notebook.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// ---- blood on paper ------------------------------------------------------------------------------
// A drop on absorbent paper: an irregular disc, darker at the rim where it dries first, with a few
// satellites thrown off by the impact. A drip runs down before it stops. A smear is a thumb dragged
// across the edge while turning the page.
function blobPath(R, r0, n = 11) {
  const pts = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, r = r0 * (.78 + R() * .42); pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  let d = ''; for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; d += (i ? '' : `M${((pts[n - 1][0] + p[0]) / 2).toFixed(2)},${((pts[n - 1][1] + p[1]) / 2).toFixed(2)}`) + `Q${p[0].toFixed(2)},${p[1].toFixed(2)} ${m[0].toFixed(2)},${m[1].toFixed(2)}`; }
  return d + 'Z';
}
export function stainSVG(s) {
  const R = rng(s.seed), id = 'g' + s.seed;
  const grad = `<defs><radialGradient id="${id}" cx="45%" cy="42%" r="62%"><stop offset="0" stop-color="#7d120d" stop-opacity=".78"/><stop offset=".72" stop-color="#5c0b08" stop-opacity=".86"/><stop offset="1" stop-color="#360403" stop-opacity=".95"/></radialGradient></defs>`;
  let body = '', vb = '-12 -12 24 24', h = 1;
  if (s.kind === 'smear') {
    vb = '-24 -8 48 16'; h = 1 / 3;
    for (let k = 0; k < 5; k++) { const y = (R() - .5) * 8, w = 14 + R() * 18; body += `<path d="M${-w},${y.toFixed(2)} C${-w / 3},${(y - 1.4).toFixed(2)} ${w / 3},${(y + 1.2).toFixed(2)} ${w},${(y + (R() - .5) * 2).toFixed(2)}" stroke="#5a0a07" stroke-opacity="${(.25 + R() * .35).toFixed(2)}" stroke-width="${(1 + R() * 2.4).toFixed(2)}" stroke-linecap="round" fill="none"/>`; }
    body += `<path d="${blobPath(R, 4.2, 9)}" transform="translate(16,0) scale(1.4,.8)" fill="url(#${id})" opacity=".8"/>`;
  } else if (s.kind === 'thumb') {
    for (let k = 1; k < 9; k++) body += `<ellipse cx="0" cy="0" rx="${(k * 1.15).toFixed(2)}" ry="${(k * 1.45).toFixed(2)}" fill="none" stroke="#5c0b08" stroke-opacity="${(.55 - k * .04).toFixed(2)}" stroke-width=".55" stroke-dasharray="${(2 + R() * 3).toFixed(1)} ${(.6 + R()).toFixed(1)}" transform="rotate(${(R() * 40 - 20).toFixed(1)})"/>`;
  } else {
    body += `<path d="${blobPath(R, 6.4)}" fill="url(#${id})" stroke="#3a0504" stroke-opacity=".55" stroke-width=".7"/>`;
    body += `<path d="${blobPath(R, 2.4, 7)}" transform="translate(-1.6,-1.8)" fill="#8f1a12" opacity=".35"/>`;
    const n = 2 + Math.floor(R() * 5); for (let k = 0; k < n; k++) { const a = R() * Math.PI * 2, d = 7.5 + R() * 3.6; body += `<circle cx="${(Math.cos(a) * d).toFixed(2)}" cy="${(Math.sin(a) * d).toFixed(2)}" r="${(.35 + R() * .9).toFixed(2)}" fill="#5c0b08" opacity=".85"/>`; }
    if (s.kind === 'drip') { vb = '-12 -12 24 48'; h = 2; body += `<path d="M-1.6,4 C-1.3,14 -.8,24 -.3,31 Q0,34 .4,31 C.8,24 1.3,14 1.7,4 Z" fill="url(#${id})"/><circle cx="0" cy="32.4" r="1.9" fill="#4a0806"/>`; }
  }
  const w = s.kind === 'smear' ? s.r * 8 : s.kind === 'thumb' ? s.r * 3.4 : s.r * 4.4;
  return `<svg class="nb-stain${s.fresh ? ' fresh' : ''}" viewBox="${vb}" style="left:${s.x}%;top:${s.y}%;width:${w.toFixed(2)}%;aspect-ratio:${(1 / h).toFixed(3)};transform:translate(-50%,-${s.kind === 'drip' ? 25 : 50}%) rotate(${s.rot || 0}deg)">${grad}${body}</svg>`;
}

// ---- pencil lines for the map ------------------------------------------------------------------------
function wobble(x1, y1, x2, y2, seed, amp = 1) {
  const R = rng(seed), dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, m = (R() - .5) * amp * Math.min(4, L * .08);
  const c1 = [x1 + dx * .33 + nx * m, y1 + dy * .33 + ny * m], c2 = [x1 + dx * .66 - nx * m * .6, y1 + dy * .66 - ny * m * .6];
  return `M${x1.toFixed(1)},${y1.toFixed(1)} C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;
}
function ring(x, y, rx, ry, seed) {
  const R = rng(seed); let d = ''; const n = 14, start = R() * 6.28, over = .35 + R() * .3;
  for (let i = 0; i <= n; i++) { const a = start + i / n * (Math.PI * 2 + over), k = 1 + (R() - .5) * .12; d += (i ? 'L' : 'M') + (x + Math.cos(a) * rx * k).toFixed(1) + ',' + (y + Math.sin(a) * ry * k).toFixed(1); }
  return d;
}

export function createNotebookUI(nb, G) {
  const U = { open: false, view: 'night', spread: -1, pages: [], bleedT: 0, pingT: null, pingQ: [], lastPage: null };
  const $ = (id) => document.getElementById(id);
  // ---- the DOM, once --------------------------------------------------------------------------------
  const root = document.createElement('section'); root.id = 'nb'; root.className = 'nb-screen'; root.setAttribute('aria-label', 'Tobia’s notebook');
  root.innerHTML = `<div class="nb-book" id="nb-book">
      <div class="nb-tabs"><button data-v="night" class="sel">TONIGHT</button><button data-v="pages">PAGES</button><button data-v="map">THE MAP</button></div>
      <div class="nb-spread" id="nb-spread">
        <div class="nb-page nb-left" id="nb-left"><div class="nb-body"></div><div class="nb-stains"></div><span class="nb-num"></span></div>
        <div class="nb-page nb-right" id="nb-right"><div class="nb-body"></div><div class="nb-stains"></div><span class="nb-num"></span></div>
        <svg class="nb-map" id="nb-map" viewBox="0 0 200 134" preserveAspectRatio="xMidYMid meet"></svg>
        <div class="nb-page nb-measure" id="nb-measure" aria-hidden="true"><div class="nb-body"></div></div>
        <button class="nb-turn prev" id="nb-prev" aria-label="Previous page">‹</button><button class="nb-turn next" id="nb-next" aria-label="Next page">›</button>
      </div>
      <div class="nb-band"></div>
    </div>
    <div class="nb-foot">A / D TURN THE PAGE · 1 TONIGHT · 2 PAGES · 3 THE MAP · CLICK A LINE TO MARK IT · N CLOSE</div>`;
  document.body.appendChild(root);
  const ping = document.createElement('div'); ping.id = 'nb-ping'; ping.innerHTML = '<i></i><div><small>NOTEBOOK</small><span></span></div><b>N</b>'; document.body.appendChild(ping);
  ping.addEventListener('click', () => toggle(true));
  root.addEventListener('click', (e) => {
    const t = e.target.closest('[data-v]'); if (t) { setView(t.dataset.v); return; }
    if (e.target.id === 'nb-prev') { turn(-1); return; } if (e.target.id === 'nb-next') { turn(1); return; }
    const p = e.target.closest('.e[data-i]'); if (p) { const m = nb.cycleMark(+p.dataset.i); p.classList.remove('m-under', 'm-q', 'm-x'); if (m) p.classList.add('m-' + m); G.sound?.('mark'); return; }
    if (e.target === root) toggle(false);
  });

  // ---- v62: his hand goes. Steady, each word sits on the line. With his nerves gone, the words climb and drop off
  // the rule and lean against each other; past a point he writes a word he did not mean, crosses it out, and writes
  // the right one after it. The wrong words are always the same few. ------------------------------------------------
  const SLIPS = ['water', 'Aurelio', 'under', 'thirteen', 'me', 'sotto', 'the cellar', 'mine', 'still'];
  function hand(raw, h, seed) {
    if (h < .2) return esc(raw);
    const R = rng(seed * 7 + 3), words = raw.split(' '), amp = (h - .15) * 1.25;
    const slipAt = h >= .55 && R() < .35 + h * .4 ? 1 + Math.floor(R() * Math.max(1, words.length - 1)) : -1;
    return words.map((w, i) => {
      const r = (R() - .5) * 9 * amp, y = (R() - .5) * .34 * amp, sx = 1 + (R() - .5) * .22 * amp;
      const word = `<span class="w" style="transform:translateY(${y.toFixed(3)}em) rotate(${r.toFixed(2)}deg) scaleX(${sx.toFixed(3)})">${esc(w)}</span>`;
      return (i === slipAt ? `<s class="slip">${esc(SLIPS[Math.floor(R() * SLIPS.length)])}</s> ` : '') + word;
    }).join(' ');
  }
  // the shake itself: a turbulence displacement on the ink, three strengths
  if (!document.getElementById('nb-filters')) document.body.insertAdjacentHTML('beforeend', `<svg id="nb-filters" width="0" height="0" style="position:absolute" aria-hidden="true">
    <filter id="nbShake2"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="1.6"/></filter>
    <filter id="nbShake3"><feTurbulence type="fractalNoise" baseFrequency=".11" numOctaves="2" seed="9"/><feDisplacementMap in="SourceGraphic" scale="2.8"/></filter>
    <filter id="nbShake4"><feTurbulence type="fractalNoise" baseFrequency=".13" numOctaves="3" seed="17"/><feDisplacementMap in="SourceGraphic" scale="4.2"/></filter></svg>`);
  // ---- one entry, in his hand ----------------------------------------------------------------------------
  function entryHTML(e, prevClock, k) {
    const cls = ['e', e.kind]; if (e.struck) cls.push('s-' + e.struck); if (e.mark) cls.push('m-' + e.mark); if (e.bled) cls.push('bled');
    if (e.unread) cls.push('new'); if (e.unreadFix) cls.push('newfix');
    const clk = e.clock && e.clock !== prevClock && e.kind !== 'margin' ? `<span class="clk">${esc(e.clock)}</span>` : '';
    const who = e.kind === 'lead' && e.from && e.from !== 'tobia' ? `<span class="who">${esc(nb.nm(e.from))}</span> — ` : '';
    const raw = e.kind === 'lead' || e.kind === 'reading' ? e.text.charAt(0).toUpperCase() + e.text.slice(1) + (/[.?!)]$/.test(e.text) ? '' : '.') : e.text;
    const h = e.hand || 0; if (h >= .2) cls.push('h' + Math.min(4, Math.floor(h * 5)));
    const txt = hand(raw, h, e.i);
    const fix = e.fix ? `<span class="fix">${esc(e.fix)}</span>` : '';
    const tilt = ((e.i * 37) % 7 - 3) * .18 * (1 + h * 3);
    return `<p class="${cls.join(' ')}" data-i="${e.i}" style="--tilt:${tilt.toFixed(2)}deg;--d:${k}">${clk}${fix}<span class="t">${who}${txt}</span></p>`;
  }
  // ---- pages: flow the entries onto ruled pages, the way a hand fills them ----------------------------------------
  function paginate() {
    const meas = $('nb-measure').querySelector('.nb-body'); const pages = []; let cur = [], prevClock = null, n = 0;
    meas.innerHTML = '';
    const close = () => { pages.push(cur); cur = []; meas.innerHTML = ''; if (pages.length === 12) pages.push('torn'); };
    for (const e of nb.notes()) {
      const html = entryHTML(e, prevClock, 0); meas.insertAdjacentHTML('beforeend', html);
      if (meas.scrollHeight > meas.clientHeight + 2 && cur.length) { meas.lastElementChild.remove(); close(); meas.insertAdjacentHTML('beforeend', html); }
      cur.push(e); prevClock = e.clock || prevClock; n++;
    }
    pages.push(cur); U.pages = pages; return pages;
  }
  // spread 0: the inside of the cover, and page 1. Then 2|3, 4|5 ...
  const spreads = () => Math.max(1, Math.ceil((U.pages.length + 1) / 2));
  const pageAt = (s, side) => { const idx = s === 0 ? (side ? 0 : -1) : s * 2 - 1 + side; return idx; };
  function fillPage(el, idx, key) {
    const body = el.querySelector('.nb-body'), num = el.querySelector('.nb-num'), st = el.querySelector('.nb-stains');
    el.classList.remove('cover', 'torn', 'grid', 'blank'); el.dataset.key = key;
    if (idx === -1) {
      el.classList.add('cover');
      body.innerHTML = `<div class="nb-owner">Tobia</div><div class="nb-owner-sub">dicembre 2006</div><div class="nb-owner-note">If you find this — don’t read it to them.</div><div class="nb-owner-sub2">Tel. ———— (no signal anyway)</div>`;
      num.textContent = '';
    } else if (U.pages[idx] === 'torn') {
      el.classList.add('torn'); body.innerHTML = ''; num.textContent = '';
    } else if (U.pages[idx]) {
      let prev = null, k = 0; const rows = U.pages[idx].map(e => { const h = entryHTML(e, prev, (e.unread || e.unreadFix) ? k++ : 0); prev = e.clock || prev; return h; });
      body.innerHTML = rows.join(''); num.textContent = String(idx + 1);
    } else { el.classList.add('blank'); body.innerHTML = ''; num.textContent = idx >= 0 ? String(idx + 1) : ''; }
    st.innerHTML = nb.NB.stains.filter(s => s.page === key).map(stainSVG).join('');
  }
  function render() {
    const L = $('nb-left'), R = $('nb-right'), M = $('nb-map');
    root.querySelectorAll('.nb-tabs button').forEach(b => b.classList.toggle('sel', b.dataset.v === U.view));
    if (U.view === 'map') {
      [L, R].forEach((el, i) => { el.classList.remove('cover', 'torn', 'blank', 'night'); el.classList.add('grid'); el.querySelector('.nb-body').innerHTML = ''; el.querySelector('.nb-num').textContent = ''; el.dataset.key = i ? 'mapR' : 'mapL'; el.querySelector('.nb-stains').innerHTML = nb.NB.stains.filter(s => s.page === el.dataset.key).map(stainSVG).join(''); });
      M.style.display = 'block'; M.innerHTML = mapSVG();
      $('nb-prev').style.visibility = 'visible'; $('nb-next').style.visibility = 'hidden';
      return;
    }
    M.style.display = 'none'; [L, R].forEach(el => el.classList.remove('grid', 'night'));
    if (U.view === 'night') {
      [L, R].forEach((el, i) => { el.classList.remove('cover', 'torn', 'blank'); el.classList.add('night'); el.querySelector('.nb-num').textContent = ''; el.dataset.key = i ? 'nightR' : 'nightL'; el.querySelector('.nb-body').innerHTML = nightHTML(i); el.querySelector('.nb-stains').innerHTML = nb.NB.stains.filter(s => s.page === el.dataset.key).map(stainSVG).join(''); });
      U.seenNight = new Set((G.night?.()?.done || []).map(d => d.id));
      $('nb-prev').style.visibility = 'hidden'; $('nb-next').style.visibility = 'visible';
      return;
    }
    const s = U.spread, li = pageAt(s, 0), ri = pageAt(s, 1);
    fillPage(L, li, li === -1 ? 'cover' : 'p' + (li + 1)); fillPage(R, ri, 'p' + (ri + 1));
    $('nb-prev').style.visibility = 'visible'; $('nb-next').style.visibility = 'visible';
  }
  // ---- v70: Tonight. The first page he opens at: what is next, what he has found, what he has promised; and
  // opposite, the night so far. An act that is over is one line. What has not happened is not on the page. -----------
  const cap = (t) => t ? t.charAt(0).toUpperCase() + t.slice(1) : t, dot = (t) => /[.?!)]$/.test(t) ? t : t + '.';
  function nightHTML(side) {
    const N = G.night?.(); if (!N) return ''; const seen = U.seenNight || new Set(); let k = 0;
    if (!side) {
      const found = N.found.map(f => `<li class="${f.got ? '' : 'no'}">${f.got ? esc(f.t) : ''}</li>`).join('');
      const asks = N.asks.slice(0, 4).map(a => `<p class="ask${a.over ? ' over' : ''}${a.bad ? ' bad' : ''}"><u>${esc(a.who)}</u> ${esc(a.t)}${a.tag ? ` <em>${esc(a.tag)}</em>` : ''}</p>`).join('');
      return `<h4>Now</h4><p class="now">${hand(N.now ? dot(N.now) : 'Nothing. Listen.', nb.NB.notes.at(-1)?.hand || 0, 7)}</p>${N.told ? `<p class="told">${esc(N.told)}</p>` : ''}
        <h4>Found <em>${N.found.filter(f => f.got).length} of ${N.found.length}</em></h4><ul class="found">${found}</ul>${N.records ? `<p class="rec">His archive: ${'<i class="on"></i>'.repeat(N.records[0])}${'<i></i>'.repeat(N.records[1] - N.records[0])} ${N.records[0]} of ${N.records[1]}</p>` : ''}
        ${asks ? `<h4>They asked me</h4>${asks}` : ''}`;
    }
    let out = '';
    N.acts.forEach((a, i) => {
      out += `<h4>${['I', 'II', 'III'][i]}. ${esc(a.t)}</h4>`;
      if (a.over) { out += `<p class="sum">${esc(a.over)}</p>`; return; }
      for (const d of a.items) { const fresh = d.done && !seen.has(d.id) && U.seenNight; out += `<p class="st ${d.done ? 'done' : d.now ? 'cur' : 'open'}${fresh ? ' new' : ''}" style="--d:${fresh ? k++ : 0}"><b>${esc(d.clock || '')}</b><span>${esc(cap(d.t))}</span></p>`; }
    });
    return out;
  }
  // ---- the map at the back ----------------------------------------------------------------------------------
  function mapSVG() {
    // the spread is not twice as wide as it is tall: stretch the plain down the page instead of squashing the writing
    const { edges } = nb.NB.map, nodes = Object.fromEntries(Object.entries(nb.NB.map.nodes).map(([k, n]) => [k, Object.assign({}, n, { y: 8 + n.y * 1.2 })])); let out = '<g class="mp-title"><text x="8" y="9">chi mi ha mandato dove</text><text x="8" y="14" class="sub">who sent me where</text></g>';
    const N = (id) => nodes[id];
    edges.forEach((e, i) => {
      const a = N(e.a), b = N(e.b); if (!a || !b) return;
      const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
      const x1 = a.x + ux * 5, y1 = a.y + uy * 3.4, x2 = b.x - ux * 6, y2 = b.y - uy * 3.6, seed = i * 97 + a.x * 13;
      const cls = 'mp-edge' + (e.alien ? ' alien' : '') + (e.lie && e.struck ? ' lie' : '') + (e.fresh ? ' fresh' : '');
      out += `<path class="${cls}" pathLength="1" d="${wobble(x1, y1, x2, y2, seed)}"/>`;
      const hx = x2 - ux * 2.4, hy = y2 - uy * 2.4; out += `<path class="${cls} head" d="M${(hx - uy * 1.2).toFixed(1)},${(hy + ux * 1.2).toFixed(1)} L${x2.toFixed(1)},${y2.toFixed(1)} L${(hx + uy * 1.2).toFixed(1)},${(hy - ux * 1.2).toFixed(1)}"/>`;
      if (e.lie && e.struck) { const mx = (x1 + x2) / 2, my = (y1 + y2) / 2; out += `<path class="mp-zig" d="M${mx - 3},${my - 2} l1.2,3 l1.2,-3 l1.2,3 l1.2,-3 l1.2,3"/><text class="mp-lie" x="${mx + 4}" y="${my - 1.6}">bugia</text>`; }
    });
    const pending = new Set(edges.filter(e => e.lie && !e.struck).map(e => e.b));
    Object.values(nodes).forEach((n, i) => {
      const f = n.fresh ? ' fresh' : '';
      if (n.kind === 'place') {
        out += `<g class="mp-place${n.visited ? ' visited' : ''}${f}"><text x="${n.x}" y="${n.y + 1}">${esc(n.label)}</text>`;
        out += n.visited ? `<path class="mp-under" d="${wobble(n.x - n.label.length * .95, n.y + 2.4, n.x + n.label.length * .95, n.y + 2.1, i * 7, .4)}"/>` : `<path class="mp-under faint" d="${wobble(n.x - n.label.length * .9, n.y + 2.4, n.x + n.label.length * .9, n.y + 2.4, i * 7, .3)}" />`;
        if (pending.has(n.id) && edges.some(e => e.b === n.id && !e.lie)) out += `<text class="mp-q" x="${n.x + n.label.length * 1.05 + 1}" y="${n.y - 2}">?</text>`;
        out += '</g>';
      } else if (n.kind === 'person') {
        out += `<g class="mp-person${n.liar ? ' liar' : ''}${f}"><path pathLength="1" d="${ring(n.x, n.y, n.label.length * 1.05 + 2.4, 3.6, i * 31 + 5)}"/><text x="${n.x}" y="${n.y + 1}">${esc(n.label)}</text>`;
        if (n.liar) out += `<path class="mp-x" d="M${n.x - 5},${n.y - 4} L${n.x + 5},${n.y + 4} M${n.x + 5},${n.y - 4} L${n.x - 5},${n.y + 4}"/>`;
        out += '</g>';
      } else out += `<g class="mp-alien${f}"><text x="${n.x}" y="${n.y}">${esc(n.label)}</text></g>`;
    });
    return out;
  }

  // ---- open, close, turn -------------------------------------------------------------------------------------------
  function firstUnreadSpread() {
    for (let p = 0; p < U.pages.length; p++) { const pg = U.pages[p]; if (pg !== 'torn' && pg.some(e => e.unread || e.unreadFix)) return p === 0 ? 0 : Math.floor((p + 1) / 2); }
    return spreads() - 1;
  }
  function toggle(on = !U.open) {
    if (on === U.open) return; if (on && !G.canOpen?.()) return;
    U.open = on; root.classList.toggle('active', on);
    if (on) {
      G.unlock?.(); paginate();
      const unread = nb.unread();
      U.view = 'night';
      U.spread = firstUnreadSpread(); render(); hidePing();
      if (unread) { G.sound?.('write', Math.min(6, unread)); }
      G.onOpen?.(true);
    } else {
      nb.markRead(); U.readAt = 0;
      G.onOpen?.(false); G.lock?.();
    }
  }
  function setView(v) { if (U.view === v) return; bleedSmear(); U.view = v; const unread = nb.unread(); if (v !== 'night' && unread && !U.readAt) U.readAt = performance.now() + 900 + unread * 650; G.sound?.('page'); render(); }
  function turn(d) {
    if (U.view === 'map') { if (d < 0) setView('pages'); return; }
    if (U.view === 'night') { if (d > 0) setView('pages'); return; }
    const s = U.spread + d; if (s < 0) { setView('night'); return; }
    if (s >= spreads()) { setView('map'); return; }
    bleedSmear(); U.spread = s; G.sound?.('page'); render();
  }
  function key(code) {
    if (!U.open) return false;
    if (code === 'KeyN' || code === 'Escape') { toggle(false); return true; }
    if (code === 'ArrowLeft' || code === 'KeyA') { turn(-1); return true; }
    if (code === 'ArrowRight' || code === 'KeyD') { turn(1); return true; }
    if (code === 'Digit1' || code === 'Digit2' || code === 'Digit3') { setView(['night', 'pages', 'map'][+code[5] - 1]); return true; }
    if (code === 'Tab') { toggle(false); return true; }
    return true;   // nothing else gets through while he is reading
  }

  // ---- blood ---------------------------------------------------------------------------------------------------
  function visibleKeys() { return [...root.querySelectorAll('#nb-left, #nb-right')].filter(el => !el.classList.contains('torn')).map(el => el.dataset.key); }
  function addStain(s) {
    s.seed = s.seed || ((Math.random() * 1e9) | 0); s.fresh = true; nb.NB.stains.push(s);
    const el = root.querySelector(`.nb-page[data-key="${s.page}"] .nb-stains`); if (el) el.insertAdjacentHTML('beforeend', stainSVG(s));
    s.fresh = false;
    if (!nb.NB.blooded) { nb.NB.blooded = true; setTimeout(() => nb.thought('Blood on the page. Mine. It won’t come off.', { bled: true }), 2600); }
  }
  function bleedSmear() {
    const lv = G.bleed?.() || 0; if (!U.open || lv < .12) return;
    const keys = visibleKeys(); const k = keys[keys.length - 1]; if (!k) return;
    addStain({ page: k, kind: Math.random() < .5 ? 'smear' : 'thumb', x: 78 + Math.random() * 16, y: 20 + Math.random() * 66, r: 2.2 + lv * 2, rot: (Math.random() - .5) * 40 });
  }
  function update() {
    // real seconds: he reads at his own speed, whatever the frame rate is doing
    const tn = performance.now(), dt = Math.min(.25, (tn - (U.lastT || tn)) / 1000); U.lastT = tn;
    if (U.readAt && performance.now() > U.readAt && U.open) { nb.markRead(); U.readAt = 0; }
    if (!U.open) return;
    const lv = G.bleed?.() || 0; if (lv < .12) { U.bleedT = Math.min(U.bleedT, .8); return; }
    U.bleedT -= dt; if (U.bleedT > 0) return;
    U.bleedT = (.5 + Math.random() * 1.4) / (.4 + lv);
    const keys = visibleKeys(); if (!keys.length) return;
    const r = Math.random();
    addStain({ page: keys[Math.floor(Math.random() * keys.length)], kind: r < .13 ? 'drip' : 'drop', x: 8 + Math.random() * 84, y: 6 + Math.random() * 82, r: (.7 + Math.random() * 1.7) * (.7 + lv * .8), rot: r < .13 ? (Math.random() - .5) * 12 : Math.random() * 360 });
    G.sound?.('drip');
  }

  // ---- the little note that something was written -----------------------------------------------------------------
  function hidePing() { ping.classList.remove('visible'); clearTimeout(U.pingT); }
  function onNote(e) {
    if (U.open) { if (e.kind !== 'strike' && e.kind !== 'rewrite') { paginate(); render(); } return; }
    if (G.quiet?.()) return;
    const who = e.from && e.from !== 'tobia' && e.from !== '?' ? nb.nm(e.from) : null;
    const t = e.kind === 'strike' ? 'Tobia crossed something out.' : e.kind === 'rewrite' ? 'Something in the notebook has changed.' : e.kind === 'alien' ? 'Something is written in the notebook.' : e.kind === 'lead' ? (who ? `Tobia wrote down what ${who} said.` : 'Tobia wrote something down.') : e.kind === 'margin' ? 'Tobia wrote in the margin.' : 'Tobia wrote something down.';
notify(t, e.kind === 'strike' ? 'strike' : e.kind === 'alien' || e.kind === 'rewrite' ? 'alien' : 'line');
  }
  // the one box on the screen. It never says what to do: only that there is something new to read, and where
  function notify(t, kind = 'line', quietly) {
    if (U.open || G.quiet?.()) return;
    const tn = performance.now(), rank = { strike: 0, line: 1, ask: 2, found: 3, next: 4, alien: 5 };
    if (tn < (U.pingUntil || 0) && rank[kind] < rank[U.pingKind]) return;
    const fresh = tn > (U.pingUntil || 0) || kind !== U.pingKind; U.pingKind = kind; U.pingUntil = tn + 5600;
    ping.querySelector('span').textContent = t; ping.dataset.kind = kind;
    if (fresh) { ping.classList.remove('visible'); void ping.offsetWidth; } ping.classList.add('visible');
    clearTimeout(U.pingT); U.pingT = setTimeout(() => ping.classList.remove('visible'), 5600);
    if (!quietly && fresh) G.sound?.('scratch');
  }
  function hud() {
    const n = nb.unread();
    return n ? `${n} new line${n === 1 ? '' : 's'} in the notebook.` : 'Nothing new written down.';
  }
  return { toggle, key, update, onNote, notify, nightHTML, hud, render, paginate, U, get open() { return U.open; }, addStain, setView, turn };
}
