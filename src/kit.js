// Small props for the stations, all built in code: bar magnets, the test objects, iron sand, paper,
// tripod and thread, rods, needle, cork and a bowl of water. Sizes are in metres (a magnet is 30 cm,
// a little bigger than life so it reads well on a phone).
import * as T from '../vendor/three.min.js';

// A tiny painted "studio" the experiment props reflect (sky, warm horizon, two soft lights, dark ground).
// Only the props use it, so metal reads as metal (bright highlights, dark edges) without changing the plateau.
// The renderer pre-filters it once (PMREM); it costs nothing per frame.
const STUDIO = (() => {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#dbe8ff'); g.addColorStop(0.42, '#fff4dc'); g.addColorStop(0.5, '#c79a62'); g.addColorStop(0.56, '#3a2c22'); g.addColorStop(1, '#14100d');
  x.fillStyle = g; x.fillRect(0, 0, 256, 128);
  const soft = (cx, cy, rx, ry, a) => { const r = x.createRadialGradient(cx, cy, 0, cx, cy, rx); r.addColorStop(0, `rgba(255,255,255,${a})`); r.addColorStop(1, 'rgba(255,255,255,0)'); x.save(); x.translate(cx, cy); x.scale(1, ry / rx); x.translate(-cx, -cy); x.fillStyle = r; x.fillRect(cx - rx, cy - rx, rx * 2, rx * 2); x.restore(); };
  soft(70, 26, 34, 14, 1); soft(190, 34, 26, 10, 0.85); soft(128, 8, 60, 8, 0.6);
  const t = new T.CanvasTexture(c); t.mapping = 303 /* EquirectangularReflectionMapping */; t.colorSpace = T.SRGBColorSpace; return t;
})();
const std = (c, m = 0, r = 0.6, extra = {}) => new T.MeshStandardMaterial({ color: c, metalness: m, roughness: r, envMap: STUDIO, envMapIntensity: m > 0.5 ? 1.25 : 0.5, ...extra });
const lam = c => new T.MeshLambertMaterial({ color: c });
export const MAT = {
  // metals: high metalness + the studio = real shine; each has its own clear colour (dark iron, bright steel, gold brass, pale aluminium)
  iron: std('#6f7682', 0.85, 0.32), steel: std('#eef2f7', 0.95, 0.16), brass: std('#f2b743', 0.95, 0.22), alu: std('#dfe5ec', 0.9, 0.34),
  wood: std('#c8743a', 0, 0.55), wool: std('#fff3d9', 0, 0.9),
  magnet: std('#59606c', 0.8, 0.3), red: std('#d2382b', 0.1, 0.55), blue: std('#2f62b8', 0.1, 0.55), white: std('#f4f1ea', 0, 0.8), black: std('#1f1d1c', 0.2, 0.6), cork: std('#c9935a', 0, 0.95),
  blanket: lam('#8a2a26'), paper: std('#f4eedf', 0, 0.95), sand: std('#5a554e', 0.1, 0.95), slab: std('#a59f94', 0, 0.9), glass: std('#cfe8f2', 0.1, 0.1, { transparent: true, opacity: 0.5 }),
};
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); return o; };

// A bar magnet along x. Unmarked (plain grey) unless marks = { n: 'thread' | 'paint' } says how its north end is shown.
// `nEnd` = +1 if the north pole is at +x, −1 if at −x.
export function barMagnet({ len = 0.3, nEnd = 1, mark = null } = {}) {
  const g = new T.Group(); g.userData = { len, nEnd };
  const body = mesh(new T.BoxGeometry(len, 0.045, 0.06), MAT.magnet, 0, 0.0225, 0); g.add(body); body.geometry.translate(0, 0, 0);
  // a slightly worn band in the middle, so the bar looks old and real
  g.add(mesh(new T.BoxGeometry(len * 0.012, 0.046, 0.061), std('#5f636b', 0.25, 0.5), 0, 0.0225, 0));
  // worn, lighter top edges so the bar reads as solid steel, not a flat box
  for (const z of [-0.0295, 0.0295]) g.add(mesh(new T.BoxGeometry(len * 0.995, 0.004, 0.003), std('#c3c8cf', 0.4, 0.3), 0, 0.0445, z));
  g.add(mesh(new T.BoxGeometry(len * 0.995, 0.001, 0.05), std('#9aa0a8', 0.3, 0.32), 0, 0.0452, 0));
  g.userData.setMark = (kind) => {
    if (g.userData.markObj) g.remove(g.userData.markObj); if (!kind) return; const x = nEnd * len * 0.38; let m;
    if (kind === 'paint') m = mesh(new T.BoxGeometry(len * 0.24, 0.0465, 0.0605), MAT.red, x, 0.0225, 0);
    else { m = new T.Group(); m.add(mesh(new T.TorusGeometry(0.035, 0.007, 6, 16), MAT.red, x, 0.0225, 0)); m.children[0].rotation.y = Math.PI / 2; const tail = mesh(new T.BoxGeometry(0.004, 0.003, 0.06), MAT.red, x + 0.008 * nEnd, 0.03, 0.05); tail.rotation.y = 0.5; m.add(tail); }
    g.add(m); g.userData.markObj = m; };
  if (mark) g.userData.setMark(mark);
  return g;
}

