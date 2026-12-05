// A small tween engine written for this game (it replaced GSAP). Same calls the game already used:
//   anim.to(targets, vars) · anim.from(targets, vars) · anim.fromTo(targets, from, to) · anim.set(targets, vars)
//   anim.timeline({ repeat, repeatDelay, onComplete }).to(…, pos).from(…).fromTo(…).set(…).add(fn, pos)
//   anim.ticker.add(fn) / .remove(fn)
// vars: duration (0.5), ease ('power1.out'), delay, stagger, repeat (-1 = forever), yoyo, repeatDelay,
//       onStart, onUpdate, onComplete, startAt, clearProps.
// Targets: plain objects (Three.js vectors, colours, uniforms…), DOM elements, NodeLists or CSS selectors.
// DOM transforms (x, y, xPercent, yPercent, scale, scaleX, scaleY, rotate) go to the CSS `translate`,
// `rotate` and `scale` properties, so they add to the stylesheet's own `transform` (centring, :hover).
// One requestAnimationFrame loop drives everything; it sleeps when nothing is running.

// ---------- eases ----------
const PI = Math.PI;
const pow = p => ({ in: t => t ** p, out: t => 1 - (1 - t) ** p, inOut: t => t < 0.5 ? (2 * t) ** p / 2 : 1 - (2 - 2 * t) ** p / 2 });
const bounceOut = t => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; };
const FAMILY = {
  none: () => ({ in: t => t, out: t => t, inOut: t => t }), linear: () => FAMILY.none(),
  power0: () => FAMILY.none(), power1: () => pow(2), power2: () => pow(3), power3: () => pow(4), power4: () => pow(5),
  quad: () => pow(2), cubic: () => pow(3), quart: () => pow(4), quint: () => pow(5),
  sine: () => ({ in: t => 1 - Math.cos(t * PI / 2), out: t => Math.sin(t * PI / 2), inOut: t => -(Math.cos(PI * t) - 1) / 2 }),
  expo: () => ({ in: t => t ? 2 ** (10 * t - 10) : 0, out: t => t === 1 ? 1 : 1 - 2 ** (-10 * t), inOut: t => t === 0 || t === 1 ? t : t < 0.5 ? 2 ** (20 * t - 10) / 2 : (2 - 2 ** (-20 * t + 10)) / 2 }),
  circ: () => ({ in: t => 1 - Math.sqrt(1 - t * t), out: t => Math.sqrt(1 - (t - 1) ** 2), inOut: t => t < 0.5 ? (1 - Math.sqrt(1 - (2 * t) ** 2)) / 2 : (Math.sqrt(1 - (2 - 2 * t) ** 2) + 1) / 2 }),
  back: (s = 1.70158) => ({ in: t => t * t * ((s + 1) * t - s), out: t => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2,
    inOut: t => { const c = s * 1.525; return t < 0.5 ? ((2 * t) ** 2 * ((c + 1) * 2 * t - c)) / 2 : ((2 * t - 2) ** 2 * ((c + 1) * (t * 2 - 2) + c) + 2) / 2; } }),
  bounce: () => ({ out: bounceOut, in: t => 1 - bounceOut(1 - t), inOut: t => t < 0.5 ? (1 - bounceOut(1 - 2 * t)) / 2 : (1 + bounceOut(2 * t - 1)) / 2 }),
  elastic: (amp = 1, period = 0.3) => { const a = Math.max(1, amp), s = period / (2 * PI) * Math.asin(1 / a), out = t => t === 0 || t === 1 ? t : a * 2 ** (-10 * t) * Math.sin((t - s) * 2 * PI / period) + 1;
    return { out, in: t => 1 - out(1 - t), inOut: t => t < 0.5 ? (1 - out(1 - 2 * t)) / 2 : (1 + out(2 * t - 1)) / 2 }; },
};
const easeCache = {};
function ease(e) {
  if (typeof e === 'function') return e; if (e == null) e = 'power1.out'; if (easeCache[e]) return easeCache[e];
  const m = /^(\w+)(?:\.(in|out|inOut))?(?:\(([^)]*)\))?$/.exec(String(e).trim());
  const fam = m && FAMILY[m[1]]; if (!fam) return (easeCache[e] = FAMILY.power1().out);
  const args = m[3] ? m[3].split(',').map(parseFloat) : [];
  return (easeCache[e] = fam(...args)[m[2] || 'out']);
}

