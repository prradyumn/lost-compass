# The Lost Compass

A Class 6 science game about magnets (NCERT *Curiosity*, Chapter 4 "Exploring Magnets", skill SC06B03_L01_S03). Summer above Thangu, North Sikkim: fog rolls in, Grandpa's compass breaks, and Pema has to learn a magnet's secrets on the way to the herders' camp. She walks a small open 3D plateau with Grandpa, stops at five places to experiment, makes her own compass, and uses it to walk north through the fog.

- **Stack:** plain JavaScript ES modules + CSS, with Three.js vendored in `vendor/` and our own tween engine in `src/tween.js` (GSAP was removed). No runtime packages.
- **Look:** a low-poly plateau built in code (terrain, peaks, stream, lake, grass, flags, fog) with 2D painted characters walking in it (2.5D). Characters are Ludo sprite sheets; icons and yaks were painted in ChatGPT on magenta and keyed out.
- **Run:** `npm i` once, then `npm run dev` (http://localhost:5173), or serve the folder with Live Server.
- **One-file build:** `npm run build:single` → `dist-artifact/index.html`.
- **Playtest:** `npx playwright install chromium` once; with the dev server running, `npm run playtest -- 1` (stops 1–5, 6 = the walk home).

## The five stops (Predict → Do → Observe → Explain)

1. **Stone hut – what does it pull?** Test 8 things. Iron and steel are pulled; the brass bell and aluminium mug are not (not every metal is magnetic).
2. **Stream – where does it pull most?** Iron sand clings at the ends; filings on paper line up from pole to pole (poles, always in pairs).
3. **Prayer flags – hang it free.** A hanging magnet always settles north–south; an iron peg stops anywhere. Tie a red thread on the north pole.
4. **Mani wall – push and pull.** Like poles repel, unlike attract. Repulsion finds the real magnet between two look-alike bars.
5. **Yak-hair tent – make a compass.** 30 strokes eye→tip, pin test, cork, float on water, turn the bowl, paint the north end.
6. **Through the fog.** The needle points at Pema's pocket (the magnet acts through cloth); move the magnets away, then walk north to the camp.

## Code map

- `src/world.js` – the plateau, fog, camera, walking characters (`Actor`), yaks, beacon.
- `src/stations.js` – the five simulations (real forces: 1/d³ pull, two-pole field lines, torque toward north, pole–pole forces, needle on water).
- `src/kit.js` – props built in code (magnets, objects, sand, paper, tripod, slab, needle, cork, bowl).
- `src/levels.js` – story beats, scripts, "You discovered" cards and quizzes.
- `src/main.js` – flow, exploring, the script API `G`, cards, tray, handles, stroking, nudges, the walk home, finale.
- `src/story.js`, `src/fx.js`, `src/lines.js`, `src/voice.js` + `src/vo/`, `src/audio.js`, `src/assets.js`.

## Voice-over

Baked offline with Kokoro (open-source TTS): Grandpa `hm_omega`, Pema `hf_alpha` (+9% pitch), narrator `hf_beta`. Missing clips fall back to the device voice.
```
pip install kokoro-onnx soundfile        # once; also needs ffmpeg
# model files once: kokoro-v1.0.int8.onnx + voices-v1.0.bin → tools/kokoro-model/
node tools/vo-lines.mjs
python3 tools/vo-make.py
```
