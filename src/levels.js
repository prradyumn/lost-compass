// The five stops of The Lost Compass, plus the walk home through the fog.
// Every stop follows Predict → Do → Observe → Explain in everyday words. The science names
// (magnetic material, poles, attraction, repulsion…) only appear on the "You discovered" card at the end.
// NCERT Class 6 Curiosity, Chapter 4 "Exploring Magnets" (skill SC06B03_L01_S03).

export const LEVELS = [
  {
    id: 1, spot: 'hut', station: 'Tester', title: 'What does it pull?', quest: 'Find what the magnet pulls', fog: 0.12,
    walkGoal: 'Walk to the stone hut', grade: 'Class 6 · Exploring Magnets',
    beat: { place: 'The stone hut', prop: ['magnet', 'nail', 'bell', 'wool'], label: 'Grandpa’s magnet and Pema’s bag', lines: [
      ['pema', 'Grandpa, why do you keep a magnet in your tin box?'],
      ['grandpa', 'It finds things I drop in the grass. But it does not pick up everything.'],
      ['pema', 'Then let’s test! Everything from my bag and your box.', 'prop'],
    ] },
    async run(G) {
      G.tray(['nail', 'bell', 'spoon', 'pin', 'mug', 'wool', 'peg', 'needle']);
      G.goal('Tap a thing to test it with the magnet');
      G.showResults(true);
      await G.until(() => G.tested() >= 8);
      await G.wait(600);
      await G.observe('The magnet pulled the nail, the tent peg, the safety pin and the needle. They are all made of iron or steel.');
      await G.ask('The brass bell and the aluminium mug are metal too. Did the magnet pull them?', ['Yes, a magnet pulls every metal', 'No, it pulls only some metals', 'Only shiny things get pulled'], 1,
        ['Look again: the bell and the mug did not move at all.', 'Right! A magnet pulls iron and steel, but not brass or aluminium.', 'The needle and the mug are both shiny, but only the needle was pulled.']);
    },
    understand: { science: 'Magnetic and non-magnetic materials', lines: [
      'Things a magnet pulls are made of magnetic materials, like iron and steel.',
      'Nickel and cobalt are magnetic too.',
      'Not every metal is magnetic. Brass and aluminium are not pulled.',
      'Wood, wool, rubber and glass are non-magnetic materials.',
    ], quiz: { q: 'A sewing needle is lost in a heap of yak wool. What is the quickest way to find it?', options: ['Move a magnet over the wool', 'Shake the wool hard', 'Shine a torch on it'], correct: 0,
      why: ['Yes! The steel needle jumps to the magnet; the wool stays put.', 'Shaking may hide it even deeper in the wool.', 'A tiny needle is hard to see, even with a torch.'] } },
  },
  {
    id: 2, spot: 'stream', station: 'Sand', title: 'Where does it pull most?', quest: 'Find the strongest parts of the magnet', fog: 0.28,
    walkGoal: 'Walk to the stream', grade: 'Class 6 · Exploring Magnets',
    beat: { place: 'The stream', prop: ['magnet', 'sand'], label: 'Black sand from the stream', lines: [
      ['pema', 'Grandpa, the sand by the stream is black and sparkly!'],
      ['grandpa', 'Some of that sand has iron in it. Pull the magnet through it, and see where the sand sticks.', 'prop'],
    ] },
    async run(G) {
      await G.predict('Where will most of the black sand stick to the magnet?', ['All over it, evenly', 'Mostly in the middle', 'Mostly at the two ends'], 2);
      G.goal('Drag the magnet through the sand');
      await G.act('Pull it through', () => G.sim.at(-0.22, 0.13, 0.04));
      G.goal(''); await G.sim.dip(); await G.wait(500);
      await G.observe('Look! Thick beards of sand at both ends, and almost none in the middle. The pull is strongest at the two ends.');
      await G.say('grandpa', 'Now a trick. We hide the magnet under a sheet of paper and sprinkle the sand on top.');
      await G.sim.underPaper();
      G.goal('Sprinkle the sand on the paper');
      await G.act('Sprinkle', () => G.sim.at(0.24, 0.12, 0.02)); G.goal(''); await G.sim.sprinkle();
      for (let i = 0; i < 3; i++) { G.goal(i ? `Tap the paper again (${i + 1} of 3)` : 'Tap the paper gently'); await G.act('Tap the paper', () => G.sim.at(0.36, 0.06, 0.15)); G.goal(''); await G.sim.tap(i); }
      await G.say('pema', 'The sand made curved lines, from one end of the magnet to the other!');
      await G.say('grandpa', 'And the most sand is crowded near the two ends again.');
      await G.predict('If a magnet breaks into two pieces, where will each piece pull the most?', ['At both ends of each piece', 'Only at the broken end', 'Nowhere. It stops working'], 0);
      await G.observe('Grandpa’s old magnet once broke in two. He pulled each piece through the sand: each piece got a beard of sand at both of its ends. Each piece was a whole magnet!');
    },
    understand: { science: 'The poles of a magnet', lines: [
      'A magnet pulls most strongly near its two ends. These ends are called its poles.',
      'Every magnet has two poles.',
      'Poles always come in pairs. Even a broken piece of a magnet has two poles.',
      'Iron filings on paper line up in curves from one pole to the other.',
    ], quiz: { q: 'You want to lift a pin with a bar magnet. Which part should touch the pin?', options: ['The middle of the magnet', 'One of its ends', 'Any part, it is the same'], correct: 1,
      why: ['The middle pulls only weakly. Remember the sand?', 'Yes! The poles, at the ends, pull the strongest.', 'Not quite. The ends pull much more strongly than the middle.'] } },
  },
  {
    id: 3, spot: 'flags', station: 'Hang', title: 'Hang it free', quest: 'Find the way a magnet points', fog: 0.42,
    walkGoal: 'Walk to the prayer flags', grade: 'Class 6 · Exploring Magnets',
    beat: { place: 'The prayer flags', prop: ['magnet', 'thread'], label: 'A magnet on a thread', lines: [
      ['grandpa', 'Long ago, travellers noticed something strange about magnets. Let’s hang ours from a thread, so it can turn freely.'],
      ['pema', 'Here, behind the big rock, out of the wind.'],
      ['grandpa', 'Good. This morning the big snow peak was there, in the north, behind the herders’ camp.', 'prop'],
    ] },
    async run(G) {
      G.label('▲ North · the snow peak', () => G.sim.northMark()); G.label('South ▼', () => G.sim.southMark());
      await G.predict('When the hanging magnet stops turning, which way will it point?', ['A different way each time', 'The same way every time', 'Always towards Pema'], 1);
      const stops = [];
      for (let i = 0; i < 3; i++) { G.goal(i ? `Spin it again (${i + 1} of 3)` : 'Give the magnet a spin'); await G.act('Spin', () => G.sim.at(0.2, 0.3, 0)); G.goal('Wait for it to stop…'); stops.push(await G.sim.spin()); G.cheer(); }
      G.goal(''); G.sim.showLine(); await G.wait(1200);
      await G.observe('Three spins, and every time it stopped pointing the same way: one end to the north, towards the snow peak, the other end to the south.');
      await G.say('grandpa', 'Now let’s hang my iron tent peg the same way. It looks a bit like a magnet, doesn’t it?');
      G.sim.hideLine(); G.sim.usePeg(true);
      for (let i = 0; i < 2; i++) { G.goal(i ? 'Spin the tent peg again' : 'Spin the tent peg'); await G.act('Spin', () => G.sim.at(0.2, 0.3, 0)); G.goal('Wait for it to stop…'); await G.sim.spin(); }
      G.goal('');
      await G.ask('The magnet always stopped north–south. Why didn’t the tent peg?', ['It is not a magnet, so it does not turn north–south', 'It is too heavy to turn', 'The thread was too long'], 0,
        ['Yes! Only a magnet turns to point north–south. Plain iron can stop any way.', 'It turned easily. It just did not stop in any special direction.', 'The thread was the same one we used for the magnet.']);
      G.sim.usePeg(false); G.sim.spin(); await G.until(() => G.sim.settled); G.sim.showLine();
      await G.say('grandpa', 'Let’s tie a red thread on the end that points north. We’ll call it the north end.');
      G.goal('Tap the end that points north');
      await G.choose(() => G.sim.ends(), 0, ['North end', 'South end'], 'That end points south, towards us. Tap the end that points to the snow peak.');
      G.sim.magnet.userData.setMark('thread'); G.cheer(); G.goal('');
      await G.say('pema', 'Red thread on the north end. Now I won’t forget!');
    },
    understand: { science: 'A magnet points north–south', lines: [
      'A magnet that can turn freely always comes to rest pointing north–south.',
      'The end that points north is its north pole. The other end is its south pole.',
      'A piece of iron that is not a magnet can stop in any direction.',
      'This happens because the Earth itself behaves like a giant magnet.',
    ], quiz: { q: 'You are lost in fog with no compass, but you have a bar magnet and a thread. What can you do?', options: ['Hang the magnet. It will point north–south', 'Throw the magnet. It lands pointing north', 'Hold it up. It will pull you north'], correct: 0,
      why: ['Yes! A freely hanging magnet settles north–south, just like ours did.', 'A thrown magnet just lands any way. It must be free to turn.', 'The Earth turns the magnet, but it is far too weak to pull you.'] } },
  },
  {
    id: 4, spot: 'mani', station: 'Pair', title: 'Push and pull', quest: 'Find out how two magnets behave', fog: 0.58,
    walkGoal: 'Walk to the mani wall', grade: 'Class 6 · Exploring Magnets',
    beat: { place: 'The mani wall', prop: ['magnet', 'magnet2'], label: 'Two magnets', lines: [
      ['pema', 'Grandpa, there is a second magnet in your box!'],
      ['grandpa', 'That old one has a red mark on its north end. Ours has your red thread on its north end. Let’s put them on this flat stone.', 'prop'],
    ] },
    async run(G) {
      await G.predict('Pema brings the two north ends close together. What will happen?', ['They pull together', 'They push apart', 'Nothing happens'], 1);
      G.goal('Slide your magnet closer');
      let r = 'pull'; do { await G.act('Slide closer', () => G.sim.at(0.36, 0.05, 0)); G.goal(''); r = await G.sim.slide(); if (r !== 'push') G.goal('Slide it closer again'); } while (r !== 'push');
      await G.observe('The two north ends pushed each other away! You could feel the push before they even touched.');
      G.goal('Turn your magnet around');
      await G.act('⟲  Turn', () => G.sim.at(0.24, 0.08, 0)); await G.sim.turn();
      G.goal('Now slide it closer');
      r = 'push'; do { await G.act('Slide closer', () => G.sim.at(0.36, 0.05, 0)); G.goal(''); r = await G.sim.slide(); if (r !== 'pull') G.goal('Slide it closer again'); } while (r !== 'pull');
      G.cheer();
      await G.observe('Click! A north end and a south end pulled together and snapped shut.');
      await G.ask('Two south ends come close. What will happen?', ['They pull together', 'They push apart', 'Nothing happens'], 1,
        ['Not this time. Only different ends pull together.', 'Yes! Two of the same ends always push apart: north–north, or south–south.', 'They do something: you would feel a push.']);
      await G.say('grandpa', 'Now a puzzle. These two bars look the same. One is a magnet, one is plain iron. Find the magnet!');
      G.sim.rods(); await G.wait(400);
      const seen = new Set(); let pushed = false;
      G.goal('Bring your north end to each end of both bars');
      while (!(pushed && seen.size >= 3) && seen.size < 4) { const i = await G.choose(() => G.sim.rodEnds(), -1, ['Bar 1, left end', 'Bar 1, right end', 'Bar 2, left end', 'Bar 2, right end']); seen.add(i); const pull = await G.sim.testEnd(i); if (!pull) pushed = true; G.toast(pull ? 'Pulled' : 'Pushed away!', !pull); G.goal(seen.size < 4 ? `Try another end (${seen.size} of 4)` : ''); }
      G.goal('');
      await G.ask('Which bar is the magnet?', ['Bar 1', 'Bar 2'], 1,
        ['Bar 1 was pulled at both ends. Plain iron is always pulled, never pushed.', 'Yes! Bar 2 pushed away at one end. Only a magnet can push another magnet.']);
    },
    understand: { science: 'Attraction and repulsion', lines: [
      'Unlike poles attract: a north pole and a south pole pull together.',
      'Like poles repel: two north poles, or two south poles, push apart.',
      'Iron is pulled by both poles of a magnet. It is never pushed away.',
      'So pushing apart, called repulsion, is the sure test for a magnet.',
    ], quiz: { q: 'Two toy train carriages have magnets at their ends, but they will not join. What should you do?', options: ['Turn one carriage around', 'Push them harder', 'Paint the magnets red'], correct: 0,
      why: ['Yes! Turning it brings different poles face to face, and they pull together.', 'Like poles keep pushing back, however hard you push.', 'Paint does not change the poles.'] } },
  },
  {
    id: 5, spot: 'tent', station: 'Needle', title: 'Make a compass', quest: 'Make a needle that finds north', fog: 0.78,
    walkGoal: 'Walk to the yak-hair tent', grade: 'Class 6 · Exploring Magnets',
    beat: { place: 'The yak-hair tent', prop: ['needle', 'magnet', 'cork', 'bowl'], label: 'A needle, a magnet, a cork and a bowl', lines: [
      ['pema', 'Grandpa, the fog is so thick now. I can’t even see the snow peak.'],
      ['grandpa', 'Then we make our own compass, the way my father taught me. A sewing needle, our magnet, a cork and a bowl of water.', 'prop'],
      ['pema', 'Can a needle really turn into a magnet?'],
      ['grandpa', 'Let’s find out.'],
    ] },
    async run(G) {
      await G.say('grandpa', 'Stroke the needle with the red-thread end of the magnet, from the eye to the tip. Then lift the magnet and start again. Always the same way!');
      G.goal('Stroke the needle from the eye to the tip');
      await G.strokes(30);
      G.goal('');
      await G.predict('After thirty strokes, will the needle pick up a safety pin?', ['Yes, it will', 'No, it won’t'], 0);
      G.goal('Touch the needle to a safety pin'); await G.act('Touch a pin', () => G.sim.at(0.12, 0.05, 0.16)); G.goal('');
      await G.sim.pinTest();
      await G.observe('The needle picked up the pin! Stroking it with the magnet made the needle a magnet too.');
      G.goal('Push the needle through the cork'); await G.act('Into the cork', () => G.sim.at(0, 0.06, 0.07)); G.goal(''); await G.sim.corkIt();
      await G.predict('What will the needle do when it floats on the water?', ['Spin round and round', 'Sink to the bottom', 'Turn, then stop pointing north–south'], 2);
      G.goal('Float it on the water'); await G.act('Float it', () => G.sim.at(0.12, 0.12, -0.08)); G.goal('Watch the needle…'); await G.sim.floatIt(); G.cheer();
      for (let i = 0; i < 2; i++) { G.goal(i ? 'Turn the bowl once more' : 'Turn the bowl to test it'); await G.act('⟲  Turn the bowl', () => G.sim.at(0.3, 0.06, -0.08)); G.goal('Watch the needle…'); await G.sim.turnBowl(); }
      G.goal('');
      await G.observe('Every time, the needle swung back to point north–south. Pema, you made a compass!');
      await G.say('grandpa', 'Which end points north? Let’s paint that end red, like a real compass.');
      G.goal('Tap the end of the needle that points north');
      await G.choose(() => G.sim.ends(), 0, ['Eye end', 'Tip end'], 'That end points south. Tap the end that points the same way as before: north, away from us.');
      G.sim.paintEnd(true); G.cheer(); G.goal('');
      await G.say('pema', 'The eye end points north! I’ll paint it red.');
    },
    understand: { science: 'Making a compass', lines: [
      'Stroking an iron needle 30 to 40 times with one pole of a magnet, always the same way, turns it into a magnet.',
      'A magnetised needle that can turn freely, floating on water, points north–south.',
      'A compass is a small magnet shaped like a needle that turns freely. Its north end is often painted red.',
      'Long ago, sailors in India used a matsya-yantra: a magnetised iron fish floating in a bowl of oil.',
    ], quiz: { q: 'Which of these could you turn into a compass needle?', options: ['A steel sewing needle', 'A copper wire', 'A wooden toothpick'], correct: 0,
      why: ['Yes! Steel is magnetic, so stroking makes it a magnet.', 'Copper is not magnetic, so it cannot be made into a magnet this way.', 'Wood is not magnetic at all.'] } },
  },
  {
    id: 6, spot: 'camp', station: null, title: 'Through the fog', quest: 'Use your compass to reach the camp', fog: 0.95,
    walkGoal: 'Walk north to the herders’ camp', grade: 'Class 6 · Exploring Magnets',
    beat: { place: 'Into the fog', prop: ['bowl'], label: 'Pema’s compass', lines: [
      ['grandpa', 'The camp is north, by the lake. Hold the compass level, and walk where the red end points.', 'prop'],
      ['pema', 'Let’s go! Stay close, Grandpa.'],
    ] },
    understand: { science: 'Taking care of magnets', lines: [
      'A magnet can act through cloth, paper, wood and glass. That is why it pulled the needle through Pema’s pocket.',
      'Keep magnets away from a compass, and away from phones and remote controls.',
      'Heating, hammering or dropping a magnet makes it weaker.',
      'Store bar magnets in pairs, with unlike poles side by side, a piece of wood between them, and two small iron pieces across their ends.',
    ], quiz: { q: 'Pema’s compass needle points at her pocket instead of north. What is the best thing to do?', options: ['Move the magnet away from the compass', 'Shake the compass hard', 'Walk where the needle points'], correct: 0,
      why: ['Yes! With the magnet far away, the needle settles north–south again.', 'Shaking does not help. The magnet keeps pulling the needle.', 'That would lead you towards the magnet, not north!'] } },
  },
];
