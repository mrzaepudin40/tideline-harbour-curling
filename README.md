# TIDELINE — Harbour Ice Curling

![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg) ![rank](https://make.fun/badge/best-curling-game-20261228-2125/mrzaepudin40/tideline-harbour-curling/rank.svg) ![reward](https://make.fun/badge/best-curling-game-20261228-2125/mrzaepudin40/tideline-harbour-curling/reward.svg)

Entry for [Make the best curling game](https://make.fun/bounty/best-curling-game-20261228-2125) on make.fun.

**Tideline** is a complete curling game on a frozen harbour — moored boats,
lantern posts, a scarf-wearing crowd behind the boards, banners, gulls and
mist around a boarded sheet of pebbled ice. You skip the Harbour Reds: call
the shot, set the weight, choose the turn and the spin, deliver, and sweep
the stone home on the brush beat as it curls late around the guards. It runs
offline in a desktop browser from static files, played with keyboard and mouse.

![Tideline cover — Festival Ice](screenshots/1-cover-festival-hammer.jpg)

## Six harbour venues

- **Dawn Harbour** — first light, mist on the water.
- **Lantern Night** — stars, floodlights and lantern light on the ice.
- **Snowfall Quay** — snow settling on the boards and cabin roofs.
- **Golden Dusk** — last stone of the day, harbour turning gold.
- **Aurora Fjord** — green ribbons over the fjord, reflected in the water.
- **Festival Ice** — fireworks over the harbour, the whole town on the boards.

Each venue re-dresses the water, ice, rings, lantern light, crowd scarves
and banners. Long lantern shadows, an ice sheen band, frost at the edges,
drifting mist, a crowd wave and swaying bunting keep the sheet cinematic
while the top-down read stays clear. Press **V** to cycle venues; career,
season and trophy rounds pick their own. Six stone handle sets (Classic
Crimson to Lantern Gold) dress the Reds' granite.

## The match

- **Full ends, real rules** — 4/6/8/10 ends, 8 stones per team, hammer and
  last-stone advantage, proper scoring (only stones beating the opponent's
  best count), blank ends keep the hammer, free-guard zone protection until
  the fifth stone, far hog-line removals, extra end on a tie.
- **Believable ice** — friction, rotation curl that grows as the stone slows
  (~1.2 m on a draw), near-elastic granite collisions: takeouts, raises,
  freezes, doubles and peels all emerge from the physics. Eight ice
  conditions rotate per end and change the weight.
- **Spin dial** — Z/X wind the rotation from a lazy 0.5× to a wound-up 1.5×,
  so the same weight can hold a line or bend hard around a guard.
- **Ice wear map** — swept lanes polish (quicker, straighter), stone traffic
  and collisions roughen the sheet (grippier, more curl). The lanes stay
  visible on the ice, later stones play through them, and re-pebbling fades
  them between ends. The recap tells you what the sheet has become.
- **Sweeping rhythm** — tap Space on the brush beat: perfect strokes polish
  harder, so the stone carries farther and holds its line, and the glossy
  brush trail with broom-stroke chevrons stays on the ice. Sweepers' arms
  tire if you call it on every stone.
- **Called shots** — Draw, Guard, Takeout, Freeze, Peel, announced on a
  banner over the sheet with the pulsing target ring in the house, a
  predicted curl line you can toggle, a 45-second shot clock, and honest
  weight-and-line feedback after every stone.
- **Tactics cards** — between ends, pick the plan: Aggressive Peel, Patient
  Draw, Guard Wall, Steal Pressure, Blank & Bank, Hammer Hunt. The card
  bends the AI skip's shot selection and carries a promise the end can keep
  or break, tracked in the match report.
- **An AI skip with an end plan** — it simulates dozens of candidate
  deliveries on a cloned sheet (draws, tight guards, raises, freezes,
  peels), values shot rock, counters and buried stones, and plays to the
  plan: blank-or-deuce with hammer, force the single without it, steal
  under pressure, run them out with a lead. At Championship strength it
  looks two plies deep on the last four stones, pricing your best reply
  before committing. Twenty-four named rival skips with styles and ratings,
  three strengths: Club, County, Championship.
- **Club scoreboard and play-by-play** — end-by-end grid, hammer marker,
  stones remaining, shot-rock glow, house-cam inset, and a state-aware
  play-by-play feed calling every stone in harbour voice. The final recap
  is a match report card: shot percentages by call, the turning-point end,
  tactics promises kept, perfect sweeps.

## Modes

- **Exhibition** vs any of the 24 rival skips over your choice of ends.
- **The Tideline Career** — season after season up the harbour ladder: four
  divisions from Harbour League to the Lantern Premier, eight matches a
  season, promotion at 14 points, relegation at four or fewer, honours on
  the clubhouse wall, and one rival who keeps finding you.
- **The Tideline Season** — an eight-rink round-robin league over seven
  rounds (the other rinks play around you, so the table moves), then
  semi-finals and a final under the aurora.
- **The Tideline Trophy** — an eight-rink knockout, quarter-final to the
  festival final under fireworks.
- **Harbour Drills** — 36 one-stone challenges (button draw, freeze, raise,
  the double, the port, the runback, the in-off, the Festival Final) scored
  in lanterns, 108 to earn.
- **The Shot Lab** — design a house position stone by stone, throw one at
  it, and share the puzzle as a code (`TL3-…`). Six preset positions from
  the Buried Button to Clear the House.
- **Two skips** hotseat, and **Practice ice** for grooving your weight.
- **36 harbour badges**, career stats, slow-motion shot replay with a
  trajectory trace, end recaps with a shot chart, progress saved locally.

## Controls

Mouse aims the broom, wheel sets weight, Q/E choose in-turn or out-turn,
Z/X set the spin dial, keys 1–5 call the shot, Space delivers and then
sweeps — tap it on the brush beat for perfect strokes. Arrows/WASD also
aim and set weight. In the Shot Lab, click the sheet to place stones.
V cycles venue, R replays the last shot in slow motion, P pauses,
H opens help, Esc returns to the clubhouse.

## Sound

All synthesised WebAudio: granite rumble, the click of a takeout, broom
swish, crowd murmur and cheers, gulls, and the harbour bell.

## Running it

Open `game/index.html` from any static server, or run `node main.ts`
(Node 22+) to assemble `game/`, `screenshots/` and `dossier.json` into
`/output` (`MAKEFUN_OUTPUT_DIR` stands in outside the grader).
Tests: `node tests/tideline.test.mjs` — 30 checks over physics, scoring,
the free-guard rule, the AI skip, its end plans and two-ply lookahead,
drills, tournament, season league, career divisions, the shot lab, the ice
wear map, tactics cards, play-by-play, the match report, venues, badges,
sweeping rhythm and the shot chart.

MIT licensed. Original game, art, names and sound.
