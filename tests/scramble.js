// A browser that protects against canvas fingerprinting, for tests/photograph.mjs --scramble: channels of a canvas are
// moved by one here and there, and 255 + 1 comes out as 0. Without js/clean.js the lamps fill with red and green specks.
(() => { const noise = (d) => { const b = new Uint8Array(d.data.buffer); let r = 12345; for (let i = 0; i < b.length; i++) { r = (r * 1103515245 + 12345) & 0x7fffffff; if (i % 4 === 3) continue; if ((r >> 8) % 100 < 6) b[i] = (b[i] + 1) & 255; } return d; };
  const P = CanvasRenderingContext2D.prototype, G = P.getImageData; P.getImageData = function (...a) { return noise(G.apply(this, a)); };
  for (const C of [WebGL2RenderingContext, WebGLRenderingContext]) for (const f of ['texImage2D', 'texSubImage2D']) { const o = C.prototype[f]; C.prototype[f] = function (...a) { const s = a[a.length - 1];
  if (s instanceof HTMLCanvasElement && s.width && s.height) { const c = s.getContext('2d'); if (c) a[a.length - 1] = c.getImageData(0, 0, s.width, s.height); }
  return o.apply(this, a); }; } })();
