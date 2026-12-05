import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--mute-audio'] }); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://127.0.0.1:5192/'); await p.waitForTimeout(4000);
const id = +(process.argv[2] || 2);
await p.evaluate(id => { const L = window.__lc; L.voice.on = false; L.progress.story = true; L.progress.walkTut = true; for (const l of L.LEVELS) if (l.id < id) L.progress.done[l.id] = 1; L.pema.place(-2, 30); L.grandpa.place(-3, 31); L.explore(id, { from: [-2, 30] }); }, id);
await p.waitForTimeout(2500); await p.screenshot({ path: '/tmp/ex1.png' });
await p.evaluate(() => { const P = window.__lc.pema; P.go(P.pos.x + 2, P.pos.z - 7); }); await p.waitForTimeout(900); await p.screenshot({ path: '/tmp/ex2.png' });
console.log(JSON.stringify(errs)); await b.close();
