/* =====================================================================
   save.js — localStorage persistence under a single key.
   Atomic read-modify-write, debounced, silent fallback to in-memory.
   ===================================================================== */
(function () {
  "use strict";

  var KEY = "nbrc.save.v1";
  var mem = {
    muted: false,
    runCount: 0,
    bestStreak: 0,
    streak: 0,
    highScores: []
  };
  var loaded = false;
  var dirty = false;
  var saveTimer = null;

  function read() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var data = JSON.parse(raw);
        if (data && typeof data === "object") {
          mem = {
            muted: !!data.muted,
            runCount: data.runCount | 0,
            bestStreak: data.bestStreak | 0,
            streak: data.streak | 0,
            highScores: Array.isArray(data.highScores) ? data.highScores : []
          };
        }
      }
    } catch (e) { /* fall back to memory */ }
    loaded = true;
  }

  function flush() {
    if (!loaded || !dirty) return;
    dirty = false;
    try {
      localStorage.setItem(KEY, JSON.stringify(mem));
    } catch (e) { /* keep in-memory copy */ }
  }

  function persist() {
    dirty = true;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(flush, 300);
  }

  function load() {
    read();
  }

  function getMuted() {
    return mem.muted;
  }
  function setMuted(m) {
    mem.muted = !!m;
    persist();
  }

  function getRunCount() {
    return mem.runCount;
  }
  function incRunCount() {
    mem.runCount++;
    persist();
    return mem.runCount;
  }

  function getStreak() {
    return mem.streak;
  }
  function getBestStreak() {
    return mem.bestStreak;
  }
  function noteFinish(champion) {
    if (champion) mem.streak++;
    else mem.streak = 0;
    if (mem.streak > mem.bestStreak) mem.bestStreak = mem.streak;
    persist();
  }

  function getHighScores() {
    return mem.highScores.slice();
  }

  function addResult(res) {
    mem.highScores.push({
      placement: res.placement,
      score: res.score,
      coins: res.coins,
      dist: Math.round(res.dist),
      champion: !!res.champion,
      combo: res.combo | 0,
      date: Date.now()
    });
    mem.highScores.sort(function (a, b) {
      return b.score - a.score;
    });
    mem.highScores = mem.highScores.slice(0, 8);
    noteFinish(res.champion);
    persist();
  }

  window.NBRC = window.NBRC || {};
  window.NBRC.save = {
    load: load,
    flush: flush,
    getMuted: getMuted,
    setMuted: setMuted,
    getRunCount: getRunCount,
    incRunCount: incRunCount,
    getStreak: getStreak,
    getBestStreak: getBestStreak,
    noteFinish: noteFinish,
    getHighScores: getHighScores,
    addResult: addResult
  };
})();
