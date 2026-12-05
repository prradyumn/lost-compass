// The Thangu plateau: a small open world built entirely in code (no models). Low-poly flat-shaded
// terrain, a ring of snow peaks, sky dome, stream and lake, swaying grass, prayer flags, drifting fog.
// Characters are 2D sprite sheets standing in the 3D world (2.5D): they always face the camera.
// North is −z, so "up the screen" is north: a compass in the corner can simply point up.
import * as T from '../vendor/three.min.js';

const { Vector3, Color } = T;
const TAU = Math.PI * 2;
// Colour grade, done inside the tone-mapping step every material already runs (no extra render pass, no extra files):
// filmic curve, a touch less saturation, cool soft shadows, warm highlights and a gentle S-curve. Calmer than raw colour.
T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `
vec3 CustomToneMapping( vec3 color ) {
  vec3 c = ACESFilmicToneMapping( color );
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, 0.86);
  c += (1.0 - smoothstep(0.0, 0.45, l)) * vec3(-0.012, 0.0, 0.03);
  c *= mix(vec3(1.0), vec3(1.04, 1.0, 0.94), smoothstep(0.45, 1.0, l));
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.22);
  return clamp(c * 0.97 + 0.015, 0.0, 1.0);
}`);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// Where things are (x, z). The valley runs north (−z) to the lake.
export const SPOTS = {
  start: [2, 44], hut: [-16, 27], stream: [9, 13], flags: [-11, -2], mani: [15, -16], tent: [-5, -30], camp: [2, -74], lake: [0, -98],
};
// The stream: a polyline from the north-east snowfields down to the south-west.
const STREAM = [[60, -70], [36, -40], [24, -14], [18, 6], [9, 22], [-6, 40], [-30, 58], [-60, 74]];
function streamDist(x, z) { let best = 1e9; for (let i = 0; i < STREAM.length - 1; i++) { const [ax, az] = STREAM[i], [bx, bz] = STREAM[i + 1]; const dx = bx - ax, dz = bz - az; const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); const px = ax + dx * t - x, pz = az + dz * t - z; best = Math.min(best, Math.hypot(px, pz)); } return best; }

// The walking trail that links the stops (the guide line follows it too).
// Where the trail crosses the stream there is a little wooden bridge.
export const BRIDGE = { x: -1.75, z: 34.9, a: Math.atan2(31 - 36, -8 - 0), len: 6.2 };
export const TRAIL = [[2, 44], [0, 36], [-8, 31], [-13, 30], [-4, 24], [6, 16], [9, 15], [2, 8], [-6, 1], [-8, 1], [2, -6], [10, -12], [13, -13], [6, -20], [-2, -26], [-3, -27], [0, -40], [2, -55], [2, -70]];
export function crossesStream(ax, az, bx, bz) { for (let j = 0; j < STREAM.length - 1; j++) { const [cx, cz] = STREAM[j], [dx, dz] = STREAM[j + 1]; const rx = bx - ax, rz = bz - az, sx = dx - cx, sz = dz - cz, den = rx * sz - rz * sx; if (!den) continue; const t = ((cx - ax) * sz - (cz - az) * sx) / den, u = ((cx - ax) * rz - (cz - az) * rx) / den; if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return true; } return false; }
export function trailDist(x, z) { let best = 1e9; for (let i = 0; i < TRAIL.length - 1; i++) { const [ax, az] = TRAIL[i], [bx, bz] = TRAIL[i + 1]; const dx = bx - ax, dz = bz - az; const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); best = Math.min(best, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return best; }
function canvasTex(size, draw) { const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
// Fine meadow detail (multiplied over the vertex colours): blades, specks and soft patches.
function detailTex() { return canvasTex(256, (g, S) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, S, S); let sd = 3; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 40; i++) { const x = r() * S, y = r() * S, rad = 20 + r() * 40, gr = g.createRadialGradient(x, y, 0, x, y, rad); const v = r() < 0.5 ? '230,240,215' : '205,210,190'; gr.addColorStop(0, `rgba(${v},.5)`); gr.addColorStop(1, `rgba(${v},0)`); g.fillStyle = gr; for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { g.save(); g.translate(dx, dy); g.fillRect(x - rad, y - rad, rad * 2, rad * 2); g.restore(); } }
  for (let i = 0; i < 2600; i++) { const x = r() * S, y = r() * S, l = 2 + r() * 5, a = -1.2 + r() * 0.8; const k = r(); g.strokeStyle = k < 0.6 ? `rgba(70,95,40,${0.18 + r() * 0.2})` : k < 0.9 ? `rgba(255,255,220,${0.2 + r() * 0.25})` : `rgba(120,100,60,.3)`; g.lineWidth = 1 + r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } }); }
