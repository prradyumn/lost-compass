// The Lost Compass: walk the Thangu meadows with Pema and Grandpa, learn a magnet's secrets at five
// stops, make a compass, and find the herders' camp through the fog.
// Plain JavaScript + CSS; Three.js and GSAP vendored. No other libraries.
import * as T from '../vendor/three.min.js';
import { anim } from './tween.js';
import { World, SPOTS, ground, CLEAR } from './world.js';
import * as ST from './stations.js';
import * as K from './kit.js';
import { LEVELS } from './levels.js';
import { IMG, ICON, WALK, SHEETS, YAKS, PROPS_IMG, PANO_IMG, PROP_CELLS, P as PROP, PANO_AR } from './assets.js';
import { Sound } from './audio.js';
import { Voice } from './voice.js';
import { HOOK, SAY, DEPART } from './lines.js';
import { playTitle, playScene, face } from './story.js';
import { lightCut } from './fx.js';

const $ = s => document.querySelector(s);
const sound = new Sound(), voice = new Voice();
const sfx = k => sound.play(k);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
let progress = { done: {}, story: false, tut: false, walkTut: false, voice: true, sfx: true };
try { const p = JSON.parse(localStorage.getItem('lc-progress') || 'null'); if (p) progress = { ...progress, ...p }; } catch (e) {}
const save = () => { try { localStorage.setItem('lc-progress', JSON.stringify(progress)); } catch (e) {} };
voice.on = progress.voice !== false; sound.on = progress.sfx !== false;
function sendGameEvent(functionName, args = {}) { const msg = { functionName, args }; try { if (window.AndroidBridge && window.AndroidBridge.postMessage) window.AndroidBridge.postMessage(JSON.stringify(msg)); } catch (e) {} try { window.parent !== window && window.parent.postMessage(msg, '*'); } catch (e) {} }
function speak(text, who = 'grandpa') { if (!text) { voice.stop(); return Promise.resolve(); } $('#live').textContent = text; return voice.play(text, who); }
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------- world ----------
const stage = $('#stage');
let world;
try { world = new World(stage); } catch (e) { $('#splash').innerHTML = '<b>The Lost Compass</b><span>This device can’t show 3D graphics. Try a newer browser, or turn on hardware acceleration.</span>'; throw e; }
// Quality: start lower on small/weak devices, then step down whenever the frame rate sags (never back up mid-game, so it can't flicker).
const DPR = [1.5, 1.25, 1, 0.8]; let tier = ((navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4 || (matchMedia('(pointer: coarse)').matches && devicePixelRatio >= 2.5)) ? 1 : 0;
const qLock = /[?&]q=(\d)/.test(location.search); if (qLock) tier = +RegExp.$1;
function size() { const r = stage.getBoundingClientRect(); if (!r.width) return; world.size(r.width, r.height, tier >= 3 ? DPR[3] : Math.min(DPR[tier], devicePixelRatio || 1)); }
if (world) world.setQuality(tier);
new ResizeObserver(size).observe(stage);
stage.addEventListener('pointermove', e => { const r = stage.getBoundingClientRect(); world.par.tx = ((e.clientX - r.left) / r.width - 0.5) * 0.6; world.par.ty = ((e.clientY - r.top) / r.height - 0.5) * 0.6; });
const SIMS = { Tester: new ST.Tester(world), Sand: new ST.Sand(world), Hang: new ST.Hang(world), Pair: new ST.Pair(world), Needle: new ST.Needle(world) };
Object.values(SIMS).forEach(s => s.sfx = sfx);
let pema, grandpa;

// ---------- icons: painted ones if present, else a little render of the 3D prop ----------
const ICONS = {};
let iconR = null;
function icon(t) {
  if (ICONS[t]) return ICONS[t]; if (ICON[t]) return (ICONS[t] = ICON[t]);
  if (t === 'compass' || t === 'thread' || t === 'sand') return (ICONS[t] = drawIcon(t));
  try {
    if (!iconR) { iconR = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); iconR.setSize(160, 160); iconR.outputColorSpace = T.SRGBColorSpace; iconR.toneMapping = T.ACESFilmicToneMapping; }
    const sc = new T.Scene(); sc.add(new T.HemisphereLight('#ffffff', '#776655', 2.2)); const d = new T.DirectionalLight('#ffffff', 2.4); d.position.set(1, 2, 1.5); sc.add(d);
    let o; if (t === 'magnet') o = K.barMagnet(); else if (t === 'magnet2') o = K.barMagnet({ mark: 'paint' }); else if (t === 'needle') o = K.needle(0.13); else if (t === 'cork') o = K.cork(); else if (t === 'bowl') o = K.bowl(); else o = K.object3d(t);
    sc.add(o); const cam = new T.PerspectiveCamera(30, 1, 0.01, 10);
    const r = { magnet: 0.2, magnet2: 0.2, needle: 0.09, cork: 0.05, bowl: 0.22 }[t] || (o.userData.r || 0.06) * 1.45; cam.position.set(0, r * 2.2, r * 2.4); cam.lookAt(0, 0.012, 0);
    iconR.render(sc, cam); return (ICONS[t] = iconR.domElement.toDataURL());
  } catch (e) { return (ICONS[t] = drawIcon(t)); }
}
function drawIcon(t) { const c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d'); g.translate(80, 80);
  if (t === 'compass') { g.fillStyle = '#b8862e'; g.beginPath(); g.arc(0, 0, 58, 0, 7); g.fill(); g.fillStyle = '#f4ecd8'; g.beginPath(); g.arc(0, 0, 48, 0, 7); g.fill(); g.strokeStyle = '#555'; g.lineWidth = 2; g.beginPath(); g.moveTo(-30, -30); g.lineTo(-5, 4); g.lineTo(-14, 18); g.lineTo(20, 40); g.moveTo(-5, 4); g.lineTo(28, -8); g.stroke(); g.fillStyle = '#333'; g.font = 'bold 16px sans-serif'; g.textAlign = 'center'; g.fillText('N', 0, -30); }
  if (t === 'thread') { g.strokeStyle = '#d2382b'; g.lineWidth = 5; g.beginPath(); for (let i = 0; i < 40; i++) { const a = i * 0.6; g.lineTo(Math.cos(a) * (10 + i), Math.sin(a) * (10 + i) * 0.7); } g.stroke(); }
  if (t === 'sand') { for (let i = 0; i < 500; i++) { const a = Math.random() * 7, r = Math.sqrt(Math.random()) * 55; g.fillStyle = Math.random() < 0.2 ? '#9a948a' : '#2b2a28'; g.fillRect(Math.cos(a) * r, Math.sin(a) * r * 0.6 + 10, 3, 2); } }
  return c.toDataURL(); }

// ---------- screens ----------
let mode = 'title', L = null, run = 0, waits = [], busy = 0, idle = 0, nudges = 0, current = 1;
const screens = () => document.querySelectorAll('.screen');
function show(id) { screens().forEach(s => s.hidden = s.id !== id); if (pema) [pema, grandpa].forEach(a => { a.mesh.visible = a.shadow.visible = id === 's-explore' || id === 's-title'; }); mode = { 's-title': 'title', 's-story': 'story', 's-explore': 'explore', 's-play': 'play' }[id]; hideHand(); stage.dataset.mode = mode; }
const cut = (fn, at) => lightCut(stage, fn, at);
function cancelAll() { run++; waits.forEach(w => w.reject && w.reject('cancel')); waits = []; voice.stop(); closeCard(); hideSay(); clearHandles(true); if (scene) { scene.stop(); scene = null; } }

