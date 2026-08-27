/* =====================================================================
   ui.js — HUD updates, screens, menus, pause, results, high scores.
   ===================================================================== */
(function () {
  "use strict";

  var $ = function (id) {
    return document.getElementById(id);
  };

  var lastComboShown = -1;
  var lastScoreShown = -1;
  var pips = [];

  function show(name) {
    var names = ["menu", "pause", "results"];
    for (var i = 0; i < names.length; i++) {
      var el = $("screen-" + names[i]);
      if (el) el.classList.toggle("show", names[i] === name);
    }
  }

  function showHUD(on) {
    $("hud").classList.toggle("hidden", !on);
  }

  function setLoading(on) {
    var el = $("screen-loading");
    if (el) el.classList.toggle("show", !!on);
  }

  function buildPips() {
    var wrap = $("champ-pips");
    if (!wrap) return;
    wrap.innerHTML = "";
    pips = [];
    for (var i = 0; i < 5; i++) {
      var d = document.createElement("div");
      d.className = "pip";
      wrap.appendChild(d);
      pips.push(d);
    }
  }

  function fmtTimer(t) {
    t = Math.max(0, t);
    var m = Math.floor(t / 60);
    var s = Math.floor(t % 60);
    var ds = Math.floor((t % 1) * 10);
    return m + ":" + (s < 10 ? "0" : "") + s + "." + ds;
  }

  function updateHUD(run, world, placement) {
    var timerEl = $("timer");
    if (timerEl) {
      timerEl.textContent = fmtTimer(run.timer);
      timerEl.classList.toggle("low", run.timer < 10);
    }
    var scoreEl = $("score");
    var sc = Math.round(run.score);
    if (scoreEl && sc !== lastScoreShown) {
      scoreEl.textContent = sc.toLocaleString();
      lastScoreShown = sc;
    }
    var comboEl = $("combo");
    if (comboEl) {
      if (run.combo > 0) {
        comboEl.textContent = "COMBO ×" + NBRC.state.comboMult(run).toFixed(1).replace(".0", "");
        comboEl.classList.add("lit");
        if (run.combo !== lastComboShown) {
          comboEl.classList.remove("pulse");
          void comboEl.offsetWidth;
          comboEl.classList.add("pulse");
          lastComboShown = run.combo;
        }
      } else {
        comboEl.textContent = "";
        comboEl.classList.remove("lit");
      }
    }
    var placeEl = $("placement");
    if (placeEl) placeEl.textContent = "P" + placement + "/4";

    var full = run.championM / 100;
    var filled = Math.round(full * pips.length);
    for (var i = 0; i < pips.length; i++) {
      pips[i].classList.toggle("fill", i < filled);
    }

    var staminaEl = $("stamina-fill");
    if (staminaEl) {
      staminaEl.style.width = run.stamina.toFixed(1) + "%";
      staminaEl.classList.toggle("low", run.stamina < 25 || run.exhausted);
    }
    var sprintBtn = $("sprint-btn");
    if (sprintBtn) {
      sprintBtn.classList.toggle("disabled", run.exhausted || run.stamina <= 0);
    }
  }

  var flashTimer = null;
  function flash(text, color) {
    var el = $("center-flash");
    if (!el) return;
    el.textContent = text;
    el.style.color = color || "#ffb648";
    el.classList.remove("pop");
    void el.offsetWidth;
    el.classList.add("pop");
    if (flashTimer) clearTimeout(flashTimer);
    flashTimer = setTimeout(function () {
      el.classList.remove("pop");
    }, 1100);
  }

  function countdown(text, isGo) {
    var el = $("countdown");
    if (!el) return;
    el.textContent = text;
    el.classList.toggle("go", !!isGo);
    el.classList.remove("pop");
    void el.offsetWidth;
    el.classList.add("pop");
  }

  function hideCountdown() {
    var el = $("countdown");
    if (el) el.classList.remove("pop");
  }

  function damageFlash() {
    var el = $("damage");
    if (!el) return;
    el.classList.remove("hit");
    void el.offsetWidth;
    el.classList.add("hit");
  }

  function showTouchHint(on) {
    var el = $("touch-hint");
    if (el) el.classList.toggle("show", !!on);
  }

  function setMuteIcon(muted) {
    var el = $("btn-mute");
    if (!el) return;
    el.classList.toggle("muted", !!muted);
    el.textContent = muted ? "♪" : "♪";
  }

  function fmtScore(n) {
    return Math.round(n).toLocaleString();
  }

  function renderHighScores(list, containerId) {
    var el = containerId ? $(containerId) : $("hs-list");
    if (!el) return;
    if (!list || list.length === 0) {
      el.innerHTML = '<li class="hs-empty-li" id="hs-empty">No races yet — be the first champion!</li>';
      return;
    }
    el.innerHTML = "";
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      var li = document.createElement("li");
      var place = document.createElement("span");
      place.className = "place";
      place.textContent = "#" + (i + 1) + " P" + r.placement + (r.champion ? " 🏆" : "");
      var sc = document.createElement("span");
      sc.className = "sc";
      sc.textContent = fmtScore(r.score);
      li.appendChild(place);
      li.appendChild(sc);
      el.appendChild(li);
    }
  }

  function showResults(res) {
    var badge = $("result-badge");
    badge.classList.remove("win", "qual", "lose");
    badge.classList.add(res.champion ? "win" : res.placement <= 3 ? "qual" : "lose");

    $("result-title").textContent = res.title;
    $("result-sub").textContent = res.sub;
    $("result-score").textContent = fmtScore(res.score);

    var bd = $("result-breakdown");
    bd.innerHTML =
      "<span>Distance</span><b>" + fmtScore(res.distScore) + "</b>" +
      "<span>Coins</span><b>+" + fmtScore(res.coinGain) + "</b>" +
      "<span>Combo bonus</span><b>+" + fmtScore(res.comboBonus) + "</b>" +
      "<span>Placement bonus</span><b>+" + fmtScore(res.placeBonus) + "</b>";

    var streakEl = $("result-streak");
    if (res.streak > 0) {
      streakEl.textContent = "🏆 Champion streak: " + res.streak +
        (res.bestStreak > res.streak ? " (best " + res.bestStreak + ")" : "");
    } else {
      streakEl.textContent = "";
    }

    renderHighScores(res.highScores, "result-hs-list");
    show("results");
  }

  window.NBRC = window.NBRC || {};
  window.NBRC.ui = {
    show: show,
    showHUD: showHUD,
    setLoading: setLoading,
    buildPips: buildPips,
    updateHUD: updateHUD,
    flash: flash,
    countdown: countdown,
    hideCountdown: hideCountdown,
    damageFlash: damageFlash,
    showTouchHint: showTouchHint,
    setMuteIcon: setMuteIcon,
    renderHighScores: renderHighScores,
    showResults: showResults,
    fmtScore: fmtScore
  };
})();
