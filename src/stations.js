// The five places where Pema and Grandpa stop and experiment. Each one is a small, honest physics
// simulation laid out on the ground of the plateau:
//  1 Hut     – test objects: a magnet pulls only iron/steel things (force falls off fast with distance).
//  2 Stream  – iron sand clings at the ends; filings on paper line up along the field lines.
//  3 Flags   – a freely hanging magnet turns until its north pole points north; an iron peg stops anywhere.
//  4 Mani    – like poles push, unlike poles pull; repulsion finds the real magnet among two rods.
//  5 Tent    – stroke a needle to make it a magnet; floated on a cork it points north–south.
import * as T from '../vendor/three.min.js';
import { anim } from './tween.js';
import { SPOTS, ground } from './world.js';
import * as K from './kit.js';

const { Vector3 } = T;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const tween = (o, v) => new Promise(r => anim.to(o, { ...v, onComplete: r }));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NORTH = Math.PI / 2; // rotation.y that points local +x to world −z (north)
// Stop 5: the magnet is tilted by TILT so its north end's bottom corner (half a bar, 0.15 m, from the centre) is the only part touching.
const TILT = 0.6, REACH = { x: 0.15 * Math.cos(TILT), y: 0.15 * Math.sin(TILT) };

class Station {
  constructor(world, spot, off = [0, 3.2]) {
    this.world = world; const [sx, sz] = SPOTS[spot]; this.x = sx + off[0]; this.z = sz + off[1];
    let y = -1e9; for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI * 2, r = i ? 0.75 : 0; y = Math.max(y, world.surface(this.x + Math.cos(a) * r, this.z + Math.sin(a) * r)); } this.y = y;
    this.g = new T.Group(); this.g.position.set(this.x, this.y + 0.012, this.z); this.g.visible = false; world.scene.add(this.g); this.sfx = () => {};
    this.g.add(K.pad());
  }
  // World position of a local point (for DOM handles).
  at(x, y, z) { if (this._log) this._log.push([x, y, z]); const v = new Vector3(x, y, z).applyMatrix4(this.g.matrixWorld); return this.world.screen(v.x, v.y, v.z); }
  // The local point a handle (or set of rings) sits on: run its position function and average the points it asked for.
  pointOf(fn) { this._log = []; try { fn(); } catch (e) {} const L = this._log; this._log = null; if (!L.length) return null; return [0, 1, 2].map(i => L.reduce((a, p) => a + p[i], 0) / L.length); }
  // How far the camera leans in on an action (0 = not at all). Stations with far-off labels lean in less.
  get lean() { return 0.4; }
  shotFrom(back = 0.9, up = 0.78, look = [0, 0, -0.1]) { return [[this.x, this.y + up, this.z + back], [this.x + look[0], this.y + look[1], this.z + look[2]]]; }
  show(on) { this.g.visible = on; }
  update() {}
}

