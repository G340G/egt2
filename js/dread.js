// =============================================================================
// DREAD (v70) — what the place does between one mission and the next. Nobody attacks here. Each piece is built the
// same way: something small is wrong, he looks away, it is a little more wrong, and then it stops, and what is left
// has an ordinary explanation that does not help.
//
//   THE LAMPS  after the chair is empty, the lamps on the road go out in pairs, always the pair he is not looking at.
//              Then one pair comes back, for as long as it takes to see that there is a man standing between them.
//   THE SET    in the Widow's house the dead television comes on. It shows the room, from the corner by the door: his
//              own back, at the television. It shows somebody else as well.
// =============================================================================
import * as THREE from 'three';

export function createDread(G) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), eye = V(0, 0, 0), fwd = V(0, 0, -1), to = V(0, 0, 0);
  const A = () => G.audio();
  const sees = (x, y, z, cone = .5) => { G.camera.getWorldPosition(eye); G.camera.getWorldDirection(fwd); to.set(x - eye.x, y - eye.y, z - eye.z); const d = to.length() || 1; return to.dot(fwd) / d > cone; };

  // ---- the lamps on the road ------------------------------------------------------------------
  const L = { phase: 0, t: 0, n: 0, man: null, seen: 0 };
  const setPair = (p, k) => p.forEach(l => l.set(k));
  // the light is behind him: an edge down both sides, and nothing where the face is
  function rim(z, back) { if (!L.rim) L.rim = G.lamp?.(0xffb066, 6.5); if (L.rim) { L.rim.position.set(.35, 2.5, back); L.rim.intensity = 26; } }
  function lamps(dt) {
    const N = G.nave(); if (!N || L.phase === 9 || !G.flag('primo-gone')) return; const p = G.pos(); L.t += dt;
    if (L.phase === 0) { if (L.t > 24) { L.phase = 1; L.t = 0; } return; }
    if (L.phase === 1) {   // one pair after another, behind him; the farthest from him first
      if (L.t < (L.n ? 11 : 0)) return;
      const open = N.filter(q => !q.out).sort((a, b) => Math.abs(b[0].z - p.z) - Math.abs(a[0].z - p.z));
      if (!open.length) { L.phase = 2; L.t = 0; return; }
      const q = open.find(q => !sees(q[0].x, 3, q[0].z, .35) && !sees(q[1].x, 3, q[1].z, .35)); if (!q) return;
      q.out = true; setPair(q, 0); L.n++; L.t = 0; const d = Math.hypot(p.x, p.z - q[0].z), g = Math.max(.05, .34 - d * .006); A()?.mechanicalNoise(.05, 1500, 5, g, 0); setTimeout(() => A()?.mechanicalNoise(.5, 180, 1.2, g * .7, 0), 60);
      if (L.n === 1) G.line('(A clack, a long way behind you, like a breaker. It was brighter here a moment ago.)'); return;
    }
    if (L.phase === 2) {   // the pair he is facing comes back, if it is far enough off
      if (L.t < 9) return; const q = N.filter(q => { const d = Math.hypot(p.x, p.z - q[0].z); return d > 13 && d < 42 && sees(0, 1.5, q[0].z, .8); }).sort((a, b) => Math.abs(a[0].z - p.z) - Math.abs(b[0].z - p.z))[0]; if (!q) { if (L.t > 90) end(); return; }
      L.q = q; if (!L.man) L.man = G.man(); const z = q[0].z + Math.sign(q[0].z - p.z) * .4; L.man.object.position.set(0, 0, z); L.man.object.rotation.y = Math.atan2(p.x, p.z - z); L.man.object.visible = true; rim(z, z + Math.sign(z - p.z) * 1.5); setPair(q, 1); L.phase = 3; L.t = 0; L.seen = 0; A()?.mechanicalNoise(.05, 1500, 5, .3, 0); G.fear(.08); return;
    }
    if (L.phase === 3) {   // he does nothing. He is there for as long as he is looked at, and not very long
      const z = L.man.object.position.z, d = Math.hypot(p.x, p.z - z), on = sees(0, 1.4, z, .8); if (on) L.seen += dt; const fl = L.t > 3.2 ? (Math.sin(L.t * 47) > -.2 ? 1 : .12) : 1; setPair(L.q, fl); if (L.rim) L.rim.intensity = 26 * fl;
      if (L.seen > 4.6 || d < 9 || (L.seen > 1.2 && !on) || L.t > 16) { setPair(L.q, 0); A()?.mechanicalNoise(.05, 1200, 5, .34, 0); L.man.object.visible = false; if (L.rim) L.rim.intensity = 0; L.phase = 4; L.t = 0; } return;
    }
    if (L.phase === 4 && L.t > 5.5) { end(); G.line('(The lamps come up again, all six. There is a cigarette end on the crown of the road. It is out. It is not cold.)'); G.note(L.man?.object.position.z ?? 22); }
  }
  function end() { G.nave().forEach(q => { q.out = false; setPair(q, 1); }); L.phase = 9; A()?.mechanicalNoise(.5, 180, 1.2, .2, 0); }

  // ---- the television in the empty house --------------------------------------------------------
  const TV = { phase: 0, t: 0, look: 0, off: 0, step: 0, rt: null, cam: null, next: 0, man: null, light: null, mat: null, old: null };
  const EYE = V(2.7, 2.4, .7), AT = V(4.5, 1.0, -3.4), STAND = V(2.35, 0, -3.7);
  function wake(set) {
    TV.rt = new THREE.WebGLRenderTarget(256, 192, { depthBuffer: true }); TV.cam = new THREE.PerspectiveCamera(50, 4 / 3, .1, 40); TV.cam.position.copy(EYE); TV.cam.lookAt(AT); TV.cam.updateMatrixWorld(true);
    TV.old = set.screen.material; TV.mat = new THREE.ShaderMaterial({ fog: false, uniforms: { map: { value: TV.rt.texture }, t: { value: 0 }, k: { value: 0 }, snow: { value: 1 } },
      vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 u; uniform sampler2D map; uniform float t, k, snow; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main(){ vec2 q = u; float ln = floor(q.y * 192.); q.x += (h(vec2(ln, floor(t * 24.))) - .5) * .008 + smoothstep(.06, 0., abs(fract(q.y - t * .13) - .5)) * .02; vec3 c = texture2D(map, q).rgb; float l = pow(max(0., dot(c, vec3(.35, .5, .15))), .55) * 2.1; l = smoothstep(.04, 1.05, l);
          float n = h(floor(u * vec2(256., 192.)) + floor(t * 24.) * 7.); l = mix(l * .9 + (n - .5) * .16, n, snow); l *= .82 + .18 * sin(u.y * 192. * 3.1416); vec2 v = u - .5; l *= 1. - dot(v, v) * 1.5; gl_FragColor = vec4(vec3(.74, .85, .95) * clamp(l, 0., 1.) * k, 1.);
          #include <colorspace_fragment>
        }` });
    set.screen.material = TV.mat; TV.light = new THREE.PointLight(0xaac4dc, 0, 5.5, 1.4); TV.light.position.set(4.8, 1.4, -3.6); set.group.add(TV.light); G.cam(EYE);
  }
  function shoot(set, withHim, k) {   // what the camera on the crates sees: a small picture, a few times a second
    const R = G.renderer, body = G.body(), was = [R.getRenderTarget(), body?.visible, R.shadowMap.autoUpdate, TV.mat.uniforms.k.value];
    if (body) body.visible = withHim; if (TV.man) TV.man.object.visible = k >= 0; if (k >= 0 && TV.man) { const p = G.pos(), u = V(EYE.x - p.x, 0, EYE.z - p.z).normalize(), x = k ? p.x + u.x * .8 : STAND.x, z = k ? p.z + u.z * .8 : STAND.z; TV.man.object.position.set(x, 0, z); TV.man.object.rotation.y = Math.atan2(p.x - x, p.z - z); TV.man.object.updateMatrixWorld(true); }
    TV.mat.uniforms.k.value = .5; const L0 = [TV.light.position.clone(), TV.light.intensity, TV.light.distance]; TV.light.position.copy(EYE).add(V(.1, .15, .1)); TV.light.intensity = 26; TV.light.distance = 13; TV.light.updateMatrixWorld(true); R.shadowMap.autoUpdate = false; const tm = R.toneMapping; R.toneMapping = THREE.NoToneMapping; R.setRenderTarget(TV.rt); R.clear(); G.quiet(true); R.render(G.scene, TV.cam); G.quiet(false); R.setRenderTarget(was[0]); R.toneMapping = tm; R.shadowMap.autoUpdate = was[2];
    TV.light.position.copy(L0[0]); TV.light.intensity = L0[1]; TV.light.distance = L0[2]; TV.light.updateMatrixWorld(true);
    if (body) body.visible = was[1]; if (TV.man) TV.man.object.visible = false; TV.mat.uniforms.k.value = was[3];
  }
  function tv(dt) {
    const set = G.set(); if (!set || TV.phase === 9 || !G.has('photo')) return; const p = G.pos(), d = Math.hypot(p.x - 4.8, p.z + 3.2); TV.t += dt;
    if (TV.phase === 0) { if (TV.t < 6 || d < 2.4 || d > 9) return; wake(set); TV.man = G.man('ruin'); TV.phase = 1; TV.t = 0; A()?.mechanicalNoise(.09, 1100, 4, .4, .3); setTimeout(() => A()?.mechanicalTone(7800, 7600, 1.6, 'sine', .012, .3), 120); G.line('(Behind you, the dead set clicks, and warms up.)'); return; }
    const M = TV.mat.uniforms; M.t.value += dt; if (TV.phase === 1) M.k.value = Math.min(1, TV.t / 1.4);
    const on = d < 5 && sees(4.8, 1.35, -4.19, .86); TV.look = on ? TV.look + dt : 0; TV.off = on ? 0 : TV.off + dt; TV.light.intensity = 2.4 * M.k.value * (.86 + Math.random() * .2);
    if (TV.phase === 1) { M.snow.value = d < 5 ? Math.max(.0, M.snow.value - dt * .6) : 1; if (TV.look > 1.6 && M.snow.value < .05) { TV.phase = 2; TV.t = 0; TV.step = 0; } }
    else if (TV.phase === 2) {
      // step 0: the room, and his own back. He looks away, and the next time there is somebody at the far end of it.
      // step 1: he turns round: nobody. He looks at the set again: nearer. step 2: the room, with nobody in it at all.
      if (TV.off > .7 && TV.seen > 1.3) { TV.step++; TV.seen = 0; if (TV.step === 1 || TV.step === 2) { A()?.mechanicalNoise(.35, 240, 1, .09 * TV.step, -.4); G.fear(.05); } M.snow.value = .55; }
      TV.seen = (TV.seen || 0) + (on ? dt : 0); M.snow.value = Math.max(TV.step === 3 ? .02 : .05, M.snow.value - dt * 1.4);
      if (TV.step === 1 && TV.seen > .9 && !TV.s1) { TV.s1 = true; A()?.stinger?.(.35); }
      if (TV.step === 2 && TV.seen > .5 && !TV.s2) { TV.s2 = true; A()?.stinger?.(.8); G.fear(.12); }
      if ((TV.step >= 3 && TV.seen > 2.6) || TV.t > 80 || (TV.step && d > 8)) { TV.phase = 3; TV.t = 0; A()?.mechanicalNoise(.08, 1100, 4, .4, .3); }
    } else if (TV.phase === 3) { M.k.value = Math.max(0, 1 - TV.t * 3); if (TV.t > .5) { set.screen.material = TV.old; TV.light.removeFromParent(); TV.rt.dispose(); TV.phase = 9; G.found(EYE); } return; }
    if (M.k.value > 0 && (TV.next -= dt) <= 0 && M.snow.value < .95) { TV.next = .16; shoot(set, TV.step < 3, TV.step === 1 ? 0 : TV.step === 2 ? 1 : -1); }
  }
  return { L, TV, EYE, nave: G.nave, man: G.man, tick(dt) { if (G.busy()) return; const z = G.zoneName(); if (z === 'road') lamps(dt); else if (z === 'ruin') tv(dt); } };
}