// ---------- exploring the plateau ----------
function nextStop() { return LEVELS.find(l => !progress.done[l.id]) || null; }
function renderStops() { $('#stops').innerHTML = LEVELS.map(l => `<i class="${progress.done[l.id] ? 'done' : l.id === current ? 'cur' : ''}${l.id === 6 ? ' flag' : ''}" title="${l.title}">${progress.done[l.id] ? '✓' : l.id === 6 ? '⚑' : l.id}</i>`).join('<b></b>'); }
function explore(id, opts = {}) {
  const lv = LEVELS.find(l => l.id === id); current = id; show('s-explore'); world.closeUp = false; CLEAR.value.z = -1; world.camera.near = 0.3; world.camera.updateProjectionMatrix();
  [pema, grandpa].forEach(a => { a.mesh.visible = a.shadow.visible = true; });
  world.setFog(lv.fog); world.open = id === 6; compassOnly = id === 6; world.showBeacon(id === 6 ? null : SPOTS[lv.spot]); world.followActor(pema);
  $('#ex-n').textContent = id === 6 ? 'The last stretch' : `Stop ${id} of 5`; $('#ex-title').textContent = lv.title; $('#ex-quest').textContent = lv.walkGoal; renderStops();
  setExGoal(lv.walkGoal); $('#compass').hidden = !progress.done[5]; $('#edge b').textContent = id === 6 ? '⚑' : id;
  anchor = opts.from || [pema.pos.x, pema.pos.z]; guideT = 0; { const t = target(); if (t) world.cam.yaw = Math.atan2(t[0] - pema.pos.x, -(t[1] - pema.pos.z)); if (!opts.keepCam) { world.snapBehind(pema); const fx = Math.sin(world.cam.yaw), fz = -Math.cos(world.cam.yaw); grandpa.place(pema.pos.x - fx * 0.7 + fz * 1.5, pema.pos.z - fz * 0.7 - fx * 1.5); pema.away = grandpa.away = true; } } world.guide(anchor, compassOnly ? null : target()); revealGuide();
  Object.values(SIMS).forEach(s => s.show(true));
  anim.fromTo('#s-explore .hud, #s-explore .tools, #stops', { opacity: 0, y: -12 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.08 });
  arrived = false; idle = 0; nudges = 0; if (id !== 6) walkLocked = false;
  if (!progress.walkTut) setTimeout(() => { if (mode === 'explore' && !progress.walkTut) walkHint(); }, 1400);
  if (id === 6) finaleWalk();
}
// ---------- the guide trail (GTA-style) and the edges of the walkable corridor ----------
let anchor = [0, 0], guideT = 0, boundT = 0;
function target() { const lv = LEVELS.find(l => l.id === current); return lv ? (lv.id === 6 ? SPOTS.camp : SPOTS[lv.spot]) : null; }
function revealGuide() { const u = world.guideMesh.material.uniforms.uShow; u.value = 0; anim.to(u, { value: 1, duration: 1.6, ease: 'power2.out', delay: 0.3 }); }
// Pema may roam freely inside a corridor around the way from the last stop to the next one.
function corridor(x, z) {
  const t = target(); if (!t) return [x, z]; const [ax, az] = anchor, [bx, bz] = t, dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
  const k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)), cx = ax + dx * k, cz = az + dz * k, d = Math.hypot(x - cx, z - cz), R = current === 6 ? 13 : 11;
  if (d <= R) return [x, z]; return [cx + (x - cx) / d * R, cz + (z - cz) / d * R];
}
function boundaryNudge() { const now = performance.now(); if (now - boundT < 7000) return; boundT = now; const t = compassOnly ? SAY.wrongWay : SAY.bound[(Math.random() * SAY.bound.length) | 0]; toast(t, false); speak(t, 'grandpa'); grandpa.talking = true; setTimeout(() => grandpa.talking = false, 2200); revealGuide(); }
function setExGoal(t) { const g = $('#ex-goal'); g.hidden = !t; if (!t) return; g.querySelector('span').textContent = t; anim.fromTo(g, { opacity: 0, y: -10, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.4, ease: 'back.out(2)' }); }
// Tap (or hold) the ground to walk; arrow keys / WASD work too.
let holding = false, keys = new Set(), arrived = false;
// On-screen joystick (bottom left): drag the knob to walk; the camera swings round behind Pema.
const joy = { x: 0, y: 0, id: null };
{ const base = $('#joy'), knob = base.querySelector('i'); const set = (x, y) => { const r = Math.hypot(x, y); if (r > 1) { x /= r; y /= r; } joy.x = Math.abs(x) < 0.18 ? 0 : x; joy.y = Math.abs(y) < 0.18 ? 0 : y; knob.style.transform = `translate(${x * 38}%, ${y * 38}%)`; };
  const pos = e => { const r = base.getBoundingClientRect(); set((e.clientX - r.left - r.width / 2) / (r.width / 2), (e.clientY - r.top - r.height / 2) / (r.height / 2)); };
  base.addEventListener('pointerdown', e => { e.stopPropagation(); joy.id = e.pointerId; base.setPointerCapture(e.pointerId); base.classList.add('on'); pos(e); sound.unlock(); hideHand(); });
  base.addEventListener('pointermove', e => { if (joy.id === e.pointerId) pos(e); });
  const end = e => { if (joy.id !== e.pointerId) return; joy.id = null; base.classList.remove('on'); set(0, 0); pema && pema.stop(); };
  base.addEventListener('pointerup', end); base.addEventListener('pointercancel', end); }
function walkTo(e) { const r = stage.getBoundingClientRect(); const p = world.pickGround((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); if (!p) return; const [cx, cz] = corridor(p.x, p.z); if (Math.hypot(cx - p.x, cz - p.z) > 1.5) boundaryNudge(); pema.goVia(world.route(pema.pos.x, pema.pos.z, cx, cz)); p.x = cx; p.z = cz; p.y = world.surface(cx, cz); world.tapMarker(p); idle = 0; if (!progress.walkTut) { progress.walkTut = true; save(); hideHand(); } }
stage.addEventListener('pointerdown', e => { sound.unlock(); if (mode !== 'explore' || walkLocked || e.target.closest('button, .card, .un-card, .say, #joy')) return; holding = true; walkTo(e); });
stage.addEventListener('pointermove', e => { if (holding && mode === 'explore' && !walkLocked) walkTo(e); });
addEventListener('pointerup', () => { holding = false; });
addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) { keys.add(k); e.preventDefault(); } });
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
let walkLocked = false;
function walkUpdate(dt) {
  if (mode !== 'explore') return;
  if (!walkLocked) { const [cx, cz] = corridor(pema.pos.x, pema.pos.z); if (Math.hypot(cx - pema.pos.x, cz - pema.pos.z) > 0.05) { pema.pos.x = cx; pema.pos.z = cz; if (keys.size) boundaryNudge(); } }
  guideT -= dt; if (guideT <= 0 && !cine) { guideT = 0.2; const t = compassOnly ? null : target(); world.guide(t && !arrived ? [pema.pos.x, pema.pos.z] : null, t && !arrived ? t : null); }
  // Move relative to the camera, like a third-person game: up = forward, left/right = turn and step aside.
  let jx = joy.x, jy = joy.y; if (keys.has('arrowup') || keys.has('w')) jy = -1; if (keys.has('arrowdown') || keys.has('s')) jy = 1; if (keys.has('arrowleft') || keys.has('a')) jx = -1; if (keys.has('arrowright') || keys.has('d')) jx = 1;
  world.cam.turn = (jx && !walkLocked) ? jx * (jy < 0.3 ? 0.9 : 0.4) : 0;
  if ((jx || jy) && !walkLocked) { const [fx, fz] = world.camF, rx = -fz, rz = fx; let mx = fx * -jy + rx * jx, mz = fz * -jy + rz * jx; const m = Math.hypot(mx, mz) || 1; const sp = Math.min(1, Math.hypot(jx, jy)); pema.speed = 4.6 * Math.max(0.45, sp);
    const [cx, cz] = corridor(pema.pos.x + mx / m * 1.4, pema.pos.z + mz / m * 1.4); pema.go(cx, cz); idle = 0; if (!progress.walkTut) { progress.walkTut = true; save(); hideHand(); } } else pema.speed = 4.6;
  // Grandpa follows a step behind
  const d = Math.hypot(grandpa.pos.x - pema.pos.x, grandpa.pos.z - pema.pos.z); if (cine) { edgeArrow(); return; } if (d > 2.3) { const [fx, fz] = world.camF; const tx = pema.pos.x - fx * 0.7 + fz * 1.5, tz = pema.pos.z - fz * 0.7 - fx * 1.5; grandpa.go(tx, tz); } else if (d < 1.2 && !grandpa.path) { grandpa.face(pema.pos.x - grandpa.pos.x); }
  grandpa.speed = d > 4 ? 6 : 4.4;
  // arrived at the glowing ring?
  const lv = LEVELS.find(l => l.id === current); if (lv && lv.id !== 6 && !arrived) { const [sx, sz] = SPOTS[lv.spot]; if (Math.hypot(pema.pos.x - sx, pema.pos.z - sz) < 2.2) { arrived = true; arrive(lv); } }
  edgeArrow();
}
// A pin floats over the next stop; when the stop is off screen it slides to the edge and points the way.
function edgeArrow() {
  const el = $('#edge'), b = world.beaconAt; if (!b || mode !== 'explore') { el.hidden = true; return; }
  const p = world.screen(b[0], world.surface(b[0], b[1]) + 3.2, b[1]); const dist = Math.round(Math.hypot(pema.pos.x - b[0], pema.pos.z - b[1]));
  el.hidden = false; el.querySelector('span').textContent = dist + ' m';
  if (p && p.x > 6 && p.x < 94 && p.y > 14 && p.y < 86) { el.classList.add('pin'); el.style.left = p.x + '%'; el.style.top = p.y + '%'; el.querySelector('i').style.transform = ''; return; }
  el.classList.remove('pin');
  const vx = b[0] - world.camera.position.x, vz = b[1] - world.camera.position.z, [fx, fz] = world.camF; const a = Math.atan2(vx * -fz + vz * fx, vx * fx + vz * fz); // 0 = straight ahead
  const cx = 50 + Math.sin(a) * 44, cy = 52 - Math.cos(a) * 40; el.style.left = Math.max(6, Math.min(94, cx)) + '%'; el.style.top = Math.max(16, Math.min(84, cy)) + '%'; el.querySelector('i').style.transform = `rotate(${a}rad)`;
}
// Arriving at a stop: letterbox, Pema and Grandpa take their places, the camera circles the spot, a title card.
let cine = false;
function letterbox(on) { stage.classList.toggle('cine', on); }
function lowerThird(kicker, title, sub) { const el = $('#lower3'); el.querySelector('small').textContent = kicker; el.querySelector('b').textContent = title; el.querySelector('span').textContent = sub || ''; el.hidden = false;
  anim.timeline().fromTo(el, { opacity: 0, x: -40 }, { opacity: 1, x: 0, duration: 0.7, ease: 'power3.out' }).fromTo(el.querySelector('i'), { scaleX: 0 }, { scaleX: 1, duration: 0.8, ease: 'power2.out' }, 0.2).to(el, { opacity: 0, x: 20, duration: 0.5, delay: 2.2, onComplete: () => { el.hidden = true; } }); }