function cloudTex() { const t = canvasTex(128, (g, S) => { g.fillStyle = '#000'; g.fillRect(0, 0, S, S); let sd = 9; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 26; i++) { const x = r() * S, y = r() * S, rad = 10 + r() * 26; for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x + dx - rad, y + dy - rad, rad * 2, rad * 2); } } }); t.colorSpace = T.NoColorSpace || ''; t.wrapS = t.wrapT = T.RepeatWrapping; return t; }
function rockTex() { const t = canvasTex(128, (g, S) => { g.fillStyle = '#fff'; g.fillRect(0, 0, S, S); let sd = 5; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 1400; i++) { const v = 150 + r() * 105 | 0; g.fillStyle = `rgba(${v},${v},${v - 6},.5)`; g.fillRect(r() * S, r() * S, 1 + r() * 4, 1 + r() * 3); } g.strokeStyle = 'rgba(60,55,50,.35)'; for (let i = 0; i < 14; i++) { g.beginPath(); let x = r() * S, y = r() * S; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 30; y += r() * 18; g.lineTo(x, y); } g.stroke(); } }); t.wrapS = t.wrapT = T.RepeatWrapping; return t; }
// Granite for the 3D stones: mottled grain, dark cracks, pale and orange lichen. Multiplied over the vertex colours (so ~mid-grey on average).
function graniteTex() { const t = canvasTex(256, (g, S) => { g.fillStyle = '#bdbab3'; g.fillRect(0, 0, S, S); let sd = 17; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  const wrap = (f) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { g.save(); g.translate(dx, dy); f(); g.restore(); } };
  for (let i = 0; i < 70; i++) { const x = r() * S, y = r() * S, rad = 12 + r() * 40, v = r() < 0.5 ? '150,146,138' : '226,222,212'; wrap(() => { const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(${v},.5)`); gr.addColorStop(1, `rgba(${v},0)`); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }); }
  for (let i = 0; i < 5000; i++) { const v = 90 + r() * 165 | 0; g.fillStyle = `rgba(${v},${v - 2},${v - 6},${0.25 + r() * 0.35})`; g.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2); }
  g.lineCap = 'round'; for (let i = 0; i < 22; i++) { let x = r() * S, y = r() * S; const w = 0.6 + r() * 1.6; g.strokeStyle = `rgba(40,36,32,${0.35 + r() * 0.3})`; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 34; y += (r() - 0.3) * 26; g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 60; i++) { const x = r() * S, y = r() * S, rad = 2 + r() * 7, c = r() < 0.7 ? '214,220,170' : '222,150,70'; wrap(() => { g.fillStyle = `rgba(${c},${0.55 + r() * 0.3})`; g.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28, rr = rad * (0.6 + r() * 0.6); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); }); } });
  t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; return t; }
export function stoneWallTex() { const t = canvasTex(256, (g, S) => { g.fillStyle = '#6e675e'; g.fillRect(0, 0, S, S); let sd = 7; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); let y = 0; while (y < S) { const h = 18 + r() * 14; let x = -r() * 30; while (x < S) { const w = 26 + r() * 30, v = 140 + r() * 60 | 0; g.fillStyle = `rgb(${v},${v - 6},${v - 14})`; g.beginPath(); g.roundRect ? g.roundRect(x + 2, y + 2, w - 4, h - 4, 6) : g.rect(x + 2, y + 2, w - 4, h - 4); g.fill(); x += w; } y += h; } }); t.wrapS = t.wrapT = T.RepeatWrapping; return t; }
export function yakHairTex() { return canvasTex(128, (g, S) => { g.fillStyle = '#2c2622'; g.fillRect(0, 0, S, S); let sd = 11; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 900; i++) { const x = r() * S, y = r() * S; g.strokeStyle = `rgba(${90 + r() * 60},${80 + r() * 50},${70 + r() * 40},.35)`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y + 6 + r() * 10); g.stroke(); } for (let yy = 0; yy < S; yy += 21) { g.fillStyle = 'rgba(200,180,140,.25)'; g.fillRect(0, yy, S, 2); } }); }

// Height of the ground anywhere (used by the mesh, the characters and the props).
export function ground(x, z) {
  const n = Math.sin(x * 0.08) * Math.cos(z * 0.07) * 1.3 + Math.sin(x * 0.17 + z * 0.11) * 0.6 + Math.sin(x * 0.31 - z * 0.27) * 0.25 + Math.cos(z * 0.035 + 1.2) * 1.2;
  const side = Math.abs(x - Math.sin(z * 0.02) * 6) ; // valley centre line wanders a little
  let h = n + smooth(34, 85, side) * (28 + Math.sin(z * 0.05) * 8) + smooth(70, 130, z) * 16 + z * -0.02;
  h -= smooth(5, 0, streamDist(x, z)) * 1.1;                      // stream bed
  const lz = (z - SPOTS.lake[1]) / 16, lx = (x - SPOTS.lake[0]) / 26; h = mix(h, -1.4, smooth(1.3, 0.85, Math.hypot(lx, lz))); // lake basin
  for (const k of ['hut', 'flags', 'mani', 'tent', 'camp', 'start']) { const [sx, sz] = SPOTS[k]; const d = Math.hypot(x - sx, z - sz); h = mix(h, flatH(k), smooth(9, 4, d)); }
  return h;
}
const FLAT = {}; function flatH(k) { if (FLAT[k] == null) { const [x, z] = SPOTS[k]; FLAT[k] = 0; FLAT[k] = rawH(x, z); } return FLAT[k]; }
function rawH(x, z) { const n = Math.sin(x * 0.08) * Math.cos(z * 0.07) * 1.3 + Math.sin(x * 0.17 + z * 0.11) * 0.6 + Math.sin(x * 0.31 - z * 0.27) * 0.25 + Math.cos(z * 0.035 + 1.2) * 1.2; return n + z * -0.02; }

// --- small shader helpers (fog-aware, so everything melts into the fog together) ---
function fogShader({ vertex, fragment, uniforms = {}, transparent = false, side = T.FrontSide, depthWrite = true, blending = T.NormalBlending }) {
  const m = new T.ShaderMaterial({ uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, uniforms]), fog: true, transparent, side, depthWrite, blending,
    vertexShader: `#include <common>\n#include <fog_pars_vertex>\n${vertex}`, fragmentShader: `#include <common>\n#include <fog_pars_fragment>\n${fragment}` });
  Object.assign(m.uniforms, uniforms); return m; // keep our own uniform objects (merge clones them)
}
// Lambert (flat-shaded, vertex colours) with a little wind for grass and flags.
export const CLEAR = { value: new T.Vector3(0, 0, -1) }; // grass is pushed flat inside this circle (x, z, radius) for close-ups
function windy(mat, strength, t) {
  mat.onBeforeCompile = s => { s.uniforms.uTime = t; s.uniforms.uClear = CLEAR; s.vertexShader = 'uniform float uTime; uniform vec3 uClear;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    vec4 wp = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      wp = instanceMatrix * wp;
      vec4 base = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      if (uClear.z > 0.0 && distance(base.xz, uClear.xy) < uClear.z) transformed *= 0.0;
    #endif
    float k = clamp(position.y, 0.0, 1.0) * ${strength.toFixed(2)};
    transformed.x += sin(uTime * 1.7 + wp.x * 0.35 + wp.z * 0.2) * k;
    transformed.z += cos(uTime * 1.3 + wp.z * 0.3) * k * 0.6;`);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);'); };
  return mat;
}

function softDot(size = 64, inner = 0, color = '255,255,255') { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); const gr = g.createRadialGradient(size / 2, size / 2, inner, size / 2, size / 2, size / 2); gr.addColorStop(0, `rgba(${color},1)`); gr.addColorStop(1, `rgba(${color},0)`); g.fillStyle = gr; g.fillRect(0, 0, size, size); const t = new T.CanvasTexture(c); return t; }

// ---------- a character: a sprite sheet on a camera-facing quad ----------
class Actor {
  constructor(world, sheets, h) {
    this.world = world; this.sheets = sheets; this.h = h; this.anim = 'idle'; this.frame = 0; this.t = 0; this.flip = false; this.pos = new Vector3(); this.vel = new Vector3(); this.path = null; this.speed = 4.6; this.talking = false;
    this.uni = { map: { value: null }, uCell: { value: new T.Vector2(1, 1) }, uOff: { value: new T.Vector2() }, uFlip: { value: 0 }, uSize: { value: new T.Vector2(1, h) }, uBright: { value: 1 } };
    this.mat = fogShader({ uniforms: this.uni, vertex: `uniform vec2 uCell, uOff, uSize; uniform float uFlip; varying vec2 vUv;
      void main() { vUv = vec2(mix(uv.x, 1.0 - uv.x, uFlip), uv.y) * uCell + uOff;
        vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); mv.xy += vec2(position.x * uSize.x, position.y * uSize.y);
        gl_Position = projectionMatrix * mv;
        #ifdef USE_FOG
          vFogDepth = -mv.z;
        #endif
      }`, fragment: `uniform sampler2D map; uniform float uBright; varying vec2 vUv;
      void main() { vec4 c = texture2D(map, vUv); if (c.a < 0.5) discard; gl_FragColor = vec4(c.rgb * uBright, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` });
    const g = new T.PlaneGeometry(1, 1); g.translate(0, 0.5, 0);
    this.mesh = new T.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; world.scene.add(this.mesh);
    this.shadow = new T.Mesh(new T.CircleGeometry(0.55, 20), new T.MeshBasicMaterial({ map: world.dot, color: 0x000000, transparent: true, opacity: 0.38, depthWrite: false })); this.shadow.rotation.x = -Math.PI / 2; this.shadow.scale.set(1.3, 0.75, 1); world.scene.add(this.shadow);
    this.setAnim('idle');
  }
  setAnim(a) {
    const s = this.sheets[a] || this.sheets.idle || this.sheets.talk; if (!s || !s.tex) return; if (this.anim === a && this.uni.map.value === s.tex) return; this.anim = a; this.frame = 0; this.t = 0;
    this.uni.map.value = s.tex; this.uni.uCell.value.set(1 / s.cols, 1 / s.rows); this.uni.uSize.value.set(this.h * s.fw / s.fh, this.h); this.applyFrame();
  }
  applyFrame() { const s = this.sheets[this.anim] || this.sheets.talk; if (!s) return; const f = this.frame % s.frames; this.uni.uOff.value.set((f % s.cols) / s.cols, 1 - (Math.floor(f / s.cols) + 1) / s.rows); this.uni.uFlip.value = s.facing === 'none' ? 0 : (this.flip ? 1 : 0) ^ (s.facing === 'left' ? 1 : 0); }
  place(x, z) { this.pos.set(x, this.world.walkY ? this.world.walkY(x, z) : ground(x, z), z); this.sync(); }
  face(dirX) { if (Math.abs(dirX) > 0.05) { this.flip = dirX < 0; this.applyFrame(); } }
  go(x, z) { this.queue = null; this.path = new Vector3(x, 0, z); }
  goVia(pts) { const [f, ...rest] = pts; this.path = new Vector3(f[0], 0, f[1]); this.queue = rest; }
  stop() { this.path = null; }
  update(dt) {
    let moving = false;
    if (this.path) { const dx = this.path.x - this.pos.x, dz = this.path.z - this.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.25) { if (this.queue && this.queue.length) { const [x, z] = this.queue.shift(); this.path.set(x, 0, z); } else { this.path = null; this.onArrive && this.onArrive(); } }
      else { const sp = Math.min(this.speed, d * 3 + 1.2) * dt; let nx = this.pos.x + dx / d * sp, nz = this.pos.z + dz / d * sp; [nx, nz] = this.world.collide(nx, nz, this); this.pos.x = nx; this.pos.z = nz; this.pos.y = this.world.walkY(nx, nz); moving = true;
        // Which way on screen? The camera looks north, so screen-right is +x.
        this.dir = [dx / d, dz / d]; const F = this.world.camF, R = [-F[1], F[0]]; const fw = this.dir[0] * F[0] + this.dir[1] * F[1], rt = this.dir[0] * R[0] + this.dir[1] * R[1];
        this.face(rt); this.away = fw > 0.5; } }
    if (!moving && this.away && this.sheets.back && !this.talking) { if (this.anim !== 'back') this.setAnim('back'); this.frame = 0; this.applyFrame(); this.sync(); this.moving = false; return; }
    const want = moving ? (this.away && this.sheets.back ? 'back' : 'walk') : (this.talking ? 'talk' : 'idle'); if (this.sheets[want] ? this.anim !== want : (want !== 'walk' && this.anim !== 'talk')) this.setAnim(this.sheets[want] ? want : 'talk');
    const s = this.sheets[this.anim]; const fps = (this.anim === 'walk' || this.anim === 'back') ? (s.fps || 11) : this.talking ? 6 : 0; this.t += dt;
    if (this.talking) this.away = false;
    if (fps && this.t > 1 / fps) { this.t = 0; this.frame = (this.frame + 1) % s.frames; this.applyFrame(); if (this.anim !== 'talk' && this.frame % 4 === 0) this.world.step(this); }
    else if (!fps && this.frame !== 0) { this.frame = 0; this.applyFrame(); }
    this.moving = moving; this.sync();
  }
  sync() { this.mesh.position.copy(this.pos); this.shadow.position.set(this.pos.x, this.pos.y + 0.03, this.pos.z); }
}

export class World {
  constructor(host) {
    const r = this.renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.CustomToneMapping; r.toneMappingExposure = 0.94; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
    r.domElement.className = 'gl'; host.prepend(r.domElement);
    this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(42, 16 / 9, 0.3, 900);
    this.time = { value: 0 }; this.dot = softDot(64, 4);
    this.fogCol = new Color('#c9d5dc'); this.scene.fog = new T.Fog(this.fogCol.clone(), 60, 420); this.fogLevel = 0; this.fogTarget = 0;
    this.ray = new T.Raycaster(); this.colliders = []; this.puffs = []; this.stations = new Map(); this.par = { tx: 0, ty: 0, x: 0, y: 0 };
    this.lights(); this.sky(); this.terrain(); this.mountains(); this.water(); this.rocks(); this.grass(); this.flowers(); this.props(); this.fogWisps(); this.dustPuffs(); this.beacon(); this.life(); this.bridge(); this.bakeStatic();
    this.quality = 0;
    this.cam = { pos: new Vector3(0, 30, 90), look: new Vector3(0, 0, 0), follow: null, off: new Vector3(0, 6.2, 11.5), yaw: 0, dist: 6.2, h: 3.3 }; this.camF = [0, -1];
    this.ray = new T.Raycaster();
  }
  // Merge the many small static meshes (bridge planks, poles, wall stones, logs) into one mesh per material: far fewer draw calls.
  bakeStatic() { this.scene.updateMatrixWorld(true); const buckets = new Map(), done = [];
    this.scene.traverse(o => { if (!o.isMesh || !o.userData.bake) return; const m = o.material, k = m.color.getHexString() + (m.map ? m.map.uuid : '') + m.flatShading; if (!buckets.has(k)) buckets.set(k, { m, g: [] }); const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrixWorld); buckets.get(k).g.push(g); done.push(o); });
    done.forEach(o => o.parent.remove(o)); for (const { m, g } of buckets.values()) { const mesh = new T.Mesh(T.mergeGeometries(g), m); mesh.castShadow = mesh.receiveShadow = true; this.scene.add(mesh); } }
  // Quality tiers (0 best … 3 lightest), stepped down by main.js when the frame rate sags.
  setQuality(q) { this.quality = q; const sun = this.sun;
    const sm = q === 0 ? 1024 : 512; if (sun.shadow.mapSize.x !== sm) { sun.shadow.mapSize.set(sm, sm); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    sun.castShadow = q < 2; if (this.grassIM) this.grassIM.count = Math.floor(this.grassN * (q < 2 ? 1 : q === 2 ? 0.6 : 0.4));
    if (this.pollen) this.pollen.visible = q < 2; if (this.clouds) this.clouds.children.forEach((c, i) => { c.visible = q < 2 || i % 2 === 0; }); }
  size(w, h, dpr) { this.renderer.setPixelRatio(dpr); this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.W = w; this.H = h; }

  lights() {
    this.hemi = new T.HemisphereLight('#dde8f5', '#5f5f38', 1.1); this.scene.add(this.hemi);
    this.sun = new T.DirectionalLight('#fff0d2', 2.4); this.sun.position.set(-30, 45, 20); this.scene.add(this.sun); this.scene.add(this.sun.target);
    // Soft shadows from rocks, huts, tents and cairns in a box that follows the player.
    this.sun.castShadow = true; const sc = this.sun.shadow.camera; sc.left = -26; sc.right = 26; sc.top = 26; sc.bottom = -26; sc.near = 1; sc.far = 140; this.sun.shadow.mapSize.set(1024, 1024); this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.04;
    this.scene.add(new T.AmbientLight('#ffffff', 0.2));
  }
  sky() {
    this.skyU = { uTop: { value: new Color('#5d8fd0') }, uHor: { value: new Color('#dce6ec') }, uFog: { value: 0 }, uFogCol: { value: new Color('#dde2e3') }, uSun: { value: new Vector3(-0.45, 0.42, -0.78).normalize() }, uWarm: { value: 0 } };
    const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: this.skyU, vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform vec3 uTop, uHor, uSun, uFogCol; uniform float uFog, uWarm; varying vec3 vP;
        void main(){ float h = clamp(vP.y, 0.0, 1.0); vec3 c = mix(uHor, uTop, pow(h, 0.55));
          float s = max(dot(vP, uSun), 0.0); c += vec3(1.0, 0.86, 0.6) * (pow(s, 280.0) * 1.6 + pow(s, 12.0) * 0.18) * (1.0 - uFog);
          c = mix(c, uFogCol, smoothstep(0.0, 0.6, uFog) * (1.0 - h * 0.35 * (1.0 - smoothstep(0.5, 0.9, uFog))));
          c = mix(c, c * vec3(1.06, 0.92, 0.82), uWarm * (1.0 - h));
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    this.skyMesh = new T.Mesh(new T.SphereGeometry(800, 24, 12), m); this.skyMesh.frustumCulled = false; this.scene.add(this.skyMesh);
    // clouds: a few soft blobs high in the sky, drifting
    this.clouds = new T.Group(); const ct = softDot(128, 10);
    for (let i = 0; i < 9; i++) { const c = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: ct, transparent: true, opacity: 0.55, depthWrite: false, fog: false, color: '#ffffff' })); const a = rnd() * TAU, d = 300 + rnd() * 250; c.position.set(Math.cos(a) * d, 120 + rnd() * 90, -Math.abs(Math.sin(a)) * d - 60); c.scale.set(160 + rnd() * 140, 40 + rnd() * 30, 1); c.userData.v = 1 + rnd() * 2; this.clouds.add(c); }
    this.scene.add(this.clouds);
  }
  terrain() {
    // Smooth-shaded ground with soft colour zones, a tiling grass-detail texture and drifting cloud shadows.
    const S = 260, N = 150, g = new T.PlaneGeometry(S, S, N, N); g.rotateX(-Math.PI / 2); g.translate(0, 0, -20);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, ground(p.getX(i), p.getZ(i)));
    g.computeVertexNormals(); const nm = g.attributes.normal, col = new Float32Array(p.count * 3);
    const c = new Color(), A = new Color('#66803a'), B = new Color('#86a04c'), D = new Color('#a69157'), R = new Color('#857f76'), SN = new Color('#f2f4f6'), W = new Color('#5f7a40'), PATH = new Color('#a3946a');
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i), steep = 1 - nm.getY(i);
      const n1 = Math.sin(x * 0.21 + z * 0.13) * 0.5 + 0.5, n2 = Math.sin(x * 0.05 - z * 0.09) * 0.5 + 0.5, n3 = Math.sin(x * 0.7 + Math.cos(z * 0.5) * 2) * 0.5 + 0.5;
      c.copy(A).lerp(B, n1 * 0.75).lerp(D, smooth(0.65, 1, n2) * 0.45);
      if (streamDist(x, z) < 4.5) c.lerp(W, 0.55 * smooth(4.5, 2, streamDist(x, z)));
      c.lerp(PATH, smooth(2.6, 0.8, trailDist(x, z)) * 0.55 * (0.7 + n3 * 0.3));
      c.lerp(R, smooth(0.12, 0.38, steep)); c.lerp(SN, smooth(18, 30, y + n1 * 5) * smooth(0.45, 0.2, steep));
      c.multiplyScalar(0.93 + n3 * 0.1); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('color', new T.BufferAttribute(col, 3));
    const det = detailTex(); det.wrapS = det.wrapT = T.RepeatWrapping; det.repeat.set(S / 3.2, S / 3.2);
    const m = new T.MeshLambertMaterial({ vertexColors: true, map: det });
    m.onBeforeCompile = sh => { sh.uniforms.uTime = this.time; sh.uniforms.uCloud = { value: cloudTex() };
      sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = 'uniform float uTime; uniform sampler2D uCloud; varying vec3 vWP;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
        float cl = texture2D(uCloud, vWP.xz * 0.006 + vec2(uTime * 0.004, uTime * 0.0015)).r; gl_FragColor.rgb *= mix(1.0, 0.72, smoothstep(0.45, 0.8, cl));`); };
    this.ground = new T.Mesh(g, m); this.ground.receiveShadow = true; this.scene.add(this.ground);
    // keep the grid heights so surface() is an O(1) lookup instead of a 45k-triangle raycast
    this.hg = { S, N, z0: -S / 2 - 20, x0: -S / 2, st: S / N, h: Float32Array.from({ length: p.count }, (_, i) => p.getY(i)) };
  }
  mountains() {
    const geos = []; const c = new Color(), RK = new Color('#5f6670'), RK2 = new Color('#7a7470'), SN = new Color('#ffffff'), SH = new Color('#b9c8de');
    const peak = (x, z, h, r, seg = 9) => { const g = new T.ConeGeometry(r, h, seg, 6); g.translate(0, h / 2, 0); const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < h - 0.1) { const a = Math.atan2(p.getZ(i), p.getX(i)); const k = 1 + Math.sin(a * 3 + x) * 0.14 + Math.sin(a * 7 + z) * 0.06 + (rnd() - 0.5) * 0.16; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); p.setY(i, y + (rnd() - 0.5) * h * 0.05); } }
      const ng = g.toNonIndexed(); ng.computeVertexNormals(); const P = ng.attributes.position, N = ng.attributes.normal, col = [];
      for (let i = 0; i < P.count; i += 3) { const y = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3 / h; const lit = N.getX(i) * -0.5 + N.getY(i) * 0.5 + 0.5;
        c.copy(RK).lerp(RK2, rnd() * 0.5); if (y > 0.42 + rnd() * 0.14) c.copy(lit > 0.42 ? SN : SH); for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b); }
      ng.setAttribute('color', new T.BufferAttribute(new Float32Array(col), 3)); ng.translate(x, -6, z); geos.push(ng); };
    // the big peak to the north (beyond the lake) + a ring of others
    for (let i = 0; i < 26; i++) { const a = Math.PI * (0.15 + 1.7 * (i / 25)) + Math.PI / 2 + (rnd() - 0.5) * 0.1; const d = 320 + rnd() * 120; const x = Math.cos(a) * d, z = -Math.sin(a) * d * 0.9 - 20; if (z < -60) continue; peak(x, z, 45 + rnd() * 45, 55 + rnd() * 40); }
    // nearer ridges on both sides of the valley
    // Distant peaks keep their own haze (bluish air), and disappear only as the fog thickens.
    this.peakMat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, fog: false });
    this.peaks = new T.Mesh(mergeAll(geos), this.peakMat); this.scene.add(this.peaks);
  }
  water() {
    // Real-looking mountain water: flowing noise ripples → per-pixel normals, Fresnel sky (and snow-range) reflection,
    // sun glints, a pebbly bed that shows through the shallows, white water round the stones and soft banks.
    const curve = new T.CatmullRomCurve3(STREAM.map(([x, z]) => new Vector3(x, 0, z))); const len = curve.getLength();
    const rocks = []; for (const t of [0.06, 0.13, 0.2, 0.27, 0.34, 0.41, 0.5, 0.58, 0.66, 0.74, 0.83, 0.9]) { const p = curve.getPointAt(t), tg = curve.getTangentAt(t), side = (rocks.length % 2 ? 1 : -1) * (0.25 + (rocks.length * 0.37 % 0.5)); const x = p.x - tg.z * side, z = p.z + tg.x * side;
      if (Math.hypot(x - BRIDGE.x, z - BRIDGE.z) < 6 || Math.hypot(x - SPOTS.stream[0], z - SPOTS.stream[1]) < 5) continue; rocks.push([x, z, 0.32 + (rocks.length * 0.13 % 0.3)]); }
    const rv = []; for (let i = 0; i < 12; i++) rv.push(new Vector3(...(rocks[i] || [0, 0, -1])));
    const skyU = this.skyU;
    const u = { uTime: this.time, uTop: skyU.uTop, uHor: skyU.uHor, uSun: skyU.uSun, uFogAmt: skyU.uFog, uRocks: { value: rv }, uPano: { value: null }, uPanoOn: { value: 0 }, uHaze: { value: 0 }, uHazeCol: { value: new Color('#dde2e3') } };
    this.waterU = u;
    const frag = (lake) => `uniform float uTime, uFogAmt, uPanoOn, uHaze; uniform vec3 uTop, uHor, uSun, uHazeCol; uniform vec3 uRocks[12]; uniform sampler2D uPano; varying vec2 vUv; varying vec3 vW; varying float vRush;
      float hsh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f); return mix(mix(hsh(i), hsh(i + vec2(1.0, 0.0)), u.x), mix(hsh(i + vec2(0.0, 1.0)), hsh(i + vec2(1.0, 1.0)), u.x), u.y); }
      float wav(vec2 p, float t){ ${lake
        ? 'return vn(p * 0.9 + vec2(t * 0.11, t * 0.07)) * 0.5 + vn(p * 2.1 - vec2(t * 0.17, -t * 0.13)) * 0.3 + vn(p * 4.7 + vec2(-t * 0.31, t * 0.23)) * 0.14 + vn(p * 10.3 + vec2(t * 0.4, t * 0.5)) * 0.06;'
        : 'return vn(p * vec2(1.6, 0.7) + vec2(0.0, -t * 1.1)) * 0.5 + vn(p * vec2(3.1, 1.6) + vec2(t * 0.2, -t * 1.9)) * 0.27 + vn(p * vec2(6.5, 3.6) + vec2(-t * 0.3, -t * 2.8)) * 0.15 + vn(p * vec2(13.0, 8.0) + vec2(t * 0.4, -t * 3.9)) * 0.08;'} }
      void main(){
        float t = uTime; ${lake ? 'vec2 p = vW.xz * 0.55; float ed = vUv.x; float ed0 = ed;' : 'vec2 p = vec2(vUv.x * 5.0, vUv.y); float ed0 = min(vUv.x, 1.0 - vUv.x); float ed = max(ed0 - 0.16, 0.0) / 0.34 * 0.5;'}
        float depth = smoothstep(0.0, ${lake ? '0.42' : '0.46'}, ed);
        float h = wav(p, t), e = 0.06; float hx = wav(p + vec2(e, 0.0), t) - h, hz = wav(p + vec2(0.0, e), t) - h;
        float amp = ${lake ? '0.14' : '0.3'} * (0.4 + 0.6 * depth) / (1.0 + distance(cameraPosition, vW) * 0.04); vec3 N = normalize(vec3(-hx / e * amp, 1.0, -hz / e * amp));
        vec3 V = normalize(cameraPosition - vW); float ndv = max(dot(N, V), 0.0); float F = 0.025 + 0.975 * pow(1.0 - ndv, 5.0);
        vec3 R = reflect(-V, N); R.y = abs(R.y); float el0 = R.y / max(length(R.xz), 0.001); vec3 refl = mix(uHor, uTop, pow(clamp(R.y, 0.0, 1.0), 0.55));
        if (uPanoOn > 0.5) { float th = atan(R.x, R.z); float u = fract((th - 1.5708) / 3.14159); float el = R.y / max(length(R.xz), 0.001); float v = (620.0 * el + 90.0 - cameraPosition.y) / 448.0;
          if (v > 0.0 && v < 1.0) { vec4 pc = texture2D(uPano, vec2(1.0 - u, v)); refl = mix(refl, mix(pc.rgb * 1.1, uHazeCol, uHaze), pc.a * (1.0 - smoothstep(0.75, 1.0, uHaze))); } }
        // low reflections see the banks and the meadow, not the sky
        refl = mix(mix(vec3(0.035, 0.06, 0.025), uHazeCol, uFogAmt * 0.8), refl, smoothstep(${lake ? '0.012, 0.05' : '0.15, 0.9'}, el0));
        // the bed: pebbles and silt, seen through the water (wobbling with the ripples)
        vec2 bp = vW.xz * 2.2 + N.xz * 0.35; float peb = vn(bp) * 0.6 + vn(bp * 2.7) * 0.4; vec3 bed = mix(vec3(0.05, 0.055, 0.035), vec3(0.17, 0.15, 0.1), smoothstep(0.35, 0.75, peb));
        vec3 deep = ${lake ? 'vec3(0.008, 0.04, 0.065)' : 'vec3(0.012, 0.075, 0.075)'}; vec3 body = mix(bed * vec3(0.78, 0.92, 0.9), deep, smoothstep(0.0, 1.0, depth) * ${lake ? '0.92' : '0.78'});
        body += vec3(0.0, 0.035, 0.03) * smoothstep(0.45, 0.85, h) * depth; // light through the wave crests
        vec3 c = mix(body, refl * ${lake ? '0.9' : '0.75'}, min(1.0, F) * (1.0 - uFogAmt * 0.4));
        float sp = pow(max(dot(R, uSun), 0.0), 260.0) * 2.6 + pow(max(dot(R, uSun), 0.0), 24.0) * 0.12; c += vec3(1.0, 0.93, 0.78) * sp * (1.0 - uFogAmt);
        // white water: along the banks, on fast crests, and round the stones
        float foam = (1.0 - smoothstep(0.0, ${lake ? '0.03' : '0.06'}, ed)) * smoothstep(0.45, 0.8, vn(vW.xz * 2.5 + vec2(0.0, -t * 1.5))) * 0.55;
        ${lake ? '' : `foam += smoothstep(0.74, 0.9, h) * 0.35; foam += smoothstep(0.2, 0.36, vRush) * smoothstep(0.35, 0.75, vn(p * vec2(2.0, 0.8) + vec2(0.0, -t * 4.0)) * 0.6 + vn(p * vec2(6.0, 2.0) + vec2(0.0, -t * 6.0)) * 0.4);
        for (int i = 0; i < 12; i++) { vec3 r = uRocks[i]; if (r.z < 0.0) continue; float d = distance(vW.xz, r.xy) - r.z; float fn = vn(vW.xz * 6.0 + vec2(0.0, -t * 3.0)); foam += (1.0 - smoothstep(0.0, 0.5, d + (fn - 0.5) * 0.45)) * (0.4 + 0.6 * fn); }`}
        c = mix(c, vec3(0.93, 0.96, 0.97), clamp(foam, 0.0, 1.0) * 0.85);
        ${lake ? 'float a = smoothstep(0.0, 0.03, ed) * 0.96;' : `// a wet gravel bank between the grass and the water
        float gp = vn(vW.xz * 5.5) * 0.6 + vn(vW.xz * 13.0) * 0.4; vec3 grav = mix(vec3(0.07, 0.065, 0.05), vec3(0.24, 0.22, 0.17), smoothstep(0.3, 0.75, gp)) * mix(1.0, 0.55, smoothstep(0.05, 0.16, ed0));
        c = mix(grav, c, smoothstep(0.14, 0.18, ed0)); float a = smoothstep(0.0, 0.06, ed0) * 0.97;`}
        gl_FragColor = vec4(c, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`;
    const vert = `attribute float aRush; varying float vRush; varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vRush = aRush; vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vec4 mv = viewMatrix * w; gl_Position = projectionMatrix * mv;
        #ifdef USE_FOG
          vFogDepth = -mv.z;
        #endif
      }`;
    const mat = fogShader({ uniforms: u, vertex: vert, fragment: frag(false), transparent: true, depthWrite: false });
    // stream ribbon following the polyline (uv.y = metres along the stream)
    const n = 260, pos = [], uv = [], idx = [], COLS = [-1, -0.8, -0.66, -0.33, 0, 0.33, 0.66, 0.8, 1], C = COLS.length;
    for (let i = 0; i <= n; i++) { const t = i / n, p = curve.getPointAt(t), tg = curve.getTangentAt(t); const nx = -tg.z, nz = tg.x, w = 2.5 + Math.sin(t * 20) * 0.35;
      const lvl = (x, z) => ground(x, z) * 0.15 + mix(ground(p.x, p.z), ground(x, z), 0.2) * 0.85 + 0.12;
      for (const s of COLS) { const x = p.x + nx * w * s, z = p.z + nz * w * s; const wl = lvl(p.x + nx * w * 0.66 * Math.sign(s), p.z + nz * w * 0.66 * Math.sign(s)); const sf = this.surface(x, z); pos.push(x, Math.abs(s) > 0.7 ? Math.max(wl, sf + 0.04) : Math.max(Math.abs(s) > 0.01 ? wl : lvl(x, z), sf + 0.03), z); uv.push((s + 1) / 2, t * len); }
      if (i < n) for (let k = 0; k < C - 1; k++) { const a = i * C + k, b = a + C; idx.push(a, a + 1, b, a + 1, b + 1, b); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx);
    { const rush = new Float32Array(pos.length / 3); for (let i = 0; i <= n; i++) { const c = i * C + (C >> 1), a = Math.max(0, i - 7) * C + (C >> 1), b = Math.min(n, i + 7) * C + (C >> 1); const dy = Math.abs(pos[a * 3 + 1] - pos[b * 3 + 1]), dl = Math.hypot(pos[a * 3] - pos[b * 3], pos[a * 3 + 2] - pos[b * 3 + 2]) || 1; for (let k = 0; k < C; k++) rush[i * C + k] = dy / dl; } g.setAttribute('aRush', new T.BufferAttribute(rush, 1)); }
    this.stream = new T.Mesh(g, mat); this.stream.renderOrder = 1; this.scene.add(this.stream);
    // stones in the stream (the water foams round them)
    const sg = new T.IcosahedronGeometry(1, 2); { const q = sg.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), k = 1 + Math.sin(x * 3.3 + z * 2.1) * 0.12 + Math.sin(y * 5.1) * 0.06; q.setXYZ(i, x * k, y * k * 0.62, z * k); } sg.computeVertexNormals(); }
    const stones = new T.InstancedMesh(sg, new T.MeshLambertMaterial({ color: '#8f8a80', map: rockTex() }), rocks.length), o = new T.Object3D();
    rocks.forEach(([x, z, r], i) => { o.position.set(x, ground(x, z) * 0.15 + ground(x, z) * 0.85 + 0.1, z); o.rotation.set(0, i * 1.7, 0); o.scale.set(r * 1.05, r * 0.9, r * 0.95); o.updateMatrix(); stones.setMatrixAt(i, o.matrix); this.colliders.push([x, z, r]); });
    stones.castShadow = true; stones.receiveShadow = true; this.scene.add(stones);
    // the lake: a disc with radial uv (x = 0 at the shore → 0.5 in the middle)
    const lg = new T.CircleGeometry(1, 64); lg.rotateX(-Math.PI / 2); const lp = lg.attributes.position, luv = lg.attributes.uv; for (let i = 0; i < lp.count; i++) { const x = lp.getX(i), z = lp.getZ(i); luv.setXY(i, 0.5 - Math.hypot(x, z) * 0.5, 0); }
    const lake = new T.Mesh(lg, fogShader({ uniforms: u, vertex: vert, fragment: frag(true), transparent: true, depthWrite: false })); lake.scale.set(27, 1, 17); lake.position.set(SPOTS.lake[0], -0.75, SPOTS.lake[1]); this.scene.add(lake); this.lake = lake;
  }
  rocks() {
    // Real 3D stones (no painted cut-outs): four noise-sculpted shapes, triplanar rock texture, lichen tones, moss on top,
    // dark where they sink into the turf. Placed in clusters, half-buried, plus cairns along the trail and pebbles.
    const h3 = (x, y, z) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); };
    const vn3 = (x, y, z) => { const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = x - ix, fy = y - iy, fz = z - iz; const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
      const L = (a, b, t) => a + (b - a) * t; const c = (i, j, k) => h3(ix + i, iy + j, iz + k);
      return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v), L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w); };
    const fbm = (x, y, z) => vn3(x, y, z) * 0.55 + vn3(x * 2.1, y * 2.1, z * 2.1) * 0.28 + vn3(x * 4.3, y * 4.3, z * 4.3) * 0.17;
    const shape = (seed, detail, rough, squash, flatBase, cuts = 5) => { let g = new T.IcosahedronGeometry(1, detail); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = T.mergeVertices(g);
      const p = g.attributes.position, col = new Float32Array(p.count * 3); let sr = seed * 977; const R = () => ((sr = (sr * 16807) % 2147483647) / 2147483647);
      // a few fracture planes give real rock its flat faces and crisp edges
      const planes = []; for (let c = 0; c < cuts; c++) { const th = R() * 6.28, ph = Math.acos(R() * 1.6 - 0.6); planes.push([Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th), 0.62 + R() * 0.22]); }
      for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const o = seed * 13.7; const k = 1 + (fbm(x * 1.1 + o, y * 1.1, z * 1.1) - 0.5) * rough + (vn3(x * 4.1 + o, y * 4.1, z * 4.1) - 0.5) * rough * 0.3;
        x *= k; y *= k; z *= k; for (const [nx, ny, nz, d] of planes) { const t = x * nx + y * ny + z * nz - d; if (t > 0) { x -= nx * t * 0.92; y -= ny * t * 0.92; z -= nz * t * 0.92; } }
        x *= 1 + (seed % 2) * 0.25; y *= squash; if (y < -flatBase) y = -flatBase + (y + flatBase) * 0.15; p.setXYZ(i, x, y, z);
        // colour (linear): grey granite with warm and cool patches, lichen flecks, moss on top, darker where it meets the turf
        const tone = 0.3 + (fbm(x * 2.3 + o, y * 2.3, z * 2.3) - 0.5) * 0.2, warm = vn3(x * 1.7 - o, y * 1.7, z * 1.7);
        let r = tone * (0.95 + warm * 0.18), gg = tone * 0.94, bb = tone * (0.9 - warm * 0.1);
        const moss = Math.max(0, Math.min(1, (y / squash - 0.3) * 2.0 + (fbm(x * 3 + 9, y * 3, z * 3) - 0.5) * 1.8)) * 0.6; r = r * (1 - moss) + 0.07 * moss; gg = gg * (1 - moss) + 0.1 * moss; bb = bb * (1 - moss) + 0.03 * moss;
        const lich = vn3(x * 7 + o, y * 7, z * 7); if (lich > 0.74) { const l = (lich - 0.74) * 3; r += 0.1 * l; gg += 0.09 * l; bb += 0.03 * l; }
        const ao = 0.45 + 0.55 * Math.min(1, Math.max(0, (y + flatBase) / (flatBase + 0.3))); col.set([r * ao, gg * ao, bb * ao], i * 3); }
      g.computeVertexNormals(); g.setAttribute('color', new T.BufferAttribute(col, 3)); return g; };
    const tex = graniteTex();
    const mat = new T.MeshLambertMaterial({ color: '#ffffff', vertexColors: true });
    mat.onBeforeCompile = sh => { sh.uniforms.uRock = { value: tex };
      sh.vertexShader = 'varying vec3 vTP; varying vec3 vTN;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        mat4 rkM = modelMatrix;
        #ifdef USE_INSTANCING
          rkM = modelMatrix * instanceMatrix;
        #endif
        vTP = (rkM * vec4(transformed, 1.0)).xyz; vTN = normalize(mat3(rkM) * objectNormal);`);
      sh.fragmentShader = 'uniform sampler2D uRock; varying vec3 vTP; varying vec3 vTN;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
        vec3 bw = pow(abs(vTN), vec3(4.0)); bw /= dot(bw, vec3(1.0));
        vec3 tx = texture2D(uRock, vTP.zy * 0.55).rgb * bw.x + texture2D(uRock, vTP.xz * 0.55).rgb * bw.y + texture2D(uRock, vTP.xy * 0.55).rgb * bw.z;
        diffuseColor.rgb *= tx * 2.1;`); };
    const geos = [shape(1, 3, 0.5, 0.72, 0.42, 7), shape(2, 3, 0.6, 0.6, 0.35, 6), shape(3, 2, 0.45, 0.85, 0.5, 6), shape(4, 2, 0.7, 0.5, 0.3, 5)];
    const slab = shape(5, 2, 0.35, 0.42, 0.42), pebble = shape(6, 1, 0.5, 0.6, 0.4);
    const lists = geos.map(() => []), cairnL = [], pebL = [];
    const put = (L, x, z, s, sy, sink = 0.32, rot) => { const y = this.surface(x, z); L.push([x, y - s * sy * sink, z, s, sy, rot == null ? rnd() * 6.28 : rot, (rnd() - 0.5) * 0.25, (rnd() - 0.5) * 0.25]); };
    const ok = (x, z, gap) => !this.nearSpot(x, z, gap) && streamDist(x, z) > 2.8 && trailDist(x, z) > 2.4 && (z - SPOTS.lake[1]) ** 2 / 400 + (x - SPOTS.lake[0]) ** 2 / 900 > 1.25;
    let anchors = 0;
    for (let i = 0; i < 1600 && anchors < 120; i++) { const x = (rnd() - 0.5) * 150, z = 60 - rnd() * 170; if (!ok(x, z, 7) || Math.abs(x) > 72) continue; anchors++;
      const far = Math.abs(x - Math.sin(z * 0.02) * 6) > 34; const s = 0.25 + Math.pow(rnd(), 2.4) * (far ? 2.6 : 1.3); const v = (rnd() * 4) | 0; put(lists[v], x, z, s, 0.85 + rnd() * 0.5);
      if (s > 1.1) this.colliders.push([x, z, s * 0.85]);
      // a few smaller stones lean on the big one, so nothing looks stamped
      const kids = s > 0.5 ? 1 + ((rnd() * 3) | 0) : (rnd() < 0.4 ? 1 : 0); for (let k = 0; k < kids; k++) { const a = rnd() * 6.28, d = s * (0.9 + rnd() * 0.5), x2 = x + Math.cos(a) * d, z2 = z + Math.sin(a) * d; if (!ok(x2, z2, 5)) continue; put(lists[(v + 1 + k) % 4], x2, z2, s * (0.22 + rnd() * 0.3), 0.7 + rnd() * 0.4); } }
    // the rock shelter at the prayer flags (stop 3) and boulders beside the mani wall
    put(lists[0], SPOTS.flags[0] - 4.6, SPOTS.flags[1] - 2.4, 1.6, 1.25, 0.22, 0.6); put(lists[2], SPOTS.flags[0] - 2.6, SPOTS.flags[1] - 3.4, 0.7, 0.8); put(lists[3], SPOTS.flags[0] - 5.9, SPOTS.flags[1] - 0.6, 0.55, 0.7);
    this.colliders.push([SPOTS.flags[0] - 4.6, SPOTS.flags[1] - 2.4, 1.6]);
    put(lists[1], SPOTS.mani[0] + 4.2, SPOTS.mani[1] - 4.8, 0.8, 0.75); put(lists[3], SPOTS.mani[0] + 5.3, SPOTS.mani[1] - 3.9, 0.45, 0.7);
    // cairns: real stacked stones along the trail, each a little different
    for (let i = 1; i < TRAIL.length - 1; i += 2) { const [tx, tz] = TRAIL[i]; const x = tx + 2.2, z = tz - 0.5; if (this.nearSpot(x, z, 3.5) || streamDist(x, z) < 5) continue; let y = this.surface(x, z) - 0.04; const n = 5 + ((rnd() * 3) | 0); let r = 0.42 + rnd() * 0.1;
      for (let k = 0; k < n; k++) { const sy = 0.42 + rnd() * 0.1, hh = r * sy; cairnL.push([x + (rnd() - 0.5) * 0.08, y + hh * 0.55, z + (rnd() - 0.5) * 0.08, r, sy, rnd() * 6.28, (rnd() - 0.5) * 0.18, (rnd() - 0.5) * 0.18]); y += hh * 1.15; r *= 0.8 + rnd() * 0.08; }
      this.colliders.push([x, z, 0.45]); }
    // pebbles scattered along the trail edges and the stream banks
    for (let i = 0; i < 900 && pebL.length < 320; i++) { const k = (rnd() * (TRAIL.length - 1)) | 0, t = rnd(); const [ax, az] = TRAIL[k], [bx, bz] = TRAIL[k + 1]; const sd = rnd() < 0.5 ? -1 : 1, dl = Math.hypot(bx - ax, bz - az) || 1; const off = 1.1 + rnd() * 1.8;
      const x = ax + (bx - ax) * t + (bz - az) / dl * sd * off, z = az + (bz - az) * t - (bx - ax) / dl * sd * off; if (this.nearSpot(x, z, 3) || streamDist(x, z) < 2.6) continue; put(pebL, x, z, 0.05 + Math.pow(rnd(), 2) * 0.14, 0.6, 0.3); }
    const o = new T.Object3D(), mk = (g, L, shadow) => { if (!L.length) return; const im = new T.InstancedMesh(g, mat, L.length); L.forEach(([x, y, z, s, sy, ry, rx, rz], i) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(s * (0.85 + (i % 5) * 0.08), s * sy, s * (0.9 + (i % 3) * 0.1)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.castShadow = shadow; im.receiveShadow = true; this.scene.add(im); };
    geos.forEach((g, i) => mk(g, lists[i], true)); mk(slab, cairnL, true); mk(pebble, pebL, false);
  }
  nearSpot(x, z, r) { for (const k in SPOTS) { const [sx, sz] = SPOTS[k]; if (Math.hypot(x - sx, z - sz) < r) return true; } return Math.abs(x - SPOTS.start[0]) < 6 && z > 36; }
  grass() {
    // A tuft = five tapered blades, darker at the root and sunlit at the tip; thousands, swaying in the wind.
    const blades = []; for (let j = 0; j < 5; j++) { const a = j * 1.26 + 0.3, ca = Math.cos(a), sa = Math.sin(a), w = 0.045, h = 0.38 + (j % 3) * 0.1, lean = 0.08 + (j % 2) * 0.06; const ox = Math.cos(a * 2.1) * 0.05, oz = Math.sin(a * 1.7) * 0.05;
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([ox - w * ca, 0, oz - w * sa, ox + w * ca, 0, oz + w * sa, ox + ca * 0.004 + Math.cos(a + 1.57) * lean, h, oz + Math.sin(a + 1.57) * lean]), 3));
      g.setAttribute('normal', new T.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0.2, 1, 0]), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array([0.42, 0.5, 0.3, 0.42, 0.5, 0.3, 1.12, 1.1, 0.85]), 3)); blades.push(g); }
    const g = T.mergeGeometries(blades);
    const m = windy(new T.MeshLambertMaterial({ color: '#ffffff', side: T.DoubleSide, vertexColors: true }), 0.22, this.time);
    const N = 4600, im = new T.InstancedMesh(g, m, N), o = new T.Object3D(), c = new Color(); let k = 0;
    for (let i = 0; i < 12000 && k < N; i++) { const near = i % 3 === 0; const x = near ? (rnd() - 0.5) * 70 : (rnd() - 0.5) * 120, z = near ? 50 - rnd() * 140 : 58 - rnd() * 160; if (Math.abs(x - Math.sin(z * 0.02) * 6) > 46 || streamDist(x, z) < 1.8 || trailDist(x, z) < 0.9) continue; if ((z - SPOTS.lake[1]) ** 2 / 300 + (x - SPOTS.lake[0]) ** 2 / 800 < 1.2) continue;
      const s = 0.6 + rnd() * 1.0; o.position.set(x, ground(x, z) - 0.02, z); o.rotation.set(0, rnd() * TAU, 0); o.scale.set(s, s * (0.7 + rnd() * 0.7), s); o.updateMatrix(); im.setMatrixAt(k, o.matrix); c.set('#9ab354').offsetHSL((rnd() - 0.5) * 0.06, (rnd() - 0.5) * 0.1, (rnd() - 0.5) * 0.12); im.setColorAt(k, c); k++; }
    im.count = k; this.scene.add(im); this.grassIM = im; this.grassN = k;
  }
  flowers() {
    // primulas and small rhododendron bushes: summer colour on the meadow
    const g = new T.IcosahedronGeometry(0.5, 0); const m = new T.MeshLambertMaterial({ flatShading: true });
    const N = 240, im = new T.InstancedMesh(g, m, N), o = new T.Object3D(), c = new Color(); const cols = ['#e86aa0', '#f2c94c', '#c66fd8', '#ffffff', '#e0577a']; let k = 0;
    for (let i = 0; i < 2000 && k < N; i++) { const x = (rnd() - 0.5) * 110, z = 55 - rnd() * 150; if (Math.abs(x) > 44 || streamDist(x, z) < 2 || this.nearSpot(x, z, 5)) continue; const bush = rnd() < 0.18; const s = bush ? 0.6 + rnd() * 0.7 : 0.08 + rnd() * 0.06;
      o.position.set(x, ground(x, z) + s * 0.4, z); o.rotation.set(0, rnd() * 3, 0); o.scale.set(s * 1.3, s, s * 1.3); o.updateMatrix(); im.setMatrixAt(k, o.matrix); c.set(bush ? '#4f6b34' : cols[k % cols.length]); im.setColorAt(k, c); k++;
      if (bush) for (let j = 0; j < 4 && k < N; j++) { const a = j * 1.6 + rnd(), r = s * 0.7; o.position.set(x + Math.cos(a) * r, ground(x, z) + s * (0.55 + rnd() * 0.3), z + Math.sin(a) * r); o.scale.setScalar(0.16 + rnd() * 0.08); o.updateMatrix(); im.setMatrixAt(k, o.matrix); c.set(rnd() < 0.5 ? '#e0577a' : '#f08aa8'); im.setColorAt(k, c); k++; } }
    im.count = k; this.scene.add(im);
  }
  props() {
    const add = (mesh, x, z, dy = 0) => { mesh.position.set(x, ground(x, z) + dy, z); mesh.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.userData.bake = true; } }); this.scene.add(mesh); return mesh; };
    const lam = (c) => new T.MeshLambertMaterial({ color: c, flatShading: true });
    this.colliders.push([SPOTS.hut[0] - 3.5, SPOTS.hut[1] - 3.2, 3.0]);
    // prayer flag lines (station 3 and around): poles + strings of coloured flags that flutter
    const flagCols = ['#2f6fd0', '#ffffff', '#d23b2e', '#2f9a5e', '#f2c94c'];
    const flagGeo = new T.PlaneGeometry(0.42, 0.52, 2, 1); flagGeo.translate(0.21, -0.26, 0);
    const fm = windy(new T.MeshLambertMaterial({ side: T.DoubleSide }), 0.0, this.time);
    fm.onBeforeCompile = s => { s.uniforms.uTime = this.time; s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 wp = instanceMatrix * vec4(0.0,0.0,0.0,1.0); float k = position.x / 0.42; transformed.z += sin(uTime * 6.0 + wp.x * 1.3 + wp.z + k * 3.0) * 0.12 * k; transformed.y += cos(uTime * 4.0 + wp.x) * 0.04 * k;`); };
    const lines = [[[-15, -5], [-7, 1]], [[-7, 1], [-4, -7]], [[11, -19], [19, -13]], [[-11, 38], [-7, 46]], [[-9, -32], [-1, -28]], [[22, 12], [26, 4]]];
    const N = lines.length * 22, im = new T.InstancedMesh(flagGeo, fm, N), o = new T.Object3D(), c = new Color(); let k = 0; const poles = [];
    for (const [[ax, az], [bx, bz]] of lines) { const ha = ground(ax, az) + 3.6, hb = ground(bx, bz) + 3.6; poles.push([ax, az], [bx, bz]); const d = Math.hypot(bx - ax, bz - az), n = Math.floor(d / 0.48);
      for (let i = 1; i < n; i++) { const t = i / n, x = mix(ax, bx, t), z = mix(az, bz, t), y = mix(ha, hb, t) - Math.sin(t * Math.PI) * 0.9; o.position.set(x, y, z); o.rotation.set(0, -Math.atan2(bz - az, bx - ax), 0); o.updateMatrix(); im.setMatrixAt(k, o.matrix); c.set(flagCols[i % 5]); im.setColorAt(k, c); k++; } }
    im.count = k; this.scene.add(im);
    for (const [x, z] of poles) { const p = new T.Mesh(new T.CylinderGeometry(0.06, 0.08, 3.8, 5), lam('#6b4a2e')); add(p, x, z, 1.9); }
    // a rock shelter at the flags (station 3): two big boulders and a stone slab
    this.colliders.push([SPOTS.flags[0] - 4.5, SPOTS.flags[1] - 2, 2.2]);
    // the mani wall (station 4): a long low wall of carved stones
    { const [x, z] = SPOTS.mani; const g = new T.Group(); for (let i = 0; i < 14; i++) { const s = new T.Mesh(new T.BoxGeometry(0.9 + rnd() * 0.4, 0.5 + rnd() * 0.3, 0.9), lam(rnd() < 0.3 ? '#a79f92' : '#8d877d')); s.position.set(i * 0.75 - 5, 0.3 + (i % 3) * 0.05, rnd() * 0.15); s.rotation.y = (rnd() - 0.5) * 0.2; g.add(s);
      if (i % 2) { const t = new T.Mesh(new T.BoxGeometry(0.7, 0.45, 0.06), lam('#d9cfb8')); t.position.set(i * 0.75 - 5, 0.95, 0.3); t.rotation.x = -0.3; g.add(t); } }
      add(g, x, z - 3.4); g.rotation.y = -0.1; this.colliders.push([x - 3, z - 3.4, 1.4], [x, z - 3.4, 1.4], [x + 3, z - 3.4, 1.4]); }
    for (const [x, z, r] of [[SPOTS.tent[0] - 3, SPOTS.tent[1] - 3.5, 2.8], [-4, -82, 3], [7, -84, 2.6], [13, -78, 2.4]]) this.colliders.push([x, z, r]);
    // butter-lamp glow at the tent doors and a fire between them (they light up at the end)
    this.campGlow = []; const gm = new T.MeshBasicMaterial({ map: this.dot, color: '#ffb35a', transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false });
    for (const [x, z, s] of [[-4, -79.4, 2.2], [7, -81.8, 1.8], [13, -76.2, 1.6], [3, -78.5, 3.2]]) { const m = new T.Mesh(new T.PlaneGeometry(1, 1), gm); m.position.set(x, this.surface(x, z) + 0.6, z); m.scale.setScalar(s); m.userData.base = s; this.scene.add(m); this.campGlow.push(m); }
    { const fire = new T.Group(); for (let i = 0; i < 5; i++) { const l = new T.Mesh(new T.CylinderGeometry(0.05, 0.06, 0.8, 5), lam('#5a3a24')); l.rotation.set(Math.PI / 2, i * 1.2, 0); l.position.y = 0.06; fire.add(l); } fire.position.set(3, this.surface(3, -78.5), -78.5); fire.children.forEach(m => { m.userData.bake = true; }); this.scene.add(fire); }
    this.colliders.push([-3, 50, 1.2]);
  }
  // Small life: butterflies fluttering over the flowers and pollen drifting in the light (fade away in thick fog).
  life() {
    const wing = new T.PlaneGeometry(0.11, 0.08); wing.translate(0.055, 0, 0); const cols = ['#ffffff', '#ffd23f', '#ff9a3c', '#9ad1ff'];
    const m = new T.MeshBasicMaterial({ color: '#ffffff', side: T.DoubleSide, transparent: true, opacity: 0.95 }); this.flies = new T.InstancedMesh(wing, m, 32); this.flies.frustumCulled = false; this.scene.add(this.flies);
    this.fly = []; for (let i = 0; i < 16; i++) { this.fly.push({ x: (rnd() - 0.5) * 20, z: (rnd() - 0.5) * 20, y: 0.6 + rnd() * 0.8, a: rnd() * 6, s: 0.6 + rnd() * 0.8, ph: rnd() * 6 }); const c = new Color(cols[i % 4]); this.flies.setColorAt(i * 2, c); this.flies.setColorAt(i * 2 + 1, c); }
    const N = 220, pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) pos.set([(rnd() - 0.5) * 30, rnd() * 6, (rnd() - 0.5) * 30], i * 3);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
    this.pollenU = { uTime: this.time, uCam: { value: new Vector3() }, uA: { value: 1 }, map: { value: this.dot } };
    this.pollen = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: this.pollenU,
      vertexShader: 'uniform float uTime; uniform vec3 uCam; varying float vA; void main(){ vec3 p = position; p.x += sin(uTime * 0.3 + p.z) * 1.5 + uTime * 0.25; p.y += sin(uTime * 0.5 + p.x) * 0.4; p.xz = mod(p.xz - uCam.xz + 15.0, 30.0) - 15.0 + uCam.xz; p.y = mod(p.y, 6.0) + uCam.y - 5.0; vec4 mv = viewMatrix * vec4(p, 1.0); vA = smoothstep(1.0, 4.0, -mv.z) * (1.0 - smoothstep(14.0, 24.0, -mv.z)); gl_PointSize = 90.0 / -mv.z; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform sampler2D map; uniform float uA; varying float vA; void main(){ float a = texture2D(map, gl_PointCoord).a * vA * uA * 0.7; gl_FragColor = vec4(vec3(1.0, 0.95, 0.8) * a, a); }' }));
    this.pollen.frustumCulled = false; this.scene.add(this.pollen);
  }
  updateLife(dt) {
    const c = this.cam.follow ? this.cam.follow.pos : this.cam.look, o = new T.Object3D(), t = this.time.value, clear = 1 - smooth(0.3, 0.7, this.fogLevel);
    this.pollenU.uCam.value.copy(this.camera.position); this.pollenU.uA.value = clear * 0.9 + 0.1; this.flies.visible = clear > 0.05 && !this.closeUp;
    this.fly.forEach((b, i) => { b.a += (Math.sin(t * 0.7 + b.ph) * 1.4) * dt; b.x += Math.cos(b.a) * b.s * dt; b.z += Math.sin(b.a) * b.s * dt; if (Math.hypot(b.x - c.x, b.z - c.z) > 14) { b.x = c.x + (rnd() - 0.5) * 16; b.z = c.z - rnd() * 12; }
      const y = ground(b.x, b.z) + b.y + Math.sin(t * 2 + b.ph) * 0.15, flap = Math.sin(t * 22 + b.ph) * 1.1;
      for (const side of [0, 1]) { o.position.set(b.x, y, b.z); o.rotation.set(0, -b.a, 0); o.rotateX(side ? Math.PI - flap : flap); o.scale.setScalar(clear); o.updateMatrix(); this.flies.setMatrixAt(i * 2 + side, o.matrix); } });
    this.flies.instanceMatrix.needsUpdate = true;
  }
  fogWisps() {
    // big soft billboards that drift around the player; their opacity follows the fog level
    const N = 34; this.wispU = { uTime: this.time, uFogAmt: { value: 0 }, map: { value: softDot(128, 0) }, uCol: { value: new Color('#eef2f3') } };
    const g = new T.PlaneGeometry(1, 1); const im = new T.InstancedMesh(g, null, N);
    im.material = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.wispU, vertexShader: `uniform float uTime; varying vec2 vUv; varying float vA;
      void main(){ vUv = uv; vec4 c = instanceMatrix * vec4(0.0,0.0,0.0,1.0); float s = length(instanceMatrix[0].xyz);
        c.x += sin(uTime * 0.05 + c.z * 0.1) * 6.0 + uTime * 0.6; c.x = mod(c.x + 60.0, 120.0) - 60.0 + cameraPosition.x; c.z = mod(c.z - cameraPosition.z + 60.0, 120.0) - 60.0 + cameraPosition.z;
        vec4 mv = viewMatrix * vec4(c.xyz, 1.0); mv.xy += position.xy * vec2(s, s * 0.45); vA = smoothstep(4.0, 18.0, -mv.z) * (1.0 - smoothstep(60.0, 90.0, -mv.z)); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform sampler2D map; uniform float uFogAmt; uniform vec3 uCol; varying vec2 vUv; varying float vA; void main(){ float a = texture2D(map, vUv).a * vA * uFogAmt * 0.55; gl_FragColor = vec4(uCol, a); }` });
    const o = new T.Object3D(); for (let i = 0; i < N; i++) { o.position.set((rnd() - 0.5) * 120, 1 + rnd() * 6, (rnd() - 0.5) * 120); o.scale.setScalar(18 + rnd() * 26); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
    im.frustumCulled = false; im.renderOrder = 5; this.scene.add(im); this.wisps = im;
  }
  dustPuffs() {
    // footstep puffs: a small pool of fading discs
    this.puffMat = new T.MeshBasicMaterial({ map: this.dot, color: '#efe6d2', transparent: true, depthWrite: false, opacity: 0 });
    for (let i = 0; i < 10; i++) { const m = new T.Mesh(new T.PlaneGeometry(1, 1), this.puffMat.clone()); m.visible = false; this.scene.add(m); this.puffs.push({ m, t: 1 }); }
    // tap marker: a ring on the ground
    this.marker = new T.Mesh(new T.RingGeometry(0.55, 0.75, 32), new T.MeshBasicMaterial({ color: '#ffe6b0', transparent: true, opacity: 0, depthWrite: false })); this.marker.rotation.x = -Math.PI / 2; this.scene.add(this.marker); this.markT = 1;
  }
  step(a) { const p = this.puffs.find(p => p.t >= 1); if (!p) return; p.t = 0; p.m.visible = true; p.m.position.set(a.pos.x + (rnd() - 0.5) * 0.3, a.pos.y + 0.15, a.pos.z + 0.1); }
  beacon() {
    // a column of warm light over the next place to go: visible through fog (it ignores fog)
    const g = new T.CylinderGeometry(0.35, 1.1, 40, 16, 1, true); g.translate(0, 20, 0);
    this.beam = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { uTime: this.time, uA: { value: 0.0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform float uTime, uA; varying vec2 vUv; void main(){ float a = (1.0 - vUv.y) * (0.55 + 0.45 * sin(uTime * 2.0 + vUv.y * 6.0)) * uA; a *= smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x) + 0.35; gl_FragColor = vec4(1.0, 0.78, 0.4, a * 0.42); }' }));
    this.beam.renderOrder = 6; this.beam.visible = false; this.scene.add(this.beam);
    this.ring = new T.Mesh(new T.RingGeometry(1.5, 2.0, 40), new T.MeshBasicMaterial({ color: '#ffe3a0', transparent: true, opacity: 0.8, depthWrite: false, depthTest: false, fog: false })); this.ring.rotation.x = -Math.PI / 2; this.ring.visible = false; this.ring.renderOrder = 3; this.scene.add(this.ring);
  }
  showBeacon(spot) { if (!spot) { this.beam.visible = this.ring.visible = false; this.beaconAt = null; return; } const [x, z] = spot; this.beaconAt = [x, z]; const y = this.surface(x, z); this.beam.position.set(x, y, z); this.ring.position.set(x, y + 0.06, z); this.beam.visible = this.ring.visible = true; }

  // ---------- painted panorama of the snow range to the north (a curved backdrop) ----------
  addPanorama(tex, aspect) {
    const R = 620, arc = Math.PI * 1.15, H = R * arc / aspect * 0.6; const mk = (start) => { const g = new T.CylinderGeometry(R, R, H, 64, 1, true, start, Math.PI); g.translate(0, H / 2 - H * 0.2, 0); return g; }; const g = mk(Math.PI / 2); const g2 = mk(-Math.PI / 2);
    this.panoU = { map: { value: tex }, uHaze: { value: 0 }, uFogCol: { value: new Color() }, uWarm: this.skyU.uWarm };
    const m = new T.ShaderMaterial({ uniforms: this.panoU, transparent: true, depthWrite: false, side: T.BackSide, fog: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform sampler2D map; uniform float uHaze, uWarm; uniform vec3 uFogCol; varying vec2 vUv;
        void main(){ vec4 c = texture2D(map, vec2(1.0 - vUv.x, vUv.y)); float edge = 0.55 + 0.45 * smoothstep(0.0, 0.1, vUv.x) * smoothstep(1.0, 0.9, vUv.x);
          vec3 col = mix(c.rgb, c.rgb * vec3(1.12, 0.92, 0.8) + vec3(0.06, 0.02, 0.0), uWarm * 0.7); col = mix(col, uFogCol, uHaze);
          gl_FragColor = vec4(col * 1.2, c.a * edge * (1.0 - smoothstep(0.75, 1.0, uHaze)));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    if (this.waterU) { this.waterU.uPano.value = tex; this.waterU.uPanoOn.value = 1; this.waterU.uHaze = this.panoU.uHaze; this.waterU.uHazeCol = this.panoU.uFogCol; this.stream.material.uniforms.uHaze = this.panoU.uHaze; this.stream.material.uniforms.uHazeCol = this.panoU.uFogCol; this.lake.material.uniforms.uHaze = this.panoU.uHaze; this.lake.material.uniforms.uHazeCol = this.panoU.uFogCol; }
    this.pano = new T.Mesh(g, m); this.pano.renderOrder = -1; this.pano.frustumCulled = false; this.scene.add(this.pano); const p2 = new T.Mesh(g2, m); p2.renderOrder = -1; p2.frustumCulled = false; this.scene.add(p2); if (this.peaks) this.peaks.visible = false;
  }
  // ---------- painted 2D props standing in the 3D world (always turned to face the camera) ----------
  // cells: [{x, y, w, h}] in 0..1 of the atlas; items: [{c: cellIndex, x, z, h, sway}]
  addPainted(tex, cells, items) {
    const g = new T.PlaneGeometry(1, 1); g.translate(0, 0.5, 0); const ig = new T.InstancedBufferGeometry().copy(g); ig.instanceCount = items.length;
    const aUv = new Float32Array(items.length * 4), aPos = new Float32Array(items.length * 3), aSize = new Float32Array(items.length * 3);
    items.forEach((it, i) => { const c = cells[it.c]; aUv.set([c.x, c.y, c.w, c.h], i * 4); const y = this.surface(it.x, it.z) - 0.08 * it.h; aPos.set([it.x, y, it.z], i * 3); aSize.set([it.h * (c.w / c.h) * (c.ar || 1), it.h, it.sway || 0], i * 3); if (it.solid) this.colliders.push([it.x, it.z, it.solid]); });
    ig.setAttribute('aUv', new T.InstancedBufferAttribute(aUv, 4)); ig.setAttribute('aPos', new T.InstancedBufferAttribute(aPos, 3)); ig.setAttribute('aSize', new T.InstancedBufferAttribute(aSize, 3));
    const u = { map: { value: tex }, uTime: this.time, uTint: { value: new Color(1, 1, 1) }, uClear: CLEAR };
    const m = fogShader({ uniforms: u, vertex: `attribute vec4 aUv; attribute vec3 aPos, aSize; uniform float uTime; uniform vec3 uClear; varying vec2 vUv; varying float vShade, vFade;
      void main(){ vUv = aUv.xy + uv * aUv.zw; vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); right = normalize(vec3(right.x, 0.0, right.z));
        // close-ups: nothing painted may stand near the experiment (it would fill the lens)
        float keep = 1.0; if (uClear.z > 0.0) keep = step(uClear.z * 2.0 + 3.5, distance(aPos.xz, uClear.xy));
        // fade out cut-outs the camera is about to brush past
        vFade = smoothstep(1.4, 3.4, distance(cameraPosition.xz, aPos.xz));
        float sw = sin(uTime * 1.6 + aPos.x * 0.7 + aPos.z) * aSize.z * uv.y * uv.y; vec3 p = aPos + (right * ((position.x) * aSize.x + sw) + vec3(0.0, position.y * aSize.y, 0.0)) * keep;
        vShade = 0.86 + 0.14 * uv.y; vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        // depth bias toward the camera by the prop's own radius, so a slope in front never slices the cut-out
        vec4 mb = mv; mb.xyz += normalize(-mv.xyz) * min(aSize.x * 0.5, 1.2); vec4 cb = projectionMatrix * mb; gl_Position.z = cb.z / cb.w * gl_Position.w;
        #ifdef USE_FOG
          vFogDepth = -mv.z;
        #endif
      }`, fragment: `uniform sampler2D map; uniform vec3 uTint; varying vec2 vUv; varying float vShade, vFade;
      void main(){ vec4 c = texture2D(map, vUv); if (c.a < 0.5) discard;
        if (vFade < 0.999 && fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453) > vFade) discard;
        float sp = max(0.0, min(c.r, c.b) - c.g) * (1.0 - smoothstep(0.5, 0.95, c.a)); c.rb -= sp;
        gl_FragColor = vec4(c.rgb * uTint * vShade * 1.18, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` });
    const mesh = new T.Mesh(ig, m); mesh.frustumCulled = false; this.scene.add(mesh); this.painted = (this.painted || []).concat(mesh); this.paintedU = u;
    // a soft contact shadow under each prop
    const sh = new T.InstancedMesh(new T.CircleGeometry(0.5, 16).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: this.dot, color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false }), items.length); const o = new T.Object3D();
    sh.material.onBeforeCompile = s => { s.uniforms.uClear = CLEAR; s.vertexShader = 'uniform vec3 uClear;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec4 b0 = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); if (uClear.z > 0.0 && distance(b0.xz, uClear.xy) < uClear.z * 2.0 + 3.5) transformed *= 0.0; }`); };
    items.forEach((it, i) => { const c = cells[it.c]; const w = it.h * (c.w / c.h) * (c.ar || 1); o.position.set(it.x, this.surface(it.x, it.z) + 0.04, it.z); o.scale.set(w * 1.1, 1, Math.max(0.5, w * 0.4)); o.updateMatrix(); sh.setMatrixAt(i, o.matrix); }); this.scene.add(sh);
    return mesh;
  }
  // Dress the meadow with painted cut-outs: huts, tents, chorten, cairns along the trail, boulders, bushes and flowers.
  dressMeadow(tex, cells, P) {
    let sd = 21; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); const items = [];
    items.push({ c: P.hut, x: SPOTS.hut[0] - 3.5, z: SPOTS.hut[1] - 3.4, h: 4.2 }, { c: P.tent, x: SPOTS.tent[0] - 3, z: SPOTS.tent[1] - 3.6, h: 3.4 }, { c: P.chorten, x: -3, z: 50, h: 3.4 });
    for (const [x, z, h] of [[-4, -82, 3.6], [7, -84, 3.1], [13, -78, 2.8]]) items.push({ c: P.tent, x, z, h });
    const ok = (x, z, gap) => !this.nearSpot(x, z, gap) && streamDist(x, z) > 2.4 && trailDist(x, z) > 2.2 && Math.abs(x - Math.sin(z * 0.02) * 6) < 44 && (z - SPOTS.lake[1]) ** 2 / 400 + (x - SPOTS.lake[0]) ** 2 / 900 > 1.3;
    const kinds = [[P.rhodo, 1.4, 0.5, 0.05], [P.rhodo, 1.1, 0.4, 0.05], [P.juniper, 0.8, 0.4, 0.04], [P.grass, 1.0, 0.5, 0.12], [P.grass, 0.8, 0.4, 0.12], [P.primula, 0.45, 0.2, 0.03], [P.primula, 0.4, 0.2, 0.03]];
    for (let i = 0; i < 1400 && items.length < 200; i++) { const x = (r() - 0.5) * 100, z = 54 - r() * 150; if (!ok(x, z, 5)) continue; const [c, h, v, sway] = kinds[i % kinds.length]; items.push({ c, x, z, h: h + r() * v, sway }); }
    // flowers and bushes hugging the trail edges (they make the path read as a path)
    for (let i = 0; i < 400 && items.length < 270; i++) { const k = (r() * (TRAIL.length - 1)) | 0, t = r(); const [ax, az] = TRAIL[k], [bx, bz] = TRAIL[k + 1]; const sx = Math.sign(r() - 0.5), dx = bz - az, dz = -(bx - ax), dl = Math.hypot(dx, dz) || 1; const x = ax + (bx - ax) * t + dx / dl * sx * (2.3 + r() * 1.5), z = az + (bz - az) * t + dz / dl * sx * (2.3 + r() * 1.5); if (this.nearSpot(x, z, 4.5) || streamDist(x, z) < 2) continue; items.push({ c: [P.primula, P.grass, P.rhodo, P.grass][i % 4], x, z, h: [0.45, 0.9, 1.0, 0.8][i % 4] + r() * 0.3, sway: [0.03, 0.1, 0.04, 0.1][i % 4] }); }
    items.sort((a, b) => a.z - b.z); return this.addPainted(tex, cells, items);
  }
  // ---------- guide trail: a glowing ribbon of chevrons on the ground, from Pema to the next stop ----------
  guide(from, to) {
    if (!this.guideMesh) { const n = 90, pos = new Float32Array((n + 1) * 2 * 3), uv = new Float32Array((n + 1) * 2 * 2), idx = []; for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx); this.guideN = n;
      this.guideMesh = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uTime: this.time, uLen: { value: 1 }, uShow: { value: 0 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: `uniform float uTime, uLen, uShow; varying vec2 vUv;
          void main(){ float d = vUv.y; float across = abs(vUv.x - 0.5) * 2.0; float chev = fract(d * 0.9 - across * 0.35 - uTime * 1.3); float c = smoothstep(0.0, 0.12, chev) * smoothstep(0.42, 0.18, chev);
            float core = 1.0 - smoothstep(0.55, 1.0, across); float fadeStart = smoothstep(0.6, 2.2, d); float fadeEnd = smoothstep(uLen, uLen - 2.5, d); float fadeFar = 1.0 - smoothstep(26.0, 40.0, d);
            float reveal = step(d, uShow * uLen + 0.01);
            float a = (core * 0.22 + c * core * 0.85) * fadeStart * fadeEnd * fadeFar * reveal; gl_FragColor = vec4(vec3(1.0, 0.82, 0.42) * a, a); }` }));
      this.guideMesh.renderOrder = 4; this.guideMesh.frustumCulled = false; this.scene.add(this.guideMesh); }
    if (!to) { this.guideMesh.visible = false; return; } this.guideMesh.visible = true;
    // the route: straight to the goal, or over the bridge if the stream is in the way
    const [ax, az] = from, [bx, bz] = to; let pts = [[ax, az], [bx, bz]];
    if (crossesStream(ax, az, bx, bz)) { const ca = Math.cos(BRIDGE.a), sa = Math.sin(BRIDGE.a), h = BRIDGE.len / 2 + 0.6; const e1 = [BRIDGE.x + ca * h, BRIDGE.z + sa * h], e2 = [BRIDGE.x - ca * h, BRIDGE.z - sa * h]; const near = Math.hypot(e1[0] - ax, e1[1] - az) < Math.hypot(e2[0] - ax, e2[1] - az) ? [e1, e2] : [e2, e1]; pts = [[ax, az], near[0], near[1], [bx, bz]]; }
    const seg = []; let tot = 0; for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); seg.push(l); tot += l; }
    const at = d => { for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const t = seg[i] ? Math.min(1, d / seg[i]) : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; } d -= seg[i]; } };
    const n = this.guideN, P = this.guideMesh.geometry.attributes.position, U = this.guideMesh.geometry.attributes.uv; let acc = 0;
    for (let i = 0; i <= n; i++) { const d = tot * i / n, [x, z] = at(d), [x2, z2] = at(Math.min(tot, d + 0.3)); let dx = x2 - x, dz = z2 - z; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl; acc = d; const w = 0.55;
      for (const sd of [-1, 1]) { const vx = x - dz * w * sd, vz = z + dx * w * sd; P.setXYZ(i * 2 + (sd > 0 ? 1 : 0), vx, Math.max(this.surfaceFast(vx, vz), this.walkY(vx, vz) + 0.1) + 0.07, vz); U.setXY(i * 2 + (sd > 0 ? 1 : 0), sd > 0 ? 1 : 0, acc); } }
    P.needsUpdate = U.needsUpdate = true; this.guideMesh.material.uniforms.uLen.value = acc; this.guideMesh.geometry.computeBoundingSphere();
  }
  // ground height of the drawn mesh, interpolated over its triangle grid (cheap; used by the guide trail)
  surfaceFast(x, z) { return ground(x, z) + 0.12; }
  // ---------- characters ----------
  addActor(sheets, h) { const a = new Actor(this, sheets, h); return a; }
  // Yaks: painted side-view cut-outs (standing / grazing) that wander slowly around the meadow.
  addYaks(tex, cells, spots) {
    this.yaks = spots.map(([x, z], i) => { const c = cells[i % cells.length]; const y = new Actor(this, { idle: { tex, cols: 2, rows: 2, frames: 4, fw: c.fw, fh: c.fh, facing: 'right' } }, c.h || 1.35);
      y.base = c.frame; y.frame = c.frame; y.applyFrame = function () { const f = this.frame; this.uni.uOff.value.set((f % 2) / 2, 1 - (Math.floor(f / 2) + 1) / 2); this.uni.uFlip.value = this.flip ? 1 : 0; };
      y.setAnim('idle'); y.frame = c.frame; y.applyFrame(); y.place(x, z); y.speed = 0.6; y.home = [x, z]; y.timer = 2 + Math.random() * 6; y.isYak = true; y.mesh.scale.set(1, 1, 1);
      y.update = function (dt) { this.timer -= dt; if (this.timer < 0) { this.timer = 5 + Math.random() * 9; if (Math.random() < 0.5) { const a = Math.random() * 6.3, r = Math.random() * 6; this.path = new Vector3(this.home[0] + Math.cos(a) * r, 0, this.home[1] + Math.sin(a) * r); } this.frame = this.base + (Math.random() < 0.6 ? 1 : 0); this.applyFrame(); }
        if (this.path) { const dx = this.path.x - this.pos.x, dz = this.path.z - this.pos.z, d = Math.hypot(dx, dz); if (d < 0.2) this.path = null; else { this.pos.x += dx / d * this.speed * dt; this.pos.z += dz / d * this.speed * dt; this.pos.y = ground(this.pos.x, this.pos.z); if (Math.abs(dx) > 0.05) { this.flip = dx < 0; } this.frame = this.base; this.applyFrame(); } }
        this.mesh.position.copy(this.pos); this.mesh.position.y += Math.sin(this.world.time.value * 1.3 + this.home[0]) * 0.01; this.shadow.position.set(this.pos.x, this.pos.y + 0.03, this.pos.z); };
      y.shadow.scale.set(2.6, 0.9, 1); this.colliders.push([x, z, 0.1]); return y; });
    this.actors = (this.actors || []).concat(this.yaks);
  }
  // The stream can't be waded: walkers are kept 1.9 m from its centre line.
  keepOutOfStream(x, z) { let best = 1e9, bx = 0, bz = 0; for (let i = 0; i < STREAM.length - 1; i++) { const [ax, az] = STREAM[i], [cx, cz] = STREAM[i + 1]; const dx = cx - ax, dz = cz - az; const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz); if (d < best) { best = d; bx = px; bz = pz; } }
    if (best >= 1.9 || best < 1e-4 || Math.hypot(x - BRIDGE.x, z - BRIDGE.z) < 3.0) return [x, z]; return [bx + (x - bx) / best * 1.9, bz + (z - bz) / best * 1.9]; }
  // Height to stand at: the ground, or the bridge deck over the stream.
  walkY(x, z) { const g = ground(x, z); const dx = x - BRIDGE.x, dz = z - BRIDGE.z, ca = Math.cos(BRIDGE.a), sa = Math.sin(BRIDGE.a); const along = dx * ca + dz * sa, across = -dx * sa + dz * ca;
    if (Math.abs(along) < BRIDGE.len / 2 && Math.abs(across) < 1.1) return Math.max(g, this.deckY + Math.sin((along / BRIDGE.len + 0.5) * Math.PI) * 0.18); return g; }
  bridge() { const g = new T.Group(), wood = new T.MeshLambertMaterial({ map: rockTex(), color: '#8a5a34' }), dark = new T.MeshLambertMaterial({ color: '#5a3a22' });
    const ends = [ground(BRIDGE.x + Math.cos(BRIDGE.a) * BRIDGE.len / 2, BRIDGE.z + Math.sin(BRIDGE.a) * BRIDGE.len / 2), ground(BRIDGE.x - Math.cos(BRIDGE.a) * BRIDGE.len / 2, BRIDGE.z - Math.sin(BRIDGE.a) * BRIDGE.len / 2)]; this.deckY = Math.max(...ends) + 0.06;
    for (let i = 0; i < 16; i++) { const t = i / 15 - 0.5, p = new T.Mesh(new T.BoxGeometry(0.34, 0.07, 1.9), wood); p.position.set(t * BRIDGE.len, Math.sin((t + 0.5) * Math.PI) * 0.18, (i % 3 - 1) * 0.02); p.rotation.y = (i % 2 ? 0.03 : -0.02); g.add(p); }
    for (const side of [-1, 1]) { for (let i = 0; i < 4; i++) { const t = i / 3 - 0.5, post = new T.Mesh(new T.CylinderGeometry(0.05, 0.06, 0.9, 6), dark); post.position.set(t * BRIDGE.len * 0.95, 0.4 + Math.sin((t + 0.5) * Math.PI) * 0.18, side * 0.95); g.add(post); }
      const rail = new T.Mesh(new T.BoxGeometry(BRIDGE.len * 0.98, 0.06, 0.06), dark); rail.position.set(0, 0.85, side * 0.95); g.add(rail); }
    g.position.set(BRIDGE.x, this.deckY, BRIDGE.z); g.rotation.y = -BRIDGE.a; g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.userData.bake = true; } }); this.scene.add(g); }
  // A walking route that uses the bridge when the stream is in the way.
  route(ax, az, bx, bz) { if (!crossesStream(ax, az, bx, bz)) return [[bx, bz]]; const ca = Math.cos(BRIDGE.a), sa = Math.sin(BRIDGE.a), h = BRIDGE.len / 2 + 0.6; const e1 = [BRIDGE.x + ca * h, BRIDGE.z + sa * h], e2 = [BRIDGE.x - ca * h, BRIDGE.z - sa * h]; return Math.hypot(e1[0] - ax, e1[1] - az) < Math.hypot(e2[0] - ax, e2[1] - az) ? [e1, e2, [bx, bz]] : [e2, e1, [bx, bz]]; }
  snapBehind(a) { const c = this.cam, fx = Math.sin(c.yaw), fz = -Math.cos(c.yaw), p = a.pos; this.camera.position.set(p.x - fx * c.dist, p.y + c.h, p.z - fz * c.dist); c.look.set(p.x + fx * 5.5, p.y + 1.0, p.z + fz * 5.5); }
  collide(x, z, a) {
    if (!a || !a.isYak) [x, z] = this.keepOutOfStream(x, z); for (const [cx, cz, r] of this.colliders) { const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz), rr = r + 0.4; if (d < rr && d > 0.001) { x = cx + dx / d * rr; z = cz + dz / d * rr; } }
    const bound = this.open ? 92 : 46; z = clamp(z, this.open ? -88 : -40, 56); const cx = Math.sin(z * 0.02) * 6; x = clamp(x, cx - 40, cx + 40); if (z < -bound) z = -bound; return [x, z]; }

  // ---------- fog ----------
  setFog(level, instant) { this.fogTarget = level; if (instant) this.fogLevel = level; }
  applyFog() { const f = this.fogLevel; const fog = this.scene.fog; fog.far = 30 + 920 * Math.pow(1 - f, 2.2); fog.near = fog.far * 0.04; fog.color.copy(this.fogCol).lerp(new Color('#dde2e3'), f); this.renderer.setClearColor(fog.color);
    if (this.closeUp) { fog.near = 1.2; fog.far = Math.max(fog.far, 7); }
    if (this.panoU) { this.panoU.uHaze.value = Math.min(1, 0.08 + smooth(0.12, 0.6, f) * 0.92); this.panoU.uFogCol.value.copy(fog.color); }
    if (this.paintedU) this.paintedU.uTint.value.setRGB(1, 1, 1).lerp(new Color(1.08, 0.9, 0.78), this.skyU.uWarm.value);
    const haze = Math.min(1, 0.22 + smooth(0.1, 0.55, f) * 0.78); this.peakMat.color.setScalar(1 - haze); this.peakMat.emissive.copy(fog.color).lerp(new Color('#aebfd6'), 1 - smooth(0.1, 0.55, f)).multiplyScalar(haze);
    this.skyU.uFog.value = f; this.skyU.uFogCol.value.copy(fog.color); this.wispU.uFogAmt.value = smooth(0.15, 0.7, f); this.wisps.visible = this.wispU.uFogAmt.value > 0.01 && this.quality < 3; this.sun.intensity = mix(2.1, 0.9, f); this.hemi.intensity = mix(1.35, 1.7, f); }

  // ---------- camera ----------
  followActor(a) { this.cam.follow = a; this.cam.mode = 'follow'; }
  shot(pos, look, dur = 1.6) { this.cam.mode = 'shot'; this.cam.shot = { p0: this.camera.position.clone(), l0: this.cam.look.clone(), p1: new Vector3(...pos), l1: new Vector3(...look), t: 0, dur }; return new Promise(r => { this.cam.shot.done = r; }); }
  updateCam(dt) {
    const c = this.cam; this.par.x += (this.par.tx - this.par.x) * Math.min(1, dt * 3); this.par.y += (this.par.ty - this.par.y) * Math.min(1, dt * 3);
    if (c.mode === 'follow' && c.follow) {
      // Over-the-shoulder chase camera (third person, like GTA): it swings round behind Pema as she turns.
      const a = c.follow; if (a.moving && a.dir) { const fw = a.dir[0] * Math.sin(c.yaw) - a.dir[1] * Math.cos(c.yaw); if (fw > -0.35) { const want = Math.atan2(a.dir[0], -a.dir[1]); let d = want - c.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); c.yaw += d * Math.min(1, dt * 2.0); } }
      if (c.turn) { c.yaw += c.turn * dt; }
      const p = a.pos, fx = Math.sin(c.yaw), fz = -Math.cos(c.yaw); const back = new Vector3(p.x - fx * c.dist, 0, p.z - fz * c.dist); back.y = Math.max(p.y, ground(back.x, back.z) + 0.6) + c.h;
      this.camera.position.lerp(back, Math.min(1, dt * 3.2)); c.look.lerp(new Vector3(p.x + fx * 5.5, p.y + 1.0, p.z + fz * 5.5), Math.min(1, dt * 4)); }
    else if (c.mode === 'shot' && c.shot) { const s = c.shot; s.t = Math.min(1, s.t + dt / s.dur); const e = s.t < 0.5 ? 4 * s.t ** 3 : 1 - (-2 * s.t + 2) ** 3 / 2; this.camera.position.lerpVectors(s.p0, s.p1, e); c.look.lerpVectors(s.l0, s.l1, e); if (s.t >= 1 && s.done) { const d = s.done; s.done = null; d(); }
      if (s.t >= 1) { this.camera.position.x += this.par.x * 0.25; this.camera.position.y -= this.par.y * 0.15; } }
    this.camera.lookAt(c.look);
    const dx = c.look.x - this.camera.position.x, dz = c.look.z - this.camera.position.z, dl = Math.hypot(dx, dz) || 1; this.camF = [dx / dl, dz / dl];
  }
  // Screen position (percent of the stage) of a world point; null if behind the camera.
  screen(x, y, z) { const v = new Vector3(x, y, z).project(this.camera); if (v.z > 1) return null; return { x: (v.x + 1) * 50, y: (1 - v.y) * 50 }; }
  // Height of the drawn ground mesh (it is flat-shaded, so it can differ a little from ground()).
  surface(x, z) { const G = this.hg; if (!G) return ground(x, z); const fx0 = (x - G.x0) / G.st, fz0 = (z - G.z0) / G.st; const ix = Math.floor(fx0), iz = Math.floor(fz0);
    if (ix < 0 || iz < 0 || ix >= G.N || iz >= G.N) return ground(x, z); const fx = fx0 - ix, fz = fz0 - iz, W = G.N + 1, H = G.h;
    const a = H[ix + W * iz], b = H[ix + W * (iz + 1)], c = H[ix + 1 + W * (iz + 1)], d = H[ix + 1 + W * iz];
    return fx + fz <= 1 ? a + (d - a) * fx + (b - a) * fz : c + (b - c) * (1 - fx) + (d - c) * (1 - fz); }
  pickGround(nx, ny) { this.ray.setFromCamera(new T.Vector2(nx, ny), this.camera); const h = this.ray.intersectObject(this.ground, false)[0]; return h ? h.point : null; }
  tapMarker(p) { this.marker.position.set(p.x, p.y + 0.08, p.z); this.markT = 0; }

  frame(dt) {
    this.time.value += dt; if (this.fogLevel !== this.fogTarget) { this.fogLevel += clamp(this.fogTarget - this.fogLevel, -dt * 0.25, dt * 0.25); } this.applyFog();
    for (const c of this.clouds.children) { c.position.x += c.userData.v * dt; if (c.position.x > 500) c.position.x = -500; c.lookAt(this.camera.position); }
    for (const p of this.puffs) if (p.t < 1) { p.t = Math.min(1, p.t + dt * 1.6); const s = 0.3 + p.t * 0.7; p.m.scale.setScalar(s); p.m.position.y += dt * 0.3; p.m.material.opacity = (1 - p.t) * 0.5; p.m.lookAt(this.camera.position); if (p.t >= 1) p.m.visible = false; }
    if (this.markT < 1) { this.markT = Math.min(1, this.markT + dt * 1.4); const m = this.marker; m.scale.setScalar(0.6 + this.markT * 0.8); m.material.opacity = (1 - this.markT) * 0.9; }
    if (this.ring.visible) { const k = (this.time.value * 0.7) % 1; this.ring.scale.setScalar(0.8 + k * 0.6); this.ring.material.opacity = (1 - k) * 0.85; this.beam.material.uniforms.uA.value = 1; }
    for (const a of this.actors || []) a.update(dt);
    this.updateLife(dt);
    if (this.campGlow && this.campGlow[0].material.opacity > 0) this.campGlow.forEach((m, i) => { m.lookAt(this.camera.position); m.scale.setScalar(m.userData.base * (1 + Math.sin(this.time.value * 9 + i * 2) * 0.06 + Math.sin(this.time.value * 3.7 + i) * 0.05)); });
    this.updateCam(dt); this.skyMesh.position.copy(this.camera.position);
    { const f = this.cam.look; this.sun.position.set(f.x - 30, f.y + 45, f.z + 20); this.sun.target.position.set(f.x, f.y, f.z); }
    this.renderer.render(this.scene, this.camera);
  }
}
function mergeAll(list) { return T.mergeGeometries(list.map(g => { const n = g.index ? g.toNonIndexed() : g; if (!n.attributes.color) { const c = new Float32Array(n.attributes.position.count * 3).fill(1); n.setAttribute('color', new T.BufferAttribute(c, 3)); } if (n.attributes.uv) n.deleteAttribute('uv'); return n; }), false); }
