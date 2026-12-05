# Prompt to continue The Lost Compass in VS Code

Class 6 NCERT magnets game (Curiosity Ch. 4 "Exploring Magnets", SC06B03_L01_S03). Plain JS ES modules + CSS; Three.js r187 subset vendored in `vendor/`; animation is our own `src/tween.js` (GSAP-style `anim.to/from/fromTo/set/timeline/ticker`, no GSAP) (rebuild Three with `node tools/vendor-three.mjs` after editing `tools/three-entry.js`). Same UI design system as Light Up the Village (science 3).

## Run / build / test
- `npm run dev` (http://localhost:5173). `npm run build:single` → `dist-artifact/index.html` (one file, keep ≤ ~5 MB).
- `npm run playtest -- <1-6>` must print `COMPLETED` with `errors: []` after any gameplay change.
- Teacher shortcuts: press **T** (or hold the title 2 s). `window.__lc` exposes `startStation(n)`, `explore(n)`, `world`, `SIMS`, `pema`, `progress`, `voice`.

## Code map
See README. Key: `world.js` (plateau + characters + fog), `stations.js` (simulations), `levels.js` (scripts), `main.js` (flow and UI).

## Rules to keep
- Predict → Do → Observe → Explain; everyday words while playing, science terms only on the "You discovered" card.
- Physics stays honest: only iron/steel/nickel/cobalt are magnetic; avoid stainless steel and coins (ambiguous). A freely hanging magnet settles N–S; plain iron does not. Repulsion is the sure test. Stroking eye→tip with the north pole leaves the *eye* end pointing north.
- North is −z. Exploring uses a third-person chase camera behind Pema (`world.cam.yaw`, swings round as she turns); `world.camF` is the camera's forward on the ground. Joystick/WASD move relative to the camera; the compass needle is drawn relative to the camera's heading. Walking away from the camera uses the back-view sheets.
- The stream can't be waded; the only crossing is the wooden bridge (`BRIDGE`), and the guide trail and tap-to-walk route over it (`world.route`).
- Everything interactive looks tappable: amber pills (actions), glowing rings (choose one), paper tray cards, the stop pin.
- 2.5D: characters are camera-facing sprites (Ludo walk + talk sheets). Only the speaker animates.
- No ElevenLabs. New spoken lines go through `speak()`/`G.say()`, then `node tools/vo-lines.mjs` + `python3 tools/vo-make.py`.
- Keep it light: procedural 3D + painted WebP cut-outs, synthesized sounds, no new libraries. Single file is ~5.9 MB; don't grow it further without a reason.
- Look = 2D painted assets inside a 3D world: painted props atlas (`meadow_props.webp`, camera-facing billboards via `world.addPainted`), painted mountain panorama (`panorama.webp`), Ludo character sheets (talk, side walk, back walk). Colour grade lives in the custom tone-mapping chunk at the top of `world.js` (no post pass).
- Guidance: glowing chevron trail (`world.guide`) + floating pin; Pema is kept inside a corridor between the last stop and the next (`corridor()` in main.js), Grandpa calls her back.
- Focus (Do phase): `G.act/choose/strokes` call `focus()` in main.js: the camera leans in on the action (`sim.lean`, 0.12 for Hang so the N/S labels stay on screen), `#focus` dims the edges with a light pool + ring on the spot, the stop's title plaque is hidden during play. `observe/ask/predict` pull back (Observe/Explain). Idle >4 s: the button/ring gets `.wake`.
- Fog walk (stop 6): `compassOnly` hides the trail, beacon and edge pin; only the compass guides. Nudges point at the compass. The camp beacon reappears once the yak bells are heard.
- Experiment props reflect a painted studio env map (`STUDIO` in kit.js; props only, not the plateau). Blanket is calm indigo felt so props pop. Stop 1 objects are drawn ×1.3.
- Stroking (stop 5) holds the magnet at a slant (`TILT`), only its north end touching, as in NCERT.
- tween.js writes CSS `translate/rotate/scale` (added on top of the stylesheet's `transform` and `translate`), and clears them when neutral.
- Cinematics: `arrive()` (letterbox, characters take places, camera orbit, lower-third title) and `depart()` (fog rolls in, narration, trail lights up).

- Performance: no CSS backdrop-filter anywhere (it re-blurs the 3D view each frame). Quality tiers 0–3 (`world.setQuality`, main.js frame watch, `?q=N` to force): DPR 1.5/1.25/1/0.8, shadows 1024/512/off, grass 100/60/40%. `world.surface()` is an O(1) grid lookup, never a raycast. Small static meshes are merged by `bakeStatic()` (mark with `userData.bake`). ~120 draw calls.
- Painted props: depth-biased toward the camera by their radius (ground never slices them), dithered fade within ~3 m of the camera, hidden within CLEAR.z*2+3.5 of the station during close-ups (contact shadows too). The atlas was despilled and colour-bled into transparent pixels; redo that for any new keyed atlas.
- Stones are 3D only (user: painted stones looked copy-pasted). `World.rocks()`: 4 noise-sculpted shapes with fracture planes (mergeVertices + smooth normals), triplanar `graniteTex()`, moss/lichen/AO vertex colours; clusters of a big stone + leaning smaller ones, half-buried; stacked-stone cairns along the trail; pebbles along trail edges. Never put boulder/rock/cairn/mani cut-outs back (their atlas cells are blanked).
- Water: procedural shader in `World.water()` (flow noise normals, Fresnel sky + panorama reflection, bank-colour low reflections, pebbly bed, foam on banks/stones/steep stretches via `aRush`, wet gravel bank). Stream ribbon has 9 columns and follows the drawn surface.
- UI kit: src/img/ui/*.webp (ChatGPT, keyed): frame (parchment panels via border-image 88 fill), plank (walnut plaques), btn_saffron/btn_teal (lacquer buttons), coin (round tools), ring (compass bezel + joystick), flags. Styles in the "UI v3" block at the end of style.css; `border` shorthand resets border-image, so keep border-image `!important` there.
- Getting generated images into the container: draw the image full-size over the ChatGPT page, set the viewport to its size and `tab.screenshot()`: the JPG lands in /tmp/claude-tool-results/…; key magenta in Python.

## Ideas next
- Nepali/Hindi voice + text. A 7th stop for the electromagnet (links to Light Up the Village).
- Real low-end Android test.