async function arrive(lv) {
  const my = run; cine = true; walkLocked = true; pema.stop(); grandpa.stop(); world.showBeacon(null); world.guide(null); sfx('bell'); $('#ex-goal').hidden = true; $('#edge').hidden = true; hideHand(); letterbox(true);
  const sim = SIMS[lv.station], fx = sim.x, fz = sim.z, gy = world.surface(fx, fz);
  pema.go(fx - 1.05, fz + 1.0); grandpa.go(fx + 1.15, fz + 1.15);
  await world.shot([fx - 4.6, gy + 2.4, fz + 4.2], [fx, gy + 0.6, fz], 1.8); if (my !== run) return;
  sound.on_(); lowerThird(`Stop ${lv.id} of 5`, lv.beat.place, lv.quest); pema.face(1); grandpa.face(-1);
  await world.shot([fx + 3.2, gy + 1.7, fz + 3.6], [fx - 0.2, gy + 0.5, fz - 0.2], 3.0); if (my !== run) return;
  pema.face(1); grandpa.face(-1); await sleep(300); cine = false; letterbox(false); cut(() => beat(lv.id), { x: 50, y: 50 });
}
// Leaving a stop: the camera rises, the fog rolls in thicker, a line of narration, then the trail lights up.
async function depart(lv, next) {
  const my = run; cine = true; walkLocked = true; letterbox(true); placeAfter(lv); show('s-explore'); $('#s-explore').classList.add('quiet');
  const [x, z] = SPOTS[lv.spot], gy = world.surface(x, z); world.camera.position.set(x + 1.5, gy + 2.2, z + 5); world.cam.look.set(x, gy + 1.2, z);
  world.setFog(next.fog); anim.fromTo(world.wispU.uFogAmt, { value: 0 }, { value: 1, duration: 3 });
  const line = DEPART[lv.id - 1]; captions(line); const v = speak(line, 'narrator');
  await world.shot([x + 1.2, gy + 9, z + 15], [x, gy + 1, z - 14], 4.2); await v; if (my !== run) return;
  $('#s-explore').classList.remove('quiet'); letterbox(false); cine = false; walkLocked = false; captions(''); explore(next.id, { from: [x, z] });
}
function captions(t) { const c = $('#caption'); if (!t) { anim.to(c, { opacity: 0, duration: 0.4, onComplete: () => c.hidden = true }); return; } c.textContent = t; c.hidden = false; anim.fromTo(c, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.6 }); }

// ---------- story ----------
let scene = null;
function hook() {
  cancelAll(); show('s-story'); const root = $('#s-story'); const [x, z] = SPOTS.start;
  pema.place(x, z); grandpa.place(x - 1.4, z + 0.6); world.setFog(0.02, true); world.closeUp = false;
  world.camera.position.set(-12, 22, 70); world.cam.look.set(0, 2, -60); world.shot([x + 5, ground(x, z) + 2.6, z + 7], [x - 1, ground(x, z) + 1.5, z - 8], 6);
  scene = playTitle({ root, ...HOOK.title, speak, onDone: () => {
    world.shot([x + 2.8, ground(x, z) + 1.6, z + 4.2], [x - 0.8, ground(x, z) + 1.0, z - 1.5], 1.4); world.setFog(0.12);
    scene = playScene({ root, place: 'Above Thangu', lines: HOOK.lines, props: HOOK.prop, label: HOOK.label, icon, speak, sound, last: 'Open the tin box ›',
      cues: { crack: r => { sfx('crack'); anim.fromTo(r.querySelector('.bt-shade'), { backgroundColor: 'rgba(255,255,255,.5)' }, { backgroundColor: 'rgba(0,0,0,0)', duration: 0.6 }); world.setFog(0.3); } },
      onDone: () => { progress.story = true; save(); cut(() => explore(1), { x: 50, y: 50 }); } });
  } });
}
function beat(id) {
  cancelAll(); const lv = LEVELS.find(l => l.id === id); show('s-story'); const root = $('#s-story');
  voice.prefetch(lv.beat.lines.map(([w, t]) => [w, t]));
  scene = playScene({ root, place: lv.beat.place, lines: lv.beat.lines, props: lv.beat.prop, label: lv.beat.label, icon, speak, sound, last: id === 6 ? 'Into the fog ›' : 'Let’s try ›',
    onDone: () => cut(() => (id === 6 ? explore(6) : startStation(id)), { x: 50, y: 50 }) });
}

