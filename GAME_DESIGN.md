# GAME_DESIGN — Nouka Baich: River Champions

## Core Loop
Steer a traditional country boat down a scrolling, winding SVG river; dodge
obstacles, grab boost pickups, use currents for free speed, out-race 3 AI
rivals, and cross the finish line with the best placement you can before time
runs out.

## Controls
- Desktop: W/Up / S/Down / A/D / Left/Right steer; Space = sprint (burns
  stamina); P/Esc = pause.
- Touch: drag anywhere to steer relative; hold on-screen Sprint button to
  sprint; auto-pause on app background.

## Movement
- Boat carries momentum + drifts; river current pushes you downstream.
- Cross-currents create lateral drift — steering against them is the skill test.
- Speed = base + current push + boost; higher speed = stronger drift arc.

## Stamina
- Sprint drains stamina; regenerate slowly, faster in calm water and near
  pickups. Fully depleted = exhausted (no sprint) until partial refill.

## Scoring
- Points from: distance covered, coins collected, placement bonus, and combos.
- Combo: near-miss an obstacle or close-overtake a rival = +combo multiplier
  (time-based decay). Higher placement = bigger end-of-race bonus.

## Progression
- Champion Meter fills by overtaking rivals and passing checkpoint buoys.
- Full meter = "Champion" state: bonus speed + one finisher boost.
- Endless difficulty ramp: each run raises rival speed + obstacle density.

## Collectibles
- Boost: burst of forward speed, small screen shake + particle trail.
- Stamina: refills a chunk of stamina.
- Coins: score currency, float in arcs near safe lanes.

## Enemies / Obstacles
- Rocks: solid — hard collision, big slow-down.
- Sandbanks: shallow drag — slow pass, drain stamina, can push you off-line.
- Floating logs: drift with current, spin on contact.
- Rival boats: collide = slow + spin + stamina loss; 3 AI with fair
  rubber-banding (stay close, never unfair-cheat).

## Damage / Loss
- 3 heavy collisions capsize the boat = race over.
- Timer countdown: if it expires before finishing, race is over regardless of
  placement.

## Win / Loss
- Win: finish 1st (Champion) or top-3 (Qualify) before timer ends.
- Loss: timer expires, or capsized from 3 heavy hits.

## Balancing Rules
- Rivals speed-scaled per run but always beatable; rubber-banding caps lead
  to ~15% of their max, and catch-up bonus when behind.
- Obstacle spawn guaranteed gaps ≥ 2 boat-widths at low difficulty, ≥ 1.5 at
  high — a skilled player can always thread a clean line.
- Boost pickups placed on risk lines (near obstacles) to reward aggression.
- Stamina economy: sprint is optional; never required to win, but shaves time.
- Champion state lasts 4s, once per meter fill — no stacking.

## Feedback
- Particles on boosts/collisions, splash at spawn, floating score text,
  screen shake on heavy hits, synthesized WebAudio SFX, mute toggle.