// ---------- 1. Which things does the magnet pull? ----------
export class Tester extends Station {
  constructor(world) {
    super(world, 'hut', [1.2, 3.3]); this.g.add(K.blanket(0.95, 0.62));
    this.magnet = K.barMagnet(); this.home = new Vector3(-0.33, 0.004, 0.12); this.magnet.position.copy(this.home); this.g.add(this.magnet);
    this.spot = new Vector3(0.06, 0.004, 0.12); this.piles = { yes: [], no: [] }; this.objs = [];
  }
  shot() { return this.shotFrom(0.92, 0.8, [0, -0.04, -0.12]); }
  pilePos(yes, i) { return new Vector3(yes ? -0.36 + (i % 2) * 0.15 : 0.16 + (i % 2) * 0.16, 0.004, -0.13 - Math.floor(i / 2) * 0.1); }
  // Put the object on the blanket, bring the magnet close, let the force decide. Resolves to true if pulled.
  async test(type) {
    const o = K.object3d(type); o.scale.setScalar(1.3); o.userData.r *= 1.3; // a bit bigger than life, so each thing reads on a phone
    o.position.copy(this.spot).add(new Vector3(0, 0.25, 0)); this.g.add(o); this.objs.push(o); this.sfx('tap');
    await tween(o.position, { y: this.spot.y, duration: 0.35, ease: 'bounce.out' });
    const m = this.magnet, r = o.userData.r; const mag = o.userData.magnetic;
    // the magnet slides in; a magnetic object feels a pull F ≈ k/d³ and moves once it beats friction
    const end = () => m.position.x + m.userData.len / 2; let pulled = false; const target = this.spot.x - r - 0.006;
    await new Promise(res => { let ov = 0; const tick = () => {
      const dt = 1 / 60; const atEnd = m.position.x + m.userData.len / 2 >= target; if (!atEnd) m.position.x += 0.2 * dt;
      const d = Math.max(0.001, (o.position.x - r) - end()); const F = mag ? 1.2e-5 / (d * d * d) : 0;
      if (F > 0.9) { ov += F * dt * 0.4; o.position.x -= Math.min(ov * dt, d); if ((o.position.x - r) - end() <= 0.0015) { o.position.x = end() + r; pulled = true; this.sfx('clack'); anim.ticker.remove(tick); res(); return; } }
      else if (atEnd) { anim.ticker.remove(tick); res(); }
    }; anim.ticker.add(tick); });
    if (!pulled) { await tween(m.position, { x: m.position.x + 0.01, duration: 0.12, yoyo: true, repeat: 3 }); }
    await sleep(500);
    // lift the magnet (with the object stuck to it, if pulled)
    if (pulled) { m.attach(o); await tween(m.position, { y: 0.12, duration: 0.4, ease: 'power2.out' }); await sleep(450); this.g.attach(o); }
    const pile = this.piles[pulled ? 'yes' : 'no']; const p = this.pilePos(pulled, pile.length); pile.push(o);
    await Promise.all([tween(o.position, { x: p.x, y: p.y, z: p.z, duration: 0.6, ease: 'power2.inOut' }), tween(m.position, { x: this.home.x, y: this.home.y, z: this.home.z, duration: 0.6, ease: 'power2.inOut' })]);
    return pulled;
  }
  reset() { for (const o of this.objs) this.g.remove(o); this.objs = []; this.piles = { yes: [], no: [] }; this.magnet.position.copy(this.home); }
}

