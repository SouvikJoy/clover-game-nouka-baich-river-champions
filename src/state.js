/* =====================================================================
   state.js — run state: stamina, champion meter, combo, timer, score.
   ===================================================================== */
(function () {
  "use strict";

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function createRun(world) {
    return {
      score: 0,
      coins: 0,
      dist: 0,
      distScore: 0,
      coinGain: 0,
      combo: 0,
      comboT: 0,
      stamina: 100,
      exhausted: false,
      sprinting: false,
      nearPickup: false,
      championM: 0,
      championT: 0,
      championCount: 0,
      championFlash: 0,
      timer: world.timer,
      capsizes: 0,
      sandT: 0,
      placement: 4,
      flashT: 0,
      finished: false,
      verdict: ""
    };
  }

  function comboMult(run) {
    return 1 + Math.min(run.combo, 8) * 0.5;
  }

  function addScore(run, amt) {
    run.score += amt;
  }

  function addCoins(run, n, multOverride) {
    var mult = multOverride != null ? multOverride : comboMult(run);
    var gain = Math.round(n * mult);
    run.coins += n;
    run.coinGain += gain;
    run.score += gain;
    return gain;
  }

  function addCombo(run, n) {
    run.combo += n;
    run.comboT = 4;
  }

  function addChampion(run, amt) {
    run.championM += amt;
    if (run.championM >= 100) {
      run.championM = 0;
      run.championT = 4;
      run.championCount++;
      run.championFlash = 1;
      return true;
    }
    return false;
  }

  function drainStamina(run, amt) {
    run.stamina = Math.max(0, run.stamina - amt);
    if (run.stamina <= 0) run.exhausted = true;
  }

  function addStamina(run, amt) {
    run.stamina = clamp(run.stamina + amt, 0, 100);
    if (run.stamina > 25) run.exhausted = false;
  }

  function update(run, dt, opts) {
    opts = opts || {};
    var vy = opts.vy || 0;

    /* Distance + score. */
    run.dist += vy * dt;
    var gained = vy * dt * 0.5 * comboMult(run);
    run.distScore += gained;
    run.score += gained;

    /* Combo decay. */
    if (run.combo > 0) {
      run.comboT -= dt;
      if (run.comboT <= 0) run.combo = 0;
    }

    /* Stamina. */
    var regen = run.nearPickup ? 22 : 12;
    if (run.exhausted) regen *= 0.8;
    if (run.sprinting) {
      run.stamina -= 30 * dt;
    } else {
      run.stamina += regen * dt;
    }
    run.stamina = clamp(run.stamina, 0, 100);
    if (run.stamina <= 0) {
      run.stamina = 0;
      run.exhausted = true;
    } else if (run.exhausted && run.stamina > 25) {
      run.exhausted = false;
    }

    /* Champion state timer. */
    if (run.championT > 0) run.championT -= dt;
    run.championFlash = Math.max(0, run.championFlash - dt * 0.5);
    run.flashT = Math.max(0, run.flashT - dt);

    /* Countdown. */
    run.timer -= dt;
  }

  window.NBRC = window.NBRC || {};
  window.NBRC.state = {
    createRun: createRun,
    comboMult: comboMult,
    addScore: addScore,
    addCoins: addCoins,
    addCombo: addCombo,
    addChampion: addChampion,
    drainStamina: drainStamina,
    addStamina: addStamina,
    update: update
  };
})();
