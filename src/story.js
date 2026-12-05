// Story scenes, played over the live 3D world (the camera frames the place; the world keeps moving).
// Grandpa (left, facing right) and Pema (right, facing left) are big animated talking sheets, as in
// Light Up the Village. Only the one speaking moves; the other holds still and listens.
import { anim } from './tween.js';
import { IMG, SHEETS } from './assets.js';

// A title card: kicker, big title, one narrated line.
export function playTitle({ root, kicker, title, text, speak, onDone }) {
  root.innerHTML = `<div class="sv-shade"></div><div class="sv-text"><p class="kick">${kicker}</p><h1>${title}</h1><p class="line">${text}</p></div>
    <div class="st-bar"><span></span><button class="chip st-skip">Skip</button><button class="btn primary st-next">Next ›</button></div>`;
  const $ = s => root.querySelector(s); let done = false;
  const tl = anim.timeline();
  tl.fromTo($('.kick'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.8 }, 0.4)
    .fromTo($('h1'), { opacity: 0, y: 20, letterSpacing: '0.12em' }, { opacity: 1, y: 0, letterSpacing: '0em', duration: 1.4, ease: 'power3.out' }, 0.8)
    .fromTo($('.line'), { opacity: 0 }, { opacity: 1, duration: 0.8, onStart: () => speak(text, 'narrator').then(() => { if (!done) anim.fromTo($('.st-next'), { scale: 1 }, { scale: 1.08, duration: 0.5, yoyo: true, repeat: 3 }); }) }, 2.0);
  const finish = () => { if (done) return; done = true; tl.kill(); speak(''); anim.to(root, { opacity: 0, duration: 0.4, onComplete: () => { root.style.opacity = ''; onDone(); } }); };
  $('.st-next').addEventListener('click', finish); $('.st-skip').addEventListener('click', finish);
  return { stop() { done = true; tl.kill(); } };
}

