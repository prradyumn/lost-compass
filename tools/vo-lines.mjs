// Collect every line the game speaks, with who speaks it → tools/vo-lines.json (input for tools/vo-make.py).
import { LEVELS } from '../src/levels.js';
import { HOOK, SAY, DEPART } from '../src/lines.js';
import fs from 'fs';
const out = new Map(); const add = (who, text) => { if (text && !/…$/.test(text)) out.set(who + '|' + text, [who, text]); };
const NAMES = { nail: 'Iron nail', peg: 'Tent peg', pin: 'Safety pin', needle: 'Sewing needle', bell: 'Brass yak bell', mug: 'Aluminium mug', spoon: 'Wooden spoon', wool: 'Ball of yak wool' };
add('narrator', HOOK.title.text); HOOK.lines.forEach(([w, t]) => add(w, t));
for (const k of ['right', 'wrong', 'walk', 'walkOn', 'tapCard', 'tapThing', 'tapAct', 'tapEnd', 'strokeHow', 'strokeWrong', 'wrongWay']) add('grandpa', SAY[k]);
for (const k of ['pulled', 'notPulled', 'testRight', 'testSurprise']) add('narrator', SAY[k]);
add('pema', SAY.nearCamp); SAY.bound.forEach(t => add('grandpa', t)); DEPART.forEach(t => add('narrator', t)); [...SAY.pocket, ...SAY.pocketFix, ...SAY.finale].forEach(([w, t]) => add(w, t));
for (const n of Object.values(NAMES)) add('pema', SAY.testQ(n));
// the in-play question during the walk home (main.js finaleWalk)
add('pema', 'What should Pema do?'); ['That would lead us towards the magnet in my pocket, not north!', 'Yes! Far from the magnet, the needle can turn to north again.', 'Shaking does not help. The magnet keeps pulling the needle.'].forEach(t => add('grandpa', t));
for (const i of [1, 2, 3]) add('grandpa', `Try another end (${i} of 4)`);
for (const L of LEVELS) {
  (L.beat ? L.beat.lines : []).forEach(([w, t]) => add(w, t)); add('grandpa', L.walkGoal);
  if (L.run) {
    let slides = 0, chooseI = 0, ends = 0;
    const sim = new Proxy({ settled: true, magnet: { userData: { setMark() {} } }, strokes: 30 }, { get(t, k) { if (k in t) return t[k]; if (k === 'slide') return async () => (slides++ === 0 ? 'push' : 'pull'); if (k === 'testEnd') return async () => (ends++ < 2); if (k === 'at' || k === 'ends' || k === 'rodEnds') return () => ({ x: 50, y: 50 }); return async () => 0; } });
    const G = { wait: async () => {}, until: async () => {}, say: async (w, t) => add(w, t), goal: t => add('grandpa', t), tray() {}, tested: () => 8, showResults() {}, toast() {}, cheer() {}, sim,
      predict: async (q, o, c) => { add('pema', q); return c; }, observe: async t => add('grandpa', t), ask: async (q, o, c, whys) => { add('pema', q); whys.forEach(w => add('grandpa', w)); },
      act: async () => {}, label() {}, choose: async (p, c, labels, wrong) => { if (wrong) add('grandpa', wrong); return c >= 0 ? c : chooseI++; }, strokes: async () => {} };
    await L.run(G);
  }
  L.understand.lines.forEach(t => add('grandpa', t)); add('pema', L.understand.quiz.q); L.understand.quiz.why.forEach(t => add('grandpa', t));
}
for (const r of [true, false]) for (const s of [true, false]) { /* toast text is not spoken */ }
const list = [...out.values()]; fs.writeFileSync('tools/vo-lines.json', JSON.stringify(list, null, 1));
console.log(list.length, 'lines,', list.reduce((a, [, t]) => a + t.length, 0), 'chars');