// ---------- 2. Iron sand by the stream, then filings on paper ----------
// The magnet is treated as two point poles near its ends (+N, −S). In a plane through the magnet's
// axis, field lines are exactly the curves where cos(a1) − cos(a2) is constant (a = angle from the axis
// seen from each pole); filings chain up along them.
export class Sand extends Station {
  constructor(world) {
    super(world, 'stream', [-1.5, 2.2]);
    const sand = K.sandPatch(); sand.position.set(-0.22, 0.002, 0.04); this.g.add(sand);
    this.paper = K.sheet(0.5, 0.36, new T.MeshStandardMaterial({ color: '#f4eedf', roughness: 0.95, transparent: true, opacity: 0.93 })); this.paper.position.set(0.24, 0.052, 0.02); this.paper.visible = false; this.g.add(this.paper);
    // loose sand decoration: a few hundred dark grains on the sand patch
    this.loose = K.grains(2400, 0.0019); const o = new T.Object3D(); for (let i = 0; i < 2400; i++) { const a = Math.random() * 6.3, r = Math.sqrt(Math.random()); o.position.set(-0.22 + Math.cos(a) * r * 0.22, 0.004, 0.04 + Math.sin(a) * r * 0.15); o.rotation.set(0, Math.random() * 6, 0); o.updateMatrix(); this.loose.setMatrixAt(i, o.matrix); } this.loose.count = 2400; this.g.add(this.loose);
    this.magnet = K.barMagnet({ len: 0.3 }); this.magnet.position.set(-0.22, 0.12, 0.04); this.g.add(this.magnet);
    this.beard = K.grains(1100, 0.0042); this.magnet.add(this.beard);
    this.fil = K.grains(5200, 0.0026); this.fil.position.copy(this.paper.position); this.fil.position.y += 0.002; this.g.add(this.fil); this.F = [];
    this.stands = new T.Group(); this.g.add(this.stands);
  }
  shot() { return this.shotFrom(0.8, 0.74, [0.0, -0.04, -0.08]); }
  paperShot() { return [[this.x + 0.24, this.y + 0.52, this.z + 0.42], [this.x + 0.24, this.y, this.z - 0.02]]; }
  // Drag the magnet through the sand: grains grow from the poles along the field, a few lie in the middle.
  async dip() {
    const m = this.magnet; this.sfx('tap');
    await tween(m.position, { y: 0.006, duration: 0.45, ease: 'power2.in' });
    await tween(m.position, { x: -0.08, duration: 0.6, ease: 'sine.inOut' }); await tween(m.position, { x: -0.3, duration: 0.6, ease: 'sine.inOut' });
    this.grow(); this.sfx('sand');
    await tween(m.position, { x: -0.2, y: 0.17, duration: 0.7, ease: 'power2.out' });
    await tween(m.rotation, { x: -0.35, duration: 0.5, ease: 'power2.inOut' });
  }
  grow() {
    const L = this.magnet.userData.len, poles = [[L / 2 - 0.02, 1], [-L / 2 + 0.02, -1]], o = new T.Object3D(); let k = 0; const n = 1100;
    const B = (x, y) => { let bx = 0, by = 0; for (const [px, q] of poles) { const dx = x - px, dy = y, r = Math.hypot(dx, dy) + 1e-4; bx += q * dx / r ** 3; by += q * dy / r ** 3; } return [bx, by]; };
    for (let i = 0; i < n; i++) {
      const mid = Math.random() < 0.04; const ang = Math.random() * Math.PI * 2;
      if (mid) { o.position.set((Math.random() - 0.5) * L * 0.6, -0.001, (Math.random() - 0.5) * 0.06); o.rotation.set(0, Math.random() * 6, 0); }
      else { // start at the end face and walk outward along the field for a random length (a bristle)
        const [px, q] = poles[i % 2]; let x = px + q * 0.02, y = Math.cos(ang) * 0.028 * Math.random(), z = Math.sin(ang) * 0.034 * Math.random(); const steps = Math.floor(Math.pow(Math.random(), 1.6) * 9);
        for (let s = 0; s < steps; s++) { const r = Math.hypot(y, z) || 1e-4; const [bx, br] = B(x, r); const d = Math.hypot(bx, br); x += bx / d * 0.007 * q; const rr = r + br / d * 0.007 * q; y = y / r * rr; z = z / r * rr; }
        const r = Math.hypot(y, z) || 1e-4; const [bx, br] = B(x, r); o.position.set(x, 0.0225 + y, z); o.rotation.set(0, 0, 0); o.lookAt(new Vector3(x + bx * q, 0.0225 + y + (br * y / r) * q, z + (br * z / r) * q)); o.rotateY(Math.PI / 2);
      }
      o.updateMatrix(); this.beard.setMatrixAt(k++, o.matrix); }
    this.beard.count = k; this.beard.instanceMatrix.needsUpdate = true;
    anim.fromTo(this.beard.scale, { x: 0.2, y: 0.2, z: 0.2 }, { x: 1, y: 1, z: 1, duration: 0.6, ease: 'back.out(2)' });
  }
  // Clean the magnet and slide it under the paper.
  async underPaper() {
    const m = this.magnet; await tween(m.rotation, { x: 0, duration: 0.3 }); this.beard.count = 0;
    await tween(m.position, { x: 0.24, y: 0.004, z: 0.02, duration: 0.8, ease: 'power2.inOut' });
    this.paper.visible = true; anim.from(this.paper.position, { y: 0.3, duration: 0.5, ease: 'power2.out' }); anim.from(this.paper.rotation, { z: 0.4, duration: 0.5 });
    const [p, l] = this.paperShot(); await this.world.shot(p, l, 1.2);
  }
  // Sprinkle filings over the paper (they fall in a random scatter).
  async sprinkle() {
    const n = 5200, F = this.F = []; this.sfx('sand');
    for (let i = 0; i < n; i++) { const r = Math.sqrt(Math.random()); const a = Math.random() * Math.PI * 2; F.push({ x: Math.cos(a) * r * 0.22, z: Math.sin(a) * r * 0.15, a: Math.random() * Math.PI, y: 0.25 + Math.random() * 0.3, vy: 0 }); }
    this.fil.count = n; await new Promise(res => { const t0 = performance.now(); const tick = () => { const dt = 1 / 60; let air = 0; for (const f of F) { if (f.y > 0) { f.vy -= 3 * dt; f.y = Math.max(0, f.y + f.vy * dt); air++; } } this.writeF(); if (!air || performance.now() - t0 > 3000) { anim.ticker.remove(tick); res(); } }; anim.ticker.add(tick); });
  }
  writeF() { const o = new T.Object3D(); this.F.forEach((f, i) => { o.position.set(f.x, f.y, f.z); o.rotation.set(0, -f.a, 0); o.updateMatrix(); this.fil.setMatrixAt(i, o.matrix); }); this.fil.instanceMatrix.needsUpdate = true; }
  // Tap the paper: the filings jump a little, turn along the field, and slide sideways onto a nearby field line.
  async tap(round) {
    const L = 0.3, p1 = L / 2 - 0.022, p2 = -L / 2 + 0.022; this.sfx('tap');
    const psi = (x, z) => (x - p1) / Math.hypot(x - p1, z) - (x - p2) / Math.hypot(x - p2, z);
    const B = (x, z) => { let bx = 0, bz = 0; for (const [px, q] of [[p1, 1], [p2, -1]]) { const dx = x - px, r = Math.hypot(dx, z) + 1e-3; bx += q * dx / r ** 3; bz += q * z / r ** 3; } return [bx, bz]; };
    const lines = 28, keep = 0.45 + round * 0.12;
    const from = this.F.map(f => ({ x: f.x, z: f.z, a: f.a })), to = this.F.map(f => {
      let { x, z } = f; const [bx, bz] = B(x, z), b = Math.hypot(bx, bz), strong = clamp(Math.log10(b * 1e-1 + 1e-9) + 1, 0, 1);
      if (Math.abs(z) > 1e-3 || Math.abs(x) > L / 2) { const s = psi(x, z), want = Math.round(s * lines / 2) / (lines / 2); const e = 1e-4; const gx = (psi(x + e, z) - psi(x - e, z)) / (2 * e), gz = (psi(x, z + e) - psi(x, z - e)) / (2 * e), g2 = gx * gx + gz * gz + 1e-9; const step = clamp((want - s) / g2, -0.012, 0.012) * keep; x += gx * step; z += gz * step; }
      const jit = 0.006 * (1 - keep) * (1 - strong); x += (Math.random() - 0.5) * jit; z += (Math.random() - 0.5) * jit; // weak field far away: they stay messier
      const [cx, cz] = B(x, z); return { x: clamp(x, -0.24, 0.24), z: clamp(z, -0.17, 0.17), a: Math.atan2(cz, cx) };
    });
    anim.fromTo(this.paper.position, { y: this.paper.position.y }, { y: this.paper.position.y + 0.006, duration: 0.06, yoyo: true, repeat: 3 });
    await new Promise(res => { const st = { t: 0 }; anim.to(st, { t: 1, duration: 0.7, ease: 'power2.out', onUpdate: () => { const t = st.t, h = Math.sin(t * Math.PI) * 0.012; this.F.forEach((f, i) => { const a = from[i], b = to[i]; f.x = a.x + (b.x - a.x) * t; f.z = a.z + (b.z - a.z) * t; f.y = h * (0.5 + (i % 7) / 7); let d = wrap(b.a - a.a); if (d > Math.PI / 2) d -= Math.PI; if (d < -Math.PI / 2) d += Math.PI; f.a = a.a + d * t; }); this.writeF(); }, onComplete: res }); });
  }
  reset() { this.paper.visible = false; this.fil.count = 0; this.beard.count = 0; this.F = []; this.magnet.position.set(-0.22, 0.12, 0.04); this.magnet.rotation.set(0, 0, 0); }
}

