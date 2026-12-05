// Screenshots of key views. node tools/_look.mjs <outPrefix> [W H]
import { chromium } from 'playwright';
const [pre, W = 960, H = 540] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage({ viewport: { width: +W, height: +H } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' || m.text().startsWith('LC')) errs.push(m.text()); });
await p.goto((process.env.GAME_URL || 'http://127.0.0.1:5192/') + '?q=0'); await p.waitForFunction(() => window.__lc && !document.querySelector('#splash'), null, { timeout: 60000 });
await p.waitForTimeout(1500); await p.screenshot({ path: pre + '_title.png' });
const shots = (process.env.SHOTS || 'stream,lake,s1,s2,s3').split(',');
for (const s of shots) {
  await p.evaluate(async s => { const L = window.__lc, w = L.world; L.voice.on = false;
    if (s === 'stream') { L.explore(2); await new Promise(r => setTimeout(r, 600)); w.cam.mode = 'shot'; w.cam.shot = null; w.camera.position.set(12, w.surface(12, 21) + 1.8, 22); w.cam.look.set(15, w.surface(15, 6), 2); }
    else if (s === 'lake') { L.explore(2); await new Promise(r => setTimeout(r, 600)); w.cam.mode = 'shot'; w.cam.shot = null; w.camera.position.set(2, w.surface(2, -70) + 3, -70); w.cam.look.set(0, 0, -100); }
    else if (s === 'gal') { L.explore(3); await new Promise(r => setTimeout(r, 600)); w.cam.mode = 'shot'; w.cam.shot = null; w.camera.position.set(-20, w.surface(-20, 0) + 1.5, 0); w.cam.look.set(-15.6, w.surface(-15.6, -4.4) + 0.7, -4.4); }
    else if (s === 'walk') { L.explore(2); }
    else if (s === 'cairn') { L.explore(2); await new Promise(r => setTimeout(r, 600)); w.cam.mode = 'shot'; w.cam.shot = null; w.camera.position.set(4.6, w.surface(4.6, 38.6) + 1.3, 38.6); w.cam.look.set(2.2, w.surface(2.2, 35.5) + 0.5, 35.5); }
    else if (s === 'field') { L.explore(3); await new Promise(r => setTimeout(r, 600)); w.cam.mode = 'shot'; w.cam.shot = null; w.camera.position.set(-12, w.surface(-12, 4) + 1.6, 4); w.cam.look.set(-15.6, w.surface(-15.6, -4.4) + 0.8, -4.4); }
    else if (s[0] === 's') { L.startStation(+s.slice(1)); }
  }, s);
  await p.waitForTimeout(s[0] === 's' ? 6000 : 2500); await p.screenshot({ path: `${pre}_${s}.png` });
}
console.log('tier', await p.evaluate(() => window.__lc.tier), 'errors', JSON.stringify(errs.slice(0, 8))); await b.close();
