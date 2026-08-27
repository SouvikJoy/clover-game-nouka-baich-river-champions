/* =====================================================================
   physics.js — boat movement (momentum + currents + drift) and collisions.
   Pushes gameplay events into an `events` array drained by main.js.
   ===================================================================== */
(function () {
  "use strict";

  var WD = null; /* set by main during boot */

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function shortAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function createBoat() {
    return {
      x: 0,
      y: 24,
      vx: 0,
      vy: 82,
      rot: 0,
      r: 2.6,
      invuln: 1.5,
      turbo: 0,
      boostSpeed: 0,
      spin: 0,
      hitFlash: 0,
      wakeAcc: 0,
      nearPickup: false,
      sprinting: false,
      inCurrent: false
    };
  }

  function updateBoat(boat, input, world, run, fx, dt) {
    var flow = world.flow;

    /* Lateral steering target + cross-current push. */
    var cross = WD.cross(world, boat.x, boat.y);
    var tx = input.steerX * 60 + cross;

    /* Downstream speed target. */
    var ty = flow + input.steerY * 72;

    boat.sprinting = input.sprint && run.stamina > 0 && !run.exhausted;
    if (boat.sprinting) ty += 46;

    if (boat.turbo > 0) ty += boat.boostSpeed;

    if (run.championT > 0) ty += 34;

    boat.inCurrent = WD.currentSpeed(world, boat.x, boat.y);
    if (boat.inCurrent) ty += flow * 0.65;

    /* Drift with momentum. */
    boat.vx += (tx - boat.vx) * Math.min(1, dt * 5.5);
    boat.vy += (ty - boat.vy) * Math.min(1, dt * 4.5);
    boat.vy = clamp(boat.vy, flow * 0.45, flow * 2.0);

    boat.x += boat.vx * dt;
    boat.y += boat.vy * dt;

    /* Keep within the banks. */
    var rw = WD.rwAt(world, boat.y);
    var cx = WD.centerX(world, boat.y);
    var lo = cx - rw * 0.5 + 2;
    var hi = cx + rw * 0.5 - 2;
    if (boat.x < lo) { boat.x = lo; boat.vx *= -0.2; }
    else if (boat.x > hi) { boat.x = hi; boat.vx *= -0.2; }

    /* Heading + collision spin. */
    boat.spin *= Math.max(0, 1 - dt * 4);
    var targetRot = Math.atan2(boat.vx, boat.vy) * 0.7;
    boat.rot += shortAngle(targetRot - boat.rot) * Math.min(1, dt * 6);
    boat.rot += boat.spin * dt;

    /* Timers. */
    boat.invuln = Math.max(0, boat.invuln - dt);
    boat.hitFlash = Math.max(0, boat.hitFlash - dt);
    if (boat.turbo > 0) boat.turbo -= dt;

    /* Near-pickup flag (fast stamina regen). */
    boat.nearPickup = false;
    for (var i = 0; i < world.pickups.length; i++) {
      var p = world.pickups[i];
      var ddx = p.x - boat.x;
      var ddy = p.y - boat.y;
      if (ddx * ddx + ddy * ddy < 81) { boat.nearPickup = true; break; }
    }

    /* Wake foam. */
    boat.wakeAcc += dt;
    if (boat.wakeAcc > 0.06 && boat.vy > flow * 0.8) {
      boat.wakeAcc = 0;
      fx.spawn("wake", boat.x + (Math.random() * 2 - 1) * 2.2, boat.y - 3.2, {
        vx: (Math.random() * 2 - 1) * 6,
        vy: flow * 0.9,
        life: 0.55,
        size: 2.4,
        color: "rgba(255,255,255,0.55)"
      });
    }
    /* Boost / sprint trail. */
    if (boat.turbo > 0 || boat.sprinting || boat.inCurrent) {
      fx.spawn("boost", boat.x, boat.y - 2.5, {
        vx: (Math.random() * 2 - 1) * 10,
        vy: flow * 0.85,
        life: 0.4,
        size: 3,
        color: boat.inCurrent ? "#5aa8c8" : "#ffb648",
        add: true
      });
    }
  }

  function ellipseHit(ox, oy, rx, ry, px, py, pad) {
    var dx = (px - ox) / (rx + pad);
    var dy = (py - oy) / (ry + pad);
    return dx * dx + dy * dy < 1;
  }

  function emitCollisionFx(fx, o, kind) {
    if (kind === "rock" || kind === "log") {
      fx.burst("chip", o.x, o.y, 14, {
        speed: 80,
        life: 0.6,
        size: 3,
        color: "#c87a44",
        grav: 140
      });
      fx.burst("foam", o.x, o.y, 10, {
        speed: 60,
        life: 0.5,
        size: 3,
        color: "#ffffff"
      });
    } else if (kind === "sand") {
      fx.burst("foam", o.x, o.y, 5, {
        speed: 40,
        life: 0.4,
        size: 2.6,
        color: "#e8d9a8"
      });
    } else if (kind === "rival") {
      fx.burst("foam", o.x, o.y, 8, {
        speed: 70,
        life: 0.45,
        size: 3,
        color: "#ffffff"
      });
    }
  }

  function collideAll(boat, rivals, world, run, fx, events) {
    var dt = 0.016; /* coarse step for per-frame bookkeeping */

    /* Pickups. */
    for (var i = world.pickups.length - 1; i >= 0; i--) {
      var p = world.pickups[i];
      var dx = p.x - boat.x;
      var dy = p.y - boat.y;
      if (dx * dx + dy * dy < 3.6 * 3.6) {
        events.push({ type: "pickup", kind: p.kind, x: p.x, y: p.y });
        world.pickups.splice(i, 1);
      }
    }

    /* Buoys. */
    for (i = 0; i < world.buoys.length; i++) {
      var b = world.buoys[i];
      dx = b.x - boat.x;
      dy = b.y - boat.y;
      if (!b.passed && dx * dx + dy * dy < 3.2 * 3.2) {
        b.passed = true;
        events.push({ type: "buoy", x: b.x, y: b.y });
      }
    }

    /* Obstacles. */
    for (i = 0; i < world.obstacles.length; i++) {
      var o = world.obstacles[i];
      dx = o.x - boat.x;
      dy = o.y - boat.y;
      var d2 = dx * dx + dy * dy;

      if (o.kind === "sandbank") {
        if (ellipseHit(o.x, o.y, o.rx, o.ry, boat.x, boat.y, 1.2)) {
          boat.vy = Math.min(boat.vy, world.flow * 0.78);
          boat.x += (boat.x - WD.centerX(world, boat.y)) * 0.4 * dt;
          run.sandT = (run.sandT || 0) + 0.016;
          if (run.sandT > 0.35) {
            run.sandT = 0;
            events.push({ type: "sand", x: o.x, y: o.y });
          }
          o.hit = true;
        }
      } else {
        var rr = o.r + boat.r;
        if (boat.invuln <= 0 && d2 < rr * rr) {
          var heavy = o.kind === "rock";
          boat.vy -= heavy ? 46 : 36;
          boat.spin += (Math.random() < 0.5 ? -1 : 1) * (heavy ? 4.5 : 5);
          boat.invuln = heavy ? 1.2 : 1.1;
          boat.hitFlash = 0.3;
          run.capsizes++;
          o.hit = true;
          WD.shake(world, heavy ? 13 : 10, heavy ? 0.45 : 0.4);
          emitCollisionFx(fx, o, o.kind);
          events.push({ type: heavy ? "heavy" : "log", x: o.x, y: o.y });
        }
      }

      /* Near-miss bookkeeping (rocks, logs, sandbanks). */
      var er = o.kind === "sandbank" ? Math.max(o.rx, o.ry) : o.r;
      var ay = o.y - boat.y;
      if (!o.hit && Math.abs(dy) < 12 && Math.abs(dx) < er + 3.0) {
        o.contact = true;
      }
      if (o.contact && !o.hit && ay < -5) {
        o.contact = false;
        events.push({ type: "nearmiss", x: o.x, y: o.y });
      }
      if (ay < -9) {
        o.contact = false;
        o.hit = false;
      }
    }

    /* Rival boats. */
    for (i = 0; i < rivals.length; i++) {
      var r = rivals[i];
      dx = r.x - boat.x;
      dy = r.y - boat.y;
      d2 = dx * dx + dy * dy;
      if (boat.invuln <= 0 && d2 < (boat.r + r.r) * (boat.r + r.r)) {
        boat.vy -= 20;
        boat.vx += dx * 2.2;
        boat.spin += (dx > 0 ? -1 : 1) * 2.2;
        boat.invuln = 0.9;
        boat.hitFlash = 0.3;
        r.vy -= 14;
        r.vx += (r.x - boat.x) * 1.8;
        r.hitFlash = 0.3;
        emitCollisionFx(fx, { x: r.x, y: r.y }, "rival");
        events.push({ type: "rival", x: r.x, y: r.y });
      }
      if (!r.overtaken && boat.y - r.y > 2 && Math.abs(boat.x - r.x) < 8) {
        r.overtaken = true;
        events.push({ type: "overtake", x: r.x, y: r.y });
      }
    }
  }

  window.NBRC = window.NBRC || {};
  window.NBRC.physics = {
    setWorldRef: function (w) { WD = w; },
    createBoat: createBoat,
    updateBoat: updateBoat,
    collideAll: collideAll,
    clamp: clamp
  };
})();
