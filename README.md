# TIDELINE — Harbour Ice Curling

![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg) ![rank](https://make.fun/badge/best-curling-game-20261228-2125/mrzaepudin40/tideline-harbour-curling/rank.svg) ![reward](https://make.fun/badge/best-curling-game-20261228-2125/mrzaepudin40/tideline-harbour-curling/reward.svg)

Entry for [Make the best curling game](https://make.fun/bounty/best-curling-game-20261228-2125) on make.fun.

**Tideline** is a complete curling game on a frozen harbour — moored boats,
lantern posts, a scarf-wearing crowd behind the boards, banners, gulls and
mist around a boarded sheet of pebbled ice. You skip the Harbour Reds: call
the shot, set the weight, choose the turn, deliver, and sweep the stone home
on the brush beat as it curls late around the guards. It runs offline in a
desktop browser from static files, played with keyboard and mouse.

![Tideline cover — lantern night](screenshots/1-cover-lantern-night.jpg)

## Four harbour venues

- **Dawn Harbour** — first light, mist on the water.
- **Lantern Night** — the trophy final under lanterns, stars and floodlights.
- **Snowfall Quay** — snow settling on the boards and cabin roofs.
- **Golden Dusk** — last stone of the day, harbour turning gold.

Each venue re-dresses the water, ice, rings, lantern light, crowd scarves
and banners. Press **V** to cycle venues; tournament and season rounds pick
their own. Six stone handle sets (Classic Crimson to Lantern Gold) dress
the Reds' granite.

## The match

- **Full ends, real rules** — 4/6/8/10 ends, 8 stones per team, hammer and
  last-stone advantage, proper scoring (only stones beating the opponent's
  best count), blank ends keep the hammer, free-guard zone protection until
  the fifth stone, far hog-line removals, extra end on a tie.
- **Believable ice** — friction, rotation curl that grows as the stone slows
  (~1.2 m on a draw), near-elastic granite collisions: takeouts, raises,
  freezes, doubles and peels all emerge from the physics. Eight ice
  conditions rotate per end and change the weight.
- **Sweeping rhythm** — tap Space on the brush beat: perfect strokes polish
  harder, so the stone carries farther and holds its line, and the polished
  brush trail stays on the ice. Holding still sweeps; rhythm sweeps better.
  Sweepers' arms tire if you call it on every stone.
- **Called shots** — Draw, Guard, Takeout, Freeze, Peel, with the skip's
  broom on the target, a predicted curl line you can toggle, a 45-second
  shot clock, and honest weight-and-line feedback after every stone.
- **An AI skip with an end plan** — it simulates dozens of candidate
  deliveries on a cloned sheet (draws, tight guards, raises, freezes,
  peels), values shot rock, counters and buried stones, and plays to the
  plan: blank-or-deuce with hammer, force the single without it, steal
  under pressure, run them out with a lead. Sixteen named rival skips with
  styles and ratings, three strengths: Club, County, Championship.
- **Club scoreboard** — end-by-end grid, hammer marker, stones remaining,
  house-cam inset, and a live commentary ticker reading the end.

## Modes

- **Exhibition** vs any of the 16 rival skips over your choice of ends.
- **The Tideline Season** — an eight-rink round-robin league over seven
  rounds (the other rinks play around you, so the table moves), then
  semi-finals and a lantern-lit final.
- **The Tideline Trophy** — an eight-rink knockout, quarter-final to the
  lantern trophy under the lights.
- **Harbour Drills** — 24 one-stone challenges (button draw, freeze, raise,
  the double, the port, the runback, the Championship Stone) scored in
  lanterns, 72 to earn.
- **Two skips** hotseat, and **Practice ice** for grooving your weight.
- **24 harbour badges**, career stats, slow-motion shot replay with a
  trajectory trace, end recaps with a shot chart, progress saved locally.

## Controls

Mouse aims the broom, wheel sets weight, Q/E choose in-turn or out-turn,
keys 1–5 call the shot, Space delivers and then sweeps — tap it on the
brush beat for perfect strokes. Arrows/WASD also aim and set weight.
V cycles venue, R replays the last shot in slow motion, P pauses,
H opens help, Esc returns to the clubhouse.

## Sound

All synthesised WebAudio: granite rumble, the click of a takeout, broom
swish, crowd murmur and cheers, gulls, and the harbour bell.

## Running it

Open `game/index.html` from any static server, or run `node main.ts`
(Node 22+) to assemble `game/`, `screenshots/` and `dossier.json` into
`/output` (`MAKEFUN_OUTPUT_DIR` stands in outside the grader).
Tests: `node tests/tideline.test.mjs` — 22 checks over physics, scoring,
the free-guard rule, the AI skip and its end plans, drills, tournament,
season league, venues, badges, sweeping rhythm and the shot chart.

MIT licensed. Original game, art, names and sound.