// The things Pema tests in station 1. `magnetic` is the real answer (iron and steel are; brass, aluminium,
// wood and wool are not).
export const OBJECTS = {
  nail: { name: 'Iron nail', magnetic: true }, peg: { name: 'Tent peg', magnetic: true }, pin: { name: 'Safety pin', magnetic: true }, needle: { name: 'Sewing needle', magnetic: true },
  bell: { name: 'Brass yak bell', magnetic: false }, mug: { name: 'Aluminium mug', magnetic: false }, spoon: { name: 'Wooden spoon', magnetic: false }, wool: { name: 'Ball of yak wool', magnetic: false },
};
export function object3d(type) {
  const g = new T.Group(); let r = 0.05;
  if (type === 'nail') { g.add(mesh(new T.CylinderGeometry(0.004, 0.004, 0.11, 6), MAT.iron, 0, 0.006, 0).rotateZ(Math.PI / 2)); g.add(mesh(new T.CylinderGeometry(0.011, 0.011, 0.004, 10), MAT.iron, -0.055, 0.006, 0).rotateZ(Math.PI / 2)); g.add(mesh(new T.ConeGeometry(0.004, 0.012, 6), MAT.iron, 0.061, 0.006, 0).rotateZ(-Math.PI / 2)); r = 0.06; }
  if (type === 'peg') { const c = new T.CatmullRomCurve3([new T.Vector3(-0.07, 0.008, 0), new T.Vector3(0.06, 0.008, 0), new T.Vector3(0.075, 0.008, 0.02), new T.Vector3(0.07, 0.008, 0.035)]); g.add(mesh(new T.TubeGeometry(c, 16, 0.006, 6), MAT.iron)); r = 0.075; }
  if (type === 'pin') { const c = new T.CatmullRomCurve3([new T.Vector3(-0.04, 0.004, -0.008), new T.Vector3(0.035, 0.004, -0.008), new T.Vector3(0.045, 0.004, 0), new T.Vector3(0.035, 0.004, 0.008), new T.Vector3(-0.035, 0.004, 0.008), new T.Vector3(-0.045, 0.004, 0)]); g.add(mesh(new T.TubeGeometry(c, 30, 0.0018, 5), MAT.steel)); g.add(mesh(new T.BoxGeometry(0.016, 0.006, 0.02), MAT.steel, -0.042, 0.004, 0)); r = 0.05; }
  if (type === 'needle') { g.add(mesh(new T.CylinderGeometry(0.0016, 0.0022, 0.09, 6), MAT.steel, 0, 0.003, 0).rotateZ(Math.PI / 2)); r = 0.05; }
  if (type === 'bell') { const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(new T.Vector2(0.012 + Math.pow(t, 1.6) * 0.03, t * 0.06)); } const b = mesh(new T.LatheGeometry(pts, 18), MAT.brass, 0, 0.06, 0); b.rotation.x = Math.PI; g.add(b); g.add(mesh(new T.TorusGeometry(0.01, 0.003, 6, 12), MAT.brass, 0, 0.066, 0)); r = 0.05; }
  if (type === 'mug') { g.add(mesh(new T.CylinderGeometry(0.035, 0.032, 0.075, 18, 1, true), std('#d9dde2', 0.6, 0.35, { side: T.DoubleSide }), 0, 0.0375, 0)); g.add(mesh(new T.CircleGeometry(0.032, 18), MAT.alu, 0, 0.002, 0).rotateX(-Math.PI / 2)); const h = mesh(new T.TorusGeometry(0.02, 0.005, 6, 12, Math.PI), MAT.alu, 0.035, 0.04, 0); h.rotation.z = -Math.PI / 2; g.add(h); r = 0.06; }
  if (type === 'spoon') { const s = mesh(new T.SphereGeometry(0.025, 12, 8), MAT.wood, 0.05, 0.008, 0); s.scale.set(1.2, 0.35, 0.85); g.add(s); g.add(mesh(new T.CylinderGeometry(0.006, 0.007, 0.12, 6), MAT.wood, -0.03, 0.007, 0).rotateZ(Math.PI / 2)); r = 0.08; }
  if (type === 'wool') { const b = mesh(new T.IcosahedronGeometry(0.035, 1), MAT.wool, 0, 0.035, 0); g.add(b); for (let i = 0; i < 5; i++) { const t = mesh(new T.TorusGeometry(0.033, 0.003, 4, 20), std('#c9b78f', 0, 1), 0, 0.035, 0); t.rotation.set(i * 0.7, i * 1.3, 0); g.add(t); } r = 0.045; }
  g.userData = { type, r, ...OBJECTS[type] };
  return g;
}