// ---------- a stop: the experiment ----------
let sim = null, tray = [], tested = new Map(), lastPred = null;
function startStation(id) {
  cancelAll(); L = LEVELS.find(l => l.id === id); current = id; sim = SIMS[L.station]; show('s-play');
  Object.values(SIMS).forEach(s => s.show(s === sim)); sim.reset(); [pema, grandpa].forEach(a => { a.mesh.visible = a.shadow.visible = false; });
  world.setFog(L.fog, true); world.closeUp = true; CLEAR.value.set(sim.x, sim.z, L.station === 'Hang' ? 3.6 : 2.4); world.camera.near = 0.04; world.camera.updateProjectionMatrix(); world.showBeacon(null);
  const [p, l] = sim.shot(); world.camera.position.set(p[0] + 0.5, p[1] + 0.6, p[2] + 0.8); world.cam.look.set(...l); world.shot(p, l, 1.4);
  if (L.station === 'Hang' && progress.done[3]) sim.magnet.userData.setMark('thread');
  tray = []; tested = new Map(); lastPred = null; idle = 0; nudges = 0; focusAt = null; $('#focus').classList.remove('on'); stage.classList.remove('focusing');
  $('#lv-n').textContent = `Stop ${L.id} of 5`; $('#lv-title').textContent = L.title; $('#lv-quest').textContent = L.quest;
  $('#results').hidden = true; $('#results').innerHTML = ''; $('#pred-chip').hidden = true; $('#counter').hidden = true; setGoal(''); renderTray();
  anim.fromTo('#s-play .hud, #s-play .tools', { opacity: 0, y: -12 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.08 });
  sendGameEvent('levelStarted', { level: id });
  const my = run, G = makeG(my);
  sleep(1200).then(() => { if (my !== run) return; L.run(G).then(() => { if (my === run) complete(); }).catch(e => { if (e !== 'cancel') console.error(e); }); });
}
// ---------- focus: Do = the camera leans in on the action and the rest dims; Observe/Explain = it pulls back ----------
let focusAt = null, focusXY = '';
function focus(local) {
  if (!sim) return; const [p, l] = sim.shot(), el = $('#focus');
  if (!local) { if (focusAt) world.shot(p, l, 1.1); focusAt = null; el.classList.remove('on'); stage.classList.remove('focusing'); return; }
  const w = new T.Vector3(...local).applyMatrix4(sim.g.matrixWorld), k = sim.lean;
  const look = [l[0] + (w.x - l[0]) * 0.85, l[1] + (w.y - l[1]) * 0.85, l[2] + (w.z - l[2]) * 0.85];
  world.shot(look.map((v, i) => v + (p[i] - l[i]) * (1 - k)), look, 0.9);
  focusAt = local; el.classList.add('on'); stage.classList.add('focusing');
}
const focusOn = fn => focus(sim && sim.pointOf(fn));
function focusFrame() { // keep the light pool on the action while the camera moves
  if (!focusAt || !sim || mode !== 'play') return; const q = sim.at(...focusAt); if (!q) return;
  const v = `${q.x.toFixed(1)}% ${q.y.toFixed(1)}%`; if (v !== focusXY) { focusXY = v; const el = $('#focus'); el.style.setProperty('--fx', q.x.toFixed(1) + '%'); el.style.setProperty('--fy', q.y.toFixed(1) + '%'); }
}
function makeG(my) {
  const live = () => { if (my !== run) throw 'cancel'; };
  const wait = ms => new Promise((res, rej) => { const w = { reject: rej }; waits.push(w); setTimeout(() => { waits = waits.filter(x => x !== w); my === run ? res() : rej('cancel'); }, ms); });
  const until = fn => new Promise((res, rej) => { const w = { fn, res, reject: rej }; waits.push(w); });
  const guard = p => new Promise((res, rej) => { const w = { reject: rej }; waits.push(w); p.then(v => { waits = waits.filter(x => x !== w); my === run ? res(v) : rej('cancel'); }); });
  return {
    wait, until, get sim() { live(); return guardSim(sim, guard); },
    async say(who, text) { live(); await sayLine(who, text); live(); },
    goal(t) { live(); setGoal(t, true); },
    tray(items) { live(); for (const type of items) tray.push({ type, uid: Math.random().toString(36).slice(2), fresh: true }); renderTray(); },
    tested: () => tested.size,
    showResults(on) { const r = $('#results'); r.hidden = !on; renderResults(); if (on) anim.from(r, { opacity: 0, x: -20, duration: 0.4 }); },
    toast(t, ok) { toast(t, ok); },
    cheer() { flash(); sound.right(); burst({ x: 50, y: 42 }, 18); },
    async predict(q, options, correct) { live(); focus(null); const i = await card({ kind: 'predict', q, options }); live(); lastPred = { q, options, i, correct }; const c = $('#pred-chip'); c.innerHTML = `<b>Your guess</b> ${options[i]}`; c.hidden = false; anim.fromTo(c, { opacity: 0, y: -8 }, { opacity: 1, y: 0, duration: 0.3 }); sendGameEvent('prediction', { level: L.id, correct: i === correct }); return i; },
    async observe(text) { live(); focus(null); const p = lastPred; $('#pred-chip').hidden = true;
      const head = p ? (p.i === p.correct ? `<p class="verdict good">You guessed “${p.options[p.i]}”. Well guessed!</p>` : `<p class="verdict meh">You guessed “${p.options[p.i]}”. Lots of people think that!</p>`) : '';
      if (p) (p.i === p.correct ? sound.right() : sound.wrong());
      await card({ kind: 'observe', html: head + `<p>${text}</p>`, ok: 'Got it', say: [p ? [p.i === p.correct ? SAY.right : SAY.wrong, 'grandpa'] : null, [text, 'grandpa']].filter(Boolean) }); lastPred = null; live(); },
    async ask(q, options, correct, whys) { live(); focus(null); await card({ kind: 'ask', q, options, correct, whys }); live(); },
    act(label, pos) { live(); focusOn(pos); return guard(new Promise(res => addHandle('act', label, pos, res))); },
    async choose(pts, correct, labels, wrongMsg) { live(); focusOn(pts); for (;;) { const i = await guard(new Promise(res => addPick(pts, labels, res))); live(); if (correct < 0 || i === correct) { clearHandles(); return i; } sound.wrong(); toast(wrongMsg, false); speak(wrongMsg, 'grandpa'); } },
    async strokes(n) { live(); focus([0, 0.004, 0.07]); await guard(strokeMode(n)); live(); },
    label(text, pos) { live(); const c = document.createElement('div'); c.className = 'callout far'; c.textContent = text; $('#handles').appendChild(c); const h = { b: c, pos }; HS.push(h); place(h); anim.from(c, { opacity: 0, y: 10, duration: 0.5 }); },
  };
}
// Station methods that return promises are guarded too, so "Back" cancels a running script cleanly.
function guardSim(s, guard) { return new Proxy(s, { get(t, k) { const v = t[k]; return typeof v === 'function' ? (...a) => { const r = v.apply(t, a); return r && r.then ? guard(r) : r; } : v; } }); }
function checkWaits() { for (const w of waits.slice()) if (w.fn) { let ok = false; try { ok = w.fn(); } catch (e) {} if (ok) { waits = waits.filter(x => x !== w); w.res(); } } }
function setGoal(t, say) { const g = $('#goal'); g.hidden = !t; if (!t) return; g.querySelector('span').textContent = t; idle = 0; anim.fromTo(g, { opacity: 0, y: -10, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.4, ease: 'back.out(2)' }); if (say && !/…$/.test(t)) speak(t, 'grandpa');
  if (!progress.tut && L && L.id === 1 && tray.length) setTimeout(() => { if (!progress.tut && $('#card').hidden && mode === 'play') { const c = $('.tray .part'); if (c) { const p = at(c); pointAt(p); tip(SAY.tapThing, p); } } }, 1500); }

// ---------- speech bubble ----------
let sayRes = null;
async function sayLine(who, text) {
  const actor = who === 'pema' ? pema : grandpa; if (mode === 'explore' && actor) { actor.talking = true; setTimeout(() => { actor.talking = false; }, 400 + text.split(' ').length * 330); }
  const el = $('#say'); el.hidden = false; el.dataset.who = who; el.querySelector('img').src = await face(who); el.querySelector('b').textContent = who === 'grandpa' ? 'Grandpa' : 'Pema'; el.querySelector('p').textContent = text;
  anim.fromTo(el, { opacity: 0, y: 14, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.35, ease: 'back.out(1.8)' });
  return new Promise(res => { sayRes = res; const t0 = performance.now(); speak(text, who).then(() => setTimeout(() => { if (sayRes === res) hideSay(); }, Math.max(400, (voice.on ? 900 : text.split(' ').length * 320 + 1200) - (performance.now() - t0)))); });
}
function hideSay() { const el = $('#say'); if (!el.hidden) anim.to(el, { opacity: 0, y: 8, duration: 0.2, onComplete: () => { el.hidden = true; } }); const r = sayRes; sayRes = null; r && r(); }
$('#say').addEventListener('click', () => { sound.tap(); voice.stop(); hideSay(); });

// ---------- cards (predict / observe / ask) ----------
const SPK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
function card(c) {
  const el = $('#card'); el.className = 'card ' + c.kind; el.hidden = false; hideSay(); hideHand(); idle = 0;
  const opts = o => `<div class="opts">${o.map((x, i) => `<button class="opt" data-i="${i}"><span class="k">${'ABC'[i]}</span>${x}</button>`).join('')}</div>`;
  if (c.kind === 'predict') el.innerHTML = `<p class="kicker"><i class="ic q"></i>Predict</p><h3>${c.q}</h3>${opts(c.options)}`;
  if (c.kind === 'observe') el.innerHTML = `<p class="kicker"><i class="ic eye"></i>What happened</p>${c.html}<button class="btn primary ok">${c.ok}</button>`;
  if (c.kind === 'ask') el.innerHTML = `<p class="kicker"><i class="ic q"></i>Think</p><h3>${c.q}</h3>${opts(c.options)}<p class="why" hidden></p><button class="btn primary ok" hidden>Next ›</button>`;
  const lines = c.say || ((c.kind === 'predict' || c.kind === 'ask') ? [[c.q, 'pema']] : []);
  if (lines.length) { const k = el.querySelector('.kicker'); const rb = document.createElement('button'); rb.className = 'replay'; rb.setAttribute('aria-label', 'Hear it again'); rb.innerHTML = SPK; rb.addEventListener('click', async () => { sound.tap(); for (const [t, w] of lines) { if (el.hidden) return; await speak(t, w); } }); k.appendChild(rb); }
  anim.fromTo(el, { opacity: 0, x: 40, rotate: 1.5 }, { opacity: 1, x: 0, rotate: 0, duration: 0.45, ease: 'power3.out' });
  anim.from(el.querySelectorAll('.opt, .verdict, p:not(.kicker), .ok:not([hidden])'), { opacity: 0, y: 10, duration: 0.3, stagger: 0.06, delay: 0.15 });
  if (c.kind === 'predict' || c.kind === 'ask') speak(c.q, 'pema');
  if (c.say) (async () => { for (const [t, w] of c.say) { if (el.hidden) return; await speak(t, w); } })();
  return new Promise(res => {
    el.querySelectorAll('.opt').forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.i; sound.tap(); idle = 0;
      if (c.kind === 'predict') { b.classList.add('picked'); el.querySelectorAll('.opt').forEach(x => x.disabled = true); anim.to(b, { scale: 1.03, duration: 0.12, yoyo: true, repeat: 1 }); voice.stop(); setTimeout(() => { closeCard(); res(i); }, 380); return; }
      const ok = i === c.correct; b.classList.add(ok ? 'right' : 'wrong'); const w = el.querySelector('.why'); w.hidden = false; w.textContent = c.whys[i]; w.className = 'why ' + (ok ? 'good' : 'meh'); speak(c.whys[i], 'grandpa');
      ok ? (sound.right(), burst(at(b), 12)) : (sound.wrong(), anim.fromTo(b, { x: -6 }, { x: 0, duration: 0.4, ease: 'elastic.out(1, 0.3)' }));
      anim.from(w, { opacity: 0, y: 6, duration: 0.3 });
      if (ok) { el.querySelectorAll('.opt').forEach(x => x.disabled = true); const n = el.querySelector('.ok'); n.hidden = false; anim.from(n, { scale: 0.8, opacity: 0, duration: 0.35, ease: 'back.out(2)' }); } else b.disabled = true;
    }));
    const ok = el.querySelector('.ok'); if (ok) ok.addEventListener('click', () => { sound.tap(); voice.stop(); closeCard(); res(); });
  });
}
function closeCard() { const el = $('#card'); el.hidden = true; el.innerHTML = ''; }

