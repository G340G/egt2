// EPISTASSI — canvases as they were drawn. Some browsers (Safari, Brave, Firefox with its protections up, and
// extensions that do the same) move the pixels of a canvas by one, here and there, so that a site cannot
// recognise the machine by them. Some do it badly: 255 and one more comes out as 0. On a page nobody sees it. Here
// the light under every lamp is a canvas, and it came out full of red and green holes, like confetti.
// So: the glows are never drawn on a canvas, and when the browser is one of those, every other canvas is
// mended on its way to the graphics card.
import * as THREE from 'three';

// a round glow worked out in numbers: stops are [at, r, g, b, a] with colour 0..255, from r0 to r1 of the half width
export function glowTexture(n, stops, r0 = 0, r1 = 1) {
  const d = new Uint8Array(n * n * 4), h = n / 2;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const t = Math.max(0, Math.min(1, (Math.hypot(x + .5 - h, y + .5 - h) / h - r0) / (r1 - r0))); let i = 1; while (i < stops.length - 1 && t > stops[i][0]) i++;
    const a = stops[i - 1], b = stops[i], k = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))), o = (y * n + x) * 4;
    for (let c = 0; c < 3; c++) d[o + c] = a[c + 1] + (b[c + 1] - a[c + 1]) * k; d[o + 3] = 255 * (a[4] + (b[4] - a[4]) * k);
  }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

// one channel that has gone round the end of the scale while its neighbours stayed at the other end
function mend(img) {
  const d = img.data, w = img.width, h = img.height, W = w * 4;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = (y * w + x) * 4, L = x ? -4 : 4, R = x < w - 1 ? 4 : -4, U = y ? -W : W, D = y < h - 1 ? W : -W;
    for (let c = 0; c < 4; c++) {
      const i = p + c, v = d[i]; if (v > 3 && v < 252) continue;
      const a = d[i + L] || 0, b = d[i + R] || 0, e = d[i + U] || 0, f = d[i + D] || 0;
      if (v <= 3) { if ((a > 249) + (b > 249) + (e > 249) + (f > 249) >= 3 && (c === 3 || Math.max(d[p], d[p + 1], d[p + 2]) > 3)) d[i] = 255; }
      else if ((a < 6) + (b < 6) + (e < 6) + (f < 6) >= 3 && (c === 3 ? false : Math.min(d[p], d[p + 1], d[p + 2]) < 252)) d[i] = 0;
    }
  }
  return img;
}

// does this browser give back what was drawn? White at every strength must still be white
function scrambles(gl) {
  try {
    const n = 64, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true });
    const r = g.createRadialGradient(32, 32, 2, 32, 32, 44); r.addColorStop(0, '#fff'); r.addColorStop(1, 'rgba(255,255,255,.4)'); g.fillStyle = r; g.fillRect(0, 0, n, n);
    const off = (d) => { for (let i = 0; i < d.length; i += 4) if (d[i] < 250 || d[i + 1] < 250 || d[i + 2] < 250) return true; return false; };
    if (off(g.getImageData(0, 0, n, n).data)) return true;
    // and on its way to the card
    const t = gl.createTexture(), f = gl.createFramebuffer(), d = new Uint8Array(n * n * 4);
    gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.readPixels(0, 0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, d);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, null); gl.deleteFramebuffer(f); gl.deleteTexture(t); return off(d);
  } catch (e) { return false; }
}

export function guardCanvases(renderer) {
  const gl = renderer.getContext(), bad = scrambles(gl); renderer.resetState?.(); if (!bad) return false;
  for (const f of ['texImage2D', 'texSubImage2D']) {
    const own = gl[f].bind(gl);
    gl[f] = (...a) => {
      const s = a[a.length - 1];
      if (typeof HTMLCanvasElement !== 'undefined' && s instanceof HTMLCanvasElement && s.width && s.height) { try { const g = s.getContext('2d'); if (g) a[a.length - 1] = mend(g.getImageData(0, 0, s.width, s.height)); } catch (e) { /* as it is */ } }
      return own(...a);
    };
  }
  return true;
}
