/* =====================================================================
   world.js — winding river generation, scrolling spawn, difficulty ramp.
   World coordinates: y grows downstream (forward = top of screen),
   x grows to the right. River width in abstract "u" units.
   ===================================================================== */
(function () {
  "use strict";

  var TAU = Math.PI * 2;

  function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  var EARLY_RW = 34;
  var LATE_RW = 24;
  var FLOW = 82;
  var F1 = TAU / 340;
  var F2 = TAU / 150;
  var BUOY_GAP = 170;

  function create(cfg) {
    cfg = cfg || {};
    var runCount = cfg.runCount || 0;
    var finishDist = Math.min(7400 + runCount * 150, 12400);
    var timer = Math.max(58, 74 - runCount * 1.5);

    return {
      runCount: runCount,
      finishDist: finishDist,
      timer: timer,
      flow: FLOW,
      earlyRw: EARLY_RW,
      lateRw: LATE_RW,
      p1: Math.random() * TAU,
      p2: Math.random() * TAU,
      camY: 0,
      camX: 0,
      scale: 4,
      vw: 320,
      vh: 480,
      time: 0,
      spawnCursor: 90,
      nextBuoy: 0,
      nextCurrent: 220,
      obstacles: [],
      pickups: [],
      buoys: [],
      currents: [],
      shakeT: 0,
      shakeMag: 0
    };
  }

  function rwAt(world, y) {
    return lerp(world.earlyRw, world.lateRw, clamp01(y / world.finishDist));
  }

  function amp(world, y) {
    return 0.5 * rwAt(world, y);
  }

  function centerX(world, y) {
    var a = amp(world, y);
    return a * (Math.sin(F1 * y + world.p1) + 0.28 * Math.sin(F2 * y + world.p2));
  }

  function derivC(world, y) {
    var a = amp(world, y);
    return (
      a * (F1 * Math.cos(F1 * y + world.p1) + 0.28 * F2 * Math.cos(F2 * y + world.p2))
    );
  }

  function progress(world, y) {
    return clamp01(y / world.finishDist);
  }

  function density01(world, y) {
    return clamp01(
      0.2 + 0.55 * progress(world, y) + 0.06 * world.runCount
    );
  }

  /* Lateral cross-current push (units/sec). Pushes to the outside of bends. */
  function cross(world, x, y) {
    var p = progress(world, y);
    var cf = lerp(0.55, 1.5, clamp01(0.3 + 0.7 * p));
    return -derivC(world, y) * world.flow * cf * 0.9;
  }

  function spacingAt(world, y) {
    var base = lerp(250, 125, density01(world, y));
    return base * (0.85 + Math.random() * 0.3);
  }

  function addObstacle(world, kind, x, y) {
    if (kind === "rock") {
      world.obstacles.push({
        kind: "rock",
        x: x,
        y: y,
        r: 3.4,
        rot: Math.random() * TAU,
        hit: false,
        contact: false
      });
    } else {
      world.obstacles.push({
        kind: "sandbank",
        x: x,
        y: y,
        rx: 4.6,
        ry: 3.2,
        rot: 0,
        hit: false,
        contact: false
      });
    }
  }

  function spawnRow(world, y) {
    var d = density01(world, y);
    var rw = rwAt(world, y);
    var half = rw * 0.5;
    var gap = lerp(10, 7.2, d); /* guaranteed threadable gap */
    var gapC = (Math.random() * 2 - 1) * rw * 0.2;
    var gapL = gapC - gap * 0.5;
    var gapR = gapC + gap * 0.5;
    var maxN = 1 + (Math.random() < d ? 1 : 0) + (Math.random() < d * 0.6 ? 1 : 0);
    var n = 0;
    var x = -half + 4;
    while (x + 4 < gapL && n < maxN) {
      var nearBank = Math.abs(x) > half * 0.45;
      addObstacle(world, nearBank && Math.random() < 0.7 ? "sandbank" : "rock", x, y);
      n++;
      x += 7 + Math.random() * 3;
    }
    x = half - 4;
    while (x - 4 > gapR && n < maxN) {
      var nearBank2 = Math.abs(x) > half * 0.45;
      addObstacle(world, nearBank2 && Math.random() < 0.7 ? "sandbank" : "rock", x, y);
      n++;
      x -= 7 + Math.random() * 3;
    }
    /* Boost pickups on the risk line (gap edges). */
    if (Math.random() < 0.8) {
      world.pickups.push({ kind: "boost", x: gapL - 1.6, y: y + 3, r: 1.8, phase: Math.random() * TAU });
      world.pickups.push({ kind: "boost", x: gapR + 1.6, y: y + 6, r: 1.8, phase: Math.random() * TAU });
    }
    /* Coins arc through the safe gap. */
    var coins = 3 + (Math.random() < d ? 2 : 0);
    for (var i = 0; i < coins; i++) {
      var t = coins === 1 ? 0 : i / (coins - 1);
      world.pickups.push({
        kind: "coin",
        x: gapL + (gapR - gapL) * t,
        y: y + 6 + (i % 2) * 5,
        r: 1.5,
        phase: Math.random() * TAU
      });
    }
    /* Stamina pickup near the calm centre, occasionally. */
    if (Math.random() < 0.22) {
      world.pickups.push({ kind: "stamina", x: gapC, y: y - 2, r: 1.7, phase: Math.random() * TAU });
    }
  }

  function spawnLogs(world, y) {
    var d = density01(world, y);
    if (Math.random() < 0.35 + d * 0.55) {
      var rw = rwAt(world, y);
      var half = rw * 0.5;
      var side = Math.random() < 0.5 ? -1 : 1;
      world.obstacles.push({
        kind: "log",
        x: side * half * 0.3,
        y: y,
        r: 2.6,
        vx: (Math.random() * 4 + 2) * side,
        vy: world.flow * 0.93,
        rot: Math.random() * TAU,
        spin: (Math.random() * 2 - 1) * 0.8,
        hit: false,
        contact: false
      });
    }
  }

  function spawnBuoys(world, fromY, toY) {
    while (world.nextBuoy * BUOY_GAP < toY) {
      var y = world.nextBuoy * BUOY_GAP;
      if (y >= fromY && y < world.finishDist) {
        var off = (world.nextBuoy % 2 === 0 ? -1 : 1) * 3.5;
        world.buoys.push({
          x: centerX(world, y) + off,
          y: y,
          r: 2.0,
          passed: false,
          phase: Math.random() * TAU
        });
      }
      world.nextBuoy++;
    }
  }

  function spawnCurrents(world, fromY, toY) {
    while (world.nextCurrent < toY) {
      var y = world.nextCurrent;
      if (y >= fromY && y < world.finishDist) {
        var rw = rwAt(world, y);
        world.currents.push({
          x: (Math.random() * 2 - 1) * rw * 0.22,
          y: y,
          len: 90,
          w: 11,
          phase: Math.random() * TAU
        });
      }
      world.nextCurrent += 260 + Math.random() * 160;
    }
  }

  function spawn(world, view) {
    var ahead = view.topY + (view.vh * 0.9) / view.scale + 260;
    var cap = Math.min(ahead, world.finishDist + 40);
    while (world.spawnCursor < cap) {
      var y = world.spawnCursor;
      if (y + 8 < world.finishDist) spawnRow(world, y);
      spawnLogs(world, y + 26);
      world.spawnCursor += spacingAt(world, y);
    }
    spawnBuoys(world, view.topY, cap);
    spawnCurrents(world, view.topY, cap);
  }

  function currentSpeed(world, x, y) {
    for (var i = 0; i < world.currents.length; i++) {
      var c = world.currents[i];
      if (Math.abs(y - c.y) < c.len * 0.5) {
        var cx = centerX(world, y) + c.x;
        if (Math.abs(x - cx) < c.w * 0.5) return true;
      }
    }
    return false;
  }

  function update(world, view, dt) {
    world.time += dt;
    world.shakeT = Math.max(0, world.shakeT - dt);
    var botY = view.botY - 24;

    for (var i = world.obstacles.length - 1; i >= 0; i--) {
      var o = world.obstacles[i];
      if (o.vx || o.vy) {
        o.x += o.vx * dt;
        o.y += o.vy * dt;
        o.rot += o.spin * dt;
        var rw = rwAt(world, o.y);
        var cx = centerX(world, o.y);
        var lo = cx - rw * 0.5 + 3;
        var hi = cx + rw * 0.5 - 3;
        if (o.x < lo) { o.x = lo; o.vx = Math.abs(o.vx); }
        else if (o.x > hi) { o.x = hi; o.vx = -Math.abs(o.vx); }
      }
      if (o.y < botY) world.obstacles.splice(i, 1);
    }

    for (i = world.pickups.length - 1; i >= 0; i--) {
      if (world.pickups[i].y < botY) world.pickups.splice(i, 1);
    }
    for (i = world.buoys.length - 1; i >= 0; i--) {
      if (world.buoys[i].y < botY) world.buoys.splice(i, 1);
    }
    for (i = world.currents.length - 1; i >= 0; i--) {
      if (world.currents[i].y < botY) world.currents.splice(i, 1);
    }
  }

  function shake(world, mag, t) {
    world.shakeMag = mag;
    world.shakeT = Math.max(world.shakeT, t);
  }

  window.NBRC = window.NBRC || {};
  window.NBRC.world = {
    create: create,
    rwAt: rwAt,
    centerX: centerX,
    derivC: derivC,
    cross: cross,
    progress: progress,
    density01: density01,
    spawn: spawn,
    update: update,
    currentSpeed: currentSpeed,
    shake: shake
  };
})();
