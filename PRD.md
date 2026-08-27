# PRD: Nouka Baich: River Champions

## Overview
A vibrant single-player river-boat racing game. Players pilot a traditional Bangladeshi "nouka" (rowing boat) down a winding river, dodging obstacles, snagging boost pickups, and beating rival boats to the finish. Fast, responsive, arcade-style racing with a folk-festival look and feel.

## Core Loop
1. Race along a procedurally generated scrolling river.
2. Steer to avoid rocks, reeds, and rival boats.
3. Collect boost pickups (speed, shield) for momentum.
4. Beat rivals and the finish line to win, earning score + best-time.
5. Run ends on crash (health depleted) or finish; restart quickly for a better time.

## Controls

**Desktop (keyboard):**
- Left / Right arrow or A / D: steer
- Up / W: boost (consumes boost meter)
- P or Esc: pause
- M: mute

**Touch (mobile):**
- Drag anywhere on the lower half of screen: steer (follows finger laterally)
- Hold a dedicated BOOST button: boost
- On-screen pause and mute buttons

## Gameplay Systems
- **River generation:** Curving corridor made of segments; difficulty scales with speed and segment complexity.
- **Player boat:** Position, lateral velocity, boost meter, health (3 hull points). Shield absorbs 1 hit.
- **Obstacles:** Rocks (damage + slow), reed banks (slow only), rival boats (collision knockback).
- **Pickups:** Boost canisters (refill meter), shields (temporary armor), score gems.
- **Rivals:** 3 AI boats with rubber-banding; beat at least 2 to place, finish 1st for the top reward.
- **Scoring:** Distance + finish position + gems. Best time and score persisted in localStorage.

## Difficulty Curve
- Stage 1 (0–20%): straight, sparse obstacles, teaches steering.
- Stage 2 (20–55%): curves, rocks, rivals appear, boost pickup timing.
- Stage 3 (55–85%): tight bends, reed banks, dense rivals.
- Stage 4 (85–100%): endurance finale — narrow, fast, punishing; rewards mastery.

## Win / Loss Conditions
- **Win:** Cross the finish line. Place 1st = Gold medal, 2nd = Silver, 3rd = Bronze.
- **Loss:** Lose all 3 hull points (crash) before the finish.
- Race result (position, time, score) shown on a results screen with retry.

## Target Session Length
- Single race: 1–3 minutes.
- Full session (menu → race → results → replay): ~10 minutes.
- Designed for short, repeatable runs; one-more-try energy.