// ---------- values ----------
const isEl = o => typeof Element !== 'undefined' && o instanceof Element;
const TF = { x: 'x', y: 'y', xPercent: 'xp', yPercent: 'yp', scale: 's', scaleX: 'sx', scaleY: 'sy', rotate: 'r', rotation: 'r' };
const PX = new Set(['x', 'y', 'left', 'top', 'right', 'bottom', 'width', 'height', 'maxWidth', 'maxHeight', 'fontSize', 'borderRadius']);
const UNIT = { x: 'px', y: 'px', xp: '%', yp: '%', r: 'deg' };
const SPECIAL = new Set(['duration', 'ease', 'delay', 'stagger', 'repeat', 'yoyo', 'repeatDelay', 'onStart', 'onUpdate', 'onComplete', 'startAt', 'clearProps', 'immediateRender', 'overwrite']);
const INDIVIDUAL = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('translate', '1px 1px') && CSS.supports('scale', '1') && CSS.supports('rotate', '1deg');
const NUM = /-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi;

function num(v) { if (typeof v === 'number') return { n: v, u: '' }; const m = /^\s*(-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)\s*([a-z%]*)\s*$/i.exec(String(v)); return m ? { n: parseFloat(m[1]), u: m[2] } : { n: 0, u: '' }; }
function tfOf(el) {
  if (!el._tw) { const t = el._tw = { x: 0, y: 0, xu: 'px', yu: 'px', xp: 0, yp: 0, sx: 1, sy: 1, r: 0, base: '' };
    const cs = getComputedStyle(el);
    if (!INDIVIDUAL) { const b = cs.transform; t.base = b && b !== 'none' ? ' ' + b : ''; }
    // keep the stylesheet's own `translate` (used for centring, e.g. translate: -50% 0) and add ours to it
    else { const b = cs.translate; if (b && b !== 'none' && !/^0(px)?( 0(px)?)?$/.test(b)) { const [bx, by = '0px'] = b.split(' '); t.bx = bx; t.by = by; } } }
  return el._tw;
}
function writeTf(el) {
  const t = el._tw, tr = (p, n, u) => p ? `calc(${p}% + ${n}${u || 'px'})` : `${n}${u || 'px'}`;
  let X = tr(t.xp, t.x, t.xu), Y = tr(t.yp, t.y, t.yu); if (t.bx) { X = `calc(${t.bx} + ${X})`; Y = `calc(${t.by} + ${Y})`; }
  // Neutral parts are cleared, so the stylesheet's own translate/scale (e.g. a pressed button) still apply.
  if (INDIVIDUAL) { el.style.translate = t.x || t.y || t.xp || t.yp ? `${X} ${Y}` : ''; el.style.rotate = t.r ? `${t.r}deg` : ''; el.style.scale = t.sx !== 1 || t.sy !== 1 ? `${t.sx} ${t.sy}` : ''; }
  else el.style.transform = `translate(${X}, ${Y}) rotate(${t.r}deg) scale(${t.sx}, ${t.sy})${t.base}`;
}
function cssRead(el, k) { const v = el.style[k]; if (v !== '' && v != null) return v; return getComputedStyle(el)[k]; }
function cssStr(k, v) { return typeof v === 'number' ? (PX.has(k) ? v + 'px' : String(v)) : String(v); }
function normColor(s) { s = s.trim(); if (s === 'transparent') return 'rgba(0, 0, 0, 0)'; const m = /^rgb\(([^)]*)\)$/.exec(s); return m ? `rgba(${m[1]}, 1)` : s; }
// Interpolate every number inside a string ("brightness(.8)", "rgba(…)", "0.12em"); otherwise jump at the end.
function strLerp(a, b) {
  a = normColor(a); b = normColor(b); const na = a.match(NUM) || [], nb = b.match(NUM) || [];
  if (na.length !== nb.length || !nb.length) return p => (p < 1 ? a : b);
  const A = na.map(Number), B = nb.map(Number), parts = b.split(NUM);
  return p => { let s = parts[0]; for (let i = 0; i < B.length; i++) s += +(A[i] + (B[i] - A[i]) * p).toFixed(4) + parts[i + 1]; return s; };
}

