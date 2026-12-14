# Ember Banner — Turn-Based Tactics

[![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/lebahclipper/tactics-game/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/lebahclipper/tactics-game/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

An original turn-based tactics campaign built for the make.fun bounty
"Make the best turn-based tactics game". Five heroes — a knight, an archer,
an ember mage, a cleric and a charging lancer — fight the Bannerfall host
across three hand-made 12×9 maps: a river ford, a pinewood ambush and the
keep of Warlord Vex.

## How it plays

- **Your phase, then theirs.** A turn-order strip shows every hero in acting
  order; each hero moves once and acts once per phase.
- **Movement with terrain costs.** Blue tiles are reachable squares
  (Dijkstra over terrain: pinewood and hills cost 2, rivers and crags block,
  bridges are the only crossing). The exact route previews on hover, and a
  faint red ring shows every tile the hero could strike after moving.
- **Damage forecast before you commit.** Hover a red foe to see damage, hit
  %, crit %, charge bonuses and whether they will counterattack — and why a
  shot might miss (forest cover adds evasion).
- **Classes that combine.** The archer shoots range 2–3 (+1 from a hill),
  the mage's ember burst splashes foes beside the target, the cleric heals
  12 HP, the lancer gains +4 damage after charging 4+ tiles, and the knight
  shrugs off counterattacks.
- **Terrain that changes the plan.** Pinewood +2 DEF/+15% evade, hills +1
  DEF, villages and fortresses heal, and holding the fortress for two turns
  wins a stage without routing everyone.
- **An enemy that thinks.** Each foe scores every reachable square by damage
  dealt, cover, kill potential and wounded-hero hunting; acolytes heal their
  side, hexers ignore half your armour, and Warlord Vex ends the war when he
  falls.

Win by routing every foe, felling Vex, or holding the fortress. Lose if all
five heroes fall. Wounds partly carry between stages.

## Controls

Mouse: click hero → blue tile to move → red foe to attack (or green ally for
the cleric to heal). Keyboard: arrows/WASD move the cursor, Enter selects,
Space waits, Tab cycles heroes, E ends the turn, Esc cancels, H help,
M mute, R restart. Add `?seed=N` for a deterministic battle;
`?shot=cover|battle|boss|victory` stages the screenshot scenes.

## Run it

Static files, no build step, no network requests, no libraries — canvas 2D
and WebAudio only:

```sh
node serve.ts          # then open http://localhost:8080
```

Or open `game/index.html` directly in desktop Chrome.

Hand-in program (Node 22): `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
copies `game/` and `screenshots/` to the output and writes `dossier.json`
with the vendored make.fun library in `vendor/makefun-game.ts`.

## Layout

- `game/src/config.js` — board geometry and palette
- `game/src/terrain.js` — terrain rules and the three campaign maps
- `game/src/units.js` — hero and foe classes
- `game/src/pathfinding.js` — movement range, routes, weapon rings
- `game/src/combat.js` — forecasts, strikes, counters, splash, healing
- `game/src/ai.js` — enemy square-scoring brain
- `game/src/render.js` — board, sprites, overlays, HUD, forecast panel
- `game/src/input.js` — mouse and keyboard control
- `game/src/main.js` — phase loop, stage flow, screenshot scenes
- `game/src/audio.js`, `game/src/random.js` — synth sounds, seeded RNG

MIT licensed. Screenshots in `screenshots/` are real renders of the game.