// ---------- the tray (stop 1: things to test) ----------
function renderTray() {
  const box = $('#tray'); box.innerHTML = '';
  for (const it of tray) {
    const r = tested.get(it.type); const b = document.createElement('button'); b.className = 'part' + (r ? (r.pulled ? ' yes' : ' no') : ''); b.dataset.uid = it.uid;
    b.innerHTML = `<i class="plate"><img alt="" src="${icon(it.type)}"></i><span>${K.OBJECTS[it.type].name}</span>${r ? `<em>${r.pulled ? 'pulled' : 'not pulled'}</em>` : ''}`; b.setAttribute('aria-label', K.OBJECTS[it.type].name + (r ? (r.pulled ? ', pulled by the magnet' : ', not pulled') : ''));
    b.disabled = !!r || testing; b.addEventListener('click', () => { sound.unlock(); sound.tap(); testThing(it); });
    box.appendChild(b);
    if (it.fresh) { it.fresh = false; b.classList.add('deal'); b.style.animationDelay = (0.05 * box.children.length) + 's'; b.addEventListener('animationend', () => b.classList.remove('deal'), { once: true }); }
  }
  box.hidden = !box.children.length;
}
let testing = false;
async function testThing(it) {
  if (testing || tested.has(it.type)) return; testing = true; idle = 0; hideHand(); if (!progress.tut) { progress.tut = true; save(); } renderTray(); const my = run;
  const name = K.OBJECTS[it.type].name; const g = await card({ kind: 'predict', q: SAY.testQ(name), options: ['Yes, it will pull it', 'No, it won’t'] }); if (my !== run) return;
  const pulled = await sim.test(it.type); if (my !== run) return; const right = (g === 0) === pulled;
  tested.set(it.type, { pulled, right }); right ? sound.right() : sound.wrong(); testing = false;
  const res = pulled ? SAY.pulled : SAY.notPulled; toast(`${name}: ${res.charAt(0).toLowerCase() + res.slice(1, -1)}. ${right ? SAY.testRight : SAY.testSurprise}`, right);
  (async () => { await speak(res, 'narrator'); await speak(right ? SAY.testRight : SAY.testSurprise, 'narrator'); })();
  renderTray(); renderResults(); anim.from('#results li:last-child', { scale: 0.6, opacity: 0, duration: 0.4, ease: 'back.out(2)' });
}
function renderResults() {
  const box = $('#results'); const yes = [], no = [];
  for (const [t, r] of tested) (r.pulled ? yes : no).push(`<li><img alt="" src="${icon(t)}"><span>${K.OBJECTS[t].name}</span>${r.right ? '' : '<i title="Surprise">!</i>'}</li>`);
  box.innerHTML = `<div><h4>Pulled</h4><ul>${yes.join('') || '<li class="empty">Test something</li>'}</ul></div><div><h4>Not pulled</h4><ul>${no.join('') || '<li class="empty">Test something</li>'}</ul></div>`;
}
let toastT = null;
function toast(t, ok) { const el = $('#toast'); el.textContent = t; el.className = 'toast ' + (ok ? 'ok' : 'no'); el.hidden = false; anim.fromTo(el, { opacity: 0, y: 14, scale: 0.95 }, { opacity: 1, y: 0, scale: 1, duration: 0.35, ease: 'back.out(2)' }); clearTimeout(toastT); toastT = setTimeout(() => anim.to(el, { opacity: 0, duration: 0.3, onComplete: () => el.hidden = true }), 3800); }
function flash() { if (reduceMotion) return; anim.fromTo('#flash', { opacity: 0.35 }, { opacity: 0, duration: 1 }); }
// A little burst of stars at a point (percent of the stage).
function burst(p = { x: 50, y: 45 }, n = 16) { if (reduceMotion) return; const b = document.createElement('div'); b.className = 'burst'; b.style.left = p.x + '%'; b.style.top = p.y + '%'; stage.appendChild(b);
  for (let i = 0; i < n; i++) { const s = document.createElement('i'); b.appendChild(s); const a = Math.random() * 6.28, d = 6 + Math.random() * 10; anim.fromTo(s, { x: 0, y: 0, scale: 0.4, rotate: 0, opacity: 1 }, { x: Math.cos(a) * d + 'cqw', y: Math.sin(a) * d + 'cqw', scale: 0.6 + Math.random(), rotate: 180 + Math.random() * 180, opacity: 0, duration: 0.9 + Math.random() * 0.5, ease: 'power3.out' }); }
  setTimeout(() => b.remove(), 1600); }

// ---------- buttons over the 3D scene: action pills and "tap one of these" rings ----------
const handles = $('#handles'); let HS = [];
function addHandle(cls, html, pos, onClick) { const b = document.createElement('button'); b.className = 'hd ' + cls; b.innerHTML = html; handles.appendChild(b); const h = { b, pos }; HS.push(h); place(h); anim.from(b, { scale: 0, duration: 0.35, ease: 'back.out(2.5)' });
  b.addEventListener('click', e => { e.stopPropagation(); sound.tap(); idle = 0; hideHand(); clearHandles(); onClick(); }); return h; }
function addPick(pts, labels, res) { const P = pts(); P.forEach((p, i) => { const h = addHandle('pick', '', () => pts()[i], () => res(i)); h.b.setAttribute('aria-label', labels[i] || `Choice ${i + 1}`); }); }
function clearHandles(all) { HS = HS.filter(h => { if (!all && h.b.classList.contains('far')) return true; h.b.remove(); return false; }); }
function place(h) { const p = h.pos && h.pos(); const x = p ? Math.max(8, Math.min(92, p.x)) : 50, y = p ? Math.max(14, Math.min(84, p.y)) : 78; h.b.style.left = x + '%'; h.b.style.top = y + '%'; }

