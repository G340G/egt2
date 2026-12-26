import { raiseNave, createSixth } from './church.js';
import { furnishCar } from './cabin.js';
import { dressRooms } from './rooms.js';
import { createBatcher } from './batch.js';
import { createPacer, easeParam } from './pace.js';
import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { PEOPLE, LIVED_MOMENTS, HOUSE_WORDS, JOBS, SUBCULTURE, CORRUPTION, SOCIAL, BIANCO, personFor } from './people.js';
import { makePerson, updatePerson, personalize, leatherJacket, faceShadows, perfectoOpen, poseHand, settleArms } from './rig.js';
import { seatInFist, reachArm, buildHand as anatomicalHand } from './anatomy.js';
import { armAngles } from './expression.js';
import * as PILLS from './pills.js';
import { buildWardrobe } from './wardrobe.js';
import { createSociety } from './society.js';
import { createEmptying } from './emptying.js';
import { createNotebook } from './notebook.js';
import { createOutings } from './outings.js';
import { createVanishing } from './vanishing.js';
import { createPadania } from './padania.js';
import { createNotebookUI } from './notebookui.js';
import { createDread } from './dread.js';
import { createDeaths } from './deaths.js';
import { wetHair } from './heads.js';
import { createDiscman } from './discman.js';
import { buildProvinciale, headBeams } from './drive.js';
import * as TREES from './trees.js';
let PROV = null;
import { beefSide, bloodTexture, spaceFrame, shutterTexture, fleshMats, ghostTexture, boneTexture, paintMat, stainCloth, paintDrop, paintPool } from './flesh.js';

// ---- v3.2 shared state: declared before any zone is built ----
// ---- Player settings: volumes, mouse sensitivity and difficulty persist between visits. ----
const SETTINGS_KEY = 'epistassi-settings-v2';
const SETTINGS = Object.assign({ master: .9, music: .85, sfx: 1, sens: 1, difficulty: 1, fps: 1 }, (() => { try { return JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'); } catch (_) { return {}; } })());
function saveSettings() { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(SETTINGS)); } catch (_) {} }
// Difficulty 0 = no enemies and no lethal traps. 1 = standard: the pursuers frighten but rarely kill.
// 2 = hard: contact is fatal. 3 = nightmare: faster pursuers, fear rises quicker.
// v21: nobody hunts Tobia. Difficulty is how readily the people around him act on what they believe.
const DIFFICULTY_INFO = [
  { name: '0 · PASTORALE', text: 'People still come to hate you, but when the moment comes, none of them can go through with it. Five tissues.' },
  { name: '1 · ASCOLTO', text: 'What you do to people can make one of them decide you must disappear. More time to answer. Five tissues.' },
  { name: '2 · MESSA', text: 'What you do to people can make them decide you must disappear. Four tissues.' },
  { name: '3 · IL BIANCO', text: 'The same, with three tissues, and the body gives way sooner.' }
];
function noEnemies() { return true; }
// v46: scenes taken out of the playthrough for now (kept in the code). ?restore=intruder,car brings them back.
const RESTORE = new Set((new URLSearchParams(location.search).get('restore') || '').split(',').filter(Boolean));
const CUT = { intruder: RESTORE.has('nointruder'), forestCar: !RESTORE.has('car') };   // v50: the intruder is back, with the wardrobe
function lethalContact() { return false; }
function enemySpeed() { return [0, .55, .95, 1.35][SETTINGS.difficulty] || .55; }
const TEST_MODE = new URLSearchParams(location.search).has('test');
// v40 — low strain mode (chosen on the title screen, kept in this browser): no shadows, no bloom or depth of
// field, no lens distortion, fewer lights, a lower render resolution and at most 30 frames a second.
const LOW_STRAIN = (() => { try { return localStorage.getItem('epi-lowstrain') === '1'; } catch (e) { return false; } })();
const lowFx = new URLSearchParams(location.search).has('lowfx') || LOW_STRAIN;
// v61 — lighter lens. The depth of field reuses the depth of the main render (no second pass over the
// scene) and takes 17 samples instead of 41; bloom works on a quarter of the pixels; the Glitch and Bacon
// grades are one shader; lamp (point-light) shadows are redrawn every fourth frame. ?fx=classic brings
// back the previous chain to compare; ?prof shows what each pass costs on this GPU.
const FX_CLASSIC = new URLSearchParams(location.search).get('fx') === 'classic';
const PROF_ON = new URLSearchParams(location.search).has('prof');
const candles = [], rituals = [], tools = new Set(), seenMissions = new Set(), chapterCardsShown = new Set();
let HEAD_TEX = null, JUMP_URL = null, PAINT_TEX = {}, atmo = { zone: null, nodes: [], timers: [], gain: null }, zoomPulse2 = 0;
// v29: what an answer gives (a map, a key, a breath). An answer that goes badly no longer throws a
// face, a flash or a sting at the player; the person goes quiet and keeps looking (see coldStare).
const CHOICE_EFFECTS = {
  ines:['good:map','bad:none'],
  'father remo':['bad:none','good:health'],
  'don remo':['bad:none','good:health'],
  'the widow':['bad:none','good:key'],
  'la vedova':['bad:none','good:key'],
  ottavio: ['bad:none', 'good:health'],
  sergio: ['good:key', 'bad:none'],
  dario: ['good:health', 'bad:none'],
  anna: ['good:map', 'bad:none']
};
const camDir2 = new THREE.Vector3();
let society = null, notebook = null, outings = null, zoneEntry = null, nbUI = null, discman = null;
let emptying = null, vanishing = null, deaths = null, sixth = null, dread70 = null, emptyBlock = false, dialogueNpc = null, padania = null;   // v41: the rites of emptying and the third-person view
let bokeh = null, zoomPulse = 0, presence = 0, presenceWarned = false, nearFlag = false, beatTimer = 0;
let stalker = null, stalkerZone = null, digEntry = null, digProgress = 0, digDone = false, candlesLit = 0;
let narrationTimer = null, rightMouse = false;
let darkroomHunt={active:false,elapsed:0,reappear:0,lastFlash:0,warning:0};
const relics = new Set(), eggs = [];
const storyRef = {}, rigs = [], emitters = [];
let storyScene = null, pendingCar = false, chaseState = null, industryT = 0, SOFT_TEX = null;
const RELIC_COUNT = 9;
// Bacon-style grade: umber shadows, desaturation, radial smear and vignette.
const BaconShader = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, grade: { value: 0.6 }, smear: { value: 0.05 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `
    varying vec2 vUv; uniform sampler2D tDiffuse; uniform float time; uniform float grade; uniform float smear;
    void main(){
      vec2 c = vUv - 0.5; float r = length(c);
      vec3 col = texture2D(tDiffuse, vUv).rgb;
      float l = dot(col, vec3(0.299, 0.587, 0.114));
      vec3 umber = mix(vec3(l), col, 0.45) * vec3(1.06, 0.9, 0.74);
      vec3 shadow = vec3(0.20, 0.03, 0.03);
      col = mix(col, umber, grade * 0.65);
      col = mix(col, shadow, (1.0 - l) * grade * 0.30);
      float vig = smoothstep(0.92, 0.22, r);
      col *= mix(1.0, vig, grade * 0.48);
      // v60: no flicker, no wandering scratch; only the lifted ink in the blacks of a print
      col = max(col, vec3(0.022, 0.019, 0.015));
      gl_FragColor = vec4(col, 1.0);
    }`
};

// -----------------------------------------------------------------------------
// EPISTASSI — a self-contained, procedural first-person investigation.
// All environments, textures, props, characters and sound are generated locally.
// -----------------------------------------------------------------------------

const $ = (id) => document.getElementById(id);
const canvas = $('world');
const clock = new THREE.Clock();
const collected = new Set();
const journal = [];
const clueCount = 8;
let currentZone = 'road';
let activeTarget = null;
let dialogueOpen = false;
let journalOpen = false;
let settingsOpen = false;
let gameStarted = false;
let gameEnded = false;
let doorTransitioning = false;
let listeningPending = false;
let flashlightOn = true;
let audio = null;
let muted = false;
let elapsed = 0;
let footstepDistance = 0, footstepSide = 0;
let dread = 0.12;
let glitchPulse = 0;
let toastTimer = null;
let fear = 0.12;
let eventClock = 0, scenePlayed = false, hiddenBreath = false;
// The thirteen are not background decoration: every one has a scripted fate.
const cultRoster = [];
const cultFateQueue = [];
let cultFateActive = null;
let cultFateClock = 0;
let cultFateCooldown = 0;
const storyFlags = new Set();
// v7 — the hidden ledger of complicity (ACCORDO) and refusal (RIFIUTO). Never shown as numbers.
const house = { accordo: 0, rifiuto: 0, moments: new Set(), words: new Set(), barkCd: 4, momentCd: 14, moment: null, journalTab: 'evidence', gazeT: new THREE.Vector3() };
const windTrees = [];
const cropPlants = [];
const leafSpecks = [];
let dayNightBlend = 0;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: FX_CLASSIC,   // v61: the scene is drawn into the composer's targets, so MSAA on the canvas only ever smoothed the final full-screen quad
    alpha: false, powerPreference: 'high-performance' });
} catch (error) {
  const fatal = $('fatal');
  fatal.textContent = `WEBGL IS UNAVAILABLE.\nOpen the game in an up-to-date desktop browser with hardware acceleration enabled.\nDetails: ${error.message}`;
  fatal.classList.remove('hidden');
  throw error;
}
// v70: one sample per pixel, and the edges smoothed by the card (4x), instead of 1.8 times the pixels unsmoothed
const BASE_RATIO = LOW_STRAIN ? .8 : Math.min(window.devicePixelRatio || 1, 1);
renderer.setPixelRatio(BASE_RATIO);
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = !LOW_STRAIN;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb7b9b4);
scene.fog = new THREE.FogExp2(0xaeb2af, 0.018);
const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.08, 190);
camera.position.set(0, 1.63, 0);
// Pointer lock is a convenience for mouse-look, never a prerequisite for movement.
// Keep the player transform separate from the camera so cinematic camera offsets
// cannot move the actual player or interfere with collision detection.
const playerAnchor = new THREE.Group();
playerAnchor.name = 'PLAYER_POSITION';
scene.add(playerAnchor);
playerAnchor.add(camera);
camera.rotation.order = 'YXZ';
const controls = new PointerLockControls(camera, canvas);
// Mouse look is handled here instead of inside PointerLockControls: raw deltas are clamped against
// browser spikes, scaled by the sensitivity setting and eased in over a few milliseconds.
controls.pointerSpeed = 0;
const look = { yaw: 0, pitch: 0 };
document.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement !== canvas) return;
  const clamp = (v) => Math.max(-180, Math.min(180, v || 0));
  look.yaw += clamp(e.movementX) * .0021 * SETTINGS.sens;
  look.pitch += clamp(e.movementY) * .0021 * SETTINGS.sens;
});
function applyLook(dt) {
  const k = 1 - Math.exp(-dt * 38);
  const dy = look.yaw * k, dp = look.pitch * k;
  look.yaw -= dy; look.pitch -= dp;
  if (Math.abs(dy) + Math.abs(dp) < 1e-6) return;
  camera.rotation.order = 'YXZ';
  camera.rotation.y -= dy;
  camera.rotation.x = THREE.MathUtils.clamp(camera.rotation.x - dp, -Math.PI / 2 + .05, Math.PI / 2 - .05);
}
function resetLook() { look.yaw = 0; look.pitch = 0; }

const zones = {};
let zone = null;
const forward = new THREE.Vector3();
const cameraWorld = new THREE.Vector3();
const targetVec = new THREE.Vector3();
const moveVec = new THREE.Vector3();
const rightVec = new THREE.Vector3();
const wishVec = new THREE.Vector3();
const velocity = new THREE.Vector3();
const keys = new Set();

// A subtle custom post-process: analogue grain, RGB drift and horizontal tearing.
// v60 — francescan: the film grain of the stock and nothing else. No tearing, no chroma, no scan lines.
const GlitchShader = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, strength: { value: 0.12 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `
    varying vec2 vUv; uniform sampler2D tDiffuse; uniform float time; uniform float strength;
    float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123); }
    void main(){
      vec3 col=texture2D(tDiffuse,vUv).rgb;
      float l=dot(col,vec3(0.299,0.587,0.114));
      // grain sits in the mid-tones, as on negative stock; the blacks stay black
      float grain=(hash(vUv*vec2(900.0,650.0)+fract(time*13.0)*91.0)-0.5)*0.06*strength*smoothstep(0.0,0.35,l)*(1.2-l);
      gl_FragColor=vec4(col+grain,1.0);
    }`
};
// v61 — the depth of field, rebuilt for what it is used for here: the same focus, aperture and maximum blur
// as three's BokehPass (the same circle: at most 0.4 * maxblur of the width, ~3 px), but it reads the depth
// the main render has already written instead of drawing the whole scene a second time, and it takes 17
// samples (two rings, bilinear) instead of 41. Pixels with less than a third of a pixel of blur are copied.
const LensShader = {
  uniforms: { tColor: { value: null }, tDepth: { value: null }, focus: { value: 4.5 }, aperture: { value: 0.00016 }, maxblur: { value: 0.0045 }, nearClip: { value: .08 }, farClip: { value: 190 }, aspect: { value: 1 }, texelX: { value: 1 / 1920 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `
    #include <packing>
    varying vec2 vUv; uniform sampler2D tColor; uniform sampler2D tDepth;
    uniform float focus; uniform float aperture; uniform float maxblur; uniform float nearClip; uniform float farClip; uniform float aspect; uniform float texelX;
    void main(){
      float viewZ = perspectiveDepthToViewZ(texture2D(tDepth, vUv).x, nearClip, farClip);
      float b = abs(clamp((focus + viewZ) * aperture, -maxblur, maxblur));
      vec3 c = texture2D(tColor, vUv).rgb;
      if (b * 0.4 < texelX * 0.33) { gl_FragColor = vec4(c, 1.0); return; }
      vec2 R = vec2(1.0, aspect) * b * 0.4;          // BokehShader's disc: round in pixels
      vec3 acc = c;
      for (int i = 0; i < 10; i++) { float a = float(i) * 0.6283185; acc += texture2D(tColor, vUv + vec2(cos(a), sin(a)) * R * 0.95).rgb; }
      for (int i = 0; i < 6; i++) { float a = float(i) * 1.0471976 + 0.5235988; acc += texture2D(tColor, vUv + vec2(cos(a), sin(a)) * R * 0.55).rgb; }
      gl_FragColor = vec4(acc / 17.0, 1.0);
    }`
};
// The see-through things (mist sprites, the torch beam, smoke, dust) do not write depth in the main render,
// but the old lens drew every object into its depth map, so for it the mist was a surface and the focus
// stopped there. To keep that look they are put on layer 1 (refreshed twice a second) and their depth alone
// is added on top of the main render's before the blur: a few hundred quads instead of the whole scene.
const LENS_LAYER = 1;
class LensPass extends Pass {
  constructor(scene, camera) { super(); this.scene = scene; this.camera = camera; this.mat = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.clone(LensShader.uniforms), vertexShader: LensShader.vertexShader, fragmentShader: LensShader.fragmentShader, depthTest: false, depthWrite: false }); this.uniforms = this.mat.uniforms; this.quad = new FullScreenQuad(this.mat);
    this.veilMat = new THREE.MeshBasicMaterial({ colorWrite: false }); this.veilT = 0; }
  setSize(w, h) { this.uniforms.aspect.value = w / h; this.uniforms.texelX.value = 1 / w; }
  tagVeils() {
    const see = (m) => m && m.transparent && !m.depthWrite;
    this.scene.traverse(o => { if (!o.material || !(o.isMesh || o.isSprite || o.isPoints || o.isLine)) return; const m = o.material; if (Array.isArray(m) ? m.some(see) : see(m)) o.layers.enable(LENS_LAYER); else o.layers.disable(LENS_LAYER); });
  }
  render(renderer, writeBuffer, readBuffer) {
    const now = performance.now(); if (now - this.veilT > 500) { this.veilT = now; this.tagVeils(); }
    { const sc = this.scene, cam = this.camera, bg = sc.background, ac = renderer.autoClear, mask = cam.layers.mask, sh = renderer.shadowMap.needsUpdate, mu = sc.matrixWorldAutoUpdate;
      sc.background = null; sc.overrideMaterial = this.veilMat; renderer.autoClear = false; cam.layers.set(LENS_LAYER); renderer.shadowMap.needsUpdate = false; sc.matrixWorldAutoUpdate = false;
      renderer.setRenderTarget(readBuffer); renderer.render(sc, cam);
      sc.background = bg; sc.overrideMaterial = null; renderer.autoClear = ac; cam.layers.mask = mask; renderer.shadowMap.needsUpdate = sh; sc.matrixWorldAutoUpdate = mu; }
    const u = this.uniforms; u.tColor.value = readBuffer.texture; u.tDepth.value = readBuffer.depthTexture; u.nearClip.value = this.camera.near; u.farClip.value = this.camera.far;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.quad.render(renderer);
  }
}
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
if (!lowFx && FX_CLASSIC) { bokeh = new BokehPass(scene, camera, { focus: 4.5, aperture: 0.00016, maxblur: 0.0045 }); composer.addPass(bokeh); }
else if (!lowFx) {
  // the main render writes its depth into a texture on both of the composer's buffers (they swap)
  for (const rt of [composer.renderTarget1, composer.renderTarget2]) rt.depthTexture = new THREE.DepthTexture(rt.width, rt.height);
  composer.renderTarget2.samples = 4;              // the scene is always drawn into this one (see the loop)
  bokeh = new LensPass(scene, camera); composer.addPass(bokeh);
}
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.34, 0.62, 0.78);
// v61: the bloom chain starts from a quarter of the pixels instead of half (its halo is wide and soft anyway)
if (!FX_CLASSIC) { const set = bloom.setSize.bind(bloom); bloom.setSize = (w, h) => set(Math.max(2, w / 2), Math.max(2, h / 2)); }
composer.addPass(bloom); if (LOW_STRAIN) bloom.enabled = false;
// v21 — epistaxis: not a red screen. The material of the world changes: wood towards skin,
// plaster wet and veined, the dark turning to velvet, the image drawn in too close to see well.
const FleshShader = {
  uniforms: { tDiffuse: { value: null }, amount: { value: 0 }, time: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `
    varying vec2 vUv; uniform sampler2D tDiffuse; uniform float amount; uniform float time;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x), mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x), f.y); }
    float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<4;i++){ v+=a*noise(p); p*=2.03; a*=0.5; } return v; }
    void main(){
      float a = amount; vec2 c = vUv - 0.5; float breath = sin(time * 1.55) * 0.5 + 0.5;
      // the world comes too close: a slow pull toward the centre, breathing, drifting
      vec2 uv = 0.5 + c * (1.0 - a * (0.03 + 0.025 * breath));
      uv += (vec2(fbm(uv * 3.0 + time * 0.05), fbm(uv * 3.0 + 7.3 - time * 0.04)) - 0.5) * a * 0.012;
      vec3 col = texture2D(tDiffuse, uv).rgb;
      // no comfortable distance: everything off-centre goes soft
      float r = length(c), blur = a * smoothstep(0.1, 0.6, r) * 0.011; vec3 acc = col;
      for (int i = 0; i < 6; i++) { float an = float(i) * 1.047 + time * 0.1; acc += texture2D(tDiffuse, uv + vec2(cos(an), sin(an)) * blur).rgb; }
      col = mix(col, acc / 7.0, min(1.0, a * 1.4));
      float l = dot(col, vec3(0.299, 0.587, 0.114)), mx = max(col.r, max(col.g, col.b)), mn = min(col.r, min(col.g, col.b)), sat = (mx - mn) / (mx + 0.001);
      float pale = smoothstep(0.38, 0.8, l);
      float warm = smoothstep(0.0, 0.12, col.r - col.b) * smoothstep(0.04, 0.22, l) * (1.0 - pale);
      float dark = 1.0 - smoothstep(0.03, 0.17, l);
      float n = fbm(uv * vec2(9.0, 14.0) + vec2(0.0, time * 0.03)), pores = fbm(uv * 60.0);
      // wood becomes skin
      vec3 skin = vec3(0.86, 0.58, 0.5) * (l * 1.25 + 0.05) * (0.88 + pores * 0.24); skin.r += n * 0.06 * l;
      col = mix(col, skin, warm * a * 0.85);
      // plaster becomes wet flesh: veins, a sheen that moves
      float vf = fbm(uv * vec2(6.0, 9.0) + 3.1), vein = smoothstep(0.47, 0.5, vf) * (1.0 - smoothstep(0.5, 0.53, vf));
      float sheen = pow(max(0.0, fbm(uv * 5.0 + time * 0.08) - 0.45) * 2.0, 3.0);
      vec3 flesh = mix(vec3(0.86, 0.66, 0.6), vec3(0.68, 0.34, 0.33), n) * (l * 0.95 + 0.06) * (0.9 + pores * 0.2);
      flesh = mix(flesh, vec3(0.4, 0.07, 0.08), vein * 0.7) + vec3(1.0, 0.9, 0.88) * sheen * 0.45 * (0.6 + 0.4 * breath);
      col = mix(col, flesh, pale * a * 0.85);
      // the dark becomes velvet, a deep red pile that catches a little light
      float pile = noise(uv * vec2(420.0, 260.0)) * 0.5 + noise(uv * 90.0) * 0.5;
      vec3 velvet = vec3(0.16, 0.025, 0.035) * (0.6 + pile * 0.8) + vec3(0.05, 0.01, 0.01) * breath;
      col = mix(col, velvet, dark * a * 0.9);
      col = mix(col, col * vec3(1.07, 0.87, 0.85), a * 0.5);
      gl_FragColor = vec4(col, 1.0);
    }`
};
// v65: one grade, and nothing that pretends to be a broken tape. Winter in the low plain: lead in the shadows, the
// colour drained out of the middle, the lamps left warm; a little film grain, a little less light at the corners.
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, strength: { value: .9 }, grade: { value: 0.6 }, smear: { value: 0 }, earth: { value: 0 } },
  vertexShader: GlitchShader.vertexShader,
  fragmentShader: `
    varying vec2 vUv; uniform sampler2D tDiffuse; uniform float time; uniform float strength; uniform float grade; uniform float smear; uniform float earth;
    float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123); }
    void main(){
      vec3 col = texture2D(tDiffuse, vUv).rgb; 
      // a shoulder: what is brighter than the scale is pressed back into it, keeps its hue, and goes a little to cream
      float m = max(col.r, max(col.g, col.b)), sh = m < 0.55 ? m : 0.55 + 0.40 * (1.0 - exp(-(m - 0.55) / 1.1));
      col *= sh / max(m, 0.0001);
      col = mix(col, sh * (col.r > col.b ? vec3(1.0, 0.80, 0.54) : vec3(0.93, 0.97, 1.0)), smoothstep(0.7, 3.2, m) * 0.6);
      float l = dot(col, vec3(0.299, 0.587, 0.114)), r = length(vUv - 0.5);
      float warm = smoothstep(0.02, 0.22, col.r - col.b);
      // indoors the shadows are lead; outside (earth) they are umber: the plain is mud, straw, rust and tobacco
      vec3 lead = mix(vec3(l), col, mix(0.55, 0.64, earth)) * mix(vec3(0.95, 1.0, 1.02), vec3(1.05, 1.0, 0.86), earth);
      col = mix(col, lead, grade * (1.0 - warm * 0.75));
      col += mix(vec3(0.004, 0.008, 0.010), vec3(0.012, 0.009, 0.004), earth) * (1.0 - smoothstep(0.0, 0.25, l)) * grade;
      col *= mix(1.0, smoothstep(1.0, 0.25, r), grade * 0.38);
      col += (hash(vUv * vec2(900.0, 650.0) + fract(time) * 13.0) - 0.5) * 0.035 * strength * (0.35 + 0.65 * smoothstep(0.0, 0.3, l) * (1.0 - smoothstep(0.6, 1.0, l)));
      gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
    }`
};
// v70 — the last pass, all in one: the grade, the ink and paper of v64, and the engraving. The tooth of the paper
// and the points of the burin come from one small texture instead of being worked out for every pixel.
const PAPER_TEX = (() => {
  const n = 256, d = new Uint8Array(n * n * 4), A = new Float32Array(n * n), hsh = (x, y, k) => { const v = Math.sin(((x % n + n) % n) * 127.1 + ((y % n + n) % n) * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
  const val = (x, y, c, k) => { const w = n / c, i = Math.floor(x / c), j = Math.floor(y / c), f = (t) => t * t * (3 - 2 * t), u = f(x / c - i), v = f(y / c - j), q = (a, b) => hsh((a + w) % w, (b + w) % w, k); return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; d[i] = 255 * (val(x, y, 4, 1) * .6 + val(x, y, 16, 2) * .4); d[i + 1] = 255 * val(x, y, 32, 3); d[i + 2] = 255 * hsh(x, y, 4); d[i + 3] = 255 * hsh(x, y, 5); }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
})();
const FinalShader = {
  uniforms: { tDiffuse: { value: null }, tPaper: { value: PAPER_TEX }, res: { value: new THREE.Vector2(1280, 720) }, time: { value: 0 }, strength: { value: .9 }, grade: { value: .6 }, smear: { value: 0 }, earth: { value: 0 }, inkGain: { value: 2.6 }, amount: { value: .1 }, scene: { value: 0 }, engrave: { value: 0 }, lift: { value: 1 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `
    varying vec2 vUv; uniform sampler2D tDiffuse; uniform sampler2D tPaper; uniform vec2 res; uniform float time; uniform float strength; uniform float grade; uniform float earth; uniform float amount; uniform float scene; uniform float engrave; uniform float inkGain; uniform float lift;
    float lum(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
    float at(vec2 o){ return lum(texture2D(tDiffuse, vUv + o).rgb); }
    void main(){
      vec2 px = 1.0 / res, P = vUv * res; float r = length(vUv - 0.5);
      vec4 pap = texture2D(tPaper, P / 256.0), big = texture2D(tPaper, P / 900.0);
      vec3 raw = texture2D(tDiffuse, vUv).rgb, col = raw;
      // a shoulder: what is brighter than the scale is pressed back into it and goes a little to cream
      float m = max(col.r, max(col.g, col.b)), sh = m < 0.55 ? m : 0.55 + 0.40 * (1.0 - exp(-(m - 0.55) / 1.1));
      col *= sh / max(m, 0.0001);
      col = mix(col, sh * (col.r > col.b ? vec3(1.0, 0.80, 0.54) : vec3(0.93, 0.97, 1.0)), smoothstep(0.7, 3.2, m) * 0.6);
      // the lower middle opened up: the dark stays dark, but a face at the edge of a lamp can be read
      { float q = max(col.r, max(col.g, col.b)); col *= mix(1.0, pow(max(q, 0.0004), -0.24) * 0.95, lift * (1.0 - smoothstep(0.45, 0.95, q))); }
      // a lamp at night is amber, not red: brown under it keeps its green. What is really red (blood) is left alone
      { float gr = col.g / max(col.r, 0.0004), k = smoothstep(0.22, 0.36, gr) * step(col.b, col.g) * 0.62; col = mix(col, vec3(col.r * 0.97, max(col.g, col.r * 0.64), max(col.b, col.r * 0.40)), k); }
      float l = lum(col), warm = smoothstep(0.02, 0.22, col.r - col.b);
      vec3 lead = mix(vec3(l), col, mix(0.62, 0.68, earth)) * mix(vec3(0.95, 1.0, 1.03), vec3(1.04, 1.0, 0.88), earth);
      col = mix(col, lead, grade * (1.0 - warm * 0.75));
      col += mix(vec3(0.003, 0.007, 0.010), vec3(0.009, 0.008, 0.005), earth) * (1.0 - smoothstep(0.0, 0.25, l)) * grade;
      // ink and wash: faint in play, strong in a scene
      if (amount > 0.01) {
        float s = 1.0 + 0.6 * big.g, tl = at(px * s * vec2(-1.0, 1.0)), tr = at(px * s * vec2(1.0, 1.0)), bl = at(px * s * vec2(-1.0, -1.0)), br = at(px * s * vec2(1.0, -1.0));
        float edge = smoothstep(0.05, 0.24, length(vec2(tr + br - tl - bl, tl + tr - bl - br))) * (0.55 + 0.45 * step(0.3, big.r)), l2 = lum(col);
        float wound = smoothstep(0.08, 0.2, col.r - max(col.g, col.b) * 1.35) * smoothstep(0.07, 0.16, col.r);
        col = mix(col, mix(mix(vec3(l2), col, 0.45) * vec3(1.03, 0.98, 0.9), col * vec3(1.12, 0.92, 0.9), wound), amount);
        col *= 1.0 - smoothstep(0.55, 0.0, l2) * (pap.r - 0.5) * 0.16 * amount; col = mix(col, col * (0.86 + 0.28 * pap.r), amount * 0.5);
        col = mix(col, vec3(0.05, 0.04, 0.036), edge * amount * 0.7);
        float smoke = smoothstep(0.34, 0.8, r + (big.g - 0.5) * 0.16); col = mix(col, vec3(0.03, 0.025, 0.022), smoke * amount * (0.42 + scene * 0.3));
      }
      // the engraving: white paper, black ink, no grey. Points where the light thins out, lines of the burin where it
      // turns, solid black where there is none; of the colours only what is wet stays
      if (engrave > 0.005) {
        float g = pow(clamp(lum(raw) * inkGain, 0.0, 1.0), 0.5), gx = at(vec2(px.x * 2.0, 0.0)) - at(vec2(-px.x * 2.0, 0.0)), gy = at(vec2(0.0, px.y * 2.0)) - at(vec2(0.0, -px.y * 2.0));
        g = clamp(g + (g - 0.45) * 0.7 - clamp(length(vec2(gx, gy)) * 5.0, 0.0, 0.5) * 0.7, 0.0, 1.0);
        float cell = max(2.6, res.y / 300.0); vec2 q = P / cell, id = floor(q), jit = texture2D(tPaper, (id + 0.5) / 256.0).ba; float d = length(fract(q) - 0.5 - (jit - 0.5) * 0.55);
        float dots = smoothstep(-0.09, 0.09, d - sqrt(max(0.0, 1.0 - g)) * 0.74);
        vec2 dir = normalize(vec2(-gy, gx) + vec2(0.0006, 0.0004)); float w = abs(fract(dot(P, vec2(-dir.y, dir.x)) / (cell * 1.25) + big.r * 1.2) - 0.5) * 2.0, lines = smoothstep(-0.14, 0.14, w - (1.0 - g) * 1.18);
        float k = mix(dots, lines, smoothstep(0.012, 0.07, length(vec2(gx, gy)))); k *= smoothstep(0.035, 0.1, g); 
        vec3 ink = mix(vec3(0.028, 0.024, 0.024), vec3(0.90, 0.875, 0.82) * (0.93 + 0.1 * pap.r), k);
        float wet = smoothstep(0.02, 0.09, raw.r - max(raw.g, raw.b) * (inkGain < 2.0 ? 2.8 : 3.6)); ink = mix(ink, vec3(0.42, 0.022, 0.018) * (0.35 + 0.95 * k), wet * 0.8);
        col = mix(col, ink, engrave);
      }
      col *= mix(1.0, smoothstep(1.0, 0.25, r), grade * 0.42);
      float n = texture2D(tPaper, P / 256.0 + vec2(fract(time * 7.13), fract(time * 3.77))).b - 0.5; l = lum(col);
      col += n * 0.042 * strength * (1.0 - engrave) * (0.35 + 0.65 * smoothstep(0.0, 0.3, l) * (1.0 - smoothstep(0.6, 1.0, l)));
      gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
    }`
};
// both names point at the one pass when merged: the loop sets time/strength on one and time/grade/smear on the other
const glitchPass = new ShaderPass(FX_CLASSIC ? GlitchShader : FinalShader);
composer.addPass(glitchPass);
const baconPass = FX_CLASSIC ? new ShaderPass(BaconShader) : glitchPass;
if (FX_CLASSIC) composer.addPass(baconPass);
// v64 — the art direction: hand-inked outlines, watercolour and charcoal on toothy paper, a smoky
// vignette that goes pink-white in cutscenes, and a muted palette in which red is kept for wounds only.
// amount: how much of the picture is drawn (a little in play, more in cutscenes and in violence).
const InkShader = {
  uniforms: { tDiffuse: { value: null }, res: { value: new THREE.Vector2(1280, 720) }, amount: { value: .4 }, scene: { value: 0 }, time: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `
    varying vec2 vUv; uniform sampler2D tDiffuse; uniform vec2 res; uniform float amount; uniform float scene; uniform float time;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x), mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x), f.y); }
    float lum(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
    void main(){
      float a = amount; vec2 px = 1.0 / res;
      // the wash bleeds a little: the sample point wanders with the paper
      float paper = noise(vUv * res / 3.0) * 0.6 + noise(vUv * res / 11.0) * 0.4;
      vec2 wob = (vec2(noise(vUv * 40.0 + 3.1), noise(vUv * 40.0 - 7.7)) - 0.5) * px * 2.5 * a;
      vec3 col = texture2D(tDiffuse, vUv + wob).rgb;
      // ink: a Sobel on luminance, the line thickened and broken like a dip pen
      float s = 1.0 + 0.6 * noise(vUv * 90.0);
      float tl = lum(texture2D(tDiffuse, vUv + px * s * vec2(-1.0, 1.0)).rgb), tc = lum(texture2D(tDiffuse, vUv + px * s * vec2(0.0, 1.0)).rgb), tr = lum(texture2D(tDiffuse, vUv + px * s * vec2(1.0, 1.0)).rgb);
      float ml = lum(texture2D(tDiffuse, vUv + px * s * vec2(-1.0, 0.0)).rgb), mr = lum(texture2D(tDiffuse, vUv + px * s * vec2(1.0, 0.0)).rgb);
      float bl = lum(texture2D(tDiffuse, vUv + px * s * vec2(-1.0, -1.0)).rgb), bc = lum(texture2D(tDiffuse, vUv + px * s * vec2(0.0, -1.0)).rgb), br = lum(texture2D(tDiffuse, vUv + px * s * vec2(1.0, -1.0)).rgb);
      float gx = -tl - 2.0 * ml - bl + tr + 2.0 * mr + br, gy = -tl - 2.0 * tc - tr + bl + 2.0 * bc + br;
      float edge = smoothstep(0.08, 0.32, length(vec2(gx, gy))) * (0.55 + 0.45 * step(0.28, noise(vUv * vec2(180.0, 140.0))));
      float l = lum(col), mx = max(col.r, max(col.g, col.b)), mn = min(col.r, min(col.g, col.b));
      // red is for wounds: a saturated, lit red keeps its colour; every other colour is drawn down to umber and slate
      float wound = smoothstep(0.08, 0.2, col.r - max(col.g, col.b) * 1.35) * smoothstep(0.07, 0.16, col.r);
      vec3 muted = mix(vec3(l), col, 0.38) * vec3(1.03, 0.98, 0.9);
      vec3 c = mix(col, mix(muted, col * vec3(1.12, 0.92, 0.9), wound), a);
      // watercolour: the darks pool, the edges of the washes darken, the paper shows through the lights
      float pool = smoothstep(0.55, 0.0, l) * (paper - 0.5) * 0.16;
      c *= 1.0 - pool * a;
      c = mix(c, c * (0.86 + 0.28 * paper), a * 0.5);
      c = mix(c, vec3(0.93, 0.9, 0.84), smoothstep(0.72, 1.0, l) * a * 0.22 * paper);
      // charcoal in the shadows: grain, not black
      float charcoal = smoothstep(0.22, 0.0, l) * (noise(vUv * res / 1.6) - 0.5) * 0.06;
      c += charcoal * a;
      // the ink line, brown-black, over everything
      c = mix(c, vec3(0.06, 0.045, 0.04), edge * a * 0.78);
      // the smoky vignette; in a cutscene it goes pink-white, like the light in the drawings
      vec2 q = vUv - 0.5; float r = length(q * vec2(1.15, 1.0));
      float smoke = smoothstep(0.32, 0.78, r + (noise(vUv * 5.0 + time * 0.05) - 0.5) * 0.16);
      vec3 haze = mix(vec3(0.05, 0.04, 0.035), vec3(0.93, 0.86, 0.84), scene * 0.55);
      c = mix(c, haze, smoke * a * (0.42 + scene * 0.25));
      gl_FragColor = vec4(c, 1.0);
    }`
};
const inkPass = FX_CLASSIC ? new ShaderPass(InkShader) : glitchPass; if (FX_CLASSIC) composer.addPass(inkPass);
const INK = { v: .1, e: 0, want: 0 };   // e: how far the picture has turned to engraving, want: how far a scene asks for
function engrave(k, cut = false, gain = 2.6) { INK.want = k; if (k) INK.gain = gain; if (cut) INK.e = k; }   // cut: at once, on a change of shot
const fleshPass = new ShaderPass(FleshShader); fleshPass.enabled = false; composer.addPass(fleshPass);
// v50 — P-FRAMES. What SATRAGNOSIUM does to the eye: the picture stops refreshing in blocks, as a damaged
// video stream does when the keyframes are lost and only the motion (P-frame) data keeps coming: old pixels
// stay where they were and are dragged along with every turn of the head, colours tear, and noise
// eats the blocks. A feedback buffer holds the previous output; each 1/40-of-the-screen block either
// refreshes from the new frame or keeps the old one, pushed along the camera's motion.
class MoshPass extends Pass {
  constructor() {
    super(); this.amount = 0; this.motion = new THREE.Vector2(); this.time = 0;
    const o = { type: THREE.HalfFloatType }; this.rt = [new THREE.WebGLRenderTarget(4, 4, o), new THREE.WebGLRenderTarget(4, 4, o)]; this.i = 0;
    this.mat = new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, tPrev: { value: null }, amount: { value: 0 }, motion: { value: this.motion }, time: { value: 0 }, grid: { value: new THREE.Vector2(40, 23) } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `uniform sampler2D tDiffuse; uniform sampler2D tPrev; uniform float amount; uniform vec2 motion; uniform float time; uniform vec2 grid; varying vec2 vUv;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        void main(){
          vec2 b = floor(vUv * grid), f = vec2(floor(time * 9.0));
          float keep = step(1.0 - amount * 0.92, h(b + f * 0.37));                 // this block missed its refresh
          vec2 mv = motion * (0.6 + 1.4 * h(b + 3.1)) + (vec2(h(b + f), h(b - f)) - 0.5) * 0.004 * amount;   // and slides with the motion
          vec3 now = texture2D(tDiffuse, vUv).rgb, old = texture2D(tPrev, clamp(vUv - mv, 0.0, 1.0)).rgb;
          vec3 col = mix(now, old, keep * clamp(amount * 1.15, 0.0, 0.985));
          float tear = step(0.985 - amount * 0.05, h(vec2(b.y, f.x)));               // a row of blocks in the wrong colour plane
          col = mix(col, vec3(col.g, col.b, col.r) * vec3(1.2, 0.8, 1.1), tear * amount * 0.7);
          col += (h(vUv * vec2(640.0, 360.0) + time * 31.0) - 0.5) * 0.18 * amount;   // and noise
          col = mix(col, floor(col * 6.0) / 6.0, step(0.93, h(b + f * 1.7)) * amount);   // quantised blocks
          gl_FragColor = vec4(col, 1.0); }` });
    this.quad = new FullScreenQuad(this.mat);
  }
  setSize(w, h) { this.rt.forEach(r => r.setSize(w, h)); }
  render(renderer, writeBuffer, readBuffer) {
    const u = this.mat.uniforms, src = this.rt[this.i], dst = this.rt[1 - this.i];
    u.tDiffuse.value = readBuffer.texture; u.tPrev.value = src.texture; u.amount.value = this.amount; u.time.value = this.time;
    renderer.setRenderTarget(dst); this.quad.render(renderer);                       // the frame as it will be remembered
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); if (this.clear) renderer.clear(); this.quad.render(renderer);
    this.i = 1 - this.i;
  }
}
const moshPass = new MoshPass(); moshPass.enabled = false; composer.addPass(moshPass);
const MOSH = { v: 0, target: 0, until: 0, q: new THREE.Quaternion(), e0: null };
function mosh(amount = .6, sec = 6) { MOSH.target = Math.max(MOSH.target, amount); MOSH.until = Math.max(MOSH.until, elapsed + sec); }
function updateMosh(dt) {
  if (elapsed > MOSH.until) MOSH.target = Math.max(0, MOSH.target - dt * .12);
  MOSH.v += (MOSH.target - MOSH.v) * Math.min(1, dt * 1.5);
  const on = MOSH.v > .01 && !LOW_STRAIN; if (on && !moshPass.enabled) { const s = renderer.getDrawingBufferSize(new THREE.Vector2()); moshPass.setSize(s.x, s.y); }
  moshPass.enabled = on; if (!on) return;
  camera.getWorldQuaternion(MOSH.q); const e = new THREE.Euler().setFromQuaternion(MOSH.q, 'YXZ');
  if (MOSH.e0) { let dy = e.y - MOSH.e0.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); moshPass.motion.set(-dy * .55, (e.x - MOSH.e0.x) * .55); } MOSH.e0 = e;
  moshPass.amount = MOSH.v; moshPass.time = elapsed;
}
// v60: the fish-eye is gone. Things that used to pulse the lens now do nothing to it: the frame holds.
function fishPulse() {}
function updateFish() {}
// v61 — ?prof: what each pass costs on this machine's GPU (EXT_disjoint_timer_query_webgl2, desktop Chrome
// and Edge; Firefox and Safari do not expose it, and then only the frame rate is shown). Shadow maps are
// timed apart from the scene they are drawn for. The numbers are milliseconds per frame, averaged over half
// a second; a pass that is switched off costs nothing and is listed as 0.
const PROF = (() => {
  if (!PROF_ON) return null;
  const gl = renderer.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const el = document.createElement('div'); el.id = 'prof-overlay';
  el.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99;font:11px/1.4 "IBM Plex Mono",monospace;color:#e2ddd0;background:rgba(0,0,0,.74);padding:7px 10px;white-space:pre;pointer-events:none';
  document.body.appendChild(el);
  const names = new Map([[bokeh, FX_CLASSIC ? 'Bokeh' : 'Lente (DoF)'], [bloom, 'Bloom'], [glitchPass, FX_CLASSIC ? 'Glitch' : 'Glitch+Bacon'], [fleshPass, 'Flesh'], [moshPass, 'Mosh']]);
  if (FX_CLASSIC) names.set(baconPass, 'Bacon');
  const order = ['Scena', 'Ombre', ...composer.passes.map(p => names.get(p)).filter(Boolean)];
  const pending = [], sum = {}, stack = []; let active = null, frames = 0, cpu = 0, shown = performance.now();
  const begin = (n) => { if (!ext) return; const q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); pending.push({ q, n }); active = n; };
  const end = () => { if (!ext || !active) return; gl.endQuery(ext.TIME_ELAPSED_EXT); active = null; };
  const push = (n) => { const prev = active; end(); stack.push(prev); begin(n); };
  const pop = () => { end(); const prev = stack.pop(); if (prev) begin(prev); };
  for (const p of composer.passes) { const n = p instanceof RenderPass ? 'Scena' : names.get(p); if (!n) continue; const f = p.render.bind(p); p.render = (...a) => { push(n); f(...a); pop(); }; }
  { const sm = renderer.shadowMap, f = sm.render.bind(sm); sm.render = (...a) => { if (!sm.needsUpdate) return f(...a); push('Ombre'); f(...a); pop(); }; }
  return {
    frame(cpuMs) {
      frames++; cpu += cpuMs;
      if (ext) { const disjoint = gl.getParameter(ext.GPU_DISJOINT_EXT);
        while (pending.length && gl.getQueryParameter(pending[0].q, gl.QUERY_RESULT_AVAILABLE)) { const { q, n } = pending.shift(); if (!disjoint) sum[n] = (sum[n] || 0) + gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(q); }
        if (pending.length > 600) pending.splice(0, pending.length - 600).forEach(x => gl.deleteQuery(x.q)); }
      const now = performance.now(); if (now - shown < 500) return;
      const k = 1 / frames, fps = frames * 1000 / (now - shown), db = renderer.getDrawingBufferSize(new THREE.Vector2());
      let total = 0; const rows = order.map(n => { const v = (sum[n] || 0) * k; total += v; return n.padEnd(14) + v.toFixed(2).padStart(7); });
      el.textContent = `EFFETTI ${FX_CLASSIC ? 'classic (v60)' : 'v61'} · ${db.x}×${db.y}\n` + (ext ? `GPU ms/frame\n${rows.join('\n')}\n${'TOTALE GPU'.padEnd(14)}${total.toFixed(2).padStart(7)}\n` : 'timer GPU non disponibile qui\n') + `${'CPU loop'.padEnd(14)}${(cpu * k).toFixed(2).padStart(7)}\n${'FPS'.padEnd(14)}${fps.toFixed(0).padStart(7)}`;
      frames = 0; cpu = 0; shown = now; for (const n in sum) sum[n] = 0;
    }
  };
})();

// -----------------------------------------------------------------------------
// Procedural materials and geometry
// -----------------------------------------------------------------------------
function noiseTexture(kind = 'plaster', seed = 1, size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  let s = seed >>> 0;
  const rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const base = kind === 'concrete' ? [93, 96, 91] : kind === 'wood' ? [69, 52, 38] : kind === 'rust' ? [82, 49, 37] : [112, 112, 103];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const n = (rand() - 0.5) * (kind === 'wood' ? 52 : 72);
      const streak = kind === 'wood' ? Math.sin(y * 0.11 + rand() * 3) * 12 : 0;
      const stain = (rand() > 0.992 ? -40 : 0) + (rand() > 0.997 ? 34 : 0);
      img.data[i] = Math.max(0, Math.min(255, base[0] + n + streak + stain));
      img.data[i + 1] = Math.max(0, Math.min(255, base[1] + n + streak * 0.75 + stain));
      img.data[i + 2] = Math.max(0, Math.min(255, base[2] + n + streak * 0.5 + stain));
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  // Layered damp blooms, mineral tide marks and soot: deliberately irregular, never clean tiling.
  for(let k=0;k<95;k++){const x=rand()*size,y=rand()*size,r=2+rand()*30;ctx.beginPath();ctx.fillStyle=`rgba(${kind==='rust'?68:24},${kind==='rust'?34:29},${kind==='rust'?20:24},${.025+rand()*.075})`;ctx.ellipse(x,y,r,r*(.25+rand()),rand()*3.14,0,Math.PI*2);ctx.fill();}
  for(let k=0;k<700;k++){const x=rand()*size,y=rand()*size;ctx.fillStyle=rand()>.5?'rgba(8,9,8,.16)':'rgba(205,198,177,.08)';ctx.fillRect(x,y,1+rand()*2,1+rand()*2);}
  // Fine cracks, plaster scars and wood grain are baked into the albedo.
  if (kind !== 'wood') {
    ctx.globalAlpha = 0.23; ctx.strokeStyle = '#151513'; ctx.lineWidth = 1;
    for (let n = 0; n < 22; n++) {
      let x = rand() * size, y = rand() * size;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let j = 0; j < 6; j++) { x += (rand() - 0.5) * 26; y += 5 + rand() * 24; ctx.lineTo(x, y); }
      ctx.stroke();
    }
  } else {
    ctx.globalAlpha = 0.12; ctx.strokeStyle = '#d2b48d';
    for (let i = 0; i < 35; i++) { const y = rand() * size; ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(size * .3, y - 8, size * .6, y + 12, size, y + rand() * 6); ctx.stroke(); }
  }
  const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}
function brickTexture(seed = 211, size = 512) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'); let state = seed >>> 0;
  const rand = () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 4294967296; };
  x.fillStyle = '#292824'; x.fillRect(0, 0, size, size);
  const brickW = 92, brickH = 37, mortar = 6;
  for (let row = 0; row < Math.ceil(size / (brickH + mortar)); row++) {
    const offset = row % 2 ? -brickW / 2 : 0;
    for (let col = -1; col < Math.ceil(size / brickW) + 1; col++) {
      const xx = col * brickW + offset + mortar / 2, yy = row * (brickH + mortar) + mortar / 2;
      const tone = Math.floor(55 + rand() * 42);
      x.fillStyle = `rgb(${tone+27},${tone+7},${tone-3})`;
      x.fillRect(xx, yy, brickW - mortar, brickH - mortar);
      x.fillStyle = 'rgba(7,8,7,.26)'; x.fillRect(xx, yy + brickH - mortar - 3, brickW - mortar, 3);
      x.fillStyle = 'rgba(202,174,143,.10)'; x.fillRect(xx + 4, yy + 3, brickW - mortar - 8, 2);
      for (let n=0;n<9;n++) { x.fillStyle = rand()>.5?'rgba(8,8,7,.15)':'rgba(220,190,150,.07)'; x.fillRect(xx+rand()*(brickW-mortar),yy+rand()*(brickH-mortar),1+rand()*5,1+rand()*2); }
    }
  }
  for (let i=0;i<600;i++) { x.fillStyle=rand()>.5?'rgba(0,0,0,.12)':'rgba(200,190,170,.06)'; x.fillRect(rand()*size,rand()*size,1+rand()*3,1+rand()*2); }
  const t = new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; t.repeat.set(2.4,1.1); return t;
}
// Photographic PBR sets (CC0, Poly Haven / ambientCG — see ASSET_CREDITS.md). Boxes get world-scaled
// UVs (see addBox), so one repeat of these textures covers roughly 2.2 metres everywhere.
const PBR = (name, rep = 1, color = true) => photoTexture(`assets/textures/${name}.jpg`, rep, color);
const TEX = {
  concrete: noiseTexture('concrete', 17), plaster: photoTexture('assets/textures/plaster03-diff.jpg', 1), wood: photoTexture('assets/textures/planks-diff.jpg', 1),
  rust: PBR('rust-diff'), road: noiseTexture('concrete', 107), brick: PBR('brick-diff', 1.4), grass: grassTexture(), metal: metalTexture(),
  plasterN: PBR('plaster03-nor', 1, false), brickN: PBR('brick-nor', 1.4, false), rustN: PBR('rust-nor', 1, false),
  planks: PBR('planks-diff'), planksN: PBR('planks-nor', 1, false), darkwood: PBR('darkwood-diff'), darkwoodN: PBR('darkwood-nor', 1, false),
  stone: PBR('stone-diff', 1.6), stoneN: PBR('stone-nor', 1.6, false), cobble: PBR('cobble-diff', 1.3), cobbleN: PBR('cobble-nor', 1.3, false),
  bronze: PBR('bronze-diff'), bronzeN: PBR('bronze-nor', 1, false), marble: PBR('marble-diff'),
  ruinWall: PBR('bricksplaster-diff'), ruinWallN: PBR('bricksplaster-nor', 1, false), oldPlaster: PBR('plaster03-diff')
};

// Archival photo fragments: Wikimedia Commons files marked public domain / PD-Art.
// The browser loads these at runtime; the images are not copied into the repository.
const PHOTO_ARCHIVE = {
  oldman: {
    url: 'https://upload.wikimedia.org/wikipedia/commons/1/17/Old_man_sitting_portrait.jpg',
    page: 'https://commons.wikimedia.org/wiki/File:Old_man_sitting_portrait.jpg',
    credit: 'Charles R. Savage / Harold B. Lee Library collection; public-domain photograph (photographer died 1909).',
    face: [.415,.205,.205,.185], mode: 'dark'
  },
  woman: {
    url: 'https://upload.wikimedia.org/wikipedia/commons/6/62/Portrait_of_a_woman_seated%2C_ca_1900_%28BOYD%2BBRAAS_152%29.jpg',
    page: 'https://commons.wikimedia.org/wiki/File:Portrait_of_a_woman_seated,_ca_1900_(BOYD+BRAAS_152).jpg',
    credit: 'George H. Braas, ca. 1900; public domain (photographer died 1914).',
    face: [.365,.105,.285,.205], mode: 'light'
  },
  elder: {
    url: 'https://upload.wikimedia.org/wikipedia/commons/f/f6/Photograph_of_an_unknown_elderly_woman_seated_in_a_chair%2C_1915_July_8_-_DPLA_-_a4514cc231ec6c8a825be296c0879ce4.jpg',
    page: 'https://commons.wikimedia.org/wiki/File:Photograph_of_an_unknown_elderly_woman_seated_in_a_chair,_1915_July_8_-_DPLA_-_a4514cc231ec6c8a825be296c0879ce4.jpg',
    credit: 'Unknown photographer, 8 July 1915; DPLA / Wikimedia Commons, public domain in the United States.',
    face: [.385,.285,.235,.155], mode: 'light'
  },
  roomwoman: {
    url: 'https://upload.wikimedia.org/wikipedia/commons/5/58/Charles_Henry_Currier_01945v.jpg',
    page: 'https://commons.wikimedia.org/wiki/File:Charles_Henry_Currier_01945v.jpg',
    credit: 'Charles Henry Currier, ca. 1890–1900; Library of Congress source, public-domain photograph.',
    face: [.495,.385,.095,.155], mode: 'light'
  },
  man: {
    url: 'https://upload.wikimedia.org/wikipedia/commons/8/82/Full-length_portrait_of_a_man_LCCN2006689630.jpg',
    page: 'https://commons.wikimedia.org/wiki/File:Full-length_portrait_of_a_man_LCCN2006689630.jpg',
    credit: 'Library of Congress, LCCN 2006689630; 19th-century portrait, public domain / no known publication restrictions.',
    face: [.415,.265,.185,.16], mode: 'light'
  }
};
const PHOTO_IMAGES = {};
const photoNPCs = [];
const evidenceRefreshers = [];
function makeFaceCanvas(image, spec) {
  const c=document.createElement('canvas'); c.width=256; c.height=320; const ctx=c.getContext('2d');
  const [x,y,w,h]=spec.face; ctx.save(); ctx.filter='grayscale(100%) contrast(1.28) brightness(.86) sepia(12%)';
  ctx.drawImage(image,x*image.width,y*image.height,w*image.width,h*image.height,0,0,256,320); ctx.restore();
  const d=ctx.getImageData(0,0,256,320);
  for(let i=0;i<d.data.length;i+=4){ const l=(d.data[i]+d.data[i+1]+d.data[i+2])/3; const v=Math.max(0,Math.min(1,(l-18)/220)); d.data[i]=Math.min(255,d.data[i]*.88+20); d.data[i+1]=Math.min(255,d.data[i+1]*.83+13); d.data[i+2]=Math.min(255,d.data[i+2]*.78+7); d.data[i+3]=Math.round(255*Math.min(1,v*1.7)); }
  ctx.putImageData(d,0,0); ctx.globalCompositeOperation='destination-in'; ctx.beginPath(); ctx.ellipse(128,160,119,153,0,0,Math.PI*2); ctx.fill();
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t;
}
function refreshPhotoNPC(npc){const key=npc.photoKey,image=PHOTO_IMAGES[key];if(!image)return;const spec=PHOTO_ARCHIVE[key];try{const face=makeFaceCanvas(image,spec);npc.photoFace.material.map?.dispose?.();npc.photoFace.material.map=face;npc.photoFace.material.needsUpdate=true;npc.photoFace.visible=!npc.isFirst;}catch(err){npc.photoFace.visible=false;console.warn('Could not crop archival face:',key,err);}}

function profileForNPC(name,variant){
 const n=(name||'').toLowerCase();
 if(['ines','anna','marta','vanda','ada','mirella','teresa','livia','woman by the canal','the widow'].some(v=>n.includes(v)))return 'woman';
 if(n.includes('father remo')||n.includes('don remo')||n.includes('the first')||n.includes('the first')||n.includes('dario')||n.includes('sergio')||n.includes('pino')||n.includes('franco')||n.includes('walter')||n.includes('gabri')||n.includes('elio'))return 'man';
 if(n.includes('ottavio'))return 'man';   // v59: forty-one, not old
 if(n.includes('the coat'))return 'oldman';
 return variant===0?'woman':'oldman';
}

Object.entries(PHOTO_ARCHIVE).forEach(([key,spec])=>{
  const img=new Image(); img.crossOrigin='anonymous'; img.decoding='async';
  img.onload=()=>{PHOTO_IMAGES[key]=img; photoNPCs.filter(n=>n.photoKey===key).forEach(refreshPhotoNPC); evidenceRefreshers.forEach(fn=>fn());};
  img.onerror=()=>console.warn('Archival photo could not be loaded:', key, spec.url);
  img.src=spec.url;
} );
function mat(color, rough = .92, options = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: options.metalness ?? 0.02, map: options.map || null,
    normalMap: options.normalMap || null, bumpMap: options.normalMap ? null : (options.map || null), bumpScale: options.bumpScale ?? 0.075,
    emissive: options.emissive || 0x000000, emissiveIntensity: options.emissiveIntensity || 0, side: options.side || THREE.FrontSide });
  if (options.normalMap) m.normalScale.set(options.normalScale ?? .9, options.normalScale ?? .9);
  return m;
}
const M = {
  grass: mat(0x80693c, 1, { map: TEX.grass }), ground: mat(0x85745f, 1, { map: TEX.concrete }), asphalt: mat(0x3d352c, 1, { map: TEX.road }), wall: mat(0x8a877b, 1, { map: TEX.plaster, normalMap: TEX.plasterN, normalScale: .7 }),
  darkWall: mat(0x66665f, 1, { map: TEX.plaster, normalMap: TEX.plasterN, normalScale: .8 }), wood: mat(0x806650, .9, { map: TEX.wood }), darkWood: mat(0x5a4636, .82, { map: TEX.darkwood, normalMap: TEX.darkwoodN, normalScale: .6 }),
  rust: mat(0x9a7a68, .9, { map: TEX.rust, normalMap: TEX.rustN, metalness: .25 }), brick: mat(0xa08878, 1, { map: TEX.brick, normalMap: TEX.brickN }), black: mat(0x101210, 1), metal: mat(0x4a4e4c, .62, { metalness: .5, map: TEX.metal }),
  floor: mat(0x8c7660, .86, { map: TEX.planks, normalMap: TEX.planksN, normalScale: .8 }), stone: mat(0xb2ada0, .96, { map: TEX.stone, normalMap: TEX.stoneN }),
  cobble: mat(0x9c978c, .95, { map: TEX.cobble, normalMap: TEX.cobbleN }), marble: mat(0xd8d2c4, .38, { map: TEX.marble }),
  bronze: mat(0xb19a78, .42, { map: TEX.bronze, normalMap: TEX.bronzeN, metalness: .85 }), iron: mat(0x1b1c1b, .55, { metalness: .7 }),
  ruinWall: mat(0x8f877a, 1, { map: TEX.ruinWall, normalMap: TEX.ruinWallN, normalScale: 1.1 }), oldPlaster: mat(0x8a8475, 1, { map: TEX.oldPlaster, normalMap: TEX.plasterN }),
  skin: mat(0x655b51, 1, { map: TEX.plaster, bumpScale: .035 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x9aa4a0, roughness: .22, metalness: .15, transparent: true, opacity: .23 }),
  blood: mat(0x3b090b, .5, { emissive: 0x250000, emissiveIntensity: .24 }),
  gold: mat(0x8c7148, .5, { metalness: .62 }),
  warmLight: mat(0x332112, .35, { emissive: 0xffb65c, emissiveIntensity: 2.4 }),
  clue: mat(0x9e8152, .65, { emissive: 0x6e4c27, emissiveIntensity: .48 })
};
const CLUE_TEXTURE = new THREE.TextureLoader().load('./assets/inspiration/clue.png', texture => {
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
}, undefined, error => console.warn('Could not load clue artwork:', error));
// Box UVs are rescaled to world size so photographic textures keep a constant density
// instead of stretching one image across a 30-metre wall or squeezing it into a 5 cm plank.
const UV_METRES = 2.2;
function worldBox(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / UV_METRES, uv.getY(i) * dims[f][1] / UV_METRES); }
  return g;
}
function addBox(group, x, y, z, w, h, d, material, options = {}) {
  const mesh = new THREE.Mesh(worldBox(w, h, d), material);
  mesh.position.set(x, y, z); mesh.castShadow = options.castShadow !== false; mesh.receiveShadow = options.receiveShadow !== false;
  if (options.rotation) mesh.rotation.set(...options.rotation);
  if (options.name) mesh.name = options.name;
  group.add(mesh); return mesh;
}
function addPlane(group, x, y, z, w, h, material, rotation = [-Math.PI / 2, 0, 0]) {
  const geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / UV_METRES, uv.getY(i) * h / UV_METRES);
  const mesh = new THREE.Mesh(geo, material); mesh.position.set(x, y, z); mesh.rotation.set(...rotation); mesh.receiveShadow = true; group.add(mesh); return mesh;
}
function addLight(group, color, intensity, distance, x, y, z, options = {}) {
  const light = new THREE.PointLight(color, intensity, distance, options.decay || 2);
  light.position.set(x, y, z); light.castShadow = !!options.shadow && !lowFx;
  if (light.castShadow) { light.shadow.mapSize.set(options.shadowSize || 512, options.shadowSize || 512); light.shadow.bias = -.002; light.shadow.normalBias = .03; light.shadow.radius = 4; light.shadow.camera.near = .1; light.shadow.camera.far = distance || 20; }
  group.add(light); return light;
}
// A lamp that actually exists in the world: bracket, glass, bulb and a warm (or cold) light that casts shadows.
const lampFlickers = [];
function addLamp(group, x, y, z, { color = 0xffb46a, intensity = 6, distance = 14, shadow = false, style = 'lantern', rotY = 0, flicker = .05, spot = null } = {}) {
  const root = new THREE.Group(); root.position.set(x, y, z); root.rotation.y = rotY; group.add(root);
  const iron = M.iron || mat(0x1b1c1b, .55, { metalness: .7 });
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0x222018, emissive: color, emissiveIntensity: 2.6, roughness: .4 });
  if (style === 'lantern') {
    // Wall lantern: arm from the wall, a four-sided cage with glass, a little roof.
    tubeBetween(root, [0, 0, 0], [0, .05, .42], .022, iron, 6);
    const cage = new THREE.Group(); cage.position.set(0, -.16, .42); root.add(cage);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const bar = new THREE.Mesh(new THREE.BoxGeometry(.025, .38, .025), iron); bar.position.set(sx * .11, 0, sz * .11); cage.add(bar); }
    const roof = new THREE.Mesh(new THREE.ConeGeometry(.2, .16, 4), iron); roof.rotation.y = Math.PI / 4; roof.position.y = .27; cage.add(roof);
    const base = new THREE.Mesh(new THREE.BoxGeometry(.25, .04, .25), iron); base.position.y = -.2; cage.add(base);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(.2, .34, .2), new THREE.MeshStandardMaterial({ color: 0xfff1d0, emissive: color, emissiveIntensity: .35, transparent: true, opacity: .35, roughness: .15 })); cage.add(glass);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(.045, 10, 8), bulbMat); bulb.position.y = -.02; cage.add(bulb);
    root.userData.lightPos = new THREE.Vector3(0, -.18, .42);
  } else if (style === 'post') {
    // Old street lamp: cast-iron pole with a swan-neck arm and an enamel shade.
    tubeBetween(root, [0, -y, 0], [0, 0, 0], .07, iron, 10);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(.13, .16, .5, 10), iron); collar.position.y = -y + .25; root.add(collar);
    const arm = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, -.1, 0), new THREE.Vector3(0, .25, .15), new THREE.Vector3(0, .25, .62), new THREE.Vector3(0, .12, .82)]), 16, .035, 7), iron); root.add(arm);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(.3, .2, 16, 1, true), mat(0x2b2f2c, .5, { metalness: .5, side: THREE.DoubleSide })); shade.position.set(0, .04, .82); root.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), bulbMat); bulb.position.set(0, -.04, .82); root.add(bulb);
    root.userData.lightPos = new THREE.Vector3(0, -.12, .82);
  } else if (style === 'pendant') {
    tubeBetween(root, [0, .9, 0], [0, .12, 0], .008, M.black, 4);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(.24, .18, 18, 1, true), mat(0x3a3d34, .6, { metalness: .4, side: THREE.DoubleSide })); shade.position.y = .05; root.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 8), bulbMat); bulb.position.y = -.02; root.add(bulb);
    root.userData.lightPos = new THREE.Vector3(0, -.08, 0);
  } else if (style === 'gothic') { addGothicLampParts(root, iron, bulbMat, color); } else { root.userData.lightPos = new THREE.Vector3(); }
  const lp = root.userData.lightPos; intensity *= 2.6;
  let light;
  if (spot) {
    light = new THREE.SpotLight(color, intensity, distance, spot.angle ?? .7, .55, 1.6); light.position.copy(lp); root.add(light);
    light.target.position.set(...(spot.target || [0, -5, 1])); root.add(light.target);
  } else { light = new THREE.PointLight(color, intensity, distance, 1.7); light.position.copy(lp); root.add(light); }
  light.castShadow = shadow && !lowFx;
  if (light.castShadow) { light.shadow.mapSize.set(spot ? 1024 : 512, spot ? 1024 : 512); light.shadow.bias = -.0015; light.shadow.normalBias = .035; light.shadow.radius = 3; light.shadow.camera.near = .2; light.shadow.camera.far = distance; }
  const entry = { light, base: intensity, flicker, bulb: bulbMat, phase: Math.random() * 10, k: 1 }; lampFlickers.push(entry);
  return { root, light, entry };
}
function updateLamps(t) {
  for (const l of lampFlickers) {
    if (!l.flicker) continue;
    const n = Math.sin(t * .0021 + l.phase) * .5 + Math.sin(t * .0137 + l.phase * 3) * .3 + (Math.random() < .004 ? -2.2 : 0);
    const k = Math.max(.15, 1 + n * l.flicker) * (l.k ?? 1);
    l.light.intensity = l.base * k; if (l.bulb) l.bulb.emissiveIntensity = 2.6 * k;
  }
}
function addFog(group, count, span, color = 0xd6d9d6, seed = 10) {
  const fogGroup = new THREE.Group(); group.add(fogGroup);
  const texCanvas = document.createElement('canvas'); texCanvas.width = texCanvas.height = 128;
  const ctx = texCanvas.getContext('2d'); const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255,255,255,.82)'); grad.addColorStop(.48, 'rgba(255,255,255,.24)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 128, 128);
  const fogTex = new THREE.CanvasTexture(texCanvas);
  const fogMaterial = new THREE.SpriteMaterial({ map: fogTex, color, transparent: true, opacity: .10, depthWrite: false });
  let s = seed;
  const rand = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  for (let i = 0; i < count; i++) {
    const sprite = new THREE.Sprite(fogMaterial);
    sprite.position.set((rand() - .5) * span, .4 + rand() * 4.2, (rand() - .5) * span);
    const sc = 9 + rand() * 24; sprite.scale.set(sc * (1.2 + rand()), sc * .58, 1); sprite.userData.phase = rand() * 6.28; fogGroup.add(sprite);
  }
  return fogGroup;
}
// a drop or a speck is round, even a hand's breadth from the eye
function dropTex() {
  const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 1, 16, 16, 15);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c);
}
function makeLabelTexture(text, width = 512, height = 128) {
  const c = document.createElement('canvas'); c.width = width; c.height = height; const x = c.getContext('2d');
  x.fillStyle = '#d2c8b3'; x.fillRect(0, 0, width, height); x.fillStyle = 'rgba(35,31,25,.16)';
  for (let i = 0; i < 2500; i++) { x.fillRect(Math.random() * width, Math.random() * height, 1 + Math.random() * 3, 1); }
  x.fillStyle = '#282722'; x.font = '22px monospace'; x.textAlign = 'center'; x.fillText(text, width / 2, height / 2 + 8);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function makeEvidenceCanvas(title, id, imageKey='oldman') {
  const c=document.createElement('canvas'); c.width=512; c.height=352; const ctx=c.getContext('2d');
  const draw=()=>{
    ctx.fillStyle='#b6a98e';ctx.fillRect(0,0,512,352);ctx.fillStyle='#27241e';ctx.fillRect(10,10,492,332);
    ctx.fillStyle='#c9bda2';ctx.fillRect(17,17,478,318);ctx.fillStyle='#24231f';ctx.font='bold 19px monospace';ctx.fillText('ARCHIVIO 14-B   /   ' + id.toUpperCase(),30,45);
    ctx.fillStyle='#39352e';ctx.font='16px serif';ctx.fillText(title.toUpperCase(),30,72);
    const img=PHOTO_IMAGES[imageKey];
    if(img){const ar=img.width/img.height;let sw=img.width,sh=img.height;if(ar>1.55){sw=img.height*1.55; }else if(ar<.64){sh=img.width/.64;} const sx=(img.width-sw)/2,sy=(img.height-sh)/2;ctx.save();ctx.filter='grayscale(100%) sepia(18%) contrast(1.2)';ctx.drawImage(img,sx,sy,sw,sh,30,88,205,190);ctx.restore();}
    else {ctx.fillStyle='#655b4b';ctx.fillRect(30,88,205,190);ctx.strokeStyle='#27241e';ctx.lineWidth=2;for(let i=0;i<7;i++){ctx.beginPath();ctx.moveTo(34,100+i*25);ctx.lineTo(230,96+i*25);ctx.stroke();}}
    ctx.fillStyle='#3d392f';ctx.font='14px monospace';ctx.fillText('UNDEVELOPED NEGATIVE',256,113);ctx.fillText('TIME: 03:17',256,143);ctx.fillText('DAMAGED EMULSION',256,173);
    ctx.strokeStyle='#29251f';ctx.lineWidth=1;for(let i=0;i<9;i++){ctx.beginPath();ctx.moveTo(256,200+i*12);ctx.lineTo(470-(i%3)*25,200+i*12);ctx.stroke();}
    ctx.fillStyle='rgba(50,35,25,.45)';ctx.font='italic 18px serif';ctx.fillText('do not look for too long',30,312);
    for(let i=0;i<1400;i++){ctx.fillStyle=Math.random()>.5?'rgba(25,20,12,.09)':'rgba(255,255,255,.10)';ctx.fillRect(Math.random()*512,Math.random()*352,1+Math.random()*2,1);}
  };draw();const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
  evidenceRefreshers.push(()=>{draw();t.needsUpdate=true;});return t;
}
function addClueMesh(group, pos, title, description, id, kind = 'paper', options = {}) {
  // pos is the point on the supporting surface (table top, floor, lectern); the object rests on it.
  const root = new THREE.Group(); root.position.copy(pos); group.add(root); let object;
  if (kind === 'paper') {
    object = new THREE.Mesh(new THREE.PlaneGeometry(.30, .21), new THREE.MeshStandardMaterial({ map: CLUE_TEXTURE, side: THREE.DoubleSide, roughness: .96, polygonOffset: true, polygonOffsetFactor: -2 }));
    object.rotation.x = -Math.PI / 2; object.rotation.z = -.12 + (id.length % 5) * .05; object.position.y = .004; object.receiveShadow = true;
  } else if (kind === 'fork') {
    object = new THREE.Group(); const steel = mat(0xb9b6ad, .25, { metalness: .9 });
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .07, 10), steel); stem.rotation.z = Math.PI / 2; stem.position.set(-.06, .006, 0); object.add(stem);
    const u = new THREE.Mesh(new THREE.TorusGeometry(.012, .0045, 6, 14, Math.PI), steel); u.rotation.set(-Math.PI / 2, 0, Math.PI / 2); u.position.set(-.025, .006, 0); object.add(u);
    for (const sz of [-1, 1]) { const tine = new THREE.Mesh(new THREE.BoxGeometry(.09, .006, .006), steel); tine.position.set(.02, .006, sz * .012); object.add(tine); }
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(.26, .16), mat(0x5c1f1c, 1)); cloth.rotation.x = -Math.PI / 2; cloth.position.y = .002; root.add(cloth);
    object.rotation.y = .3;
  } else if (kind === 'book') {
    object = new THREE.Group();
    const cover = roundedHousing(.24, .32, .035, .01, mat(0x3a2418, .85, { map: TEX.wood }), .006); cover.rotation.x = -Math.PI / 2; cover.position.y = .018; object.add(cover);
    const page = new THREE.Mesh(new THREE.PlaneGeometry(.21, .29), new THREE.MeshStandardMaterial({ map: CLUE_TEXTURE, roughness: .95 })); page.rotation.x = -Math.PI / 2; page.position.y = .037; object.add(page);
  } else if (kind === 'machine') {
    object = new THREE.Group();
    const body = roundedHousing(.26, .07, .19, .02, mat(0x2c2b28, .55), .008); body.rotation.x = -Math.PI / 2; body.position.y = .035; object.add(body);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(.12, .006, .08), mat(0x6d6a60, .3, { metalness: .4 })); lid.position.set(-.04, .073, 0); object.add(lid);
    const led = new THREE.Mesh(new THREE.SphereGeometry(.008, 8, 6), glow(0xff3b20, 2.2)); led.position.set(.09, .073, .06); object.add(led); root.userData.led = led;
    const cassette = new THREE.Mesh(new THREE.BoxGeometry(.05, .004, .032), mat(0x161616, .5)); cassette.position.set(-.04, .078, 0); object.add(cassette);
  } else if (kind === 'discman') {
    // v62: a portable CD player of the early 2000s: a round, flat, brushed-silver body, a smoked lid window over the
    // spindle, a small grey LCD and five buttons on the front edge, the earbud cable wound round it twice
    object = new THREE.Group(); const silver = mat(0xb4b6b8, .32, { metalness: .75 }), dark = mat(0x1d1e20, .5);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(.066, .068, .024, 40), silver); body.position.y = .012; object.add(body);
    const lidW = new THREE.Mesh(new THREE.CylinderGeometry(.044, .044, .002, 32), new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: .08, metalness: .3, transparent: true, opacity: .7 })); lidW.position.y = .0245; object.add(lidW);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .003, 16), silver); hub.position.y = .026; object.add(hub);
    const lcd = new THREE.Mesh(new THREE.BoxGeometry(.03, .002, .011), mat(0x6f7a62, .4)); lcd.position.set(0, .0245, .052); object.add(lcd);
    for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.008, .005, .004), dark); b.position.set(-.02 + i * .01, .012, .067); object.add(b); }
    const wire = new THREE.Mesh(new THREE.TorusGeometry(.071, .0016, 5, 48), dark); wire.rotation.x = Math.PI / 2; wire.position.y = .016; wire.scale.set(1, 1.04, 1); object.add(wire);
    const wire2 = wire.clone(); wire2.position.y = .008; wire2.rotation.z = .08; object.add(wire2);
    for (const sx of [-1, 1]) { const bud = new THREE.Mesh(new THREE.SphereGeometry(.009, 10, 8), dark); bud.scale.set(1, .6, 1); bud.position.set(.07 + sx * .012, .005, -.05 + sx * .01); object.add(bud); }
    object.rotation.y = .5;
  } else {
    object = new THREE.Mesh(worldBox(1.1, .16, .18), M.darkWood); object.position.y = .08; object.rotation.y = .4;
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(.9, .14), new THREE.MeshStandardMaterial({ map: CLUE_TEXTURE, roughness: .9 })); plate.rotation.set(-Math.PI / 2, 0, -.4); plate.position.y = .162; root.add(plate);
  }
  root.add(object);
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  // A faint glint so the trace can be found in the dark; the light sits just above the surface.
  const glint = new THREE.PointLight(0xd5b27b, .3, 1.6, 2); glint.position.y = .22; root.add(glint);
  const entry = { id, type: 'clue', object: root, point: root.position, radius: 3.0, prompt: `[ E ] COLLECT — ${title.toUpperCase()}`, title, description, kind, ...options };
  group.userData.interactables.push(entry); return root;
}
function makeNPC(group,x,z,name,coatColor=0x272725,variant=0){
 const root=new THREE.Group();root.position.set(x,0,z);group.add(root);
 const lower=(name||'').toLowerCase(),profile=profileForNPC(name,variant);
 const female=profile==='woman',elder=profile==='oldman'||profile==='elder',first=lower==='the first'||lower==='the first',isFirst=first;
 const skin=mat([0x88735f,0x9b826d,0x716052,0x8d7a68,0x6b5c51][(name||'').length%5],.96,{map:TEX.plaster,bumpScale:.022});
 const cloth=mat(coatColor,1,{map:TEX.wood,bumpScale:.045}),trim=mat(first?0x1d1b18:(variant===0?0x39352e:0x292b28),1,{map:TEX.wood});
 const hairColor=elder?0x77736b:(female?0x211c19:0x26221e),hair=mat(hairColor,1,{map:TEX.wood,bumpScale:.02});
 const boot=mat(0x211f1b,.95,{map:TEX.wood}),faceShadow=mat(0x211b18,.96);
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.285,.66,7,14),cloth);torso.position.set(first?.045:0,1.02,0);torso.scale.set(first?1.12:1,1,.76);torso.rotation.z=first?-.075:0;torso.castShadow=true;root.add(torso);
 const chest=new THREE.Mesh(new THREE.SphereGeometry(.285,14,10),cloth);chest.position.set(first?.05:0,1.40,0);chest.scale.set(1.12,.56,.8);root.add(chest);
 const waist=new THREE.Mesh(new THREE.CylinderGeometry(.19,.235,.38,12),cloth);waist.position.y=.70;root.add(waist);
 const neck=new THREE.Mesh(new THREE.CylinderGeometry(.073,.087,.23,10),skin);neck.position.y=1.64;root.add(neck);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.205,20,16),skin);head.position.set(first?-.055:0,1.91,.012);head.scale.set(first?.76:.84,1.04,.88);head.rotation.z=first?-.16:(Math.random()-.5)*.045;root.add(head);
 const jaw=new THREE.Mesh(new THREE.SphereGeometry(.14,14,10),skin);jaw.position.set(first?-.055:0,1.79,.085);jaw.scale.set(.82,.57,.88);root.add(jaw);
 const nose=new THREE.Mesh(new THREE.ConeGeometry(.042,.10,7),skin);nose.rotation.x=Math.PI/2;nose.position.set(first?-.055:0,1.88,.194);root.add(nose);
 const mouth=new THREE.Mesh(new THREE.BoxGeometry(.075,.012,.012),faceShadow);mouth.position.set(first?-.055:0,1.81,.205);root.add(mouth);
 const eyeMat=mat(0xbab0a0,.74),pupilMat=mat(0x171513,.45),eyes=[],lids=[];
 for(const side of [-1,1]){
  const ex=(first?-.055:0)+side*.073;
  const eye=new THREE.Mesh(new THREE.SphereGeometry(.022,10,8),eyeMat);eye.position.set(ex,1.935,.174);root.add(eye);
  const pupil=new THREE.Mesh(new THREE.SphereGeometry(.009,8,6),pupilMat);pupil.position.set(ex,1.934,.193);root.add(pupil);
  const brow=new THREE.Mesh(new THREE.CapsuleGeometry(.012,.065,3,5),hair);brow.position.set(ex,1.972,.174);brow.rotation.z=side*.1;root.add(brow);
  const lid=new THREE.Mesh(new THREE.SphereGeometry(.033,9,7),hair);lid.scale.set(1,.08,.28);lid.position.set(ex,1.955,.178);root.add(lid);eyes.push(eye,pupil);lids.push(lid);
  const ear=new THREE.Mesh(new THREE.SphereGeometry(.052,8,7),skin);ear.scale.set(.48,1,.54);ear.position.set((first?-.055:0)+side*.19,1.90,.005);root.add(ear);
 }
 const cap=new THREE.Mesh(new THREE.SphereGeometry(.205,16,10),hair);cap.position.set(first?-.065:0,2.035,-.018);cap.scale.set(.92,.51,.98);root.add(cap);
 if(female){
  const back=new THREE.Mesh(new THREE.CapsuleGeometry(.13,.40,5,8),hair);back.position.set(0,1.69,-.105);back.scale.set(1.08,1.15,.58);root.add(back);
  for(const side of [-1,1]){const lock=new THREE.Mesh(new THREE.CapsuleGeometry(.043,.34,4,7),hair);lock.position.set(side*.15,1.72,.005);lock.rotation.z=side*.10;root.add(lock);const fringe=new THREE.Mesh(new THREE.SphereGeometry(.09,10,7),hair);fringe.position.set(side*.075,2.00,.12);fringe.scale.set(1,.46,.64);root.add(fringe);}
 }else{
  for(const side of [-1,1]){const sideburn=new THREE.Mesh(new THREE.CapsuleGeometry(.032,.13,3,6),hair);sideburn.position.set(side*.17,1.93,.04);root.add(sideburn);}
  if(elder){const grey=new THREE.Mesh(new THREE.SphereGeometry(.105,9,7),mat(0xaaa397,.98));grey.scale.set(1,.34,.7);grey.position.set(.11,2.04,-.015);root.add(grey);}
 }
 const photoMat=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.84,side:THREE.DoubleSide,depthWrite:false});
 const photoKey=profile==='woman'?'woman':profile==='oldman'?'oldman':'man';
 const photoFace=new THREE.Mesh(new THREE.PlaneGeometry(.23,.285),photoMat);photoFace.position.set(first?-.055:0,1.91,.205);photoFace.visible=false;root.add(photoFace);
 const mask=new THREE.Mesh(new THREE.BoxGeometry(.25,.06,.025),trim);mask.position.set(first?-.055:0,1.91,.205);mask.visible=false;root.add(mask);
 const sleeves=[],garnish=[];
 const leftArm=new THREE.Group();leftArm.position.set(first?-.39:-.31,1.43,0);root.add(leftArm);
 const rightArm=new THREE.Group();rightArm.position.set(first?.42:.31,1.43,0);root.add(rightArm);
 function makeArm(pivot,side){
  const upper=new THREE.Mesh(new THREE.CapsuleGeometry(.074,.34,5,9),cloth);upper.position.y=-.20;upper.rotation.z=side*-.035;pivot.add(upper);
  const elbow=new THREE.Mesh(new THREE.SphereGeometry(.071,8,7),skin);elbow.position.y=-.40;pivot.add(elbow);
  const forearm=new THREE.Group();forearm.position.y=-.40;pivot.add(forearm);
  const sleeve=new THREE.Mesh(new THREE.CapsuleGeometry(.063,.29,5,8),cloth);sleeve.position.y=-.18;forearm.add(sleeve);sleeves.push(sleeve);
  const cuff=new THREE.Mesh(new THREE.CylinderGeometry(.066,.066,.06,8),trim);cuff.position.y=-.35;forearm.add(cuff);
  const palm=new THREE.Mesh(new THREE.SphereGeometry(.061,9,7),skin);palm.scale.set(.82,1.1,.72);palm.position.set(0,-.405,.025);forearm.add(palm);
  for(let i=0;i<4;i++){const finger=new THREE.Mesh(new THREE.CapsuleGeometry(.012,.07,3,5),skin);finger.position.set((i-1.5)*.025,-.48,.062);finger.rotation.z=(i-1.5)*.10;forearm.add(finger);}
  const thumb=new THREE.Mesh(new THREE.CapsuleGeometry(.014,.06,3,5),skin);thumb.position.set(side*.07,-.43,.04);thumb.rotation.z=side*-.55;forearm.add(thumb);return forearm;
 }
 const leftForearm=makeArm(leftArm,-1),rightForearm=makeArm(rightArm,1);
 const legs=[],lowerLegs=[],shoes=[];
 for(const side of [-1,1]){
  const hip=new THREE.Group();hip.position.set(side*.14,.68,0);root.add(hip);
  const thigh=new THREE.Mesh(new THREE.CapsuleGeometry(.093,.34,5,9),trim);thigh.position.y=-.20;hip.add(thigh);
  const knee=new THREE.Mesh(new THREE.SphereGeometry(.07,8,7),trim);knee.position.y=-.40;hip.add(knee);
  const calf=new THREE.Group();calf.position.y=-.40;hip.add(calf);
  const shin=new THREE.Mesh(new THREE.CapsuleGeometry(.066,.31,5,8),trim);shin.position.y=-.19;calf.add(shin);
  const shoe=new THREE.Mesh(new THREE.BoxGeometry(.18,.095,.31),boot);shoe.position.set(0,-.39,.075);calf.add(shoe);
  const sole=new THREE.Mesh(new THREE.BoxGeometry(.19,.025,.32),M.black);sole.position.set(0,-.44,.075);calf.add(sole);
  legs.push(hip);lowerLegs.push(calf);shoes.push(shoe);
 }
 const collar=new THREE.Mesh(new THREE.CapsuleGeometry(.045,.31,3,6),trim);collar.position.set(0,1.56,.025);collar.rotation.z=Math.PI/2;root.add(collar);garnish.push(collar);
 for(let i=0;i<4;i++){const button=new THREE.Mesh(new THREE.SphereGeometry(.017,6,5),M.gold);button.position.set(.035,1.34-i*.19,.235);root.add(button);garnish.push(button);}
 if(female){const shawl=new THREE.Mesh(new THREE.BoxGeometry(.45,.16,.07),mat(0x5a5146,.98));shawl.position.set(0,1.35,.20);shawl.rotation.z=-.07;root.add(shawl);garnish.push(shawl);if(lower.includes('anna')||lower.includes('mirella')){const apron=new THREE.Mesh(new THREE.BoxGeometry(.32,.48,.04),mat(0x4d3830,.99));apron.position.set(0,.94,.225);root.add(apron);garnish.push(apron);}}
 else{const vest=new THREE.Mesh(new THREE.BoxGeometry(.20,.38,.045),trim);vest.position.set(0,1.37,.20);root.add(vest);garnish.push(vest);if(elder){const glasses=mat(0x28251f,.52,{metalness:.35});for(const side of [-1,1]){const lens=new THREE.Mesh(new THREE.TorusGeometry(.048,.008,5,14),glasses);lens.position.set(side*.073,1.94,.192);root.add(lens);}const bridge=new THREE.Mesh(new THREE.BoxGeometry(.07,.01,.01),glasses);bridge.position.set(0,1.94,.19);root.add(bridge);}}
 if(first){
  leftArm.position.y+=.11;leftArm.rotation.z=-.24;rightArm.position.y-=.045;rightArm.rotation.z=.14;rightForearm.rotation.z=-.28;leftForearm.rotation.z=.10;
  const shoulder=new THREE.Mesh(new THREE.SphereGeometry(.20,10,8),trim);shoulder.position.set(-.35,1.49,.015);shoulder.scale.set(1.15,.58,.78);root.add(shoulder);
  const lapel=new THREE.Mesh(new THREE.BoxGeometry(.11,.65,.06),M.darkWood);lapel.position.set(-.16,1.25,.235);lapel.rotation.z=.32;root.add(lapel);garnish.push(lapel);
  const seam=new THREE.Mesh(new THREE.CylinderGeometry(.012,.02,.52,5),M.rust);seam.position.set(.25,.72,.19);seam.rotation.z=-.18;root.add(seam);garnish.push(seam);
  root.rotation.z=-.025;root.scale.set(1.04,1.08,.94);
 }
 const displayName=name==='The First'?'Il Primo':name;
 const npc={head,id:'npc_'+name.toLowerCase().replace(/[^a-z0-9]+/g,'_'),type:'npc',object:root,point:root.position,radius:3.4,prompt:'[ E ] SPEAK — '+displayName.toUpperCase(),name,displayName,phase:Math.random()*7,coat:cloth,leftArm,rightArm,photoFace,photoKey,leftForearm,rightForearm,legs,lowerLegs,shoes,eyes,lids,blinkTimer:1.8+Math.random()*4,blinkAmount:0,walking:false,cultist:false,fate:'present',profile,isFirst};
 dressPersona(npc,{root,cloth,trim,hair,skin,boot,hx:first?-.055:0,sleeves,garnish,female});
 if(npc.persona)attachRig(npc);
 root.traverse(o=>{if(o.isMesh&&o!==photoFace){o.castShadow=true;o.receiveShadow=true;}});
 photoNPCs.push(npc);refreshPhotoNPC(npc);group.userData.interactables.push(npc);return npc;
}

function registerCultist(npc, dialogue=null) {
  npc.cultist=true; npc.fate='present'; npc.object.userData.cultist=true;
  if(dialogue) npc.dialogue=dialogue;
  cultRoster.push(npc); return npc;
}
function addCultist(zone, x, z, name, coat=0x34332f, variant=0, line='We are not here to listen. We are here to make room.', choices=['What are you waiting for?','Who called you here?'], replies=['The moment someone stops having a name.','The room was already full before we arrived.']) {
  const npc=makeNPC(zone.group,x,z,name,coat,variant);
  npc.dialogue={line,choices,replies}; return registerCultist(npc);
}
function isProgressCriticalCultist(npc){const name=(npc?.name||'').toLowerCase();return ['ines','ottavio','pino'].includes(name);}
function queueCultFate(source='a trace', preferred=null, mode=null) {
  const npc=preferred || [...cultRoster].reverse().find(n=>n.fate==='present');
  if(!npc || npc.fate!=='present') return null;
  npc.fate='queued';cultFateQueue.push({npc,source,mode:mode||(cultFateQueue.length%3===1?'collapse':'vanish')});
  return npc;
}
function removeQueuedCultist(npc) {
  for(let i=cultFateQueue.length-1;i>=0;i--) if(cultFateQueue[i].npc===npc) cultFateQueue.splice(i,1);
}
function transferCultist(npc, targetZone, x, z) {
  if(!npc || !targetZone) return;
  const oldParent=npc.object.parent; if(oldParent) oldParent.remove(npc.object);
  npc.object.position.set(x,0,z);npc.point=npc.object.position;targetZone.group.add(npc.object);
  const old=Object.values(zones).find(v=>v.interactables.includes(npc)); if(old) old.interactables.splice(old.interactables.indexOf(npc),1);
  npc.object.visible=true;
}
function startCultFate(entry) {
  if(!entry || cultFateActive) return;
  const npc=entry.npc; npc.fate='in-progress';npc.object.visible=true;
  const oldZone=Object.values(zones).find(v=>v.interactables.includes(npc));if(oldZone){const index=oldZone.interactables.indexOf(npc);if(index>=0)oldZone.interactables.splice(index,1);}
  const playerAt=currentPosition().clone();
  controls.getDirection(forward);forward.y=0;forward.normalize();
  const side=new THREE.Vector3(-forward.z,0,forward.x).multiplyScalar((cultRoster.indexOf(npc)%3-1)*.72);
  // Every fate is staged in the player's forward field of view, even when
  // the cultist already belongs to the current room. This avoids off-screen
  // removals when a clue is collected near one of the thirteen.
  const sx=THREE.MathUtils.clamp(playerAt.x+forward.x*5.3+side.x,zone.bounds.minX+1,zone.bounds.maxX-1);
  const sz=THREE.MathUtils.clamp(playerAt.z+forward.z*5.3+side.z,zone.bounds.minZ+1,zone.bounds.maxZ-1);
  if(npc.object.parent!==zone.group) transferCultist(npc,zone,sx,sz);
  else npc.object.position.set(sx,0,sz);
  npc.point=npc.object.position;
  npc.object.lookAt(playerAt.x,0,playerAt.z);
  const approach=playerAt.clone().addScaledVector(forward,1.45).addScaledVector(side,.18);
  approach.x=THREE.MathUtils.clamp(approach.x,zone.bounds.minX+1,zone.bounds.maxX-1);
  approach.z=THREE.MathUtils.clamp(approach.z,zone.bounds.minZ+1,zone.bounds.maxZ-1);
  cultFateActive={...entry,phase:0,start:npc.object.position.clone(),target:approach,elapsed:0};
  showToast(entry.mode==='collapse'?`${npc.name.toUpperCase()} HAS STOPPED HOLDING THEMSELVES UP.`:`${npc.name.toUpperCase()} HAS LEFT THEIR PLACE.`);
  if(entry.mode==='collapse') speakVoice(`${npc.name}. There is nothing left to fill.`,npc.name);
  else speakVoice(`${npc.name}: do not remember my face.`,npc.name);
  glitchPulse=Math.max(glitchPulse,.85);audio?.killingAudio();
}
function updateCultSequence(dt,t) {
  if(cultFateActive){
    const a=cultFateActive,n=a.npc;a.elapsed+=dt;
    if(a.mode==='collapse'){
      const k=THREE.MathUtils.clamp(a.elapsed/1.55,0,1);n.object.rotation.x=THREE.MathUtils.lerp(0,1.43,k);n.object.rotation.z=Math.sin(k*2)*.18;n.object.position.y=-.18*k;
      n.object.position.x=a.start.x+Math.sin(k*4)*.08;
      if(k>=1&&a.elapsed>2.4){
        const stain=new THREE.Mesh(new THREE.CircleGeometry(.42,24),new THREE.MeshBasicMaterial({map:paintPool(0),color:0x7a5656,transparent:true,opacity:.75,depthWrite:false}));stain.rotation.x=-Math.PI/2;stain.position.set(n.object.position.x,.012,n.object.position.z);zone.group.add(stain);
        n.object.visible=false;n.fate='dead';cultFateActive=null;cultFateCooldown=listeningPending ? 0.48 : 3.8;
         const fallen=(n.name||'').toLowerCase();
         if(fallen==='ines'||(fallen==='ottavio'&&!collected.has('fork'))){
           triggerDeath(fallen==='ines'?'INES HAS BEEN KILLED':'OTTAVIO HAS BEEN KILLED',fallen==='ines'?'The Seating List can no longer be read. The house closes around the missing name. This is the end of the recording.':'The tuning fork can no longer be recovered. The sequence is broken, and the recording ends here.');
           return;
         }
      }
    }else{
      const k=THREE.MathUtils.clamp(a.elapsed/2.9,0,1);n.object.position.lerpVectors(a.start,a.target,k);n.walking=true;
      if(!n.object.userData.fadeMaterialsCloned){n.object.traverse(o=>{if(o.isMesh&&o.material)o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();});n.object.userData.fadeMaterialsCloned=true;}
      n.object.traverse(o=>{if(o.isMesh&&o.material){const list=Array.isArray(o.material)?o.material:[o.material];list.forEach(m=>{if('opacity'in m){m.transparent=true;m.opacity=1-k*.98;}});}});
      if(k>=1){n.object.visible=false;n.walking=false;n.fate='gone';cultFateActive=null;cultFateCooldown=listeningPending ? 0.48 : 3.8;}
    }
  }
  cultFateCooldown=Math.max(0,cultFateCooldown-dt);
  if(!cultFateActive&&cultFateQueue.length&&cultFateCooldown<=0){
    const index=0;
    if(index<cultFateQueue.length){const [next]=cultFateQueue.splice(index,1);startCultFate(next);cultFateCooldown=listeningPending ? 0.48 : 3.8;}
  }
}
function scheduleCultSceneFates(count,source,mode='collapse') {
  const candidates=cultRoster.filter(n=>n.fate==='present'&&!isProgressCriticalCultist(n));
  for(let i=0;i<count&&i<candidates.length;i++) queueCultFate(source,candidates[i],(i%2===0)?mode:'vanish');
}
function addDoor(group,x,z,label,destination,spawn,locked=false,options={}){
  const root=new THREE.Group();root.position.set(x,0,z);root.rotation.y=options.rotationY??0;group.add(root);
  const roman=options.style==='roman',frame=roman?M.wall:M.darkWood,leafMat=locked?M.rust:M.wood;
  addBox(root,0,1.28,-.12,1.48,2.5,.11,M.black,{castShadow:false});
  addBox(root,-.72,1.28,.02,.20,2.56,.40,frame);addBox(root,.72,1.28,.02,.20,2.56,.40,frame);
  addBox(root,0,2.53,.02,1.72,.22,.42,frame);addBox(root,0,.12,.17,1.78,.22,.72,M.wall);
  const pivot=new THREE.Group();pivot.position.set(-.57,0,.12);root.add(pivot);
  const leaf=new THREE.Group();leaf.position.x=.57;pivot.add(leaf);
  const slab=addBox(leaf,0,1.15,.12,1.10,2.16,.095,leafMat);
  for(let i=0;i<6;i++)addBox(leaf,-.46+i*.184,1.15,.177,.168,2.10,.018,i%3===0?M.darkWood:leafMat,{castShadow:false});
  for(const yy of [.43,1.83]){
    addBox(leaf,0,yy,.205,1.06,.11,.045,M.darkWood);
    for(const side of [-1,1]){const rivet=new THREE.Mesh(new THREE.SphereGeometry(.032,8,6),M.rust);rivet.position.set(side*.46,yy,.235);leaf.add(rivet);}
  }
  addBox(leaf,-.02,1.14,.208,.075,1.35,.05,M.darkWood,{rotation:[0,0,-.20]});
  for(const yy of [.52,1.86])addBox(root,-.68,yy,.245,.22,.09,.07,M.rust);
  const stem=new THREE.Mesh(new THREE.CylinderGeometry(.024,.024,.14,8),M.rust);stem.rotation.x=Math.PI/2;stem.position.set(.42,1.08,.25);leaf.add(stem);
  const knob=new THREE.Mesh(new THREE.SphereGeometry(.052,10,8),M.gold);knob.position.set(.42,1.08,.31);leaf.add(knob);
  if(roman){
    const stone=mat(0x89877d,.98,{map:TEX.concrete,bumpScale:.14});
    for(const s of [-1,1]){
      const col=new THREE.Mesh(new THREE.CylinderGeometry(.115,.17,2.75,12),stone);col.position.set(s*.99,1.42,.18);root.add(col);
      addBox(root,s*.99,.12,.18,.42,.22,.48,stone);addBox(root,s*.99,2.8,.18,.46,.24,.50,stone);
      addBox(root,s*.99,2.96,.18,.60,.11,.58,stone);
      const collar=new THREE.Mesh(new THREE.TorusGeometry(.14,.026,6,18),stone);collar.position.set(s*.99,2.65,.18);root.add(collar);
    }
    for(const r of [.82,1.02,1.21]){const arch=new THREE.Mesh(new THREE.TorusGeometry(r,.065,8,36,Math.PI),stone);arch.position.set(0,2.52,.22);root.add(arch);}
    const tymp=new THREE.Mesh(new THREE.CircleGeometry(.73,32,0,Math.PI),stone);tymp.position.set(0,2.52,.15);root.add(tymp);
    for(const s of [-1,1]){const curl=new THREE.Mesh(new THREE.TorusGeometry(.19,.035,6,18,Math.PI*1.45),M.rust);curl.position.set(s*.38,2.64,.20);curl.rotation.z=s*.42;root.add(curl);}
    const rose=new THREE.Mesh(new THREE.TorusGeometry(.12,.035,7,18),M.rust);rose.position.set(0,2.78,.23);root.add(rose);
  }else{
    addBox(root,-.88,1.26,.10,.08,2.52,.28,M.wood);addBox(root,.88,1.26,.10,.08,2.52,.28,M.wood);
    addBox(root,0,2.68,.12,2.05,.18,.66,M.darkWood,{rotation:[-.035,0,0]});
  }
  const entry={id:`door_${destination}`,type:'door',object:root,point:root.position,radius:options.radius??3.3,
    prompt:locked?'[ E ] THRESHOLD LOCKED':`[ E ] ENTER — ${label.toUpperCase()}`, 
    label,destination,spawn,locked,slab,doorPivot:pivot,openAngle:options.openAngle??-1.08,aimY:options.style==='hatch'?.45:1.0};
  group.userData.interactables.push(entry);return entry;
}

// v70: the houses of the Bassa. Brick, with the plaster coming off it from the ground up; a roof of curved tiles; slatted
// shutters, closed upstairs; a brick arch in front of the door. (They were clad in boards, and the boards were American.)
let CASCINA = null;
function cascina() {
  if (CASCINA) return CASCINA;
  const tiles = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#2a1812'; g.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) { const X = c * 32, Y = r * 64, t = 60 + Math.random() * 60, q = g.createLinearGradient(X, 0, X + 32, 0); q.addColorStop(0, 'rgba(20,10,8,1)'); q.addColorStop(.45, `rgb(${t + 70},${t * .72 + 18},${t * .5 + 8})`); q.addColorStop(1, 'rgba(20,10,8,1)'); g.fillStyle = q; g.fillRect(X, Y + 3, 32, 61); g.fillStyle = 'rgba(8,5,4,.75)'; g.beginPath(); g.ellipse(X + 16, Y + 2, 15, 6, 0, 0, 7); g.fill(); if (Math.random() < .35) { g.fillStyle = 'rgba(88,96,70,.3)'; g.fillRect(X + 4, Y + 20 + Math.random() * 20, 24, 14); } } });
  const slats = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#39443a'; g.fillRect(0, 0, w, h); for (let y = 16; y < h - 16; y += 11) { if (y > 120 && y < 134) continue; const q = g.createLinearGradient(0, y, 0, y + 11); q.addColorStop(0, '#5f6b58'); q.addColorStop(.5, '#3a4539'); q.addColorStop(1, '#0c0f0c'); g.fillStyle = q; g.fillRect(12, y, w - 24, 11); } for (let k = 0; k < 90; k++) { g.fillStyle = `rgba(${Math.random() < .5 ? '150,140,112' : '16,16,12'},.22)`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 3 + Math.random() * 16); } });
  const damp = canvasTex(256, 128, (g, w, h) => { g.clearRect(0, 0, w, h); for (let x = 0; x < w; x += 2) { const t = h * (.3 + .22 * Math.sin(x * .05) + .16 * Math.sin(x * .13 + 2) + Math.random() * .08), q = g.createLinearGradient(0, h, 0, t - 14); q.addColorStop(0, 'rgba(18,18,13,.86)'); q.addColorStop(.6, 'rgba(30,29,20,.5)'); q.addColorStop(1, 'rgba(40,36,26,0)'); g.fillStyle = q; g.fillRect(x, t - 14, 2, h); } });
  [tiles, slats, damp].forEach(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; });
  const lit = canvasTex(64, 64, (g) => { const q = g.createRadialGradient(34, 40, 4, 32, 34, 44); q.addColorStop(0, '#ffcf86'); q.addColorStop(.5, '#b26a2c'); q.addColorStop(1, '#3a1d0c'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(60,34,18,.5)'; g.fillRect(0, 0, 15, 64); g.fillRect(50, 0, 14, 64); });
  return (CASCINA = { tiles, shutter: new THREE.MeshStandardMaterial({ map: slats, roughness: .95 }), damp: new THREE.MeshStandardMaterial({ map: damp, transparent: true, depthWrite: false, roughness: 1 }), lit: new THREE.MeshBasicMaterial({ map: lit, color: 0x8a7a66 }), brick: mat(0x8e8478, .96, { map: TEX.brick, normalMap: TEX.brickN }) });
}
function addHouseExterior(group,x,z,w,d,h,seed=1,color=0x85877f,frontDoor=true){
  const g=new THREE.Group();g.position.set(x,0,z);group.add(g);const K=cascina();
  const wall=mat(color,1,{map:TEX.ruinWall,normalMap:TEX.ruinWallN}),wood=mat(seed%2?0x514538:0x625342,1,{map:TEX.wood,bumpScale:.13});
  const rt=K.tiles.clone();rt.needsUpdate=true;rt.repeat.set(Math.round(d/1.7),Math.round(w*.6/1.5));rt.rotation=Math.PI/2;const roof=new THREE.MeshStandardMaterial({map:rt,color:seed===5?0x77706a:0xa89a90,roughness:.95});
  const fz=d/2,dw=frontDoor?1.92:0;
  addBox(g,0,.23,-d/2,w+.3,.46,.60,M.darkWall);addBox(g,-w/2,.23,0,.60,.46,d+.25,M.darkWall);addBox(g,w/2,.23,0,.60,.46,d+.25,M.darkWall);
  if(frontDoor)for(const s of [-1,1])addBox(g,s*(w/2+dw/2)/2,.23,fz,(w-dw)/2+.1,.46,.60,M.darkWall);else addBox(g,0,.23,fz,w+.3,.46,.60,M.darkWall);
  addBox(g,0,h/2,-d/2,w,h,.42,wall);addBox(g,-w/2,h/2,0,.42,h,d,wall);addBox(g,w/2,h/2,0,.42,h,d,wall);
  const ww=Math.min(1.15,w*.2),wh=1.5,wy0=1.25;
  if(frontDoor){
    addWindowedWall(g,'x',fz,-w/2,-dw/2,h,.42,wall,[{at:-w*.30,w:ww,h:wh,y:wy0}]);
    addWindowedWall(g,'x',fz,dw/2,w/2,h,.42,wall,[{at:w*.30,w:ww,h:wh,y:wy0}]);
    addBox(g,0,2.52+(h-2.52)/2,fz,dw,h-2.52,.42,wall);
  }else addBox(g,0,h/2,fz,w,h,.42,wall);
  const plane=(W,H,m,X,Y,Z,ry=0)=>{const o=new THREE.Mesh(new THREE.PlaneGeometry(W,H),m);o.position.set(X,Y,Z);o.rotation.y=ry;o.receiveShadow=true;g.add(o);return o;};
  // the wet that climbs out of the ground
  for(const s of [-1,1]){plane((w-dw)/2,1.9,K.damp,s*(w/2+dw/2)/2,.95,fz+.318);plane(d,1.9,K.damp,s*(w/2+.32),.95,0,s*Math.PI/2);}
  // a course of brick between the floors and one under the eaves
  addBox(g,0,3.02,fz+.02,w+.06,.2,.5,K.brick);addBox(g,0,h-.1,fz+.04,w+.1,.24,.56,K.brick);for(const s of [-1,1])addBox(g,s*(w/2+.03),h-.1,0,.5,.24,d+.1,K.brick);
  for(const s of [-1,1]){
    const wx=s*w*.30,wy=wy0+wh/2,on=seed===2&&s===1;
    const gl=plane(ww,wh,on?K.lit:M.glass,wx,wy,fz-.04);gl.receiveShadow=false;
    addBox(g,wx,wy,fz+.02,.05,wh,.05,M.darkWood);addBox(g,wx,wy+.2,fz+.02,ww,.045,.05,M.darkWood);
    addBox(g,wx,wy0-.07,fz+.1,ww+.3,.12,.5,M.stone||K.brick);addBox(g,wx,wy0+wh+.1,fz+.03,ww+.34,.2,.46,K.brick);
    // the shutters stand open against the wall downstairs, one of them on its last hinge
    for(const q of [-1,1]){const o=addBox(g,wx+q*(ww*.75+.03),wy,fz+.25,ww/2,wh+.06,.045,K.shutter);if((seed===4&&q===1)||(seed===5&&q*s===-1))o.rotation.z=.11*q;}
    // and are closed upstairs
    if(h>5){const y2=4.12;addBox(g,wx,y2,fz+.215,ww*.94,1.12,.06,K.shutter);addBox(g,wx,y2-.62,fz+.1,ww+.2,.1,.46,M.stone||K.brick);addBox(g,wx,y2+.64,fz+.03,ww+.2,.14,.46,K.brick);addBox(g,wx,y2,fz+.25,.02,1.12,.03,M.black);}
  }
  if(h>5){addBox(g,0,4.12,fz+.215,ww*.94,1.12,.06,K.shutter);addBox(g,0,3.5,fz+.1,ww+.2,.1,.46,M.stone||K.brick);addBox(g,0,4.12,fz+.25,.02,1.12,.03,M.black);}
  // iron tie-rod plates: the walls are held together by them
  for(const s of [-1,1])for(const q of [-1,1]){const o=addBox(g,s*w*.47,3.3,fz+.235,.045,.5,.03,M.rust);o.rotation.z=q*.6;}
  const shape=new THREE.Shape();shape.moveTo(-w/2,0);shape.lineTo(0,1.42);shape.lineTo(w/2,0);shape.closePath();
  const gable=new THREE.Mesh(new THREE.ShapeGeometry(shape),wall);gable.position.set(0,h,fz+.22);g.add(gable);
  // the round hole under the ridge, for the grain to breathe
  {const o=new THREE.Mesh(new THREE.CircleGeometry(.26,20),M.black);o.position.set(0,h+.55,fz+.235);g.add(o);const r=new THREE.Mesh(new THREE.TorusGeometry(.3,.06,6,22),K.brick);r.position.copy(o.position);g.add(r);}
  addBox(g,-w*.245,h+.62,0,w*.60,.2,d+.9,roof,{rotation:[0,0,.42]});addBox(g,w*.245,h+.62,0,w*.60,.2,d+.9,roof,{rotation:[0,0,-.42]});
  const ridge=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,d+.95,8),roof);ridge.rotation.x=Math.PI/2;ridge.position.set(0,h+1.33,0);g.add(ridge);
  if(seed===2){
    // the arch in front of the door: two piers and a vault of brick, a little roof of its own
    const s2=new THREE.Shape(),W2=1.72,H2=3.0,r=1.14,y0=1.72;s2.moveTo(-W2,0);s2.lineTo(-r,0);s2.lineTo(-r,y0);s2.absarc(0,y0,r,Math.PI,0,true);s2.lineTo(r,0);s2.lineTo(W2,0);s2.lineTo(W2,H2);s2.lineTo(-W2,H2);s2.closePath();
    const bt=TEX.brick.clone(),bn=TEX.brickN.clone();for(const t of [bt,bn]){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(.7,.7);t.needsUpdate=true;}
    const ag=new THREE.ExtrudeGeometry(s2,{depth:.42,bevelEnabled:false,curveSegments:20}),arch=new THREE.Mesh(ag,new THREE.MeshStandardMaterial({map:bt,normalMap:bn,color:0xa08478,roughness:.96}));arch.position.set(0,0,fz+1.02);arch.castShadow=arch.receiveShadow=true;g.add(arch);
    for(const s of [-1,1]){addBox(g,s*1.43,2.86,fz+.6,.5,.26,.86,K.brick);addBox(g,s*1.43,.1,fz+1.22,.72,.2,.56,M.darkWall);addBox(g,s*1.43,1.72,fz+1.23,.7,.1,.5,M.stone||K.brick);}
    const pr=addBox(g,0,3.18,fz+.8,3.9,.12,1.62,roof);pr.rotation.x=.16;
    addBox(g,0,.10,fz+.68,2.2,.2,1.2,M.wall);
  }else if(seed===4){
    addBox(g,-w*.20,1.42,fz+.30,.10,2.65,.12,M.rust,{rotation:[0,0,-.1]});addBox(g,w*.23,2.18,fz+.30,.09,1.42,.12,wood,{rotation:[0,0,.08]});
    addBox(g,-w/2-.28,2.05,-d*.08,.54,3.35,d*.46,wall,{rotation:[0,0,.075]});addBox(g,-w/2-.58,.13,-d*.08,1.02,.26,d*.48,M.darkWall,{rotation:[0,0,.075]});
  }else if(seed===5){
    for(let i=0;i<5;i++)addBox(g,-1.12+i*.56,1.95,fz+.30,.075,2.2,.09,M.darkWood,{rotation:[0,0,(i%2?1:-1)*.02]});
    addBox(g,0,3.05,fz+.36,3.1,.12,.12,M.rust);for(const s of [-1,1])addBox(g,s*1.2,1.42,fz+.35,.09,2.25,.10,M.rust);
  }
  const chimney=addBox(g,seed===4?-w*.31:w*.29,h+1.36,-d*.22,.66,2.3,.68,M.brick);chimney.rotation.y=.09;
  for(let i=0;i<4;i++){const slate=addBox(g,(i-1.5)*.58,h+.30,-d*.05+i*.16,.48,.05,.18,M.darkWall,{rotation:[0,0,(i%2?1:-1)*.08]});if(seed===4&&i===2)slate.position.y-=.18;}
  if(seed!==5){addBox(g,w/2+.23,h+.12,.15,.08,.08,d*.78,M.rust);addBox(g,w/2+.31,.45,d*.35,.055,.8,.055,M.rust,{rotation:[0,0,-.08]});}
  return g;
}
function addRomanesqueChurchExterior(group,x,z,w=12,d=15,h=6.8){
  const g=new THREE.Group();g.position.set(x,0,z);group.add(g);
  const stone=mat(0x85847b,.99,{map:TEX.concrete,bumpScale:.18}),pale=mat(0x99968a,.98,{map:TEX.concrete,bumpScale:.12}),roof=mat(0x292b28,1,{map:TEX.concrete}),front=d/2;
  addBox(g,0,h/2,-d/2,w,h,.6,stone);addBox(g,-w/2,h/2,0,.6,h,d,stone);addBox(g,w/2,h/2,0,.6,h,d,stone);
  addWindowedWall(g,'x',front,-w/2,-1.15,h,.6,stone,[{at:-3.7,w:.56,h:1.34,y:3.45}]);
  addWindowedWall(g,'x',front,1.15,w/2,h,.6,stone,[{at:3.7,w:.56,h:1.34,y:3.45}]);addBox(g,0,2.95+(h-2.95)/2,front,2.30,h-2.95,.6,stone);
  addBox(g,-2.65,h+.48,-.1,6.7,.30,d+.5,roof,{rotation:[0,0,.41]});addBox(g,2.65,h+.48,-.1,6.7,.30,d+.5,roof,{rotation:[0,0,-.41]});
  addBox(g,-4.65,4.15,-.1,2.25,.20,d+.35,roof,{rotation:[0,0,.08]});addBox(g,4.65,4.15,-.1,2.25,.20,d+.35,roof,{rotation:[0,0,-.08]});
  const ridge=new THREE.Mesh(new THREE.CylinderGeometry(.1,.1,d+.6,8),M.darkWall);ridge.rotation.x=Math.PI/2;ridge.position.set(0,h+1.12,-.1);g.add(ridge);
  const gs=new THREE.Shape();gs.moveTo(-w/2,0);gs.lineTo(0,1.6);gs.lineTo(w/2,0);gs.closePath();const gf=new THREE.Mesh(new THREE.ShapeGeometry(gs),stone);gf.position.set(0,h,front+.3);g.add(gf);
  for(let i=-1;i<=1;i++){
    const apse=new THREE.Mesh(new THREE.CylinderGeometry(1.95,2.18,5.4,20,1,true,0,Math.PI),stone);apse.position.set(i*3.05,2.72,-d/2-.72);g.add(apse);
    const dome=new THREE.Mesh(new THREE.SphereGeometry(2.02,20,10,0,Math.PI*2,0,Math.PI/2),pale);dome.position.set(i*3.05,5.4,-d/2-.72);dome.scale.y=.58;g.add(dome);
    addBox(g,i*3.05,3.1,-d/2-2.82,.12,1.2,.1,M.black,{castShadow:false});
    for(let j=-1;j<=1;j++){const a=(j+1)*Math.PI/3,px=i*3.05+Math.sin(a)*1.92,pz=-d/2-.72-Math.cos(a)*1.92;addBox(g,px,3.1,pz,.11,2,.13,pale);if(j<1){const arc=new THREE.Mesh(new THREE.TorusGeometry(.34,.045,6,16,Math.PI),pale);arc.position.set(px,5.62,pz);arc.rotation.y=a;g.add(arc);}}
  }
  for(const side of [-1,1])for(let i=0;i<10;i++){const xx=side*(w/2-.28),zz=-d/2+1+i*1.42;const arc=new THREE.Mesh(new THREE.TorusGeometry(.34,.055,7,18,Math.PI),pale);arc.position.set(xx,6.25,zz);arc.rotation.y=side*Math.PI/2;g.add(arc);addBox(g,xx,5.88,zz,.12,.62,.12,pale);addBox(g,xx,6.62,zz,.18,.10,.18,pale);}
  addBox(g,-4.25,4.55,5,2.55,9.1,2.65,stone);addBox(g,-4.25,9.3,5,2.9,.4,3,pale);
  for(const s of [-1,1]){addBox(g,-4.25+s*.88,10.18,3.66,.78,1.42,.18,M.black,{castShadow:false});addBox(g,-4.25+s*.88,10.18,6.34,.78,1.42,.18,M.black,{castShadow:false});}
  const cap=new THREE.Mesh(new THREE.ConeGeometry(2,1.7,4),roof);cap.rotation.y=Math.PI/4;cap.position.set(-4.25,11.35,5);g.add(cap);
  addBox(g,-4.25,12.35,5,.07,.72,.07,M.rust);addBox(g,-4.25,12.46,5,.46,.065,.07,M.rust);
  for(let row=0;row<9;row++)for(let col=0;col<8;col++)addBox(g,-w/2+.78+col*1.48+(row%2)*.38,.45+row*.66,front+.315,1.3,.045,.045,row%3===0?pale:stone,{castShadow:false});
  return g;
}

const TREE_MATERIALS = [mat(0x28352b, 1), mat(0x34402f, 1), mat(0x444434, 1)];
function branchBetween(parent, a, b, radius, material) {
  const A=new THREE.Vector3(...a), B=new THREE.Vector3(...b), d=new THREE.Vector3().subVectors(B,A);
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius*.46,radius,d.length(),7),material);
  mesh.position.copy(A).add(B).multiplyScalar(.5); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
  mesh.castShadow=true; parent.add(mesh); return mesh;
}
// v28: the collapse is watched from the road at CROLLO_CAM. A tree placed (at random) between that
// point and the church, or close in front of the camera where the lens is widest, would stand in front
// of the moment. True when a crown of ~3 m radius at (x, z) would cover any part of the church front.
const CROLLO_CAM = [38.4, -4.6], CHURCH_BOX = [29.6, -35.6, 43.6, -17];
function inChurchSightline(x, z) {
  const [cx, cz] = CROLLO_CAM, dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz);
  if (dz > 3) return false;                                   // behind the camera
  const ang = Math.atan2(dx, -dz);
  if (d < 15 && Math.abs(ang) < 1.25) return true;            // the near foreground of a 90-degree lens
  if (z < CHURCH_BOX[1] - 2) return false;                     // behind the church
  const corners = [[CHURCH_BOX[0], CHURCH_BOX[3]], [CHURCH_BOX[2], CHURCH_BOX[3]], [CHURCH_BOX[0], CHURCH_BOX[1]], [CHURCH_BOX[2], CHURCH_BOX[1]]].map(([px, pz]) => Math.atan2(px - cx, -(pz - cz)));
  const wid = Math.asin(Math.min(1, 3.2 / Math.max(d, 3.2)));
  return ang > Math.min(...corners) - wid && ang < Math.max(...corners) + wid;
}
// v55: the trees of the field edges and hedgerows of the plain, after what they are (js/trees.js): farnia (Quercus
// robur) with a low, broad, crooked crown; field maple, small and round; and black poplars, upright, with burrs.
// Each crown is a few dark masses and leaf cards cut out against the fog, never a ball.
function addTree(group, x, z, h = 8, seed = 1, only = null) {
  const root = new THREE.Group(); root.position.set(x, 0, z); group.add(root);
  root.userData.tree = true;
  const rand = TREES.rng(seed * 7 + 3), pk = ['oak', 'maple', 'oak', 'poplar', 'maple'][Math.floor(rand() * 5)], kind = only || pk;
  const bk = TREES.barkMat(kind === 'poplar' ? 'nigra' : kind, [1, 3]), leafK = kind;
  const th = h * (kind === 'oak' ? .4 : kind === 'poplar' ? .55 : .45);
  const trunk = new THREE.Mesh(TREES.trunkGeo(th, h * .02 + .06, h * .04 + .12, 6, .08, 5), bk); trunk.position.y = th / 2; trunk.castShadow = true; trunk.rotation.z = (rand() - .5) * .08; root.add(trunk);
  const crown = new THREE.Group(); crown.position.y = th * .92; root.add(crown);
  const sway = [], n = kind === 'oak' ? 6 : 5;
  const spread = kind === 'oak' ? .62 : kind === 'poplar' ? .3 : .45, rise = kind === 'oak' ? .5 : kind === 'poplar' ? .9 : .65;
  for (let i = 0; i < n; i++) {
    const a = i * 2.399 + rand() * .6, len = h * (.32 + rand() * .12), tip = [Math.cos(a) * len * spread, len * rise, Math.sin(a) * len * spread];
    const lg = new THREE.Group(); crown.add(lg);
    TREES.limb(lg, [0, -.2, 0], tip, h * .016 + .05, .025, bk, kind === 'oak' ? .35 : .08);
    const c = TREES.clump(leafK, h * (.15 + rand() * .05) * (kind === 'poplar' ? .85 : 1), rand, { sy: kind === 'poplar' ? 1.3 : .85, cards: 22 }); c.position.set(tip[0], tip[1] + .2, tip[2]); lg.add(c);
    sway.push(lg);
  }
  const top = TREES.clump(leafK, h * .17, rand, { sy: kind === 'poplar' ? 1.5 : .8, cards: 20 }); top.position.y = h * (kind === 'poplar' ? .5 : .32); crown.add(top); sway.push(top);
  root.userData.windPhase = seed * .73; root.userData.swayParts = sway; windTrees.push(root);
  return root;
}
function addCropRows(group, cx, cz, rows, length, spacing, kind='maize', seed=1) {
  let state=(seed*2654435761)>>>0; const rand=()=>{state=(state*1664525+1013904223)>>>0;return state/4294967296;};
  for(let r=0;r<rows;r++){
    for(let i=0;i<length;i++){
      const x=cx+(r-(rows-1)/2)*spacing+(rand()-.5)*.18;
      const z=cz+(i-(length-1)/2)*.72+(rand()-.5)*.22;
      const plant=new THREE.Group();plant.position.set(x,0,z);group.add(plant);
      const h=kind==='maize'?1.85+rand()*.8:.62+rand()*.26;
      const stem=new THREE.Mesh(new THREE.CylinderGeometry(.025,.045,h,5),mat(kind==='maize'?0x555c35:0x55583a,1));stem.position.y=h/2;plant.add(stem);
      const leaves=[];
      const n=kind==='maize'?6:4;
      for(let j=0;j<n;j++){
        const leaf=new THREE.Mesh(new THREE.ConeGeometry(kind==='maize'?.10:.045,kind==='maize'?.92:.48,5),mat(kind==='maize'?(j%2?0x616b3b:0x465333):(j%2?0x77744b:0x5e6540),1));
        const side=j%2?1:-1;leaf.position.set(side*(.16+(j%3)*.045),h*(.32+(j%3)*.13),0);leaf.rotation.z=side*(.66+(j%2)*.15);leaf.rotation.x=(rand()-.5)*.35;plant.add(leaf);leaves.push(leaf);
      }
      if(kind==='maize'&&rand()>.30){const cob=new THREE.Mesh(new THREE.CylinderGeometry(.045,.055,.36,7),mat(0x9d874b,1));cob.position.set(.08,h*.55,.03);cob.rotation.z=.48;plant.add(cob);}
      plant.userData.windPhase=rand()*6.28;plant.userData.leaves=leaves;plant.userData.windBase=kind==='maize'?.08:.14;
      cropPlants.push(plant);
    }
  }
}

function roundedHousing(w,h,d,r,material,bevel=.025){
  const sh=new THREE.Shape(),x=-w/2,y=-h/2;
  sh.moveTo(x+r,y);sh.lineTo(x+w-r,y);sh.quadraticCurveTo(x+w,y,x+w,y+r);
  sh.lineTo(x+w,y+h-r);sh.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  sh.lineTo(x+r,y+h);sh.quadraticCurveTo(x,y+h,x,y+h-r);
  sh.lineTo(x,y+r);sh.quadraticCurveTo(x,y,x+r,y);
  const geo=new THREE.ExtrudeGeometry(sh,{depth:d,steps:1,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3,curveSegments:8});
  geo.translate(0,0,-d/2);geo.computeVertexNormals();return new THREE.Mesh(geo,material);
}
function tubeBetween(group,a,b,radius,material,segments=8){
  const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),delta=B.clone().sub(A),length=delta.length();
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius*.86,radius,length,segments),material);
  mesh.position.copy(A).add(B).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());group.add(mesh);return mesh;
}
function buildGasHeater(group,x,y,z,scale=1){
  const root=new THREE.Group();root.position.set(x,y,z);root.scale.setScalar(scale);group.add(root);
  const enamel=mat(0x3b3932,.68,{metalness:.36,map:TEX.metal,bumpScale:.035}),silver=mat(0x85847a,.46,{metalness:.72}),black=mat(0x141614,.8),ceramic=mat(0x5b3828,.82,{emissive:0x481b0c,emissiveIntensity:.3});
  const shell=roundedHousing(1.18,1.42,.48,.14,enamel,.045);shell.position.y=.92;root.add(shell);
  const hood=roundedHousing(1.12,.42,.51,.12,silver,.035);hood.position.set(0,1.70,0);root.add(hood);
  const base=roundedHousing(1.06,.16,.5,.08,mat(0x282722,.72,{metalness:.55}),.025);base.position.y=.14;root.add(base);
  const topVent=new THREE.Group();topVent.position.set(0,1.48,.255);root.add(topVent);
  for(let i=0;i<8;i++){const slat=roundedHousing(.92,.025,.025,.012,black,.006);slat.position.set(0,i*.034,0);topVent.add(slat);}
  for(let p=0;p<3;p++){
    const panel=new THREE.Mesh(new THREE.CylinderGeometry(.14,.18,.69,10),ceramic);panel.rotation.z=Math.PI/2;panel.scale.set(1,.55,1);panel.position.set((p-1)*.29,.77,.02);root.add(panel);
    const face=new THREE.Mesh(new THREE.PlaneGeometry(.22,.58),new THREE.MeshBasicMaterial({color:p===1?0x713d23:0x44261b,transparent:true,opacity:.18,side:THREE.DoubleSide}));face.position.set((p-1)*.29,.77,.246);root.add(face);
  }
  const guard=new THREE.Group();guard.position.set(0,.72,.29);root.add(guard);
  for(let i=0;i<7;i++){const rail=new THREE.Mesh(new THREE.TorusGeometry(.63,.018,5,28,Math.PI),silver);rail.rotation.z=Math.PI/2;rail.rotation.y=Math.PI/2;rail.scale.set(.55,.6,1);rail.position.y=(i-3)*.105;guard.add(rail);}
  for(const side of [-1,1])tubeBetween(root,[side*.49,.39,.29],[side*.49,1.11,.29],.018,silver,7);
  const dial=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,.055,18),silver);dial.rotation.x=Math.PI/2;dial.position.set(.39,.29,.28);root.add(dial);
  const dialMark=new THREE.Mesh(new THREE.BoxGeometry(.012,.055,.012),M.black);dialMark.position.set(.39,.29,.316);dialMark.rotation.z=-.42;root.add(dialMark);
  const pilot=new THREE.Mesh(new THREE.SphereGeometry(.025,8,6),glow(0xe66a26,.35));pilot.position.set(-.39,.32,.29);root.add(pilot);
  const label=new THREE.Mesh(new THREE.PlaneGeometry(.38,.09),new THREE.MeshBasicMaterial({map:makeLabelTexture('RADIANT / LPG',512,128),transparent:true,side:THREE.DoubleSide}));label.position.set(0,1.19,.252);root.add(label);
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const leg=new THREE.Mesh(new THREE.CylinderGeometry(.035,.045,.19,8),silver);leg.position.set(sx*.43,.06,sz*.17);root.add(leg);
    const wheel=new THREE.Mesh(new THREE.TorusGeometry(.055,.018,6,14),black);wheel.rotation.y=Math.PI/2;wheel.position.set(sx*.43,.045,sz*.17);root.add(wheel);
  }
  const hoseCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(.48,.28,-.15),new THREE.Vector3(.69,.2,-.28),new THREE.Vector3(.72,.08,-.55),new THREE.Vector3(.88,.06,-.68)]);
  root.add(new THREE.Mesh(new THREE.TubeGeometry(hoseCurve,18,.025,7,false),mat(0x27251f,.9,{metalness:.15})));
  const coupling=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.12,10),silver);coupling.rotation.x=Math.PI/2;coupling.position.set(.88,.06,-.67);root.add(coupling);
  root.userData.pilot=pilot;return root;
}
function buildEarplugCase(group,x,y,z){
  const root=new THREE.Group();root.position.set(x,y,z);group.add(root);
  const brass=mat(0x8a7048,.42,{metalness:.72}),inside=mat(0x2b2924,.8),wax=mat(0xb77770,.92);
  const body=new THREE.Mesh(new THREE.CylinderGeometry(.105,.12,.19,24),brass);body.position.y=.105;root.add(body);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(.105,.012,6,24),mat(0xc5a36e,.35,{metalness:.82}));rim.position.y=.20;root.add(rim);
  const lid=new THREE.Mesh(new THREE.CylinderGeometry(.11,.11,.045,24),brass);lid.position.set(.22,.22,0);lid.rotation.z=-.18;root.add(lid);
  const lip=new THREE.Mesh(new THREE.TorusGeometry(.10,.009,5,24),inside);lip.position.set(.22,.244,0);root.add(lip);
  const chainCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(.09,.22,0),new THREE.Vector3(.16,.3,.03),new THREE.Vector3(.24,.25,.02),new THREE.Vector3(.22,.18,0)]);
  root.add(new THREE.Mesh(new THREE.TubeGeometry(chainCurve,18,.008,5,false),brass));
  for(let i=0;i<2;i++){const plug=new THREE.Mesh(new THREE.CapsuleGeometry(.035,.095,4,8),wax);plug.scale.set(.8,1,.8);plug.position.set((i?-.05:.05),.31+i*.018,.02);plug.rotation.z=(i?-.22:.22);root.add(plug);}
  return root;
}
function buildReelRecorder(group,x,y,z,scale=1){
  const root=new THREE.Group();root.position.set(x,y,z);root.scale.setScalar(scale);group.add(root);
  const cabinet=mat(0x38352e,.62,{map:TEX.wood,bumpScale:.03}),panel=mat(0x6e716d,.38,{metalness:.58}),black=mat(0x171916,.66),steel=mat(0xaaa79b,.32,{metalness:.78}),red=glow(0xc13a28,.75);
  const body=roundedHousing(2.52,.92,.82,.12,cabinet,.04);body.position.y=.53;root.add(body);
  const face=roundedHousing(2.34,.57,.045,.065,panel,.025);face.position.set(0,.65,.432);root.add(face);
  const top=roundedHousing(2.30,.12,.72,.055,cabinet,.025);top.position.set(0,1.03,0);root.add(top);
  const meters=[];
  for(const side of [-1,1]){
    const housing=new THREE.Mesh(new THREE.BoxGeometry(.55,.27,.055),black);housing.position.set(side*.79,.78,.475);root.add(housing);
    const screen=new THREE.Mesh(new THREE.PlaneGeometry(.46,.19),new THREE.MeshBasicMaterial({map:makeLabelTexture('VU  -20  -10  0  +3',512,128),color:0xb7b59f,side:THREE.DoubleSide}));screen.position.set(side*.79,.79,.507);root.add(screen);
    const pivot=new THREE.Group();pivot.position.set(side*.79,.72,.519);root.add(pivot);
    const needle=new THREE.Mesh(new THREE.BoxGeometry(.008,.115,.008),mat(0xc65b43,.45,{metalness:.3}));needle.position.y=.05;needle.rotation.z=.08;pivot.add(needle);meters.push(pivot);
  }
  const reels=[];
  for(const side of [-1,1]){
    const spool=new THREE.Group();spool.position.set(side*.69,1.48,.43);root.add(spool);
    const flange=new THREE.Mesh(new THREE.CylinderGeometry(.39,.39,.075,48),steel);flange.rotation.x=Math.PI/2;spool.add(flange);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.365,.026,7,40),mat(0x464640,.4,{metalness:.75}));spool.add(ring);
    const hub=new THREE.Mesh(new THREE.CylinderGeometry(.10,.10,.12,24),black);hub.rotation.x=Math.PI/2;spool.add(hub);
    for(let i=0;i<6;i++){
      const spoke=new THREE.Mesh(new THREE.BoxGeometry(.045,.55,.025),panel);spoke.position.z=.045;spoke.rotation.z=i*Math.PI/3;spool.add(spoke);
      const a=i*Math.PI/3,aperture=new THREE.Mesh(new THREE.CircleGeometry(.035,10),black);aperture.position.set(Math.cos(a)*.245,Math.sin(a)*.245,.065);spool.add(aperture);
    }
    const cap=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,.13,16),steel);cap.rotation.x=Math.PI/2;cap.position.z=.09;spool.add(cap);
    reels.push(spool);rotatingMachines.push({mesh:spool,speed:side<0?.34:-.29});
  }
  for(const px of [-.30,.30]){const guide=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.28,10),steel);guide.position.set(px,1.13,.42);guide.rotation.z=.18;root.add(guide);}
  const headBlock=roundedHousing(.40,.16,.13,.035,black,.012);headBlock.position.set(0,1.17,.42);root.add(headBlock);
  [['STOP',-.82,0x5d5b54],['PLAY',-.42,0x4d5949],['REC',0,0x8b3026],['REW',.42,0x6b6757],['FWD',.82,0x6b6757]].forEach(([label,bx,col])=>{
    const btn=new THREE.Mesh(new THREE.CylinderGeometry(.07,.075,.07,14),mat(col,.4,{metalness:.42}));btn.position.set(bx,.22,.45);root.add(btn);
    const cap=new THREE.Mesh(new THREE.CylinderGeometry(.045,.05,.018,14),steel);cap.position.set(bx,.265,.45);root.add(cap);
  });
  const lamp=new THREE.Mesh(new THREE.SphereGeometry(.026,8,6),red);lamp.position.set(-.99,.49,.48);root.add(lamp);
  const label=new THREE.Mesh(new THREE.PlaneGeometry(.72,.09),new THREE.MeshBasicMaterial({map:makeLabelTexture('STEREO / 19 CM-SEC',512,128),side:THREE.DoubleSide,transparent:true}));label.position.set(0,.48,.478);root.add(label);
  const path=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-.29,1.48,.44),new THREE.Vector3(-.16,1.26,.45),new THREE.Vector3(0,1.25,.45),new THREE.Vector3(.16,1.26,.45),new THREE.Vector3(.29,1.48,.44)]),20,.012,5,false),steel);root.add(path);
  root.userData.reels=reels;root.userData.meters=meters;root.userData.recordLamp=lamp;return root;
}
function buildPaperback(group,x,y,z){
  const root=new THREE.Group();root.position.set(x,y,z);root.rotation.set(-.06,.15,-.035);group.add(root);
  const pages=roundedHousing(.36,.48,.055,.025,mat(0xbeb39a,.98),.012);pages.position.z=-.008;root.add(pages);
  const cover=roundedHousing(.38,.50,.018,.028,mat(0x45372c,.92,{map:TEX.wood}),.012);cover.position.z=.04;root.add(cover);
  const spine=roundedHousing(.055,.49,.07,.025,mat(0x29231e,.96),.012);spine.position.x=-.17;root.add(spine);
  for(let i=0;i<15;i++){const line=new THREE.Mesh(new THREE.BoxGeometry(.28,.002,.001),mat(i%4===0?0x91866f:0x776f60,.99));line.position.set(.015,.19-i*.025,.078);root.add(line);}
  const title=new THREE.Mesh(new THREE.PlaneGeometry(.31,.17),new THREE.MeshBasicMaterial({map:makeLabelTexture('NIETZSCHE / ASCETIC IDEAL',512,256),transparent:true,side:THREE.DoubleSide}));title.position.set(.015,.055,.081);root.add(title);
  const corner=new THREE.Mesh(new THREE.TorusGeometry(.032,.006,4,12),M.gold);corner.position.set(.13,-.20,.085);root.add(corner);return root;
}
function buildThermos(group,x,y,z){
  const root=new THREE.Group();root.position.set(x,y,z);group.add(root);
  const enamel=mat(0x6c3328,.38,{metalness:.48}),steel=mat(0x9b988a,.32,{metalness:.82}),dark=mat(0x2a2823,.8);
  const body=new THREE.Mesh(new THREE.CylinderGeometry(.12,.14,.60,24),enamel);body.position.y=.34;root.add(body);
  const shoulder=new THREE.Mesh(new THREE.CylinderGeometry(.105,.12,.12,24),enamel);shoulder.position.y=.70;root.add(shoulder);
  const neck=new THREE.Mesh(new THREE.CylinderGeometry(.075,.09,.08,20),steel);neck.position.y=.80;root.add(neck);
  const cup=new THREE.Mesh(new THREE.CylinderGeometry(.105,.09,.14,20,1,true),steel);cup.position.y=.91;root.add(cup);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(.098,.009,6,22),steel);rim.position.y=.98;root.add(rim);
  const band=new THREE.Mesh(new THREE.TorusGeometry(.126,.012,6,24),dark);band.position.y=.21;root.add(band);
  const handle=new THREE.Mesh(new THREE.TorusGeometry(.10,.018,7,18,Math.PI),steel);handle.position.set(.15,.56,0);handle.rotation.z=Math.PI/2;root.add(handle);
  const maker=new THREE.Mesh(new THREE.PlaneGeometry(.12,.10),new THREE.MeshBasicMaterial({map:makeLabelTexture('I / 13',256,128),transparent:true,side:THREE.DoubleSide}));maker.position.set(0,.39,.142);root.add(maker);return root;
}
function buildCombineHarvester(group,x,z,scale=1){
  const root=new THREE.Group();root.position.set(x,0,z);root.scale.setScalar(scale);group.add(root);
  const bodyMat=mat(0x594332,.76,{map:TEX.rust,bumpScale:.07}),trim=mat(0x302e27,.72,{metalness:.34}),glass=new THREE.MeshStandardMaterial({color:0x202b2b,roughness:.18,metalness:.08,transparent:true,opacity:.48,side:THREE.DoubleSide}),steel=mat(0x8d897d,.42,{metalness:.7});
  const chassis=roundedHousing(2.05,.78,3.15,.22,bodyMat,.06);chassis.position.y=.9;root.add(chassis);
  const engineHood=roundedHousing(1.7,.56,1.05,.20,bodyMat,.05);engineHood.position.set(0,1.42,-.91);root.add(engineHood);
  const cab=roundedHousing(1.45,1.03,1.23,.16,glass,.04);cab.position.set(0,1.78,.34);root.add(cab);
  const roof=roundedHousing(1.62,.13,1.43,.08,bodyMat,.03);roof.position.set(0,2.34,.34);root.add(roof);
  const exhaust=new THREE.Mesh(new THREE.CylinderGeometry(.045,.055,.72,10),trim);exhaust.position.set(.62,2.12,-.82);root.add(exhaust);
  const exhaustCap=new THREE.Mesh(new THREE.TorusGeometry(.05,.012,5,16),steel);exhaustCap.position.set(.62,2.48,-.82);exhaustCap.rotation.x=Math.PI/2;root.add(exhaustCap);
  for(const side of [-1,1]){
    const mirrorArm=new THREE.CylinderGeometry(.014,.018,.42,6);const arm=new THREE.Mesh(mirrorArm,steel);arm.position.set(side*.91,1.82,.55);arm.rotation.z=side*.24;root.add(arm);
    const mirror=new THREE.Mesh(new THREE.BoxGeometry(.16,.22,.045),trim);mirror.position.set(side*1.02,1.99,.58);root.add(mirror);
    for(const zz of [-1.12,1.05]){
      const wheel=new THREE.Group();wheel.position.set(side*.99,.53,zz);root.add(wheel);
      const tyre=new THREE.Mesh(new THREE.CylinderGeometry( .37,.37,.24,20),M.black);tyre.rotation.z=Math.PI/2;wheel.add(tyre);
      const rim=new THREE.Mesh(new THREE.TorusGeometry(.26,.035,7,24),steel);rim.rotation.y=Math.PI/2;wheel.add(rim);
      const hub=new THREE.Mesh(new THREE.CylinderGeometry(.105,.105,.26,16),trim);hub.rotation.z=Math.PI/2;wheel.add(hub);
      for(let i=0;i<8;i++){const lug=new THREE.Mesh(new THREE.SphereGeometry(.018,6,5),steel);const a=i*Math.PI/4;lug.position.set(0,Math.cos(a)*.18,Math.sin(a)*.18);wheel.add(lug);}
      (root.userData.wheels||(root.userData.wheels=[])).push(wheel);
    }
  }
  // Header cutter, rotating reel and crop dividers.
  const header=new THREE.Group();header.position.set(0,.52,2.02);root.add(header);root.userData.headerReel=header;
  const beam=roundedHousing(2.75,.22,.25,.07,trim,.02);beam.position.set(0,0,.05);header.add(beam);
  const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.095,.095,2.55,18),steel);shaft.rotation.z=Math.PI/2;shaft.position.set(0,.34,-.02);header.add(shaft);
  for(let side of [-1,1]){
    const dividerCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(side*1.18,0,.18),new THREE.Vector3(side*1.38,.34,.48),new THREE.Vector3(side*1.35,.72,.8)]);
    header.add(new THREE.Mesh(new THREE.TubeGeometry(dividerCurve,14,.028,6,false),steel));
  }
  const reel=new THREE.Group();reel.position.set(0,.36,-.02);header.add(reel);root.userData.reel=reel;
  for(let side of [-1,1]){
    const hoop=new THREE.Mesh(new THREE.TorusGeometry(.43,.022,6,32),steel);hoop.position.x=side*1.05;reel.add(hoop);
    for(let i=0;i<10;i++){const a=i*Math.PI/5,bar=tubeBetween(reel,[side*1.05,Math.cos(a)*.39,Math.sin(a)*.39],[side*1.05,Math.cos(a+Math.PI/5)*.39,Math.sin(a+Math.PI/5)*.39],.018,trim,6);bar.rotation.x=0;}
  }
  const cutter=new THREE.Mesh(new THREE.CylinderGeometry(.028,.028,2.85,8),steel);cutter.rotation.z=Math.PI/2;cutter.position.set(0,-.14,.19);header.add(cutter);
  for(let i=0;i<25;i++){const tooth=new THREE.Mesh(new THREE.ConeGeometry(.035,.18,5),steel);tooth.position.set(-1.3+i*.108,-.25,.2);tooth.rotation.x=Math.PI;header.add(tooth);}
  for(let side of [-1,1]){
    const light=new THREE.Mesh(new THREE.SphereGeometry(.055,8,6),glow(0xb56c31,.55));light.position.set(side*.72,1.1,-1.54);root.add(light);
  }
  root.userData.body=chassis;return root;
}
function buildTrowel(group,x,y,z){
  const root=new THREE.Group();root.position.set(x,y,z);group.add(root);
  const bladeShape=new THREE.Shape();bladeShape.moveTo(0,0);bladeShape.lineTo(.16,.30);bladeShape.quadraticCurveTo(.20,.39,.15,.46);bladeShape.lineTo(-.15,.46);bladeShape.quadraticCurveTo(-.20,.39,-.16,.30);bladeShape.closePath();
  const bladeGeo=new THREE.ExtrudeGeometry(bladeShape,{depth:.025,bevelEnabled:true,bevelThickness:.012,bevelSize:.01,bevelSegments:2,steps:1});bladeGeo.computeVertexNormals();
  const blade=new THREE.Mesh(bladeGeo,mat(0x73766f,.42,{metalness:.68}));blade.position.y=.13;root.add(blade);
  const tang=new THREE.Mesh(new THREE.CylinderGeometry(.025,.032,.22,8),mat(0x85877f,.42,{metalness:.68}));tang.position.y=.56;root.add(tang);
  const handle=new THREE.Mesh(new THREE.CylinderGeometry(.055,.045,.34,10),mat(0x553b28,.94,{map:TEX.wood}));handle.position.y=.82;root.add(handle);
  const cap=new THREE.Mesh(new THREE.SphereGeometry(.055,8,6),M.darkWood);cap.position.y=1.0;root.add(cap);return root;
}
function buildCRT(group,x,y,z){
  const root=new THREE.Group();root.position.set(x,y,z);group.add(root);
  const caseMat=mat(0x292720,.72,{map:TEX.wood,bumpScale:.025}),bezelMat=mat(0x5a5142,.65,{metalness:.22});
  const housing=roundedHousing(1.72,1.27,.72,.17,caseMat,.06);housing.position.y=.68;root.add(housing);
  const bezel=roundedHousing(1.37,1.02,.08,.19,bezelMat,.035);bezel.position.set(-.02,.70,.37);root.add(bezel);
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(1.20,.84),new THREE.MeshBasicMaterial({map:makeLabelTexture('THE ROOM IS STILL HERE',512,320),color:0x9ba096,side:THREE.DoubleSide}));screen.position.set(-.02,.70,.423);root.add(screen);
  for(const side of [-1,1]){const dial=new THREE.Mesh(new THREE.CylinderGeometry(.055,.055,.06,16),bezelMat);dial.rotation.x=Math.PI/2;dial.position.set(side*.64,.22,.38);root.add(dial);}
  for(const side of [-1,1]){const foot=new THREE.Mesh(new THREE.CylinderGeometry(.06,.08,.16,8),mat(0x191815,.9));foot.position.set(side*.55,.02,0);root.add(foot);}
  const aerial=new THREE.Group();aerial.position.set(.48,1.34,-.22);root.add(aerial);
  tubeBetween(aerial,[0,0,0],[.24,.52,0],.012,bezelMat,6);tubeBetween(aerial,[0,0,0],[-.2,.42,0],.012,bezelMat,6);
  return root;
}
// v28: tabletops that arms must not pass through (see clearSurfaces in rig.js). World boxes are
// computed once, the first time anyone sits or stands near them; tables do not move.
const SURFACES = [];
function surfacesNear(o) {
  const out = surfacesNear.out || (surfacesNear.out = []); out.length = 0;
  for (const r of SURFACES) {
    if (!r.userData.box) { r.updateWorldMatrix(true, true); r.userData.box = new THREE.Box3().setFromObject(r); }
    const b = r.userData.box, wp = o.getWorldPosition(surfacesNear.v || (surfacesNear.v = new THREE.Vector3()));
    if (wp.x > b.min.x - 1.3 && wp.x < b.max.x + 1.3 && wp.z > b.min.z - 1.3 && wp.z < b.max.z + 1.3 && Math.abs(wp.y - b.min.y) < 1.5) out.push(b);
  }
  return out;
}
function addWoodTable(group,x,z,w=2.6,d=1.25,h=.82,seed=1){
  const root=new THREE.Group();root.position.set(x,0,z);group.add(root);
  SURFACES.push(root);
  const top=roundedHousing(w,h*.09,d,.07,seed%2?M.wood:M.darkWood,.025);top.position.y=h;root.add(top);
  const grain=mat(0x6b523a,.98,{map:TEX.wood});
  const n=Math.max(3,Math.round(d/.28));
  for(let i=1;i<n;i++){const zz=-d/2+i*d/n;const path=new THREE.LineCurve3(new THREE.Vector3(-w*.43,h+.047,zz),new THREE.Vector3(w*.43,h+.047,zz));root.add(new THREE.Mesh(new THREE.TubeGeometry(path,1,.004,4,false),grain));}
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const leg=new THREE.Mesh(new THREE.CylinderGeometry(.07,.105,h-.06,10),M.darkWood);leg.position.set(sx*(w/2-.16),(h-.06)/2,sz*(d/2-.15));root.add(leg);
    const collar=new THREE.Mesh(new THREE.TorusGeometry(.075,.012,5,12),M.rust);collar.position.set(sx*(w/2-.16),.14,sz*(d/2-.15));root.add(collar);
  }
  for(const side of [-1,1]){
    const apron=roundedHousing(w-.22,.14,.09,.04,M.darkWood,.018);apron.position.set(0,h-.13,side*(d/2-.105));root.add(apron);
    const sideApron=roundedHousing(.10,.14,d-.22,.04,M.darkWood,.018);sideApron.position.set(side*(w/2-.105),h-.13,0);root.add(sideApron);
  }
  root.userData.seed=seed;return root;
}
function addWoodChair(group,x,z,rot=0,scale=1){
  const root=new THREE.Group();root.position.set(x,0,z);root.rotation.y=rot;root.scale.setScalar(scale);group.add(root);
  const seat=roundedHousing(.62,.085,.58,.065,M.wood,.022);seat.position.y=.49;root.add(seat);
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const leg=new THREE.Mesh(new THREE.CylinderGeometry(.037,.065,.48,9),M.darkWood);leg.position.set(sx*.245,.24,sz*.22);root.add(leg);
    const foot=new THREE.Mesh(new THREE.SphereGeometry(.045,8,6),M.darkWood);foot.scale.set(1,.48,1);foot.position.set(sx*.245,.025,sz*.22);root.add(foot);
  }
  for(const sx of [-1,1]){
    tubeBetween(root,[sx*.245,.54,-.235],[sx*.245,1.16,-.235],.04,M.darkWood,8);
    const peg=new THREE.Mesh(new THREE.SphereGeometry(.052,8,6),M.gold);peg.position.set(sx*.245,1.16,-.235);root.add(peg);
  }
  const backCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(-.29,.82,-.24),new THREE.Vector3(-.31,1.04,-.26),new THREE.Vector3(-.22,1.17,-.26),new THREE.Vector3(0,1.20,-.26),new THREE.Vector3(.22,1.17,-.26),new THREE.Vector3(.31,1.04,-.26),new THREE.Vector3(.29,.82,-.24)]);
  root.add(new THREE.Mesh(new THREE.TubeGeometry(backCurve,22,.045,8,false),M.darkWood));
  for(let i=-1;i<=1;i++){const slat=new THREE.Mesh(new THREE.CylinderGeometry(.018,.022,.28,7),M.wood);slat.position.set(i*.13,.93,-.25);root.add(slat);}
  const brace=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.50,7),M.darkWood);brace.rotation.z=Math.PI/2;brace.position.set(0,.22,0);root.add(brace);
  return root;
}
function addBench(group,x,z,rot=0){
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;group.add(g);
  const seat=roundedHousing(1.78,.10,.50,.07,M.wood,.025);seat.position.y=.49;g.add(seat);
  for(const side of [-1,1]){
    const leg=new THREE.Mesh(new THREE.CylinderGeometry(.05,.08,.48,9),M.darkWood);leg.position.set(side*.64,.24,0);g.add(leg);
    tubeBetween(g,[side*.72,.52,-.18],[side*.72,1.25,-.18],.045,M.darkWood,8);
  }
  const railCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(-.82,.86,-.18),new THREE.Vector3(-.88,1.17,-.18),new THREE.Vector3(-.72,1.27,-.18),new THREE.Vector3(.72,1.27,-.18),new THREE.Vector3(.88,1.17,-.18),new THREE.Vector3(.82,.86,-.18)]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(railCurve,20,.055,8,false),M.darkWood));
  const brace=new THREE.Mesh(new THREE.CylinderGeometry(.035,.04,.78,8),M.darkWood);brace.rotation.z=Math.PI/2;brace.position.y=.22;g.add(brace);return g;
}

// -----------------------------------------------------------------------------
// World construction — six spaces, connected by thresholds.
// -----------------------------------------------------------------------------
function newZone(name, fogColor, density, bounds, spawn) {
  const group = new THREE.Group(); group.name = name; group.visible = false; scene.add(group);
  const ambient = new THREE.HemisphereLight(0x9ba4a0, 0x2d3028, .30); group.add(ambient);
  const moon = new THREE.DirectionalLight(0xc5c9c2, .38); moon.position.set(-18, 28, 14); group.add(moon); group.add(moon.target);
  // Outdoor spaces get a real shadow-casting sky light that follows the player (see updateShadowRig).
  const outdoor = ['road', 'forest'].includes(name);
  moon.castShadow = outdoor && !lowFx;
  if (moon.castShadow) {
    moon.shadow.mapSize.set(2048, 2048); const c = moon.shadow.camera; c.left = c.bottom = -30; c.right = c.top = 30; c.near = 1; c.far = 120;
    moon.shadow.bias = -.0006; moon.shadow.normalBias = .045; moon.shadow.radius = 3;
  }
  moon.userData.offset = new THREE.Vector3(-18, 32, 14);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(bounds.maxX - bounds.minX + 160, bounds.maxZ - bounds.minZ + 160), ['road', 'forest'].includes(name) ? M.grass : M.ground); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.position.set((bounds.minX + bounds.maxX) / 2, -.025, (bounds.minZ + bounds.maxZ) / 2); group.add(floor);
  const z = { name, group, bounds, spawn: new THREE.Vector3(...spawn), interactables: [], solids: [], fogColor, density, fog: null, mist: null, decor: [], ambient, moon };
  group.userData.interactables = z.interactables;
  zones[name] = z; return z;
}
function solid(z, x, zpos, w, d) { z.solids.push({ minX: x - w / 2, maxX: x + w / 2, minZ: zpos - d / 2, maxZ: zpos + d / 2 }); }
// The cult's departures, the Primo and the slaughterhouse carry the threat.
function triggerKillScene() {
  if(scenePlayed || !zones.church) return;
  scenePlayed=true;
  const z=zones.church;
  // Never create replacement extras: Walter and Dario are two of the thirteen.
  const victim=cultRoster.find(n=>n.name==='Dario'&&['present','queued'].includes(n.fate));
  const executioner=cultRoster.find(n=>n.name==='Walter'&&['present','queued'].includes(n.fate));
  if(!victim || !executioner){
    storyFlags.add('empty-choir');
    audio?.mechanicalEvent('bell');
    showToast('THE NAVE IS FULL OF NOTHING BUT THE RECORDING.');
    return;
  }
  removeQueuedCultist(victim);removeQueuedCultist(executioner);
  victim.fate='present';executioner.fate='present';
  transferCultist(victim,z,0,-1.9);transferCultist(executioner,z,2.7,-2.1);
  victim.object.scale.set(1.0,.9,1.0);victim.prompt='';executioner.object.scale.set(1.12,1.1,1.12);executioner.prompt='';
  for(const npc of [victim,executioner]){const ix=z.interactables.findIndex(v=>v.id===npc.id);if(ix>=0)z.interactables.splice(ix,1);}
  const stain=new THREE.Mesh(new THREE.CircleGeometry(.85,32),new THREE.MeshBasicMaterial({map:paintPool(1),color:0x8a6060,transparent:true,opacity:0,depthWrite:false}));
  stain.rotation.x=-Math.PI/2;stain.position.set(0,.015,-1.8);z.group.add(stain);
  const event={id:'cantore_scene',type:'event',object:victim.object,point:victim.object.position,radius:4.8,prompt:'[ E ] KEEP HOLDING THE ROPE',done:false,run:()=>{
    if(event.done)return;event.done=true;controls.unlock();dialogueOpen=true;
    $('speaker').textContent='RECORDING / 03:17';
    $('subtitle').textContent='Your hand remains closed around the rope. Dario does not resist. Walter stands behind him with both hands open. The bell keeps moving while Dario looks toward the altar.';
    speakVoice('Your hand remains closed around the rope. Dario does not resist. Walter stands behind him with both hands open.','RECORDING');
    $('subtitle-wrap').classList.add('visible');$('dialogue-options').innerHTML='<button class="dialogue-option" id="event-continue"><b>[↵]</b>Open your hand.</button>';
    $('event-continue').onclick=()=>{
      if('speechSynthesis'in window)window.speechSynthesis.cancel();$('subtitle-wrap').classList.remove('visible');dialogueOpen=false;
      stain.material.opacity=.82;victim.object.rotation.x=1.42;victim.object.position.y=-.45;victim.fate='dead';victim.object.visible=true;
      executioner.object.position.set(3.8,0,-3.7);executioner.object.rotation.y=Math.PI;executioner.fate='present';
      storyFlags.add('dario-bell-death');storyFlags.add('bell-released');nudgeHouse('accordo',1,true);if(storyRef.churchBell)storyRef.churchBell.userData.ringing=false;
      journal.push({id:'bell-rope',title:'The Rope in Your Hand',description:'You held the bell rope while Walter stood behind Dario. You did not choose the order, but you kept the bell moving. Your hand was steady. The sound reached the nave after Dario had fallen.',kind:'witness account',zone:'church'});updateJournalCount();
      flashFragment('collapse',175);setTimeout(()=>{audio?.mechanicalNoise(.24,620,.9,.13,0);audio?.mechanicalTone(93,36,1.1,'sawtooth',.075,0);},1080);
      queueCultFate('the nave',executioner,'vanish');scheduleCultSceneFates(1,'the bell','collapse');
      fear=Math.min(1,fear+.28);glitchPulse=1.2;requestMouseLock();showToast('THE BELL CONTINUES AFTER YOUR HAND OPENS.');
    };
  }};
  z.interactables.push(event);
}
function triggerAnnaScene(z, annaMarker) {
  const anna=cultRoster.find(n=>n.name==='Anna');
  if(!anna || !annaMarker)return;
  const stain=new THREE.Mesh(new THREE.CircleGeometry(.62,28),new THREE.MeshBasicMaterial({map:paintPool(2),color:0x8a6060,transparent:true,opacity:0,depthWrite:false}));
  stain.rotation.x=-Math.PI/2;stain.position.set(-5.2,.018,1.2);z.group.add(stain);
  const ev={id:'anna_scene',type:'event',object:annaMarker,point:annaMarker.position,radius:3.4,prompt:'[ E ] LOOK AT THE EMPTY CHAIR',done:false,run:()=>{
    if(ev.done)return;ev.done=true;controls.unlock();dialogueOpen=true;
    const annaStillPresent=['present','queued'].includes(anna.fate);
    $('speaker').textContent='ANNA / KITCHEN';
    $('subtitle').textContent=annaStillPresent?'Anna sets the plate before an empty place. “He only eats when nobody is looking.” The kitchen light goes out.':'The plate is still warm. The chair was empty before you entered. Someone continues to chew inside the wall.';
    speakVoice($('subtitle').textContent,'Anna');$('subtitle-wrap').classList.add('visible');
    $('dialogue-options').innerHTML='<button class="dialogue-option" id="anna-continue"><b>[↵]</b>Remain still.</button>';
    $('anna-continue').onclick=()=>{
      if('speechSynthesis'in window)window.speechSynthesis.cancel();$('subtitle-wrap').classList.remove('visible');dialogueOpen=false;
      if(annaStillPresent){
        removeQueuedCultist(anna);if(anna.object.parent!==z.group)transferCultist(anna,z,-5.2,1.2);
        anna.object.position.set(-5.2,-.35,1.2);anna.object.rotation.x=1.35;anna.object.visible=true;anna.fate='dead';
        stain.material.opacity=.72;z.group.children.filter(c=>c.isPointLight).forEach(l=>l.intensity*=.22);
        fear=Math.min(1,fear+.22);glitchPulse=1;audio?.killSting();scheduleCultSceneFates(1,'the place at the table','vanish');
        showToast('THE PLACE AT THE TABLE HAS BEEN OCCUPIED.');
      }else{
        storyFlags.add('anna-empty-place');stain.material.opacity=.42;audio?.mechanicalEvent('drawer');glitchPulse=1.1;
        showToast('THE CHAIR WAS EMPTY BEFORE YOU MADE YOUR CHOICE.');
      }
      requestMouseLock();
    };
  }};
  z.interactables.push(ev);
}

const rotatingMachines=[];
function addRoadSurfaceDetails(group) {
  // Leaf litter and flattened weeds are instanced to keep the open landscape light.
  const leafShape=new THREE.Shape();leafShape.moveTo(0,.14);leafShape.quadraticCurveTo(.14,.06,.07,-.13);leafShape.quadraticCurveTo(0,-.19,-.07,-.13);leafShape.quadraticCurveTo(-.14,.06,0,.14);
  const leafGeo=new THREE.ShapeGeometry(leafShape);const leafMat=new THREE.MeshStandardMaterial({color:0x655139,roughness:1,side:THREE.DoubleSide});
  const leaves=new THREE.InstancedMesh(leafGeo,leafMat,420);const dummy=new THREE.Object3D();
  for(let i=0;i<420;i++){let x=(Math.random()-.5)*120,z=(Math.random()-.5)*115;if(Math.abs(x)<7&&z>-28&&z<40)x+=(x<0?-8:8);dummy.position.set(x,.022+Math.random()*.006,z);dummy.rotation.set(-Math.PI/2,0,Math.random()*Math.PI*2);const sc=.35+Math.random()*1.5;dummy.scale.set(sc,sc,.6);dummy.updateMatrix();leaves.setMatrixAt(i,dummy.matrix);leaves.setColorAt(i,new THREE.Color().setHSL(.08+Math.random()*.08,.22,.18+Math.random()*.15));}group.add(leaves);
  const grassGeo=new THREE.PlaneGeometry(.06,.68,1,3);{const q=grassGeo.attributes.position;for(let k=0;k<q.count;k++){const u=q.getY(k)/.68+.5;q.setX(k,q.getX(k)*(1-u*.92)+u*u*.07);}grassGeo.computeVertexNormals();}const grassMat=new THREE.MeshStandardMaterial({color:0x66714a,roughness:1,side:THREE.DoubleSide});const grass=new THREE.InstancedMesh(grassGeo,grassMat,780);
  for(let i=0;i<780;i++){let x=(Math.random()-.5)*125,z=(Math.random()-.5)*120;if(Math.abs(x)<7&&z>-28&&z<40)x+=(x<0?-10:10);if(x>-32.5&&x<-23&&z>.5&&z<7)z-=9;/* the bank the last sight of Gabri is seen from */dummy.position.set(x,.30,z);dummy.rotation.set((Math.random()-.5)*.18,Math.random()*Math.PI,(Math.random()-.5)*.5);dummy.scale.set(.45+Math.random(),.45+Math.random()*1.5,1);dummy.updateMatrix();grass.setMatrixAt(i,dummy.matrix);grass.setColorAt(i,new THREE.Color().setHSL(.20+Math.random()*.08,.17,.18+Math.random()*.15));}group.add(grass);
  // Broken concrete flags and patched road shoulders.
  const paverMat=mat(0x65645d,1,{map:TEX.concrete});const pavers=new THREE.InstancedMesh(new THREE.BoxGeometry(1.15,.09,.72),paverMat,85);
  for(let i=0;i<85;i++){const side=i%2?-1:1,zz=-52+Math.random()*100;dummy.position.set(side*(7.5+Math.random()*1.6),.015,zz);dummy.rotation.set(0,(Math.random()-.5)*.16,0);dummy.scale.set(.65+Math.random()*.7,1,.7+Math.random()*.6);dummy.updateMatrix();pavers.setMatrixAt(i,dummy.matrix);}group.add(pavers);
  // Puddles catch the wrong reflection, not the sky.
  const puddleMat=new THREE.MeshStandardMaterial({color:0x263332,roughness:.18,metalness:.28,transparent:true,opacity:.46,side:THREE.DoubleSide});
  for(let i=0;i<24;i++){const w=.4+Math.random()*2.4,h=.25+Math.random()*1.3;const puddle=new THREE.Mesh(new THREE.CircleGeometry(1,24),puddleMat);puddle.rotation.x=-Math.PI/2;puddle.scale.set(w,h,1);puddle.position.set((Math.random()-.5)*16,.022,(Math.random()-.5)*110);group.add(puddle);}
}

function addWoodPavement(group,x,zStart,length=18,width=3.1){
  const boards=[
    mat(0x594332,1,{map:TEX.wood,bumpScale:.12}),
    mat(0x44382c,1,{map:TEX.wood,bumpScale:.15}),
    mat(0x6a5239,1,{map:TEX.wood,bumpScale:.10})
  ];
  const count=Math.floor(length/.48);
  addBox(group,x,.0,zStart+length/2,width+.22,.14,length+.18,M.darkWood,{castShadow:false});
  for(let i=0;i<count;i++){
    const z=zStart+i*.48;
    const board=addBox(group,x,.095,z,width,.12,.445,boards[i%boards.length],{rotation:[0,(i%5-2)*.004,(i%7-3)*.003]});
    board.castShadow=true;board.receiveShadow=true;
    for(const side of [-1,1]){
      const nail=new THREE.Mesh(new THREE.SphereGeometry(.022,7,6),M.metal);
      nail.position.set(x+side*(width*.42),.163,z+(i%2?-.13:.13));group.add(nail);
    }
    if(i%6===2){const split=new THREE.Mesh(new THREE.BoxGeometry(width*.18,.012,.018),M.darkWood);split.position.set(x+(i%2?-.28:.24),.16,z+.05);split.rotation.y=.15;group.add(split);}
  }
  // The boards are slick and dark at the centre, as if the water has been rising through them.
  const wet=new THREE.Mesh(new THREE.PlaneGeometry(width*.72,length*.7),new THREE.MeshStandardMaterial({color:0x202c2b,roughness:.18,metalness:.25,transparent:true,opacity:.22}));
  wet.rotation.x=-Math.PI/2;wet.position.set(x,.17,zStart+length*.56);group.add(wet);
}

function addMachineComplex(group) {
  const g=new THREE.Group();g.position.set(23.3,0,4.3);group.add(g);
  addBox(g,0,.3,0,5.1,.55,3.2,M.darkWall);
  // Belt-driven motor with two visible flywheels and a trembling connecting shaft.
  for(const x of [-1.35,1.15]){
    const wheel=new THREE.Group();wheel.position.set(x,1.45,.25);g.add(wheel);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.88,.095,9,40),M.rust);wheel.add(ring);
    const hub=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.25,18),M.metal);hub.rotation.x=Math.PI/2;wheel.add(hub);
    for(let j=0;j<8;j++){const spoke=addBox(wheel,0,0,0,.07,.78,.07,M.metal,{castShadow:true});spoke.rotation.z=j*Math.PI/4;}
    rotatingMachines.push({mesh:wheel,speed:x<0?1.1:-.78});
  }
  const crank=new THREE.Mesh(new THREE.CylinderGeometry(.11,.11,2.7,12),M.metal);crank.rotation.z=Math.PI/2;crank.position.set(-.1,1.45,.25);g.add(crank);
  const piston=new THREE.Group();piston.position.set(0,.75,-.95);g.add(piston);
  const tube=new THREE.Mesh(new THREE.CylinderGeometry(.19,.24,1.55,12),M.rust);tube.position.y=.72;piston.add(tube);
  const rod=new THREE.Mesh(new THREE.CylinderGeometry(.055,.055,1.1,10),M.gold);rod.position.y=1.9;piston.add(rod);rotatingMachines.push({mesh:piston,piston:true,speed:1.25});
  for(let i=0;i<5;i++){const pipe=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,1.3+Math.random()*1.5,8),M.rust);pipe.position.set(-2+i*.34,1.1,-1.2);pipe.rotation.z=(Math.random()-.5)*.3;g.add(pipe);}
  const tank=new THREE.Mesh(new THREE.CylinderGeometry(.72,.72,2.0,18),M.metal);tank.position.set(2.0,1.25,-.65);g.add(tank);
  const tankTop=new THREE.Mesh(new THREE.CylinderGeometry(.74,.74,.12,18),M.rust);tankTop.position.set(2,2.32,-.65);g.add(tankTop);
  for(let i=0;i<12;i++){const bolt=new THREE.Mesh(new THREE.SphereGeometry(.035,7,6),M.gold);const a=i/12*Math.PI*2;bolt.position.set(2+Math.cos(a)*.7,2.33,-.65+Math.sin(a)*.7);g.add(bolt);}
  addLight(g,0x983d25,.7,5,0,2.1,.5);
  /* the floating sign was removed: nothing hangs in the air without a support */
}

// the front of a picture tube: a plane that swells
function tubeGlass(w, h) { const g = new THREE.PlaneGeometry(w, h, 14, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w * 2, v = p.getY(i) / h * 2; p.setZ(i, .035 * (1 - u * u * .5 - v * v * .5)); } g.computeVertexNormals(); return g; }
const CANAL = { t: { value: 0 } };
function canalMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0x0c1011, roughness: .2, metalness: 0 });
  m.onBeforeCompile = (sh) => { sh.uniforms.uT = CANAL.t;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vCanal;').replace('#include <fog_vertex>', '#include <fog_vertex>\n vCanal = (modelMatrix * vec4(transformed, 1.)).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vCanal; uniform float uT;')
      .replace('#include <normal_fragment_maps>', `vec2 q = vCanal; vec2 w = vec2(sin(q.x * 1.9 + q.y * .7 + uT * .8) + .6 * sin(q.x * 4.3 - q.y * 2.1 + uT * 1.3) + .35 * sin(q.y * 9.1 + q.x * 5.3 - uT * 1.9), cos(q.y * 1.3 - q.x * .5 - uT * .6) + .6 * sin(q.y * 3.7 + q.x * 1.7 - uT * 1.1) + .35 * sin(q.x * 11.3 - q.y * 6.1 + uT * 2.2));
        normal = normalize((viewMatrix * vec4(normalize(vec3(w.x * .028, 1., w.y * .028)), 0.)).xyz);`)
      .replace('#include <opaque_fragment>', `float fr = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 4.); outgoingLight = mix(outgoingLight, fogColor * 1.15, fr * .85);
        #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'canal'; return m;
}
function buildRoad() {
  const z = newZone('road', 0xb09a7b, .021, { minX: -68, maxX: 68, minZ: -65, maxZ: 65 }, [0, 0, 29]);
  // Road, drainage ditches, canal and the flat Po Valley horizon.
  addPlane(z.group, 0, .005, 0, 12, 130, M.asphalt);
  for (let x of [-6.6, 6.6]) addBox(z.group, x, .08, 0, .17, .15, 130, M.darkWood, { castShadow: false });
  // v70: the canal is water. It holds the colour of the fog at a low angle and is black when you look down into it,
  // and every light on the bank breaks up in it
  const canal = addPlane(z.group, -31, .012, -27, 13, 95, canalMaterial()); canal.userData.noBatch = true;
  { const mud = mat(0x2a241c, 1, { map: TEX.grass }); for (const sd of [-1, 1]) { const g = new THREE.PlaneGeometry(1.5, 95, 6, 120), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 1.5 + .5, y = p.getY(i); p.setXYZ(i, p.getX(i) + Math.sin(y * .9 + sd) * .13 + Math.sin(y * 2.7) * .06, y, Math.sin(u * Math.PI) * (.1 + .05 * Math.sin(y * 1.7 + sd * 2) + .03 * Math.sin(y * 5.1)) + .004); } g.computeVertexNormals(); const m = new THREE.Mesh(g, mud); m.rotation.x = -Math.PI / 2; m.position.set(-31 + sd * 6.55, 0, -27); m.receiveShadow = true; z.group.add(m); } }
  for (let i = 0; i < 13; i++) { const reed = addBox(z.group, -38 + Math.random() * 14, .62 + Math.random() * .35, -67 + Math.random() * 78, .035, 1.3, .035, M.wood); reed.rotation.z = (Math.random() - .5) * .2; }
  // Bridge over the canal.
  addBox(z.group, -31, .38, -7, 17, .48, 5.8, M.darkWood);
  for (let side of [-1, 1]) addBox(z.group, -31 + side * 7.7, .8, -7, .17, .7, 5.7, M.rust);
  // Power poles and long cables disappear into white.
  for (let i = 0; i < 7; i++) {
    const x = 11 + (i % 2) * 5; const zz = 42 - i * 17;
    addBox(z.group, x, 5.2, zz, .18, 10.4, .18, M.darkWood);
    addBox(z.group, x, 9.7, zz, 3.8, .12, .12, M.rust);
  }
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, 17, 5), M.black); wire.position.set(13, 9.0, 33); wire.rotation.x = Math.PI / 2.5; z.group.add(wire);
  // Trees, weeds, fence fragments.
  // v56: the Bassa is not a wood. The fields round the farmhouse are open to the fog on every side; what trees
  // there are stand where the plain keeps them: one oak left alone in a field (the "quercia camporile" that marked a
  // boundary), another far off, and a single filare of poplars along a distant scolo, mostly swallowed by the fog.
  const BASSA_TREES = [[-46, 24, 11, 'oak'], [53, -34, 9.5, 'oak'], [-58, -8, 8, 'maple']];
  for (let zz = -52; zz <= 44; zz += 12) BASSA_TREES.push([61 + (zz % 3), zz, 12 + (zz % 5 + 5) % 5 * .6, 'poplar']);
  BASSA_TREES.forEach(([x, zz, h, kind], i) => { if (!inChurchSightline(x, zz)) addTree(z.group, x, zz, h, i + 1, kind); });
  // Po Valley cultivation: maize rows, winter wheat and a flooded rice plot with narrow banks.
  addCropRows(z.group,48,-7,4,25,.98,'maize',31);
  addCropRows(z.group,-51,24,4,22,.94,'maize',42);
  addCropRows(z.group,-48,-42,3,18,.78,'wheat',57);
  const paddy=new THREE.Mesh(new THREE.PlaneGeometry(20,.01),new THREE.MeshStandardMaterial({color:0x574b38,roughness:.16,metalness:.23,transparent:true,opacity:.78}));paddy.rotation.x=-Math.PI/2;paddy.position.set(45,.025,-42);z.group.add(paddy);
  for(let x=35;x<=55;x+=2){addBox(z.group,x,.08,-52,.12,.16,20,M.wood,{castShadow:false});}
  // the leaves that the wind still moves: real leaves, and one draw for all of them
  { const sh=new THREE.Shape();sh.moveTo(0,.13);sh.quadraticCurveTo(.09,.04,.045,-.09);sh.quadraticCurveTo(0,-.15,-.045,-.09);sh.quadraticCurveTo(-.09,.04,0,.13);
    const im=new THREE.InstancedMesh(new THREE.ShapeGeometry(sh,5),new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:1}),110),c=new THREE.Color();im.frustumCulled=false;im.userData.noBatch=true;z.group.add(im);leafSpecks.mesh=im;
    for(let i=0;i<110;i++){const leaf=new THREE.Object3D();leaf.position.set((Math.random()-.5)*110,.04+Math.random()*.05,(Math.random()-.5)*110);leaf.rotation.set(-Math.PI/2+(Math.random()-.5)*.7,(Math.random()-.5)*.7,Math.random()*Math.PI*2);leaf.scale.setScalar(.6+Math.random()*.8);leaf.updateMatrix();im.setMatrixAt(i,leaf.matrix);im.setColorAt(i,c.set([0x5a4026,0x68492c,0x3a2d1a][i%3]));leafSpecks.push(leaf);} }
  for (let i = 0; i < 26; i++) {
    const x = -16 + i * 1.3; addBox(z.group, x, .52, -41, .11, 1.0, .11, M.darkWood);
    if (i % 4 === 0) addBox(z.group, x, .76, -41, .11, .1, 1.0, M.darkWood, { rotation: [0, Math.PI / 2, 0] });
  }
  // Weathered timber houses retain different silhouettes; the church is a separate Romanesque stone mass.
  (storyRef.houses||(storyRef.houses=[])).push(addHouseExterior(z.group,0,-15,15,13,5.4,2,0xc9c3b2,true));
  storyRef.churchExt = addRomanesqueChurchExterior(z.group,37,-25,12,15,6.8);
  { const S = new THREE.Group(); S.visible = false; S.userData.noBatch = true; S.name = 'serviceLight'; z.group.add(S); storyRef.serviceLight = S; const m = new THREE.MeshBasicMaterial({ color: 0xffb45a, fog: false });
    for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(.62, 1.4), m); o.position.set(37 + s * 3.7, 4.12, -17.42); S.add(o); const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xff9a3c, transparent: true, opacity: .34, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); h.position.set(37 + s * 3.7, 4.1, -17.2); h.scale.set(2.0, 3.0, 1); S.add(h); { const at = h.position.clone(), eye = new THREE.Vector3(); h.onBeforeRender = (r, sc, cam) => { eye.setFromMatrixPosition(cam.matrixWorld).sub(at).setLength(1.7).add(at); h.matrixWorld.setPosition(eye); }; }   // the glow is in the fog: it stands between the window and whoever is looking
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 9), new THREE.MeshBasicMaterial({ map: softTex(), color: 0xff8f38, transparent: true, opacity: .32, depthWrite: false, blending: THREE.AdditiveBlending })); fl.rotation.x = -Math.PI / 2; fl.position.set(37 + s * 4.2, .06, -11.5); S.add(fl); } }
  (storyRef.houses||(storyRef.houses=[])).push(addHouseExterior(z.group,-36,-14,12,10,4.8,4,0x865f45,true));
  (storyRef.houses||(storyRef.houses=[])).push(addHouseExterior(z.group,27,22,10,9,4.2,5,0x5f4b39,true));
  addRoadSurfaceDetails(z.group); addWoodPavement(z.group,27,10.2,18.2,3.3); addMachineComplex(z.group);
  // The farmhouse's false golden window.
  addLight(z.group,0xffb35d,2.1,18,0,2.0,-7,{decay:1.5});
  // the lamp over the arch: it is what shows the plaster, the shutters and how much of both has gone
  addLamp(z.group,0,5.05,-8.2,{color:0xffbe84,intensity:17,distance:13,flicker:.05});
  const firstPrimo=makeNPC(z.group,-2.15,-5.45,'The First',0x4b463d,1);
  firstPrimo.isOpeningPrimo=true;firstPrimo.radius=4.0;firstPrimo.prompt='[ E ] SPEAK — IL PRIMO';
  if (firstPrimo.head) firstPrimo.head.material = headMaterial();
  firstPrimo.dialogue={line:'You stopped for her. Most of them walk past. I am glad. The road is unpleasant once the fog comes down. Come under the porch a moment; you must be cold.',choices:['Thank you. Have you been waiting long?','Do you know why I was called here?','Who are the people inside?'],replies:['Not long. I kept the lamp on because a person should not have to arrive at a dark door. That is all.','Only what the letter told me. You tune pianos, and you notice when a note is almost right. We have a room that needs that kind of attention.','Neighbours, mostly. They have been keeping one another company. It is easier to be here when somebody remembers to leave a place for you.']};
  const windowGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.1), new THREE.MeshBasicMaterial({ color: 0xc08a4a, transparent: true, opacity: .48 })); windowGlow.position.set(3.8, 3.0, -8.35); z.group.add(windowGlow);
  // Small derelict industrial shed to the east.
  storyRef.shedMeshes=[addBox(z.group, 24, 2.2, 5, 16, 4.4, 12, M.darkWall), addBox(z.group, 24, 4.6, 5, 17, .3, 13, M.rust)];
  for (let i = 0; i < 4; i++) addBox(z.group, 17 + i * 4.5, 2.1, -1.12, .55, 4.3, .2, M.black);
  // Distant industrial chimneys.
  for (let i = 0; i < 3; i++) { const chimney = new THREE.Mesh(new THREE.CylinderGeometry(.65, .8, 22 + i * 5, 8), M.rust); chimney.position.set(48 + i * 4, 12 + i * 2.5, 41); z.group.add(chimney); }
  // A fenced cemetery sits between the derelict works and the distant chimneys.
  const cemetery=new THREE.Group();cemetery.position.set(44,0,18);cemetery.name='INDUSTRIAL_CEMETERY';z.group.add(cemetery);storyRef.cemetery=cemetery;
  const cemeteryGround=new THREE.Mesh(new THREE.PlaneGeometry(16,12),M.darkWall);cemeteryGround.rotation.x=-Math.PI/2;cemeteryGround.position.y=.018;cemetery.add(cemeteryGround);
  for(const x of [-8,8]){for(let zz=-6;zz<=6;zz+=1.25){if(x===-8&&Math.abs(zz)<2.2)continue;addBox(cemetery,x,.72,zz,.08,1.35,.08,M.rust,{castShadow:false});}for(const [c0,l0] of x<0?[[-4.1,3.8],[4.1,3.8]]:[[0,12]])for(const y0 of [.34,1.08])addBox(cemetery,x,y0,c0,.09,.08,l0,M.rust,{castShadow:false});}
  for(const zz of [-6,6]){for(let xx=-8;xx<=8;xx+=1.25)addBox(cemetery,xx,.72,zz,.08,1.35,.08,M.rust,{castShadow:false});addBox(cemetery,0,.34,zz,16,.08,.09,M.rust,{castShadow:false});addBox(cemetery,0,1.08,zz,16,.08,.09,M.rust,{castShadow:false});}
  const graves=[[-4,-3],[-.1,-3],[3.9,-3],[-4,1.6],[-.1,1.6],[3.9,1.6]];
  storyRef.graves=graves;
  const marksman=new THREE.Group();marksman.position.set(31.1,4.78,7.2);marksman.rotation.y=-Math.PI/2;marksman.visible=false;z.group.add(marksman);storyRef.cemeteryShooter=marksman;
  const shooterBody=new THREE.Mesh(new THREE.CapsuleGeometry(.18,.58,4,7),M.black);shooterBody.position.y=.66;marksman.add(shooterBody);
  const shooterHead=new THREE.Mesh(new THREE.SphereGeometry(.14,8,7),M.black);shooterHead.position.set(0,1.22,.02);marksman.add(shooterHead);
  const rifle=new THREE.Mesh(new THREE.CylinderGeometry(.027,.04,.95,6),M.black);rifle.rotation.z=-Math.PI/2;rifle.position.set(.36,.78,.17);marksman.add(rifle);
  const muzzle=new THREE.Mesh(new THREE.SphereGeometry(.035,6,5),M.rust);muzzle.position.set(.84,.78,.17);marksman.add(muzzle);
  // Doors into interiors.
  addDoor(z.group,0,-8.27,'the farmhouse','home',[0,0,6.2]);
  addDoor(z.group,37,-17.28,'the church','church',[0,0,9.4],false,{style:'roman'});
  addDoor(z.group,-36,-8.78,'the empty house','ruin',[0,0,5.8]);
  const abattoirDoor=addDoor(z.group,27,26.72,'the house of beasts','abattoir',[0,0,7.0],true);
  abattoirDoor.radius = 4.8;
  abattoirDoor.requiredClues = 7;
  addLight(z.group, 0xffb35d, 1.25, 7, 27, 2.5, 27.6, { decay: 1.5 });
  // Clue at the roadside mailbox: the first thing on the way in, on the left verge, before the santella (js/padania.js).
  addBox(z.group, -7.3, .63, 20, .55, 1.25, .48, M.rust);
  addBox(z.group, -7.3, 1.32, 20, .7, .09, .58, M.darkWood); solid(z, -7.3, 20, .7, .58);
  addClueMesh(z.group,new THREE.Vector3(-7.22,1.366,20),'The 1977 Newspaper','A local clipping reports thirteen people found dead in a country church during the winter of 1977. Beside the bodies, a tape recorder was still running. The newspaper does not name the record.','clipping','paper');
  // A wet-coated figure at the bridge, more like a stain than a person.
  const woman = makeNPC(z.group,-31,-3,'The Woman by the Canal',0x242a28,1);
  woman.prompt = '[ E ] SPEAK — THE WOMAN BY THE CANAL';
  woman.dialogue = {
    line:'The water does not flow toward the sea. It flows toward the day it was poured.',
    choices:['What happened here?','I do not know you.'], 
    replies:['They closed the church but left the recording running.','That is better. Names let air in.']
  };
  // Rusted sign and road debris.
  addBox(z.group, 8.8, 1.3, 25, .1, 2.6, .1, M.rust); addBox(z.group, 9.5, 2.1, 25, 2.2, .65, .12, M.darkWood);
  const signText = new THREE.Mesh(new THREE.PlaneGeometry(1.8, .42), new THREE.MeshBasicMaterial({ map: makeLabelTexture('PO / KM 14', 512, 128), transparent: true })); signText.position.set(9.5, 2.1, 24.91); z.group.add(signText);
  z.mist = addFog(z.group, 95, 125, 0xd9c4a2, 49);
  z.fog = new THREE.FogExp2(z.fogColor, z.density);
  solid(z, 0, -15, 15.5, 13.5); solid(z, 37, -25, 12.5, 15.5); solid(z, -36, -14, 12.5, 10.5); solid(z, 24, 5, 16.5, 12.5);
  // Keep a clear approach to the abattoir threshold; the doorway itself is not blocked.
  z.solids.push(
    { minX: 21.7, maxX: 22.3, minZ: 17.25, maxZ: 26.75 },
    { minX: 31.7, maxX: 32.3, minZ: 17.25, maxZ: 26.75 },
    { minX: 22, maxX: 32, minZ: 17.25, maxZ: 17.75 },
    { minX: 22, maxX: 25.9, minZ: 26.25, maxZ: 26.75 },
    { minX: 28.1, maxX: 32, minZ: 26.25, maxZ: 26.75 }
  );
  return z;
}
function buildHome() {
  const z = newZone('home', 0x393b36, .045, { minX: -10, maxX: 10, minZ: -9, maxZ: 9 }, [0, 0, 6.4]);
  addBox(z.group, 0, -.13, 0, 20, .26, 18, M.floor);
  // Walls, and a real ceiling with heavy beams: Marta carves the house's memories into them.
  addWindowedWall(z.group, 'x', -9, -10, 10, 3.6, .35, M.wall, [{ at: -4.2, w: 1.7, h: 1.5, y: 1.5 }, { at: 4.5, w: 1.4, h: 1.9, y: 1.2 }]); addBox(z.group, -10, 1.8, 0, .35, 3.6, 18, M.wall); addBox(z.group, 10, 1.8, 0, .35, 3.6, 18, M.wall);
  addBox(z.group, -6.0, 1.8, 9, 8, 3.6, .35, M.wall); addBox(z.group, 6.0, 1.8, 9, 8, 3.6, .35, M.wall);
  addBox(z.group, 0, 3.72, 0, 20.4, .22, 18.4, M.darkWall);
  for (let i = 0; i < 7; i++) addBox(z.group, -8.6 + i * 2.85, 3.47, 0, .26, .3, 17.6, M.darkWood);
  for(let i=0;i<14;i++){const drip=new THREE.Mesh(new THREE.BoxGeometry(.018,.18+Math.random()*.5,.018),M.rust);drip.position.set(-8.9+Math.random()*17.8,2.7-Math.random()*.8,-8.77);z.group.add(drip);}
  addBox(z.group, -3.2, 1.45, -1.4, .22, 2.9, 6.8, M.darkWall); addBox(z.group, 4.8, 1.45, -2.1, .22, 2.9, 6.0, M.wall);
  // The dresser in the corner: a two-part Po-valley kitchen dresser (credenza con alzata), see buildDresser.
  storyRef.dresser = buildDresser(z.group, -9.08, -3.8);
  // v50: SATRAGNOSIUM, in the dresser: everything the house takes, kept where the bread is kept (see js/pills.js)
  { const g = storyRef.dresser.group, wy = .92 + .035, uy = .92 + .035 + .42 + .009, put = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; g.add(o); return o; };
    put(PILLS.carton('compresse'), .44, wy, .2, .3); put(PILLS.carton('capsule'), .45, wy + .022, .21, -.2);
    put(PILLS.blister('oval', { empty: 9 }), .47, wy + .002, .36, 1.2); put(PILLS.blister('capsule', { cols: 2, rows: 5, empty: 3 }), .43, wy + .002, .47, .1);
    put(PILLS.amberVial(), .5, wy, .06); { const v = put(PILLS.amberVial(), .44, wy + .016, -.06); v.rotation.z = Math.PI / 2; }
    PILLS.scatter(g, new THREE.Vector3(.48, wy, -.16), 9);
    put(PILLS.glassBottle(), .18, uy, .42); put(PILLS.glassBottle(), .2, uy, .5, 1); put(PILLS.tub(), .2, uy, .3); put(PILLS.tub(), .17, uy, .2, 2); put(PILLS.carton('perle'), .2, uy, -.36, 1.57);
    storyRef.pills = addLook(z.group, -9.08 + .48, 1.02, -3.8 + .2, 'SATRAGNOSIUM', 'Cartons, blister strips, an amber chemist’s bottle, brown drop bottles behind the glass. The same name on all of them: SATRAGNOSIUM. Pink ovals, red-and-white capsules, white scored tablets, little green sugared ones. Somebody has pencilled tallies on the labels. The pharmacy stamp is from a town forty kilometres away. The expiry date is 1979.', 1.9); }
  // ---- The dining table: thirteen places and one for the guest, white plastic garden chairs (script, scene 6).
  buildDiningRoom(z);
  // ---- The kitchen corner: the refrigerator that hums a flat B, the silent quiz show, the wrong calendar.
  buildKitchenCorner(z);
  // ---- The harpsichord, a Flemish single-manual instrument at true scale, with its stool and tuning tools.
  buildHarpsichord(z.group, 7.05, -2.45);
  addLamp(z.group, 6.1, 2.65, -1.6, { style: 'pendant', color: 0xffdcae, intensity: 10, distance: 8, flicker: .02 });
  addLamp(z.group, 2.2, 2.65, 5.6, { style: 'pendant', color: 0xffdcae, intensity: 8, distance: 8, flicker: .05 });
  // Lamp behind a painted window; its gold is deliberately false.
  addBox(z.group, 7.9, 2.2, -8.78, 2.0, 1.6, .1, M.warmLight, { castShadow: false });
  addBox(z.group, 7.9, 2.2, -8.66, 2.2, 1.8, .08, M.darkWood, { castShadow: false });
  addLight(z.group, 0xffac53, 2.6, 11, 7.9, 2.1, -7.4, { decay: 1.6 });
  addLook(z.group,7.9,2.0,-8.4,'The painted window','There is no window here: a pane painted with a summer morning, and a lamp behind it. At three in the morning it still says it is dawn.');
  buildCRT(z.group,-1.2,.05,-8.2);
  addLook(z.group,-1.2,1.0,-7.7,'The television','A quiz show, sound off. A woman in sequins points at a question nobody in the house will answer. Ottavio watches it when he is not at the harpsichord.');
  addLook(z.group,-4.2,1.6,-8.1,'North window','Fog against the glass, and the yard lamp in it. Somebody has breathed on the pane from outside: the mark is on the wrong side.');
  addLook(z.group,2.1,2.2,-8.1,'The portrait','A family photograph. Someone has scratched away the man’s face. The grooves are still bright.');
  addBox(z.group,2.1,2.25,-8.72,1.0,.75,.08,M.gold);addBox(z.group,2.1,2.25,-8.66,.82,.58,.025,M.darkWall);
  // ---- Characters. Twelve followers live here; Don Remo keeps the church; il Primo enters last.
  const T = storyRef.tableSeats;
  const ines = registerCultist(makeNPC(z.group,-4.45,4.3,'Ines',0x52483d,0),{
    line:'Sit. The fog has closed the roads, so you will eat with us. Twelve years of night shifts on a ward. In this house nobody dies alone.',
    choices:['Who was Gabri?','What is in the thermos?'],
    replies:['The boy by the refrigerator. He sits in its light at night because it is the only light that looks at him. There is blood at your lip. Hold still.','Tea. Bitter, because it has to be. Someone has to make it gentle — that is my whole job here.']
  });
  ines.object.rotation.y = -Math.PI / 2 - .35;
  const ottavio = registerCultist(makeNPC(z.group,8.15,-3.3,'Ottavio',0x373735,1),{
    line:'I played continuo for fifteen years. Deaf since 2004. They gave the acetate to me because a deaf man cannot be tempted to play it.',
    choices:['Then how do you listen?','Is the harpsichord in tune?'],
    replies:['With my palm on the soundboard. With my jaw against the table. A string tells the wood the truth even when the ears refuse it.','Tune it to four-fifteen. A semitone below the world. Everything in this house is a little lower than it should be.']
  });
  seatNPC(ottavio, 8.15, -3.35, -Math.PI / 2);
  const anna=addCultist(z,0,0,'Anna',0x4a4035,0,'I cook for the dead. My husband has been gone four winters and his bowl is still filled every evening. Eat. It is still warm.',['Will he come back?','Why keep filling his bowl?'],['No. That is why the bowl must be ready.','If I stop, the table will know he is gone. I cannot be the one to tell it.']);
  seatNPC(anna, T.west[2][0], T.west[2][1], Math.PI / 2);
  const dario=addCultist(z,0,0,'Dario',0x302d28,1,'I was a seminarian. I am the only one here who still believes — in The White, in the Mass, in all of it. That is why they look away from me.',['Who leads the rite?','You believe too much.'],['Nobody leads. Il Primo only tells each of us where to stand.','That is what he says. I would rather be hated for believing than loved for pretending.']);dario.isLeader=true;
  seatNPC(dario, T.east[0][0], T.east[0][1], -Math.PI / 2);
  const sergio=addCultist(z,0,0,'Sergio',0x4a443a,0,'I stopped believing years ago. I stayed for the company. You do not leave a table where somebody remembers your father’s name.',['Then why not leave?','What happened in 1977?'],['Loneliness is a door that opens inward. You walk through it and you are still in the same room.','Thirteen voices in a frescoed church. A heater in the corner. Nobody heard the record. My father was one of the thirteen. I was six, asleep in his car outside.']);
  seatNPC(sergio, T.east[2][0], T.east[2][1], -Math.PI / 2);
  const marta=addCultist(z,0,0,'Marta',0x51483d,0,'I am the engraver. I cut everyone’s memories into the beams up there. Mine I have cut so often I no longer know which ones were real.',['Which memory is true?','Carve one of mine.'],['The golden ones are the lies. Remember that, when he gives you yours back.','Give me a grey Sunday. I will give it back to you with sunshine. That is how it works here.']);
  seatNPC(marta, T.west[3][0], T.west[3][1], Math.PI / 2);
  const pino=addCultist(z,1.7,7.2,'Pino',0x3d423d,1,'Ten years on the long-haul roads, the A1, the Brennero. I came for the dinner and the bed. I know how to leave a place — you start before dawn and you do not look back.',['Where would you go?','Do not go.'],['North. Anywhere with a toll booth and a light that stays on all night. (He shows you the van keys, then puts them away.)','You can ask me to stay. You cannot make the road forget me.']);pino.isRunner=true;storyRef.pino=pino;pino.object.rotation.y=Math.PI*.85;
  const gabri=addCultist(z,0,0,'Gabri',0x544b43,1,'I sit here at night because the fridge light is the only light that looks at me. Twenty-one years and nobody ever saw me. The album will see me.',['Does Ines look after you?','What do you want from The White?'],['She wipes my nose when it bleeds. Like a blessing. She is kind — that is the part I trust.','An audience. Something that finally notices I am here.']);
  seatNPC(gabri, -6.0, -6.95, Math.PI);
  const walter=addCultist(z,0,0,'Walter',0x343a37,1,'Surveyor. I drive him, I measure, I lay the charges. Give me a task and I can be a person for as long as it takes to finish it.',['Who gives you the tasks?','What happens when they are done?'],['The man with the paperback. He never orders anything. He tells you where to stand.','There is always another task. That is how the house keeps its shape.']);
  seatNPC(walter, T.west[0][0], T.west[0][1], Math.PI / 2);
  const livia=addCultist(z,0,0,'Livia',0x5a4c43,0,'(She does not speak. She sings, very low, an aria in a baroque key — and writes on a napkin:) I sang soprano. Now only the melody is left.',['Sing it for me.','Who took your voice?'],['(She hums four notes, a semitone too low, and stops.)','(She writes:) Nobody took it. I gave it to the room.']);
  seatNPC(livia, T.east[3][0], T.east[3][1], -Math.PI / 2);
  const franco=addCultist(z,0,0,'Franco',0x383b39,1,'Butcher. Twenty years cutting meat and never once for a reason. And Anna makes the coffee wrong — write that down.',['Do you believe in The White?','What does he want from you?'],['I believe in the edge. The rest is a room built around it.','“Become who you are,” he says. For a butcher that is a short sentence.']);
  seatNPC(franco, T.west[1][0], T.west[1][1], Math.PI / 2);
  // Ines's thermos on the table, and Anna's soup over the trowel.
  const thermos=buildThermos(z.group,T.top[0]+.34,T.topY,T.top[1]-.6);   // v60: off the table's axis, so the long shot reaches the head chair
  thermos.scale.setScalar(.55);storyRef.homeThermos=thermos;
  storyRef.thermosLook=addLook(z.group,T.top[0]+.34,T.topY+.3,T.top[1]-.6,'Ines’s thermos','A red enamel thermos, worn smooth at the handle. Scratched into the base: GABRI / PASSENGER SEAT. The cup smells faintly of bitter tea.',1.8);
  const trowel=buildTrowel(z.group,T.west[2][0]+.42,T.topY+.012,T.west[2][1]+.28);trowel.rotation.set(-Math.PI/2,0,.4);trowel.scale.setScalar(.42);
  addLook(z.group,T.west[2][0]+.5,T.topY+.1,T.west[2][1]+.15,'Anna’s place','Her soup, and beside the spoon a mason’s trowel with mortar still drying on the blade. Nobody at the table mentions it.',1.8);
  // The wall Tobia listens through: a crack, a water stain, a glass left on the dresser.
  const crack=new THREE.Mesh(new THREE.PlaneGeometry(.5,1.4),new THREE.MeshBasicMaterial({map:crackTexture(),transparent:true,depthWrite:false}));crack.position.set(-9.81,1.55,-5.1);crack.rotation.y=Math.PI/2;z.group.add(crack);
  const glass=new THREE.Mesh(new THREE.CylinderGeometry(.035,.03,.1,14,1,true),new THREE.MeshStandardMaterial({color:0xcfd8d4,roughness:.1,transparent:true,opacity:.45,side:THREE.DoubleSide}));glass.position.set(-8.66,.99,-3.45);z.group.add(glass);
  const wallEar=new THREE.Mesh(new THREE.SphereGeometry(.12,8,6),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));wallEar.position.set(-9.55,1.5,-5.1);z.group.add(wallEar);storyRef.wallEar=wallEar;
  z.interactables.push({id:'dario-wall-listen',type:'event',object:wallEar,point:wallEar.position,radius:2.6,prompt:'[ E ] PRESS YOUR EAR TO THE WALL — VOICES',requiresFlags:['talked-ines','talked-ottavio'],blockedHint:'Muffled voices behind the plaster. Speak with Ines and Ottavio first.',run:startDarioEavesdrop});
  // Evidence, each resting on a real surface.
  addClueMesh(z.group,new THREE.Vector3(T.south[0]+.27,T.topY,T.south[1]-.42),'Seating List','Thirteen names in Ines’s hand, one per chair. Beneath them a fourteenth line has been erased so hard it has scored the paper. The fourteenth place is the one set for you.','list','paper',{requiresFlag:'talked-ines',blockedHint:'Speak with Ines before reading her seating list.'});
  addClueMesh(z.group,new THREE.Vector3(8.6,storyRef.sideTableY,-2.12),'Tuning Fork','A tuning fork engraved A=415 — baroque pitch, a semitone under the modern A. The note does not match the one in your head.','fork','fork',{requiresFlag:'talked-ottavio',blockedHint:'Speak with Ottavio before touching his tuning fork.'});
  addClueMesh(z.group,new THREE.Vector3(1.2,0,6.1),'The carved beam','A beam Marta took down to finish. A dog, a summer table, a room with no doors. Several hands, but every carving ends with the same shallow final line.','beam','wood');
  const exit = addDoor(z.group,0,8.95,'the road','road',[0,0,-3.4]);exit.prompt='[ E ] RETURN TO THE ROAD';
  const hatch = addDoor(z.group,8.7,-6.2,'the cellar','cellar',[0,0,4.5],true,{rotationY:Math.PI/2,style:'hatch'});hatch.prompt='[ E ] DESCEND — THE CELLAR';
  const hatchCover = new THREE.Group(); hatchCover.name = 'CELLAR_HATCH_COVER'; z.group.add(hatchCover); z.hatchCover = hatchCover;
  addBox(hatchCover, 8.6, .46, -5.0, 1.4, .9, 1.1, M.darkWall);
  addBox(hatchCover, 7.5, .33, -5.7, .8, .65, .7, M.rust);
  z.mist = addFog(z.group, 18, 23, 0xaeb0a9, 27);
  z.solids.push({ minX: -10, maxX: -9.7, minZ: -9, maxZ: 9 }, { minX: 9.7, maxX: 10, minZ: -9, maxZ: 9 }, { minX: -9, maxX: -4, minZ: 8.7, maxZ: 9 }, { minX: 4, maxX: 9, minZ: 8.7, maxZ: 9 }, { minX: -9, maxX: 9, minZ: -9, maxZ: -8.7 });
  z.solids.push({ minX: -3.5, maxX: -3.0, minZ: -5, maxZ: 2 });
  z.solids.push({ minX: 4.65, maxX: 4.95, minZ: -6, maxZ: -1 });
  z.solids.push({ minX: -9.15, maxX: -8.48, minZ: -4.45, maxZ: -3.15 });
  return z;
}
// v30: the kitchen dresser. Modelled on the two-part rural kitchen dresser of the lower Po valley,
// first half of the twentieth century (credenza con alzata / piattaia, "arte povera"): a base cabinet
// about 92 cm high and 55 cm deep with two drawers over two raised-panel doors, a worktop with a moulded
// edge; on it, set back, a shallower upper cabinet about 32 cm deep with a plate rack behind two glazed
// doors and a projecting cornice. Stained poplar worn to the grain at the edges, white ceramic knobs,
// iron hinges. Typical overall height 2.1–2.3 m, width 1.1–1.3 m. Its back is against the west wall
// (x0), and it faces the kitchen (+x). Walter's keys hang on a cup hook inside the left lower door.
function buildDresser(group, x0, zc) {
  const g = new THREE.Group(); g.position.set(x0, 0, zc); group.add(g);
  const stain = mat(0x6a4a30, .74, { map: TEX.wood }), worn = mat(0x8c6a48, .8, { map: TEX.wood }), inside = mat(0x3a2a1c, .95), iron = mat(0x1c1a18, .6, { metalness: .6 }), knobM = mat(0xece6da, .25), glassM = new THREE.MeshStandardMaterial({ color: 0x9aa8a2, roughness: .08, metalness: .1, transparent: true, opacity: .22, side: THREE.DoubleSide });
  const W = 1.24, D = .55, H = .92, uD = .32, uH = 1.18, b = (w, h, d, m, x, y, z, parent = g) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  // base carcase: sides, back, plinth, floor of the cupboard, a middle shelf
  b(D, H - .08, .025, stain, D / 2, .04 + (H - .08) / 2, -W / 2 + .0125); b(D, H - .08, .025, stain, D / 2, .04 + (H - .08) / 2, W / 2 - .0125);
  b(.015, H - .08, W - .05, inside, .01, .04 + (H - .08) / 2, 0); b(D - .03, .02, W - .05, inside, D / 2, .1, 0); b(D - .06, .018, W - .05, inside, D / 2 - .02, .4, 0);
  b(.04, .08, W, worn, D - .02, .04, 0);                                         // plinth
  b(.025, H - .08, .03, stain, D - .0125, .04 + (H - .08) / 2, 0);               // centre stile between the doors
  b(.025, .025, W - .05, stain, D - .0125, .7, 0);                               // rail under the drawers
  const top = b(D + .05, .035, W + .06, worn, (D + .05) / 2, H + .0175, 0);      // worktop with a front lip
  b(.02, .025, W + .06, stain, D + .04, H - .005, 0);
  // two drawers with ceramic knobs
  for (const s of [-1, 1]) { const dr = b(.022, .17, W / 2 - .05, stain, D - .006, .8, s * W / 4); b(.004, .13, W / 2 - .11, worn, D + .006, .8, s * W / 4); const k = new THREE.Mesh(new THREE.SphereGeometry(.018, 12, 8), knobM); k.position.set(D + .022, .8, s * W / 4); g.add(k); }
  // two doors on hinges at the outer edges, each a frame with a raised panel and a knob
  const doors = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(D, .38, s * (W / 2 - .02)); g.add(pivot);
    const dw = W / 2 - .04, dh = .6, cx = -s * dw / 2;
    b(.022, dh, dw, stain, .011, 0, cx, pivot);
    b(.012, dh - .12, dw - .12, worn, .026, 0, cx, pivot);                       // the raised panel
    b(.006, dh - .2, dw - .2, stain, .034, 0, cx, pivot);
    const k = new THREE.Mesh(new THREE.SphereGeometry(.017, 12, 8), knobM); k.position.set(.05, .05, cx - s * (dw / 2 - .05)); pivot.add(k);
    for (const y of [-.2, .2]) b(.008, .07, .02, iron, .024, y, s * .012, pivot);   // hinges
    pivot.userData = { open: 0, target: 0, s }; doors.push(pivot);
  }
  // inside the left door: a cup hook on the cupboard's side wall, jars, a tin
  const hook = new THREE.Mesh(new THREE.TorusGeometry(.012, .003, 5, 10, Math.PI * 1.4), iron); hook.position.set(.44, .62, -W / 2 + .04); hook.rotation.y = Math.PI / 2; g.add(hook);
  for (let i = 0; i < 3; i++) { const jar = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .14, 12), new THREE.MeshStandardMaterial({ color: [0x9c8a5a, 0x6c3a2a, 0xb8b0a0][i], roughness: .3, transparent: true, opacity: .8 })); jar.position.set(.18 + i * .09, .18, -W / 4 + (i - 1) * .1); g.add(jar); }
  const tin = b(.1, .12, .14, mat(0x5a2a1c, .5, { metalness: .4 }), .2, .48, -W / 4 + .1);
  // upper cabinet: sides, back, shelves with a plate rail, plates and cups, two glazed doors, cornice
  const uy = H + .035;
  b(uD, uH, .022, stain, uD / 2, uy + uH / 2, -W / 2 + .03); b(uD, uH, .022, stain, uD / 2, uy + uH / 2, W / 2 - .03);
  b(.012, uH, W - .06, inside, .01, uy + uH / 2, 0);
  for (const y of [.02, .42, .8]) { b(uD - .02, .018, W - .08, stain, uD / 2, uy + y, 0); b(.012, .03, W - .08, worn, .07, uy + y + .03, 0); }
  for (let sh = 0; sh < 2; sh++) for (let i = 0; i < 6; i++) { const plate = new THREE.Mesh(new THREE.CylinderGeometry(.11, .1, .012, 20), mat(i % 3 === 1 ? 0xd9cfb8 : 0xe9e3d6, .3)); plate.rotation.z = Math.PI / 2 - .18; plate.position.set(.05, uy + [.02, .42][sh] + .12, -W / 2 + .16 + i * .185); g.add(plate); }
  for (let i = 0; i < 4; i++) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(.04, .03, .07, 12), mat(0xe6e0d2, .3)); cup.position.set(.16, uy + .8 + .045, -W / 2 + .25 + i * .24); g.add(cup); }
  for (const s of [-1, 1]) {
    const dw = W / 2 - .05, dh = uH - .08, cz = s * W / 4;
    for (const [w, h, dz, dy] of [[.03, dh, -dw / 2 + .015, 0], [.03, dh, dw / 2 - .015, 0], [.03, .03, 0, dh / 2 - .015], [.03, .03, 0, -dh / 2 + .015], [.022, .02, 0, 0]]) b(.022, h, w === .03 && h === dh ? .03 : dw, stain, uD + .011, uy + uH / 2 + dy, cz + dz);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(dw - .06, dh - .06), glassM); pane.rotation.y = Math.PI / 2; pane.position.set(uD + .012, uy + uH / 2, cz); g.add(pane);
    const k = new THREE.Mesh(new THREE.SphereGeometry(.014, 10, 8), knobM); k.position.set(uD + .03, uy + uH / 2, cz - s * (dw / 2 - .05)); g.add(k);
  }
  b(uD + .08, .05, W + .1, worn, (uD + .08) / 2, uy + uH + .025, 0);            // cornice, two steps
  b(uD + .12, .035, W + .16, stain, (uD + .12) / 2, uy + uH + .07, 0);
  b(.02, .025, W + .16, worn, uD + .12, uy + uH + .04, 0);
  // v32: inside the cupboard a little light: the daylight that comes in when the door opens, enough to
  // see the jars, the tin and the keys on their hook. It brightens with the door and dies when it closes.
  const glow = new THREE.PointLight(0xffd8a0, 0, 1.5, 1.4); glow.position.set(.42, .58, -W / 4); g.add(glow);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W / 2 - .06, .7), new THREE.MeshStandardMaterial({ color: 0x5a4430, roughness: 1, emissive: 0x2a1a0c, emissiveIntensity: 0 })); back.rotation.y = Math.PI / 2; back.position.set(.02, .42, -W / 4); g.add(back);
  return { group: g, doors, glow, back, hookWorld: () => hook.getWorldPosition(new THREE.Vector3()), frontX: x0 + D, top };
}
function updateDresser(dt) { const d = storyRef.dresser; if (!d) return; for (const p of d.doors) { const u = p.userData; u.open += (u.target - u.open) * Math.min(1, dt * 5); p.rotation.y = -u.s * u.open * 1.85; } const o = d.doors[0].userData.open; if (d.glow) { d.glow.intensity = 9 * o; d.back.material.emissiveIntensity = .9 * o; } }
function buildChurchBell(group,x,y,z){
  const root=new THREE.Group();root.position.set(x,y,z);group.add(root);
  const bronze=mat(0x77634a,.28,{metalness:.82}),worn=mat(0x9b8b70,.36,{metalness:.76}),wood=mat(0x34291f,.92,{map:TEX.wood});
  const yoke=roundedHousing(.92,.16,.26,.08,wood,.025);yoke.position.y=1.65;root.add(yoke);
  for(const side of [-1,1]){const pin=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,.14,12),worn);pin.rotation.z=Math.PI/2;pin.position.set(side*.43,1.64,0);root.add(pin);}
  const profile=[new THREE.Vector2(.31,0),new THREE.Vector2(.30,.055),new THREE.Vector2(.275,.12),new THREE.Vector2(.235,.22),new THREE.Vector2(.185,.34),new THREE.Vector2(.145,.48),new THREE.Vector2(.115,.60),new THREE.Vector2(.10,.66)];
  const shell=new THREE.Mesh(new THREE.LatheGeometry(profile,32),bronze);shell.position.y=.76;root.add(shell);
  const lip=new THREE.Mesh(new THREE.TorusGeometry(.31,.025,8,36),worn);lip.rotation.x=Math.PI/2;lip.position.y=.76;root.add(lip);
  const shoulder=new THREE.Mesh(new THREE.TorusGeometry(.12,.018,6,20),worn);shoulder.rotation.x=Math.PI/2;shoulder.position.y=1.41;root.add(shoulder);
  const crown=new THREE.Mesh(new THREE.CylinderGeometry(.11,.13,.12,14),bronze);crown.position.y=1.45;root.add(crown);
  const clapper=new THREE.Group();clapper.position.set(0,1.22,0);root.add(clapper);
  const rod=new THREE.Mesh(new THREE.CylinderGeometry(.018,.022,.54,8),worn);rod.position.y=-.25;clapper.add(rod);
  const ball=new THREE.Mesh(new THREE.SphereGeometry(.07,10,8),worn);ball.position.y=-.54;clapper.add(ball);
  const ropeCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,.94,0),new THREE.Vector3(.025,.58,.025),new THREE.Vector3(-.035,.28,.04),new THREE.Vector3(.04,-.12,.055),new THREE.Vector3(.015,-.58,.04),new THREE.Vector3(.06,-1.22,.08)]);
  const rope=new THREE.Mesh(new THREE.TubeGeometry(ropeCurve,28,.024,7,false),mat(0x72583d,.98,{map:TEX.wood}));root.add(rope);
  const knot=new THREE.Mesh(new THREE.SphereGeometry(.055,8,6),wood);knot.position.set(.06,-1.22,.08);root.add(knot);
  const grip=new THREE.Mesh(new THREE.CylinderGeometry(.055,.055,.19,10),wood);grip.position.set(.06,-1.36,.08);grip.rotation.z=-.08;root.add(grip);
  root.userData={shell,clapper,rope,elapsed:0,ringing:false};return root;
}
function updateChurchBell(dt){
  const rig=storyRef.churchBell;if(!rig?.userData?.ringing)return;
  const u=rig.userData;u.elapsed+=dt;const decay=Math.exp(-u.elapsed*.62);
  u.shell.rotation.z=Math.sin(u.elapsed*8.8)*.115*decay;
  u.clapper.rotation.z=Math.sin(u.elapsed*10.6+.8)*.23*decay;
  if(u.elapsed>5){u.ringing=false;u.shell.rotation.z=0;u.clapper.rotation.z=0;}
}
function buildChurch() {
  const z = newZone('church', 0x1b1e1c, .034, { minX: -9, maxX: 9, minZ: -17, maxZ: 12 }, [0, 0, 9.2]);
  // v70: the nave itself is in church.js
  addBox(z.group, 0, .55, -14.4, 3.6, 1.1, 1.1, M.marble);
  addCandle(z.group, -1.2, 1.13, -14.4, false, true);
  addCandle(z.group, 0, 1.13, -14.4, false, true);
  addCandle(z.group, 1.2, 1.13, -14.4, false, true);
  addLook(z.group,0,1.25,-14.85,'The altar','Under the cloth is a butcher’s key. On top of it sits a glass of pump water. Nobody has drunk from it.');
  // Pews, altar, rood beam and an organ that has not been maintained.
  for (let row = 0; row < 5; row++) for (let side of [-1, 1]) {
    const x = side * 3.5, zz = 5 - row * 3.7;
    const px = side * 3.35; z.solids.push({ minX: px - 1.2, maxX: px + 1.2, minZ: zz - .32, maxZ: zz + .32 });   // v49: the pews are solid
  }
  buildChurchInterior(z);
  // Candles and red sanctuary light.
  addLight(z.group, 0xffa35b, 2.2, 6, 0, 2.55, -11.3);
  addLight(z.group, 0x9d3026, 1.7, 12, 0, 4.1, -14.2);
  const remo=makeNPC(z.group,1.5,-8.2,'Don Remo',0xddd7c9,1);
  storyRef.remo=remo;remo.dialogue={line:'Defrocked, they say. I still celebrate — every word of the liturgy, perfectly. I speak to someone who no longer answers, and I am waiting to be answered by silence.',choices:['If God is dead, why keep the collar?','Did the choir know about the heater?'],replies:['A vocation can outlive the thing it serves. The collar is a habit, the bell is a task, and the altar still needs a hand.','I remember the heater. I remember a window latch. The report says the cause was undetermined. I have never corrected it.']};
  const bellRig=buildChurchBell(z.group,-6.8,2.0,-5.8);storyRef.churchBell=bellRig;
  // v60: the bell rope is no longer a scene.
  addClueMesh(z.group,new THREE.Vector3(storyRef.lectern.x,storyRef.lectern.y,storyRef.lectern.z),'Mass Register','The page lists a sequence of stations. The numbering jumps from the eleventh to the fourteenth. On the reverse: “no funeral.”','mass','book',{requiresFlag:'talked-remo',blockedHint:'Speak with Don Remo before examining the Mass Register.'});
  addDoor(z.group,0,11.9,'the churchyard','road',[0,0,-29],false,{style:'roman'});
  z.mist = addFog(z.group, 12, 36, 0x8f999c, 67);
  // v49: the altar table and the marble altar are solid: Tobia walks round them, not through them
  z.solids.push({ minX: -1.75, maxX: 1.75, minZ: -12.7, maxZ: -11.3 }, { minX: -1.8, maxX: 1.8, minZ: -14.95, maxZ: -13.85 });
  z.solids.push({ minX: -9, maxX: -8.7, minZ: -17, maxZ: 12 }, { minX: 8.7, maxX: 9, minZ: -17, maxZ: 12 }, { minX: -9, maxX: 9, minZ: -17.3, maxZ: -17 }, { minX: -9, maxX: -5, minZ: 11.7, maxZ: 12 }, { minX: 5, maxX: 9, minZ: 11.7, maxZ: 12 });
  return z;
}
function buildRuin() { return buildRuinV6(); }
// v46: a side of beef as Rembrandt, Soutine and Bacon painted it (see js/flesh.js): hung by the hind
// legs from an iron spreader, opened toward the room, the paint thick and lit from inside.
function addHangingCarcass(group,x,z,phase=0) {
  // the rig swings from the rail (y 3.38), not from the floor
  const pivot=new THREE.Group();pivot.position.set(x,3.38,z);group.add(pivot);
  const rig=new THREE.Group();rig.position.y=-3.38;pivot.add(rig);
  const chainMat=mat(0x272a27,.56,{metalness:.62,map:TEX.rust});
  const chain=new THREE.Mesh(new THREE.CylinderGeometry(.018,.024,.42,7),chainMat);chain.position.y=3.17;rig.add(chain);
  const hook=new THREE.Mesh(new THREE.TorusGeometry(.09,.022,7,14,Math.PI*1.35),M.rust);hook.position.y=2.95;hook.rotation.x=Math.PI/2;rig.add(hook);
  const side=beefSide({seed:3+Math.round(phase*10),height:2.62});side.position.y=2.86;side.rotation.y=(phase%1-.5)*.35;rig.add(side);
  const half=side.userData.hooks[1].x;
  const bar=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,half*2+.3,8),M.rust);bar.rotation.z=Math.PI/2;bar.position.y=2.9;rig.add(bar);
  for(const sd of [-1,1]){const h=new THREE.Mesh(new THREE.TorusGeometry(.07,.016,6,12,Math.PI*1.4),M.metal);h.position.set(sd*half,2.84,0);h.rotation.set(Math.PI/2,0,sd*.4);rig.add(h);}
  // what has run off it, on the boards below
  const pool=new THREE.Mesh(new THREE.CircleGeometry(.55,20),new THREE.MeshStandardMaterial({map:bloodTexture(20+Math.round(phase*10)),transparent:true,roughness:.25,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,emissive:0x330000,emissiveIntensity:.4}));
  pool.rotation.x=-Math.PI/2;pool.position.set(0,.012,.1);pool.scale.set(1.3,.9,1);rig.add(pool);
  pivot.userData.hangPhase=phase;pivot.userData.hanging=true;pivot.userData.pool=pool;
  // the pool stays on the floor when the body swings
  rig.remove(pool);pool.position.set(x,.012,z+.1);group.add(pool);
  return pivot;
}
function buildAbattoir() {
  const z=newZone('abattoir',0x282522,.049,{minX:-12,maxX:12,minZ:-10,maxZ:10},[0,0,7.0]);
  const floor=mat(0x403a32,1,{map:TEX.wood,bumpScale:.14});addBox(z.group,0,-.15,0,24,.3,20,floor);
  addBox(z.group,0,2,-10,24,4,.35,M.wall);addBox(z.group,-12,2,0,.35,4,20,M.wall);addWindowedWall(z.group,'z',12,-10,10,4,.35,M.wall,[{at:-3,w:1.8,h:1.0,y:2.5},{at:3.5,w:1.6,h:1.0,y:2.5}]);addBox(z.group,0,2,10,24,4,.35,M.darkWall);
  addBox(z.group,0,4.0,0,24,.35,20,M.darkWood);
  // Brick courses, limescale, mould patches and peeled plaster leave the building legible as old masonry.
  for(let side of [-1,1]){
    const bricks=new THREE.Mesh(new THREE.PlaneGeometry(22,2.2),M.brick);bricks.position.set(side*11.78,1.12,-.2);bricks.rotation.y=side*Math.PI/2;z.group.add(bricks);
    for(let i=0;i<12;i++){const mould=new THREE.Mesh(new THREE.SphereGeometry(.35+Math.random()*.52,7,6),mat(0x29382c,1,{map:TEX.plaster}));mould.scale.set(1.8,.55,.24);mould.position.set(side*(11.55-Math.random()*.03),.8+Math.random()*2.5,-8+Math.random()*16);z.group.add(mould);}
  }
  for(let i=0;i<8;i++){const beam=addBox(z.group,-10+i*2.85,3.73,0,.16,.28,19,M.darkWood);beam.rotation.z=(Math.random()-.5)*.025;}
  addLight(z.group, 0xff3a22, 1.1, 9, -5, 3.3, 3); addLight(z.group, 0xff3a22, .9, 8, 5, 3.2, -3);
  addBox(z.group, -5, 3.45, 3, .14, .2, .14, M.black); addBox(z.group, 5, 3.45, -3, .14, .2, .14, M.black);
  addLook(z.group,11.2,3.0,-3,'East window','The plain, flat to the fog. Someone has written a number on the glass with a finger: 13.');
  // Meat rails and overhead hoists; the sides of beef are painted (js/flesh.js).
  addBox(z.group,0,3.38,-1.6,19,.16,.18,M.rust);addBox(z.group,0,3.05,-1.6,19,.08,.08,M.metal);
  const carcasses=[];[-6.5,-2.2,2.2,6.5].forEach((x,i)=>carcasses.push(addHangingCarcass(z.group,x,-1.4,i*.7)));
  const overhead=addLight(z.group,0xe1d4b4,1.4,13,0,3.8,1.3);overhead.position.y=3.7;
  // v46, after Bacon's "Figure with Meat": an empty chair between the two middle sides, a space-frame
  // drawn round it in thin cream lines, and the back wall painted over in dark vertical streaks.
  { const chair=new THREE.Group();chair.position.set(0,0,-1.0);z.group.add(chair);const cm=mat(0x3a3048,.6);
    addBox(chair,0,.46,0,.5,.05,.46,cm);addBox(chair,0,.98,-.22,.5,1.0,.05,cm);for(const sx of [-.22,.22])for(const sz of [-.2,.2])addBox(chair,sx,.23,sz,.04,.46,.04,cm);
    const fr=spaceFrame(2.4,2.5,2.0);fr.position.set(0,0,-1.0);z.group.add(fr);
    const sh=new THREE.Mesh(new THREE.PlaneGeometry(23.4,3.7),new THREE.MeshStandardMaterial({map:shutterTexture(7),roughness:1,emissive:0xffffff,emissiveMap:shutterTexture(7),emissiveIntensity:.16}));sh.position.set(0,1.9,-9.8);z.group.add(sh);
    const key=new THREE.SpotLight(0xffc89a,70,14,.95,.55,1.2);key.position.set(0,3.75,2.6);key.target.position.set(0,1.5,-1.4);z.group.add(key,key.target); }
  // The room contains manifestos that contradict each other, by design.
  // The cult leader is hidden at the far end; his face is turned away until spoken to.
  const leader=makeNPC(z.group,0,-7.2,'The First',0x171716,1);leader.object.rotation.y=Math.PI;if(leader.head)leader.head.material=headMaterial();leader.object.visible=false;storyRef.first=leader;leader.dialogue={line:'Man would rather will nothingness than not will. The room was not empty; we were taking up too much space.',choices:['Remove the tape.','Give me your place.'],replies:['There is no tape to remove. The machine turns without a reel.','The place is not mine. It is what remains when you give up your name.']};
  const eventMarker=new THREE.Mesh(new THREE.BoxGeometry(.34,.14,.34),M.clue);eventMarker.position.set(0,.12,1.7);z.group.add(eventMarker);
  z.interactables.push({id:'abattoir_ropes',type:'event',object:eventMarker,point:eventMarker.position,radius:3.0,prompt:'[ E ] CHOOSE WHAT TO DO WITH THE HOOKS',run:()=>{
    controls.unlock();dialogueOpen=true;$('speaker').textContent='THE ROOM / THE FOUR BODIES';$('subtitle').textContent='The chains are under tension. A voice comes from the floor: “If you free them, the room is left without witnesses. If you leave them, you become part of the inventory.” When you look again, one of the bodies has changed position.';speakVoice($('subtitle').textContent,'THE ROOM');$('subtitle-wrap').classList.add('visible');
    $('dialogue-options').innerHTML='';
    [['CUT THE CHAINS','release'],['LEAVE EVERYTHING AS IT IS','keep']].forEach(([label,id])=>{const b=document.createElement('button');b.className='dialogue-option';b.textContent=label;b.onclick=()=>{storyFlags.add(id==='release'?'released':'complicit');storyFlags.add('carcasses-decided');if(id==='release'){carcasses[1].rotation.z=.5;carcasses[1].position.y-=.55;audio?.mechanicalEvent('hoist');fear=Math.min(1,fear+.2);scheduleCultSceneFates(2,'the chains','collapse');}else{carcasses[0].rotation.z=.42;storyFlags.add('leader-trust');scheduleCultSceneFates(2,'the silence of the hooks','vanish');}if('speechSynthesis'in window)window.speechSynthesis.cancel();$('subtitle-wrap').classList.remove('visible');dialogueOpen=false;glitchPulse=1.3;$('event-flash').classList.add('active');setTimeout(()=>$('event-flash').classList.remove('active'),220);requestMouseLock();showToast(id==='release'?'THE IRON IS FREE. THE BODIES ARE NOT.':'THE MACHINE KEEPS TURNING.');updateMissions();};$('dialogue-options').appendChild(b);});
  }});
  // A passage that returns the player to the same room from the wrong direction.
  const loopMarker=new THREE.Mesh(new THREE.BoxGeometry(.4,.12,.4),M.gold);loopMarker.position.set(-8,.1,6.8);z.group.add(loopMarker);
  z.interactables.push({id:'impossible_threshold',type:'event',object:loopMarker,point:loopMarker.position,radius:2.6,prompt:'[ E ] CROSS THE SEWN THRESHOLD',run:()=>{playerAnchor.position.set(8.4,0,-6.8);camera.rotation.y+=Math.PI;glitchPulse=1.35;audio?.mechanicalEvent('latch');showToast('YOU ENTERED THROUGH THE SAME DOOR. THE DUST IS ON THE OTHER SIDE.');storyFlags.add('crossed-impossible');}});
  addWoodTable(z.group,-7.6,-7.2,1.3,.7,.8,77);addClueMesh(z.group,new THREE.Vector3(-7.6,.8+.8*.045+.025,-7.2),'Il Primo’s Ledger','His hand. No animals in it. It is tonight: every one of them, what they did after his chair was empty, and the seconds. The last line is yours.','butcher-ledger','book');
  const ledgerEntry = z.interactables.find(item => item.id === 'butcher-ledger');
  if (ledgerEntry) ledgerEntry.radius = 4.2;
  addDoor(z.group,0,9.85,'the road','road',[27,0,29]);
  z.mist=addFog(z.group,32,27,0x8b8177,113);
  z.solids.push({minX:-12,maxX:-11.7,minZ:-10,maxZ:10},{minX:11.7,maxX:12,minZ:-10,maxZ:10},{minX:-12,maxX:12,minZ:-10.2,maxZ:-9.8},{minX:-12,maxX:-4.5,minZ:9.7,maxZ:10},{minX:4.5,maxX:12,minZ:9.7,maxZ:10});
  z.carcasses=carcasses;return z;
}

function buildCellar() {
  const z = newZone('cellar', 0x171713, .062, { minX: -9, maxX: 9, minZ: -8, maxZ: 8 }, [0, 0, 5.5]);
  addBox(z.group, 0, -.15, 0, 18, .3, 16, M.darkWood);
  addBox(z.group, -9, 1.8, 0, .3, 3.6, 16, M.darkWall); addBox(z.group, 9, 1.8, 0, .3, 3.6, 16, M.darkWall); addBox(z.group, 0, 1.8, -8, 18, 3.6, .3, M.darkWall); addBox(z.group, -4.4, 1.8, 8, 9.2, 3.6, .3, M.darkWall); addBox(z.group, 4.4, 1.8, 8, 9.2, 3.6, .3, M.darkWall);
  // Old cellar joists, posts, damp masonry and a long empty table.
  const cellarBrick=new THREE.Mesh(new THREE.PlaneGeometry(17.2,3),mat(0x8f8c86,.96,{map:TEX.brick,normalMap:TEX.brickN}));{const u=cellarBrick.geometry.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*8.6,u.getY(i)*1.5);}cellarBrick.position.set(0,1.5,-7.78);z.group.add(cellarBrick);
  for (let i = 0; i < 8; i++) { addBox(z.group, -8 + i * 2.25, 3.05, 0, .18, .2, 16, M.wood); }
  for (let x of [-7, 0, 7]) for (let zz of [-5, 0, 5]) addBox(z.group, x, 1.7, zz, .22, 3.4, .22, M.darkWood);
  addWoodTable(z.group,0,-1.0,12.8,1.12,.70,71);
  addCandle(z.group, -2, .62, -1, true, false);
  addCandle(z.group, 2, .62, -1, true, false);
  addLook(z.group,0,1.2,-4.2,'The lamp','An iron lamp above the platter. It is warm. It should not be: the power has been cut for three days.');
  // The artificial sun: harsh light in an otherwise unlit room.
  addBox(z.group, 0, 3.15, -4.8, 1.1, .16, .55, M.warmLight);
  addLight(z.group, 0xffb451, 5.8, 15, 0, 2.95, -4.3, { shadow: true, decay: 1.45 });
  // Turntable and the blank acetate. No record audio exists in this game.
  const turntableCabinet=roundedHousing(2.18,.92,1.78,.14,M.darkWood,.05);turntableCabinet.position.set(0,.88,-2.2);z.group.add(turntableCabinet);
  const plinthTop=roundedHousing(2.08,.065,1.66,.09,mat(0x24231f,.62,{metalness:.28}),.025);plinthTop.position.set(0,1.38,-2.2);z.group.add(plinthTop);
  const platter = new THREE.Mesh(new THREE.CylinderGeometry(.59, .59, .07, 48), M.metal); platter.position.set(0, 1.49, -2.2); z.group.add(platter);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(.51,.51,.018,64),mat(0x111210,.24,{metalness:.45}));disc.position.set(0,1.54,-2.2);z.group.add(disc);
  const voidGrowth=new THREE.Group();voidGrowth.visible=false;voidGrowth.scale.setScalar(.001);z.group.add(voidGrowth);storyRef.voidGrowth=voidGrowth;
  const rootMat=mat(0x313b2d,.98,{map:TEX.wood,bumpScale:.12});
  for(let i=0;i<9;i++){const a=i/9*Math.PI*2;const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(Math.cos(a)*.48,.035,-2.2+Math.sin(a)*.48),new THREE.Vector3(Math.cos(a)*1.35,.045,-2.2+Math.sin(a)*1.2),new THREE.Vector3(Math.cos(a)*3.1,.06,-2.2+Math.sin(a)*2.2),new THREE.Vector3(Math.cos(a)*5.9,.09,-2.2+Math.sin(a)*3.6)]);voidGrowth.add(new THREE.Mesh(new THREE.TubeGeometry(curve,30,.05,6,false),rootMat));}
  for(let i=0;i<34;i++){const a=i*2.399,r=1+(i%7)*.72;const leaf=new THREE.Mesh(new THREE.PlaneGeometry(.22+(i%3)*.07,.075),new THREE.MeshStandardMaterial({color:[0x596246,0x343f2d,0x77704d][i%3],roughness:1,side:THREE.DoubleSide,transparent:true,opacity:.92}));leaf.position.set(Math.cos(a)*r,.10+(i%4)*.05,-2.2+Math.sin(a)*r*.66);leaf.rotation.set(-.4,a,.1);voidGrowth.add(leaf);}
  const label = new THREE.Mesh(new THREE.CircleGeometry(.115, 32), mat(0xd1caba, .9)); label.rotation.x = -Math.PI / 2; label.position.set(0, 1.555, -2.2); z.group.add(label);
  const armBase=new THREE.Mesh(new THREE.CylinderGeometry(.09,.10,.09,18),M.gold);armBase.position.set(.77,1.49,-2.0);z.group.add(armBase);
  const tonearmCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(.77,1.57,-2.0),new THREE.Vector3(.68,1.64,-2.05),new THREE.Vector3(.46,1.64,-2.12),new THREE.Vector3(.27,1.62,-2.25)]);z.group.add(new THREE.Mesh(new THREE.TubeGeometry(tonearmCurve,20,.025,7,false),M.gold));
  const stylus=new THREE.Mesh(new THREE.ConeGeometry(.035,.12,7),M.rust);stylus.position.set(.27,1.57,-2.25);stylus.rotation.z=Math.PI;z.group.add(stylus);
  // The 1970s transport keeps turning with no tape threaded through its guides.
  const reelDeck=buildReelRecorder(z.group,-6.15,0,-2.65,.82);storyRef.cellarReelDeck=reelDeck;
  // Thirteen individually turned chairs. Their empty places are part of the ritual.
  for(let i=0;i<13;i++){const a=i/13*Math.PI*2,x=Math.cos(a)*5.0,zz=(q=>Math.abs(q+1)<1.02?(q<-1?-2.12:.12):q)(Math.sin(a)*4.1+.3);addWoodChair(z.group,x,zz,-a+Math.PI,.92+(i%3)*.025);}

  // A human outline that could be a coat on a hook.
  const hanging=makeNPC(z.group,-7.0,-4.9,'The Coat',0x141614,1);hanging.object.scale.set(.72,1.12,.72);hanging.prompt='[ E ] EXAMINE — THE COAT';
  hanging.dialogue={line:'The sleeves are still warm. There is nobody inside.',choices:['Who left it here?','Do not touch it.'],replies:['The person who borrows other people’s clothes when he is cold.','It has already been touched. From the side you cannot see.']};
  addDoor(z.group, 0, 7.95, 'the stairs', 'home', [7.5, 0, -5.2]);
  const darkDoor=addDoor(z.group,8.25,0,'the dark room','darkroom',[0,0,9.3],true,{rotationY:Math.PI/2,style:'hatch'});darkDoor.requiresFlag='altar-lit';darkDoor.requiredClues=7;darkDoor.blockedHint='The three altar candles must be lit before the side door will open.';darkDoor.prompt='[ E ] ENTER THE DARK ROOM';
  const turntableEntry = { id: 'listen', type: 'listen', object: disc, point: disc.position, radius: 3.0, prompt: '[ E ] LISTEN TO THE WHITE', title: 'The White', requiresFlag:'darkroom-cleared', blockedHint:'The room has not been searched. Find what the recording contains before you listen.' };
  z.interactables.push(turntableEntry);
  z.mist = addFog(z.group, 18, 22, 0x8d8c7d, 92);
  z.solids.push({ minX: -9, maxX: -8.7, minZ: -8, maxZ: 8 }, { minX: 8.7, maxX: 9, minZ: -8, maxZ: 8 }, { minX: -9, maxX: -4.5, minZ: -8.2, maxZ: -8 }, { minX: 4.5, maxX: 9, minZ: -8.2, maxZ: -8 }, { minX: -9, maxX: -4.6, minZ: 7.7, maxZ: 8 }, { minX: 4.6, maxX: 9, minZ: 7.7, maxZ: 8 });
  return z;
}

function buildDarkroom(){
  const z=newZone('darkroom',0x0a0c0c,.09,{minX:-10,maxX:10,minZ:-12,maxZ:12},[0,0,9.2]);
  z.ambient.intensity=2.4;z.moon.intensity=.4;z.ambient.color.setHex(0x8796a0);z.ambient.groundColor.setHex(0x3a3f3c);
  // v45: never quite black. A grey that comes from nowhere in particular (a grating, a crack under the far door)
  // is enough to see the floor, the furniture and the walls; the lantern is still the only real light.
  z.grey=[];[[-6,3.6,-6],[6,3.6,4],[0,3.6,-2]].forEach(([x,y,zz])=>{const l=new THREE.PointLight(0x9aaab4,40,18,1);l.position.set(x,y,zz);z.group.add(l);z.grey.push(l);});
  // v50: a louvred walnut wardrobe by the steps: the only place in the room to be where the lantern is not
  { const WR=buildWardrobe(z.group,3.1,11.42,Math.PI);storyRef.wardrobe=WR;z.solids.push(WR.solid);
    z.interactables.push({id:'wardrobe',type:'story',object:WR.root,point:new THREE.Vector3(3.1,1.25,11.05),radius:2.6,prompt:'[ E ] GET INTO THE WARDROBE',title:'The wardrobe',run:()=>wardrobeIn()}); }
  const floorMat=mat(0x46463e,.98,{map:TEX.concrete,bumpScale:.16});addBox(z.group,0,-.14,0,20,.28,24,floorMat);
  const wallMat=mat(0x50514a,1,{map:TEX.plaster,bumpScale:.17});
  addBox(z.group,-10,2,0,.32,4,24,wallMat);addBox(z.group,10,2,0,.32,4,24,wallMat);
  addBox(z.group,0,2,-12,20,4,.32,wallMat);
  addBox(z.group,-5.9,2,12,8.2,4,.32,wallMat);addBox(z.group,5.9,2,12,8.2,4,.32,wallMat);
  // The room is a furniture maze, not a corridor kit: tables, chairs and papers make the route.
  const partitions=[
    [-5.4,5.2,.24,9.0],[-1.0,1.7,.24,7.8],[4.7,4.0,.24,8.4],
    [0,-3.1,8.8,.24],[-5.9,-7.3,7.8,.24],[5.6,-8.1,8.5,.24],
    [-7.4,-1.7,.24,5.3],[7.5,1.5,.24,5.6]
  ];
  for(const [x,zp,w,d] of partitions){
    const h=3.3,seg=addBox(z.group,x,h/2,zp,w,h,d,wallMat);
    z.solids.push({minX:x-w/2,maxX:x+w/2,minZ:zp-d/2,maxZ:zp+d/2});
    // Small flaked plaster and water marks give the partitions a lived-in, damp surface.
    for(let k=0;k<5;k++){const stain=new THREE.Mesh(new THREE.SphereGeometry(.18+Math.random()*.18,7,6),mat(k%2?0x30342d:0x403c32,1,{map:TEX.plaster}));{const side=k%2?1:-1,along=(Math.random()-.5)*.86;if(w<d){stain.scale.set(.05,.55,1.4);stain.position.set(x+side*w/2,.45+Math.random()*2.2,zp+along*d);}else{stain.scale.set(1.4,.55,.05);stain.position.set(x+along*w,.45+Math.random()*2.2,zp+side*d/2);}}z.group.add(stain);}
  }
  // The chair backs and table edges hide the next turn until the lamp reaches them.
  const chairSpots=[[-7,8.0,.1],[-3.2,6.3,1.1],[1.8,7.0,-.7],[6.5,7.2,2.3],[-7,1.7,-1.2],[-3.2,-1.1,2.7],[2.2,-.8,-1.5],[7,-3.6,2.2],[-6.2,-8.4,.3],[0,-8.5,2.1],[5.8,-8.4,-1.1],[2.6,3.5,1.1]];
  chairSpots.forEach(([x,zp,r],i)=>{const ch=addWoodChair(z.group,x,zp,r,.88+(i%3)*.05);ch.userData.mazeChair=true;});
  addWoodTable(z.group,-7.1,4.0,2.15,.92,.74,41);
  addWoodTable(z.group,-1.5,-1.8,2.0,1.0,.72,43);
  addWoodTable(z.group,5.8,2.7,2.1,1.0,.74,47);
  addWoodTable(z.group,1.5,-8.7,2.35,1.0,.76,53);
  // A single dying utility lamp is wired to nothing. It does not light the maze.
  const deadLamp=new THREE.Group();deadLamp.position.set(0,3.2,-1);z.group.add(deadLamp);
  const shade=new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0,0),new THREE.Vector2(.18,.04),new THREE.Vector2(.31,.18),new THREE.Vector2(.28,.22)],18),M.rust);shade.position.y=.05;deadLamp.add(shade);
  const stem=new THREE.Mesh(new THREE.CylinderGeometry(.018,.02,.58,8),M.darkWood);stem.position.y=-.28;deadLamp.add(stem);
  const deadBulb=new THREE.Mesh(new THREE.SphereGeometry(.07,10,8),mat(0x171614,.9));deadBulb.position.y=-.62;deadLamp.add(deadBulb);
  // Six real objects form the evidence chain. The beam reveals their surfaces; the journal preserves what it reveals.
  const heater=buildGasHeater(z.group,-7.4,0,8.8,.92);
  const heaterPoint=new THREE.Vector3(-7.4,1.15,8.8);
  addLoreProp(z,'dark-heater','The radiant heater','A portable LPG radiant heater: perforated steel hood, ceramic burner panels, a lower guard and four small castors. The gas hose is still attached. A maintenance tag reads: FLUE / AIR INTAKE — BLOCKED. The report never names carbon monoxide. It records a room that was not ventilated, thirteen bodies and a clock stopped at 03:17.','dark-heater',heater,heaterPoint,'[ E ] EXAMINE THE HEATER');
  const plugCase=buildEarplugCase(z.group,6.1,.78,3.1);
  addLoreProp(z,'dark-earplugs','The earplug case','A small brass case contains two soft wax plugs. The lid is engraved with a single initial: C. A note inside says: “Wear them before the first revolution. Stay to watch.” Il Primo watched every collapse and never had to hear one.','dark-earplugs',plugCase,new THREE.Vector3(6.1,1.05,3.1),'[ E ] OPEN THE EARPLUG CASE');
  const book=buildPaperback(z.group,-1.7,.77,-1.8);
  addLoreProp(z,'dark-book','The paperback','A battered Nietzsche paperback. It is almost entirely underlined. The margins contain only durations: 4.2 seconds, 7.1 seconds, 11 seconds. “Man would rather will nothingness than not will.” The sentence is copied as an instruction. No sentence in the book tells anyone to push.','dark-book',book,new THREE.Vector3(-1.7,1.0,-1.8),'[ E ] READ THE PAPERBACK');
  const recorder=buildReelRecorder(z.group,-1.8,0,-8.6);
  addLoreProp(z,'dark-reel','The empty transport','Two reels turn. No tape is threaded through the guides. The red RECORD lamp is on; both VU needles remain below zero. The heads touch nothing. There is no music to recover — only the room tone around a machine that continues to turn.','dark-reel',recorder,new THREE.Vector3(-1.8,1.1,-8.6),'[ E ] EXAMINE THE REEL DECK');
  const reportTable=addWoodTable(z.group,7.1,7.1,2.3,1.05,.76,67);
  const report=new THREE.Group();report.position.set(7.0,.82,7.1);z.group.add(report);
  const folder=roundedHousing(.54,.035,.38,.035,mat(0x6b5942,.98),.01);folder.position.y=.015;report.add(folder);
  const sheet=new THREE.Mesh(new THREE.PlaneGeometry(.48,.32),new THREE.MeshBasicMaterial({map:makeLabelTexture('WINTER 1977\\n13 / 03:17\\nCAUSE: UNDETERMINED',512,320),side:THREE.DoubleSide}));sheet.rotation.x=-Math.PI/2;sheet.position.y=.04;report.add(sheet);
  addLoreProp(z,'dark-report','The coroner’s copy','A carbon copy from the winter of 1977. Thirteen names, a church, a room heater and thirteen times written as 03:17. “Cause undetermined” is stamped twice. A handwritten note adds: “the window latches were sealed from the inside.” It is evidence, not a verdict.','dark-report',report,new THREE.Vector3(7.0,1.0,7.1),'[ E ] READ THE CARBON COPY');
  const glyphWall=new THREE.Group();glyphWall.position.set(9.72,0,-6.0);glyphWall.rotation.y=-Math.PI/2;z.group.add(glyphWall);
  const glyphMat=mat(0x968b70,.95,{emissive:0x17120b,emissiveIntensity:.08});
  const glyphPaths=[
    [[0,0],[0,.55],[.22,.72]],[[0,.1],[.22,.48],[.42,.1]],[[.1,0],[.1,.72],[.38,.72]],
    [[0,0],[.35,.7],[.7,0]],[[0,.2],[.35,.2],[.35,.7]],[[.1,0],[.42,.32],[.1,.7]],
    [[0,0],[.3,.0],[.3,.7],[0,.7]],[[0,.7],[.2,.35],[.42,.7]],[[0,.35],[.42,.35],[.2,0],[.2,.7]],
    [[0,0],[.42,.7]],[[0,.7],[.42,0],[.42,.7]],[[.2,0],[.2,.7],[0,.35],[.42,.35]],
    [[0,.0],[.42,.7],[.42,0]],[[.42,.7],[.1,.35],[.42,0]]
  ];
  glyphPaths.forEach((path,i)=>{const glyph=new THREE.Group();glyph.position.set(-4.9+i*.72,1.0,0);path.slice(1).forEach((p,j)=>tubeBetween(glyph,[path[j][0]-.2,path[j][1]-.35,.018],[p[0]-.2,p[1]-.35,.018],.018,glyphMat,6));glyphWall.add(glyph);});
  for(let i=0;i<13;i++){const dot=new THREE.Mesh(new THREE.SphereGeometry(.026,6,5),M.gold);dot.position.set(-4.9+i*.72,.74,.02);glyphWall.add(dot);}
  const reversed=new THREE.Group();reversed.position.set(5.0,1.0,.025);reversed.scale.x=-1;reversed.add(new THREE.Mesh(new THREE.TorusGeometry(.18,.018,5,16),glyphMat));glyphWall.add(reversed);
  addLoreProp(z,'dark-script','The fourteen marks','Fourteen signs have been scratched into the plaster. They resemble an alphabet but do not match any hand you know. Thirteen face the same way. The last is reversed, like a station turned back toward the person who is meant to occupy it. There is no translation. There is only a place left open.','dark-script',glyphWall,new THREE.Vector3(8.9,1.25,-6.0),'[ E ] STUDY THE FOURTEENTH MARK');
  const returnDoor=addDoor(z.group,0,11.78,'the cellar','cellar',[0,0,5.4],true,{style:'hatch'});returnDoor.requiresFlag='darkroom-cleared';returnDoor.requiredClues=0;returnDoor.blockedHint='The room is not finished with you. Find all six pieces of evidence first.';
  returnDoor.prompt='[ E ] RETURN TO THE CELLAR';
  z.mist=addFog(z.group,18,26,0x151613,156);z.fog=new THREE.FogExp2(z.fogColor,z.density);
  z.solids.push({minX:-10,maxX:-9.7,minZ:-12,maxZ:12},{minX:9.7,maxX:10,minZ:-12,maxZ:12},{minX:-10,maxX:-1.4,minZ:11.7,maxZ:12},{minX:1.4,maxX:10,minZ:11.7,maxZ:12},{minX:-10,maxX:10,minZ:-12.2,maxZ:-12});
  // v34: no presence that moves when unobserved. Somebody from the house may come down with a lantern (society.js).
  return z;
}
buildRoad(); buildHome(); buildChurch(); buildRuin(); buildAbattoir(); buildCellar(); buildDarkroom(); buildStoryExtras();
buildMaterialWorldV7();

// The cellar is deliberately inaccessible until all eight traces have been read.
const abattoirEntrance = zones.road.interactables.find(i => i.destination === 'abattoir');
if (abattoirEntrance) { abattoirEntrance.requiredClues = 0; abattoirEntrance.requiresFlag = 'darkroom-cleared'; abattoirEntrance.blockedHint = 'A new chain on the door. Somebody would like his archive searched first.'; }
const cellarDoor = zones.home.interactables.find(i => i.destination === 'cellar');
if (cellarDoor) cellarDoor.requiredClues = clueCount - 1;

// All collectibles and progress are per-playthrough. Old clue saves are
// discarded on load; a fresh visit always begins with every clue and relic present.
const EVIDENCE_SAVE_KEY = 'epistassi-evidence-v1';
clearSavedEvidence();

function enterZone(name, spawn) {
  setTimeout(() => { try { renderer.compile(scene, camera); } catch (e) {} }, 0);   // v38: shaders for the new room now, behind the door transition
  footstepDistance = 0; if (WARD.inside && WARD.third) emptying?.setThird(true); WARD.inside = false; if (storyRef.wardrobe) storyRef.wardrobe.target = 0;
  Object.values(zones).forEach(v => { v.group.visible = false; });
  zone = zones[name]; currentZone = name; zone.group.visible = true; setTimeout(() => { zoneEntry = playerAnchor.position.clone(); }, 50);
  playerAnchor.position.set(spawn[0], 0, spawn[2]);
  camera.position.set(0, 1.63, 0);
  velocity.set(0, 0, 0);
  scene.fog = zone.fog || new THREE.FogExp2(zone.fogColor, zone.density);
  scene.background.set(zone.fogColor);
  $('location').textContent = ({ road: 'FOG ROAD', home: 'THE HOUSE / THIRTEEN PLACES', church: 'THE DECONSECRATED CHURCH', ruin: 'THE EMPTY HOUSE', cellar: 'THE CELLAR / 14-B', darkroom: 'THE DARK ROOM / 14-B', void: 'IL BIANCO', abattoir: 'THE SLAUGHTERHOUSE / THE VOID ROOM', forest: 'THE CANAL FOREST' })[name];
  glitchPulse = Math.max(glitchPulse, .42); audio?.stinger(.32); audio?.setZone(name); if(name==='abattoir'){fear=Math.min(1,fear+.19);audio?.mechanicalEvent('hoist');if(storyRef.first)storyRef.first.object.visible=false;} if(name==='cellar'||name==='darkroom'){fear=Math.min(1,fear+.18);} if(name==='darkroom'){darkroomHunt.active=!noEnemies()&&!storyFlags.has('darkroom-cleared');if(noEnemies()&&storyRef.darkroomHunter?.object)storyRef.darkroomHunter.object.visible=false;if(!storyFlags.has('darkroom-entered')){storyFlags.add('darkroom-entered');darkroomHunt.elapsed=0;darkroomHunt.reappear=3.2;startMonologue(['(The room is full. The lamp only shows one direction at a time.)','(Something here breathes slower than you.)'],10);}}
  // v60: no captions on doors. The room says it.
  placeStalker(name); showChapterCard(name); resetTensionFor(name); society?.onEnterZone(name); updateProgress(); tragedyOnEnter(name); emptying?.onEnterZone(name);
}
function currentPosition() { return playerAnchor.position; }
function playerInputEnabled() { return gameStarted && !gameEnded && !docOpen && !listeningPending && !doorTransitioning && !cultFateActive && !dialogueOpen && !journalOpen && !settingsOpen && (!storyScene || storyScene.type === 'hold') && !society?.busy && !emptyBlock && !nbUI?.open; }

// -----------------------------------------------------------------------------
// Sound: entirely synthesised, layered and intentionally non-musical.
// -----------------------------------------------------------------------------
class AmbientSound {
  constructor() {
    this.ctx = null; this.master = null; this.noiseGain = null; this.droneGain = null;
    this.nodes = []; this.ready = false; this.zoneGain=null; this.pulseGain=null; this.currentZone='road';
    this.musicTracks = {
      // Outdoors and the intro: geatd, baked with a 10 s dissolve of its end into its start, looped gaplessly.
      // The farmhouse: creeps, with an 8 s dissolve of its end into its start, matched in loudness to geatd.
      creeps: this.createLoopTrack('creeps', { ogg: './assets/creeps-loop.ogg', mp3: './assets/creeps-loop.mp3' }, 1.06, { loopStart: 8, loopEnd: 322.4772 }),
      mysterious: this.createLoopTrack('mysterious', { ogg: './assets/geatd-loop.ogg', mp3: './assets/geatd-loop.mp3' }, 1.06, { loopStart: 10, loopEnd: 215.4866 }),
      // fort, dot and zero (the abattoir, the cellar after the tea) were never in assets/: silent until the music is reworked
      krautmeth: this.createMusicTrack('krautmeth', './assets/krautmeth.m4a', .8),
      // v62: the room under the cellar has its own sound, and nothing else uses it
      lips: this.createMusicTrack('lips', './assets/lips.m4a', .82)
    };
    this.activeMusic = null;
    this.duck = 1; this.samples = {}; this.samplesRequested = false;
  }
  // Music level = the track's own mix level x master x music slider. v68: scenes, silences and muffled ears act on
  // the sound of the world only; the music under them holds one level. Only Tobia's own earphones lower it.
  musicLevel(track) { return this.iso ? 0 : Math.min(1, (track?.targetVolume ?? .8) * SETTINGS.master * SETTINGS.music * this.duck); }
  effectsLevel() { return muted ? 0 : .78 * SETTINGS.master * SETTINGS.sfx; }
  applyVolumes() {
    if (this.master && this.ctx) { this.master.gain.setTargetAtTime(this.iso ? 0 : this.effectsLevel(), this.ctx.currentTime, this.iso ? .5 : .06); this.stepBus?.gain.setTargetAtTime(this.effectsLevel(), this.ctx.currentTime, .06); }
    Object.values(this.musicTracks).forEach(track => { if (track.active) this.fadeMusicTrack(track, this.musicLevel(track), .25, false); });
  }
  // v44: only footsteps. Music, room tone, drones, voices and effects all fall away; footsteps go on through stepBus.
  isolate(on) { on = !!on; if (this.iso === on) return; this.iso = on; this.applyVolumes(); }
  setPhones(on) { this.duck = on ? .06 : 1; Object.values(this.musicTracks).forEach(track => { if (track.active) this.fadeMusicTrack(track, this.musicLevel(track), 1, false); }); }
  // A gapless looping music track on the Web Audio clock. It presents the same small interface as an
  // <audio> element (volume, play, pause, paused...), so fades, ducking, muffling and mute all still work.
  ensureCtx() {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    this.ctx = new AC(); return this.ctx;
  }
  createLoopTrack(name, srcs, targetVolume, { loopStart = 0, loopEnd = 0 } = {}) {
    const self = this; let vol = 0, node = null, gain = null, buffer = null, loading = null, from = 0, began = 0;
    const track = { name, targetVolume, active: false, loop: true, fadeAtEnd: false, fadeToken: 0 };
    const load = () => loading || (loading = (async () => {
      const ctx = self.ensureCtx(); if (!ctx) return null;
      const ogg = (document.createElement('audio').canPlayType('audio/ogg; codecs="vorbis"') || '') !== '';
      const url = ogg ? srcs.ogg : srcs.mp3;
      try { buffer = await ctx.decodeAudioData(await (await fetch(url)).arrayBuffer()); } catch (e) { console.warn('Music file could not be loaded:', url, e); loading = null; }
      return buffer;
    })());
    load();
    track.element = {
      get volume() { return vol; }, set volume(v) { vol = v; if (gain && self.ctx) gain.gain.setTargetAtTime(Math.max(0, Math.min(1, v)), self.ctx.currentTime, .04); },
      get paused() { return !node; }, get ended() { return false; }, get duration() { return NaN; }, currentTime: 0,
      addEventListener() {},
      play() {
        if (node) return Promise.resolve();
        return load().then(buf => {
          const ctx = self.ctx; if (!buf || !ctx || node) return;
          gain = ctx.createGain(); gain.gain.value = vol; gain.connect(ctx.destination);
          node = ctx.createBufferSource(); node.buffer = buf; node.loop = true;
          node.loopStart = loopStart; node.loopEnd = Math.min(loopEnd || buf.duration, buf.duration);
          node.connect(gain); began = ctx.currentTime; node.start(0, from);   // v68: back in a room, its music goes on from where it was
          if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        });
      },
      pause() { if (node) { from += self.ctx.currentTime - began; const a = node.loopStart, b = node.loopEnd; if (from >= b) from = a + (from - a) % (b - a); } try { node?.stop(); node?.disconnect(); gain?.disconnect(); } catch (_) {} node = null; gain = null; }
    };
    return track;
  }
  createMusicTrack(name, src, targetVolume) {
    const element = new Audio(src);
    element.preload = 'auto';
    element.volume = 0;
    const track = { name, element, targetVolume, active: false, loop: true, fadeAtEnd: false, fadeToken: 0, loopFade: 1.8 };
    element.addEventListener('timeupdate', () => {
      if (!track.active || !track.loop || track.fadeAtEnd || !Number.isFinite(element.duration)) return;
      const remaining = element.duration - element.currentTime;
      const fade = Math.min(track.loopFade, Math.max(.45, element.duration * .065));
      if (remaining <= fade && remaining > .04) {
        track.fadeAtEnd = true;
        this.fadeMusicTrack(track, 0, remaining, false);
      }
    });
    element.addEventListener('ended', () => {
      if (!track.active || !track.loop) return;
      track.fadeAtEnd = false;
      element.currentTime = 0;
      const result = element.play();
      if (result && typeof result.then === 'function') {
        result.then(() => { if (track.active && this.activeMusic === track) this.fadeMusicTrack(track, this.musicLevel(track), 1.25, false); })
          .catch(error => console.warn('Music loop could not restart:', name, error));
      } else this.fadeMusicTrack(track, this.musicLevel(track), 1.25, false);
    });
    element.addEventListener('error', () => console.warn('Music file could not be loaded:', src, element.error));
    return track;
  }
  safeMusicVolume(track, value) {
    if (!track?.element) return;
    const safeValue = Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
    try {
      track.element.volume = safeValue;
    } catch (error) {
      // A browser or OS audio restriction must never interrupt gameplay.
      console.warn('Could not set music volume:', track.name, error);
      track.active = false;
      track.loop = false;
      track.element.pause();
      if (this.activeMusic === track) this.activeMusic = null;
    }
  }
  fadeMusicTrack(track, target, duration = 1.6, pauseWhenDone = false) {
    if (!track?.element) return;
    const element = track.element;
    const rawFrom = Number(element.volume);
    const from = Number.isFinite(rawFrom) ? Math.min(1, Math.max(0, rawFrom)) : 0;
    const rawTarget = muted ? 0 : Number(target);
    const to = Number.isFinite(rawTarget) ? Math.min(1, Math.max(0, rawTarget)) : 0;
    const rawDuration = Number(duration);
    const seconds = Number.isFinite(rawDuration) ? Math.max(0, rawDuration) : 0;
    const token = ++track.fadeToken;
    const started = performance.now();
    if (seconds <= .02) {
      this.safeMusicVolume(track, to);
      if (pauseWhenDone && to === 0) {
        element.pause();
        try { element.currentTime = 0; } catch (_) {}
        track.active = false;
        track.fadeAtEnd = false;
        if (this.activeMusic === track) this.activeMusic = null;
      }
      return;
    }
    const tick = now => {
      if (token !== track.fadeToken || !track.active && !pauseWhenDone) return;
      const stamp = Number.isFinite(now) ? now : performance.now();
      const rawK = (stamp - started) / (seconds * 1000);
      const k = Number.isFinite(rawK) ? Math.min(1, Math.max(0, rawK)) : 1;
      const value = from + (to - from) * k;
      this.safeMusicVolume(track, value);
      if (k < 1 && (track.active || pauseWhenDone)) track.fadeFrame = requestAnimationFrame(tick);
      else if (pauseWhenDone && to === 0) {
        element.pause();
        try { element.currentTime = 0; } catch (_) {}
        track.active = false;
        track.fadeAtEnd = false;
        if (this.activeMusic === track) this.activeMusic = null;
      }
    };
    track.fadeFrame = requestAnimationFrame(tick);
  }
  playMusic(name, { loop = true, fadeIn = 2.0 } = {}) {
    const track = this.musicTracks[name];
    if (!track) return;
    if (this.activeMusic === track && !track.element.paused) return;
    const previous = this.activeMusic;
    if (previous && previous !== track) {
      previous.active = false;
      previous.loop = false;
      previous.fadeAtEnd = false;
      this.fadeMusicTrack(previous, 0, 2.0, true);
    }
    track.active = true;
    track.loop = loop;
    track.fadeAtEnd = false;
    this.activeMusic = track;
    if (track.element.ended || track.element.currentTime >= (Number.isFinite(track.element.duration) ? track.element.duration : Infinity)) {
      track.element.currentTime = 0;
    }
    const result = track.element.play();
    if (result && typeof result.then === 'function') {
      result.then(() => { if (track.active && this.activeMusic === track) this.fadeMusicTrack(track, this.musicLevel(track), fadeIn, false); })
        .catch(() => { /* Browsers may block title autoplay until the first user gesture. */ });
    } else this.fadeMusicTrack(track, this.musicLevel(track), fadeIn, false);
  }
  playTitleMusic() { this.playMusic('mysterious', { loop: true, fadeIn: 2.2 }); }
  stopMusic(name, fadeOut = 1.8) {
    const track = this.musicTracks[name];
    if (!track) return;
    track.active = false;
    track.loop = false;
    track.fadeAtEnd = false;
    if (this.activeMusic === track) this.activeMusic = null;
    this.fadeMusicTrack(track, 0, fadeOut, true);
  }
  async start() {
    if (this.ready) return;
    if (!this.ensureCtx()) return;
    if (this.ctx.state === 'suspended') await this.ctx.resume();
    this.master = this.ctx.createGain(); this.master.gain.value = this.effectsLevel();
    const low = this.ctx.createBiquadFilter(); low.type = 'lowshelf'; low.frequency.value = 130; low.gain.value = 9;
    const comp = this.ctx.createDynamicsCompressor(); comp.threshold.value = -24; comp.ratio.value = 3.2; comp.attack.value = .02; comp.release.value = .3;
    this.master.connect(low); low.connect(comp); comp.connect(this.ctx.destination);
    // A shared convolution reverb: the church rings for seconds, the cellar is close and damp, outside is dry.
    this.reverb = this.ctx.createConvolver(); this.reverbSend = this.ctx.createGain(); this.reverbSend.gain.value = .0;
    this.reverb.buffer = this.makeImpulse(3.4, 2.6); this.reverbSend.connect(this.reverb); this.reverb.connect(this.master);
    // Earplug / muffling filter for the cemetery egg and the 'sound removed' station: every effect passes through it.
    this.muffle = this.ctx.createBiquadFilter(); this.muffle.type = 'lowpass'; this.muffle.frequency.value = 20000; this.muffle.Q.value = .4;
    this.master.disconnect(); this.master.connect(this.muffle); this.muffle.connect(low);
    // Footsteps can be routed around the master gain: when everything else is silenced, they are still heard.
    this.stepBus = this.ctx.createGain(); this.stepBus.gain.value = this.effectsLevel(); this.stepBus.connect(this.muffle);
    this.loadSamples();
    // Brown-noise bed with a moving band-pass: wind, room tone, tape hiss.
    const size = this.ctx.sampleRate * 3; const buffer = this.ctx.createBuffer(1, size, this.ctx.sampleRate); const data = buffer.getChannelData(0); let last = 0;
    for (let i = 0; i < size; i++) { const white = Math.random() * 2 - 1; last = (last + .025 * white) / 1.025; data[i] = last * 3.1; }
    const src = this.ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
    const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 620;
    const hiss = this.ctx.createGain(); hiss.gain.value = .20; src.connect(filter); filter.connect(hiss); hiss.connect(this.master); src.start();
    this.nodes.push(src, filter, hiss);
    this.noiseGain = hiss;
    // Inharmonic low drone; no melody and no representation of the forbidden record.
    this.droneGain = this.ctx.createGain(); this.droneGain.gain.value = .15; this.droneGain.connect(this.master);
    this.zoneGain=this.ctx.createGain();this.zoneGain.gain.value=.10;this.zoneGain.connect(this.master);
    this.pulseGain=this.ctx.createGain();this.pulseGain.gain.value=.025;this.pulseGain.connect(this.master);
    [55, 58.27, 82.41, 110.8].forEach((f, i) => {
      const o = this.ctx.createOscillator(); o.type = i === 0 ? 'sine' : 'triangle'; o.frequency.value = f;
      const g = this.ctx.createGain(); g.gain.value = [.33, .065, .035, .025][i];
      const lfo = this.ctx.createOscillator(); lfo.frequency.value = .05 + i * .027;
      const lg = this.ctx.createGain(); lg.gain.value = .5 + i * .17; lfo.connect(lg); lg.connect(o.frequency);
      o.connect(g); g.connect(this.droneGain); o.start(); lfo.start(); this.nodes.push(o, g, lfo, lg);
    });
    // A detuned, unstable metallic cluster: bowed iron rather than a conventional score.
    [41.2,43.7,61.7,92.5,117.3].forEach((f,i)=>{const o=this.ctx.createOscillator();o.type=i%2?'sawtooth':'triangle';o.frequency.value=f;const filter=this.ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.value=170+i*115;filter.Q.value=2.4;const g=this.ctx.createGain();g.gain.value=[.012,.009,.006,.004,.003][i];o.connect(filter);filter.connect(g);g.connect(this.zoneGain);o.start();this.nodes.push(o,filter,g);});
    const pulse=this.ctx.createOscillator();pulse.type='square';pulse.frequency.value=.17;const pg=this.ctx.createGain();pg.gain.value=12;pulse.connect(pg);pg.connect(this.pulseGain.gain);pulse.start();this.nodes.push(pulse,pg);
    this.ready = true; this.setZone('road'); this.scheduleKnock(); this.scheduleMechanical();
  }
  scheduleKnock() {
    if (!this.ready || !this.ctx) return;
    const delay = 9000 + Math.random() * 18000;
    setTimeout(() => { if (this.ready && !muted) this.knock(); this.scheduleKnock(); }, delay);
  }
  knock() {
    if (!this.ctx || muted) return;
    const t = this.ctx.currentTime; const o = this.ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(76 + Math.random() * 32, t); o.frequency.exponentialRampToValueAtTime(32, t + .8);
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 280;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.22, t + .035); g.gain.exponentialRampToValueAtTime(.0001, t + 1.1);
    o.connect(f); f.connect(g); g.connect(this.master); o.start(t); o.stop(t + 1.15);
  }
  stinger(intensity = .4) {
    if (!this.ctx || !this.ready || muted) return;
    const t = this.ctx.currentTime; const o = this.ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(180 + Math.random() * 110, t); o.frequency.exponentialRampToValueAtTime(42, t + .55);
    const g = this.ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.18 * intensity, t + .025); g.gain.exponentialRampToValueAtTime(.0001, t + .7);
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 510; f.Q.value = .8;
    o.connect(f); f.connect(g); g.connect(this.master); o.start(t); o.stop(t + .72);
  }
  setTension(v) { if (this.droneGain && this.ctx) {easeParam(this.droneGain.gain, .10 + v * .25, this.ctx, .7); if (this.pulseGain) easeParam(this.pulseGain.gain, .018 + v * .10, this.ctx, .8);} }
  setZone(name){
    if(!this.ready||!this.ctx)return;
    this.currentZone=name;
    const vals={road:.055,forest:.07,home:.11,church:.16,ruin:.20,cellar:.28,darkroom:.30,abattoir:.32};
    this.zoneGain.gain.setTargetAtTime(vals[name]??.1,this.ctx.currentTime,1.8);this.setReverb(name);
    this.noiseGain.gain.setTargetAtTime(({road:.13,forest:.14,home:.2,church:.17,ruin:.26,cellar:.32,darkroom:.34,abattoir:.38})[name]??.18,this.ctx.currentTime,1.5);

    // Music follows the location and the story phase. The cellar gets its own
    // score only on the return after Il Primo's tea scene, before the final listen.
    let desiredTrack = null;
    if (!gameEnded && (name === 'road' || name === 'forest')) desiredTrack = collected.size >= 7 ? 'krautmeth' : 'mysterious';   // v30: darker outside once seven clues are found
    else if (!gameEnded && name === 'home') desiredTrack = 'creeps';
    else if (!gameEnded && name === 'darkroom') desiredTrack = 'lips';

    if (desiredTrack) this.playMusic(desiredTrack, {loop:true,fadeIn:2.2});
    else if (this.activeMusic) this.stopMusic(this.activeMusic.name,2.0);
  }
  powerSurge(){if(!this.ctx)return;const t=this.ctx.currentTime;const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type='sawtooth';o.frequency.setValueAtTime(38,t);o.frequency.exponentialRampToValueAtTime(430,t+.35);o.frequency.exponentialRampToValueAtTime(27,t+1.1);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.25,t+.04);g.gain.exponentialRampToValueAtTime(.0001,t+1.3);o.connect(g);g.connect(this.master);o.start(t);o.stop(t+1.35);}
  killSting(){if(!this.ctx)return;const t=this.ctx.currentTime;const o=this.ctx.createOscillator(),g=this.ctx.createGain(),f=this.ctx.createBiquadFilter();o.type='sawtooth';o.frequency.setValueAtTime(260,t);o.frequency.exponentialRampToValueAtTime(24,t+2.6);f.type='lowpass';f.frequency.value=500;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.38,t+.08);g.gain.exponentialRampToValueAtTime(.0001,t+3);o.connect(f);f.connect(g);g.connect(this.master);o.start(t);o.stop(t+3.1);}
  doorCreak(){if(!this.ctx||!this.ready||muted)return;this.mechanicalNoise(.16,1700,7,.12,(Math.random()-.5)*.25);setTimeout(()=>{if(!muted){this.mechanicalNoise(1.25,430,2.1,.18,.08);this.mechanicalTone(185,48,1.2,'sawtooth',.045,.08);}},75);setTimeout(()=>{if(!muted)this.mechanicalNoise(.14,2300,8,.075,-.08);},610);}
  voidBloom(){if(!this.ctx||!this.ready||muted)return;this.mechanicalNoise(5.8,180,.48,.19,0);this.mechanicalTone(38,14,6.2,'sine',.12,0);this.whisper(4.6,-.18);}
  mechanicalNoise(duration=.7, frequency=700, q=1.2, volume=.14, pan=0) {
    if(!this.ctx||!this.ready||muted)return;const t=this.ctx.currentTime;
    if(!this._noiseBuf){const L=Math.ceil(this.ctx.sampleRate*6);this._noiseBuf=this.ctx.createBuffer(1,L,this.ctx.sampleRate);const data=this._noiseBuf.getChannelData(0);let last=0;for(let i=0;i<L;i++){const white=Math.random()*2-1;last=(last+.07*white)/1.07;data[i]=last*4.2;}}   // v38: built once, not per sound
    const src=this.ctx.createBufferSource();src.buffer=this._noiseBuf;src.loop=duration>5.5;const _off=Math.random()*Math.max(0,5.9-duration);const filter=this.ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=q;
    const gain=this.ctx.createGain();gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(volume,t+Math.min(.035,duration*.28));gain.gain.setTargetAtTime(volume*.55,t+Math.min(.08,duration*.5),Math.max(.025,duration*.18));gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
    const stereo=this.ctx.createStereoPanner?this.ctx.createStereoPanner():this.ctx.createGain();if(stereo.pan)stereo.pan.value=pan;
    src.connect(filter);filter.connect(gain);gain.connect(stereo);stereo.connect(this.master);src.start(t,src.loop?0:_off);src.stop(t+duration+.04);
  }
  makeImpulse(seconds = 2, decay = 2.5) {
    const rate = this.ctx.sampleRate, len = Math.floor(rate * seconds), buf = this.ctx.createBuffer(2, len, rate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay) * (i < rate * .012 ? i / (rate * .012) : 1); }
    return buf;
  }
  setReverb(name) {
    if (!this.reverbSend) return;
    const amount = ({ church: .55, cellar: .32, darkroom: .36, abattoir: .3, home: .16, ruin: .22, road: .05, forest: .08 })[name] ?? .1;
    this.reverbSend.gain.setTargetAtTime(amount, this.ctx.currentTime, .4);
  }
  setMuffle(on, seconds = .6) {
    if (!this.muffle) return; const t = this.ctx.currentTime;
    this.muffle.frequency.cancelScheduledValues(t); this.muffle.frequency.setValueAtTime(this.muffle.frequency.value, t);
    this.muffle.frequency.exponentialRampToValueAtTime(on ? 320 : 20000, t + seconds);
  }
  // CC0 footstep recordings (Kenney "Impact Sounds"), decoded once and varied at playback.
  async loadSamples() {
    if (this.samplesRequested || !this.ctx) return; this.samplesRequested = true;
    const groups = { wood: ['footstep_wood', 5], concrete: ['footstep_concrete', 5], grass: ['footstep_grass', 5], snow: ['footstep_snow', 5], glass: ['impact_glass_light', 3] };
    await Promise.all(Object.entries(groups).map(async ([key, [prefix, n]]) => {
      const list = [];
      for (let i = 0; i < n; i++) {
        try { const r = await fetch(`./assets/sfx/${prefix}_00${i}.mp3`); if (!r.ok) continue; list.push(await this.ctx.decodeAudioData(await r.arrayBuffer())); } catch (_) {}
      }
      if (list.length) this.samples[key] = list;
    }));
  }
  playSample(key, { gain = .6, rate = 1, pan = 0, lowpass = 0, wet = true, when = 0 } = {}) {
    const list = this.samples[key]; if (!list?.length || !this.ctx) return false;
    const t = this.ctx.currentTime + when, src = this.ctx.createBufferSource(); src.buffer = list[Math.floor(Math.random() * list.length)]; src.playbackRate.value = rate;
    let node = src;
    if (lowpass) { const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lowpass; node.connect(f); node = f; }
    const g = this.ctx.createGain(); g.gain.value = gain; node.connect(g);
    const p = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : this.ctx.createGain(); if (p.pan) p.pan.value = pan; g.connect(p);
    p.connect(this._route || this.master); if (wet && this.reverbSend && !this.iso) p.connect(this.reverbSend);
    src.start(t); return true;
  }
  footstep(surface='grass', sprinting=false, side=0, vol=1, at=null) {
    if (!this.ctx || !this.ready || muted) return;
    // each step goes through its own little node (loudness and side for somebody else's steps), then to stepBus while isolated
    const step=this.ctx.createGain(); step.gain.value=vol; const sp=this.ctx.createStereoPanner?this.ctx.createStereoPanner():null; if(sp){sp.pan.value=at??0;step.connect(sp);sp.connect(this.iso&&this.stepBus?this.stepBus:this.master);}else step.connect(this.iso&&this.stepBus?this.stepBus:this.master);
    this._route=step; try { this._footstep(surface,sprinting,side,step); } finally { this._route=null; }
  }
  _footstep(surface, sprinting, side, step) {
    const t=this.ctx.currentTime, pan=side%2===0?-.16:.16, run=sprinting?1.25:1, r=()=>.9+Math.random()*.18;
    // Heel strike: a low body thump gives every surface weight, which the bare recordings lack.
    const thump=(f0,f1,vol,dur)=>{const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type='sine';o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol*run,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(step);if(this.reverbSend&&!this.iso)g.connect(this.reverbSend);o.start(t);o.stop(t+dur+.02);};
    let played=false;
    if(surface==='wood'){played=this.playSample('wood',{gain:1.15*run,rate:r()*.92,pan});thump(120,55,.16,.14);if(Math.random()<.13)this.mechanicalTone(310+Math.random()*120,190,.35,'sawtooth',.012,pan);}
    else if(surface==='debris'){played=this.playSample('wood',{gain:1.0*run,rate:r()*.85,pan});thump(110,50,.14,.14);if(Math.random()<.35)this.playSample('glass',{gain:.22,rate:1.3+Math.random()*.4,pan:-pan,when:.03});if(Math.random()<.3)this.mechanicalNoise(.12,2600,3,.05,pan);}
    else if(surface==='stone'){played=this.playSample('concrete',{gain:1.25*run,rate:r()*.88,pan});thump(150,70,.12,.1);}
    else if(surface==='concrete'){played=this.playSample('concrete',{gain:1.1*run,rate:r()*.8,pan,lowpass:3800});thump(130,60,.12,.12);}
    else if(surface==='gravel'){played=this.playSample('snow',{gain:1.05*run,rate:r()*.78,pan});this.playSample('concrete',{gain:.45,rate:r()*.7,pan,when:.012,wet:false});thump(95,45,.1,.12);}
    else if(surface==='leaves'){played=this.playSample('grass',{gain:1.1*run,rate:r()*.85,pan,wet:false});this.playSample('snow',{gain:.35,rate:r()*1.1,pan,lowpass:2600,wet:false});thump(80,40,.08,.12);}
    else {played=this.playSample('grass',{gain:1.15*run,rate:r()*.86,pan,wet:false});if(Math.random()<.5)this.playSample('snow',{gain:.25,rate:r()*.9,pan,lowpass:1800,wet:false});thump(85,42,.08,.12);}
    if(played)return;
    // Fallback (samples still loading): a shaped noise burst.
    const duration=.2, length=Math.ceil(this.ctx.sampleRate*duration), buffer=this.ctx.createBuffer(1,length,this.ctx.sampleRate), data=buffer.getChannelData(0);
    for(let i=0;i<length;i++)data[i]=(Math.random()*2-1)*Math.pow(1-i/length,2.6);
    const src=this.ctx.createBufferSource();src.buffer=buffer;const filter=this.ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=surface==='grass'?1400:900;
    const gain=this.ctx.createGain();gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.32*run,t+.01);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
    src.connect(filter);filter.connect(gain);gain.connect(step);src.start(t);src.stop(t+duration+.02);
  }
  // A church bell built from its real partials (hum, prime, minor-third tierce, quint, nominal...), slightly
  // out of tune with itself so each partial beats. "Ding" and "dong" sit a tritone apart, pitched to A=415.
  bell(strikes = 4, distance = 0) {
    if (!this.ctx || !this.ready || muted) return;
    const ratios = [[.5, 1, 9], [1, .62, 6.5], [1.183, .55, 5], [1.506, .32, 3.6], [2, .45, 3.2], [2.514, .2, 2.2], [3.011, .14, 1.6], [4.07, .08, 1]];
    const near = 1 - distance, out = this.ctx.createGain(); out.gain.value = (.75 * near + .18);
    let dest = out;
    if (distance > 0) { const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400 - distance * 1900; out.connect(lp); dest = lp; }
    dest.connect(this.master); if (this.reverbSend) { const send = this.ctx.createGain(); send.gain.value = 1.1; dest.connect(send); send.connect(this.reverbSend); }
    const base = [207.5, 146.8];
    for (let k = 0; k < strikes; k++) {
      const t = this.ctx.currentTime + .05 + k * 1.55, f = base[k % 2] * (1 - k * .002);
      // Strike: a bright metallic clank.
      this.mechanicalNoise(.09, 3200, 2.2, .22 * near + .05, k % 2 ? .12 : -.12);
      for (const [ratio, amp, decay] of ratios) for (const det of [-1, 1]) {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(f * ratio * (1 + det * .0016 * ratio), t);
        if (ratio === 1) o.frequency.exponentialRampToValueAtTime(f * (1 - .012), t + decay); // the prime sags: the bell sounds wrong
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(amp * .16, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + decay * (1.1 - distance * .4));
        o.connect(g); g.connect(out); o.start(t); o.stop(t + decay + .1);
      }
    }
    // A reversed swell that breathes in before the first strike.
    const len = Math.ceil(this.ctx.sampleRate * 1.3), b = this.ctx.createBuffer(1, len, this.ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(i / len, 3) * .5;
    const sw = this.ctx.createBufferSource(); sw.buffer = b; const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 415; bp.Q.value = 3; const sg = this.ctx.createGain(); sg.gain.value = .5 * near;
    sw.connect(bp); bp.connect(sg); sg.connect(dest); sw.start(this.ctx.currentTime);
  }
  mechanicalTone(start=180,end=65,duration=1.2,type='sine',volume=.075,pan=0){
    if(!this.ctx||!this.ready||muted)return;const t=this.ctx.currentTime,o=this.ctx.createOscillator(),f=this.ctx.createBiquadFilter(),g=this.ctx.createGain();
    o.type=type;o.frequency.setValueAtTime(start,t);o.frequency.exponentialRampToValueAtTime(Math.max(15,end),t+duration);f.type='lowpass';f.frequency.value=1500;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.06);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
    const panNode=this.ctx.createStereoPanner?this.ctx.createStereoPanner():this.ctx.createGain();if(panNode.pan)panNode.pan.value=pan;o.connect(f);f.connect(g);g.connect(panNode);panNode.connect(this.master);o.start(t);o.stop(t+duration+.03);
  }
  mechanicalEvent(kind=null){
    if(!this.ctx||muted)return;const zone=this.currentZone;const pan=(Math.random()-.5)*1.7;
    const pool=kind?[kind]:({road:['chain','pipe','metal','gear','hoist'],home:['hinge','drawer','glass','fridge','utensil','clock'],church:['rope','bench','organ','metal','bellows'],ruin:['telephone','cassette','hinge','pipe','latch'],cellar:['ratchet','valve','scrape','bearing','screwdriver'],abattoir:['hoist','chain','hook','meat-saw','drain','latch','hammer']})[zone]||['metal','scrape'];
    const event=pool[Math.floor(Math.random()*pool.length)];
    if(event==='bell'){this.bell(2,this.currentZone==='church'?0:.55);return;}
    if(event==='hinge'){this.mechanicalNoise(1.45,380,2.8,.18,pan);this.mechanicalTone(210,74,1.35,'sawtooth',.035,pan);}
    else if(event==='drawer'){this.mechanicalNoise(.72,950,1.8,.12,pan);setTimeout(()=>this.knock(),220);}
    else if(event==='glass'){this.mechanicalNoise(.42,1850,8,.095,pan);this.mechanicalTone(620,480,.8,'sine',.025,pan);}
    else if(event==='fridge'){this.mechanicalTone(52,44,3.2,'sine',.095,pan);this.mechanicalNoise(1.7,240,1.1,.07,pan);}
    else if(event==='chain'||event==='rope'){for(let i=0;i<5;i++)setTimeout(()=>{this.mechanicalNoise(.13+Math.random()*.12,1300+Math.random()*1300,5,.08,pan);},i*95);this.mechanicalTone(175,88,1.1,'triangle',.035,pan);}
    else if(event==='gear'||event==='ratchet'){for(let i=0;i<8;i++)setTimeout(()=>{this.mechanicalNoise(.07,750+Math.random()*800,6,.09,pan);this.mechanicalTone(95+Math.random()*80,38,.12,'square',.014,pan);},i*85);}
    else if(event==='pipe'||event==='valve'||event==='bearing'){this.mechanicalNoise(1.8,220,1.7,.16,pan);this.mechanicalTone(95+Math.random()*35,28,2.3,'sawtooth',.07,pan);}
    else if(event==='telephone'){this.mechanicalTone(420,390,.6,'sine',.05,pan);this.mechanicalTone(422,397,.6,'sine',.04,pan);this.mechanicalNoise(.18,2600,7,.075,pan);}
    else if(event==='cassette'){this.mechanicalNoise(2.1,1450,1.4,.095,pan);this.mechanicalTone(68,56,2.2,'sawtooth',.035,pan);}
    else if(event==='organ'){this.mechanicalNoise(.22,900,4,.07,pan);this.mechanicalTone(71,70,2.8,'triangle',.055,pan);}
    else if(event==='bench'){this.mechanicalNoise(.8,320,2.3,.12,pan);this.mechanicalTone(115,58,.75,'sawtooth',.04,pan);}
    else if(event==='utensil'){this.mechanicalNoise(.09,2600,9,.09,pan);setTimeout(()=>this.mechanicalNoise(.12,1750,8,.055,-pan),145);}
    else if(event==='screwdriver'){this.mechanicalNoise(.34,3100,10,.12,pan);this.mechanicalTone(240,95,.48,'square',.025,pan);setTimeout(()=>this.mechanicalNoise(.24,2500,8,.08,pan),260);}
    else if(event==='scrape'){this.mechanicalNoise(2.1,510,1.1,.15,pan);this.mechanicalTone(148,46,1.9,'sawtooth',.035,pan);}
    else if(event==='hoist'||event==='hook'){for(let i=0;i<4;i++)setTimeout(()=>this.mechanicalNoise(.16,1750+Math.random()*500,7,.075,pan),i*180);this.mechanicalTone(82,39,2.8,'sawtooth',.055,pan);}
    else if(event==='meat-saw'){this.mechanicalNoise(2.0,1250,2.1,.12,pan);this.mechanicalTone(120,98,1.7,'square',.025,pan);}
    else if(event==='drain'){this.mechanicalNoise(2.5,350,1.3,.12,pan);this.mechanicalTone(43,28,2.4,'sine',.06,pan);}
    else if(event==='hammer'){for(let i=0;i<3;i++)setTimeout(()=>this.knock(),i*240);}
    else if(event==='clock'){this.mechanicalNoise(.07,2400,10,.06,pan);setTimeout(()=>this.mechanicalNoise(.07,2300,10,.05,-pan),480);this.mechanicalTone(62,60,1.5,'sine',.018,pan);}
    else if(event==='latch'){this.mechanicalNoise(.35,1350,5,.14,pan);this.mechanicalTone(220,76,.6,'triangle',.03,pan);}
    else if(event==='bellows'){this.mechanicalNoise(1.8,420,1.4,.095,pan);this.mechanicalTone(61,55,1.6,'sine',.04,pan);}
    else {this.mechanicalNoise(.95,540+Math.random()*1200,2+Math.random()*4,.13,pan);this.mechanicalTone(135+Math.random()*150,42,.85,'triangle',.04,pan);}
  }
  scheduleMechanical(){if(!this.ready)return;const delay=4300+Math.random()*11700;setTimeout(()=>{if(this.ready&&!muted)this.mechanicalEvent();this.scheduleMechanical();},delay);}
  killingAudio(){
    if(!this.ctx||!this.ready||muted)return;
    const t=this.ctx.currentTime;
    this.mechanicalNoise(2.25,310,.72,.16,(Math.random()-.5)*.7);
    this.mechanicalTone(92,18,2.4,'sawtooth',.10,(Math.random()-.5)*.4);
    setTimeout(()=>{if(this.ready&&!muted)this.mechanicalNoise(.11,3200,9,.13,(Math.random()-.5)*1.2);},720);
    setTimeout(()=>{if(this.ready&&!muted)this.mechanicalNoise(.065,1450,12,.065,(Math.random()-.5)*1.2);},910);
  }
  whisper(duration = 1.6, pan = 0) {
    if (!this.ctx || !this.ready || muted) return;
    const t = this.ctx.currentTime, len = Math.ceil(this.ctx.sampleRate * duration);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate); const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2600 + Math.random() * 900; bp.Q.value = 2.2;
    const hp = this.ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1200;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(.0001, t);
    // Syllable-like breath pulses, kept strictly in time order.
    for (let k = 0; k * .22 + .2 < duration; k++) {
      const s0 = t + k * .22 + Math.random() * .02;
      g.gain.exponentialRampToValueAtTime(.085, s0 + .05);
      g.gain.exponentialRampToValueAtTime(.012, s0 + .16);
    }
    g.gain.exponentialRampToValueAtTime(.0001, t + duration);
    const pn = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : this.ctx.createGain(); if (pn.pan) pn.pan.value = pan;
    src.connect(bp); bp.connect(hp); hp.connect(g); g.connect(pn); pn.connect(this.master);
    src.start(t); src.stop(t + duration + .05);
  }
  toggle() {
    muted = !muted;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.effectsLevel(), this.ctx.currentTime, .08);
    Object.values(this.musicTracks).forEach(track => {
      if (muted) this.fadeMusicTrack(track,0,.12,false);
      else if (track.active) this.fadeMusicTrack(track,this.musicLevel(track),.28,false);
    });
    $('sound-button').innerHTML = muted ? 'MUTED <b>[M]</b>' : 'SOUND <b>[M]</b>';
  }
}
audio = new AmbientSound();
audio.playTitleMusic();
const unlockTitleMusic = () => { if (!gameStarted && audio.activeMusic?.name === 'mysterious' && audio.activeMusic.element.paused) audio.playTitleMusic(); };
window.addEventListener('pointerdown', unlockTitleMusic, { passive: true });
window.addEventListener('keydown', unlockTitleMusic);

// -----------------------------------------------------------------------------
// Dialogue, journal, clues and interaction state
// -----------------------------------------------------------------------------
function showToast(text) {
  const el = $('toast'); el.textContent = text; el.classList.add('visible'); clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('visible'), Math.max(3200, 1400 + String(text).length * 55));
}
// Every subtitle stays up long enough to read (about 20 characters a second, never under 3 s).
// A line that arrives while the previous one is still being read waits its turn; scenes hold
// their final frame until the queue is empty.
const LINES = { queue: [], until: 0, timer: null };
// v23: conversations are paced to be read. One line at a time, slower, and nothing new is said
// while a modal conversation or a choice is open: the room waits for Tobia's answer.
let LINE_SPEED = 1;
function readMs(text) { return LINE_SPEED * Math.max(3400, 1800 + String(text).replace(/^[^:]+:\s*/, '').length * 52); }
function convoHeld() { return dialogueOpen || !!society?.S?.ui || !!bench; }
// v33: three kinds of line. 3 = what Tobia just did (anything said within half a second of pressing E):
// it goes first and cuts short any chatter on screen. 2 = the story and the game (scenes, requests,
// warnings). 1 = background (gossip, rumours, someone muttering as you pass): it waits behind everything,
// at most two at a time, is dropped if it has waited 20 s, and the same thing is never said twice within
// a few minutes, by anyone. Nothing the player needs is ever held up by talk in the next room.
let LAST_E = -1e9; const RECENT_LINES = new Map();
const lineKey = (t) => String(t || '').toLowerCase().replace(/^[^:]{1,30}:\s*/, '').replace(/\([^)]*\)/g, '').replace(/[^a-zà-ù ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80);
// v37 — who gets to speak. 4: scripted scenes (never cut, never talked over); 3: whatever Tobia started
// with E (an interaction "session": a new E ends the old one at once, queued lines and all); 2: the
// game's own events; 1: background talk, which waits for silence, is rationed, and is dropped
// whenever something more important is happening.
const ES = { id: 0, open: false, target: null, at: -1e9 };
let AMBIENT_AT = -1e9;
function scriptedNow() { return !!storyScene && storyScene.type !== 'hold'; }
function cutCurrentLine() { if (LINES.curPrio >= 4 && performance.now() < LINES.until) return; LINES.until = 0; clearTimeout(LINES.timer); LINES.timer = null; LINES.curPrio = 0; LINES.curSess = 0; if (!dialogueOpen && !scriptedNow()) $('subtitle-wrap').classList.remove('visible'); }
function beginInteraction(item) {
  const now = performance.now();
  // the same thing again, while it is still talking: move it on a line, do not start it over
  if (ES.open && ES.target === item && item?.type === 'npc' && now - ES.at < 60000) {
    if (LINES.curSess === ES.id && now < LINES.until) { cutCurrentLine(); pumpLines(); return 'advance'; }
    if (LINES.queue.some(q => q.sess === ES.id) || society?.S?.ui) return 'busy';
  }
  const old = ES.id, hadOld = ES.open;
  LINES.queue = LINES.queue.filter(q => q.prio >= 4 || (q.prio === 2 && !q.sess) || (hadOld ? false : q.prio > 1));
  if (hadOld) LINES.queue = LINES.queue.filter(q => q.sess !== old);
  if ((LINES.curSess === old && hadOld) || LINES.curPrio === 1) cutCurrentLine();
  if (hadOld) society?.cancelInteraction?.(item);
  ES.id++; ES.open = true; ES.target = item; ES.at = now;
  if (!LINES.timer && LINES.queue.length && now >= LINES.until) LINES.timer = setTimeout(pumpLines, 60);
  return 'new';
}
function updateSession() {
  if (!ES.open) return;
  if (!LINES.queue.some(q => q.sess === ES.id) && performance.now() > LINES.until && !society?.S?.ui && !dialogueOpen && !society?.inTalk?.()) ES.open = false;
}
function presentLine(render, text, action = null, prio = null) {
  const now = performance.now();
  if (prio == null) prio = !action && now - LAST_E < 600 ? 3 : 2;
  if (scriptedNow() && prio !== 1) prio = 4;
  let sess = 0; if (prio < 4 && prio > 1 && ES.open) { sess = ES.id; prio = Math.max(prio, 3); }
  if (prio === 1) {   // background talk: only into silence, rarely, and never over anything Tobia started
    if (ES.open || scriptedNow() || dialogueOpen || society?.S?.ui || (now < LINES.until && LINES.curPrio > 1) || LINES.queue.some(q => q.prio > 1) || now - AMBIENT_AT < 40000) return;
    AMBIENT_AT = now;
  }
  const key = action ? null : lineKey(text);
  if (key && prio < 3) {
    const last = RECENT_LINES.get(key); if (last && now - last < (prio === 1 ? 300000 : 45000)) return;
    if (LINES.queue.some(q => q.key === key)) return;
  }
  if (prio === 1 && LINES.queue.filter(q => q.prio === 1).length >= 2) return;
  if (key) RECENT_LINES.set(key, now);
  if (prio === 3) { LINES.queue = LINES.queue.filter(q => q.prio !== 1); if (LINES.curPrio === 1 && !convoHeld()) LINES.until = 0; }
  const item = { render, text, at: now, action, prio, key, sess, zone: currentZone };
  // a scripted line does not wait behind anything lower: it takes the screen, and what it interrupted goes back in line after it
  if (prio === 4 && !action && now < LINES.until && LINES.curPrio < 4 && !convoHeld()) {
    // ...but only once, and only if it was barely read: otherwise every scripted line in a row would
    // bring it back after itself (Il Primo's "Come in." returning after each name at the table).
    const cur = LINES.curItem; if (cur && !cur.action && !cur.requeued && cur.zone === currentZone && now - (LINES.curAt || 0) < readMs(cur.text) * .5) { cur.requeued = true; LINES.queue.unshift(cur); }
    clearTimeout(LINES.timer); LINES.timer = null; LINES.until = 0;
  }
  if (now < LINES.until || convoHeld() || (LINES.queue.length && !(prio === 4 && !LINES.queue.some(q => q.prio >= 4)))) {
    let i = LINES.queue.findIndex(q => q.prio < prio); if (i < 0) i = LINES.queue.length; LINES.queue.splice(i, 0, item);
    if (!LINES.timer || now >= LINES.until) { clearTimeout(LINES.timer); LINES.timer = setTimeout(pumpLines, Math.max(prio === 3 ? 60 : 250, LINES.until - now)); }
    return;
  }
  if (action) { action(); LINES.until = now + 450; LINES.curPrio = 2; LINES.curSess = sess; clearTimeout(LINES.timer); LINES.timer = setTimeout(pumpLines, 450); return; }
  render(); LINES.until = now + readMs(text); LINES.curPrio = prio; LINES.curSess = sess; LINES.curItem = item; LINES.curAt = now;
  clearTimeout(LINES.timer); LINES.timer = setTimeout(pumpLines, readMs(text));
}
function pumpLines() {
  LINES.timer = null;
  if (convoHeld()) { LINES.timer = setTimeout(pumpLines, 300); return; }
  LINES.until = 0;
  const tnow = performance.now(); LINES.queue = LINES.queue.filter(q => q.action || (!deadSpeaker(q.text, q.prio) && tnow - q.at < (q.prio === 1 ? 20000 : 90000) && (q.prio >= 4 || !q.zone || q.zone === currentZone)));   // a remark made on the porch is not said again at the table
  const next = LINES.queue.shift();
  if (next) { LINES.curPrio = next.prio || 2; LINES.curSess = next.sess || 0; LINES.curItem = next; LINES.curAt = performance.now(); if (next.action) { next.action(); LINES.until = performance.now() + 450; LINES.timer = setTimeout(pumpLines, 450); } else { next.render(); LINES.until = performance.now() + readMs(next.text); LINES.timer = setTimeout(pumpLines, readMs(next.text)); } }
  else if (!dialogueOpen && (!storyScene || storyScene.type === 'hold')) $('subtitle-wrap').classList.remove('visible');
}
function queueAction(fn) { presentLine(null, '', fn); }
function clearLines() { LINES.queue.length = 0; LINES.until = 0; clearTimeout(LINES.timer); }
function linesPending() { return LINES.queue.length > 0 || performance.now() < LINES.until - 400 || convoHeld(); }
function addLoreProp(z,id,title,description,flag,object,point,prompt){
  const entry={id,type:'story',object,point:point.clone?point:object.position.clone(),radius:2.8,prompt,title,run:()=>{
    if(storyFlags.has(flag)){showToast('THE OBJECT HAS ALREADY BEEN RECORDED.');return;}
    storyFlags.add(flag);journal.push({id,title,description,kind:'recovered document',zone:z.name});updateJournalCount();
    $('speaker').textContent=title.toUpperCase();$('subtitle').textContent=description;$('subtitle-wrap').classList.add('visible');
    clearTimeout(narrationTimer);narrationTimer=setTimeout(()=>{if(!dialogueOpen)$('subtitle-wrap').classList.remove('visible');},7600);
    flashFragment(flag.replace('dark-',''),140);audio?.mechanicalEvent('scrape');glitchPulse=Math.max(glitchPulse,.8);
    {const n=darkroomFindCount();showToast(title.toUpperCase()+' // RECORD '+n+' OF '+DARK_RECORDS.length+(n<DARK_RECORDS.length?' — '+(DARK_RECORDS.length-n)+' STILL IN THIS ROOM':''));}
    updateProgress();completeDarkroomIfReady();
  }};
  z.interactables.push(entry);return entry;
}
const DARK_RECORDS=['dark-heater','dark-earplugs','dark-book','dark-reel','dark-report','dark-script'];
function darkroomFindCount(){return DARK_RECORDS.filter(f=>storyFlags.has(f)).length;}
function completeDarkroomIfReady(){
  if(darkroomFindCount()<DARK_RECORDS.length||storyFlags.has('darkroom-cleared'))return;
  storyFlags.add('darkroom-cleared');darkroomHunt.active=false;
  if(storyRef.darkroomHunter)storyRef.darkroomHunter.object.visible=false;
  flashFragment('room-tone',220);audio?.mechanicalTone(67,34,3.2,'sine',.07,0);
  showToast('ALL '+DARK_RECORDS.length+' RECORDS FOUND. THE ROOM IS FINISHED: THE DOOR IS OPEN.');
  startMonologue([
    'Tobia: The reels moved without tape. The meters did not rise. The room was the recording.',
    'Voice: No one can prove that the room was empty. The dead are not here to correct us.',
    'Tobia: I had been listening for an album. I had only been listening to the place that waited for it.'
  ],17);
  updateProgress();   // v68: the chain comes off the slaughterhouse door now, not at the next clue
}
function updateProgress() {
  const n = collected.size, dark = currentZone === 'darkroom', k = darkroomFindCount();
  $('evidence-count').textContent = dark ? `${k} / ${DARK_RECORDS.length} RECORDS IN THIS ROOM` : `${n} / ${clueCount} CLUES`;
  $('inventory-count').textContent = String(n);
  $('progress-fill').style.width = `${(dark ? k / DARK_RECORDS.length : n / clueCount) * 100}%`;
  updateMissions();   // v51: the objective comes from one place
  if (abattoirEntrance) {
    // v60: the slaughterhouse is the last place: it opens once his archive under the house has been searched
    const unlocked = storyFlags.has('darkroom-cleared');
    abattoirEntrance.locked = !unlocked;
    abattoirEntrance.prompt = unlocked
      ? '[ E ] ENTER — THE HOUSE OF BEASTS'
      : '[ E ] LOCKED — A NEW CHAIN ON THE DOOR';
    if (abattoirEntrance.slab) abattoirEntrance.slab.material = unlocked ? M.wood : M.rust;
  }
  // v60: the hatch opens on the seven things found before the ledger
  const shut = n < clueCount - 1;
  if (zones.home?.hatchCover) zones.home.hatchCover.visible = shut;
  if (cellarDoor) {
    cellarDoor.locked = shut;
    cellarDoor.prompt = shut ? `[ E ] LOCKED — ${clueCount - 1 - n} THINGS STILL TO FIND` : '[ E ] DESCEND — THE CELLAR';
    if (cellarDoor.slab) cellarDoor.slab.material = shut ? M.rust : M.wood;
  }
  $('journal-total').textContent = `${journal.length} ITEMS CATALOGUED`;
}
function updateJournalCount(){ $('journal-total').textContent = `${journal.length} ITEMS CATALOGUED`; $('inventory-count').textContent=String(journal.length); }
// v30: paper clues are read, not just recorded. Picking one up lays it in front of Tobia, full screen,
// the way paper is held up to a lamp: the newspaper, the seating list, the back of the photograph, the
// register, the ledger. What is written on them is not said anywhere else in the house.
let docOpen = null;
const DOCS = {
  clipping: { cls: 'news', html: `<div class="dk-mast">LA VOCE DELLA BASSA</div><div class="dk-date">MERCOLEDÌ 19 GENNAIO 1977 · CRONACA · PAG. 7</div>
    <h2>TREDICI NELLA CHIESA DI SAN ROCCO</h2><h3>Il registratore girava ancora. «La stanza era piena», dice il brigadiere</h3>
    <div class="dk-cols"><p>VIADANA — The brigadiere who was first through the door says the tape recorder on the altar step was running with no reel on the spindle, and that he waited a full minute before going in, because the room <i>sounded full</i>.</p>
    <p>The doctor called from the town could not explain why twelve of the thirteen had wax pressed into both ears, nor why the thirteenth, who had none, was the only one found smiling.</p>
    <p>The parish priest was not among them. Asked where he had been that night, he said he had been <i>counting</i>, and would not say what.</p>
    <p>Relatives are asked to collect the chairs from the sacristy. The chairs have been numbered. There are fourteen.</p></div>
    <div class="dk-small"><b>AVVISI.</b> SMARRITO cane bianco che non abbaia. Non risponde a nessun nome. Mancia. — CERCASI quattordicesimo. Vitto e alloggio. Presentarsi con la nebbia.</div>
    <div class="dk-small dk-meteo"><b>METEO.</b> Nebbia: persistente. Domani: persistente. Dopodomani: —</div>
    <div class="dk-hand" style="position:static;text-align:right;margin-top:.6em;transform:rotate(-4deg)">this time they spelled my name right</div>` },
  list: { cls: 'squared', html: `<div class="dk-hand dk-big" style="position:static;text-align:center">Tavola — domenica</div>
    <ol class="dk-handlist">
    <li>Primo — at the head. Back to the fridge, so the light does not touch him.</li><li>Ines — nearest the stove. To stand up first.</li><li>Ottavio — both hands on the wood. Always.</li>
    <li>Anna — and the full bowl beside her. Do not move it. Do not look in it.</li><li>Dario — facing the record.</li><li>Sergio — by the door (he will want to smoke).</li>
    <li>Marta — under the beam.</li><li>Pino — keys out of his reach.</li><li>Gabri — in the light.</li><li>Walter — the corner, he likes to see all of us.</li>
    <li>Livia — opposite Marta. They must not touch feet.</li><li>Franco — knife side.</li><li>Aurelio — <i>(still)</i></li>
    <li class="dk-scored">T O B I A — the end chair. No spoon. He will not need one.</li></ol>
    <div class="dk-type" style="margin-top:1.2em;opacity:.6">(The fourteenth line has been rubbed out so hard the paper is scored. Tilted to the lamp, the letters come back.)</div>` },
  photo: { cls: 'photo', html: `<div class="dk-photo"><canvas id="dk-photo-front" width="420" height="300"></canvas><div class="dk-photo-back">
    <div class="dk-hand dk-big" style="position:static">Natale '76 — tutti</div>
    <div class="dk-hand" style="position:static;margin-top:.6em">1 2 3 4 5 6 7 8 9 10 11 12 13</div>
    <div class="dk-hand" style="position:static;color:#3a5a8a;margin-top:.2em">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; 14</div>
    <div class="dk-hand" style="position:static;margin-top:.8em">count again. who is holding the camera</div>
    <div class="dk-hand" style="position:static;margin-top:.4em;transform:rotate(-3deg)">the one with no face is not burned. it was like that</div></div></div>` },
  mass: { cls: 'book', html: `<div class="dk-rubric">LIBER STATIONUM · S. ROCCO · MCMLXXVI</div>
    <p><b>I.</b> Introitus. All the lights are put out but one, and that one is not looked at.</p>
    <p><b>II.</b> Caro. The meat is blessed and not eaten.</p><p><b>III.</b> Silentium. Nobody swallows.</p>
    <p class="dk-red">The faithful keep their mouths a little open from the third station, that it may enter by the right way and not by the nose.</p>
    <p><b>IV.–X.</b> <i>(the same, more slowly)</i></p>
    <p><b>XI.</b> Campana. The bell is not rung. It is held, and the one who holds it does not let go.</p>
    <p><b>XIV.</b> —</p>
    <p class="dk-red">The full are not buried. Whoever asks for a funeral has not understood.</p>
    <div class="dk-hand" style="position:static;margin:.8em 0 0 38%;transform:rotate(3deg)">XII and XIII were sung, not written. Do not write them down. Do not hum them.</div>` },
  'butcher-ledger': { cls: 'ledger', get html() { return ledgerHtml(); }, html1977: `<div class="dk-type dk-head">MACELLO COMUNALE — REGISTRO DI CARICO E SCARICO — 1977</div>
    <table class="dk-table"><tr><th>data</th><th>capo</th><th>peso vivo</th><th>resa</th><th>ora</th></tr>
    ${['Aurelio F.', 'Bruna C.', 'Ezio M.', 'Wanda B.', 'Ivo R.', 'Gemma T.', 'Nello P.', 'Iole S.', 'Arturo G.', 'Elsa V.', 'Remigio D.', 'Fosca L.', 'Ugo Z.'].map((n, i) => `<tr class="dk-struck"><td>19.1</td><td class="dk-handcell">${n}</td><td>${71 - i * 3} kg</td><td>nulla</td><td>03:17</td></tr>`).join('')}
    <tr><td></td><td class="dk-handcell" style="color:#24324a">—</td><td class="dk-handcell" style="color:#24324a">da pesare</td><td></td><td class="dk-handcell" style="color:#24324a">03:17</td></tr></table>
    <div class="dk-hand" style="position:static;margin-top:1em">the scale reads one person heavier when the door is closed. nobody is standing on it.</div>` }
};
// v60 — the ledger is not the abattoir's any more. It is Il Primo's, and it is tonight: every person at the table
// after his chair was empty, what they did and how many seconds it took them, in his hand. The 1977 page is pasted
// in at the front. The last line is Tobia's, with a time that has not come yet.
function ledgerHtml() {
  const R = society?.R || {}, dead = society?.ext?.dead?.() || new Set(), nm = (k) => society?.ext?.nm?.(k) || k;
  const DID = { ines: 'set his place again', anna: 'filled his bowl', livia: 'hummed, 4 notes', ottavio: 'hand on the table, waiting', dario: 'did not look for me', walter: 'stood, sat, stood', franco: 'went to the board, came back', marta: 'drew the chair', sergio: 'looked at the door', pino: 'went out to the van', gabri: 'by the fridge, did not move' };
  let seed = 7; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const rows = Object.keys(DID).map(k => { const gone = dead.has?.(k); const sec = gone ? '—' : (k === 'dario' ? '0' : String(Math.round(6 + rnd() * 60))) + ' s';
    return `<tr class="${gone ? 'dk-struck' : ''}"><td class="dk-handcell">${nm(k)}</td><td class="dk-handcell">${gone ? 'emptied' : DID[k]}</td><td class="dk-handcell">${sec}</td></tr>`; }).join('');
  const said = storyFlags.has('doubt-left') ? 'said I left. heard a gate.' : storyFlags.has('doubt-named') ? 'gave them a name. the first in his mouth.' : 'said he did not know. he does not.';
  return `<div class="dk-type dk-head">23 · XII · 2006 — LA TAVOLA, SENZA DI ME</div>
    <table class="dk-table"><tr><th>chi</th><th>che cosa</th><th>secondi</th></tr>${rows}
    <tr><td class="dk-handcell" style="color:#24324a">Tobia</td><td class="dk-handcell" style="color:#24324a">${said}</td><td class="dk-handcell" style="color:#24324a">03:17</td></tr></table>
    <div class="dk-hand" style="position:static;margin-top:1em">Pasted inside the cover: thirteen names from 1977, struck through, each at 03:17. Under them, in the same hand: I was by the door. I had the wax in. I counted.</div>`;
}
// v39 — notes passed by hand. Each of them writes in their own hand (the same person always looks the
// same on paper, so a note can be compared with an earlier one); the paper unfolds when it opens.
const HANDS = {
  ines: { font: '"Reenie Beanie",cursive', size: 34, color: '#2a3550', rot: -2.5 }, anna: { font: '"IM Fell English",serif', size: 26, color: '#3b2a1c', rot: 1, italic: true },
  livia: { font: '"IBM Plex Mono",monospace', size: 17, color: '#222', rot: -.5, caps: true }, sergio: { font: '"Reenie Beanie",cursive', size: 30, color: '#1d1d1d', rot: 4 },
  tape: { font: '"IBM Plex Mono",monospace', size: 21, color: '#24211c', rot: -1.5, caps: true },
  pino: { font: '"Reenie Beanie",cursive', size: 38, color: '#4a3020', rot: -5 }, gabri: { font: '"Reenie Beanie",cursive', size: 28, color: '#3a3a8a', rot: 6 },
  marta: { font: '"IM Fell English",serif', size: 22, color: '#2b2b2b', rot: -1, caps: true }, walter: { font: '"IBM Plex Mono",monospace', size: 16, color: '#1a1a1a', rot: 0 },
  franco: { font: '"Pirata One",serif', size: 30, color: '#3a1810', rot: 2 }, dario: { font: '"IM Fell English",serif', size: 28, color: '#5a1410', rot: -3, italic: true },
  ottavio: { font: '"IM Fell English",serif', size: 24, color: '#333', rot: 1 }, unknown: { font: '"IBM Plex Mono",monospace', size: 18, color: '#3a1810', rot: 3, caps: true },
  aurelio: { font: '"IM Fell English",serif', size: 25, color: '#41454f', rot: -1.5, italic: true }   // v55: a priest's fountain pen, the ink gone grey-blue in the wet
};
function passNote(id, { hand = 'unknown', lines = [], sign = '', worn = false } = {}) {
  const H = HANDS[hand] || HANDS.unknown, esc = (t) => String(t).replace(/[<&]/g, c => c === '<' ? '&lt;' : '&amp;');
  const body = lines.map(l => `<div class="nt-l">${esc(H.caps ? l.toUpperCase() : l)}</div>`).join('') + (sign ? `<div class="nt-s">${esc(sign)}</div>` : '');
  DOCS[id] = { cls: worn ? 'note worn' : 'note', html: `<div class="nt-folds"></div>${worn ? '<div class="nt-wet"></div>' : ''}<div class="nt-ink" style="font-family:${H.font.replace(/"/g, "'")};font-size:${H.size}px;color:${H.color};transform:rotate(${H.rot}deg);font-style:${H.italic ? 'italic' : 'normal'}">${body}</div>` };
  return id;
}
function openDocument(id) {
  const D = DOCS[id]; if (!D) return false;
  let el = $('doc-reader'); if (!el) {
    el = document.createElement('div'); el.id = 'doc-reader'; document.body.appendChild(el);
    const st = document.createElement('style'); st.textContent = `
#doc-reader{position:fixed;inset:0;z-index:60;background:rgba(6,5,4,.88);display:none;align-items:center;justify-content:center;padding:3vh 3vw;cursor:pointer}
#doc-reader.on{display:flex;animation:dkIn .5s ease-out}
@keyframes dkIn{from{opacity:0;transform:scale(.97)}to{opacity:1;transform:none}}
#doc-reader .dk-paper{position:relative;max-width:720px;width:100%;max-height:90vh;overflow:auto;padding:5% 7%;color:#1d1812;font:17px/1.5 "IM Fell English",serif;box-shadow:0 20px 60px #000;transform:rotate(-.6deg);
 background:radial-gradient(ellipse at 20% 15%,rgba(120,80,30,.18),transparent 40%),radial-gradient(ellipse at 85% 80%,rgba(90,60,20,.22),transparent 45%),radial-gradient(circle at 70% 30%,rgba(110,70,30,.12) 0 6%,transparent 7%),linear-gradient(#e7dcc3,#d8c9a6)}
#doc-reader .dk-paper::after{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,.025) 0 1px,transparent 1px 3px);mix-blend-mode:multiply}
#doc-reader .news{font:15px/1.45 Georgia,"IM Fell English",serif;background:linear-gradient(#ddd5c2,#cfc4a9)}
#doc-reader .dk-mast{font:44px/1 "Pirata One",serif;text-align:center;border-bottom:3px double #2a241c;padding-bottom:.15em}
#doc-reader .dk-date{font:11px "IBM Plex Mono",monospace;text-align:center;letter-spacing:.15em;margin:.4em 0 1em;opacity:.7}
#doc-reader h2{font:700 26px/1.1 Georgia,serif;margin:.2em 0;text-transform:uppercase;letter-spacing:.02em}
#doc-reader h3{font:italic 16px Georgia,serif;margin:0 0 .8em;opacity:.85}
#doc-reader .dk-cols{columns:2;column-gap:1.6em;text-align:justify}
#doc-reader .dk-cols p{margin:0 0 .7em}
#doc-reader .dk-small{font:12px/1.4 "IBM Plex Mono",monospace;border-top:1px solid #2a241c;margin-top:1em;padding-top:.5em;opacity:.85}
#doc-reader .dk-hand{position:absolute;font:24px/1.15 "Reenie Beanie",cursive;color:#2a3550;opacity:.9}
#doc-reader .dk-big{font-size:34px}
#doc-reader .squared{background-color:#eee8d6;background-image:linear-gradient(rgba(70,110,160,.22) 1px,transparent 1px),linear-gradient(90deg,rgba(70,110,160,.22) 1px,transparent 1px);background-size:22px 22px}
#doc-reader .dk-handlist{font:24px/1.25 "Reenie Beanie",cursive;color:#3b3a40;padding-left:1.4em}
#doc-reader .dk-scored{color:rgba(60,60,64,.18);text-decoration:line-through;text-decoration-thickness:6px;text-decoration-color:rgba(40,40,44,.35);letter-spacing:.05em}
#doc-reader .dk-type{font:14px/1.5 "IBM Plex Mono",monospace}
#doc-reader .dk-head{text-align:center;border-bottom:1px solid #222;padding-bottom:.4em;margin-bottom:.6em}
#doc-reader .ledger{background:linear-gradient(#e6dcc0,#d7c79f)}
#doc-reader .dk-table{width:100%;border-collapse:collapse;font:13px "IBM Plex Mono",monospace}
#doc-reader .dk-table th{border-bottom:2px solid #2a241c;text-align:left;font-weight:500}
#doc-reader .dk-table td{border-bottom:1px solid rgba(40,30,20,.25);padding:.2em .3em}
#doc-reader .dk-handcell{font:21px "Reenie Beanie",cursive}
#doc-reader .dk-struck td{text-decoration:line-through;text-decoration-color:rgba(120,20,10,.6)}
#doc-reader .book{font:18px/1.55 "IM Fell English",serif;background:linear-gradient(90deg,#d8cba8,#e8dfc6 12%,#e8dfc6 88%,#d1c29c)}
#doc-reader .book p{margin:.35em 0}
#doc-reader .dk-rubric{font:30px "Pirata One",serif;color:#8a1c12;text-align:center;margin-bottom:.4em}
#doc-reader .dk-red{color:#8a1c12;font-style:italic}
#doc-reader .photo{background:#16120d;color:#ddd}
#doc-reader .dk-photo{display:flex;gap:4%;flex-wrap:wrap;align-items:center;justify-content:center}
#doc-reader .dk-photo canvas{width:46%;min-width:260px;box-shadow:0 6px 20px #000}
#doc-reader .dk-photo-back{width:46%;min-width:260px;padding:5% 4%;background:linear-gradient(#e9e2cf,#d9ceb2);color:#2a3550;position:relative;box-shadow:0 6px 20px #000}
#doc-reader .note{max-width:380px;min-height:220px;padding:9% 10%;background:linear-gradient(170deg,#ece3cc,#dccfae 60%,#cdbd98);clip-path:polygon(0 2%,8% 0,30% 3%,55% 0,80% 2%,100% 0,98% 30%,100% 62%,97% 100%,70% 97%,40% 100%,12% 97%,0 100%,2% 60%);transform-origin:50% 0;animation:ntUnfold 1.1s cubic-bezier(.2,.7,.2,1)}
#doc-reader .note .nt-folds{position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,transparent 32%,rgba(0,0,0,.12) 33%,rgba(255,255,255,.25) 34%,transparent 36%,transparent 65%,rgba(0,0,0,.12) 66%,rgba(255,255,255,.22) 67%,transparent 69%),linear-gradient(90deg,transparent 49%,rgba(0,0,0,.08) 50%,transparent 51%)}
#doc-reader .note.worn{background:radial-gradient(ellipse at 78% 88%,rgba(90,70,40,.32),transparent 38%),radial-gradient(ellipse at 12% 18%,rgba(70,60,40,.22),transparent 30%),linear-gradient(175deg,#ddd3b8,#c9b88f 55%,#b8a57c);clip-path:polygon(0 4%,6% 0,22% 2%,31% 0,48% 3%,63% 0,86% 3%,100% 1%,97% 22%,100% 41%,96% 63%,99% 84%,94% 100%,77% 96%,58% 100%,36% 97%,19% 100%,3% 96%,1% 74%,4% 52%,0 30%)}
#doc-reader .note .nt-wet{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse 60% 22% at 40% 100%,rgba(60,50,30,.35),transparent 70%),radial-gradient(ellipse 30% 18% at 85% 30%,rgba(80,60,30,.18),transparent 70%),repeating-linear-gradient(95deg,transparent 0 9px,rgba(0,0,0,.025) 9px 10px)}
#doc-reader .note.worn .nt-ink{filter:blur(.35px);opacity:.82}
#doc-reader .note .nt-l{line-height:1.15;margin:.15em 0}#doc-reader .note .nt-s{margin-top:.7em;text-align:right;opacity:.85}
@keyframes ntUnfold{0%{transform:perspective(900px) rotateX(-88deg) scale(.6);opacity:0}45%{transform:perspective(900px) rotateX(-30deg) scale(.85);opacity:1}100%{transform:perspective(900px) rotateX(0) rotate(-.6deg) scale(1)}}
#doc-reader .dk-hint{position:fixed;left:50%;bottom:3vh;transform:translateX(-50%);font:500 11px "IBM Plex Mono",monospace;letter-spacing:.3em;color:rgba(230,220,200,.55)}`;
    document.head.appendChild(st);
    el.addEventListener('click', () => closeDocument());
  }
  el.innerHTML = `<div class="dk-paper ${D.cls}">${D.html}</div><div class="dk-hint">[ E ] PUT IT DOWN</div>`;
  el.classList.add('on'); docOpen = id; keys.clear(); controls.unlock?.();
  paperSound(true);
  if (id === 'photo') drawBurnedPhoto($('dk-photo-front'));
  return true;
}
// v33: the sound of paper being handled: a soft swish as the sheet comes up, then small dry crackles
// as the fingers settle on it (band-limited noise, 2-7 kHz, very short, irregular)
function paperSound(open = true) {
  if (!audio?.ctx) return;
  audio.mechanicalNoise(open ? .42 : .3, 1700, .45, open ? .07 : .05, (Math.random() - .5) * .3);
  const n = open ? 11 : 6;
  for (let i = 0; i < n; i++) setTimeout(() => audio?.mechanicalNoise(.025 + Math.random() * .07, 2400 + Math.random() * 4600, 1.2 + Math.random() * 2.5, .05 + Math.random() * .06, (Math.random() - .5) * .5), (open ? 60 : 20) + Math.random() * (open ? 650 : 320));
}
function closeDocument() { const el = $('doc-reader'); if (!el || !docOpen) return; el.classList.remove('on'); docOpen = null; paperSound(false); requestMouseLock?.(); }
// the front of the burned photograph: a choir in rows in a dim church, the edges eaten brown to black,
// one face in the back row simply not there
function drawBurnedPhoto(c) {
  if (!c) return; const g = c.getContext('2d'), w = c.width, h = c.height;
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#6d5a40'); bg.addColorStop(1, '#3d3122'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(30,22,14,.6)'; g.fillRect(w * .42, 0, w * .16, h * .55); g.beginPath(); g.arc(w * .5, h * .2, w * .08, Math.PI, 0); g.fill();
  let n = 0; for (const [row, y, cnt] of [[0, .42, 5], [1, .58, 4], [2, .74, 4]]) for (let i = 0; i < cnt; i++) { const x = w * (.18 + i * (.64 / (cnt - 1))) + (row % 2) * 12; n++; g.fillStyle = '#1e1710'; g.beginPath(); g.ellipse(x, h * y + 26, 22, 30, 0, 0, Math.PI * 2); g.fill(); if (n === 3) { g.fillStyle = '#6d5a40'; g.beginPath(); g.ellipse(x, h * y - 6, 13, 16, 0, 0, Math.PI * 2); g.fill(); } else { g.fillStyle = '#c9b38c'; g.beginPath(); g.ellipse(x, h * y - 6, 12, 15, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#2a2016'; g.fillRect(x - 5, h * y - 9, 3, 2); g.fillRect(x + 2, h * y - 9, 3, 2); } }
  g.fillStyle = 'rgba(200,140,60,.5)'; g.fillRect(w * .86, h * .62, 14, 22);   // the heater, almost out of frame
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .12})`; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); }
  const burn = g.createRadialGradient(w * .45, h * .5, h * .25, w * .5, h * .5, w * .62); burn.addColorStop(0, 'rgba(0,0,0,0)'); burn.addColorStop(.7, 'rgba(70,30,5,.55)'); burn.addColorStop(.88, 'rgba(15,8,3,.95)'); burn.addColorStop(1, '#000'); g.fillStyle = burn; g.fillRect(0, 0, w, h);
}
function collectClue(item) {
  if (collected.has(item.id)) return;
  if (item.requiresFlag && !storyFlags.has(item.requiresFlag)) { showToast(item.blockedHint || 'Speak with the relevant person first.'); return; }
  collected.add(item.id);
  if (item.id === 'voicemail') discman?.found();
  journal.push({ id: item.id, title: item.title, description: item.description, kind: item.kind || 'documento', zone: currentZone });
  updateJournalCount();
  item.object.parent?.remove(item.object);
  const ix = zone.interactables.indexOf(item); if (ix >= 0) zone.interactables.splice(ix, 1);
  dread = Math.min(1, dread + .13); updateProgress();
  if (!openDocument(item.id)) storyLine('(' + item.description + ')');
  if (collected.size === clueCount - 1 && !collected.has('butcher-ledger')) showToast('THE HATCH IN THE KITCHEN IS OPEN.');
  if (collected.size >= 7 && (currentZone === 'road' || currentZone === 'forest') && audio?.activeMusic?.name !== 'krautmeth') audio?.playMusic('krautmeth', { loop: true, fadeIn: 3 });
  // v26: a clue is a discovery, never a death. Deaths are paced by the story (see TRAGEDY).
}
function speakVoice(text, npcName = '') {
  // No speech synthesis: the line is whispered. Its length sets the duration, the speaker sets the side.
  if (!text || !audio) return;
  const clean = String(text).replace(/^[^:]*:\s*/, '');
  const dur = Math.min(4.8, .9 + clean.length * .045);
  const seed = (npcName || '').split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const pan = ((seed % 5) - 2) * .35; markTalking(npcName, dur, clean);
  audio.whisper(dur, pan);
  setTimeout(() => audio.whisper(dur * .6, -pan), 280 + (seed % 3) * 90);
  const sub = $('subtitle'); if (sub) { sub.classList.add('distorted'); setTimeout(() => sub.classList.remove('distorted'), dur * 1000); }
  glitchPulse = Math.max(glitchPulse, .3);
}
// ---- v59: the notebook. Nobody gives Tobia objectives: he asks, and writes down what they said. ----------
function npcKey(npc) {
  if (!npc) return null; if (npc === welcome.first || npc.isHomeFirst || /the first|il primo/i.test(npc.name || '')) return 'primo';
  const k = personaKey(npc); if (/remo/.test(k)) return 'remo'; if (/widow/.test(k)) return 'widow'; return SOCIAL[k] ? k : null;
}
function peopleHere(except) {
  if (!zone) return [];
  return [...new Set([...cultRoster, ...(zone.interactables || [])])].filter(n => n !== except && n.type === 'npc' && n.object?.visible && n.object.parent === zone.group && (n.fate || 'present') === 'present' && npcKey(n));
}
function notebookAsk(npc) {
  if (!notebook) return false; const st = currentStep(); if (!st || st.urgent) return false;
  const k = npcKey(npc); if (!k) return false;
  const others = peopleHere(npc).filter(n => npcKey(n) !== 'primo' && SOCIAL[npcKey(n)] && n.object.position.distanceTo(playerAnchor.position) < 7).length;
  return notebook.ask(npc, k, st, others);
}
function leadDialogue(npc, line) {
  clearLines(); dialogueOpen = true; dialogueNpc = npc; controls.unlock(); $('subtitle-wrap').classList.add('visible');
  $('speaker').textContent = (npc.displayName || npc.name).toUpperCase(); $('subtitle').textContent = line; speakVoice(line.replace(/\([^)]*\)\s*/g, ''), npc.name);
  $('dialogue-options').innerHTML = '<button class="dialogue-option" id="dialogue-end"><b>[↵]</b>(Write it down.)</button>';
  $('dialogue-end').addEventListener('click', () => closeDialogue()); activeTarget = null; $('prompt').classList.remove('visible');
  npc.talkT = Math.max(npc.talkT || 0, 2.4);
}
function leadChoice(npc, line, opts) {
  clearLines(); dialogueOpen = true; dialogueNpc = npc; controls.unlock(); $('subtitle-wrap').classList.add('visible');
  $('speaker').textContent = (npc.displayName || npc.name).toUpperCase(); $('subtitle').textContent = line; speakVoice(line.replace(/\([^)]*\)\s*/g, ''), npc.name);
  const o = $('dialogue-options'); o.innerHTML = '';
  opts.forEach(([label, fn], i) => { const b = document.createElement('button'); b.className = 'dialogue-option'; b.innerHTML = `<b>[${i + 1}]</b>${label}`; b.addEventListener('click', () => { closeDialogue(); fn(); }); o.appendChild(b); });
  activeTarget = null; $('prompt').classList.remove('visible'); npc.talkT = Math.max(npc.talkT || 0, 2.4);
}
const NB_NAME = { primo: 'IL PRIMO', remo: 'DON REMO', widow: 'THE WIDOW' };
// v60: how much his nose is bleeding right now (the society nosebleed, or the Attendant's)
function nbBleed() { const B = society?.S?.bleed; return Math.max(B?.on ? (B.level || 0) : 0, (blood.bleedT || 0) > 0 ? .6 : 0); }
// pencil on paper, a page turning, a drop landing
function nbSound(kind, n = 1) {
  if (!audio?.ctx) return;
  if (kind === 'scratch' || kind === 'write') for (let k = 0; k < (kind === 'write' ? n * 3 : 3); k++) setTimeout(() => audio.mechanicalNoise(.05 + Math.random() * .07, 2600 + Math.random() * 1800, 5, .022, (Math.random() - .5) * .3), k * (110 + Math.random() * 160));
  else if (kind === 'mark') audio.mechanicalNoise(.12, 2200, 3, .03, 0);
  else if (kind === 'page') audio.mechanicalNoise(.32, 900, .8, .05, .1);
  else if (kind === 'drip') audio.mechanicalTone(240, 120, .09, 'sine', .03, 0);
}
function nbOverhear(k, line) {
  const here = peopleHere().some(n => npcKey(n) === k);
  storyLine((here ? '' : '(From somewhere behind a wall.) ') + (NB_NAME[k] || k.toUpperCase()) + ': ' + line);
}
function nbSpringTrap(k, zn, at) {
  const S = society; if (!S || !S.ext?.alive(k) || S._req?.motives?.[k]?.alive || !zones[zn]) return false;
  const p = at || zoneEntry || playerAnchor.position; S._motive(k, 'trap', `${S.ext.nm(k)} sent you somewhere with a lie, and waited there.`);
  const m = S._req?.motives?.[k]; if (m) m.trap = true;
  S.ext.sendTo(k, zn, p.x, p.z, Math.atan2(playerAnchor.position.x - p.x, playerAnchor.position.z - p.z));
  const ok = S._hunt(k); if (ok) { audio?.stinger?.(.5); glitchPulse = Math.max(glitchPulse, .6); }
  return ok;
}
// v62: how far his hand has gone. Nerves, blood, the night wearing on, and what he has seen; the drums bring it back.
function nbHand() {
  let h = fear * .6 + nbBleed() * .35 + Math.min(.18, elapsed / 3600 * .12);
  if (storyFlags.has('finger-game') || journal.some(j => j.id === 'finger-game')) h += .08;
  if (journal.some(j => j.id === 'ditch-who')) h += .14;
  if (storyFlags.has('ditch-blood')) h += .16;
  if (storyFlags.has('darkroom-cleared')) h += .06;
  if (discman?.D?.on) h -= .25;
  return Math.max(0, Math.min(1, h));
}
// v62: he followed his own reading somewhere nobody sent him. If one of them is cold enough towards him, it is that one,
// waiting; otherwise the place itself, which is old and wet and not built for anyone to be in at night.
const HAZARD = {
  cellar: { warn: '(Above you the shelving takes a weight it was never built for. Jars, all of them, all at once.)', title: 'UNDER THE SHELVES', copy: 'You went down to the cellar because you were sure of what it meant. Nobody had sent you. Four winters of preserves came off the wall in one piece. Ines found you in the morning by the smell of vinegar.' },
  abattoir: { warn: '(Behind you, on the rail, a hook begins to travel. There is nobody at the winch.)', title: 'ON THE RAIL', copy: 'You went to the hooks because you had read it into him. The rail took you the way it takes everything that hangs in that room. Franco said afterwards that he had told you not to stand there. He had not.' },
  church: { warn: '(Overhead, in what is left of the roof, a sound like a breath held too long and let go.)', title: 'UNDER THE ROOF', copy: 'You went into the church because you had decided that was what she meant. The last of the roof decided too. Don Remo blessed what he could reach.' },
  ruin: { warn: '(The boards under your feet sag, and then they speak.)', title: 'THROUGH THE FLOOR', copy: 'You went back to the empty house because you were certain. The floor of the front room had been waiting since 1977 for somebody that certain. The widow did not call anyone.' }
};
function nbHazard(zn, at) {
  const S = society, R = S?.S?.rel || {};
  const cold = ['franco', 'dario', 'walter', 'marta', 'gabri', 'sergio', 'pino'].filter(k => S?.ext?.alive(k) && S.ext.npcOf(k) && !S._req?.motives?.[k]?.alive && R[k])
    .map(k => [k, R[k].trust - R[k].grievance - R[k].fear * .5]).sort((a, b) => a[1] - b[1])[0];
  if (cold && cold[1] < -.45 && nbSpringTrap(cold[0], zn, at)) return 'member';   // as at the ditch: trust lost, not the temper they started with
  const H = HAZARD[zn]; if (!H) return 'nothing';
  storyLine(H.warn); audio?.mechanicalNoise(1.4, 140, .6, .2, 0); audio?.mechanicalTone(60, 30, 1.6, 'sine', .08, 0); fear = Math.min(1, fear + .2); shock(.5);
  const keysDef = { KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyS: 'back', ArrowDown: 'back', KeyC: 'down' };
  setTimeout(() => startReflex({ kind: 'hazard', keys: keysDef, lead: .9, window: .6, late: .3, hint: 'A / D / S — GET OUT OF THE WAY', onFlinch: () => shake(.2), onResult: (res, act) => {
    audio?.mechanicalNoise(.9, 220, .5, .35, 0); audio?.mechanicalTone(48, 24, 1.2, 'sawtooth', .1, 0);
    const side = act === 'left' ? -1 : act === 'right' ? 1 : 0;
    if (res === 'clean') { lurch([side * 1.4, act === 'down' ? -.6 : -.2, act === 'back' ? 1.2 : 0], .26, { commit: true }); shake(.7); storyLine('(It comes down where you were standing. You are on the floor a yard away, and you do not remember moving.)'); return; }
    if (res === 'late') { lurch([side * .9, -.5, .4], .22, { commit: true }); shake(1); bloodSplat(.9); PERIL.limp = Math.min(1, PERIL.limp + .45); fear = Math.min(1, fear + .25); storyLine('(It takes you across the shoulder and the side of the head. Warm, at once, down your neck. You can stand. Just.)'); return; }
    shake(1.4); bloodSplat(1.8); glitchPulse = Math.max(glitchPulse, 2.2);
    setTimeout(() => triggerDeath(H.title, H.copy), 1100);
  } }), 1400);
  return 'place';
}
function nbPrivateCost(k) {
  const S = society; if (!S?.ext) return;
  peopleHere().forEach(n => { const w = npcKey(n); if (!w || w === k || w === 'primo' || !SOCIAL[w]) return; const d = n.object.position.distanceTo(playerAnchor.position); if (d >= 7 && d < 22) S.ext.affect(w, { g: .22 }, `You went off with ${S.ext.nm(k)} to talk where nobody could hear.`); });
}
function openDialogue(npc) {
  if (dialogueOpen) return;
  if (discman && currentZone === 'road' && npcKey(npc) === 'pino' && discman.canGive() && discman.give(npc)) return;
  // v59: someone who means him harm would rather send him somewhere than refuse to speak
  if (npc.talkedOnce && notebook?.lying(npcKey(npc)) && notebookAsk(npc)) return;
  { const g = society?.dialogueGate(npc); if (g === 'handled') return; if (g) { storyLine(g); return; } }
  if (npc.isHomeFirst) { const j = jobFor(npc); if (j) offerJob(npc, j); else if (!notebookAsk(npc)) storyLine('IL PRIMO: ' + (primoAside() || 'Sit wherever the room puts you. You will know which chair.')); return; }
  if (npc.talkedOnce && !npc.isOpeningPrimo && !/primo|the first/i.test(npc.name || '')) { const j = jobFor(npc); if (outings?.report(npc, npcKey(npc))) return; if (j && !npc._jobAsked) { npc._jobAsked = true; offerJob(npc, j); return; } if (notebookAsk(npc)) return; if (outings?.offer(npc, npcKey(npc))) return; if (j) { offerJob(npc, j); return; } openSecondDialogue(npc); return; }
  clearLines(); dialogueOpen = true; dialogueNpc = npc; controls.unlock(); $('subtitle-wrap').classList.add('visible');
  $('speaker').textContent = (npc.displayName||npc.name).toUpperCase(); const firstLine = npc.dialogue?.line || 'No answer. Only the sound of clothes.'; $('subtitle').textContent = firstLine; speakVoice(firstLine,npc.name);
  const options = $('dialogue-options'); options.innerHTML = '';
  (npc.dialogue?.choices || ['Listen.', 'Go away.']).forEach((choice, i) => {
    const b = document.createElement('button'); b.className = 'dialogue-option'; b.innerHTML = `<b>[${i + 1}]</b>${choice}`;
    b.addEventListener('click', () => chooseDialogue(npc, i)); options.appendChild(b);
  });
  activeTarget = null; $('prompt').classList.remove('visible');
}
function chooseDialogue(npc, index) {
  if(!npc||(npc.talkedOnce&&!npc.isOpeningPrimo&&!/the first/i.test(npc.name||'')))return;
  npc.talkedOnce=true; meetPerson(npc); society?.onDialogueChoice(npc);
  let reply = npc.dialogue?.replies?.[index] || 'The answer comes from a room that does not exist.';
  const lower=(npc.name||'').toLowerCase();
  if(lower==='ines'){storyFlags.add(index===0?'ines-trust':'ines-betrayed');storyFlags.add('talked-ines');}
  if(lower==='sergio'){storyFlags.add(index===0?'sergio-truth':'sergio-silence');}
  if(lower==='dario'){storyFlags.add(index===0?'challenged-leader':'accepted-leader');nudgeHouse(index===0?'rifiuto':'accordo',.5);}
  if(lower==='the first'&&!npc.isOpeningPrimo){storyFlags.add(index===0?'challenged-leader':'accepted-leader');nudgeHouse(index===0?'rifiuto':'accordo',1);}
  if(lower==='father remo'||lower==='don remo'){storyFlags.add('talked-remo');if(index===1)showToast('DON REMO HAS EXPLAINED THE ALTAR. LIGHT ALL THREE CANDLES.');}
  if(lower==='the widow'||lower==='widow')storyFlags.add('talked-widow');
  if(lower==='ottavio'){storyFlags.add('talked-ottavio');if(index===1)storyFlags.add('ottavio-audio');}
  if(lower==='anna')storyFlags.add(index===0?'anna-mercy':'anna-table');
  if(lower==='pino'){storyFlags.add('talked-pino');}
  if(lower==='livia')storyFlags.add('livia-song');
  if(lower==='ines'&&index===0){storyFlags.add('ines-wiped-blood');showToast('INES WIPES THE BLOOD WITHOUT ASKING WHAT CAUSED IT.');const left=npc.leftArm?.rotation.z??0,fore=npc.leftForearm?.rotation.z??0;if(npc.leftArm)npc.leftArm.rotation.z=-1.05;if(npc.leftForearm)npc.leftForearm.rotation.z=-.72;setTimeout(()=>{if(npc.leftArm)npc.leftArm.rotation.z=left;if(npc.leftForearm)npc.leftForearm.rotation.z=fore;},1150);}
  $('subtitle').textContent = reply; speakVoice(reply,npc.name); $('dialogue-options').innerHTML = '<button class="dialogue-option" id="dialogue-end"><b>[↵]</b>Say nothing more.</button>'; 
  $('dialogue-end').addEventListener('click', closeDialogue);
  applyConsequences(npc, index);
}
function closeDialogue(relock = true) { dialogueOpen = false; dialogueNpc = null; $('subtitle-wrap').classList.remove('visible'); if('speechSynthesis' in window)window.speechSynthesis.cancel(); if(relock)requestMouseLock(); }
function openJournal() {
  if (!gameStarted || gameEnded || listeningPending || dialogueOpen) return;
  journalOpen = true; controls.unlock(); $('journal').classList.add('active'); setJournalTab(house.journalTab);
}
function closeJournal() { journalOpen = false; $('journal').classList.remove('active'); if (gameStarted && !gameEnded) requestMouseLock(); }
function renderJournal() {
  const list = $('journal-list'); list.innerHTML = '';
  if (!journal.length) { list.innerHTML = '<div class="empty-note">No clues recorded.<br><br>The house is not visible yet.</div>'; return; }
  journal.forEach((entry, i) => {
    const b = document.createElement('button'); b.className = `journal-entry${i === 0 ? ' active' : ''}`;
    b.innerHTML = `<small>${String(i + 1).padStart(2, '0')} / ${entry.zone.toUpperCase()}</small><strong>${entry.title}</strong>`;
    b.addEventListener('click', () => {
      list.querySelectorAll('.journal-entry').forEach(x => x.classList.remove('active')); b.classList.add('active');
      $('journal-detail').innerHTML = `<div class="detail-stamp">EPISTASSI / CLUE ${String(i + 1).padStart(2, '0')}</div><h3>${entry.title}</h3><p>${entry.description}</p>${DOCS[entry.id] ? '<button class="dialogue-option" id="journal-read"><b>[R]</b>Read it again</button>' : ''}<div class="detail-foot">FOUND IN: ${entry.zone.toUpperCase()} · KEPT IN THE JOURNAL</div>`;
      $('journal-read')?.addEventListener('click', (ev) => { ev.stopPropagation(); closeJournal(); openDocument(entry.id); });
    });
    list.appendChild(b);
  });
  list.querySelector('.journal-entry')?.click();
}
let inspectCount = 0;   // v31: how much Tobia examines things (the house notices)
function inspectTarget(item) {
  if (emptying?.intercept?.(item)) return;   // v42: the earplugs — nobody hears him, and only the hatch opens
  if (beginInteraction(item) === 'advance') return;
  LAST_E = performance.now();
  if (item.type !== 'npc' && item.type !== 'door') inspectCount++;
  if(item.requiresFlag&&!storyFlags.has(item.requiresFlag)){showToast(item.blockedHint||'The way is not open yet.');audio?.stinger(.22);return;}
  if(item.requiresFlags&&!item.requiresFlags.every(flag=>storyFlags.has(flag))){showToast(item.blockedHint||'The way is not open yet.');audio?.stinger(.22);return;}
  if (item.type !== 'npc' && item.type !== 'door' && item.type !== 'clue') emptying?.cutaway(item);   // v41: a close shot of the hand and the thing, in third person
  setTimeout(() => { try { society?.onInspect?.(item); } catch (err) { console.error(err); } }, 0);   // v37: the room reacts after what he did, not before
  if (item.type === 'clue') {   // v60: he picks it up first; it is read once it is in his hands
    if (collected.has(item.id) || emptying?.finding) return;
    if (item.requiresFlag && !storyFlags.has(item.requiresFlag)) { collectClue(item); return; }
    if (emptying?.find) emptying.find(item, () => collectClue(item)); else collectClue(item);
    return;
  }
  if (item.type === 'event') { if(item.used)return;item.used=true;const ix=zone.interactables.indexOf(item);if(ix>=0)zone.interactables.splice(ix,1);item.run?.();return; }
  if (item.isOpeningPrimo && !herLampLit(item)) { sendToSantella(); return; }
  if (item.type === 'npc') { openDialogue(item); return; }
  if (item.type === 'door') {
    const required = item.requiredClues ?? (item.locked ? clueCount : 0);
    if (collected.size < required) {
      showToast(`${required - collected.size} CLUES MISSING. THE DOOR DOES NOT RECOGNISE YOUR HANDS.`);
      audio.stinger(.22);
      return;
    }
    activateDoor(item); return;
  }
  if (item.type === 'listen') {
    // v45: the house's own missions come first. The record waits for them.
    const left = emptying?.pending?.() || [];
    if (left.length) { emptying.hasten?.(); showToast('THE RECORD WILL NOT TURN YET. ' + left[0].hint); audio?.stinger(.2); storyLine(`(The platter does not move. ${left.length === 1 ? 'One thing' : left.length + ' things'} in the house still ${left.length === 1 ? 'has' : 'have'} to happen first.)`); return; }
    beginListening(); return;
  }
  if (item.type === 'look') { showLook(item); return; }
  if (item.type === 'tool') { tools.add(item.tool); const ix = zone.interactables.indexOf(item); if (ix >= 0) zone.interactables.splice(ix, 1); item.object.parent?.remove(item.object); showToast(`TAKEN: ${item.title.toUpperCase()}`); audio.stinger(.4); updateMissions(); return; }
  if (item.type === 'candle') { lightCandle(item.candle); return; }
  if (item.type === 'dig') { return; }
  if (item.type === 'egg') { collectRelic(item); return; }
  if (item.type === 'story') { item.run(); return; }
  if (item.type === 'social') { item.run(); return; }
}
function activateDoor(item){
  if(doorTransitioning||item._opening)return;
  if(society?.doorGate(item))return;doorTransitioning=true;item._opening=true;keys.clear();audio?.doorCreak();
  const pivot=item.doorPivot;
  if(!pivot){setTimeout(()=>{doorTransitioning=false;item._opening=false;enterZone(item.destination,item.spawn);},360);return;}
  const from=pivot.rotation.y,to=item.openAngle??-1.08,start=performance.now(),duration=520;
  const swing=()=>{const k=Math.min(1,(performance.now()-start)/duration),ease=1-Math.pow(1-k,3);pivot.rotation.y=from+(to-from)*ease;if(k<1)requestAnimationFrame(swing);else setTimeout(()=>{doorTransitioning=false;item._opening=false;enterZone(item.destination,item.spawn);},110);};swing();
}
function beginListening(){
  // v65: the platter waits for the story, not for a checklist
  if(!collected.has('butcher-ledger')){showToast('THE PLATTER IS EMPTY.');storyLine('(Not yet. Something in the slaughterhouse has your name in it.)');return;}
  if(!storyFlags.has('primo-gone')){storyLine('(The platter does not move. Upstairs, somebody pushes back a chair.)');return;}
  storyFlags.add('listened-to-white');
  audio?.stopMusic('dot', 2.4);
  if (listeningPending || gameEnded) return;
  // Lock the player inside the listening room. Every remaining cultist is brought
  // into view and receives a visible fate before the ending choices are revealed.
  listeningPending=true;controls.unlock();keys.clear();hiddenBreath=false;activeTarget=null;
  camera.position.set(0,1.63,0);camera.rotation.z=0;cameraDirector.active=false;cameraDirector.cooldown=999;playerRig.visible=false;occludeMat.opacity=0;occludeRight.material.opacity=0;
  $('hud').classList.add('hidden-hud');$('prompt').classList.remove('visible');
  if(audio?.master&&audio.ctx)audio.master.gain.setTargetAtTime(audio.effectsLevel()*.42,audio.ctx.currentTime,1.2);
  flashFragment('room-tone',175);audio?.mechanicalNoise(5.2,225,.7,.075,0);audio?.mechanicalTone(41,41,5.4,'sine',.028,0);
  cultRoster.filter(n=>n.fate==='present').forEach((npc,i)=>queueCultFate('the turn of the record',npc,isProgressCriticalCultist(npc)?'vanish':(i%4===0?'collapse':'vanish')));
  showToast('THIRTEEN NAMES. THE ROOM WANTS TO WATCH THEM LEAVE.');
  speakVoice('Do not lower your eyes. The room must empty before you can choose.','RECORDING 14-B');
  if(!cultFateActive && cultFateQueue.length===0) finishListening();
}
function finishListening(){
  if(!listeningPending)return;listeningPending=false;gameEnded=true;controls.unlock();keys.clear();$('hud').classList.add('hidden-hud');
  $('ending-screen').classList.remove('active');$('ending-choices').classList.remove('visible');$('ending-result').classList.remove('visible');
  $('ending-title').textContent='The White Was Not Heard.';$('ending-copy').textContent='The silence did not remain in the room.';$('ending-small').textContent='THE FOG IS NOT A BORDER.';
  playerAnchor.position.set(0,0,0);camera.position.set(0,1.63,0);camera.rotation.set(0,0,0);
  const growth=storyRef.voidGrowth;if(growth){growth.visible=true;growth.scale.setScalar(.001);}
  if(audio?.master&&audio.ctx)audio.master.gain.setTargetAtTime(audio.effectsLevel()*.6,audio.ctx.currentTime,1.4);
  storyScene={type:'ending',t:0,dur:22,i:0,switched:false,lines:[
    [.6,'Voice: The room does not become empty. It lends its emptiness to the weather.'],
    [4.8,'Voice: The fog is not a veil. It is what remains when a name stops insisting on its outline.'],
    [9.4,'(Four notes. On the amplifier the VU needles do not move.)'],
    [14.2,'Voice: The reeds bend toward the hollow. The trees make room without asking what has left.'],
    [19,'Tobia: I heard the room. I cannot tell you whether The White was the room, or what remained inside the machine.']
  ]};audio?.voidBloom();
  // v64: Il Bianco: four notes, the needles that do not move, and his nose
  [196,233,220,175].forEach((f,i)=>setTimeout(()=>audio?.mechanicalTone(f*.944,f*.93,.7,'triangle',.03,0),9400+i*620));
  setTimeout(()=>{$('nosebleed')?.classList.add('active');flashFragment('nosebleed',180);},12200);
}
function revealEndingChoices(){
  // v21: no final menu. The ending emerges from what the house came to believe about Tobia.
  storyScene=null;$('subtitle-wrap').classList.remove('visible');
  if(society){const E=society.computeEnding();finaleThenV6(E.choice||'preserve');return;}
  $('ending-screen').classList.add('active');
  $('ending-title').textContent='The White Was Not Heard.';$('ending-copy').textContent='The turntable is still in the cellar. The forest has made a place the size of a person.';
  $('ending-small').textContent='THE THIRTEEN HAVE LEFT. WHAT YOU LEFT BEHIND REMAINS.';$('ending-choices').classList.add('visible');
  $('ending-testimony').style.display=(storyFlags.has('grave-revealed')&&journal.some(j=>j.id==='aurelio-poem'))?'':'none';$('ending-result').classList.remove('visible');
}

function showSocialEnding(E, abrupt = false) {
  clearSavedEvidence();
  const show = () => {
    $('ending-screen').classList.add('active'); $('ending-title').textContent = E.title; $('ending-copy').textContent = E.copy; $('ending-small').textContent = E.small;
    $('ending-choices').classList.remove('visible'); $('ending-result').classList.add('visible');
    let el = $('ending-ledger'); if (!el) { el = document.createElement('div'); el.id = 'ending-ledger'; el.className = 'ending-ledger'; } $('ending-result').append(el); $('ending-screen').scrollTop = 0;
    el.innerHTML = '<p class="ledger-head">WHAT HAPPENED, AS FAR AS ANYONE CAN SAY</p>' + (E.ledger || []).map(l => `<p>${l}</p>`).join('') + epilogueHTML();
    { const on = E.id === 'assassination' && canComeTo(); $('cometo-ending').style.display = on ? '' : 'none'; if (on) COMETO.title = E.title; else if (['ditch', 'watcher', 'satragnosium', 'assassination'].includes(E.id)) $('ending-small').textContent += ' · NOBODY IS LAYING A BOWL FOR YOU HERE. THE NIGHT BEGINS AGAIN.'; }
    storyFlags.add('ending-' + E.id); speakVoice(E.voice, 'RECORDING 14-B');
    $('event-flash').classList.add('active'); setTimeout(() => $('event-flash').classList.remove('active'), 420); audio?.killSting();
  };
  if (!abrupt) { show(); return; }
  if (gameEnded) return; gameEnded = true; controls.unlock(); keys.clear(); $('hud').classList.add('hidden-hud');
  const d = $('intro-dark'); d.style.transition = 'opacity .35s linear'; d.style.opacity = '1'; audio?.mechanicalNoise(.3, 300, .8, .2, 0);
  setTimeout(() => { show(); d.style.transition = 'opacity 2.4s linear'; d.style.opacity = '0'; }, 2200);
}
function resolveEnding(choice) {
  if (society?.S.ending) { showSocialEnding(society.S.ending); return; }
  clearSavedEvidence();
  const choices={
    testimony:{title:'The Names Took Root',copy:'You spoke the thirteen names as people call to one another from a window. In the forest, thirteen leaves stopped against the wind. They did not return. But for the first time they were no longer only erased shapes. The fog let the light pass without dissolving them.',small:'ENDING IV / TESTIMONY',voice:'Aurelio. Ines. Dario. Sergio. You are not the record. You were here.'},
    fill:{title:'The Place Learned Your Name',copy:'You let Il Primo call you by name, and you stopped correcting him. The figure in the forest filled its coat with your absence. The house remains lit: someone must open the door for the next arrival.',small:'ENDING I / FILLING',voice:'They did not take you away. They convinced you to leave your place.'},
    expose:{title:'The Room Gave Back Its Breath',copy:'You opened the windows. Air entered from the forest and crossed the house without asking permission. The fog carried the dust outside, but left a dry outline on the floor: the place you occupied. There is no salvation in the void; there is at least room to breathe.',small:'ENDING II / AIR',voice:'The room was saturated. Truth cannot return the dead, but it can return air.'},
    preserve:{title:'The Fog Preserved the Shape',copy:'You touched nothing. The windows remain closed, the trees move out of time, and the platter keeps turning without tape. The figure that resembles you remains among the trunks, intact only because nobody looks at it long enough.',small:'ENDING III / PRESERVATION',voice:'You did not choose. Even the fog knows how to preserve a shape.'}
  };
  const result={...(choices[choice]||choices.preserve)};
  if(choice==='expose' && storyFlags.has('sergio-truth')) result.copy='Sergio left you the report: carbon monoxide, blocked ventilation, thirteen people dead before they could hear the record. You opened the windows. The explanation cannot return them, but it breaks the liturgy. The report remains a theory, not a verdict.';
  if(choice==='fill' && storyFlags.has('accepted-leader')) result.copy='You took Dario’s place. He was not the leader: he was only the first to empty himself. Your name is engraved on the fourteenth chair, beneath the other thirteen.';
  if(choice==='preserve' && storyFlags.has('crossed-impossible')) result.copy='The sewn threshold returned you to the same room, but from the opposite wall. You left the platter turning. When you leave, the door opens inward onto the room you have just left.';
  if(choice==='fill' && storyFlags.has('released')) result.copy += ' You cut the chains but freed nobody: the place was filled by a choice you can no longer withdraw.';
  if(choice==='expose' && storyFlags.has('complicit')) result.copy += ' You left the hooks untouched when you could have acted; the truth arrives, but it is not innocent.';
  if(storyFlags.has('pastorale-complete'))result.copy += ' The Mass did not return. Its grief moved into the water, the grain and the reeds. No funeral was held; the landscape learned the interval instead.';
  if(storyFlags.has('institution-survives'))result.copy += ' Ines remains at the house. The porch lamp is lit again. Someone is walking toward the door, and there is a place waiting for them.';
  if(choice==='expose'&&storyFlags.has('remo-confessed'))result.copy+=' Don Remo’s confession goes beside the report: the north latch was wired from inside by the priest who led them.';
  $('ending-title').textContent=result.title;$('ending-copy').textContent=result.copy;$('ending-small').textContent=result.small;
  writeEndingLedger(choice);
  $('ending-choices').classList.remove('visible');$('ending-result').classList.add('visible');
  storyFlags.add(`ending-${choice}`);speakVoice(result.voice,'RECORDING 14-B');
  $('event-flash').classList.add('active');setTimeout(()=>$('event-flash').classList.remove('active'),420);
  glitchPulse=1.4;audio?.killSting();
  if(choice==='preserve'){fear=1;}
}
// -----------------------------------------------------------------------------
// Weather and an intrusive camera director: the camera sometimes behaves like
// a hidden observer rather than a neutral first-person instrument.
// -----------------------------------------------------------------------------
const rainGeometry=new THREE.BufferGeometry();const rainCount=1150;const rainPositions=new Float32Array(rainCount*3);
for(let i=0;i<rainCount;i++){rainPositions[i*3]=(Math.random()-.5)*32;rainPositions[i*3+1]=Math.random()*16;rainPositions[i*3+2]=(Math.random()-.5)*32;}
rainGeometry.setAttribute('position',new THREE.BufferAttribute(rainPositions,3));
const rainPoints=new THREE.Points(rainGeometry,new THREE.PointsMaterial({map:dropTex(),color:0x9ba7a5,size:.045,transparent:true,opacity:.23,depthWrite:false,sizeAttenuation:true}));scene.add(rainPoints);
const rainStreakArray=new Float32Array(260*6);const rainStreakGeometry=new THREE.BufferGeometry();rainStreakGeometry.setAttribute('position',new THREE.BufferAttribute(rainStreakArray,3));
const rainStreaks=new THREE.LineSegments(rainStreakGeometry,new THREE.LineBasicMaterial({color:0x9daaa8,transparent:true,opacity:.14}));scene.add(rainStreaks);
const weatherState={lightning:0,nextLightning:36+Math.random()*38,wind:0};
const playerRig=new THREE.Group();playerRig.visible=false;controls.getObject().add(playerRig);
const playerCoat=new THREE.Mesh(new THREE.CapsuleGeometry(.29,.66,5,9),M.darkWood);playerCoat.position.y=.98;playerRig.add(playerCoat);
const playerHead=new THREE.Mesh(new THREE.SphereGeometry(.19,12,10),M.black);playerHead.position.y=1.58;playerRig.add(playerHead);
for(const x of [-.34,.34]){const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.075,.46,4,7),M.darkWood);arm.position.set(x,.97,0);arm.rotation.z=x<0?-.13:.13;playerRig.add(arm);}
const directorOccluder=new THREE.Group();camera.add(directorOccluder);
const occludeMat=new THREE.MeshBasicMaterial({color:0x080907,transparent:true,opacity:.0,depthWrite:false,side:THREE.DoubleSide});
const occludeLeft=new THREE.Mesh(new THREE.PlaneGeometry(.34,2.3),occludeMat);occludeLeft.position.set(-.92,.02,-.64);directorOccluder.add(occludeLeft);
const occludeRight=new THREE.Mesh(new THREE.PlaneGeometry(.24,2.1),occludeMat.clone());occludeRight.material.opacity=0;occludeRight.position.set(.94,.02,-.72);directorOccluder.add(occludeRight);
const cameraDirector={timer:0,cooldown:0,active:false,side:1,phase:0,roll:0};
const ambientNightColor=new THREE.Color(0x2c333c), ambientDayColor=new THREE.Color(0xc4ab86);
const moonNightColor=new THREE.Color(0x8296a8), moonDayColor=new THREE.Color(0xffd7aa);
const DARK={k:0,target:0};
function updateDark(dt){DARK.k+=(DARK.target-DARK.k)*Math.min(1,dt*(DARK.target>DARK.k?.9:.35));const z=zones.darkroom;if(!z)return;(z.grey||[]).forEach(l=>{l.intensity=40*(1-DARK.k);l.visible=DARK.k<.995;});z.moon.intensity*=1-DARK.k;}
// v50 — hiding in the wardrobe. E gets in (the doors are open), E pulls them shut from inside, E again pushes
// them open and gets out. W leans to the slats. Hidden is: inside, doors shut, torch off.
const WARD={inside:false,lean:0,at:0};
function wardHidden(){const W=storyRef.wardrobe;return !!(W&&WARD.inside&&W.closed()&&!flashlightOn);}
function wardrobeIn(){const W=storyRef.wardrobe;if(!W||WARD.inside)return;WARD.inside=true;WARD.third=!!emptying?.third;if(WARD.third)emptying.setThird(false);WARD.lean=0;WARD.at=elapsed;W.target=1;
  const e=W.eye();playerAnchor.position.set(e.x,0,e.z);camera.rotation.order='YXZ';const o=W.out();camera.rotation.set(-.04,Math.atan2(-o.x,-o.z),0);resetLook();velocity.set(0,0,0);
  audio?.mechanicalNoise?.(.5,900,.8,.05,0);showToast('[ E ] PULL THE DOORS SHUT  ·  [ F ] TORCH  ·  [ W ] LEAN TO THE SLATS');}
function wardrobeKey(){const W=storyRef.wardrobe;if(!W||!WARD.inside)return false;
  if(W.target===1){W.target=0;audio?.doorCreak?.();setTimeout(()=>audio?.mechanicalNoise?.(.05,2600,4,.07,0),650);showToast(flashlightOn?'THE DOORS ARE SHUT. YOUR TORCH IS STILL ON  [ F ]':'IN THE DARK. THROUGH THE SLATS.');return true;}
  W.target=1;audio?.doorCreak?.();setTimeout(()=>{if(!WARD.inside)return;WARD.inside=false;const f=W.front();playerAnchor.position.set(f.x,0,f.z);if(WARD.third)emptying?.setThird(true);},550);return true;}
function updateDayNight(dt,t) {
  const phase=((elapsed/265)+.72)%1;
  // v70: it is one night. The light only thins and thickens with the fog, as it does when the moon is behind it
  const sun=Math.max(0,Math.sin((phase-.20)*Math.PI*2)*.5+.5)*.17;
  const night=1-sun;dayNightBlend=night;
  const isOutside=currentZone==='road'||currentZone==='ruin';
  for(const z of Object.values(zones)){
    z.ambient.intensity=z.name==='road' ? .4+sun*.36 : z.name==='ruin' ? .5+sun*.4 : z.name==='abattoir' ? .14+sun*.05 : z.name==='darkroom' ? 2.4*(1-DARK.k)+.01 : z.name==='pastorale' ? 1.1 : z.name==='provinciale' ? .62 : z.name==='church' ? .62+sun*.2 : z.name==='home' ? 1.15+sun*.14 : z.name==='forest' ? 1.5 : z.name==='cellar' ? .55 : .3+sun*.16;
    if(z.name==='provinciale'||z.name==='forest')z.ambient.color.setHex(0x7c94b4);else if(isOutside)z.ambient.color.lerpColors(ambientNightColor,ambientDayColor,sun);else z.ambient.color.setHex(0x77736a);
    z.moon.intensity=z.name==='road' ? .2+night*.66 : z.name==='ruin' ? .14+night*.48 : z.name==='provinciale' ? .3 : z.name==='forest' ? .8 : .22;
    if(isOutside)z.moon.color.lerpColors(moonNightColor,moonDayColor,sun);else z.moon.color.setHex(0xc0b49c);
  }
  if(isOutside){
    const dawn=new THREE.Color(0x2b343d),day=new THREE.Color(0xa39a88),nightCol=new THREE.Color(0x10161d);
    const sky=new THREE.Color().lerpColors(nightCol,day,sun);
    if(sun<.24)sky.lerp(dawn,Math.sin((.24-sun)/.24*Math.PI)*.24);
    scene.background.copy(sky);if(scene.fog?.color)scene.fog.color.copy(sky);
  }
  
  // v70: the eye opens a little in the dark places; every room has its own stop
  const stop=({home:1.62,cellar:1.5,church:1.3,abattoir:1.2,ruin:1.75,forest:1.8,darkroom:1.25,road:1.3})[currentZone]||1.08; renderer.toneMappingExposure+=((storyScene?Math.min(stop,1.45):stop)-renderer.toneMappingExposure)*Math.min(1,dt*1.6);
  const wind=.5+Math.sin(t*.00013)*.5;
  for(const tree of windTrees){if(!tree.parent)continue;const a=Math.sin(t*.0007+tree.userData.windPhase)*(.008+wind*.018);tree.rotation.z=a;tree.rotation.x=Math.cos(t*.00053+tree.userData.windPhase)*.012;}
  for(const plant of cropPlants){if(!plant.parent)continue;const sway=Math.sin(t*.0011+plant.userData.windPhase)*plant.userData.windBase;plant.rotation.z=sway;}   // v70: the plant moves as one piece (its leaves were 1,400 separate drawings)
  for(const leaf of leafSpecks){leaf.position.x+=Math.sin(t*.0003+leaf.position.z)*dt*.09;leaf.position.z+=Math.cos(t*.00025+leaf.position.x)*dt*.06;leaf.updateMatrix();leafSpecks.mesh.setMatrixAt(leafSpecks.indexOf(leaf),leaf.matrix);}if(leafSpecks.mesh)leafSpecks.mesh.instanceMatrix.needsUpdate=true;
}
function updateWeather(dt,t){
  if(currentZone==='road')CANAL.t.value=t*.001;
  const p=currentPosition();const outdoors=currentZone==='road';rainPoints.visible=outdoors;rainStreaks.visible=outdoors;
  if(outdoors){rainPoints.position.set(p.x,0,p.z);const a=rainGeometry.attributes.position.array;
    for(let i=0;i<rainCount;i++){const ix=i*3;a[ix+1]-=dt*(9+Math.sin(i)*2);a[ix]-=dt*.6;if(a[ix+1]<.3){a[ix+1]=12+Math.random()*5;a[ix]=(Math.random()-.5)*32;a[ix+2]=(Math.random()-.5)*32;}}rainGeometry.attributes.position.needsUpdate=true;
    for(let i=0;i<260;i++){const x=(Math.random()-.5)*30,z=(Math.random()-.5)*30,y=Math.random()*13;rainStreakArray[i*6]=x;rainStreakArray[i*6+1]=y;rainStreakArray[i*6+2]=z;rainStreakArray[i*6+3]=x-.08;rainStreakArray[i*6+4]=y-.42;rainStreakArray[i*6+5]=z;}rainStreakGeometry.attributes.position.needsUpdate=true;rainStreaks.position.set(p.x,0,p.z);
  }
  weatherState.nextLightning-=dt;if(weatherState.nextLightning<=0&&outdoors){weatherState.lightning=.18;weatherState.nextLightning=38+Math.random()*55;glitchPulse=Math.max(glitchPulse,.7);}
  if(weatherState.lightning>0){weatherState.lightning-=dt;const flash=weatherState.lightning>0?Math.sin(Math.PI*(weatherState.lightning/.18))*1.4:0;const amb=zone?.ambient;if(amb)amb.intensity=.18+flash;}
  if(zone?.mist)zone.mist.rotation.y=Math.sin(t*.00007)*.012;
}
function updateCameraDirector(dt,t){
  cameraDirector.cooldown=Math.max(0,cameraDirector.cooldown-dt);
  const p=currentPosition();
  // Narrow thresholds and furniture can briefly force an over-shoulder, obstructed framing.
  const cover = (currentZone==='home'&&(Math.abs(p.x+3.2)<1.35||Math.abs(p.x-4.8)<1.1)) ||
    (currentZone==='church'&&Math.abs(Math.abs(p.x)-3.5)<.8&&p.z<7&&p.z>-11) ||
    (currentZone==='ruin'&&p.z<-2.8&&Math.abs(p.x+2.1)<1.2) ||
    (currentZone==='cellar'&&Math.abs(p.x)<1.1&&p.z<1.2&&p.z>-3.5) ||
    (currentZone==='abattoir'&&Math.abs(p.x)<3.8&&p.z<-3.5);
  if(!emptying?.third&&!dialogueOpen&&!journalOpen&&!cameraDirector.active&&cameraDirector.cooldown<=0&&((cover&&Math.random()<.012)|| (fear>.38&&elapsed>24&&Math.random()<.0009))){
    cameraDirector.active=true;cameraDirector.timer=1.35+Math.random()*1.7;cameraDirector.side=Math.random()<.5?-1:1;cameraDirector.phase=0;cameraDirector.roll=(Math.random()-.5)*.035;
    showToast('THE RECORDING IS NOT BEHIND YOUR EYES.');
  }
  if(cameraDirector.active){cameraDirector.timer-=dt;cameraDirector.phase=Math.min(1,cameraDirector.phase+dt*1.7);const fade=cameraDirector.timer<.7?Math.max(0,cameraDirector.timer/.7):1;const pull=cameraDirector.phase*fade;
    const desiredZ=2.1*pull, desiredX=cameraDirector.side*.34*pull;
    camera.position.x+= (desiredX-camera.position.x)*Math.min(1,dt*4.5);camera.position.z+=(desiredZ-camera.position.z)*Math.min(1,dt*4.2);
    camera.rotation.z+=(cameraDirector.roll*pull-camera.rotation.z)*Math.min(1,dt*3.5);
    playerRig.visible=pull>.18;occludeMat.opacity=.68*pull;occludeRight.material.opacity=.46*pull;
    if(cameraDirector.timer<=0){cameraDirector.active=false;cameraDirector.cooldown=30+Math.random()*28;}
  }else{
    camera.position.x+=(0-camera.position.x)*Math.min(1,dt*3.5);camera.position.z+=(0-camera.position.z)*Math.min(1,dt*3.5);camera.rotation.z+=(0-camera.rotation.z)*Math.min(1,dt*2.5);
    playerRig.visible=false;occludeMat.opacity+=(0-occludeMat.opacity)*Math.min(1,dt*4);occludeRight.material.opacity+=(0-occludeRight.material.opacity)*Math.min(1,dt*4);
  }
  // Unstable handheld drift remains present even when the hidden camera is inactive.
  camera.rotation.z+=Math.sin(t*.00083)*.0007*(1+fear*2);
}

// -----------------------------------------------------------------------------
// Player, flashlight and target selection
// -----------------------------------------------------------------------------
const flashlight = new THREE.SpotLight(0xe4e3d6, 15, 26, Math.PI / 7.2, .5, 1.3);
flashlight.position.set(0, 0, 0); flashlight.target.position.set(0, 0, -8); flashlight.castShadow = true; flashlight.shadow.mapSize.set(1024, 1024); flashlight.shadow.bias = -.0008; flashlight.shadow.normalBias = .03; flashlight.shadow.camera.near = .2;
camera.add(flashlight); camera.add(flashlight.target);
const fillFlash = new THREE.PointLight(0xe3e2d9, .55, 4.5); fillFlash.position.set(0, -.2, -.3); camera.add(fillFlash);
function torchPower(on) { flashlight.intensity = on ? 15 : 0; fillFlash.intensity = on ? .55 : 0; }   // v38: dimmed, never hidden (no shader recompiles)
function toggleFlashlight() { flashlightOn = !flashlightOn; torchPower(flashlightOn); $('torch-state').textContent = flashlightOn ? 'ON' : 'OFF'; audio.stinger(.18); }
// Target selection. Everything inside its radius and the view cone is a candidate; the one
// closest to the centre of the view wins, distance breaking ties. Two corrections keep the
// E key honest when people move about:
//  - a doorway is aimed at its middle (1 m up), not at its sill, so looking at a door is
//    looking at it, even if a person is standing nearby;
//  - a person who is walking past is only a target when deliberately centred and close:
//    passers-by never intercept E meant for something else.
// When Tobia stands at a doorway and faces it, a person wins over the door only if they
// are standing still, clearly nearer and clearly more centred than the door.
const _tgtDir = new THREE.Vector3();
function targetAim(item) {
  const p = item.point || item.object.position;
  const h = item.aimY ?? (item.type === 'npc' ? 1.15 : item.type === 'door' ? 1.0 : .25);
  return targetVec.set(p.x, p.y + h, p.z);
}
function npcInTransit(n) { return !!(n.walking || n.borrowed || n.hunting || n.rig?.walking || n.rig?.rise); }
function findTarget() {
  if (WARD.inside) return null;   // v50: inside the wardrobe E is the doors
  if (!zone || !playerInputEnabled()) return null;
  controls.getDirection(forward); camera.getWorldPosition(cameraWorld);
  let best = null, bestScore = Infinity, door = null;
  for (const item of zone.interactables) {
    if (!item.object || !item.object.parent || (item.type === 'npc' && !isVisibleChain(item.object))) continue;
    targetAim(item);
    const dist = cameraWorld.distanceTo(targetVec); if (dist > (item.radius || 3.0)) continue;
    _tgtDir.copy(targetVec).sub(cameraWorld).normalize(); const dot = forward.dot(_tgtDir);
    if (dot < .58) continue;
    const moving = item.type === 'npc' && npcInTransit(item);
    if (moving && (dot < .93 || dist > 2.6)) continue;
    const score = (1 - dot) * 7 + dist * .45 + (moving ? .6 : 0);
    if (item.type === 'door') {
      const flat = Math.hypot(targetVec.x - cameraWorld.x, targetVec.z - cameraWorld.z);
      if (flat < 3.0 && dot > .8 && (!door || score < door.score)) door = { item, score, dot, dist };
    }
    if (score < bestScore) { bestScore = score; best = { item, score, dot, dist }; }
  }
  if (best && door && best.item !== door.item && best.item.type === 'npc') {
    const n = best.item, keep = !npcInTransit(n) && best.dot > door.dot + .05 && best.dist < door.dist - .35;
    if (!keep) return door.item;
  }
  return best ? best.item : null;
}
function footstepSurfaceForZone(name) {
  if (name === 'road' || name === 'forest') return 'grass';
  if (name === 'home' || name === 'ruin') return 'wood';
  return 'stone';
}
let bobPhase = 0, bobAmount = 0, sprintBlend = 0, strafeRoll = 0;
// v53: ground that is not flat (the canal behind the farmhouse): its height under the eye and the water depth
const GROUND = { at: null, ys: 0, depth: 0 };
function nearestFree(x, z, collides, b) {
  for (let d = .01; d < 3; d += d < .1 ? .01 : .06) for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, qx = x + Math.sin(a) * d, qz = z + Math.cos(a) * d; if (qx >= b.minX && qx <= b.maxX && qz >= b.minZ && qz <= b.maxZ && !collides(qx, qz)) return { x: qx, z: qz }; }
  return null;
}
function updatePlayer(dt) {
  if (!playerInputEnabled()) { velocity.multiplyScalar(Math.max(0, 1 - dt * 8)); bobAmount *= Math.max(0, 1 - dt * 6); return; }
  applyLook(dt);
  if (society?.seated) { velocity.set(0, 0, 0); bobAmount = 0; camera.position.y = 1.12; return; }
  if (WARD.inside && storyRef.wardrobe) { const W = storyRef.wardrobe, fw = ((keys.has('KeyW') || keys.has('ArrowUp')) ? 1 : 0) - ((keys.has('KeyS') || keys.has('ArrowDown')) ? 1 : 0);
    WARD.lean = THREE.MathUtils.clamp(WARD.lean + fw * dt * .35, 0, W.closed() ? .09 : .14); const e = W.eye(), o = W.out(); playerAnchor.position.set(e.x + o.x * WARD.lean, 0, e.z + o.z * WARD.lean);
    velocity.set(0, 0, 0); bobAmount = 0; camera.position.y = 1.6 + Math.sin(elapsed * 1.1) * .004; camera.rotation.z *= .9; return; }
  const sprinting=(keys.has('ShiftLeft') || keys.has('ShiftRight')) && PERIL.limp < .4; const gnd = currentZone === 'road' && GROUND.at ? GROUND.at(currentPosition().x, currentPosition().z) : null; GROUND.depth = gnd?.depth || 0;
  const speed = (sprinting ? 5.4 : 3.2) * PERIL.speedMul * (1 - .55 * Math.min(1, GROUND.depth / .5));   // wading is slow if(sprinting&&wishVec.lengthSq()>.1)fear=Math.min(1,fear+dt*.012);
  const f = hiddenBreath ? 0 : ((keys.has('KeyW') || keys.has('ArrowUp')) ? 1 : 0) - ((keys.has('KeyS') || keys.has('ArrowDown')) ? 1 : 0);
  const s = hiddenBreath ? 0 : ((keys.has('KeyD') || keys.has('ArrowRight')) ? 1 : 0) - ((keys.has('KeyA') || keys.has('ArrowLeft')) ? 1 : 0);
  controls.getDirection(forward); forward.y = 0; forward.normalize();
  rightVec.crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
  wishVec.set(0, 0, 0).addScaledVector(forward, f).addScaledVector(rightVec, s);
  if (wishVec.lengthSq() > 1) wishVec.normalize();
  // Frame-rate independent easing: quick to start, a short natural glide when the keys are released.
  const accel = 1 - Math.exp(-dt * (wishVec.lengthSq() > 0 ? 9.5 : 11));
  velocity.x += (wishVec.x * speed - velocity.x) * accel;
  velocity.z += (wishVec.z * speed - velocity.z) * accel;
  const p = currentPosition(), previousX = p.x, previousZ = p.z; const nx = p.x + velocity.x * dt; const nz = p.z + velocity.z * dt;
  const b = zone.bounds; const r = .34;
  const collides = (x, z) => zone.solids.some(o => x + r > o.minX && x - r < o.maxX && z + r > o.minZ && z - r < o.maxZ);
  // v66: whatever left him inside a piece of furniture or past the edge, he is walked back out to the nearest free
  // floor. Without this every direction is refused and he can never move again.
  if (collides(p.x, p.z) || p.x < b.minX || p.x > b.maxX || p.z < b.minZ || p.z > b.maxZ) {
    const q = nearestFree(p.x, p.z, collides, b); if (q) { const d = Math.hypot(q.x - p.x, q.z - p.z), k = Math.min(1, dt * 2.4 / Math.max(d, 1e-4)); p.x += (q.x - p.x) * k; p.z += (q.z - p.z) * k; return; }
  }
  if (nx >= b.minX && nx <= b.maxX && !collides(nx, p.z)) p.x = nx; else velocity.x = 0;
  if (nz >= b.minZ && nz <= b.maxZ && !collides(p.x, nz)) p.z = nz; else velocity.z = 0;
  const moved = Math.hypot(p.x-previousX,p.z-previousZ);
  // Head-bob and footsteps share one phase: a step sounds exactly when the head dips.
  const stride = sprinting ? 1.5 : 1.12;
  const planar = Math.hypot(velocity.x, velocity.z);
  bobAmount += ((planar > .4 ? Math.min(1, planar / 3.2) : 0) - bobAmount) * (1 - Math.exp(-dt * 7));
  if (moved > .0005) {
    const before = Math.floor(bobPhase / Math.PI);
    bobPhase += moved / stride * Math.PI;
    const after = Math.floor(bobPhase / Math.PI);
    if (after !== before && audio?.ready && GROUND.depth < .04) audio.footstep(footstepSurface(), sprinting, footstepSide++);   // in the water the splash is the step
  }
  sprintBlend += ((sprinting && planar > 3.6 ? 1 : 0) - sprintBlend) * (1 - Math.exp(-dt * 5));
  const side = rightVec.dot(velocity) / 5.4; strafeRoll += (-side * .018 - strafeRoll) * (1 - Math.exp(-dt * 6));
  const idle = Math.sin(elapsed * 1.3) * .006 * (1 - bobAmount);
  GROUND.ys += ((gnd?.h || 0) - GROUND.ys) * Math.min(1, dt * 9);
  camera.position.y = 1.63 + GROUND.ys - Math.abs(Math.sin(bobPhase)) * .045 * bobAmount + .02 * bobAmount + idle;
  camera.rotation.z += (strafeRoll + Math.sin(bobPhase) * .004 * bobAmount - camera.rotation.z) * Math.min(1, dt * 10);
}
// Footstep surface by place: asphalt and gravel on the road, boards on the boardwalk, grass elsewhere.
function footstepSurface() {
  const p = currentPosition();
  if (currentZone === 'road') {
    if (Math.abs(p.x - 27) < 1.8 && p.z > 10 && p.z < 28.5) return 'wood';
    if (Math.abs(p.x) < 6.2 && p.z > -9) return 'gravel';
    if (p.x > 36 && p.x < 52 && p.z > 12 && p.z < 24) return 'gravel';
    return 'grass';
  }
  if (currentZone === 'forest') return 'leaves';
  if (currentZone === 'home') return 'wood';
  if (currentZone === 'ruin') return 'debris';
  if (currentZone === 'church') return 'stone';
  return 'concrete';
}
function updateTargets() {
  activeTarget = findTarget();
  const prompt = $('prompt'); const cross = $('center-mark');
  if (activeTarget) { prompt.textContent = activeTarget.prompt; prompt.classList.add('visible'); cross.classList.add('targeted'); }
  else { prompt.classList.remove('visible'); cross.classList.remove('targeted'); }
}

// -----------------------------------------------------------------------------
// Input and interface
// -----------------------------------------------------------------------------
function requestMouseLock() {
  // Use the native promise-returning API so rejected pointer-lock requests are
  // handled. Pointer lock must only be requested from a real user gesture.
  try {
    const result = canvas.requestPointerLock?.();
    if (result && typeof result.catch === 'function') result.catch(() => {
      if (playerInputEnabled()) showToast('MOUSE LOOK PAUSED — CLICK THE SCENE TO RESUME. WASD WORKS.');
    });
  } catch (_) {
    showToast('MOUSE FREE — WASD ACTIVE, DRAG TO LOOK.');
  }
}
function startGame() {
  if (gameStarted) return;
  clearSavedEvidence();
  gameStarted = true;
  keys.clear();
  $('start-screen').classList.remove('active');
  enterZone('road', [0, 0, 29]);
  startIntroV6();
  $('hud').classList.remove('hidden-hud');
  $('hud').classList.add('intro');
  audio.playMusic('mysterious', { loop: true, fadeIn: 2.2 });
  audio.start().catch(() => {});
  requestMouseLock();
}
$('start-button').addEventListener('click', startGame);
// ---- Settings panel and difficulty picker ----
function renderDifficulty() {
  const pick = $('difficulty-pick'); pick.innerHTML = '';
  DIFFICULTY_INFO.forEach((d, i) => {
    const b = document.createElement('button'); b.textContent = d.name; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(SETTINGS.difficulty === i));
    if (SETTINGS.difficulty === i) b.classList.add('selected');
    b.addEventListener('click', () => { SETTINGS.difficulty = i; saveSettings(); renderDifficulty(); });
    pick.appendChild(b);
  });
  $('difficulty-text').textContent = DIFFICULTY_INFO[SETTINGS.difficulty].text;
  $('settings-difficulty').textContent = `DIFFICULTY: ${DIFFICULTY_INFO[SETTINGS.difficulty].name} — ${DIFFICULTY_INFO[SETTINGS.difficulty].text}`;
}
function bindSlider(key, fmt) {
  const input = $(`set-${key}`), out = $(`out-${key}`);
  input.value = SETTINGS[key]; out.textContent = fmt(SETTINGS[key]);
  input.addEventListener('input', () => { SETTINGS[key] = Number(input.value); out.textContent = fmt(SETTINGS[key]); saveSettings(); audio?.applyVolumes(); if (key === 'music' && !gameStarted) audio?.playTitleMusic(); });
}
const pct = v => `${Math.round(v * 100)}%`;
{ const a = $('set-assist'), o = $('out-assist'); if (a) { a.checked = !!SETTINGS.assist; o.textContent = a.checked ? 'ON' : 'OFF'; a.addEventListener('change', () => { SETTINGS.assist = a.checked; o.textContent = a.checked ? 'ON' : 'OFF'; saveSettings(); applyHouseHand(); updateMissions(); }); } }
bindSlider('master', pct); bindSlider('music', pct); bindSlider('sfx', pct); bindSlider('sens', v => `${v.toFixed(2)}×`); bindSlider('fps', v => ['30', '60', 'AS THE SCREEN'][v]);
renderDifficulty();
function openSettings() { if (journalOpen || gameEnded && gameStarted) return; settingsOpen = true; keys.clear(); controls.unlock(); $('settings').classList.add('active'); }
function closeSettings() { settingsOpen = false; $('settings').classList.remove('active'); if (gameStarted && !gameEnded && !dialogueOpen) requestMouseLock(); }
$('settings-button').addEventListener('click', () => settingsOpen ? closeSettings() : openSettings());
$('settings-close').addEventListener('click', closeSettings);
$('start-settings').addEventListener('click', openSettings);
{ const b = $('view-toggle'); const cur = () => { try { return localStorage.getItem('epi-view') !== 'first'; } catch (e) { return true; } }; if (b) { const lab = () => { b.textContent = 'VIEW: ' + (cur() ? 'THIRD PERSON' : 'FIRST PERSON'); }; lab(); b.addEventListener('click', () => { const on = !cur(); try { localStorage.setItem('epi-view', on ? 'third' : 'first'); } catch (e) {} if (emptying) emptying.TP.on = on; lab(); }); } }
{ const b = $('lowstrain-toggle'); if (b) { b.textContent = 'LOW STRAIN MODE: ' + (LOW_STRAIN ? 'ON' : 'OFF'); b.addEventListener('click', () => { try { localStorage.setItem('epi-lowstrain', LOW_STRAIN ? '0' : '1'); } catch (e) {} location.reload(); }); } }
$('journal-button').addEventListener('click', openJournal);
$('notebook-button')?.addEventListener('click', () => nbUI?.toggle(true));
$('journal-close').addEventListener('click', closeJournal);
$('sound-button').addEventListener('click', () => audio.toggle());
$('return-button').addEventListener('click', () => { clearSavedEvidence(); location.reload(); });
$('cometo-death').addEventListener('click', () => comeTo()); $('cometo-ending').addEventListener('click', () => comeTo());
$('retry-button').addEventListener('click',()=>{ clearSavedEvidence(); location.reload(); });
$('ending-fill').addEventListener('click',()=>finaleThenV6('fill'));
$('ending-expose').addEventListener('click',()=>finaleThenV6('expose'));
$('ending-preserve').addEventListener('click',()=>finaleThenV6('preserve'));
$('ending-testimony').addEventListener('click',()=>finaleThenV6('testimony'));
controls.addEventListener('unlock', () => {
  fallbackLookDragging = false;
  if (gameStarted && !dialogueOpen && !journalOpen && !gameEnded) $('prompt').classList.remove('visible');
});
document.addEventListener('pointerlockerror', () => {
  if (playerInputEnabled()) showToast('MOUSE LOCK UNAVAILABLE — WASD WORKS, DRAG TO LOOK.');
});

window.addEventListener('mousedown', (e) => { if (e.button === 2 && playerInputEnabled()) rightMouse = true; });
window.addEventListener('mouseup', (e) => { if (e.button === 2) rightMouse = false; });
window.addEventListener('contextmenu', (e) => { if (gameStarted) e.preventDefault(); });
const movementCodes = new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight']);
window.addEventListener('keydown', (e) => {
  if (playerInputEnabled() && movementCodes.has(e.code)) e.preventDefault();
  keys.add(e.code);
  if (PERIL.reflex && !e.repeat && gameStarted && !gameEnded && reflexKey(e.code)) { e.preventDefault(); return; }
  if (docOpen) { if (!e.repeat && ['KeyE', 'Escape', 'Enter', 'Space', 'NumpadEnter'].includes(e.code)) { e.preventDefault(); closeDocument(); } return; }
  if (nbUI?.open) { if (!e.repeat && nbUI.key(e.code)) e.preventDefault(); return; }
  if (e.code === 'KeyN' && !e.repeat && gameStarted && !gameEnded) { e.preventDefault(); nbUI?.toggle(true); return; }
  if (e.code === 'KeyL' && !e.repeat && gameStarted && !gameEnded && !dialogueOpen && !journalOpen && !settingsOpen && discman?.key(e.code)) { e.preventDefault(); return; }
  if (e.code === 'KeyE' && !e.repeat && WARD.inside && playerInputEnabled() && wardrobeKey()) { e.preventDefault(); return; }
  if (gameStarted && !gameEnded && !e.repeat && emptying?.onKey(e.code)) { e.preventDefault(); return; }
  if (e.code === 'KeyV' && !e.repeat && gameStarted && !gameEnded && emptying && !WARD.inside) emptying.setThird(!emptying.third);
  if (gameStarted && !gameEnded && society && !e.repeat && !dialogueOpen && !journalOpen && !settingsOpen && !bench && society.onKey(e.code)) { e.preventDefault(); return; }
  if ((e.code === 'Enter' || e.code === 'NumpadEnter') && !e.repeat && !dialogueOpen && !society?.S?.ui && performance.now() < LINES.until) { LINES.until = 0; clearTimeout(LINES.timer); pumpLines(); }
  if (e.code === 'KeyF' && !e.repeat && playerInputEnabled()) toggleFlashlight();
  if (e.code === 'KeyQ' && !e.repeat && gameStarted && !gameEnded) { recallNotebook(); }
  if (e.code === 'KeyM' && !e.repeat) audio.toggle();
  if (e.code === 'KeyP' && !e.repeat) { settingsOpen ? closeSettings() : openSettings(); }
  if (e.code === 'Space' && !e.repeat && storyScene && storyScene.skippable !== false && storyScene.type !== 'hold') { e.preventDefault(); skipStoryScene(); }
  if (e.code === 'Tab' && bench) { e.preventDefault(); return; }
  if (e.code === 'Tab' && !e.repeat && !listeningPending) { e.preventDefault(); journalOpen ? closeJournal() : openJournal(); }
  if (e.code === 'KeyE' && playerInputEnabled() && activeTarget) inspectTarget(activeTarget);
  if (dialogueOpen && (e.code === 'Digit1' || e.code === 'Digit2')) $('dialogue-options').querySelectorAll('button')[Number(e.code.slice(-1)) - 1]?.click();
  // Escape exits Pointer Lock at browser level. Do not request it again in the same key event;
  // the canvas click handler will reacquire it on the next deliberate click.
  if (bench && e.code === 'Escape') { e.preventDefault(); if (bench.stage === 'done') closeBench(); return; }
  if (dialogueOpen && e.code === 'Escape') { e.preventDefault(); closeDialogue(false); }
});
window.addEventListener('keyup', e => {keys.delete(e.code);if(e.code==='KeyQ')hiddenBreath=false;});
window.addEventListener('blur', () => { keys.clear(); hiddenBreath = false; fallbackLookDragging = false; });

// Mouse-look fallback: hold the mouse button and drag over the scene if the
// browser refuses Pointer Lock. Keyboard movement works with or without it.
let fallbackLookDragging = false;
let fallbackPointerX = 0;
let fallbackPointerY = 0;
canvas.addEventListener('pointerdown', (e) => {
  if (!playerInputEnabled() || controls.isLocked) return;
  fallbackLookDragging = true;
  fallbackPointerX = e.clientX;
  fallbackPointerY = e.clientY;
  try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
});
window.addEventListener('pointermove', (e) => {
  if (!fallbackLookDragging || controls.isLocked || !playerInputEnabled()) return;
  const dx = e.clientX - fallbackPointerX;
  const dy = e.clientY - fallbackPointerY;
  fallbackPointerX = e.clientX;
  fallbackPointerY = e.clientY;
  look.yaw += dx * .0024 * SETTINGS.sens;
  look.pitch += dy * .0024 * SETTINGS.sens;
});
window.addEventListener('pointerup', () => { fallbackLookDragging = false; });
window.addEventListener('pointercancel', () => { fallbackLookDragging = false; });
canvas.addEventListener('click', () => {
  if (playerInputEnabled() && !controls.isLocked) requestMouseLock();
});
canvas.addEventListener('contextmenu', (e) => { if (gameStarted) e.preventDefault(); });

// -----------------------------------------------------------------------------
// Ambient motion and render loop
// -----------------------------------------------------------------------------

// =============================================================================
// v3.2: lamps and candles, distant rituals, windows, looks, digging, missions,
// the approaching Il Primo, dialogue consequences, chapter cards, lens and zoom.
// =============================================================================
function addCandle(group, x, y, z, lit = true, interactive = false) {
  const root = new THREE.Group(); root.position.set(x, y, z); group.add(root);
  const wax = new THREE.Mesh(new THREE.CylinderGeometry(.03, .036, .2, 8), mat(0xd9d0b4, .8)); wax.position.y = .1; root.add(wax);
  const flame = new THREE.Mesh(new THREE.SphereGeometry(.024, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffc46a }));
  flame.scale.set(1, 1.7, 1); flame.position.y = .23; root.add(flame);
  const light = new THREE.PointLight(0xffa24a, lit ? .9 : 0, 4.2, 2); light.position.set(0, .3, 0); root.add(light);
  const c={root,wax,flame,light,lit,destroyed:false,base:.9,phase:Math.random()*9};
  candles.push(c);
  if (interactive) {
    const entry = { id: `candle_${x}_${z}`, type: 'candle', object: root, point: root.position, radius: 2.1, prompt: '[ E ] LIGHT THE CANDLE', candle: c };
    c.entry = entry; group.userData.interactables.push(entry);
  }
  return c;
}
function updateCandles(t) {
  for (const c of candles) {
    if (!c.lit) { c.light.intensity = 0; c.flame.visible = false; continue; }
    c.flame.visible = true;
    const v = .78 + .22 * Math.sin(t * .011 + c.phase) + .12 * Math.sin(t * .037 + c.phase * 2.3) + (Math.random() - .5) * .12;
    c.light.intensity = c.base * Math.max(.2, v);
    c.flame.scale.set(1 + (v - .8) * .3, 1.7 + (v - .8) * .6, 1);
  }
}
function refreshCandlePrompts(){candles.forEach(c=>{for(const z of Object.values(zones)){const entry=z.interactables.find(item=>item.type==='candle'&&item.candle===c);if(entry)entry.prompt='[ E ] LIGHT THE CANDLE';}});}
function lightCandle(c){
 if(!c||c.lit)return;
 c.lit=true;candlesLit=Math.min(3,candlesLit+1);glitchPulse=Math.max(glitchPulse,.3);audio?.stinger(.3);
 showToast('ALTAR CANDLES LIT: '+candlesLit+' / 3');
 if(candlesLit>=3&&!storyFlags.has('altar-lit')){
   storyFlags.add('altar-lit');storyFlags.add('primo-alerted');storyFlags.add('cemetery-bait');
   fear=Math.min(1,fear+.20);audio?.killSting();audio?.mechanicalEvent('bell');
   if(storyRef.cemeteryShooter)storyRef.cemeteryShooter.visible=true;
   storyLine(storyFlags.has('primo-gone')?'(From the sacristy, his voice. The sacristy is empty.) The cemetery by the factories. The missing name is there.':'Il Primo: Go to the cemetery beside the industries. The missing name is waiting there.');
   placeStalker(currentZone);
 }
 updateMissions();
}

// A wall with real openings. axis 'x' runs along x at z=pos; axis 'z' runs along z at x=pos.
function addWindowedWall(group, axis, pos, a, b, height, thick, m, windows) {
  const put = (u0, u1, y0, y1) => {
    const len = u1 - u0; if (len <= .01 || y1 - y0 <= .01) return;
    const cu = (u0 + u1) / 2, cy = (y0 + y1) / 2;
    if (axis === 'x') addBox(group, cu, cy, pos, len, y1 - y0, thick, m);
    else addBox(group, pos, cy, cu, thick, y1 - y0, len, m);
  };
  let u = a;
  for (const w of windows.slice().sort((p, q) => p.at - q.at)) {
    const w0 = w.at - w.w / 2, w1 = w.at + w.w / 2;
    put(u, w0, 0, height); put(w0, w1, 0, w.y); put(w0, w1, w.y + w.h, height);
    u = w1;
  }
  put(u, b, 0, height);
}
// Tableau seen through a window: a fire, a ring of figures and a gallows with a swinging body.
function addDistantRitual(group, x, z) {
  const root = new THREE.Group(); root.position.set(x, 0, z); group.add(root);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(9, 20), mat(0x1c1d19, 1)); ground.rotation.x = -Math.PI / 2; ground.position.y = .01; root.add(ground);
  const fire = new THREE.Mesh(new THREE.SphereGeometry(.7, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff7a24 }));
  fire.position.y = .6; fire.scale.set(1, 1.6, 1); root.add(fire);
  const figures = [];
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2, r = 2.6 + (i % 2) * .4;
    const f = new THREE.Group(); f.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); f.rotation.y = a + Math.PI;
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(.28, .9, 4, 8), mat(0x0c0c0b, 1)); body.position.y = 1.0; f.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(.2, 10, 8), mat(0x0c0c0b, 1)); head.position.y = 1.8; f.add(head);
    root.add(f); figures.push(f);
  }
  const beamM = mat(0x17140f, 1);
  const post1 = new THREE.Mesh(new THREE.BoxGeometry(.18, 4.2, .18), beamM); post1.position.set(-6, 2.1, -6); root.add(post1);
  const post2 = new THREE.Mesh(new THREE.BoxGeometry(.18, 4.2, .18), beamM); post2.position.set(-3, 2.1, -6); root.add(post2);
  const beam = new THREE.Mesh(new THREE.BoxGeometry(3.4, .18, .18), beamM); beam.position.set(-4.5, 4.1, -6); root.add(beam);
  const hung = new THREE.Group(); hung.position.set(-4.5, 4.0, -6); root.add(hung);
  const hbody = new THREE.Mesh(new THREE.CapsuleGeometry(.24, .95, 4, 8), mat(0x0a0908, 1)); hbody.position.y = -1.0; hung.add(hbody);
  const hhead = new THREE.Mesh(new THREE.SphereGeometry(.19, 10, 8), mat(0x0a0908, 1)); hhead.position.y = -2.0; hung.add(hhead);
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.3, 2.45, 48), new THREE.MeshBasicMaterial({ color: 0x7a1a12, transparent: true, opacity: .5 }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = .02; root.add(ring);
  makeEmitter(root, 0, .3, 0, 'fire'); makeEmitter(root, 0, .9, 0, 'smoke');
  rituals.push({ root, fire, figures, hung, phase: Math.random() * 6 });
  return root;
}
function updateRituals(t) {
  for (const r of rituals) {
    r.fire.scale.set(1 + .14 * Math.sin(t * .011 + r.phase), 1.6 + .25 * Math.sin(t * .017 + r.phase), 1 + .14 * Math.cos(t * .013 + r.phase));
    r.figures.forEach((f, i) => { f.rotation.z = Math.sin(t * .0009 + i + r.phase) * .05; });
    r.hung.rotation.z = Math.sin(t * .0013 + r.phase) * .12;
    r.hung.rotation.x = Math.sin(t * .0007 + r.phase) * .05;
  }
}
function addLook(group, x, y, z, title, text, radius = 2.4) {
  const marker = new THREE.Mesh(new THREE.SphereGeometry(.14, 8, 6), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  marker.position.set(x, y, z); group.add(marker);
  const entry = { id: `look_${title.toLowerCase().replace(/\W/g, '_')}`, type: 'look', object: marker, point: marker.position, radius, prompt: '[ E ] LOOK CLOSER', title, text };
  group.userData.interactables.push(entry); return entry;
}
function showLook(item) {
  zoomPulse = 2.4;
  $('speaker').textContent = item.title.toUpperCase(); $('subtitle').textContent = item.text;
  $('dialogue-options').innerHTML = ''; $('subtitle-wrap').classList.add('visible');
  clearTimeout(narrationTimer);
  // the room's chatter waits until this has been read, and the gossip in the queue is let go
  LINES.queue = LINES.queue.filter(q => q.prio !== 1); LINES.until = Math.max(LINES.until, performance.now() + Math.max(4500, readMs(item.text))); LINES.curPrio = 3; clearTimeout(LINES.timer); LINES.timer = setTimeout(pumpLines, LINES.until - performance.now());
  narrationTimer = setTimeout(() => { if (!dialogueOpen && !LINES.queue.length) $('subtitle-wrap').classList.remove('visible'); }, Math.max(7000, readMs(item.text)));
}
function addTool(group, x, z, id, title, text) {
  const root = new THREE.Group(); root.position.set(x, 0, z); group.add(root);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1.2, 6), mat(0x4a3424)); handle.rotation.z = Math.PI / 2; handle.position.y = .08; root.add(handle);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(.28, .02, .34), mat(0x6e6e68, .4)); blade.position.set(.66, .08, 0); root.add(blade);
  const entry = { id: `tool_${id}`, type: 'tool', tool: id, object: root, point: root.position, radius: 2.0, prompt: `[ E ] TAKE — ${title.toUpperCase()}`, title, text };
  group.userData.interactables.push(entry); return entry;
}
function addDigSite(group, x, z) {
  const root = new THREE.Group(); root.position.set(x, 0, z); group.add(root);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.22, .34, 3.4, 8), mat(0x2b2118, 1)); trunk.position.y = 1.7; root.add(trunk);
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * Math.PI * 2;
    const br = new THREE.Mesh(new THREE.CylinderGeometry(.025, .05, 3.2, 4), mat(0x3a3a2a, 1));
    br.position.set(Math.sin(a) * 1.3, 2.4, Math.cos(a) * 1.3); br.rotation.set(Math.cos(a) * .9, 0, -Math.sin(a) * .9); root.add(br);
  }
  const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), mat(0x2e2419, 1)); mound.scale.set(1.05, .12, .62); mound.position.set(.5, .04, 1.9); root.add(mound);
  const cross = new THREE.Mesh(new THREE.BoxGeometry(.08, .9, .08), mat(0x4a3420, 1)); cross.position.set(.5, .48, 1.9); root.add(cross);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(.5, .08, .08), mat(0x4a3420, 1)); bar.position.set(.5, .62, 1.9); root.add(bar);
  return { id: 'dig_grave', type: 'dig', object: root, point: new THREE.Vector3(x + .5, .3, z + 1.9), radius: 2.6, prompt: '[ E ] HOLD — DIG' };
}
function digAvailable() { return tools.has('shovel') && storyFlags.has('heard-dario-plan') && !digDone; }
function syncDigSite() {
  if (!digEntry) return;
  const list = zones.road.interactables; const has = list.includes(digEntry);
  if (digAvailable() && !has) list.push(digEntry);
  if (!digAvailable() && has) list.splice(list.indexOf(digEntry), 1);
}
function updateDig(dt) {
  syncDigSite();
  if (!digEntry) return;
  const digging = activeTarget === digEntry && keys.has('KeyE') && playerInputEnabled() && digAvailable();
  digProgress = digging ? Math.min(1, digProgress + dt / 4.5) : Math.max(0, digProgress - dt * .6);
  if (activeTarget === digEntry) digEntry.prompt = digProgress > 0 ? `[ E ] DIGGING… ${Math.round(digProgress * 100)}%` : '[ E ] HOLD — DIG';
  if (digging && digProgress >= 1 && !digDone) { digDone = true; completeDig(); }
}
function completeDig() {
  storyFlags.add('grave-revealed');
  journal.push({id:'grave-name',title:'The Name on the Cross',description:'Beneath the disturbed earth is a metal case. Inside, a sheet bearing one name: Aurelio, choir director. Beside it, a date and a single word: removed. The tape is missing. Perhaps it was never played.',kind:'document',zone:'road'});
  updateJournalCount(); syncDigSite();
  showToast('THERE IS A NAME UNDER THE EARTH. IT IS NOT A SINGER’S NAME.');
  audio.killSting(); glitchPulse = Math.max(glitchPulse, 1.1);
  updateMissions();
  if (grave.group) startGraveScene();
}
function buildStoryExtras() {
  buildRoadV6();
  buildPastoraleZone();
  buildAtmosphere();
  buildStory();
  buildCinematicExtras();
  digEntry = addDigSite(zones.road.group, -22, 18);
  const shovel=addTool(zones.ruin.group,4.2,-4.6,'shovel','Shovel','The handle is damp and smooth, as if many hands have gripped it in the dark.');shovel.requiresFlag='heard-dario-plan';shovel.blockedHint='Listen through the thin wall before taking the shovel.';
  syncDigSite();
}
// The approaching Il Primo: he walks toward you whenever you are not looking at him.
function stalkerEligible(name) {
  if (!['home', 'church', 'ruin', 'abattoir', 'cellar'].includes(name)) return false;
  if (storyFlags.has('porch-primo-gone') && (name === 'abattoir' || difficultyTier() >= 2)) return true;
  return collected.size >= 3 || storyFlags.has('primo-alerted');
}
function makeStalker() {
  const g = new THREE.Group();
  const coat = new THREE.Mesh(new THREE.CapsuleGeometry(.36, 1.3, 6, 12), mat(0x050505, 1)); coat.position.y = 1.25; coat.scale.set(1, 1.1, .8); g.add(coat);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.22, 16, 12), headMaterial()); head.scale.set(.82, 1.5, .9); head.position.y = 2.55; g.add(head);
  const eyeM = new THREE.MeshStandardMaterial({ color: 0xd9d2b4, emissive: 0xd9d2b4, emissiveIntensity: 1.2 });
  [-.08, .08].forEach(x => { const e = new THREE.Mesh(new THREE.SphereGeometry(.024, 8, 6), eyeM); e.position.set(x, 2.6, .2); g.add(e); });
  [-1, 1].forEach(s => { const arm = new THREE.Mesh(new THREE.CapsuleGeometry(.07, 1.25, 4, 8), mat(0x0a0a09, .9)); arm.position.set(s * .44, 1.2, .1); arm.rotation.z = s * .12; g.add(arm); });
  return g;
}
function placeStalkerOld(name) {
  storyFlags.add(`visited-${name}`);
  if (noEnemies() || !stalkerEligible(name)) { if (stalker) stalker.visible = false; stalkerZone = null; presence = 0; nearFlag = false; return; }
  if (!stalker) stalker = makeStalker();
  const z = zones[name];
  if (stalker.parent !== z.group) { if (stalker.parent) stalker.parent.remove(stalker); z.group.add(stalker); }
  const b = z.bounds, sp = z.spawn;
  const corners = [[b.minX + 1.2, b.minZ + 1.2], [b.maxX - 1.2, b.minZ + 1.2], [b.minX + 1.2, b.maxZ - 1.2], [b.maxX - 1.2, b.maxZ - 1.2]];
  corners.sort((p, q) => Math.hypot(q[0] - sp.x, q[1] - sp.z) - Math.hypot(p[0] - sp.x, p[1] - sp.z));
  stalker.position.set(corners[0][0], 0, corners[0][1]);
  stalker.visible = true; stalkerZone = name; presenceWarned = false; presence = 0;
}
function updatePresenceOld(dt, t) {
  if (noEnemies()) { if (stalker) stalker.visible = false; presence = 0; nearFlag = false; return; }
  const active = stalker && stalker.visible && stalkerZone === currentZone && gameStarted && !gameEnded && !listeningPending && !cultFateActive && !dialogueOpen && !journalOpen;
  if (!active) { presence = Math.max(0, presence - dt * .8); return; }
  const p = playerAnchor.position;
  const dx = stalker.position.x - p.x, dz = stalker.position.z - p.z, dist = Math.hypot(dx, dz) || .001;
  // Static-enemy test mode: Il Primo remains fixed at his room-entry position.
  // Keep the proximity atmosphere, warning, and contact check without pursuit.
  stalker.rotation.z = 0;
  const target = THREE.MathUtils.clamp(1 - (dist - 1.2) / 8, 0, 1);
  presence += (target - presence) * Math.min(1, dt * 1.6);
  if (presence > .5 && !nearFlag) { nearFlag = true; audio.stinger(1); glitchPulse = Math.max(glitchPulse, .8); }
  if (presence < .3) nearFlag = false;
  const lean = houseLean(), warnAt = lean > 1 ? 4.4 : lean < -1 ? 2.2 : 2.9;
  if (dist < warnAt && !presenceWarned) { presenceWarned = true; showToast(lean > 1 ? 'SOMEONE WHISPERS FROM THE NEXT ROOM: HE IS NEAR. KEEP STILL. DO NOT WATCH HIM COME.' : lean < -1 ? 'NOBODY WARNS YOU. THE KNOCKING HAS STOPPED BEING POLITE.' : 'DO NOT TURN AROUND. HE IS NEAR. DO NOT WATCH HIM APPROACH.'); }
  if (presence > .3) { beatTimer -= dt; if (beatTimer <= 0) { audio.knock(); beatTimer = 1.1 - presence * .6; } }
}
// Missions: the first unfinished one whose prerequisites are met is shown in the objective panel.
const MISSIONS=[
 {id:'house',text:'Walk up the lane to the farmhouse porch. A man is waiting under the lamp.',done:()=>storyFlags.has('visited-home')},
 {id:'home-talk',text:'Speak with Ines (by the dining table) and Ottavio (at the harpsichord). What they know is not written down.',when:()=>storyFlags.has('visited-home'),done:()=>storyFlags.has('talked-ines')&&storyFlags.has('talked-ottavio')},
 {id:'wall',text:'Voices behind the kitchen wall, by the dresser and the crack in the plaster. Press your ear to it.',when:()=>storyFlags.has('talked-ines')&&storyFlags.has('talked-ottavio'),done:()=>storyFlags.has('heard-dario-plan')},
 {id:'dario-mass',text:'Go to the church. Dario’s Mass begins after vespers.',when:()=>storyFlags.has('heard-dario-plan'),done:()=>storyFlags.has('station-dario')},
 {id:'shovel',text:'Find a shovel in the empty house, beside the television.',when:()=>storyFlags.has('heard-dario-plan'),done:()=>tools.has('shovel')},
 {id:'grave',text:'Dig beneath the willow. Hold E until the earth gives way.',when:()=>tools.has('shovel'),done:()=>storyFlags.has('grave-revealed')},
 {id:'widow',text:'Question the Widow in the ruined house about the 1977 recording.',when:()=>storyFlags.has('grave-revealed'),done:()=>storyFlags.has('talked-widow')},
 {id:'remo',text:'Speak with Don Remo in the church. Ask him why he still wears the collar.',when:()=>collected.size>=2,done:()=>storyFlags.has('talked-remo')},
 {id:'candles',text:'Light all three altar candles. The flames are part of the way forward.',when:()=>collected.size>=2,done:()=>storyFlags.has('altar-lit')},
 {id:'cemetery',text:'Il Primo wants you in the cemetery east of the road, past the signpost, by the factory. Red grave lights mark the way. Something glints on the factory roof.',when:()=>storyFlags.has('cemetery-bait'),done:()=>storyFlags.has('cemetery-shot')},
  {id:'pino-field',text:'Follow Pino into the wheat field. The combine is still running.',when:()=>storyFlags.has('pino-sent'),done:()=>storyFlags.has('pino-collapsed')},
  {id:'bell-rope',text:'Go to the bell rope in the church nave. Il Primo says your hands are steady.',when:()=>storyFlags.has('station-dario')&&storyFlags.has('talked-remo'),done:()=>storyFlags.has('dario-bell-death')},
  {id:'pastorale',text:'After the forest, follow the waterline and recover three pastoral intervals.',when:()=>storyFlags.has('escaped-forest'),done:()=>storyFlags.has('pastorale-complete')},
  {id:'carcasses',text:'Inspect the suspended carcasses. Decide whether to release them or leave them hanging.',when:()=>currentZone==='abattoir',done:()=>storyFlags.has('carcasses-decided')}
];
// v51 — the objective panel always names the next thing that is actually blocking the game: the steps
// of the one road to the record, in order, each checked against what has already happened (in whatever
// order it happened). Inside a phase where several things can be done in any order, the one in the room
// Tobia is standing in comes first. Things under way (a scene, a mission in progress) come before all.
const WHERE={home:'IN THE FARMHOUSE',road:'ON THE ROAD',church:'IN THE CHURCH',ruin:'IN THE EMPTY HOUSE',abattoir:'IN THE SLAUGHTERHOUSE (THE HOUSE OF BEASTS, EAST ALONG THE BOARDWALK)',cellar:'IN THE CELLAR (THE KITCHEN HATCH IN THE FARMHOUSE)',darkroom:'IN THE DARK ROOM (THE SIDE DOOR IN THE CELLAR)'};
const GO={home:'GO TO THE FARMHOUSE',road:'GO OUT TO THE ROAD',church:'GO TO THE CHURCH',ruin:'GO TO THE EMPTY HOUSE',abattoir:'GO TO THE SLAUGHTERHOUSE — EAST ALONG THE BOARDWALK',cellar:'GO DOWN TO THE CELLAR — THE KITCHEN HATCH IN THE FARMHOUSE',darkroom:'GO TO THE DARK ROOM — THE SIDE DOOR IN THE CELLAR'};
const has=(f)=>storyFlags.has(f), got=(id)=>collected.has(id);
function clueStep(id,zoneName,talkFlag,talkText,text){return[
  ...(talkFlag?[{id:'talk-'+id,zone:zoneName,done:()=>has(talkFlag)||got(id),text:talkText}]:[]),
  {id:'clue-'+id,zone:zoneName,done:()=>got(id),text}];}
// v60 — the one road, in the order of STORY.md: the porch and the table; the knife and the tape; the empty
// chair; out to look for him (the road, the church, the Widow's); the archive under the house; the ditch; the
// hospital; the ledger and the hooks; the platter. Things already done in another order still count.
function missionSteps(){
  const R=emptying?.RITE||{}, clipping=(phase)=>clueStep('clipping','road',null,'','THE MAILBOX BY THE ROAD: A NEWSPAPER FROM 1977.').map(o=>({...o,phase}));
  return [
    // the road in: the newspaper, the shrine, the man on the porch. Once her lamp is lit the porch comes first; a
    // newspaper left behind is asked for again in Act II
    ...(has('santella-road')||has('visited-home')?[]:[...clipping(0),{phase:0,id:'santella-road',zone:'road',done:()=>has('santella-road'),text:'THE SANTELLA ON THE LEFT SIDE OF THE ROAD, PAST THE MAILBOX. HER LAMP IS GOING OUT. LIGHT IT.'}]),
    {phase:0,id:'house',zone:'road',done:()=>has('visited-home'),text:'WALK UP THE LANE TO THE FARMHOUSE PORCH. A MAN IS WAITING UNDER THE LAMP.'},
    ...(has('santella-road')&&!has('visited-home')?clipping(0):[]),
    // Act I — the fourteenth place: what the house is
    ...clueStep('list','home','talked-ines','SPEAK WITH INES, BY THE DINING TABLE.','TAKE THE SEATING LIST FROM THE TABLE.').map(o=>({...o,phase:1})),
    ...clueStep('fork','home','talked-ottavio','SPEAK WITH OTTAVIO, AT THE HARPSICHORD.','TAKE THE TUNING FORK FROM THE SIDE TABLE.').map(o=>({...o,phase:1})),
    ...clueStep('beam','home',null,'','LOOK AT THE CARVED BEAM ON THE FLOOR BY THE TABLE.').map(o=>({...o,phase:1})),
    {phase:2,id:'house-game',zone:'home',done:()=>!!R.gameDone,text:'SIT AT THE TABLE AND WAIT. DARIO HAS BROUGHT A TAPE RECORDER.'},
    {phase:3,id:'empty-chair',zone:'home',done:()=>has('doubt-answered'),text:has('primo-gone')?'GO BACK TO THE TABLE. THEY ARE LOOKING AT HIS CHAIR.':'SIT AT THE TABLE. IL PRIMO IS STANDING UP.'},
    {phase:3,id:'porch',zone:'road',done:()=>has('primo-gone')&&has('porch-watch')&&has('prints-end'),text:'HE WENT OUT FOR A SMOKE. LOOK AT THE PORCH: '+(has('porch-watch')?'':'THE TABLE, ')+'THE STEP, THE WET FOOTPRINTS. FOLLOW THEM TO WHERE THEY STOP.'},
    // Act II — the house without him: where did he go?
    ...(has('visited-home')?clipping(4):[]),
    ...clueStep('mass','church','talked-remo','SPEAK WITH DON REMO.','READ THE MASS REGISTER ON THE LECTERN.').map(o=>({...o,phase:4})),
    {phase:4,id:'candles',zone:'church',done:()=>has('altar-lit'),text:'LIGHT THE THREE CANDLES ON THE ALTAR ('+candlesLit+' / 3). THEY OPEN THE SIDE DOOR UNDER THE HOUSE.'},
    ...clueStep('photo','ruin','talked-widow','SPEAK WITH THE WIDOW.','TAKE THE BURNED PHOTOGRAPH FROM THE TABLE.').map(o=>({...o,phase:4})),
    ...clueStep('voicemail','ruin','talked-widow','SPEAK WITH THE WIDOW.','TAKE THE CD PLAYER FROM THE WIDOW’S TABLE.').map(o=>({...o,phase:4})),
    {phase:5,id:'darkroom',zone:'darkroom',done:()=>has('darkroom-cleared'),text:'SEARCH HIS ARCHIVE — '+darkroomFindCount()+' / 6 RECORDS FOUND. LISTEN FOR THE HATCH.'},
    {phase:6,id:'house-canal',zone:'road',done:()=>!!R.canalDone,text:'THE DITCH ACROSS THE FIELD TO THE SOUTH-WEST, UNDER THE BIG POPLAR. LOOK INTO THE WATER BY THE WHITE STAKE.'},
    {phase:7,id:'house-hospital',zone:'home',done:()=>!!(R.hospitalDone&&R.hospital?.driven&&R.hospital?.phase!=='report-due'),text:'GO BACK TO THE HOUSE. SOMEBODY IS NOT WELL.'},
    {phase:3,id:'porch',zone:'road',done:()=>has('primo-gone')&&has('porch-watch')&&has('prints-end'),text:'HE WENT OUT FOR A SMOKE. LOOK AT THE PORCH: '+(has('porch-watch')?'':'THE TABLE, ')+'THE STEP, THE WET FOOTPRINTS. FOLLOW THEM TO WHERE THEY STOP.'},
    // Act III — the ledger
    {phase:8,id:'clue-butcher-ledger',zone:'abattoir',done:()=>got('butcher-ledger'),text:'THE SLAUGHTERHOUSE. ON THE TABLE BY THE NORTH-WEST WALL: A LEDGER.'},
    {phase:8.5,id:'service',zone:'church',done:()=>has('service-seen')||has('church-collapsed')||!!R.plugsDone,text:'THE CHURCH WINDOWS ARE LIT. NOBODY SAID ANYTHING ABOUT A SERVICE.'},
    {phase:9,id:'house-plugs',zone:'home',done:()=>!!R.plugsDone,text:'GO BACK TO THE TABLE. LISTEN TO THE ROOM.'},
    {phase:10,id:'listen',zone:'cellar',done:()=>has('listened-to-white'),text:'THE BLACK PLATTER. PRESS E TO LISTEN TO THE WHITE.'}
  ];
}
// v59: the step itself (for the notebook), not only its words
function currentStep(){
  if(!gameStarted||gameEnded)return null;
  // under way: the wardrobe, then whatever the house has started
  const I=society?._intruderNow?.();
  if(I&&I.v50&&currentZone==='darkroom'&&!['gone','rush','killing'].includes(I.phase))return{id:'ward',urgent:true,text:wardHidden()?'KEEP STILL. DO NOT COME OUT WHILE YOU CAN STILL HEAR HIS STEPS — EVEN ABOVE YOU.':'HIDE: THE WARDROBE BY THE STEPS. GET IN (E), PULL THE DOORS SHUT (E), TORCH OFF (F).'};
  const u=emptying?.urgent?.();if(u)return{id:'urgent',urgent:true,text:u};
  const steps=missionSteps().filter(st=>!st.done());if(!steps.length)return null;
  const phase=steps[0].phase,now=steps.filter(st=>st.phase===phase);
  const NEAR={cellar:['darkroom','home'],darkroom:['cellar'],home:['cellar','road'],church:['road'],ruin:['road'],abattoir:['road'],road:['home','church','ruin']};
  const st=now.find(x=>x.zone===currentZone)||now.find(x=>(NEAR[currentZone]||[]).includes(x.zone))||now[0];
  let text;
  if(st.zone===currentZone)text=st.text;
  // the dark room is reached through the cellar: say it in two steps
  else if(st.zone==='darkroom'&&currentZone==='cellar')text='THE SIDE DOOR IS OPEN. '+st.text;
  else text=/^GO /.test(st.text)?st.text:GO[st.zone]+'. '+st.text;   // the step already says where to go
  return{id:st.id,zone:st.zone,text,ids:now.map(x=>x.id)};
}
function currentMissionText(){const s=currentStep();return s?s.text:null;}
function missionsLeft(){return missionSteps().filter(st=>!st.done()).length;}
// v68: the corner of the screen always says what is next, in Tobia's own words; the notebook has the rest
function nextLine(st) {
  const n = notebook.LEADS?.[st.id]?.n || { 'empty-chair': has('primo-gone') ? 'the table — they are all looking at his chair' : 'the table — Il Primo is standing up', porch: 'the porch — he went out for a smoke. The watch, the step, the wet footprints' }[st.id];
  if (!n) return nbUI.hud();
  if (st.id === 'darkroom' && currentZone === 'darkroom') return darkroomFindCount() ? 'His archive. Look for the rest.' : 'His archive. Look at everything.';
  return n[0].toUpperCase() + n.slice(1) + '.';
}
let missionsPrimed = false, missionTick = 0; const seenSteps = new Set();
// v70: everything about progress is in the notebook. The night keeps its own list (a step can leave missionSteps
// once it is done, so what has been seen is remembered with the time it was over); the screen only gets the box
// that says something new was written. What cannot wait for a book (hide, run, keep still) is a line of its own.
const NIGHT = { known: new Map(), stepId: null, clues: 0, urgent: '' };
function nightTick() {
  for (const m of missionSteps()) { const k = NIGHT.known.get(m.id); if (!k) NIGHT.known.set(m.id, { id: m.id, phase: m.phase, done: m.done, over: false, clock: '' }); else { if (!k.over) k.phase = m.phase; k.done = m.done; } }
  for (const k of NIGHT.known.values()) if (!k.over && k.done()) { k.over = true; k.clock = missionsPrimed ? $('clock')?.textContent || '' : ''; }
}
function nightPage() {
  const st = currentStep(), P = notebook.PAST, L = notebook.LEADS, live = new Set(st?.ids || [st?.id]), ids = new Set(), items = [];
  for (const k of NIGHT.known.values()) { const t = k.over ? P[k.id] : (L[k.id]?.n || { 'empty-chair': 'the table. They are all looking at his chair', porch: 'the porch: the watch, the step, the wet footprints' }[k.id]); if (!t || ids.has(t) || !k.over && !live.has(k.id)) continue; ids.add(t); items.push({ id: k.id, phase: k.phase, t, done: k.over, now: k.id === st?.id, clock: k.clock }); }
  items.sort((a, b) => a.phase - b.phase || b.done - a.done || (a.clock < b.clock ? -1 : 1));
  const at = Math.min(...items.filter(i => !i.done).map(i => i.phase), 99), acts = []; let from = 0;
  for (const A of notebook.ACTS) { const mine = items.filter(i => i.phase >= from && i.phase <= A.upTo); from = A.upTo + 1; if (!mine.length || (at < 99 && mine[0].phase > Math.max(at, 0) && !mine.some(i => i.done))) continue; acts.push({ t: A.t, over: at > A.upTo && at < 99 ? A.over : '', items: mine }); }
  const rec = darkroomFindCount();
  return { now: st ? notebook.plain(st.text) : '', told: st && !st.urgent ? (notebook.NB.notes.filter(n => n.kind === 'lead' && !n.struck && n.step === st.id && n.from !== 'tobia').map(n => `${notebook.nm(n.from)} told me.`)[0] || '') : '',
    acts, done: items.filter(i => i.done), found: Object.entries(notebook.FOUND).map(([id, t]) => ({ t, got: collected.has(id) })), records: has('altar-lit') || rec ? [rec, DARK_RECORDS.length] : null,
    asks: ERR.rows.map(r => ({ who: r.who.charAt(0) + r.who.slice(1).toLowerCase() + ':', t: r.text, over: ERR_CLOSED.test(r.tag || ''), bad: /TRAP|DECIDED/.test(r.tag || ''), tag: /WATCHED/.test(r.tag || '') ? 'somebody is watching this' : ERR_CLOSED.test(r.tag || '') ? r.tag.split(' ')[0].toLowerCase() : /TRAP|DECIDED/.test(r.tag || '') ? 'don’t' : '' })).sort((a, b) => a.over - b.over) };
}
function updateMissions() {
  if (gameStarted) { for (const m of missionSteps()) if (m.done()) seenSteps.add(m.id); nightTick(); }
  const el = $('objective-text'), st = currentStep(); const text = st ? (st.urgent || !notebook || SETTINGS.assist || !nbUI ? st.text : nextLine(st)) : null;
  const nb = $('notebook-button'); if (nb && notebook) { const n = notebook.unread(); nb.querySelector('em').textContent = n ? String(n) : ''; nb.classList.toggle('has-new', n > 0); }
  if (text && el.textContent !== text) el.textContent = text;
  if (nbUI && gameStarted && st) {
    if (collected.size > NIGHT.clues) { NIGHT.clues = collected.size; if (missionsPrimed) nbUI.notify(`Something found. ${collected.size} of ${clueCount}.`, 'found'); }
    if (st.urgent) { if (st.text !== NIGHT.urgent) { NIGHT.urgent = st.text; urgentLine(st.text); } }
    else { if (NIGHT.urgent) { NIGHT.urgent = ''; urgentLine(''); } if (st.id !== NIGHT.stepId) { if (NIGHT.stepId && missionsPrimed) nbUI.notify('Tobia wrote down what comes next.', 'next'); NIGHT.stepId = st.id; } }
  }
  missionsPrimed = gameStarted;
  applyHouseHand();
}
const HUDREST = { at: 0, sig: '', on: false }; let urgentTimer = null;
function urgentLine(t, ms) {
  let el = $('urgent'); if (!el) { el = document.createElement('div'); el.id = 'urgent'; $('hud').appendChild(el); }
  clearTimeout(urgentTimer); if (!t) { el.classList.remove('visible'); return; }
  el.textContent = t; el.classList.add('visible'); urgentTimer = setTimeout(() => el.classList.remove('visible'), ms || Math.max(5200, 2200 + t.length * 60));
}
function triggerCemeteryAmbush(){
 if(gameEnded||storyFlags.has('cemetery-shot'))return;
 storyFlags.add('cemetery-shot');keys.clear();controls.unlock();activeTarget=null;dialogueOpen=true;
 $('speaker').textContent='THE FACTORY ROOF';$('subtitle').textContent='A rifle cracks from the industrial roof. You feel the impact before the echo reaches the cemetery.';$('subtitle-wrap').classList.add('visible');
 audio?.mechanicalNoise(.16,1850,8,.34,-.18);audio?.mechanicalTone(145,42,.24,'square',.16,-.18);audio?.killSting();
 glitchPulse=Math.max(glitchPulse,2);fear=1;camera.rotation.z+=.11;
 const world=$('world');if(world)world.style.filter='contrast(1.25) saturate(.5)';
 const flash=$('event-flash');flash.classList.add('active');setTimeout(()=>flash.classList.remove('active'),130);
 setTimeout(()=>{dialogueOpen=false;$('subtitle-wrap').classList.remove('visible');triggerDeath('SHOT IN THE CEMETERY','You followed the instruction to the cemetery beside the industries. The shot came from the factory roof. The missing name was never there.');},820);
}
function updateCemeteryTrap(){
 if(currentZone!=='road'||!storyFlags.has('cemetery-bait')||storyFlags.has('cemetery-shot')||gameEnded||!zone)return;
 const p=currentPosition();if(p.x>=37.4&&p.x<=50&&p.z>=12.5&&p.z<=23.5)triggerCemeteryAmbushV6();
}
// Dialogue choices with consequences: some open or close missions, others move the enemy or the cult.
function applyConsequences(npc, index) {
  const key = (npc.name || '').toLowerCase();
  if (key === 'ottavio' && index === 0) { storyFlags.add('ottavio-cold'); }
  if (key === 'ines' && index === 1) { fear = Math.min(1, fear + .12); showToast('INES LOOKS AT YOU A LITTLE LONGER THAN BEFORE.'); }
  if (key === 'dario' && index === 1) { storyFlags.add('primo-alerted'); showToast('IL PRIMO HAS HEARD YOUR NAME.'); }

  if (key === 'sergio' && index === 1) { fear = Math.min(1, fear + .05); }
  if (key === 'the first' && npc.isOpeningPrimo) { storyFlags.add('met-primo'); storyFlags.add('primo-first-contact'); }
  else if (key === 'the first') { const d = primoDialogue(); d.actions?.[index]?.(); }
  applyChoiceEffect(key,index,npc);
  if (storyFlags.has('primo-alerted')) placeStalker(currentZone);
  updateMissions();
}
const CHAPTER_NAMES = { road: 'I · THE FOG ROAD', home: 'II · THE HOUSE / THIRTEEN PLACES', church: 'III · THE DECONSECRATED CHURCH', ruin: 'IV · THE EMPTY HOUSE', cellar: 'V · THE CELLAR', darkroom: 'VI · THE DARK ROOM', abattoir: 'VII · THE SLAUGHTERHOUSE' };
function showChapterCard(name) {
  if (chapterCardsShown.has(name) || !CHAPTER_NAMES[name]) return;
  chapterCardsShown.add(name);
  const el = $('chapter-card'); el.textContent = CHAPTER_NAMES[name]; el.classList.add('visible');
  setTimeout(() => el.classList.remove('visible'), 3200);
}
// Depth of field: focus follows what you look at, so far things (windows, tableaux) blur.
function updateLens(dt) {
  if (!bokeh) return;
  camera.getWorldPosition(cameraWorld);
  const want = activeTarget ? cameraWorld.distanceTo(activeTarget.point || activeTarget.object.position) : 6.5;
  const u = bokeh.uniforms; const zoomed = keys.has('KeyZ') || rightMouse || zoomPulse > 0;
  u.focus.value += (Math.min(want, 40) - u.focus.value) * Math.min(1, dt * 4);
  u.aperture.value += ((zoomed ? .00042 : .00016) + presence * .00012 - u.aperture.value) * Math.min(1, dt * 3);
  u.maxblur.value = .0045;
}
function updateZoom(dt) {
  if (zoomPulse > 0) zoomPulse -= dt;
  const target = !gameStarted ? 72 : (keys.has('KeyZ') || rightMouse) ? 36 : zoomPulse > 0 ? 50 : 72;
  if (Math.abs(camera.fov - target) > .05) { camera.fov += (target - camera.fov) * Math.min(1, dt * 6); camera.updateProjectionMatrix(); }
}


// =============================================================================
// v3.3: relics (easter eggs), field rituals, macabre props.
// =============================================================================
function addEgg(group, x, z, id, title, text) {
  const root = new THREE.Group(); root.position.set(x, 0, z); group.add(root);
  root.add(buildRelicMesh(id));
  const core = new THREE.Object3D(); root.add(core);
  const light = { intensity: 0 };
  const entry = { id, type: 'egg', object: root, point: root.position, radius: 2.0, prompt: `[ E ] COLLECT — ${title.toUpperCase()}`, title, text, core, light };
  eggs.push(entry); group.userData.interactables.push(entry); return entry;
}
function updateEggs(t) {
  for (const e of eggs) {
    if (!e.object.parent) continue;
    const p = .5 + .5 * Math.sin(t * .0022 + e.point.x * 3);
    e.light.intensity = .2 + p * .4; e.core.scale.setScalar(.8 + p * .5);
  }
}
function collectRelic(item) {
  if (relics.has(item.id)) return;
  relics.add(item.id);
  const ix = zone.interactables.indexOf(item); if (ix >= 0) zone.interactables.splice(ix, 1);
  item.object.parent?.remove(item.object);
  journal.push({ id: item.id, title: item.title, description: item.text, kind: 'reliquia', zone: currentZone });
  updateJournalCount();
  dread = Math.min(1, dread + .03); glitchPulse = Math.max(glitchPulse, .5); audio.stinger(.45);
  showToast(`RELIC ${relics.size} / ${RELIC_COUNT}`);
  if (relics.size === RELIC_COUNT) {
    journal.push({ id: 'tenth', title: 'The tenth object', description: 'Nine objects, nine empty places. The tenth has no name. It is you.', kind: 'reliquia', zone: currentZone });
    updateJournalCount(); showToast('ALL RELICS FOUND. THE HOUSE TURNS TOWARD YOU.');
  }
}
function addSkull(group, x, y, z, scale = 1) {
  const root = new THREE.Group(); root.position.set(x, y, z); root.scale.setScalar(scale); group.add(root);
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(.16, 12, 10), fleshMats().bone); cranium.scale.set(1, 1.1, 1.05); root.add(cranium);
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(.2, .07, .14), fleshMats().boneMeat); jaw.position.set(0, -.17, .02); root.add(jaw);
  [-1, 1].forEach(s => { const e = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 6), M.black); e.position.set(s * .07, .02, .14); root.add(e); });
  return root;
}
function addHangingBones(group, x, y, z, count = 6) {
  for (let i = 0; i < count; i++) {
    const b = new THREE.Mesh(new THREE.CapsuleGeometry(.03, .22, 3, 6), mat(0xcfc6ad, .7));
    b.position.set(x + Math.sin(i * 1.3) * .08, y - i * .2, z); b.rotation.z = Math.sin(i * 2.1) * .5; group.add(b);
  }
}
function addJar(group, x, y, z) {
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, .42, 12), new THREE.MeshStandardMaterial({ color: 0x9ab0a0, transparent: true, opacity: .35, roughness: .1 }));
  jar.position.set(x, y + .21, z); group.add(jar);
  const blob = new THREE.Mesh(new THREE.SphereGeometry(.13, 10, 8), mat(0x8a3a3a, .5)); blob.scale.set(1.2, .8, 1); blob.position.set(x, y + .2, z); group.add(blob);
}
function addCrow(group, x, y, z) {
  const c = new THREE.Mesh(new THREE.CapsuleGeometry(.09, .22, 3, 6), M.black); c.position.set(x, y, z); c.rotation.z = .3; group.add(c);
  const h = new THREE.Mesh(new THREE.SphereGeometry(.06, 6, 5), M.black); h.position.set(x + .1, y + .12, z); group.add(h);
}
// Rituals in the fields: a ring of figures around a pyre, and three posts with bodies on them.
function addFieldRitual(group, x, z) {
  addDistantRitual(group, x, z);
  for (let k = -1; k <= 1; k++) {
    const px = x + k * 4.2, pz = z + 7;
    const post = new THREE.Mesh(new THREE.BoxGeometry(.14, 3.4, .14), mat(0x17140f, 1)); post.position.set(px, 1.7, pz); group.add(post);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(.2, .8, 4, 8), mat(0x0a0908, 1)); body.position.set(px, 1.9, pz + .2); group.add(body);
  }
}
function buildAtmosphere() {
  buildRelics();
  const road = zones.road.group, home = zones.home.group, church = zones.church.group, cellar = zones.cellar.group, abat = zones.abattoir.group, ruin = zones.ruin.group;
  // Road: crows on the posts. v60: no rites in the fields; the plain is empty.

  [[-3.6, -9.6], [3.6, -26]].forEach(([x, z]) => addCrow(road, x, 1.55, z));
  // Home: a skull among the candles, a jar on a crate, bones hanging from the ceiling.

  addBox(home, -9.4, .5, -5.5, .8, 1, .8, M.darkWood); addJar(home, -9.4, 1.0, -5.5);
  // Church: a skull on the altar and one on a pew.

  // Cellar: a skull on the long table.

  // Abattoir: bone chains and a jar of something pale.
  addJar(abat, -9, .0, -7);
  // Ruin: a skull by the rubble.

  // Relics: nine easter eggs across the rooms, each with a small ominous glow.
}


// =============================================================================
// v3.4: smoke and fire, the industrial backdrop, relics as objects, Il Primo's
// double-faced dialogue, the confession, the drive into the forest and the chase.
// =============================================================================
function glow(color, intensity = 1) {
  return new THREE.MeshStandardMaterial({ color: 0x111111, emissive: color, emissiveIntensity: intensity, roughness: .5, transparent: true });
}
function softTex() {
  if (SOFT_TEX) return SOFT_TEX;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.5, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  SOFT_TEX = new THREE.CanvasTexture(c); return SOFT_TEX;
}
function isVisibleChain(o) { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; }
function respawnParticle(e, i, first) {
  const fire = e.kind === 'fire', spread = fire ? .5 : .4;
  e.life[i] = first ? Math.random() : 0;
  e.pos[i*3] = (Math.random() - .5) * spread; e.pos[i*3+1] = 0; e.pos[i*3+2] = (Math.random() - .5) * spread;
  e.vel[i*3] = (Math.random() - .5) * .15; e.vel[i*3+1] = fire ? .8 + Math.random() * 1.2 : .5 + Math.random() * .5; e.vel[i*3+2] = (Math.random() - .5) * .15;
}
function makeEmitter(group, x, y, z, kind) {
  const N = kind === 'fire' ? 90 : 60;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 3), life = new Float32Array(N), vel = new Float32Array(N * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const fire = kind === 'fire';
  const m = new THREE.PointsMaterial({ map: softTex(), size: fire ? .5 : 1.1, transparent: true, depthWrite: false,
    blending: fire ? THREE.AdditiveBlending : THREE.NormalBlending, color: fire ? 0xff7a2a : 0x6a625a, opacity: fire ? .85 : .32 });
  const pts = new THREE.Points(geo, m); pts.position.set(x, y, z); pts.frustumCulled = false; group.add(pts);
  const e = { pts, geo, pos, life, vel, N, kind };
  for (let i = 0; i < N; i++) respawnParticle(e, i, true);
  emitters.push(e); return e;
}
function updateEmitters(dt) {
  for (const e of emitters) {
    if (!isVisibleChain(e.pts)) continue;
    for (let i = 0; i < e.N; i++) {
      e.life[i] += dt * (e.kind === 'fire' ? 1.6 : .12);
      if (e.life[i] >= 1) respawnParticle(e, i, false);
      e.pos[i*3] += e.vel[i*3] * dt; e.pos[i*3+1] += e.vel[i*3+1] * dt; e.pos[i*3+2] += e.vel[i*3+2] * dt;
      if (e.kind !== 'fire') e.pos[i*3] += Math.sin(e.life[i] * 6 + i) * .1 * dt;
    }
    e.geo.attributes.position.needsUpdate = true;
  }
  for (const r of rigs) {
    if (!isVisibleChain(r.drill)) continue;
    r.t += dt; r.drill.rotation.y += dt * 5;
    r.beacon.material.emissiveIntensity = Math.sin(r.t * 4) > .2 ? 2 : .3;
  }
}
function updateIndustryNoise(dt) {
  industryT -= dt; if (industryT > 0) return;
  industryT = 2.2 + Math.random() * 1.6;
  if (['road', 'home', 'abattoir', 'forest'].includes(currentZone))
    audio?.mechanicalNoise(1.5, 150 + Math.random() * 70, 2.4, .045, (Math.random() - .5) * .6);
}
// A chemical or drilling works on the horizon: offices with lit windows, a stack, pipes, a drill rig and a beacon.
function addIndustry(group, x, z, scale = 1) {
  const root = new THREE.Group(); root.position.set(x, 0, z); root.scale.setScalar(scale); group.add(root);
  const concrete = mat(0x4a4c46, .95, { map: TEX.plaster }), rust = mat(0x7a4128, .9, { map: TEX.rust }), steel = mat(0x4c5256, .5, { map: TEX.metal });
  addBox(root, 0, 4, 0, 14, 8, 7, concrete);
  addBox(root, 0, 8.2, 0, 14.4, .3, 7.4, mat(0x22231f));
  for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) {
    const lit = Math.random() < .45;
    const w = new THREE.Mesh(new THREE.PlaneGeometry(.7, .8), lit ? glow(0xd8b070, .9) : mat(0x0c0d0d, .6));
    w.position.set(-5.4 + c * 1.8, 2.2 + r * 1.8, 3.55); root.add(w);
  }
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(.9, 1.15, 24, 14), rust); stack.position.set(10, 12, -2); root.add(stack);
  makeEmitter(root, 10, 24.5, -2, 'smoke');
  for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, 20, 8), steel); p.rotation.z = Math.PI / 2; p.position.set(-1, 6.2 + i * .9, -4.4); root.add(p); }
  const tower = new THREE.Mesh(new THREE.BoxGeometry(1.2, 30, 1.2), steel); tower.position.set(-14, 15, -6); root.add(tower);
  const drill = new THREE.Mesh(new THREE.CylinderGeometry(.1, .03, 7, 8), steel); drill.position.set(-14, 17, -6); root.add(drill);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(.22, 8, 6), glow(0xff2a1a, 2)); beacon.position.set(-14, 30.2, -6); root.add(beacon);
  rigs.push({ drill, beacon, t: Math.random() * 6 });
  makeEmitter(root, -14, 20, -6, 'smoke');
  return root;
}
// Relic objects, each modelled after what it represents.
function buildRelicMesh(id) {
  const g = new THREE.Group();
  const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
  const black = mat(0x111111, .5), paper = mat(0xe4dccb, .9), red = mat(0x7a1414, .6), steel = mat(0x8a8a86, .35), brown = mat(0x4a3424, .7);
  switch (id) {
    case 'relic-tape':
      add(new THREE.BoxGeometry(.2, .13, .03), black, 0, .14, 0);
      add(new THREE.BoxGeometry(.15, .07, .005), paper, 0, .16, .018);
      add(new THREE.CylinderGeometry(.03, .03, .01, 12), mat(0xddd6c4, .6), -.04, .16, .02, 0, 0, Math.PI / 2);
      add(new THREE.CylinderGeometry(.03, .03, .01, 12), mat(0xddd6c4, .6), .04, .16, .02, 0, 0, Math.PI / 2);
      break;
    case 'relic-shoe':
      add(new THREE.BoxGeometry(.18, .03, .09), brown, 0, .02, 0);
      add(new THREE.BoxGeometry(.17, .09, .08), mat(0x5a3c28, .7), 0, .075, -.005);
      add(new THREE.BoxGeometry(.1, .012, .02), mat(0x2a1a10, .8), 0, .12, .045);
      add(new THREE.PlaneGeometry(.03, .02), paper, .08, .03, .05, 0, Math.PI / 2, 0);
      break;
    case 'relic-envelope':
      add(new THREE.BoxGeometry(.22, .005, .15), paper, 0, .01, 0);
      add(new THREE.BoxGeometry(.19, .001, .003), mat(0xcab896), 0, .0125, 0);
      add(new THREE.CylinderGeometry(.025, .025, .01, 12), red, .05, .02, .02);
      break;
    case 'relic-tooth':
      add(new THREE.BoxGeometry(.11, .03, .07), red, 0, .015, 0);
      add(new THREE.BoxGeometry(.105, .02, .065), paper, 0, .03, 0);
      add(new THREE.SphereGeometry(.018, 8, 6), mat(0xe3d7b0, .4), 0, .06, 0).scale.set(1, 1.4, 1);
      break;
    case 'relic-program':
      add(new THREE.BoxGeometry(.14, .002, .2), paper, 0, .005, 0);
      add(new THREE.BoxGeometry(.14, .002, .1), paper, 0, .012, .05, -.3, 0, 0);
      add(new THREE.BoxGeometry(.1, .002, .004), black, 0, .007, -.04);
      add(new THREE.BoxGeometry(.1, .002, .004), black, 0, .007, -.06);
      break;
    case 'relic-radio':
      add(new THREE.BoxGeometry(.2, .12, .07), mat(0x2a2a2a, .5), 0, .1, 0);
      add(new THREE.BoxGeometry(.12, .06, .005), mat(0x0a0a0a, .9), -.02, .1, .036);
      add(new THREE.CylinderGeometry(.01, .01, .02, 8), steel, .07, .12, .036, Math.PI / 2, 0, 0);
      add(new THREE.CylinderGeometry(.002, .002, .25, 4), steel, .08, .27, 0, 0, 0, .2);
      break;
    case 'relic-key':
      add(new THREE.TorusGeometry(.04, .008, 8, 16), steel, -.08, .04, 0);
      add(new THREE.BoxGeometry(.2, .018, .02), steel, .03, .02, 0);
      add(new THREE.BoxGeometry(.03, .02, .02), steel, .12, .005, 0);
      break;
    case 'relic-eye':
      add(new THREE.BoxGeometry(.16, .04, .12), mat(0x5a1414, .9), 0, .02, 0);
      const eye = add(new THREE.SphereGeometry(.035, 12, 10), mat(0xf2f0ea, .15), 0, .07, 0);
      add(new THREE.SphereGeometry(.015, 8, 6), black, 0, .07, .03);
      break;
    case 'relic-bone':
      add(new THREE.CylinderGeometry(.012, .012, .2, 8), mat(0xcfc6ad, .6), 0, .02, 0, 0, 0, Math.PI / 2);
      add(new THREE.SphereGeometry(.022, 8, 6), mat(0xcfc6ad, .6), -.1, .02, 0);
      add(new THREE.SphereGeometry(.022, 8, 6), mat(0xcfc6ad, .6), .1, .02, 0);
      break;
    default:
      add(new THREE.BoxGeometry(.12, .1, .12), black, 0, .06, 0);
  }
  return g;
}
function buildRelics() {
  const at = (zn) => zones[zn].group;
  addEgg(at('road'), -30, 12, 'relic-shoe', "Child’s shoe", 'Brown leather, stitched by hand. Inside is a card with the number 13. The number was scratched out and written smaller underneath.');
  addEgg(at('road'), 38, -18, 'relic-tape', 'Cassette 14-B', 'No title, only a marker label: 14-B. It is warm, as if someone has just finished listening to it.');
  addEgg(at('road'), -14, -44, 'relic-bone', 'Wing bone on wire', 'A small wing bone threaded on iron wire and hung from a post. It always turns in the same direction.');
  addEgg(at('home'), -8.2, 7.5, 'relic-envelope', 'Envelope with no name', 'Sealed with dark wax. Inside is a single sheet: "You are not the first to come in. You are the first to stay."');
  addEgg(at('home'), 9, -7.2, 'relic-tooth', 'Tooth in a matchbox', 'A molar in a matchbox. On the lid, in pencil: "This one was also one of them."');
  addEgg(at('church'), 7.6, -15.6, 'relic-program', 'Mass programme, 1977', 'A printed mass sheet. Beside the celebrant’s name, one line has been cut out with a razor.');
  addEgg(at('ruin'), -6, -6, 'relic-radio', 'Radio without batteries', 'A transistor radio with no batteries. When you turn the dial, between the static you hear someone breathing.');
  addEgg(at('cellar'), -7.4, 5.4, 'relic-key', 'Numbered key', 'A butcher’s key with 13 stamped into the bow. It opens nothing in this house. Perhaps it opens something beyond it.');
  addEgg(at('abattoir'), 9, -8.5, 'relic-eye', 'Glass eye', 'A glass eye in a velvet box, the kind used for mannequins. It always faces you from the same angle.');
}
function buildHand() {
  // v63: the hand that comes up in the church is a hand, not a box with sticks: the anatomical hand of the
  // people (js/anatomy.js) and its forearm, two and a half times life size, fingers up, the palm to you
  const g = new THREE.Group(), skin = mat(0xa8927a, .7), wr = new THREE.Group(); wr.rotation.x = Math.PI; g.add(wr);
  const H = anatomicalHand(wr, skin, 1, 1, false); g.userData.H = H;
  const fore = new THREE.Mesh(new THREE.CylinderGeometry(.03, .024, .42, 14), skin); fore.scale.z = .78; fore.position.y = .2; wr.add(fore);
  poseHand(H, 'spread', 1, 1, 1); g.scale.setScalar(2.6);
  return g;
}
function buildCar(color=0x46525a) {
  // v59: a small five-door hatchback of the early 2000s, of no particular make: one smooth box with a short sloping
  // nose, bumpers in unpainted grey plastic, swept-back clear headlamps, tall tail-lamps up the rear pillars,
  // plastic wheel trims and a stub aerial. The interior (dash, wheel, seats) keeps its old positions.
  const g=new THREE.Group(),wheels=[];
  const paint=mat(color,.38,{metalness:.35,map:TEX.metal,bumpScale:.012}),plastic=mat(0x2a2c2c,.86),chrome=mat(0x8e928b,.34,{metalness:.78}),rubber=mat(0x111210,.94),glass=new THREE.MeshStandardMaterial({color:0x1f2a2e,roughness:.12,metalness:.2,transparent:true,opacity:.5,side:THREE.DoubleSide}),lens=new THREE.MeshStandardMaterial({color:0xcfd6d6,roughness:.08,metalness:.3,transparent:true,opacity:.75,emissive:0x3a3a30,emissiveIntensity:.25});
  const body=roundedHousing(1.72,.6,3.7,.3,paint,.1);body.position.y=.64;body.userData.oldDash=true;g.add(body);
  // the nose: short, sloping down to the bumper
  const hood=roundedHousing(1.62,.22,1.0,.2,paint,.07);hood.position.set(0,.95,-1.3);hood.rotation.x=-.13;g.add(hood);
  // a tall glasshouse that runs almost to the tail, the roof dropping into a near-vertical hatch
  const cabin=roundedHousing(1.5,.66,1.95,.2,glass,.05);cabin.position.set(0,1.24,.535);cabin.userData.oldDash=true;g.add(cabin);
  // the windscreen lies back between the pillars, from the foot of the bonnet to the edge of the roof, with a corner of glass at each side
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(1.36,.71),glass);screen.position.set(0,1.285,-.77);screen.rotation.x=.635;screen.userData.oldDash=true;g.add(screen);
  const cowl=roundedHousing(1.5,.1,.42,.06,paint,.03);cowl.position.set(0,.98,-.8);cowl.userData.oldDash=true;g.add(cowl);
  for(const side of [-1,1]){const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute([side*.74,.95,-.98,side*.74,.95,-.44,side*.7,1.56,-.44,side*.74,.95,-.98,side*.7,1.56,-.44,side*.69,1.56,-.56],3));q.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,0,1,1,.8,1],2));q.computeVertexNormals();const o=new THREE.Mesh(q,glass);o.userData.oldDash=true;g.add(o);}
  const roof=roundedHousing(1.46,.09,2.05,.12,paint,.04);roof.position.set(0,1.59,.4);roof.userData.oldDash=true;g.add(roof);
  const hatch=roundedHousing(1.48,.6,.12,.08,paint,.03);hatch.position.set(0,1.02,1.79);hatch.rotation.x=.12;g.add(hatch);
  const rearGlass=new THREE.Mesh(new THREE.PlaneGeometry(1.22,.42),glass);rearGlass.position.set(0,1.3,1.62);rearGlass.rotation.x=.32;g.add(rearGlass);
  for(const side of [-1,1]){
    const pillarA=new THREE.Mesh(new THREE.CapsuleGeometry(.032,.66,4,6),paint);pillarA.position.set(side*.71,1.285,-.77);pillarA.rotation.x=.635;pillarA.rotation.z=side*.08;pillarA.userData.oldDash=true;g.add(pillarA);
    const pillarC=roundedHousing(.08,.6,.34,.03,paint,.01);pillarC.position.set(side*.71,1.27,1.42);pillarC.rotation.x=.18;pillarC.userData.oldDash=true;g.add(pillarC);
    const pillarB=new THREE.Mesh(new THREE.BoxGeometry(.04,.58,.07),plastic);pillarB.position.set(side*.745,1.25,.25);pillarB.userData.oldDash=true;g.add(pillarB);
    // the plastic rubbing strip along the doors, and the door cuts
    const strip=new THREE.Mesh(new THREE.BoxGeometry(.03,.07,2.6),plastic);strip.position.set(side*.875,.7,.1);g.add(strip);
    [-.45,.92].forEach(zc=>{const cut=new THREE.Mesh(new THREE.BoxGeometry(.012,.58,.012),plastic);cut.position.set(side*.872,.9,zc);g.add(cut);});
    const handle=new THREE.Mesh(new THREE.BoxGeometry(.02,.035,.16),plastic);handle.position.set(side*.878,1.0,-.2);g.add(handle);
    // tall tail-lamps up the rear corners
    const tail=new THREE.Mesh(new THREE.BoxGeometry(.12,.38,.06),new THREE.MeshStandardMaterial({color:0x5a0c0a,emissive:0xff2a10,emissiveIntensity:.18,roughness:.25}));tail.position.set(side*.73,1.0,1.86);g.add(tail);
    // swept-back headlamps: a clear wedge that runs up into the wing
    const head=new THREE.Mesh(new THREE.BoxGeometry(.42,.14,.24),lens);head.position.set(side*.56,.86,-1.78);head.rotation.y=side*.38;head.rotation.z=side*-.08;g.add(head);
    const ind=new THREE.Mesh(new THREE.BoxGeometry(.1,.05,.06),new THREE.MeshStandardMaterial({color:0xc07a20,roughness:.3,emissive:0x3a2000}));ind.position.set(side*.8,.82,-1.68);g.add(ind);
  }
  // unpainted bumpers, a slot of a grille, the badge left blank
  const fb=roundedHousing(1.76,.26,.22,.1,plastic,.03);fb.position.set(0,.5,-1.86);g.add(fb);
  const rb=roundedHousing(1.76,.24,.2,.1,plastic,.03);rb.position.set(0,.5,1.86);g.add(rb);
  const grille=new THREE.Mesh(new THREE.BoxGeometry(.7,.06,.03),mat(0x111211,.6));grille.position.set(0,.62,-1.98);g.add(grille);
  const badge=new THREE.Mesh(new THREE.CircleGeometry(.05,16),chrome);badge.position.set(0,.82,-1.9);badge.rotation.y=Math.PI;g.add(badge);
  const aerial=new THREE.Mesh(new THREE.CylinderGeometry(.006,.01,.42,5),plastic);aerial.position.set(0,1.8,1.2);aerial.rotation.x=.5;g.add(aerial);
  const wiper=new THREE.Mesh(new THREE.BoxGeometry(.5,.012,.02),plastic);wiper.position.set(0,1.3,1.66);wiper.rotation.x=.32;g.add(wiper);
  for(const [x,zp] of [[-.8,1.22],[.8,1.22],[-.8,-1.2],[.8,-1.2]]){
    const wheel=new THREE.Group();wheel.position.set(x,.32,zp);g.add(wheel);
    const tyre=new THREE.Mesh(new THREE.CylinderGeometry(.31,.31,.2,22),rubber);tyre.rotation.z=Math.PI/2;wheel.add(tyre);
    // a plastic wheel trim, grey, with spokes moulded in
    const trim=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.21,18),mat(0x6d706d,.5,{metalness:.2}));trim.rotation.z=Math.PI/2;wheel.add(trim);
    for(let k=0;k<6;k++){const sp=new THREE.Mesh(new THREE.BoxGeometry(.215,.03,.05),mat(0x3e403e,.6));sp.rotation.x=k*Math.PI/3;wheel.add(sp);}
    wheels.push(wheel);
    const arch=new THREE.Mesh(new THREE.TorusGeometry(.36,.035,5,16,Math.PI),plastic);arch.position.set(x*1.08,.34,zp);arch.rotation.y=Math.PI/2;g.add(arch);
  }
  const dash=roundedHousing(1.38,.18,.26,.06,mat(0x171815,.88),.02);dash.position.set(0,1.03,-.62);dash.userData.oldDash=true;g.add(dash);
  const steering=new THREE.Mesh(new THREE.TorusGeometry(.2,.016,6,24),mat(0x1a1714,.5));steering.position.set(-.32,1.20,-.35);steering.rotation.x=.35;g.add(steering);
  const seatMat=mat(0x302c27,.95,{map:TEX.wood});for(const side of [-1,1]){
    const seat=roundedHousing(.55,.62,.60,.13,seatMat,.035);seat.position.set(side*.42,.56,.58);g.add(seat);
  }
  const thermos=buildThermos(g,.43,.96,.42);thermos.scale.setScalar(.72);thermos.rotation.z=.08;storyRef.carThermos=thermos;
  g.userData.wheels=wheels;return g;
}
// The forest beyond the canal, with the car, the chaser and the lamp that marks the starting point.
function buildForest() {
  const fz = newZone('forest', 0x110c08, .05, { minX: -30, maxX: 30, minZ: -70, maxZ: 12 }, [0, 0, 0]);
  const g = fz.group;
  for (let i = 0; i < 70; i++) {
    const x = (Math.random() * 2 - 1) * 28, z = 10 - Math.random() * 80;
    if (Math.abs(x) < 3.2) continue;
    addTree(g, x, z, 6 + Math.random() * 5, i + 1);
  }
  addIndustry(g, -26, -68, .8); addIndustry(g, 26, -70, .8);
  // v70: the one lamp is a real lamp, and it reaches the first trunks
  addLamp(g, 0, 3.4, 0, { style: 'post', color: 0xffc188, intensity: 34, distance: 24, flicker: .12 });
  const car = buildCar(); car.visible = false; g.add(car); storyRef.car = car;
  const ch=makeStalker();ch.visible=false;g.add(ch);storyRef.chaser=ch;
  const voidFigure=new THREE.Group();voidFigure.visible=false;voidFigure.position.set(0,0,-29);g.add(voidFigure);
  const bodyMat=new THREE.MeshStandardMaterial({color:0x111512,roughness:1,transparent:true,opacity:.66});
  const body=new THREE.Mesh(new THREE.CapsuleGeometry(.42,1.2,7,12),bodyMat);body.position.y=1.18;voidFigure.add(body);
  const headMat=new THREE.MeshStandardMaterial({color:0x0b0d0b,roughness:1,transparent:true,opacity:.50});
  const head=new THREE.Mesh(new THREE.SphereGeometry(.24,12,10),headMat);head.position.y=2.42;voidFigure.add(head);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(1.45,.035,6,44),new THREE.MeshBasicMaterial({color:0x9ca58f,transparent:true,opacity:.28}));ring.rotation.x=-Math.PI/2;ring.position.y=.04;voidFigure.add(ring);storyRef.voidFigure=voidFigure;
  storyRef.voidLeaves=[];
  for(let i=0;i<42;i++){const leaf=new THREE.Mesh(new THREE.PlaneGeometry(.18+(i%4)*.045,.055+(i%3)*.02),new THREE.MeshStandardMaterial({color:[0x5c6245,0x77714e,0x333d2d][i%3],roughness:1,transparent:true,opacity:.82,side:THREE.DoubleSide}));leaf.position.set(Math.cos(i*2.399)*(2.8+(i%3)),.18+(i%6)*.23,-29+Math.sin(i*2.399)*(2+(i%4)));leaf.userData={phase:i*2.399,radius:Math.hypot(leaf.position.x,leaf.position.z+29),height:leaf.position.y};g.add(leaf);storyRef.voidLeaves.push(leaf);}
}
// Il Primo: friendly on the surface, and every task he gives brings the new arrival closer to the void.
function primoDialogueBase(){
  const f=storyFlags;
  if(f.has('primo-gone')&&!f.has('first-tea'))return{line:'You read it. Everyone is in it, to the second. Walter took forty-one seconds to stop looking for me. Dario never started. I did not leave you, Tobia. I only stepped out of the frame.',choices:['Why did you go?','What was Il Bianco?'],replies:['To see what a room does when the one who listens is taken out of it. It goes on. It always goes on. You went on.','A church with the door shut and a heater on, and one boy by the gap under the door with wax in his ears. The tape was never threaded. I kept the picture. You have found everything else.'],actions:[()=>storyFlags.add('first-questioned'),()=>storyFlags.add('white-questioned')]};
  if(f.has('darkroom-cleared')&&!f.has('first-tea'))return{line:'You read the margins. The sentence about willing nothingness is printed. The timings are mine. I added one line beneath them: “What is falling must also be pushed.” Those are not instructions for falling. They are the seconds I watched after each body stopped moving. You found the earplugs, too.',choices:['Why did you wear them?','Did you ever hear The White?'],replies:['I wanted the image without the sound. Sound makes a fall belong to someone. An image can be kept.','I heard the reels turn. I heard the room when the motor stopped. I never heard an album.'],actions:[()=>storyFlags.add('first-questioned'),()=>storyFlags.add('first-questioned')]};
  if(f.has('first-tea'))return{line:'The cup was warm. The room was not. You keep looking for the moment I fell, but you have already watched it. The sound came later.',choices:['Who is left in the house?','What was The White?'],replies:['The person who pours. The person who opens the door. The person who arrives.','A room that kept being mistaken for a song. That is all I can tell you now.'],actions:[()=>storyFlags.add('ines-survivor-seen'),()=>storyFlags.add('white-questioned')]};
  if(f.has('escaped-forest'))return{line:'You came back. I thought you might. There is a particular way a person walks after seeing the place where they would disappear. You do not have to tell me what you saw.',choices:['I want to leave.','Why did you bring me there?'],replies:['Of course. I would never keep you. The door is open; you only have to decide which side of it you are on.','I wanted you to hear the trees without the village speaking over them. You heard something. That is not the same as understanding it.'],actions:[()=>storyFlags.add('primo-leave'),()=>storyFlags.add('primo-questioned')]};
  if(f.has('primo-task-dig')&&f.has('primo-task-candles'))return{line:'The album is almost ready. You have done more than I asked, and I am grateful. But you have started looking at the doors instead of the rooms. That usually means a person is close to deciding.',choices:['Take me to the car.','I want to leave.','What do you need from me?'],replies:['Good. We can speak where the walls cannot interrupt. The forest is quieter than this room.','Then go. I will not follow. I only hope you do not mistake the road for an answer.','Nothing you do not already know how to give. A little attention. A little space. Your name, perhaps, if you still feel it belongs to you.'],actions:[()=>{storyFlags.add('car-invited');pendingCar=true;},()=>storyFlags.add('primo-leave'),()=>storyFlags.add('primo-questioned')]};
  if(f.has('met-primo'))return{line:'You remember the lamp. I was glad to see you reach it. You looked relieved when I spoke to you. People rarely notice how much they need that small kindness until it is offered.',choices:['You made this place feel safe.','You knew I was coming.','Why are you helping me?'],replies:['I wanted you to feel there was somewhere to return to. A person will walk a very long way if they believe someone has noticed their arrival.','I knew the letter would find you. I did not know what you would bring with you. That part is always your own.','Because carrying yourself everywhere is exhausting. I thought you might want to set something down.'],actions:[()=>storyFlags.add('primo-trust'),()=>storyFlags.add('primo-suspicion'),()=>storyFlags.add('primo-questioned')]};
  return{line:'Good. You listened to the wrong things first, which is how everyone arrives. Let me give you something to do with your hands while you decide what you came for.',choices:['Why must I dig a grave?','What are the candles for?','Take me somewhere quiet.'],replies:['The ground under the willow remembers the first name we lost. Dig it up, and you will understand why we never say it aloud.','Three flames on the altar, so the choir can see where to fall. Light them, and the house will stop asking you questions.','Get in the car. There is a quiet place in the forest. Nobody hears a car in the forest.'],actions:[()=>storyFlags.add('primo-task-dig'),()=>storyFlags.add('primo-task-candles'),()=>{storyFlags.add('car-invited');pendingCar=true;}]};
}

function buildTeacup(group,x,y,z){
  const root=new THREE.Group();root.position.set(x,y,z);group.add(root);
  const porcelain=mat(0xb9b09d,.24,{metalness:.08}),tea=mat(0x24150f,.18,{metalness:.04});
  const profile=[new THREE.Vector2(.07,0),new THREE.Vector2(.11,.025),new THREE.Vector2(.15,.16),new THREE.Vector2(.18,.28),new THREE.Vector2(.15,.31),new THREE.Vector2(.06,.31)];
  const cup=new THREE.Mesh(new THREE.LatheGeometry(profile,24),porcelain);cup.position.y=.03;root.add(cup);
  const liquid=new THREE.Mesh(new THREE.CircleGeometry(.145,24),tea);liquid.rotation.x=-Math.PI/2;liquid.position.y=.32;root.add(liquid);
  const handle=new THREE.Mesh(new THREE.TorusGeometry(.105,.025,7,20,Math.PI*1.55),porcelain);handle.position.set(.16,.20,0);handle.rotation.z=-.6;root.add(handle);
  const saucer=new THREE.Mesh(new THREE.TorusGeometry(.19,.025,6,24),porcelain);saucer.rotation.x=Math.PI/2;saucer.position.y=.02;root.add(saucer);return root;
}
function startFirstTeaScene(primo){
  cancelHold();
  if(primo!==storyRef.first||storyFlags.has('first-tea')||storyScene||gameEnded)return;
  // v60 — if Ines is gone, nobody carries the thermos in: he pours his own, and that is worse.
  const ines0=cultRoster.find(n=>n.name==='Ines');const ines=ines0&&ines0.fate==='present'?ines0:null;
  storyFlags.add('first-tea-started');keys.clear();controls.unlock();dialogueOpen=false;$('subtitle-wrap').classList.remove('visible');
  const z=zones.abattoir;const old=z.interactables.indexOf(primo);if(old>=0)z.interactables.splice(old,1);primo.object.visible=true;
  if(ines){if(ines.object.parent!==z.group)transferCultist(ines,z,-2.4,-5.35);else ines.object.position.set(-2.4,0,-5.35);ines.point=ines.object.position;ines.object.rotation.y=.72;}
  primo.object.position.set(0,0,-7.15);primo.object.rotation.y=0;primo.object.rotation.x=0;primo.object.rotation.z=0;primo.object.position.y=0;
  const cup=buildTeacup(z.group,0,.015,-6.35);storyRef.firstCup=cup;
  const thermos=buildThermos(z.group,ines?-2.6:.55,0,ines?-5.0:-6.6);thermos.scale.setScalar(.72);storyRef.firstThermos=thermos;
  const savedAnchor=playerAnchor.position.clone(),savedRot=[camera.rotation.x,camera.rotation.y,camera.rotation.z];playerAnchor.position.set(0,0,0);setCinema(true);
  const said=storyFlags.has('doubt-left')?'You told them I left. You were right, and they did not believe you.':storyFlags.has('doubt-named')?'You gave them a name. They used it. I wrote down how long it took.':'You told them you did not know. That was the truest thing anyone said all night.';
  storyScene={type:'first-tea',t:0,dur:19,i:0,leader:primo,ines,cup,collapsed:false,sound:false,savedAnchor,savedRot,lines:ines?[
    [.7,'(Il Primo stands between the hooks, facing the door. He has been there all night.)'],
    [3.0,'Il Primo: '+said],
    [6.6,'Il Primo: I wanted the image without the sound. I had the wax in, in 1977. I have it in now.'],
    [10.0,'Ines: Someone has to make it gentle.'],
    [12.6,'(He drinks. He falls before the cup reaches the floor.)'],
    [15.4,'(The sound comes late.)']
  ]:[
    [.7,'(Il Primo stands between the hooks, facing the door. He has been there all night.)'],
    [3.0,'Il Primo: '+said],
    [6.6,'Il Primo: Ines used to make this. Nobody came in with the thermos tonight. So.'],
    [10.0,'(He pours for himself. He keeps his eyes on you while he drinks.)'],
    [12.6,'(He falls before the cup reaches the floor.)'],
    [15.4,'(The sound comes late.)']
  ]};
}
function endFirstTeaScene(){
  const s=storyScene;if(!s||s.type!=='first-tea')return;
  if(s.savedAnchor){playerAnchor.position.copy(s.savedAnchor);}setCinema(false);camera.fov=72;camera.updateProjectionMatrix();
  const primo=s.leader,ines=s.ines;
  if(primo){primo.fate='dead';primo.object.visible=false;}
  if(ines){ines.talkedOnce=true;ines.fate='present';ines.object.visible=true;}
  storyFlags.add('first-tea');storyFlags.add('first-dead');storyFlags.add('institution-survives');
  journal.push({id:'first-tea',title:'The cup at 03:17',description:ines?'Ines poured. He drank. The image of his fall arrived before its sound. She stayed.':'Nobody poured for him, so he poured for himself. The image of his fall arrived before its sound.',kind:'witness account',zone:'abattoir'});updateJournalCount();updateMissions();
  storyScene=null;dialogueOpen=false;$('subtitle-wrap').classList.remove('visible');camera.position.set(0,1.63,0);camera.rotation.set(0,s.savedRot?.[1]||0,0);resetLook();
  showToast('IL PRIMO IS GONE.');
}
// v65: a remark still waiting its turn is not made by somebody who has died in the meantime (scenes keep their own words)
function deadSpeaker(text, prio) {
  if (prio >= 3 || storyScene || typeof text !== 'string') return false; const m = /^([A-Za-zÀ-ú ]+):/.exec(text); if (!m) return false;
  const k = m[1].trim().toLowerCase(); return cultRoster.some(n => n.fate === 'dead' && (n.name || '').toLowerCase() === k);
}
function storyLine(text, prio = null) {
  if (deadSpeaker(text, prio)) return;
  // v64: once he has gone out, the house speaks for him: Ines
  if (storyFlags.has('primo-gone') && typeof text === 'string' && /^IL PRIMO:/.test(text)) text = text.replace(/^IL PRIMO:/, 'INES:').replace(/\(He /g, '(She ');
  presentLine(() => storyLineNow(text), text, null, prio); }
function ambientLine(text) { if (storyScene?.quiet) return; storyLine(text, 1); }   // v34: a quiet scene is not talked over
function storyLineNow(text) {
  if (TEST_MODE) (window.__lines = window.__lines || []).push([Math.round(performance.now()), text.slice(0, 60)]);
  const m = /^\(/.test(text) ? null : /^([^:]+):\s*/.exec(text);
  if (!dialogueOpen) $('dialogue-options').innerHTML = '';
  $('speaker').textContent = m ? m[1].toUpperCase() : '';
  $('subtitle').textContent = text.replace(/^[^:]+:\s*/, '');
  $('subtitle-wrap').classList.add('visible');
  speakVoice(text, m ? m[1] : '');
}
function addPastoraleStation(zone,id,title,description,x,z,kind){
  const root=new THREE.Group();root.position.set(x,0,z);zone.group.add(root);
  const stone=mat(0x565349,.98,{map:TEX.concrete}),reedMat=mat(0x625e43,.96),wheatMat=mat(0x8e7950,.96),dark=mat(0x262923,.98);
  if(kind==='water'){
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.54,.018,5,36),new THREE.MeshStandardMaterial({color:0x9aa49a,roughness:.24,metalness:.2,transparent:true,opacity:.42}));ring.rotation.x=Math.PI/2;ring.position.y=.04;root.add(ring);
    const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.32,1),stone);rock.scale.set(1.2,.42,.8);rock.position.set(.36,.12,.24);root.add(rock);
    for(let i=0;i<9;i++){const a=i*2.399,reed=new THREE.Mesh(new THREE.CylinderGeometry(.012,.026,.72+(i%3)*.14,6),reedMat);reed.position.set(Math.cos(a)*(.35+(i%2)*.18),.36,Math.sin(a)*(.35+(i%2)*.18));reed.rotation.z=Math.cos(a)*.16;reed.rotation.x=Math.sin(a)*.12;root.add(reed);const blade=new THREE.Mesh(new THREE.ConeGeometry(.045,.42,5),reedMat);blade.position.set(reed.position.x+Math.cos(a)*.12,.76,reed.position.z+Math.sin(a)*.12);blade.rotation.z=-.16+Math.cos(a)*.2;root.add(blade);}
  }else if(kind==='grain'){
    const bundle=new THREE.Group();bundle.position.y=.02;root.add(bundle);
    for(let i=0;i<11;i++){
      const a=i*2.399,r=.06+(i%3)*.04,h=1.02+(i%4)*.12,xp=Math.cos(a)*r,zp=Math.sin(a)*r;
      const stalk=new THREE.Mesh(new THREE.CylinderGeometry(.012,.018,h,6),wheatMat);stalk.position.set(xp,h/2,zp);stalk.rotation.z=Math.cos(a)*.08;bundle.add(stalk);
      const head=new THREE.Mesh(new THREE.ConeGeometry(.055,.28,6),mat(0xa18b5a,.98));head.position.set(xp+Math.cos(a)*.035,h+.08,zp);head.rotation.z=-.2+Math.sin(a)*.12;bundle.add(head);
      for(let k=0;k<3;k++){const awn=new THREE.Mesh(new THREE.CylinderGeometry(.003,.005,.16,4),wheatMat);awn.position.set(head.position.x+(k-1)*.035,h+.23,head.position.z);awn.rotation.z=(k-1)*.17;bundle.add(awn);}
    }
    const twine=new THREE.Mesh(new THREE.TorusGeometry(.14,.012,5,24),mat(0x5e4a31,.95));twine.position.y=.42;twine.rotation.x=Math.PI/2;bundle.add(twine);
    const stoneBase=new THREE.Mesh(new THREE.DodecahedronGeometry(.27,1),stone);stoneBase.scale.set(1.2,.36,1);stoneBase.position.y=.05;root.add(stoneBase);
  }else{
    const branch=new THREE.Mesh(new THREE.CylinderGeometry(.018,.028,1.35,7),dark);branch.position.y=.63;branch.rotation.z=.22;root.add(branch);
    for(let i=0;i<7;i++){const leaf=new THREE.Mesh(new THREE.PlaneGeometry(.13,.46),new THREE.MeshStandardMaterial({color:i%2?0x535d40:0x6d7050,roughness:1,side:THREE.DoubleSide}));leaf.position.set((i%2?-.15:.16),.28+i*.14,(i-3)*.035);leaf.rotation.set(.2,(i%2)*.45,(i-3)*.1);root.add(leaf);}
    for(let i=0;i<4;i++){const pebble=new THREE.Mesh(new THREE.DodecahedronGeometry(.16,1),stone);pebble.scale.set(1,.38,.7);pebble.position.set(-.35+i*.22,.055,.18);root.add(pebble);}
  }
  const marker=new THREE.Mesh(new THREE.SphereGeometry(.16,8,6),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));marker.position.set(0,.58,0);root.add(marker);
  const flag='pastorale-'+id;
  zone.interactables.push({id:'pastorale-'+id,type:'story',object:marker,point:new THREE.Vector3(x,.58,z),radius:3.2,prompt:'[ E ] LISTEN TO THE LAND',requiresFlag:'escaped-forest',blockedHint:'The road is not ready to give this back to you.',run:()=>{
    if(storyFlags.has(flag)){showToast('THIS INTERVAL HAS ALREADY BEEN KEPT.');return;}
    storyFlags.add(flag);journal.push({id:flag,title,description,kind:'pastoral record',zone:'road'});updateJournalCount();
    flashFragment(id==='water'?'room-tone':id==='grain'?'script':'collapse',125);
    audio?.mechanicalTone(id==='water'?61:id==='grain'?73:49,id==='water'?29:id==='grain'?37:24,1.8,'sine',.025,0);
    showToast('PASTORALE RECORDED // '+title.toUpperCase());
    const all=['pastorale-water','pastorale-grain','pastorale-reeds'].every(v=>storyFlags.has(v));
    if(all&&!storyFlags.has('pastorale-complete')){
      storyFlags.add('pastorale-complete');
      startMonologue([
        'Voice: The Mass has become small enough to fit inside a field.',
        'Tobia: Nobody is buried here. The water carries the interval; the grain carries the weight.',
        'Voice: The landscape can mourn without asking the dead to return.'
      ],19);
    }
    updateMissions();
  }});
  return root;
}
function startPinoCombineScene(){
  cancelHold();
  if(storyFlags.has('pino-collapsed')){showToast('THE FIELD HAS ALREADY KEPT HIM.');return;}
  if(!storyFlags.has('pino-sent')||storyScene||gameEnded||currentZone!=='road')return;
  const pino=storyRef.pino,machine=storyRef.combine;
  if(!pino||!machine){console.error('Pino combine scene is missing its character or machine reference.');showToast('THE FIELD IS EMPTY. THE ENGINE HAS NO WITNESS.');return;}
  if(pino.fate==='dead'){showToast('PINO IS NO LONGER HERE.');return;}
  keys.clear();controls.unlock();dialogueOpen=false;activeTarget=null;
  $('subtitle-wrap').classList.remove('visible');$('dialogue-options').innerHTML='';$('prompt').classList.remove('visible');
  if(pino.object.parent!==zones.road.group)transferCultist(pino,zones.road,-49,-34);
  pino.fate='present';pino.object.visible=true;pino.object.position.set(-49,0,-34);pino.point=pino.object.position;pino.object.rotation.set(0,-Math.PI/2,0);pino.walking=true;
  machine.visible=true;machine.position.set(-42,0,-35);machine.rotation.set(0,-Math.PI/2,0);
  storyFlags.add('pino-combine-started');
  storyScene={type:'pino-combine',t:0,dur:16,i:0,pino,machine,collapse:false,sound:false,lines:[
    [.7,'Tobia: The engine is running. There is nobody in the cab.'],
    [3.1,'Pino: I thought it was only a machine. I thought that meant the work belonged to nobody.'],
    [6.1,'Tobia: Pino does not look at you. The man who sent him here is nowhere in the field.'],
    [9.2,'Voice: The blades turn. The field accepts the body as another part of the harvest.'],
    [13.1,'Tobia: The engine keeps running after the sound of him has stopped.']
  ]};
  audio?.mechanicalTone(58,30,4.2,'sawtooth',.055,0);
  showToast('THE ENGINE IS RUNNING. STAY WITH THE FIELD.');
}
function endPinoCombineScene(){
  const s=storyScene;if(!s||s.type!=='pino-combine')return;
  if(s.savedAnchor){playerAnchor.position.copy(s.savedAnchor);}setCinema(false);
  const pino=s.pino||storyRef.pino,machine=s.machine||storyRef.combine;
  if(pino){pino.fate='dead';pino.walking=false;pino.object.visible=false;}
  if(machine){machine.position.set(-52,0,-35);machine.rotation.set(0,-Math.PI/2,0);}
  storyFlags.add('pino-collapsed');storyFlags.add('complicit');
  if(!journal.some(entry=>entry.id==='pino-combine-death'))journal.push({id:'pino-combine-death',title:'The Field Kept Pino',description:'Pino ran toward the combine because he believed the road might still lead somewhere. The machine crossed the field without a driver. You watched it take him. The engine continued after there was no one left to follow.',kind:'witness account',zone:'road'});
  updateJournalCount();storyScene=null;dialogueOpen=false;$('subtitle-wrap').classList.remove('visible');
  camera.position.set(0,1.63,0);camera.rotation.set(0,s.savedRot?.[1]||0,0);resetLook();
  showToast('THE ENGINE HAS STOPPED.');
  updateMissions();
}

function buildStory() {
  addIndustry(zones.road.group, 56, -58, 1.1);
  addIndustry(zones.road.group, -98, -84, 1);   // v57: out of the ditch, far off in the fog
  addIndustry(zones.home.group, 14, -44, .9);
  addIndustry(zones.abattoir.group, 44, 0, .9);
  // v59: the combine in the wheat, Pino's run into the field and the three pastoral intervals are gone:
  // side routes that spread the night thin. The plain stays empty; the fourth ending now asks for the
  // name under the willow and Aurelio's paper from the ditch instead.
  storyRef.combine=null;
  // The confessional: a booth in the church with a grille between the penitent and the priest.
  const booth = new THREE.Group(); booth.position.set(6.5, 0, -10); zones.church.group.add(booth);
  storyRef.hand = buildHand(); storyRef.hand.position.set(6.5, -1, -9.72); storyRef.hand.scale.setScalar(1.35); storyRef.hand.visible = false; zones.church.group.add(storyRef.hand);
  zones.church.interactables.push({ id: 'confession', type: 'story', object: booth, point: new THREE.Vector3(6.5, .9, -8.4), radius: 2.4, prompt: '[ E ] ENTER THE CONFESSIONAL', run: startConfession });
  // Il Primo's dialogue is generated from the story so far.
  const primo = zones.abattoir.interactables.find(i => i.name === 'The First' || /primo/i.test(i.name || ''));
  if (primo) Object.defineProperty(primo, 'dialogue', { get: primoDialogue, configurable: true });
  buildForest();
}
function startConfession() {
  cancelHold(); if (storyFlags.has('confessed') || storyScene) return;
  storyFlags.add('confessed');
  storyScene = { type: 'confession', t: 0, dur: 21, i: 0, lines: [
    [.6, 'Priest (behind the grille): Kneel. Say nothing until I open the grille.'],
    [4, 'Priest: The register from the winter of 1977 is still in the sacristy. Thirteen names, one recording, one heater nobody checked.'],
    [9, 'Priest: There is a fourteenth name. It was written in the same ink, the morning after the choir died. It is yours.'],
    [13, 'Priest: The date beside it is tomorrow. You agreed to come before you ever knocked on the door.'],
    [15.1, 'Priest: Tobit was sent into blindness carrying a cure for another person. Your name is not a promise that you will heal anyone. It is a task you have not yet chosen.'],
    [16.5, 'Something is rising in the nave behind the grille. A hand, with no arm attached to it.'],
    [19.4, 'The hand sinks back into the dark. The grille closes.']] };
}
function endConfession() {
  const s = storyScene; if (s?.savedAnchor) { playerAnchor.position.copy(s.savedAnchor); camera.position.set(0, 1.63, 0); camera.rotation.set(0, s.savedRot[1], 0); resetLook(); } setCinema(false);
  storyScene = null; storyRef.hand.visible = false;
  journal.push({ id: 'register-14', title: 'The fourteenth name', description: 'Winter 1977 register: thirteen names, then a fourteenth in the same ink. The name is yours. The date beside it is tomorrow.', kind: 'document', zone: 'church' });
  updateJournalCount(); fear = Math.min(1, fear + .1); glitchPulse = Math.max(glitchPulse, .9);
  showToast('YOUR NAME IS IN THE REGISTER.');
}
function beginForestCar() {
  cancelHold();
  storyFlags.add('car-invited');
  enterZone('forest', [0, 0, 0]);
  const car = storyRef.car; car.visible = true; car.position.set(0, 0, 0); car.rotation.y = 0;
  if (!car.userData.driver) { const d = extraFigure(car, -.42, .62, 'The First', 0x171716, 1); seatNPC(d, -.42, .62, Math.PI); d.object.position.y = .22; if (d.head) d.head.material = headMaterial(); car.userData.driver = d; }
  audio?.starter(); setTimeout(() => { if (storyScene?.type === 'car') storyScene.eng = audio?.engineStart(); }, 1400);
  storyScene = { type: 'car', t: 0, dur: 17, i: 0, lines: [
    [.8, 'Il Primo: Sit. Breathe on the glass and it fogs up, then it clears. Most things work like that.'],
    [4.5, 'Il Primo: We drive a little. Nobody in the village listens to cars, and the forest does not repeat what it hears.'],
    [9, 'Il Primo: You did well at the table. Most people never ask who taught them to stop asking.'],
    [13.5, 'Il Primo: Get out now. Keep the lamp behind you.']] };
}
function updateStoryScene(dt, t) {
  const s = storyScene; s.t += dt;
  if (s.dur && s.t >= s.dur - .1 && linesPending() && !s.skipped) s.t = s.dur - .1;
  if (s.type === 'v8') { while (s.i < s.lines.length && s.t >= s.lines[s.i][0]) { storyLine(s.lines[s.i][1]); s.i++; } s.update(s, dt); return; }
  if (['pino-combine','first-tea','confession','car'].includes(s.type) && !s.savedAnchor) { s.savedAnchor = playerAnchor.position.clone(); s.savedRot = [camera.rotation.x, camera.rotation.y]; playerAnchor.position.set(0, 0, 0); setCinema(true); }
  while (s.i < s.lines.length && s.t >= s.lines[s.i][0]) { storyLine(s.lines[s.i][1]); s.i++; }
  if (s.type === 'hold') {
    // Keep the monologue visible for the duration of its final whispered line,
    // then clear the subtitle independently of the remaining scene hold.
    if (!s.subtitleHidden && s.subtitleEndAt != null && s.t >= s.subtitleEndAt) {
      s.subtitleHidden = true;
      clearTimeout(storyLine.timer);
      if (!dialogueOpen) $('subtitle-wrap').classList.remove('visible');
    }
    if (s.t >= s.dur) {
      storyScene = null;
      if (!dialogueOpen) $('subtitle-wrap').classList.remove('visible');
    }
  }
  else if(s.type==='dario-eavesdrop'){ updateDarioEavesdrop(s, dt); }
  else if(s.type==='station'){ updateStation(s, dt); }
  else if(s.type==='drive'){ updateDrive(s, dt); }
  else if(s.type==='pino-combine'){
    const pino=s.pino||storyRef.pino,machine=s.machine||storyRef.combine;
    camera.position.set(-37.2,6.8,-27.8);camera.lookAt(-51,1.0,-39.5);
    if(pino&&pino.fate!=='dead'){
      pino.object.position.x=-49-Math.min(5.75,s.t*.72);
      pino.object.position.z=-34-Math.sin(s.t*.55)*.22;
      pino.object.rotation.y=-Math.PI/2;pino.object.rotation.z=Math.sin(s.t*4)*.08;pino.walking=true;
    }
    if(machine){
      machine.position.x=-42-Math.min(10,Math.max(0,s.t-1.8)*1.62);machine.position.z=-35+Math.sin(s.t*.3)*.12;machine.rotation.y=-Math.PI/2;
      if(machine.userData.reel)machine.userData.reel.rotation.x+=dt*2.4;
      if(machine.userData.wheels)machine.userData.wheels.forEach(w=>{w.rotation.z+=dt*4.8;});
    }
    if(s.t>=8.0&&!s.collapse){s.collapse=true;if(pino){pino.fate='dead';pino.walking=false;pino.object.visible=false;}flashFragment('collapse',190);glitchPulse=Math.max(glitchPulse,1.2);}
    if(s.t>=11.3&&!s.sound){s.sound=true;audio?.mechanicalNoise(.34,360,1.1,.18,0);audio?.mechanicalTone(84,32,1.8,'sawtooth',.09,0);audio?.killSting();}
    if(s.t>=s.dur)endPinoCombineScene();
  }
  else if(s.type==='first-tea'){
    // v60 — one axis: door, Tobia, the cup, Il Primo, the back wall. The camera only pushes in.
    const leader=s.leader,ines=s.ines,k=THREE.MathUtils.smoothstep(s.t,0,12.4);
    const down=THREE.MathUtils.smoothstep(s.t,12.7,13.6);camera.position.set(0,1.46-.5*down,-1.6-2.5*k);camera.lookAt(0,1.4-1.15*down,-7.15);camera.fov=THREE.MathUtils.lerp(34,24,k);camera.updateProjectionMatrix();
    if(ines){ines.object.rotation.y=Math.PI*.5+Math.sin(s.t*1.2)*.018;ines.object.position.x=-2.4+THREE.MathUtils.smoothstep(s.t,8,11)*1.05;ines.object.position.z=-5.35-THREE.MathUtils.smoothstep(s.t,8,11)*1.2;}
    if(leader&&s.t<12.6){leader.object.rotation.y=Math.sin(s.t*.42)*.025;}
    if(leader&&s.t>=12.6&&!s.collapsed){s.collapsed=true;leader.object.rotation.x=-1.38;leader.object.position.y=-.22;if(s.cup)s.cup.visible=false;flashFragment('tea',185);}
    if(leader&&s.t>=14.6)leader.object.visible=false;
    if(s.t>=15.4&&!s.sound){s.sound=true;audio?.mechanicalNoise(.22,2400,6,.12,.15);audio?.mechanicalTone(96,34,1.2,'sawtooth',.08,-.1);audio?.killSting();}
    if(s.t>=s.dur)endFirstTeaScene();
  }
  else if (s.type === 'finale') { updateFinaleV6(s, dt); } else if (s.type === 'intro') { updateIntroV6(s, dt); } else if (s.type === 'intro-old') {
    const k = THREE.MathUtils.smoothstep(s.t, 0, s.dur);
    camera.position.set(Math.sin(s.t * .8) * .05, 1.62 + Math.sin(s.t * 2.6) * .025, THREE.MathUtils.lerp(64, 27, k));
    camera.lookAt(Math.sin(s.t * .3) * .3, .4, -20);
    $('intro-dark').style.opacity = String(Math.max(0, 1 - s.t / 9));
    if (scene.fog) scene.fog.density = Math.min(scene.fog.density, .012);
    if (s.t >= s.dur) endIntro();
  } else if (s.type === 'car') {
    const car = storyRef.car, k = THREE.MathUtils.smoothstep(s.t, 1, s.dur - 3);
    car.position.z = -44 * k; car.position.x = Math.sin(s.t * 1.3) * .05; car.rotation.y = Math.sin(s.t * .4) * .02;
    const vib = s.eng ? .003 + k * .004 : 0; s.eng?.setRpm(850 + (THREE.MathUtils.smoothstep(s.t, 1, 5) - THREE.MathUtils.smoothstep(s.t, s.dur - 5, s.dur - 3)) * 2200);
    camera.position.set(car.position.x + .42 + (Math.random() - .5) * vib, 1.16 + Math.sin(s.t * 2.1) * .01 + (Math.random() - .5) * vib, car.position.z + .45);
    camera.lookAt(car.position.x + .02, 1.05, car.position.z - 6);
    if (s.t >= s.dur) endCarScene();
  } else if (s.type === 'confession') {
    camera.position.set(6.5,1.25,-7.7);camera.lookAt(6.5,1.35,-10.6);
    const hand=storyRef.hand,rise=THREE.MathUtils.clamp((s.t-15.5)/1.4,0,1),sink=THREE.MathUtils.clamp((s.t-18)/1.4,0,1);
    hand.visible=s.t>15.5;hand.position.y=-1+2.42*rise-2.42*sink;hand.rotation.z=Math.sin(s.t*3)*.14;if(hand.userData.H)poseHand(hand.userData.H,s.t>16.6&&s.t<18?'grip':'spread',1,.016,1);if(s.t>=s.dur)endConfession();
  } else if(s.type==='ending'){
    const growth=storyRef.voidGrowth;
    if(s.t<8.2){
      const a=THREE.MathUtils.smoothstep(s.t,0,8.2);
      camera.position.set(Math.sin(s.t*.22)*.035,1.63-a*.22,-.10-a*.55);camera.lookAt(0,1.48,-2.2);
      if(growth){growth.visible=true;growth.scale.setScalar(.001+THREE.MathUtils.smoothstep(s.t,1.4,8.1));}
      if(scene.fog)scene.fog.density=.062+a*.018;scene.background.lerp(new THREE.Color(0x777e76),Math.min(1,a));
    }else{
      if(!s.switched){
        s.switched=true;zones.cellar.group.visible=false;zones.forest.group.visible=true;zone=zones.forest;currentZone='forest';playerAnchor.position.set(0,0,0);camera.position.set(0,2.15,3.8);
        zones.forest.fogColor=0xc4cbc5;zones.forest.density=.024;scene.background.set(0xc4cbc5);scene.fog=new THREE.FogExp2(0xc4cbc5,.024);
        $('location').textContent='THE FOREST / THE SHAPE OF THE VOID';audio?.setZone('forest');if(storyRef.voidFigure)storyRef.voidFigure.visible=true;storyRef.voidLeaves?.forEach(l=>l.visible=true);
      }
      const travel=THREE.MathUtils.smoothstep(s.t,8.2,19.8);camera.position.set(Math.sin(s.t*.18)*.06,2.15+Math.sin(s.t*.4)*.035,3.8-travel*24.5);camera.lookAt(0,1.65,-29);
      const figure=storyRef.voidFigure;
      if(figure){const vanish=THREE.MathUtils.smoothstep(s.t,15,20.5);figure.scale.set(1+vanish*.35,1+vanish*.55,1+vanish*.35);figure.children.forEach(o=>{if(o.material&&'opacity'in o.material)o.material.opacity=(o.geometry?.type==='TorusGeometry'?.28:.60)*(1-vanish);});}
      storyRef.voidLeaves?.forEach((leaf,i)=>{const phase=leaf.userData.phase,pull=THREE.MathUtils.smoothstep(s.t,14,20.8),r=leaf.userData.radius*(1-pull*.96);leaf.position.set(Math.cos(phase+s.t*.52)*r,leaf.userData.height+Math.sin(s.t*.7+phase)*.18,-29+Math.sin(phase+s.t*.52)*r*.72);leaf.rotation.z+=.012+(i%4)*.002;leaf.material.opacity=.82*(1-pull);});
      if(s.t>=s.dur)revealEndingChoices();
    }
  }
}
function endCarScene() {
  storyScene?.eng?.stop(); setCinema(false);
  storyScene = null;
  playerAnchor.position.set(0, 0, -42);
  const ch = storyRef.chaser; ch.visible = !noEnemies(); ch.position.set(2.5, 0, -40);
  chaseState = { t: 0, next: 2, lunge: 0 };
  storyLine('Walk back to the lamp. It is the only light in the forest, and it is pointing at you.');
  showToast('RUN. THE LAMP IS THE STARTING POINT.');
  fear = Math.min(1, fear + .2); glitchPulse = Math.max(glitchPulse, .8);
}
// Static-enemy test mode: the forest pursuer stays at its scene-entry position.
function updateChase(dt, t) {
  if (currentZone !== 'forest') { chaseState = null; storyRef.chaser.visible = false; return; }
  const ch = storyRef.chaser, p = playerAnchor.position;
  if (noEnemies()) { ch.visible = false; if (Math.hypot(p.x, p.z) < 2.6) escapeForest(); return; }
  const dx = p.x - ch.position.x, dz = p.z - ch.position.z, d = Math.hypot(dx, dz) || .001;
  // Retain contact danger, but never move or rotate the figure toward the player.
  if (d < 1.3) { if (enemyContact('forest', () => { ch.position.set(p.x + 9, 0, p.z - 9); })) { chaseState = null; return; } }
  if (Math.hypot(p.x, p.z) < 2.6) escapeForest();
}
function escapeForest() {
  chaseState = null; storyRef.chaser.visible = false;
  storyFlags.add('escaped-forest');
  enterZone('road', [zones.road.spawn.x, 0, zones.road.spawn.z]);
  showToast('THE CAR NEVER LEFT THE CLEARING. THE ROAD TAKES YOU BACK.');
  updateMissions();
}
function storyTick(dt, t) {
  try { updatePorchPrimo(dt); updateAtmosphere(); updateEscalation(dt); updateCellarHunt(dt, t); updateChurchBell(dt); updateCinematic(); } catch (err) { console.error('primo', err); }
  try {
    updateEmitters(dt);
    updateIndustryNoise(dt);
    updateWindAudio();
    updateWindParticles(dt, t);
    if (CUT.forestCar) pendingCar = false;
    if (pendingCar && !dialogueOpen && gameStarted && !gameEnded && currentZone === 'abattoir') { pendingCar = false; beginForestCar(); }
    if (storyScene) updateStoryScene(dt, t);
    if (chaseState) updateChase(dt, t);
    v6Tick(dt, t); v8Tick(dt, t);
  } catch (err) { console.error('story', err); }
}


// =============================================================================
// v3.5: textures (photos and procedural), the opening walk out of the dark,
// wind in the air and in the sound.
// =============================================================================
function repeatTex(canvas, rep) {
  const t = new THREE.CanvasTexture(canvas); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 8; return t;
}
// A photograph loaded into a texture; until it arrives the material shows its base colour.
function photoTexture(url, rep, color = true) {
  const t = new THREE.Texture(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 8; t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  new THREE.ImageLoader().load(url, (img) => { t.image = img; t.needsUpdate = true; }, undefined, () => console.warn('Texture not found:', url));
  return t;
}
function grassTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#3f4a25'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, h = Math.random();
    const col = h < .55 ? 'rgba(' + Math.floor(70 + Math.random() * 40) + ',' + Math.floor(95 + Math.random() * 50) + ',40,.75)'
      : h < .85 ? 'rgba(40,50,25,.7)' : 'rgba(120,105,58,.5)';
    g.strokeStyle = col; g.lineWidth = 1 + Math.random() * 1.2;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (Math.random() - .5) * 4, y - 6, x + (Math.random() - .5) * 8, y - 12 - Math.random() * 8); g.stroke();
  }
  for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(60,45,30,.35)'; g.beginPath(); g.ellipse(Math.random() * 512, Math.random() * 512, 6 + Math.random() * 14, 4 + Math.random() * 8, 0, 0, Math.PI * 2); g.fill(); }
  return repeatTex(c, 40);
}
function metalTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#6c7074'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, len = 40 + Math.random() * 200, v = Math.floor(90 + Math.random() * 90);
    g.strokeStyle = 'rgba(' + v + ',' + (v + 3) + ',' + (v + 6) + ',' + (.1 + Math.random() * .25) + ')';
    g.lineWidth = .6 + Math.random() * 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y + (Math.random() - .5) * .6); g.stroke();
  }
  for (let i = 0; i < 70; i++) { g.fillStyle = 'rgba(30,28,26,' + (.15 + Math.random() * .2) + ')'; g.beginPath(); g.ellipse(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 10, 1 + Math.random() * 4, Math.random() * 3, 0, Math.PI * 2); g.fill(); }
  for (let i = 0; i < 14; i++) { g.strokeStyle = 'rgba(210,210,200,.25)'; g.lineWidth = 1; g.beginPath(); const x = Math.random() * 512, y = Math.random() * 512; g.moveTo(x, y); g.lineTo(x + (Math.random() - .5) * 60, y + (Math.random() - .5) * 60); g.stroke(); }
  return repeatTex(c, 2);
}
function rustTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#6e3b22'; g.fillRect(0, 0, 512, 512);
  const cols = ['rgba(140,70,30,.35)', 'rgba(60,30,18,.4)', 'rgba(190,120,60,.25)', 'rgba(35,25,20,.35)'];
  for (let i = 0; i < 180; i++) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.ellipse(Math.random() * 512, Math.random() * 512, 6 + Math.random() * 30, 4 + Math.random() * 20, Math.random() * 3, 0, Math.PI * 2); g.fill(); }
  for (let i = 0; i < 60; i++) { g.strokeStyle = 'rgba(40,22,14,.22)'; g.lineWidth = 2 + Math.random() * 3; const x = Math.random() * 512; g.beginPath(); g.moveTo(x, Math.random() * 512); g.lineTo(x + (Math.random() - .5) * 10, 512 * Math.random() + 80); g.stroke(); }
  for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(210,140,70,.35)'; g.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 3, 1 + Math.random() * 3); }
  return repeatTex(c, 2);
}
// Wind strength per place: open ground and the forest feel it most; inside the house barely at all.
function windStrengthFor(name) { const W = { road: .55, forest: .95, abattoir: .35, home: .12, church: .7, ruin: .45, cellar: .02 }; return W[name] ?? .2; }
let windAudio = null;
function ensureWindAudio() {
  if (windAudio || !audio || !audio.ctx || !audio.master) return;
  const ctx = audio.ctx, len = ctx.sampleRate * 4;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = .6;
  const gain = ctx.createGain(); gain.gain.value = .02;
  const gust = ctx.createOscillator(); gust.frequency.value = .11; const gg = ctx.createGain(); gg.gain.value = .014;
  const sway = ctx.createOscillator(); sway.frequency.value = .37; const sg = ctx.createGain(); sg.gain.value = 160;
  gust.connect(gg); gg.connect(gain.gain); sway.connect(sg); sg.connect(bp.frequency);
  src.connect(bp); bp.connect(gain); gain.connect(audio.master);
  src.start(); gust.start(); sway.start();
  windAudio = { gain };
}
function updateWindAudio() {
  ensureWindAudio(); if (!windAudio) return;
  easeParam(windAudio.gain.gain, .02 + windStrengthFor(currentZone) * .07, audio.ctx, .8);
}
// Dust and leaves carried past the camera; they follow the player and only show outdoors.
const WIND_N = 260, windPos = new Float32Array(WIND_N * 3);
const windGeo = new THREE.BufferGeometry(); windGeo.setAttribute('position', new THREE.BufferAttribute(windPos, 3));
const windPts = new THREE.Points(windGeo, new THREE.PointsMaterial({ map: dropTex(), color: 0xcfc8b8, size: .06, transparent: true, opacity: .35, depthWrite: false }));
windPts.frustumCulled = false; windPts.visible = false; scene.add(windPts);
function respawnWind(i) { windPos[i*3] = (Math.random() - .5) * 24; windPos[i*3+1] = Math.random() * 4; windPos[i*3+2] = (Math.random() - .5) * 24; }
for (let i = 0; i < WIND_N; i++) respawnWind(i);
function updateWindParticles(dt, t) {
  const strength = windStrengthFor(currentZone);
  windPts.visible = gameStarted && (currentZone === 'road' || currentZone === 'forest') && strength > .2;
  if (!windPts.visible) return;
  windPts.position.copy(camera.position);
  const gust = strength * (.7 + .3 * Math.sin(t * .0009) + .2 * Math.sin(t * .0023));
  for (let i = 0; i < WIND_N; i++) {
    windPos[i*3] += gust * 6 * dt; windPos[i*3+1] += (-.4 + Math.sin(t * .002 + i) * .2) * dt; windPos[i*3+2] += gust * 1.2 * dt;
    if (Math.abs(windPos[i*3]) > 12 || Math.abs(windPos[i*3+2]) > 12 || windPos[i*3+1] < 0) respawnWind(i);
  }
  windGeo.attributes.position.needsUpdate = true;
}
// The walk out of the dark: the camera comes up the road from the fog behind, and the darkness thins as he walks.
function startIntro() {
  if (storyFlags.has('intro-seen')) return;
  storyFlags.add('intro-seen');
  $('intro-dark').style.opacity = '1';
  storyScene = { type: 'intro', t: 0, dur: 44, i: 0, lines: [
    [1, 'Voice: I came up the lane in the dark. The dark is where I left everything else.'],
    [7, 'Voice: People have always said I listen too well. I hear the pause before a sentence, the room between the words.'],
    [13, 'Voice: Nothing in me has ever asked to be filled. It is easy to empty a room like that, and I have never minded the quiet.'],
    [19, 'Voice: A letter came, with a name in it. I answered by walking, because walking asks nothing back.'],
    [25, 'Voice: The house at the end of the road has waited a long time for someone who listens. I am only the one who did not leave.'],
    [31, 'Voice: Stay quiet. The fog is listening too, and it does not repeat what it hears.'],
    [37, 'Voice: The lamp is lit. Someone is holding the door open.'],
    [40, 'Il Primo: Good evening. You found us. I kept the light on.']] };
}
function endIntro() {
  storyScene = null;
  clearTimeout(storyLine.timer);
  $('subtitle-wrap').classList.remove('visible');
  $('intro-dark').style.opacity = '0';
  $('objective-text').textContent = 'Reach the farmhouse gate.';
}


// =============================================================================
// v3.6: Il Primo's face, his vanishing and return, difficulty, rewards and
// penalties, one conversation per person, zone soundscapes and the finale.
// =============================================================================
// A face after Francis Bacon's Head VI (1949): a screaming head in a dark cage of brushed strokes.
function headVICanvas() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#1b1210'; g.fillRect(0, 0, 512, 512);
  const grd = g.createRadialGradient(256, 230, 40, 256, 256, 260); grd.addColorStop(0, '#b7a28c'); grd.addColorStop(.7, '#6e5b4e'); grd.addColorStop(1, '#1b1210');
  g.fillStyle = grd; g.beginPath(); g.ellipse(256, 240, 170, 215, 0, 0, Math.PI * 2); g.fill();
  for (let i = 0; i < 90; i++) { g.strokeStyle = 'rgba(' + (60 + Math.random() * 60 | 0) + ',' + (40 + Math.random() * 30 | 0) + ',' + (35 + Math.random() * 20 | 0) + ',.45)'; g.lineWidth = 2 + Math.random() * 7;
    const x = 110 + Math.random() * 290; g.beginPath(); g.moveTo(x, 40 + Math.random() * 80); g.quadraticCurveTo(x + (Math.random() - .5) * 40, 260, x + (Math.random() - .5) * 30, 470); g.stroke(); }
  g.fillStyle = '#0b0606'; g.beginPath(); g.ellipse(256, 330, 62, 84, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#e8dccb'; for (let i = 0; i < 10; i++) g.fillRect(212 + i * 8, 262, 5, 16);
  g.fillStyle = '#050303';
  [[196, 205], [316, 205]].forEach(([x, y]) => { g.beginPath(); g.ellipse(x, y, 30, 20, .2, 0, Math.PI * 2); g.fill(); });
  g.strokeStyle = 'rgba(15,10,8,.85)'; g.lineWidth = 9;
  for (let x = 60; x <= 460; x += 56) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 12, 512); g.stroke(); }
  return c;
}
function headMaterial() {
  if (!HEAD_TEX) { HEAD_TEX = new THREE.CanvasTexture(headVICanvas()); HEAD_TEX.colorSpace = THREE.SRGBColorSpace; }
  return new THREE.MeshStandardMaterial({ map: HEAD_TEX, roughness: .85 });
}
function headVIDataUrl() { if (!JUMP_URL) JUMP_URL = headVICanvas().toDataURL(); return JUMP_URL; }
function paintingTexture(kind) {
  if (PAINT_TEX[kind]) return PAINT_TEX[kind];
  const c = document.createElement('canvas'); c.width = 256; c.height = 320; const g = c.getContext('2d');
  g.fillStyle = '#2a1d17'; g.fillRect(0, 0, 256, 320);
  if (kind === 0) { g.fillStyle = '#8a7060'; g.beginPath(); g.ellipse(128, 130, 52, 66, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#0a0606'; g.beginPath(); g.ellipse(128, 160, 22, 14, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#1a0e0a'; g.lineWidth = 16; g.beginPath(); g.moveTo(40, 300); g.quadraticCurveTo(128, 60, 216, 300); g.stroke(); }
  else { g.fillStyle = '#050403'; g.beginPath(); g.arc(128, 120, 60, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#6a5a4a'; g.lineWidth = 6; g.strokeRect(96, 200, 64, 90); g.beginPath(); g.moveTo(96, 200); g.lineTo(96, 290); g.stroke(); }
  for (let i = 0; i < 80; i++) { g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 3 + Math.random() * 5; const x = Math.random() * 256; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (Math.random() - .5) * 20, 320); g.stroke(); }
  PAINT_TEX[kind] = new THREE.CanvasTexture(c); PAINT_TEX[kind].colorSpace = THREE.SRGBColorSpace; return PAINT_TEX[kind];
}
function difficultyTier() { for (const m of MISSIONS) if (m.done()) seenMissions.add(m.id); return Math.min(6, seenMissions.size); }
function primoSpeedBonus() { return difficultyTier() * .13; }
// Choices lead to small rewards or penalties; the table is keyed by speaker and choice index.
function applyChoiceEffect(key,index,npc=null){
 const row=CHOICE_EFFECTS[key],entry=row?.[index]||null;
 const [severity,effect]=entry?entry.split(':'):[index>0?'bad':'good','none'];
 if(severity==='bad'&&npc)coldStare(npc);
  if (effect === 'map') {
    if (storyFlags.has('map')) return; storyFlags.add('map');
    journal.push({ id: 'map', title: 'Folded map', description: 'The farmhouse plan. The road runs north to the house. The slaughterhouse lies east, behind the barn. The church is past the canal. The forest begins where the lamp goes out.', kind: 'map', zone: currentZone });
    updateJournalCount(); showToast('YOU RECEIVE A FOLDED MAP.');
  } else if (effect === 'health') { fear = Math.max(0, fear - .22); showToast('YOUR BREATHING SLOWS.'); }
  else if (effect === 'key') {
    if (storyFlags.has('key-east')) return;
    storyFlags.add('key-east');
    const hg = zones.home.group;
    [-2.2, 2.2].forEach((x, i) => { const pm = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.4), new THREE.MeshStandardMaterial({ map: paintingTexture(i), roughness: .9 })); pm.position.set(x, 1.8, 8.85); pm.rotation.y = Math.PI; hg.add(pm); });
    addLook(hg, -2.2, 1.8, 8.4, 'Two paintings', 'Two canvases. The left shows a hooded figure with its face smeared away, its mouth open. The right shows an empty chair under a black sun. Both were painted from the same chair.');
    journal.push({ id: 'key-east', title: 'Key to the east room', description: 'A brass key with a paper tag: "East room. Two paintings. Do not turn them round."', kind: 'key', zone: currentZone });
    updateJournalCount(); showToast('A KEY TO THE EAST ROOM.');
  }
}
// v29: the answer landed badly. Nothing jumps out. The person stops talking, and their face goes
// cold, and they keep looking at Tobia after the conversation is over, for longer than is polite.
function coldStare(npc) {
  npc.forceEmo = { contempt: .55, anger: .2 }; npc.stareUntil = elapsed + 14; society?.tenseExt?.(.12);
  setTimeout(() => { if (npc.forceEmo?.contempt === .55) npc.forceEmo = null; }, 14000);
}
let demiseVision=null;
function showThirteenDemises(sourceNpc=null){
 if(!zone)return;
 if(demiseVision?.group?.parent)demiseVision.group.parent.remove(demiseVision.group);
 const group=new THREE.Group(),dir=new THREE.Vector3();camera.getWorldDirection(dir);dir.y=0;dir.normalize();
 const center=playerAnchor.position.clone().addScaledVector(dir,4.8);group.position.set(center.x,0,center.z);group.rotation.y=Math.atan2(-dir.x,-dir.z);zone.group.add(group);
 const materials=[];
 for(let i=0;i<13;i++){
  const figure=new THREE.Group();
  const shadow=new THREE.MeshStandardMaterial({color:i%3===0?0x50302a:0x191a17,roughness:1,transparent:true,opacity:.86,depthWrite:false});
  const ash=new THREE.MeshStandardMaterial({color:0x82786a,roughness:1,transparent:true,opacity:.54,depthWrite:false});
  const body=new THREE.Mesh(new THREE.CapsuleGeometry(.15,.56,4,7),shadow);body.position.y=.78;body.scale.set(1.05,1.12,.56);figure.add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.12,8,7),ash);head.position.y=1.48;head.scale.set(.82,1.12,.7);figure.add(head);
  for(const side of [-1,1]){
   const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.04,.38,4,6),shadow);arm.position.set(side*.22,.94,0);arm.rotation.z=side*([.8,-.55,.15,1.15][(i+side+4)%4]);figure.add(arm);
   const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.05,.35,4,6),shadow);leg.position.set(side*.085,.28,.02);leg.rotation.z=side*([.45,0,-.6,.2][(i+side+4)%4]);figure.add(leg);
  }
  const noose=new THREE.Mesh(new THREE.TorusGeometry(.12,.017,5,14),ash);noose.position.y=1.68;figure.add(noose);
  const a=(i/12-.5)*2.25,offset=Math.sin(a)*5.5,depth=Math.cos(a)*.65;
  figure.position.set(offset,.02,depth);figure.rotation.z=[-.72,.24,1.18,0][i%4];figure.rotation.x=[.35,-.45,0,.85][i%4];figure.scale.setScalar(.88+(i%4)*.06);group.add(figure);
  const stain=new THREE.Mesh(new THREE.CircleGeometry(.22+(i%3)*.04,14),new THREE.MeshBasicMaterial({map:paintPool(i),color:0x7a5656,transparent:true,opacity:.8,depthWrite:false}));
  stain.rotation.x=-Math.PI/2;stain.position.set(offset,.012,depth);group.add(stain);
  [shadow,ash,stain.material].forEach(m=>{m.userData.baseOpacity=m.opacity;materials.push(m);});
 }
 demiseVision={group,materials,t:0,duration:4.8,sourceNpc};glitchPulse=Math.max(glitchPulse,1.35);fear=Math.min(1,fear+.16);audio?.killingAudio();audio?.killSting();
}
function updateThirteenDemises(dt){
 if(!demiseVision)return;
 const v=demiseVision;v.t+=dt;const fade=THREE.MathUtils.smoothstep(v.t,2.2,v.duration);
 v.materials.forEach(m=>{m.opacity=m.userData.baseOpacity*(1-fade);});
 v.group.scale.setScalar(.94+Math.sin(v.t*6)*.025);v.group.position.y=Math.sin(v.t*1.8)*.035;
 if(v.t>=v.duration){v.group.parent?.remove(v.group);demiseVision=null;}
}
function flashFragment(kind='room-tone',duration=145){
  const c=document.createElement('canvas');c.width=640;c.height=420;
  const g=c.getContext('2d');g.fillStyle='#090907';g.fillRect(0,0,640,420);
  const grain=()=>{for(let i=0;i<1100;i++){g.fillStyle=Math.random()>.5?'rgba(220,210,190,.05)':'rgba(0,0,0,.15)';g.fillRect(Math.random()*640,Math.random()*420,1+Math.random()*3,1);}};
  g.save();g.translate(320,210);g.rotate((Math.random()-.5)*.025);
  if(kind==='heater'||kind==='dark-heater'){
    g.fillStyle='#49453c';g.beginPath();g.moveTo(-110,-135);g.lineTo(92,-132);g.lineTo(116,100);g.lineTo(-124,105);g.closePath();g.fill();
    g.fillStyle='#1b1c18';g.fillRect(-100,-95,200,34);for(let i=0;i<8;i++){g.strokeStyle='rgba(180,160,130,.5)';g.lineWidth=4;g.beginPath();g.moveTo(-86+i*24,-89);g.lineTo(-86+i*24,-62);g.stroke();}
    for(let i=0;i<3;i++){g.fillStyle=['#7b3828','#a14b29','#5b3126'][i];g.beginPath();g.ellipse(-62+i*62,4,26,72,0,0,Math.PI*2);g.fill();}
    g.strokeStyle='#b3a48a';g.lineWidth=8;g.beginPath();g.arc(0,5,137,Math.PI*1.08,Math.PI*1.92);g.stroke();
  }else if(kind==='earplugs'||kind==='dark-earplugs'){
    for(const x of [-78,78]){g.fillStyle='#8f6961';g.beginPath();g.ellipse(x,0,28,68,x/150,0,Math.PI*2);g.fill();g.fillStyle='#2b2420';g.beginPath();g.arc(x,-50,19,0,Math.PI*2);g.fill();}
    g.strokeStyle='#a9926b';g.lineWidth=4;g.beginPath();g.arc(0,0,145,-1.1,1.1);g.stroke();
    g.fillStyle='#d3c5a6';g.font='18px monospace';g.fillText('C',-6,132);
  }else if(kind==='book'||kind==='dark-book'){
    g.fillStyle='#4c3b2d';g.beginPath();g.moveTo(-135,-145);g.lineTo(8,-122);g.lineTo(12,146);g.lineTo(-140,120);g.closePath();g.fill();
    g.fillStyle='#bdb39b';g.beginPath();g.moveTo(8,-122);g.lineTo(140,-145);g.lineTo(140,120);g.lineTo(12,146);g.closePath();g.fill();
    g.strokeStyle='#5a4a39';g.lineWidth=4;for(let y=-83;y<100;y+=17){g.beginPath();g.moveTo(25,y);g.lineTo(117,y-6);g.stroke();}
    g.fillStyle='#241b16';g.font='19px serif';g.fillText('WILL NOTHINGNESS',-116,-90);
  }else if(kind==='reel'||kind==='dark-reel'||kind==='room-tone'){
    for(const x of [-95,95]){g.strokeStyle='#a19a83';g.lineWidth=10;g.beginPath();g.arc(x,-10,74,0,Math.PI*2);g.stroke();g.strokeStyle='#4c4b42';g.lineWidth=5;g.beginPath();g.arc(x,-10,44,0,Math.PI*2);g.stroke();g.fillStyle='#1e201c';g.beginPath();g.arc(x,-10,15,0,Math.PI*2);g.fill();for(let i=0;i<6;i++){const a=i*Math.PI/3;g.strokeStyle='#7e796b';g.lineWidth=7;g.beginPath();g.moveTo(x,-10);g.lineTo(x+Math.cos(a)*58,-10+Math.sin(a)*58);g.stroke();}}
    g.strokeStyle='#b4a88b';g.lineWidth=3;g.beginPath();g.moveTo(-18,-3);g.lineTo(-4,28);g.lineTo(13,28);g.lineTo(23,-2);g.stroke();
  }else if(kind==='report'||kind==='dark-report'){
    g.fillStyle='#b6aa8d';g.fillRect(-120,-155,240,310);g.strokeStyle='#64584a';g.lineWidth=2;
    for(let y=-105;y<95;y+=24){g.beginPath();g.moveTo(-90,y);g.lineTo(89,y);g.stroke();}
    g.fillStyle='#7e1d18';g.font='bold 31px monospace';g.translate(4,12);g.rotate(-.22);g.fillText('03:17',-62,0);g.restore();g.save();g.translate(320,210);
  }else if(kind==='script'||kind==='dark-script'){
    g.strokeStyle='#a79a80';g.lineWidth=8;g.lineCap='round';
    for(let i=0;i<14;i++){const x=-220+i*33;g.beginPath();g.moveTo(x,-110+(i%3)*17);g.lineTo(x+12,80-(i%4)*20);g.lineTo(x+24,-60+(i%5)*13);g.stroke();}
    g.strokeStyle='#8c241f';g.lineWidth=5;g.beginPath();g.arc(0,0,156,0,Math.PI*2);g.stroke();
  }else if(kind==='tea'){
    g.fillStyle='#c8b79a';g.beginPath();g.ellipse(0,42,120,27,0,0,Math.PI*2);g.fill();
    g.fillStyle='#e1d8c4';g.beginPath();g.moveTo(-85,-46);g.quadraticCurveTo(-82,95,-26,84);g.lineTo(61,84);g.quadraticCurveTo(107,52,85,-46);g.closePath();g.fill();
    g.strokeStyle='#bfb29a';g.lineWidth=13;g.beginPath();g.arc(91,9,42,-1.2,1.5);g.stroke();
    g.fillStyle='#29211c';g.beginPath();g.ellipse(0,-44,84,17,0,0,Math.PI*2);g.fill();
    g.strokeStyle='#61241f';g.lineWidth=5;g.beginPath();g.moveTo(-12,-8);g.lineTo(-2,58);g.stroke();
  }else if(kind==='collapse'){
    g.strokeStyle='#9a8a76';g.lineWidth=18;g.beginPath();g.moveTo(-15,-150);g.lineTo(-6,-36);g.lineTo(-78,86);g.stroke();
    g.fillStyle='#a69a86';g.beginPath();g.ellipse(-20,-165,44,62,-.2,0,Math.PI*2);g.fill();
    g.strokeStyle='#4e2621';g.lineWidth=5;g.beginPath();g.moveTo(-10,-120);g.lineTo(45,125);g.stroke();
  }else if(kind==='nosebleed'){
    g.fillStyle='#a99b89';g.beginPath();g.ellipse(0,-4,95,142,0,0,Math.PI*2);g.fill();
    g.fillStyle='#17110e';g.beginPath();g.ellipse(-35,-24,17,12,0,0,Math.PI*2);g.ellipse(35,-24,17,12,0,0,Math.PI*2);g.fill();
    g.strokeStyle='#791b19';g.lineWidth=9;g.beginPath();g.moveTo(5,5);g.bezierCurveTo(18,45,-24,63,-13,136);g.stroke();
  }else{
    g.fillStyle='#a79b84';g.beginPath();g.ellipse(0,-14,91,128,-.08,0,Math.PI*2);g.fill();
    g.fillStyle='#080808';g.beginPath();g.ellipse(-30,-24,19,12,0,0,Math.PI*2);g.ellipse(30,-24,19,12,0,0,Math.PI*2);g.fill();
    g.strokeStyle='#17100e';g.lineWidth=18;g.beginPath();g.moveTo(-68,145);g.quadraticCurveTo(0,0,72,144);g.stroke();
  }
  g.restore();grain();
  const el=document.createElement('div');
  el.style.cssText='position:fixed;inset:0;z-index:70;pointer-events:none;background:rgba(0,0,0,.18) center/cover no-repeat;mix-blend-mode:screen;opacity:.92;filter:contrast(1.5) sepia(.35);';
  el.style.backgroundImage='url('+c.toDataURL('image/png')+')';
  document.body.appendChild(el);
  setTimeout(()=>{el.style.opacity='0';setTimeout(()=>el.remove(),45);},Math.max(65,duration));
  glitchPulse=Math.max(glitchPulse,.45);return el;
}
function jumpscare() {
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;inset:0;z-index:50;background:#000 center/cover no-repeat;pointer-events:none';
  el.style.backgroundImage = 'url(' + headVIDataUrl() + ')';
  document.body.appendChild(el);
  audio?.stinger(1); glitchPulse = Math.max(glitchPulse, 1.6); fear = Math.min(1, fear + .2);
  setTimeout(() => el.remove(), 380);
}
function trip() {
  const w = $('world'); if (!w) return;
  mosh(.45, 6);   // v60: no colour wheel; what the pills do to the eye is the only distortion
}
// Soundscapes: a choir in the church, dissonant stabs in the slaughterhouse, scraping in the house, drones elsewhere.
function stab(ctx, dest, f, v) {
  const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
  const g = ctx.createGain(), t = ctx.currentTime; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .05); g.gain.exponentialRampToValueAtTime(.0001, t + 1.6);
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 3;
  o.connect(bp); bp.connect(g); g.connect(dest); o.start(t); o.stop(t + 1.7);
}
function stopAtmosphere() {
  atmo.timers.forEach(clearInterval);
  atmo.nodes.forEach(n => { try { n.stop?.(); } catch (e) {} try { n.disconnect?.(); } catch (e) {} });
  atmo.nodes = []; atmo.timers = [];
}
function startAtmosphere(name) {
  if (!audio || !audio.ctx || !audio.master) return;
  stopAtmosphere();
  const ctx = audio.ctx, g = ctx.createGain(); g.gain.value = 0; g.connect(audio.master);
  g.gain.setTargetAtTime(.34, ctx.currentTime, 2); atmo.gain = g; atmo.nodes.push(g);
  const osc = (f, type, vol) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; const v = ctx.createGain(); v.gain.value = vol; o.connect(v); v.connect(g); o.start(); atmo.nodes.push(o, v); return o; };
  if (name === 'church') {
    // Orthodox-style chant: a dark modal chord with slow vibrato, and a minor second rubbing against it.
    [146.8, 174.6, 220, 261.6, 329.6].forEach((f, i) => { const o = osc(f, 'sine', .24); const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 4.6 + i * .2; lg.gain.value = 3.5; lfo.connect(lg); lg.connect(o.detune); lfo.start(); atmo.nodes.push(lfo, lg); });
    osc(277.2, 'sine', .03);
  } else if (name === 'abattoir') {
    atmo.timers.push(setInterval(() => { [0, 1, 6, 11, 13].forEach(semi => stab(ctx, g, 110 * Math.pow(2, semi / 12), .12)); }, 2600));
  } else if (name === 'home' || name === 'ruin') {
    atmo.timers.push(setInterval(() => stab(ctx, g, 700 * Math.pow(2, Math.random() * 1.4), .07), 1700));
    osc(58.3, 'triangle', .05);
  } else if (name === 'cellar') {
    osc(55, 'sine', .06); osc(57.6, 'sine', .06);
  } else if (name === 'forest' || name === 'road') {
    osc(73.4, 'sine', .05); osc(103.8, 'sine', .03);
  } else { osc(90, 'sine', .04); }
}
function updateAtmosphere() {
  if (!audio || !audio.ctx || !currentZone) return;
  if (atmo.zone !== currentZone) { atmo.zone = currentZone; startAtmosphere(currentZone); }
}
// Finale: you walk toward a fire in the fog; the noise thins to white; the eye appears once, then the screen goes white.
function eyeMesh() {
  const g = new THREE.Group();
  const sclera = new THREE.Mesh(new THREE.SphereGeometry(.5, 24, 16), new THREE.MeshStandardMaterial({ color: 0xddd6c0, roughness: .3 }));
  sclera.scale.set(1.5, .85, .5); g.add(sclera);
  const iris = new THREE.Mesh(new THREE.SphereGeometry(.22, 16, 12), new THREE.MeshStandardMaterial({ color: 0x4a3420, roughness: .4 }));
  iris.position.set(0, 0, .26); g.add(iris);
  const pupil = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 10), new THREE.MeshBasicMaterial({ color: 0x000000 }));
  pupil.position.set(0, 0, .33); g.add(pupil);
  return g;
}
function finaleThen(choice) {
  if (storyScene || !currentZone || !zones[currentZone]) { resolveEnding(choice); return; }
  $('ending-screen').classList.remove('active');
  const p = playerAnchor.position.clone(), zg = zones[currentZone].group;
  const fg = new THREE.Group(); fg.position.set(p.x, 0, p.z - 9); zg.add(fg);
  makeEmitter(fg, 0, .1, 0, 'fire'); makeEmitter(fg, 0, .9, 0, 'smoke');
  const eye = eyeMesh(); eye.position.set(p.x, 1.7, p.z - 11); eye.visible = false; zg.add(eye);
  storyScene = { type: 'finale', t: 0, dur: 34, i: 0, fg, eye, choice, from: p, to: new THREE.Vector3(p.x, 0, p.z - 6.5), lines: [
    [1, 'Voice: Come closer. The fire is not hot. It only looks like something that should be.'],
    [7, 'Voice: You walked this far on your own feet. Nobody dragged you. That is the part I cannot forgive, or envy.'],
    [14, 'Voice: Listen. The noise is getting thinner. You are the last thing in this room that has not been emptied.'],
    [21, 'Voice: Now there is only white. It is not a light. It is the room, finally quiet.'],
    [27, 'Voice: Look at me once. Just once.']] };
}
function updateFinale(s, dt) {
  const k = THREE.MathUtils.smoothstep(s.t, 0, s.dur - 7);
  camera.position.lerpVectors(s.from.clone().setY(1.6), s.to.clone().setY(1.6), k);
  camera.position.x += Math.sin(s.t * .6) * .04; camera.position.y += Math.sin(s.t * 2) * .02;
  camera.lookAt(s.fg.position.x, 1.4, s.fg.position.z);
  if (scene.fog) scene.fog.density = .05 + k * .24;
  if (audio && audio.ctx && Math.random() < dt * (2 + k * 4)) stab(audio.ctx, audio.master, 180 + Math.random() * 900, .04 * Math.max(0, 1 - (s.t - 18) / 14));
  const white = $('finale-white'); if (white) white.style.opacity = String(THREE.MathUtils.clamp((s.t - 24) / 8, 0, 1));
  if (s.t > 27) { s.eye.visible = true; s.eye.scale.setScalar(1 + (s.t - 27) * .03); }
  if (s.t >= s.dur) {
    storyScene = null; s.eye.visible = false; s.fg.parent?.remove(s.fg); s.eye.parent?.remove(s.eye);
    resolveEnding(s.choice);
    setTimeout(() => { if (white) white.style.opacity = '0'; }, 1600);
  }
}

// The porch Il Primo leaves after his first words, and returns later as the enemy.
function updatePorchPrimoOld() {
  if (!storyFlags.has('primo-first-contact') || storyFlags.has('porch-primo-gone') || dialogueOpen) return;
  for (const zn of Object.values(zones)) {
    const ix = zn.interactables.findIndex(i => i.isOpeningPrimo);
    if (ix >= 0) {
      const p = zn.interactables.splice(ix, 1)[0]; p.object.visible = false;
      storyFlags.add('porch-primo-gone'); showToast('HE IS NO LONGER ON THE PORCH.'); glitchPulse = Math.max(glitchPulse, .6);
      return;
    }
  }
}


// =============================================================================
// v5: Il Primo's tiers and monologues, claustrophobic escalation, the cellar hunt
// (the record is far away, and he laughs as he moves), cinematic bars, hidden details.
// =============================================================================
let escTier = 0;
const PRIMO_TIER_LINES = {
  // He never commands. He asks questions he already knows the answer to, and misquotes.
  1: ['Il Primo: Have you counted the chairs yet? Everyone does, the first hour. What number did you get?', 'Il Primo: You listen like a man who expects to be paid for it. That is not a criticism.'],
  2: ['Il Primo: “Become who you are.” Do you know who you are, Tobia, or only what you repair?', 'Il Primo: Notice how no one in this house has been told to do anything. I would like you to notice that.'],
  3: ['Il Primo: Nothing is true, everything is permitted. It is in the same book. Look for it.', 'Il Primo: I do not like the sound of things. I like the second before the sound. Do you know that second?'],
  4: ['Il Primo: When you were a boy, did you ever stand very far from something falling, and wait? The waiting is the best part.', 'Il Primo: I write down what people choose. You would be surprised how rarely it is what they say.'],
  5: ['Il Primo: You could stop me. You know that. You have known it since the porch. Why haven’t you?', 'Il Primo: My father’s crew brought down a quarry face on a man. The sound came a second late. I have been living in that second.'],
  6: ['Il Primo: Come down. The platter is empty. That is not the same as silent.', 'Il Primo: I put the earplugs in for the church. I will take them out for you. Isn’t that a kind of respect?']
};
function startMonologue(lines, dur = 16) {
  if (storyScene) return;
  const lastLineAt = 1 + Math.max(0, lines.length - 1) * 6;
  const lastLineText = lines.length ? String(lines[lines.length - 1]) : '';
  const cleanLastLine = lastLineText.replace(/^[^:]*:\s*/, '');
  const lastWhisperDuration = Math.min(4.8, .9 + cleanLastLine.length * .045);
  const subtitleEndAt = lastLineAt + lastWhisperDuration + .16;
  storyScene = {
    type: 'hold', t: 0, dur: Math.max(dur, subtitleEndAt), i: 0,
    lines: lines.map((l, k) => [1 + k * 6, l]),
    subtitleEndAt, subtitleHidden: false
  };
}
// Escalation: each completed mission brings a monologue, thicker fog, a tighter vignette and more grain.
function updateEscalation(dt) {
  const tier = difficultyTier();
  if (tier !== escTier) {
    escTier = tier;
    if (PRIMO_TIER_LINES[tier] && !storyFlags.has('primo-gone')) startMonologue(PRIMO_TIER_LINES[tier], 15);
  }
  const z = zones[currentZone];
  if (scene.fog && z && z.fog && scene.fog === z.fog && !storyScene) scene.fog.density = z.density * (1 + tier * .11);
  const vig = document.getElementById('vignette');
  if (vig) vig.style.background = 'radial-gradient(ellipse at center,transparent ' + (46 - tier * 3 - fear * 6) + '%,rgba(0,0,0,' + (.5 + tier * .06 + fear * .2).toFixed(2) + ') 84%,#000 130%)';
}
// The laugh: short stabs of filtered sawtooth, falling in pitch.
function laugh() {
  if (!audio || !audio.ctx || !audio.master) return;
  const ctx = audio.ctx, t0 = ctx.currentTime;
  for (let k = 0; k < 4; k++) {
    const t = t0 + k * .17, o = ctx.createOscillator(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(260 - k * 12, t); o.frequency.exponentialRampToValueAtTime(170 - k * 8, t + .14);
    bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 4;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.16, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + .14);
    o.connect(bp); bp.connect(g); g.connect(audio.master); o.start(t); o.stop(t + .16);
  }
}
// Static-enemy test mode: the cellar apparition no longer relocates or laughs from new positions.
function updateCellarHunt(dt, t) {
  // Intentionally stationary in every room.
}
// Cinematic bars during scenes; they slide in and out.
const LB = { top: document.createElement('div'), bottom: document.createElement('div') };
[LB.top, LB.bottom].forEach((b, i) => Object.assign(b.style, { position: 'fixed', left: '0', right: '0', height: '0', background: '#000', zIndex: '7', transition: 'height .9s ease', pointerEvents: 'none', [i ? 'bottom' : 'top']: '0' }));
document.body.append(LB.top, LB.bottom);
function updateCinematic() {
  const on = !!storyScene && storyScene.type !== 'hold';
  LB.top.style.height = on ? '11vh' : '0'; LB.bottom.style.height = on ? '11vh' : '0';
}
function crayonTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 192; const g = c.getContext('2d');
  g.fillStyle = '#d8d0b8'; g.fillRect(0, 0, 256, 192);
  const cols = ['#7a1f1a', '#2a2a2a', '#4a3f7a'];
  for (let i = 0; i < 13; i++) { g.fillStyle = cols[i % 3]; const x = 18 + (i % 7) * 34, y = 40 + Math.floor(i / 7) * 80;
    g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fill(); g.fillRect(x - 4, y + 9, 8, 26); }
  g.fillStyle = '#7a1f1a'; g.font = '14px monospace'; g.fillText('CONTA', 14, 180);
  return new THREE.CanvasTexture(c);
}
function tallyTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#3a342c'; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(210,200,170,.7)'; g.lineWidth = 3;
  for (let row = 0; row < 6; row++) for (let k = 0; k < 13; k++) {
    const x = 20 + k * 18, y = 24 + row * 36;
    if (k % 5 === 4) { g.beginPath(); g.moveTo(x - 60, y + 14); g.lineTo(x + 2, y - 14); g.stroke(); } else { g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x, y + 14); g.stroke(); }
  }
  return new THREE.CanvasTexture(c);
}
function phonographMesh() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(.9, .18, .7), M.darkWood); base.position.y = .09; g.add(base);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, .02, 28), M.black); disc.position.y = .2; g.add(disc);
  const horn = new THREE.Mesh(new THREE.CylinderGeometry(.05, .26, .45, 20, 1, true), M.brass || M.gold); horn.position.set(.12, .55, -.14); horn.rotation.set(-.6, 0, .3); g.add(horn);
  return g;
}
function buildCinematicExtras() {
  // The record: moved to the far corner of the cellar, where the lamp barely reaches.
  const cz = zones.cellar; const listen = cz && cz.interactables.find(i => i.type === 'listen');
  if (listen) {
    const pg = phonographMesh(); pg.position.set(7.2, 0, -6.4); cz.group.add(pg);
    listen.object = pg; listen.point = new THREE.Vector3(7.2, .9, -6.4); listen.radius = 2.4;
    listen.prompt = '[ E ] LISTEN TO THE WHITE — AT THE BACK OF THE CELLAR';
  }
  // Hidden details, each one a small unsettling note.
  const hz = zones.home.group;
  const crayon = new THREE.Mesh(new THREE.PlaneGeometry(.9, .68), new THREE.MeshStandardMaterial({ map: crayonTexture(), roughness: .9 }));
  crayon.position.set(-9.82, 1.6, -3.4); crayon.rotation.y = Math.PI / 2; hz.add(crayon);
  addLook(hz, -9.5, 1.6, -3.4, 'A child’s drawing', 'Crayon figures in a ring, thirteen of them, each with a dark mark where a mouth should be. The fourteenth is drawn in a different colour, and it has no hands.');
  const tally = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshStandardMaterial({ map: tallyTexture(), roughness: .95 }));
  tally.position.set(-11.82, 1.8, 2); tally.rotation.y = Math.PI / 2; zones.abattoir.group.add(tally);
  addLook(zones.abattoir.group, -11.4, 1.6, 2, 'Tally marks', 'Rows of tally marks, scratched into the plaster. Every fifth stroke crosses the four before it. Someone has counted the days since the last name was called.');
  addLook(zones.road.group, -6, .6, -20, 'The sack on the post', 'A feed sack tied to a fence post. Something inside it is still moving very slightly, and there is a number written on the cloth: 14.');
  addLook(zones.church.group, -5, .3, -6, 'Under the pew', 'A folded hymn sheet, pushed under the pew by someone who was afraid to be seen kneeling. The hymn is the one they sing before the fourteenth name.');
  const water = new THREE.Mesh(new THREE.CylinderGeometry(.34, .3, .14, 24), new THREE.MeshStandardMaterial({ color: 0x0c1213, roughness: .02, metalness: .3 }));
  water.position.set(-6, .8, 6); cz.group.add(water);
  addLook(cz.group, -6, .9, 6, 'A bowl of water', 'Still water in a enamel bowl. It reflects the ceiling, the lamp and the top of your head, but not the room you are standing in.');
}

function animateZone(t, dt) {
  updateCandles(t); updateRituals(t); updateEggs(t);
  rotatingMachines.forEach(m=>{if(m.piston){m.mesh.position.y=.75+Math.sin(t*.001*m.speed)*.11;}else m.mesh.rotation.z+=dt*m.speed;});
  zones.abattoir?.carcasses?.forEach(c=>{c.rotation.z=Math.sin(t*.00062+c.userData.hangPhase)*.035;c.rotation.x=Math.cos(t*.00047+c.userData.hangPhase)*.018;});
  for (const z of Object.values(zones)) {
    if (!z.group.visible) continue;
    if (z.mist) z.mist.children.forEach((s, i) => {
      s.position.x += Math.sin(t * .00021 + s.userData.phase) * dt * .20;
      s.position.z += Math.cos(t * .00017 + s.userData.phase * 1.3) * dt * .13;
      s.material.opacity = (.07 + dread * .07) * (z.name === 'cellar' ? .55 : 1);
    });
    [...new Set([...z.interactables.filter(x => x.type === 'npc'),...cultRoster.filter(n=>n.object.parent===z.group)])].forEach(n => {
      if(n.rig){personaAnimate(n,t,dt);return;}
      // v9 walk: a slower, heavier stride; arms swing forward and back, not sideways; no body roll.
      // Gait phase from ground covered (one full cycle per ~1.3 m stride), so feet do not skate.
      { const o=n.object.position,L=n._gLast||(n._gLast=o.clone()),d=Math.hypot(o.x-L.x,o.z-L.z); if(n.walking&&d<.5)n._gph=(n._gph||0)+d/1.3*Math.PI*2; L.copy(o); }
      const phase=t*.0011+n.phase, wph=(n._gph||0)+n.phase, stride=n.walking?Math.sin(wph):0;
      const bob=n.walking?Math.abs(Math.cos(wph))*-.022:Math.sin(phase)*.006;
      n.object.position.y = n.fate==='dead'?n.object.position.y:(n.baseY||0)+(n.seated?bob*.3:bob);
      if(n.seated){n.leftArm.rotation.z=-.08+Math.sin(phase)*.01;n.rightArm.rotation.z=.08-Math.sin(phase)*.01;}
      else if(n.walking){n.leftArm.rotation.z=-.09;n.rightArm.rotation.z=.09;n.leftArm.rotation.x=-stride*.38;n.rightArm.rotation.x=stride*.38;n.leftForearm.rotation.z=-.06;n.rightForearm.rotation.z=.06;n.leftForearm.rotation.x=-.22-Math.max(0,stride)*.18;n.rightForearm.rotation.x=-.22-Math.max(0,-stride)*.18;n.wasWalking=true;}
      else{if(n.wasWalking){n.leftArm.rotation.x=n.rightArm.rotation.x=0;n.leftForearm.rotation.x=n.rightForearm.rotation.x=0;n.wasWalking=false;}n.leftArm.rotation.z=-.11+Math.sin(phase)*.012;n.rightArm.rotation.z=.11-Math.sin(phase)*.012;n.leftForearm.rotation.z=-.12;n.rightForearm.rotation.z=.12;}
      if(!n.seated&&n.legs?.length===2){n.legs[0].rotation.x=stride*.42;n.legs[1].rotation.x=-stride*.42;n.shoes?.forEach(shoe=>{shoe.rotation.x=0;});}
      if(n.head){n.head.rotation.z=Math.sin(t*.0009+n.phase)*.05;n.head.rotation.x=-.03+Math.sin(t*.0007+n.phase)*.03;n.object.rotation.z=0;n.object.rotation.x=n.walking?.035:(n.object.rotation.x||0);}
      n.blinkTimer-=dt;if(n.blinkTimer<=0){n.blinkAmount=Math.min(1,n.blinkAmount+dt*15);if(n.blinkAmount>=1){n.blinkTimer=.12;n.blinkAmount=Math.max(0,n.blinkAmount-dt*15);}if(n.blinkAmount===0)n.blinkTimer=2.4+Math.random()*4.8;}
      n.lids?.forEach(lid=>{lid.scale.y=.08+n.blinkAmount*.72;lid.position.y=(lid.userData.baseY??1.955)-n.blinkAmount*.012;});
      personaAnimate(n,t,dt);
      
    });
  }
}
function clearSavedEvidence() { try { localStorage.removeItem(EVIDENCE_SAVE_KEY); } catch (_) {} }
// v64: every death is an ending: afterwards the house goes on, and the reconstruction lists what each of
// them said he whispered, and one blank line
function epilogueHTML() {
  const E = emptying?.primo?.epilogue?.(); if (!E) return '';
  return '<div class="epilogue"><p class="ledger-head">AFTERWARDS</p>' + E.after.map(l => `<p>${l}</p>`).join('') +
    '<p class="ledger-head">WHAT EACH OF THEM SAID HE WHISPERED</p>' + E.whispers.map(l => `<p>${l}</p>`).join('') + '<p class="epilogue-blank">______________________________</p></div>';
}
function triggerDeath(reason='THE ROOM HAS FOUND YOU',copy='The recording continues for eleven seconds after the body has stopped.') {
  clearSavedEvidence();
  bloodSplat(1.6);
  if(gameEnded)return;gameEnded=true;controls.unlock();keys.clear();$('hud').classList.add('hidden-hud');$('death-title').textContent=reason;$('death-copy').textContent=copy;$('death-screen').classList.add('active');$('cometo-death').style.display=canComeTo()&&!/HAS BEEN KILLED/.test(reason)?'':'none';COMETO.title=reason;audio?.killSting();
  $('death-final').textContent=$('cometo-death').style.display!=='none'?'':'NOBODY IS LAYING A BOWL FOR YOU HERE. THE NIGHT BEGINS AGAIN.';
  { const host = document.querySelector('#death-screen .death-content'); let el = $('death-epilogue'); const h = epilogueHTML();
    if (h && host) { if (!el) { el = document.createElement('div'); el.id = 'death-epilogue'; host.append(el); } $('death-screen').scrollTop = 0; el.innerHTML = h; } }
}
// v70 — being killed is not the end of the night. He comes to on the porch, with his nose bleeding, and the
// table is being laid. Nothing he has done is undone, whoever has died is still dead, and the one who did it
// asks whether he has slept. Nobody ever says which of the two happened.
const COMETO = { n: 0, title: '' };
function canComeTo() { return !!zones.home && currentZone !== 'void' && currentZone !== 'provinciale' && !listeningPending && !storyFlags.has('listened-to-white') && storyFlags.has('visited-home'); }
function comeTo() {
  if (!gameEnded || !canComeTo()) return; const n = ++COMETO.n, k = society?.S.killer, who = k && society.ext.alive(k) ? society.ext.nm(k) : null, clockNow = $('clock').textContent; if (deaths?.on) deaths.abort();
  $('death-screen').classList.remove('active'); $('ending-screen').classList.remove('active'); $('ending-result').classList.remove('visible'); $('hud').classList.remove('hidden-hud');
  const d = $('intro-dark'); d.style.transition = 'none'; d.style.opacity = '1';
  if (DEATH.veil) DEATH.veil.style.background = 'none'; engrave(0); SPLAT.drops.length = 0; SPLAT.t = 0; $('world').style.filter = ''; $('gas')?.style.setProperty('opacity', '0');
  storyScene = null; dialogueOpen = false; docOpen = null; doorTransitioning = false; PERIL.reflex = null; PERIL.limp = .25; PERIL.shakeA = 0; keys.clear(); clearLines(); clearTimeout(narrationTimer); $('subtitle-wrap').classList.remove('visible'); setCinema(false);
  storyFlags.delete('ending-assassination'); poisonLevel(0); society?.ext.comeTo(); emptying?.comeTo(); emptying.TP.shot = null; emptying.TP.snap = true; tragedy.armed = null; tragedy.lastAt = elapsed; darkroomHunt.active = false;
  gameEnded = false; fear = .3; glitchPulse = 0; audio?.setMuffle?.(true, .05);
  const back = zones.home.interactables.find(i => i.type === 'door' && i.destination === 'road'); enterZone('road', back?.spawn || [0, 0, -5]); camera.rotation.set(0, 0, 0); resetLook(); flashlightOn = false; torchPower(false); $('torch-state').textContent = 'OFF';
  blood.bleedT = Math.max(blood.bleedT || 0, 14); $('nosebleed')?.classList.add('active');
  const e0 = camera.fov; storyScene = { type: 'v8', t: 0, dur: 8.4, i: 0, skippable: true, skipped: true, quiet: true, lines: [], update(s) {
    const t = s.t, u = THREE.MathUtils.smoothstep(t, 4.2, 7.8); camera.position.set(0, .22 + 1.41 * u, 0); camera.rotation.set(-.05 + .22 * Math.sin(u * 3.14) * -1, camera.rotation.y, 1.32 * (1 - u)); setFov(e0);
    if (!s.a) { s.a = true; requestAnimationFrame(() => { d.style.transition = 'opacity 3.4s ease-in'; d.style.opacity = '0'; }); storyLineNow(['(The porch. Boards under his cheek. Down the front of him a great deal of blood, and all of it from his nose.)', '(The same boards. The same lamp. His nose has bled into his collar and dried there.)', '(The boards know him by now.)'][Math.min(2, n - 1)]); audio?.setMuffle?.(false, 6); audio?.mechanicalNoise(.3, 180, 1, .12, 0); }
    if (t > 4.6 && !s.b) { s.b = true; storyLineNow(who ? `(Through the window they are laying the table. ${who} looks up, and sees him, and puts out one more bowl.)` : '(Through the window they are laying the table. Somebody looks up, and puts out one more bowl.)'); }
    if (t >= s.dur) this.end();
  }, end() { if (storyScene !== this) return; camera.position.set(0, 1.63, 0); camera.rotation.set(0, camera.rotation.y, 0); storyScene = null; d.style.opacity = '0'; resetLook(); storyLine(['TOBIA: I was dead. I know what I was.', 'TOBIA: Again.', 'TOBIA: I have stopped checking for the hole.'][Math.min(2, n - 1)]); }, skip() { this.end(); } };
  journal.push({ id: 'came-to-' + n, title: n === 1 ? 'I came to on the porch' : 'The porch again', description: `${clockNow}. ${COMETO.title ? COMETO.title.replace(/\.$/, '') + '. ' : ''}I felt it. I felt it stop. Then the boards of the porch, and my nose. There is no mark on me. ${who ? who + ' asked me whether I had slept. ' : 'Nobody has said anything. '}Whoever was dead is still dead.`, kind: 'what happened', zone: 'road' }); updateJournalCount(); updateMissions();
  try { controls.lock(); } catch (err) {}
}
function updateHorror(dt,t){
  if(!gameStarted||gameEnded||!zone||dialogueOpen||journalOpen)return;
  eventClock+=dt;const p=currentPosition();
  // Fear rises in darkness and falls slowly in lit, occupied rooms.
  const darkFactor=flashlightOn?0.0:.022;
  const zoneFactor=currentZone==='cellar'?.014:currentZone==='abattoir'?(flashlightOn?.002:.009):currentZone==='ruin'?.009:0;
  fear=Math.min(1,Math.max(.04,fear+(darkFactor+zoneFactor-.002)*dt*(SETTINGS.difficulty>=3?1.5:SETTINGS.difficulty===0?.6:1)));
  // Brief, mischievous anomalies: the room seems to answer from the wrong side.
  if(fear>.52&&eventClock>26&&Math.random()<.00075){glitchPulse=Math.max(glitchPulse,.65);audio?.mechanicalEvent('clock');showToast('THIRTEEN BREATHS. ONE IS OUT OF TIME.');}
  if(SETTINGS.difficulty>=3&&fear>.995&&currentZone==='abattoir'&&!flashlightOn){triggerDeath('THE ROOM HAS OCCUPIED YOUR BODY.');return;}
  if(fear>.88&&Math.random()<.0012){glitchPulse=1.15;audio?.stinger(.9);$('event-flash').classList.add('active');setTimeout(()=>$('event-flash').classList.remove('active'),130);}
  if(hiddenBreath){fear=Math.max(.08,fear-.075*dt);}
  $('fear-value').textContent=`${Math.round(fear*100)}%`;
}

function updateHud(dt) {
  // v70: the buttons and the counters go away when nothing has happened for a while; any of their keys, a new line, or the mouse let go brings them back
  { const n = performance.now(), b = HUDREST; const sig = ($('torch-state')?.textContent || '') + ($('inventory-count')?.textContent || '') + ($('cash-value')?.textContent || '') + (controls.isLocked ? 1 : 0) + notebook?.unread(); if (sig !== b.sig) { b.sig = sig; b.at = n; } const r = n - b.at > 7000 && controls.isLocked; if (r !== b.on) { b.on = r; $('hud').classList.toggle('rest', r); } }
  elapsed += dt; const mins = Math.floor(elapsed / 60); const secs = Math.floor(elapsed % 60); const frames = Math.floor((elapsed % 1) * 25);
  $('tape-counter').textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}:${String(frames).padStart(2, '0')}`;
  const signal = Math.max(8, Math.round(94 - dread * 42 - Math.sin(elapsed * .31) * 4 - glitchPulse * 17));
  // v59: it is 2006 and the signal is a mobile phone's: the plain has no service, the road sometimes one bar
  { const bar = currentZone === 'road' ? (signal > 70 && Math.sin(elapsed * .13) > .55 ? 1 : 0) : 0; const v = bar ? '▂ ONE BAR' : (Math.sin(elapsed * .07) > .8 && currentZone === 'road' ? 'SOS ONLY' : 'NO SERVICE');
    const el = $('signal-value'); if (el.textContent !== v) el.textContent = v; const bars = document.querySelectorAll('.signal-bars i'); bars.forEach((b, i) => { const on = i < 1 + bar * 2; if (b._on !== on) { b._on = on; b.style.opacity = on ? '' : '.12'; } }); }
  $('clock').textContent = `03:${String(17 + Math.floor(elapsed / 90)).padStart(2, '0')}`;
  $('coords').textContent = currentZone === 'road' ? '45° 02′ N — 10° 41′ E' : ({ home: '45° 02′ N — 10° 41′ E', church: '45° 02′ N — 10° 41′ E', ruin: '45° 02′ N — 10° 41′ E', cellar: '45° 02′ N — 10° 41′ E', abattoir: '45° 02′ N — 10° 41′ E' })[currentZone];
}
let previousTargetId = '';
// v70 — see batch.js and pace.js
const batcher = createBatcher({ scene, enabled: !new URLSearchParams(location.search).has('nobatch') });
const pacer = createPacer({ renderer, settings: () => SETTINGS, low: LOW_STRAIN, maxScale: BASE_RATIO, fixed: TEST_MODE, setScale: (k) => { renderer.setPixelRatio(k); composer.setPixelRatio(k); } });
scene.matrixAutoUpdate = false;   // otherwise it forces every hidden place to be worked out again, every frame
let _lastFrame = 0;
function loop() {
  requestAnimationFrame(loop);
  const calm = !gameStarted || gameEnded || journalOpen || settingsOpen || docOpen || !!nbUI?.open; if (!pacer.due(performance.now(), calm)) return;   // v70: 60 a second at the most, 24 under an open page
  const _cpu0 = PROF ? performance.now() : 0;
  const dt = Math.min(clock.getDelta(), .04); const t = performance.now();
  if (gameStarted && !gameEnded) {
    updatePlayer(dt); updateCemeteryTrap(); updateTargets(); animateZone(t, dt); updateCultSequence(dt,t);
    if(listeningPending && !cultFateActive && cultFateQueue.length===0) finishListening();
    updateMissions(); nbUI?.update(dt); discman?.tick(dt); if (notebook && gameStarted && !gameEnded) { outings?.tick(dt); const st = currentStep(); if (st && !st.urgent) notebook.tick(dt, st, peopleHere().map(npcKey)); } updateDig(dt); updatePresence(dt, t); updatePeople(dt, t); society?.update(dt); emptying?.update(dt); vanishing?.tick(dt); storyRef.wardrobe?.update(dt); updateDark(dt);
    if(!gameEnded){updateHorror(dt,t);updateDayNight(dt,t);updateWeather(dt,t);updateCameraDirector(dt,t);updateHud(dt);}
    if (activeTarget?.id !== previousTargetId && activeTarget) audio.stinger(.07);
    previousTargetId = activeTarget?.id || '';
  }
  dread = Math.min(1, .12 + collected.size * .11 + fear*.36 + (currentZone === 'cellar' ? .22 : 0));
  if (zone) { scene.fog.density += (zone.density + dread * .012 - scene.fog.density) * Math.min(1, dt * .8); }
  audio.setTension(Math.max(dread, presence * .9)); updateLens(dt); updateZoom(dt);
  glitchPulse = Math.max(0, glitchPulse - dt * 1.45);
  glitchPass.uniforms.time.value = t * .001;
  baconPass.uniforms.time.value = t * .001; baconPass.uniforms.grade.value = .6 + dread * .15; if (baconPass.uniforms.earth) baconPass.uniforms.earth.value = ({ road: .4, forest: .3, provinciale: .12, ruin: .35 })[currentZone] ?? 0;
  glitchPass.uniforms.strength.value = .9 + dread * .4;
  { const cut = !!storyScene && storyScene.type !== 'hold', viol = !!PERIL.reflex || (society?._req?.scene === 'strike' || society?._req?.scene === 'dead');
    const want = viol ? .45 : cut ? .3 : .07; INK.v += (want - INK.v) * Math.min(1, (t - (INK.t ?? t)) * .0015); INK.t = t; INK.s = (INK.s ?? 0) + ((cut ? 1 : 0) - (INK.s ?? 0)) * .02;
    const U = inkPass.uniforms; U.amount.value = INK.v; U.scene.value = INK.s; U.time.value = t * .001; renderer.getDrawingBufferSize(U.res.value);
    if (U.engrave) { if (!storyScene && !viol) INK.want = 0; INK.e += (INK.want - INK.e) * Math.min(1, dt * (INK.want > INK.e ? 9 : 1.6)); if (INK.e < .004) INK.e = 0; U.engrave.value = INK.e; U.inkGain.value = INK.gain || 2.6; } }
  { const fa = society?.distort || 0; fleshPass.uniforms.amount.value = fa; fleshPass.uniforms.time.value = t * .001; fleshPass.enabled = fa > .004; }
  bloom.strength = .24 + dread * .15; bloom.threshold = .78 - dread * .12;
  storyTick(dt, t);
  updateReflex(dt); updateLurch(dt); woundTick(dt); updateSplat(dt); updateSession(); updateAttention(dt); updateFish(dt); updateMosh(dt);
  padania?.tick(dt, elapsed, dread); deaths?.tick(dt); dread70?.tick(dt); if (currentZone === 'church' && gameStarted && !gameEnded) sixth?.tick(dt); dressing?.tick(dt, elapsed, currentZone); lightBudget(dt); shadowTick();
  if (zone && zone.group !== loop.zg) { loop.zg = zone.group; batcher.enter(zone.group); } for (const k in zones) zones[k].group.matrixWorldAutoUpdate = zones[k].group.visible; batcher.tick(dt);
  if (!FX_CLASSIC) { composer.readBuffer = composer.renderTarget2; composer.writeBuffer = composer.renderTarget1; }
  perilCamPre(t); emptying?.renderPre(); if (!PROF) pacer.begin(); composer.render(); if (!PROF) pacer.end(); emptying?.renderPost(); perilCamPost(); pacer.tick(t, dt, calm);
  PROF?.frame(performance.now() - _cpu0);
}
window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight);
});
window.addEventListener('error', e => { const f = $('fatal'); f.textContent = `SYSTEM ERROR\n${e.message}\n${e.filename || ''}:${e.lineno || ''}`; f.classList.remove('hidden'); });
window.addEventListener('unhandledrejection', e => {
   // Pointer-lock denial is an expected browser permission outcome, not a fatal
   // game error. Keep keyboard and drag-look controls available.
   if (e.reason?.name === 'NotAllowedError' && /requestPointerLock/i.test(e.reason?.message || '')) {
     e.preventDefault();
     if (playerInputEnabled()) showToast('MOUSE LOOK PAUSED — CLICK THE SCENE TO RESUME. WASD WORKS.');
     return;
   }
   const f = $('fatal'); f.textContent = `SYSTEM ERROR\n${e.reason?.stack || e.reason}`; f.classList.remove('hidden');
 });

// =============================================================================
// v6 — furniture and interiors at true scale: the dining table of thirteen,
// white plastic garden chairs, the kitchen corner, the Flemish harpsichord.
// (Function declarations only: these run while the zones are being built.)
// =============================================================================
function canvasTex(w, h, draw, color = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function crackTexture() {
  return canvasTex(128, 360, (g, w, h) => {
    g.strokeStyle = 'rgba(10,9,8,.85)'; g.lineWidth = 2.2; let x = 64, y = 4; g.beginPath(); g.moveTo(x, y);
    while (y < h - 6) { x += (Math.random() - .5) * 18; y += 8 + Math.random() * 16; g.lineTo(x, y); if (Math.random() < .2) { g.moveTo(x, y); g.lineTo(x + (Math.random() - .5) * 40, y + 20); g.moveTo(x, y); } }
    g.stroke(); g.fillStyle = 'rgba(70,55,40,.22)'; g.beginPath(); g.ellipse(64, 260, 50, 95, 0, 0, Math.PI * 2); g.fill();
  });
}
// A monobloc white plastic garden chair, the kind the script puts at the table and in the church.
function addPlasticChair(group, x, z, rotY = 0) {
  const root = new THREE.Group(); root.position.set(x, 0, z); root.rotation.y = rotY; group.add(root);
  const plastic = storyRef.plasticMat || (storyRef.plasticMat = mat(0xe4e2da, .46, { metalness: 0 }));
  const seat = roundedHousing(.46, .035, .42, .06, plastic, .012); seat.rotation.x = -Math.PI / 2; seat.position.set(0, .44, .02); root.add(seat);
  const back = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, .42, 20, 1, true, -Math.PI * .32, Math.PI * .64), plastic); back.material.side = THREE.DoubleSide;
  back.rotation.y = Math.PI; back.position.set(0, .7, .18); back.scale.z = .7; root.add(back);
  for (let i = -2; i <= 2; i++) { const slot = new THREE.Mesh(new THREE.BoxGeometry(.03, .16, .02), M.black); slot.position.set(i * .07, .74, -.07 - Math.abs(i) * .02); root.add(slot); }
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(.022, .03, .46, 8), plastic); leg.position.set(sx * .2, .22, sz * .18); leg.rotation.set(sz * .09, 0, -sx * .09); root.add(leg); }
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(.022, .34, 4, 8), plastic); arm.rotation.x = Math.PI / 2; arm.position.set(sx * .23, .64, .03); root.add(arm);
    tubeBetween(root, [sx * .23, .64, .18], [sx * .22, .46, .2], .02, plastic, 6);
  }
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return root;
}
// Tableware at real size: a 26 cm plate, a 16 cm soup bowl, a 17 cm spoon.
function addPlaceSetting(group, x, y, z, rotY = 0, { soup = true, full = false } = {}) {
  const root = new THREE.Group(); root.position.set(x, y, z); root.rotation.y = rotY; group.add(root);
  const ceramic = storyRef.ceramicMat || (storyRef.ceramicMat = mat(0xe8e2d4, .28)), steel = storyRef.cutleryMat || (storyRef.cutleryMat = mat(0xb8b6ae, .28, { metalness: .85 }));
  const plate = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0, 0), new THREE.Vector2(.09, 0), new THREE.Vector2(.11, .008), new THREE.Vector2(.13, .016), new THREE.Vector2(.128, .019), new THREE.Vector2(.09, .006), new THREE.Vector2(0, .006)], 28), ceramic); root.add(plate);
  if (soup) {
    const bowl = buildSoupBowl(root, 0, .006, 0, full); bowl.rotation.y = rotY;
  }
  const spoon = buildSpoon(steel); spoon.position.set(.17, .002, .02); spoon.rotation.y = Math.PI / 2; root.add(spoon);
  const knife = new THREE.Mesh(new THREE.BoxGeometry(.012, .003, .2), steel); knife.position.set(.155, .002, -.01); root.add(knife);
  const fork = new THREE.Group(); const fh = new THREE.Mesh(new THREE.BoxGeometry(.012, .003, .14), steel); fh.position.z = .03; fork.add(fh);
  for (let i = 0; i < 4; i++) { const tine = new THREE.Mesh(new THREE.BoxGeometry(.0025, .003, .045), steel); tine.position.set(-.006 + i * .004, 0, -.06); fork.add(tine); }
  fork.position.set(-.16, .002, 0); root.add(fork);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(.032, .027, .09, 16, 1, true), storyRef.glassMat || (storyRef.glassMat = new THREE.MeshStandardMaterial({ color: 0xd8e2de, roughness: .06, metalness: .1, transparent: true, opacity: .32, side: THREE.DoubleSide })));
  glass.position.set(.14, .045, -.16); root.add(glass);
  const napkin = new THREE.Mesh(new THREE.PlaneGeometry(.12, .18), mat(0xd9d2c2, 1)); napkin.rotation.x = -Math.PI / 2; napkin.position.set(-.16, .0015, .01); napkin.scale.x = .8; root.add(napkin);
  root.traverse(o => { if (o.isMesh) o.receiveShadow = true; });
  return root;
}
function buildSpoon(material) {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.BoxGeometry(.011, .003, .12), material); handle.position.z = .045; g.add(handle);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.02, 12, 8), material); head.scale.set(.85, .25, 1.35); head.position.set(0, .004, -.035); g.add(head);
  return g;
}
// The soup bowl, rebuilt at the size of a real bowl (the old one was half a metre wide).
function buildSoupBowl(group, x, y, z, full = true) {
  const root = new THREE.Group(); root.position.set(x, y, z); group.add(root);
  const ceramic = storyRef.ceramicMat || (storyRef.ceramicMat = mat(0xe8e2d4, .28));
  const profile = [new THREE.Vector2(.03, 0), new THREE.Vector2(.055, .004), new THREE.Vector2(.075, .025), new THREE.Vector2(.083, .045), new THREE.Vector2(.08, .047), new THREE.Vector2(.072, .03)];
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(profile, 28), ceramic); bowl.material.side = THREE.DoubleSide; bowl.castShadow = true; root.add(bowl);
  if (full) {
    const broth = new THREE.Mesh(new THREE.CircleGeometry(.074, 24), mat(0x6b4426, .22, { emissive: 0x231006, emissiveIntensity: .1 })); broth.rotation.x = -Math.PI / 2; broth.position.y = .036; root.add(broth);
    for (let i = 0; i < 5; i++) { const bit = new THREE.Mesh(new THREE.SphereGeometry(.006, 6, 5), mat(i % 2 ? 0x6e7349 : 0xb28a52, .9)); bit.position.set((Math.random() - .5) * .09, .037, (Math.random() - .5) * .09); root.add(bit); }
    const spoon = buildSpoon(storyRef.cutleryMat || (storyRef.cutleryMat = mat(0xb8b6ae, .28, { metalness: .85 }))); spoon.position.set(.035, .05, .02); spoon.rotation.set(.35, .5, 0); root.add(spoon);
  }
  return root;
}
function buildDiningRoom(z) {
  const cx = -6.5, cz = 2.4, L = 4.6, W = 1.05, H = .76;
  const table = addWoodTable(z.group, cx, cz, L, W, H, 24); table.rotation.y = Math.PI / 2;
  const topY = H + H * .045 + .025;
  // A linen cloth with a hanging edge.
  const linen = mat(0xd8d2c3, 1);
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(W + .12, .006, L + .16), linen); cloth.position.set(cx, topY + .002, cz); cloth.receiveShadow = true; z.group.add(cloth);
  for (const s of [-1, 1]) { const drape = new THREE.Mesh(new THREE.PlaneGeometry(L + .16, .2), new THREE.MeshStandardMaterial({ color: 0xa8a294, roughness: 1, side: THREE.DoubleSide })); drape.position.set(cx + s * (W / 2 + .06), topY - .098, cz); drape.rotation.y = Math.PI / 2; z.group.add(drape); }
  const T = { west: [], east: [], top: [cx, cz], topY: topY + .005 };
  for (let k = 0; k < 6; k++) {
    const zz = cz - L / 2 + .45 + k * .74;
    T.west.push([cx - .83, zz]); T.east.push([cx + .83, zz]);
    addPlasticChair(z.group, cx - .83, zz, Math.PI / 2); addPlasticChair(z.group, cx + .83, zz, -Math.PI / 2);
    addPlaceSetting(z.group, cx - W / 2 + .22, T.topY, zz, Math.PI / 2, { full: k === 2 });
    addPlaceSetting(z.group, cx + W / 2 - .22, T.topY, zz, -Math.PI / 2, { full: false });
  }
  T.north = [cx, cz - L / 2 - .5]; T.south = [cx, cz + L / 2 + .5];
  addPlasticChair(z.group, T.north[0], T.north[1], 0); addPlasticChair(z.group, T.south[0], T.south[1], Math.PI);
  addPlaceSetting(z.group, cx, T.topY, cz - L / 2 + .22, 0, { full: false });
  addPlaceSetting(z.group, cx, T.topY, cz + L / 2 - .22, Math.PI, { full: true });
  storyRef.tableSeats = T;
  addCandle(z.group, cx, T.topY, cz - .2, true); addCandle(z.group, cx, T.topY, cz + 1.05, true);
  addLamp(z.group, cx, 2.62, cz + .4, { style: 'pendant', color: 0xffe0b8, intensity: 7, distance: 11, shadow: true, flicker: .03 });
  addLook(z.group, cx, topY + .25, cz + L / 2 - .2, 'Your place', 'Fourteen places at a table of thirteen. Ines set yours without asking your name. The soup in your bowl is the same soup as Anna’s.', 1.6);
  z.solids.push({ minX: cx - W / 2 - .45, maxX: cx + W / 2 + .45, minZ: cz - L / 2 - .25, maxZ: cz + L / 2 + .25 });
}
function seatNPC(npc, x, z, rotY) {
  // Sit: thighs forward, shins down, the body lowered onto the seat.
  npc.seated = true; npc.baseY = -.2;
  npc.object.position.set(x - Math.sin(rotY) * .06, -.2, z - Math.cos(rotY) * .06); npc.point = npc.object.position; npc.object.rotation.y = rotY;
  npc.legs?.forEach(h => { h.rotation.x = -Math.PI / 2 + .08; }); npc.lowerLegs?.forEach(c => { c.rotation.x = Math.PI / 2 - .1; });
  npc.leftArm.rotation.x = -.55; npc.rightArm.rotation.x = -.55; npc.leftForearm.rotation.x = -.6; npc.rightForearm.rotation.x = -.6;
}
function buildKitchenCorner(z) {
  const g = z.group;
  // A 1970s refrigerator, door open, its bulb the only cold light in the house.
  const fridge = new THREE.Group(); fridge.position.set(-6.0, 0, -8.32); g.add(fridge); storyRef.fridge = fridge;
  const enamel = mat(0xd9d6cb, .35, { metalness: .05 }), inner = mat(0xe9ebe6, .6);
  const shell = roundedHousing(.72, 1.58, .62, .07, enamel, .02); shell.position.y = .79; fridge.add(shell);
  const cavity = new THREE.Mesh(new THREE.BoxGeometry(.6, 1.36, .5), new THREE.MeshStandardMaterial({ color: 0xeef1ee, roughness: .7, emissive: 0xbfd4e6, emissiveIntensity: .35, side: THREE.BackSide })); cavity.position.set(0, .82, .08); fridge.add(cavity);
  for (const yy of [.45, .82, 1.18]) { const shelf = new THREE.Mesh(new THREE.BoxGeometry(.56, .012, .44), new THREE.MeshStandardMaterial({ color: 0xd8e4e6, roughness: .1, transparent: true, opacity: .6 })); shelf.position.set(0, yy, .1); fridge.add(shelf); }
  const milk = new THREE.Mesh(new THREE.CylinderGeometry(.04, .045, .22, 12), mat(0xf2f1ea, .4)); milk.position.set(-.15, .58, .12); fridge.add(milk);
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .1, 12), new THREE.MeshStandardMaterial({ color: 0x8a3a24, roughness: .3, transparent: true, opacity: .8 })); jar.position.set(.12, .88, .1); fridge.add(jar);
  const door = new THREE.Group(); door.position.set(-.36, 0, .33); fridge.add(door); door.rotation.y = -1.95;
  const slab = roundedHousing(.72, 1.56, .07, .05, enamel, .015); slab.position.set(.36, .79, 0); door.add(slab);
  const handle = new THREE.Mesh(new THREE.CapsuleGeometry(.015, .32, 4, 8), mat(0xc8c6be, .2, { metalness: .9 })); handle.position.set(.66, 1.05, .055); door.add(handle);
  const fl = new THREE.PointLight(0xdbe8ff, 2.4, 5.5, 1.8); fl.position.set(0, .9, .55); fridge.add(fl); storyRef.fridgeLight = fl;
  addLook(g, -6.0, 1.0, -7.9, 'The refrigerator', 'It hums a flat B, a semitone under where it should be. Nobody has repaired it. You heard it from the first night, and now you cannot stop hearing it.', 2.2);
  addPlasticChair(g, -6.0, -6.95, Math.PI);
  // A seed-company calendar stuck on the wrong month.
  const cal = new THREE.Mesh(new THREE.PlaneGeometry(.42, .62), new THREE.MeshStandardMaterial({ roughness: .95, map: canvasTex(256, 380, (c, w, h) => {
    c.fillStyle = '#e6dcc4'; c.fillRect(0, 0, w, h); c.fillStyle = '#5a7a3a'; c.fillRect(0, 0, w, 150);
    c.fillStyle = '#f0d27a'; for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(40 + i * 22, 100 - (i % 3) * 18, 9, 22, .3, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = '#20301a'; c.font = 'bold 22px serif'; c.fillText('SEMENTI PADANE', 22, 182); c.font = '20px serif'; c.fillText('MARZO 1977', 60, 210);
    c.strokeStyle = '#7a6a50'; for (let r = 0; r < 5; r++) for (let k = 0; k < 7; k++) c.strokeRect(14 + k * 33, 228 + r * 28, 33, 28);
    c.fillStyle = '#8a1a14'; c.font = '16px serif'; c.fillText('X', 14 + 3 * 33 + 11, 228 + 2 * 28 + 20);
  }) }));
  cal.position.set(-8.3, 1.9, -8.79); g.add(cal);
  addLook(g, -8.3, 1.9, -8.5, 'The calendar', 'A seed-company calendar from SEMENTI PADANE, stuck on March 1977. One day is crossed out in red. Nobody turns the page.', 2.2);
  z.solids.push({ minX: -6.45, maxX: -5.55, minZ: -8.7, maxZ: -7.95 });
}
// Flemish single-manual harpsichord after Ruckers: about 1.84 m long and 0.76 m wide, a case 25 cm deep,
// ebony naturals with bone-topped sharps, Latin motto inside the lid, trestle stand with turned legs.
function buildHarpsichord(group, x, zFront) {
  const root = new THREE.Group(); root.position.set(x, 0, zFront); group.add(root); storyRef.harpsichord = root;
  const L = 1.84, W = .76, caseH = .25, standH = .64;
  const outline = (inset = 0) => {
    const s = new THREE.Shape(); const i = inset;
    s.moveTo(-W / 2 + i, 0 + i); s.lineTo(W / 2 - i, 0 + i); s.lineTo(W / 2 - i, .5);
    s.bezierCurveTo(W / 2 - i, 1.05, -.02 - i * .5, 1.35, -.16 + i * .3, L - .05 - i);
    s.lineTo(-W / 2 + i, L - i); s.lineTo(-W / 2 + i, 0 + i); return s;
  };
  const caseMat = mat(0xa8644a, .45, { map: TEX.darkwood, normalMap: TEX.darkwoodN, normalScale: .4 }), innerMat = mat(0xb9a988, .8), gilt = mat(0xb8934e, .35, { metalness: .8 });
  const shellShape = outline(0); shellShape.holes.push(new THREE.Path(outline(.018).getPoints(48)));
  const shellGeo = new THREE.ExtrudeGeometry(shellShape, { depth: caseH, bevelEnabled: false, curveSegments: 32 }); shellGeo.rotateX(-Math.PI / 2);
  const shell = new THREE.Mesh(shellGeo, caseMat); shell.position.y = standH; root.add(shell);
  const bottom = new THREE.Mesh(new THREE.ShapeGeometry(outline(0), 32), M.darkWood); bottom.geometry.rotateX(-Math.PI / 2); bottom.position.y = standH + .002; root.add(bottom);
  // Painted soundboard with a gilt rose and flowers, sitting a little below the rim.
  const sbTex = canvasTex(256, 512, (c, w, h) => {
    c.fillStyle = '#d8c9a2'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { c.strokeStyle = 'rgba(150,120,80,.25)'; c.beginPath(); c.moveTo(i * 7, 0); c.lineTo(i * 7 + 20, h); c.stroke(); }
    const flower = (fx, fy, col) => { c.fillStyle = col; for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(fx + Math.cos(k * 1.26) * 7, fy + Math.sin(k * 1.26) * 7, 6, 3.5, k * 1.26, 0, Math.PI * 2); c.fill(); } c.fillStyle = '#c99a3a'; c.beginPath(); c.arc(fx, fy, 3, 0, 7); c.fill(); };
    [[60, 120, '#b44a3c'], [190, 90, '#3f5d8a'], [80, 300, '#b44a3c'], [170, 380, '#7a5aa0'], [120, 460, '#3f6d4a']].forEach(([a, b, col]) => flower(a, b, col));
    c.strokeStyle = '#4b6b3a'; c.lineWidth = 2; c.beginPath(); c.moveTo(40, 200); c.bezierCurveTo(120, 160, 140, 260, 220, 230); c.stroke();
  });
  sbTex.repeat.set(1 / W, 1 / L); sbTex.offset.set(.5, 0);
  const sb = new THREE.Mesh(new THREE.ShapeGeometry(outline(.02), 32), mat(0xffffff, .85, { map: sbTex })); sb.geometry.rotateX(-Math.PI / 2); sb.position.y = standH + caseH - .06; sb.position.z = 0; root.add(sb);
  const rose = new THREE.Mesh(new THREE.TorusGeometry(.045, .008, 6, 24), gilt); rose.rotation.x = -Math.PI / 2; rose.position.set(.12, standH + caseH - .055, -1.15); root.add(rose);
  const roseIn = new THREE.Mesh(new THREE.CircleGeometry(.04, 20), mat(0x2a1b10, .8)); roseIn.rotation.x = -Math.PI / 2; roseIn.position.set(.12, standH + caseH - .057, -1.15); root.add(roseIn);
  // Strings, bridge and jack rail.
  const pts = [];
  for (let i = 0; i < 26; i++) { const u = i / 25, sx = -W / 2 + .05 + u * (W - .12), len = .5 + (1 - u) * 1.15; pts.push(sx, standH + caseH - .045, -.22, sx * .96 - .02, standH + caseH - .045, -.22 - len); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); root.add(new THREE.LineSegments(sg, new THREE.LineBasicMaterial({ color: 0xb59a64, transparent: true, opacity: .8 })));
  addBox(root, 0, standH + caseH - .02, -.2, W - .04, .05, .045, M.darkWood);
  // Keyboard: 54 keys, ebony naturals and bone-topped sharps, in a keywell between the cheeks.
  const keyY = standH + .1, naturalW = (W - .07) / 32;
  addBox(root, 0, keyY - .03, -.06, W - .036, .05, .18, M.darkWood);
  const ebony = mat(0x15110e, .35), bone = mat(0xe6dcc6, .4);
  const nat = new THREE.InstancedMesh(new THREE.BoxGeometry(naturalW * .92, .022, .13), ebony, 32), sh = new THREE.InstancedMesh(new THREE.BoxGeometry(naturalW * .55, .03, .08), bone, 22);
  const d = new THREE.Object3D(); let ni = 0, si = 0;
  for (let k = 0; k < 32; k++) { d.position.set(-W / 2 + .035 + naturalW * (k + .5), keyY, -.05); d.rotation.set(0, 0, 0); d.updateMatrix(); nat.setMatrixAt(ni++, d.matrix);
    const n = k % 7; if (k < 31 && n !== 2 && n !== 6 && si < 22) { d.position.set(-W / 2 + .035 + naturalW * (k + 1), keyY + .02, -.08); d.updateMatrix(); sh.setMatrixAt(si++, d.matrix); } }
  sh.count = si; root.add(nat, sh);
  addBox(root, 0, keyY + .07, -.15, W - .04, .1, .02, caseMat);
  // Music desk with a page of continuo figures.
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(.38, .24), new THREE.MeshStandardMaterial({ map: canvasTex(256, 160, (c, w, h) => { c.fillStyle = '#e2d7bd'; c.fillRect(0, 0, w, h); c.strokeStyle = '#3a3026'; for (let s = 0; s < 3; s++) for (let l = 0; l < 5; l++) { c.beginPath(); c.moveTo(10, 20 + s * 48 + l * 5); c.lineTo(w - 10, 20 + s * 48 + l * 5); c.stroke(); } c.fillStyle = '#2a221a'; for (let n = 0; n < 40; n++) { c.beginPath(); c.ellipse(15 + n * 6, 22 + (n % 3) * 48 + (n * 7 % 20), 2.6, 2, -.4, 0, 7); c.fill(); } }), roughness: .95, side: THREE.DoubleSide }));
  desk.position.set(0, standH + caseH + .14, -.32); desk.rotation.x = -.3; root.add(desk);
  addBox(root, 0, standH + caseH + .02, -.27, .4, .02, .05, M.darkWood);
  // Lid, hinged along the spine and propped open; Flemish block paper and a Latin motto inside.
  const lidTex = canvasTex(256, 620, (c, w, h) => {
    c.fillStyle = '#d9caa0'; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(80,60,30,.35)'; for (let y = 0; y < h; y += 18) for (let x = 0; x < w; x += 18) { c.beginPath(); c.arc(x + 9, y + 9, 6, 0, 7); c.stroke(); }
    c.save(); c.translate(w / 2 + 40, h / 2); c.rotate(-Math.PI / 2); c.fillStyle = '#3a2412'; c.font = 'bold 21px serif'; c.textAlign = 'center';
    c.fillText('MVSICA COMES LAETITIAE', 0, -8); c.fillText('MEDICINA DOLORVM', 0, 22); c.restore();
    c.strokeStyle = '#8c6c34'; c.lineWidth = 6; c.strokeRect(6, 6, w - 12, h - 12);
  });
  lidTex.repeat.set(1 / W, 1 / L); lidTex.offset.set(.5, 0);
  const lidPivot = new THREE.Group(); lidPivot.position.set(-W / 2, standH + caseH, 0); root.add(lidPivot); lidPivot.rotation.z = .78;
  const lidGeo = new THREE.ShapeGeometry(outline(0), 32); lidGeo.rotateX(-Math.PI / 2); lidGeo.translate(W / 2, 0, 0);
  const lid = new THREE.Mesh(lidGeo, new THREE.MeshStandardMaterial({ map: lidTex, roughness: .8, side: THREE.DoubleSide })); lidPivot.add(lid);
  const lidTop = new THREE.Mesh(lidGeo.clone(), caseMat); lidTop.position.y = .016; lidPivot.add(lidTop);
  tubeBetween(root, [.22, standH + caseH, -.9], [-.02, standH + caseH + .35, -.9], .01, M.darkWood, 6);
  // Trestle stand with six turned legs.
  const turned = new THREE.LatheGeometry([new THREE.Vector2(.025, 0), new THREE.Vector2(.032, .04), new THREE.Vector2(.02, .1), new THREE.Vector2(.04, .22), new THREE.Vector2(.022, .34), new THREE.Vector2(.03, .44), new THREE.Vector2(.026, .56), new THREE.Vector2(.034, standH - .02), new THREE.Vector2(.03, standH)], 12);
  for (const [lx, lz] of [[-.32, -.1], [.32, -.1], [-.32, -.95], [.25, -.85], [-.32, -1.72], [-.12, -1.62]]) { const leg = new THREE.Mesh(turned, M.darkWood); leg.position.set(lx, 0, lz); root.add(leg); }
  addBox(root, -.32, .12, -.9, .04, .05, 1.6, M.darkWood); addBox(root, 0, .12, -.1, .64, .05, .04, M.darkWood); addBox(root, .1, .12, -.95, .4, .05, .04, M.darkWood);
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  // Stool and a small side table with tuning hammer and fork.
  const stool = new THREE.Group(); stool.position.set(x, 0, zFront + .55); group.add(stool);
  const seat = roundedHousing(.5, .05, .32, .03, mat(0x5a2a22, .9), .01); seat.rotation.x = -Math.PI / 2; seat.position.y = .48; stool.add(seat);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = new THREE.Mesh(turned, M.darkWood); l.scale.set(.8, .74, .8); l.position.set(sx * .2, 0, sz * .11); stool.add(l); }
  const st = addWoodTable(group, x + 1.57, zFront + .3, .5, .42, .66, 9);
  storyRef.sideTableY = .66 + .66 * .045 + .025;
  const hammer = new THREE.Group(); hammer.position.set(x + 1.47, storyRef.sideTableY + .012, zFront + .38); group.add(hammer);
  const hh = new THREE.Mesh(new THREE.CylinderGeometry(.012, .014, .12, 10), M.darkWood); hh.rotation.z = Math.PI / 2; hammer.add(hh);
  const hhead = new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, .07, 10), mat(0x8c8a80, .3, { metalness: .9 })); hhead.position.x = -.08; hammer.add(hhead);
  // Interaction: pluck it at baroque pitch.
  const marker = new THREE.Mesh(new THREE.SphereGeometry(.1, 6, 5), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); marker.position.set(x, standH + .2, zFront - .1); group.add(marker);
  group.userData.interactables.push({ id: 'harpsichord', type: 'story', object: marker, point: marker.position, radius: 2.4, prompt: '[ E ] PLAY A NOTE — TUNED TO A=415', run: () => {
    const notes = [207.65, 261.63 * 0.944, 311.13 * 0.944, 415 / 2 * 1.5, 415];
    notes.forEach((f, i) => setTimeout(() => audio?.pluck(f), i * 260));
    showToast('A = 415. A SEMITONE BELOW THE WORLD.');
    if (!storyFlags.has('harpsichord-played')) { storyFlags.add('harpsichord-played'); storyLine('Ottavio: (his palm flat on the soundboard) There. Now it is wrong in the right way.'); }
    const entry = group.userData.interactables.find(e => e.id === 'harpsichord'); if (entry) entry.used = false;
  } });
  if (group === zones.home?.group || true) {
    const zz = Object.values(zones).find(v => v.group === group);
    if (zz) zz.solids.push({ minX: x - .45, maxX: x + .45, minZ: zFront - 1.9, maxZ: zFront + .05 }, { minX: x + 1.3, maxX: x + 1.84, minZ: zFront + .08, maxZ: zFront + .52 });
  }
  return root;
}

// =============================================================================
// v6 — the church interior, the empty house, the road at night (lamps, chimney
// smoke, the gothic portal lit from below, the cemetery gate and its easter egg).
// =============================================================================
function buildChurchInterior(z) {
  const g = z.group;
  // A real rood beam across the nave, with its crucifix; Dario's Mass happens beneath it.
  addBox(g, 0, 4.75, -10.6, 10.1, .34, .36, M.darkWood);
  const cross = new THREE.Group(); cross.position.set(0, 4.1, -10.6); g.add(cross); storyRef.roodCross = cross;
  addBox(cross, 0, 0, 0, .16, 1.5, .12, M.darkWood); addBox(cross, 0, .35, 0, .9, .14, .12, M.darkWood);
  tubeBetween(cross, [0, .75, 0], [0, .48, 0], .008, M.black, 4);
  storyRef.roodBeamY = 4.57;
  // A lectern for the Mass Register.
  const lec = new THREE.Group(); lec.position.set(-3.6, 0, -12.2); lec.rotation.y = .5; g.add(lec);
  const turned = new THREE.LatheGeometry([new THREE.Vector2(.2, 0), new THREE.Vector2(.2, .05), new THREE.Vector2(.06, .1), new THREE.Vector2(.05, .6), new THREE.Vector2(.08, .7), new THREE.Vector2(.05, .95), new THREE.Vector2(.09, 1.02)], 14);
  lec.add(new THREE.Mesh(turned, M.darkWood));
  const top = new THREE.Mesh(worldBox(.52, .035, .4), M.darkWood); top.position.y = 1.07; top.rotation.x = .32; lec.add(top);
  const lip = new THREE.Mesh(worldBox(.52, .05, .025), M.darkWood); lip.position.set(0, 1.03, .2); lec.add(lip);
  lec.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  // The register lies flat on a small shelf in front of the slope, so it rests and does not slide.
  addBox(lec, 0, .82, .16, .44, .03, .3, M.darkWood);
  const wp = new THREE.Vector3(0, .835, .16); lec.localToWorld(wp); lec.updateMatrixWorld(true); wp.set(0, .835, .16).applyMatrix4(lec.matrixWorld);
  storyRef.lectern = wp; z.solids.push({ minX: -3.95, maxX: -3.25, minZ: -12.55, maxZ: -11.85 });
  // White plastic garden chairs for the Masses (script: the blasphemy is made from the parish).
  for (let r = 0; r < 2; r++) for (let k = -2; k <= 2; k++) addPlasticChair(g, k * .78, -8.4 + r * 1.0, Math.PI);
  // Candle stands and sconces: warm pools of light along the walls.
  for (const sx of [-1, 1]) {
    for (const zz of [-6, 2]) addLamp(g, sx * 8.6, 2.7, zz, { style: 'lantern', rotY: sx > 0 ? -Math.PI / 2 : Math.PI / 2, color: 0xffc48a, intensity: 13, distance: 12, flicker: .08 });
  }
  addLamp(g, 0, 5.4, -13.2, { style: 'pendant', color: 0xff6a3a, intensity: 4, distance: 12, shadow: false, flicker: .04 });
  addLook(g, 0, 4.2, -10.4, 'The rood beam', 'The beam that crosses the nave, black with smoke. Fresh rope burns on the wood, and the crucifix has been turned to face the wall.', 3.2);
}

// ---------------------------------------------------------------------------
// The empty house: broken windows, spiderwebs, mould, a collapsed ceiling.
// ---------------------------------------------------------------------------
function decalTexture(kind, seed = 1) {
  let st = seed * 9301 + 49297; const r = () => ((st = (st * 9301 + 49297) % 233280) / 233280);
  return canvasTex(256, 256, (g, w, h) => {
    if (kind === 'mould') {
      for (let i = 0; i < 260; i++) { const a = r() * 6.28, d = Math.pow(r(), .7) * 110; const x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d * .8, rad = 2 + r() * 16 * (1 - d / 130);
        g.fillStyle = `rgba(${18 + r() * 30 | 0},${28 + r() * 34 | 0},${16 + r() * 18 | 0},${.25 + r() * .5})`; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); }
      for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${90 + r() * 40 | 0},${100 + r() * 40 | 0},${60 + r() * 30 | 0},.35)`; g.fillRect(64 + r() * 128, 64 + r() * 128, 2, 2); }
    } else if (kind === 'stain') {
      const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, 'rgba(60,44,24,.55)'); grd.addColorStop(.7, 'rgba(70,52,30,.25)'); grd.addColorStop(1, 'rgba(70,52,30,0)');
      g.fillStyle = grd; for (let i = 0; i < 9; i++) { const x = 40 + r() * 176, ww = 6 + r() * 26; g.beginPath(); g.moveTo(x - ww, 0); g.quadraticCurveTo(x + (r() - .5) * 20, h * .6, x, h * (.6 + r() * .4)); g.quadraticCurveTo(x + ww, h * .4, x + ww, 0); g.fill(); }
      g.strokeStyle = 'rgba(50,36,20,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(10, 14); g.bezierCurveTo(90, 30, 150, 4, 246, 18); g.stroke();
    } else if (kind === 'web') {
      g.strokeStyle = 'rgba(225,225,220,.55)'; g.lineWidth = 1; const cx = 6, cy = 6;
      for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI / 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 250, cy + Math.sin(a) * 250); g.stroke(); }
      for (let k = 1; k < 13; k++) { g.beginPath(); for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2, rr = k * 19 + (i % 2) * 5 + r() * 4; const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr; i ? g.quadraticCurveTo(cx + Math.cos(a - .1) * (rr - 5), cy + Math.sin(a - .1) * (rr - 5), x, y) : g.moveTo(x, y); } g.stroke(); }
      g.strokeStyle = 'rgba(225,225,220,.25)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(r() * 200, r() * 200); g.lineTo(r() * 256, r() * 256); g.stroke(); }
    } else if (kind === 'paper') {
      g.fillStyle = '#8f8466'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(70,40,30,.35)';
      for (let y = 0; y < h; y += 32) for (let x = (y / 32 % 2) * 16; x < w; x += 32) { g.beginPath(); g.arc(x, y, 7, 0, 7); g.stroke(); g.beginPath(); g.moveTo(x, y + 7); g.lineTo(x, y + 18); g.stroke(); }
      g.fillStyle = 'rgba(40,30,20,.35)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(r() * w, r() * h, 4 + r() * 30, 2 + r() * 12, r() * 3, 0, 7); g.fill(); }
    } else if (kind === 'ghost') {
      g.fillStyle = 'rgba(205,195,170,.45)'; g.fillRect(84, 20, 88, 216); g.fillRect(36, 70, 184, 52);
    } else if (kind === 'sacred') {
      g.fillStyle = '#3b2a20'; g.fillRect(0, 0, w, h); g.fillStyle = '#7a3a2c'; g.beginPath(); g.ellipse(128, 110, 60, 76, 0, 0, 7); g.fill();
      g.fillStyle = '#c69a5a'; g.beginPath(); g.arc(128, 70, 34, 0, 7); g.fill(); g.fillStyle = '#9a1e1a'; g.beginPath(); g.moveTo(128, 150); g.bezierCurveTo(98, 120, 110, 100, 128, 118); g.bezierCurveTo(146, 100, 158, 120, 128, 150); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 3; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(r() * w, r() * h); g.lineTo(r() * w, r() * h); g.stroke(); }
    }
  });
}
function addDecal(group, kind, x, y, z, w, h, rotY = 0, rotX = 0, seed = 1, opacity = 1) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: decalTexture(kind, seed), transparent: true, opacity, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4, side: kind === 'web' ? THREE.DoubleSide : THREE.FrontSide }));
  m.position.set(x, y, z); m.rotation.set(rotX, rotY, 0); m.receiveShadow = true; group.add(m); return m;
}
function brokenGlass(group, x, y, z, w, h, rotY) {
  const glass = new THREE.MeshStandardMaterial({ color: 0xa9b8b6, roughness: .08, metalness: .2, transparent: true, opacity: .35, side: THREE.DoubleSide });
  const root = new THREE.Group(); root.position.set(x, y, z); root.rotation.y = rotY; group.add(root);
  const shard = (pts) => { const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach(p => sh.lineTo(p[0], p[1])); root.add(new THREE.Mesh(new THREE.ShapeGeometry(sh), glass)); };
  const W = w / 2, H = h / 2;
  shard([[-W, -H], [-W * .2, -H], [-W * .6, -H * .1], [-W, H * .3]]);
  shard([[W, H], [W * .1, H], [W * .55, H * .35], [W, -H * .2]]);
  shard([[W, -H], [W * .4, -H], [W * .8, -H * .55]]);
  // Frame.
  for (const s of [-1, 1]) { addBox(root, s * (W + .05), 0, 0, .1, h + .2, .12, M.darkWood); addBox(root, 0, s * (H + .05), 0, w + .2, .1, .12, M.darkWood); }
  return root;
}
function buildRuinV6() {
  const z = newZone('ruin', 0x2e302d, .04, { minX: -8, maxX: 8, minZ: -8, maxZ: 8 }, [0, 0, 5.5]);
  const g = z.group;
  addBox(g, 0, -.12, 0, 16, .24, 16, mat(0x6a5a48, .95, { map: TEX.planks, normalMap: TEX.planksN }));
  const W = M.ruinWall, H = 3.8;
  addWindowedWall(g, 'x', -8, -8.2, 8.2, H, .34, W, [{ at: -4, w: 1.3, h: 1.4, y: 1.15 }, { at: 3.5, w: 1.3, h: 1.4, y: 1.15 }]);
  addWindowedWall(g, 'z', -8, -8, 8, H, .34, W, [{ at: 1, w: 1.3, h: 1.4, y: 1.15 }]);
  addWindowedWall(g, 'z', 8, -8, 8, H, .34, W, [{ at: -2, w: 1.3, h: 1.4, y: 1.15 }]);
  addWindowedWall(g, 'x', 8, -8.2, -2.5, H, .34, W, [{ at: -5.2, w: 1.2, h: 1.3, y: 1.2 }]); addBox(g, 5.35, H / 2, 8, 5.7, H, .34, W);
  addBox(g, 0, 3.1 + .35, 8, 5, .7, .34, W);
  // Windows: broken panes and boards nailed across.
  brokenGlass(g, -4, 1.85, -7.95, 1.3, 1.4, 0); brokenGlass(g, 3.5, 1.85, -7.95, 1.3, 1.4, 0);
  brokenGlass(g, -7.95, 1.85, 1, 1.3, 1.4, Math.PI / 2); brokenGlass(g, 7.95, 1.85, -2, 1.3, 1.4, Math.PI / 2); brokenGlass(g, -5.2, 1.85, 7.95, 1.2, 1.3, 0);
  addBox(g, 3.5, 1.9, -7.82, 1.6, .16, .04, M.wood, { rotation: [0, 0, .5] }); addBox(g, 3.5, 1.7, -7.8, 1.6, .16, .04, M.wood, { rotation: [0, 0, -.35] });
  addBox(g, -5.2, 1.9, 7.84, 1.4, .15, .04, M.wood, { rotation: [0, 0, .2] });
  // Ceiling: partly collapsed, laths showing, a beam fallen into the room.
  const ceil = mat(0x5e594e, 1, { map: TEX.oldPlaster, normalMap: TEX.plasterN });
  addBox(g, -4, H + .1, -4.6, 8.2, .2, 6.8, ceil); addBox(g, 5, H + .1, 0, 6.2, .2, 16.2, ceil); addBox(g, -5, H + .1, 5.2, 6.2, .2, 5.8, ceil);
  for (let i = 0; i < 9; i++) addBox(g, -1.6 + i * .32 * (i % 2 ? 1 : .9), H - .05, -.6 + (i % 3) * .5, .05, .03, 2.6 - (i % 4) * .4, M.wood, { rotation: [0, .05 * i, (i % 3 - 1) * .06] });
  for (let i = 0; i < 5; i++) { const p = addBox(g, -1.2 + i * .9, H - .7 - (i % 2) * .4, 1.6 - i * .5, .22, 1.4 + (i % 2) * .6, .05, M.wood); p.rotation.set(.3 * (i % 2 ? 1 : -1), i * .4, .5 - i * .2); }
  const beam = addBox(g, -.6, 1.75, .9, .28, .3, 5.0, M.darkWood); beam.rotation.set(.62, .4, .08);
  // Wallpaper peeling off the plaster, mould blooms, damp stains, ghost marks where pictures hung.
  const wp = decalTexture('paper', 3); wp.wrapS = wp.wrapT = THREE.RepeatWrapping;
  const paperMat = new THREE.MeshStandardMaterial({ map: wp, roughness: 1, side: THREE.DoubleSide });
  for (let i = 0; i < 7; i++) { const strip = new THREE.Mesh(new THREE.PlaneGeometry(.55, 1.4 + (i % 3) * .5, 1, 4), paperMat); const pos = strip.geometry.attributes.position; for (let k = 0; k < pos.count; k++) { const yy = pos.getY(k); if (yy < 0) pos.setZ(k, Math.pow(-yy, 2) * .55); } strip.geometry.computeVertexNormals(); strip.position.set(-7.78, 2.4 - (i % 2) * .3, -6.5 + i * 1.7); strip.rotation.y = Math.PI / 2; strip.rotation.z = (i % 2 ? .08 : -.05); g.add(strip); }
  for (let i = 0; i < 6; i++) addDecal(g, 'mould', -7.8, .9 + (i % 3) * 1.1, -7 + i * 2.4, 1.6 + (i % 2), 1.3, Math.PI / 2, 0, 10 + i, .9);
  for (let i = 0; i < 5; i++) addDecal(g, 'mould', -6 + i * 3, 2.6 + (i % 2) * .7, -7.8, 1.8, 1.5, 0, 0, 20 + i, .9);
  for (let i = 0; i < 4; i++) addDecal(g, 'mould', 7.8, 1.2 + (i % 2) * 1.6, 4 - i * 3.3, 2, 1.6, -Math.PI / 2, 0, 30 + i);
  for (let i = 0; i < 5; i++) addDecal(g, 'mould', -6 + i * 2.6, H - .02, -6 + (i % 3) * 4, 2.2, 2.2, 0, Math.PI / 2, 40 + i, .85);
  for (let i = 0; i < 4; i++) addDecal(g, 'stain', -5 + i * 3.2, 2.4, -7.8, 1.4, 2.6, 0, 0, 50 + i, .8);
  for (let i = 0; i < 3; i++) addDecal(g, 'stain', 7.8, 2.4, -6 + i * 4.5, 1.4, 2.6, -Math.PI / 2, 0, 60 + i, .8);
  addDecal(g, 'ghost', 0, 2.2, -7.81, .9, .9, 0, 0, 7, .7);
  // Spiderwebs in the upper corners and across a window.
  [[-7.8, H - .05, -7.8, 0], [7.8, H - .05, -7.8, -Math.PI / 2], [7.8, H - .05, 7.8, Math.PI], [-7.8, H - .05, 7.8, Math.PI / 2]].forEach(([x, y, zz, ry], i) => { const web = addDecal(g, 'web', x, y, zz, 1.3, 1.3, ry + Math.PI / 4, 0, 70 + i, .85); web.rotation.set(-.6, ry + Math.PI / 4, Math.PI); });
  addDecal(g, 'web', -7.9, 2.2, 1.35, .9, .9, Math.PI / 2, 0, 75, .8); addDecal(g, 'web', 3.9, 2.3, -7.9, .8, .8, 0, 0, 76, .8);
  addDecal(g, 'web', -1.6, .55, -4.4, 1.1, .7, 0, 0, 77, .7);
  // Furniture left behind: a broken table, overturned chairs, a mattress, the dead television.
  const table = addWoodTable(g, -2.1, -4.4, 2.2, 1.0, .74, 5); table.rotation.z = .045; table.children.filter(c => c.geometry?.type === 'CylinderGeometry').slice(0, 1).forEach(c => c.visible = false);
  storyRef.ruinTableTop = .74 + .74 * .045 + .025 + .03;
  const c1 = addWoodChair(g, -.4, -3.2, .8, .95); c1.rotation.z = Math.PI / 2; c1.position.y = .3;
  const c2 = addWoodChair(g, -4.2, -2.6, 2.4, .95); c2.rotation.x = -1.25; c2.position.y = .2;
  const mattress = roundedHousing(1.9, .18, .9, .08, mat(0x6f6450, 1), .03); mattress.rotation.x = -Math.PI / 2; mattress.rotation.z = .2; mattress.position.set(4.6, .1, 4.6); g.add(mattress);
  addDecal(g, 'stain', 4.6, .2, 4.6, 1.3, .7, .2, -Math.PI / 2, 80, .6);
  { // v70: a sideboard, and the set on it: a big brown tube television, its knobs, its two ears
    const wd = mat(0x6b4f38, .7, { map: TEX.wood }), dk = mat(0x2a211a, .8), shell = mat(0x3a2f27, .45), br = mat(0xa79d88, .35, { metalness: .6 });
    addBox(g, 4.8, .5, -4.72, 1.5, .82, .62, wd); addBox(g, 4.8, .93, -4.7, 1.58, .04, .68, wd); for (const sx of [-1, 1]) for (const sz of [-1, 1]) addBox(g, 4.8 + sx * .66, .05, -4.72 + sz * .24, .05, .12, .05, dk);
    for (const sx of [-1, 1]) { addBox(g, 4.8 + sx * .37, .5, -4.405, .7, .7, .02, mat(0x5a4230, .7, { map: TEX.wood })); const k = new THREE.Mesh(new THREE.SphereGeometry(.016, 10, 8), br); k.position.set(4.8 + sx * .06, .52, -4.385); g.add(k); }
    const back = roundedHousing(.8, .56, .36, .06, dk, .03); back.position.set(4.72, 1.3, -4.62); g.add(back);
    const lip = roundedHousing(.08, .6, .07, .02, shell, .01); for (const [x, y, w, h] of [[4.8, 1.635, 1.02, .05], [4.8, 1.035, 1.02, .07], [4.37, 1.335, .16, .6], [5.21, 1.335, .2, .6]]) { const o = roundedHousing(w, h, .09, .02, shell, .012); o.position.set(x, y, -4.2); g.add(o); }
    for (const [y, r] of [[1.52, .034], [1.42, .034], [1.33, .014], [1.29, .014]]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.06, .03, 18), br); k.rotation.x = Math.PI / 2; k.position.set(5.21, y, -4.145); g.add(k); } for (let i = 0; i < 6; i++) addBox(g, 5.21, 1.1 + i * .022, -4.152, .13, .008, .006, dk);
    for (const sd of [-1, 1]) { const e = new THREE.Mesh(new THREE.CylinderGeometry(.003, .005, .62, 6), br); e.position.set(4.8 + sd * .17, 1.94, -4.5); e.rotation.z = -sd * .52; g.add(e); } addBox(g, 4.8, 1.675, -4.5, .16, .03, .1, dk); }
  const staticScreen = new THREE.Mesh(tubeGlass(.68, .54), new THREE.MeshStandardMaterial({ color: 0x14191a, roughness: .12, metalness: .1 })); staticScreen.position.set(4.79, 1.34, -4.215); staticScreen.userData.noBatch = true; g.add(staticScreen); storyRef.ruinSet = { screen: staticScreen, group: g };
  const sacred = new THREE.Mesh(new THREE.PlaneGeometry(.5, .64), new THREE.MeshStandardMaterial({ map: decalTexture('sacred', 4), roughness: .9 })); sacred.rotation.set(-Math.PI / 2, 0, .5); sacred.position.set(1.2, .02, -6.2); g.add(sacred);
  addBox(g, 1.2, .025, -6.2, .58, .03, .72, M.darkWood, { rotation: [0, -.5, 0] });
  addLook(g, 0, 2.2, -7.5, 'The pale shape on the wall', 'A cleaner patch of plaster in the shape of a cross. The crucifix was taken down long ago; the wall kept its outline. On the floor, a Sacred Heart in a broken frame, face up, the glass in pieces.', 2.8);
  // Debris: plaster chunks, glass, bottles, papers, holes in the floor.
  const chunkMat = mat(0x8c8676, 1, { map: TEX.oldPlaster });
  for (let i = 0; i < 46; i++) { const ch = new THREE.Mesh(new THREE.DodecahedronGeometry(.05 + Math.random() * .16, 0), chunkMat); ch.position.set((Math.random() - .5) * 15, .03, (Math.random() - .5) * 15); if (Math.abs(ch.position.x) < 1.5 && ch.position.z > 3) ch.position.x += 2.5; ch.scale.y = .5; ch.rotation.set(Math.random() * 3, Math.random() * 3, 0); ch.castShadow = true; g.add(ch); }
  const shardMat = new THREE.MeshStandardMaterial({ color: 0xb4c4c2, roughness: .05, metalness: .2, transparent: true, opacity: .5, side: THREE.DoubleSide });
  for (const [wx, wz] of [[-4, -7.2], [3.5, -7.2], [-7.2, 1], [7.2, -2]]) for (let i = 0; i < 9; i++) { const s = new THREE.Mesh(new THREE.CircleGeometry(.04 + Math.random() * .07, 3), shardMat); s.rotation.set(-Math.PI / 2, 0, Math.random() * 6); s.position.set(wx + (Math.random() - .5) * 1.4, .006, wz + (Math.random() - .5) * 1.0); g.add(s); }
  for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .26, 10), new THREE.MeshStandardMaterial({ color: [0x2f4a2a, 0x4a3a1a, 0x2a3a3a][i % 3], roughness: .1, transparent: true, opacity: .7 })); b.rotation.set(Math.PI / 2, 0, Math.random() * 6); b.position.set(-6 + Math.random() * 12, .035, -6 + Math.random() * 12); g.add(b); }
  for (let i = 0; i < 22; i++) { const pp = new THREE.Mesh(new THREE.PlaneGeometry(.21, .29), mat(0xb9ae94, 1)); pp.rotation.set(-Math.PI / 2, 0, Math.random() * 6); pp.position.set((Math.random() - .5) * 14, .005 + i * .0003, (Math.random() - .5) * 14); g.add(pp); }
  for (const [hx, hz, r] of [[2.6, -1.4, .55], [-5.4, 4.2, .4]]) { const hole = new THREE.Mesh(new THREE.CircleGeometry(r, 9), M.black); hole.rotation.x = -Math.PI / 2; hole.position.set(hx, .004, hz); hole.scale.set(1.4, 1, 1); g.add(hole); for (let i = 0; i < 4; i++) addBox(g, hx + (i - 1.5) * .22, .02, hz, .16, .04, r * 2.4, M.wood, { rotation: [0, 0, (i % 2 ? .3 : -.25)] }); z.solids.push({ minX: hx - r * 1.2, maxX: hx + r * 1.2, minZ: hz - r * .8, maxZ: hz + r * .8 }); }
  // v64: what was a shop before it was a house: wooden crates stacked by the wall, fluorescent tubes hanging off
  // their cables, a patch of cracked shop tile where the boards have rotted away
  { const crate = (x, y, zz, w, h, d, ry) => { const c = new THREE.Group(); c.position.set(x, y, zz); c.rotation.y = ry; g.add(c);
      const wd = mat(0x7a6448, .95, { map: TEX.planks }); for (const [sx, sy, sz, px, py, pz] of [[w, .035, d, 0, h, 0], [w, .035, d, 0, .02, 0], [.035, h, d, -w / 2, h / 2, 0], [.035, h, d, w / 2, h / 2, 0]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), wd); b.position.set(px, py, pz); c.add(b); }
      for (let k = 0; k < 4; k++) for (const sz of [-1, 1]) { const sl = new THREE.Mesh(new THREE.BoxGeometry(w - .04, h / 5, .025), wd); sl.position.set(0, h * (.15 + k * .23), sz * d / 2); c.add(sl); }
      c.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); z.solids.push({ minX: x - w / 2 - .05, maxX: x + w / 2 + .05, minZ: zz - d / 2 - .05, maxZ: zz + d / 2 + .05 }); return c; };
    crate(6.7, 0, 1.0, .8, .6, .6, .1); crate(6.75, .62, 1.05, .7, .5, .55, -.15); crate(6.6, 0, 2.0, .7, .55, .6, .35); crate(-6.6, 0, -6.4, .9, .65, .7, .2);
    const tubeMat = new THREE.MeshStandardMaterial({ color: 0xe8ebe6, emissive: 0x9aa6a0, emissiveIntensity: .25, roughness: .3 }), hous = mat(0x8a8a84, .6, { metalness: .4 }), cable = mat(0x151515, .8);
    for (const [x, zz, tilt, drop] of [[1.6, -2.6, .55, .9], [-3.2, 3.4, -.25, .35], [3.8, 4.2, .9, 1.4]]) {
      const f = new THREE.Group(); f.position.set(x, H - .05 - drop, zz); f.rotation.set(0, .4, tilt); g.add(f);
      const hb = new THREE.Mesh(new THREE.BoxGeometry(1.25, .06, .16), hous); f.add(hb);
      const t1 = new THREE.Mesh(new THREE.CylinderGeometry(.016, .016, 1.2, 8), tubeMat); t1.rotation.z = Math.PI / 2; t1.position.set(drop > 1 ? .2 : 0, -.05, .04); f.add(t1);
      if (drop < 1) { const t2 = t1.clone(); t2.position.z = -.04; f.add(t2); }
      const cb = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, drop + .2, 5), cable); cb.position.set(-.55, (drop + .2) / 2 * Math.cos(tilt), 0); cb.rotation.z = -tilt; f.add(cb); }
    const tile = mat(0xbdb8a8, .55), dirt = mat(0x6d6555, .9);
    for (let i = 0; i < 7; i++) for (let k = 0; k < 6; k++) { if ((i * 7 + k * 3) % 11 === 0) continue; const tt = new THREE.Mesh(new THREE.BoxGeometry(.29, .02, .29), (i + k) % 5 === 0 ? dirt : tile); tt.position.set(-6.6 + i * .3, .005 + ((i * k) % 3) * .004, -.9 + k * .3); tt.rotation.set(((i + k) % 4 - 1.5) * .02, ((i * k) % 5 - 2) * .03, 0); tt.receiveShadow = true; g.add(tt); } }
  // Light: cold daylight through the windows, with visible shafts and dust.
  addLamp(g, -4, 2.5, -9.6, { style: 'none', color: 0xc4d2d8, intensity: 14, distance: 16, shadow: true, flicker: 0, spot: { angle: .45, target: [1.5, -2.6, 7] } });
  addLamp(g, 9.6, 2.4, -2, { style: 'none', color: 0xb8c6cc, intensity: 9, distance: 14, flicker: 0, spot: { angle: .5, target: [-7, -2.4, .5] } });
  const shaftMat = new THREE.MeshBasicMaterial({ color: 0xcfd8da, transparent: true, opacity: .055, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  for (const [A, B] of [[[-3.66, 1.9, -8], [-2.5, 0, -2.6]], [[8, 1.85, -1.9], [2.6, 0, -1.5]]]) {
    const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B), d = a.clone().sub(b);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.5, 1.25, d.length(), 14, 1, true), shaftMat);
    shaft.position.copy(a).add(b).multiplyScalar(.5); shaft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(shaft);
  }
  const dustN = 220, dp = new Float32Array(dustN * 3); for (let i = 0; i < dustN; i++) { dp[i * 3] = -6 + Math.random() * 12; dp[i * 3 + 1] = Math.random() * 3.4; dp[i * 3 + 2] = -7 + Math.random() * 10; }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xe2ddcc, size: .025, transparent: true, opacity: .55, depthWrite: false })); g.add(dust); storyRef.ruinDust = dust;
  const woman = makeNPC(g, 1.4, -.5, 'The Widow', 0x2d302e, 0);
  woman.dialogue = { line: 'My husband is not dead. He simply stopped answering the telephone. Eleven winters. I keep the house as he left it — the damp did the rest.', choices: ['Why do you stay here?', 'Did you know about the recording?'], replies: ['Because night comes in through the broken windows, and somebody has to be here when it does.', 'A technician came in 1977 with an empty suitcase. He left with a song nobody remembers. And this summer a boy from the farm used to sit on my step with that silver thing in his ears. He left it here the last time. He didn’t come back for it.'] };
  addClueMesh(g, new THREE.Vector3(-2.0, storyRef.ruinTableTop, -4.35), 'Burned Photograph', 'The church in winter 1977. In one corner, almost outside the frame, a small gas heater stands behind the choir.', 'photo', 'paper', { requiresFlag: 'talked-widow', blockedHint: 'Speak with the Widow before examining the burned photograph.' });
  addWoodTable(g, 5.6, 1.6, .7, .5, .6, 13);
  addClueMesh(g, new THREE.Vector3(5.6, .6 + .6 * .045 + .025, 1.6), 'Portable CD Player', 'A round silver Discman with the earphones wound twice round it. The lid is empty. On the back, scratched in with a key: A. — and a phone number with the last digits scored out. The widow says the boy from the ditch used to sit on her step with it and never say what he was listening to.', 'voicemail', 'discman', { requiresFlag: 'talked-widow', blockedHint: 'Speak with the Widow before you touch what is on her table.' });
  addDoor(g, 0, 7.95, 'the road', 'road', [-28, 0, -2]);
  z.mist = addFog(g, 14, 20, 0xb2b7b3, 18);
  z.solids.push({ minX: -8, maxX: -7.7, minZ: -8, maxZ: 8 }, { minX: 7.7, maxX: 8, minZ: -8, maxZ: 8 }, { minX: -8, maxX: 8, minZ: -8.2, maxZ: -8 }, { minX: -8, maxX: -2.5, minZ: 7.7, maxZ: 8 }, { minX: 2.5, maxX: 8, minZ: 7.7, maxZ: 8 });
  z.solids.push({ minX: -3.3, maxX: -.9, minZ: -5.0, maxZ: -3.8 }, { minX: 4.0, maxX: 5.6, minZ: -5.5, maxZ: -4.1 }, { minX: 5.2, maxX: 6.0, minZ: 1.3, maxZ: 1.9 });
  return z;
}

// ---------------------------------------------------------------------------
// Smoke that behaves like smoke: soft sprites that rise, widen, drift with the wind and thin out.
// ---------------------------------------------------------------------------
function makeSmokeColumn(group, x, y, z, { count = 26, size = 1.4, grow = 3.2, rise = 1.1, life = 9, color = 0x8d8a84, opacity = .42, drift = .7 } = {}) {
  const root = new THREE.Group(); root.position.set(x, y, z); group.add(root);
  const parts = [];
  for (let i = 0; i < count; i++) {
    const m = new THREE.SpriteMaterial({ map: softTex(), color, transparent: true, opacity: 0, depthWrite: false });
    const sp = new THREE.Sprite(m); root.add(sp); parts.push({ sp, age: (i / count) * life, seed: Math.random() * 10 });
  }
  const col = { root, parts, size, grow, rise, life, opacity, drift };
  (storyRef.smokes || (storyRef.smokes = [])).push(col); return col;
}
function updateSmoke(dt, t) {
  for (const c of storyRef.smokes || []) {
    if (!isVisibleChain(c.root)) continue;
    for (const p of c.parts) {
      p.age += dt; if (p.age > c.life) { p.age -= c.life; p.seed = Math.random() * 10; }
      const k = p.age / c.life;
      p.sp.position.set(Math.sin(p.seed + p.age * .5) * .25 + k * k * c.drift * c.life, k * c.rise * c.life, Math.cos(p.seed * 2 + p.age * .4) * .2);
      const s = c.size + k * c.grow; p.sp.scale.set(s, s, 1);
      p.sp.material.opacity = c.opacity * Math.min(1, k * 8) * (1 - k) * (1 - k * .3);
      p.sp.material.rotation = p.seed + p.age * .08;
    }
  }
}

// ---------------------------------------------------------------------------
// The road at night.
// ---------------------------------------------------------------------------
function signTexture(lines, { w = 512, h = 160, bg = '#2a2620', fg = '#d8ccb0', font = 'bold 54px serif', alpha = false } = {}) {
  return canvasTex(w, h, (g) => {
    if (!alpha) { g.fillStyle = bg; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = Math.random() > .5 ? 'rgba(0,0,0,.18)' : 'rgba(255,240,210,.05)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 1); } }
    g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * (h / (lines.length + .6))));
  });
}
function buildRoadV6() {
  const z = zones.road, g = z.group;
  // Smoke from the farmhouse chimneys (one existing, one added on the west slope).
  addBox(g, -4.4, 6.25, -12.9, .62, 2.5, .62, M.brick); addBox(g, -4.4, 7.55, -12.9, .78, .14, .78, M.darkWall);
  addBox(g, 4.42, 7.98, -17.86, .8, .14, .8, M.darkWall);
  makeSmokeColumn(g, 4.42, 8.15, -17.86, { count: 34, size: 1.2, grow: 4.6, rise: 1.0, life: 12, color: 0xb4b0a8, opacity: .62, drift: .6 });
  makeSmokeColumn(g, -4.4, 7.72, -12.9, { count: 28, size: 1.0, grow: 3.8, rise: .95, life: 11, color: 0xa8a49c, opacity: .55, drift: .55 });
  // v65: the road's lamps stand in pairs now, with the fog they light (js/padania.js)
  buildGothicPortal(g);
  buildCemeteryGate();
  buildCemeteryGraves();
  // A signpost at the lane towards the cemetery.
  const sp = new THREE.Group(); sp.position.set(7.4, 0, 13.4); g.add(sp);
  addBox(sp, 0, 1.1, 0, .1, 2.2, .1, M.darkWood);
  const arrow = new THREE.Mesh(new THREE.BoxGeometry(1.25, .28, .04), new THREE.MeshStandardMaterial({ map: signTexture(['CIMITERO  →'], { w: 512, h: 112, font: 'bold 60px serif' }), roughness: .9 })); arrow.position.set(.55, 1.85, 0); sp.add(arrow);
  const arrow2 = new THREE.Mesh(new THREE.BoxGeometry(1.25, .28, .04), new THREE.MeshStandardMaterial({ map: signTexture(['←  CHIESA'], { w: 512, h: 112, font: 'bold 60px serif' }), roughness: .9 })); arrow2.position.set(-.5, 1.5, 0); arrow2.rotation.y = .5; sp.add(arrow2);
  // Votive grave lights (lumini) that only appear when il Primo sends you to the cemetery.
  const lumini = new THREE.Group(); lumini.visible = false; g.add(lumini); storyRef.lumini = lumini;
  const cupMat = new THREE.MeshStandardMaterial({ color: 0x9a1810, emissive: 0xff2a10, emissiveIntensity: 1.6, roughness: .3, transparent: true, opacity: .9 });
  const path = []; for (let x = 8.5; x <= 34; x += 1.7) path.push([x, 14.3 + Math.sin(x) * .15]); path.push([35.2, 16.2], [35.6, 17.6]);
  path.forEach(([x, zz], i) => { const cup = new THREE.Mesh(new THREE.CylinderGeometry(.045, .04, .13, 10), cupMat); cup.position.set(x, .065, zz + (i % 2 ? .45 : -.45)); lumini.add(cup); if (i % 5 === 2) { const l = new THREE.PointLight(0xff3a1a, 1.2, 4, 2); l.position.set(x, .3, zz); lumini.add(l); } });
  // The marksman's scope glints on the factory roof: a warning for anyone who looks up.
  const glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xfff4d0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  glint.position.set(31.6, 5.6, 7.4); glint.scale.set(.9, .9, 1); g.add(glint); storyRef.scopeGlint = glint;
  // Tobia's own car, parked where he left it at the top of the lane.
  buildTobiaCar(g);
  z.solids.push({ minX: -4.75, maxX: -4.05, minZ: -13.25, maxZ: -12.55 });
}
function buildGothicPortal(g) {
  // Church: centre x=37, facade plane at z≈-17.2.
  const stone = M.stone, fx = 37, fz = -16.95;
  // Rose window with stained glass, lit from inside.
  const roseTex = canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#100c0a'; c.fillRect(0, 0, w, h); c.translate(256, 256);
    const cols = ['#5a3f22', '#2c3a4a', '#8a6c34', '#38463a', '#4a4038'];   // old glass, a century of candle smoke on it: red is kept for what is wet
    for (let i = 0; i < 16; i++) { c.save(); c.rotate(i / 16 * Math.PI * 2); c.fillStyle = cols[i % 5]; c.beginPath(); c.ellipse(0, -150, 34, 80, 0, 0, 7); c.fill(); c.fillStyle = cols[(i + 2) % 5]; c.beginPath(); c.arc(0, -232, 18, 0, 7); c.fill(); c.restore(); }
    c.fillStyle = '#c99a3a'; c.beginPath(); c.arc(0, 0, 54, 0, 7); c.fill(); c.fillStyle = '#4a3320'; c.beginPath(); c.arc(0, 0, 30, 0, 7); c.fill();
    c.strokeStyle = '#1a1612'; c.lineWidth = 9; for (let i = 0; i < 16; i++) { c.save(); c.rotate(i / 16 * Math.PI * 2); c.beginPath(); c.moveTo(0, -56); c.lineTo(0, -250); c.stroke(); c.restore(); }
    c.beginPath(); c.arc(0, 0, 56, 0, 7); c.stroke(); c.beginPath(); c.arc(0, 0, 196, 0, 7); c.stroke(); c.beginPath(); c.arc(0, 0, 250, 0, 7); c.lineWidth = 14; c.stroke();
  });
  const rose = new THREE.Mesh(new THREE.CircleGeometry(.85, 48), new THREE.MeshStandardMaterial({ map: roseTex, emissive: 0xffffff, emissiveMap: roseTex, emissiveIntensity: .7, roughness: .4 }));
  rose.position.set(fx, 5.35, -17.12); g.add(rose); storyRef.roseWindow = rose;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.9, .1, 10, 48), stone); ring.position.set(fx, 5.35, -17.08); g.add(ring);
  // Wall lanterns either side of the portal, a lamp post on the path, and two uplights washing the facade.
  for (const s of [-1, 1]) addLamp(g, fx + s * 2.05, 2.9, -17.05, { style: 'lantern', color: 0xffb16a, intensity: 7, distance: 11, flicker: .07 });
  addLamp(g, fx - 3.6, 3.6, -12.4, { style: 'post', rotY: Math.PI / 2, color: 0xffa858, intensity: 9, distance: 15, flicker: .04 });
  addLamp(g, fx - 3.0, .12, -13.6, { style: 'none', color: 0xd9c8a8, intensity: 60, distance: 18, shadow: true, flicker: 0, spot: { angle: .55, target: [3.0, 5.2, -3.6] } });
  addLamp(g, fx + 3.0, .12, -13.6, { style: 'none', color: 0xcfd4dc, intensity: 45, distance: 18, flicker: 0, spot: { angle: .55, target: [-3.0, 5.0, -3.6] } });
  for (const s of [-1, 1]) { const fix = new THREE.Mesh(new THREE.CylinderGeometry(.12, .16, .2, 10), M.iron); fix.position.set(fx + s * 3, .1, -13.6); g.add(fix); }
}
function buildCemeteryGate() {
  const c = storyRef.cemetery; if (!c) return;
  const stone = M.stone, iron = M.iron;
  for (const zz of [-2.45, 2.45]) {
    addBox(c, -8, 1.35, zz, .55, 2.7, .55, stone); addBox(c, -8, 2.76, zz, .72, .14, .72, stone); addBox(c, -8, .1, zz, .72, .2, .72, stone);
    const urn = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(.0, 0), new THREE.Vector2(.14, .02), new THREE.Vector2(.1, .12), new THREE.Vector2(.18, .3), new THREE.Vector2(.08, .44), new THREE.Vector2(.12, .5), new THREE.Vector2(0, .52)], 14), stone); urn.position.set(-8, 2.83, zz); c.add(urn);
    addLamp(c, -8.32, 2.2, zz, { style: 'lantern', rotY: -Math.PI / 2, color: 0xff6a3a, intensity: 3.2, distance: 8, flicker: .12 });
  }
  // Wrought-iron arch with the word CIMITERO cut into it, scrolls and a cross.
  const pts = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI; pts.push(new THREE.Vector3(-8, 2.83 + Math.sin(a) * .95, -Math.cos(a) * 2.45)); }
  c.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .035, 6, false), iron));
  const pts2 = pts.map(p => new THREE.Vector3(p.x, 2.83 + (p.y - 2.83) * .55, p.z * .92)); c.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts2), 40, .025, 6, false), iron));
  const letters = canvasTex(1024, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.fillStyle = '#121212'; g.font = 'bold 120px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CIMITERO', w / 2, h / 2 + 6);
    g.strokeStyle = '#121212'; g.lineWidth = 10; for (const s of [-1, 1]) { g.beginPath(); g.arc(w / 2 + s * 420, h / 2, 40, 0, Math.PI * 1.6); g.stroke(); g.beginPath(); g.arc(w / 2 + s * 470, h / 2 + 30, 22, Math.PI, Math.PI * 2.6); g.stroke(); }
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, .85), new THREE.MeshStandardMaterial({ map: letters, alphaTest: .5, metalness: .7, roughness: .5, color: 0x2a2a28, side: THREE.DoubleSide }));
  sign.position.set(-8, 3.35, 0); sign.rotation.y = -Math.PI / 2; c.add(sign); sign.castShadow = true;
  addBox(c, -8, 4.1, 0, .06, .6, .06, iron); addBox(c, -8, 4.22, 0, .06, .06, .34, iron);
  // The two gate leaves, both left open the same way: the shrine stands at the end of them.
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(-8, 0, s * 2.15); c.add(pivot); pivot.rotation.y = s * .95;
    const leaf = new THREE.Group(); leaf.position.z = -s * 1.05; pivot.add(leaf);
    for (const yy of [.25, 1.1, 1.95]) addBox(leaf, 0, yy, 0, .05, .05, 2.05, iron);
    for (let k = 0; k < 11; k++) { const bz = -1 + k * .2; addBox(leaf, 0, 1.15, bz, .025, 2.1, .025, iron); const tip = new THREE.Mesh(new THREE.ConeGeometry(.035, .14, 4), iron); tip.position.set(0, 2.27, bz); leaf.add(tip); }
  }
  // Plaque with the old Latin warning found on Italian cemetery gates.
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(.5, .32), new THREE.MeshStandardMaterial({ map: signTexture(['HODIE MIHI', 'CRAS TIBI'], { w: 256, h: 160, bg: '#bdb5a2', fg: '#2a2620', font: 'bold 34px serif' }), roughness: .8 }));
  plaque.position.set(-8.28, 1.6, -2.45); plaque.rotation.y = -Math.PI / 2; c.add(plaque);
  addLook(zones.road.group, 35.4, 1.6, 15.55, 'The plaque on the gate', 'HODIE MIHI, CRAS TIBI — “today it is me, tomorrow it is you.” The dead speak to the living in the first person, as they do on old Italian cemetery gates.', 2.4);
  c.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
}
function buildCemeteryGraves() {
  const c = storyRef.cemetery, graves = storyRef.graves; if (!c || !graves) return;
  const names = [['DON AURELIO M.', 'MAESTRO DEL CORO', '1931 – 1977'], ['ELSA BERTOLINI', 'SOPRANO', '1950 – 1977'], ['GIOVANNI RIVA', 'TENORE', '1946 – 1977'], ['TERESA VENTURI', 'CONTRALTO', '1958 – 1977'], ['LUCIO FERRARI', 'BASSO', '1939 – 1977'], ['ANGELA PAVESI', 'SOPRANO', '1961 – 1977']];
  const luminoMat = new THREE.MeshStandardMaterial({ color: 0x8a1610, emissive: 0xff3010, emissiveIntensity: 1.3, transparent: true, opacity: .9, roughness: .3 });
  graves.forEach(([gx, gz], i) => {
    const mound = new THREE.Mesh(new THREE.BoxGeometry(1.0, .16, 1.9), M.stone); mound.position.set(gx, .08, gz + .2); c.add(mound);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(.9, .04, 1.8), mat(0x9a968a, .7, { map: TEX.marble })); slab.position.set(gx, .18, gz + .2); c.add(slab);
    const tex = canvasTex(256, 320, (g, w, h) => {
      g.fillStyle = '#a8a497'; g.fillRect(0, 0, w, h); for (let k = 0; k < 1200; k++) { g.fillStyle = Math.random() > .5 ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.06)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      g.fillStyle = '#3d3a32'; g.beginPath(); g.ellipse(w / 2, 82, 38, 50, 0, 0, 7); g.fill(); g.fillStyle = '#d9ceb2'; g.beginPath(); g.ellipse(w / 2, 82, 32, 44, 0, 0, 7); g.fill();
      g.fillStyle = '#6b6252'; g.beginPath(); g.ellipse(w / 2, 74, 14, 18, 0, 0, 7); g.fill(); g.fillRect(w / 2 - 22, 92, 44, 30);
      g.fillStyle = '#2a2721'; g.textAlign = 'center'; g.font = 'bold 22px serif'; g.fillText(names[i][0], w / 2, 168); g.font = 'italic 17px serif'; g.fillText(names[i][1], w / 2, 196); g.font = '18px serif'; g.fillText(names[i][2], w / 2, 224);
      g.font = 'italic 14px serif'; g.fillText(i === 0 ? '“non nisi mota cano”' : 'R. I. P.', w / 2, 262);
      g.strokeStyle = 'rgba(40,60,30,.5)'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, h); g.quadraticCurveTo(40, h - 60, 10, h - 120); g.stroke();
    });
    const stone = new THREE.Mesh(new THREE.BoxGeometry(.72, 1.0, .14), [M.stone, M.stone, M.stone, M.stone, mat(0xffffff, .85, { map: tex }), M.stone]);
    stone.position.set(gx, .55, gz - .72); stone.rotation.z = (i % 2 ? -.04 : .03); c.add(stone);
    const cross = new THREE.Group(); cross.position.set(gx, 1.05, gz - .72); c.add(cross); addBox(cross, 0, .18, 0, .06, .36, .06, M.iron); addBox(cross, 0, .24, 0, .22, .05, .05, M.iron);
    const lum = new THREE.Mesh(new THREE.CylinderGeometry(.04, .036, .12, 10), luminoMat); lum.position.set(gx + .3, .26, gz - .45); c.add(lum);
  });
  // Easter egg: the orange foam earplugs on the choirmaster's grave (script, rule six: the album is never heard).
  const [ax, az] = graves[0];
  const plugs = new THREE.Group(); plugs.position.set(ax - .18, .2, az + .5); c.add(plugs);
  const foam = mat(0xff6a12, .9, { emissive: 0x401400, emissiveIntensity: .3 });
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.012, .014, .03, 10), foam); p.position.set(s * .03, .015, 0); p.rotation.z = s * .3; plugs.add(p); }
  const wp = new THREE.Vector3(); plugs.getWorldPosition(wp);
  zones.road.interactables.push({ id: 'egg-earplugs', type: 'story', object: plugs, point: new THREE.Vector3(44 + ax - .18, .3, 18 + az + .5), radius: 2.2, prompt: '[ E ] PUT IN THE ORANGE EARPLUGS', run: startChoirEgg });
  // A fourteenth stone, unnamed, earth freshly turned.
  const small = new THREE.Mesh(new THREE.BoxGeometry(.4, .55, .1), M.stone); small.position.set(6.6, .27, 4.6); small.rotation.y = -.3; c.add(small);
  const earth = new THREE.Mesh(new THREE.BoxGeometry(.6, .12, 1.2), mat(0x2e2419, 1)); earth.position.set(6.6, .06, 5.3); earth.rotation.y = -.3; c.add(earth);
  addLook(zones.road.group, 50.6, .5, 22.9, 'A stone with no name', 'A small stone in the corner, still blank. The earth in front of it has been turned this morning. Someone has scratched a tuning fork into the corner, and the number 14.', 2.2);
  c.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
}
function startChoirEgg() {
  if (storyRef.choirEgg?.active) return;
  const c = storyRef.cemetery, group = new THREE.Group(); c.add(group);
  // v46: the choir as Bacon painted his figures: each one a painted card that always faces you, the head
  // wiped sideways, the suit violet-black, vertical streaks of paint across the whole figure.
  const ghosts = [0, 1, 2, 3].map(i => new THREE.MeshBasicMaterial({ map: ghostTexture(11 + i), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  const ghost = { set opacity(v) { ghosts.forEach(g => g.opacity = v); } };
  const mouth = new THREE.MeshBasicMaterial({ color: 0x0a0406, transparent: true, opacity: 0, depthWrite: false });
  const blood = new THREE.MeshBasicMaterial({ map: paintDrop(2), color: 0xe0b0b0, transparent: true, opacity: 0, depthWrite: false });
  const singers = [];
  for (let i = 0; i < 13; i++) {
    const conductor = i === 0, f = new THREE.Group();
    const row = conductor ? 0 : Math.floor((i - 1) / 4), col = conductor ? 0 : (i - 1) % 4;
    f.position.set(conductor ? -6.2 : -3.2 + row * 1.3, 0, conductor ? 0 : -2.4 + col * 1.6); group.add(f);
    const card = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.0), ghosts[i % 4]); card.position.y = 1.0; card.renderOrder = 3; f.add(card);
    const m = new THREE.Mesh(new THREE.CircleGeometry(.05, 14), mouth); m.position.set(-.02, .55, .01); m.renderOrder = 4; card.add(m);
    const b = new THREE.Mesh(new THREE.PlaneGeometry(.05, .3), blood); b.position.set(-.02, .42, .012); b.scale.y = .01; b.renderOrder = 4; card.add(b);
    singers.push({ f, m, b, card, sitAt: 9 + i * .7, conductor });
  }
  storyRef.choirEgg = { active: true, t: 0, group, singers, ghost, mouth, blood, dur: 26 };
  audio?.setMuffle(true, 1.2);
  showToast('THE WORLD GOES SOFT. YOU HEAR YOUR OWN BLOOD.');
  storyLine('Tobia: Orange foam. The world goes soft, like under water. And in the soft, they are singing.');
  if (!storyFlags.has('egg-choir')) { storyFlags.add('egg-choir'); journal.push({ id: 'egg-choir', title: 'Rule six: the album is never heard', description: 'With the orange earplugs in, the cemetery filled with the 1977 choir: Don Aurelio conducting, twelve voices singing without sound. One by one their noses bled and they sat down on the ground. You heard nothing. That was the point.', kind: 'easter egg', zone: 'road' }); updateJournalCount(); }
}
function updateChoirEgg(dt) {
  const e = storyRef.choirEgg; if (!e?.active) return;
  e.t += dt; const fadeIn = Math.min(1, e.t / 2.5), fadeOut = 1 - THREE.MathUtils.smoothstep(e.t, e.dur - 3, e.dur);
  e.ghost.opacity = .85 * fadeIn * fadeOut; e.mouth.opacity = .9 * fadeIn * fadeOut; e.blood.opacity = .95 * fadeOut;
  const cw = camera.getWorldPosition(new THREE.Vector3()), cp = new THREE.Vector3();
  e.singers.forEach((s, i) => {
    s.card.getWorldPosition(cp); s.card.lookAt(cw.x, cp.y, cw.z);   // the card always faces Tobia
    if (s.conductor) { s.card.rotateZ(Math.sin(e.t * 2.4) * .08); return; }
    s.m.scale.set(1, .6 + Math.abs(Math.sin(e.t * 2.2 + i * .7)) * 1.6, 1);
    if (e.t > s.sitAt - 2) s.b.scale.y = Math.min(1, (e.t - s.sitAt + 2) / 1.5);
    if (e.t > s.sitAt) { const k = Math.min(1, (e.t - s.sitAt) / 1.2); s.f.position.y = -.55 * k; s.f.rotation.x = -.15 * k; }
  });
  if (e.t >= e.dur || currentZone !== 'road') { e.active = false; e.group.parent?.remove(e.group); audio?.setMuffle(false, 1.5); showToast('YOU TAKE THE EARPLUGS OUT. THE FOG HAS A SOUND AGAIN.'); }
}

// =============================================================================
// v6 — STATIONS. Each follower's death is staged as in the script: a black title
// card with the station number and the line il Primo uses, the Mass (or its
// absence) shown in the way the treatment prescribes — seen whole, in part, heard,
// as silhouette, from far away, with the sound removed — then a Pastorale: a short
// locked-off shot of landscape with no people. Space skips.
// =============================================================================
function cultist(name) { return cultRoster.find(n => n.name === name); }
function stationAvailable(id) {
  if (storyFlags.has('station-' + id)) return false;
  const need = { franco: 'Franco', anna: 'Anna', marta: 'Marta', gabri: 'Gabri', sergio: 'Sergio', livia: 'Livia', walter: 'Walter', dario: 'Dario' }[id];
  if (need) { const n = cultist(need); if (!n || n.fate !== 'present') return false; }
  if (id === 'remo' && !storyRef.remo?.object) return false;
  return true;
}
function queueStation(id, front = false) {
  const q = storyRef.stationQueue || (storyRef.stationQueue = []);
  if (q.includes(id) || storyFlags.has('station-' + id)) return;
  front ? q.unshift(id) : q.push(id);
}
function tickStationQueue(dt = 1 / 60) {
  const q = storyRef.stationQueue; if (!q?.length) return;
  if (storyScene?.type === 'hold') cancelHold();
  if (storyScene || dialogueOpen || doorTransitioning || journalOpen || settingsOpen || listeningPending || gameEnded || cultFateActive) return;
  storyRef.stationWait = (storyRef.stationWait || 0) + dt; if (storyRef.stationWait < 1.0) return; storyRef.stationWait = 0;
  const id = q.shift(); if (!stationAvailable(id)) { if (id === 'remo') storyFlags.add('station-remo'); return; }
  startStation(id);
}
// =============================================================================
// v26 — THE TRAGEDY. Who dies, and when, follows the story, not the clue count.
// A death becomes possible ("ripe") only when its own preconditions are in place: the
// stage the story has reached (milestones Tobia has lived through, tables he has sat at,
// plots he has seen), who is still alive, who is needed for it, what has already happened.
// Deaths are spaced: a new one needs fresh story since the last (two milestones and a
// breathing interval), so they spread through the game instead of clustering.
// When one is ripe it is first visible as a sign at the table, if Tobia is there to see
// it: he can say something or look away (doing nothing looks away). Then the group acts on
// its own, the next time Tobia goes somewhere. Where he happens to go decides what he gets
// to see: walking into the place itself he arrives at the wrong moment and witnesses it
// (the existing station plays, unchanged), or a minute too late; from somewhere near he
// only hears it; anywhere else he misses it entirely and finds the aftermath later.
// =============================================================================
const tragedy = { witnessed: 0, owed: 0, owedAt: -9, lastStage: 0, lastAt: -999, armed: null, ripeSince: {}, transit: null, pending: [], avoided: 0, spoke: 0, deadSeen: 0, log: [] };
const STAGE_FLAGS = ['primo-first-contact', 'talked-ines', 'talked-ottavio', 'talked-pino', 'heard-dario-plan', 'talked-remo', 'altar-lit', 'station-dario', 'dario-bell-death', 'church-collapsed', 'darkroom-entered', 'darkroom-cleared', 'escaped-forest', 'first-tea', 'carcasses-decided', 'cemetery-shot'];
function storyStage() {
  const m = society?.meta?.() || { gathers: 0, plots: 0 };
  return STAGE_FLAGS.reduce((a, f) => a + (storyFlags.has(f) ? 1 : 0), 0) + Math.min(4, m.gathers) + Math.min(3, m.plots);
}
function deadCount() { return cultRoster.filter(n => n.fate === 'dead').length; }
function aliveP(name) { const n = cultist(name); return !!n && n.fate === 'present'; }
const TRAGEDY = {
  franco: { cast: [], victim: 'Franco', killer: null, zone: 'church', near: ['road'],
    ripe: (st, d, m) => m.gathers >= 1 && !!storyRef.remo?.object && !storyFlags.has('station-remo') && (storyFlags.has('talked-remo') ? st >= 4 : st >= 6),
    sign: ['Ines', 'Franco folds the white tablecloth the way altar linen is folded, in three, and puts it under his arm. Ines watches him do it and does not help.'],
    heard: ['(Across the fog, from the church: an organ, very slow. One voice in Latin, word perfect.)', 'Tobia: I stay where I am. I tell myself it is a rehearsal.'],
    after: ['church', -.2, 1.2, -11.1, 'The altar cloth', 'They have covered him with the good cloth. It has been ironed. It is coming through in one place, and somebody has put a folded napkin under it so as not to mark the stone.'],
    missed: 'Not witnessed. The white cloth went to the church with Franco. Neither came back. His chair is pushed in, and nobody says his name.' },
  anna: { cast: ['Ines'], victim: 'Anna', killer: 'ines', zone: 'cellar', near: ['home'],
    ripe: (st, d, m) => d >= 1 && m.gathers >= 2 && aliveP('Ines') && st >= 5,
    sign: ['Ines', 'Anna asks Ines whether there is enough brick left in the cellar. Ines says there is exactly enough. Anna laughs as if that were kind.'],
    heard: ['(Below the floor: the scrape of a trowel. A brick set down. Another.)', 'Tobia: I do not go down. I count the bricks instead of going down.'],
    after: ['cellar', 1.25, 1.1, -6.8, 'New brickwork', 'A wall that was not there before. The mortar is still soft enough to take a fingerprint. Somebody has already pushed a bowl against it.'],
    missed: 'Not witnessed. When you came back, Anna’s ladle was washed and hung up, and there was a new wall in the cellar, the mortar still soft.' },
  marta: { cast: ['Livia'], victim: 'Marta', killer: 'livia', zone: 'cellar', near: ['home'],
    ripe: (st, d, m) => d >= 1 && aliveP('Livia') && st >= 6,
    sign: ['Livia', 'Livia sits beside Marta and asks her to tell the summer kitchen again, slowly, from the beginning. She is holding the burin under the table.'],
    heard: ['(Under the floor, Marta’s voice, telling a childhood: a summer kitchen, flour, a dog asleep. It stops in the middle of a word.)', 'Tobia: I go on looking at my hands until my nose starts to bleed.'],
    after: ['cellar', -3.5, 1.0, -.4, 'The sheet on the table', 'You lift one corner. It is written on her in italics, very small, as far as the wrist. The last word is in a different hand from the others. It says: gold.'],
    missed: 'Not witnessed. Marta told her last memory to Livia under the heat lamp while you were elsewhere. Livia came up with the burin wrapped in a napkin and washed it twice.' },
  walter: { cast: [], victim: 'Walter', killer: null, zone: 'road', near: ['home', 'church'],
    ripe: (st, d, m) => storyFlags.has('altar-lit') && st >= 5,
    sign: [null, 'Walter checks a coil of wire against a page in his notebook and says, to nobody, that the charge has to be tested by somebody who understands it. Nobody at the table asks what it is for.'],
    heard: ['(A thump from the fields, more felt than heard. Somewhere a window answers it.)', 'Tobia: Nobody goes to look. So I do not go to look.'],
    after: ['road', 9.9, .7, 6.4, 'Walter', 'He is sitting up very straight. The notebook is open on his knees. A column of figures, all of them correct, and under the line, in pencil: 10.'],
    missed: 'Not witnessed. The shed by the field went up while you were somewhere else. Walter had gone in with his notebook to test the charge alone.' },
  gabri: { cast: ['Ines'], victim: 'Gabri', killer: 'ines', zone: 'road', near: [],
    ripe: (st, d, m) => d >= 2 && aliveP('Ines') && st >= 7,
    sign: ['Ines', 'Ines fills the thermos and asks Gabri, gently, whether he would like to see the river in flood. Gabri asks if everyone will come.'],
    heard: [],
    after: ['road', -23.6, .4, 8, 'The roof of a car', 'A palm’s breadth of blue paint above the water. There is a light on under it, and then there is not. Two tracks go down the bank, quite straight. Nobody braked.'],
    missed: 'Not witnessed. Gabri went down to the canal in the car, with Ines walking beside it. She came back with the thermos, empty, and rinsed it.' },
  livia: { cast: ['Dario'], victim: 'Livia', killer: 'dario', zone: 'church', near: ['road'],
    ripe: (st, d, m) => (storyFlags.has('station-marta') || d >= 3) && st >= 8,
    sign: ['Dario', 'Dario hums Livia’s aria while she eats, a semitone too low, and does not stop when she asks him to.'],
    heard: ['(From the church: a woman singing an aria, and many voices answering a semitone too low. Then only the many.)', 'Tobia: I could walk to the door. I walk the other way.'],
    after: ['church', 6.5, 1.2, -8.8, 'The confessional', 'Parcel tape all the way round the door, pressed flat with a thumbnail. Through the lattice it is dark, and still warm. It smells of gas and of hair lacquer. Something is leaning on the inside of the door.'],
    missed: 'Not witnessed. Livia sang in the confessional until she stopped. You heard about it afterwards, from the way nobody hummed at the table.' },
  sergio: { cast: ['Ines'], victim: 'Sergio', killer: null, zone: 'road', near: ['home'],
    ripe: (st, d, m) => d >= 3 && aliveP('Ines') && st >= 8,
    sign: ['Ines', 'Sergio says he would like to sit in the sun once more, if the sun comes. Ines says it will come tomorrow. She says it as if she had arranged it.'],
    heard: ['(Through the window: Ines’s voice in the farmyard, low, saying stay a little longer. Then nothing for a long time.)', 'Tobia: I do not look out of the window. I could have. I do not.'],
    after: ['road', -5.4, .8, -4.6, 'Sergio, in the yard', 'His eyes are shut and his hair has been combed. There is a thread of white cotton between his teeth.'],
    missed: 'Not witnessed. They put a chair in the farmyard for Sergio. By the time you came back he had been sitting in it for a while.' },
};
// v70: who has to be alive for it, asked again at the last moment: nobody dead lifts a brick
function tragedyCast(id) { const T = TRAGEDY[id]; return aliveP(T.victim) && T.cast.every(aliveP) && (id !== 'franco' || !!storyRef.remo?.object && !storyFlags.has('station-remo') && (aliveP('Dario') || aliveP('Walter'))); }
// what the night still owes him: by the dark room he has seen one of them, by the drive two, by the last table three
function tragedyOwed() {
  if (elapsed - tragedy.owedAt < 1) return tragedy.owed; tragedy.owedAt = elapsed;
  if (storyRef.serviceLight) storyRef.serviceLight.visible = serviceDue(); const ph = missionSteps().find(m => !m.done())?.phase ?? 10; tragedy.ph = ph; return tragedy.owed = (ph >= 8 ? 3 : ph >= 6 ? 2 : ph >= 4 ? 1 : 0) - tragedy.witnessed;
}
// from Act III on, or when two are owed, what is owed no longer waits for its own conditions: only for him to be there, and them
const tragedyIn = (zn) => Object.keys(TRAGEDY).filter(id => (tragedy.ripeSince[id] != null || tragedy.owed > 0 && (tragedy.ph >= 8 || tragedy.owed > 1) && (id !== 'walter' || storyFlags.has('altar-lit'))) && TRAGEDY[id].zone === zn && stationAvailable(id) && tragedyCast(id)).sort((a, b) => (tragedy.ripeSince[a] ?? 1e9) - (tragedy.ripeSince[b] ?? 1e9))[0];
// the evening of the last table: the church is lit, and the road can see it
const serviceDue = () => collected.has('butcher-ledger') && !!emptying?.RITE?.hospitalDone && !storyFlags.has('service-seen') && !storyFlags.has('church-collapsed');
function hassocks() {
  if (storyRef.hassocks) return; const g = storyRef.hassocks = new THREE.Group(); g.userData.noBatch = true; zones.church.group.add(g);
  const cloth = [0x8c8472, 0x7e7c6e, 0x877a70].map(c => new THREE.MeshStandardMaterial({ map: fabricTexture('wool', c), roughness: 1, vertexColors: true })), wax = mat(0xd9cfb4, .7, { emissive: 0x3a2410 }), fl = new THREE.SpriteMaterial({ map: softTex(), color: 0xffb35c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  for (let i = 0; i < 14; i++) { const last = i === 13, x = -1.92 + i * .295, h = last ? .19 : .115 + (i * 7 % 3) * .008, b = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2, 12, 5, 12), cloth[i * 5 % 3]), p = b.geometry.attributes.position, tone = new Float32Array(p.count * 3);
    // sewn, not sawn: the corners are pulled in and the sides belly out. Two knees leave two hollows; the last has none
    for (let k = 0; k < p.count; k++) { const u = p.getX(k), y = p.getY(k), v = p.getZ(k), r = (1 - u * u) * (1 - v * v), q = 1 - .1 * u * u * v * v, e = 1 - .13 * y * y, kn = Math.exp(-(((Math.abs(u) - .46) / .3) ** 2)) * (1 - v * v), rim = Math.abs(y) > .99 && Math.max(Math.abs(u), Math.abs(v)) > .99, wear = y > .99 && !last ? kn : 0, a = rim ? 2.3 : .8 + 1.1 * wear; tone.set([a, a * (rim ? .86 : .96), a * (rim ? .6 : .86)], k * 3); p.setXYZ(k, u * .128 * q * e, h / 2 * y * (1 - .16 * Math.max(u * u, v * v)) + (y > 0 ? (last ? .035 * r : -.042 * kn) * y : 0), v * .125 * q * e); }
    b.geometry.setAttribute('color', new THREE.BufferAttribute(tone, 3)); b.geometry.computeVertexNormals(); b.position.set(x, h / 2, -6.5); b.rotation.y = last ? 0 : Math.sin(i * 5.1) * .12; b.castShadow = b.receiveShadow = true; g.add(b);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(.018, .021, .1 + (i * 5 % 4) * .02, 8), wax); c.position.set(x, .07, -6.98); g.add(c); const s = new THREE.Sprite(fl); s.position.set(x, .18, -6.98); s.scale.set(.09, .15, 1); g.add(s); const s2 = new THREE.Sprite(fl); s2.position.copy(s.position); s2.scale.setScalar(.5); s2.material = fl.clone(); s2.material.opacity = .22; g.add(s2); }
  addLight(g, 0xff9d4a, 6, 7, -1.7, .7, -5.7); addLight(g, 0xff9d4a, 6, 7, 1.7, .7, -5.7);
}
function serviceEnter() {
  const id = ['livia', 'franco'].find(k => stationAvailable(k) && tragedyCast(k));
  if (id) { tragedy.armed = { id, at: elapsed, signed: 'service', force: true }; return; }
  setTimeout(() => { if (currentZone !== 'church' || gameEnded) return; storyFlags.add('service-seen'); updateMissions(); fear = Math.min(1, fear + .1);
    hassocks(); storyLine('(Fourteen hassocks have been put out in a row, with a candle in front of each, lit. Thirteen of them have been knelt on.)'); storyLine('TOBIA: The last one is still plump. Somebody has dusted it.'); }, 2600);
}
// what may still happen out of his sight: never so much that three are not left for him to see
const tragedySpare = () => Object.keys(TRAGEDY).filter(id => stationAvailable(id) && tragedyCast(id)).length - 1 >= 4 - tragedy.witnessed;
function tragedyTick(dt) {
  if (deaths?.on && storyScene?.death !== deaths.on) deaths.abort();   // something cut into it: it is over all the same
  if (!gameStarted || gameEnded || listeningPending) return;
  const owed = tragedyOwed(), st = storyStage(), d = deadCount(), m = society?.meta?.() || { gathers: 0, plots: 0 };
  // Deaths caused elsewhere (the table's own violence) count towards the pacing too.
  if (d > tragedy.deadSeen) { tragedy.deadSeen = d; tragedy.lastStage = Math.max(tragedy.lastStage, st); tragedy.lastAt = elapsed; }
  for (const [id, T] of Object.entries(TRAGEDY)) {
    if (tragedy.ripeSince[id] == null && stationAvailable(id) && tragedyCast(id) && T.ripe(owed > 0 ? st + 3 : st, owed > 1 ? d + 1 : d, m)) tragedy.ripeSince[id] = elapsed;
  }
  const A = tragedy.armed;
  if (A && (!stationAvailable(A.id) || !tragedyCast(A.id))) { tragedy.armed = null; return; }
  if (!A) {
    if (!storyFlags.has('primo-first-contact') || !welcome.done) return;
    if (owed > 0 && tragedy.transit && elapsed - tragedy.lastAt > 20) { const h = tragedyIn(tragedy.transit.name); if (h) { tragedy.armed = { id: h, at: elapsed, signed: 'owed' }; tragedy.log.push(['armed', h, st]); return; } }
    if (owed > 0 ? elapsed - tragedy.lastAt < 45 : st < tragedy.lastStage + 2 || elapsed - tragedy.lastAt < 90) return;
    // first the ones that happen where he is going anyway
    const go = new Set(missionSteps().filter(q => !q.done()).slice(0, 4).map(q => q.zone)); if (go.has('darkroom')) go.add('cellar');
    const next = Object.keys(TRAGEDY).filter(id => tragedy.ripeSince[id] != null && stationAvailable(id) && tragedyCast(id)).sort((a, b) => go.has(TRAGEDY[b].zone) - go.has(TRAGEDY[a].zone) || tragedy.ripeSince[a] - tragedy.ripeSince[b])[0];
    if (next) { tragedy.armed = { id: next, at: elapsed, signed: storyFlags.has('spoke-up-' + next) || storyFlags.has('looked-away-' + next) }; tragedy.transit = null; tragedy.log.push(['armed', next, st]); }
    return;
  }
  const busy = (storyScene && storyScene.type !== 'hold') || dialogueOpen || doorTransitioning || cultFateActive || !society?.idle?.() || linesPending() || !playerInputEnabled() || !!currentStep()?.urgent;
  if (busy) return;
  if (A.force) { if (tragedy.transit && elapsed - tragedy.transit.t > 1.2) { tragedy.transit = null; if (currentZone === TRAGEDY[A.id].zone) resolveTragedy(A.id, currentZone); else tragedy.armed = null; } return; }   // he has gone out again: it waits for him to come back
  const here0 = tragedy.transit && elapsed - tragedy.transit.t > 1.2 ? (TRAGEDY[A.id].zone === tragedy.transit.name ? A.id : owed > 0 || elapsed - A.at > 60 ? tragedyIn(tragedy.transit.name) : null) : null;
  // The sign: only if Tobia is at the table to see it, and only once.
  if (!A.signed && !(owed > 0 && here0)) {
    const T = TRAGEDY[A.id], v = cultist(T.victim), w = T.sign[0] ? cultist(T.sign[0]) : null;
    const here = currentZone === 'home' && v?.object.visible && v.object.parent === zones.home.group && (!w || (w.fate === 'present' && w.object.visible));
    if (here) { A.signed = true; tragedy.transit = null; showSign(A.id); return; }
    if (elapsed - A.at > 75) { A.signed = 'unseen'; tragedy.transit = null; }
    else return;
  }
  // The act: at the next place Tobia goes, a moment after he arrives.
  const tr = tragedy.transit;
  // (v70) the house waits a while for him to be in the right place: most of these are meant to be seen
  if (tr && elapsed - tr.t > 1.2) { const T = TRAGEDY[A.id]; if (here0 || owed <= 0 && tragedySpare() && elapsed - A.at > (T.near.includes(tr.name) ? 170 : 230)) { tragedy.transit = null; resolveTragedy(here0 || A.id, tr.name); return; } tragedy.transit = null; }
  // Nobody waits for Tobia forever: if he stays put, it happens where it happens.
  if (owed <= 0 && tragedySpare() && elapsed - A.at > 330) resolveTragedy(A.id, currentZone);
}
function showSign(id) {
  const T = TRAGEDY[id];
  storyLine('(' + T.sign[1] + ')');
  queueAction(() => society?.offerExt?.('YOU SAW THAT', '', [
    ['Say something.', () => {
      tragedy.spoke++; storyFlags.add('spoke-up-' + id); tragedy.armed = null; tragedy.lastStage = storyStage(); tragedy.lastAt = elapsed;
      storyLine('TOBIA: (too quietly, then again) Is everything all right?');
      storyLine(T.killer ? `(${T.killer[0].toUpperCase() + T.killer.slice(1)} looks at you for a long moment. The table goes on.)` : storyFlags.has('primo-gone') ? '(Nobody answers. Somebody passes you the bread, and keeps hold of it a little too long. The table goes on.)' : '(Il Primo smiles at you as if you had said something charming. The table goes on.)');
      if (T.killer) society?.affectExt?.(T.killer, { g: 1.2 }, 'You saw what they were doing and said so, at the table.');
      if (tragedy.spoke >= 2) { const who = [T.killer, 'dario', 'franco', 'walter'].find(k => k && aliveP(k[0].toUpperCase() + k.slice(1))); if (who) society?.clickExt?.(who, 'Tobia keeps noticing. Somebody who notices is somebody who will talk.'); }
    }],
    ['Look away.', () => lookAway(id)],
  ], { timeout: 11, onTimeout: () => lookAway(id) }));
}
function lookAway(id) {
  tragedy.avoided++; storyFlags.add('looked-away-' + id);
  journal.push({ id: 'looked-away-' + id, title: 'Looked away', description: TRAGEDY[id].sign[1] + ' You looked at your plate.', kind: 'what you did not do', zone: 'home' }); updateJournalCount();
  if (tragedy.avoided === 2) storyLine('IL PRIMO: (to nobody, pleasantly) Tobia has beautiful manners. He never interrupts.');
  if (tragedy.avoided === 3) { const who = ['dario', 'walter', 'franco'].find(k => aliveP(k[0].toUpperCase() + k.slice(1))); if (who) society?.clickExt?.(who, 'He has seen everything and said nothing. A man like that is waiting for his moment to speak.'); }
}
function resolveTragedy(id, where) {
  const T = TRAGEDY[id]; if (!T || !stationAvailable(id) || !tragedyCast(id)) { tragedy.armed = null; return; }
  tragedy.armed = null; tragedy.lastStage = storyStage(); tragedy.lastAt = elapsed;
  let mode = 'missed';
  if (where === T.zone) mode = 'witness';
  else if (T.near.includes(where) && T.heard.length) mode = Math.random() < .65 ? 'heard' : 'missed';
  tragedy.log.push([mode, id, where]); storyFlags.add('tragedy-' + mode + '-' + id);
  if (mode === 'witness') { if (where === 'church' && serviceDue()) storyFlags.add('service-seen'); cancelHold(); keys.clear(); if (deaths?.play(id, (away) => { offscreenDeath(id, 'seen', away); fear = Math.min(1, fear + (away > 6 ? .05 : .12)); if (away >= 2) storyFlags.add('floor-' + id); })) { tragedy.witnessed++; return; } mode = 'late'; }
  if (mode === 'heard') T.heard.forEach(l => storyLine(l));
  offscreenDeath(id, mode);
  if (mode === 'late') storyLine('TOBIA: I am a minute late. Whatever it was is over. I am glad, and I know what being glad makes me.');
}
const SEEN = {
  franco: 'He lay down on the altar and told Dario where to cut. Don Remo said every word correctly. A telephone rang in somebody’s coat and nobody moved. I was standing by the third pew. I had one hand on it the whole time.',
  anna: 'Ines laid thirteen courses. Anna sat up straight on the other side of them and thanked her for the soup. I could have taken down the first five with my hands.',
  marta: 'Livia wrote it down as Marta said it, and there was only one place left to write. She lost the name of the dog. Livia waited for it, with the point still in.',
  walter: 'The delay was ten seconds, not eleven. He came out to tell us.',
  gabri: 'Ines let off the handbrake. He knocked seven times. The lights stayed on under the water for longer than I would have thought.',
  livia: 'Dario taped the door from the outside, and put the stove in with her because her throat was cold. She got as far as the turn, four times. It is what happened in 1977. It takes about twenty minutes. He timed it.',
  sergio: 'She folded the napkin in three and then once more. He had his eyes shut because she had told him it was the sun.'
};
function offscreenDeath(id, mode, away = 0) {
  const T = TRAGEDY[id], def = stationDef(id), v = cultist(T.victim);
  const chair = v && v.object.parent === zones.home.group ? v.object.position.clone() : null;
  retireNPC(v); society?.memberGone?.(T.victim.toLowerCase());
  { const w = deaths?.rest(id); if (w) BODIES.push({ npc: v, zone: w[0] }); else { const [bz, bx, , bzz] = T.after; leaveBody(v, bz, bx + .7, bzz + .4); } for (const zz of Object.values(zones)) { const i = zz.interactables.indexOf(v); if (i >= 0) zz.interactables.splice(i, 1); } }
  storyFlags.add('station-' + id); storyFlags.add('station-any'); storyFlags.add('station-' + id + '-unseen');
  if (id === 'walter') { storyFlags.add('shed-gone'); const S = zones.road.solids, i = S.findIndex(b => Math.abs((b.minX + b.maxX) / 2 - 24) < .1 && Math.abs((b.minZ + b.maxZ) / 2 - 5) < .1 && b.maxX - b.minX > 10); if (i >= 0) S.splice(i, 1); }   // the walls are gone: so is what stopped you
  const text = mode === 'seen' ? SEEN[id].replace('told Dario where', aliveP('Dario') ? 'told Dario where' : 'told Walter where') + (away >= 2 ? ` I looked at the floor for ${away} seconds of it. I heard all of it.` : '') : mode === 'heard' ? 'Heard, not seen. ' + T.heard[0].replace(/^\(|\)$/g, '') + ' You did not go to see. Afterwards: ' + T.after[5] : mode === 'late' ? 'A minute too late. You walked in just after it was over. ' + T.after[5] : T.missed;
  journal.push({ id: 'station-' + id, title: `Station ${def.roman} · ${def.name.charAt(0) + def.name.slice(1).toLowerCase()}`, description: text, kind: 'station', zone: T.after[0] }); updateJournalCount();
  const [zn, x, y, z, title, look] = T.after; const zg = zones[zn]?.group;
  if (zg) addLook(zg, x, y, z, title, look, 2.6);
  if (chair) addLook(zones.home.group, chair.x, 1.0, chair.z, 'An empty chair — ' + T.victim, 'The chair is pushed in. Ines has set the place anyway: bowl, spoon, a folded napkin nobody will unfold.', 2.2);
  if (mode === 'missed') tragedy.pending.push({ id, zone: currentZone === 'home' ? T.after[0] : 'home', line: `TOBIA: ${T.victim}’s place is set and nobody is in it. Nobody says why. I do not ask.` });
  fear = Math.min(1, fear + .05);
}
// v60 — a death leaves a body. The person is laid where it happened, face up or on the side, with the blood
// under them, and stays there: not an interactable, not a person any more, a thing the house walks round.
const BODIES = [];
let bloodPoolTex = null;
function leaveBody(npc, zoneName, x, z) {
  if (!npc?.object) return null;
  const zn = zoneName || Object.keys(zones).find(k => zones[k].group === npc.object.parent) || currentZone, Z = zones[zn]; if (!Z) return null;
  const o = npc.object; if (x === undefined) { const w = o.getWorldPosition(new THREE.Vector3()); x = w.x; z = w.z; }
  // never on a table or through a wall: step out to the nearest clear floor
  for (let k = 0; k < 8 && (Z.solids || []).some(b => x > b.minX - .5 && x < b.maxX + .5 && z > b.minZ - .5 && z < b.maxZ + .5); k++) { x += Math.cos(k * 2.4) * .6; z += Math.sin(k * 2.4) * .6; }
  o.parent?.remove(o); Z.group.add(o);
  npc.fate = 'dead'; npc.posed = true; npc.seated = false; npc.walking = false; npc.lookAt = null; npc.dead = true; npc.hunting = false;
  poseStanding(npc); o.visible = true; o.position.set(x, .1, z); o.rotation.set(-Math.PI / 2, 0, 0); o.rotation.z = (BODIES.length * 1.7) % 6.28;
  if (npc.rig) { npc.rig.rise = 0; npc.rig.talk = 0; npc.forceEmo = { sad: .2 }; }
  if (!bloodPoolTex) bloodPoolTex = canvasTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(128, 128, 10, 128, 128, 124); gr.addColorStop(0, 'rgba(58,6,6,.95)'); gr.addColorStop(.6, 'rgba(48,5,5,.8)'); gr.addColorStop(1, 'rgba(30,2,2,0)'); g.fillStyle = gr; g.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * 6.283, r = 90 + Math.sin(i * 2.7) * 22 + Math.cos(i * 1.3) * 14; g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.fill(); });
  const pool = new THREE.Mesh(new THREE.CircleGeometry(.75, 24), new THREE.MeshStandardMaterial({ map: bloodPoolTex, transparent: true, depthWrite: false, roughness: .25, polygonOffset: true, polygonOffsetFactor: -2 }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(x, .015, z + .2); Z.group.add(pool);
  for (const zz of Object.values(zones)) { const i = zz.interactables.indexOf(npc); if (i >= 0) zz.interactables.splice(i, 1); }
  const look = addLook(Z.group, x, .5, z, npc.name, `${npc.name}. Nobody has closed the eyes. Somebody has put a folded napkin under the head.`, 1.6);
  BODIES.push({ npc, zone: zn, pool, look }); return npc;
}
function tragedyOnEnter(name) {
  tragedy.transit = { name, t: elapsed }; if (name === 'church' && serviceDue()) serviceEnter(); if (name === 'road' && serviceDue() && !storyFlags.has('service-lit')) { storyFlags.add('service-lit'); if (storyRef.serviceLight) storyRef.serviceLight.visible = true; setTimeout(() => { if (currentZone === 'road' && !gameEnded) { storyLine('(Across the fog the windows of the church are lit, both of them, from inside. A bell, once. Nobody pulls it twice.)'); audio?.mechanicalTone?.(196, 194, 3.6, 'sine', .07, .3); } }, 2200); }
  const i = tragedy.pending.findIndex(p => p.zone === name);
  if (i >= 0) { const p = tragedy.pending.splice(i, 1)[0]; setTimeout(() => storyLine(p.line), 1600); }
}
function retireNPC(npc) {
  if (!npc) return;
  npc.fate = 'dead'; npc.object.visible = false; npc.posed = false;
  for (const zn of Object.values(zones)) { const ix = zn.interactables.indexOf(npc); if (ix >= 0) zn.interactables.splice(ix, 1); }
  removeQueuedCultist(npc);
}
function extraFigure(group, x, z, name, coat = 0x1c1b19, variant = 1) {
  if (!group.userData.interactables) group.userData.interactables = [];
  const n = makeNPC(group, x, z, name, coat, variant);
  const ix = group.userData.interactables.indexOf(n); if (ix >= 0) group.userData.interactables.splice(ix, 1);
  const pi = photoNPCs.indexOf(n); if (pi >= 0) photoNPCs.splice(pi, 1);
  n.posed = true; return n;
}
function silhouette(group, x, y, z, rotY = 0, seated = false, color = 0x0d0c0b) {
  const f = new THREE.Group(); f.position.set(x, y, z); f.rotation.y = rotY; group.add(f);
  const m = storyRef.silMat || (storyRef.silMat = mat(color, 1));
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.22, seated ? .55 : .95, 4, 8), m); body.position.y = seated ? .78 : 1.0; f.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.15, 12, 10), m); head.position.y = seated ? 1.38 : 1.78; f.add(head);
  if (seated) { const lap = new THREE.Mesh(new THREE.CapsuleGeometry(.12, .3, 4, 6), m); lap.rotation.x = Math.PI / 2; lap.position.set(0, .5, .2); f.add(lap); }
  f.traverse(o => { if (o.isMesh) o.castShadow = true; }); return f;
}
function poseStanding(npc) { npc.seated = false; npc.baseY = 0; npc.legs?.forEach(h => h.rotation.set(0, 0, 0)); npc.lowerLegs?.forEach(c => c.rotation.set(0, 0, 0)); npc.object.rotation.set(0, 0, 0); npc.object.position.y = 0; }
function layNPC(npc, holder, surfaceY) {
  poseStanding(npc); npc.posed = true; holder.add(npc.object);
  npc.object.rotation.set(-Math.PI / 2, 0, 0); npc.object.position.set(0, 0, .98); holder.position.y = surfaceY + .2;
  npc.leftArm.rotation.set(0, 0, -.12); npc.rightArm.rotation.set(0, 0, .12);
}
function raiseArms(npc, k = 1) { npc.raiseK = k; npc.leftArm.rotation.set(-.3 * k, 0, -2.3 * k); npc.rightArm.rotation.set(-.3 * k, 0, 2.3 * k); npc.leftForearm.rotation.z = -.4 * k; npc.rightForearm.rotation.z = .4 * k; }
function viewZone(name) {
  Object.values(zones).forEach(v => { v.group.visible = false; });
  zone = zones[name]; currentZone = name; zone.group.visible = true;
  if (!zone.fog) zone.fog = new THREE.FogExp2(zone.fogColor, zone.density);
  scene.fog = zone.fog; scene.fog.density = zone.density; scene.background.set(zone.fogColor); audio?.setReverb(name);
}
function setStationCard(mode, small = '', big = '', em = '') {
  const el = $('station-card'); el.querySelector('small').textContent = small; el.querySelector('b').textContent = big; el.querySelector('em').textContent = em;
  el.classList.toggle('pastorale', mode === 'pastorale'); el.classList.toggle('visible', mode !== 'hidden');
}
function setCinema(on) { $('hud').classList.toggle('intro', on); $('skip-hint').classList.toggle('visible', on); }
function stationDef(id) {
  const D = {
    franco: { roman: 'II', name: 'FRANCO', quote: '“You have cut meat for twenty years and never once for a reason.” — Become who you are.', zone: 'church', dur: 16, pastorale: ['cows', 'Cows grazing in fog. Nothing happens.'], victim: 'Franco',
      journal: 'The first black Mass, on white plastic chairs. Don Remo consecrated, word perfect. Franco lay down on the altar and offered himself as the host. A phone buzzed in someone’s pocket; nobody moved. The cult ate.',
      lines: [[.5, 'Il Primo: You have cut meat for twenty years and never once for a reason, Franco.'], [4.5, 'Don Remo: Hoc est enim corpus meum.'], [7, '(A phone buzzes in someone’s pocket. Nobody moves. Don Remo waits for it to stop.)'], [10, 'Franco: (on the altar, calm) Then let the reason be me.'], [13, 'Tobia: They eat. I keep my eyes on Don Remo’s hands.']] },
    anna: { roman: 'IV', name: 'ANNA', quote: '“You have waited four winters. Stop waiting.” — Man would rather will nothingness than not will.', zone: 'home', dur: 21, pastorale: ['ivy', 'Ivy slowly overtaking a ruined wall.'], victim: 'Anna',
      journal: 'Heard, not seen. A wall went up in the cellar while you ate Anna’s soup at the table upstairs. Through the floor: the trowel, the bricks, Anna asking whether it was still warm. Then only the trowel.',
      lines: [[.5, 'Tobia: Ines puts a bowl in front of me. Anna’s soup. Anna is not at the table.'], [4, '(Below the floor: the scrape of a trowel. A brick set down. Another.)'], [8, 'Anna (below the floor, muffled): Is it warm? Tell me it is still warm.'], [11.5, 'Ines: It is warm, Anna.'], [14.5, '(The scraping slows. A last bowl is passed through the gap. Then only the trowel.)'], [18, 'Tobia: I finish the soup. The trowel stops. Nobody looks at the floor.']] },
    marta: { roman: 'V', name: 'MARTA', quote: '“You have been so careful with your memories. Be careless.” — One must still have chaos in oneself to give birth to a dancing star.', zone: 'cellar', dur: 19, pastorale: ['clay', 'Cracked clay under full sun. One cloud crosses.'], victim: 'Marta',
      journal: 'Under the heat lamp Livia took dictation, carving Marta’s memories into her skin while Marta narrated a golden childhood, until she could not find the next one. That night the nosebleeds began among the others.',
      lines: [[.5, 'Il Primo: You have been so careful with your memories, Marta. Be careless.'], [4, 'Marta: A summer kitchen. My mother’s hands white with flour.'], [7.5, '(Livia does not speak. She carves what she hears.)'], [9.5, 'Marta: The sun on the tiles. A dog asleep under the table. Everything gold.'], [13.5, 'Marta: Gold… it was… (she cannot find the next one)'], [16.5, 'Tobia: Upstairs someone’s nose begins to bleed. Then another.']] },
    gabri: { roman: 'VI', name: 'GABRI', quote: 'I love those who do not know how to live except by going under.', zone: 'pastorale', set: 'levee', dur: 19, pastorale: ['river', 'The river back in its bed, brown and slow.'], victim: 'Gabri', muffle: true,
      journal: 'Seen quiet. A car on the levee, the river rising, the album played to the only one in the car without earplugs. Ines passed him the thermos through the window. He asked whether everyone was looking at him. Everyone was.',
      lines: [[.6, '(The sound has been removed. A car on the levee. The river is rising.)'], [5, 'Ines: (through the window, the thermos) Drink. It is warm.'], [9, 'Gabri: Is everyone looking at me?'], [12, 'Il Primo: Everyone.'], [15.5, '(Gabri smiles at the windscreen. His head comes to rest against the glass.)']] },
    sergio: { roman: 'VII', name: 'SERGIO', quote: '“He has already gone under. Leave him the sun.”', zone: 'road', dur: 20, pastorale: ['sunflowers', 'Black dried sunflowers in the wind.'], victim: 'Sergio',
      journal: 'The only gentle death. A chair in a patch of real sunlight in the farmyard, Ines and her thermos beside him, you on the other side. No Mass. Il Primo watched from the doorway and did not come down.',
      lines: [[.6, 'Tobia: A chair in the farmyard, in the first real sunlight in weeks. Ines has brought her thermos.'], [5, 'Sergio: I stopped believing years ago. I stayed for the company.'], [9, 'Ines: Then stay a little longer.'], [12.5, 'Il Primo (from the doorway): Leave him the sun.'], [16, '(Sergio closes his eyes. Nobody says Mass. Ines holds his hand until it is cold.)']] },
    livia: { roman: 'IX', name: 'LIVIA', quote: '“Sing, or be silent for good.” — If you gaze long into an abyss, the abyss also gazes into you.', zone: 'church', dur: 17, pastorale: ['burnt', 'A burnt field at dawn. Steam, ash, one green shoot.'], victim: 'Livia',
      journal: 'Seen as silhouette. Livia locked in the confessional, singing her own aria while the group sang it back to her a semitone too low. The lattice began to glow. She did not stop singing until the shape stopped.',
      lines: [[.6, 'Il Primo: Sing, Livia. Or be silent for good.'], [4, '(Inside the confessional, Livia sings. The others answer with her own aria, a semitone too low.)'], [9, '(The lattice begins to glow.)'], [13, 'Tobia: I see her only as a shape behind the grille. She does not stop singing until the shape stops.']] },
    walter: { roman: 'X', name: 'WALTER', quote: 'Live dangerously! Build your cities on the slope of Vesuvius!', zone: 'road', dur: 16, pastorale: ['smoke', 'Smoke rising straight into still air.'], victim: 'Walter', fogDensity: .009,
      journal: 'Seen from far away. Il Primo sent Walter to test the church’s charge alone, in the shed. It went up. He watched from the rise, radiant. The sound arrived late.',
      lines: [[.6, 'Il Primo: Live dangerously, Walter. Test the charge for me. Alone.'], [4.5, 'Tobia: Walter walks into the shed with his notebook. Il Primo watches from the rise, the way other men watch football.'], [7.2, '(The shed goes up without a sound.)'], [9.6, '(The sound arrives late. It always does.)'], [12.5, 'Tobia: He is radiant. It is the only time I have seen him happy.']] },
    dario: { roman: 'VIII', name: 'DARIO', quote: '“You believe too much.” — Nothing is true, everything is permitted.', zone: 'church', dur: 19, pastorale: ['church', 'The church seen from a mile away, in fog.'], victim: 'Dario',
      journal: 'Seen in part, from below: the feet, the celebrants’ hands, the shadow on the rood beam. A full black Mass. Dario hung upside down from the beam and sang through all of it, until the final hymn. You had heard it planned through the wall, and said nothing.',
      lines: [[.6, 'Don Remo: In nomine Patris… (every word, perfectly)'], [4.5, '(Someone tries to light the thurible. The lighter will not catch. Click. Click. Click.)'], [8, 'Dario (upside down, singing): …et lux perpetua luceat eis…'], [12, 'Il Primo: Nothing is true, Dario. Everything is permitted.'], [15.5, '(At the final hymn Dario stops singing. The shadow on the wall does not move again.)']] },
    remo: { roman: 'XI', name: 'DON REMO', quote: '“God is dead, Remo. You wrote the obituary.” — God is dead… and we have killed him.', zone: 'church', dur: 23, pastorale: ['belfry', 'The bell tower, silent. Birds return.'], victim: null,
      journal: 'Il Primo handed you a rope: “Hold this, your hands are steady.” You understood only when the weight came onto it, and you did not let go. Ines rang the bell. Don Remo was the clapper.',
      lines: [[.6, 'Il Primo: Hold this. Your hands are steady.'], [4, 'Tobia: The rope is rough and dry. For a moment it weighs nothing.'], [8, '(The weight comes onto it.)'], [11, 'Tobia: I understand only now. I do not let go.'], [13.5, 'Ines: (taking the other rope) Now.'], [18.5, 'Il Primo: God is dead, Remo. You wrote the obituary.']] }
  };
  return D[id];
}
const STATION_CARD = 3.4, PAST_GAP = 1.2, PAST_DUR = 6.5, PAST_OUT = 1.0;
// v60: no death cuts away to another place any more (and none ends in a pale 'pastorale' set): it happens where
// it happens, and Tobia finds the body there. The old staged scenes below are kept only as reference.
function startStation(id) {
  const T = TRAGEDY[id];
  if (T && aliveP(T.victim)) { offscreenDeath(id, 'late'); storyLine('TOBIA: I am a minute late. Whatever it was is over. I am glad, and I know what being glad makes me.'); }
  else storyFlags.add('station-' + id);
}
function startStationOld(id) {
  cancelHold(); const def = stationDef(id); if (!def) return; jobStationLine(id, def);
  keys.clear(); activeTarget = null; $('prompt').classList.remove('visible'); if (dialogueOpen) closeDialogue(false);
  const save = { zone: currentZone, pos: playerAnchor.position.clone(), rx: camera.rotation.x, ry: camera.rotation.y };
  const P0 = STATION_CARD + def.dur, P1 = P0 + PAST_GAP, P2 = P1 + PAST_DUR, END = P2 + PAST_OUT;
  storyScene = { type: 'station', id, def, t: 0, dur: END, i: 0, lines: [], save, P0, P1, P2, END, li: 0, phase: 0, ctx: null };
  setStationCard('black', `STAZIONE ${def.roman}`, def.name, def.quote); setCinema(true);
  audio?.stinger(.5);
}
function updateStation(s, dt) {
  const def = s.def;
  if (s.phase === 0 && s.t >= 1.0) {
    s.phase = 1; viewZone(def.zone); playerAnchor.position.set(0, 0, 0); camera.position.set(0, 1.6, 0); camera.rotation.set(0, 0, 0);
    if (def.fogDensity) scene.fog.density = def.fogDensity;
    s.ctx = STATION_SETUP[s.id]?.(def) || {}; if (def.muffle) audio?.setMuffle(true, .8);
  }
  if (s.phase === 1 && s.t >= STATION_CARD - .7) { s.phase = 2; setStationCard('hidden'); }
  if (s.phase >= 1 && s.phase <= 2) {
    const local = s.t - STATION_CARD;
    if (def.fogDensity) scene.fog.density = def.fogDensity;
    STATION_UPDATE[s.id]?.(s.ctx, Math.max(0, local), dt);
    while (s.li < def.lines.length && local >= def.lines[s.li][0]) { stationLine(def.lines[s.li][1]); s.li++; }
    if (s.t >= s.P0 - .1 && linesPending() && !s.skipped) s.t = s.P0 - .1;
    if (s.t >= s.P0) { finishStationScene(s); s.phase = 3; setStationCard('black', 'PASTORALE', '', ''); }
  }
  if (s.phase === 3 && s.t >= s.P0 + .9) { s.phase = 4; $('subtitle-wrap').classList.remove('visible'); showPastorale(def.pastorale[0]); }
  if (s.phase === 4 && s.t >= s.P1) { s.phase = 5; setStationCard('pastorale', '', 'PASTORALE', def.pastorale[1]); }
  if (s.phase >= 4 && s.phase <= 5) updatePastorale(s.t - s.P0, dt);
  if (s.phase === 5 && s.t >= s.P2) { s.phase = 6; setStationCard('black', '', '', ''); }
  if (s.phase === 6 && s.t >= s.P2 + .9) endStation(s);
}
function stationLine(text) { presentLine(() => stationLineNow(text), text); }
function stationLineNow(text) {
  const m = /^\(/.test(text) ? null : /^([^:]+):\s*/.exec(text);
  $('speaker').textContent = m ? m[1].toUpperCase() : '';
  $('speaker').classList.toggle('through-wall', /below|through|wall/i.test(m?.[1] || ''));
  $('subtitle').textContent = m ? text.slice(m[0].length) : text;
  $('subtitle').classList.toggle('muffled', /^\(/.test(text) || /muffled|below/i.test(text));
  $('dialogue-options').innerHTML = ''; $('subtitle-wrap').classList.add('visible');
  if (m && !/^\(/.test(text)) speakVoice(text, m[1]);
}
function finishStationScene(s) {
  if (s.finished) return; s.finished = true;
  const def = s.def;
  try { STATION_FINISH[s.id]?.(s.ctx); } catch (e) { console.error(e); }
  s.ctx?.group?.parent?.remove(s.ctx.group);
  (s.ctx?.extras || []).forEach(n => n.object.parent?.remove(n.object));
  if (def.muffle) audio?.setMuffle(false, 1.2);
  if (def.victim) retireNPC(cultist(def.victim));
  storyFlags.add('station-' + s.id); storyFlags.add('station-any');
  journal.push({ id: 'station-' + s.id, title: `Station ${def.roman} · ${def.name.charAt(0) + def.name.slice(1).toLowerCase()}`, description: def.journal, kind: 'station', zone: def.zone }); updateJournalCount();
  fear = Math.min(1, fear + .08); glitchPulse = Math.max(glitchPulse, .8);
  setTimeout(() => primoPhotograph(), 500);
}
function endStation(s) {
  if (!s.finished) finishStationScene(s);
  zones.pastorale.group.visible = false; storyRef.pastoraleSets && Object.values(storyRef.pastoraleSets).forEach(g => g.visible = false);
  viewZone(s.save.zone); playerAnchor.position.copy(s.save.pos); camera.position.set(0, 1.63, 0); camera.rotation.set(s.save.rx, s.save.ry, 0); resetLook();
  storyScene = null; setStationCard('hidden'); setCinema(false); $('subtitle-wrap').classList.remove('visible'); $('subtitle').classList.remove('muffled'); $('speaker').classList.remove('through-wall');
  if (s.id === 'remo') { if(!storyFlags.has('dario-bell-death'))nudgeHouse('accordo',1,true); storyFlags.add('dario-bell-death'); storyFlags.add('bell-released'); }
  if (s.id === 'walter') storyFlags.add('shed-gone');
  showToast(`STATION ${s.def.roman} — ${s.def.name}. INES WILL SET THE PLACE ANYWAY.`);
  updateMissions();
}
function skipStoryScene() {
  const s = storyScene; if (!s) return; clearLines(); s.skipped = true;
  if (s.type === 'v8') { s.skip?.(s); return; }
  if (s.type === 'station') {
    if (s.phase <= 2) { s.t = Math.max(s.t, s.P0); if (s.phase === 0) { updateStation(s, 0); } }
    else if (s.phase <= 5) { s.t = s.P2; s.phase = 5; }
    return;
  }
  if (s.type === 'intro') { s.t = s.dur; return; }
  if (s.type === 'drive') { s.skip = true; return; }
  if (s.type === 'ending' || s.type === 'finale') { s.t = Math.max(s.t, s.dur - .05); return; }
  s.i = s.lines.length; s.t = s.dur;
}

// ---- per-station staging ------------------------------------------------------------------
const STATION_SETUP = {
  franco(def) {
    const z = zones.church, g = new THREE.Group(); z.group.add(g); const ctx = { group: g, extras: [] };
    const franco = cultist('Franco'); const holder = new THREE.Group(); holder.position.set(0, 0, -12.0); holder.rotation.y = Math.PI / 2; g.add(holder); layNPC(franco, holder, 1.89); ctx.franco = franco;
    const remo = storyRef.remo; ctx.remo = remo; ctx.remoPos = remo.object.position.clone(); remo.posed = true; remo.object.position.set(0, 0, -13.25); remo.object.rotation.set(0, 0, 0);
    for (let k = -2; k <= 2; k++) for (let r = 0; r < 2; r++) if ((k + r) % 3 !== 0) silhouette(g, k * .78, -.05, -8.4 + r, Math.PI, true);
    const red = new THREE.SpotLight(0xff3a24, 0, 14, .5, .5, 1.4); red.position.set(0, 6, -11.5); red.target.position.set(0, 1.9, -12); g.add(red, red.target); ctx.red = red;
    const gold = new THREE.PointLight(0xffb45a, 22, 9, 1.6); gold.position.set(0, 3.0, -10.8); g.add(gold);
    const key = new THREE.SpotLight(0xffd7a0, 160, 18, .45, .5, 1.4); key.position.set(.5, 4.6, -7.6); key.target.position.set(0, 1.9, -12); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); g.add(key, key.target);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(.9, 2.1), mat(0xe8e2d4, .9)); cloth.rotation.x = -Math.PI / 2; cloth.position.set(0, 2.2, -12); cloth.rotation.z = Math.PI / 2; cloth.visible = false; g.add(cloth); ctx.cloth = cloth;
    const stain = new THREE.Mesh(new THREE.CircleGeometry(.5, 24), new THREE.MeshBasicMaterial({ map: paintPool(1), color: 0xc09090, transparent: true, opacity: 0, depthWrite: false })); stain.rotation.x = -Math.PI / 2; stain.position.set(.1, 1.9, -11.25); g.add(stain); ctx.stain = stain;
    const host = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .006, 24), mat(0xf4efe0, .6, { emissive: 0xfff3d0, emissiveIntensity: .4 })); host.rotation.x = Math.PI / 2; g.add(host); ctx.host = host;
    audio?.organ([146.8 * .944, 174.6 * .944, 220 * .944, 293.7 * .944], 15);
    return ctx;
  },
  anna(def) {
    const z = zones.home, g = new THREE.Group(); z.group.add(g); const ctx = { group: g };
    const anna = cultist('Anna'); if (anna) anna.object.visible = false;
    const T = storyRef.tableSeats; ctx.bowl = new THREE.Vector3(T.top[0], T.topY + .05, T.top[1] + 4.6 / 2 - .22);
    const spoon = buildSpoon(storyRef.cutleryMat); spoon.scale.setScalar(1.1); g.add(spoon); ctx.spoon = spoon;
    ctx.nextScrape = 3.5;
    return ctx;
  },
  marta(def) {
    const z = zones.cellar, g = new THREE.Group(); z.group.add(g); const ctx = { group: g, extras: [] };
    const marta = cultist('Marta'); const holder = new THREE.Group(); holder.position.set(0, 0, -1.0); holder.rotation.y = -Math.PI / 2; g.add(holder); layNPC(marta, holder, .757); ctx.marta = marta;
    const livia = extraFigure(g, .35, .25, 'Livia', 0x5a4c43, 0); livia.object.rotation.y = Math.PI; livia.rightArm.rotation.set(-1.0, 0, .3); livia.rightForearm.rotation.z = .5; ctx.extras.push(livia);
    const heat = new THREE.SpotLight(0xffb85a, 140, 9, .6, .45, 1.3); heat.position.set(0, 3.0, -1.2); heat.target.position.set(0, .7, -1); heat.castShadow = true; heat.shadow.mapSize.set(1024, 1024); g.add(heat, heat.target);
    // The "page": a strip of skin that receives the carved words, close to the camera.
    const words = 'a summer kitchen · my mother’s hands in the flour · the sun on the tiles · a dog asleep under the table · gold · gold · it was';
    const cnv = document.createElement('canvas'); cnv.width = 1024; cnv.height = 160; const cg = cnv.getContext('2d'); const tex = new THREE.CanvasTexture(cnv); tex.colorSpace = THREE.SRGBColorSpace;
    const skin = new THREE.Mesh(new THREE.PlaneGeometry(.62, .1), new THREE.MeshStandardMaterial({ map: tex, roughness: .8, color: 0x8a7468 }));
    skin.rotation.x = -1.15; skin.position.set(0, .8, -.58); g.add(skin);
    ctx.paint = (k) => { cg.fillStyle = '#9c7a63'; cg.fillRect(0, 0, 1024, 160); for (let i = 0; i < 600; i++) { cg.fillStyle = 'rgba(80,50,40,.07)'; cg.fillRect(Math.random() * 1024, Math.random() * 160, 3, 2); }
      cg.font = 'italic 46px Georgia, serif'; cg.fillStyle = '#7a1612'; cg.shadowColor = '#e9b85a'; cg.shadowBlur = 8; cg.fillText(words.slice(0, Math.floor(words.length * k)), 20, 96); cg.shadowBlur = 0; tex.needsUpdate = true; };
    ctx.paint(0); ctx.lastK = -1;
    return ctx;
  },
  gabri(def) {
    const z = zones.pastorale; showPastoraleSet('levee'); const g = new THREE.Group(); z.group.add(g); const ctx = { group: g, extras: [] };
    const car = buildCar(); car.position.set(0, .6, 0); car.rotation.y = 0; g.add(car); ctx.car = car;
    const gabri = cultist('Gabri'); poseStanding(gabri); gabri.posed = true; car.add(gabri.object); seatNPC(gabri, .42, .62, Math.PI); gabri.object.position.y = .22; gabri.object.scale.setScalar(.92); ctx.gabri = gabri;
    const driver = extraFigure(car, -.42, .5, 'The First', 0x171716, 1); if (driver.head) driver.head.material = headMaterial(); seatNPC(driver, -.42, .62, Math.PI); driver.object.position.y = .22; driver.object.scale.setScalar(.95); driver.posed = true; ctx.extras.push(driver);
    const ines = extraFigure(g, 1.9, -1.1, 'Ines', 0x52483d, 0); ines.object.rotation.y = -1.2; ines.rightArm.rotation.set(-1.1, 0, .2); ctx.extras.push(ines);
    ctx.water = storyRef.pastoraleSets.levee.userData.water;
    const dome = new THREE.PointLight(0xffd6a0, 6, 3.5, 1.5); dome.position.set(0, 1.45, .2); car.add(dome);
    const fillK = new THREE.SpotLight(0xdfe4e8, 90, 14, .5, .5, 1.4); fillK.position.set(-2.5, 3.2, -5); fillK.target.position.set(0, 1.2, 0); g.add(fillK, fillK.target);
    return ctx;
  },
  sergio(def) {
    const z = zones.road, g = new THREE.Group(); z.group.add(g); const ctx = { group: g, extras: [] };
    addWoodChair(g, -5.4, -4.8, 0, 1); addWoodChair(g, -3.7, -3.9, -.6, 1);
    const sergio = cultist('Sergio'); poseStanding(sergio); g.add(sergio.object); seatNPC(sergio, -5.4, -4.75, 0); sergio.posed = true; ctx.sergio = sergio;
    const ines = extraFigure(g, -6.3, -4.2, 'Ines', 0x52483d, 0); ines.object.rotation.y = .9; ctx.extras.push(ines);
    const th = buildThermos(g, -6.0, 0, -4.9); th.scale.setScalar(.6);
    const prof = extraFigure(g, .6, -7.7, 'The First', 0x171716, 1); if (prof.head) prof.head.material = headMaterial(); ctx.extras.push(prof);
    const sun = new THREE.SpotLight(0xffe0a0, 0, 40, .22, .35, 1); sun.position.set(-14, 22, 4); sun.target.position.set(-5.2, 0, -4.8); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); g.add(sun, sun.target); ctx.sun = sun;
    const patch = new THREE.Mesh(new THREE.CircleGeometry(2.6, 32), new THREE.MeshBasicMaterial({ color: 0xffe6b0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); patch.rotation.x = -Math.PI / 2; patch.position.set(-5.2, .02, -4.8); g.add(patch); ctx.patch = patch;
    return ctx;
  },
  livia(def) {
    const z = zones.church, g = new THREE.Group(); z.group.add(g); const ctx = { group: g };
    const lattice = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#000'; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { c.beginPath(); c.moveTo(16 + x * 32, 5 + y * 32); c.lineTo(27 + x * 32, 16 + y * 32); c.lineTo(16 + x * 32, 27 + y * 32); c.lineTo(5 + x * 32, 16 + y * 32); c.fill(); } });
    const glowTex = canvasTex(128, 128, (c) => { const gr = c.createRadialGradient(64, 70, 4, 64, 64, 70); gr.addColorStop(0, '#ffd27a'); gr.addColorStop(.5, '#ff7a22'); gr.addColorStop(1, '#3a0c02'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); });
    const glowP = new THREE.Mesh(new THREE.PlaneGeometry(.84, .84), new THREE.MeshBasicMaterial({ map: glowTex, color: 0x000000 })); glowP.position.set(6.5, 1.5, -9.345); g.add(glowP); ctx.glowP = glowP;
    const silTex = canvasTex(128, 256, (c) => { c.fillStyle = '#050302'; c.beginPath(); c.ellipse(64, 70, 26, 32, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(14, 256); c.quadraticCurveTo(20, 118, 64, 108); c.quadraticCurveTo(108, 118, 114, 256); c.fill(); });
    const sil = new THREE.Mesh(new THREE.PlaneGeometry(.5, 1.0), new THREE.MeshBasicMaterial({ map: silTex, transparent: true, alphaTest: .3 })); sil.position.set(6.5, 1.45, -9.34); g.add(sil); ctx.sil = sil;
    const grille = new THREE.Mesh(new THREE.PlaneGeometry(.86, .86), new THREE.MeshBasicMaterial({ color: 0x0a0806, alphaMap: lattice, transparent: true, alphaTest: .5 })); grille.position.set(6.5, 1.5, -9.33); g.add(grille);
    const fire = new THREE.PointLight(0xff6a20, 0, 7, 1.6); fire.position.set(6.5, 1.5, -8.9); g.add(fire); ctx.fire = fire;
    for (let k = 0; k < 6; k++) silhouette(g, 3.5 + (k % 3) * .9, -.05, -6.2 + Math.floor(k / 3) * 1.1, Math.PI + .5, true);
    ctx.emitAt = 10; audio?.choir([293.7, 349.2, 329.6, 293.7, 277.2, 293.7, 440, 392, 349.2].map(f => f * .944), 15.5);
    return ctx;
  },
  walter(def) {
    const z = zones.road, g = new THREE.Group(); z.group.add(g); const ctx = { group: g, extras: [] };
    const prof = extraFigure(g, -.4, 0, 'The First', 0x171716, 1); prof.object.position.set(-.4, 0, 24.6); prof.object.rotation.y = Math.atan2(24 + .4, 5 - 24.6); if (prof.head) prof.head.material = headMaterial(); ctx.extras.push(prof); ctx.prof = prof;
    const fireball = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffb060, transparent: true, opacity: 0 })); fireball.position.set(24, 2.5, 5); g.add(fireball); ctx.fireball = fireball;
    const flash = new THREE.PointLight(0xffa850, 0, 90, 1.2); flash.position.set(24, 6, 8); g.add(flash); ctx.flash = flash;
    ctx.debris = [];
    for (let i = 0; i < 26; i++) { const d = new THREE.Mesh(new THREE.BoxGeometry(.2 + Math.random() * .6, .08, .3 + Math.random() * .8), i % 3 ? M.darkWall : M.rust); d.position.set(24, 2, 5); d.visible = false; g.add(d); ctx.debris.push({ m: d, v: new THREE.Vector3((Math.random() - .5) * 14, 6 + Math.random() * 12, (Math.random() - .5) * 14), r: new THREE.Vector3(Math.random() * 6, Math.random() * 6, 0) }); }
    return ctx;
  },
  dario(def) {
    const z = zones.church, g = new THREE.Group(); z.group.add(g); const ctx = { group: g, extras: [] };
    const dario = cultist('Dario'); poseStanding(dario); dario.posed = true; g.add(dario.object);
    dario.object.position.set(0, storyRef.roodBeamY - .15, -10.6); dario.object.rotation.set(0, 0, Math.PI); dario.leftArm.rotation.set(0, 0, -1.45); dario.rightArm.rotation.set(0, 0, 1.45); ctx.dario = dario;
    if (storyRef.roodCross) storyRef.roodCross.visible = false;
    const remo = storyRef.remo; ctx.remo = remo; ctx.remoPos = remo.object.position.clone(); remo.posed = true; remo.object.position.set(0, 0, -9.55); remo.object.rotation.set(0, 0, 0);
    for (let k = -2; k <= 0; k++) silhouette(g, k * .78, -.05, -8.4, Math.PI, true);
    const shadowLight = new THREE.SpotLight(0xffc890, 160, 30, .55, .3, 1.2); shadowLight.position.set(0, .25, -10.15); shadowLight.target.position.set(0, 5.5, -17); shadowLight.intensity = 90; shadowLight.castShadow = true; shadowLight.shadow.mapSize.set(1024, 1024); shadowLight.shadow.bias = -.001; g.add(shadowLight, shadowLight.target);
    for (const x of [-1.2, 1.2]) addCandle(g, x, 0, -9.0, true);
    audio?.organ([130.8 * .944, 155.6 * .944, 196 * .944, 261.6 * .944], 18); setTimeout(() => audio?.choir([392, 349.2, 311.1, 293.7, 311.1, 349.2, 392, 415.3, 392].map(f => f * .944), 9, true), 7500);
    return ctx;
  },
  remo(def) {
    const z = zones.church, g = new THREE.Group(); z.group.add(g); const ctx = { group: g };
    if (storyRef.remo) storyRef.remo.object.visible = false; if (storyRef.churchBell) storyRef.churchBell.visible = false;
    const bell = new THREE.Group(); bell.position.set(-6.8, 5.6, -5.8); g.add(bell); ctx.bell = bell;
    const prof = [new THREE.Vector2(.95, 0), new THREE.Vector2(.9, .15), new THREE.Vector2(.78, .4), new THREE.Vector2(.6, .8), new THREE.Vector2(.5, 1.2), new THREE.Vector2(.45, 1.4), new THREE.Vector2(.3, 1.5), new THREE.Vector2(0, 1.52)];
    const shell = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), M.bronze); shell.material.side = THREE.DoubleSide; shell.position.y = -1.5; bell.add(shell);
    const hang = silhouette(bell, 0, -2.9, 0, 0, false, 0x050403); ctx.hang = hang;
    tubeBetween(bell, [0, -.1, 0], [0, -1.15, 0], .02, M.black, 5);
    // v33: the rope as it is really rigged. It wraps on a spoked wheel fixed to the headstock and leaves it
    // tangentially at a fixed point; it drops plumb to a guide pulley, and from the pulley runs down to the
    // hands, with a striped woollen sally for the grip. When the bell swings, the wheel winds rope in or pays
    // it out, and the lower length draws the hands up or lets them haul down.
    const hemp = mat(0x8a6e48, 1, { map: TEX.wood }), wood = mat(0x3a2a1c, .9);
    const wheel = new THREE.Group(); wheel.position.set(0, 0, .16); bell.add(wheel); ctx.wheel = wheel;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.62, .03, 6, 32), wood); wheel.add(rim);
    for (let i = 0; i < 6; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(.04, 1.2, .04), wood); sp.rotation.z = i * Math.PI / 6; wheel.add(sp); }
    const top = new THREE.Vector3(-6.8 + .62, 5.6, -5.8 + .16), guide = new THREE.Vector3(-6.18, 2.9, -5.64);
    const pulley = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .06, 14), wood); pulley.rotation.x = Math.PI / 2; pulley.position.copy(guide); g.add(pulley);
    const ropeA = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, top.distanceTo(guide), 8), hemp); ropeA.position.copy(top.clone().add(guide).multiplyScalar(.5)); g.add(ropeA);
    const ropeB = new THREE.Mesh(new THREE.BufferGeometry(), hemp); g.add(ropeB); ctx.rope = ropeB;
    const sally = new THREE.Group(); for (let i = 0; i < 6; i++) { const band = new THREE.Mesh(new THREE.CylinderGeometry(.034, .034, .05, 10), mat([0x8a1c1c, 0xe8e0d0, 0x24345a][i % 3], .9)); band.position.y = i * .05; sally.add(band); } g.add(sally); ctx.sally = sally;
    ctx.top = top; ctx.guide = guide; ctx.hand0 = new THREE.Vector3(-4.85, 1.2, -2.9);
    const lamp = new THREE.SpotLight(0xd8c8a8, 140, 16, .55, .5, 1.3); lamp.position.set(-3.4, 1.2, -2.6); lamp.target.position.set(-6.8, 4.6, -5.8); lamp.castShadow = true; g.add(lamp, lamp.target);
    return ctx;
  }
};
const STATION_UPDATE = {
  franco(c, t) {
    const k = THREE.MathUtils.smoothstep(t, 0, 16);
    camera.position.set(.39 + Math.sin(t * .2) * .03, 2.15, THREE.MathUtils.lerp(-5.6, -8.6, k)); camera.lookAt(0, 2.0, -12.4);
    const lift = THREE.MathUtils.smoothstep(t, 3.6, 5.2) * (1 - THREE.MathUtils.smoothstep(t, 6.8, 7.4)) + THREE.MathUtils.smoothstep(t, 8.6, 9.6);
    raiseArms(c.remo, .3 + .7 * lift); c.host.position.set(0, 1.55 + lift * .75, -12.9); c.host.visible = lift > .2;
    if (t >= 7 && !c.buzz) { c.buzz = true; audio?.phoneBuzz(); }
    c.red.intensity = THREE.MathUtils.smoothstep(t, 10.5, 12) * 60;
    if (t > 11.2) { c.cloth.visible = true; c.stain.material.opacity = Math.min(.75, (t - 11.2) * .25); c.stain.scale.setScalar(.4 + Math.min(1, (t - 11.2) * .3)); }
  },
  anna(c, t) {
    const T = storyRef.tableSeats, eye = new THREE.Vector3(T.top[0] + .04, 1.18, T.top[1] + 2.3 + .7);
    camera.position.copy(eye); camera.lookAt(c.bowl.x, c.bowl.y - .05, c.bowl.z - .05);
    const cyc = (t * .32) % 1, up = Math.sin(cyc * Math.PI);
    c.spoon.position.set(c.bowl.x + .05, c.bowl.y + up * .32, c.bowl.z + up * .3); c.spoon.rotation.set(-.3 * up, Math.PI, 0);
    if (t >= c.nextScrape && t < 17.5) { c.nextScrape = t + .9 + Math.random() * .8; audio?.trowel(); if (Math.random() < .4) setTimeout(() => audio?.knock(), 300); }
    if (t >= 8 && !c.v1) { c.v1 = true; audio?.muffledVoice(2.4, 0, 260); }
  },
  marta(c, t) {
    if (t < 6.5 || t > 15.5) { const k = THREE.MathUtils.smoothstep(t, 0, 6.5); camera.position.set(2.6 - k * .6, 2.0, 1.6); camera.lookAt(0, .8, -1); }
    else { const k = (t - 6.5) / 9; camera.position.set(.12 - k * .1, 1.02, -.25); camera.lookAt(-.02 + k * .05, .83, -.55); }
    const kk = THREE.MathUtils.clamp((t - 4) / 10.5, 0, 1); if (Math.abs(kk - c.lastK) > .01) { c.lastK = kk; c.paint(kk); }
    if (t > 16.5 && !c.bleed) { c.bleed = true; flashFragment('nosebleed', 220); }
  },
  gabri(c, t) {
    const k = THREE.MathUtils.smoothstep(t, 0, 18);
    camera.position.set(-2.3 + k * 1.3, 1.85 - k * .2, -3.6 + k * 1.1); camera.lookAt(.25, 1.45, .45);
    if (c.water) c.water.position.y = -.4 + k * .35;
    if (t > 15.5) c.gabri.object.rotation.z = -Math.min(.32, (t - 15.5) * .2);
    if (t > 14.6 && !c.flash) { c.flash = true; flashFragment('tea', 130); }
  },
  sergio(c, t) {
    c.sun.intensity = THREE.MathUtils.smoothstep(t, 0, 3) * 300; c.patch.material.opacity = THREE.MathUtils.smoothstep(t, 0, 3) * .22 * (1 - THREE.MathUtils.smoothstep(t, 17, 20) * .6);
    if (t < 14) { camera.position.set(-3.55, 1.2, -3.7); camera.lookAt(-5.5, 1.25, -4.75); }
    else { const k = THREE.MathUtils.smoothstep(t, 14, 20); camera.position.set(-1.5 + k * 1.5, 2.4 + k, 3 + k * 4); camera.lookAt(-4.6, .9, -5); }
    if (t > 16) { c.sergio.head.rotation.x = Math.min(.55, (t - 16) * .25); }
  },
  livia(c, t) {
    camera.position.set(6.5 + Math.sin(t * .2) * .05, 1.5, -6.6 + THREE.MathUtils.smoothstep(t, 0, 17) * 1.6); camera.lookAt(6.5, 1.45, -9.4);
    const glowK = THREE.MathUtils.smoothstep(t, 8.5, 13), fl = .8 + Math.random() * .4; c.glowP.material.color.setScalar(glowK * fl); c.fire.intensity = glowK * 10 * fl;
    c.sil.position.y = 1.45 - Math.max(0, t - 13.5) * .18; c.sil.rotation.z = Math.sin(t * 1.3) * .04;
    if (t > c.emitAt && !c.emitted) { c.emitted = true; makeEmitter(c.group, 6.5, 2.25, -9.6, 'smoke'); }
  },
  walter(c, t, dt) {
    camera.position.set(-2.2, 2.0, 27.4); camera.lookAt(24, 3.0, 5);
    if (t >= 7 && !c.boom) { c.boom = true; c.debris.forEach(d => d.m.visible = true); (storyRef.shedMeshes || []).forEach(m => { m.material = storyRef.charMat || (storyRef.charMat = mat(0x1a1714, 1, { map: TEX.concrete })); }); makeSmokeColumn(zones.road.group, 24, 4.4, 5, { count: 34, size: 3, grow: 9, rise: 1.6, life: 14, color: 0x3a3632, opacity: .55, drift: .25 }); makeEmitter(zones.road.group, 24, 4.2, 5, 'fire'); }
    if (c.boom) {
      const e = t - 7; c.fireball.material.opacity = Math.max(0, 1 - e * .3); c.fireball.scale.setScalar(1 + Math.min(e, 2) * 5); c.flash.intensity = Math.max(0, 9000 * (1 - e * .35));
      c.debris.forEach(d => { if (d.m.position.y > .05 || d.v.y > 0) { d.v.y -= 9.8 * dt; d.m.position.addScaledVector(d.v, dt); d.m.rotation.x += d.r.x * dt; d.m.rotation.y += d.r.y * dt; if (d.m.position.y < .05) { d.m.position.y = .05; d.v.set(0, 0, 0); } } });
    }
    if (t >= 9.6 && !c.sound) { c.sound = true; audio?.explosion(); glitchPulse = 1.2; }
    if (t > 11 && c.prof) c.prof.object.rotation.z = Math.sin(t * 2) * .02;
  },
  dario(c, t) {
    if (t < 11) { camera.position.set(2.7, .9, -9.0); camera.lookAt(0, 3.9, -10.6); }
    else { const k = THREE.MathUtils.smoothstep(t, 11, 19); camera.position.set(2.7 - k * 1.5, .9 + k * .9, -9.0 + k * 2.4); camera.lookAt(0, 3.8 + k * .6, -16.8); }
    raiseArms(c.remo, .6 + .3 * Math.sin(t * .6));
    if (t >= 4.5 && !c.lighter) { c.lighter = true; audio?.lighterClicks(); }
    c.dario.object.rotation.y = Math.sin(t * .7) * .04 * (t < 15.5 ? 1 : .2);
  },
  remo(c, t, dt) {
    const pull = THREE.MathUtils.smoothstep(t, 7.6, 8.4), ring = t > 13.8;
    camera.position.set(-4.6, 1.55 - pull * .12 + (ring ? Math.sin(t * 9) * .01 : 0), -2.4); camera.lookAt(-6.8, 3.0 + pull * 1.0, -5.8);
    c.hang.visible = t > 7.6; c.hang.position.y = -2.9 - (1 - pull) * .8;
    // v33: the bell is a heavy pendulum, period about 2.2 s; each pull adds to the swing, so it builds over
    // the first strokes. The clapper (here, the hanging figure) is a second pendulum that lags the bell and
    // strikes the lip as the bell reaches the end of its arc: one strike per swing, at the turn.
    const T = 2.2, w = Math.PI * 2 / T, tr = t - 13.8, ph = ring ? tr * w : 0;
    const build = ring ? 1 - Math.exp(-tr / 1.6) : 0, damp = t > 21 ? Math.exp(-(t - 21) * 1.1) : 1, amp = .46 * build * damp;
    const swing = ring ? Math.sin(ph) * amp : 0, vel = ring ? Math.cos(ph) * amp * w : 0; c.bell.rotation.z = swing;
    if (c.hang) c.hang.rotation.z = -vel * .12;                       // the clapper lags the bell
    // the rope: the wheel turns with the bell and winds rope in (hands drawn up) or pays it out (hands haul down)
    const R = .62, pull0 = pull * .1, take = R * swing;
    const u = c.guide.clone().sub(c.hand0).normalize();
    const sway = t > 8.4 && !ring ? Math.sin(t * 2.7) * .05 * Math.exp(-(t - 8.4) * .35) : Math.sin(t * 1.9) * .015;
    const hand = c.hand0.clone().addScaledVector(u, take).add(new THREE.Vector3(sway, -pull0, 0));
    // the lower length: a sagging curve when slack (hands coming down), drawn straight when the wheel takes it
    const slack = Math.max(0, .18 - Math.max(0, vel) * .12 + (ring ? 0 : .1)), mid = c.guide.clone().lerp(hand, .5); mid.y -= slack; mid.x += sway * .5;
    const curve = new THREE.CatmullRomCurve3([c.guide.clone(), c.guide.clone().lerp(mid, .5).add(new THREE.Vector3(0, -slack * .35, 0)), mid, hand]);
    c.rope.geometry.dispose(); c.rope.geometry = new THREE.TubeGeometry(curve, 24, .02, 6, false);
    c.sally.position.copy(hand).addScaledVector(u, .08); c.sally.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), u);
    camera.lookAt(-6.4, 3.0 + pull * 1.0 + take * .4, -5.4);
    if (t >= 8 && !c.jolt) { c.jolt = true; audio?.mechanicalNoise(.5, 260, 1.4, .3, 0); glitchPulse = 1; }
    if (ring) { const strike = Math.floor((ph + Math.PI / 2) / Math.PI); if (strike !== c.strike && amp > .12) { c.strike = strike; audio?.bell(1, 0); audio?.mechanicalNoise(.12, 280, 1.2, .07, 0); } if (Math.abs(vel) > .3 && Math.random() < dt * 2) audio?.mechanicalNoise(.25, 900, .6, .02, 0); }
  }
};
const STATION_FINISH = {
  franco(c) { c.remo.posed = false; c.remo.object.position.copy(c.remoPos); raiseArms(c.remo, 0); },
  anna(c) { },
  dario(c) { c.remo.posed = false; c.remo.object.position.copy(c.remoPos); raiseArms(c.remo, 0); if (storyRef.roodCross) storyRef.roodCross.visible = true; },
  remo(c) { if (storyRef.churchBell) storyRef.churchBell.visible = true; if (storyRef.remo) { storyRef.remo.object.visible = false; const zc = zones.church; const ix = zc.interactables.indexOf(storyRef.remo); if (ix >= 0) zc.interactables.splice(ix, 1); } }
};

// ---- Pastorales: one extra space, white fog, no people ----------------------------------------
function buildPastoraleZone() {
  const z = newZone('pastorale', 0xdcded9, .03, { minX: -60, maxX: 60, minZ: -60, maxZ: 60 }, [0, 0, 0]);
  z.ambient.intensity = 1.0; z.moon.intensity = 1.3; z.moon.castShadow = false;
  const sets = storyRef.pastoraleSets = {};
  const mk = (name) => { const g = new THREE.Group(); g.visible = false; z.group.add(g); sets[name] = g; return g; };
  // Cows grazing in fog.
  { const g = mk('cows'); const hide = mat(0x4a3c32, 1), white = mat(0xd6d0c4, 1);
    for (const [x, zz, r, pat] of [[-3, -14, .5, 0], [2.5, -18, -1.2, 1], [7, -12, 2.2, 0], [-8, -22, .2, 1]]) { const cow = new THREE.Group(); cow.position.set(x, 0, zz); cow.rotation.y = r; g.add(cow);
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(.45, 1.2, 6, 10), pat ? white : hide); body.rotation.z = Math.PI / 2; body.position.y = 1.15; cow.add(body);
      const head = new THREE.Mesh(new THREE.BoxGeometry(.35, .38, .55), pat ? white : hide); head.position.set(1.05, .55, 0); head.rotation.z = -.9; cow.add(head); cow.userData.head = head;
      for (const [lx, lz] of [[-.6, -.25], [-.6, .25], [.55, -.25], [.55, .25]]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(.07, .06, .8, 8), hide); leg.position.set(lx, .4, lz); cow.add(leg); } } }
  // Ivy overtaking a ruined wall.
  { const g = mk('ivy'); addBox(g, 0, 1.6, -9, 8, 3.2, .5, M.ruinWall); addBox(g, 3.6, 3.6, -9, 1.2, 1.0, .5, M.ruinWall);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f4426, roughness: .9, side: THREE.DoubleSide }); const ivy = new THREE.InstancedMesh(new THREE.CircleGeometry(.09, 5), leafMat, 900); const d = new THREE.Object3D();
    for (let i = 0; i < 900; i++) { const x = -4 + Math.random() * 8, y = Math.pow(Math.random(), 1.6) * 3.4; d.position.set(x, y, -8.7 + Math.random() * .04); d.rotation.set(0, 0, Math.random() * 6); d.scale.setScalar(.7 + Math.random() * .8); d.updateMatrix(); ivy.setMatrixAt(i, d.matrix); }
    ivy.count = 0; g.add(ivy); g.userData.ivy = ivy; }
  // Cracked clay under full sun.
  { const g = mk('clay'); const t = canvasTex(1024, 1024, (c, w, h) => { c.fillStyle = '#b39a74'; c.fillRect(0, 0, w, h); c.strokeStyle = '#4a3a28'; c.lineWidth = 4;
      for (let i = 0; i < 160; i++) { let x = Math.random() * w, y = Math.random() * h; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (Math.random() - .5) * 120; y += (Math.random() - .5) * 120; c.lineTo(x, y); } c.stroke(); } });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6); const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), mat(0xffffff, 1, { map: t })); ground.rotation.x = -Math.PI / 2; ground.position.y = .01; g.add(ground);
    const cloud = new THREE.Mesh(new THREE.CircleGeometry(6, 32), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .25, depthWrite: false })); cloud.rotation.x = -Math.PI / 2; cloud.position.set(-30, .03, -14); cloud.scale.set(1.6, 1, 1); g.add(cloud); g.userData.cloud = cloud; }
  // A levee and a brown river (Gabri), the same river back in its bed afterwards.
  { const g = mk('levee'); const water = new THREE.Mesh(new THREE.PlaneGeometry(120, 26), new THREE.MeshStandardMaterial({ color: 0x5a4a36, roughness: .25, metalness: .2 })); water.rotation.x = -Math.PI / 2; water.position.set(0, -.4, -14); g.add(water); g.userData.water = water;
    addBox(g, 0, .3, 0, 120, .6, 4, mat(0x4f5a3a, 1, { map: TEX.grass })); }
  { const g = mk('river'); const water = new THREE.Mesh(new THREE.PlaneGeometry(120, 9), new THREE.MeshStandardMaterial({ color: 0x6a5638, roughness: .35, metalness: .15 })); water.rotation.x = -Math.PI / 2; water.position.set(0, -.25, -16); g.add(water); g.userData.water = water;
    addBox(g, 0, -.35, -10, 120, .7, 3, mat(0x5a4a34, 1)); addBox(g, 0, -.35, -22, 120, .7, 3, mat(0x5a4a34, 1)); }
  // Black dried sunflowers in wind.
  { const g = mk('sunflowers'); const stem = mat(0x1e1a14, 1), headM = mat(0x161210, 1); g.userData.heads = [];
    for (let i = 0; i < 70; i++) { const f = new THREE.Group(); f.position.set(-12 + (i % 14) * 1.8 + Math.random() * .6, 0, -6 - Math.floor(i / 14) * 2.2); g.add(f); const h = 1.6 + Math.random() * .6;
      const s = new THREE.Mesh(new THREE.CylinderGeometry(.025, .04, h, 6), stem); s.position.y = h / 2; f.add(s); const hd = new THREE.Mesh(new THREE.CylinderGeometry(.22, .18, .08, 14), headM); hd.position.set(0, h, .12); hd.rotation.x = 1.2 + Math.random() * .3; f.add(hd); g.userData.heads.push(f); } }
  // Stubble field (Pino) — reused for its pastorale too.
  { const g = mk('stubble'); const st = new THREE.InstancedMesh(new THREE.CylinderGeometry(.01, .012, .18, 4), mat(0xa08a58, 1), 2600); const d = new THREE.Object3D();
    for (let i = 0; i < 2600; i++) { d.position.set(-30 + Math.random() * 60, .09, -40 + Math.random() * 38); d.rotation.set((Math.random() - .5) * .3, 0, (Math.random() - .5) * .3); d.updateMatrix(); st.setMatrixAt(i, d.matrix); } g.add(st);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), mat(0x8a7650, 1)); ground.rotation.x = -Math.PI / 2; ground.position.y = .012; g.add(ground); }
  // A burnt field at dawn, with steam and one green shoot.
  { const g = mk('burnt'); const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), mat(0x1b1816, 1)); ground.rotation.x = -Math.PI / 2; ground.position.y = .012; g.add(ground);
    for (let i = 0; i < 4; i++) makeSmokeColumn(g, -6 + i * 4, .1, -10 - i * 2, { count: 14, size: .8, grow: 3, rise: .5, life: 9, color: 0xc8c4bc, opacity: .35, drift: .2 });
    const shoot = new THREE.Group(); shoot.position.set(.4, 0, -4.2); g.add(shoot); const sm = mat(0x5aa03a, .7);
    tubeBetween(shoot, [0, 0, 0], [0, .22, 0], .006, sm, 5); for (const s of [-1, 1]) { const leaf = new THREE.Mesh(new THREE.SphereGeometry(.04, 8, 6), sm); leaf.scale.set(1.4, .3, .7); leaf.position.set(s * .04, .2, 0); leaf.rotation.z = s * .5; shoot.add(leaf); } }
  // Smoke rising straight into still air.
  { const g = mk('smoke'); makeSmokeColumn(g, 0, 0, -30, { count: 40, size: 2, grow: 4, rise: 2.4, life: 16, color: 0x6e6a64, opacity: .5, drift: 0 }); const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), mat(0x6a6e58, 1, { map: TEX.grass })); ground.rotation.x = -Math.PI / 2; ground.position.y = .01; g.add(ground); }
  // The church a mile away in fog, and the belfry with birds returning.
  { const g = mk('church'); addRomanesqueChurchExterior(g, 0, -60, 12, 15, 6.8); }
  { const g = mk('belfry'); addRomanesqueChurchExterior(g, 6, -26, 12, 15, 6.8); g.userData.birds = [];
    for (let i = 0; i < 9; i++) { const b = new THREE.Group(); const wingM = mat(0x111111, 1); for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(.35, .1), wingM); w.material.side = THREE.DoubleSide; w.position.x = s * .17; b.add(w); b.userData['w' + s] = w; } g.add(b); g.userData.birds.push({ b, phase: i * .7, r: 6 + i * .8 }); } }
}
function showPastoraleSet(name) { const sets = storyRef.pastoraleSets; Object.entries(sets).forEach(([k, g]) => { g.visible = k === name; }); }
function showPastorale(kind) {
  viewZone('pastorale'); showPastoraleSet(kind); storyRef.pastoraleKind = kind;
  const cam = { cows: [[0, 1.6, 2], [0, 1.0, -16]], ivy: [[0, 1.5, -2], [0, 1.4, -9]], clay: [[0, 1.7, 4], [0, 0, -14]], river: [[0, 1.6, -4], [0, -.2, -18]], sunflowers: [[0, 1.6, 4], [0, 1.6, -10]], stubble: [[0, 1.6, 4], [0, .4, -20]], burnt: [[0, 1.5, 1], [.4, .2, -4.2]], smoke: [[0, 1.6, 8], [0, 9, -30]], church: [[0, 1.6, 10], [0, 4, -60]], belfry: [[0, 1.6, 6], [1.75, 8, -21]] }[kind] || [[0, 1.6, 4], [0, 1, -10]];
  playerAnchor.position.set(0, 0, 0); camera.position.set(...cam[0]); camera.lookAt(...cam[1]);
  const bright = kind === 'clay' ? 2.2 : 1.1; zones.pastorale.ambient.intensity = bright; zones.pastorale.moon.intensity = kind === 'clay' ? 2.4 : 1.2;
  scene.fog.density = ({ church: .016, belfry: .022, smoke: .018, clay: .012 })[kind] ?? .028;
}
function updatePastorale(t, dt) {
  const g = storyRef.pastoraleSets?.[storyRef.pastoraleKind]; if (!g) return;
  zones.pastorale.ambient.intensity = storyRef.pastoraleKind === 'clay' ? 2.2 : 1.1;
  if (g.userData.ivy) g.userData.ivy.count = Math.min(900, Math.floor(200 + t * 110));
  if (g.userData.cloud) g.userData.cloud.position.x = -30 + t * 6;
  if (g.userData.water?.material?.map) g.userData.water.material.map.offset.x += dt * .01;
  if (g.userData.heads) g.userData.heads.forEach((f, i) => { f.rotation.z = Math.sin(t * 1.4 + i) * .08; });
  if (g.userData.birds) g.userData.birds.forEach(({ b, phase, r }) => { const a = t * .5 + phase; b.position.set(1.75 + Math.cos(a) * r * Math.max(.3, 1 - t * .08), 8 + Math.sin(a * 1.3) * .6, -21 + Math.sin(a) * r * .5); b.rotation.y = -a; b.userData['w-1'].rotation.z = Math.sin(t * 14 + phase) * .6; b.userData['w1'].rotation.z = -Math.sin(t * 14 + phase) * .6; });
  g.children.forEach(c => { if (c.userData.head) c.userData.head.rotation.z = -.9 + Math.sin(t * .6) * .05; });
}

// =============================================================================
// v6 — new sounds: harpsichord pluck, organ, choir, the engine, the radio, the
// trowel, a phone in a pocket, a lighter that will not catch, a late explosion.
// =============================================================================
Object.assign(AmbientSound.prototype, {
  noiseBuffer(seconds = 1, brown = false) {
    const len = Math.ceil(this.ctx.sampleRate * seconds), b = this.ctx.createBuffer(1, len, this.ctx.sampleRate), d = b.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; if (brown) { last = (last + .04 * w) / 1.04; d[i] = last * 3.5; } else d[i] = w; }
    return b;
  },
  // Karplus–Strong plucked string: a harpsichord quill on a brass string.
  pluck(freq = 415, gain = .5) {
    if (!this.ctx || !this.ready || muted) return;
    const sr = this.ctx.sampleRate, dur = 2.6, len = Math.ceil(sr * dur), b = this.ctx.createBuffer(1, len, sr), d = b.getChannelData(0);
    const period = Math.max(2, Math.round(sr / freq)), buf = new Float32Array(period); for (let i = 0; i < period; i++) buf[i] = Math.random() * 2 - 1;
    let idx = 0; for (let i = 0; i < len; i++) { const next = (idx + 1) % period; const v = buf[idx]; buf[idx] = .4985 * (v + buf[next]); d[i] = v * (i < 40 ? 1.4 : 1); idx = next; }
    const src = this.ctx.createBufferSource(); src.buffer = b; const hp = this.ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 120; const g = this.ctx.createGain(); g.gain.value = gain;
    src.connect(hp); hp.connect(g); g.connect(this.master); if (this.reverbSend) g.connect(this.reverbSend); src.start();
  },
  organ(freqs, dur = 10) {
    if (!this.ctx || !this.ready) return; const t = this.ctx.currentTime, out = this.ctx.createGain(); out.gain.setValueAtTime(.0001, t); out.gain.exponentialRampToValueAtTime(.32, t + .6); out.gain.setValueAtTime(.32, t + dur - 1.5); out.gain.exponentialRampToValueAtTime(.0001, t + dur);
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; out.connect(lp); lp.connect(this.master); if (this.reverbSend) lp.connect(this.reverbSend);
    freqs.forEach((f, i) => [1, 2, .5].forEach((m, k) => { const o = this.ctx.createOscillator(); o.type = k === 0 ? 'sawtooth' : 'triangle'; o.frequency.value = f * m * (1 + (Math.random() - .5) * .002); const g = this.ctx.createGain(); g.gain.value = [.07, .045, .06][k] / (1 + i * .2); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .1); }));
  },
  // A sung line: sawtooth through vowel formants ("ah"), with vibrato; several voices if `group`.
  choir(notes, dur = 12, solo = false) {
    if (!this.ctx || !this.ready) return; const t0 = this.ctx.currentTime, step = dur / notes.length, voices = solo ? 1 : 4;
    const out = this.ctx.createGain(); out.gain.value = solo ? .5 : .36; out.connect(this.master); if (this.reverbSend) out.connect(this.reverbSend);
    const formants = [[800, 6, 1], [1150, 7, .5], [2900, 9, .25]];
    for (let v = 0; v < voices; v++) {
      const o = this.ctx.createOscillator(); o.type = 'sawtooth'; const vib = this.ctx.createOscillator(), vg = this.ctx.createGain(); vib.frequency.value = 5 + v * .3; vg.gain.value = 4 + v; vib.connect(vg); vg.connect(o.detune);
      const g = this.ctx.createGain(); g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(.12, t0 + .5); g.gain.setValueAtTime(.12, t0 + dur - 1); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
      notes.forEach((f, i) => o.frequency.setTargetAtTime(f * (v === 1 ? .5 : v === 2 ? 1.5 : 1) * (1 + (v - 1.5) * .003), t0 + i * step, .05));
      formants.forEach(([ff, q, a]) => { const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = ff * (v === 1 ? .85 : 1); bp.Q.value = q; const fg = this.ctx.createGain(); fg.gain.value = a; o.connect(bp); bp.connect(fg); fg.connect(g); });
      g.connect(out); o.start(t0); vib.start(t0); o.stop(t0 + dur + .1); vib.stop(t0 + dur + .1);
    }
  },
  phoneBuzz() { if (!this.ctx) return; for (let k = 0; k < 3; k++) setTimeout(() => { this.mechanicalTone(182, 180, .42, 'square', .05, .35); this.mechanicalNoise(.4, 180, 3, .06, .35); }, k * 900); },
  lighterClicks() { if (!this.ctx) return; for (let k = 0; k < 4; k++) setTimeout(() => { this.mechanicalNoise(.05, 3800, 6, .2, -.2); this.mechanicalNoise(.12, 5200, 2, .05, -.2); }, k * 650); },
  trowel() { if (!this.ctx) return; const f = this.ctx.createBiquadFilter(); this.mechanicalNoise(.35 + Math.random() * .3, 900 + Math.random() * 400, 2.5, .16, (Math.random() - .5) * .3); },
  explosion() {
    if (!this.ctx || !this.ready) return; const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuffer(4.5, true); const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(90, t + 4);
    const g = this.ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(1.1, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + 4.4);
    src.connect(lp); lp.connect(g); g.connect(this.master); if (this.reverbSend) g.connect(this.reverbSend); src.start(t);
    this.mechanicalTone(48, 22, 3.5, 'sine', .5, 0);
  },
  // Speech heard through a wall: syllable-like formant noise, low-passed by plaster.
  muffledVoice(dur = 2.4, pan = 0, cutoff = 520, pitch = 1) {
    if (!this.ctx || !this.ready || muted) return; const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuffer(dur + .2); const o = this.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 118 * pitch;
    const mix = this.ctx.createGain(); mix.gain.value = 1; const nG = this.ctx.createGain(); nG.gain.value = .25; src.connect(nG); nG.connect(mix); const oG = this.ctx.createGain(); oG.gain.value = .5; o.connect(oG); oG.connect(mix);
    const f1 = this.ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.Q.value = 4; const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cutoff;
    const env = this.ctx.createGain(); env.gain.setValueAtTime(.0001, t);
    for (let k = 0; k * .17 < dur - .1; k++) { const s0 = t + k * .17 + Math.random() * .03; env.gain.exponentialRampToValueAtTime(.38 + Math.random() * .25, s0 + .05); env.gain.exponentialRampToValueAtTime(.05, s0 + .15); f1.frequency.setValueAtTime(350 + Math.random() * 700, s0); o.frequency.setValueAtTime(118 * pitch * (.9 + Math.random() * .25), s0); }
    env.gain.exponentialRampToValueAtTime(.0001, t + dur);
    const pn = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : this.ctx.createGain(); if (pn.pan) pn.pan.value = pan;
    mix.connect(f1); f1.connect(lp); lp.connect(env); env.connect(pn); pn.connect(this.master); src.start(t); o.start(t); src.stop(t + dur + .1); o.stop(t + dur + .1);
  },
  radio(dur = 5) {
    if (!this.ctx || !this.ready) return; const t = this.ctx.currentTime, src = this.ctx.createBufferSource(); src.buffer = this.noiseBuffer(dur);
    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2200; bp.Q.value = .7; const g = this.ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.09, t + .2);
    for (let k = 0; k < dur * 4; k++) g.gain.setValueAtTime(.03 + Math.random() * .08, t + .2 + k * .25); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    src.connect(bp); bp.connect(g); g.connect(this.master); src.start(t);
    setTimeout(() => this.muffledVoice(1.6, .1, 2600, 1.15), 700); setTimeout(() => this.muffledVoice(1.1, .1, 2600, 1.15), 2600);
  },
  starter() { if (!this.ctx) return; for (let k = 0; k < 9; k++) setTimeout(() => { this.mechanicalTone(62, 40, .13, 'sawtooth', .09, -.1); this.mechanicalNoise(.12, 420, 1.5, .08, -.1); }, k * 150); },
  engineStart() {
    if (!this.ctx || !this.ready) return { setRpm() {}, stop() {} };
    const ctx = this.ctx, t = ctx.currentTime, out = ctx.createGain(); out.gain.setValueAtTime(.0001, t); out.gain.exponentialRampToValueAtTime(.3, t + .25); out.connect(this.master);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 650; lp.Q.value = 1.2; lp.connect(out);
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), o3 = ctx.createOscillator(); o1.type = 'sawtooth'; o2.type = 'square'; o3.type = 'sine';
    const g1 = ctx.createGain(), g2 = ctx.createGain(), g3 = ctx.createGain(); g1.gain.value = .32; g2.gain.value = .12; g3.gain.value = .55;
    o1.connect(g1); o2.connect(g2); o3.connect(g3); g1.connect(lp); g2.connect(lp); g3.connect(lp);
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 9; lg.gain.value = 3.5; lfo.connect(lg); lg.connect(o1.frequency);
    const nz = ctx.createBufferSource(); nz.buffer = this.noiseBuffer(2, true); nz.loop = true; const nb = ctx.createBiquadFilter(); nb.type = 'bandpass'; nb.frequency.value = 160; const ng = ctx.createGain(); ng.gain.value = .45; nz.connect(nb); nb.connect(ng); ng.connect(lp);
    [o1, o2, o3, lfo, nz].forEach(n => n.start(t));
    // The catch: a quick rev before it settles to idle.
    const set = (rpm, tc = .15) => { const f = rpm / 60 * 2, now = ctx.currentTime; o1.frequency.setTargetAtTime(f, now, tc); o2.frequency.setTargetAtTime(f * .5, now, tc); o3.frequency.setTargetAtTime(f * .5, now, tc); lp.frequency.setTargetAtTime(280 + rpm * .45, now, tc); out.gain.setTargetAtTime(.22 + Math.min(.25, rpm / 9000), now, tc); };
    set(1900, .05); setTimeout(() => set(820, .35), 450);
    return { setRpm: set, stop: () => { const now = ctx.currentTime; set(300, .2); out.gain.setTargetAtTime(.0001, now + .25, .18); setTimeout(() => [o1, o2, o3, lfo, nz].forEach(n => { try { n.stop(); } catch (_) {} }), 1600); this.mechanicalNoise(.3, 300, 1, .1, 0); } };
  }
});

// =============================================================================
// v6 — the opening: two title cards (1977, the poem), then Tobia walks up the
// lane from his car. The HUD and the objective only appear when you can move.
// =============================================================================
// v67: where the walk in ends: everything there is to do is in front of him: the mailbox and the santella on
// the left verge, one after the other, and the porch at the end of the road
const ARRIVE_Z = 27;
function startIntroV6() {
  if (storyFlags.has('intro-seen')) return;
  storyFlags.add('intro-seen'); $('intro-dark').style.opacity = '1'; $('hud').classList.add('intro');
  playerAnchor.position.set(2.0, 0, 47); camera.position.set(0, 1.63, 0); camera.rotation.set(-.05, -2.5, 0);
  storyScene = { type: 'intro', t: 8.8, dur: 32, i: 0, lines: [
    [17.5, 'Tobia: A man called. Cash, today.'],
    [25, 'Tobia: Someone has left a lamp lit on the porch.']] };
  setStationCard('hidden'); epiLogo();
  $('skip-hint').classList.add('visible');
}
function updateIntroV6(s, dt) {
  if (!s.vOff) { s.vOff = true; $('intro-vinyl').style.opacity = '0'; }
  if (s.t >= 8.8 && !s.c2) { s.c2 = true; setStationCard('black', '', '', 'I engrave my memoirs\nwith a sunshine\nthat isn’t there;'); $('station-card').classList.add('poem'); }
  if (s.t >= 14.5 && !s.c3) { s.c3 = true; setStationCard('hidden'); $('station-card').classList.remove('poem'); audio?.knock(); }
  const k = THREE.MathUtils.smoothstep(s.t, 15, s.dur);
  playerAnchor.position.set(THREE.MathUtils.lerp(2.0, 0, k), 0, THREE.MathUtils.lerp(47, ARRIVE_Z, k));
  const walking = s.t > 15 && s.t < s.dur - .3, ph = s.t * 5.4;
  camera.position.set(0, 1.63 - (walking ? Math.abs(Math.sin(ph)) * .035 : 0), 0);
  const turn = THREE.MathUtils.smoothstep(s.t, 14.5, 21);
  camera.rotation.set(-.05 + Math.sin(s.t * .23) * .02, THREE.MathUtils.lerp(-2.5, 0, turn) + Math.sin(s.t * .17) * .05 * turn, Math.sin(ph) * .004);
  if (walking && Math.floor(ph / Math.PI) !== s.lastStep) { s.lastStep = Math.floor(ph / Math.PI); audio?.footstep('gravel', false, s.lastStep); }
  $('intro-dark').style.opacity = String(s.t < 14.5 ? 1 : Math.max(0, 1 - (s.t - 14.5) / 6));
  if (s.t >= s.dur) endIntroV6();
}
function endIntroV6() {
  storyScene = null; clearTimeout(storyLine.timer); setStationCard('hidden'); $('skip-hint').classList.remove('visible'); $('intro-vinyl').style.opacity = '0'; $('station-card').classList.remove('poem');
  $('subtitle-wrap').classList.remove('visible'); $('intro-dark').style.opacity = '0';
  playerAnchor.position.set(0, 0, ARRIVE_Z); camera.position.set(0, 1.63, 0); camera.rotation.set(-.05, 0, 0); resetLook();
  $('hud').classList.remove('intro');
  $('objective-text').textContent = 'There is something in the mailbox by the road.';
  requestMouseLock();
}

// =============================================================================
// v6 — Tobia's car: sit in, turn the key, feel the engine, watch the fog go by.
// =============================================================================
// v59: the Italian plate of 1994–99 and after: white, black letters, a blue band each side (EU stars, I; province, year)
function plateTexture(text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 56; const x = c.getContext('2d');
  x.fillStyle = '#ecebe4'; x.fillRect(0, 0, 256, 56); x.fillStyle = '#1d3e9a'; x.fillRect(0, 0, 24, 56); x.fillRect(232, 0, 24, 56);
  x.fillStyle = '#f2d23a'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; x.fillRect(12 + Math.cos(a) * 7 - 1, 15 + Math.sin(a) * 7 - 1, 2, 2); }
  x.fillStyle = '#fff'; x.font = 'bold 15px sans-serif'; x.textAlign = 'center'; x.fillText('I', 12, 46); x.font = 'bold 11px sans-serif'; x.fillText('FE', 244, 22); x.fillText('03', 244, 44);
  x.fillStyle = '#141414'; x.font = 'bold 38px "Arial Narrow",sans-serif'; x.fillText(text, 128, 42);
  x.strokeStyle = '#141414'; x.lineWidth = 2; x.strokeRect(1, 1, 254, 54);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function buildTobiaCar(g) {
  const car = buildCar(); car.position.set(3.6, 0, 50); g.add(car);
  const chrome = mat(0x9a9d96, .25, { metalness: .85 }), red = new THREE.MeshStandardMaterial({ color: 0x4a0a08, emissive: 0xff2010, emissiveIntensity: .2, roughness: .3 });
  for (const s of [-1, 1]) { const mir = new THREE.Mesh(new THREE.BoxGeometry(.06, .11, .17), mat(0x2a2c2c, .8)); mir.position.set(s * .93, 1.12, -.62); car.add(mir); }
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(.52, .12), new THREE.MeshStandardMaterial({ map: plateTexture('BK 417 PT') })); plate.position.set(0, .62, 1.97); car.add(plate);
  const dashGlow = new THREE.Mesh(new THREE.PlaneGeometry(.36, .1), new THREE.MeshBasicMaterial({ color: 0x1a1408 })); dashGlow.position.set(-.32, 1.1, -.48); dashGlow.rotation.x = -.6; dashGlow.userData.oldDash = true; car.add(dashGlow);
  const heads = []; for (const s of [-1, 1]) { const sl = new THREE.SpotLight(0xf3f3ff, 0, 34, .42, .5, 1.2); sl.position.set(s * .62, .72, -1.95); sl.target.position.set(s * .9, -.4, -16); sl.visible = false; car.add(sl, sl.target); heads.push(sl); }
  car.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const solid = { minX: 2.65, maxX: 4.55, minZ: 48.0, maxZ: 52.0 }; zones.road.solids.push(solid);
  const marker = new THREE.Mesh(new THREE.SphereGeometry(.12, 6, 5), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); marker.position.set(-1.0, 1.0, .3); car.add(marker);
  // v70: the inside of it (cabin.js), and a wheel with a hub and spokes
  const cabin = furnishCar(car, { box: worldBox, mat }), wheel = car.children.find(o => o.geometry?.type === 'TorusGeometry' && Math.abs(o.geometry.parameters.radius - .2) < 1e-3);
  if (wheel) { const pl = mat(0x222428, .7); const hub = new THREE.Mesh(new THREE.CylinderGeometry(.062, .07, .035, 20), pl); hub.rotation.x = Math.PI / 2; wheel.add(hub); for (const a of [0, Math.PI, -Math.PI / 2]) { const sp = new THREE.Mesh(new THREE.BoxGeometry(.15, .034, .014), pl); sp.position.set(Math.cos(a) * .125, Math.sin(a) * .125, 0); sp.rotation.z = a; wheel.add(sp); } }
  storyRef.tobiaCar = { car, heads, dashGlow, solid, at: 'lane', marker, cabin, wheel };
  zones.road.interactables.push({ id: 'tobia-car', type: 'story', object: marker, point: new THREE.Vector3(2.6, 1.0, 50.3), radius: 2.6, prompt: '[ E ] GET INTO YOUR CAR', run: startDrive });
}
function updateCarEntry() {
  const c = storyRef.tobiaCar; if (!c) return; const e = zones.road.interactables.find(i => i.id === 'tobia-car'); if (!e) return;
  e.point.set(c.car.position.x - 1.0, 1.0, c.car.position.z + .3);
  c.solid.minX = c.car.position.x - .95; c.solid.maxX = c.car.position.x + .95; c.solid.minZ = c.car.position.z - 2.0; c.solid.maxZ = c.car.position.z + 2.0;
}
function startDrive() {
  cancelHold(); const c = storyRef.tobiaCar; if (!c || storyScene) return;
  keys.clear(); activeTarget = null; $('prompt').classList.remove('visible');
  const mode = c.at === 'lane' ? 'lane' : 'porch';
  storyScene = { type: 'drive', t: 0, dur: mode === 'lane' ? 21 : 15, mode, lines: [], i: 0, from: playerAnchor.position.clone(), fromRot: camera.rotation.y, startZ: c.car.position.z, eng: null, flags: {} };
  setCinema(true); c.cabin.show(true); if (c.wheel) { c.wheel.position.set(-.42, 1.0, .06); c.wheel.rotation.x = .5; }
}
function updateDrive(s, dt) {
  const c = storyRef.tobiaCar, car = c.car, F = s.flags;
  if (s.skip && !F.skipped) { F.skipped = true; s.t = Math.max(s.t, s.dur - .6); if (s.mode === 'lane') car.position.z = 9; }
  // Seat position in the car's frame: driver on the left.
  const seatLocal = new THREE.Vector3(-.4, 1.42, .66), seat = seatLocal.clone().applyMatrix4(car.matrixWorld);
  const enter = THREE.MathUtils.smoothstep(s.t, 0, 1.1);
  playerAnchor.position.set(0, 0, 0);
  const from = s.from.clone().setY(1.63);
  const shake = s.eng ? (.0025 + (F.rpm || 800) / 3000 * .004) : 0;
  camera.position.lerpVectors(from, seat, enter);
  camera.position.x += (Math.random() - .5) * shake; camera.position.y += (Math.random() - .5) * shake * 1.4;
  let yaw = THREE.MathUtils.lerp(s.fromRot, 0, enter), pitch = -.045;
  if (s.t >= 1.2 && !F.door) { F.door = true; audio?.knock(); audio?.mechanicalNoise(.18, 900, 2, .2, -.3); }
  if (s.t >= 1.7 && !F.key) { F.key = true; audio?.mechanicalNoise(.06, 4200, 6, .15, -.1); }
  if (s.t >= 2.0 && !F.crank) { F.crank = true; audio?.starter(); }
  if (s.t >= 3.4 && !s.eng && s.mode === 'lane') { s.eng = audio?.engineStart(); F.rpm = 900; c.heads.forEach(h => { h.intensity = 900; h.distance = 90; h.angle = .62; h.penumbra = .85; h.decay = 1.15; h.target.position.z = -28; h.target.position.y = -1.2; h.visible = true; }); headBeams(car).forEach(b => b.visible = true); c.dashGlow.material.color.set(0xd88a2a); glitchPulse = .4; }
  if (s.mode === 'lane') {
    // Drive down the lane to the farmhouse. The fog closes behind you.
    const k = THREE.MathUtils.smoothstep(s.t, 5.2, 15.5);
    if (!F.skipped) car.position.z = THREE.MathUtils.lerp(s.startZ, 9, k);
    const speed = (THREE.MathUtils.smoothstep(s.t, 5.2, 10.3) - THREE.MathUtils.smoothstep(s.t, 10.3, 15.5)) * 2;
    F.rpm = 850 + speed * 2200 + Math.sin(s.t * 3) * 40; s.eng?.setRpm(F.rpm);
    car.rotation.z = Math.sin(s.t * 13) * .003 * (s.eng ? 1 : 0) + Math.sin(s.t * 2.1) * .006 * speed; car.rotation.x = -speed * .01;
    car.userData.wheels?.forEach(w => { w.rotation.x -= speed * dt * 9; });
    if (s.t >= 6 && !F.radio) { F.radio = true; audio?.radio(5.5); storyLine('Radio: …nebbia fitta su tutta la Bassa… strade chiuse tra… (static)'); }
    if (s.t >= 12 && !F.l2) { F.l2 = true; storyLine('Tobia: The road only goes one way in this fog. It goes here.'); }
    if (s.t >= 16 && !F.off) { F.off = true; s.eng?.stop(); s.eng = null; headBeams(car).forEach(b => b.visible = false); c.heads.forEach(h => { h.intensity = 0; h.visible = false; }); c.dashGlow.material.color.set(0x1a1408); }
    yaw += Math.sin(s.t * .5) * .05 * speed;
  } else {
    // Leaving: the car turns over and will not catch. Walter's van is parked on the verge, lights on,
    // nobody in it. It does not block anything. It is just there.
    if (!F.van) { F.van = true; parkedVan(car); }
    if (s.t >= 3.6 && !F.c2) { F.c2 = true; audio?.starter(); }
    if (s.t >= 5.4 && !F.c3) { F.c3 = true; audio?.starter(); storyLine('Tobia: It turns over. It won’t catch.'); }
    if (s.t >= 7.4 && !F.l1) { F.l1 = true; audio?.mechanicalNoise(.3, 600, 1, .08, .2); storyLine('Tobia: Under the bonnet the black cap is loose. The rotor arm is gone. Somebody has had it.'); }
    if (s.t >= 10.2 && !F.l2) { F.l2 = true; storyLine('Tobia: Walter’s van is on the verge, headlights on. Nobody is in it. I stay.'); storyFlags.add('car-dead'); }
    const look = THREE.MathUtils.smoothstep(s.t, 9.4, 10.6) - THREE.MathUtils.smoothstep(s.t, 12.5, 13.8); yaw += look * 2.15; pitch += look * .04;
  }
  // the car has moved since the seat was measured: the eye goes with it, not a frame behind
  if (enter >= 1) { car.updateMatrixWorld(true); camera.position.copy(seatLocal).applyMatrix4(car.matrixWorld); camera.position.x += (Math.random() - .5) * shake; camera.position.y += (Math.random() - .5) * shake * 1.4; }
  camera.rotation.set(pitch, yaw, car.rotation.z * 2);
  c.cabin.update(dt, { on: s.eng || (s.t > 1.9 && s.t < s.dur - 3), dim: s.eng ? 0 : .6, v: Math.abs(car.position.z - (F.z0 ?? car.position.z)) / Math.max(dt, .001), rpm: s.eng ? F.rpm : 0, lean: car.rotation.z * 6, radio: F.radio && s.t < 11.5 ? 'FM 98.5' : '-- . -', clock: '21:04' }); F.z0 = car.position.z;
  updateCarEntry();
  if (s.t >= s.dur) endDrive(s);
}
// Walter's van, parked on the verge by the lane: not an obstacle, only a presence. When Walter or
// Pino comes for Tobia on the road, it is this van that pulls out, so there is only ever one.
function parkedVan(car) {
  if (!storyRef.van) storyRef.van = buildVan(zones.road.group);
  const v = storyRef.van; v.position.set(-7.4, 0, car.position.z + 7.5); v.rotation.y = Math.PI * 1.04;   // on the grass verge, clear of the asphalt v.visible = true;
  v.traverse(o => { if (o.isSpotLight) { o.intensity = 22; o.distance = 18; } });
  v.userData.parked = { pos: v.position.clone(), rot: v.rotation.y };
  return v;
}
function endDrive(s) {
  const c = storyRef.tobiaCar; s.eng?.stop(); c.cabin.show(false);
  if (s.mode === 'lane') { c.at = 'porch'; c.car.position.z = 9; } else { c.car.position.z = s.startZ + 1.6; }
  c.car.rotation.set(0, 0, 0); updateCarEntry(); c.heads.forEach(h => { h.intensity = 0; h.visible = false; });
  storyScene = null; setCinema(false); playerAnchor.position.set(c.car.position.x - 1.9, 0, c.car.position.z + .4); camera.position.set(0, 1.63, 0); camera.rotation.set(-.05, 0, 0); resetLook();
  $('subtitle-wrap').classList.remove('visible');
  if (!storyFlags.has('drove-lane')) { storyFlags.add('drove-lane'); journal.push({ id: 'drove-lane', title: 'The lane', description: 'You tried the car. The engine caught, the radio found only static and the fog, and the lane brought you to the farmhouse door. It is the only place the road goes.', kind: 'witness account', zone: 'road' }); updateJournalCount(); }
}
// v25 — a working van, after the first-generation Fiat Ducato (1981–94): about 4.7 m long, 1.95 m
// wide, a wheelbase near 2.9 m, a low roof around 2.2 m; a short sloping nose, a raked windscreen,
// rectangular headlamps either side of a black grille, black bumpers, a sliding side door on the
// right, twin rear doors, mirrors on arms. Dirty off-white paint, rust under the seams, a faded
// haulier's name. The front of the van faces -z, as before.
function vanPaintTexture() {
  if (vanPaintTexture.t) return vanPaintTexture.t;
  const t = canvasTex(1024, 480, (g, w, h) => {
    g.fillStyle = '#d4cebd'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(${90 + Math.random() * 40},${80 + Math.random() * 30},${60},${Math.random() * .05})`; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 8, 1 + Math.random() * 3); }
    const dirt = g.createLinearGradient(0, h, 0, h * .55); dirt.addColorStop(0, 'rgba(70,58,40,.75)'); dirt.addColorStop(.45, 'rgba(90,76,52,.3)'); dirt.addColorStop(1, 'rgba(90,76,52,0)'); g.fillStyle = dirt; g.fillRect(0, 0, w, h);
    // rust bleeding down from the seams and the wheel arches
    const rust = (x, y0, len) => { const gr = g.createLinearGradient(0, y0, 0, y0 + len); gr.addColorStop(0, 'rgba(120,58,22,.75)'); gr.addColorStop(1, 'rgba(120,58,22,0)'); g.fillStyle = gr; for (let i = 0; i < 4; i++) g.fillRect(x + (Math.random() - .5) * 10, y0, 1.5 + Math.random() * 2.5, len * (.4 + Math.random() * .6)); };
    [0.19, 0.3, 0.55, 0.63, 0.8].forEach(u => rust(u * w, h * .42, h * .3)); [0.19, 0.8].forEach(u => { g.fillStyle = 'rgba(110,52,20,.5)'; g.beginPath(); g.ellipse(u * w, h * .86, 60, 22, 0, Math.PI, 0); g.fill(); });
    // a haulier's name, painted out and still legible
    g.save(); g.globalAlpha = .28; g.fillStyle = '#3a4a5a'; g.font = 'bold 44px Arial Narrow, Arial, sans-serif'; g.fillText('AUTOTRASPORTI', w * .1, h * .44); g.font = '30px Arial Narrow, Arial, sans-serif'; g.fillText('BASSA PADANA · CREMONA', w * .1, h * .52); g.restore();
    g.fillStyle = 'rgba(210,205,190,.55)'; g.fillRect(w * .08, h * .37, w * .42, h * .2);   // the white paint over the name
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; vanPaintTexture.t = t; return t;
}
function buildVan(g) {
  const v = new THREE.Group(); v.userData.isVan = true; g.add(v);
  const L = 4.7, W = 1.95, paint = new THREE.MeshStandardMaterial({ color: 0xffffff, map: vanPaintTexture(), roughness: .62, metalness: .08 });
  const black = mat(0x141414, .7), rubber = mat(0x0e0e0e, .95), chrome = mat(0xb8b6ae, .25, { metalness: .85 }), glassM = new THREE.MeshStandardMaterial({ color: 0x0d1416, roughness: .06, metalness: .4 });
  // side profile (f = metres from the back, y = height), extruded across the width
  const P = [[0, .46], [0, 2.08], [.1, 2.18], [3.15, 2.2], [3.42, 2.13], [3.56, 2.0], [4.13, 1.3], [4.58, 1.14], [4.68, 1.05], [4.7, .5], [4.62, .44], [.06, .44]];
  const sh = new THREE.Shape(); sh.moveTo(P[0][0], P[0][1]); P.slice(1).forEach(([x, y]) => sh.lineTo(x, y)); sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: W, bevelEnabled: true, bevelThickness: .035, bevelSize: .035, bevelSegments: 3, curveSegments: 4 });
  geo.rotateY(Math.PI / 2); geo.translate(-W / 2, 0, L / 2);   // f → -z (front), width across x
  // UVs: map the painted texture across the side panels (shape coords are metres)
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / L, uv.getY(i) / 2.2);
  const body = new THREE.Mesh(geo, paint); v.add(body);
  const Z = (f) => L / 2 - f;   // f along the van → local z
  const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); v.add(b); return b; };
  // windscreen, in the raked plane, and the cab side windows
  { const a = new THREE.Vector3(0, 1.97, Z(3.58)), c = new THREE.Vector3(0, 1.34, Z(4.1)), len = a.distanceTo(c);
    const ws = new THREE.Mesh(new THREE.PlaneGeometry(W - .2, len), glassM); ws.position.copy(a).add(c).multiplyScalar(.5); const up = a.clone().sub(c).normalize(), nrm = new THREE.Vector3(0, up.z, -up.y).normalize(); ws.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), up, nrm)); ws.position.addScaledVector(nrm, .062); v.add(ws);
    const wiper = box(.012, .012, .55, black, -.25, 1.38, Z(4.05)); wiper.rotation.y = .9; const wiper2 = box(.012, .012, .55, black, .3, 1.38, Z(4.05)); wiper2.rotation.y = .9; }
  for (const sd of [-1, 1]) {
    const sx = sd * (W / 2 + .041);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(.62, .5), glassM); win.position.set(sx, 1.72, Z(3.28)); win.rotation.y = sd * Math.PI / 2; v.add(win);
    const qw = new THREE.Shape(); qw.moveTo(0, 0); qw.lineTo(.3, 0); qw.lineTo(.0, .42); qw.closePath(); const q = new THREE.Mesh(new THREE.ShapeGeometry(qw), glassM); q.position.set(sx, 1.5, Z(3.63)); q.rotation.y = sd * Math.PI / 2; if (sd < 0) q.scale.x = -1; v.add(q);
    // door shut lines, handles, the sliding door and its rail on the right
    box(.006, 1.5, .012, black, sx, 1.22, Z(2.98)); box(.006, .02, .55, black, sx, .5, Z(3.25));
    box(.02, .03, .13, chrome, sx + sd * .01, 1.25, Z(3.05));
    if (sd > 0) { box(.006, 1.55, .012, black, sx, 1.22, Z(1.32)); box(.006, 1.55, .012, black, sx, 1.22, Z(2.55)); box(.03, .035, 1.6, black, sx + .015, 1.38, Z(.7)); box(.02, .03, .12, chrome, sx + .01, 1.25, Z(2.45)); }
    // rubbing strip along the side
    box(.012, .05, 4.1, black, sx + sd * .004, .78, Z(2.3));
    // mirrors on arms
    const arm = box(.03, .03, .22, black, sd * (W / 2 + .1), 1.62, Z(3.55)); arm.rotation.y = sd * .5;
    box(.04, .22, .14, black, sd * (W / 2 + .2), 1.62, Z(3.5));
    // wheel arches: a dark recess, the tyre, the steel wheel and its hubcap
    for (const f of [.92, 3.78]) {
      const arch = new THREE.Mesh(new THREE.CylinderGeometry(.41, .41, .02, 24), black); arch.rotation.z = Math.PI / 2; arch.position.set(sd * (W / 2 + .036), .36, Z(f)); v.add(arch);
      const tyre = new THREE.Mesh(new THREE.CylinderGeometry(.33, .33, .21, 22), rubber); tyre.rotation.z = Math.PI / 2; tyre.position.set(sd * (W / 2 - .06), .33, Z(f)); v.add(tyre);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .012, 18), mat(0x8a8a86, .5, { metalness: .6 })); rim.rotation.z = Math.PI / 2; rim.position.set(sd * (W / 2 + .05), .33, Z(f)); v.add(rim);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .02, 12), chrome); hub.rotation.z = Math.PI / 2; hub.position.set(sd * (W / 2 + .058), .33, Z(f)); v.add(hub);
    }
  }
  // front: black grille between rectangular lamps, indicators, bumper, plate
  box(1.0, .2, .04, black, 0, .86, Z(4.7) - .03);
  for (let i = 0; i < 4; i++) box(.96, .012, .02, chrome, 0, .79 + i * .045, Z(4.7) - .055);
  box(W + .06, .16, .14, rubber, 0, .52, Z(4.7) - .04);
  box(.52, .11, .01, mat(0xe8e4d6, .4), 0, .52, Z(4.7) - .115);
  for (const sd of [-1, 1]) {
    box(.34, .17, .03, mat(0x1c1c1c, .5), sd * .72, .87, Z(4.7) - .03);
    const lamp = box(.3, .13, .01, glow(0xfff1d2, 1.6), sd * .72, .87, Z(4.7) - .05);
    box(.08, .13, .02, mat(0xd8862a, .35, { emissive: 0x3a1a00 }), sd * .93, .87, Z(4.7) - .04);
    const l = new THREE.SpotLight(0xfff0cc, 70, 30, .45, .5, 1.2); l.position.set(sd * .72, .87, Z(4.7) - .1); l.target.position.set(sd * .6, 0, Z(4.7) - 14); v.add(l, l.target);
  }
  // back: twin doors, handles, tail lamps, bumper
  box(.012, 1.55, .006, black, 0, 1.25, Z(0) + .04); box(.05, .1, .03, chrome, .08, 1.15, Z(0) + .05);
  for (const sd of [-1, 1]) { box(.1, .32, .03, mat(0x7a120c, .3, { emissive: 0x1a0200 }), sd * (W / 2 - .07), 1.0, Z(0) + .04); box(.012, 1.4, .006, black, sd * (W / 2 - .02), 1.25, Z(0) + .04); }
  box(W + .04, .14, .12, rubber, 0, .52, Z(0) + .06);
  // roof gutters
  for (const sd of [-1, 1]) box(.03, .03, 3.4, black, sd * (W / 2 + .02), 2.12, Z(1.7));
  v.rotation.y = Math.PI * .45; v.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return v;
}

// =============================================================================
// v6 — the wall: Corrado and Don Remo planning Dario's Mass, heard clearly but muffled.
// =============================================================================
function cancelHold() { if (storyScene?.type === 'hold') { storyScene = null; clearTimeout(storyLine.timer); if (!dialogueOpen) $('subtitle-wrap').classList.remove('visible'); } }
function startDarioEavesdrop() {
  cancelHold(); if (storyFlags.has('heard-dario-plan') || storyScene || gameEnded) return;
  if (!storyFlags.has('talked-ines') || !storyFlags.has('talked-ottavio')) { showToast('SPEAK WITH INES AND OTTAVIO FIRST.'); return; }
  keys.clear(); activeTarget = null; $('prompt').classList.remove('visible');
  storyScene = { type: 'dario-eavesdrop', t: 0, dur: 31, i: 0, lines: [], li: 0, save: { pos: playerAnchor.position.clone(), rx: camera.rotation.x, ry: camera.rotation.y }, script: [
    [.8, 'Tobia: Voices behind the plaster. Two men. I press my ear to the wall.', 0],
    [4.5, 'Don Remo (through the wall): He asked for the rood beam. Upside down, like Peter. He says he is not worthy to die the right way up.', 1],
    [10.5, 'Il Primo (through the wall): Then let him have it. He believes too much, Remo. Nothing is true; everything is permitted.', 2],
    [16, 'Don Remo (through the wall): A full Mass, then. Every word. He will want to sing.', 1],
    [20, 'Il Primo (through the wall): Until the final hymn. Dario — come in. Tomorrow, after vespers.', 2],
    [24.2, 'Dario (through the wall): Tell me where to stand.', 3],
    [27.4, 'Tobia: I hear all of it. I say nothing. This is the moment I belong.', 0]] };
  setCinema(true);
}
function updateDarioEavesdrop(s, dt) {
  const lean = THREE.MathUtils.smoothstep(s.t, 0, 1.4) * (1 - THREE.MathUtils.smoothstep(s.t, s.dur - 1.2, s.dur));
  playerAnchor.position.lerpVectors(s.save.pos, new THREE.Vector3(-9.1, 0, -5.1), lean);
  camera.position.set(0, 1.63 - lean * .12, 0);
  camera.rotation.set(THREE.MathUtils.lerp(s.save.rx, -.08, lean), THREE.MathUtils.lerp(s.save.ry, Math.PI * .5 + .35, lean), lean * .2);
  while (s.li < s.script.length && s.t >= s.script[s.li][0]) {
    const [t0, text, who] = s.script[s.li]; stationLine(text);
    const next = s.script[s.li + 1]?.[0] ?? s.dur, d = Math.min(4.4, next - t0 - .5);
    if (who) audio?.muffledVoice(d, -.4, who === 3 ? 700 : 520, who === 2 ? .82 : who === 3 ? 1.12 : 1);
    s.li++;
  }
  if (s.t >= 25 && !s.flash) { s.flash = true; flashFragment('collapse', 125); }
  if (s.t >= s.dur) endDarioEavesdrop();
}
function endDarioEavesdrop() {
  const s = storyScene;
  storyFlags.add('heard-dario-plan'); storyFlags.add('complicit');
  journal.push({ id: 'dario-plan', title: 'The Words Through the Wall', description: 'Through the plaster you heard Don Remo and il Primo plan Dario’s Mass: the rood beam, upside down, a full liturgy, “until the final hymn”, tomorrow after vespers. Dario asked where to stand. You could have opened the door. You did not.', kind: 'witness account', zone: 'home' });
  updateJournalCount(); storyScene = null; setCinema(false); $('subtitle-wrap').classList.remove('visible'); $('speaker').classList.remove('through-wall'); $('subtitle').classList.remove('muffled');
  if (s?.save) { playerAnchor.position.copy(s.save.pos); camera.rotation.set(s.save.rx, s.save.ry, 0); }
  camera.position.set(0, 1.63, 0); resetLook();
  showToast('DARIO’S MASS: TOMORROW, AFTER VESPERS — IN THE CHURCH.'); updateMissions();
  attendantHeard(new THREE.Vector3(-9.1, 0, -5.1), 2);
}

// =============================================================================
// v6 — the cemetery instruction, made legible: lumini lead you there, the roof glints.
// What it costs you depends on the difficulty.
// =============================================================================
function triggerCemeteryAmbushV6() {
  if (gameEnded || storyFlags.has('cemetery-shot')) return;
  storyFlags.add('cemetery-shot'); keys.clear(); activeTarget = null;
  audio?.mechanicalNoise(.16, 1850, 8, .34, -.18); audio?.mechanicalTone(145, 42, .24, 'square', .16, -.18);
  const flash = $('event-flash'); flash.classList.add('active'); setTimeout(() => flash.classList.remove('active'), 130);
  glitchPulse = Math.max(glitchPulse, 2); camera.rotation.z += .11;
  if (storyRef.lumini) storyRef.lumini.visible = false;
  if (true) {
    storyLine('Tobia: A crack from the factory roof. A gravestone beside me loses a corner. Nobody fires again.');
    showToast('THE SHOT MISSED. THE MISSING NAME WAS NEVER HERE — HE SENT YOU TO BE SEEN.'); fear = Math.min(1, fear + .3); updateMissions(); return;
  }
  if (SETTINGS.difficulty === 1) {
    audio?.killSting(); fear = 1; $('intro-dark').style.transition = 'opacity .25s linear'; $('intro-dark').style.opacity = '1';
    storyScene = { type: 'hold', t: 0, dur: 3.2, i: 0, lines: [], skippable: false };
    setTimeout(() => { enterZone('road', [0, 0, -2]); camera.rotation.set(0, 0, 0); resetLook(); $('intro-dark').style.transition = 'opacity 2.4s linear'; $('intro-dark').style.opacity = '0'; storyScene = null;
      storyLine('Ines: Hold still. It only grazed you. Did you think he would send you somewhere to find a name?'); showToast('THE BULLET GRAZED YOU. INES FOUND YOU AT THE GATE.'); updateMissions(); }, 2400);
    return;
  }
  dialogueOpen = true; controls.unlock();
  $('speaker').textContent = 'THE FACTORY ROOF'; $('subtitle').textContent = 'A rifle cracks from the factory roof. You feel the impact before the echo reaches the cemetery.'; $('subtitle-wrap').classList.add('visible'); audio?.killSting();
  setTimeout(() => { dialogueOpen = false; $('subtitle-wrap').classList.remove('visible'); triggerDeath('SHOT IN THE CEMETERY', 'You followed il Primo’s instruction to the cemetery beside the factory. The glint on the roof was a rifle scope. The missing name was never there.'); }, 820);
}

// =============================================================================
// v6 — pursuers that move (difficulty 1+). He walks when you are not looking.
// =============================================================================
function enemyContact(kind, onReset) {
  if (lethalContact()) { triggerDeath(kind === 'forest' ? 'THE FOREST KEPT YOU' : 'THE ATTENDANT HAS YOU', 'He was already beside you. The recording continues for eleven seconds after the body has stopped.'); return true; }
  jumpscare(); fear = Math.min(1, fear + .3); glitchPulse = 1.4; showToast('HE TOUCHED YOUR SLEEVE AND WAS GONE. NEXT TIME HE WILL NOT LET GO.'); onReset?.(); return false;
}
function moveStalkerOld(dt) {
  if (noEnemies() || !stalker?.visible || stalkerZone !== currentZone || !playerInputEnabled()) return;
  const p = playerAnchor.position, dx = p.x - stalker.position.x, dz = p.z - stalker.position.z, d = Math.hypot(dx, dz) || .001;
  camera.getWorldDirection(camDir2); const len = Math.hypot(camDir2.x, camDir2.z) || 1;
  const seen = (-(camDir2.x * dx + camDir2.z * dz) / (len * d)) > .62;
  stalker.rotation.y = Math.atan2(dx, dz);
  if (!seen && d > 1.0) {
    const step = enemySpeed() * (1 + fear * .35) * dt, nx = stalker.position.x + dx / d * step, nz = stalker.position.z + dz / d * step;
    const hit = (x, z) => zone.solids.some(o => x + .3 > o.minX && x - .3 < o.maxX && z + .3 > o.minZ && z - .3 < o.maxZ);
    if (!hit(nx, stalker.position.z)) stalker.position.x = nx; if (!hit(stalker.position.x, nz)) stalker.position.z = nz;
  }
  storyRef.stalkerCooldown = Math.max(0, (storyRef.stalkerCooldown || 0) - dt);
  if (d < 1.15 && storyRef.stalkerCooldown <= 0) { storyRef.stalkerCooldown = 6; enemyContact('room', () => placeStalker(currentZone)); }
}
function moveChaser(dt) {
  if (noEnemies() || currentZone !== 'forest' || !chaseState || !storyRef.chaser?.visible) return;
  const ch = storyRef.chaser, p = playerAnchor.position, dx = p.x - ch.position.x, dz = p.z - ch.position.z, d = Math.hypot(dx, dz) || .001;
  chaseState.rampT = (chaseState.rampT || 0) + dt; const step = enemySpeed() * 1.7 * THREE.MathUtils.lerp(.3, 1.35, THREE.MathUtils.smoothstep(chaseState.rampT, 0, 30)) * dt; ch.position.x += dx / d * step; ch.position.z += dz / d * step; ch.rotation.y = Math.atan2(dx, dz);
}

// =============================================================================
// v6 — the ending. The choice is made once; a last Pastorale (the farmhouse in fog,
// headlights on the road, a door opening) plays once; then the result card stays.
// =============================================================================
let finaleStarted = false;
function finaleThenV6(choice) {
  if (finaleStarted) return; finaleStarted = true;
  document.querySelectorAll('.ending-choice').forEach(b => { b.disabled = true; });
  $('ending-screen').classList.remove('active');
  if (storyScene) storyScene = null;
  viewZone('road'); zones.forest.group.visible = false;
  const stranger = buildCar(0x6e6a60); stranger.position.set(-1.6, 0, 62); stranger.rotation.y = 0; zones.road.group.add(stranger);
  const beams = []; for (const sx of [-1, 1]) { const l = new THREE.SpotLight(0xfff2d0, 0, 46, .4, .5, 1.1); l.position.set(sx * .62, .72, -1.95); l.target.position.set(sx * .6, -.3, -18); stranger.add(l, l.target); beams.push(l); }
  const door = zones.road.interactables.find(i => i.destination === 'home');
  storyScene = { type: 'finale', t: 0, dur: 30, i: 0, choice, stranger, beams, door, skippable: true, lines: society?.S.ending?.finale || [
    [1.2, 'Voice: The last Pastorale. The farmhouse in fog. The fog does not lift.'],
    [8.5, 'Ines: Someone is coming up the lane. Set another place.'],
    [14.5, 'Tobia: Headlights. A stranger who listens too well.'],
    [20.5, 'Tobia: I open the door.']] };
  setCinema(true);
}
function updateFinaleV6(s, dt) {
  const k = THREE.MathUtils.smoothstep(s.t, 0, s.dur);
  playerAnchor.position.set(0, 0, 0); camera.position.set(.6, 1.7, 15 - k * 3.5); camera.lookAt(0, 2.4, -10);
  if (scene.fog) scene.fog.density = .03 - k * .008;
  const drive = THREE.MathUtils.smoothstep(s.t, 9, 21); s.stranger.position.z = 62 - drive * 46; s.beams.forEach(b => b.intensity = s.t > 9 ? 80 : 0);
  if (s.door?.doorPivot) s.door.doorPivot.rotation.y = -1.1 * THREE.MathUtils.smoothstep(s.t, 20.5, 23);
  if (s.t >= 20.5 && !s.light) { s.light = true; const spill = new THREE.PointLight(0xffc27a, 30, 14, 1.6); spill.position.set(0, 1.4, -7.6); zones.road.group.add(spill); s.spill = spill; }
  if (s.t >= s.dur) { storyScene = null; s.stranger.visible = false; startApocalypse(s.choice); }
}

// =============================================================================
// v6 — per-frame upkeep for the new systems.
// =============================================================================
function updateShadowRig() {
  const z = zone; if (!z?.moon?.castShadow) return;
  const p = currentPosition(), snap = 60 / 2048, o = z.moon.userData.offset;
  const x = Math.round(p.x / snap) * snap, zz = Math.round(p.z / snap) * snap;
  z.moon.position.set(x + o.x, o.y, zz + o.z); z.moon.target.position.set(x, 0, zz); z.moon.target.updateMatrixWorld();
}
function v6Tick(dt, t) {
  updateLamps(t); updateSmoke(dt, t); updateChoirEgg(dt); updateShadowRig();
  if (gameStarted && !gameEnded) { tickStationQueue(dt); tragedyTick(dt); }
  // Dario's Mass begins the next time you enter the church after hearing it planned.
  // v60: Dario's Mass and the bell are no longer cut-away scenes.
  // The refrigerator hum (a flat B) is audible across the kitchen.
  if (audio?.ctx && audio.ready) {
    if (!storyRef.fridgeHum) {
      const o = audio.ctx.createOscillator(), o2 = audio.ctx.createOscillator(), g = audio.ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = 116.5; o2.type = 'sine'; o2.frequency.value = 233; const lp = audio.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380; g.gain.value = 0;
      o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(audio.master); o.start(); o2.start(); storyRef.fridgeHum = g;
    }
    let v = 0; if (currentZone === 'home' && storyRef.fridge) { const p = currentPosition(); const d = Math.hypot(p.x + 6, p.z + 8.3); v = .05 / (1 + d * .45); }
    easeParam(storyRef.fridgeHum.gain, v, audio.ctx, .3);
  }
  // Lumini and the scope glint appear only while the cemetery instruction stands.
  const bait = storyFlags.has('cemetery-bait') && !storyFlags.has('cemetery-shot');
  if (storyRef.lumini) storyRef.lumini.visible = bait;
  if (storyRef.scopeGlint) storyRef.scopeGlint.material.opacity = bait && currentZone === 'road' && !noEnemies() ? Math.max(0, Math.sin(t * .0021)) ** 12 * .95 : 0;
  if (storyRef.ruinDust && currentZone === 'ruin') { const a = storyRef.ruinDust.geometry.attributes.position; for (let i = 0; i < a.count; i++) { a.array[i * 3 + 1] -= dt * .03; a.array[i * 3] += Math.sin(t * .0004 + i) * dt * .03; if (a.array[i * 3 + 1] < 0) a.array[i * 3 + 1] = 3.4; } a.needsUpdate = true; }
  // Muffled voices leak through the kitchen wall once you are allowed to listen.
  if (currentZone === 'home' && storyFlags.has('talked-ines') && storyFlags.has('talked-ottavio') && !storyFlags.has('heard-dario-plan') && !storyScene && audio?.ready) {
    storyRef.wallHint = (storyRef.wallHint || 0) - dt; const p = currentPosition();
    if (storyRef.wallHint <= 0 && Math.hypot(p.x + 9.5, p.z + 5.1) < 7) { storyRef.wallHint = 5 + Math.random() * 4; audio.muffledVoice(1.6, -.6, 420, .85); }
  }
  moveStalker(dt); moveChaser(dt);
}
// =============================================================================
// v7 — THE PEOPLE. Bodies, wardrobes, habits, second conversations, lived
// moments, the hidden ledger of ACCORDO / RIFIUTO and the house's handwriting.
// Data lives in js/people.js; these functions dress and animate it.
// =============================================================================
function personaKey(npc) { return (npc?.name || '').toLowerCase(); }
function personaOf(npc) { return personFor(npc?.name); }
function v7mat(color, rough = .95, opts = {}) { return new THREE.MeshStandardMaterial({ color, roughness: rough, ...opts }); }
function inkCurveTube(points, radius, material) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  return new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(12, points.length * 6), radius, 5, false), material);
}
function dressPersona(npc, parts) {
  const P = personaOf(npc); if (!P) return;
  const L = P.look, { root, cloth, trim, hair, skin, boot, hx, sleeves, garnish } = parts;
  npc.persona = P;
  // Colours: every person is their own palette, all inside the house's sepia range.
  cloth.color.setHex(L.coat); trim.color.setHex(L.legs ?? L.coat); boot.color.setHex(L.shoes ?? 0x1c1a17);
  skin.color.setHex(L.skin); hair.color.setHex(L.hairColor);
  if (L.garment === 'leather') { cloth.roughness = .48; cloth.metalness = .08; }
  garnish.forEach(m => { m.visible = false; });
  // Head pivot: gaze and tics turn the whole face, not just the skull.
  root.updateWorldMatrix(true, true);
  const pivot = new THREE.Group(); pivot.position.set(hx, 1.72, 0); root.add(pivot); pivot.updateWorldMatrix(true, false);
  const headParts = root.children.filter(c => c !== pivot && c.isMesh && c.position.y >= 1.66);
  headParts.forEach(m => pivot.attach(m));
  npc.lids?.forEach(l => { l.userData.baseY = l.position.y; });
  npc.headPivot = pivot;
  const hairMeshes = pivot.children.filter(m => m.material === hair);
  const hy = .19, hz = .012; // head centre in pivot space
  const add = (geo, material, x, y, z, sx = 1, sy = 1, sz = 1, parent = pivot) => { const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.scale.set(sx, sy, sz); parent.add(m); return m; };
  const hideHair = (keepCap = false) => hairMeshes.forEach(m => { const isBrowOrLid = m.geometry.type === 'CapsuleGeometry' && m.position.y > .2 && m.position.y < .27 && Math.abs(m.position.z - .174) < .02; const isLid = m.geometry.type === 'SphereGeometry' && Math.abs(m.position.z - .178) < .01; if (isBrowOrLid || isLid) return; if (keepCap && m.position.y > .28 && m.scale.y < .6) return; m.visible = false; });
  const hairMat = hair;
  // ---- Hair ----
  switch (L.hair) {
    case 'knot': hideHair(true); add(new THREE.SphereGeometry(.075, 10, 8), hairMat, 0, hy - .06, -.19); if (L.grey) add(new THREE.SphereGeometry(.12, 10, 7), v7mat(0xa49d92), .08, hy + .1, -.04, 1, .4, .9); break;
    case 'bald': hideHair(); add(new THREE.TorusGeometry(.16, .035, 6, 18, Math.PI * 1.15), v7mat(L.hairColor), 0, hy + .02, -.03, 1, .75, 1).rotation.set(Math.PI / 2, 0, -Math.PI * .07 + Math.PI); break;
    case 'scarf': { hideHair(); const sc = v7mat(0x4b3d33, 1); add(new THREE.SphereGeometry(.222, 16, 12, 0, Math.PI * 2, 0, Math.PI * .55), sc, 0, hy + .02, -.005, .9, 1.02, .98); const knot = add(new THREE.ConeGeometry(.07, .16, 6), sc, 0, hy - .2, -.15); knot.rotation.x = .4; break; }
    case 'curls-short': hideHair(true); for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2; add(new THREE.SphereGeometry(.055, 7, 6), hairMat, Math.cos(a) * .12, hy + .13 + Math.sin(i * 1.7) * .02, Math.sin(a) * .1 - .02); } break;
    case 'receding': hairMeshes.forEach(m => { if (m.position.y > .28) { m.position.z -= .05; m.scale.y *= .8; } }); if (L.grey) hairMeshes.forEach(m => { if (m.position.y > .28) m.material = v7mat(0x8a857c); }); break;
    case 'crop-bleached': hideHair(true); hairMeshes.forEach(m => { if (m.visible && m.position.y > .28) m.material = v7mat(L.roots ?? 0x2a2420); }); add(new THREE.SphereGeometry(.2, 14, 9, 0, Math.PI * 2, 0, Math.PI * .4), v7mat(L.hairColor, .9), .01, hy + .06, -.01, .96, .9, 1.02); add(new THREE.BoxGeometry(.2, .05, .06), v7mat(L.hairColor, .9), .04, hy + .1, .15).rotation.z = -.25; break;
    case 'long': case 'long-curls': {
      hideHair(true);
      const back = add(new THREE.CapsuleGeometry(.15, .5, 5, 10), hairMat, 0, hy - .3, -.09, 1.15, 1, .6);
      for (const sd of [-1, 1]) { const lock = add(new THREE.CapsuleGeometry(.05, .44, 4, 8), hairMat, sd * .16, hy - .24, .02); lock.rotation.z = sd * .08; }
      if (L.hair === 'long-curls') for (let i = 0; i < 16; i++) add(new THREE.SphereGeometry(.05, 6, 5), hairMat, (Math.random() - .5) * .34, hy - .1 - Math.random() * .5, -.08 - Math.random() * .1);
      if (L.grey) add(new THREE.CapsuleGeometry(.04, .38, 3, 6), v7mat(0xb3ab9c), -.1, hy - .2, -.1);
      break;
    }
    case 'fringe-eye': hideHair(true); add(new THREE.CapsuleGeometry(.05, .2, 4, 8), hairMat, .06, hy + .02, .17, 1.2, 1, .6).rotation.z = 1.05; break;
    case 'shaved': hairMeshes.forEach(m => { if (m.position.y > .28) { m.scale.y *= .62; m.position.y -= .02; } }); hairMeshes.forEach(m => { if (m.geometry.type === 'CapsuleGeometry' && m.position.y < .25 && m.position.y > .15 && Math.abs(m.position.x) > .15) m.visible = false; }); break;
    case 'scribble': {
      // Ink-scribble hair: the figure is half drawn, as if someone kept going over him with a pen.
      hideHair(true); const ink = v7mat(0x070706, .7);
      for (let k = 0; k < 9; k++) { const pts = []; let x = (Math.random() - .5) * .16, y = hy + .16, z = (Math.random() - .5) * .14; for (let i = 0; i < 9; i++) { x += (Math.random() - .5) * .07; y += Math.random() * .03 - .005; z += (Math.random() - .5) * .07; pts.push([x, y, z]); } pivot.add(inkCurveTube(pts, .0065, ink)); }
      break;
    }
  }
  // ---- Faces: beards, moustaches, glasses ----
  const extras = new Set(L.extras || []);
  if (extras.has('beard-full')) { add(new THREE.SphereGeometry(.15, 12, 9), hairMat, 0, hy - .16, .07, .9, .78, .82); add(new THREE.CapsuleGeometry(.04, .07, 3, 6), hairMat, 0, hy - .1, .18).rotation.z = Math.PI / 2; }
  if (extras.has('moustache')) add(new THREE.CapsuleGeometry(.018, .08, 3, 6), v7mat(0x9a948a), 0, hy - .095, .2).rotation.z = Math.PI / 2;
  if (extras.has('glasses-round')) { const g = v7mat(0x2b2620, .4, { metalness: .5 }); for (const sd of [-1, 1]) add(new THREE.TorusGeometry(.05, .006, 5, 16), g, sd * .073, hy + .025, .2); add(new THREE.BoxGeometry(.05, .008, .008), g, 0, hy + .03, .2); }
  if (extras.has('sunglasses-up')) { const g = v7mat(0x0a0a0a, .2, { metalness: .4 }); for (const sd of [-1, 1]) add(new THREE.BoxGeometry(.09, .045, .015), g, sd * .06, hy + .17, .12).rotation.x = -.6; }
  if (extras.has('earring')) add(new THREE.TorusGeometry(.014, .003, 5, 10), v7mat(0xc9c9c4, .25, { metalness: .9 }), .19, hy - .05, .01);
  if (extras.has('cigarette')) add(new THREE.CylinderGeometry(.006, .006, .08, 6), v7mat(0xe8e2d4, .8), .2, hy + .03, -.01).rotation.x = Math.PI / 2;
  // ---- Body: build, height, stoop ----
  const heft = L.heft || 1, height = L.height || 1;
  root.scale.set(heft * (root.scale.x || 1), height * (root.scale.y || 1), (.6 + heft * .4) * (root.scale.z || 1));
  npc.stoop = L.stoop || 0; npc.gait = P.gait || 1;
  // ---- Garments (v8: no flat panels — every garment wraps the body) ----
  const coatMat = cloth, under = v7mat(L.under ?? L.coat, .98);
  const fabricKind = { cardigan: 'knit', turtleneck: 'knit', dress: 'wool', blazer: 'wool', 'shirt-oversized': 'cotton', leather: 'leather', track: 'nylon', workjacket: 'canvas', tee: 'cotton', 'tee-long': 'cotton', longcoat: 'loden', cassock: 'wool' }[L.garment] || 'cotton';
  cloth.map = fabricTexture(fabricKind, L.coat); cloth.bumpMap = cloth.map; cloth.bumpScale = .012; cloth.color.setHex(0xffffff); cloth.needsUpdate = true;
  trim.map = fabricTexture(L.denim ? 'denim' : 'wool', L.legs ?? L.coat); trim.color.setHex(0xffffff); trim.needsUpdate = true;
  const torso = root.children.find(c => c.isMesh && c.geometry.type === 'CapsuleGeometry' && Math.abs((c.geometry.parameters?.radius || 0) - .285) < .001);
  if (L.print && torso) { const pm = cloth.clone(); pm.map = printTexture(L.print, L.coat); pm.bumpMap = cloth.map; torso.material = pm; }
  // A curved band that follows the torso: collars, plackets, strips, aprons are all made from this.
  const wrap = (r0, r1, h, y, theta0, theta, material, parent = root, scaleZ = .78) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 22, 1, true, theta0, theta), material); m.position.y = y; m.scale.z = scaleZ; parent.add(m); return m; };
  const shade = (hex, k) => new THREE.Color(hex).multiplyScalar(k).getHex();
  switch (L.garment) {
    case 'cardigan': for (const sd of [-1, 1]) wrap(.292, .296, .64, 1.16, sd > 0 ? .05 : -.17, .12, v7mat(shade(L.coat, .62), 1)); wrap(.1, .12, .1, 1.6, 0, Math.PI * 2, under, root, .9); break;
    case 'turtleneck': add(new THREE.CylinderGeometry(.095, .1, .16, 12), coatMat, 0, 1.63, 0, 1, 1, 1, root); break;
    case 'dress': add(new THREE.CylinderGeometry(.24, .33, .62, 14, 1, true), coatMat, 0, .4, 0, 1, 1, .82, root); break;
    case 'blazer': for (const sd of [-1, 1]) { const lap = wrap(.293, .3, .42, 1.34, sd > 0 ? .08 : -.26, .18, v7mat(shade(L.coat, .55), .8)); lap.rotation.z = sd * .05; } wrap(.075, .082, .1, 1.6, -.9, 1.8, under, root, 1); break;
    case 'shirt-oversized': root.children.forEach(c => { if (c.isMesh && c.material === cloth && c.position.y > .9 && c.position.y < 1.5) c.scale.x *= 1.12; }); sleeves.forEach(sl => { sl.scale.y = .62; sl.position.y = -.1; }); break;
    case 'leather': wrap(.293, .297, .62, 1.18, -.03, .06, v7mat(0x7d7d78, .3, { metalness: .8 })); for (const sd of [-1, 1]) wrap(.295, .31, .3, 1.42, sd > 0 ? .1 : -.4, .3, v7mat(0x050505, .45)); break;
    case 'track': wrap(.293, .296, .62, 1.17, -.012, .024, v7mat(0xc8c8c8, .3, { metalness: .7 })); wrap(.1, .11, .12, 1.6, 0, Math.PI * 2, coatMat, root, .9); break;
    case 'workjacket': wrap(.1, .115, .12, 1.6, 0, Math.PI * 2, coatMat, root, .9); for (const sd of [-1, 1]) wrap(.29, .3, .14, .86, sd > 0 ? .5 : -.85, .35, v7mat(shade(L.coat, .78), 1)); break;
    case 'tee': sleeves.forEach(sl => { sl.material = skin; }); wrap(.085, .092, .05, 1.57, 0, Math.PI * 2, coatMat, root, .95); break;
    case 'tee-long': wrap(.085, .092, .05, 1.57, 0, Math.PI * 2, coatMat, root, .95); sleeves.forEach(sl => { const sp = new THREE.Mesh(new THREE.CylinderGeometry(.064, .064, .22, 8, 1, true, -.25, .5), new THREE.MeshStandardMaterial({ map: sleevePrintTexture(), transparent: true, roughness: 1 })); sp.position.y = -.02; sl.add(sp); }); break;
    case 'longcoat': add(new THREE.CylinderGeometry(.24, .3, .66, 14, 1, true), coatMat, 0, .42, 0, 1, 1, .8, root); wrap(.11, .13, .14, 1.6, 0, Math.PI * 2, coatMat, root, .9); break;
    case 'cassock': add(new THREE.CylinderGeometry(.24, .29, .74, 14, 1, true), coatMat, 0, .36, 0, 1, 1, .82, root); for (let i = 0; i < 9; i++) add(new THREE.SphereGeometry(.011, 5, 4), v7mat(0x050505, .5), 0, 1.5 - i * .14, .222, 1, 1, 1, root); break;
  }
  if (extras.has('collar')) wrap(.083, .086, .035, 1.62, -.25, .5, v7mat(0xf2efe6, .6), root, 1.05);
  if (extras.has('apron-white')) wrap(.3, .36, .8, 1.0, -1.15, 2.3, v7mat(0xd8d3c6, .95, { side: THREE.DoubleSide }));
  if (extras.has('apron-half')) { const ap = wrap(.27, .37, .62, .66, -1.2, 2.4, new THREE.MeshStandardMaterial({ map: fabricTexture('apron', 0xd6d0c2), roughness: 1, side: THREE.DoubleSide }), root, .8); wrap(.275, .275, .035, .97, 0, Math.PI * 2, v7mat(0xcfc8b8, 1), root, .8); ap.userData.apron = true; }
  if (extras.has('apron-long')) wrap(.3, .36, .78, .78, -1.0, 2.0, v7mat(0x6a5f52, .98, { side: THREE.DoubleSide }));
  if (extras.has('reflective')) { const rf = v7mat(0xbdbcb0, .35, { metalness: .3, emissive: 0x1c1c18 }); wrap(.292, .292, .04, 1.05, 0, Math.PI * 2, rf); wrap(.293, .293, .04, 1.3, -1.6, 1.4, rf); }
  if (extras.has('piping')) sleeves.forEach(sl => { const pp = new THREE.Mesh(new THREE.BoxGeometry(.012, .3, .012), v7mat(0xdedbd2, .3, { emissive: 0x111111 })); pp.position.set(.06, 0, 0); sl.add(pp); });
  if (extras.has('tape')) add(new THREE.CylinderGeometry(.035, .035, .03, 12), v7mat(0x9a7a1c, .55), .26, .74, .08, 1, 1, 1, root).rotation.z = Math.PI / 2;
  if (extras.has('scarf-throat')) add(new THREE.TorusGeometry(.1, .04, 8, 16), v7mat(0x5d4a3e, 1), 0, 1.6, 0, 1, 1, 1, root).rotation.x = Math.PI / 2;
  if (extras.has('rosary')) { const bead = v7mat(0x1d1714, .5); for (let i = 0; i < 9; i++) add(new THREE.SphereGeometry(.009, 5, 4), bead, Math.sin(i / 8 * Math.PI) * -.07 + .04, 1.52 - i * .03, .225, 1, 1, 1, root); }
  if (extras.has('keys')) { const k = new THREE.Group(); k.position.set(.18, .72, .17); root.add(k); add(new THREE.TorusGeometry(.028, .004, 4, 12), v7mat(0x8c8270, .35, { metalness: .8 }), 0, 0, 0, 1, 1, 1, k); for (let i = 0; i < 4; i++) { const kk = add(new THREE.BoxGeometry(.012, .07, .004), v7mat(0x9c8f72, .35, { metalness: .8 }), (i - 1.5) * .012, -.05, 0, 1, 1, 1, k); kk.rotation.z = (i - 1.5) * .25; } npc.keys = k; }
  if (extras.has('camera')) { const strap = new THREE.Mesh(new THREE.TorusGeometry(.2, .006, 4, 24, Math.PI), v7mat(0x111111, .6)); strap.position.set(-.02, 1.33, .02); strap.rotation.set(0, 0, Math.PI); strap.scale.z = .5; root.add(strap); const body = add(new THREE.BoxGeometry(.12, .075, .05), v7mat(0x111111, .4, { metalness: .5 }), -.06, 1.14, .24, 1, 1, 1, root); add(new THREE.CylinderGeometry(.025, .025, .04, 10), v7mat(0x222222, .2, { metalness: .6 }), -.06, 1.14, .28, 1, 1, 1, root).rotation.x = Math.PI / 2; npc.camera = body; }
  if (extras.has('paint-flecks')) for (let i = 0; i < 9; i++) add(new THREE.SphereGeometry(.012, 4, 3), v7mat([0x6e2e26, 0x8a8f86, 0x3b4a52][i % 3], .9), (Math.random() - .5) * .3, .8 + Math.random() * .6, .225, 1, 1, .4, root);
  if (extras.has('ink-forearm') || extras.has('sleeve-tattoo')) [npc.leftForearm, npc.rightForearm].forEach((f, i) => { if (extras.has('sleeve-tattoo') && i === 0 && L.garment !== 'tee') return; const ink = new THREE.Mesh(new THREE.CylinderGeometry(.065, .065, .24, 10, 1, true), new THREE.MeshStandardMaterial({ map: tattooTexture(i), transparent: true, roughness: .9, depthWrite: false })); ink.position.y = -.2; f.add(ink); });
  if (extras.has('beard-grey')) { const bm = v7mat(0xa29d93, 1); add(new THREE.SphereGeometry(.15, 12, 9), bm, 0, hy - .16, .07, .9, .78, .82); add(new THREE.CapsuleGeometry(.03, .08, 3, 6), bm, 0, hy - .095, .19).rotation.z = Math.PI / 2; }
  if (extras.has('stubble')) add(new THREE.SphereGeometry(.15, 12, 9), v7mat(new THREE.Color(L.skin).multiplyScalar(.62).getHex(), 1), 0, hy - .15, .055, .92, .72, .86);
  if (extras.has('cap')) { const cm = new THREE.MeshStandardMaterial({ map: fabricTexture('knit', 0x1a1a1a), roughness: 1 }); add(new THREE.SphereGeometry(.214, 16, 10, 0, Math.PI * 2, 0, Math.PI * .5), cm, 0, hy + .05, -.01, .98, .95, 1.02); wrap(.205, .21, .06, hy + .06, 0, Math.PI * 2, cm, pivot, 1); }
  if (extras.has('shades')) { const g = v7mat(0x050505, .12, { metalness: .6 }); add(new THREE.CylinderGeometry(.205, .205, .05, 18, 1, true, -.9, 1.8), g, 0, hy + .03, .0, 1, 1, .98); }
  // Things held in the hand.
  const inHand = (forearm, geo, material, rot = [0, 0, 0]) => { const m = new THREE.Mesh(geo, material); m.position.set(0, -.47, .07); m.rotation.set(...rot); forearm.add(m); return m; };
  if (extras.has('cloth')) inHand(npc.leftForearm, new THREE.BoxGeometry(.12, .02, .1), v7mat(0xe4e0d4, 1));
  if (extras.has('watch')) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.068, .068, .025, 10), v7mat(0x4a3a24, .5)); w.position.y = -.33; npc.leftForearm.add(w); }
  if (extras.has('knife')) inHand(npc.rightForearm, new THREE.BoxGeometry(.012, .13, .03), v7mat(0x9a9a92, .25, { metalness: .9 }));
  if (extras.has('earplug')) inHand(npc.rightForearm, new THREE.CylinderGeometry(.012, .012, .03, 8), v7mat(0xd9661c, .8, { emissive: 0x2a0d00 }));
  // Archival photo faces are shared between people; vary how each one sits.
  if (npc.photoFace && (extras.has('shades') || extras.has('beard-grey'))) npc.photoFace.material.opacity = .32;
  if (npc.photoFace) { const k = (npc.name || '').length; npc.photoFace.material.opacity = Math.min(npc.photoFace.material.opacity, .58 + (k % 3) * .06); npc.photoFace.material.color = new THREE.Color(L.skin).lerp(new THREE.Color(0xffffff), .55); if (k % 2) npc.photoFace.scale.x = -1; if (extras.has('beard-full')) npc.photoFace.scale.y = .8; }
}

// ---- Habits, posture and gaze ---------------------------------------------
function personaAnimate(n, t, dt) {
  if (n.rig) { driveRig(n, t, dt); return; }
  const P = n.persona; if (!P || n.fate === 'dead' || !n.headPivot) return;
  const scripted = n.posed || (storyScene && storyScene.type !== 'hold');
  const hp = n.headPivot, s = t * .001 + n.phase;
  let yaw = 0, pitch = n.stoop * .9, roll = 0;
  // Gaze: each person looks at Tobia in their own way.
  if (!scripted && n.object.visible) {
    n.object.getWorldPosition(house.gazeT); const p = currentPosition(); const dx = p.x - house.gazeT.x, dz = p.z - house.gazeT.z, d = Math.hypot(dx, dz);
    const near = THREE.MathUtils.clamp(1 - (d - 1.2) / 4.2, 0, 1);
    let rel = Math.atan2(dx, dz) - n.object.rotation.y; rel = Math.atan2(Math.sin(rel), Math.cos(rel));
    let g = { warm: .8, eager: 1, steady: .7, record: 1, checking: .9, avoid: -.45, away: -.25, hands: .3, down: .2, surfaces: .35, door: .15, structure: .4 }[P.gaze] ?? .5;
    const welcomeK = house.welcomeT > 0 && currentZone === 'home' ? 1 : 0; if (welcomeK) g = .95;
    yaw = THREE.MathUtils.clamp(rel, -1.0, 1.0) * g * Math.max(near, welcomeK);
    if (P.gaze === 'hands' || P.gaze === 'down') pitch += .28 * near;
    if (P.gaze === 'checking') yaw += Math.sin(s * 1.7) * .25 * near;
    if (house.moment?.speakers?.includes(n)) { const o = house.moment.speakers.find(x => x !== n); if (o) { o.object.getWorldPosition(house.gazeT); n.object.getWorldPosition(camDir2); let r2 = Math.atan2(house.gazeT.x - camDir2.x, house.gazeT.z - camDir2.z) - n.object.rotation.y; r2 = Math.atan2(Math.sin(r2), Math.cos(r2)); yaw = THREE.MathUtils.clamp(r2, -1.1, 1.1); } }
  }
  // Tics: small repeated actions, readable from across a room.
  const cyc = (period, dur) => { const c = (s % period + period) % period; return c < dur ? Math.sin(c / dur * Math.PI) : 0; };
  bodyRealism(n, t, dt);
  if (!scripted && !n.walking && !n.porchOverride) {
    switch (P.tic) {
      case 'fold': n.leftForearm.rotation.x = -1.25 + Math.sin(s * 2.1) * .12; n.rightForearm.rotation.x = -1.2 + Math.cos(s * 2.1) * .12; n.leftArm.rotation.z = .1; n.rightArm.rotation.z = -.1; pitch += .12; break;
      case 'tap': { const k = cyc(3.2, .5); n.rightForearm.rotation.x = -1.15 - Math.abs(Math.sin(s * 22)) * .18 * k; break; }
      case 'stir': n.rightForearm.rotation.x = -1.1; n.rightForearm.rotation.y = Math.sin(s * 3) * .35; n.rightForearm.rotation.z = Math.cos(s * 3) * .25; pitch += .2; break;
      case 'cross': { const k = cyc(9, 1.6); if (k) { n.rightArm.rotation.x = -.45 * k; n.rightForearm.rotation.x = -2.0 * k; n.rightForearm.rotation.z = .5 * k; pitch += .25 * k; } break; }
      case 'lean': if (n.seated) { n.object.rotation.x = -.11 + Math.sin(s * .4) * .02; pitch -= .1; } break;
      case 'carve': n.rightForearm.rotation.x = -1.0; n.leftForearm.rotation.x = -.95; n.rightForearm.rotation.z = Math.sin(s * 14) * .05 * cyc(4, 2.6); pitch += .22; break;
      case 'keys': { const k = cyc(5, 1.2); n.rightForearm.rotation.x = -.5 * k; if (n.keys) n.keys.rotation.z = Math.sin(s * 8) * .3; break; }
      case 'glance': { const k = cyc(5.5, 1.4); yaw = THREE.MathUtils.lerp(yaw, -.95, k); break; }
      case 'measure': { const k = cyc(11, 2.2); if (k && !n.seated) { n.leftArm.rotation.z = -1.25 * k; n.rightArm.rotation.z = 1.25 * k; } else if (k) { n.rightForearm.rotation.x = -1.3; n.rightForearm.rotation.z = -.6 * k; } break; }
      case 'hum': roll += Math.sin(s * 1.9) * .08; pitch += .08; break;
      case 'wipe': { const k = cyc(6, 2.4); if (k) { n.leftForearm.rotation.x = -1.05 * k; n.rightForearm.rotation.x = -1.05 * k; n.rightForearm.rotation.y = Math.sin(s * 9) * .4 * k; n.leftForearm.rotation.y = -Math.sin(s * 9) * .4 * k; } break; }
      case 'earplug': n.rightForearm.rotation.x = -1.35; n.rightForearm.rotation.y = Math.sin(s * 5) * .12; break;
      case 'arms': n.leftForearm.rotation.x = -1.5; n.rightForearm.rotation.x = -1.45; n.leftArm.rotation.z = .22; n.rightArm.rotation.z = -.22; break;
    }
  }
  hp.rotation.y += (yaw - hp.rotation.y) * Math.min(1, dt * (P.gaze === 'eager' ? 6 : 2.6));
  hp.rotation.x += (pitch - hp.rotation.x) * Math.min(1, dt * 3);
  hp.rotation.z += (roll - hp.rotation.z) * Math.min(1, dt * 3);
}

// ---- The hidden ledger -----------------------------------------------------
function nudgeHouse(kind, amount = 1, quiet = false) {
  if (kind === 'accordo') house.accordo += amount; else house.rifiuto += amount;
  applyHouseHand();
}
function houseLean() { return house.accordo - house.rifiuto; }
function applyHouseHand() {
  const lean = houseLean(), houseHand = house.accordo >= 2 && lean >= 2, ownHand = house.rifiuto >= 2 && lean <= -2;
  document.body.classList.toggle('hand-house', houseHand);
  document.body.classList.toggle('hand-own', ownHand);
}

// ---- Meeting people: the journal keeps a page for each ----------------------
function meetPerson(npc) {
  const P = personaOf(npc); if (!P) return;
  npc.met = true;
  if (P.houseWord && HOUSE_WORDS[P.houseWord] && !house.words.has(P.houseWord)) house.words.add(P.houseWord);
}
function secondReady(npc) {
  const k = personaKey(npc);
  if (k === 'pino' && storyFlags.has('pino-sent')) return false;
  return collected.size >= 2 || storyFlags.has('heard-dario-plan') || elapsed > 420;
}
function openSecondDialogue(npc) {
  const P = personaOf(npc);
  if (!P?.second || npc.talkedTwice) { const b = personaBark(npc); if (b) storyLine(`${(npc.displayName || npc.name).toUpperCase()}: ${b}`); else showToast('THEY HAVE NOTHING MORE TO SAY.'); return; }
  if (!secondReady(npc)) { const b = personaBark(npc); storyLine(`${(npc.displayName || npc.name).toUpperCase()}: ${b || '(Not now.)'}`); setTimeout(() => showToast('THEY MAY SAY MORE WHEN THE HOUSE IS QUIETER.'), 1800); return; }
  dialogueOpen = true; controls.unlock(); $('subtitle-wrap').classList.add('visible'); $('subtitle-wrap').classList.add('second');
  $('speaker').textContent = (npc.displayName || npc.name).toUpperCase() + ' · LATER';
  $('subtitle').textContent = P.second.line; speakVoice(P.second.line, npc.name);
  const options = $('dialogue-options'); options.innerHTML = '';
  P.second.choices.forEach((choice, i) => { const b = document.createElement('button'); b.className = 'dialogue-option'; b.innerHTML = `<b>[${i + 1}]</b>${choice}`; b.addEventListener('click', () => chooseSecond(npc, i)); options.appendChild(b); });
  activeTarget = null; $('prompt').classList.remove('visible');
}
function chooseSecond(npc, i) {
  const P = personaOf(npc); if (!P?.second || npc.talkedTwice) return;
  npc.talkedTwice = true; npc.secondChoice = P.second.effect[i]; society?.onDialogueChoice(npc);
  const reply = P.second.replies[i];
  $('subtitle').textContent = reply; speakVoice(reply, npc.name);
  const flag = P.second.flag?.[i]; if (flag) storyFlags.add(flag);
  const heal = (P.second.heal?.[i] || 0) * (houseLean() > 1 ? 1.4 : 1); if (heal) fear = Math.max(.04, fear - heal);
  nudgeHouse(P.second.effect[i], 1);
  if (personaKey(npc) === 'pino' && flag === 'pino-told-go') setTimeout(() => pinoLeaves(npc), 9000);
  if (personaKey(npc) === 'livia' && i === 1) audio?.mechanicalTone(220, 207, 1.6, 'sine', .02);
  $('dialogue-options').innerHTML = '<button class="dialogue-option" id="dialogue-end"><b>[↵]</b>Say nothing more.</button>';
  $('dialogue-end').addEventListener('click', () => { $('subtitle-wrap').classList.remove('second'); closeDialogue(); });

}
function pinoLeaves(npc) {
  if (npc.fate !== 'present' || storyFlags.has('pino-sent')) return;
  storyFlags.add('pino-left-alive'); npc.fate = 'gone'; npc.object.visible = false;
  for (const zn of Object.values(zones)) { const ix = zn.interactables.indexOf(npc); if (ix >= 0) zn.interactables.splice(ix, 1); }
  removeQueuedCultist(npc);
  if (currentZone === 'home' || currentZone === 'road') { audio?.mechanicalTone(90, 140, 2.8, 'sawtooth', .03, .6); showToast('AN ENGINE STARTS ON THE LANE. HEADLIGHTS, THEN NOTHING. PINO HAS GONE.'); }
  journal.push({ id: 'pino-gone', title: 'An Empty Chair', description: 'Pino put his jacket on and went while the others were in the kitchen. Nobody said his house-name. Somebody moved his plate to the sideboard without comment. Somewhere a van radio is playing on a road out of the district.', kind: 'absence', zone: currentZone });
  updateJournalCount();
}
function personaBark(npc) {
  const P = personaOf(npc); if (!P) return null;
  { const o = society?.barkFor(npc); if (o) return o; }
  { const b = BIANCO[personaKey(npc)]; if (b && Math.random() < .45) return b[Math.floor(Math.random() * b.length)]; }
  const someoneGone = cultRoster.some(c => c.fate !== 'present');
  const pool = someoneGone && P.barksAfter?.length ? P.barksAfter.concat(P.barks.slice(0, 1)) : P.barks;
  npc.barkIx = ((npc.barkIx ?? -1) + 1) % pool.length; return pool[npc.barkIx];
}

// ---- Lived moments and overheard lines ---------------------------------------
function personNamed(key) { return [...cultRoster, ...(zones.home?.interactables || [])].find(n => personaKey(n) === key && n.type === 'npc'); }
function updatePeople(dt, t) {
  if (!gameStarted || gameEnded) return;
  const busy = dialogueOpen || journalOpen || settingsOpen || storyScene || cultFateActive || listeningPending;
  if (house.moment) {
    const m = house.moment; m.t -= dt;
    if (busy && !m.started) { house.moment = null; return; }
    if (m.t <= 0 && !busy) {
      if (m.ix < m.def.lines.length) { storyLine(m.def.lines[m.ix]); m.ix++; m.t = 3.4; m.started = true; }
      else { house.moments.add(m.def.id); journal.push({ id: 'moment-' + m.def.id, title: 'Overheard — ' + m.def.a[0].toUpperCase() + m.def.a.slice(1) + ' & ' + m.def.b[0].toUpperCase() + m.def.b.slice(1), description: m.def.journal, kind: 'lived moment', zone: 'home' }); updateJournalCount(); house.moment = null; house.momentCd = 26; }
    }
    return;
  }
  if (busy || currentZone !== 'home') return;
  house.momentCd -= dt; house.barkCd -= dt;
  const p = currentPosition();
  if (house.momentCd <= 0) {
    for (const def of LIVED_MOMENTS) {
      if (house.moments.has(def.id)) continue;
      const a = personNamed(def.a), b = personNamed(def.b);
      if (!a || !b || a.fate !== 'present' || b.fate !== 'present' || !a.object.visible || !b.object.visible) continue;
      a.object.getWorldPosition(house.gazeT); const da = Math.hypot(p.x - house.gazeT.x, p.z - house.gazeT.z);
      b.object.getWorldPosition(house.gazeT); const db = Math.hypot(p.x - house.gazeT.x, p.z - house.gazeT.z);
      if (Math.min(da, db) < 5.2) { house.moment = { def, ix: 0, t: .4, speakers: [a, b], started: false }; return; }
    }
    house.momentCd = 6;
  }
  // Overheard lines: linger on someone without speaking and they say something ordinary.
  if (activeTarget?.type === 'npc' && activeTarget.persona && house.barkCd <= 0 && !$('subtitle-wrap').classList.contains('visible')) {
    house.lingerOn = house.lingerOn === activeTarget ? house.lingerOn : activeTarget; house.linger = (house.linger || 0) + dt;
    if (house.linger > 1.6) { const b = personaBark(activeTarget); if (b) ambientLine(`${(activeTarget.displayName || activeTarget.name).toUpperCase()}: ${b}`); house.barkCd = 11 + Math.random() * 8; house.linger = 0; if (personaKey(activeTarget) === 'livia') humFourNotes(); }
  } else if (activeTarget?.type !== 'npc') house.linger = 0;
}
function humFourNotes() { if (!audio?.ctx) return; [196, 233, 220, 175].forEach((f, i) => setTimeout(() => audio.mechanicalTone(f * .944, f * .944, .7, 'sine', .018, -.2), i * 520)); }

// ---- Journal: the people ---------------------------------------------------
function renderPeoplePage() {
  const list = $('journal-list'); list.innerHTML = '';
  const met = [...new Set([...cultRoster, ...Object.values(zones).flatMap(z => z.interactables)])].filter(n => n.type === 'npc' && n.persona && n.met);
  if (!met.length) { list.innerHTML = '<div class="empty-note">Nobody yet.<br><br>Speak to someone. Watch what their hands do while they answer.</div>'; $('journal-detail').innerHTML = '<div class="detail-stamp">EPISTASSI / THE PEOPLE</div><h3>A Table of Thirteen</h3><p>The names used here make the table easier to set. Write down what each of them does when nobody asks them anything.</p>'; return; }
  met.forEach((n, i) => {
    const P = n.persona, gone = n.fate !== 'present';
    const b = document.createElement('button'); b.className = `journal-entry person${i === 0 ? ' active' : ''}${gone ? ' gone' : ''}`;
    b.innerHTML = `<small>${String(P.age)} · ${P.role.toUpperCase()}</small><strong>${n.displayName || n.name}</strong>`;
    b.addEventListener('click', () => {
      list.querySelectorAll('.journal-entry').forEach(x => x.classList.remove('active')); b.classList.add('active');
      const layer = (label, text, cls = '') => `<div class="dossier-layer ${cls}"><span>${label}</span><p>${text}</p></div>`;
      const ties = Object.entries(P.ties || {}).filter(([k]) => personNamed(k)?.met).map(([k, v]) => `<li><b>${k[0].toUpperCase() + k.slice(1)}</b> — ${v}</li>`).join('');
      let html = `<div class="detail-stamp">EPISTASSI / THE PEOPLE / ${(n.displayName || n.name).toUpperCase()}</div><h3>${n.displayName || n.name}${gone ? ' <em class="gone-mark">— no longer answers</em>' : ''}</h3>`;
      html += layer('AT THE TABLE', P.surface) + layer('WATCH FOR', P.tell, 'tell');
      if (P.method) html += layer('HOW HE WORKS', P.method, 'wound');
      if (P.source) html += layer('WHAT THEY WEAR', P.source);
      if (n.talkedTwice) html += layer('LATER, WHEN THE HOUSE WAS QUIET', P.wound, 'wound');
      if (n.talkedTwice && n.secondChoice === 'rifiuto') html += layer('WHAT THEY DID NOT SAY', P.secret, 'secret');
      if (n.talkedTwice && n.secondChoice === 'accordo') html += layer('WHAT THE HOUSE UNDERSTANDS', P.contradiction, 'secret');
      if (n.talkedTwice) html += `<div class="dossier-pair"><div><span>AFRAID OF</span>${P.fear}</div><div><span>WANTS</span>${P.want}</div></div>`;
      if (ties) html += `<ul class="dossier-ties">${ties}</ul>`;
      if (!n.talkedTwice && P.second) html += `<div class="handwritten small">Ask again, later. When the house is quieter.</div>`;
      $('journal-detail').innerHTML = html;
    });
    list.appendChild(b);
  });
  if (house.words.size) { const w = document.createElement('div'); w.className = 'house-words'; w.innerHTML = '<small>WORDS THE HOUSE USES</small>' + [...house.words].map(k => `<p><b>“${k}”</b> ${HOUSE_WORDS[k]}</p>`).join(''); list.appendChild(w); }
  list.querySelector('.journal-entry')?.click();
}
function setJournalTab(tab) {
  house.journalTab = tab;
  document.querySelectorAll('.journal-tabs button').forEach(b => b.classList.toggle('selected', b.dataset.tab === tab));
  if (tab === 'people') renderPeoplePage(); else renderJournal();
}
document.querySelectorAll('.journal-tabs button').forEach(b => b.addEventListener('click', () => setJournalTab(b.dataset.tab)));

// ---- The ledger written into the ending --------------------------------------
function writeEndingLedger(choice) {
  const lines = [], lean = houseLean();
  if (lean >= 2) lines.push('Repaired by the fourteenth. His hands are in the record.');
  else if (lean <= -2) lines.push('The fourteenth declined. He kept his name.');
  else lines.push('The fourteenth hesitated. The house wrote that down too.');
  if (storyFlags.has('pino-left-alive')) lines.push('You told a man to take the road. Somewhere a van radio is still playing.');
  if (storyFlags.has('remo-confessed')) lines.push('The sacristan said the priest’s name aloud. Thirty years late.');
  if (storyFlags.has('job-cleaver-refused')) lines.push('You took the cleaver off the table. They used the bread knife.');
  if (house.moments.size) lines.push(`You watched them be ordinary ${house.moments.size === 1 ? 'once' : house.moments.size + ' times'}. It is the part you will remember.`);
  { const d = Object.values(jobState.done); if (d.length) lines.push(`Paid €${jobState.cash}. Repairs: ${d.filter(r => r === 'well').length} well, ${d.filter(r => r === 'badly').length} badly, ${d.filter(r => r === 'refused').length} refused.`); }
  if (storyFlags.has('grave-body-seen')) lines.push('A body with your scar is still under the willow. Nobody has asked whose.');
  if (storyFlags.has('church-collapsed')) lines.push('The church came down inward. The sound arrived four seconds after the image.');
  let el = $('ending-ledger'); if (!el) { el = document.createElement('div'); el.id = 'ending-ledger'; el.className = 'ending-ledger'; } $('ending-result').append(el); $('ending-screen').scrollTop = 0;
  if (storyFlags.has('primo-gone')) lines.push('Il Primo went out for a smoke.');
  el.innerHTML = lines.map(l => `<p>${l}</p>`).join('') + epilogueHTML();
}

// ---- The material world: paper on floors, leaves on the lane, the rusted box --
function newspaperTexture(seed = 1) {
  return canvasTex(512, 640, (ctx, w, h) => {
    let r = seed * 9301; const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
    ctx.fillStyle = '#cfc4a6'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#2a2620'; ctx.font = 'bold 42px serif'; ctx.textAlign = 'center'; ctx.fillText('IL CORRIERE DELLA BASSA', w / 2, 56);
    ctx.font = '15px serif'; ctx.fillText('MERCOLEDÌ 9 FEBBRAIO 1977 · LIRE 150', w / 2, 82); ctx.fillRect(24, 92, w - 48, 3);
    ctx.font = 'bold 30px serif'; ctx.fillText('TREDICI NELLA CHIESA', w / 2, 132);
    for (let c = 0; c < 4; c++) for (let y = 160; y < h - 30; y += 11) { if (rnd() < .07) { y += 30; continue; } ctx.fillStyle = `rgba(40,36,30,${.35 + rnd() * .3})`; ctx.fillRect(28 + c * 120, y, 100 - rnd() * 22, 4); }
    ctx.fillStyle = 'rgba(60,62,58,.55)'; ctx.fillRect(150, 190, 210, 150);
    for (let i = 0; i < 26; i++) { ctx.fillStyle = `rgba(${90 + rnd() * 40},${70 + rnd() * 30},${40},${.08 + rnd() * .18})`; ctx.beginPath(); ctx.ellipse(rnd() * w, rnd() * h, 10 + rnd() * 60, 8 + rnd() * 40, rnd() * 3, 0, Math.PI * 2); ctx.fill(); }
  });
}
function addNewspapers(group, x, z, count = 5, seed = 1, rot = 0) {
  const g = new THREE.Group(); g.position.set(x, .006, z); g.rotation.y = rot; group.add(g);
  for (let i = 0; i < count; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.58, .78), new THREE.MeshStandardMaterial({ map: newspaperTexture(seed + i), roughness: 1 })); m.rotation.x = -Math.PI / 2; m.rotation.z = (i * 1.3 % 1) * .5 - .25; m.position.set((i % 3) * .55 - .55 + Math.sin(i * 3) * .1, i * .002, Math.floor(i / 3) * .76 - .3); m.receiveShadow = true; g.add(m); }
  return g;
}
function addLeafLitter(group, cx, cz, w, d, count, seed = 3) {
  // poplar and plane leaves, a week on wet asphalt: a point, a stalk, one side curled up
  const sh = new THREE.Shape(); sh.moveTo(0, .085); sh.quadraticCurveTo(.03, .04, .058, .008); sh.quadraticCurveTo(.05, -.04, .006, -.045); sh.lineTo(.004, -.085); sh.lineTo(-.004, -.085); sh.lineTo(-.006, -.045); sh.quadraticCurveTo(-.05, -.04, -.058, .008); sh.quadraticCurveTo(-.03, .04, 0, .085);
  const geo = new THREE.ShapeGeometry(sh, 3); { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.abs(p.getX(i)) * .35 + Math.max(0, p.getY(i)) * .12); geo.computeVertexNormals(); }
  const colors = [0x5c4028, 0x6b5030, 0x46321f, 0x77603a, 0x38281a];
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, side: THREE.DoubleSide }), count);
  let r = seed * 7919; const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  const o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < count; i++) { o.position.set(cx + (rnd() - .5) * w, .012 + rnd() * .01, cz + (rnd() - .5) * d); o.rotation.set(-Math.PI / 2 + (rnd() - .5) * .5, 0, rnd() * Math.PI * 2); const s = .7 + rnd() * .9; o.scale.set(s, s, s); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); mesh.setColorAt(i, c.setHex(colors[Math.floor(rnd() * colors.length)])); }
  mesh.receiveShadow = true; group.add(mesh); return mesh;
}
function rustDripTexture() {
  return canvasTex(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < 22; i++) { const x = Math.random() * w, len = 20 + Math.random() * 150, wd = 2 + Math.random() * 6; const g = ctx.createLinearGradient(0, 0, 0, len); g.addColorStop(0, 'rgba(20,12,8,.95)'); g.addColorStop(.8, 'rgba(60,28,14,.7)'); g.addColorStop(1, 'rgba(60,28,14,0)'); ctx.fillStyle = g; ctx.fillRect(x, 0, wd, len); ctx.beginPath(); ctx.arc(x + wd / 2, len - 4, wd * .7, 0, Math.PI * 2); ctx.fillStyle = 'rgba(30,16,10,.6)'; ctx.fill(); }
    for (let i = 0; i < 70; i++) { ctx.fillStyle = `rgba(${110 + Math.random() * 50},${50 + Math.random() * 20},20,${Math.random() * .5})`; ctx.beginPath(); ctx.arc(Math.random() * w, Math.random() * h, Math.random() * 4, 0, Math.PI * 2); ctx.fill(); }
  });
}
function vuDialTexture() {
  return canvasTex(256, 160, (ctx, w, h) => {
    ctx.fillStyle = '#cbc3ae'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#2a241c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(w / 2, h + 20, 150, Math.PI * 1.18, Math.PI * 1.82); ctx.stroke();
    for (let i = 0; i <= 14; i++) { const a = Math.PI * 1.18 + i / 14 * Math.PI * .64; ctx.beginPath(); ctx.moveTo(w / 2 + Math.cos(a) * 140, h + 20 + Math.sin(a) * 140); ctx.lineTo(w / 2 + Math.cos(a) * (i % 2 ? 128 : 120), h + 20 + Math.sin(a) * (i % 2 ? 128 : 120)); ctx.lineWidth = 2; ctx.stroke(); }
    ctx.fillStyle = '#6e2e26'; ctx.font = 'bold 14px monospace'; ctx.fillText('VU', w / 2 - 10, h - 30);
    for (let i = 0; i < 40; i++) { ctx.fillStyle = `rgba(70,40,20,${Math.random() * .35})`; ctx.beginPath(); ctx.arc(Math.random() * w, Math.random() * h, Math.random() * 7, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = '#120f0c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(w / 2, h + 10); ctx.lineTo(w / 2 - 70, 40); ctx.stroke();
  });
}
function buildMaterialWorldV7() {
  // The ruin: newspapers laid on the floor as a path, the way you lay paper for paint, or for a dog.
  const rz = zones.ruin; if (rz) {
    addNewspapers(rz.group, -3.2, 2.2, 6, 4, .3); addNewspapers(rz.group, -2.6, -.4, 2, 11, -.2);
    addLook(rz.group, -3.0, .4, 2.3, 'Newspapers on the floor', 'Laid edge to edge like a path, the way you cover a floor before painting it. The same front page on every sheet: TREDICI NELLA CHIESA. Someone bought every copy in the district that week and brought them here.', 2.2);
  }
  // The cellar: rust drips and a dial on the turntable cabinet, a coiled cable feeding nothing.
  const cz = zones.cellar; if (cz) {
    const drips = new THREE.Mesh(new THREE.PlaneGeometry(2.1, .86), new THREE.MeshBasicMaterial({ map: rustDripTexture(), transparent: true, depthWrite: false })); drips.position.set(0, .9, -1.3); cz.group.add(drips);
    const dial = new THREE.Mesh(new THREE.PlaneGeometry(.46, .29), new THREE.MeshStandardMaterial({ map: vuDialTexture(), roughness: .7 })); dial.position.set(-.55, .95, -1.295); cz.group.add(dial);
    const grille = new THREE.Mesh(new THREE.CircleGeometry(.16, 24), new THREE.MeshStandardMaterial({ color: 0x1a1612, roughness: .6, metalness: .4, wireframe: true })); grille.position.set(.55, .98, -1.294); cz.group.add(grille);
    const pts = []; for (let i = 0; i <= 140; i++) { const a = i / 140 * Math.PI * 2 * 9, y = 1.25 - i / 140 * 1.2; pts.push(new THREE.Vector3(1.18 + Math.cos(a) * .07 + i / 140 * .5, y, -2.2 + Math.sin(a) * .07 + i / 140 * .4)); }
    const coil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, .009, 5, false), v7mat(0x0b0b0a, .5)); cz.group.add(coil);
    const loose = inkCurveTube([[1.68, .03, -1.8], [1.4, .02, -1.0], [.6, .02, -.7], [-.4, .02, -.9], [-1.3, .02, -.4], [-1.9, .02, .4]], .012, v7mat(0x0b0b0a, .5)); cz.group.add(loose);
    addLook(cz.group, .9, .95, -1.1, 'The cabinet', 'Rust has run down the front of it in long black tears. A VU needle lies hard against the left stop. A coiled cable leaves the back, loops itself like a telephone cord, and is plugged into nothing.', 1.8);
  }
  // The lane: leaves gather where the poplars lean over the road.
  const road = zones.road; if (road) { addLeafLitter(road.group, 0, 18, 12, 52, 1400, 5); addLeafLitter(road.group, 0, -4, 8, 10, 260, 9); }
}

// =============================================================================
// v8 — jobs for cash, the porch walk-in, the grave, the church comes down,
// gothic light that frames shots, a deeper Il Primo, and bodies that
// breathe, talk and bend their knees.
// =============================================================================

// ---- Cloth: procedural weaves so garments read as fabric, not painted wood ----

function fabricTexture(kind, hex) {
  const FABRIC_CACHE = fabricTexture.cache || (fabricTexture.cache = {}); const key = kind + hex; if (FABRIC_CACHE[key]) return FABRIC_CACHE[key];
  const base = new THREE.Color(hex), css = c => `rgb(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)})`;
  const t = canvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = css(base); ctx.fillRect(0, 0, w, h);
    const dk = base.clone().multiplyScalar(.72), lt = base.clone().lerp(new THREE.Color(0xffffff), .12);
    if (kind === 'knit') { for (let y = 0; y < h; y += 6) for (let x = 0; x < w; x += 6) { ctx.strokeStyle = css((x / 6 + y / 6) % 2 ? dk : lt); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 3, y + 5); ctx.lineTo(x + 6, y); ctx.stroke(); } }
    else if (kind === 'denim') { for (let i = -h; i < w; i += 3) { ctx.strokeStyle = css(i % 2 ? dk : lt.clone().lerp(new THREE.Color(0x9aa6b4), .25)); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + h, h); ctx.stroke(); } }
    else if (kind === 'canvas' || kind === 'loden' || kind === 'wool' || kind === 'apron') { for (let y = 0; y < h; y += 2) { ctx.fillStyle = css(y % 4 ? dk : lt); ctx.globalAlpha = .25; ctx.fillRect(0, y, w, 1); } for (let x = 0; x < w; x += 2) { ctx.fillStyle = css(dk); ctx.globalAlpha = .18; ctx.fillRect(x, 0, 1, h); } ctx.globalAlpha = 1; }
    else if (kind === 'leather') { for (let i = 0; i < 90; i++) { ctx.strokeStyle = 'rgba(255,255,255,.05)'; ctx.beginPath(); const x = Math.random() * w, y = Math.random() * h; ctx.moveTo(x, y); ctx.lineTo(x + Math.random() * 14 - 7, y + Math.random() * 6); ctx.stroke(); } }
    else if (kind === 'nylon') { for (let y = 0; y < h; y += 4) { ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fillRect(0, y, w, 1); } }
    else { for (let i = 0; i < 400; i++) { ctx.fillStyle = Math.random() < .5 ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.05)'; ctx.fillRect(Math.random() * w, Math.random() * h, 1, 1); } }
    if (kind === 'apron') for (let i = 0; i < 7; i++) { ctx.fillStyle = `rgba(${90 + Math.random() * 40},${30 + Math.random() * 15},20,${.12 + Math.random() * .2})`; ctx.beginPath(); ctx.ellipse(Math.random() * w, Math.random() * h, 4 + Math.random() * 12, 3 + Math.random() * 9, Math.random() * 3, 0, Math.PI * 2); ctx.fill(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(kind === 'denim' ? 3 : 4, kind === 'denim' ? 3 : 4); FABRIC_CACHE[key] = t; return t;
}
// A cracked screen print on a black shirt: invented graphics, no names or logos.
// The capsule's UV seam sits at the front, so the print is drawn at both edges.
// v59: Franco's shirt. A screen-printed horned beast in the manner of the 2000s metal-merch tee: a goat's skull seen
// from the front (long nasal bones, deep orbits, the horn cores of Capra rising and sweeping back in ridged
// annulations), in off-white plastisol on black, cracked by washing. Drawn as vector shapes so it reads at a
// distance; about 15 cm across on the chest.
function drawBeast(ctx) {
  const ink = '#d9d2c1', shade = '#0c0c0c';
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // a ring of thorns behind the head
  ctx.strokeStyle = ink; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(0, 4, 58, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, r0 = 58, r1 = 66 + (i % 2) * 5; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, 4 + Math.sin(a) * r0); ctx.lineTo(Math.cos(a + .06) * r1, 4 + Math.sin(a + .06) * r1); ctx.stroke(); }
  // the horns: long, rising, sweeping back and out, with ridges
  for (const sd of [-1, 1]) {
    const pts = []; for (let t = 0; t <= 1.0001; t += .05) { const x = sd * (14 + 34 * t + 26 * t * t), y = -26 - 70 * t + 46 * t * t * t, w = 11 * (1 - t) + 1.2; pts.push([x, y, w]); }
    ctx.fillStyle = ink; ctx.beginPath();
    pts.forEach(([x, y, w], i) => { const n = pts[Math.min(i + 1, pts.length - 1)], p0 = pts[Math.max(i - 1, 0)], dx = n[0] - p0[0], dy = n[1] - p0[1], L = Math.hypot(dx, dy) || 1; const ox = -dy / L * w, oy = dx / L * w; if (i) ctx.lineTo(x + ox, y + oy); else ctx.moveTo(x + ox, y + oy); });
    for (let i = pts.length - 1; i >= 0; i--) { const [x, y, w] = pts[i], n = pts[Math.min(i + 1, pts.length - 1)], p0 = pts[Math.max(i - 1, 0)], dx = n[0] - p0[0], dy = n[1] - p0[1], L = Math.hypot(dx, dy) || 1; ctx.lineTo(x - (-dy / L) * w, y - (dx / L) * w); }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = shade; ctx.lineWidth = 1.6;
    pts.forEach(([x, y, w], i) => { if (i % 2 || i < 1 || i > pts.length - 3) return; const n = pts[i + 1], dx = n[0] - x, dy = n[1] - y, L = Math.hypot(dx, dy) || 1; ctx.beginPath(); ctx.moveTo(x + (-dy / L) * w * .9, y + (dx / L) * w * .9); ctx.quadraticCurveTo(x + dx * .3, y + dy * .3, x - (-dy / L) * w * .9, y - (dx / L) * w * .9); ctx.stroke(); });
  }
  // the skull: broad brow, narrowing to a long muzzle
  ctx.fillStyle = ink; ctx.beginPath();
  ctx.moveTo(-30, -30); ctx.quadraticCurveTo(0, -44, 30, -30); ctx.quadraticCurveTo(40, -12, 26, 4); ctx.quadraticCurveTo(18, 22, 14, 44);
  ctx.quadraticCurveTo(10, 60, 0, 62); ctx.quadraticCurveTo(-10, 60, -14, 44); ctx.quadraticCurveTo(-18, 22, -26, 4); ctx.quadraticCurveTo(-40, -12, -30, -30); ctx.fill();
  // the orbits, deep and slanted; a glint in each
  ctx.fillStyle = shade;
  for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sd * 15, -8, 9, 6.5, sd * .45, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(sd * 13, -10, 1.4, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = shade; }
  // the nasal bones and the opening
  ctx.strokeStyle = shade; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(0, 30); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-6, 34); ctx.quadraticCurveTo(0, 26, 6, 34); ctx.quadraticCurveTo(4, 50, 0, 52); ctx.quadraticCurveTo(-4, 50, -6, 34); ctx.fill();
  // cracks and sutures
  ctx.lineWidth = 1.1; [[-24, -26, -12, -18], [22, -24, 12, -20], [-20, 6, -10, 18], [18, 8, 9, 20]].forEach(([a, b, c, d]) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo((a + c) / 2 + 3, (b + d) / 2 - 2); ctx.lineTo(c, d); ctx.stroke(); });
  // teeth along the muzzle
  ctx.fillStyle = shade; for (let i = -2; i <= 2; i++) ctx.fillRect(i * 4 - 1, 56, 2, 5);
  // the ear-stubs, and a beard of strokes hanging from the jaw
  ctx.fillStyle = ink; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * 30, -22); ctx.quadraticCurveTo(sd * 54, -18, sd * 52, -6); ctx.quadraticCurveTo(sd * 40, -8, sd * 28, -12); ctx.fill(); }
  ctx.strokeStyle = ink; ctx.lineWidth = 1.6; for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(i * 2.2, 62); ctx.quadraticCurveTo(i * 3.2, 74, i * 2.6 + Math.sin(i) * 2, 86 - Math.abs(i) * 2.5); ctx.stroke(); }
}
function printTexture(kind, hex, back) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const ctx = c.getContext('2d'), w = 1024, h = 512;
  const paint = () => {
    const base = new THREE.Color(hex); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = `rgb(${base.r * 255},${base.g * 255},${base.b * 255})`; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 6000; i++) { ctx.fillStyle = Math.random() < .5 ? 'rgba(0,0,0,.1)' : 'rgba(255,255,255,.035)'; ctx.fillRect(Math.random() * w, Math.random() * h, 1, 1); }
    const draw = (cx, k, sc) => {
      // the cloth is mapped with v running down from the neck and u turning left to right as seen from outside, all the
      // way round: a print is drawn upside down to come out upright, and never mirrored
      if (!k) return; ctx.save(); ctx.translate(cx, h * (k === 'beast' ? .6 : .62)); ctx.scale(sc, -sc); ctx.globalAlpha = k === 'beast' ? .92 : sc > 2 ? .7 : .42; const ink = '#a8a192';
      if (k === 'reel') { ctx.strokeStyle = ink; ctx.lineWidth = 3; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.arc(sd * 26, 0, 20, 0, Math.PI * 2); ctx.stroke(); for (let q = 0; q < 3; q++) { ctx.beginPath(); ctx.moveTo(sd * 26, 0); ctx.lineTo(sd * 26 + Math.cos(q * 2.1) * 18, Math.sin(q * 2.1) * 18); ctx.stroke(); } } ctx.beginPath(); ctx.moveTo(-26, 20); ctx.lineTo(26, 20); ctx.stroke(); }
      else if (k === 'road') { ctx.fillStyle = ink; ctx.beginPath(); ctx.moveTo(-6, -34); ctx.lineTo(6, -34); ctx.lineTo(40, 30); ctx.lineTo(-40, 30); ctx.fill(); ctx.fillStyle = '#111'; for (let y = -26; y < 28; y += 12) ctx.fillRect(-2, y, 4, 6); ctx.fillStyle = ink; ctx.font = 'bold 13px monospace'; ctx.textAlign = 'center'; ctx.fillText('1979', 0, 50); }
      else if (k === 'beast') drawBeast(ctx);
      else drawMotif(ctx, k, ink);
      ctx.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 70; i++) ctx.fillRect(Math.random() * 110 - 55, Math.random() * 110 - 55, Math.random() * 7, 1);
      ctx.restore();
    };
    // v59: the canvas is twice the old size; the beast is printed big and opaque, the others as before
    const big = (k) => k === 'beast' ? 2.1 : 1.6;
    draw(0, kind, big(kind)); draw(w, kind, big(kind)); draw(w / 2, back, 2.5); // the seam of the body is at the front; the back is the middle of the cloth
  };
  paint(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; if (kind === 'roots' || back === 'roots') whenLogo(() => { paint(); t.needsUpdate = true; }); return t;
}
function sleevePrintTexture() { return canvasTex(64, 128, (ctx, w, h) => { ctx.clearRect(0, 0, w, h); ctx.fillStyle = 'rgba(190,182,166,.55)'; for (let y = 8; y < h - 8; y += 9) ctx.fillRect(24 + Math.random() * 4, y, 10 + Math.random() * 6, 5); }); }
function tattooTexture(seed) { return canvasTex(128, 128, (ctx, w, h) => { ctx.clearRect(0, 0, w, h); ctx.strokeStyle = 'rgba(28,36,38,.7)'; ctx.lineWidth = 3; for (let i = 0; i < 7; i++) { ctx.beginPath(); const y = 10 + i * 16 + seed * 3; ctx.moveTo(10, y); ctx.bezierCurveTo(40, y - 18, 80, y + 18, 118, y); ctx.stroke(); } ctx.fillStyle = 'rgba(28,36,38,.5)'; ctx.beginPath(); ctx.arc(64, 64, 16, 0, Math.PI * 2); ctx.fill(); }); }

// ---- Bodies that breathe, talk and bend at the knee (after egtest's rig) ----
function findPersonaParts(npc) {
  if (npc._parts) return npc._parts;
  const root = npc.object, piv = npc.headPivot;
  npc._parts = {
    chest: root.children.find(c => c.isMesh && c.geometry.type === 'SphereGeometry' && Math.abs((c.geometry.parameters?.radius || 0) - .285) < .001),
    mouth: piv?.children.find(c => c.isMesh && c.geometry.type === 'BoxGeometry' && Math.abs((c.geometry.parameters?.width || 0) - .075) < .001)
  };
  return npc._parts;
}
function talkMood(text) {
  const t = String(text || '');
  if (/\(laugh|\bha\b|haha/i.test(t)) return 'joy';
  if (/cazzo|merda|vaffanculo|puttana|porco|stronz|!\s*$|!\s/i.test(t)) return 'anger';
  if (/sorry|forgive|dead|died|gone|miss him|miss her|alone|cold/i.test(t)) return 'sad';
  if (/\?\s*$/.test(t)) return 'surprise';
  return null;
}
function markTalking(name, dur, text) {
  let key = (name || '').toLowerCase(); if (!key) return; if (key === 'il primo') key = 'the first';
  const mood = talkMood(text);
  const all = [...cultRoster, ...Object.values(zones).flatMap(z => z.interactables || [])];
  for (const n of all) if (n?.type === 'npc' && (n.name || '').toLowerCase() === key && n.object?.visible) { n.talkT = Math.max(n.talkT || 0, dur); n.talkMood = mood; }
}
function bodyRealism(n, t, dt) {
  const parts = findPersonaParts(n), s = t * .001 + n.phase;
  if (parts.chest) parts.chest.scale.y = .56 * (1 + Math.sin(s * 1.4) * .025);
  if (parts.mouth) { let open = 0; if (n.talkT > 0) { n.talkT -= dt; open = (Math.sin(s * 17) * .5 + .5) * (Math.sin(s * 5.3) * .3 + .7); if (n.headPivot) n.headPivot.rotation.x += Math.sin(s * 6) * .03; } parts.mouth.scale.y += (1 + open * 4.5 - parts.mouth.scale.y) * Math.min(1, dt * 18); }
  if (n.walking && n.lowerLegs?.length === 2) { const ph = (n._gph || 0) + n.phase; n.lowerLegs[0].rotation.x = Math.max(0, -Math.cos(ph)) * .62 + .05; n.lowerLegs[1].rotation.x = Math.max(0, Math.cos(ph)) * .62 + .05; }
  else if (!n.seated && n.lowerLegs?.length === 2) { n.lowerLegs[0].rotation.x = .02 + Math.max(0, Math.sin(s * .3)) * .05; n.lowerLegs[1].rotation.x = .02; }
}

// ---- The bench: repair jobs, cash, consequences (v10 §5.4) ------------------
const jobState = { done: {}, cash: 0, open: null };
function jobFor(npc) {
  if (npc?.isHomeFirst) return jobState.done.guitar ? null : 'guitar';
  const k = personaKey(npc);
  for (const [id, j] of Object.entries(JOBS)) {
    if (j.by !== k || jobState.done[id] || id === 'guitar') continue;
    if (j.arms && storyFlags.has('station-' + j.arms)) continue;
    const victim = j.arms && cultist(stationDef(j.arms)?.victim); if (victim && victim.fate !== 'present') continue;
    return id;
  }
  return null;
}
function offerJob(npc, id) {
  const J = JOBS[id];
  dialogueOpen = true; controls.unlock(); $('subtitle-wrap').classList.add('visible');
  $('speaker').textContent = (npc.displayName || npc.name).toUpperCase() + ' · A JOB';
  $('subtitle').textContent = J.ask; speakVoice(J.ask, npc.name);
  const o = $('dialogue-options'); o.innerHTML = '';
  [[`Take the job. (€${J.pay})`, () => { closeDialogue(false); openBench(id, npc); }], ['Not now.', () => closeDialogue()]].forEach(([label, fn], i) => { const b = document.createElement('button'); b.className = 'dialogue-option'; b.innerHTML = `<b>[${i + 1}]</b>${label}`; b.addEventListener('click', fn); o.appendChild(b); });
  activeTarget = null; $('prompt').classList.remove('visible');
}
let bench = null;
function openBench(id, npc) {
  const J = JOBS[id]; bench = { id, J, npc, stage: 'diagnose', tapped: [], last: -1, wave: 0, slider: .1, t: 0, raf: 0, tones: null };
  jobState.open = id; dialogueOpen = true; controls.unlock(); $('bench').classList.add('active');
  $('bench-title').textContent = J.title; $('bench-by').textContent = `ASKED BY ${(npc.displayName || npc.name).toUpperCase()} · €${J.pay}`;
  renderBench(); bench.raf = requestAnimationFrame(drawBench);
}
function benchButtons(list) { const box = $('bench-actions'); box.innerHTML = ''; list.forEach(([label, fn, cls]) => { const b = document.createElement('button'); b.className = 'bench-btn ' + (cls || ''); b.innerHTML = label; b.addEventListener('click', fn); box.appendChild(b); }); }
function renderBench() {
  const b = bench, J = b.J;
  if (b.stage === 'diagnose' && J.kind === 'locate') {
    $('bench-tip').textContent = 'Tap each place and listen. When you are sure, choose THIS ONE.';
    benchButtons([...J.spots.map((sp, i) => [`TAP · ${sp}`, () => benchTap(i), b.last === i ? 'sel' : '']), ['THIS ONE', () => benchCommit(), 'commit']]);
  } else if (b.stage === 'diagnose' && J.kind === 'tune') {
    $('bench-tip').textContent = 'Move the slider until the beating slows and stops. Compare, do not guess. It is a relative difference.';
    $('bench-actions').innerHTML = `<input type="range" id="bench-slider" min="0" max="1" step="0.002" value="${b.slider}"><div class="bench-row"><button class="bench-btn commit" id="bench-settle">IT HAS SETTLED</button></div>`;
    $('bench-slider').addEventListener('input', e => { b.slider = +e.target.value; });
    $('bench-settle').addEventListener('click', () => { if (Math.abs(b.slider - J.target) < .035) { benchFound(); } else { $('bench-tip').textContent = 'Not yet. The beating is still there. Listen to the swell.'; audio?.stinger(.1); } });
    startBenchTones();
  } else if (b.stage === 'choice') {
    $('bench-tip').textContent = J.found;
    benchButtons([['DO IT WELL<small>Paid. The work holds.</small>', () => benchFinish('well'), 'well'], ['DO IT BADLY<small>Paid. Nobody checks until it matters.</small>', () => benchFinish('badly'), 'badly'], ['REFUSE<small>No pay. A brief silence.</small>', () => benchFinish('refused'), 'refuse']]);
  } else if (b.stage === 'done') {
    benchButtons([['PUT THE TOOLS DOWN', closeBench, 'commit']]);
  }
}
function benchTap(i) {
  const b = bench, J = b.J; b.last = i; b.wave = 1; b.faultTap = i === J.fault;
  if (audio?.ctx) { if (b.faultTap) audio.mechanicalTone(180, 150, .45, 'sawtooth', .05); else audio.mechanicalTone(320 + i * 40, 300 + i * 40, .18, 'triangle', .03); }
  if (b.faultTap && b.id === 'guitar' && !b.sawChurch) { b.sawChurch = true; setTimeout(() => { flashFragment('collapse', 160); laugh(); $('bench-tip').textContent = '(Through the sound hole the braces recede too far: a miniature nave, two rows of chairs, an altar. A small man at the far end looks up and laughs. Four seconds. The guitar is ordinary again.)'; }, 500); return renderBenchKeepTip(); }
  renderBench();
}
function renderBenchKeepTip() { const tip = $('bench-tip').textContent; renderBench(); setTimeout(() => { if (bench?.stage === 'diagnose') $('bench-tip').textContent = tip; }, 0); }
function benchCommit() { const b = bench; if (b.last < 0) return; if (b.last === b.J.fault) benchFound(); else { $('bench-tip').textContent = 'No. That is not where it lives. Again.'; audio?.stinger(.1); } }
function benchFound() { stopBenchTones(); bench.stage = 'choice'; renderBench(); }
function benchFinish(result) {
  const b = bench, J = b.J; b.stage = 'done'; stopBenchTones();
  jobState.done[b.id] = result; storyFlags.add(`job-${b.id}-${result}`);
  const paid = result === 'refused' ? 0 : J.pay; jobState.cash += paid; $('cash-value').textContent = jobState.cash;
  $('bench-tip').textContent = (J[result === 'refused' ? 'refuse' : result]) + (paid ? `  Paid €${paid}.` : '');
  if (paid && audio?.ctx) [0, 90, 170].forEach(d => setTimeout(() => audio.mechanicalTone(1800, 1500, .08, 'triangle', .02), d));
  nudgeHouse(result === 'well' ? 'accordo' : 'rifiuto', result === 'badly' ? .5 : 1, true);
  const clock = `${22 + Math.floor(elapsed / 900)}:${String(Math.floor(elapsed / 15) % 60).padStart(2, '0')}`;
  journal.push({ id: 'job-' + b.id, title: `Job · ${J.title}`, description: `${clock} · ${J.found} ${J[result === 'refused' ? 'refuse' : result]} ${paid ? 'Paid €' + paid + '.' : 'Not paid.'}`, kind: 'repair log', zone: currentZone }); updateJournalCount();
  if (b.id === 'guitar') { storyFlags.add('tooth-found'); journal.push({ id: 'tooth', title: 'A Molar in a Matchbox', description: 'A human molar with an old grey filling fell out of the guitar. Il Primo gave me a matchbox to keep it in. “Then you found something I could not. Keep it.”', kind: 'object', zone: currentZone }); updateJournalCount(); }
  const line = result === 'well' ? 'Clean work. Thank you.' : result === 'badly' ? 'Good. Thank you.' : '(A short silence. Then someone asks if you want more bread.)';
  setTimeout(() => storyLine(`${(b.npc.displayName || b.npc.name).toUpperCase()}: ${line}`), 400);
  renderBench();
}
function closeBench() { cancelAnimationFrame(bench?.raf); stopBenchTones(); bench = null; jobState.open = null; $('bench').classList.remove('active'); dialogueOpen = false; requestMouseLock(); updateMissions(); }
function startBenchTones() {
  if (!audio?.ctx || bench.tones) return; const ctx = audio.ctx, g = ctx.createGain(); g.gain.value = .025 * (muted ? 0 : 1);
  const a = ctx.createOscillator(), b2 = ctx.createOscillator(); a.type = b2.type = 'sine'; a.frequency.value = 415; b2.frequency.value = 415; a.connect(g); b2.connect(g); g.connect(audio.master); a.start(); b2.start(); bench.tones = { a, b: b2, g };
}
function stopBenchTones() { const t = bench?.tones; if (!t) return; try { t.a.stop(); t.b.stop(); t.g.disconnect(); } catch (_) {} bench.tones = null; }
function drawBench() {
  if (!bench) return; bench.raf = requestAnimationFrame(drawBench);
  const c = $('bench-canvas'), ctx = c.getContext('2d'), w = c.width, h = c.height, b = bench, J = b.J; b.t += 1 / 60;
  ctx.fillStyle = '#0f0d0b'; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = 'rgba(217,207,184,.08)'; for (let x = 0; x < w; x += 24) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  ctx.strokeStyle = '#d9cfb8'; ctx.lineWidth = 1.6; ctx.beginPath();
  if (J.kind === 'locate') {
    b.wave = Math.max(0, b.wave - .012);
    const amp = b.wave * (b.faultTap ? 52 : 18), jag = b.faultTap ? 1 : 0;
    for (let x = 0; x < w; x++) { const tt = x / w * 30 + b.t * 14; const y = h / 2 + Math.sin(tt) * amp * Math.exp(-x / w * 2) + (jag ? (Math.random() - .5) * amp * .5 : 0); x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke(); ctx.fillStyle = '#c39a5a'; ctx.font = '10px "IBM Plex Mono", monospace'; ctx.fillText(b.last >= 0 ? `LISTENING AT · ${J.spots[b.last]}` : 'NOTHING TAPPED YET', 14, 20);
  } else if (b.stage === 'diagnose') {
    const diff = (b.slider - J.target), beat = Math.abs(diff) * 14;
    if (b.tones) { b.tones.b.frequency.value = 415 * (1 + diff * .08); }
    for (let x = 0; x < w; x++) { const tt = b.t + x / w * 2; const env = Math.cos(Math.PI * beat * tt) ; const y = h / 2 + Math.sin(x * .35) * 40 * env; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke(); ctx.fillStyle = '#c39a5a'; ctx.font = '10px "IBM Plex Mono", monospace'; ctx.fillText(beat < .5 ? 'THE BEATING HAS ALMOST STOPPED' : beat < 2 ? 'SLOWER' : 'BEATING', 14, 20);
  } else { for (let x = 0; x < w; x++) { const y = h / 2 + Math.sin(x * .2 + b.t * 3) * 3; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }
}
function jobStationLine(id, def) {
  for (const [jid, J] of Object.entries(JOBS)) {
    if (J.arms !== id || !J.station) continue; const r = jobState.done[jid]; if (!r) continue;
    const key = r === 'refused' ? 'refuse' : r; def.lines = [...def.lines, [Math.max(2, def.dur * .55), J.station[key]]].sort((a, b) => a[0] - b[0]);
    if (r === 'badly') nudgeHouse('rifiuto', .5, true);
  }
}

// ---- Il Primo: the man who arranges rooms ---------------------------------
function primoAside() {
  { const s = society?.primoAside(); if (s) return s; }
  const done = Object.values(jobState.done), well = done.filter(r => r === 'well').length, refused = done.filter(r => r === 'refused').length, lean = houseLean();
  if (refused >= 2) return 'You say no in such a reasonable voice. Have you noticed that the room does it anyway, and only takes longer? I write that down too. ';
  if (well >= 3) return `You have earned €${jobState.cash} tonight. I counted. Good hands are a kind of consent, did you know? `;
  if (lean >= 2) return 'You have started saying “we”. I did not ask you to. ';
  if (lean <= -2) return 'You keep your own name like a coin in your fist. I admire that. Who is it for? ';
  return '';
}
function primoDialogue() { const d = primoDialogueBase(); const a = primoAside(); if (a && d) d.line = a + d.line; return d; }
function primoPhotograph(note = 'IL PRIMO PHOTOGRAPHS THE FACES, NOT THE BODY.') {
  const f = $('event-flash'); if (f) { f.style.background = 'rgba(255,250,235,.9)'; f.classList.add('active'); setTimeout(() => { f.classList.remove('active'); f.style.background = ''; }, 90); }
  audio?.mechanicalTone(2400, 900, .05, 'square', .03); setTimeout(() => showToast(note), 300);
}
function setEarplugs(npc, on) {
  const holder = npc?.rig?.head || npc?.headPivot; if (!holder) return;
  if (!npc._plugs) { npc._plugs = [-1, 1].map(sd => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .022, 8), v7mat(0xd9661c, .8, { emissive: 0x2a0d00 })); if (npc.rig) m.position.set(sd * .1, .11, 0); else m.position.set(sd * .19, .19, .005); m.rotation.z = Math.PI / 2; holder.add(m); return m; }); }
  npc._plugs.forEach(m => m.visible = on);
}

// ---- Camera helpers for authored shots ----
const _aim = new THREE.Vector3();
function aimCamera(target, k = 1) {
  const eye = new THREE.Vector3(); camera.getWorldPosition(eye); _aim.copy(target).sub(eye);
  const yaw = Math.atan2(-_aim.x, -_aim.z), pitch = Math.atan2(_aim.y, Math.hypot(_aim.x, _aim.z));
  camera.rotation.order = 'YXZ';
  let dy = yaw - camera.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  camera.rotation.y += dy * k; camera.rotation.x += (pitch - camera.rotation.x) * k; camera.rotation.z *= 1 - k;
}
function setFov(f) { camera.fov = f; camera.updateProjectionMatrix(); }
// Walking on the ground, not along a rail: a person who has been standing first shifts their
// weight (about a fifth of a second, longer for the heavy and the old), then accelerates
// over the first steps, slows into a turn, and slows to a halt when told it is the last leg.
// While the body is still rising from a chair, nobody moves.
function walkNPC(n, tx, tz, speed, dt, last = false) {
  const p = n.object.position, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
  if (n.rig?.rise) { n.walking = false; n._v = 0; return false; }
  if (d < .05) { n.walking = false; return true; }
  const fresh = elapsed - (n._walkSeen ?? -9) > .35; n._walkSeen = elapsed;
  if (fresh) { n._v = 0; n._pre = (.2 + (n.rig?.gaitP?.pre || 0)); }
  let dy = Math.atan2(dx, dz) - n.object.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); n.object.rotation.y += dy * Math.min(1, dt * 5);
  if (n._pre > 0) { n._pre -= dt; n.walking = true; n.preStep = 1; return false; }
  n.preStep = 0;
  const turn = Math.max(.4, Math.cos(Math.min(Math.PI / 2, Math.abs(dy))));
  let want = speed * turn; if (last) want = Math.min(want, Math.sqrt(2 * 1.3 * d) + .08);
  n._v = Math.min(want, (n._v || 0) + 1.4 * dt); if (want < n._v) n._v = want;
  const st = Math.min(d, n._v * dt); p.x += dx / d * st; p.z += dz / d * st; n.walking = true;
  return false;
}
function turnNPC(n, tx, tz, dt, rate = 3) { let dy = Math.atan2(tx - n.object.position.x, tz - n.object.position.z) - n.object.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); n.object.rotation.y += dy * Math.min(1, dt * rate); }

// ---- The porch: he smokes under the lamp, closes the book, walks you in --------
const porch = { stage: 'smoke', t: 0, cig: 0, puffs: [], ember: null, first: null, book: null, door: null, glow: null };
function porchFirst() { if (!porch.first) porch.first = zones.road.interactables.find(i => i.isOpeningPrimo) || null; return porch.first; }
function buildPorchV8() {
  const g = zones.road.group;
  // A small iron table on the porch with the paperback face down, then face up.
  const tbl = new THREE.Group(); tbl.position.set(-1.25, 0, -6.05); g.add(tbl);
  const iron = v7mat(0x1b1c1b, .55, { metalness: .6 });
  const top = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .03, 20), iron); top.position.y = .72; tbl.add(top);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(.025, .04, .7, 8), iron); stem.position.y = .36; tbl.add(stem);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(.18, .2, .03, 12), iron); foot.position.y = .015; tbl.add(foot);
  const book = new THREE.Group(); book.position.set(0, .745, 0); book.rotation.y = .4; tbl.add(book);
  const page = new THREE.Mesh(new THREE.BoxGeometry(.24, .02, .17), v7mat(0xd9cfb8, 1)); book.add(page);
  const hinge = new THREE.Group(); hinge.position.set(-.12, .012, 0); book.add(hinge);
  const cover = new THREE.Mesh(new THREE.BoxGeometry(.12, .006, .175), v7mat(0x5a2614, .9)); cover.position.set(-.06, 0, 0); hinge.add(cover);
  const line = new THREE.Mesh(new THREE.PlaneGeometry(.09, .004), new THREE.MeshBasicMaterial({ color: 0x2a2620 })); line.rotation.x = -Math.PI / 2; line.position.set(.05, .0115, .02); book.add(line);
  porch.book = { group: book, hinge, world: new THREE.Vector3(-1.25, .76, -6.05) };
  // Warm light that will spill out when he opens the door.
  const spill = new THREE.SpotLight(0xffb066, 0, 14, .7, .6, 1.4); spill.position.set(0, 2.1, -8.6); spill.target.position.set(0, 0, -3.5); g.add(spill); g.add(spill.target); porch.spill = spill;
  for (let i = 0; i < 7; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xb0b4b8, transparent: true, opacity: 0, depthWrite: false })); g.add(sp); porch.puffs.push({ s: sp, life: 99 }); }
}
function updatePorchPrimo(dt = 1 / 60) {
  const n = porchFirst(); if (!n || !gameStarted) return;
  const _unused = 0, door = zones.road.interactables.find(i => i.destination === 'home');
  if (door && !storyFlags.has('primo-first-contact') && !door.v8locked) { door.v8locked = true; door.locked = true; door.prompt = '[ E ] HE IS STANDING BY THE DOOR. SPEAK TO HIM FIRST.'; }
  if (!porch.smoker) { porch.smoker = makeSmoker(n, zones.road.group); porch.ember = porch.smoker.ember; }
  updateSmoker(porch.smoker, dt);
  if (currentZone !== 'road' || storyFlags.has('porch-primo-gone')) return;
  const pp = currentPosition(), d = Math.hypot(pp.x - n.object.position.x, pp.z - n.object.position.z);
  if (!herLampLit(n)) {   // v67: nobody comes in past her in the dark: he will not begin until her lamp is lit
    n.porchOverride = true; porch.smoker.on = true; if (d < 11) turnNPC(n, pp.x, pp.z, dt, 2.5);
    if (d < 6 && playerInputEnabled() && elapsed > (porch.sentAt || -99) + 16) sendToSantella(); return;
  }
  if (porch.stage === 'smoke' || porch.stage === 'watch') {
    n.porchOverride = true; porch.smoker.on = true;
    if (d < 11) { porch.stage = 'watch'; turnNPC(n, pp.x, pp.z, dt, 2.5); }
    if (d < 3.6 && !n.talkedOnce && !storyScene && !dialogueOpen) startPorchScene(n);
    // Spoken to before the close-up began (E from a step away): go straight to the walk-in.
    if (n.talkedOnce && porch.stage !== 'book') porch.stage = 'talk';
  }
  if (porch.stage === 'talk' && n.talkedOnce && !dialogueOpen) { porch.stage = 'walk'; porch.t = 0; porch.smoker.on = false; if (n.rig) n.rig.pose = 'stand'; n.rightArm.rotation.x = 0; n.rightForearm.rotation.x = 0; }
  if (porch.stage === 'walk' && porch.t > 9 && !storyFlags.has('porch-primo-gone')) porchFirstGone(n, zones.road.interactables.find(i => i.destination === 'home'));
  if (porch.stage === 'walk') {
    porch.t += dt; n.porchOverride = true;
    { const z = n.object.position.z, gy = z > -7.15 ? 0 : z > -7.9 ? .56 : .5; n.object.position.y += (gy - n.object.position.y) * Math.min(1, dt * 10); }
    if (porch.t > .3) {
      // He opens the door while still walking, and is gone the moment he crosses the threshold.
      const p0 = n.object.position, toDoor = Math.hypot(p0.x, p0.z + 7.25);
      if (!porch.wp1) porch.wp1 = walkNPC(n, -1.95, -6.75, 1.25, dt);
      else if (!porch.wp2) porch.wp2 = walkNPC(n, 0, -7.55, 1.25, dt);
      else walkNPC(n, 0, -9.0, 1.25, dt);
      if (!porch.opened && porch.wp1 && toDoor < 1.6) { porch.opened = true; porch.openT = 0; audio?.doorCreak(); setTimeout(() => { laugh(); setTimeout(laugh, 380); }, 300); storyLine('IL PRIMO: Come in. They have been waiting longer than you have.'); }
      if (porch.opened) { porch.openT += dt; const k = Math.min(1, porch.openT / .6); if (door?.doorPivot) door.doorPivot.rotation.y = k * 1.45; porch.spill.intensity = k * 22; if (porch.hall) porch.hall.visible = true; }
      if (porch.opened && p0.z < -8.15) porchFirstGone(n, door);
    }
  }
}
function porchFirstGone(n, door) {
  n.object.visible = false; n.walking = false; porch.stage = 'gone'; storyFlags.add('porch-primo-gone');
  const ix = zones.road.interactables.indexOf(n); if (ix >= 0) zones.road.interactables.splice(ix, 1);
  if (door) { door.locked = false; door.openAngle = 1.45; if (door.doorPivot) door.doorPivot.rotation.y = 1.45; door.prompt = '[ E ] GO IN — THE FARMHOUSE'; }
  showToast('GO IN.');
}
const herLampLit = (n) => storyFlags.has('santella-road') || storyFlags.has('primo-first-contact') || n.talkedOnce;
function sendToSantella() {
  const first = !porch.sentAt; porch.sentAt = elapsed;
  storyLine(first ? 'IL PRIMO: (Without getting up.) You walked past her. Go back and light her lamp. Nobody comes into this house past her in the dark.' : 'IL PRIMO: Her lamp first. I will still be here.');
  if (padania) attend(padania.S.shrines.road.at.clone().setY(1.8), { dur: 2.6, fov: 30, tag: 'santella' });
}
function startPorchScene(n) {
  if (porch.sentAt) n.dialogue.line = n.dialogue.line.replace('You stopped for her. Most of them walk past.', 'You went back for her. Thank you.');
  porch.stage = 'book'; keys.clear();
  const save = { rx: camera.rotation.x, ry: camera.rotation.y };
  storyScene = { type: 'v8', t: 0, dur: 4.6, lines: [], i: 0, update(s, dt) {
    if (s.t < 2.6) aimCamera(porch.book.world, Math.min(1, dt * 2.6));
    else { const hp = new THREE.Vector3(); n.headPivot.getWorldPosition(hp); hp.y += .18; aimCamera(hp, Math.min(1, dt * 2.2)); }
    if (s.t > .6 && !s.l1) { s.l1 = true; storyLine('(Underlined, in pencil: “Become who you are.”)'); }
    if (s.t > 2.1 && s.t < 2.9) { n.porchOverride = true; if (n.rig) n.rig.pose = 'reach'; else { n.leftArm.rotation.x = -.9; n.leftForearm.rotation.x = -.5; } }
    if (s.t > 2.9 && n.rig?.pose === 'reach') n.rig.pose = 'stand';
    if (s.t > 2.6) { porch.book.hinge.rotation.z = -Math.min(1, (s.t - 2.6) / .4) * Math.PI; if (!s.snap) { s.snap = true; audio?.mechanicalNoise(.12, 1800, 1, .05); } }
    if (s.t > 3.0) { n.leftArm.rotation.x *= .9; n.leftForearm.rotation.x *= .9; }
    if (s.t >= s.dur) { storyScene = null; porch.stage = 'talk'; $('subtitle-wrap').classList.remove('visible'); if (!n.talkedOnce && !dialogueOpen) openDialogue(n); }
  }, skip(s) { s.t = s.dur - .01; } };
}

// ---- The farmhouse: the table looks up; he names them -------------------------
const welcome = { done: false, first: null, t: 0 };
function buildHomeFirstV8() {
  const T = storyRef.tableSeats, z = zones.home; if (!T) return;
  const n = makeNPC(z.group, T.top[0] + .2, T.top[1] - 2.95, 'The First', 0x1d2330, 1);
  n.isHomeFirst = true; n.object.rotation.y = 0; n.prompt = '[ E ] SPEAK — IL PRIMO'; n.object.visible = false;
  const ix = z.interactables.indexOf(n); if (ix >= 0) z.interactables.splice(ix, 1);
  welcome.first = n;
}
function updateWelcome(dt) {
  const n = welcome.first; if (!n) return;
  if (storyFlags.has('primo-gone')) { n.object.visible = false; return; }
  if (!welcome.done && currentZone === 'home' && storyFlags.has('porch-primo-gone')) {
    welcome.done = true; n.object.visible = true; if (!zones.home.interactables.includes(n)) zones.home.interactables.push(n);
    if (society?.introScene()) return;
    house.welcomeT = 6;
    const lines = ['IL PRIMO: This is Ines. Ottavio looks after the instruments. Franco works with meat. Pino knows the roads.', 'IL PRIMO: Anna cooks. Marta marks the beams. Gabri sits by the refrigerator. Sergio has opinions.', 'IL PRIMO: Dario remembers the prayers. Livia sings. Walter measures the places.', 'TOBIA: And you?', 'IL PRIMO: The First is enough. The guitar is on the table. Take your time.'];
    lines.forEach((l, i) => setTimeout(() => { if (!storyScene) storyLine(l); }, 900 + i * 3900));
    setTimeout(() => showToast('THE NAMES USED HERE. THEY MAKE THE TABLE EASIER TO SET.'), 900 + lines.length * 3900);
  }
  if (house.welcomeT > 0) house.welcomeT -= dt;
  if (false && welcome.done && n.object.visible && jobState.done.guitar && currentZone !== 'home') { n.object.visible = false; const ix = zones.home.interactables.indexOf(n); if (ix >= 0) zones.home.interactables.splice(ix, 1); }
}

// ---- The grave under the willow (v10 §7.5) -----------------------------------
const grave = { built: false, group: null, larvae: [], hand: null, jaw: null, case: null, head: null };
function buildGraveV8() {
  const g = new THREE.Group(); g.position.set(-21.5, 0, 19.9); g.visible = false; zones.road.group.add(g); grave.group = g;
  const soil = v7mat(0x231a12, 1), soilLt = v7mat(0x33261a, 1);
  const pit = new THREE.Mesh(new THREE.CircleGeometry(1, 28), v7mat(0x0d0a07, 1)); pit.scale.set(1.15, .55, 1); pit.rotation.x = -Math.PI / 2; pit.position.y = .012; g.add(pit);
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; const m = new THREE.Mesh(new THREE.SphereGeometry(.22 + Math.random() * .12, 8, 6), i % 2 ? soil : soilLt); m.position.set(Math.cos(a) * 1.25, .03, Math.sin(a) * .7); m.scale.y = .45; g.add(m); }
  const heap = new THREE.Mesh(new THREE.SphereGeometry(.7, 10, 7), soilLt); heap.scale.set(1, .4, .7); heap.position.set(1.9, .05, .3); g.add(heap);
  // The body, in grey cloth, lying east-west.
  const body = new THREE.Group(); body.position.y = .06; g.add(body);
  const linen = new THREE.MeshStandardMaterial({ map: stainCloth(fabricTexture('apron', 0x77756c), 7, 1.4), roughness: 1 });   // v46: the cloth has been on him
  const shroud = new THREE.Mesh(new THREE.CapsuleGeometry(.24, 1.25, 6, 14), linen); shroud.rotation.z = Math.PI / 2; shroud.scale.set(1, 1, .55); body.add(shroud);
  for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(new THREE.TorusGeometry(.24, .018, 5, 14, Math.PI), linen); f.position.set(-.6 + i * .15, .02, 0); f.rotation.y = Math.PI / 2; f.scale.set(1, .55, 1); body.add(f); }
  // v46: the cloth has split over the chest; under it, the colour of the meat in the slaughterhouse
  { const FMx = fleshMats(), tear = new THREE.Mesh(new THREE.SphereGeometry(.16, 14, 10), FMx.meat); tear.scale.set(1.6, .35, .7); tear.position.set(-.38, .1, .02); body.add(tear);
    for (let i = 0; i < 5; i++) { const rib = new THREE.Mesh(new THREE.TorusGeometry(.12, .008, 4, 12, Math.PI), FMx.bone); rib.position.set(-.5 + i * .06, .13, .02); rib.rotation.set(Math.PI / 2, Math.PI / 2, 0); rib.scale.set(1, .5, 1); body.add(rib); } }
  const FM = fleshMats(), flesh = FM.dead, dark = v7mat(0x2c261f, 1);   // v46: painted dead skin (js/flesh.js)
  const head = new THREE.Group(); head.position.set(-.92, .05, 0); head.scale.setScalar(.72); body.add(head); grave.head = head;   // v34: life size (about 22 cm crown to chin), and the one Dario asks for
  // v34: the head reads as a skull with the last of the skin on it, in profile as well as from above (the
  // face is +y, the crown -x, the chin +x): a long cranium, a brow ridge, deep orbits, the nasal opening,
  // cheekbones, the upper teeth and the jaw that has fallen open.
  const bone = FM.bone, hole = v7mat(0x0d0a08, 1);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(.15, 20, 14), bone); skull.scale.set(.84, 1.0, .8); skull.position.set(-.035, -.03, 0); head.add(skull);
  const skin = new THREE.Mesh(new THREE.SphereGeometry(.151, 16, 12, 0, Math.PI * 2, 0, Math.PI * .45), flesh); skin.scale.set(.84, 1.0, .8); skin.rotation.z = Math.PI * .5; skin.position.set(-.04, -.03, 0); head.add(skin);
  const brow = new THREE.Mesh(new THREE.CapsuleGeometry(.024, .13, 4, 8), bone); brow.rotation.x = Math.PI / 2; brow.position.set(-.035, .108, 0); brow.scale.set(1, 1, .8); head.add(brow);
  const socketL = new THREE.Mesh(new THREE.SphereGeometry(.036, 10, 8), hole); socketL.scale.set(1, .7, 1); socketL.position.set(.005, .11, .046); head.add(socketL); const socketR = socketL.clone(); socketR.position.z = -.046; head.add(socketR);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(.017, .04, 3), hole); nose.rotation.z = -Math.PI / 2; nose.position.set(.05, .118, 0); head.add(nose);
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(.058, 12, 9), bone); muzzle.scale.set(.8, .75, 1.15); muzzle.position.set(.06, .075, 0); head.add(muzzle);
  [-1, 1].forEach(sd => { const cheek = new THREE.Mesh(new THREE.SphereGeometry(.024, 8, 6), bone); cheek.position.set(.035, .09, sd * .075); head.add(cheek); });
  const jaw = new THREE.Group(); jaw.position.set(.06, .02, 0); head.add(jaw); grave.jaw = jaw;
  const jm = new THREE.Mesh(new THREE.SphereGeometry(.1, 12, 8, 0, Math.PI * 2, Math.PI * .5, Math.PI * .5), flesh); jm.rotation.z = -Math.PI / 2; jaw.add(jm);
  const tooth = v7mat(0xc9c2ae, .5), filling = v7mat(0x6e7270, .3, { metalness: .6 });
  for (let i = 0; i < 9; i++) { if (i === 6) continue; const tt = new THREE.Mesh(new THREE.BoxGeometry(.014, .02, .016), i > 5 ? filling : tooth); const a = -1.1 + i * .27; tt.position.set(.075 + Math.cos(a) * .015, .07, Math.sin(a) * .06); head.add(tt); }
  jaw.rotation.z = -.45;
  // The left hand outside the cloth, palm up: the pale scar inside the thumb.
  const hand = new THREE.Group(); hand.position.set(-.25, .1, .3); hand.rotation.y = -.3; body.add(hand); grave.hand = hand;
  const fore = new THREE.Mesh(new THREE.CapsuleGeometry(.045, .3, 4, 8), flesh); fore.rotation.z = Math.PI / 2; fore.position.x = .2; hand.add(fore);
  for (let i = 0; i < 4; i++) { const cut = new THREE.Mesh(new THREE.BoxGeometry(.004, .002, .05), v7mat(0x4a1f17, 1)); cut.position.set(.14 + i * .035, .045, 0); hand.add(cut); }
  // v63: the anatomical hand (js/anatomy.js), palm up, the fingers half closed the way a dead hand lies
  { const wr = new THREE.Group(); wr.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, -1, 0))); wr.position.x = .045; hand.add(wr); const H = anatomicalHand(wr, flesh, 1, 1, false); poseHand(H, 'relaxed', 1, 1, 1); H.fingers.forEach((f, i) => { f.base.rotation.x = .25 + i * .08; f.mid.rotation.x = .35 + i * .07; if (f.tip) f.tip.rotation.x = .25; }); }
  if (false) for (let i = 0; i < 4; i++) { const fg = new THREE.Mesh(new THREE.CapsuleGeometry(.011, .06, 3, 5), flesh); fg.rotation.z = Math.PI / 2; fg.position.set(-.09, .006, -.032 + i * .022); fg.rotation.y = (i - 1.5) * .08; hand.add(fg); }
  const scar = new THREE.Mesh(new THREE.BoxGeometry(.035, .003, .004), v7mat(0xe8dfcc, .6, { emissive: 0x2a2620 })); scar.position.set(-.03, .025, .06); scar.rotation.y = .8; hand.add(scar);
  const string = inkCurveTube([[.3, .05, -.02], [.18, .06, .02], [.05, .05, -.01], [-.04, .04, .03]], .0018, v7mat(0xb8b4a8, .2, { metalness: .9 })); hand.add(string);
  // Larvae in the folds.
  const lm = v7mat(0xe6e0cc, .6);
  for (let i = 0; i < 26; i++) { const l = new THREE.Mesh(new THREE.CapsuleGeometry(.006, .018, 3, 4), lm); l.rotation.z = Math.PI / 2; const base = new THREE.Vector3(-.7 + Math.random() * 1.3, .14 + Math.random() * .05, (Math.random() - .5) * .25); l.position.copy(base); body.add(l); grave.larvae.push({ m: l, base, ph: Math.random() * 6 }); }
  // The metal case under the body.
  const cs = new THREE.Mesh(new THREE.BoxGeometry(.32, .08, .22), M.rust); cs.position.set(.75, .03, -.35); g.add(cs); grave.case = cs;
  // A lantern hung in the willow: the frame for the whole scene.
  addLamp(zones.road.group, -21.2, 2.35, 18.9, { style: 'gothic', color: 0xffa95a, intensity: 2.2, distance: 7, flicker: .12, spot: { angle: .55, target: [-.2, -2.4, 1.0] } });
  addLightShaft(zones.road.group, new THREE.Vector3(-21.2, 2.2, 18.9), new THREE.Vector3(-21.45, 0, 19.9), .95, 0xffc58a, .03);
}
function startGraveScene() {
  grave.group.visible = true; keys.clear();
  const save = { pos: playerAnchor.position.clone(), rx: camera.rotation.x, ry: camera.rotation.y, fov: camera.fov };
  const gp = grave.group.position, W = (x, y, z) => new THREE.Vector3(gp.x + x, y, gp.z + z);
  const shots = [[0, W(0, 0, 0), 72], [5.5, W(-.25, .15, .3), 92], [10.5, W(-.88, .2, 0), 96], [15, W(.75, .05, -.35), 80]];
  audio?.setMuffle(true, 1.2); fear = Math.min(1, fear + .14);
  storyScene = { type: 'v8', t: 0, dur: 20.5, i: 0, lines: [[.6, '(The blade hits wood, then grey cloth.)'], [3.2, '(Larvae move in the folds. Bruises on the upper arms and throat, like the marks of many hands.)'], [6.2, '(Inside the left thumb, the same pale scar as yours. A short guitar string is caught in the sleeve.)'], [8.6, 'TOBIA: That is my hand.'], [11.2, '(The jaw has fallen open. One molar is missing. The others have grey fillings, like the tooth in your matchbox.)'], [14.0, 'TOBIA: I have not been here.'], [16.0, '(Under the body: a metal case. One name from 1977, and the word REMOVED.)']], update(s, dt) {
    playerAnchor.position.set(gp.x - .2, 0, gp.z + 1.15); camera.position.set(0, 1.3, 0);
    let shot = shots[0]; for (const sh of shots) if (s.t >= sh[0]) shot = sh;
    aimCamera(shot[1], Math.min(1, dt * 1.8)); setFov(THREE.MathUtils.lerp(camera.fov, shot[2], Math.min(1, dt * 1.2)));
    grave.larvae.forEach(l => { l.ph += dt * 3; l.m.position.set(l.base.x + Math.sin(l.ph) * .01, l.base.y, l.base.z + Math.cos(l.ph * .7) * .008); l.m.rotation.y = l.ph; });
    if (s.t > 8.5 && !s.flash1) { s.flash1 = true; flashFragment('nosebleed', 140); glitchPulse = 1; }
    if (s.t >= s.dur) endGraveScene(save);
  }, skip(s) { s.t = s.dur; } };
  setCinema(true);
}
function endGraveScene(save) {
  storyScene = null; setCinema(false); setFov(save.fov); audio?.setMuffle(false, 1.2); $('subtitle-wrap').classList.remove('visible');
  playerAnchor.position.copy(save.pos); camera.position.set(0, 1.63, 0); camera.rotation.set(save.rx, save.ry, 0); resetLook();
  journal.push({ id: 'grave-body', title: 'The Body Under the Willow', description: 'The grave held a body with my scar and my teeth. Four short healed cuts on the inside of the left forearm, evenly spaced. A guitar string in the sleeve. I have not been buried. I cannot make the two sentences agree.', kind: 'witness account', zone: 'road' }); updateJournalCount();
  storyFlags.add('grave-body-seen'); updateMissions();
}

// ---- v34: the head from the grave ---------------------------------------------------
// Not a prop: the head of the body Tobia dug up under the willow. It is lifted out of that grave,
// carried in his hands (visible in view), handed over, and stays wherever it is put.
const skullCarry = { state: 'grave', home: null, q: new THREE.Quaternion(), m: new THREE.Matrix4() };
function skullState() { return skullCarry.state; }
function skullWorld(v = new THREE.Vector3()) { return grave.head ? grave.head.getWorldPosition(v) : v; }
function liftSkull() {
  const h = grave.head; if (!h || skullCarry.state === 'held') return false;
  if (!skullCarry.home) skullCarry.home = { parent: h.parent, pos: h.position.clone(), rot: h.rotation.clone() };
  h.parent?.remove(h); camera.add(h);
  // low in the right of view, the face turned up toward Tobia, the jaw hanging
  h.position.set(.2, -.15, -.52);
  { // the face turned up toward Tobia, the crown away from him, tipped a little in the hand
    const Y = new THREE.Vector3(-.2, .35, .92).normalize(), X = new THREE.Vector3(.08, -.92, .36).normalize(), Z = new THREE.Vector3().crossVectors(X, Y).normalize(); X.crossVectors(Y, Z).normalize();
    h.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); }
  // this close the torch flattens it to a white blob: in the hands it takes the light the way the
  // hands would (a darker copy of each material, given back when it is set down)
  h.traverse(o => { if (o.isMesh) { o.castShadow = false; o.frustumCulled = false; if (!o.userData.mat0) { o.userData.mat0 = o.material; o.material = o.material.clone(); o.material.color.multiplyScalar(.32); } } });
  skullCarry.state = 'held'; audio?.mechanicalNoise(.25, 380, .8, .12, 0); return true;
}
function skullMaterials(h) { h.traverse(o => { if (o.isMesh && o.userData.mat0) { o.material.dispose(); o.material = o.userData.mat0; o.userData.mat0 = null; } }); }
function reburySkull() {
  const h = grave.head, H = skullCarry.home; if (!h || !H) return false; skullMaterials(h);
  h.parent?.remove(h); H.parent.add(h); h.position.copy(H.pos); h.rotation.copy(H.rot);
  h.traverse(o => { if (o.isMesh) o.castShadow = true; });
  skullCarry.state = 'grave'; return true;
}
// Put the head somewhere in the world: a point, facing a yaw (the face toward +yaw).
function placeSkull(parent, x, y, z, yaw = 0) {
  const h = grave.head; if (!h) return; skullMaterials(h); h.parent?.remove(h); parent.add(h);
  h.position.set(x, y, z); orientSkull(h, new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), 0);
  h.traverse(o => { if (o.isMesh) o.castShadow = true; }); skullCarry.state = 'placed';
}
// Face (the head's local +y) toward dir, crown (local -x) up, tipped back by tilt radians.
function orientSkull(h, dir, tilt = 0) {
  const Y = dir.clone().setY(0).normalize(), up = new THREE.Vector3(0, 1, 0);
  Y.applyAxisAngle(new THREE.Vector3().crossVectors(up, Y).normalize(), -tilt);
  const X = new THREE.Vector3(0, -1, 0).applyAxisAngle(new THREE.Vector3().crossVectors(up, dir.clone().setY(0).normalize()).normalize(), -tilt);
  const Z = new THREE.Vector3().crossVectors(X, Y);
  skullCarry.m.makeBasis(X, Y, Z); skullCarry.q.setFromRotationMatrix(skullCarry.m);
  const pq = new THREE.Quaternion(); h.parent?.getWorldQuaternion(pq); h.quaternion.copy(pq.invert().multiply(skullCarry.q));
}
// Two-handed holds, in the rig's anatomical angles [flexion, abduction, internal rotation, elbow, supination].
// (skullGive / skullHold / skullRaise live in ATTACK_POSES below.)
// The kiss. Almost no words; the camera stays still and lets it take its time.
// Beats (s): 0 the hand-over · 3.5 the hands · 9 the face, the lift · 13.5 the distance · 16.5 the
// kiss · 19.5 away · 21.5 back to Tobia's eyes · 25 play again.
function skullKiss(n, { onEnd } = {}) {
  const h = grave.head; if (!h || !n?.rig) { onEnd?.(); return false; }
  keys.clear();
  const save = { pos: playerAnchor.position.clone(), rx: camera.rotation.x, ry: camera.rotation.y, fov: camera.fov };
  const par = n.object.parent, o = n.object.position, me = playerAnchor.position;
  // he turns to Tobia if he is standing; a seated man keeps his chair
  if (!n.seated) n.object.rotation.y = Math.atan2(me.x - o.x, me.z - o.z);
  const yaw = n.object.rotation.y, fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), side = new THREE.Vector3(fwd.z, 0, -fwd.x);
  const start = new THREE.Vector3(); h.getWorldPosition(start);
  h.parent?.remove(h); par.add(h); par.worldToLocal(h.position.copy(start)); h.traverse(m => { if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; } });
  skullMaterials(h);
  // Tobia's torch goes off for the length of it: the room's own light, nothing pointed at him
  const torch = flashlight.intensity > 0; torchPower(false);
  skullCarry.state = 'dario';
  n.posed = true; n.forceEmo = { serene: .35, sad: .25 }; n.lookAt = null;
  const W = new THREE.Vector3(), mid = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), headW = new THREE.Vector3(), mouth = new THREE.Vector3(), tmp = new THREE.Vector3();
  const sm = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  const shotAt = (t) => {
    n.rig.head.getWorldPosition(headW);
    if (t < 3.5) return { pos: tmp.copy(o).addScaledVector(fwd, 1.25).setY(n.seated ? 1.38 : 1.55), look: W.copy(mid).lerp(headW, .45), fov: 50 };
    if (t < 9) return { pos: tmp.copy(mid).addScaledVector(side, .78).addScaledVector(fwd, .42).setY(mid.y + .08), look: mid, fov: 34 };
    if (t < 21.5) return { pos: tmp.copy(headW).addScaledVector(side, 1.05).addScaledVector(fwd, .2).setY(headW.y - .06), look: W.copy(headW).addScaledVector(fwd, .16).setY(headW.y - .07), fov: 27 };
    return { pos: tmp.copy(o).addScaledVector(fwd, 1.7).setY(1.6), look: W.copy(headW).setY(headW.y - .35), fov: 56 };
  };
  storyScene = { type: 'v8', t: 0, dur: 25, i: 0, skippable: true, quiet: true, lines: [[.9, '(Dario takes it from you with both hands.)']], update(s, dt) {
    const t = s.t;
    if (t > 4.6 && !s.hushed) { s.hushed = true; $('subtitle-wrap').classList.remove('visible'); }   // then nothing on screen but the picture
    // the arms: given → held at the chest → lifted to the face → lowered again
    if (t < 1.4) setAttackPose(n, 'skullGive', 'skullGive', 1);
    else if (t < 3.2) setAttackPose(n, 'skullGive', 'skullHold', sm((t - 1.4) / 1.8));
    else if (t < 9.5) setAttackPose(n, 'skullHold', 'skullHold', 1);
    else if (t < 13.5) setAttackPose(n, 'skullHold', 'skullRaise', sm((t - 9.5) / 4));
    else if (t < 20) setAttackPose(n, 'skullRaise', 'skullRaise', 1);
    else setAttackPose(n, 'skullRaise', 'skullHold', sm((t - 20) / 3.2));
    // the head sits on the palms; for the kiss it is brought the last few centimetres to the mouth
    const R = n.rig; R.arms[0].wr.getWorldPosition(a); R.arms[1].wr.getWorldPosition(b);
    mid.copy(a).add(b).multiplyScalar(.5).addScaledVector(fwd, .05); mid.y += .085;
    R.head.getWorldPosition(headW); mouth.copy(headW).addScaledVector(fwd, .2).setY(headW.y - .055);
    const kiss = t < 13.5 ? 0 : t < 16.5 ? .55 * sm((t - 13.5) / 2) : t < 19.5 ? .55 + .45 * sm((t - 16.5) / 1.6) : 1 - sm((t - 19.5) / 1.8);
    W.copy(mid).lerp(mouth, kiss);
    if (t < 1.4) { // out of Tobia's hands into his
      const e = sm(t / 1.4), cam = camera.getWorldPosition(tmp); W.lerpVectors(cam.addScaledVector(fwd, -.42).setY(cam.y - .3), W, e);
    }
    par.worldToLocal(h.position.copy(W));
    orientSkull(h, fwd.clone().negate(), .25 - kiss * .2);
    // where he looks: at it, then very near it; at the touch the eyes close
    R.lookW = 1; n.lookAt = mid.clone();
    R.eyesShut = t > 16.9 && t < 19.4 ? 1 : 0;
    if (R.anim) R.talk = 0;
    // the camera: three set-ups, held still; the cut is the only movement
    const sh = shotAt(t), cut = s.lastShot !== (t < 3.5 ? 0 : t < 9 ? 1 : t < 21.5 ? 2 : 3);
    s.lastShot = t < 3.5 ? 0 : t < 9 ? 1 : t < 21.5 ? 2 : 3;
    if (cut || !s.shot) s.shot = { pos: sh.pos.clone(), fov: sh.fov };
    playerAnchor.position.set(s.shot.pos.x, 0, s.shot.pos.z); camera.position.set(0, s.shot.pos.y, 0);
    aimCamera(sh.look, cut ? 1 : Math.min(1, dt * 2.2)); setFov(cut ? sh.fov : THREE.MathUtils.lerp(camera.fov, sh.fov, Math.min(1, dt * 2)));
    if (t >= s.dur) end();
  }, skip(s) { s.t = s.dur; } };
  setCinema(true);
  function end() {
    storyScene = null; setCinema(false); setFov(save.fov); $('subtitle-wrap').classList.remove('visible');
    playerAnchor.position.copy(save.pos); camera.position.set(0, 1.63, 0); camera.rotation.set(save.rx, save.ry, 0); resetLook();
    setAttackPose(n, null, null); n.rig.eyesShut = 0; n.posed = false; n.forceEmo = null; n.lookAt = null;
    torchPower(torch && flashlightOn);
    // he keeps it: set down in front of him, the face toward the room
    const g = n.object.getWorldPosition(new THREE.Vector3()), ts = currentZone === 'home' ? storyRef.tableSeats : null, T = ts ? { x: ts.top[0], z: ts.top[1], hw: .525, hd: 2.3, y: ts.topY } : null;
    if (T && Math.abs(g.x - T.x) < T.hw + .9 && Math.abs(g.z - T.z) < T.hd + .9) { const px = THREE.MathUtils.clamp(g.x, T.x - T.hw + .15, T.x + T.hw - .15), pz = THREE.MathUtils.clamp(g.z, T.z - T.hd + .15, T.z + T.hd - .15); placeSkull(par, ...par.worldToLocal(new THREE.Vector3(px, T.y + .075, pz)).toArray(), yaw + Math.PI); }
    else placeSkull(par, ...par.worldToLocal(g.clone().addScaledVector(fwd, .35).setY(.075)).toArray(), yaw);
    onEnd?.();
  }
  return true;
}

// ---- The church comes down: Crollo (v10 §8.12) --------------------------------
const crollo = { pieces: [], dust: [], extras: [], done: false };
function crolloReady() { return !crollo.done && storyRef.churchExt && storyFlags.has('service-seen'); }   // v70: it stands until the last service has been held in it, and comes down behind him when he walks out
function prepareCollapse() {
  const g = storyRef.churchExt; g.updateMatrixWorld(true); crollo.pieces = [];
  const add = (m, center) => {
    const rel = m.position.clone().sub(center), y = m.position.y, high = y > 4.2, tower = center.lengthSq() === 0 && Math.abs(m.position.x + 4.25) < 1.6 && m.position.z > 3;
    const delay = (tower ? .9 : 0) + Math.min(2.4, Math.max(0, (8 - y) * .2)) + Math.random() * .6;
    const to = new THREE.Vector3(center.x + rel.x * (high ? .55 : .92) + (tower ? 3 : 0), high ? -.5 + Math.random() * 1.0 : Math.max(.05, y * (.12 + Math.random() * .26)), center.z + rel.z * (high ? .6 : .95) + (tower ? -2.5 : 0));
    // no wall is left standing over the door, and no roof lies there in one sheet: the big ones go to pieces in the dust
    const box = new THREE.Box3().setFromObject(m), sz = box.getSize(new THREE.Vector3()), long = Math.max(sz.x, sz.y, sz.z);
    crollo.pieces.push({ m, slab: high && long > 2.6, from: m.position.clone(), rot: m.rotation.clone(), sc: m.scale.clone(), delay, high, to, spin: new THREE.Vector3((Math.random() - .5) * 1.4, (Math.random() - .5) * .6, (Math.random() - .5) * 1.4).multiplyScalar(!high && long > 3.5 ? .1 : 1), squash: high ? 1 : Math.min(.18 + Math.random() * .3, (.7 + Math.random() * .6) / Math.max(.1, sz.y)) });
  };
  g.children.forEach(m => { if (m.isMesh || m.isGroup) add(m, new THREE.Vector3()); });
  // The portal, rose window and lanterns belong to the road group: they come down with the front.
  const cg = g.position;
  zones.road.group.children.forEach(m => { if (m === g || m.isLight || !(m.isMesh || m.isGroup)) return; const p = m.position; if (p.x > cg.x - 7 && p.x < cg.x + 7 && p.z > cg.z + 6.5 && p.z < cg.z + 9.2 && p.y > .3) add(m, new THREE.Vector3(cg.x, 0, cg.z)); });
  // v70: walls do not lie down in one piece. Fifteen hundred stones and bricks come off them and bury what is left standing
  if (!crollo.rubble) {
    const n = lowFx ? 700 : 1500, geo = new THREE.DodecahedronGeometry(1, 0), im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ map: TEX.concrete, roughness: 1 }), n), c = new THREE.Color(), tint = [0x8d8a7e, 0x77705f, 0x6b4637, 0x7d5140, 0x9b9484, 0x55483c];
    im.frustumCulled = false; im.castShadow = im.receiveShadow = true; im.userData.noBatch = true; crollo.stones = [];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, r = Math.sqrt(Math.random()), x = Math.cos(a) * r * 8.6, z = Math.sin(a) * r * 9.4, heap = Math.pow(1 - r, .8) * 3.1 + Math.exp(-(((Math.abs(x) - 5.2) / 1.1) ** 2)) * .9 * (1 - r * .4), brick = i % 3 === 0, k = i < n * .12 ? .45 + Math.random() * .5 : .12 + Math.random() * .24;
      crollo.stones.push({ x: x + cg.x, z: z + cg.z, y: heap * (.35 + Math.random() * .65), x0: cg.x + x * .7, z0: cg.z + z * .75, y0: 3 + Math.random() * 5.5, d: .5 + Math.random() * 3.4, k: brick ? [.17, .08, .1] : [k, k * (.5 + Math.random() * .4), k * (.7 + Math.random() * .4)], r: [Math.random() * 6, Math.random() * 6, Math.random() * 6] });
      im.setColorAt(i, c.set(brick ? tint[2 + (i & 1)] : tint[i % 6]));
    }
    im.visible = false; zones.road.group.add(im); crollo.rubble = im;
  }
}
const RUBBLE = new THREE.Object3D();
function applyCollapse(t) {
  if (crollo.rubble) { crollo.rubble.visible = true; crollo.stones.forEach((s, i) => { const u = Math.max(0, t - s.d), y = Math.max(s.y, s.y0 - 4.2 * u * u), k = THREE.MathUtils.clamp((s.y0 - y) / Math.max(.1, s.y0 - s.y), 0, 1); RUBBLE.position.set(s.x0 + (s.x - s.x0) * k, y, s.z0 + (s.z - s.z0) * k); RUBBLE.rotation.set(s.r[0] + k * 5, s.r[1], s.r[2] + k * 3); const v = u > 0 ? 1 : 0; RUBBLE.scale.set(s.k[0] * v, s.k[1] * v, s.k[2] * v); RUBBLE.updateMatrix(); crollo.rubble.setMatrixAt(i, RUBBLE.matrix); }); crollo.rubble.instanceMatrix.needsUpdate = true; }
  crollo.pieces.forEach(p => {
    const k = THREE.MathUtils.clamp((t - p.delay) / (p.high ? 1.5 : 2.6), 0, 1), e = k * k * (3 - 2 * k), fall = p.high ? k * k : e;
    p.m.position.lerpVectors(p.from, p.to, fall);
    p.m.rotation.set(p.rot.x + p.spin.x * e, p.rot.y + p.spin.y * e, p.rot.z + p.spin.z * e);
    if (!p.high) p.m.scale.set(p.sc.x, p.sc.y * (1 - (1 - p.squash) * e), p.sc.z); else p.m.scale.copy(p.sc).multiplyScalar(1 - (p.slab ? .97 * fall * fall : .38 * fall));
  });
}
const crolloWitness = () => ['Ines', 'Walter', 'Dario', 'Marta', 'Anna', 'Sergio', 'Ottavio'].find(aliveP);
function startCrollo() {
  crollo.done = true; prepareCollapse(); keys.clear(); storyFlags.add('church-collapsing');
  const save = { pos: playerAnchor.position.clone(), rx: camera.rotation.x, ry: camera.rotation.y, fov: camera.fov };
  const g = zones.road.group, cg = storyRef.churchExt.position;
  const W = crolloWitness(), ines = W ? extraFigure(g, 40.3, -8.9, W, 0x52483d, 0) : null; if (ines) ines.object.rotation.y = Math.PI * 1.06;
  const ott = W !== 'Ottavio' && aliveP('Ottavio') ? extraFigure(g, 41.4, -7.9, 'Ottavio', 0x373735, 1) : null; if (ott) ott.object.rotation.y = Math.PI * 1.1;
  crollo.extras = [ines, ott].filter(Boolean); if (ines) setEarplugs(ines, true);
  for (let i = 0; i < 70; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xb8b2a4, transparent: true, opacity: 0, depthWrite: false })); s.position.set(cg.x + (Math.random() - .5) * 14, .5 + Math.random() * 3, cg.z + (Math.random() - .5) * 16); s.userData.v = new THREE.Vector3((Math.random() - .5) * 2.2, .5 + Math.random() * 1.4, Math.random() * 2.4); g.add(s); crollo.dust.push(s); }
  const target = new THREE.Vector3(cg.x - .6, 4.6, cg.z);
  storyRef.shedMeshes?.forEach(m => { if (storyFlags.has('shed-gone')) m.visible = false; });
  crollo.hidden = g.children.filter(o => o.userData.tree && o.visible && inChurchSightline(o.position.x, o.position.z)); crollo.hidden.forEach(o => o.visible = false);
  storyScene = { type: 'v8', t: 0, dur: 27, i: 0, lines: !W ? [[.8, '(Nobody else has come out to look.)'], [18, 'TOBIA: Somebody ought to have seen it.']] : [[.8, `(${W} has come up the road without a coat, and presses orange foam into both ears.)`], [16.2, ott ? '(Someone laughs once, and covers her mouth. Ottavio sits down in the road.)' : '(Someone laughs once, and covers her mouth.)'], [18.0, 'TOBIA: You knew it would come down.'], [20.0, W.toUpperCase() + ': He took out what was holding it. Years ago. A little every winter.'], [22.4, 'TOBIA: He isn’t here.'], [24.2, W.toUpperCase() + ': (too loud, because of the foam) No. He said after the last service. He was very exact about it.']], update(s, dt) {
    playerAnchor.position.set(38.4, 0, -4.6); camera.position.set(0, 1.5, 0); aimCamera(target, Math.min(1, dt * 2));
    const ct = s.t - 4; if (ct > 0) applyCollapse(ct);
    if (ct > 0 && !s.mute) { s.mute = true; audio?.setMuffle(true, .4); }
    setFov(THREE.MathUtils.lerp(camera.fov, ct > 0 && ct < 9 ? 90 : 72, Math.min(1, dt * .9)));
    if (ct > 1.2) crollo.dust.forEach(d => { d.position.addScaledVector(d.userData.v, dt * (ct < 6 ? 1 : .25)); const k = Math.min(1, (ct - 1.2) / 3); d.scale.setScalar(1 + ct * 1.4); d.material.opacity = Math.max(0, .5 * k - Math.max(0, ct - 14) * .05); });
    if (ct > 9 && !s.sound) { s.sound = true; audio?.setMuffle(false, .2); audio?.mechanicalNoise(6, 55, .6, .6); audio?.mechanicalNoise(3.5, 140, .8, .35, .3); audio?.killSting(); glitchPulse = 1.4; }
    if (ct > 9 && ct < 11) camera.rotation.z = (Math.random() - .5) * .03 * (11 - ct);
    if (s.t > 16.2 && !s.laugh) { s.laugh = true; laugh(); if (ott && ott.seated !== true) { ott.object.position.y = -.35; } }
    if (s.t > 25.2 && !s.photo) { s.photo = true; primoPhotograph('SOMEBODY HAS PHOTOGRAPHED THE DUST. NOBODY IN THE ROAD HAS A CAMERA.'); }
    if (s.t >= s.dur) endCrollo(save);
  }, skip(s) { s.t = s.dur; } };
  setCinema(true);
}
function endCrollo(save) {
  applyCollapse(99); crollo.dust.forEach(d => d.material.opacity = 0);
  crollo.extras.forEach(n => n.object.parent?.remove(n.object)); crollo.extras = []; (crollo.hidden || []).forEach(o => o.visible = true); crollo.hidden = [];
  storyScene = null; setCinema(false); setFov(save.fov); camera.rotation.z = 0; audio?.setMuffle(false, .5); $('subtitle-wrap').classList.remove('visible');
  playerAnchor.position.copy(save.pos); camera.position.set(0, 1.63, 0); camera.rotation.set(save.rx, save.ry, 0); resetLook();
  storyFlags.add('church-collapsed'); const W = crolloWitness();
  const d = zones.road.interactables.find(i => i.destination === 'church'); if (d) { d.locked = true; d.requiresFlag = 'the-church-stands'; d.blockedHint = 'The nave is full of its own roof.'; d.prompt = '[ E ] THE NAVE IS FULL OF ITS OWN ROOF'; }
  const g = zones.road.group, cg = storyRef.churchExt.position, silver = v7mat(0xbdbab2, .25, { metalness: .9 });
  for (let i = 0; i < 14; i++) { const ear = new THREE.Mesh(new THREE.TorusGeometry(.05, .016, 6, 12, Math.PI * 1.4), silver); ear.position.set(cg.x + (Math.random() - .5) * 5, .03, cg.z + 8.2 + Math.random() * 1.6); ear.rotation.set(-Math.PI / 2, 0, Math.random() * 6); g.add(ear); }
  addLook(g, cg.x, .4, cg.z + 8.8, 'Silver ears in the rubble', 'Ex-voto ears, the kind people nailed to the north wall to thank a saint for hearing them. Dozens, in the dust in front of the portal. Beyond them, the forest has not moved.', 3);
  journal.push({ id: 'crollo', title: 'Crollo', description: `The church came down inward. The image arrived first; the sound came four seconds later. ${W ? W + ' watched it with orange foam in both ears, and said he had been exact about it: after the last service.' : 'Nobody else came out to look.'} A flash went off at the edge of the field while the dust was still coming down. None of us had a camera.`, kind: 'witness account', zone: 'road' }); updateJournalCount();
  showToast('THE CHURCH IS A RUIN FOR THE REST OF THE NIGHT.'); updateMissions();
}

// ---- Gothic light: lamps and shafts that compose the frame ----------------------
function addGothicLampParts(root, iron, bulbMat, color) {
  // Scroll bracket from the wall, a hexagonal cage with a pointed spire and finial.
  const scroll = new THREE.Mesh(new THREE.TorusGeometry(.16, .014, 6, 20, Math.PI * 1.3), iron); scroll.position.set(0, .05, .2); scroll.rotation.y = Math.PI / 2; root.add(scroll);
  tubeBetween(root, [0, .2, 0], [0, .2, .42], .02, iron, 6);
  const cage = new THREE.Group(); cage.position.set(0, -.12, .42); root.add(cage);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const bar = new THREE.Mesh(new THREE.BoxGeometry(.018, .42, .018), iron); bar.position.set(Math.cos(a) * .12, 0, Math.sin(a) * .12); cage.add(bar); const arch = new THREE.Mesh(new THREE.TorusGeometry(.06, .007, 4, 10, Math.PI), iron); arch.position.set(Math.cos(a + Math.PI / 6) * .105, .15, Math.sin(a + Math.PI / 6) * .105); arch.rotation.y = -a - Math.PI / 6 + Math.PI / 2; cage.add(arch); }
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(.15, .13, .05, 6), iron); crown.position.y = .23; cage.add(crown);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(.15, .34, 6), iron); spire.position.y = .42; cage.add(spire);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(.03, 8, 6), iron); finial.position.y = .62; cage.add(finial);
  const spike = new THREE.Mesh(new THREE.ConeGeometry(.012, .1, 5), iron); spike.position.y = .69; cage.add(spike);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.11, .05, .08, 6), iron); base.position.y = -.24; cage.add(base);
  const drop = new THREE.Mesh(new THREE.ConeGeometry(.03, .1, 6), iron); drop.position.y = -.32; drop.rotation.x = Math.PI; cage.add(drop);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(.115, .115, .4, 6), new THREE.MeshStandardMaterial({ color: 0xfff1d0, emissive: color, emissiveIntensity: .5, transparent: true, opacity: .3, roughness: .15 })); cage.add(glass);
  const flame = new THREE.Mesh(new THREE.SphereGeometry(.035, 10, 8), bulbMat); flame.scale.y = 1.7; flame.position.y = -.02; cage.add(flame);
  root.userData.lightPos = new THREE.Vector3(0, -.14, .42);
}
function addCandelabra(group, x, z, h = 1.6, color = 0xffb066) {
  const root = new THREE.Group(); root.position.set(x, 0, z); group.add(root);
  const iron = v7mat(0x1b1c1b, .5, { metalness: .65 });
  root.add(new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(.22, 0), new THREE.Vector2(.2, .04), new THREE.Vector2(.05, .12), new THREE.Vector2(.03, h * .5), new THREE.Vector2(.06, h * .55), new THREE.Vector2(.025, h * .95), new THREE.Vector2(.04, h)], 12), iron));
  const wax = v7mat(0xe4dcc6, .7), fl = new THREE.MeshStandardMaterial({ color: 0x221a10, emissive: color, emissiveIntensity: 3 });
  [-1, 0, 1].forEach(s => { const arm = new THREE.Mesh(new THREE.TorusGeometry(.18, .012, 5, 14, Math.PI), iron); if (s) { arm.position.set(s * .18, h - .02, 0); arm.rotation.z = s > 0 ? Math.PI : 0; arm.scale.set(.5, .7, 1); root.add(arm); } const cx = s * .32, cy = h + (s ? .05 : .16); const cup = new THREE.Mesh(new THREE.CylinderGeometry(.04, .03, .04, 10), iron); cup.position.set(cx, cy, 0); root.add(cup); const c = new THREE.Mesh(new THREE.CylinderGeometry(.022, .024, .22, 10), wax); c.position.set(cx, cy + .13, 0); root.add(c); const f = new THREE.Mesh(new THREE.SphereGeometry(.018, 8, 6), fl); f.scale.y = 2; f.position.set(cx, cy + .27, 0); root.add(f); });
  const l = new THREE.PointLight(color, 3.2, 7, 1.8); l.position.set(0, h + .3, 0); root.add(l); lampFlickers.push({ light: l, base: 3.2, flicker: .14, bulb: fl, phase: Math.random() * 10 });
  return root;
}
function addLightShaft(group, from, to, radius, color = 0xffd9a0, opacity = .06) {
  const len = from.distanceTo(to);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity * 1.6 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vY = uv.y; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 uColor; uniform float uOpacity; varying vec3 vN; varying vec3 vV; varying float vY; void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), 2.2); float along = smoothstep(0.0, 0.35, vY) * smoothstep(1.0, 0.75, vY); gl_FragColor = vec4(uColor, uOpacity * f * along); }' });
  const m = new THREE.Mesh(new THREE.ConeGeometry(radius, len, 32, 1, true), mat);
  m.position.copy(from).add(to).multiplyScalar(.5); m.lookAt(to); m.rotateX(-Math.PI / 2); group.add(m);
  shafts.push({ m, base: opacity * 1.6, ph: Math.random() * 6, shader: true }); return m;
}
const shafts = []; let dressing = null;
// brick showing through the plaster at the foot of a wall: its upper edge is eaten away
function dampBrick(brick, seed) {
  const m = brick.clone(); m.transparent = true; m.map = brick.map.clone(); m.map.repeat?.set(13, .6); m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping; if (m.normalMap) { m.normalMap = m.normalMap.clone(); m.normalMap.repeat.set(13, .6); m.normalMap.wrapS = m.normalMap.wrapT = THREE.RepeatWrapping; }
  m.alphaMap = canvasTex(1024, 128, (c, w, h) => { let st = seed * 811 + 5000; const r = () => ((st = (st * 9301 + 49297) % 233280) / 233280); c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.filter = 'blur(1.5px)'; c.beginPath(); c.moveTo(0, h); let y = 60; for (let x = 0; x <= w; x += 9) { y = Math.max(12, Math.min(118, y + (r() - .5) * 30)); c.lineTo(x, y); } c.lineTo(w, h); c.fill(); });
  m.alphaMap.colorSpace = THREE.NoColorSpace; m.depthWrite = false; return m;
}
function buildLightingV8() {
  const R = zones.road.group;
  // The porch: the man under the lamp is the first frame of the game.
  buildPorchLanternV10(R);
  // The church portal: two lanterns and a cold shaft from the rose window.
  const cz = -25 + 7.5 + .45; [-1.75, 1.75].forEach(dx => addLamp(R, 37 + dx, 3.3, cz, { style: 'gothic', color: 0xffa860, intensity: 4.2, distance: 9, flicker: .09 }));
  addLightShaft(R, new THREE.Vector3(37, 3.1, cz + .2), new THREE.Vector3(37, 0, cz + 3.5), 1.5, 0xffb47a, .045);
  // The farmhouse.
  const T = storyRef.tableSeats, H = zones.home.group;
  if (T) {
    const ch = new THREE.Group(); ch.position.set(T.top[0], 2.55, T.top[1]); H.add(ch);
    const iron = v7mat(0x1b1c1b, .5, { metalness: .65 }); const ring = new THREE.Mesh(new THREE.TorusGeometry(.62, .018, 6, 36), iron); ring.rotation.x = Math.PI / 2; ch.add(ring);
    for (let i = 0; i < 4; i++) tubeBetween(ch, [Math.cos(i * Math.PI / 2) * .62, 0, Math.sin(i * Math.PI / 2) * .62], [0, .55, 0], .006, iron, 4);
    tubeBetween(ch, [0, .55, 0], [0, 1.2, 0], .01, iron, 4);
    const wax = v7mat(0xe4dcc6, .7), fl = new THREE.MeshStandardMaterial({ color: 0x221a10, emissive: 0xffa860, emissiveIntensity: 3 });
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const c = new THREE.Mesh(new THREE.CylinderGeometry(.018, .02, .14, 8), wax); c.position.set(Math.cos(a) * .62, .08, Math.sin(a) * .62); ch.add(c); const f = new THREE.Mesh(new THREE.SphereGeometry(.014, 6, 5), fl); f.scale.y = 2; f.position.set(Math.cos(a) * .62, .17, Math.sin(a) * .62); ch.add(f); }
    const cl = new THREE.PointLight(0xffc890, 15, 10, 1.6); cl.position.set(0, -.1, 0); ch.add(cl); lampFlickers.push({ light: cl, base: 15, flicker: .1, bulb: fl, phase: 1 });
    addLightShaft(H, new THREE.Vector3(T.top[0], 2.5, T.top[1]), new THREE.Vector3(T.top[0], .8, T.top[1]), 1.1, 0xffc890, .035);
  }
  // A single sconce beside the cracked plaster: the eye goes to the wall that talks.
  addLamp(H, -9.62, 2.0, -3.9, { style: 'gothic', rotY: Math.PI / 2, color: 0xff9a50, intensity: 2.4, distance: 5, flicker: .12 });
  // The nave: candelabra at the altar and a shaft from above, framing the rood.
  // v49: the candelabra stand beside the altar, not in the gap behind the altar table, so Tobia can walk round to the candles
  const C = zones.church.group; addCandelabra(C, -2.3, -14.4); addCandelabra(C, 2.3, -14.4);
  zones.church.solids.push({ minX: -2.45, maxX: -2.15, minZ: -14.55, maxZ: -14.25 }, { minX: 2.15, maxX: 2.45, minZ: -14.55, maxZ: -14.25 });
  raiseNave(zones.church, { box: worldBox, M, mat, TEX, canvasTex, look: addLook, shaft: addLightShaft, flicker: (o) => lampFlickers.push(o), rot: dampBrick });
  dressing = dressRooms(zones, { M, TEX, mat, canvasTex, box: worldBox, lamp: addLamp, shaft: addLightShaft, flicker: (o) => lampFlickers.push(o), chair: addWoodChair, shadows: !lowFx && !LOW_STRAIN });
  // The empty house: cold light through the broken window onto the newspapers.
  addLightShaft(zones.ruin.group, new THREE.Vector3(-7.6, 3.4, 4.2), new THREE.Vector3(-3.2, 0, 2.2), 1.2, 0xc8d0d4, .022);
}
function updateShafts(t) { shafts.forEach(s => { const v = s.base * (.82 + Math.sin(t * .0007 + s.ph) * .12 + (Math.random() < .01 ? -.2 : 0)); if (s.shader) s.m.material.uniforms.uOpacity.value = v; else s.m.material.opacity = v; }); }

// ---- v9: Il Primo wears the egtest rig (articulated hips, spine, neck, look-at, smoke) ----
function RIG_HAIR() { return { knot: 'knot', bald: 'bald', scarf: 'scarf', 'curls-short': 'curls', receding: 'receding', 'crop-bleached': 'bleach', 'bob-bleached': 'bob', long: 'long', 'long-curls': 'longcurls', 'fringe-eye': 'overeye', shaved: 'crop', scribble: 'short' }; }
function RIG_TOP() { return { cardigan: 'cardigan', turtleneck: 'knit', dress: 'knit', blazer: 'blazer', 'shirt-oversized': 'shirt', leather: 'leather', track: 'track', workjacket: 'work', tee: 'tee', 'tee-long': 'teelong', longcoat: 'coat', cassock: 'cassock' }; }
function RIG_FEMALE() { return ['ines', 'anna', 'marta', 'livia', 'the widow']; }
function rigSpec(npc) {
  const P = npc.persona, L = P.look, key = personaKey(npc);
  const skin = new THREE.Color(L.skin).lerp(new THREE.Color(0xd8c0a8), .45).getHex();
  return { label: (npc.displayName || npc.name).toUpperCase(), h: 1.74 * (L.height || 1), w: L.heft || 1, skin, hair: [RIG_HAIR()[L.hair] || 'short', L.hairColor, L.roots], top: [L.coat, RIG_TOP()[L.garment] || 'shirt', L.under ?? 0xcfccc2], legs: L.legs ?? 0x2a2a2a, shoes: L.shoes ?? 0x1a1a1a, skirt: L.garment === 'dress' ? L.coat : undefined, female: RIG_FEMALE().includes(key), heavy: (L.heft || 1) > 1.15, earring: false, f0: 120 };
}
function attachRig(npc) {
  const first = personaKey(npc) === 'the first';
  const P = first ? makePerson('first') : makePerson(personaKey(npc).replace(/\s+/g, '_'), rigSpec(npc)), root = npc.object;
  const sub = SUBCULTURE[personaKey(npc)] || {}, base = first ? { extras: [] } : npc.persona.look;
  const X = { ...base, back: sub.back ?? base.back, extras: [...(base.extras || []), ...(sub.extras || [])] };
  const leather = first || sub.leather; if (first) perfectoOpen(P, fabricTexture('cotton', 0xefebe3)); else if (leather) leatherJacket(P);
  personalize(P, X, { fabric: leather ? null : fabricTexture, print: printTexture, tattoo: tattooTexture });
  if (leather && !first) { const pm = P.leather.clone(); pm.map = printTexture(null, 0x0b0b0b, 'spike'); P.chestMesh.material = pm; }
  if (leather && !first && (P.trousers || P.legs[0].th.children[0])?.material) { const lm = (P.trousers || P.legs[0].th.children[0]).material; lm.map = fabricTexture('denim', 0x15161a); lm.color.setHex(0xffffff); lm.needsUpdate = true; }
  applyCorruption(npc, P); faceShadows(P);
  root.children.forEach(c => { c.visible = false; });
  P.root.scale.set(1.06 / (root.scale.x || 1), 1.06 / (root.scale.y || 1), 1.06 / (root.scale.z || 1));
  root.add(P.root); P.look = 'cam'; P.lookW = 0; npc.rig = P; npc.radius = Math.max(npc.radius || 0, 3.2); (attachRig.list || (attachRig.list = [])).push(npc);
  P.idle = (R, t, dt) => rigIdle(npc, R, t, dt);
}
// Habits on the articulated body, run inside the rig's own update.
// Habits on the articulated body, run inside the rig's own update (v27: anatomical angles —
// shoulder flexion / abduction / internal rotation, elbow flexion, forearm supination, wrist —
// inside normal ranges of motion; the rig clamps them again afterwards).
// arms crossed under the chest: upper arms near vertical and slightly forward, forearms level and stacked
// (the left one in front), each hand resting at the opposite elbow. Solved so the forearm is horizontal
// (shoulder flexion + elbow flexion under internal rotation) and clears the front of the torso.
const FOLD = [[32, -5, 84, 90, -.3], [40, -5, 81, 94, -.3]];
function rigIdle(n, R, t, dt) {
  const tic = n.persona?.tic, scripted = n.posed || (storyScene && storyScene.type !== 'hold'), s = t + n.phase;
  if (n.raiseK) R.arms.forEach((a, i) => { const q = armAngles(i, 160 * n.raiseK, 25 * n.raiseK, 0, 15, .3, 0); a.sh.rotation.set(q.shX, q.shY, q.shZ); a.el.rotation.x = q.elX; });
  if (scripted || n.porchOverride) { R.habW = 0; return; }
  // v28.1: a habit is let go of, and taken up again, over a moment: it fades out when the person starts
  // to gesture, walk or stand, instead of vanishing in one frame and snapping the arms to rest.
  R.habW = Math.max(0, Math.min(1, (R.habW ?? 1) + ((R.walking || R.rise || R.gesturing) ? -dt * 3 : dt * 1.5)));
  if (R.habW <= .001) return; const HW = R.habW * R.habW * (3 - 2 * R.habW);
  const cyc = (period, dur) => { const c = (s % period + period) % period; return c < dur ? Math.sin(c / dur * Math.PI) : 0; };
  const A = R.arms;
  // set an arm from anatomical angles, blended by k against what the rig already holds
  const arm = (i, f, ab, r, e, sup = -.15, w = 0, k = 1, shape) => { k *= HW; const q = armAngles(i, f, ab, r, e, sup, w), a = A[i], L = (x, y) => x + (y - x) * k; a.sh.rotation.x = L(a.sh.rotation.x, q.shX); a.sh.rotation.z = L(a.sh.rotation.z, q.shZ); a.sh.rotation.y = L(a.sh.rotation.y, q.shY); a.el.rotation.x = L(a.el.rotation.x, q.elX); a.wr.rotation.y = L(a.wr.rotation.y, q.wrY); a.wr.rotation.x = L(a.wr.rotation.x, q.wrX); if (shape && a.H) R.idleShape[i] = { shape, w: k }; };
  if ((tic === 'fold' || tic === 'arms') && !n.seated) {
    // arms crossed over the lower chest: the forearms horizontal, one over the other, hands at the opposite elbow
    const br = Math.sin(s * 1.3) * 1.2, F = n.foldArgs || FOLD; arm(0, F[0][0] + br, F[0][1], F[0][2], F[0][3], F[0][4], 0, 1, 'relaxed'); arm(1, F[1][0] + br, F[1][1], F[1][2], F[1][3], F[1][4], 0, 1, 'relaxed');
  }
  switch (tic) {
    case 'tap': { const k = cyc(5, .9); if (k) { arm(1, 25, 8, 20, 92, -.85, 12, k, 'open'); A[1].wr.rotation.x += Math.max(0, Math.sin(s * 13)) * .14 * k; } break; }
    case 'wipe': { const k = cyc(6, 2.4); if (k) { const r = Math.sin(s * 8) * 7; arm(0, 18 + r * .4, -8, 34, 72 + r, 0, 0, k, 'open'); arm(1, 18 - r * .4, -8, 34, 72 - r, 0, 0, k, 'open'); } break; }
    case 'stir': { const c = s * 2.6; arm(1, 34 + Math.sin(c) * 6, 12 + Math.cos(c) * 6, 22, 86, -.2, 0, 1, 'grip'); break; }
    case 'carve': { const k = cyc(4, 2.5); arm(1, 30, 6, 30, 100 + Math.sin(s * 11) * 5 * k, -.3, 0, 1, 'grip'); arm(0, 26, -4, 36, 94, -.7, 0, 1, 'open'); break; }
    case 'cross': {
      // the sign of the cross with the right hand: forehead, breast, left shoulder, right shoulder
      const P = 9, c = ((s % P) + P) % P, u = c / 2.4; if (u < 1) {
        const K = [[0, 2, 5, 0, 10], [75, -18, 42, 142], [36, -12, 46, 124], [50, -30, 58, 132], [46, -4, 34, 138], [2, 5, 0, 10]];
        const seg = Math.min(4, Math.floor(u * 5)), f = (u * 5) - seg, e = f * f * (3 - 2 * f), a0 = K[seg], a1 = K[seg + 1], L = (x, y) => x + (y - x) * e;
        arm(0, L(a0[0], a1[0]), L(a0[1], a1[1]), L(a0[2], a1[2]), L(a0[3], a1[3]), -.6, 0, 1, 'open');
      } break;
    }
    case 'measure': {
      // Walter sizes things up: palms facing, hands apart showing a length; now and then he
      // sights along his outstretched arm with the thumb up, the way builders estimate.
      if (n.seated) break; const P = 14, c = ((s % P) + P) % P;
      if (c < 4) { const k = Math.sin(Math.min(1, c / 4) * Math.PI), gap = 6 + Math.sin(c * 1.7) * 4; arm(0, 32, gap, 14, 86, 0, 4, k, 'open'); arm(1, 32, gap, 14, 86, 0, 4, k, 'open'); R.look = R.arms[1].wr.getWorldPosition(rigIdle.v || (rigIdle.v = new THREE.Vector3())); R.lookW = k; }
      else if (c > 7 && c < 9.6) { const k = Math.sin((c - 7) / 2.6 * Math.PI); arm(1, 86, 12, 0, 6, -.05, 10, k, 'fist'); R.headTilt = -.12 * k; }
      else if (R.look === rigIdle.v) R.look = 'cam';
      break;
    }
    case 'keys': { const k = cyc(5, 1.4); if (k) { arm(1, 12, 10, 10, 62 + Math.sin(s * 15) * 4, -.2, 0, k, 'grip'); } break; }
    case 'hum': R.headTilt = Math.sin(s * 1.9) * .12; break;
    case 'glance': { const k = cyc(5.5, 1.4); if (k > .3) { R.look = rigIdle.fridge || (rigIdle.fridge = new THREE.Vector3(-6, 1.2, -8.3)); R.lookW = 1; } else if (R.look === rigIdle.fridge) R.look = 'cam'; break; }
  }
}
// What each person feels, as a blend of Ekman's emotions: their temperament, how they stand
// with Tobia (society trust / grievance / fear), and what has just happened in the house.
const EMO_BASE = { ines: { serene: .4 }, ottavio: { sad: .2 }, anna: { sad: .35 }, dario: { serene: .3, contempt: .15 }, sergio: { sad: .3 }, marta: { serene: .2 }, pino: {}, gabri: { fear: .25 }, walter: { contempt: .15 }, livia: { serene: .25, joy: .1 }, franco: { anger: .2, contempt: .2 }, 'the first': { serene: .5, contempt: .12 } };
function emotionFor(n) {
  const k = personaKey(n), e = { ...(EMO_BASE[k] || {}) }, add = (x, v) => { e[x] = Math.min(1, (e[x] || 0) + v); };
  const r = society?.S?.rel?.[k === 'the first' ? 'primo' : k];
  if (r) { if (r.grievance > .5) { add('anger', Math.min(.7, r.grievance * .22)); add('contempt', Math.min(.3, r.grievance * .08)); } if (r.fear > .2) add('fear', Math.min(.8, r.fear * .45)); if (r.trust > 1) add('joy', Math.min(.35, (r.trust - 1) * .3)); }
  if (n.hunting) { add('anger', .5); e.joy = 0; }
  const since = elapsed - (tragedy.lastAt ?? -999); if (since < 150 && k !== 'the first') add('sad', .45 * (1 - since / 150));
  if (society?.distort > .2 && k !== 'the first') add('disgust', .25);
  if (n.talkMood && n.talkT > 0) add(n.talkMood, .45);
  if (k === 'the first' && since < 150) add('joy', .3 * (1 - since / 150)); // he likes to watch it happen
  return e;
}
function driveRig(n, t, dt) {
  const P = n.rig; if (P._frame === renderer.info.render.frame) return; P._frame = renderer.info.render.frame;
  const cam = driveRig.v || (driveRig.v = new THREE.Vector3()); camera.getWorldPosition(cam);
  P.surfaces = surfacesNear(n.object);
  P.parentYaw = n.object.rotation.y; P.styleKey = P.styleKey || (personaKey(n) === 'the first' ? 'first' : personaKey(n)); P.emo = n.forceEmo || emotionFor(n);
  P.extWalk = P.extWalk || { on: false, dist: 0 }; P.extWalk.pre = !!(n.walking && n.preStep);
  { // ground actually covered this frame, in the rig's own units (teleports are not steps). v27: a body
    // that is being moved walks, whoever moved it and whatever flag they set (Gabri used to glide).
    const o = n.object.position, L = P._lastPos || (P._lastPos = o.clone()), d = Math.hypot(o.x - L.x, o.z - L.z), carried = d > .002 && d < .5 && !n.posed && !n.seated;
    P._movedT = carried ? .25 : Math.max(0, (P._movedT || 0) - dt);
    P.extWalk.on = !!n.walking || P._movedT > 0;
    if ((n.walking || carried) && d < .5) { const sz = P._sz || (P._sz = Math.max(.3, P.root.getWorldScale(new THREE.Vector3()).z)); P.extWalk.dist += d / sz; }
    L.copy(o);
  }
  const tic = n.persona?.tic, key = personaKey(n);
  if (key !== 'the first' || !n.porchOverride) {
    if (n.seated) { P.pose = tic === 'lean' ? 'lean' : 'sit'; if (!n.posed) n.object.position.y = 0; }
    else if (P.pose === 'sit' || P.pose === 'lean' || P.pose === 'fold') P.pose = 'stand';
  }
  const wp = driveRig.w || (driveRig.w = new THREE.Vector3()); n.object.getWorldPosition(wp); const d = wp.distanceTo(cam);
  const gz = n.persona?.gaze, shy = gz === 'avoid' ? 0 : gz === 'away' ? .3 : gz === 'down' || gz === 'hands' ? .45 : 1;
  let want = n.posed ? 0 : n.walking ? .25 : (d < 7 ? 1 : d < 14 ? .5 : 0) * shy;
  if (house.welcomeT > 0 && currentZone === 'home') want = 1;
  const m = house.moment?.speakers?.includes(n) ? house.moment.speakers.find(x => x !== n) : null;
  if (m?.rig) { P.look = m.rig.head.getWorldPosition(new THREE.Vector3()); want = 1; } else if (P.look !== rigIdle.fridge) P.look = 'cam';
  { const sg = society?.gazeFor(n); if (sg != null && !n.posed) { want = sg; if (P.look !== 'cam' && sg > 0) P.look = 'cam'; } }
  if (n.lookAt) { P.look = n.lookAt; want = 1; }
  if ((n.stareUntil || 0) > elapsed && !n.posed) { P.look = 'cam'; want = 1; }
  P.lookW += (want - P.lookW) * Math.min(1, dt * 2.5);
  if (n.talkT > 0) { P.talk = Math.max(P.talk, n.talkT); n.talkT -= dt; }
  // v29: a hand that holds something (a cigarette, a knife, a wrench, a cup) keeps its grip and stays out of
  // speech gestures; an arm driven by a scene (a threat, a strike) is posed after the rig, then smoothed
  P.holdArm = n.smoker?.on ? 1 : n.wielding ? 0 : -1; P.holdShape = n.wielding ? (['knife', 'cleaver', 'wrench', 'burin'].includes(n.wielding.userData.kind) ? 'hold' : 'grip') : 'ring';
  updatePerson(P, dt, t * .001, cam);
  if (n.smoker?.on) smokerArm(n.smoker);
  if (n.armPose) n.armPose(P, dt); if (n.bodyPose) n.bodyPose(P, dt);
  settleArms(P, dt);
  if (n.smoker?.on) smokerCig(n.smoker);
}
function updateRigs(dt, t) { (attachRig.list || []).forEach(n => { if (!n.object.visible || !n.object.parent || !isVisibleChain(n.object)) return; driveRig(n, t, dt); }); }

// ---- v8 tick ----
function v8Tick(dt, t) {
  updateSmears(t); updateTension(dt);
  // The forest car is not optional: once the dark room is searched, Il Primo takes you there
  // the next time you enter the slaughterhouse, whatever you said to him.
  // v46: with the car cut, the forest is counted as done the moment the dark room is.
  if (CUT.forestCar && storyFlags.has('darkroom-cleared') && !storyFlags.has('escaped-forest')) { pendingCar = false; storyFlags.add('car-invited'); storyFlags.add('car-called'); storyFlags.add('escaped-forest'); updateMissions(); }
  if (!CUT.forestCar && gameStarted && !gameEnded && currentZone === 'abattoir' && storyFlags.has('darkroom-cleared') && !storyFlags.has('car-invited') && !storyFlags.has('car-called') && !storyScene && !dialogueOpen) {
    storyFlags.add('car-called'); storyLine('IL PRIMO: Not here. Come outside. The car is warm.'); setTimeout(() => { if (!storyFlags.has('car-invited')) pendingCar = true; }, 3600);
  }
  updateRigs(dt, t); updateShafts(t); updateWelcome(dt); updateDresser(dt);
  if (gameStarted && !gameEnded && currentZone === 'road' && (!storyScene || storyScene.type === 'hold') && !dialogueOpen && !bench && crolloReady()) { cancelHold(); startCrollo(); }
}
// An old hurricane oil lantern on an iron hook beside the door: a soft halo, a wide
// penumbra, light that falls off instead of ending in a cone.
function buildPorchLanternV10(R) {
  const g = new THREE.Group(); g.position.set(1.05, 2.5, -8.05); R.add(g);
  const iron = v7mat(0x1b1c1b, .5, { metalness: .65 }), tin = v7mat(0x3a3426, .55, { metalness: .5 }), rust = M.rust;
  tubeBetween(g, [0, .42, -.2], [0, .42, .12], .014, iron, 6);
  const scroll = new THREE.Mesh(new THREE.TorusGeometry(.09, .01, 5, 16, Math.PI * 1.4), iron); scroll.position.set(0, .34, -.12); scroll.rotation.y = Math.PI / 2; g.add(scroll);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(.025, .006, 5, 10, Math.PI * 1.5), iron); hook.position.set(0, .4, .12); g.add(hook);
  const L = new THREE.Group(); L.position.set(0, .14, .12); g.add(L); porch.lantern = L;
  const bail = new THREE.Mesh(new THREE.TorusGeometry(.085, .005, 4, 18, Math.PI), iron); bail.position.y = .2; L.add(bail);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(.04, .075, .06, 14), tin); cap.position.y = .13; L.add(cap);
  const vent = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .04, 10), tin); vent.position.y = .18; L.add(vent);
  const globe = new THREE.Mesh(new THREE.SphereGeometry(.075, 18, 14), new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffb060, emissiveIntensity: .9, transparent: true, opacity: .55, roughness: .1 })); globe.scale.y = 1.35; L.add(globe);
  for (let i = 0; i < 4; i++) { const w = new THREE.Mesh(new THREE.TorusGeometry(.08, .004, 4, 20, Math.PI), iron); w.rotation.y = i * Math.PI / 4; w.scale.y = 1.4; L.add(w); }
  const flame = new THREE.Mesh(new THREE.SphereGeometry(.016, 8, 6), new THREE.MeshStandardMaterial({ color: 0x221a10, emissive: 0xffc070, emissiveIntensity: 4 })); flame.scale.y = 2.2; L.add(flame);
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(.08, .085, .07, 16), rust); tank.position.y = -.13; L.add(tank);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xffb466, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false })); halo.scale.set(2.2, 2.2, 1); L.add(halo);
  const halo2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xffcf8a, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false })); halo2.scale.set(.45, .55, 1); L.add(halo2);
  const pl = new THREE.PointLight(0xffa860, 9, 8, 2); L.add(pl);
  const sp = new THREE.SpotLight(0xffb06a, 16, 12, 1.05, 1.0, 2); sp.position.set(0, .05, 0); sp.target.position.set(-1.6, -2.6, 2.6); L.add(sp); L.add(sp.target);
  sp.castShadow = !lowFx; if (sp.castShadow) { sp.shadow.mapSize.set(1024, 1024); sp.shadow.radius = 6; sp.shadow.bias = -.0015; sp.shadow.normalBias = .04; }
  lampFlickers.push({ light: pl, base: 9, flicker: .08, bulb: flame.material, phase: 2 }); lampFlickers.push({ light: sp, base: 16, flicker: .06, bulb: flame.material, phase: 2 });
  porch.halo = [halo, halo2];
  // Contre-jour: a hard warm kicker from behind and above the place he stands, so that on the
  // whole lane he is the one lit thing — an outline of leather and smoke against the dark house.
  const rim = new THREE.SpotLight(0xffc890, 95, 10, .34, .75, 1.6); rim.position.set(-3.0, 3.3, -8.3); rim.target.position.set(-2.15, 1.25, -5.45); R.add(rim); R.add(rim.target);
  rim.castShadow = !lowFx; if (rim.castShadow) { rim.shadow.mapSize.set(1024, 1024); rim.shadow.radius = 4; rim.shadow.bias = -.0015; rim.shadow.normalBias = .04; }
  const rim2 = new THREE.SpotLight(0xfff0d8, 40, 9, .3, .9, 1.8); rim2.position.set(-1.2, 2.9, -8.2); rim2.target.position.set(-2.15, 1.5, -5.45); R.add(rim2); R.add(rim2.target);
  porch.rim = [rim, rim2];
}
// The hall behind the front door: a real opening, warm and narrow, that he walks into.
function buildHallV10(R) {
  const h = new THREE.Group(); h.visible = false; R.add(h); porch.hall = h;
  const plaster = v7mat(0x8a7a62, 1, { map: TEX.plaster }), boards = v7mat(0x4a3a2a, 1, { map: TEX.wood });
  addBox(h, 0, .48, -9.9, 2.0, .04, 2.6, boards);
  addBox(h, -1.0, 1.6, -9.9, .08, 2.3, 2.6, plaster); addBox(h, 1.0, 1.6, -9.9, .08, 2.3, 2.6, plaster);
  addBox(h, 0, 1.6, -11.2, 2.0, 2.3, .08, plaster); addBox(h, 0, 2.74, -9.9, 2.0, .06, 2.6, boards);
  const frame = new THREE.Mesh(new THREE.PlaneGeometry(.5, .7), new THREE.MeshStandardMaterial({ color: 0x2a2620, roughness: .9 })); frame.position.set(.5, 1.75, -11.14); h.add(frame);
  addBox(h, -.7, 1.5, -10.9, .04, 1.9, .04, M.darkWood); for (const y of [2.2, 2.3]) addBox(h, -.7, y, -10.9, .3, .03, .03, M.darkWood);
  const coat = new THREE.Mesh(new THREE.CapsuleGeometry(.12, .5, 4, 8), v7mat(0x2a2620, 1)); coat.position.set(-.62, 1.85, -10.86); h.add(coat);
  const bulb = new THREE.PointLight(0xffa860, 18, 7, 2); bulb.position.set(0, 2.5, -10.2); h.add(bulb); lampFlickers.push({ light: bulb, base: 18, flicker: .05, bulb: new THREE.MeshStandardMaterial(), phase: 4 });
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xffa860, transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false })); glow.position.set(0, 2.45, -10.2); glow.scale.set(1.2, 1.2, 1); h.add(glow);
}
function buildV8World() {
  buildHallV10(zones.road.group);
  buildPorchV8(); buildHomeFirstV8(); buildGraveV8(); buildLightingV8();
}

// =============================================================================
// v12 — the Attendant (v10 §5.7), the nosebleed trail, the vinyl intro, the
// smoker, the apocalypse coda, motifs and posters.
// =============================================================================

// ---- The house's logo, tintable -------------------------------------------------
// The house's logo: assets/epi logo.png. On load it is trimmed to its strokes and turned pure
// white, and every <img data-logo> on the page is given that white, trimmed version.
function epiLogo() {
  if (epiLogo.img) return epiLogo.img;
  const i = new Image(); epiLogo.img = i; epiLogo.cbs = [];
  i.addEventListener('load', () => {
    try {
      const W = i.naturalWidth, H = i.naturalHeight, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(i, 0, 0);
      const d = g.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = 0, y1 = 0;
      for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (d[(y * W + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      const pad = Math.round(Math.max(W, H) * .01); x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(W - 1, x1 + pad); y1 = Math.min(H - 1, y1 + pad);
      const tw = x1 - x0 + 1, th = y1 - y0 + 1, wc = document.createElement('canvas'); wc.width = tw; wc.height = th; const wg = wc.getContext('2d');
      wg.drawImage(i, x0, y0, tw, th, 0, 0, tw, th); wg.globalCompositeOperation = 'source-in'; wg.fillStyle = '#ffffff'; wg.fillRect(0, 0, tw, th);
      epiLogo.white = wc; epiLogo.aspect = th / tw;
      const url = wc.toDataURL('image/png'); document.querySelectorAll('img[data-logo]').forEach(im => { im.src = url; im.classList.add('ready'); });
    } catch (e) { console.warn('Logo could not be prepared:', e); }
    epiLogo.cbs.forEach(f => f());
  });
  i.src = './assets/epi%20logo.png'; return i;
}
function whenLogo(fn) { epiLogo(); if (epiLogo.white) fn(); else epiLogo.cbs.push(fn); }
// Draw the logo tinted, fitted inside the box (x, y, w, h) without distortion.
function drawLogo(ctx, x, y, w, h, color = '#ffffff', alpha = 1) {
  epiLogo(); const src = epiLogo.white; if (!src) return false;
  const a = epiLogo.aspect, fw = Math.min(w, h / a), fh = fw * a, ox = x + (w - fw) / 2, oy = y + (h - fh) / 2;
  const c = drawLogo.c || (drawLogo.c = document.createElement('canvas')); c.width = Math.max(2, Math.round(fw)); c.height = Math.max(2, Math.round(fh));
  const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; g.drawImage(src, 0, 0, c.width, c.height); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
  ctx.save(); ctx.globalAlpha *= alpha; ctx.drawImage(c, ox, oy); ctx.restore(); return true;
}
epiLogo();
// Invented motifs, drawn centred at the origin, about 100 units across.
function drawMotif(ctx, kind, ink = '#b9b2a2') {
  ctx.save(); ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = 3; ctx.lineCap = 'round';
  if (kind === 'kaleido') { // a six-fold mirrored tree-sun
    for (let k = 0; k < 6; k++) { ctx.save(); ctx.rotate(k * Math.PI / 3); ctx.fillStyle = k % 2 ? '#a8401c' : '#c9682a'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-26, -46); ctx.lineTo(26, -46); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#3a0f08'; ctx.fillRect(-2.5, -46, 5, 30); for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sd * 9, -34, 9, 6, sd * .5, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(sd * 5, -24, 6, 4, 0, 0, Math.PI * 2); ctx.fill(); } ctx.restore(); }
    ctx.fillStyle = '#3a0f08'; ctx.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + Math.PI / 6; ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); } ctx.fill();
  } else if (kind === 'spike') { // an unreadable spiked logo
    ctx.fillStyle = '#9fb4bd'; let x = -48; for (let i = 0; i < 9; i++) { const w2 = 9 + (i * 7 % 5), h2 = 20 + (i * 13 % 17); ctx.beginPath(); ctx.moveTo(x, 10); ctx.lineTo(x + w2 * .3, -h2); ctx.lineTo(x + w2 * .55, -4); ctx.lineTo(x + w2 * .8, -h2 * .7 - 8); ctx.lineTo(x + w2 + 2, 10); ctx.lineTo(x + w2 * .5, 22 + (i % 3) * 5); ctx.closePath(); ctx.fill(); x += w2 + 1.5; }
    ctx.strokeStyle = '#5d7078'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-52, 2); ctx.lineTo(52, 2); ctx.stroke();
  } else if (kind === 'ankh') { // a line-drawn mask on an ankh, with rays
    ctx.strokeStyle = '#e4dccb'; ctx.lineWidth = 1.6; for (let i = -6; i <= 6; i++) { ctx.beginPath(); ctx.moveTo(i * 3, -30); ctx.lineTo(i * 9, -56); ctx.stroke(); }
    ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, -16, 15, 20, 0, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-26, 8); ctx.lineTo(26, 8); ctx.moveTo(-26, 16); ctx.lineTo(26, 16); ctx.moveTo(-7, 8); ctx.lineTo(-10, 50); ctx.lineTo(10, 50); ctx.lineTo(7, 8); ctx.stroke();
    ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(0, -16, 8, 13, 0, 0, Math.PI * 2); ctx.stroke(); for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sd * 3.5, -20, 2, 1.2, 0, 0, Math.PI * 2); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(-3, -10); ctx.lineTo(3, -10); ctx.stroke();
  } else if (kind === 'roots') { drawLogo(ctx, -42, -52, 84, 104, '#d9cfb8', .9); }
  ctx.restore();
}

// ---- The smoker: real puff timing, compressed -----------------------------------
// Measured smoking: a puff lasts about 1.2–2 s and puffs are 19–28 s apart. The gesture
// around it is rest, lift, draw, lower, hold, exhale. The rest is shortened here so the
// player sees a whole cycle; `rate` > 1 is chain-smoking.
function makeSmoker(npc, group) {
  const P = npc.rig, wr = P.arms[1].wr;
  const cig = new THREE.Group(); cig.position.set(-.012, -.115, .03); cig.rotation.x = Math.PI / 2 - .25; wr.add(cig);
  const paper = new THREE.Mesh(new THREE.CylinderGeometry(.0042, .0042, .055, 8), v7mat(0xeee8da, .8)); paper.position.y = .02; cig.add(paper);
  const filt = new THREE.Mesh(new THREE.CylinderGeometry(.0044, .0044, .018, 8), v7mat(0xc08a4a, .8)); filt.position.y = -.016; cig.add(filt);
  const ember = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xff7a3a, transparent: true, opacity: .6, blending: THREE.AdditiveBlending, depthWrite: false })); ember.scale.set(.035, .035, 1); ember.position.y = .05; cig.add(ember);
  const puffs = []; for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xcfd0cc, transparent: true, opacity: 0, depthWrite: false })); group.add(s); puffs.push({ s, life: 99, v: new THREE.Vector3(), max: 5 }); }
  const S = { npc, cig, ember, puffs, t: 2 + Math.random() * 2, rate: 1, on: true, emitT: 0, wispT: 0, next: 0 };
  npc.smoker = S; return S;
}
function emitPuff(S, pos, vel, size = .08, max = 5, opacity = .22) { const p = S.puffs[S.next = (S.next + 1) % S.puffs.length]; p.life = 0; p.max = max; p.size = size; p.op = opacity; p.s.position.copy(pos); p.v.copy(vel); }
function updateSmoker(S, dt) {
  const n = S.npc, P = n.rig, A = P.arms[1];
  S.puffs.forEach(p => { if (p.life > p.max) { p.s.material.opacity = 0; return; } p.life += dt; p.s.position.addScaledVector(p.v, dt); p.v.multiplyScalar(1 - dt * 1.1); p.v.y += dt * .05; const k = p.life / p.max; const sc = p.size + p.life * .22; p.s.scale.set(sc, sc, 1); p.s.material.opacity = p.op * Math.sin(Math.min(1, k * 4) * Math.PI / 2) * (1 - k); });
  S.cig.visible = S.on; if (!S.on) return;
  const cyc = 13 / S.rate; S.t += dt; const c = S.t % cyc;
  // phases (seconds): lift .9 · draw 1.5 · lower .9 · hold 1.0 · exhale 2.4 · rest
  const lift = THREE.MathUtils.smoothstep(c, 0, .9) * (1 - THREE.MathUtils.smoothstep(c, 2.4, 3.3));
  const drawing = c > .9 && c < 2.4, exhaling = c > 4.3 && c < 6.7;
  S.lift = lift; S.drawing = drawing;
  // arm: down at rest (cigarette low by the hip), up to the mouth for the draw
  smokerArm(S);
  P.headTilt = 0; P.head.rotation.x += (drawing ? .1 : exhaling ? -.14 : 0) * .25;
  S.ember.material.opacity = drawing ? .75 + Math.sin(S.t * 30) * .2 : .38; const es = drawing ? .075 : .032; S.ember.scale.set(es, es, 1);
  const tip = new THREE.Vector3(); S.ember.getWorldPosition(tip);
  // sidestream: a thin thread rising from the ember all the time
  S.wispT -= dt; if (S.wispT <= 0) { S.wispT = .55; emitPuff(S, tip, new THREE.Vector3((Math.random() - .5) * .02, .16, (Math.random() - .5) * .02), .025, 3.2, .16); }
  // mainstream: a held breath, then a long plume pushed forward from the mouth
  if (exhaling) { S.emitT -= dt; if (S.emitT <= 0) { S.emitT = .11; const m = new THREE.Vector3(); (P.mouth || P.head).getWorldPosition(m); const yaw = n.object.rotation.y + P.head.rotation.y + P.neck.rotation.y; const f = 1 - (c - 4.3) / 2.4; emitPuff(S, m, new THREE.Vector3(Math.sin(yaw) * (.55 * f + .15) + (Math.random() - .5) * .06, -.03 + Math.random() * .05, Math.cos(yaw) * (.55 * f + .15) + (Math.random() - .5) * .06), .06, 6.5, .2); } }
}

// ---- v21: the Attendant is gone ------------------------------------------------------
// A pursuer teaches the player tactics: appear, hide, escape. Nobody hunts Tobia now. The danger
// is the people at the table, and what they come to believe about him (js/society.js).
const att = { group: null, state: 'off' };
const blood = { drops: [], bleedT: 0, dropT: 0, last: new THREE.Vector3(999, 0, 999), told: true };
function attendantHeard() {}
function placeStalker(name) { storyFlags.add(`visited-${name}`); stalkerZone = null; presence = 0; nearFlag = false; }
function updatePresence(dt) { presence = Math.max(0, presence - dt * .8); updateBlood(dt); }
function moveStalker() {}

// ---- The nosebleed: drops stay on the floor for minutes, and he follows them ----
function updateBlood(dt) {
  const now = elapsed, life = 540;   // v62: the drops stay most of the night
  for (let i = blood.drops.length - 1; i >= 0; i--) { const d = blood.drops[i], age = now - d.born; if (age > life) { d.mesh.parent?.remove(d.mesh); blood.drops.splice(i, 1); continue; } d.mesh.material.opacity = .9 * Math.min(1, (life - age) / 40) * (age < 25 ? 1 : .8); if (age > 25) d.mesh.material.color.setHex(0x4a1108); }
  const cine = gameEnded || (storyScene && storyScene.type !== 'hold'); if (cine) blood.bleedT = 0;
  $('nosebleed')?.classList.toggle('active', blood.bleedT > 0);
  if (blood.bleedT <= 0 || !zone || !gameStarted || gameEnded) return;
  blood.bleedT -= dt; blood.dropT -= dt; fear = Math.min(1, fear + dt * .006);
  if (!blood.told) { blood.told = true; showToast('YOUR NOSE IS BLEEDING. IT LEAVES A TRAIL ON THE FLOOR.'); journal.push({ id: 'nosebleed', title: 'Epistassi', description: 'My nose bleeds when the one in the hood is near. A thin line, then drops. They stay on the floor a long time, and he follows them the way a dog follows a spill. Ines wipes it without asking what caused it.', kind: 'symptom', zone: currentZone }); updateJournalCount(); }
  const p = playerAnchor.position;
  // v62: standing still, it does not make more drops, it makes one place: a pool that spreads under his face
  if (blood.dropT <= 0 && p.distanceTo(blood.last) < .2 && blood.pool?.parent) { blood.dropT = .5; const sc = Math.min(4, blood.pool.scale.x * 1.06 + .03); blood.pool.scale.set(sc, sc * blood.pool.userData.k, 1); blood.pool.userData.d.born = now; }
  else if (blood.dropT <= 0 && (p.distanceTo(blood.last) > .45 || blood.dropT < -2.2)) {
    blood.dropT = .45 + Math.random() * .4; blood.last.copy(p);
    const n = 1 + (Math.random() < .5 ? 1 : 0);
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(.03 + Math.random() * .045, 9), new THREE.MeshBasicMaterial({ map: paintDrop(i + blood.drops.length), color: 0xd0a0a0, transparent: true, opacity: .9, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(p.x + (Math.random() - .5) * .22, .014 + Math.random() * .002, p.z + (Math.random() - .5) * .22); m.scale.set(1, .7 + Math.random() * .6, 1); zone.group.add(m); const d = { mesh: m, zone: currentZone, born: now, visited: false }; blood.drops.push(d); m.userData.d = d; m.userData.k = m.scale.y; blood.pool = m; }
    if (blood.drops.length > 260) { const d = blood.drops.shift(); d.mesh.parent?.remove(d.mesh); }
  }
}

// ---- The vinyl intro ---------------------------------------------------------------
function drawVinyl(t) {
  const c = $('intro-vinyl'); if (!c) return; if (c.width !== innerWidth || c.height !== innerHeight) { c.width = innerWidth; c.height = innerHeight; }
  const g = c.getContext('2d'), w = c.width, h = c.height, R = Math.min(w, h) * .42, cx = w / 2, cy = h * .47;
  const fade = THREE.MathUtils.smoothstep(t, .2, 1.6) * (1 - THREE.MathUtils.smoothstep(t, 8.2, 9.6)); c.style.opacity = String(fade);
  g.fillStyle = '#030303'; g.fillRect(0, 0, w, h);
  // a few stars, very faint
  if (!drawVinyl.stars) drawVinyl.stars = Array.from({ length: 140 }, () => [Math.random(), Math.random(), Math.random()]);
  drawVinyl.stars.forEach(([x, y, b]) => { g.fillStyle = `rgba(230,225,210,${.08 + b * .25})`; g.fillRect(x * w, y * h, 1, 1); });
  const spin = t * 3.45, Rp = R * .43;
  g.save(); g.translate(cx, cy);
  // ---- the rings, seen from above, are the record: C, B, the Cassini division, A with the Encke gap, F
  const ring = (r0, r1, col, a) => { g.fillStyle = col; g.globalAlpha = a; g.beginPath(); g.arc(0, 0, r1, 0, Math.PI * 2); g.arc(0, 0, r0, 0, Math.PI * 2, true); g.fill(); g.globalAlpha = 1; };
  ring(R * .52, R * .6, '#6f6553', .45);   // C ring, dusky
  ring(R * .6, R * .78, '#d6c8a6', .82);   // B ring, bright
  ring(R * .78, R * .805, '#050505', 1);   // Cassini division
  ring(R * .805, R * .96, '#b9ab8c', .7);  // A ring
  ring(R * .9, R * .905, '#050505', 1);    // Encke gap
  ring(R * .985, R * .99, '#cfc3a6', .55); // F ring
  // grooves: fine concentric lines through the rings, the lacquer of the record
  for (let i = 0; i < 90; i++) { const r = R * (.52 + i / 90 * .47); g.strokeStyle = `rgba(0,0,0,${i % 4 === 0 ? .32 : .14})`; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke(); }
  // light turning on the grooves as the record spins
  if (g.createConicGradient) for (const off of [0, Math.PI]) { const gr = g.createConicGradient(spin + off, 0, 0); gr.addColorStop(0, 'rgba(255,250,235,.22)'); gr.addColorStop(.05, 'rgba(255,250,235,0)'); gr.addColorStop(.95, 'rgba(255,250,235,0)'); gr.addColorStop(1, 'rgba(255,250,235,.22)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.arc(0, 0, R * .52, 0, Math.PI * 2, true); g.fill(); }
  // the planet's shadow falling across the rings, away from the sun
  g.save(); g.beginPath(); g.arc(0, 0, R * .995, 0, Math.PI * 2); g.arc(0, 0, Rp, 0, Math.PI * 2, true); g.clip(); g.rotate(.62); const sh = g.createLinearGradient(0, -Rp, 0, Rp); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(.08, 'rgba(0,0,0,.7)'); sh.addColorStop(.92, 'rgba(0,0,0,.7)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.fillRect(0, -Rp, R, Rp * 2); g.restore();
  // ---- the planet from the pole: latitude bands, rotating at different speeds
  const bands = ['#cdb98c', '#b39a68', '#d8c79e', '#a88d5c', '#c4ad7c', '#8f7a52', '#bba373', '#7d6d4e', '#a99366'];
  { const pg = g.createRadialGradient(0, 0, 0, 0, 0, Rp); const stops = [[0, '#6f705f'], [.3, '#8a8466'], [.4, '#c2b07e'], [.48, '#ad9564'], [.56, '#d3c296'], [.63, '#b59d6a'], [.7, '#cbb684'], [.77, '#a68e60'], [.84, '#d5c59b'], [.91, '#bba476'], [.97, '#9a8458'], [1, '#6e5e40']]; stops.forEach(([o, c]) => pg.addColorStop(o, c)); g.fillStyle = pg; g.beginPath(); g.arc(0, 0, Rp, 0, Math.PI * 2); g.fill(); }
  // turbulence: small storms riding each band
  if (!drawVinyl.storms) drawVinyl.storms = Array.from({ length: 34 }, (_, i) => ({ r: .45 + Math.random() * .52, a: Math.random() * 6.28, s: (Math.random() - .5) * .5 + (i % 2 ? .25 : -.2), w: .02 + Math.random() * .05 }));
  drawVinyl.storms.forEach(st => { const a = st.a + t * st.s, rr = Rp * st.r; g.save(); g.rotate(a); g.fillStyle = 'rgba(240,226,190,.22)'; g.beginPath(); g.ellipse(rr, 0, Rp * st.w * .5, Rp * st.w * 1.6, 0, 0, Math.PI * 2); g.fill(); g.restore(); });
  // the hexagon: a six-sided jet stream around the pole, turning slowly
  const hexR = Rp * .4, hexA = t * .08;
  const hex = (r, rot) => { g.beginPath(); for (let k = 0; k <= 6; k++) { const a = rot + k * Math.PI / 3; k ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); };
  g.save(); g.lineJoin = 'round';
  hex(hexR * 1.12, hexA); g.fillStyle = '#6c6450'; g.fill();
  hex(hexR, hexA); g.fillStyle = '#4c5250'; g.fill();
  g.strokeStyle = 'rgba(214,200,160,.55)'; g.lineWidth = Math.max(1.5, R * .008); hex(hexR * 1.06, hexA); g.stroke();
  g.strokeStyle = 'rgba(30,34,34,.8)'; g.lineWidth = Math.max(1, R * .004); hex(hexR * .9, hexA); g.stroke();
  // the polar vortex: a dark eye, spiral arms wound into it
  for (let k = 0; k < 5; k++) { g.strokeStyle = `rgba(150,140,110,${.35 - k * .05})`; g.lineWidth = Math.max(1, R * .006); g.beginPath(); for (let q = 0; q < 60; q++) { const u = q / 60, a = t * .9 + k * 1.256 + u * 5.2, r = hexR * .82 * (1 - u); q ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); }
  const eye = g.createRadialGradient(0, 0, 0, 0, 0, hexR * .3); eye.addColorStop(0, '#0d0f0f'); eye.addColorStop(1, 'rgba(13,15,15,0)'); g.fillStyle = eye; g.beginPath(); g.arc(0, 0, hexR * .3, 0, Math.PI * 2); g.fill();
  g.restore();
  // terminator: the night side of the planet
  const night = g.createLinearGradient(-Rp, 0, Rp, 0); night.addColorStop(0, 'rgba(0,0,0,0)'); night.addColorStop(.55, 'rgba(0,0,0,.05)'); night.addColorStop(1, 'rgba(0,0,0,.62)');
  g.save(); g.rotate(.62); g.fillStyle = night; g.beginPath(); g.arc(0, 0, Rp, 0, Math.PI * 2); g.fill(); g.restore();
  // the spindle hole, the record's only reminder that it is a record
  g.fillStyle = '#020202'; g.beginPath(); g.arc(0, 0, R * .012, 0, Math.PI * 2); g.fill();
  // ---- the logo, cut in white as the needle crosses it
  const cut = THREE.MathUtils.smoothstep(t, 2.2, 6.6), lw = R * 1.5, lh = lw * (epiLogo.aspect || .45);
  g.save(); g.rotate(-.05 + t * .012); g.beginPath(); g.rect(-lw / 2, -lh / 2 - R * .03, lw * cut, lh); g.clip();
  g.filter = `blur(${Math.max(2, R * .012)}px)`; drawLogo(g, -lw / 2, -lh / 2 - R * .03, lw, lh, '#000000', .85); g.filter = 'none';
  drawLogo(g, -lw / 2, -lh / 2 - R * .03, lw, lh, '#ffffff', 1);
  g.restore();
  // the label text, run along the C ring
  g.save(); g.rotate(spin * .5); g.fillStyle = 'rgba(236,228,208,.6)'; g.font = `${Math.max(8, R * .028)}px "IBM Plex Mono", monospace`; g.textAlign = 'center'; const label = 'EPISTASSI · 14-B · 33⅓ · LATO A · IL BIANCO · '; for (let i = 0; i < label.length; i++) { g.save(); g.rotate(i / label.length * Math.PI * 2); g.fillText(label[i], 0, -R * .555); g.restore(); } g.restore();
  // tonearm: lowers, then tracks inward across the rings
  const down = THREE.MathUtils.smoothstep(t, 1.0, 2.0), rr = THREE.MathUtils.lerp(R * .97, R * .55, cut), nx = rr * Math.cos(-.5), ny = rr * Math.sin(-.5) - (1 - down) * R * .12;
  g.strokeStyle = '#8a8478'; g.lineWidth = Math.max(2, R * .012); g.beginPath(); g.moveTo(R * 1.18, -R * .95); g.lineTo(nx, ny); g.stroke(); g.fillStyle = '#ece4d0'; g.fillRect(nx - R * .03, ny - R * .012, R * .06, R * .03);
  g.restore();
  g.textAlign = 'center'; g.fillStyle = 'rgba(236,228,208,.8)'; g.font = `${Math.max(10, Math.min(13, w * .011))}px "IBM Plex Mono", monospace`;
  const line = t < 4.6 ? 'P O   V A L L E Y  ·  W I N T E R   1 9 7 7' : 'THIRTEEN WENT IN.  THE REEL IS STILL TURNING.'; g.globalAlpha = THREE.MathUtils.smoothstep(t, 1.2, 2.2) * (1 - THREE.MathUtils.smoothstep(t, 4.2, 4.6)) + THREE.MathUtils.smoothstep(t, 4.6, 5.2); g.fillText(line, cx, Math.min(h - 18, cy + R + Math.max(30, h * .05))); g.globalAlpha = 1;
  if (audio?.ctx && Math.random() < .09) audio.mechanicalNoise(.03 + Math.random() * .04, 3000 + Math.random() * 4000, 1, .012 + Math.random() * .02, Math.random() - .5);
}

// ---- The coda: the world The First arranged begins to fail (v10 §9.7, §10.7) -----
function startApocalypse(choice) {
  blood.bleedT = 0; $('nosebleed')?.classList.remove('active'); if (att.group) att.group.visible = false;
  viewZone('road'); const R = zones.road.group; keys.clear();
  const prof = extraFigure(R, 1.7, 9.2, 'The First', 0x0d0d0d, 1); prof.object.rotation.y = Math.PI * .92; const smoker = makeSmoker(prof, R); smoker.rate = 2.6; smoker.t = 0;
  // roofs: every house in the settlement
  const houses = (storyRef.houses || []).map(g => ({ g, parts: g.children.filter(m => m.isMesh && m.position.y > 4.2).map(m => ({ m, from: m.position.clone(), rot: m.rotation.clone(), to: new THREE.Vector3(m.position.x * .5, .5 + Math.random() * 1.6, m.position.z * .6), spin: new THREE.Vector3((Math.random() - .5) * 1.2, (Math.random() - .5) * .4, (Math.random() - .5) * 1.2), delay: Math.random() * 2.2 })) }));
  // trees that come through the rooms
  const trunks = [], pale = v7mat(0xb9b2a2, 1), dark = v7mat(0x2b2118, 1);
  for (let i = 0; i < 26; i++) { const inHouse = i < 12, x = inHouse ? (Math.random() - .5) * 13 : (Math.random() - .5) * 16, z = inHouse ? -15 + (Math.random() - .5) * 11 : -4 + Math.random() * 20, hgt = 7 + Math.random() * 6; if (!inHouse && Math.abs(x) < 1.4) continue; const m = new THREE.Mesh(new THREE.CylinderGeometry(.09 + Math.random() * .1, .2 + Math.random() * .16, hgt, 7), i % 3 ? dark : pale); m.position.set(x, -hgt / 2, z); m.userData = { h: hgt, delay: Math.random() * 5 }; R.add(m); trunks.push(m); for (let b = 0; b < 3; b++) { const br = new THREE.Mesh(new THREE.CylinderGeometry(.015, .04, 1.6 + Math.random(), 4), m.material); br.position.set((Math.random() - .5) * .5, hgt * (.1 + Math.random() * .35), (Math.random() - .5) * .5); br.rotation.set((Math.random() - .5) * 1.6, 0, (Math.random() - .5) * 1.6); m.add(br); } }
  // dust that rises without wind
  const dustN = 420, dpos = new Float32Array(dustN * 3); for (let i = 0; i < dustN; i++) { dpos[i * 3] = (Math.random() - .5) * 46; dpos[i * 3 + 1] = Math.random() * .2; dpos[i * 3 + 2] = -20 + Math.random() * 44; }
  const dgeo = new THREE.BufferGeometry(); dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3)); const dust = new THREE.Points(dgeo, new THREE.PointsMaterial({ color: 0xd9d4c8, size: .09, transparent: true, opacity: 0, depthWrite: false })); R.add(dust);
  // names coming loose from faces
  const names = ['INES', 'OTTAVIO', 'ANNA', 'DARIO', 'SERGIO', 'MARTA', 'PINO', 'GABRI', 'WALTER', 'LIVIA', 'FRANCO', 'REMO', 'TOBIA'].map((nm, i) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(256, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#ece4d0'; c.font = '34px "IM Fell English", Georgia, serif'; c.textAlign = 'center'; c.fillText(nm, w / 2, 44); }), transparent: true, opacity: 0, depthWrite: false })); sp.scale.set(1.5, .38, 1); sp.position.set(-6 + i * 1.0 + (Math.random() - .5), 1.5 + Math.random(), 2 - Math.random() * 9); sp.userData.ph = Math.random() * 6; R.add(sp); return sp; });
  // the pale interruption at the forest line
  const lord = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xe9e6dc, transparent: true, opacity: 0, depthWrite: false })); lord.scale.set(1.5, 6.5, 1); lord.position.set(-9, 3.2, -44); R.add(lord);
  const fog0 = scene.fog.color.clone(), bg0 = scene.background.clone(), white = new THREE.Color(0xdedbd2);
  const lampsOff = lampFlickers.filter(l => l.light.parent && isVisibleChain(l.light)).sort(() => Math.random() - .5);
  storyScene = { type: 'v8', t: 0, dur: 52, i: 0, lines: [
    // v64: a voice reads the last page of Svevo's La coscienza di Zeno (1923), in Italian
    [1.5, 'VOCE: «La vita attuale è inquinata alle radici.» — Life today is poisoned at the root.'],
    [6.5, 'VOCE: «Forse traverso una catastrofe inaudita prodotta dagli ordigni ritorneremo alla salute.» — Perhaps through some unheard-of catastrophe, brought about by our devices, we shall return to health.'],
    [13, 'VOCE: «Quando i gas velenosi non basteranno più, un uomo fatto come tutti gli altri, nel segreto di una stanza di questo mondo, inventerà un esplosivo incomparabile…» — When poison gas is no longer enough, a man like all the others, in the secret of a room in this world, will invent an incomparable explosive…'],
    [19.5, 'VOCE: «…in confronto al quale gli esplosivi attualmente esistenti saranno considerati quali innocui giocattoli.» — …beside which the explosives we have now will look like harmless toys.'],
    [26, 'VOCE: «Ed un altro uomo fatto anche lui come tutti gli altri, ma degli altri un po’ più ammalato, ruberà tale esplosivo e s’arrampicherà al centro della terra per porlo nel punto ove il suo effetto potrà essere il massimo.» — And another man, also like all the others, but a little sicker than the rest, will steal it, and climb down to the centre of the earth, and set it where it will do the most.'],
    [34, 'VOCE: «Ci sarà un’esplosione enorme che nessuno udrà…» — There will be an enormous explosion that no one will hear…'],
    [40.5, 'VOCE: «…e la terra ritornata alla forma di nebulosa errerà nei cieli priva di parassiti e di malattie.» — …and the earth, returned to the shape of a nebula, will wander the heavens, free of parasites and of sickness.']],
    update(s, dt) {
      const t = s.t; playerAnchor.position.set(-.6, 0, 13.5); camera.position.set(0, 1.6, 0); aimCamera(new THREE.Vector3(.4, 2.6 + Math.sin(t * .2) * .2, -12), Math.min(1, dt * 1.2)); setFov(72 + THREE.MathUtils.smoothstep(t, 6, 40) * 14);
      updateSmoker(smoker, dt);
      // roofs
      houses.forEach(H => H.parts.forEach(p => { const k = THREE.MathUtils.clamp((t - 7 - p.delay) / 2.2, 0, 1), e = k * k; p.m.position.lerpVectors(p.from, p.to, e); p.m.rotation.set(p.rot.x + p.spin.x * e, p.rot.y + p.spin.y * e, p.rot.z + p.spin.z * e); }));
      if (t > 7 && !s.r) { s.r = true; audio?.setMuffle(true, .5); glitchPulse = 1; } if (t > 11.5 && !s.r2) { s.r2 = true; audio?.setMuffle(false, .3); audio?.mechanicalNoise(6, 55, .6, .5); }
      // roads forget their ends: the lamps go out one by one, the distance closes
      if (t > 13) { const nOff = Math.floor((t - 13) * 1.4); lampsOff.forEach((l, i) => { if (i < nOff) { l.base *= .9; } }); }
      // trees
      trunks.forEach(m => { const k = THREE.MathUtils.smoothstep(t, 19 + m.userData.delay, 24 + m.userData.delay); m.position.y = -m.userData.h / 2 + k * m.userData.h; });
      // names
      names.forEach((sp, i) => { const k = THREE.MathUtils.clamp((t - 26 - i * .28) / 7, 0, 1); sp.material.opacity = Math.sin(k * Math.PI) * .8; sp.position.y += dt * .22 * (k > 0 ? 1 : 0); sp.position.x += Math.sin(t + sp.userData.ph) * dt * .08; });
      // white
      const wk = THREE.MathUtils.smoothstep(t, 30, 46); scene.fog.color.copy(fog0).lerp(white, wk); scene.background.copy(bg0).lerp(white, wk); scene.fog.density = .017 + wk * .05;
      dust.material.opacity = THREE.MathUtils.smoothstep(t, 28, 36) * .7; if (t > 28) { const a = dgeo.attributes.position; for (let i = 0; i < dustN; i++) { a.array[i * 3 + 1] += dt * (.15 + (i % 7) * .03); if (a.array[i * 3 + 1] > 7) a.array[i * 3 + 1] = 0; } a.needsUpdate = true; }
      // the interruption: two and a half seconds, never an outline
      lord.material.opacity = (THREE.MathUtils.smoothstep(t, 42.5, 43.3) - THREE.MathUtils.smoothstep(t, 44.6, 45.2)) * .34;
      // he smokes; the smoke is the fog
      if (t > 44) smoker.rate = 4;
      const wf = $('finale-white'); if (wf) wf.style.opacity = String(THREE.MathUtils.smoothstep(t, 45.5, 51));
      if (t >= s.dur) endApocalypse(s, choice, () => { scene.fog.color.copy(fog0); scene.background.copy(bg0); });
    }, skip(s) { s.t = s.dur; } };
  setCinema(true);
}
function endApocalypse(s, choice, restore) {
  storyScene = null; setCinema(false); setFov(72); restore?.(); $('subtitle-wrap').classList.remove('visible');
  const wf = $('finale-white'); if (wf) wf.style.opacity = '1';
  setTimeout(() => startLoopV64(choice, () => { resolveEnding(choice); $('ending-screen').classList.add('active'); }), 4200);
}
// v64 — and then the loop: fog, the lane, headlights, the farmhouse. A man in a black leather jacket on
// the porch says a name before it has been given. Then the title.
function startLoopV64(choice, then) {
  const wf = $('finale-white'); viewZone('road'); const R = zones.road.group; keys.clear();
  if (wf) { wf.style.transition = 'opacity 3.5s linear'; wf.style.opacity = '0'; }
  scene.fog.density = .045;
  const man = extraFigure(R, -1.9, -5.6, 'The First', 0x0d0d0d, 1); man.object.rotation.y = 0;
  const lamp = new THREE.PointLight(0xffb066, 6, 7, 1.6); lamp.position.set(-1.2, 2.6, -6.4); R.add(lamp);
  const beams = []; for (const sx of [-1, 1]) { const l = new THREE.SpotLight(0xfff2d0, 70, 46, .42, .5, 1.1); l.position.set(sx * .62, .72, 0); R.add(l, l.target); beams.push(l); }
  const old = porchFirst(); if (old) old.object.visible = false;
  storyScene = { type: 'v8', t: 0, dur: 26, i: 0, skippable: true, lines: [
    [1.2, '(Fog. The lane. Your headlights, and the fog standing up in them.)'],
    [7.5, '(The farmhouse. The porch lamp is lit. Someone has left it lit.)'],
    [13, '(A man in a black leather jacket is waiting under the porch lamp. You stop the car. Before you can tell him your name, he says it.)'],
    [19.5, 'THE MAN ON THE PORCH: Tobia.']],
    update(st, dt) {
      const t = st.t, k = THREE.MathUtils.smoothstep(t, 0, 17), z = 46 - k * 38;
      playerAnchor.position.set(.6, 0, z); camera.position.set(0, 1.18 + Math.sin(t * 2.3) * .006, 0);
      aimCamera(new THREE.Vector3(-.6, 1.3 + k * .3, z - 14 + k * 6), Math.min(1, dt * 2)); setFov(62 - k * 18);
      beams.forEach((b, i) => { b.position.set(.6 + (i ? .62 : -.62), .72, z - 1.5); b.target.position.set(.6 + (i ? .6 : -.6), -.3, z - 20); });
      if (t > 19.5) man.object.rotation.y = Math.sin(t * .4) * .03;
      if (wf && t > 23) { wf.style.transition = 'opacity 2.6s linear'; wf.style.opacity = '1'; }
      if (t >= st.dur) { storyScene = null; setCinema(false); beams.forEach(b => b.intensity = 0); then(); setTimeout(() => { if (wf) wf.style.opacity = '0'; }, 600); }
    }, skip(st) { st.t = st.dur; } };
  setCinema(true);
}

// ---- Posters: invented, in the manner of the house's record shelf ----------------
function posterTexture(kind) {
  const c = document.createElement('canvas'); c.width = 384; c.height = 512; const g = c.getContext('2d'), w = 384, h = 512;
  const paint = () => {
    if (kind === 'kaleido') { g.fillStyle = '#c9541a'; g.fillRect(0, 0, w, h); const gr = g.createRadialGradient(w / 2, h * .46, 20, w / 2, h * .46, 300); gr.addColorStop(0, '#e8a12a'); gr.addColorStop(1, '#8a1c0c'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.save(); g.translate(w / 2, h * .46); g.scale(3.3, 3.3); drawMotif(g, 'kaleido'); g.restore(); g.fillStyle = '#f4e7c8'; g.font = '22px "IBM Plex Mono", monospace'; g.textAlign = 'right'; g.fillText('il bianco', w - 20, 34); g.fillStyle = '#f6c56a'; g.font = '15px "IBM Plex Mono", monospace'; g.fillText('lato a', w - 20, 54); }
    else if (kind === 'spike') { g.fillStyle = '#1b2530'; g.fillRect(0, 0, w, h); for (let y = 0; y < h * .6; y += 18) for (let x = (y / 18 % 2) * 20; x < w; x += 40) { g.fillStyle = `rgba(110,70,40,${.25 + Math.random() * .2})`; g.fillRect(x, y + 60, 38, 16); } g.save(); g.translate(w / 2, 110); g.scale(3.2, 2.6); drawMotif(g, 'spike'); g.restore(); g.strokeStyle = '#6a4a2a'; g.lineWidth = 5; g.beginPath(); g.moveTo(20, 190); g.lineTo(w - 20, 200); g.stroke(); for (let i = 0; i < 5; i++) { const x = 60 + i * 66; g.strokeStyle = '#3a3a38'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 196); g.lineTo(x, 250 + (i % 2) * 20); g.stroke(); g.fillStyle = '#8a6a3a'; g.beginPath(); g.moveTo(x - 22, 300 + (i % 2) * 20); g.quadraticCurveTo(x, 230 + (i % 2) * 20, x + 22, 300 + (i % 2) * 20); g.closePath(); g.fill(); g.fillStyle = '#2a1a10'; g.fillRect(x - 3, 296 + (i % 2) * 20, 6, 12); } g.fillStyle = '#b02a1a'; g.font = '30px "Pirata One", serif'; g.textAlign = 'center'; g.fillText('Dopo la Messa', w / 2, h - 40); }
    else if (kind === 'ankh') { g.fillStyle = '#060606'; g.fillRect(0, 0, w, h); g.save(); g.translate(w / 2, h * .46); g.scale(3.4, 3.4); drawMotif(g, 'ankh'); g.restore(); g.fillStyle = '#ece4d0'; g.font = 'bold 34px "IBM Plex Mono", monospace'; g.textAlign = 'center'; g.fillText('TREDICI VOCI', w / 2, 46); g.font = '26px "Pirata One", serif'; g.fillText('Live at the Chiesa', w / 2, h - 48); g.font = '13px "IBM Plex Mono", monospace'; g.fillText('STEREO · 1977 · 14-B', w / 2, h - 24); }
    else if (kind === 'redmaw') { g.fillStyle = '#0c0606'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d0281c'; g.fillStyle = '#d0281c'; g.lineWidth = 7; g.lineCap = 'round';
      for (let i = 0; i < 7; i++) { const x = 40 + i * 50; g.beginPath(); g.moveTo(w / 2, 300); g.bezierCurveTo(x, 220, x + (i % 2 ? 40 : -40), 160, x, 80 + (i % 3) * 12); g.stroke(); }
      g.beginPath(); g.ellipse(w / 2, 290, 120, 140, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#0c0606'; g.beginPath(); g.ellipse(w / 2, 330, 70, 82, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#d0281c'; for (let i = 0; i < 9; i++) { const x = w / 2 - 60 + i * 15; g.beginPath(); g.moveTo(x, 252); g.lineTo(x + 7, 300 + (i % 2) * 18); g.lineTo(x + 14, 252); g.fill(); g.beginPath(); g.moveTo(x, 410); g.lineTo(x + 7, 368 - (i % 2) * 14); g.lineTo(x + 14, 410); g.fill(); }
      for (const sd of [-1, 1]) { g.fillStyle = '#0c0606'; g.beginPath(); g.ellipse(w / 2 + sd * 52, 222, 22, 14, sd * .4, 0, Math.PI * 2); g.fill(); g.fillStyle = '#d0281c'; g.beginPath(); g.arc(w / 2 + sd * 52, 222, 6, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#d0281c'; g.font = '46px "Pirata One", serif'; g.textAlign = 'center'; g.fillText('sepolcro', w / 2, 58); g.font = '20px "Pirata One", serif'; g.fillText('discesa nel caos', w / 2, h - 30);
      g.save(); g.translate(26, h / 2); g.rotate(-Math.PI / 2); g.font = '22px "Pirata One", serif'; g.fillText('SEPOLCRO', 0, 0); g.restore();
      const d = g.getImageData(0, 0, w, h); for (let i = 0; i < d.data.length; i += 4) if (Math.random() < .18) { d.data[i] *= .5; d.data[i + 1] *= .5; d.data[i + 2] *= .5; } g.putImageData(d, 0, 0); }
    else if (kind === 'inkbeast') { g.fillStyle = '#ece6d6'; g.fillRect(0, 0, w, h); g.fillStyle = '#0c0b0a';
      g.font = '40px "Pirata One", serif'; g.textAlign = 'center'; g.fillText('vomito di luce', w / 2, 62); for (let i = 0; i < 26; i++) { const x = 60 + Math.random() * (w - 120); g.beginPath(); g.moveTo(x, 66); g.lineTo(x + (Math.random() - .5) * 20, 30 + Math.random() * 20); g.lineWidth = 2; g.strokeStyle = '#0c0b0a'; g.stroke(); }
      g.beginPath(); g.moveTo(80, 470); g.quadraticCurveTo(70, 250, 192, 140); g.quadraticCurveTo(314, 250, 304, 470); g.closePath(); g.fill();
      g.strokeStyle = '#ece6d6'; g.lineWidth = 1.4; for (let i = 0; i < 70; i++) { const x = 90 + Math.random() * 200, y = 180 + Math.random() * 280; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - .5) * 18, y + 14 + Math.random() * 30); g.stroke(); }
      g.fillStyle = '#ece6d6'; g.beginPath(); g.ellipse(192, 236, 34, 40, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#0c0b0a'; g.beginPath(); g.ellipse(192, 254, 22, 20, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ece6d6'; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(174 + i * 7, 238); g.lineTo(177 + i * 7, 254); g.lineTo(180 + i * 7, 238); g.fill(); } for (const sd of [-1, 1]) { g.beginPath(); g.arc(192 + sd * 15, 222, 4, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#0c0b0a'; g.font = 'bold 20px "IBM Plex Mono", monospace'; g.fillText('VOMITO DI LUCE', w / 2, h - 18); }
    else { g.fillStyle = '#12100d'; g.fillRect(0, 0, w, h); const gr = g.createRadialGradient(w * .58, h * .55, 10, w * .58, h * .55, 230); gr.addColorStop(0, 'rgba(190,176,150,.5)'); gr.addColorStop(1, 'rgba(18,16,13,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#6f6656'; g.beginPath(); g.moveTo(190, 230); g.quadraticCurveTo(150, 420, 170, 470); g.lineTo(250, 470); g.quadraticCurveTo(250, 320, 236, 232); g.fill(); g.fillStyle = '#b8ac94'; g.beginPath(); g.moveTo(236, 236); g.quadraticCurveTo(300, 380, 290, 470); g.lineTo(232, 470); g.quadraticCurveTo(240, 330, 226, 240); g.fill(); g.fillStyle = '#d8d0bc'; g.beginPath(); g.moveTo(186, 150); g.lineTo(212, 132); g.lineTo(240, 150); g.lineTo(232, 226); g.lineTo(190, 222); g.closePath(); g.fill(); g.strokeStyle = '#3a342a'; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(196 + i * 5, 156); g.lineTo(194 + i * 5, 218); g.stroke(); } g.strokeStyle = '#050505'; g.lineWidth = 3; for (let i = 0; i < 40; i++) { g.beginPath(); g.moveTo(236 + Math.random() * 30, 176 + Math.random() * 46); g.lineTo(236 + Math.random() * 30, 176 + Math.random() * 46); g.stroke(); } drawLogo(g, 18, 14, 96, 120, '#b9ae92', .85); }
    for (let i = 0; i < 2600; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(0,0,0,.07)' : 'rgba(255,240,210,.04)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 1); }
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2 + 2); g.moveTo(w / 2, 0); g.lineTo(w / 2 - 1, h); g.stroke();
  };
  paint(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; whenLogo(() => { paint(); t.needsUpdate = true; }); return t;
}
// v30: the posters are real covers (assets/inspiration), printed as gig posters for the house's own
// bands. Each is composed on a paper sheet: the cover, the name, a small venue line, grain and folds.
const COVERS = {
  dedus: { file: 'poster6.jpeg', title: 'AB DEDUS SPIEGL CABDAMION', font: '"Pirata One", serif', sub: 'DAL VIVO · EX MACELLO COMUNALE · ORE 03:17', bg: '#0d0b09', fg: '#e9dfc8' },
  ephemeral: { file: 'poster7.jpeg', title: 'THE ENDLESS EPHEMERAL', font: '500 1px "IBM Plex Mono", monospace', sub: 'NUOVO NASTRO · IN VENDITA AL BANCO DEL CIRCOLO', bg: '#cfd9c8', fg: '#1d2a1c' },
  santgrouse: { file: 'poster9.jpg', title: 'SANTGROUSE', font: '"IM Fell English", serif', sub: 'CONCERTO · CIRCOLO LA FORNACE · INGRESSO LIBERO', bg: '#e8e2d2', fg: '#141210' },
  satragnosium: { file: 'poster10.png', title: 'SATRAGNOSIUM', font: '"Pirata One", serif', sub: 'TOUR DELLA BASSA · AUTUNNO 2003', bg: '#1a0705', fg: '#e6c79a' },
  lithogon: { file: 'poster11.png', title: 'LITHOGON MOLENS INFANTIUM', font: '"IM Fell English", serif', sub: 'DEMO · CASELLA POSTALE 14', bg: '#0b0a09', fg: '#d9cfbd' },
  nameless: { file: 'poster5.jpg', title: null, bg: '#090807' }
};
const _coverImg = {};
function coverTexture(key) {
  const parts = key.split(':'), id = parts[0], mod = parts.find(x => x === 'faded' || x === 'damp'), tear = +((parts.find(x => /^t\d+$/.test(x)) || 't0').slice(1)) / 100, keepTitle = parts.includes('keeptitle'), seed = +((parts.find(x => /^s\d+$/.test(x)) || 's1').slice(1));
  const C = COVERS[id], w = 600, h = 800, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const paint = (img) => {
    g.fillStyle = C.bg; g.fillRect(0, 0, w, h);
    const bottom = C.title ? 610 : 770, bx = 30, by = 30, bw = w - 60, bh = bottom - by;
    if (img) { const s = Math.max(bw / img.width, bh / img.height), sw = bw / s, sh = bh / s; g.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, bx, by, bw, bh); }
    if (C.title) {
      g.fillStyle = C.fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      const fam = C.font.replace(/^[0-9]+ 1px /, ''); const weight = /^500/.test(C.font) ? '500 ' : '';
      let size = 96; g.font = `${weight}${size}px ${fam}`; while (g.measureText(C.title).width > w - 70 && size > 20) { size -= 2; g.font = `${weight}${size}px ${fam}`; }
      if (g.measureText(C.title).width > w - 70) { const words = C.title.split(' '), half = Math.ceil(words.length / 2); size = 64; g.font = `${weight}${size}px ${fam}`; const l1 = words.slice(0, half).join(' '), l2 = words.slice(half).join(' '); while (Math.max(g.measureText(l1).width, g.measureText(l2).width) > w - 70 && size > 20) { size -= 2; g.font = `${weight}${size}px ${fam}`; } g.fillText(l1, w / 2, 660); g.fillText(l2, w / 2, 660 + size * 1.02); }
      else g.fillText(C.title, w / 2, 675);
      g.font = '500 15px "IBM Plex Mono", monospace'; g.globalAlpha = .8; g.fillText(C.sub, w / 2, 770); g.globalAlpha = 1;
    }
    // paper: grain, two folds, a darker rim, tape marks; a faded copy has been in the sun
    for (let i = 0; i < 3200; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(0,0,0,.08)' : 'rgba(255,240,210,.05)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 1); }
    g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2 + 2); g.moveTo(w / 2, 0); g.lineTo(w / 2 - 1, h); g.stroke();
    const rim = g.createRadialGradient(w / 2, h / 2, h * .35, w / 2, h / 2, h * .72); rim.addColorStop(0, 'rgba(0,0,0,0)'); rim.addColorStop(1, 'rgba(20,12,4,.45)'); g.fillStyle = rim; g.fillRect(0, 0, w, h);
    if (mod === 'faded') { g.fillStyle = 'rgba(214,170,120,.42)'; g.globalCompositeOperation = 'screen'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; }
    if (mod === 'damp') { for (let i = 0; i < 14; i++) { const x = Math.random() * w, y = Math.random() * h, r = 30 + Math.random() * 90, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(60,44,20,.35)'); gr.addColorStop(1, 'rgba(60,44,20,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); } }
    relic(g, w, h, seed, tear, keepTitle);
    t.needsUpdate = true;
  };
  paint(null);
  const src = './assets/inspiration/' + C.file;
  const done = (img) => { paint(img); (document.fonts?.ready || Promise.resolve()).then(() => paint(img)); };
  if (_coverImg[src]?.complete && _coverImg[src].naturalWidth) done(_coverImg[src]);
  else { const img = _coverImg[src] || (_coverImg[src] = new Image()); img.addEventListener('load', () => done(img)); if (!img.src) img.src = src; }
  return t;
}
// v31: every poster is old: foxed, creased, the ink sunk into the paper, sepia; and torn, from a nibbled
// edge to most of it gone. Torn-away paper is transparent (cut out of the canvas), with a pale fibrous rim
// along each tear, the way paper actually rips.
function relic(g, w, h, seed, tear, keepTitle) {
  let r = seed * 9301 + 49297; const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(176,140,92,.55)'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 70; i++) { const x = rnd() * w, y = rnd() * h, rr = 2 + rnd() * 9; g.fillStyle = `rgba(${110 + rnd() * 40},${70 + rnd() * 20},30,${.15 + rnd() * .3})`; g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = 'rgba(30,20,10,.28)'; g.lineWidth = 1; for (let i = 0; i < 5; i++) { g.beginPath(); let x = rnd() * w, y = rnd() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (rnd() - .5) * 120; y += (rnd() - .3) * 90; g.lineTo(x, y); } g.stroke(); }
  if (tear <= 0) return;
  // ragged outline: everything outside it goes
  const edge = (n, amp) => { const pts = []; for (let i = 0; i <= n; i++) pts.push(i / n); return pts.map(u => amp * (.3 + rnd())); };
  const amp = 6 + tear * 18; g.globalCompositeOperation = 'destination-in'; g.fillStyle = '#000'; g.beginPath();
  const N = 30, top = edge(N, amp), right = edge(N, amp), bottom = edge(N, amp), left = edge(N, amp);
  for (let i = 0; i <= N; i++) g.lineTo(i / N * w, top[i]); for (let i = 0; i <= N; i++) g.lineTo(w - right[i], i / N * h);
  for (let i = 0; i <= N; i++) g.lineTo(w - i / N * w, h - bottom[i]); for (let i = 0; i <= N; i++) g.lineTo(left[i], h - i / N * h); g.closePath(); g.fill();
  // pieces ripped out from the edges; a heavily torn sheet loses a whole corner, sometimes half
  g.globalCompositeOperation = 'source-over';
  const chunks = Math.round(1 + tear * 5);
  const cut = (poly) => { g.save(); g.globalCompositeOperation = 'source-atop'; g.strokeStyle = 'rgba(236,226,204,.95)'; g.lineWidth = 7; g.beginPath(); poly.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.stroke(); g.restore(); g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.beginPath(); poly.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); g.restore(); };
  for (let i = 0; i < chunks; i++) {
    const side = Math.floor(rnd() * (keepTitle ? 3 : 4)), along = rnd(), depth = (40 + rnd() * 140) * (.4 + tear), width = (60 + rnd() * 160) * (.5 + tear);
    const [sx, sy, nx, ny, tx, ty] = [[along * w, 0, 0, 1, 1, 0], [w, along * h * (keepTitle ? .7 : 1), -1, 0, 0, 1], [0, along * h * (keepTitle ? .7 : 1), 1, 0, 0, 1], [along * w, h, 0, -1, 1, 0]][side];
    const poly = [[sx - tx * width / 2 - nx * 20, sy - ty * width / 2 - ny * 20]]; const steps = 9;
    for (let k = 1; k < steps; k++) { const u = k / steps, bulge = Math.sin(u * Math.PI) * depth; poly.push([sx + tx * (u - .5) * width + nx * bulge + (rnd() - .5) * 26, sy + ty * (u - .5) * width + ny * bulge + (rnd() - .5) * 26]); }
    poly.push([sx + tx * width / 2 - nx * 20, sy + ty * width / 2 - ny * 20]); cut(poly);
  }
  if (tear > .55 && !keepTitle) { const cx = rnd() < .5 ? 0 : w, k = (tear - .45) * 1.3; const poly = [[cx, -20], [cx + (cx ? -1 : 1) * w * k, -20]]; for (let i = 1; i < 8; i++) poly.push([cx + (cx ? -1 : 1) * w * k * (1 - i / 8) + (rnd() - .5) * 40, h * i / 8 * (.6 + k)]); poly.push([cx, h * (.6 + k)]); cut(poly); }
  g.globalCompositeOperation = 'source-over';
}
function addPoster(group, kind, x, y, z, rotY, title, text, scale = 1) {
  const isCover = !!COVERS[kind.split(':')[0]];
  const m = new THREE.Mesh(new THREE.PlaneGeometry(.62 * scale, .83 * scale), new THREE.MeshStandardMaterial({ map: isCover ? coverTexture(kind) : posterTexture(kind), roughness: .95, alphaTest: isCover ? .5 : 0 })); m.position.set(x, y, z); m.rotation.y = rotY; m.rotation.z = (Math.random() - .5) * .05; m.receiveShadow = true; group.add(m);
  if (isCover) { const nail = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .02, 6), mat(0x3a2a1c, .6, { metalness: .5 })); nail.rotation.x = Math.PI / 2; nail.position.set(0, .36 * scale, .01); m.add(nail); }
  else for (const [dx, dy] of [[-.27, .37], [.27, .37]]) { const tape = new THREE.Mesh(new THREE.PlaneGeometry(.09 * scale, .035 * scale), new THREE.MeshStandardMaterial({ color: 0xcfc4a0, roughness: 1, transparent: true, opacity: .8 })); tape.position.set(dx * scale, dy * scale, .002); tape.rotation.z = dx > 0 ? -.5 : .5; m.add(tape); }
  const off = new THREE.Vector3(Math.sin(rotY), 0, Math.cos(rotY)).multiplyScalar(.7);
  addLook(group, x + off.x, y, z + off.z, title, text, 2.0); return m;
}
function buildPostersV12() {
  const H = zones.home.group, R = zones.ruin.group, C = zones.cellar.group, A = zones.abattoir.group;
  addPoster(H, 'dedus:t25:s7:keeptitle', 9.62, 1.95, 3.4, -Math.PI / 2, 'Old paper on the east wall', 'Foxed brown to the edges, pinned high where nobody reaches. A winged thing folded into an altar. Worn letters: AB DEDUS SPIEGL CABDAMION. A second date in pencil underneath.');
  addFlatPoster(H, 'ephemeral:t30:s3', -8.12, .885, -6.3, .35, 'A sheet under the bread', 'Folded into four to keep the kitchen table clean. Crumbs in the creases. Hospital green, a pale curve that might be a worm, thorns. The print is older than the table.', .75);
  addFloorPoster(H, 'santgrouse:t45:s11', 5.4, 7.6, 2.6, 'Trodden paper by the door', 'Two faces in profile, from some old medical book. Boots have taken most of the second one.', .8);
  addFloorPoster(R, 'lithogon:t50:s5', 6.9, -2.7, 1.2, 'Paper against the skirting', 'Fallen and half curled. A grey arm, a mouth. The rest is face down.');
  addPoster(R, 'ephemeral:faded:t70:s9', -3.5, 1.85, -7.72, 0, 'A strip of paper over the damp', 'Sun-bleached almost to nothing. A thorn, part of a pale face. Behind it the damp has the shape of a hand.', .85);
  addPoster(C, 'lithogon:t45:s2', -8.78, 1.7, 2.6, Math.PI / 2, 'A sheet nailed to the wall', 'The top torn away. Grey hands, something small held in them. What is left of the eyes has been scratched out with something fine.', 1.05);
  addPoster(A, 'satragnosium:t60:s4', -11.72, 2.0, 1.5, Math.PI / 2, 'What is left of a red poster', 'Most of it gone in strips. Something pale, opened, full of round eggs. Someone has ticked each egg in biro.');
  if (porch.hall) { porch.hall.userData.interactables = []; addPoster(porch.hall, 'santgrouse:t55:s6', .45, 1.75, -11.13, 0, 'Half a sheet by the coats', 'One profile left, a ring drawn round the eye in biro. The other half went long ago; the nail is still there.', .8); }
}

// v31: the elbow bends first, so the hand comes up close along the body; the shoulder follows
function smokerArm(S) { const A = S.npc.rig.arms[1], l = S.lift || 0, sm = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, e = sm(l), ee = sm(l * 1.7), es = sm((l - .25) / .75); A.sh.rotation.x = THREE.MathUtils.lerp(.06, SMOKE_POSE.shX, es); A.sh.rotation.y = THREE.MathUtils.lerp(0, SMOKE_POSE.shY, es); A.sh.rotation.z = THREE.MathUtils.lerp(-.1, SMOKE_POSE.shZ, e); A.el.rotation.x = THREE.MathUtils.lerp(-.12, SMOKE_POSE.elX, ee); A.wr.rotation.x = THREE.MathUtils.lerp(0, SMOKE_POSE.wrX, e); A.wr.rotation.z = THREE.MathUtils.lerp(0, SMOKE_POSE.wrZ, e); }
var SMOKE_POSE = { shX: -1.25, shY: -.75, shZ: -.2, elX: -2.35, wrX: -.2, wrZ: -.3 };
// v31: the cigarette is oriented from the body, not fixed to the wrist. How people hold and smoke one:
// it sits between the index and middle fingers a little below the knuckles; brought to the mouth, the
// palm faces the face, the filter rests between the lips and the cigarette points straight out from the
// mouth (perpendicular to the face), tilted 10-15 degrees down; between draws it rides between the
// fingers pointing forward and slightly down, the ember away from the body. Position and direction are
// blended with the lift of the arm, so it travels with the hand and arrives at the lips straight.
const _cg = { a: new THREE.Vector3(), b: new THREE.Vector3(), d: new THREE.Vector3(), r: new THREE.Vector3(), q: new THREE.Quaternion(), wq: new THREE.Quaternion(), hq: new THREE.Quaternion(), up: new THREE.Vector3(0, 1, 0) };
function smokerCig(S) {
  const P = S.npc.rig, A = P.arms[1], cig = S.cig; if (!cig || !P.head) return;
  const l = S.lift || 0, e = l * l * (3 - 2 * l), k = P.k || 1;
  P.root.updateWorldMatrix(true, true);
  // where the fingers hold it: in the gap between index and middle finger
  A.wr.localToWorld(_cg.a.set(-.006 * k, -.1 * k, .018 * k));
  // direction at rest: the way the body faces, a little down and out to the side of the hand
  P.root.getWorldQuaternion(_cg.wq); _cg.r.set(.35, -.45, 1).normalize().applyQuaternion(_cg.wq);
  // at the lips: straight out of the mouth, along the face's forward axis, tilted down
  P.head.getWorldQuaternion(_cg.hq); _cg.d.set(0, -.22, 1).normalize().applyQuaternion(_cg.hq);
  (P.mouth || P.head).getWorldPosition(_cg.b); _cg.b.addScaledVector(_cg.d, .012 * k);
  const dir = _cg.r.lerp(_cg.d, e).normalize(), pos = _cg.a.lerp(_cg.b, e * e);
  // the cigarette's own axis is +y, filter at the bottom: put the filter end at pos
  pos.addScaledVector(dir, .026 * k);
  _cg.q.setFromUnitVectors(_cg.up, dir);
  A.wr.getWorldQuaternion(_cg.wq); cig.quaternion.copy(_cg.wq.invert().multiply(_cg.q));
  cig.position.copy(A.wr.worldToLocal(pos));
}
// =============================================================================
// v17 — from the inspiration folder: voided people (dirty outside or rotten inside),
// faces that come apart as the night goes on, an image that surfaces on objects,
// a face over the house, the oil lamp over the table, and a few places.
// =============================================================================

// ---- Dirt on cloth: the weave, then what the person has been doing in it --------
function grimeTexture(baseTex, kind, seed = 1) {
  const src = baseTex.image, c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.drawImage(src, 0, 0, 256, 256);
  let r = seed * 7919; const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  const col = { blood: [90, 18, 10], soot: [20, 18, 15], oil: [14, 12, 8], mortar: [150, 146, 132], ash: [110, 104, 92], wax: [210, 200, 170] }[kind] || [40, 30, 20];
  // ash falls in small dry flecks, and gets rubbed in below the breastbone
  if (kind === 'ash') { for (let i = 0; i < 90; i++) { const x = rnd() * 256, y = 90 + Math.pow(rnd(), .8) * 166, rr = .8 + rnd() * 2.6; g.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${.1 + rnd() * .22})`; g.beginPath(); g.ellipse(x, y, rr, rr * (.35 + rnd() * .5), rnd() * 3, 0, Math.PI * 2); g.fill(); } }
  const n = kind === 'blood' ? 22 : kind === 'ash' ? 0 : 34;
  for (let i = 0; i < n; i++) {
    const x = rnd() * 256, y = kind === 'mortar' || kind === 'oil' ? 140 + rnd() * 116 : rnd() * 256, rr = 4 + rnd() * (kind === 'blood' ? 26 : 18);
    const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},${.35 + rnd() * .4})`); gr.addColorStop(1, `rgba(${col[0]},${col[1]},${col[2]},0)`);
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rr, rr * (.5 + rnd()), rnd() * 3, 0, Math.PI * 2); g.fill();
    if (kind === 'blood' && rnd() < .5) { g.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},.55)`; g.fillRect(x, y, 1.5 + rnd() * 2, 10 + rnd() * 40); }
  }
  for (let i = 0; i < (kind === 'ash' ? 300 : 900); i++) { g.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${rnd() * .12})`; g.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 2, 1); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.copy(baseTex.repeat || new THREE.Vector2(1, 1)); return t;
}
// A face coming apart: dark and flesh-pink strokes dragged across it, in the manner of a
// smeared portrait. It sits just in front of the face and grows with the night.
function smearTexture(seed) {
  return canvasTex(128, 160, (g, w, h) => {
    g.clearRect(0, 0, w, h); let r = seed * 7919; const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 26; i++) {
      const x = 20 + rnd() * 88, y = 30 + rnd() * 110, len = 14 + rnd() * 46, a = -0.6 + rnd() * 1.2;
      g.strokeStyle = rnd() < .55 ? `rgba(${20 + rnd() * 30},${14 + rnd() * 20},${16 + rnd() * 20},${.35 + rnd() * .45})` : `rgba(${150 + rnd() * 60},${80 + rnd() * 40},${80 + rnd() * 40},${.25 + rnd() * .35})`;
      g.lineWidth = 3 + rnd() * 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len * .6); g.stroke();
    }
    g.globalCompositeOperation = 'destination-in'; const m = g.createRadialGradient(64, 85, 10, 64, 85, 70); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(0, 0, w, h);
  });
}
function applyCorruption(npc, P) {
  const C = CORRUPTION[personaKey(npc)]; if (!C) return; npc.corruption = C;
  const head = P.head, skinMat = P.skinMat || head.children[0]?.material;
  if (C.kind === 'external') {
    const tm = P.chestMesh.material; if (tm.map) { tm.map = grimeTexture(tm.map, C.stain, personaKey(npc).length); tm.needsUpdate = true; }
    const lm = (P.trousers || P.legs[0].th.children[0])?.material; if (lm?.map) { lm.map = grimeTexture(lm.map, C.stain === 'blood' ? 'soot' : C.stain, 3); lm.needsUpdate = true; }
    // the hands carry it most: a separate material so the face stays clean
    const hm = (skinMat || new THREE.MeshStandardMaterial()).clone(); hm.color.lerp(new THREE.Color(C.hands), .55);
    if (P.handMesh) P.handMesh.material = hm; else P.arms.forEach(a => a.wr.traverse(m => { if (m.isMesh) m.material = hm; }));
    if (C.stain === 'blood') { const am = P.hips.children.find(c => c.isMesh && c.geometry.type === 'CylinderGeometry' && c.material.map); if (am) { am.material = am.material.clone(); am.material.map = grimeTexture(am.material.map, 'blood', 9); } }
  } else {
    if (C.skin) { skinMat?.color.lerp(new THREE.Color(C.skin), .45); P.headMat?.color.lerp(new THREE.Color(C.skin), P.bigHead ? .22 : .45); P.neckMat?.color.lerp(new THREE.Color(C.skin), .3); }
    // rot is in the colour, not in stuck-on shapes: the skin above, darker lips, a mark at the throat
    if (C.lips && P.mouth) { const lm = new THREE.MeshStandardMaterial({ color: C.lips, roughness: .6 }); P.mouth.traverse(o => { if (o.isMesh && o !== P.cavity) o.material = lm; }); }
    if (C.bruise && !P.neckMat) { const bm = new THREE.MeshStandardMaterial({ color: 0x5a4250, roughness: 1, transparent: true, opacity: .35, depthWrite: false }); const b1 = new THREE.Mesh(new THREE.SphereGeometry(.026, 10, 8), bm); b1.scale.set(1.3, .7, .4); b1.position.set(.035, .02, .045); P.neck.add(b1); }
    if (C.cuts && !P.handMesh) (P.forearms || []).forEach(fa => { for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(.03, .003, .004), new THREE.MeshStandardMaterial({ color: 0x6a2018, roughness: .8 })); c.position.set(0, -.15 - i * .022, (.033 - i * .002) * P.spec.w); fa.add(c); } });
  }
  // every face can come apart; the internal ones start further gone
  const sm = new THREE.Mesh(new THREE.PlaneGeometry(.2, .25), new THREE.MeshBasicMaterial({ map: smearTexture(personaKey(npc).length * 13 + 5), transparent: true, opacity: 0, depthWrite: false }));
  sm.position.set(0, .1, P.bigHead ? .125 : .108); head.add(sm); npc.smear = sm; npc.smearBase = C.smear || 0;
}
function updateSmears(t) {
  const stations = ['franco', 'anna', 'marta', 'gabri', 'sergio', 'livia', 'walter', 'dario', 'remo'].filter(id => storyFlags.has('station-' + id)).length;
  const night = stations / 9, cam = updateSmears.v || (updateSmears.v = new THREE.Vector3()); camera.getWorldPosition(cam);
  (attachRig.list || []).forEach(n => {
    if (!n.smear || !n.object.visible) return;
    const wp = updateSmears.w || (updateSmears.w = new THREE.Vector3()); n.smear.getWorldPosition(wp); const d = wp.distanceTo(cam);
    // closer and later, worse; it breathes rather than sitting still
    const k = Math.min(.8, night * (.35 + n.smearBase) + Math.max(0, fear - .55) * .5) * THREE.MathUtils.clamp(1.3 - d / 4, 0, 1);
    n.smear.material.opacity = k * (.75 + Math.sin(t * .0013 + n.phase * 3) * .25);
    n.smear.rotation.z = Math.sin(t * .0007 + n.phase) * .08;
  });
}

// ---- The image that surfaces on objects ---------------------------------------
// A white face with black holes for eyes, nose and mouth. It lives under certain objects:
// a photograph, a television, a mirror, a calendar. Stare at one and it shows through for
// a moment. Each object does it once per visit, and each time it costs nerve.
function tensionFaceTexture() {
  if (tensionFaceTexture.t) return tensionFaceTexture.t;
  const t = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#efece4'; g.beginPath(); g.ellipse(128, 118, 74, 92, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#000'; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(128 + sd * 30, 100, 20, 14, sd * .15, 0, Math.PI * 2); g.fill(); }
    g.beginPath(); g.ellipse(120, 146, 6, 5, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(136, 146, 6, 5, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(128, 178, 34, 10, 0, 0, Math.PI * 2); g.fill(); g.fillRect(70, 186, 116, 90);
    // threshold grain: the image is a photocopy of a photocopy
    const d = g.getImageData(0, 0, w, h); for (let i = 0; i < d.data.length; i += 4) { const v = d.data[i] + (Math.random() - .5) * 90 > 128 ? 236 : 0; d.data[i] = d.data[i + 1] = v; d.data[i + 2] = v * .96; } g.putImageData(d, 0, 0);
  });
  tensionFaceTexture.t = t; return t;
}
function dimPhotoTexture(seed) {
  return canvasTex(128, 160, (g, w, h) => {
    let r = seed * 7919; const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
    g.fillStyle = '#3a342a'; g.fillRect(0, 0, w, h); const gr = g.createRadialGradient(64, 70, 5, 64, 70, 70); gr.addColorStop(0, 'rgba(160,146,120,.7)'); gr.addColorStop(1, 'rgba(40,34,26,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(30,26,20,.7)'; g.beginPath(); g.ellipse(64, 66, 22, 28, 0, 0, Math.PI * 2); g.fill(); g.fillRect(36, 96, 56, 64);
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * .2})`; g.fillRect(rnd() * w, rnd() * h, 2, 1); }
  });
}
const tension = { items: [], cd: 0 };
function addTensionItem(group, x, y, z, rotY, w, h, title, text, frame = true) {
  const mat = new THREE.MeshStandardMaterial({ map: dimPhotoTexture(tension.items.length + 3), roughness: .8 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.y = rotY; group.add(m);
  if (frame) { const fm = v7mat(0x2a2016, .7); for (const [dx, dy, fw, fh] of [[0, h / 2, w + .04, .03], [0, -h / 2, w + .04, .03], [w / 2, 0, .03, h], [-w / 2, 0, .03, h]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, .02), fm); b.position.set(dx, dy, -.005); m.add(b); } }
  const item = { mesh: m, base: mat.map, zone: group, stare: 0, used: false, flashT: 0 }; tension.items.push(item);
  const off = new THREE.Vector3(Math.sin(rotY), 0, Math.cos(rotY)).multiplyScalar(.6);
  addLook(group, x + off.x, y, z + off.z, title, text, 2.2);
  return item;
}
function updateTension(dt) {
  if (!gameStarted || gameEnded || !zone) return;
  const cam = updateTension.c || (updateTension.c = new THREE.Vector3()), dir = updateTension.d || (updateTension.d = new THREE.Vector3()), to = updateTension.o || (updateTension.o = new THREE.Vector3());
  camera.getWorldPosition(cam); camera.getWorldDirection(dir);
  tension.items.forEach(it => {
    if (it.flashT > 0) { it.flashT -= dt; if (it.flashT <= 0) { it.mesh.material.map = it.base; it.mesh.material.emissive?.setHex(0x000000); it.mesh.material.needsUpdate = true; } return; }
    if (it.zone !== zone.group || it.used) { it.stare = 0; return; }
    it.mesh.getWorldPosition(to); const d = to.distanceTo(cam); to.sub(cam).normalize();
    const looking = d < 4.2 && dir.dot(to) > .97 && (!storyScene || storyScene.type === 'hold');
    it.stare = looking ? it.stare + dt : Math.max(0, it.stare - dt * 2);
    if (it.stare > .7) {
      it.used = true; it.stare = 0; it.flashT = .16 + Math.random() * .08;
      it.mesh.material.map = tensionFaceTexture(); it.mesh.material.emissive = new THREE.Color(0x777770); it.mesh.material.emissiveMap = tensionFaceTexture(); it.mesh.material.needsUpdate = true;
      audio?.stinger(.55); fear = Math.min(1, fear + .07); glitchPulse = Math.max(glitchPulse, .7);
    }
  });
}
function resetTensionFor(name) { tension.items.forEach(it => { if (it.zone === zones[name]?.group) it.used = false; }); }

// ---- Places -----------------------------------------------------------------------
function buildPlacesV17() {
  const R = zones.road.group;
  // The farmhouse table: one oil lamp, low, in place of the ring of candles. Green-brown
  // around it, faces lit from above, the rest of the room falling away.
  const H = zones.home.group, T = storyRef.tableSeats;
  if (T) {
    H.children.filter(c => c.isGroup && Math.abs(c.position.x - T.top[0]) < .01 && Math.abs(c.position.z - T.top[1]) < .01 && Math.abs(c.position.y - 2.55) < .01).forEach(c => c.parent.remove(c));
    const L = new THREE.Group(); L.position.set(T.top[0], 2.15, T.top[1]); H.add(L);
    const iron = v7mat(0x1b1c1b, .5, { metalness: .6 }), tin = v7mat(0x2f3226, .5, { metalness: .4 });
    tubeBetween(L, [0, .2, 0], [0, 1.1, 0], .006, iron, 4);
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(.08, .34, .14, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0x2f3226, roughness: .5, metalness: .4, side: THREE.DoubleSide })); shade.position.y = .14; L.add(shade);
    const inside = new THREE.Mesh(new THREE.CylinderGeometry(.079, .335, .135, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0xe8dcc0, emissive: 0x6a5030, emissiveIntensity: .6, side: THREE.BackSide })); inside.position.y = .14; L.add(inside);
    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(.03, .045, .16, 14), new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffa850, emissiveIntensity: .7, transparent: true, opacity: .5 })); chimney.position.y = .02; L.add(chimney);
    const font = new THREE.Mesh(new THREE.SphereGeometry(.06, 14, 10), tin); font.scale.y = .6; font.position.y = -.08; L.add(font);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(.014, 8, 6), new THREE.MeshStandardMaterial({ color: 0x221a10, emissive: 0xffb860, emissiveIntensity: 4 })); flame.scale.y = 2.4; flame.position.y = .02; L.add(flame);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xffb466, transparent: true, opacity: .4, blending: THREE.AdditiveBlending, depthWrite: false })); halo.scale.set(1.1, 1.1, 1); L.add(halo);
    const lamp = new THREE.PointLight(0xffcf9c, 30, 11, 1.8); lamp.position.y = -.05; lamp.castShadow = !lowFx; if (lamp.castShadow) { lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -.002; lamp.shadow.radius = 4; } L.add(lamp);
    lampFlickers.push({ light: lamp, base: 30, flicker: .08, bulb: flame.material, phase: 5 });
    const z = zones.home; z.ambient.color.setHex(0x6f6a48); z.ambient.groundColor?.setHex(0x4a4338); z.ambient.intensity = .26; z.moon.intensity = .2;
    // what is on the table: eggs in cups, a sheet of flatbread, a block of butter with a knife in it
    const tx = T.top[0], ty = T.topY, tz = T.top[1] - 1.6, white = v7mat(0xe8e2d2, .5), china = v7mat(0xdcd6c6, .35);
    const bread = new THREE.Mesh(new THREE.PlaneGeometry(.26, .22), new THREE.MeshStandardMaterial({ map: canvasTex(128, 112, (g, w, h) => { g.fillStyle = '#d8c69a'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(90,60,30,.55)'; for (let y = 8; y < h; y += 9) for (let x = 6 + (y % 2) * 4; x < w; x += 9) g.fillRect(x, y, 3, 2); }), roughness: 1 })); bread.rotation.x = -Math.PI / 2; bread.position.set(tx + .1, ty + .006, tz + .25); H.add(bread);
    addLook(H, tx, ty + .2, tz + .2, 'The table, close', 'A sheet of flatbread, torn from one side only. Hands come into the lamplight and go out again. Nobody is eating; everybody is being fed.', 1.6);
    // the fridge: a glass bowl of raw meat on the middle shelf, lit from inside
    const F = storyRef.fridge; if (F) {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(.13, .1, .09, 22, 1, true), new THREE.MeshStandardMaterial({ color: 0xdfe8e4, roughness: .05, transparent: true, opacity: .35, side: THREE.DoubleSide })); bowl.position.set(.02, .875, .02); F.add(bowl);
      const flesh = new THREE.MeshStandardMaterial({ color: 0xc88a84, roughness: .35, emissive: 0x2a0806, emissiveIntensity: .3 });
      for (let i = 0; i < 9; i++) { const lump = new THREE.Mesh(new THREE.SphereGeometry(.04 + Math.random() * .025, 10, 8), flesh); lump.scale.set(1.3, .6, 1); lump.position.set(.02 + (Math.random() - .5) * .14, .86 + Math.random() * .04, .02 + (Math.random() - .5) * .12); lump.rotation.set(Math.random(), Math.random(), Math.random()); F.add(lump); }
      const juice = new THREE.Mesh(new THREE.CircleGeometry(.1, 18), new THREE.MeshStandardMaterial({ color: 0x8a3a30, roughness: .1, transparent: true, opacity: .6 })); juice.rotation.x = -Math.PI / 2; juice.position.set(.02, .833, .02); F.add(juice);
      addLook(H, -6.0, 1.0, -7.7, 'The refrigerator', 'Milk, a jar of something red, and on the middle shelf a glass bowl of raw meat in its own pale water. Franco says it is pork. Nobody has bought pork this week.', 1.6);
    }
  }
  // the lesson: in the slaughterhouse a sheet-covered body on a table, one forearm opened
  // to show the tendons, and benches in tiers around it, all facing the one chair.
  const A = zones.abattoir.group, ax = -7.6, az = 5.2;
  addWoodTable(A, ax, az, 2.0, .8, .78, 91);
  const sheet = new THREE.Mesh(new THREE.CapsuleGeometry(.2, 1.3, 6, 12), new THREE.MeshStandardMaterial({ map: fabricTexture('apron', 0xd8d2c2), roughness: 1 })); sheet.rotation.z = Math.PI / 2; sheet.scale.set(1, 1, .6); sheet.position.set(ax, .92, az); A.add(sheet);
  const pale = v7mat(0xc9b8a2, .8), red = new THREE.MeshStandardMaterial({ color: 0x7a1e14, roughness: .35, emissive: 0x1a0402 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(.11, 14, 10), pale); head.position.set(ax - .95, .93, az); A.add(head);
  const arm = new THREE.Group(); arm.position.set(ax - .1, .9, az + .3); A.add(arm);
  const fore = new THREE.Mesh(new THREE.CapsuleGeometry(.04, .36, 4, 8), pale); fore.rotation.z = Math.PI / 2; arm.add(fore);
  for (let i = 0; i < 6; i++) { const ten = new THREE.Mesh(new THREE.CylinderGeometry(.005, .007, .3, 5), red); ten.rotation.z = Math.PI / 2; ten.position.set(0, .03, -.025 + i * .01); arm.add(ten); }
  const hook = new THREE.Mesh(new THREE.TorusGeometry(.03, .004, 4, 10, Math.PI), v7mat(0x9a9a92, .2, { metalness: .9 })); hook.position.set(.1, .06, 0); arm.add(hook);
  for (let row = 0; row < 3; row++) for (let k = -2; k <= 2; k++) { const a = k * .32, r = 2.0 + row * .7; const bx = ax + Math.sin(a) * r * .6 + 1.4, bz = az + Math.cos(a) * r - .6; addBench(A, bx, bz, a + Math.PI); }
  addWoodChair(A, ax - .2, az - 1.0, 0, 1.08);
  addLamp(A, ax, 2.6, az, { style: 'pendant', color: 0xfff0d0, intensity: 5, distance: 6, flicker: .05, shadow: true });
  addLook(A, ax, 1.2, az, 'The lesson', 'A body under a sheet. One forearm has been opened along its length and pinned back, so the cords that close the hand can be seen. Benches in tiers face it, worn smooth. One chair at the head, higher than the rest. Someone taught here, and everyone else watched.', 2.4);
  // a cross by the lane, a rag nailed to it, fog lit from behind
  const cross = new THREE.Group(); cross.position.set(-9.5, 0, -3.8); R.add(cross); const wood = v7mat(0x1a1410, 1);
  const mound = new THREE.Mesh(new THREE.SphereGeometry(.8, 10, 6), v7mat(0x1a1612, 1)); mound.scale.y = .25; cross.add(mound);
  addBox(cross, 0, 1.7, 0, .14, 3.4, .14, wood); addBox(cross, 0, 2.55, 0, 1.5, .12, .12, wood, { rotation: [0, 0, -.06] });
  const rag = new THREE.Mesh(new THREE.PlaneGeometry(.38, 1.05, 4, 8), new THREE.MeshStandardMaterial({ color: 0x2a2620, roughness: 1, side: THREE.DoubleSide })); const ra = rag.geometry.attributes.position; for (let i = 0; i < ra.count; i++) { const y = ra.getY(i); ra.setX(i, ra.getX(i) * (1 - (.5 - y) * .4) + Math.sin(y * 9) * .03); ra.setZ(i, Math.sin(y * 6 + ra.getX(i) * 5) * .05); } rag.geometry.computeVertexNormals(); rag.position.set(-.45, 2.0, .08); cross.add(rag); storyRef.crossRag = rag;
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xe8dcc0, transparent: true, opacity: .38, depthWrite: false })); glow.scale.set(7, 5, 1); glow.position.set(-1.2, 2.2, -2.2); cross.add(glow);
  addLook(R, -9.5, 1.6, -3.0, 'A cross by the lane', 'Two planks and a rag nailed to the arm, black with damp. No name, no date. The fog behind it is lit from somewhere you cannot see.', 3);
  // the empty house: a body laid out on the mattress under a sheet, dark flowers on it,
  // a calendar on the wall stopped at the 17th
  const RU = zones.ruin.group, bed = new THREE.Group(); bed.position.set(4.6, .2, 4.6); bed.rotation.y = -.2; RU.add(bed);
  const shroud = new THREE.Mesh(new THREE.CapsuleGeometry(.22, 1.2, 6, 12), new THREE.MeshStandardMaterial({ color: 0xe0dccf, roughness: 1 })); shroud.rotation.z = Math.PI / 2; shroud.scale.set(1, 1, .55); shroud.position.set(0, .1, 0); bed.add(shroud);
  const face = new THREE.Mesh(new THREE.SphereGeometry(.1, 12, 10), v7mat(0xb8ae9a, .9)); face.position.set(-.82, .14, 0); bed.add(face);
  const petal = new THREE.MeshStandardMaterial({ color: 0x2a0a0c, roughness: .8 });
  for (let i = 0; i < 18; i++) { const fl = new THREE.Group(); fl.position.set(-.8 + Math.random() * 1.6, .24 + Math.random() * .04, (Math.random() - .5) * .5); for (let k = 0; k < 5; k++) { const p = new THREE.Mesh(new THREE.SphereGeometry(.03, 6, 5), petal); p.scale.set(1, .4, .7); p.position.set(Math.cos(k * 1.26) * .02, 0, Math.sin(k * 1.26) * .02); fl.add(p); } bed.add(fl); }
  const cal = new THREE.Mesh(new THREE.PlaneGeometry(.34, .5), new THREE.MeshStandardMaterial({ map: canvasTex(128, 188, (g, w, h) => { g.fillStyle = '#d8d0bc'; g.fillRect(0, 0, w, h); g.fillStyle = '#4a4438'; g.fillRect(10, 10, w - 20, 70); g.fillStyle = '#1a1612'; g.font = 'bold 54px serif'; g.textAlign = 'center'; g.fillText('17', w / 2, 150); g.font = '13px monospace'; g.fillText('FEBBRAIO', w / 2, 100); }), roughness: 1 })); cal.position.set(7.86, 2.0, 4.4); cal.rotation.y = -Math.PI / 2; RU.add(cal);
  addLook(RU, 4.6, .8, 4.6, 'The bed', 'Someone laid out under a clean sheet, the only clean thing in the house. Dark flowers dropped over the body one at a time, not arranged. On the wall the calendar is stopped at the seventeenth.', 2.2);
  // the dark room: at the far end, a bird built out of coats, its neck reaching for the ceiling
  const D = zones.darkroom.group, bird = new THREE.Group(); bird.position.set(1.2, 0, -10.6); bird.rotation.y = .4; D.add(bird);
  const coat = new THREE.MeshStandardMaterial({ map: fabricTexture('wool', 0x1c1f26), roughness: 1, color: 0xffffff });
  const bodyB = new THREE.Mesh(new THREE.SphereGeometry(.6, 12, 10), coat); bodyB.scale.set(.8, 1.2, 1); bodyB.position.y = 1.4; bird.add(bodyB);
  for (const sd of [-1, 1]) { const wing = new THREE.Mesh(new THREE.ConeGeometry(.4, 1.5, 6, 1, true), coat); wing.position.set(sd * .45, 1.2, -.1); wing.rotation.z = sd * .5; wing.rotation.x = .3; bird.add(wing); }
  const neck = inkCurveTube([[0, 1.9, 0], [.05, 2.5, .1], [.1, 3.0, .05], [.25, 3.4, -.1], [.45, 3.6, -.25]], .09, coat); bird.add(neck);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(.07, .4, 6), v7mat(0x0a0a0a, .6)); beak.position.set(.62, 3.62, -.36); beak.rotation.z = -1.0; bird.add(beak);
  for (const sd of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(.025, .02, .9, 5), v7mat(0x2a2620, .6)); leg.position.set(sd * .15, .45, 0); bird.add(leg); }
  addLook(D, 1.2, 1.6, -9.6, 'The bird', 'A bird as tall as the ceiling, made of coats: twelve of them, buttoned into each other, a broom handle for a neck and a shoe for a beak. Its head is turned toward the wall, the way something looks away when it is ashamed.', 2.6);
  // the image under things: photographs, a television, a mirror
  addTensionItem(H, -9.62, 1.9, 1.4, Math.PI / 2, .3, .38, 'A photograph', 'A face, too dark to make out. The longer you look the less it is a person.');
  addTensionItem(H, 2.1, 2.25, -8.62, 0, .5, .4, 'The portrait, close', 'The scratched-out family portrait. Under the scratches the paper is white.', false);
  addTensionItem(RU, -6.2, .62, -4.6, Math.PI / 2 - .3, .55, .42, 'The television', 'The dead set. Its glass holds a reflection that does not quite match the room.', false);
  addTensionItem(zones.cellar.group, 8.8, 1.6, -2.4, -Math.PI / 2, .3, .4, 'A photograph in the cellar', 'Pinned to the beam with a nail through the forehead.');
  addTensionItem(zones.church.group, -8.75, 1.7, 4.2, Math.PI / 2, .34, .44, 'A memorial card', 'A dead man’s card, the kind handed out at funerals. The face has been rubbed with a thumb until it is white.');
  addTensionItem(D, -9.8, 1.5, 6.5, Math.PI / 2, .3, .38, 'A photograph in the dark', 'You only see it when the beam crosses it.');
  // two more tape-cover posters for the walls, in red and in ink
  addFloorPoster(H, 'satragnosium:damp:t50:s8', 7.55, -1.35, -.4, 'Paper under the harpsichord', 'Slid underneath, face down. Through the back of it: red, and the shape of eggs.', .8);
  addFlatPoster(RU, 'nameless:t35:s12', -2.55, storyRef.ruinTableTop || .82, -3.95, -.3, 'A photocopy on the table', 'Weighed down with a cup ring. A figure made of moss, or hair, one red eye. The mark in the corner will not be read.', .7);
}

// ---- v18: beer, profanity, posters on the floor ------------------------------------
function beerLabelTexture(seed = 1, scrawl = '') {
  return canvasTex(256, 128, (g, w, h) => {
    let r = seed * 7919; const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
    g.fillStyle = '#d9cba0'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#8a1c14'; g.fillRect(0, 0, w, 18); g.fillRect(0, h - 18, w, 18);
    g.strokeStyle = '#3a2a18'; g.lineWidth = 2; g.beginPath(); g.ellipse(w / 2, h / 2, 70, 40, 0, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#1e1a14'; g.textAlign = 'center'; g.font = 'bold 22px "Pirata One", serif'; g.fillText('Birra del Po', w / 2, h / 2 - 2);
    g.font = '10px "IBM Plex Mono", monospace'; g.fillText('BIONDA · DOPPIO MALTO', w / 2, h / 2 + 16); g.fillStyle = '#ecdcb0'; g.fillText('CREMONA · DAL 1921', w / 2, 13); g.fillText('66 cl · 5,2% vol', w / 2, h - 5);
    g.fillStyle = '#8a1c14'; g.beginPath(); g.moveTo(w / 2, h / 2 - 34); g.lineTo(w / 2 - 6, h / 2 - 24); g.lineTo(w / 2 + 6, h / 2 - 24); g.fill();
    if (scrawl) { g.save(); g.translate(w / 2 + 10, h / 2 + 8); g.rotate(-.12); g.fillStyle = 'rgba(20,24,60,.85)'; g.font = '20px "Reenie Beanie", cursive'; g.fillText(scrawl, 0, 0); g.restore(); }
    for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(80,60,30,${rnd() * .25})`; g.beginPath(); g.arc(rnd() * w, rnd() * h, 4 + rnd() * 14, 0, Math.PI * 2); g.fill(); }
    if (rnd() < .5) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(w * rnd(), 0, 30, h); }
  });
}
function addBeer(group, x, y, z, { seed = 1, fallen = false, level = .4, scrawl = '' } = {}) {
  const b = new THREE.Group(); b.position.set(x, y, z); group.add(b);
  const glass = new THREE.MeshStandardMaterial({ color: 0x3a1e08, roughness: .12, metalness: .1, transparent: true, opacity: .82 });
  const body = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [.036, 0], [.038, .01], [.038, .2], [.032, .23], [.014, .26], [.013, .31], [.015, .315], [.0, .315]].map(([a, c]) => new THREE.Vector2(a, c)), 20), glass); b.add(body);
  if (level > 0) { const beer = new THREE.Mesh(new THREE.CylinderGeometry(.034, .034, .2 * level, 16), new THREE.MeshStandardMaterial({ color: 0x8a5a14, roughness: .3, transparent: true, opacity: .7 })); beer.position.y = .1 * level + .004; b.add(beer); }
  const label = new THREE.Mesh(new THREE.CylinderGeometry(.0385, .0385, .075, 20, 1, true, -1.3, 2.6), new THREE.MeshStandardMaterial({ map: beerLabelTexture(seed, scrawl), roughness: .9 })); label.position.y = .1; b.add(label);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(.0142, .0142, .02, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0x8a1c14, roughness: .8 })); neck.position.y = .285; b.add(neck);
  if (fallen) { b.rotation.z = Math.PI / 2 - .05; b.position.y += .038; b.rotation.y = seed; const spill = new THREE.Mesh(new THREE.CircleGeometry(.12, 16), new THREE.MeshStandardMaterial({ color: 0x6a4410, roughness: .05, transparent: true, opacity: .45 })); spill.rotation.x = -Math.PI / 2; spill.scale.set(1.4, .7, 1); spill.position.set(x + .12, y + .002, z); group.add(spill); }
  return b;
}
function buildTableDetailsV18() {
  const H = zones.home.group, T = storyRef.tableSeats; if (!T) return;
  const tx = T.top[0], ty = T.topY, tz = T.top[1];
  // v60: the table is cleared. No bottles, no caps: the rings they left and one ashtray are enough.
  // a glass, half drunk, foam gone flat; wet rings everywhere
  const gl = new THREE.Mesh(new THREE.CylinderGeometry(.034, .028, .12, 18, 1, true), new THREE.MeshStandardMaterial({ color: 0xd8e0d8, roughness: .05, transparent: true, opacity: .3, side: THREE.DoubleSide })); gl.position.set(tx + .12, ty + .06, tz - .55); H.add(gl);
  const pint = new THREE.Mesh(new THREE.CylinderGeometry(.03, .027, .06, 16), new THREE.MeshStandardMaterial({ color: 0x9a6a1c, roughness: .2, transparent: true, opacity: .8 })); pint.position.set(tx + .12, ty + .031, tz - .55); H.add(pint);
  const foam = new THREE.Mesh(new THREE.CylinderGeometry(.031, .031, .006, 16), v7mat(0xe8e0c8, .9)); foam.position.set(tx + .12, ty + .064, tz - .55); H.add(foam);
  for (let i = 0; i < 12; i++) { const ring = new THREE.Mesh(new THREE.RingGeometry(.03, .038, 20), new THREE.MeshBasicMaterial({ color: 0x2a1c10, transparent: true, opacity: .35, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(tx + (Math.random() - .5) * .9, ty + .0015, tz + (Math.random() - .5) * 4); H.add(ring); }
  // an ashtray of stubbed butts
  const ash = new THREE.Mesh(new THREE.CylinderGeometry(.06, .05, .025, 18), v7mat(0x3a3a34, .3, { metalness: .6 })); ash.position.set(tx - .1, ty + .013, tz + 1.15); H.add(ash);
  for (let i = 0; i < 7; i++) { const bt = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, .025, 6), v7mat(i % 3 ? 0xc08a4a : 0xe8e2d4, .8)); bt.position.set(tx - .1 + (Math.random() - .5) * .07, ty + .03, tz + 1.15 + (Math.random() - .5) * .07); bt.rotation.set(Math.random() * 1.4, Math.random() * 3, Math.random()); H.add(bt); }
}
function addFlatPoster(group, kind, x, y, z, rot, title, text, scale = .8) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(.62 * scale, .83 * scale, 4, 4), new THREE.MeshStandardMaterial({ map: coverTexture(kind), roughness: 1, side: THREE.DoubleSide, alphaTest: .5 }));
  const pa = m.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { const px = pa.getX(i), py = pa.getY(i); pa.setZ(i, Math.abs(px) * .02 + (py < -.25 * scale ? .012 : 0)); } m.geometry.computeVertexNormals();
  m.rotation.x = -Math.PI / 2; m.rotation.z = rot; m.position.set(x, y + .004, z); m.receiveShadow = true; group.add(m);
  addLook(group, x, y + .25, z, title, text, 1.6); return m;
}
function addFloorPoster(group, kind, x, z, rot, title, text, scale = 1) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(.62 * scale, .83 * scale, 6, 6), new THREE.MeshStandardMaterial({ map: COVERS[kind.split(':')[0]] ? coverTexture(kind) : posterTexture(kind), roughness: 1, side: THREE.DoubleSide, alphaTest: .5 }));
  const pa = m.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { const px = pa.getX(i), py = pa.getY(i); pa.setZ(i, Math.max(0, Math.abs(py) - .3 * scale) * .25 + (px > .2 * scale && py > .3 * scale ? .03 : 0)); } m.geometry.computeVertexNormals();
  m.rotation.x = -Math.PI / 2; m.rotation.z = rot; m.position.set(x, .008, z); m.receiveShadow = true; group.add(m);
  addLook(group, x, .3, z, title, text, 1.6); return m;
}
function buildFloorPostersV18() {
  addFloorPoster(zones.home.group, 'lithogon:t60:s13', 3.2, 6.6, .4, 'Paper on the floor', 'Torn from somewhere and dropped. A boot print across a grey face.');
  addFloorPoster(zones.ruin.group, 'satragnosium:damp:t50:s14', -1.3, 4.6, -.9, 'Paper underfoot', 'Face up on the boards, swollen with damp. Whatever was printed has run into itself.');
  addFloorPoster(zones.cellar.group, 'ephemeral:damp:t40:s15', 4.2, 4.0, 2.1, 'Paper under a bucket', 'Used as a mat. The ring the bucket left is darker than water, and exactly round a pale face.');
  addFloorPoster(zones.abattoir.group, 'nameless:damp:t65:s16', 2.8, 6.0, -.3, 'Paper by the drain', 'Half dissolved where the floor is hosed. One red eye that has not run.');
  addFloorPoster(zones.darkroom.group, 'santgrouse:t30:s17', -2.6, 7.4, 1.2, 'Paper among the chairs', 'Face up in the dark. Two profiles. You almost step on them.');
}

buildV8World(); buildPostersV12(); buildPlacesV17(); buildTableDetailsV18(); buildFloorPostersV18();
// ---- v21: the room ------------------------------------------------------------------
let _spFrame = -1, _spCache = [];
function socialPeople() {
  const fr = elapsed; if (fr === _spFrame) return _spCache;
  _spFrame = fr; const out = (_spCache = []), z = zones.home; if (!z) return out;
  for (const n of z.interactables) { if (n.type !== 'npc' || n.hunting || n.borrowed || !n.object?.visible || !n.object.parent || (n.fate && n.fate !== 'present')) continue; const k = personaKey(n); if (!SOCIAL[k]) continue; n.socialKey = k; out.push({ key: k, npc: n }); }
  const f = welcome.first; if (f?.object?.visible && z.interactables.includes(f)) { f.socialKey = 'primo'; out.push({ key: 'primo', npc: f }); }
  return out;
}
function socialPhotoTexture() {
  return canvasTex(180, 220, (g, w, h) => {
    g.fillStyle = '#efe8d6'; g.fillRect(0, 0, w, h);
    const sky = g.createLinearGradient(0, 12, 0, 150); sky.addColorStop(0, '#d9a36a'); sky.addColorStop(1, '#e8c79a'); g.fillStyle = sky; g.fillRect(12, 12, w - 24, 110);
    g.fillStyle = '#b98652'; g.fillRect(12, 122, w - 24, 52); g.fillStyle = '#c9a070'; g.fillRect(12, 112, w - 24, 12);
    g.fillStyle = '#6a3a22'; g.beginPath(); g.ellipse(92, 84, 13, 15, 0, 0, Math.PI * 2); g.fill(); g.fillRect(80, 98, 26, 46); g.fillStyle = '#d07a4a'; g.fillRect(78, 104, 30, 22);
    g.globalAlpha = .25; g.fillStyle = '#7a4a20'; g.beginPath(); g.ellipse(150, 196, 18, 14, .4, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
  });
}
// =============================================================================
// v29.1 — light budget. Outdoors the road zone carries ~29 lights: lamps along the lane, the
// cemetery, the church front. Most are 30–45 m away and reach 5–18 m, yet every one of them is
// evaluated for every pixel on screen. Only the nearest few of each kind are kept on. The number kept
// per kind never changes (a light that is too far is swapped for one that is near), so the shaders are
// never recompiled while walking about. Shadow maps are redrawn every other frame instead of every frame.
// =============================================================================
const LIGHT_BUDGET = LOW_STRAIN ? { point: 4, pointShadow: 0, spot: 2, spotShadow: 0 } : { point: 6, pointShadow: 2, spot: 3, spotShadow: 2 }, _lb = { zone: null, list: [], t: 0, v: new THREE.Vector3(), c: new THREE.Vector3(), f: new THREE.Vector3(), q: new THREE.Quaternion() };
function lightBudget(dt) {
  if (!zone) return;
  _lb.t -= dt; if (_lb.zone === zone && _lb.t > 0) return; _lb.t = .35;
  if (_lb.zone !== zone) { _lb.list.forEach(l => { l.userData.shStale = true; }); _lb.zone = zone; _lb.list = []; _lb.seen = new WeakSet(); }
  // lights found in the zone the first time they are switched on are managed; ones that game code keeps
  // switched off by hiding them (car headlights) are left alone
  zone.group.traverse(o => { if (o.isLight && (o.isPointLight || o.isSpotLight) && !_lb.seen.has(o)) { _lb.seen.add(o); if (o.visible) _lb.list.push(o); for (let q = o.parent; q; q = q.parent) if (q.name === 'death') { o.userData.staged = true; break; } } });
  camera.getWorldPosition(_lb.c);
  // v70: by how much light it gives where he stands, not by how near it is: a glint on a table does not put out the
  // fire across the room. Lamps with a shadow are their own kind (swapping one for a plain lamp recompiles everything),
  // and one that is already on is kept on a little longer.
  const kinds = { point: [], pointShadow: [], spot: [], spotShadow: [] }, fwd = _lb.f.set(0, 0, -1).applyQuaternion(camera.getWorldQuaternion(_lb.q));
  for (const l of _lb.list) {
    const k = (l.isPointLight ? 'point' : 'spot') + (l.castShadow ? 'Shadow' : ''); l.getWorldPosition(_lb.v); _lb.v.sub(_lb.c); const d = _lb.v.length(), reach = l.distance || 30, ahead = _lb.v.dot(fwd) / (d + .01);
    // what a death scene is lit by is never traded for a lamp down the road, however small it is
    kinds[k].push({ l, score: (l.userData.staged && l.intensity > .01 ? 1e6 : 0) + (l.intensity > .01 ? Math.sqrt(l.intensity) * reach : .0001) / (1 + Math.max(0, d - reach * .5) ** 2 * .06 + d * .22) * (d > 5 && ahead < 0 ? .6 : 1) * (l.visible ? 1.3 : 1) });
  }
  for (const [k, arr] of Object.entries(kinds)) { if (arr.length <= LIGHT_BUDGET[k]) { arr.forEach(x => x.l.visible = true); continue; } arr.sort((a, b) => b.score - a.score); arr.forEach((x, i) => { x.l.visible = i < LIGHT_BUDGET[k]; }); }
}
renderer.shadowMap.autoUpdate = false; let _shadowFrame = 0;
// v61: a lamp's shadow (a point light) is a cube: six more drawings of the room. Those are redrawn every
// fourth frame instead of every other; the torch, the moon and the spot lamps keep their rate.
function shadowTick() {
  const on = (++_shadowFrame & 1) === 0 || !!storyScene; renderer.shadowMap.needsUpdate = on;
  if (!on || FX_CLASSIC) return;
  const cube = (_shadowFrame & 3) === 0;
  for (const l of _lb.list) {
    if (!l.isPointLight || !l.castShadow) continue;
    // a lamp that has just been switched on (or met for the first time) draws its cube at once
    if (!l.visible) { l.userData.shStale = true; continue; }
    if (l.shadow.autoUpdate || l.userData.shStale) { l.shadow.autoUpdate = false; l.userData.shStale = false; l.shadow.needsUpdate = true; }
    else if (cube) l.shadow.needsUpdate = true;
  }
}
// =============================================================================
// v40 — DYING. When an attack is not answered, the killing is shown through Tobia's own eyes, close and
// slow, with the weapon in frame, and then his eyes follow his body down to the floor and close. The
// timings follow the forensic and clinical literature (see the README): a single stab to the front
// of the left chest, the commonest pattern in homicidal sharp-force deaths; loss of consciousness some
// 5–15 s after the neck is compressed; collapse by the legs giving way, eyes often open, a few
// involuntary jerks after falling; a blunt blow that drops a body at once.
const DEATH = { veil: null };
function deathVeil(r, black) {
  if (!DEATH.veil) { const v = document.createElement('div'); v.id = 'death-veil'; v.style.cssText = 'position:fixed;inset:0;z-index:9;pointer-events:none'; document.body.appendChild(v); DEATH.veil = v; }
  DEATH.veil.style.background = `radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0) ${Math.max(0, r * 70).toFixed(1)}%, rgba(0,0,0,${Math.min(1, .55 + (1 - r) * .45).toFixed(2)}) ${Math.max(8, r * 100).toFixed(1)}%), rgba(0,0,0,${black.toFixed(3)})`;
}
function deathFall({ n, kind = 'hands' } = {}, then) {
  const sharp = ['knife', 'butcher', 'cleaver', 'thrust', 'burin'].includes(kind), grip = ['hands', 'cord', 'belt', 'cloth', 'grip', 'cushion', 'lantern'].includes(kind), blunt = ['wrench', 'collapse', 'van'].includes(kind);
  keys.clear(); controls.unlock?.(); torchPower(false);
  const p0 = playerAnchor.position.clone(), yaw0 = camera.rotation.y, fwd = new THREE.Vector3(-Math.sin(yaw0), 0, -Math.cos(yaw0)), side = new THREE.Vector3(fwd.z, 0, -fwd.x);
  // the one who does it is right there, in front of him, close enough to touch
  if (n?.object) { n.object.visible = true; n.posed = true; n.walking = false; n.object.position.set(p0.x + fwd.x * (sharp ? .62 : .5), 0, p0.z + fwd.z * (sharp ? .62 : .5)); n.object.rotation.set(0, Math.atan2(p0.x - n.object.position.x, p0.z - n.object.position.z), 0); n.forceEmo = { anger: .7, contempt: .3 }; const w = { knife: 'knife', butcher: 'knife', thrust: 'knife', cleaver: 'cleaver', burin: 'burin', wrench: 'wrench', cord: 'cord', belt: 'belt', cloth: 'cloth', cushion: 'cushion' }[kind]; if (w && (!n.wielding || n.wielding.userData.kind !== w)) wield(n, w); }
  const head = () => n?.rig?.head?.getWorldPosition(new THREE.Vector3()) || p0.clone().addScaledVector(fwd, .6).setY(1.6);
  const hand = () => n?.rig?.arms?.[0]?.wr?.getWorldPosition(new THREE.Vector3()) || p0.clone().addScaledVector(fwd, .4).setY(1.1);
  const ease = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  const T = sharp ? { strike: .55, buckle: 2.6, fall: 4.3, down: 4.9, dur: 10 } : grip ? { strike: .3, buckle: 8.2, fall: 9.6, down: 10.2, dur: 15 } : { strike: .45, buckle: .5, fall: .55, down: 1.05, dur: 8 };
  const dir = Math.random() < .5 ? 1 : -1;   // which side he falls to
  const fov0 = camera.fov; audio?.setMuffle(false, .1);
  fishPulse(.35, T.dur);
  storyScene = { type: 'v8', t: 0, dur: T.dur, i: 0, lines: [], skippable: true, skipped: true, quiet: true, update(s, dt) {
    const t = s.t;
    // the worst of it is drawn in ink: from the blow until his knees go, and again when the light leaves the floor
    engrave(t > T.strike + .04 && t < T.buckle + (sharp ? .5 : blunt ? 1.6 : -99) ? 1 : grip && t > T.buckle - 3.4 && t < T.fall ? .95 : t > T.down + 2.6 ? .9 : 0);
    // the body of the attacker: the strike, and then they stay, and then they turn away
    if (n?.rig) {
      if (sharp) { if (t < T.strike) setAttackPose(n, 'knifeHold', 'knifeCock', ease(t / T.strike)); else if (t < T.strike + .16) setAttackPose(n, 'knifeCock', 'knifeThrust', ease((t - T.strike) / .16)); else if (t < 2.2) setAttackPose(n, 'knifeThrust', 'knifeThrust', 1); else if (t < 2.6) setAttackPose(n, 'knifeThrust', 'knifeHold', ease((t - 2.2) / .4)); }
      else if (grip) setAttackPose(n, 'gripBehind', 'gripBehind', 1);
      else if (blunt && kind === 'wrench') { if (t < T.strike) setAttackPose(n, 'wrenchHold', 'wrenchHigh', ease(t / T.strike)); else setAttackPose(n, 'wrenchHigh', 'wrenchSmash', ease((t - T.strike) / .15)); }
      if (t > T.down + 2.5 && !s.turned) { s.turned = true; n.object.rotation.y += Math.PI * .9; setAttackPose(n, null, null); }
    }
    // the moment of it
    if (t >= T.strike && !s.hit) { s.hit = true; if (sharp) { impact('flesh'); bloodSplat(1.2); shake(.9); } else if (blunt) { impact('body'); bloodSplat(1.6); shake(1.6); glitchPulse = Math.max(glitchPulse, 1.6); } else { impact('breath'); shake(.6); } }
    if (grip && t > T.strike) { PERIL.shakeA = Math.max(PERIL.shakeA, t < T.buckle - 2 ? .35 : .12); }
    // where his eyes are: standing → (looking down at the hand on his chest | up at the face over him) → knees → the floor
    let y = 1.63, pitch = 0, roll = 0, look = head(), fov = fov0;
    if (sharp) {
      if (t > T.strike && t < T.buckle) { look = hand(); pitch = 0; fov = fov0 - 18 * ease((t - T.strike) / .8); }         // he looks down at it
      if (t >= T.buckle) { const u = ease((t - T.buckle) / (T.fall - T.buckle)); y = 1.63 - .7 * u; look = head(); roll = .32 * u * dir; fov = fov0 - 18 + 8 * u; }   // knees, looking up at the face
    } else if (grip) {
      const u = ease((t - T.strike) / (T.buckle - T.strike)); look = head(); y = 1.63 + .04 * Math.sin(t * 9) * (1 - u); roll = Math.sin(t * 3.1) * .06 * (1 - u); fov = fov0 - 26 * u;    // the face, closer and closer
      deathVeil(1 - u * .8, 0);
      if (t >= T.buckle) { const v = ease((t - T.buckle) / (T.fall - T.buckle)); y = 1.63 - .75 * v; roll = .35 * v * dir; }
    }
    if (t >= T.fall) { const v = ease((t - T.fall) / (T.down - T.fall)); y = Math.min(y, (sharp ? .93 : grip ? .88 : 1.63) - ((sharp ? .93 : grip ? .88 : 1.63) - .16) * v); roll = (roll || 0) + (1.38 * dir - (roll || 0)) * v; look = n ? n.object.position.clone().setY(.15 + .3 * (1 - v)) : look; if (v >= 1 && !s.floor) { s.floor = true; impact('body'); shake(.5); } }
    // on the floor: a few jerks, the breath, the light going
    if (t >= T.down) {
      const u = (t - T.down) / (T.dur - T.down);
      if (!s.j1 && t > T.down + .7) { s.j1 = true; shake(.25); } if (!s.j2 && t > T.down + 1.6) { s.j2 = true; shake(.18); }
      if (Math.random() < dt * (2 - u * 1.8)) audio?.mechanicalTone(52, 38, .1, 'sine', .05 * (1 - u), 0);
      if (u > .15) audio?.setMuffle(true, 1.5);
      deathVeil(Math.max(0, .9 - u), ease((u - .25) / .7));
    } else if (!grip) deathVeil(1, 0);
    playerAnchor.position.set(p0.x, 0, p0.z); camera.position.set(0, y, 0);
    aimCamera(look, Math.min(1, dt * (t < T.strike + .3 ? 6 : 2.4)));
    camera.rotation.x += pitch; camera.rotation.z = roll; setFov(fov);
    if (t >= T.dur) { storyScene = null; then?.(); setTimeout(() => { if (DEATH.veil) DEATH.veil.style.background = 'none'; camera.rotation.z = 0; setFov(fov0); }, 1500); }
  }, skip(s) { s.t = s.dur; } };
}
// v35 — what a choice costs, on screen. Blood that lands on the lens and runs; a short mark when
// somebody's opinion of Tobia moves (who, which way, why); the errands he was given at the table.
// =============================================================================
const SPLAT = { cv: null, g: null, drops: [], t: 0 };
function bloodSplat(amount = 1) {
  if (!SPLAT.cv) { const c = document.createElement('canvas'); c.id = 'blood-lens'; document.body.appendChild(c); SPLAT.cv = c; SPLAT.g = c.getContext('2d'); }
  const c = SPLAT.cv; c.width = Math.max(320, Math.round(innerWidth / 2)); c.height = Math.max(180, Math.round(innerHeight / 2));
  const n = Math.round(5 + amount * 16), side = Math.random() < .5 ? -1 : 1;
  for (let i = 0; i < n; i++) {
    // they land where the blow came from: one side of the lens, thrown across it
    const x = (.5 + side * (.15 + Math.random() * .4) + (Math.random() - .5) * .3) * c.width, y = (Math.random() * .85) * c.height;
    const r = (2 + Math.random() ** 2 * 16 * amount) * c.width / 640;
    SPLAT.drops.push({ x, y, r, run: 0, speed: (4 + Math.random() * 14) * (r > 6 ? 1 : .3), seed: Math.random() * 100, life: 9 + Math.random() * 5, age: 0 });
  }
  SPLAT.t = Math.min(1.4, SPLAT.t + amount * .5);
  if (SPLAT.drops.length > 220) SPLAT.drops.splice(0, SPLAT.drops.length - 220);
}
function updateSplat(dt) {
  if (!SPLAT.cv || (!SPLAT.drops.length && SPLAT.t <= 0)) return;
  const g = SPLAT.g, W = SPLAT.cv.width, H = SPLAT.cv.height; g.clearRect(0, 0, W, H);
  SPLAT.t = Math.max(0, SPLAT.t - dt * .25);
  if (SPLAT.t > 0) { const v = g.createRadialGradient(W / 2, H / 2, H * .25, W / 2, H / 2, W * .7); v.addColorStop(0, 'rgba(255,255,255,0)'); v.addColorStop(1, `rgba(120,6,4,${Math.min(.85, SPLAT.t * .6)})`); g.fillStyle = v; g.fillRect(0, 0, W, H); }
  for (const d of SPLAT.drops) {
    d.age += dt; const a = Math.max(0, 1 - d.age / d.life); if (!a) continue;
    if (d.r > 4) d.run = Math.min(H * .5, d.run + d.speed * dt * Math.max(0, 1 - d.age / 6));
    g.fillStyle = `rgba(${105 + d.seed % 45},${4 + d.seed % 8},${3 + d.seed % 5},${(.82 * a).toFixed(3)})`;
    g.beginPath(); for (let k = 0; k <= 10; k++) { const an = k / 10 * Math.PI * 2, rr = d.r * (.78 + .32 * Math.sin(an * 3 + d.seed) * Math.sin(an * 5 + d.seed * .7)); const px = d.x + Math.cos(an) * rr, py = d.y + Math.sin(an) * rr; k ? g.lineTo(px, py) : g.moveTo(px, py); } g.fill();
    if (d.run > 1) { g.fillRect(d.x - d.r * .18, d.y, d.r * .36, d.run); g.beginPath(); g.arc(d.x, d.y + d.run, d.r * .26, 0, Math.PI * 2); g.fill(); }
    if (d.r > 3) { g.fillStyle = `rgba(215,70,55,${(.28 * a).toFixed(3)})`; g.beginPath(); g.arc(d.x - d.r * .3, d.y - d.r * .32, d.r * .22, 0, Math.PI * 2); g.fill(); }   // the wet highlight
  }
  SPLAT.drops = SPLAT.drops.filter(d => d.age < d.life);
}
// v37 — ATTENTION. Tobia notices things: a face, a pair of hands, a bowl. The view is drawn toward it, gently,
// and closes in a little, and then lets go. It never takes the controls: any real movement of the mouse
// lets go at once, and it is used sparingly. attend(target | () => target, { dur, strength, fov, hold }).
const ATT = { cur: null, mouseAt: -1e9, cool: -1e9 };
document.addEventListener('mousemove', (e) => { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 7) ATT.mouseAt = performance.now(); });
function attend(target, o = {}) {
  if (scriptedNow() || !gameStarted || gameEnded) return false;
  if (!o.force && ATT.cur && ATT.cur.pri > (o.pri || 1)) return false;
  ATT.cur = { get: typeof target === 'function' ? target : () => target, t: 0, dur: o.dur ?? 2.2, strength: o.strength ?? .5, fov: o.fov ?? null, fov0: camera.fov, pri: o.pri || 1, hold: o.hold ?? .35 };
  if (TEST_MODE) (window.__attn = window.__attn || []).push([o.tag || '', +elapsed.toFixed(1)]);
  return true;
}
function updateAttention(dt) {
  const A = ATT.cur; if (!A) return;
  if (scriptedNow() || dialogueOpen) { ATT.cur = null; setFov(A.fov0); return; }
  A.t += dt; const tgt = A.get();
  if (performance.now() - ATT.mouseAt < 200 && A.t > .15) A.t = Math.max(A.t, A.dur - .35);   // he looks where he wants
  if (!tgt || A.t >= A.dur) { ATT.cur = null; setFov(A.fov0); return; }
  const u = A.t / A.dur, env = u < A.hold ? Math.sin(Math.min(1, u / A.hold) * Math.PI / 2) : u > .8 ? Math.cos((u - .8) / .2 * Math.PI / 2) : 1;
  aimCamera(tgt, Math.min(1, dt * 4) * A.strength * env);
  if (A.fov) setFov(A.fov0 + (A.fov - A.fov0) * env);
}
// Holding something: the actual object, in Tobia's hands at the bottom of the view; then set down somewhere
// in the world, where it stays. (The head from the grave has its own version of this.)
function holdInView(obj, { x = .16, y = -.24, z = -.5, ry = .4, rx = -.2 } = {}) {
  obj.userData.home0 = obj.userData.home0 || { parent: obj.parent, pos: obj.position.clone(), rot: obj.rotation.clone(), scale: obj.scale.clone() };
  obj.parent?.remove(obj); camera.add(obj); obj.position.set(x, y, z); obj.rotation.set(rx, ry, 0);
  obj.traverse(o => { if (o.isMesh) { o.castShadow = false; o.frustumCulled = false; } }); obj.visible = true;
}
function placeObject(obj, parent, x, y, z, ry = 0) { obj.parent?.remove(obj); parent.add(obj); obj.position.set(x, y, z); obj.rotation.set(0, ry, 0); obj.traverse(o => { if (o.isMesh) o.castShadow = true; }); obj.visible = true; }
// a trap closing: the room goes black for a frame, then red at the edges, and the sound drops out
function trapPulse() {
  let el = $('trap-pulse'); if (!el) { el = document.createElement('div'); el.id = 'trap-pulse'; document.body.appendChild(el); }
  el.className = ''; void el.offsetWidth; el.className = 'on';
  glitchPulse = Math.max(glitchPulse, 1.4); shake(.7); shock(.95);
  if (audio?.ctx) { audio.mechanicalTone(38, 26, 2.8, 'sine', .22, 0); audio.mechanicalTone(1900, 2400, 1.6, 'sine', .02, 0); audio.mechanicalNoise(.18, 120, .7, .3, 0); audio.setMuffle(true, .05); setTimeout(() => audio?.setMuffle(false, 2.2), 1300); }
}
// a mark: somebody's view of Tobia moved, and the player is told who, which way, and what for
const MARKS = { q: [], seen: new Map() };
function markConsequence(title, why = '', tone = 'cold') {
  if (tone !== 'trap') return; why = '';   // v38: what people feel is on their faces; only the irreversible is written
  const key = title + '|' + tone; if (performance.now() - (MARKS.seen.get(key) || -1e9) < 6000) return; MARKS.seen.set(key, performance.now());
  const box = $('marks'); if (!box) return;
  const el = document.createElement('div'); el.className = 'mark ' + tone; el.textContent = title; if (why) { const s = document.createElement('small'); s.textContent = why; el.appendChild(s); }
  box.appendChild(el); requestAnimationFrame(() => el.classList.add('on'));
  if (TEST_MODE) (window.__marks = window.__marks || []).push([tone, title, why]);
  while (box.children.length > 5) box.firstChild.remove();
  setTimeout(() => { el.classList.remove('on'); setTimeout(() => el.remove(), 450); }, tone === 'trap' ? 7000 : 5200);
}
// v36: the errands are not on screen while Tobia plays. They come up for a few seconds when one of them
// changes (the changed one marked), or when he presses Q; only the ones still open are listed.
const ERR = { rows: [], prev: null };
const ERR_CLOSED = /^(DONE|BROKEN|REFUSED|IGNORED|GONE|SILENT|INSULTED|LIED|REDIRECTED)/;
function setErrands(rows) {
  const keyOf = (r) => r.who + '|' + r.text, now = performance.now();
  if (ERR.prev) { const changed = rows.filter(r => ERR.prev[keyOf(r)] !== r.tag); if (changed.length) { const w = changed[0].who; nbUI?.notify(changed.length > 1 ? 'What they asked for has changed.' : `What ${w.charAt(0) + w.slice(1).toLowerCase()} asked for has changed.`, 'ask'); } }
  else if (rows.length) nbUI?.notify('Tobia wrote down what each of them asked for.', 'ask');
  ERR.prev = Object.fromEntries(rows.map(r => [keyOf(r), r.tag])); ERR.rows = rows;
}
// Q: the box again, and the thing that cannot wait if there is one
function recallNotebook() {
  HUDREST.at = performance.now();
  const st = currentStep(); if (st?.urgent) urgentLine(st.text);
  const n = notebook?.unread() || 0; nbUI?.notify(n ? `${n} new line${n === 1 ? '' : 's'}.` : 'Nothing new. It is all in there.', 'next', true);
}
// The van: a split second of the machine — the lamp coming on beside the turning wheel, then the grille
// and both lamps filling everything — and back. The van keeps coming while it plays; the cut costs Tobia that moment, it does not give him one.
function vanCut(v, onEnd) {
  if (storyScene) { onEnd?.(); return; }
  keys.clear();
  const save = { pos: playerAnchor.position.clone(), rx: camera.rotation.x, ry: camera.rotation.y, fov: camera.fov };
  const head = new THREE.Vector3(-Math.sin(v.rotation.y), 0, -Math.cos(v.rotation.y)), me = save.pos.clone();
  glitchPulse = Math.max(glitchPulse, 1.2); audio?.mechanicalNoise(.35, 1800, .8, .22, 0); audio?.mechanicalTone(48, 140, .5, 'sawtooth', .08, 0);
  storyScene = { type: 'v8', t: 0, dur: .55, i: 0, lines: [], skippable: false, skipped: true, update(s, dt) {   // skipped: never held open for a subtitle
    const o = v.position;
    if (s.t < .28) { // beside the front wheel: the lamp coming on, the tyre already turning toward him
      const side = new THREE.Vector3(head.z, 0, -head.x), at = o.clone().addScaledVector(head, 1.15).addScaledVector(side, 1.7).setY(.66); playerAnchor.position.set(at.x, 0, at.z); camera.position.set(0, at.y, 0);
      aimCamera(o.clone().addScaledVector(head, 1.75).addScaledVector(side, .55).setY(.7), 1); setFov(42);
    } else { // down at the bumper: the grille and both lamps filling everything, the engine coming up
      const at = o.clone().addScaledVector(head, 3.1).setY(.42); playerAnchor.position.set(at.x, 0, at.z); camera.position.set(0, at.y, 0);
      aimCamera(o.clone().addScaledVector(head, 2.0).setY(.78), 1); setFov(64); if (!s.c2) { s.c2 = true; glitchPulse = Math.max(glitchPulse, 1); }
    }
    if (s.t >= s.dur) { storyScene = null; playerAnchor.position.copy(save.pos); camera.position.set(0, 1.63, 0); camera.rotation.set(save.rx, save.ry, 0); setFov(save.fov); onEnd?.(); }
  } };
}

// =============================================================================
// v29 — PERIL. What a body does when somebody in the house tries to kill Tobia.
// Not a combat system: one reflex, in the right place, for the right danger; the body's
// memory of it afterwards; and the objects people were already holding.
// =============================================================================
const PERIL = { speedMul: 1, tremor: 0, unease: 0, poison: 0, limp: 0, reflex: null, hinted: new Set(), shakeA: 0, lurch: null, off: new THREE.Vector3(), tilt: 0, roll: 0, beatT: 0, breathT: 0, muffled: false, undo: null };
// A reflex: a short window, opened by something you can see or hear coming. keys maps key codes to
// what Tobia does (dodge-left, duck, grab...). Too early is a flinch that costs a moment; too late
// is hurt; nothing is worse. The window is wider on easier settings. The hint shows only the first
// time a kind of danger happens, faintly, and only while the window is open.
// v60 — getting out alive is a struggle, not one key. The first window (dodge, duck, grab) only buys the
// fight: then a fast chain of different actions follows (his wrist, twist, shove, run), each in a shorter
// window, called by the body (a key on the screen, nothing else). One mistake costs time and the next window
// is shorter; a second mistake is the end, except on the gentlest difficulty, where it is only a wound.
const CHAIN_KEYS = {
  knife: [['KeyE', 'HIS WRIST'], ['KeyA', 'TWIST'], ['KeyD', 'TWIST'], ['Space', 'SHOVE'], ['KeyS', 'BACK']],
  thrust: [['KeyE', 'THE ARM'], ['KeyD', 'TURN'], ['KeyA', 'TURN'], ['Space', 'ELBOW'], ['KeyW', 'RUN']],
  wrench: [['KeyC', 'DOWN'], ['KeyA', 'ROLL'], ['KeyD', 'ROLL'], ['Space', 'UP, SHOVE'], ['KeyW', 'RUN']],
  grip: [['KeyE', 'FINGERS UNDER'], ['KeyS', 'DRIVE BACK'], ['Space', 'ELBOW'], ['KeyA', 'TWIST'], ['KeyD', 'TWIST'], ['KeyW', 'RUN']]
};
function startReflex(def) {
  const scale = [1.4, 1, .8, .66][SETTINGS.difficulty] ?? 1, w = def.window * scale;
  PERIL.reflex = { def, t: 0, open: def.lead, close: def.lead + w, lateEnd: def.lead + w + (def.late ?? .3), done: false, flinchT: -9 };
}
function reflexKey(code) {
  const R = PERIL.reflex; if (!R || R.done) return false;
  if (R.chain) return chainKey(R, code);
  const act = R.def.keys[code]; if (!act) return false;
  if (R.t - R.flinchT < .45) return true;                                   // still recovering from a flinch
  if (R.t < R.open - .18) { R.flinchT = R.t; R.def.onFlinch?.(act); PERIL.shakeA = Math.max(PERIL.shakeA, .25); return true; }
  if (R.t <= R.close && CHAIN_KEYS[R.def.kind]) { startChain(R, act); return true; }
  endReflex(R.t <= R.close ? 'clean' : 'late', act); return true;
}
function startChain(R, act) {
  const pool = CHAIN_KEYS[R.def.kind], n = [2, 3, 4, 5][SETTINGS.difficulty] ?? 3, steps = [];
  for (let i = 0; i < n; i++) { let k; do { k = pool[Math.floor(Math.random() * pool.length)]; } while (steps.length && steps[steps.length - 1][0] === k[0]); steps.push(k); }
  R.chain = { act, steps, i: 0, t: 0, miss: 0, win: [1.15, .8, .62, .5][SETTINGS.difficulty] ?? .8 };
  PERIL.shakeA = Math.max(PERIL.shakeA, .5); audio?.mechanicalNoise?.(.12, 700, 1.4, .1, 0); chainHud(R);
}
function chainKey(R, code) {
  const C = R.chain, want = C.steps[C.i]; if (!want) return true;
  if (code === want[0] || (want[0] === 'Space' && code === 'Space')) {
    C.i++; C.t = 0; PERIL.shakeA = Math.max(PERIL.shakeA, .35); audio?.mechanicalNoise?.(.07, 900 + C.i * 300, 2, .09, 0); lurch([(Math.random() - .5) * .25, -.04, -.08], .08, { back: .2 });
    if (C.i >= C.steps.length) { chainHud(null); endReflex(C.miss ? 'late' : 'clean', C.act); } else chainHud(R);
    return true;
  }
  chainMiss(R); return true;
}
function chainMiss(R) {
  const C = R.chain; C.miss++; C.t = 0; C.win *= .82; PERIL.shakeA = Math.max(PERIL.shakeA, .9); audio?.mechanicalTone?.(90, 50, .25, 'sawtooth', .05, 0);
  if (C.miss >= 2) { chainHud(null); endReflex(SETTINGS.difficulty === 0 ? 'late' : 'none', C.act); return; }
  chainHud(R);
}
function chainHud(R) {
  let el = $('chain-hud'); if (!el) { el = document.createElement('div'); el.id = 'chain-hud'; el.style.cssText = 'position:fixed;left:50%;top:58%;transform:translate(-50%,-50%);z-index:41;pointer-events:none;text-align:center;font:500 11px/1.2 "IBM Plex Mono",monospace;letter-spacing:.3em;color:#e8dfcc;text-shadow:0 0 8px #000;transition:opacity .08s'; el.innerHTML = '<div class="ck" style="display:inline-block;min-width:58px;padding:10px 14px;border:1px solid rgba(232,223,204,.7);font-size:22px;letter-spacing:.1em;background:rgba(0,0,0,.45)"></div><div class="cw" style="margin-top:9px"></div><div style="margin:8px auto 0;width:120px;height:2px;background:rgba(255,255,255,.15)"><div class="cb" style="height:100%;background:#c9a46a;width:100%"></div></div>'; document.body.appendChild(el); }
  if (!R) { el.style.opacity = '0'; return; }
  const st = R.chain.steps[R.chain.i]; el.style.opacity = '1';
  el.querySelector('.ck').textContent = st[0] === 'Space' ? 'SPACE' : st[0].replace('Key', '');
  el.querySelector('.cw').textContent = st[1] + (R.chain.miss ? ' — AGAIN' : '');
  el.querySelector('.ck').style.borderColor = R.chain.miss ? '#b84a32' : 'rgba(232,223,204,.7)';
}
function endReflex(res, act) { const R = PERIL.reflex; if (!R || R.done) return; R.done = true; PERIL.reflex = null; reflexHint(null); chainHud(null); R.def.onResult(res, act); }
function updateReflex(dt) {
  const R = PERIL.reflex; if (!R || R.done) return; R.t += dt;
  if (R.chain) {
    const C = R.chain; C.t += dt; const bar = $('chain-hud')?.querySelector('.cb'); if (bar) bar.style.width = Math.max(0, 100 - C.t / C.win * 100) + '%';
    if (C.t > C.win) chainMiss(R);
    return;
  }
  if (R.def.hint && (SETTINGS.assist || SETTINGS.difficulty === 0) && !PERIL.hinted.has(R.def.kind) && R.t >= R.open - .1) { reflexHint(R.def.hint); }
  if (R.t > R.close && R.def.hint) { PERIL.hinted.add(R.def.kind); reflexHint(null); }
  if (R.t > R.lateEnd) endReflex('none', null);
}
function reflexHint(text) {
  let el = $('reflex-hint'); if (!el) { el = document.createElement('div'); el.id = 'reflex-hint'; el.style.cssText = 'position:fixed;left:50%;bottom:19%;transform:translateX(-50%);z-index:40;font:500 12px/1.2 "IBM Plex Mono",monospace;letter-spacing:.32em;color:rgba(232,224,206,.62);text-shadow:0 0 6px #000;pointer-events:none;transition:opacity .12s;opacity:0;white-space:pre'; document.body.appendChild(el); }
  if (text) { el.textContent = text; el.style.opacity = '1'; } else el.style.opacity = '0';
}
// The body moves: a dodge to one side, a duck, a stagger back, a fall. Offsets are in the camera's own
// frame (x right, y up, z back) and can be kept afterwards (commit) or let go.
function lurch(to, dur = .25, { hold = 0, back = .5, commit = false } = {}) { PERIL.lurch = { from: PERIL.off.clone(), to: new THREE.Vector3(...to), t: 0, dur, hold, back, commit }; }
function updateLurch(dt) {
  const L = PERIL.lurch; if (!L) return; L.t += dt; const e = (x) => x * x * (3 - 2 * x);
  if (L.t <= L.dur) PERIL.off.lerpVectors(L.from, L.to, e(L.t / L.dur));
  else if (L.t <= L.dur + L.hold) PERIL.off.copy(L.to);
  else if (L.commit) { commitOffset(); PERIL.lurch = null; }
  else { const k = Math.min(1, (L.t - L.dur - L.hold) / L.back); PERIL.off.lerpVectors(L.to, new THREE.Vector3(), e(k)); if (k >= 1) PERIL.lurch = null; }
}
// a dodge that stays: the body really is a step to the side afterwards, if there is room
function commitOffset() {
  const o = PERIL.off, yaw = camera.rotation.y, dx = Math.cos(yaw) * o.x + Math.sin(yaw) * o.z, dz = -Math.sin(yaw) * o.x + Math.cos(yaw) * o.z, p = playerAnchor.position, r = .34;
  const free = (x, z) => zone && !zone.solids.some(s => x + r > s.minX && x - r < s.maxX && z + r > s.minZ && z - r < s.maxZ) && x >= zone.bounds.minX && x <= zone.bounds.maxX && z >= zone.bounds.minZ && z <= zone.bounds.maxZ;
  if (free(p.x + dx, p.z + dz)) { p.x += dx; p.z += dz; }
  o.set(0, 0, 0);
}
function shake(a) { PERIL.shakeA = Math.max(PERIL.shakeA, a); }
// What stays in the body: a tremor that rises when the person who did it is near, a heartbeat you
// can hear, breath that catches, the world going far away; a leg that will not take weight.
function shock(level) { PERIL.tremor = Math.max(PERIL.tremor, level); }
function woundTick(dt) {
  PERIL.tremor += (PERIL.unease - PERIL.tremor) * Math.min(1, dt * (PERIL.tremor > PERIL.unease ? .12 : .9));
  PERIL.limp = Math.max(0, PERIL.limp - dt * .0035);
  PERIL.speedMul = (1 - PERIL.limp * .5) * (1 - PERIL.poison * .55);
  PERIL.shakeA = Math.max(0, PERIL.shakeA - dt * 1.8);
  if (!audio?.ctx || gameEnded) return; const T = Math.max(PERIL.tremor, PERIL.poison * .8);
  if (T > .32) { PERIL.beatT -= dt; if (PERIL.beatT <= 0) { PERIL.beatT = 60 / (62 + T * 70); audio.mechanicalTone(58, 40, .11, 'sine', .035 + T * .05, 0); setTimeout(() => audio?.mechanicalTone(52, 38, .09, 'sine', .025 + T * .035, 0), 170); } }
  if (T > .5) { PERIL.breathT -= dt; if (PERIL.breathT <= 0) { PERIL.breathT = 2.6 + Math.random() * 2.4; audio.mechanicalNoise(.5 + T * .3, 900, .5, .018 + T * .02, 0); } }
  const far = PERIL.tremor > .72 || PERIL.poison > .35; if (far !== PERIL.muffled) { PERIL.muffled = far; audio.setMuffle(far, far ? .8 : 2.5); }
}
function perilCamPre(t) {
  const T = Math.max(PERIL.tremor - .12, 0), P = PERIL.poison, o = PERIL.off;
  const rx = (Math.sin(t * .0213) * .5 + Math.sin(t * .0371) * .5) * .0035 * T + (Math.random() - .5) * PERIL.shakeA * .05 + Math.sin(t * .0011) * .02 * P;
  const rz = (Math.sin(t * .0177) + Math.sin(t * .0289)) * .0025 * T + (Math.random() - .5) * PERIL.shakeA * .04 + Math.sin(t * .0007) * .05 * P;
  if (!rx && !rz && !o.lengthSq()) { PERIL.undo = null; return; }
  const yaw = camera.rotation.y, wx = Math.cos(yaw) * o.x + Math.sin(yaw) * o.z, wz = -Math.sin(yaw) * o.x + Math.cos(yaw) * o.z;
  PERIL.undo = { rx, rz, x: wx, y: o.y, z: wz }; camera.rotation.x += rx; camera.rotation.z += rz; camera.position.x += wx; camera.position.y += o.y; camera.position.z += wz;
}
function perilCamPost() { const u = PERIL.undo; if (!u) return; camera.rotation.x -= u.rx; camera.rotation.z -= u.rz; camera.position.x -= u.x; camera.position.y -= u.y; camera.position.z -= u.z; PERIL.undo = null; }
function poisonLevel(v) {
  PERIL.poison = Math.max(0, Math.min(1, v)); const w = $('world'); if (!w) return; const p = PERIL.poison;
  w.style.filter = p > .01 ? `blur(${(p * 1.6).toFixed(2)}px) saturate(${(1 - p * .45).toFixed(2)}) brightness(${(1 - p * .22).toFixed(2)}) contrast(${(1 + p * .25).toFixed(2)})` : '';
}
// Objects in hands. They are what the person already uses: Franco's butcher's knife from the board,
// Pino's pipe wrench from the van's toolbox, Ines's cup. Held in the right hand (arm 0).
function wield(n, kind) {
  unwield(n); const P = n.rig; if (!P) return null; const wr = P.arms[0].wr, k = P.k || 1, g = new THREE.Group(); g.userData.kind = kind;
  const steel = new THREE.MeshStandardMaterial({ color: 0xb9b8b0, metalness: .85, roughness: .32 }), dull = new THREE.MeshStandardMaterial({ color: 0x8e8c84, metalness: .7, roughness: .55 });
  if (kind === 'knife') {
    // a butcher's knife: a broad, worn blade, a riveted dark handle; held in a fist, the blade out of the thumb side
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(.0135, .0145, .125, 12), mat(0x2b1d14, .7)); handle.rotation.x = Math.PI / 2; handle.scale.x = .72; g.add(handle);
    for (const z of [-.035, .03]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(.005, .005, .03, 8), mat(0xb08d4a, .4, { metalness: .8 })); r.rotation.z = Math.PI / 2; r.position.z = z; g.add(r); }
    const sh = new THREE.Shape(); sh.moveTo(0, -.022); sh.lineTo(.235, -.012); sh.quadraticCurveTo(.262, .004, .245, .022); sh.lineTo(0, .03); sh.closePath();
    const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .0025, bevelEnabled: false }), steel); blade.rotation.y = -Math.PI / 2; blade.position.set(-.001, 0, .062); g.add(blade);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(.003, .004, .2), dull); edge.position.set(0, -.019, .17); g.add(edge);
    seatInFist(g, P.arms[0].sd ?? -1, 25);
  } else if (kind === 'wrench') {
    // a 24-inch pipe wrench, red handle chipped to the metal, carried hanging from the fist
    const red = new THREE.MeshStandardMaterial({ color: 0x7a1d14, roughness: .75, metalness: .25 });
    const handle = new THREE.Mesh(new THREE.BoxGeometry(.03, .022, .5), red); handle.position.z = .12; g.add(handle);
    const jawB = new THREE.Mesh(new THREE.BoxGeometry(.05, .04, .13), dull); jawB.position.set(0, 0, .42); g.add(jawB);
    const hook = new THREE.Mesh(new THREE.BoxGeometry(.045, .09, .035), dull); hook.position.set(0, .045, .47); g.add(hook);
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(.024, .024, .05, 10), dull); nut.rotation.x = Math.PI / 2; nut.position.set(0, .03, .37); g.add(nut);
    handle.position.z = .2; jawB.position.z = .5; hook.position.z = .55; nut.position.z = .45; seatInFist(g, P.arms[0].sd, 22);   // held by the end of the handle, the jaw beyond the thumb
  } else if (kind === 'cleaver') {
    // a butcher's cleaver: a broad rectangular blade, a hole at the top corner, a short dark handle
    const handle = new THREE.Mesh(new THREE.BoxGeometry(.026, .03, .12), mat(0x2b1d14, .7)); g.add(handle);
    const sh = new THREE.Shape(); sh.moveTo(0, -.01); sh.lineTo(.17, -.012); sh.lineTo(.175, .075); sh.lineTo(0, .07); sh.closePath(); const hole = new THREE.Path(); hole.absarc(.15, .055, .008, 0, Math.PI * 2); sh.holes.push(hole);
    const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .003, bevelEnabled: false }), steel); blade.rotation.y = -Math.PI / 2; blade.position.set(-.0015, -.03, .06); g.add(blade);
    seatInFist(g, P.arms[0].sd, 25);
  } else if (kind === 'cord') {
    // a rosary wound twice round the knuckles: dark wooden beads on a cord, the crucifix hanging below the fist
    const bead = new THREE.SphereGeometry(.0065, 6, 5), bm = mat(0x2a1a10, .5);
    for (let i = 0; i < 34; i++) { const a = i / 34 * Math.PI * 4, r = .028 + (i > 17 ? .004 : 0); const b = new THREE.Mesh(bead, bm); b.position.set(Math.cos(a) * r, Math.sin(a) * r * .6, (i / 34) * .03 - .015); g.add(b); }
    for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(bead, bm); b.position.set(.012, -.03 - i * .014, .01); g.add(b); }
    const cr = mat(0xb8b0a0, .35, { metalness: .7 }); const cv = new THREE.Mesh(new THREE.BoxGeometry(.006, .045, .004), cr); cv.position.set(.012, -.17, .01); g.add(cv); const ch = new THREE.Mesh(new THREE.BoxGeometry(.028, .006, .004), cr); ch.position.set(.012, -.16, .01); g.add(ch);
    g.position.set(0, -.08 * k, 0);
  } else if (kind === 'belt') {
    // a man's leather belt doubled in the fist, the buckle swinging at the end
    const lth = mat(0x2a1a12, .6); const loop = new THREE.Mesh(new THREE.TorusGeometry(.07, .006, 4, 18, Math.PI * 1.3), lth); loop.scale.set(1, 2.2, .35); loop.position.set(0, -.13, 0); g.add(loop);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(.032, .34, .004), lth); strap.position.set(.035, -.2, 0); g.add(strap);
    const buckle = new THREE.Mesh(new THREE.TorusGeometry(.02, .004, 4, 4), mat(0x9a8a60, .3, { metalness: .8 })); buckle.position.set(.035, -.38, 0); buckle.rotation.z = Math.PI / 4; g.add(buckle);
  } else if (kind === 'cloth') {
    // the white cloth, twisted into a rope between the hands
    const cl = mat(0xe8e3d6, 1); const tw = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, -.02, 0), new THREE.Vector3(.06, -.12, .04), new THREE.Vector3(.16, -.15, .03), new THREE.Vector3(.28, -.1, 0)]), 16, .012, 6), cl); g.add(tw);
    const end = new THREE.Mesh(new THREE.PlaneGeometry(.08, .1), new THREE.MeshStandardMaterial({ color: 0xe8e3d6, roughness: 1, side: THREE.DoubleSide })); end.position.set(-.02, -.07, 0); end.rotation.set(.3, .4, .2); g.add(end);
  } else if (kind === 'burin') {
    // an engraver's burin: a mushroom wooden handle in the palm, a short square steel shaft, the point bevelled
    const knob = new THREE.Mesh(new THREE.SphereGeometry(.02, 10, 8, 0, Math.PI * 2, 0, Math.PI * .6), mat(0x6a4a2a, .6)); knob.rotation.x = Math.PI / 2; g.add(knob);
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(.006, .006, .12), steel); shaft.position.z = .07; g.add(shaft);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(.005, .02, 4), steel); tip.rotation.x = Math.PI / 2; tip.position.z = .14; g.add(tip);
    g.position.set(0, -.07 * k, .02); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, -.3, .95).normalize());
  } else if (kind === 'cushion') {
    const c = new THREE.Mesh(new THREE.BoxGeometry(.36, .3, .1), new THREE.MeshStandardMaterial({ map: fabricTexture?.('knit', 0x5a3a30), color: 0x7a5a48, roughness: 1 })); c.position.set(0, -.12, .12); g.add(c);
  } else if (kind === 'cup') {
    const c = buildTeacup(g, 0, 0, 0); c.scale.setScalar(.9); g.position.set(.012, -.1 * k, .04); g.rotation.set(-Math.PI / 2, 0, 0);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); wr.add(g); n.wielding = g; return g;
}
function unwield(n, drop = false) {
  const g = n?.wielding; if (!g) return null; n.wielding = null;
  if (drop) { const wp = new THREE.Vector3(); g.getWorldPosition(wp); const par = n.object.parent; g.parent.remove(g); par.worldToLocal(wp); g.position.set(wp.x, .02, wp.z); g.rotation.set(Math.PI / 2, 0, Math.random() * 6.28); par.add(g); return g; }
  g.parent?.remove(g); return null;
}
// Arm poses for the moments when a body becomes a weapon. Angles are anatomical (flexion,
// abduction, rotation, elbow), blended by w against whatever the rig is already doing.
const ATTACK_POSES = {
  knifeHold: [[12, 8, 8, 38, -.2]], knifeRaise: [[62, 16, 0, 96, -.3]], knifeCock: [[18, 26, -12, 112, -.4]], knifeThrust: [[78, 6, 12, 12, -.4]],
  wrenchHold: [[4, 9, 0, 16, -.1]], wrenchHigh: [[155, 22, 0, 38, 0]], wrenchSmash: [[38, 12, 0, 12, 0]],
  wrenchBack: [[-28, 86, -22, 52, 0], [62, -8, 58, 92, .2]], wrenchThrough: [[72, 12, 34, 14, 0], [44, 4, 30, 40, .2]],
  cupOffer: [[44, 6, 18, 70, .55]], chop: [[64, 2, 14, 16, -.5]], layLow: [[34, 12, 10, 62, .3], [40, 6, 26, 88, .5]], layHigh: [[74, 8, 14, 46, .1], [58, 6, 30, 80, .4]], write: [[36, 8, 40, 48, .4], [30, 8, 44, 52, .4]], write2: [[41, 6, 44, 42, .25], [30, 8, 44, 54, .4]],
  smother: [[42, 14, 30, 76, .4], [42, 14, 30, 76, .4]], stroke: [[58, 10, 22, 52, .4]], gripUp: [[58, 16, 44, 104, -.2], [54, 16, 44, 110, -.2]], gripUp2: [[66, 22, 38, 92, -.3], [48, 22, 48, 118, -.1]], palmUp: [[84, 4, 10, 58, .9], [78, 6, 16, 66, .9]], palmUp2: [[92, 6, 8, 38, .7], [70, 8, 20, 78, .9]], gripBehind: [[70, 14, 46, 118, -.2], [70, 14, 46, 118, -.2]], reachOut: [[66, 8, 6, 24, .2]],
  // v34: a head carried in two hands
  skullGive: [[42, 6, 6, 36, .9], [42, 6, 6, 36, .9]], skullHold: [[24, 10, 40, 96, .95], [24, 10, 40, 96, .95]], skullRaise: [[44, 12, 46, 126, 1.05], [44, 12, 46, 126, 1.05]]
};
function setAttackPose(n, from, to, k) {
  if (!n?.rig) return; if (!to) { n.armPose = null; return; }
  const A = ATTACK_POSES[from] || ATTACK_POSES[to], B = ATTACK_POSES[to], e = k * k * (3 - 2 * k);
  n.armPose = (P) => {
    for (let i = 0; i < B.length; i++) {
      const a = A[i] || B[i], b = B[i], q = armAngles(i, a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e, a[3] + (b[3] - a[3]) * e, a[4] + (b[4] - a[4]) * e, 0), r = P.arms[i];
      r.sh.rotation.x = q.shX; r.sh.rotation.y = q.shY; r.sh.rotation.z = q.shZ; r.el.rotation.x = q.elX; r.wr.rotation.y = q.wrY; r.wr.rotation.x = q.wrX;
    }
  };
}
// a sound for each thing that happens to a body or near it
function impact(kind) {
  if (kind === 'flesh') bloodSplat(.6);   // a blade; a blow that draws blood is marked by bleed()
  if (!audio?.ctx) return;
  if (kind === 'wood') { audio.mechanicalNoise(.18, 260, 1.4, .3, 0); audio.mechanicalTone(140, 70, .2, 'triangle', .12, 0); }
  else if (kind === 'metal') { audio.mechanicalNoise(.5, 2400, 6, .22, 0); audio.mechanicalTone(820, 760, .9, 'triangle', .07, 0); audio.mechanicalTone(1340, 1290, .7, 'sine', .04, 0); }
  else if (kind === 'glass') { audio.playSample?.('glass', { gain: .9 }); audio.mechanicalNoise(.4, 5200, 3, .16, 0); }
  else if (kind === 'flesh') { audio.mechanicalNoise(.12, 420, .9, .35, 0); audio.mechanicalTone(90, 50, .18, 'sine', .2, 0); }
  else if (kind === 'body') { audio.mechanicalNoise(.3, 160, .8, .45, 0); audio.mechanicalTone(70, 30, .4, 'sine', .3, 0); }
  else if (kind === 'breath') { audio.mechanicalNoise(.45, 1100, .6, .06, 0); }
  else if (kind === 'engine') { audio.mechanicalTone(48, 62, 2.8, 'sawtooth', .05, 0); audio.mechanicalNoise(2.8, 120, .7, .1, 0); }
  else if (kind === 'starter') { audio.mechanicalTone(180, 240, .6, 'square', .03, 0); setTimeout(() => audio?.mechanicalTone(180, 250, .7, 'square', .03, 0), 700); }
  else if (kind === 'stone') { audio.mechanicalNoise(1.6, 220, .6, .2, 0); audio.mechanicalTone(55, 48, 1.6, 'sawtooth', .04, 0); }
  else if (kind === 'kettle') { audio.mechanicalTone(1800, 2300, 2.4, 'sine', .018, 0); }
}
society = createSociety({ THREE, camera, playerAnchor, look, attend, beginInteraction, fishPulse, body: (n, zn, x, z) => leaveBody(n, zn, x, z), passNote, openDoc: (id) => openDocument(id), paper: (o) => paperSound(o), hold: holdInView, place: placeObject, thermos: () => storyRef.homeThermos, thermosLook: () => storyRef.thermosLook, interaction: () => ES, mark: markConsequence, errands: setErrands, skull: { state: skullState, lift: liftSkull, rebury: reburySkull, kiss: skullKiss, at: skullWorld, place: placeSkull, grave: () => grave }, zone: () => currentZone, home: () => zones.home, elapsed: () => elapsed, people: socialPeople, seats: () => storyRef.tableSeats,
  line: storyLine, lineNow: storyLine, say: storyLine, ambient: ambientLine, queueAction, linesBusy: () => linesPending(), clearLines,
  scene: (def) => { keys.clear(); storyScene = Object.assign({ type: 'v8', t: 0, dur: 99999, i: 0, lines: [], skippable: false }, def); setCinema(true); $('skip-hint').classList.remove('visible'); }, endScene: () => { storyScene = null; setCinema(false); $('subtitle-wrap').classList.remove('visible'); }, aim: aimCamera, fov: setFov, fade: (on, sec = .6) => { const d = $('intro-dark'); d.style.transition = `opacity ${sec}s linear`; d.style.opacity = on ? '1' : '0'; }, firstNpc: () => storyFlags.has('primo-gone') ? null : welcome.first, resetLook, talk: (n) => openDialogue(n), enter: (name, sp) => enterZone(name, sp), voice: speakVoice, audio: () => audio, flags: storyFlags, journal: (e) => { journal.push(e); updateJournalCount(); }, canAct: () => playerInputEnabled(), blood,
  fear: () => fear, difficulty: () => SETTINGS.difficulty, cut: (k) => !!CUT[k], ward: () => ({ inside: WARD.inside, closed: !!storyRef.wardrobe?.closed(), hidden: wardHidden(), since: elapsed - WARD.at, W: storyRef.wardrobe }), darkness: (v) => { DARK.target = v; }, toast: (t) => showToast(t), shadows: () => renderer.shadowMap.enabled, walk: walkNPC, turn: turnNPC, earplugs: setEarplugs, mat: v7mat, photoTex: socialPhotoTexture, el: (id) => $(id), welcomed: () => welcome.done, parkedVan: () => storyRef.van?.visible ? storyRef.van : null, zones: () => zones, flashlight: () => flashlightOn, buildVan: (g) => buildVan(g), glitch: (v) => { glitchPulse = Math.max(glitchPulse, v); },
  end: (E) => showSocialEnding(E, true),
  ditch: () => { const T = emptying?.RITE; return !!(T && ((T.ditch && T.ditch.phase !== 'done' && !T.canalDone) || (T.canal && !T.canalDone))); },
  rite: () => !!emptying?.RITE?.plugs || !!emptying?.primo?.busy,
  dresser: () => storyRef.dresser,
  inspects: () => inspectCount,
  clues: () => collected.size,
  progress: () => Math.min(1, collected.size / 8 * .7 + ['altar-lit', 'darkroom-cleared', 'church-collapsed', 'escaped-forest'].filter(f => storyFlags.has(f)).length * .075),
  peril: { PERIL, splat: bloodSplat, vanCut, trapPulse, deathFall, startReflex, lurch, shake, shock, poison: poisonLevel, wield, unwield, pose: setAttackPose, impact, flash: (k, d) => flashFragment(k, d), fragment: (k, d) => flashFragment(k, d), extraFigure: (g, x, z, name, coat, v) => extraFigure(g, x, z, name, coat, v), seat: (n, x, z, r) => seatNPC(n, x, z, r), cup: (g, x, y, z) => buildTeacup(g, x, y, z), bleed: () => { blood.bleedT = Math.max(blood.bleedT || 0, 30); bloodSplat(1); }, input: () => playerInputEnabled(), cam: camera, anchor: playerAnchor, fovSet: setFov } });
emptying = createEmptying({ hud: (on) => $('hud').classList.toggle('intro', !on), gotLedger: () => collected.has('butcher-ledger') && (storyFlags.has('service-seen') || storyFlags.has('church-collapsed')), gameReady: () => collected.has('list') && collected.has('fork') && collected.has('beam'), THREE, camera, anchor: playerAnchor, scene, society: () => society, ambient: (t) => ambientLine(t), linesBusy: () => linesPending(), mosh: (a, s) => mosh(a, s), moshLevel: () => MOSH.v, elapsed: () => elapsed, speed: () => 1,
  zoneObj: () => zone, zoneName: () => currentZone, zones: () => zones, home: () => zones.home, seats: () => storyRef.tableSeats, people: socialPeople, first: () => welcome.first, primoNpc: () => welcome.first, walk: (n, x, z, sp, dt, last) => walkNPC(n, x, z, sp, dt, last), turnN: turnNPC, choice: leadChoice, canvasTex, softTex, cup: (g, x, y, z) => buildTeacup(g, x, y, z), extraFigure: (g, x, z, nm, coat, v) => extraFigure(g, x, z, nm, coat, v), smoker: (n, g) => makeSmoker(n, g), updSmoker: (S, dt) => updateSmoker(S, dt), fragmentFx: (k, d) => flashFragment(k, d),
  canAct: () => playerInputEnabled(), nbSeed: (st, k, t) => notebook?.seed(st, k, t), docOpen: () => !!docOpen, zoneGroup: (n) => zones[n]?.group, running: () => gameStarted && !gameEnded, introDone: () => !!society?.S?.introDone, block: (v) => { emptyBlock = !!v; if (v) keys.clear(); }, die: (t, c) => triggerDeath(t, c), difficulty: () => SETTINGS.difficulty,
  subjective: () => (!!storyScene && storyScene.type !== 'hold') || !!docOpen || listeningPending || !!bench || !!PERIL.reflex || !!cultFateActive || gameEnded,
  bleeding: () => (blood.bleedT || 0) > 0, talkTarget: () => dialogueOpen ? dialogueNpc : (ES.open && ES.target?.type === 'npc' ? ES.target : null),
  camKids: () => ({ torch: flashlight, fill: fillFlash, hide: [playerRig, directorOccluder] }), torchOn: () => flashlightOn, wardInside: () => WARD.inside, setGround: (f) => { GROUND.at = f; }, audio: () => audio, attend, line: storyLine, clearLines, toast: showToast, passNote: (id, o) => { passNote(id, o); openDocument(id); },
  journal: (e) => { const i = journal.findIndex(j => j.id === e.id); if (i >= 0) journal.splice(i, 1); journal.push(e); updateJournalCount(); },
  skull: { state: skullState, place: placeSkull }, peril: { shake, shock, splat: bloodSplat, pose: setAttackPose, wield, unwield, seat: (n, x, z, r) => seatNPC(n, x, z, r) },
  // v42: the hospital journey and the earplugs
  newZone, enterZone: (n, sp) => enterZone(n, sp), setEarplugs, flags: () => storyFlags, car: () => storyRef.tobiaCar, carEntry: () => updateCarEntry(), keys: () => keys, resetLook,
  story: (o) => { cancelHold(); storyScene = o; setCinema(true); }, endStory: () => { storyScene = null; setCinema(false); $('subtitle-wrap').classList.remove('visible'); },
  bleed: () => { blood.bleedT = Math.max(blood.bleedT || 0, 30); bloodSplat(1); }, cellarDoor: () => cellarDoor,
  provinciale: () => zones.provinciale ? PROV : (PROV = buildProvinciale({ newZone })), end: (E) => showSocialEnding(E, true), el: (id) => $(id), glitch: (v) => { glitchPulse = Math.max(glitchPulse, v); } });
notebook = createNotebook({ elapsed: () => elapsed, society: () => society, zone: () => currentZone, pos: () => playerAnchor.position.clone(), leadDialogue, overhear: nbOverhear, springTrap: nbSpringTrap, privateCost: nbPrivateCost,
  canOverhear: () => gameStarted && !gameEnded && playerInputEnabled() && !dialogueOpen && !storyScene && !linesPending(), assist: () => !!SETTINGS.assist,
  journal: (e) => { const i = journal.findIndex(j => j.id === e.id); if (i >= 0) journal.splice(i, 1); journal.push(e); updateJournalCount(); },
  clock: () => $('clock')?.textContent || '', bleed: nbBleed, hand: nbHand, hazard: nbHazard, has: (id) => journal.some(j => j.id === id) || storyFlags.has(id) || collected.has(id), onNote: (e) => nbUI?.onNote(e) });
nbUI = createNotebookUI(notebook, { bleed: nbBleed, sound: nbSound, unlock: () => { keys.clear(); controls.unlock(); }, lock: () => { if (gameStarted && !gameEnded) requestMouseLock(); },
  canOpen: () => gameStarted && !gameEnded && !dialogueOpen && !journalOpen && !settingsOpen && !docOpen && !bench && !listeningPending && !cultFateActive && (!storyScene || storyScene.type === 'hold'),
  quiet: () => !gameStarted || gameEnded, night: nightPage, onOpen: () => updateMissions() });
notebook.seed('clue-clipping', 'tobia', 'A mailbox by the road, on the left. There is a newspaper in it');
notebook.seed('santella-road', 'tobia', 'A santella on the side of the road, past the mailbox. Her lamp is going out');
notebook.seed('house', 'tobia', 'A man is waiting under the porch lamp. The lane goes up to him');
// v70 — the sixth statue (js/church.js)
sixth = createSixth(zones.church, { THREE, camera, look: addLook, pos: () => playerAnchor.position, busy: () => !!storyScene || dialogueOpen || docOpen || journalOpen || settingsOpen, ready: () => storyFlags.has('talked-remo'), done: () => storyFlags.has('altar-lit'),
  sound: (k) => { audio?.mechanicalNoise(.55, 900 - k * 300, .8, .05 + k * .05, (Math.random() - .5) * 1.2); if (k > .6) fear = Math.min(1, fear + .06); } });
// v70 — what the place does between one mission and the next (js/dread.js)
dread70 = createDread({ camera, scene, renderer, audio: () => audio, pos: () => playerAnchor.position, zoneName: () => currentZone, nave: () => padania?.nave, set: () => storyRef.ruinSet, flag: (f) => storyFlags.has(f), has: (id) => collected.has(id), body: () => emptying?.bodyRoot?.(), line: (t) => storyLine(t), fear: (k) => { fear = Math.min(1, fear + k); },
  busy: () => !gameStarted || gameEnded || !!storyScene || dialogueOpen || !!docOpen || journalOpen || settingsOpen || listeningPending || !!bench || !!PERIL.reflex || !!emptying?.RITE?.canal,
  quiet: (on) => { flashlight.userData.q = on ? flashlight.visible : flashlight.userData.q; },
  man: (zn = 'road') => { const P = makePerson('soglia'); P.pose = 'stand'; P.look = null; P.lookW = 0; P.root.traverse(o => { o.userData.noBatch = true; }); zones[zn].group.add(P.root); for (let i = 0; i < 24; i++) updatePerson(P, .05, i * .05, camera.position); P.root.scale.setScalar(1.05); P.root.visible = false; return { object: P.root, rig: P }; },
  note: (z = 22) => { addLook(zones.road.group, 0, .1, z, 'A cigarette end', 'Smoked down to the filter, on the white line, where a man would have been standing if there had been one. The paper is dry. Everything else on this road is wet.', 1.6); notebook?.seed('lamps-man', 'tobia', 'Between the lamps, on the road: a man, standing. Six lamps went out and came back. He did not'); },
  cam: (E) => { const g = zones.ruin.group, b = mat(0x101113, .6), o = new THREE.Group(); o.position.copy(E); o.lookAt(4.5, 1.0, -3.4); o.translateZ(-.16); g.add(o); o.userData.noBatch = true; const add = (geo, x, y, zz) => { const m = new THREE.Mesh(geo, b); m.position.set(x, y, zz); o.add(m); return m; }; add(new THREE.BoxGeometry(.075, .085, .17), 0, 0, 0); add(new THREE.CylinderGeometry(.03, .034, .05, 16), 0, .01, .1).rotation.x = Math.PI / 2; add(new THREE.BoxGeometry(.012, .06, .09), -.09, .01, .03); add(new THREE.CylinderGeometry(.012, .012, 1.1, 8), 0, .58, -.02); },
  found: (E) => { addLook(zones.ruin.group, E.x, E.y - .3, E.z, 'A video camera', 'A camcorder, screwed to a pipe under the ceiling, pointing at the television. A cable goes from it along the wall and in at the back of the set. The little door is open. There is no tape in it. It is warm.', 2.8); notebook?.seed('ruin-camera', 'tobia', 'The Widow’s television showed me the room I was standing in. There is a camera up by the ceiling. No tape in it'); } });
// v70 — the seven deaths, played whole (js/deaths.js)
deaths = createDeaths({ THREE, zones: () => zones, zoneName: () => currentZone, audio: () => audio, tex: TEX, box: worldBox, paintPool, softTex, cultist, remo: () => storyRef.remo, shed: () => storyRef.shedMeshes, engrave, impact, shake,
  stand: (n) => { poseStanding(n); if (n.rig) n.rig.pose = 'stand'; }, seat: (n, x, z, r) => { seatNPC(n, x, z, r); n.object.position.set(x, 0, z); }, lay: layNPC, raise: raiseArms, pose: setAttackPose, reach: reachArm, wetHair: (n, on) => wetHair(n.rig, on), shadows: () => renderer.shadowMap.enabled, held: (k) => keys.has(k), hint: () => showToast('HOLD E  —  LOOK AT THE FLOOR'), wield, unwield, chair: addWoodChair, thermos: buildThermos, car: () => buildCar(0x33475c),
  sitGround: (n) => { n.seated = true; n.object.position.y = -.4; n.bodyPose = (P) => { P.legs.forEach((l, i) => { l.th.rotation.x = -1.5 + i * .05; l.kn.rotation.x = .1 + i * .08; }); P.spine.rotation.x = .1; P.head.rotation.x = .28; }; },
  send: (k, z, x, zz, yaw) => society?.ext?.sendTo(k, z, x, zz, yaw), home: (n) => society?.ext?.returnHome(n),
  keep: () => ({ pos: playerAnchor.position.clone(), fov: camera.fov, torch: flashlightOn }), place: (at, face) => { playerAnchor.position.copy(at); camera.position.set(0, 1.63, 0); aimCamera(face, 1); },
  restore: (s, at, face) => { playerAnchor.position.copy(at); camera.position.set(0, 1.63, 0); aimCamera(face, 1); setFov(s.fov); resetLook(); emptying.TP.snap = true; },
  shot: (o) => { emptying.TP.shot = o; if (!o) emptying.TP.snap = true; }, story: (o) => { cancelHold(); keys.clear(); storyScene = o; setCinema(true); }, endStory: () => { storyScene = null; setCinema(false); clearLines(); $('subtitle-wrap').classList.remove('visible'); } });
// v60 — what the table does with Il Primo's absence (js/vanishing.js)
const _vTimers = [];
vanishing = createVanishing({ society: () => society, rite: () => emptying?.RITE, running: () => gameStarted && !gameEnded, now: () => elapsed, zone: () => currentZone, ui: () => society?.S?.ui,
  canAct: () => playerInputEnabled(), busy: () => !!storyScene || dialogueOpen || docOpen || doorTransitioning || linesPending() || !!society?.S?.ui || !!society?.ext?.busy?.() || !!emptying?.RITE?.game || !!PERIL.reflex,
  later: (sec, fn) => _vTimers.push({ at: elapsed + sec, fn }), block: (v) => { emptyBlock = !!v; if (v) keys.clear(); }, clearLines, nightBusy: () => !!emptying?.primo?.busy, audio: () => audio,
  flags: () => storyFlags, got: (id) => collected.has(id), seats: () => storyRef.tableSeats, v3: (x, y, z) => new THREE.Vector3(x, y, z),
  journal: (e) => { const i = journal.findIndex(j => j.id === e.id); if (i >= 0) journal.splice(i, 1); journal.push(e); updateJournalCount(); },
  line: storyLine, queue: queueAction, offer: (t, l, o, x) => society?.offerExt?.(t, l, o, x) });
{ const tick0 = vanishing.tick; vanishing.tick = (dt) => { for (let i = _vTimers.length - 1; i >= 0; i--) if (elapsed >= _vTimers[i].at) { const f = _vTimers[i].fn; _vTimers.splice(i, 1); try { f(); } catch (e) { console.error(e); } } tick0(dt); }; }
padania = createPadania({ low: lowFx, readMs, M, addBox, addLamp, addLightShaft, canvasTex, softTex, solid, scene, camera, zones: () => zones, flags: () => storyFlags, audio: () => audio, line: storyLine, clearLines,
  story: (o) => { cancelHold(); keys.clear(); storyScene = o; setCinema(true); }, endStory: () => { storyScene = null; setCinema(false); $('subtitle-wrap').classList.remove('visible'); }, shot: (o) => { emptying.TP.shot = o; if (!o) emptying.TP.snap = true; },
  block: (v) => { emptyBlock = !!v; if (v) keys.clear(); }, calm: () => { fear = Math.max(0, fear - .15); },
  journal: (e) => { const i = journal.findIndex(j => j.id === e.id); if (i >= 0) journal.splice(i, 1); journal.push(e); updateJournalCount(); } });
padania.atDitch(-39.5, -52.0);
discman = createDiscman({ running: () => gameStarted && !gameEnded, zone: () => currentZone, elapsed: () => elapsed, line: (t) => storyLine(t), audio: () => audio, musicVolume: () => SETTINGS.master * SETTINGS.music,
  notebook: () => notebook, choice: leadChoice, nbSeed: (st, k, t) => notebook?.seed(st, k, t), journal: (e) => { const i = journal.findIndex(j => j.id === e.id); if (i >= 0) journal.splice(i, 1); journal.push(e); updateJournalCount(); },
  affect: (k, fx, why) => society?.ext?.affect(k, fx, why), alive: (k) => !!society?.ext?.alive(k) && !!society?.ext?.npcOf(k), npcOf: (k) => society?.ext?.npcOf(k), sendTo: (k, z, x, zz, yaw) => society?.ext?.sendTo(k, z, x, zz, yaw), returnHome: (n) => society?.ext?.returnHome(n),
  busy: () => !!society?.ext?.busy?.(), canAct: () => playerInputEnabled(), pos: () => playerAnchor.position, calm: (v) => { fear = Math.max(.04, fear - v); },
  nearestMember: (r) => { const n = peopleHere().filter(q => npcKey(q) !== 'primo' && SOCIAL[npcKey(q)]).find(q => q.object.position.distanceTo(playerAnchor.position) < r); return n ? npcKey(n) : null; },
  noticeLine: (k) => `(${society?.ext?.nm(k) || k} is saying something to you. You see the mouth move, slowly, the way you speak to the deaf. Then ${['ines', 'anna', 'livia', 'marta'].includes(k) ? 'she' : 'he'} mimes taking out an earphone, and nobody laughs.)` });
outings = createOutings({ THREE, elapsed: () => elapsed, zone: () => currentZone, zoneObj: (n) => zones[n], zoneReady: (n) => !!zones[n], choice: leadChoice, say: leadDialogue, line: storyLine, closeLine: (t) => storyLine(t),
  affect: (k, fx, why) => society?.ext?.affect(k, fx, why), nm: (k) => society?.ext?.nm(k) || k, lying: (k) => notebook?.lying(k), note: (st, k, t, id) => notebook?.outing(k, t, id), springTrap: nbSpringTrap,
  journal: (e) => { const i = journal.findIndex(j => j.id === e.id); if (i >= 0) journal.splice(i, 1); journal.push(e); updateJournalCount(); }, audio: () => audio,
  distTo: (v) => Math.hypot(v.x - playerAnchor.position.x, v.z - playerAnchor.position.z), ring: (v) => { if (v > .3) audio?.phoneBuzz?.(); } });
if (TEST_MODE) window.__epi = { triggerDeath: (a, b) => triggerDeath(a, b), deaths: () => deaths, sixth: () => sixth, dread: () => dread70, tragedy, playDeath: (id) => { tragedy.armed = null; resolveTragedy(id, TRAGEDY[id].zone); }, batcher, pacer, engrave, INK, clearLines, vanishing: () => vanishing, padania: () => padania, loopV64: (c) => startLoopV64(c || 'preserve', () => { resolveEnding(c || 'preserve'); $('ending-screen').classList.add('active'); }), primoNight: () => emptying?.primo, wieldT: (n, k) => wield(n, k), poseT: (n, a, b, k) => setAttackPose(n, a, b, k), bloodTick: (dt) => updateBlood(dt), discman: () => discman, notebook: () => notebook, nbUI: () => nbUI, outings: () => outings, currentStep: () => currentStep(), WARD, DARK, wardrobeIn: () => wardrobeIn(), wardrobeKey: () => wardrobeKey(), wardHidden: () => wardHidden(), toggleFlashlight: () => toggleFlashlight(), get torch() { return flashlightOn; }, emptying: () => emptying, mosh, MOSH, startGraveScene: () => startGraveScene(), keys: () => keys, deathFall, LOW_STRAIN, passNote, ES, LINES, attend, beginInteraction, ambient: (t) => ambientLine(t), bloodSplat, markConsequence, vanCut, tools, dig: () => ({ entry: digEntry, progress: digProgress, done: digDone, target: activeTarget?.id }), inspectTarget, grave, skullKiss, skullState, liftSkull, reburySkull, completeDig, endGraveScene, coverTexture, openDocument, closeDocument, docOpen: () => docOpen, renderer, scene3: scene, peril: PERIL, vio: () => society.violence(), reflexKey, talk: (n) => openDialogue(n), people: socialPeople, society: () => society, fastLines: (k) => { LINE_SPEED = k; }, tick: (sec, step = .1) => { for (let t = 0; t < sec; t += step) { elapsed += step; society.update(step); tragedyTick(step); if (gameEnded) break; } }, welcome, zones, storyFlags, collected, tragedy, TRAGEDY, tragedyBusy: () => ({ scene: !!storyScene, dlg: dialogueOpen, door: doorTransitioning, fate: !!cultFateActive, idle: society?.idle?.(), lines: linesPending(), input: playerInputEnabled(), q: LINES.queue.length, held: convoHeld() }), storyStage, resolveTragedy, tragedyTick, findTarget, walkNPC, stepWorld: (dt) => { elapsed += dt; society.update(dt); (attachRig.list || []).forEach(n => { if (!n.object.visible || !n.object.parent) return; n.rig._frame = -1; driveRig(n, elapsed * 1000, dt); }); }, journal, cultRoster, storyRef, enterZone, startStation, queueStation, camera, playerAnchor, SETTINGS, startDrive, startDarioEavesdrop, startChoirEgg, revealEndingChoices, beginListening, finishListening, finaleThenV6, collectClue, get scene() { return storyScene; }, set scene(v) { storyScene = v; }, skip: () => skipStoryScene(), startGame: () => startGame(), makeSmoker, SMOKE_POSE: () => SMOKE_POSE, setSmokePose: (o) => Object.assign(SMOKE_POSE, o), tension, audio, storyLineTest: (t) => storyLine(t), beginListening, att, blood, startApocalypse, attendantHeard, placeStalker, tickPorch: (dt) => updatePorchPrimo(dt), jobState, openBench, startCrollo, startGraveScene, porch, look, house, makeNPC, THREE, openDialogue, setJournalTab, openJournal, people: () => cultRoster.map(n => ({ name: n.name, persona: !!n.persona, pivot: !!n.headPivot })) };

updateProgress();
requestAnimationFrame(loop);
