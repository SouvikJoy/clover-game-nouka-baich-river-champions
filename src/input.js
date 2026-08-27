/* =====================================================================
   input.js — unified controls: keyboard + pointer (relative drag).
   Exposes a normalized steer state { steerX, steerY, sprint } in [-1,1].
   ===================================================================== */
(function () {
  "use strict";

  var RAD = 72;      /* full steer at 72px of drag */
  var DEAD = 7;      /* deadzone px */

  var keys = { up: false, down: false, left: false, right: false, sprint: false };

  var pointer = { active: false, id: -1, ax: 0, ay: 0, sx: 0, sy: 0 };

  var state = {
    steerX: 0,
    steerY: 0,
    sprint: false,
    _pause: false,
    pointerActive: false
  };

  var onVisibility = null;
  var canvas = null;

  function keyName(k) {
    return k.length === 1 ? k.toLowerCase() : k;
  }

  function onKeyDown(e) {
    var k = keyName(e.key);
    var handled = true;
    switch (k) {
      case "w": case "arrowup": keys.up = true; break;
      case "s": case "arrowdown": keys.down = true; break;
      case "a": case "arrowleft": keys.left = true; break;
      case "d": case "arrowright": keys.right = true; break;
      case " ": keys.sprint = true; break;
      case "p": case "escape": if (!state._pause) state._pause = true; break;
      default: handled = false;
    }
    if (handled) e.preventDefault();
  }

  function onKeyUp(e) {
    var k = keyName(e.key);
    switch (k) {
      case "w": case "arrowup": keys.up = false; break;
      case "s": case "arrowdown": keys.down = false; break;
      case "a": case "arrowleft": keys.left = false; break;
      case "d": case "arrowright": keys.right = false; break;
      case " ": keys.sprint = false; break;
    }
  }

  function pointerPos(e) {
    var t = e.touches ? e.touches[0] : e;
    return { x: t.clientX, y: t.clientY };
  }

  function updateSteer() {
    if (pointer.active) {
      var dx = state.sx - state.ax;
      var dy = state.sy - state.ay;
      var adx = Math.abs(dx);
      var ady = Math.abs(dy);
      state.steerX = adx < DEAD ? 0 : clamp(dx / RAD, -1, 1);
      state.steerY = ady < DEAD ? 0 : clamp(-dy / RAD, -1, 1);
      state.pointerActive = true;
      state.sprint = keys.sprint;
    } else {
      state.steerX = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      state.steerY = (keys.up ? 1 : 0) - (keys.down ? 1 : 0);
      state.pointerActive = false;
      state.sprint = keys.sprint;
    }
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function startPointer(e) {
    if (pointer.active) return;
    var p = pointerPos(e);
    pointer.active = true;
    pointer.id = e.pointerId !== undefined ? e.pointerId : 1;
    pointer.ax = p.x;
    pointer.ay = p.y;
    state.sx = p.x;
    state.sy = p.y;
    updateSteer();
    if (canvas && canvas.setPointerCapture) {
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
    }
  }

  function movePointer(e) {
    if (!pointer.active) return;
    var p = pointerPos(e);
    state.sx = p.x;
    state.sy = p.y;
    updateSteer();
  }

  function endPointer(e) {
    if (!pointer.active) return;
    var pid = e.pointerId !== undefined ? e.pointerId : 1;
    if (pid !== pointer.id) return;
    pointer.active = false;
    pointer.id = -1;
    state.sx = state.ax;
    state.sy = state.ay;
    updateSteer();
  }

  function cancelPointer(e) {
    endPointer(e);
  }

  function attach(c) {
    canvas = c;
    canvas.addEventListener("pointerdown", startPointer);
    canvas.addEventListener("pointermove", movePointer);
    canvas.addEventListener("pointerup", endPointer);
    canvas.addEventListener("pointercancel", cancelPointer);
    canvas.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  }

  function consumePause() {
    var p = state._pause;
    state._pause = false;
    return p;
  }

  function setVisibilityCb(cb) {
    onVisibility = cb;
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden && onVisibility) onVisibility();
  });

  window.addEventListener("keydown", onKeyDown, { passive: false });
  window.addEventListener("keyup", onKeyUp);

  window.NBRC = window.NBRC || {};
  window.NBRC.input = {
    state: state,
    attach: attach,
    consumePause: consumePause,
    setVisibilityCb: setVisibilityCb,
    poll: updateSteer
  };
})();
