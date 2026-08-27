/* =====================================================================
   entities.js — pooled particles + floating score text.
   Runtime-drawn only (never cached); additive blend for sparkles.
   ===================================================================== */
(function () {
  "use strict";

  var MAX_PARTICLES = 260;

  function Particle() {
    this.on = false;
    this.type = "dot";
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.life = 0;
    this.max = 1;
    this.size = 2;
    this.color = "#ffffff";
    this.add = false;
    this.grav = 0;
    this.rot = 0;
    this.vr = 0;
    this.w = 4;
  }

  function createFx() {
    var pool = [];
    var free = [];
    for (var i = 0; i < MAX_PARTICLES; i++) {
      var p = new Particle();
      pool.push(p);
      free.push(p);
    }

    function grab() {
      if (free.length === 0) return null;
      return free.pop();
    }

    function release(p) {
      p.on = false;
      free.push(p);
    }

    function spawn(type, x, y, opts) {
      var p = grab();
      if (!p) return null;
      opts = opts || {};
      p.on = true;
      p.type = type;
      p.x = x;
      p.y = y;
      p.vx = opts.vx || 0;
      p.vy = opts.vy || 0;
      p.max = opts.life != null ? opts.life : 0.6;
      p.life = p.max;
      p.size = opts.size || 3;
      p.color = opts.color || "#ffffff";
      p.add = !!opts.add;
      p.grav = opts.grav || 0;
      p.rot = opts.rot || 0;
      p.vr = opts.vr || 0;
      p.w = opts.w != null ? opts.w : p.size * 3;
      return p;
    }

    function burst(type, x, y, n, base) {
      for (var i = 0; i < n; i++) {
        var a = Math.random() * Math.PI * 2;
        var sp = (base.speed || 40) * (0.4 + Math.random() * 0.9);
        spawn(type, x, y, {
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - (base.up || 0),
          life: base.life || 0.5,
          size: base.size || 3,
          color: base.color || "#ffffff",
          add: base.add,
          grav: base.grav || 0
        });
      }
    }

    function update(dt) {
      for (var i = 0; i < pool.length; i++) {
        var p = pool[i];
        if (!p.on) continue;
        p.life -= dt;
        if (p.life <= 0) {
          release(p);
          continue;
        }
        p.vy += p.grav * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
      }
    }

    return {
      spawn: spawn,
      burst: burst,
      update: update,
      list: pool
    };
  }

  /* ------------------- floating text ------------------- */

  function createTextFx() {
    var items = [];

    function add(x, y, text, color, size) {
      items.push({
        x: x,
        y: y,
        text: text,
        color: color || "#ffffff",
        size: size || 18,
        life: 1.0,
        max: 1.0
      });
    }

    function update(dt) {
      for (var i = items.length - 1; i >= 0; i--) {
        var t = items[i];
        t.life -= dt;
        t.y -= 30 * dt;
        if (t.life <= 0) items.splice(i, 1);
      }
    }

    return { add: add, update: update, items: items };
  }

  window.NBRC = window.NBRC || {};
  window.NBRC.entities = {
    createFx: createFx,
    createTextFx: createTextFx
  };
})();