// ---------- stroking the needle (stop 5): drag the magnet from the eye to the tip ----------
function strokeMode(n) {
  const c = $('#counter'); c.hidden = false; const fg = c.querySelector('.fg'), num = c.querySelector('b'), C = 2 * Math.PI * 17; fg.style.strokeDasharray = C; const upd = () => { num.textContent = sim.strokes; fg.style.strokeDashoffset = C * (1 - Math.min(1, sim.strokes / n)); }; upd();
  anim.from(c, { scale: 0.6, opacity: 0, duration: 0.4, ease: 'back.out(2)' });
  return new Promise(res => {
    let drag = null, auto = false;
    const ends = () => [sim.at(-0.065, 0.006, 0.07), sim.at(0.065, 0.006, 0.07)];
    const tOf = e => { const r = stage.getBoundingClientRect(), [a, b] = ends(); const px = (e.clientX - r.left) / r.width * 100, py = (e.clientY - r.top) / r.height * 100; const vx = b.x - a.x, vy = b.y - a.y; return ((px - a.x) * vx + (py - a.y) * vy) / (vx * vx + vy * vy); };
    const down = e => { if (auto || e.target.closest('button, .card')) return; drag = { t0: tOf(e), t: tOf(e) }; sim.dragTo(Math.max(-0.2, Math.min(1.2, drag.t)), false); idle = 0; hideHand(); };
    const move = e => { if (!drag) return; drag.t = tOf(e); sim.dragTo(Math.max(-0.2, Math.min(1.2, drag.t)), false); };
    const up = async () => { if (!drag) return; const d = drag; drag = null; sim.dragTo(Math.max(-0.2, Math.min(1.2, d.t)), true);
      if (d.t0 < 0.35 && d.t > 0.8) { sim.strokes++; sim.m = Math.min(1, sim.strokes / 30); sfx('slide'); upd(); anim.fromTo(c, { scale: 1.12 }, { scale: 1, duration: 0.3 }); check(); }
      else if (d.t0 > 0.65 && d.t < 0.3) { toast(SAY.strokeWrong, false); speak(SAY.strokeWrong, 'grandpa'); } };
    const check = () => { if (sim.strokes >= n) { done(); } };
    const done = () => { stage.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); clearHandles(); anim.to(c, { opacity: 0, duration: 0.4, onComplete: () => { c.hidden = true; c.style.opacity = ''; } }); sim.park(); sound.right(); res(); };
    stage.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up);
    // a button that strokes five times for you (same honest strokes, just automatic)
    const autoBtn = () => addHandle('act', 'Stroke ×5', () => sim.at(0, 0.03, 0.17), async () => { auto = true; for (let i = 0; i < 5 && sim.strokes < n; i++) { await sim.stroke(); upd(); } auto = false; if (sim.strokes < n) autoBtn(); check(); });
    autoBtn();
  });
}

// ---------- tutorial hand + idle nudges ----------
const hand = $('#hand'); let handTl = null;
function hideHand() { if (handTl) { handTl.kill(); handTl = null; } hand.hidden = true; $('#tip').hidden = true; }
function at(el) { const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect(); return { x: (r.left + r.width / 2 - s.left) / s.width * 100, y: (r.top + r.height / 2 - s.top) / s.height * 100 }; }
function tip(text, p) { const t = $('#tip'); t.textContent = text; t.hidden = false; t.style.left = Math.min(80, Math.max(20, p.x)) + '%'; t.style.top = Math.max(8, p.y - 13) + '%'; anim.fromTo(t, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.3 }); }
function pointAt(p, from) {
  hideHand(); hand.hidden = false; const set = q => { hand.style.left = q.x + '%'; hand.style.top = q.y + '%'; };
  handTl = anim.timeline({ repeat: -1, repeatDelay: 0.5 });
  if (from) { set(from); handTl.set(hand, { opacity: 0, scale: 1, left: from.x + '%', top: from.y + '%' }).to(hand, { opacity: 1, duration: 0.2 }).to(hand, { left: p.x + '%', top: p.y + '%', duration: 0.9, ease: 'power2.inOut' }); }
  else { set(p); handTl.set(hand, { opacity: 1 }); }
  handTl.to(hand, { scale: 0.82, duration: 0.14, ease: 'power2.in' }).to(hand.querySelector('.ring'), { scale: 1.6, opacity: 0, duration: 0.5, startAt: { scale: 0.4, opacity: 1 } }, '<').to(hand, { scale: 1, duration: 0.2 }).to(hand, { opacity: from ? 0 : 1, duration: 0.25, delay: 0.5 });
}
function walkHint() { const j = at($('#joy')); const to = { x: j.x, y: j.y - 7 }; pointAt(to, j); tip(SAY.walk, { x: j.x + 12, y: j.y - 8 }); speak(SAY.walk, 'grandpa'); }
function nextAction() {
  if (!$('#card').hidden) { const b = $('#card .ok:not([hidden])'); return b ? { el: b, text: SAY.tapCard } : null; }
  if (mode === 'explore') return walkLocked ? null : { walk: true };
  if ($('#counter') && !$('#counter').hidden) { const a = sim.at(-0.065, 0.006, 0.07), b = sim.at(0.065, 0.006, 0.07); return { from: a, to: b, text: SAY.strokeHow }; }
  const act = $('.hd.act'); if (act) return { el: act, text: SAY.tapAct };
  const pk = $('.hd.pick'); if (pk) return { el: pk, text: SAY.tapEnd };
  const parts = [...document.querySelectorAll('.tray .part:not([disabled])')]; if (parts.length && !testing) return { el: parts[0], text: SAY.tapThing };
  return null;
}
function nudge() {
  const n = nextAction(); if (!n) return; nudges++;
  if (n.walk && compassOnly) { const c = at($('#compass')); pointAt(c); tip(SAY.wrongWay, c); speak(SAY.wrongWay, 'grandpa'); return; }
  if (n.walk) { walkHint(); return; }
  if (n.from) { pointAt(n.to, n.from); tip(n.text, n.from); speak(n.text, 'grandpa'); return; }
  const p = at(n.el); pointAt(p); tip(n.text, p); speak(n.text, 'grandpa'); sendGameEvent('nudgeShown', { level: L && L.id, count: nudges });
}
['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, () => { idle = 0; if (!hand.hidden && progress.tut) hideHand(); }, true));

// ---------- stop complete → what we found out → back on the trail ----------
async function complete() {
  clearHandles(true); setGoal(''); hideHand(); focus(null); progress.done[L.id] = 1; save(); sendGameEvent('levelCompleted', { level: L.id }); sound.win(); flash(); burst({ x: 50, y: 40 }, 30); setTimeout(() => burst({ x: 30, y: 50 }, 14), 250); setTimeout(() => burst({ x: 70, y: 50 }, 14), 450);
  await sleep(1400); const done = L; await understand(L, () => { const n = nextStop() || LEVELS[5]; cut(() => depart(done, n), { x: 50, y: 50 }); }, L.id === 5 ? 'Into the fog ›' : 'Back on the trail ›');
}
// After a stop, put Pema and Grandpa next to it, facing on.
function placeAfter(lv) { const [x, z] = SPOTS[lv.spot]; pema.place(x + 1.2, z + 1.5); grandpa.place(x - 0.4, z + 2.4); world.camera.position.set(x + 1.2, ground(x, z) + 7, z + 13); world.cam.look.set(x, ground(x, z) + 1.5, z - 4); }
function understand(lv, onNext, nextLabel) {
  const U = lv.understand, box = $('#understand'); box.hidden = false; const my = run;
  box.innerHTML = `<div class="un-card"><div class="un-left"><div class="un-head"><span class="badge">${lv.id === 6 ? '★' : lv.id}</span><div><p class="kicker">You discovered · ${lv.grade}</p><h2>${U.science}</h2></div></div><ol>${U.lines.map(l => `<li>${l}</li>`).join('')}</ol></div><div class="un-right"><div class="un-quiz" hidden></div><div class="un-foot"><button class="chip un-skip">Skip ›</button><button class="btn primary un-next" hidden>${nextLabel}</button></div></div></div>`;
  anim.fromTo(box, { opacity: 0 }, { opacity: 1, duration: 0.4 }); anim.fromTo(box.querySelector('.un-card'), { y: 40, scale: 0.96 }, { y: 0, scale: 1, duration: 0.6, ease: 'power3.out' });
  anim.from(box.querySelector('.badge'), { scale: 0, rotate: -90, duration: 0.6, ease: 'back.out(2)', delay: 0.2 });
  return new Promise(async done => {
    let skip = false; box.querySelector('.un-skip').addEventListener('click', () => { skip = true; voice.stop(); box.querySelectorAll('li').forEach(l => l.classList.add('on')); });
    const lis = box.querySelectorAll('li');
    for (let i = 0; i < lis.length && !skip; i++) { if (my !== run || box.hidden) return; lis[i].classList.add('on'); anim.from(lis[i], { x: -14, duration: 0.4 }); await speak(U.lines[i], 'grandpa'); await sleep(350); }
    if (my !== run) return; box.querySelectorAll('li').forEach(l => l.classList.add('on')); box.querySelector('.un-skip').remove();
    const Q = U.quiz, qb = box.querySelector('.un-quiz'); qb.hidden = false; const uc = box.querySelector('.un-card'); const st = uc.getBoundingClientRect(); uc.classList.add('two'); anim.from(uc, { width: st.width, duration: 0.5, ease: 'power2.inOut', clearProps: 'width' });
    qb.innerHTML = `<p class="kicker">In real life</p><h3>${Q.q}</h3><div class="opts">${Q.options.map((o, i) => `<button class="opt" data-i="${i}"><span class="k">${'ABC'[i]}</span>${o}</button>`).join('')}</div><p class="why" hidden></p>`;
    anim.fromTo(qb, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.4 }); anim.from(qb.querySelectorAll('.opt'), { opacity: 0, y: 10, stagger: 0.07, delay: 0.2 }); speak(Q.q, 'pema');
    let tries = 0;
    qb.querySelectorAll('.opt').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.i, ok = i === Q.correct; tries++; b.classList.add(ok ? 'right' : 'wrong'); const w = qb.querySelector('.why'); w.hidden = false; w.textContent = Q.why[i]; w.className = 'why ' + (ok ? 'good' : 'meh'); speak(Q.why[i], 'grandpa'); ok ? sound.right() : sound.wrong();
      if (!ok) anim.fromTo(b, { x: -6 }, { x: 0, duration: 0.4, ease: 'elastic.out(1, 0.3)' });
      if (ok) { sendGameEvent('quizAnswered', { level: lv.id, firstTry: tries === 1 }); qb.querySelectorAll('.opt').forEach(x => x.disabled = true); const n = box.querySelector('.un-next'); n.hidden = false; anim.fromTo(n, { scale: 0.8, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.45, ease: 'back.out(2)' }); } else b.disabled = true; }));
    box.querySelector('.un-next').addEventListener('click', () => { sound.tap(); voice.stop(); box.hidden = true; done(); onNext && onNext(); });
  });
}