// Iron filings / black iron sand: many tiny grains as one instanced mesh.
export function grains(n, size = 0.006) { const g = new T.BoxGeometry(size * 2.2, size * 0.5, size * 0.55); const m = new T.InstancedMesh(g, std('#33312e', 0.5, 0.5), n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.count = 0; m.frustumCulled = false; return m; }

export function blanket(w = 0.9, d = 0.6) { // a striped yak-wool blanket (drawn into a small texture)
  // A plain deep-indigo felt with one woven border: calm and dark, so silver, gold, wood and wool all stand out on it.
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#1e2740'; x.fillRect(0, 0, 512, 256);
  const v = x.createRadialGradient(256, 128, 40, 256, 128, 300); v.addColorStop(0, 'rgba(70,90,140,.35)'); v.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = v; x.fillRect(0, 0, 512, 256);
  x.fillStyle = '#a3342b'; x.fillRect(0, 0, 512, 14); x.fillRect(0, 242, 512, 14); x.fillStyle = '#d9a441'; x.fillRect(0, 14, 512, 3); x.fillRect(0, 239, 512, 3);
  x.globalAlpha = 0.07; for (let yy = 0; yy < 256; yy += 3) { x.fillStyle = yy % 6 ? '#000' : '#fff'; x.fillRect(0, yy, 512, 1); } for (let xx = 0; xx < 512; xx += 4) { x.fillStyle = '#000'; x.fillRect(xx, 0, 1, 256); }
  x.globalAlpha = 1; x.fillStyle = '#e6d2a8'; for (const yy of [6, 244]) for (let xx = 0; xx < 512; xx += 16) { x.beginPath(); x.moveTo(xx, yy); x.lineTo(xx + 8, yy + 6 * (yy < 128 ? 1 : -1)); x.lineTo(xx + 16, yy); x.fill(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const m = mesh(new T.PlaneGeometry(w, d, 8, 6), new T.MeshLambertMaterial({ map: t })); m.rotation.x = -Math.PI / 2;
  const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, (Math.sin(p.getX(i) * 20) * Math.cos(p.getY(i) * 17)) * 0.004); m.geometry.computeVertexNormals(); return m;
}
export function sheet(w = 0.62, d = 0.42, mat = MAT.paper) { const m = mesh(new T.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; return m; }
export function slab(w = 0.9, d = 0.55) { const g = new T.BoxGeometry(w, 0.08, d, 4, 1, 3); const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, p.getY(i) - Math.random() * 0.03); g.computeVertexNormals();
  // a flat mani stone: weathered grey with rows of carved, painted marks along the far edge
  const c = document.createElement('canvas'); c.width = 512; c.height = 320; const x = c.getContext('2d'); x.fillStyle = '#a59f94'; x.fillRect(0, 0, 512, 320);
  for (let i = 0; i < 5000; i++) { const k = Math.random(); x.fillStyle = `rgba(${k < 0.5 ? 70 : 220},${k < 0.5 ? 66 : 214},${k < 0.5 ? 60 : 200},${0.08 + Math.random() * 0.1})`; x.fillRect(Math.random() * 512, Math.random() * 320, 2 + Math.random() * 6, 2 + Math.random() * 4); }
  x.strokeStyle = 'rgba(60,56,50,.55)'; x.lineWidth = 4; x.lineCap = 'round'; for (let i = 0; i < 14; i++) { const cx = 36 + i * 34, cy = 34; x.beginPath(); x.moveTo(cx - 10, cy - 12); x.lineTo(cx + 10, cy - 12); x.moveTo(cx, cy - 12); x.quadraticCurveTo(cx - 8, cy + 4, cx + 4, cy + 14); x.stroke(); }
  x.strokeStyle = 'rgba(70,64,56,.35)'; x.lineWidth = 3; x.strokeRect(14, 12, 484, 296);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const mats = [0, 1, 2, 3, 4, 5].map(i => i === 2 ? new T.MeshLambertMaterial({ map: t }) : new T.MeshLambertMaterial({ color: '#968f84' }));
  const m = mesh(g, mats, 0, -0.04, 0); return m; }

// Tripod of sticks with a thread hanging from the top (station 3).
export function tripod(h = 0.62) {
  const g = new T.Group(); const top = new T.Vector3(0, h, 0);
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + 0.4, foot = new T.Vector3(Math.cos(a) * 0.32, 0, Math.sin(a) * 0.32); const len = foot.distanceTo(top); const s = mesh(new T.CylinderGeometry(0.008, 0.011, len + 0.05, 5), MAT.wood); s.position.copy(foot).add(top).multiplyScalar(0.5); s.lookAt(top); s.rotateX(Math.PI / 2); g.add(s); }
  g.add(mesh(new T.TorusGeometry(0.014, 0.005, 5, 10), std('#8a6a4a'), 0, h, 0));
  g.userData.top = top; return g;
}
export function thread(len) { const g = new T.BufferGeometry().setFromPoints([new T.Vector3(0, 0, 0), new T.Vector3(0, -len, 0)]); return new T.Line(g, new T.LineBasicMaterial({ color: '#efe6d0' })); }
// A plain iron rod that looks just like a magnet (station 4 puzzle).
export function rod(len = 0.26) { const g = new T.Group(); g.add(mesh(new T.BoxGeometry(len, 0.04, 0.05), std('#5f6166', 0.5, 0.45), 0, 0.02, 0)); g.userData = { len }; return g; }
export function needle(len = 0.12) { const g = new T.Group(); const n = mesh(new T.CylinderGeometry(0.0018, 0.0028, len, 6), MAT.steel); n.rotation.z = Math.PI / 2; g.add(n); const eye = mesh(new T.TorusGeometry(0.0035, 0.0012, 4, 10), MAT.steel, -len / 2 + 0.004, 0, 0); eye.rotation.y = Math.PI / 2; g.add(eye);
  const tip = mesh(new T.CylinderGeometry(0.0021, 0.0021, len * 0.28, 6), MAT.red, len / 2 - len * 0.14, 0, 0); tip.rotation.z = Math.PI / 2; tip.visible = false; g.add(tip); g.userData = { len, tip }; return g; }
export function cork() { const m = mesh(new T.CylinderGeometry(0.03, 0.033, 0.03, 16), MAT.cork); return m; }
export function bowl() { // a wooden bowl of water
  const g = new T.Group(); const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new T.Vector2(Math.sin(t * Math.PI / 2) * 0.17 + 0.001, (1 - Math.cos(t * Math.PI / 2)) * 0.09)); }
  const b = mesh(new T.LatheGeometry(pts, 28), std('#8a5a32', 0, 0.75, { side: T.DoubleSide })); g.add(b);
  const water = mesh(new T.CircleGeometry(0.155, 32), new T.MeshStandardMaterial({ color: '#7fb6c8', metalness: 0.1, roughness: 0.15, transparent: true, opacity: 0.85 }), 0, 0.068, 0); water.rotation.x = -Math.PI / 2; g.add(water);
  g.userData.water = water; return g;
}
// A ring ripple on water (scales out and fades).
export function ripple() { const m = mesh(new T.RingGeometry(0.02, 0.026, 32), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); m.rotation.x = -Math.PI / 2; return m; }
// Dashed line along the ground (north–south line that shoots toward the peak).
export function dashLine(len, color = '#ffd27a') { const g = new T.BufferGeometry().setFromPoints([new T.Vector3(0, 0, 0), new T.Vector3(0, 0, -len)]); const l = new T.Line(g, new T.LineDashedMaterial({ color, dashSize: 0.08, gapSize: 0.06, transparent: true, opacity: 0, fog: false })); l.computeLineDistances(); return l; }