// ---------- 3. A freely hanging magnet ----------
export class Hang extends Station {
  constructor(world) {
    super(world, 'flags', [1.6, 3.0]); this.tri = K.tripod(0.62); this.g.add(this.tri);
    this.len = 0.36; this.thread = K.thread(this.len); this.thread.position.y = 0.62; this.g.add(this.thread);
    this.bob = new T.Group(); this.bob.position.y = 0.62 - this.len; this.g.add(this.bob);
    this.magnet = K.barMagnet({ nEnd: 1 }); this.magnet.position.y = -0.0225; this.bob.add(this.magnet);
    this.peg = K.object3d('peg'); this.peg.scale.setScalar(2.2); this.peg.position.set(0.0, -0.012, 0); this.peg.visible = false; this.bob.add(this.peg);
    this.th = 0.3; this.w = 0; this.k = 9; this.c = 0.95; this.target = NORTH; this.bob.rotation.y = this.th;
    this.line = K.dashLine(28); this.line.position.y = this.bob.position.y - 0.02; this.g.add(this.line); this.lineS = K.dashLine(6, '#cfe0ff'); this.lineS.rotation.y = Math.PI; this.lineS.position.y = this.line.position.y; this.g.add(this.lineS);
  }
  shot() { return [[this.x + 0.55, this.y + 0.62, this.z + 1.15], [this.x - 0.25, this.y + 0.3, this.z - 1.2]]; }
  get lean() { return 0.12; }
  northMark() { return this.at(-0.1, 0.25, -3.2); }
  southMark() { return this.at(0.15, 0.02, 0.45); }
  usePeg(on) { this.peg.visible = on; this.magnet.visible = !on; this.k = on ? 0 : 9; this.c = on ? 0.6 : 0.95; }
  // Give it a spin; resolves when it has come to rest, with its final angle.
  spin() { this.w = (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 4);
    // The iron peg stops wherever friction leaves it. Pick a spin whose resting angle is clearly off the
    // north–south line and away from its last stop, so a child never sees iron "point north" by luck.
    if (!this.k) for (let tries = 0; tries < 40; tries++) {
      let th = this.th, w = this.w; for (let i = 0; i < 6000 && w; i++) { const h = 1 / 240; w += (-this.c * w - 0.02 * Math.sign(w)) * h; if (Math.abs(w) < 0.02) w = 0; th += w * h; }
      const offNS = Math.abs(Math.cos(th - this.target)), offLast = this.pegLast == null ? 0 : Math.abs(Math.cos(th - this.pegLast));
      if (offNS < 0.75 && offLast < 0.8) { this.pegLast = th; break; }
      this.w = (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 4);
    }
    this.sfx('whoosh'); this.settled = false; return new Promise(r => { this.onRest = r; }); }
  update(dt) {
    // I·θ'' = −k·sin(θ − north) − c·θ'   (the Earth's magnetism turns the magnet; air and thread slow it)
    for (let i = 0; i < 4; i++) { const h = dt / 4; const acc = -this.k * Math.sin(this.th - this.target) - this.c * this.w - (this.k ? 0 : 0.02 * Math.sign(this.w)); this.w += acc * h; if (!this.k && Math.abs(this.w) < 0.02) this.w = 0; this.th += this.w * h; }
    this.bob.rotation.y = this.th;
    const rest = Math.abs(this.w) < 0.05 && (this.k ? Math.abs(Math.sin(this.th - this.target)) < 0.03 : true);
    if (rest && this.onRest) { const r = this.onRest; this.onRest = null; this.settled = true; r(wrap(this.th)); }
  }
  // North end (local +x when nEnd = 1) and south end, in screen %.
  ends() { const L = 0.15, y = this.bob.position.y - 0.0; const a = this.th; return [this.at(Math.cos(a) * L, y, -Math.sin(a) * L), this.at(-Math.cos(a) * L, y, Math.sin(a) * L)]; }
  showLine() { this.line.rotation.y = 0; this.line.material.opacity = 0; this.lineS.material.opacity = 0; anim.to(this.line.material, { opacity: 0.95, duration: 1.2 }); anim.to(this.lineS.material, { opacity: 0.7, duration: 1.2 }); anim.fromTo(this.line.scale, { z: 0.01 }, { z: 1, duration: 2.2, ease: 'power2.out' }); }
  hideLine() { this.line.material.opacity = 0; this.lineS.material.opacity = 0; }
  reset() { this.usePeg(false); this.th = 0.3; this.w = 0; this.onRest = null; this.pegLast = null; this.hideLine(); this.magnet.userData.setMark(null); }
}

