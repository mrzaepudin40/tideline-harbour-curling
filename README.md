# TIDELINE — Harbour Ice Curling

![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg) ![rank](https://make.fun/badge/best-curling-game-20261228-2125/mrzaepudin40/tideline-harbour-curling/rank.svg) ![reward](https://make.fun/badge/best-curling-game-20261228-2125/mrzaepudin40/tideline-harbour-curling/reward.svg)

Entry for [Make the best curling game](https://make.fun/bounty/best-curling-game-20261228-2125) on make.fun.

**Tideline** is a complete curling game on a frozen harbour at dawn — moored
boats, lantern posts, gulls and mist around a boarded sheet of pebbled ice.
You skip the Harbour Reds against Tidewater: call the shot, set the weight,
choose the turn, deliver, and sweep the stone home as it curls late around
the guards. It runs offline in a desktop browser from static files, played
with keyboard and mouse.

![Tideline cover](screenshots/1-cover-hammer-stone.jpg)

## The match

- **Full ends, real rules** — 4/6/8/10 ends, 8 stones per team, hammer and
  last-stone advantage, proper scoring (only stones beating the opponent's
  best count), blank ends keep the hammer, free-guard zone protection until
  the fifth stone, far hog-line removals, extra end on a tie.
- **Believable ice** — friction, rotation curl that grows as the stone slows
  (~1.2 m on a draw), near-elastic granite collisions: takeouts, raises,
  freezes, doubles and peels all emerge from the physics.
- **Sweeping that matters** — hold Space to sweep: the stone carries farther
  and holds its line, the polished brush trail stays on the ice, and the
  sweepers' arms tire if you call it on every stone.
- **Called shots** — Draw, Guard, Takeout, Freeze, Peel, with the skip's
  broom on the target and a predicted curl line you can toggle.
- **An AI skip that reads the house** — it simulates dozens of candidate
  deliveries on a cloned sheet, values shot rock, counters and buried
  stones, and plays to protect a lead or chase with the hammer. Three
  strengths: Club, County, Championship.
- **Ice that changes** — fresh pebble, morning frost, worn pebble, harbour
  mist and polished lanes rotate per end and change the weight.

## Modes

- **Exhibition** vs the AI skip over your choice of ends.
- **The Tideline Trophy** — an eight-rink knockout against seven named rival
  skips, from Marta Vane the draw artist to Captain Wren Okafor, rated 90.
- **Harbour Drills** — 12 one-stone challenges (button draw, freeze, raise,
  the double, the Lantern Shot) scored in lanterns, 36 to earn.
- **Two skips** hotseat, and **Practice ice** for grooving your weight.
- Shot **replay** (R), end recaps, career stats, and progress saved locally.

## Controls

Mouse aims the broom, wheel sets weight, Q/E choose in-turn or out-turn,
keys 1–5 call the shot, Space delivers and then sweeps while held.
Arrows/WASD also aim and set weight. P pauses, H opens help, Esc returns
to the clubhouse.

## Sound

All synthesised WebAudio: granite rumble, the click of a takeout, broom
swish, crowd murmur and cheers, gulls, and the harbour bell.

## Running it

Open `game/index.html` from any static server, or run `node main.ts`
(Node 22+) to assemble `game/`, `screenshots/` and `dossier.json` into
`/output` (`MAKEFUN_OUTPUT_DIR` stands in outside the grader).
Tests: `node tests/tideline.test.mjs` — 11 checks over physics, scoring,
the free-guard rule, the AI skip, drills and the tournament.

MIT licensed. Original game, art, names and sound.
