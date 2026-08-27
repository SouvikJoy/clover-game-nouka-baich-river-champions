/* =====================================================================
   audio.js — synthesized WebAudio SFX + ambient water loop + mute toggle
   No external files. AudioContext is created lazily on the first gesture.
   ===================================================================== */
(function () {
  "use strict";

  var ctx = null;
  var master = null;
  var muted = false;
  var ambient = null;
  var engineOsc = null;
  var engineGain = null;

  function init() {
    if (ctx) {
      if (ctx.state === "suspended") ctx.resume();
      return;
    }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
  }

  function resume() {
    if (ctx && ctx.state === "suspended") ctx.resume();
  }

  function setMuted(m) {
    muted = !!m;
    if (master) master.gain.value = muted ? 0 : 0.5;
  }
  function isMuted() {
    return muted;
  }

  function env(g, t0, a, peak, dec) {
    g.gain.cancelScheduledValues(t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak), t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + dec);
  }

  function osc(type, f0, f1, dur, vol, delay) {
    if (!ctx || muted) return;
    delay = delay || 0;
    var t0 = ctx.currentTime + delay;
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(1, f0), t0);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur);
    env(g, t0, 0.008, vol, dur);
    o.connect(g);
    g.connect(master);
    o.start(t0);
    o.stop(t0 + dur + 0.06);
  }

  function noise(dur, vol, type, freq, delay) {
    if (!ctx || muted) return;
    delay = delay || 0;
    var t0 = ctx.currentTime + delay;
    var n = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buf = ctx.createBuffer(1, n, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var src = ctx.createBufferSource();
    src.buffer = buf;
    var f = ctx.createBiquadFilter();
    f.type = type || "lowpass";
    f.frequency.value = freq || 1200;
    var g = ctx.createGain();
    env(g, t0, 0.012, vol, dur * 1.1);
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(t0);
  }

  /* ------------------------- SFX library ------------------------- */

  function splash() {
    noise(0.5, 0.5, "highpass", 900);
    osc("sine", 300, 120, 0.35, 0.25);
  }
  function whoosh() {
    noise(0.35, 0.4, "bandpass", 1500);
    osc("sawtooth", 260, 880, 0.28, 0.18);
  }
  function boost() {
    noise(0.5, 0.5, "bandpass", 1800);
    osc("sawtooth", 180, 620, 0.4, 0.22);
    osc("sine", 90, 240, 0.4, 0.3);
  }
  function coin(step) {
    var base = 880 * Math.pow(1.06, Math.min(6, step || 0));
    osc("sine", base, 0, 0.09, 0.28);
    osc("sine", base * 1.5, 0, 0.16, 0.24, 0.06);
    osc("sine", base * 2, 0, 0.12, 0.12, 0.12);
  }
  function staminaPickup() {
    osc("sine", 500, 720, 0.12, 0.25);
    osc("sine", 700, 1000, 0.18, 0.2, 0.08);
  }
  function bonk() {
    osc("square", 150, 60, 0.12, 0.3);
    noise(0.1, 0.28, "lowpass", 600);
  }
  function scrape() {
    noise(0.2, 0.18, "lowpass", 480);
  }
  function heavy() {
    noise(0.4, 0.55, "lowpass", 320);
    osc("sine", 95, 38, 0.42, 0.5);
  }
  function capsize() {
    noise(0.9, 0.75, "lowpass", 420);
    osc("sine", 70, 28, 0.8, 0.6);
    osc("square", 220, 90, 0.5, 0.25, 0.1);
  }
  function buoy() {
    osc("sine", 660, 0, 0.14, 0.22);
    osc("sine", 990, 0, 0.18, 0.2, 0.1);
  }
  function overtake() {
    osc("square", 380, 920, 0.14, 0.18);
    noise(0.12, 0.14, "highpass", 2400);
  }
  function combo(n) {
    var step = Math.min(6, n || 0);
    osc("sine", 660 * Math.pow(1.09, step), 0, 0.1, 0.2);
    osc("sine", 990 * Math.pow(1.09, step), 0, 0.14, 0.18, 0.07);
  }
  function champion() {
    var notes = [523, 659, 784, 1047];
    for (var i = 0; i < notes.length; i++) {
      osc("triangle", notes[i], 0, 0.22, 0.3, i * 0.09);
      osc("sine", notes[i] * 2, 0, 0.16, 0.14, i * 0.09);
    }
    noise(0.5, 0.2, "highpass", 3000, 0.1);
  }
  function beep() {
    osc("sine", 440, 0, 0.16, 0.32);
  }
  function go() {
    osc("sine", 880, 0, 0.32, 0.4);
    osc("sine", 1320, 0, 0.3, 0.2, 0.05);
  }
  function click() {
    osc("sine", 820, 600, 0.06, 0.2);
  }
  function win() {
    var n = [523, 659, 784, 1047, 1319];
    for (var i = 0; i < n.length; i++) osc("triangle", n[i], 0, 0.26, 0.3, i * 0.1);
    noise(0.6, 0.18, "highpass", 3000, 0.15);
  }
  function lose() {
    osc("sine", 330, 0, 0.3, 0.3);
    osc("sine", 262, 0, 0.42, 0.3, 0.22);
    osc("sine", 196, 0, 0.6, 0.28, 0.5);
  }
  function finish() {
    osc("sine", 784, 0, 0.18, 0.3);
    osc("sine", 1047, 0, 0.28, 0.3, 0.12);
  }

  /* ------------------------- Ambient loop ------------------------- */

  function startAmbient() {
    if (!ctx || muted || ambient) return;
    var n = ctx.sampleRate * 2;
    var buf = ctx.createBuffer(1, n, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * 0.5;
    var src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    var f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 420;
    var g = ctx.createGain();
    g.gain.value = 0.05;
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start();

    var eo = ctx.createOscillator();
    eo.type = "triangle";
    eo.frequency.value = 52;
    var eg = ctx.createGain();
    eg.gain.value = 0.0;
    var lfo = ctx.createOscillator();
    lfo.frequency.value = 0.35;
    var lg = ctx.createGain();
    lg.gain.value = 0.014;
    lfo.connect(lg);
    lg.connect(eg.gain);
    eo.connect(eg);
    eg.connect(master);
    eo.start();
    lfo.start();

    ambient = { src: src, g: g };
    engineOsc = eo;
    engineGain = eg;
  }

  function stopAmbient() {
    if (!ambient) return;
    try {
      ambient.src.stop();
    } catch (e) { /* noop */ }
    try {
      engineOsc.stop();
    } catch (e) { /* noop */ }
    ambient = null;
    engineOsc = null;
    engineGain = null;
  }

  function setEngine(speed01) {
    if (engineGain && ctx) {
      engineGain.gain.setTargetAtTime(0.05 + 0.1 * speed01, ctx.currentTime, 0.15);
    }
  }

  window.NBRC = window.NBRC || {};
  window.NBRC.audio = {
    init: init,
    resume: resume,
    setMuted: setMuted,
    isMuted: isMuted,
    play: function (name, arg) {
      switch (name) {
        case "splash": splash(); break;
        case "whoosh": whoosh(); break;
        case "boost": boost(); break;
        case "coin": coin(arg); break;
        case "stamina": staminaPickup(); break;
        case "bonk": bonk(); break;
        case "scrape": scrape(); break;
        case "heavy": heavy(); break;
        case "capsize": capsize(); break;
        case "buoy": buoy(); break;
        case "overtake": overtake(); break;
        case "combo": combo(arg); break;
        case "champion": champion(); break;
        case "beep": beep(); break;
        case "go": go(); break;
        case "click": click(); break;
        case "win": win(); break;
        case "lose": lose(); break;
        case "finish": finish(); break;
      }
    },
    startAmbient: startAmbient,
    stopAmbient: stopAmbient,
    setEngine: setEngine
  };
})();