// ---------- 4. Two magnets on a flat stone; then the two rods ----------
// Poles are point charges ±1 near each end; force on a pole: F = Σ q·q'·(x − x')/|x − x'|³ (along the stone).
export class Pair extends Station {
  constructor(world) {
    super(world, 'mani', [0.6, 2.8]); this.slab = K.slab(0.95, 0.6); this.g.add(this.slab);
    this.A = K.barMagnet({ nEnd: 1, mark: 'paint' }); this.A.position.set(-0.2, 0, 0); this.g.add(this.A);     // Grandpa's: north (red paint) faces right
    this.B = K.barMagnet({ nEnd: 1, mark: 'thread' }); this.B.rotation.y = Math.PI; this.B.position.set(0.24, 0, 0); this.g.add(this.B); // Pema's: turned so its north (red thread) faces left
    this.bv = 0; this.push = 0; this.mode = 'pair'; this.r1 = K.barMagnet({ len: 0.26 }); this.r2 = K.barMagnet({ len: 0.26, nEnd: -1 }); this.r1.visible = this.r2.visible = false; this.g.add(this.r1, this.r2);
    this.label = []; this.snap = false;
  }
  shot() { return this.shotFrom(0.82, 0.86, [0, -0.04, -0.12]); }
  // Pole positions (x along the stone) and charges for a magnet group lying along x.
  poles(m) { const L = m.userData.len, dir = Math.cos(m.rotation.y) >= 0 ? 1 : -1, n = m.userData.nEnd * dir; return [[m.position.x + n * (L / 2 - 0.02), 1], [m.position.x - n * (L / 2 - 0.02), -1]]; }
  force(a, b) { let F = 0; for (const [xa, qa] of this.poles(a)) for (const [xb, qb] of this.poles(b)) { const d = xb - xa, r = Math.max(Math.abs(d), 0.012); F += qa * qb * Math.sign(d) / (r * r); } return F * 2.6e-3; }
  gap() { return (this.B.position.x - this.B.userData.len / 2) - (this.A.position.x + this.A.userData.len / 2); }
  slide() { // Pema pushes her magnet towards Grandpa's for a moment; then lets go.
    this.snap = false; this.sfx('slide'); this.push = 1; return new Promise(r => { setTimeout(() => { this.push = 0; }, 1300); this.done = r; this.restT = 0; });
  }
  turn() { this.sfx('tap'); return tween(this.B.rotation, { y: this.B.rotation.y + Math.PI, duration: 0.6, ease: 'power2.inOut' }).then(() => { this.B.rotation.y = wrap(this.B.rotation.y); }); }
  update(dt) {
    if (this.mode !== 'pair' || !this.done) return;
    const F = this.force(this.A, this.B), hand = this.push ? -0.55 : 0, fric = 0.08; let net = F + hand;
    if (Math.abs(net) < fric && Math.abs(this.bv) < 0.01) { this.bv = 0; net = 0; } else net -= fric * Math.sign(this.bv || net);
    this.bv = clamp(this.bv + net * dt * 0.9, -0.6, 0.6); this.bv *= 0.96; this.B.position.x += this.bv * dt;
    if (this.gap() <= 0) { this.B.position.x -= this.gap(); if (this.bv < -0.05 && !this.snap) { this.snap = true; this.sfx('clack'); this.world.shake && this.world.shake(0.01); } this.bv = 0; }
    this.B.position.x = clamp(this.B.position.x, -0.1, 0.36);
    if (!this.push) { this.restT += Math.abs(this.bv) < 0.004 ? dt : -this.restT; if (this.restT > 0.5) { const d = this.done; this.done = null; d(this.snap ? 'pull' : 'push'); } }
  }
  // --- the rod puzzle: rod 1 is plain iron, rod 2 is a magnet (unmarked) ---
  rods() { this.mode = 'rods'; this.A.visible = false; this.r1.visible = this.r2.visible = true; this.r1.position.set(0, 0, -0.12); this.r2.position.set(0, 0, 0.12); this.B.position.set(0.3, 0, 0.12); this.B.rotation.y = Math.PI; }
  rodEnds() { return [this.at(-0.13, 0.03, -0.12), this.at(0.13, 0.03, -0.12), this.at(-0.13, 0.03, 0.12), this.at(0.13, 0.03, 0.12)]; }
  // Bring Pema's north end to one end of a rod. Iron: pulled at both ends. Magnet: pulled at one end, pushed at the other.
  async testEnd(i) {
    const rod = i < 2 ? this.r1 : this.r2, side = i % 2 ? 1 : -1, z = rod.position.z, B = this.B; this.sfx('slide');
    B.rotation.y = side > 0 ? Math.PI : 0; // north end faces the rod
    const far = side * 0.36; B.position.set(far, 0, z); const near = side * (0.13 + 0.15 + 0.03);
    await tween(B.position, { x: near, duration: 0.7, ease: 'power2.inOut' });
    // the far magnet's facing pole decides: iron always attracts; a magnet repels if like poles face
    let facing = 'S'; if (rod === this.r2) { const n = rod.userData.nEnd; facing = (n === side) ? 'N' : 'S'; }
    const pull = rod === this.r1 || facing === 'S';
    if (pull) { await tween(rod.position, { x: side * 0.03, duration: 0.25, ease: 'power3.in' }); this.sfx('clack'); await sleep(500); }
    else { this.sfx('push'); await Promise.all([tween(rod.position, { x: -side * 0.06, duration: 0.45, ease: 'power2.out' }), tween(B.position, { x: near + side * 0.06, duration: 0.45, ease: 'power2.out' })]); await sleep(500); }
    await Promise.all([tween(rod.position, { x: 0, duration: 0.5 }), tween(B.position, { x: far, duration: 0.5 })]);
    return pull;
  }
  reset() { this.mode = 'pair'; this.A.visible = true; this.r1.visible = this.r2.visible = false; this.B.position.set(0.24, 0, 0); this.B.rotation.y = Math.PI; this.bv = 0; this.push = 0; this.done = null; }
}

