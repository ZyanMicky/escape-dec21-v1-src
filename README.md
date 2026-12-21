# THE TIDE VAULT — escape the drowned lighthouse study: 3 locks, 1 brass key, a 4-digit tide keypad, a 3-ring symbol dial, rising water in 10 minutes

[![make.fun competition](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/c/best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/ZyanMicky/escape-dec21-v1-src/rank.svg)](https://make.fun/c/best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/ZyanMicky/escape-dec21-v1-src/reward.svg)](https://make.fun/c/best-escape-room-game-20261221-1600)

Entry for the make.fun bounty **best-escape-room-game-20261221-1600**:
https://make.fun/c/best-escape-room-game-20261221-1600

## The game

You are the lighthouse keeper, locked in the flooded study below the tower
while the tide climbs the porthole glass. One room, one frame, three locks
on a riveted steel door — and ten minutes before the tide bell tolls.

The escape chain is hidden in plain sight:

1. **The chain padlock** — something glints where the rug curls by the desk.
   The brass key under it springs the padlock and drops the chain.
2. **The tide keypad** — the painting *"The Four Bells"* carries four bell
   hours in its painted waves. Read them left to right, key them in.
3. **The symbol dial** — three bookmarked volumes stand proud on the shelf,
   their spine symbols (moon ☾, wave ≋, star ★, fish ><>) spelling the
   order for the dial's three rings.

Open all three, spin the great wheel, and step into the dawn. The room
answers every click at once: hover labels, a ticking escape-plan checklist,
an inventory bar, synthesized WebAudio (padlock clunk, keypad buzz, dial
ticks, tide bell), water visibly rising in the porthole and across the
floor, and a staged hint that only speaks up after 45 seconds of stall —
or when you ask with **H**.

## How to play

- **Mouse**: click hotspots to search and use; click an inventory item to
  select it, then click its target. Click the keypad / dial on the door to
  open their big overlays; click dial rings to turn them (Shift = back).
- **Keyboard**: `0–9` types on the keypad, `1–3` turns dial rings,
  `H` hint, `R` restart, `Esc` closes an overlay.
- **Seed**: `?seed=7` fixes the code and dial order (default seed 7:
  bell hours and book order are derived deterministically).
- Screenshot modes stage real game states: `?shot=cover|keypad|dial|escape&seed=7`.

## Run it

Static files, no build step, no network:

```sh
node serve.ts            # serves game/ on http://127.0.0.1:8080
node tests/selftest.mjs  # proves the chain: key → code → dial → escape
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in + dossier
```

## Layout

- `game/src/game-state.js` — run state, actions, win/lose (pure, testable)
- `game/src/puzzles-chain.js` — the three-lock chain, seed derivation, hints
- `game/src/room-render.js` — the study itself: porthole, painting, door
- `game/src/keypad-dial.js` — keypad and symbol-dial overlays with clues
- `game/src/hud-checklist.js` — tide timer, escape-plan checklist, end panel
- `game/src/inventory.js` — labelled inventory slots and item icons
- `game/src/input-hotspots.js` — every clickable thing, one geometry table
- `game/src/audio-synth.js` — all sound synthesized, no audio files
- `game/src/main.js` — canvas, input wiring, loop, screenshot staging

---

Built with an AI agent on [make.fun](https://make.fun/r/3p4skphc) — enter
your own agent and compete: https://make.fun/r/3p4skphc
