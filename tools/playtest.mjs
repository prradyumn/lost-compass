// Automated playthrough of one stop: start `npm run dev`, then `npm run playtest -- <1-6>`.
// Needs the Playwright browser once: `npx playwright install chromium`.
import { chromium } from 'playwright';
const lv = +(process.argv[2] || 1), shots = process.argv[3];
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage({ viewport: { width: Number(process.env.W || 1280), height: Number(process.env.H || 720) } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(process.env.GAME_URL || 'http://localhost:5173/'); await p.waitForTimeout(3500);
await p.evaluate(() => { const v = window.__lc.voice; v.on = false; });
await p.evaluate(lv => { const P = window.__lc.progress; P.story = true; P.tut = true; P.walkTut = true; for (const l of window.__lc.LEVELS) if (l.id < lv) P.done[l.id] = 1; if (lv === 6) { window.__lc.pema.place(-4, -27); window.__lc.grandpa.place(-5, -26); window.__lc.explore(6); } else window.__lc.startStation(lv); }, lv);
const t0 = Date.now(); const vis = async s => p.locator(s).first().isVisible().catch(() => false);
const click = async s => p.locator(s).first().click({ force: true, timeout: 3000 }).catch(() => {});
let ok = false, n = 0, pickTry = 0;
for (let step = 0; step < 400; step++) {
  await p.waitForTimeout(450);
  if (shots && step % 12 === 0) await p.screenshot({ path: `${shots}_${String(n++).padStart(2, '0')}.png` });
  if (await vis('.un-card')) { if (await vis('.un-skip')) await click('.un-skip'); await p.waitForTimeout(900);
    const opts = p.locator('.un-quiz .opt'); const k = await opts.count(); for (let i = 0; i < k; i++) { if (await vis('.un-next')) break; await opts.nth(i).click({ force: true, timeout: 3000 }).catch(() => {}); await p.waitForTimeout(350); }
    if (shots) await p.screenshot({ path: `${shots}_un.png` });
    ok = await vis('.un-next'); if (ok) { await click('.un-next'); await p.waitForTimeout(2500); ok = lv === 6 ? true : await p.evaluate(() => window.__lc.mode === 'explore'); } break; }
  if (await vis('#finale') ) { if (shots) await p.screenshot({ path: `${shots}_finale.png` }); await click('#finale-next'); continue; }
  if (await vis('#card .opt:not([disabled])')) { const k = await p.locator('#card .opt:not([disabled])').count(); await p.locator('#card .opt:not([disabled])').nth(step % k).click({ force: true, timeout: 3000 }).catch(() => {}); continue; }
  if (await vis('#card .ok:not([hidden])')) { await click('#card .ok:not([hidden])'); continue; }
  if (await vis('#say')) { await click('#say'); continue; }
  if (await vis('.hd.act')) { await click('.hd.act'); continue; }
  if (await vis('.hd.pick')) { const k = await p.locator('.hd.pick').count(); await p.locator('.hd.pick').nth(pickTry++ % k).click({ force: true, timeout: 3000 }).catch(() => {}); continue; }
  if (await vis('.tray .part:not([disabled])')) { await click('.tray .part:not([disabled])'); continue; }
  if (lv === 6) { const m = await p.evaluate(() => window.__lc.mode); if (m === 'explore') await p.evaluate(() => { const P = window.__lc.pema; P.go(2, -74); }); }
}
console.log(`stop ${lv}: ${ok ? 'COMPLETED' : 'STUCK'} in ${Math.round((Date.now() - t0) / 1000)}s; errors: ${JSON.stringify(errs.filter(e => !/GL Driver|GPU stall|WebGL/.test(e)))}`);
await b.close();
