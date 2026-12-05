// Fixed lines: the opening story, the pocket twist, nudges, test results and the finale.
export const HOOK = {
  title: { kicker: 'North Sikkim · summer', title: 'The Lost Compass', text: 'High above Thangu, the yak herders have moved up to their summer meadows.' },
  lines: [
    ['grandpa', 'Pema, the herders’ camp is up by the lake. We must take them Ama’s medicine before dark.'],
    ['pema', 'Grandpa, look! The clouds are coming down the mountain!'],
    ['grandpa', 'Fog. Up here it comes fast. Let me check my compass…'],
    ['pema', 'Oh no! It fell on the rock. The glass broke, and the needle is gone!', 'crack'],
    ['grandpa', 'In thick fog, every hill looks the same. We need something that always knows the way.'],
    ['pema', 'But we only have your old tin box…'],
    ['grandpa', 'There is a magnet in it. If we learn its secrets on the way, it can show us north.', 'prop'],
  ],
  prop: ['compass', 'magnet'], label: 'A broken compass and an old magnet',
};
export const SAY = {
  right: 'Well guessed!', wrong: 'Lots of people think that. Look closely!',
  walk: 'Drag the yellow knob to walk, or tap the ground.', walkOn: 'Follow the light to the next stop.', tapCard: 'Tap the button when you’re ready.',
  tapThing: 'Tap a thing from the tray to test it.', tapAct: 'Tap the yellow button.', tapEnd: 'Tap one of the glowing circles.',
  strokeHow: 'Drag the magnet along the needle, from the eye to the tip.', strokeWrong: 'Always the same way: from the eye to the tip. Then lift and start again.',
  pulled: 'The magnet pulled it!', notPulled: 'The magnet did not pull it.', testRight: 'Just as you guessed.', testSurprise: 'That’s a surprise!',
  testQ: name => `Will the magnet pull the ${name.toLowerCase()}?`,
  pocket: [['pema', 'Grandpa, look! The needle is pointing at me, not north!'], ['grandpa', 'Your pocket! You still have the magnet in it. A magnet pulls the needle, even through cloth.']],
  pocketFix: [['grandpa', 'Give the magnets to me. I will carry them in my bag, a few steps behind you.'], ['pema', 'The needle has swung back. Red end to the north!']],
  bound: ['Not that way, Pema! Stay close to the glowing trail.', 'Too far, Pema. Come back to the trail, the fog is thick out there.'],
  wrongWay: 'The red end of the needle points north. Walk that way!', nearCamp: 'I can hear yak bells! The camp must be close.',
  finale: [['narrator', 'Out of the fog, the herders’ tents and the lake appear, glowing in the evening light.'], ['pema', 'We made it! A needle, a cork and a magnet showed us the way.'], ['grandpa', 'And now you know a magnet’s secrets, Pema. You will never be lost.']],
};
// Narration as the fog thickens after each stop.
export const DEPART = [
  'The fog creeps down from the peaks. On to the stream.',
  'The clouds sink lower. Prayer flags flutter somewhere ahead.',
  'Now the fog has swallowed the snow peak. The mani wall is close.',
  'Thick fog everywhere. Only the trail, and the tent ahead.',
  'The fog is all around them now. Time to trust the compass.',
];
