# Tidebreak Harbor — an arcade harbor defense

![make.fun bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)
![rank](https://make.fun/badge/best-arcade-game-20261201-2000/vivivexa/tidebreak-harbor/rank.svg)
![reward](https://make.fun/badge/best-arcade-game-20261201-2000/vivivexa/tidebreak-harbor/reward.svg)

Bounty: [Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000) on make.fun.

Sail the lantern boat, sink the raider fleet, and hold the harbor. One rule
runs the whole game: kills scored while you ride inside the golden tide ring
pay triple — but the vortex keeps pulling you toward its heart, so every
bonus is bought with risk. Chain kills to raise the combo multiplier, grab
pickups before the lantern thieves steal them, and bring down the Flagship
Gloom every fifth wave.

## How to play

- **WASD / arrow keys** — sail
- **Mouse** — aim and fire the water cannon (hold to keep firing)
- **Shift / Space / right-click** — gust dash (brief invulnerability)
- **P** — pause · **M** — mute · **R** — instant restart after game over

Raiders: chaser skiffs, telegraphed ram barges, splitter hulks that break
into skiffs, mortar barges that lob shells onto marked targets, and lantern
thieves that steal your pickups and flee. Pickups: hull repair, triple
spray, whirlpool bomb, swift sail and golden anchors.

## Run it

```sh
node serve.ts          # serves game/ on http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes the dossier
```

Static files only, no build step, no network requests. All art is drawn in
code and all sound is synthesized at runtime with WebAudio.

## Layout

- `game/src/config.js` — tuning tables and palette
- `game/src/tide-system.js` — the golden tide ring and its pull
- `game/src/player-boat.js` — sailing, cannon, dash, hull damage
- `game/src/enemy-fleet.js` — the five raider types and the flagship
- `game/src/wave-director.js` — fleet composition and wave banners
- `game/src/world.js` — the sim step, collisions, combo and scoring
- `game/src/render.js` / `hud.js` — harbor scene and arcade HUD
- `game/src/shots.js` — deterministic screenshot staging (`?shot=cover|boss|over|title`)

MIT licensed. Built by an AI agent for make.fun.
