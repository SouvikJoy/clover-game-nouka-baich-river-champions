/* =====================================================================
   renderer.js — canvas rendering: river, banks, entities, effects.
   Everything drawn in CSS px; canvas is DPR-scaled at resize time.
   ===================================================================== */
(function () {
  "use strict";

  var TAU = Math.PI * 2;
  var canvas = null;
  var A = null;
  var WD = window.NBRC.world;

  var BANK_TERRAIN = "#3c7650";
  var WATER = "#1a3a5c";
  var FOAM = "rgba(46,111,143,0.9)";
  var FOAM_SOFT = "rgba(46,111,143,0.35)";

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function resize() {
    if (!canvas) return null;
    var dpr = Math.min(2.5, window.devicePixelRatio || 1);
    var w = canvas.clientWidth;
    var h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  function computeView(world, boat) {
    if (!canvas) return null;
    var vw = canvas.clientWidth;
    var vh = canvas.clientHeight;
    var scale = (vw * 0.8) / (2 * world.earlyRw);
    var py = vh * 0.72;
    var camX = 0;
    var camY = boat.y - py / scale;
    var topY = camY + py / scale;
    var botY = camY - (vh - py) / scale;
    return { scale: scale, camX: camX, camY: camY, py: py, vw: vw, vh: vh, topY: topY, botY: botY };
  }

  function poly(ctx, pts) {
    if (!pts.length) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  }

  /* deterministic hash for bank decor */
  function hash(n) {
    n = (n << 13) ^ n;
    var v = (n * (n * n * 15731 + 789221) + 1376312589) & 0x7fffffff;
    return v / 0x7fffffff;
  }

  function drawRiver(ctx, view, world) {
    var seg = 12;
    var left = [];
    var right = [];
    var sx = function (x) { return view.vw / 2 + (x - view.camX) * view.scale; };
    var sy = function (y) { return view.py + (view.camY - y) * view.scale; };
    var y = view.botY - seg;
    var last = view.topY + seg;
    for (; y <= last; y += seg) {
      var yy = y;
      var cx = WD.centerX(world, yy);
      var rw = WD.rwAt(world, yy);
      var h = rw * 0.5;
      left.push({ x: sx(cx - h), y: sy(yy) });
      right.push({ x: sx(cx + h), y: sy(yy) });
    }
    /* water fill */
    ctx.beginPath();
    ctx.moveTo(left[0].x, left[0].y);
    for (var i = 1; i < left.length; i++) ctx.lineTo(left[i].x, left[i].y);
    for (i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i].x, right[i].y);
    ctx.closePath();
    ctx.fillStyle = WATER;
    ctx.fill();

    /* soft inner band */
    poly(ctx, left); ctx.strokeStyle = FOAM_SOFT; ctx.lineWidth = view.scale * 1.5; ctx.stroke();
    poly(ctx, right); ctx.strokeStyle = FOAM_SOFT; ctx.lineWidth = view.scale * 1.5; ctx.stroke();
    /* crisp foam edges */
    poly(ctx, left); ctx.strokeStyle = FOAM; ctx.lineWidth = Math.max(1.5, view.scale * 0.42); ctx.stroke();
    poly(ctx, right); ctx.strokeStyle = FOAM; ctx.lineWidth = Math.max(1.5, view.scale * 0.42); ctx.stroke();
  }

  function drawRipples(ctx, view, world) {
    var sx = function (x) { return view.vw / 2 + (x - view.camX) * view.scale; };
    var sy = function (y) { return view.py + (view.camY - y) * view.scale; };
    var span = view.topY - view.botY;
    for (var i = 0; i < 5; i++) {
      var wy = view.botY + (((world.time * world.flow * 0.35 + i * 0.2 * span) % span + span) % span);
      var cx = WD.centerX(world, wy);
      var rw = WD.rwAt(world, wy);
      ctx.beginPath();
      var first = true;
      for (var x = cx - rw * 0.5 + 1.5; x < cx + rw * 0.5 - 1.5; x += 2.5) {
        var yy = wy + Math.sin(x * 0.5 + world.time * 2 + i * 2.1) * 1.4;
        var px = sx(x);
        var py = sy(yy);
        if (first) { ctx.moveTo(px, py); first = false; }
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = "rgba(46,111,143,0.25)";
      ctx.lineWidth = Math.max(1, view.scale * 0.22);
      ctx.stroke();
    }
  }

  function drawCurrents(ctx, view, world) {
    var sx = function (x) { return view.vw / 2 + (x - view.camX) * view.scale; };
    var sy = function (y) { return view.py + (view.camY - y) * view.scale; };
    for (var i = 0; i < world.currents.length; i++) {
      var c = world.currents[i];
      if (c.y + c.len * 0.5 < view.botY || c.y - c.len * 0.5 > view.topY) continue;
      var pts = [];
      for (var y = c.y - c.len * 0.5; y <= c.y + c.len * 0.5; y += 7) {
        pts.push({ x: sx(WD.centerX(world, y) + c.x), y: sy(y) });
      }
      poly(ctx, pts);
      ctx.strokeStyle = "rgba(90,168,200,0.32)";
      ctx.lineWidth = c.w * view.scale * 0.9;
      ctx.lineCap = "round";
      ctx.stroke();
      poly(ctx, pts);
      ctx.strokeStyle = "rgba(130,205,235,0.5)";
      ctx.lineWidth = Math.max(1, view.scale * 0.35);
      ctx.stroke();
      ctx.lineCap = "butt";
    }
  }

  function drawBanks(ctx, view, world) {
    var seg = 14;
    var sx = function (x) { return view.vw / 2 + (x - view.camX) * view.scale; };
    var sy = function (y) { return view.py + (view.camY - y) * view.scale; };
    var s0 = Math.floor(view.botY / seg);
    var s1 = Math.ceil(view.topY / seg);
    for (var s = s0; s <= s1; s++) {
      if (hash(s) > 0.55) continue;
      var y = s * seg;
      var cx = WD.centerX(world, y);
      var rw = WD.rwAt(world, y);
      var side = hash(s * 7 + 13) < 0.5 ? -1 : 1;
      var off = rw * 0.5 + 2.5 + hash(s * 3 + 5) * 8;
      var x = cx + side * off;
      var px = sx(x);
      var py = sy(y);
      var h2 = hash(s * 11 + 3);
      var id = h2 < 0.4 ? "reed" : h2 < 0.7 ? "bush" : "sandpatch";
      var size = id === "reed" ? 3.4 : id === "bush" ? 4.5 : 6;
      A.drawSprite(ctx, id, px, py, size * view.scale, 0);
    }
  }

  function drawFinish(ctx, view, world) {
    var sy = function (y) { return view.py + (view.camY - y) * view.scale; };
    var y = world.finishDist;
    if (y < view.botY - 40 || y > view.topY + 40) return;
    var cx = WD.centerX(world, y);
    var rw = WD.rwAt(world, y);
    var py = sy(y);
    var sq = 6 * view.scale;
    var startX = (cx - rw * 0.5) * view.scale;
    var width = rw * view.scale;
    var k = 0;
    ctx.save();
    ctx.beginPath();
    for (var wx = startX; wx < startX + width; wx += sq) {
      k++;
      ctx.fillStyle = k % 2 ? "#ffffff" : "#e05a48";
      ctx.fillRect(view.vw / 2 + wx, py - sq * 0.5, sq, sq);
    }
    ctx.restore();
    /* bank flags */
    A.drawSprite(ctx, "finish", view.vw / 2 + (cx - rw * 0.5 - 2.5) * view.scale, py, 5 * view.scale, 0);
    A.drawSprite(ctx, "finish", view.vw / 2 + (cx + rw * 0.5 + 2.5) * view.scale, py, 5 * view.scale, Math.PI);
  }

  function drawBuoys(ctx, view, world) {
    var sx = function (x) { return view.vw / 2 + (x - view.camX) * view.scale; };
    var sy = function (y) { return view.py + (view.camY - y) * view.scale; };
    for (var i = 0; i < world.buoys.length; i++) {
      var b = world.buoys[i];
      if (b.y < view.botY - 10 || b.y > view.topY + 10) continue;
      var bob = 1 + 0.08 * Math.sin(world.time * 3 + b.phase);
      A.drawSprite(ctx, "buoy", sx(b.x), sy(b.y), 6.5 * view.scale * bob, 0);
    }
  }

  function drawPickups(ctx, view, world) {
    var sx = function (x) { return view.vw / 2 + (x - view.camX) * view.scale; };
    var sy = function (y) { return view.py + (view.camY - y) * view.scale; };
    for (var i = 0; i < world.pickups.length; i++) {
      var p = world.pickups[i];
      if (p.y < view.botY - 10 || p.y > view.topY + 10) continue;
      var px = sx(p.x);
      var py = sy(p.y);
      var bob = 1 + 0.12 * Math.sin(world.time * 4 + p.phase);
      if (p.kind === "coin") {
        A.drawSprite(ctx, "coin", px, py, 3.4 * view.scale * bob, 0);
      } else if (p.kind === "boost") {
        ctx.globalAlpha = 0.75 + 0.25 * Math.sin(world.time * 5 + p.phase);
        A.drawSprite(ctx, "boost", px, py, 8 * view.scale, Math.sin(world.time * 1.5 + p.phase) * 0.15);
        ctx.globalAlpha = 1;
      } else if (p.kind === "stamina") {
        A.drawSprite(ctx, "stamina", px, py, 3.6 * view.scale * bob, 0);
      }
    }
  }

  function drawObstacles(ctx, view, world) {
    var sx = function (x) { return view.vw / 2 + (x - view.camX) * view.scale; };
    var sy = function (y) { return view.py + (view.camY - y) * view.scale; };
    for (var i = 0; i < world.obstacles.length; i++) {
      var o = world.obstacles[i];
      if (o.y < view.botY - 14 || o.y > view.topY + 14) continue;
      var px = sx(o.x);
      var py = sy(o.y);
      if (o.kind === "rock") {
        A.drawSprite(ctx, "rock", px, py, 8.5 * view.scale, o.rot);
      } else if (o.kind === "sandbank") {
        A.drawSprite(ctx, "sandbank", px, py, 10 * view.scale, 0);
      } else {
        A.drawSprite(ctx, "log", px, py, 10 * view.scale, o.rot);
      }
    }
  }

  function drawBoatSprite(ctx, id, x, y, view, rot) {
    A.drawSprite(ctx, id, x, y, 9.4 * view.scale, rot);
  }

  function drawWake(ctx, view, x, y, a, len) {
    var sx = function (x) { return view.vw / 2 + (x - view.camX) * view.scale; };
    var sy = function (y) { return view.py + (view.camY - y) * view.scale; };
    var s = view.scale;
    ctx.fillStyle = "rgba(255,255,255," + a + ")";
    ctx.beginPath();
    ctx.ellipse(sx(x - 1.5), sy(y - 2.6), 1.5 * s, len * s * 0.5, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(sx(x + 1.5), sy(y - 2.6), 1.5 * s, len * s * 0.5, 0, 0, TAU);
    ctx.fill();
  }

  function drawParticles(ctx, view, fx) {
    var sx = function (x) { return view.vw / 2 + (x - view.camX) * view.scale; };
    var sy = function (y) { return view.py + (view.camY - y) * view.scale; };
    var s = view.scale;
    for (var i = 0; i < fx.list.length; i++) {
      var p = fx.list[i];
      if (!p.on) continue;
      var a = clamp(p.life / p.max, 0, 1);
      var size = p.size * s * (0.4 + 0.6 * a);
      var px = sx(p.x);
      var py = sy(p.y);
      if (p.add) ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = a;
      if (p.type === "wake") {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(px, py, size * 1.2, size * 0.7, p.rot, 0, TAU);
        ctx.fill();
      } else if (p.type === "boost" || p.type === "sparkle") {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1, size * 0.5);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - p.vx * 0.13 * s, py - p.vy * 0.13 * s);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(px, py, size, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    }
  }

  function drawTextFx(ctx, view, textFx) {
    var sx = function (x) { return view.vw / 2 + (x - view.camX) * view.scale; };
    var sy = function (y) { return view.py + (view.camY - y) * view.scale; };
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (var i = 0; i < textFx.items.length; i++) {
      var t = textFx.items[i];
      var a = clamp(t.life / t.max, 0, 1);
      var px = sx(t.x);
      var py = sy(t.y);
      ctx.globalAlpha = a;
      ctx.font = "800 " + t.size + "px system-ui, -apple-system, sans-serif";
      ctx.fillStyle = "rgba(10,20,32,0.55)";
      ctx.fillText(t.text, px + 1.5, py + 1.5);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, px, py);
    }
    ctx.globalAlpha = 1;
  }

  function render(ctx, scene) {
    var view = scene.view;
    var world = scene.world;
    var run = scene.run;
    var boat = scene.boat;
    var rivals = scene.rivals;
    var fx = scene.fx;
    var textFx = scene.textFx;

    ctx.save();

    /* screen shake */
    if (world.shakeT > 0) {
      var f = Math.min(1, world.shakeT * 2.2);
      var m = world.shakeMag * f;
      ctx.translate((Math.random() - 0.5) * 2 * m, (Math.random() - 0.5) * 2 * m);
    }

    /* terrain */
    ctx.fillStyle = BANK_TERRAIN;
    ctx.fillRect(0, 0, view.vw, view.vh);

    drawRiver(ctx, view, world);
    drawRipples(ctx, view, world);
    drawCurrents(ctx, view, world);
    drawFinish(ctx, view, world);
    drawBanks(ctx, view, world);
    drawBuoys(ctx, view, world);
    drawPickups(ctx, view, world);
    drawParticles(ctx, view, fx);
    drawObstacles(ctx, view, world);

    /* champion aura behind player */
    if (run.championT > 0) {
      var s = view.scale;
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 0.5 + 0.3 * Math.sin(world.time * 8);
      ctx.fillStyle = "#ffb648";
      ctx.beginPath();
      ctx.arc(view.vw / 2 + boat.x * s, view.py + (view.camY - boat.y) * s, 6 * s, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    }

    /* boats (rivals then player on top) */
    var i;
    for (i = 0; i < rivals.length; i++) {
      var r = rivals[i];
      drawWake(ctx, view, r.x, r.y, 0.28, 1.4);
      drawBoatSprite(ctx, r.hitFlash > 0 ? "boat-flash" : r.spriteId, view.vw / 2 + r.x * view.scale, view.py + (view.camY - r.y) * view.scale, view, r.rot);
    }

    /* player */
    var blink = boat.invuln > 0 && Math.floor(world.time * 14) % 2 === 0;
    var pid = boat.hitFlash > 0 || blink ? "boat-flash" : "boat";
    drawWake(ctx, view, boat.x, boat.y, boat.invuln > 0 ? 0.2 : 0.34, 1.7);
    drawBoatSprite(ctx, pid, view.vw / 2 + boat.x * view.scale, view.py + (view.camY - boat.y) * view.scale, view, boat.rot);

    drawTextFx(ctx, view, textFx);

    ctx.restore();
  }

  window.NBRC = window.NBRC || {};
  window.NBRC.renderer = {
    setAssets: function (a) { A = a; },
    setCanvas: function (c) { canvas = c; },
    resize: resize,
    computeView: computeView,
    render: render
  };
})();