// ---------- 5. Make a compass ----------
export class Needle extends Station {
  constructor(world) {
    super(world, 'tent', [1.8, 3.2]); this.g.add(K.blanket(0.9, 0.6));
    this.n = K.needle(0.16); this.n.position.set(0, 0.004, 0.07); this.g.add(this.n); this.m = 0; this.strokes = 0;
    this.magnet = K.barMagnet({ nEnd: 1, mark: 'thread' }); this.magnet.rotation.z = Math.PI / 2 * 0; this.home = new Vector3(-0.3, 0.004, -0.12); this.magnet.position.copy(this.home); this.g.add(this.magnet);
    this.pin = K.object3d('pin'); this.pin.scale.setScalar(0.7); this.pin.position.set(0.04, 0.004, 0.2); this.pin.visible = false; this.g.add(this.pin);
    this.cork = K.cork(); this.cork.visible = false; this.g.add(this.cork);
    this.bowl = K.bowl(); this.bowl.position.set(0.12, 0, -0.08); this.bowl.visible = false; this.g.add(this.bowl);
    this.ripples = [0, 1, 2].map(() => { const r = K.ripple(); this.bowl.add(r); r.position.y = 0.07; return { r, t: 1 }; });
    this.th = 0; this.w = 0; this.float = false; this.paint = null;
  }
  shot() { return this.shotFrom(0.72, 0.7, [0.02, -0.04, -0.1]); }
  // One stroke from the eye (−x) to the tip (+x) with the magnet's north end, then lift away.
  async stroke(dirOk = true) {
    const m = this.magnet, L = 0.065, z = this.n.position.z; this.sfx('slide');
    m.rotation.set(0, 0, -TILT); // held at a slant: only the north end (thread, local +x) touches the needle
    const sx = dirOk ? -L : L, ex = dirOk ? L : -L;
    await tween(m.position, { x: sx - REACH.x, y: REACH.y + 0.004, z, duration: 0.25, ease: 'power2.out' });
    await tween(m.position, { x: ex - REACH.x, duration: 0.35, ease: 'sine.inOut' });
    await tween(m.position, { y: REACH.y + 0.07, duration: 0.18, ease: 'power2.out' });
    if (dirOk) { this.strokes++; this.m = Math.min(1, this.strokes / 30); }
    return this.strokes;
  }
  // Same stroke, driven by the child's finger (x from 0 eye … 1 tip).
  dragTo(t, lift) { const L = 0.065; this.magnet.rotation.set(0, 0, -TILT); this.magnet.position.set(-L + t * 2 * L - REACH.x, REACH.y + (lift ? 0.07 : 0.004), this.n.position.z); }
  park() { tween(this.magnet.rotation, { z: 0, duration: 0.5, ease: 'power2.inOut' }); return tween(this.magnet.position, { x: this.home.x, y: this.home.y, z: this.home.z, duration: 0.5, ease: 'power2.inOut' }); }
  get lean() { return 0.5; }
  async pinTest() { const p = this.pin; p.visible = true; p.position.set(0.12, 0.004, 0.16); await sleep(300);
    await tween(this.n.position, { z: 0.13, x: 0.05, duration: 0.5, ease: 'power2.inOut' });
    if (this.m >= 1) { this.sfx('clack'); await tween(p.position, { x: 0.05 + 0.06, z: 0.135, y: 0.006, duration: 0.18, ease: 'power3.in' }); await sleep(400); this.n.attach(p); await tween(this.n.position, { y: 0.06, duration: 0.4 }); await sleep(600); this.g.attach(p); await tween(p.position, { y: 0.004, z: 0.2, duration: 0.3 }); await tween(this.n.position, { y: 0.004, duration: 0.3 }); }
    await tween(this.n.position, { x: 0, z: 0.07, duration: 0.4 }); p.visible = false; return this.m >= 1;
  }
  async corkIt() { this.cork.visible = true; this.cork.position.set(0, 0.015, 0.07); anim.from(this.cork.position, { y: 0.2, duration: 0.4, ease: 'bounce.out' }); await sleep(450); this.sfx('tap'); await tween(this.n.position, { y: 0.022, duration: 0.3 }); }
  async floatIt() {
    this.bowl.visible = true; anim.from(this.bowl.scale, { x: 0.6, y: 0.6, z: 0.6, duration: 0.4, ease: 'back.out(2)' }); await sleep(400);
    const nd = this.n, ck = this.cork; this.bowl.attach(nd); this.bowl.attach(ck);
    await Promise.all([tween(ck.position, { x: 0, y: 0.08, z: 0, duration: 0.8, ease: 'power2.inOut' }), tween(nd.position, { x: 0, y: 0.087, z: 0, duration: 0.8, ease: 'power2.inOut' })]);
    this.sfx('water'); this.splash(); this.th = 0.9 + Math.random() * 1.5; this.w = 0; this.float = true; return new Promise(r => { this.onRest = r; });
  }
  turnBowl() { const turn = (Math.random() < 0.5 ? -1 : 1) * (1.6 + Math.random()); this.sfx('slide'); anim.to(this.bowl.rotation, { y: this.bowl.rotation.y + turn, duration: 0.9, ease: 'power2.inOut' }); this.w += turn * 1.6; this.splash(); return new Promise(r => { setTimeout(() => { this.onRest = r; }, 900); }); }
  splash() { this.ripples.forEach((o, i) => setTimeout(() => { o.t = 0; }, i * 220)); }
  update(dt) {
    if (this.float) { const k = 6 * this.m, c = 1.4; for (let i = 0; i < 4; i++) { const h = dt / 4; this.w += (-k * Math.sin(this.th - NORTH * 0 - this.northAngle()) - c * this.w) * h; this.th += this.w * h; }
      // the needle's world angle = bowl rotation + its own angle in the bowl; we simulate the world angle
      this.n.rotation.y = this.th - this.bowl.rotation.y; this.cork.rotation.y = this.n.rotation.y;
      if (this.onRest && Math.abs(this.w) < 0.04 && Math.abs(Math.sin(this.th - this.northAngle())) < 0.03) { const r = this.onRest; this.onRest = null; r(); } }
    for (const o of this.ripples) if (o.t < 1) { o.t = Math.min(1, o.t + dt * 0.8); o.r.scale.setScalar(1 + o.t * 5); o.r.material.opacity = (1 - o.t) * 0.6; }
  }
  // Stroking eye→tip with the north pole leaves a SOUTH pole at the tip, so the EYE end turns to the north.
  // World rotation that points the eye (−x) north: local −x → −z means rotation.y = −π/2.
  northAngle() { return -NORTH; }
  ends() { const a = this.th, L = 0.062, c = this.bowl.position, y = 0.09; return [this.at(c.x - Math.cos(a) * L, y, c.z + Math.sin(a) * L), this.at(c.x + Math.cos(a) * L, y, c.z - Math.sin(a) * L)]; } // [eye, tip]
  paintEnd(eye) { const t = this.n.userData.tip; t.visible = true; t.position.x = (eye ? -1 : 1) * (this.n.userData.len / 2 - this.n.userData.len * 0.14); anim.from(t.scale, { x: 0.1, duration: 0.5 }); this.paint = eye ? 'eye' : 'tip'; }
  reset() { this.float = false; this.strokes = 0; this.m = 0; this.g.attach(this.n); this.n.position.set(0, 0.004, 0.07); this.n.rotation.set(0, 0, 0); this.n.userData.tip.visible = false; this.cork.visible = false; this.bowl.visible = false; this.bowl.rotation.y = 0; this.g.attach(this.cork); this.magnet.position.copy(this.home); this.magnet.rotation.set(0, 0, 0); this.pin.visible = false; }
}
