/* =====================================================================
   assets.js — SVG sprite cache
   Rasterizes the inline <symbol> art to offscreen canvases once at boot,
   then exposes cheap high-DPI drawImage calls keyed by symbol id.
   ===================================================================== */
(function () {
  "use strict";

  var cache = {};
  var RENDER_SCALE = 3; /* rasterize 100px artboard at 3x for crisp scaling */

  function symbolSource(id) {
    var sym = document.getElementById(id);
    if (!sym) return null;
    var vb = sym.getAttribute("viewBox") || "0 0 100 100";
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' +
      vb +
      '">' +
      sym.innerHTML +
      "</svg>"
    );
  }

  function rasterize(id) {
    var src = symbolSource(id);
    if (!src) return Promise.resolve(false);
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () {
        var s = RENDER_SCALE;
        var c = document.createElement("canvas");
        c.width = 100 * s;
        c.height = 100 * s;
        var g = c.getContext("2d");
        g.drawImage(img, 0, 0, c.width, c.height);
        cache[id] = c;
        resolve(true);
      };
      img.onerror = function () {
        resolve(false);
      };
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(src);
    });
  }

  function load() {
    var ids = [
      "boat",
      "boat-rival-1",
      "boat-rival-2",
      "boat-rival-3",
      "boat-flash",
      "rock",
      "sandbank",
      "log",
      "buoy",
      "coin",
      "boost",
      "stamina",
      "splash",
      "finish",
      "reed",
      "bush",
      "sandpatch"
    ];
    var jobs = [];
    for (var i = 0; i < ids.length; i++) jobs.push(rasterize(ids[i]));
    return Promise.all(jobs);
  }

  function has(id) {
    return cache.hasOwnProperty(id);
  }

  /* drawSprite(ctx, id, x, y, px, rot)
     x,y = center, px = target on-screen pixel size, rot radians (0 = sprite up). */
  function drawSprite(ctx, id, x, y, px, rot) {
    var c = cache[id];
    if (!c) return;
    var s = px / 100; /* scale from artboard units */
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.drawImage(c, -px / 2, -px / 2, px, px);
    ctx.restore();
  }

  window.NBRC = window.NBRC || {};
  window.NBRC.assets = {
    load: load,
    has: has,
    drawSprite: drawSprite
  };
})();