// One property of one target: returns set(p) for the eased progress p.
function track(target, k, from, to, mode) {
  if (isEl(target)) {
    if (TF[k]) {
      const t = tfOf(target), f = TF[k], key = f === 's' ? 'sx' : f;
      const cur = { n: t[key], u: f === 'x' ? t.xu : f === 'y' ? t.yu : '' };
      const s = mode === 'to' ? cur : num(from), e = mode === 'from' ? cur : num(to);
      const u = e.u || s.u || UNIT[f] || '';
      return { el: target, set: p => { const v = s.n + (e.n - s.n) * p;
        if (f === 's') t.sx = t.sy = v; else t[f] = v; if (f === 'x') t.xu = u; if (f === 'y') t.yu = u; } };
    }
    if (k === 'opacity') { const cur = parseFloat(cssRead(target, 'opacity')); const s = mode === 'to' ? cur : +from, e = mode === 'from' ? cur : +to;
      return { set: p => { target.style.opacity = +(s + (e - s) * p).toFixed(4); } }; }
    const cur = cssRead(target, k); const lerp = strLerp(mode === 'to' ? cur : cssStr(k, from), mode === 'from' ? cur : cssStr(k, to));
    return { set: p => { target.style[k] = lerp(p); } };
  }
  const cur = target[k];
  if (typeof cur === 'number' || typeof to === 'number' || typeof from === 'number') {
    const s = mode === 'to' ? cur : +from, e = mode === 'from' ? cur : +to;
    return { set: p => { target[k] = s + (e - s) * p; } };
  }
  const lerp = strLerp(String(mode === 'to' ? cur : from), String(mode === 'from' ? cur : to));
  return { set: p => { target[k] = lerp(p); } };
}
function toList(t) {
  if (t == null) return []; if (typeof t === 'string') return Array.from(document.querySelectorAll(t));
  if (Array.isArray(t)) return t.filter(Boolean); if (typeof NodeList !== 'undefined' && (t instanceof NodeList || t instanceof HTMLCollection)) return Array.from(t);
  return [t];
}

// ---------- the clock ----------
let now = 0, last = 0, running = false;
const roots = new Set(), tickers = new Set();
function loop(ts) {
  let dt = last ? (ts - last) / 1000 : 0; last = ts;
  if (dt > 0.5) dt = 1 / 30; // back from a hidden tab or a long stall: don't jump
  now += dt;
  for (const a of Array.from(roots)) a._tick();
  for (const f of Array.from(tickers)) f(now, dt * 1000);
  if (roots.size || tickers.size) requestAnimationFrame(loop); else { running = false; last = 0; }
}
function wake() { if (!running) { running = true; last = 0; requestAnimationFrame(loop); } }

// Times inside an animation (repeat/yoyo) → [cycle index, time within cycle]. total may be Infinity.
function cycle(t, dur, repeat, gap) {
  const total = repeat < 0 ? Infinity : dur * (repeat + 1) + gap * repeat;
  if (t >= total) return [repeat, dur, true];
  const len = dur + gap; if (len <= 0) return [0, dur, true];
  const k = Math.floor(t / len); return [k, Math.min(dur, t - k * len), false];
}

class Anim {
  _root() { this._t0 = now; this._dead = false; roots.add(this); wake(); return this; }
  _tick() { if (this._dead) return; this._renderAt(now - this._t0); if (this._finished) { roots.delete(this); this._dead = true; } }
  kill() { this._dead = true; roots.delete(this); return this; }
  then(res) { return new Promise(r => { const c = this._v && this._v.onComplete; if (this._v) this._v.onComplete = (...a) => { c && c(...a); r(); }; else r(); }).then(res); }
}

class Tween extends Anim {
  // mode: 'to' | 'from' | 'fromTo'
  constructor(targets, vars, from, mode) {
    super(); const v = this._v = { ...vars }; this.targets = toList(targets); this.mode = mode; this.from = from;
    if (v.startAt && mode === 'to') { this.mode = 'fromTo'; this.from = v.startAt; this._lazyStart = true; }
    this.dur = v.duration == null ? 0.5 : +v.duration; this.delay = +v.delay || 0; this.stagger = +v.stagger || 0;
    this.repeat = v.repeat | 0; this.yoyo = !!v.yoyo; this.gap = +v.repeatDelay || 0; this.ease = ease(v.ease);
    this.keys = Object.keys(this.mode === 'from' ? from : v).filter(k => !SPECIAL.has(k));
    const one = this.repeat < 0 ? Infinity : this.dur * (this.repeat + 1) + this.gap * this.repeat;
    this.total = this.delay + Math.max(0, this.targets.length - 1) * this.stagger + one;
    this._reset();
    // from() and fromTo() show their starting values straight away (like GSAP's immediateRender)
    if ((this.mode === 'from' || this.mode === 'fromTo') && !this._lazyStart && v.immediateRender !== false) { this._init(); this._apply(() => 0); }
  }
  _reset() { this._started = false; this._finished = false; }
  _init() {
    if (this.tracks) return; const to = this.mode === 'from' ? this.from : this._v, fr = this.mode === 'to' ? null : this.from;
    this.tracks = this.targets.map(t => this.keys.map(k => track(t, k, fr && fr[k], to[k], this.mode)));
  }
  _apply(pf) {
    const dirty = new Set();
    this.tracks.forEach((list, i) => { const p = pf(i); if (p == null) return; for (const tr of list) { tr.set(p); if (tr.el) dirty.add(tr.el); } });
    dirty.forEach(writeTf);
  }
  _renderAt(time) {
    const t = time - this.delay; if (t < 0 || this._finished) return;
    this._init(); const v = this._v;
    if (!this._started) { this._started = true; v.onStart && v.onStart(); }
    let all = true;
    this._apply(i => { const lt = t - i * this.stagger; if (lt < 0) { all = false; return null; }
      const [k, w, end] = cycle(lt, this.dur, this.repeat, this.gap); if (!end) all = false;
      let p = this.dur > 0 ? w / this.dur : 1; if (this.yoyo && k % 2) p = 1 - p; return this.ease(p); });
    v.onUpdate && v.onUpdate();
    if (all) { this._finished = true;
      if (v.clearProps) for (const el of this.targets) if (isEl(el)) for (const p of String(v.clearProps).split(',').map(s => s.trim())) {
        if (p === 'all' || p === 'transform' || TF[p]) { el.style.translate = el.style.rotate = el.style.scale = el.style.transform = ''; delete el._tw; } if (p === 'all') el.removeAttribute('style'); else if (!TF[p]) el.style[p] = ''; }
      v.onComplete && v.onComplete(); }
  }
}

