# ARCHITECTURE — Nouka Baich: River Champions

## Overview
Pure static site: `index.html` + CSS + ES modules + inline SVG. No frameworks,
no build step, no external CDN. Runs offline by double-clicking `index.html`.

## File layout
```
index.html              # markup, screens, inline SVG sprite <defs>, boot loader
src/
  main.js               # entry point: boot, screen router, game loop wiring
  audio.js              # WebAudio synth SFX + mute toggle
  input.js              # keyboard + touch (relative drag) unified into actions
  state.js              # run state: stamina, champion meter, combo, timer
  physics.js            # movement, momentum, currents, collisions
  entities.js           # boat, rivals, obstacles, pickups, buoys, particles
  ai.js                 # 3 rival boats: pathing + rubber-banding
  world.js              # river path generation, scrolling, difficulty ramp
  renderer.js           # canvas rendering: river, boats, particles, effects
  ui.js                 # HUD, menus, pause, results screen updates
  save.js               # localStorage high scores + mute + best placement
  assets.js             # SVG sprite injection + color/scale helpers
```
Each module has no side effects on import; `main.js` wires them together via
events/direct calls. Modules load through native `<script type="module">` in
order via imports (no bundler needed).

## Rendering strategy
- **Game world: HTML5 Canvas** (2D, `devicePixelRatio`-scaled, letterboxed).
  Scrolling river, boats, obstacles, particles, screen shake all drawn per
  frame on canvas — fast, 60fps on mid-range phones.
- **SVG assets**: all art hand-written as inline SVG `symbol`s in a hidden
  `<defs>` block, referenced by `<use>`. Boats/sprites are rasterized to
  offscreen canvases once at boot for cheap high-DPI draw calls.
- **UI/HUD**: DOM/SVG overlays (HTML + CSS) so text, menus, stamina bar, and
  buttons stay crisp and cheap.
- **Camera**: fixed viewport, world scrolls downstream; screen shake = canvas
  translate.

## Asset management
- No external files. All SVG symbols live in `index.html`'s `<defs>`, keyed by
  id. `assets.js` exposes `drawSprite(ctx, id, x, y, scale, rotation)` and
  prerenders each symbol to an offscreen canvas cache.
- Colors/scale adjustable at runtime for tints (rival colors, damage flash).
- Fonts: system stack only.

## Save system
- `save.js` wraps `localStorage` under a single `nbrc.save.v1` key: high-score
  table (placement + coins), best champion streak, mute flag.
- Writes are debounced and atomic (read-modify-write); failures fall back
  silently to in-memory state so the game never crashes offline.

## Responsive layout
- Mobile-first. Canvas fills the viewport; HUD scales with `clamp()` via CSS
  custom properties (`--ui`, `--safe`). Buttons are ≥44px touch targets.
- Orientation: portrait plays fine; landscape widens the playfield. Safe-area
  insets (`env(safe-area-inset-*)`) respected for notches.
- Desktop: keyboard (WASD/arrows + Space/P) and same layout centered with a
  max-width frame; pointer lock not required.
