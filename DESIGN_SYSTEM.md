# DESIGN_SYSTEM — Nouka Baich: River Champions

## Art Style
- Warm storybook vector look: rounded silhouettes, hand-drawn wobble, flat
  shapes with 1–2 tone shading. No textures, no per-frame gradients — readable
  at 60fps on a mid-range phone.
- Top-down oblique 3/4 view of the river on a single parallax plane; depth
  faked with size/alpha. Collisions read as comic "bonk" spins, never gore.

## Palette Direction
- Rooted in Bengali river-morning light: warm amber sky vs deep indigo water.
  Low-saturation terrain; saturated pops reserved for gameplay affordances.
- Swatches (CSS vars + runtime tints):
  - `--water-deep #1a3a5c` indigo / `--water-light #2e6f8f` foam bands
  - `--bank #4a8f5f` reed green / `--sand #e8d9a8`
  - `--wood #b06a3b` hull / `--wood-dark #7c4a27`
  - `--amber #ffb648` boost / `--coin #ffd84d` / `--danger #e05a48`
  - `--rival-1/2/3` teal / purple / orange sails
- Player = wood hull + amber sail; rivals share the hull, differ by sail tint
  AND pattern (colorblind-safe: shape + tint change, never color alone).

## SVG Architecture
- All art = inline SVG `<symbol>`s in a hidden `<defs>` in `index.html`, keyed:
  `boat`, `boat-flash`, `boat-rival-1..3`, `rock`, `sandbank`, `log`, `buoy`,
  `coin`, `boost`, `stamina`, `splash`, `finish`, `reed`, `bush`, `sandpatch`.
- `assets.js` rasterizes each symbol once at boot (3× artboard scale) to an
  offscreen canvas → cheap high-DPI `drawImage` per frame, no per-frame SVG.
- `drawSprite(ctx, id, x, y, px, rot)` — px = on-screen size, rot = radians
  (0 = sprite up). Tints are pre-baked as separate symbols (rival sails,
  damage flash). Symbols use a 100×100 artboard; boats face +Y, rotation
  applied at draw time.

## Sprite Sheet Plan
- No image sheets — the sprite cache IS the sheet: a map id → offscreen canvas,
  built once at boot from the bounded variant set.
- Prerendered: player hull×sail idle/flash, 3 rivals, obstacles, pickups,
  buoys, finish banner. Runtime-drawn only (never cached): particles, splashes,
  wake trails.

## Particles
- Pooled array, world-space, canvas-drawn (no SVG), max ~250 live.
- Types: splash (white foam burst), boost (amber streak), collision (wood chip
  + foam), coin sparkle, stamina motes, champion aura.
- Additive blending for sparkles, gravity on chips, fade+shrink on life end.
  Emit on events, never per frame.

## Audio Plan
- All SFX synthesized in WebAudio (`audio.js`), no external files.
- Noise-buffer + oscillator layers: splash, boost whoosh, coin ding, bonk,
  capsize crash, buoy chime, champion fanfare, countdown beeps.
- Master volume + persistent mute toggle; context created on first gesture;
  duck under backgrounding.

## UI / HUD Layout
- DOM/SVG overlay, `clamp()` scaled via `--ui`, safe-area aware.
- Top bar: timer (L), score+combo (C), placement vs rivals (R).
- Left rail: Champion meter (pips, amber when full). Bottom: stamina bar above
  the touch-hold Sprint button.
- Center flash: "CHAMPION!", combo popups, floating score text.
- Screens: loading → menu → race → pause → results. Buttons ≥44px.
