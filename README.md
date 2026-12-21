# CEILINGWARD — Flip gravity, walk the ceiling: 9 chambers, 3 wings, 3 cats, 1 falling tower

[![make.fun bounty](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/ragnardellinger/ceilingward/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/ragnardellinger/ceilingward/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)

Vesper Spire, the clock-observatory on the canyon rim, is leaning 11° and
counting. Wren, the keeper's apprentice, escapes by turning gravity
itself: flip down to any wall and she, the sofa, the brass key and the
cat all fall that way. Furniture lands as platforms — or on you. The
exit door waits on the surface that used to be "up".

Every chamber is one room in a single frame with **three locks**: a
brass key somewhere in the room, a brass **keypad** whose code is hidden
in plain sight as stars on the old keeper's portrait, and a **gravity
seal** that opens only while you stand on the door's own wall. Your
**inventory** — key, clue, cat, tool — is always on screen, beside the
chamber checklist, Mira guiding you by radio, a tower map, the decision
panel and a brass **gravity dial**.

- **9 chambers, 3 wings** — the Library, the Observatory, the Belfry
  with its swinging great bell. Par is **27 flips** in all.
- **3 tools** that change your decisions: Anchor Boots (hold Q, one flip
  will not take you), Brass Magnet (keys slide toward you), Slow Bell
  (F — falling furniture drifts like snow).
- **3 cats** to save, **12 medals**, a tower countdown, and timed
  **decision moments**: choose your down in six seconds, or the tower
  chooses for you.
- The last flip drops you out of the Crown Window into Mira's balloon.

Entry for the [make.fun best escape room game bounty](https://make.fun/bounty/best-escape-room-game-20261221-1600).
Static desktop browser game, keyboard + mouse, no network, no assets —
every painting, sofa, cat and sound is procedural code.

## Controls

| Input | Action |
| --- | --- |
| Arrow keys / click a wall or the dial | Flip gravity to that wall |
| A / D | Walk along your current floor |
| Space | Jump against gravity |
| E | Open the door / use the keypad |
| 1 / 2 | Choose in a decision moment |
| Q (hold) | Anchor Boots — resist one flip |
| F (hold) | Slow Bell — furniture falls slowly |
| R / M | Restart chamber / mute |
| Enter or click | Start, and climb again |

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` directly in a desktop browser. To package the
entry dossier the way the grader does:

```sh
mkdir -p /tmp/ceilingward-out
MAKEFUN_OUTPUT_DIR=/tmp/ceilingward-out node main.ts
```

## Source map

- `game/src/main.js` — the whole game: 9 chamber data, four-way gravity
  physics, furniture that falls and becomes floor, three-lock doors,
  decision moments, painterly procedural rendering (sunset windows with
  parallax canyon, brick, bookshelves, telescope, bell, portrait clue),
  the keeper-cockpit HUD, and a tiny WebAudio synth
- `main.ts` — hands in game/ + screenshots/ and writes the dossier
- `serve.ts` — local static server
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
