# QA.md — Nouka Baich: River Champions

Manual test checklist. Run after each build; all must pass.

## Page Load
- [ ] index.html opens from disk (offline, no network requests); loading state → main menu, no console errors.
- [ ] Inline SVG art renders sharp on high-DPI; fonts readable.

## Main Menu
- [ ] Title, Play, mute toggle, persisted high-score table shown.
- [ ] Mute persists across reload; audio only after user gesture.

## Game Start / Restart
- [ ] Play starts race with 3 rivals; player at back with spawn splash.
- [ ] Restart (pause or game-over) resets positions, timer, score, stamina cleanly.

## Controls
- [ ] W/Up, S/Down, A/D, Left/Right steer; Space sprints and drains stamina; exhausted blocks sprint until refill.
- [ ] P/Esc pauses/resumes; timer stops while paused; momentum + drift and cross-current push work.

## Scoring
- [ ] Score accrues from distance, coins, placement bonus; all pickups (coin/boost/stamina) work with feedback.
- [ ] Near-miss/overtake builds combo multiplier with decay; Champion meter fills and grants one bonus-speed state.

## Collisions / Game-Over
- [ ] Obstacles/rivals slow + spin + drain stamina with particles and shake; 3 heavy hits = capsize → game-over.
- [ ] Timer expiry and finish line both resolve with correct verdict (1st/Champion, top-3/Qualify, else loss); score saved.

## Mobile Touch
- [ ] Drag steers relatively; on-screen Sprint hold works; auto-pause on background; no tap delay.
- [ ] Portrait and landscape layouts fit without overlap; touch targets ≥ 44px.

## Performance / General
- [ ] Steady 60fps on mid-range phone; no stutter on boost/shake/particles; no memory growth over several races.
- [ ] No console errors; all SFX synthesized via WebAudio and silenced by mute.
