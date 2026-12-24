# TIDELINE POST — one courier, one flooded valley, every delivery before the water rises

An open-world parcel round in the flooded valley of Brinewick. You are the
valley courier: take parcels from the stilt-village post house and deliver
them to the lighthouse keeper, the sister in the sunken chapel, the miller,
the farmer, the beacon watchman and the ferryman — eight parcels, each
against the turning tide.

Cross the valley your way:

- **On foot** along the stone causeway — until high tide drowns its middle.
- **By rowboat** from Eelwater Dock, straight across the Mirror Lake.
- **By hand-cart** over the ridge track, fast on firm ground, slow on grass.

Ring the eight hidden tide-bells, watch the tide gauge, open the parchment
map (M) to plot your route, and mind the clock: a late parcel gets soggy.

## Play

Static files, no build step, no network. Serve `game/` with any static
server, or run `node serve.ts` and open http://localhost:8080.

Controls: WASD / arrows to move, Shift to sprint, E to take the boat or
cart (and step off), M for the map, R to restart the round.

## Layout

- `game/src/world.js` — terrain, landmarks, paths, the valley itself
- `game/src/courier.js` — feet, rowboat and hand-cart movement
- `game/src/quests.js` — the parcel round, tide clock, stamps and bells
- `game/src/render.js` — oblique canvas rendering, light of the hour
- `game/src/hud.js` — quest card, minimap, parchment map, tide gauge
- `game/src/audio.js` — procedural WebAudio: water, gulls, bells, plucks
- `game/src/main.js` — input, frame loop, camera, screenshot scenes
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`

MIT licensed. All art, names and sounds are original and generated in code.