// ---------- the last stretch: walk north with the compass ----------
// In the fog the trail, beacon and edge pin go dark: the compass is the only guide (the point of the whole game).
let needleA = 0, needleW = 0, pocket = false, compassOnly = false;
function drawCompass(dt) {
  const el = $('#compass'); if (el.hidden) return; const cv = el.querySelector('canvas'), g = cv.getContext('2d');
  // The camera always looks north, so north is straight up on screen. With the magnet in Pema's pocket, the needle points at her.
  const camYaw = Math.atan2(world.camF[0], -world.camF[1]); const want = pocket ? 2.4 + Math.sin(performance.now() / 300) * 0.15 : -camYaw; const k = 18, c = 3.2; needleW += (-k * Math.sin(needleA - want) - c * needleW) * dt; needleA += needleW * dt;
  g.clearRect(0, 0, 200, 200); g.save(); g.translate(100, 100);
  const rg = g.createRadialGradient(0, -20, 10, 0, 0, 92); rg.addColorStop(0, '#a46a3c'); rg.addColorStop(1, '#5e3a1e'); g.fillStyle = rg; g.beginPath(); g.arc(0, 0, 92, 0, 7); g.fill();
  const wg = g.createRadialGradient(-20, -30, 5, 0, 0, 78); wg.addColorStop(0, '#cfe8ef'); wg.addColorStop(1, '#6fa7ba'); g.fillStyle = wg; g.beginPath(); g.arc(0, 0, 76, 0, 7); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; const ph = (performance.now() / 1400) % 1; g.beginPath(); g.arc(0, 0, 20 + ph * 50, 0, 7); g.globalAlpha = 1 - ph; g.stroke(); g.globalAlpha = 1;
  g.rotate(needleA); g.fillStyle = '#c9935a'; g.beginPath(); g.arc(0, 0, 13, 0, 7); g.fill();
  g.lineCap = 'round'; g.lineWidth = 6; g.strokeStyle = '#d2382b'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -62); g.stroke(); g.strokeStyle = '#d7dce2'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 58); g.stroke();
  g.restore();
}
async function finaleWalk() {
  const my = run; walkLocked = true; pocket = true; needleA = 2.0; $('#compass').hidden = false; anim.from('#compass', { scale: 0.4, opacity: 0, duration: 0.6, ease: 'back.out(2)' });
  setExGoal(''); await sleep(1600); if (my !== run) return;
  for (const [w, t] of SAY.pocket) { await sayLine(w, t); if (my !== run) return; }
  const fix = await card({ kind: 'ask', q: 'What should Pema do?', options: ['Walk where the needle points', 'Give the magnets to Grandpa to carry, away from the compass', 'Shake the compass hard'], correct: 1,
    whys: ['That would lead us towards the magnet in my pocket, not north!', 'Yes! Far from the magnet, the needle can turn to north again.', 'Shaking does not help. The magnet keeps pulling the needle.'] }); if (my !== run) return;
  pocket = false; sfx('water'); for (const [w, t] of SAY.pocketFix) { await sayLine(w, t); if (my !== run) return; }
  walkLocked = false; setExGoal(LEVELS[5].walkGoal); speak(LEVELS[5].walkGoal, 'grandpa');
  let warned = 0, near = false; const z0 = pema.pos.z;
  await new Promise(res => { const tick = () => { if (my !== run) return; const [cx, cz] = SPOTS.camp; const d = Math.hypot(pema.pos.x - cx, pema.pos.z - cz);
    if (pema.pos.z > z0 + 8 && performance.now() - warned > 9000) { warned = performance.now(); toast(SAY.wrongWay, false); speak(SAY.wrongWay, 'grandpa'); }
    if (!near && pema.pos.z < -54) { near = true; sfx('bell'); sayLine('pema', SAY.nearCamp); world.setFog(0.55); world.showBeacon(SPOTS.camp); }
    if (d < 9) { res(); return; } requestAnimationFrame(tick); }; tick(); });
  if (my !== run) return; finale();
}
async function finale() {
  const my = run; walkLocked = true; pema.stop(); grandpa.stop(); world.showBeacon(null); $('#ex-goal').hidden = true; $('#edge').hidden = true; progress.done[6] = 1; save(); renderStops();
  world.setFog(0.0); anim.to(world.skyU.uWarm, { value: 1, duration: 5 }); anim.to(world.sun.color, { r: 1, g: 0.72, b: 0.48, duration: 5 }); anim.to(world.hemi.color, { r: 1, g: 0.86, b: 0.74, duration: 5 }); anim.to(world.campGlow[0].material, { opacity: 0.85, duration: 3, delay: 1.5 }); anim.to(world.skyU.uTop.value, { r: 0.42, g: 0.47, b: 0.74, duration: 5 }); anim.to(world.skyU.uHor.value, { r: 1, g: 0.78, b: 0.56, duration: 5 }); anim.to(world.fogCol, { r: 0.98, g: 0.84, b: 0.72, duration: 5 });
  const [cx, cz] = SPOTS.camp; world.shot([cx - 7, ground(cx, cz) + 3.2, cz + 13], [cx + 2, ground(cx, cz) + 4, cz - 40], 6);
  sound.win(); await sleep(2500); if (my !== run) return;
  const f = $('#finale'); f.hidden = false; anim.fromTo(f, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.8 }); sendGameEvent('explorationActivityCompleted', {});
  for (const [w, t] of SAY.finale) { await speak(t, w); if (my !== run) return; await sleep(300); }
}
$('#finale-next').addEventListener('click', () => { sound.tap(); voice.stop(); $('#finale').hidden = true; understand(LEVELS[5], () => { show('s-title'); titleFly(); }, 'Finish ›'); });
$('#finale-again').addEventListener('click', () => { sound.tap(); voice.stop(); $('#finale').hidden = true; progress.done = {}; save(); resetWorld(); cut(() => { pema.place(...SPOTS.start); grandpa.place(SPOTS.start[0] - 1.4, SPOTS.start[1] + 0.6); explore(1); }, { x: 50, y: 50 }); });
function resetWorld() { world.skyU.uTop.value.set('#5d8fd0'); world.skyU.uHor.value.set('#dce6ec'); world.fogCol.set('#c9d5dc'); world.skyU.uWarm.value = 0; world.sun.color.set('#fff1d6'); world.hemi.color.set('#dfeeff'); world.campGlow[0].material.opacity = 0; walkLocked = false; pocket = false; compassOnly = false; }

// ---------- title: a slow flight over the valley ----------
let flyTl = null;
function titleFly() {
  resetWorld(); world.setFog(0.04, true); world.closeUp = false; Object.values(SIMS).forEach(s => s.show(false)); world.showBeacon(null);
  const [x, z] = SPOTS.start; pema.place(x, z); grandpa.place(x - 1.4, z + 0.6); [pema, grandpa].forEach(a => { a.mesh.visible = a.shadow.visible = true; });
  world.cam.mode = 'shot'; world.cam.shot = null; const st = { a: 0 };
  if (flyTl) flyTl.kill(); flyTl = anim.to(st, { a: 1, duration: 40, repeat: -1, yoyo: true, ease: 'sine.inOut', onUpdate: () => { if (mode !== 'title') return; const a = st.a; world.camera.position.set(-30 + a * 50, 16 - a * 4, 60 - a * 40); world.cam.look.set(-5 + a * 10, 4, -60 - a * 20); } });
}