class Timeline extends Anim {
  constructor(vars = {}) { super(); this._v = { ...vars }; this.kids = []; this.dur = 0; this.repeat = vars.repeat | 0; this.gap = +vars.repeatDelay || 0; this._k = -1; this._finished = false; this._root(); }
  _pos(pos) {
    if (pos == null) return this.dur; if (typeof pos === 'number') return pos;
    if (pos === '<') return this.kids.length ? this.kids[this.kids.length - 1].at : 0; if (pos === '>') return this.dur;
    const m = /^([<>]?)([+-]=)(-?[\d.]+)$/.exec(pos); if (m) { const base = m[1] === '<' ? this._pos('<') : this.dur; return base + (m[2] === '+=' ? 1 : -1) * parseFloat(m[3]); }
    return this.dur;
  }
  _put(a, pos, len) { const at = Math.max(0, this._pos(pos)); this.kids.push({ a, at, len }); this.dur = Math.max(this.dur, at + len); return this; }
  to(t, v, pos) { const a = new Tween(t, v, null, 'to'); return this._put(a, pos, a.total); }
  from(t, v, pos) { const a = new Tween(t, v, v, 'from'); return this._put(a, pos, a.total); }
  fromTo(t, f, v, pos) { const a = new Tween(t, v, f, 'fromTo'); return this._put(a, pos, a.total); }
  set(t, v, pos) { const a = new Tween(t, { ...v, duration: 0 }, null, 'to'); return this._put(a, pos, 0); }
  add(x, pos) { if (typeof x === 'function') { const a = { fn: x, _reset() { this.done = false; }, _renderAt() { if (!this.done) { this.done = true; this.fn(); } } }; return this._put(a, pos, 0); } return this._put(x, pos, x.total || 0); }
  call(fn, args, pos) { return this.add(() => fn(...(args || [])), pos); }
  get total() { return this.repeat < 0 ? Infinity : this.dur * (this.repeat + 1) + this.gap * this.repeat; }
  _renderAt(time) {
    if (this._finished) return; const [k, ct, end] = cycle(time, this.dur, this.repeat, this.gap);
    if (k !== this._k) { this._k = k; for (const c of this.kids) c.a._reset(); }
    for (const c of this.kids) if (ct >= c.at) c.a._renderAt(ct - c.at);
    this._v.onUpdate && this._v.onUpdate();
    if (end) { this._finished = true; this._v.onComplete && this._v.onComplete(); }
  }
  kill() { super.kill(); this.kids.forEach(c => { c.a._dead = true; }); return this; }
}

export const anim = {
  to: (t, v) => new Tween(t, v, null, 'to')._root(),
  from: (t, v) => new Tween(t, v, v, 'from')._root(),
  fromTo: (t, f, v) => new Tween(t, v, f, 'fromTo')._root(),
  set: (t, v) => { const a = new Tween(t, { ...v, duration: 0 }, null, 'to'); a._renderAt(0); return a; },
  timeline: v => new Timeline(v),
  ticker: { add: f => { tickers.add(f); wake(); }, remove: f => { tickers.delete(f); } },
  getProperty: (el, k) => (isEl(el) && TF[k] ? tfOf(el)[TF[k] === 's' ? 'sx' : TF[k]] : isEl(el) ? cssRead(el, k) : el[k]),
};
