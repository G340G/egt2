// EPISTASSI — the heat. The picture used to be drawn as fast as the screen would take it: 144 times a second
// on a 144 Hz monitor, for a game about standing still in the fog. Now it is drawn at a chosen rate (60 by
// default), slower while a page is open over it, and at a resolution that keeps the graphics card working
// for no more than a set share of each frame.
export function createPacer({ renderer, setScale, settings, low = false, maxScale = 1, fixed = false }) {
  const gl = renderer.getContext(), ext = gl.getExtension?.('EXT_disjoint_timer_query_webgl2'), MIN = .6; let next = 0, scale = maxScale, open = null, pend = [], gpu = 0, n = 0, slow = 0, frames = 0, lastT = 0, hold = 0, ceiling = maxScale, turn = 0;
  const S = { gpu: 0, fps: 0, get scale() { return scale; } };
  const cap = (calm) => { const c = low ? 30 : [30, 60, 0][settings().fps ?? 1] ?? 60; return calm ? Math.min(c || 60, 24) : c; };
  const apply = (v) => { v = Math.max(MIN * maxScale, Math.min(ceiling, Math.round(v * 20) / 20)); if (Math.abs(v - scale) < .04) return; scale = v; hold = 1.2; setScale(scale); };
  return {
    S,
    // true when this animation frame should be drawn
    due(now, calm) { const c = cap(calm); if (!c) return true; const step = 1000 / c; if (now < next - 2.5) return false; next = now - next > step * 3 ? now + step : next + step; return true; },
    begin() { if (!ext || open || (++turn & 3)) return; open = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, open); },
    end() { if (open) { gl.endQuery(ext.TIME_ELAPSED_EXT); pend.push(open); open = null; } },
    tick(now, dt, calm) {
      if (ext && pend.length) { const bad = gl.getParameter(ext.GPU_DISJOINT_EXT); while (pend.length && gl.getQueryParameter(pend[0], gl.QUERY_RESULT_AVAILABLE)) { const q = pend.shift(); if (!bad) { gpu += gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; n++; } gl.deleteQuery(q); } if (pend.length > 40) pend.splice(0).forEach(q => gl.deleteQuery(q)); }
      frames++; const d = now - lastT; if (d < 1000) return; const fps = frames * 1000 / d; frames = 0; lastT = now; S.fps = fps; S.gpu = n ? gpu / n : 0; const ms = S.gpu; gpu = 0; n = 0; if (fixed || calm || low || document.hidden) return; if ((hold -= d / 1000) > 0) return;
      const step = 1000 / (cap(false) || 60);
      if (ms) { const share = ms / step; if (share > .62) apply(scale * Math.sqrt(.52 / share)); else if (share < .36 && scale < ceiling) apply(scale + .05); }
      else if (fps < 1000 / step * .86) { if (++slow > 1) { ceiling = Math.max(MIN * maxScale, scale - .05); apply(scale - .1); slow = 0; } } else slow = 0;
    },
  };
}

// a sound parameter that is watched every frame: told something only when the value has really moved.
// (Written every frame, each one kept a list of thousands of instructions for the sound card to read.)
const told = new WeakMap();
export function easeParam(param, v, ctx, tc) {
  const was = told.get(param); if (was !== undefined && Math.abs(v - was) <= Math.max(.0004, Math.abs(was) * .03)) return;
  told.set(param, v); param.setTargetAtTime(v, ctx.currentTime, tc);
}
