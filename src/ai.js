/* =====================================================================
   ai.js — 3 rival boats: lane-following with obstacle dodging and
   fair rubber-banding (cap the lead, boost when behind).
   ===================================================================== */
(function () {
  "use strict";

  var WD = null;

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function shortAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function spawnRivals(world) {
    var list = [];
    var lanes = [-8.5, 0, 8.5];
    for (var i = 0; i < 3; i++) {
      list.push({
        id: i,
        spriteId: "boat-rival-" + (i + 1),
        x: lanes[i],
        y: 6 + i * 10,
        vx: 0,
        vy: world.flow,
        r: 2.6,
        rot: 0,
        lane: lanes[i],
        targetX: lanes[i],
        avoidT: 0,
        avoidX: 0,
        hitFlash: 0,
        overtaken: false,
        wakeAcc: 0,
        speedExtra: 22 + world.runCount * 3 + i * 3
      });
    }
    return list;
  }

  function updateRivals(rivals, boat, world, run, fx, dt) {
    var flow = world.flow;

    for (var i = 0; i < rivals.length; i++) {
      var r = rivals[i];
      var cx = WD.centerX(world, r.y);
      var rw = WD.rwAt(world, r.y);
      var half = rw * 0.5;
      var tx = cx + r.lane;

      /* Obstacle dodging: pick a lateral target away from the nearest threat. */
      if (r.avoidT > 0) r.avoidT -= dt;
      if (r.avoidT <= 0) {
        var front = 90;
        for (var j = 0; j < world.obstacles.length; j++) {
          var o = world.obstacles[j];
          var oy = o.y - r.y;
          if (oy > 0 && oy < front) {
            var reach = (o.kind === "sandbank" ? o.rx : o.r) + 4.2;
            if (Math.abs(o.x - r.x) < reach) {
              var roomLeft = r.x - (cx - half + 4);
              var roomRight = (cx + half - 4) - r.x;
              r.avoidT = 1.1;
              r.avoidX = cx + r.lane + (roomRight > roomLeft ? 9 : -9);
              break;
            }
          }
        }
      }
      if (r.avoidT > 0) tx = r.avoidX;

      /* Lateral steering toward target. */
      r.vx += clamp((tx - r.x) * 1.5 - r.vx, -55, 55) * Math.min(1, dt * 5);
      r.x += r.vx * dt;

      var lo = cx - half + 2;
      var hi = cx + half - 2;
      if (r.x < lo) { r.x = lo; r.vx *= -0.3; }
      else if (r.x > hi) { r.x = hi; r.vx *= -0.3; }

      /* Rubber-banding: cap an unfair lead, catch up when behind. */
      var extra = r.speedExtra;
      var lead = r.y - boat.y;
      if (lead > 170) extra -= 16;
      else if (lead < -95) extra += 17;
      extra = clamp(extra, 8, 72);

      var tv = flow + extra;
      r.vy += (tv - r.vy) * Math.min(1, dt * 3);
      r.y += r.vy * dt;

      r.rot += shortAngle(Math.atan2(r.vx, r.vy) * 0.6 - r.rot) * Math.min(1, dt * 5);
      r.hitFlash = Math.max(0, r.hitFlash - dt);

      /* Re-arm overtaking once the rival passes the player. */
      if (r.y - boat.y > 6) r.overtaken = false;

      /* Wake. */
      r.wakeAcc += dt;
      if (r.wakeAcc > 0.09 && r.vy > flow * 0.8) {
        r.wakeAcc = 0;
        fx.spawn("wake", r.x + (Math.random() * 2 - 1) * 2.2, r.y - 3.2, {
          vx: (Math.random() * 2 - 1) * 6,
          vy: flow * 0.9,
          life: 0.5,
          size: 2.2,
          color: "rgba(255,255,255,0.4)"
        });
      }
    }
  }

  function placement(boat, rivals) {
    var ahead = 1;
    for (var i = 0; i < rivals.length; i++) {
      if (rivals[i].y > boat.y + 1) ahead++;
    }
    return Math.min(ahead, 4);
  }

  window.NBRC = window.NBRC || {};
  window.NBRC.ai = {
    setWorldRef: function (w) { WD = w; },
    spawnRivals: spawnRivals,
    updateRivals: updateRivals,
    placement: placement
  };
})();