// A small patch of trampled meadow under each station: earth, pebbles and short grass, so close-ups have detail.
export function pad(r = 1.1) {
  const g = new T.Group(); const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  const gr = x.createRadialGradient(128, 128, 20, 128, 128, 128); gr.addColorStop(0, 'rgba(120,128,70,1)'); gr.addColorStop(0.7, 'rgba(118,130,62,.9)'); gr.addColorStop(1, 'rgba(120,140,60,0)'); x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { const a = Math.random() * 7, d = Math.sqrt(Math.random()) * 120; const cx = 128 + Math.cos(a) * d, cy = 128 + Math.sin(a) * d; const k = Math.random(); x.fillStyle = k < 0.55 ? `rgba(${150 + k * 60},${170 + k * 40},${70 + k * 30},${0.55 * (1 - d / 130)})` : `rgba(${110 + k * 40},${95 + k * 30},${70},${0.5 * (1 - d / 130)})`; x.fillRect(cx, cy, 1 + Math.random() * 2, 2 + Math.random() * 3); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const m = mesh(new T.CircleGeometry(r, 32), new T.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = -0.006; m.renderOrder = 1; g.add(m);
  const peb = new T.InstancedMesh(new T.DodecahedronGeometry(0.02, 0), new T.MeshLambertMaterial({ color: '#ffffff', flatShading: true }), 40), o = new T.Object3D(), col = new T.Color();
  for (let i = 0; i < 40; i++) { const a = Math.random() * 7, d = 0.5 + Math.random() * 0.55; o.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); o.scale.set(0.6 + Math.random() * 1.6, 0.5 + Math.random() * 0.6, 0.6 + Math.random() * 1.4); o.rotation.set(0, Math.random() * 6, 0); o.updateMatrix(); peb.setMatrixAt(i, o.matrix); col.set('#9d978c').offsetHSL(0, 0, (Math.random() - 0.5) * 0.15); peb.setColorAt(i, col); }
  g.add(peb);
  // short grass tufts around the edge
  const blade = new T.ConeGeometry(0.006, 0.07, 3, 1); blade.translate(0, 0.035, 0); const gm = new T.InstancedMesh(blade, new T.MeshLambertMaterial({ color: '#ffffff' }), 420);
  for (let i = 0; i < 420; i++) { const a = Math.random() * 7, d = 0.62 + Math.pow(Math.random(), 0.6) * 0.5; o.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); o.rotation.set((Math.random() - 0.5) * 0.6, 0, (Math.random() - 0.5) * 0.6); const s = 0.6 + Math.random() * 1.2; o.scale.set(1, s, 1); o.updateMatrix(); gm.setMatrixAt(i, o.matrix); col.set('#a3bd58').offsetHSL((Math.random() - 0.5) * 0.04, 0, (Math.random() - 0.5) * 0.15); gm.setColorAt(i, col); }
  g.add(gm); return g;
}

// Dark iron sand by the stream: a soft-edged patch with sparkles.
export function sandPatch() { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  for (let i = 0; i < 9000; i++) { const a = Math.random() * 7, d = Math.pow(Math.random(), 0.7) * 120; const k = Math.random(); x.fillStyle = k < 0.7 ? `rgba(${40 + k * 40},${38 + k * 36},${34 + k * 30},${0.9 * (1 - d / 125)})` : k < 0.97 ? `rgba(120,112,100,${0.6 * (1 - d / 125)})` : 'rgba(230,235,240,.9)'; x.fillRect(128 + Math.cos(a) * d, 128 + Math.sin(a) * d * 0.75, 2, 2); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const m = mesh(new T.PlaneGeometry(0.52, 0.4), new T.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 1; return m; }
