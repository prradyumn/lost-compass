import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--mute-audio'] }); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
const [url, out, wait] = process.argv.slice(2);
await p.goto(url); await p.waitForTimeout(+(wait || 4000)); await p.screenshot({ path: out }); console.log('errors', JSON.stringify(errs)); await b.close();
