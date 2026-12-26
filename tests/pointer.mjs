// A headless browser has no real mouse. When the game locks the pointer, the browser keeps putting its imaginary
// cursor back in the middle, tens of thousands of times a second, and two processor cores do nothing else.
// The tests say "locked" without locking. (A real browser with a real mouse does not have this problem.)
export const quietPointer = (page) => page.addInitScript(() => {
  let on = null; const tell = () => document.dispatchEvent(new Event('pointerlockchange'));
  Object.defineProperty(Document.prototype, 'pointerLockElement', { configurable: true, get: () => on });
  Element.prototype.requestPointerLock = function () { on = this; setTimeout(tell, 0); return Promise.resolve(); };
  Document.prototype.exitPointerLock = function () { if (on) { on = null; setTimeout(tell, 0); } };
});
