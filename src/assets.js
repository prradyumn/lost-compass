// Every image the game loads. Literal `new URL(..., import.meta.url)` so the files work unbundled and bundled.
// Characters: Ludo (talking + walking sheets). Icons and yaks: painted in ChatGPT on magenta, keyed out.
export const IMG = {
  grandpa_anim: new URL('./img/props/grandpa_talk.webp', import.meta.url).href,
  pema_anim: new URL('./img/props/pema_talk.webp', import.meta.url).href,
  hand: new URL('./img/props/hand.webp', import.meta.url).href,
  yaks: new URL('./img/props/yaks.webp', import.meta.url).href,
};
// Side-view walk cycles (4×4 frames each).
export const WALK = {
  pema: { url: new URL('./img/props/pema_walk.webp', import.meta.url).href, cols: 4, rows: 4, frames: 16, fw: 145, fh: 330, facing: 'left', fps: 12 },
  grandpa: { url: new URL('./img/props/grandpa_walk.webp', import.meta.url).href, cols: 4, rows: 4, frames: 16, fw: 169, fh: 360, facing: 'right', fps: 11 },
  // walking away from the camera (north, up the screen)
  pema_back: { url: new URL('./img/props/pema_back.webp', import.meta.url).href, cols: 4, rows: 4, frames: 16, fw: 137, fh: 330, facing: 'none', fps: 12 },
  grandpa_back: { url: new URL('./img/props/grandpa_back.webp', import.meta.url).href, cols: 4, rows: 4, frames: 16, fw: 157, fh: 360, facing: 'none', fps: 11 },
};
// Painted icons (tray cards and story props).
export const ICON = {
  magnet: new URL('./img/icons/magnet.webp', import.meta.url).href,
  magnet2: new URL('./img/icons/magnet2.webp', import.meta.url).href,
  nail: new URL('./img/icons/nail.webp', import.meta.url).href,
  peg: new URL('./img/icons/peg.webp', import.meta.url).href,
  pin: new URL('./img/icons/pin.webp', import.meta.url).href,
  needle: new URL('./img/icons/needle.webp', import.meta.url).href,
  bell: new URL('./img/icons/bell.webp', import.meta.url).href,
  mug: new URL('./img/icons/mug.webp', import.meta.url).href,
  spoon: new URL('./img/icons/spoon.webp', import.meta.url).href,
  wool: new URL('./img/icons/wool.webp', import.meta.url).href,
  cork: new URL('./img/icons/cork.webp', import.meta.url).href,
  bowl: new URL('./img/icons/bowl.webp', import.meta.url).href,
  compass: new URL('./img/icons/compass.webp', import.meta.url).href,
  sand: new URL('./img/icons/sand.webp', import.meta.url).href,
  thread: new URL('./img/icons/thread.webp', import.meta.url).href,
};
export const YAKS = { fw: 313, fh: 234, h: 1.5 };
// Talking sprite sheets (cols × rows of frames); `facing` = which way the drawing looks.
export const SHEETS = {
  grandpa: { cols: 4, rows: 2, frames: 8, fw: 343, fh: 700, facing: 'right' },
  pema: { cols: 4, rows: 2, frames: 8, fw: 325, fh: 640, facing: 'left' },
};
// Painted 2D props for the meadow (ChatGPT, keyed out): an atlas of 12 cut-outs. Cell = uv rect, ar = atlas aspect.
export const PROPS_IMG = new URL('./img/props/meadow_props.webp', import.meta.url).href;
export const PANO_IMG = new URL('./img/props/panorama.webp', import.meta.url).href;
const AR = 1440 / 900;
export const PROP_CELLS = [
  { x: 0, y: 0.6667, w: 0.25, h: 0.3051 }, { x: 0.25, y: 0.6667, w: 0.25, h: 0.2209 }, { x: 0.5, y: 0.6667, w: 0.25, h: 0.1979 }, { x: 0.7786, y: 0.6667, w: 0.1928, h: 0.3333 },
  { x: 0, y: 0.3333, w: 0.25, h: 0.3114 }, { x: 0.25, y: 0.3333, w: 0.25, h: 0.2133 }, { x: 0.5108, y: 0.3333, w: 0.2283, h: 0.3333 }, { x: 0.75, y: 0.3333, w: 0.25, h: 0.2742 },
  { x: 0, y: 0, w: 0.25, h: 0.2659 }, { x: 0.25, y: 0, w: 0.25, h: 0.2519 }, { x: 0.5, y: 0, w: 0.25, h: 0.316 }, { x: 0.75, y: 0, w: 0.25, h: 0.2244 },
].map(c => ({ ...c, ar: AR }));
// names for the cells, in order
export const P = { boulder: 0, rock: 1, rocks: 2, cairn: 3, rhodo: 4, juniper: 5, grass: 6, primula: 7, tent: 8, hut: 9, chorten: 10, mani: 11 };
export const PANO_AR = 2048 / 683;
