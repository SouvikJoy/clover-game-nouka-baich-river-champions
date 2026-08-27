# Clover Game Build Rules (mandatory)

You are building a polished browser game for the Clover platform.

## Output
- Pure static site: index.html + CSS + JavaScript + SVG assets. No frameworks,
  no build step, no external CDN dependencies. Must run offline by opening index.html.
- Mobile-first responsive controls (touch) AND desktop keyboard controls.
- All game art must be hand-written inline SVG (scalable, small, recolourable).
- Use the supplied PRD.md, GAME_DESIGN.md and ARCHITECTURE.md as the blueprint.
- No placeholders, no TODO comments, no console errors. Ship a complete, playable game.

## Every game must include
1. index.html with a loading state, main menu, gameplay screen, pause, game-over/restart.
2. A score presentation and clear win/loss conditions.
3. Particles/visual feedback (hits, pickups, score).
4. Sound effects via WebAudio (synthesized, no external files) + mute toggle.
5. Readable typography, high-DPI rendering, 60fps on a mid-range phone.
6. A vercel.json with {"rewrites":[{"source":"/(.*)","destination":"/index.html"}]} for SPA fallback.

## Quality bar
Gameplay must be responsive and fun. Test by running locally. Polish beats scope:
a small perfect game is better than a large broken one.