// Two characters talking, with an optional prop card. `cues` maps a cue name to a callback.
export function playScene({ root, place, lines, props = [], label = '', icon, speak, sound, onDone, cues = {}, last = 'Let’s go ›' }) {
  root.innerHTML = `<div class="bt-shade"></div>
    <div class="bt-title"><h2>${place}</h2></div>
    <figure class="bt-prop"><div class="bt-glow"></div><div class="bp-row">${props.map(t => `<img alt="" src="${icon(t)}">`).join('')}</div><figcaption>${label}</figcaption></figure>
    <div class="bt-kid grandpa"><div class="spr"></div><i class="sh"></i></div>
    <div class="bt-kid pema"><div class="spr"></div><i class="sh"></i></div>
    <div class="st-bubble" hidden><b></b><p></p></div>
    <div class="st-bar"><span class="st-place">${place}</span><span class="st-dots">${lines.map(() => '<i></i>').join('')}</span><button class="chip st-skip">Skip</button><button class="btn primary st-next" disabled>Next ›</button></div>`;
  const $ = s => root.querySelector(s), bubble = $('.st-bubble'), next = $('.st-next');
  const kids = { grandpa: $('.bt-kid.grandpa'), pema: $('.bt-kid.pema') };
  const sprites = Object.entries(kids).map(([k, el]) => { const s = SHEETS[k], d = el.querySelector('.spr');
    d.style.backgroundImage = `url(${IMG[k + '_anim']})`; d.style.backgroundSize = `${s.cols * 100}% ${s.rows * 100}%`; d.style.aspectRatio = `${s.fw} / ${s.fh}`; d.style.backgroundPosition = '0% 0%'; return { k, d, s, f: 0, t: 0 }; });
  let line = -1, alive = true, raf = 0, lastT = performance.now(), speaker = null, said = 0, autoT = null;
  const tick = now => { if (!alive) return; raf = requestAnimationFrame(tick); const dt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
    for (const sp of sprites) { sp.t += dt; const talking = speaker === sp.k; if ((talking || sp.f !== 0) && sp.t > 1 / 6) { sp.t = 0; sp.f = (sp.f + 1) % sp.s.frames; sp.d.style.backgroundPosition = `${(sp.f % sp.s.cols) / (sp.s.cols - 1) * 100}% ${Math.floor(sp.f / sp.s.cols) / (sp.s.rows - 1) * 100}%`; } } };
  raf = requestAnimationFrame(tick);
  function show(i) {
    line = i; const [who, text, cue] = lines[i]; speaker = who;
    bubble.hidden = false; bubble.dataset.who = who; bubble.querySelector('b').textContent = who === 'grandpa' ? 'Grandpa' : 'Pema'; bubble.querySelector('p').textContent = text;
    anim.fromTo(bubble, { opacity: 0, y: 14, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.35, ease: 'back.out(2)' });
    const mine = ++said, t0 = performance.now(); speak(text, who).then(() => { if (!alive || mine !== said) return; speaker = null; const wait = Math.max(900, text.split(' ').length * 300 + 900 - (performance.now() - t0)); if (i < lines.length - 1) autoT = setTimeout(() => { if (alive && mine === said) show(i + 1); }, wait); else anim.fromTo(next, { scale: 1 }, { scale: 1.08, duration: 0.5, yoyo: true, repeat: 3 }); });
    root.querySelectorAll('.st-dots i').forEach((d, k) => d.classList.toggle('on', k <= i));
    for (const [k, el] of Object.entries(kids)) anim.to(el, { y: k === who ? -6 : 0, scale: k === who ? 1.03 : 1, filter: k === who ? 'brightness(1)' : 'brightness(.8)', duration: 0.45, ease: 'power2.out' });
    if (cue === 'prop' && props.length) showProp(); if (cue && cues[cue]) cues[cue](root);
    next.textContent = i === lines.length - 1 ? last : 'Next ›'; next.disabled = false;
  }
  function showProp() { const p = $('.bt-prop'); if (p.classList.contains('on')) return; p.classList.add('on'); sound && sound.right();
    anim.fromTo(p, { opacity: 0, y: 30, scale: 0.85 }, { opacity: 1, y: 0, scale: 1, duration: 0.7, ease: 'back.out(1.6)' });
    anim.fromTo(p.querySelectorAll('.bp-row img'), { opacity: 0, y: 20, rotate: -6 }, { opacity: 1, y: 0, rotate: 0, duration: 0.5, stagger: 0.12, delay: 0.15, ease: 'power2.out' }); }
  function finish() { if (!alive) return; alive = false; clearTimeout(autoT); cancelAnimationFrame(raf); speak(''); anim.to(root, { opacity: 0, duration: 0.35, onComplete: () => { root.style.opacity = ''; onDone(); } }); }
  next.addEventListener('click', () => { sound && sound.tap(); clearTimeout(autoT); line < lines.length - 1 ? show(line + 1) : finish(); });
  $('.st-skip').addEventListener('click', () => { sound && sound.tap(); finish(); });
  anim.set($('.bt-prop'), { opacity: 0 });
  const tl = anim.timeline();
  tl.fromTo($('.bt-shade'), { opacity: 0 }, { opacity: 1, duration: 0.8 }, 0)
    .fromTo($('.bt-title'), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.6 }, 0.2).to($('.bt-title'), { opacity: 0, y: -10, duration: 0.5 }, 1.5)
    .fromTo(kids.grandpa, { xPercent: -240, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 1.0, ease: 'power2.out' }, 0.9)
    .fromTo(kids.pema, { xPercent: 240, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 1.0, ease: 'power2.out' }, 1.1)
    .add(() => show(0), 2.0);
  return { stop() { alive = false; clearTimeout(autoT); cancelAnimationFrame(raf); tl.kill(); } };
}

// A little round face cut from the first frame of a talking sheet (speech bubbles during play).
const faces = {};
export function face(who) {
  if (faces[who]) return Promise.resolve(faces[who]);
  return new Promise(res => { const im = new Image(); im.onload = () => { const s = SHEETS[who], fw = im.width / s.cols, fh = im.height / s.rows, c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const hx = who === 'grandpa' ? fw * 0.62 : fw * 0.5, hy = fh * 0.13, r = fw * 0.3; g.beginPath(); g.arc(64, 64, 64, 0, 7); g.clip(); g.fillStyle = '#efe2c8'; g.fillRect(0, 0, 128, 128); g.drawImage(im, hx - r, Math.max(0, hy - r * 0.9), r * 2, r * 2, 0, 0, 128, 128);
    res(faces[who] = c.toDataURL()); }; im.src = IMG[who + '_anim']; });
}