// ---------- buttons ----------
function go() { sound.unlock(); sound.tap(); sendGameEvent('explorationActivityStarted', {}); const n = nextStop(); cut(() => { if (!progress.story) hook(); else { const lv = n || LEVELS[0]; const prev = LEVELS.find(l => l.id === lv.id - 1); if (prev) placeAfter(prev); else { pema.place(...SPOTS.start); grandpa.place(SPOTS.start[0] - 1.4, SPOTS.start[1] + 0.6); } explore(lv.id); } }, { x: 50, y: 72 }); }
$('#btn-play').addEventListener('click', go);
$('#btn-story').addEventListener('click', () => { sound.unlock(); sound.tap(); hook(); });
$('#btn-back').addEventListener('click', back); $('#ex-home').addEventListener('click', () => { sound.tap(); cancelAll(); show('s-title'); titleFly(); });
$('#btn-reset').addEventListener('click', () => { sound.tap(); startStation(L.id); });
document.querySelectorAll('.btn-voice').forEach(b => b.addEventListener('click', () => { voice.on = !voice.on; progress.voice = voice.on; save(); if (!voice.on) voice.stop(); syncToggles(); sound.tap(); }));
document.querySelectorAll('.btn-sfx').forEach(b => b.addEventListener('click', () => { sound.on = !sound.on; progress.sfx = sound.on; save(); syncToggles(); sound.tap(); }));
function syncToggles() { document.querySelectorAll('.btn-voice').forEach(b => { b.setAttribute('aria-pressed', voice.on); b.title = voice.on ? 'Voice on' : 'Voice off'; }); document.querySelectorAll('.btn-sfx').forEach(b => { b.setAttribute('aria-pressed', sound.on); b.title = sound.on ? 'Sounds on' : 'Sounds off'; }); }
syncToggles();
// Back: from a stop to the trail; from the trail to the title.
function back() { sound.tap(); cancelAll(); $('#understand').hidden = true; if (mode === 'play' || mode === 'story') { const lv = LEVELS.find(l => l.id === current) || LEVELS[0]; placeAfterBack(lv); explore(lv.id); } else if (mode === 'explore') { show('s-title'); titleFly(); } }
function placeAfterBack(lv) { if (lv.id === 6) return; const [x, z] = SPOTS[lv.spot]; pema.place(x + 1, z + 5); grandpa.place(x, z + 6); world.camera.position.set(x + 1, ground(x, z) + 7, z + 17); world.cam.look.set(x, ground(x, z) + 1.5, z); }
addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('#teacher').hidden) $('#teacher').hidden = true; else back(); } if ((e.key === 't' || e.key === 'T') && !e.target.closest('input')) teacher(); });
const fsOK = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
document.querySelectorAll('.btn-fs').forEach(b => { if (!fsOK) b.hidden = true; b.addEventListener('click', () => { sound.tap(); const d = document, el = d.documentElement; if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d); else (el.requestFullscreen || el.webkitRequestFullscreen).call(el).catch?.(() => {}); }); });
// ---------- teacher shortcuts (press T, or hold the title for 2 s) ----------
function teacher() { const t = $('#teacher'); t.hidden = false; anim.fromTo(t.querySelector('.t-card'), { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3 }); }
$('#teacher .t-close').addEventListener('click', () => { $('#teacher').hidden = true; });
$('#teacher').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (!b) return; const g = b.dataset.go; $('#teacher').hidden = true; sound.unlock(); cancelAll(); $('#understand').hidden = true; $('#finale').hidden = true; resetWorld();
  if (g === 'story') hook(); else if (g === 'reset') { progress.done = {}; progress.story = false; progress.tut = false; progress.walkTut = false; save(); show('s-title'); titleFly(); }
  else { const id = +g; for (const l of LEVELS) if (l.id < id) progress.done[l.id] = 1; else delete progress.done[l.id]; progress.story = true; save(); if (id === 6) { placeAfter(LEVELS[4]); explore(6); } else startStation(id); } });
{ let holdT = null; const h1 = $('.title-box h1'); h1.addEventListener('pointerdown', () => { holdT = setTimeout(teacher, 2000); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => h1.addEventListener(ev, () => clearTimeout(holdT))); }

// ---------- loop (pauses when the tab is hidden; drops quality on slow devices) ----------
let last = 0, paused = false, winT = 0, winN = 0, settle = 3;
document.addEventListener('visibilitychange', () => { paused = document.hidden; if (paused) voice.stop(); });
function frame(ts) {
  requestAnimationFrame(frame); const dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts; if (paused) return;
  walkUpdate(dt); if (sim && mode === 'play') sim.update(dt); world.frame(dt); HS.forEach(place); focusFrame(); checkWaits(); drawCompass(dt);
  const quiet = $('#understand').hidden && $('#say').hidden && !busy && hand.hidden && (mode === 'play' || mode === 'explore');
  document.querySelectorAll('.hd.act, .hd.pick').forEach(b => b.classList.toggle('wake', quiet && idle > 4));
  if (quiet) { idle += dt; if (idle > (nudges ? 11 : 8)) { idle = 0; nudge(); } }
  // frame-rate watch: average over 2 s windows; below ~40 fps → one step lighter
  const raw = (ts - (frame.prev || ts)) / 1000; frame.prev = ts; if (raw > 0 && raw < 0.5 && !qLock) { if (settle > 0) settle -= raw; else { winT += raw; winN++; if (winT > 2) { const fps = winN / winT; winT = 0; winN = 0; if (fps < 40 && tier < 3) { tier++; world.setQuality(tier); size(); settle = 2.5; } } } }
}

// ---------- boot: load the sprite sheets, then show the title ----------
const loadImg = u => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = u; });
const pre = [...new Set([IMG.grandpa_anim, IMG.pema_anim, IMG.hand, IMG.yaks, PROPS_IMG, PANO_IMG, ...Object.values(WALK).map(w => w.url), ...Object.values(ICON)].filter(Boolean))];
let loaded = 0; const bar = $('#splash i');
Promise.all(pre.map(u => loadImg(u).then(i => { loaded++; if (bar) bar.style.width = (loaded / pre.length * 100) + '%'; return [u, i]; }))).then(list => {
  const imgs = new Map(list);
  const sheet = (url, s) => { const im = imgs.get(url); if (!im) return null; const t = new T.Texture(im); t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; t.anisotropy = 4; return { tex: t, ...s }; };
  const sheets = who => { const o = { talk: sheet(IMG[who + '_anim'], SHEETS[who]) }; if (WALK[who]) o.walk = sheet(WALK[who].url, WALK[who]); if (WALK[who + '_back']) o.back = sheet(WALK[who + '_back'].url, WALK[who + '_back']); if (WALK[who + '_idle']) o.idle = sheet(WALK[who + '_idle'].url, WALK[who + '_idle']); return o; };
  pema = world.addActor(sheets('pema'), 1.45); grandpa = world.addActor(sheets('grandpa'), 1.8); grandpa.speed = 4.4; world.actors = [pema, grandpa];
  const tex = (u, aniso = 4) => { const im = imgs.get(u); if (!im) return null; const t = new T.Texture(im); t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; t.anisotropy = aniso; return t; };
  const pt = tex(PROPS_IMG); if (pt) world.dressMeadow(pt, PROP_CELLS, PROP); const pn = tex(PANO_IMG, 8); if (pn) world.addPanorama(pn, PANO_AR);
  if (IMG.yaks && imgs.get(IMG.yaks)) { const t = new T.Texture(imgs.get(IMG.yaks)); t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; t.anisotropy = 4; const c = YAKS;
    world.addYaks(t, [{ frame: 0, ...c }, { frame: 2, ...c }], [[-24, 18], [-20, 6], [24, -6], [-26, -24], [10, -60], [-12, -66], [16, -88], [-22, -84], [30, 30]]); }
  size(); hand.querySelector('.f').style.backgroundImage = `url(${IMG.hand})`;
  const sp = $('#splash'); anim.to(sp, { opacity: 0, duration: 0.4, onComplete: () => sp.remove() }); show('s-title'); titleFly();
  anim.from('.title-box > *', { y: 24, opacity: 0, stagger: 0.12, duration: 0.6, ease: 'power3.out' });
  requestAnimationFrame(frame);
});
addEventListener('error', e => console.warn('LC error', e.message));
window.__lc = { get tier() { return tier; }, startStation, explore, hook, beat, back, world, SIMS, get pema() { return pema; }, get grandpa() { return grandpa; }, progress, voice, LEVELS, get mode() { return mode; } };
