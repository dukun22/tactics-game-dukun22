# Banner of the Nine Rivers — Turn-Based Tactics

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/dukun22/tactics-game-dukun22/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/dukun22/tactics-game-dukun22/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

A complete, original turn-based tactics campaign that plays offline in a
desktop browser from static files. Rowan of Emberford raises the old banner
against the Dusk Covenant and marches across nine rivers — from one burning
bridge to the Throne of Ash itself.

## What's inside

- **8 named chapters** on a parchment world map with connected nodes —
  Emberford Crossing, Siltpine Road, the Twin Delta, Caer Brannoc,
  Bellshore Fort, Mount Veyra Pass, the Ninth River and Cindral, the Ash
  Capital — with rout, seize, defend, escape and boss objectives.
- **12 named heroes** recruited across the campaign (Rowan, Bram, Selene,
  Tomas, Mira, Ansel, Lyra, Fenn, Kaede, Goran, Isolde, Cassian), each with
  a portrait, title, personal skill and growth rates; EXP, level-ups and
  optional **permadeath**.
- **19 classes** (River Lord, Ford Knight, Lance Cavalier, River Paladin,
  Longbow Archer, Marksman, Tide Mage, Storm Sage, Dawn Cleric, Pegasus
  Rider, Wyvern Rider, River Thief, Blade Dancer, Axe Fighter, Militia
  Soldier, Brigand, Dusk Cultist, Iron General, Warlord) with distinct
  movement, mounts, wings and armour drawn in code.
- **26 weapons** with might/hit/crit/range, effectiveness (bows vs fliers,
  hammers vs armour) and the **weapon triangle** sword > axe > lance.
- **16 skills** — Charisma, Vantage, Adept, Pavise, Astra, Sol, Luna,
  Wrath, Miracle, Canto, Locktouch, Nihil, Counter, Renewal, Deadeye, Flare.
- **17 enemy types + 8 named bosses**, from Garruk the Toll-Taker to
  Sovereign Malachar, driven by an AI that scores every move+attack,
  secures kills, hunts the lord and holds defensive terrain.
- **24×12 grid battles**: forests, hills, mountains, rivers, bridges,
  villages, forts and thrones with defence/avoid/healing; blue movement
  tiles, red attack fringe, path preview, combat forecast window with
  damage/hit/crit and counterattack, phase banners, unit cards, stat grid,
  terrain card, minimap, floating damage numbers.
- Story **dialog with portraits** before and after every chapter,
  **deployment screen**, victory rank (S/A/B/C), gold treasury, and a
  localStorage campaign save. Synthesised WebAudio music and sound effects;
  no network, no libraries, no image files — every pixel is drawn in code.

## Play

Serve the folder and open the game:

```sh
node serve.ts        # then open http://localhost:8080
```

Mouse or arrow keys + Enter to move and attack, `E` ends the turn,
`Esc` waits/undoes, `Tab` cycles ready units, `M` mutes.

## Source layout

- `game/data-units.js` — weapons, skills, classes, heroes, enemy types
- `game/data-maps.js` — terrain table and the 8 chapter maps/objectives
- `game/engine.js` — movement ranges, combat forecast/resolution, EXP
- `game/ai.js` — enemy planning and target scoring
- `game/campaign.js` — recruitment, save data, chapter rewards
- `game/render.js` — terrain tiles, unit figures, portraits, banners
- `game/ui.js` — HUD, unit card, forecast window, world map, minimap
- `game/audio.js` — WebAudio synth music and effects
- `game/main.js` — screens, input, battle flow, screenshot scenes

License: 0BSD.
