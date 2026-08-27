/* =====================================================================
   main.js — boot, screen router, game loop, wiring.
   Loads after all modules; classic scripts run in order.
   ===================================================================== */
(function () {
  "use strict";

  var A = window.NBRC.assets;
  var AU = window.NBRC.audio;
  var SV = window.NBRC.save;
  var IN = window.NBRC.input;
  var EN = window.NBRC.entities;
  var WD = window.NBRC.world;
  var PH = window.NBRC.physics;
  var AI = window.NBRC.ai;
  var ST = window.NBRC.state;
  var R = window.NBRC.renderer;
  var UI = window.NBRC.ui;

  var canvas = null;
  var ctx = null;

  var phase = "boot"; /* boot|menu|countdown|racing|paused|finishing|results */
  var run = null;
  var world = null;
  var boat = null;
  var rivals = null;
  var fx = null;
  var textFx = null;

  var menuWorld = null;
  var menuBoat = null;
  var menuFx = null;

  var countdownT = 0;
  var countdownShown = 0;
  var finishT = 0;
  var runReason = "";

  var events = [];
  var lastT = 0;
  var booted = false;
  var touchDevice = false;

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function isCoarse() {
    return !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
  }

  /* ------------------------------ boot ------------------------------ */

  function bindButtons() {
    var on = function (id, fn) {
      var el = document.getElementById(id);
      if (el) el.addEventListener("click", function (e) {
        e.preventDefault();
        AU.init();
        fn();
      });
    };
    on("btn-play", function () { AU.play("click"); startRace(); });
    on("btn-pause", function () { pauseGame(); });
    on("btn-resume", function () { resumeGame(); });
    on("btn-restart", function () { AU.play("click"); restartRace(); });
    on("btn-quit", function () { AU.play("click"); toMenu(); });
    on("btn-retry", function () { AU.play("click"); restartRace(); });
    on("btn-res-menu", function () { AU.play("click"); toMenu(); });
    on("btn-mute", function () {
      var m = !AU.isMuted();
      AU.setMuted(m);
      SV.setMuted(m);
      UI.setMuteIcon(m);
      AU.play("click");
    });
  }

  function boot() {
    canvas = document.getElementById("game");
    ctx = canvas.getContext("2d");
    R.setCanvas(canvas);
    R.setAssets(A);
    PH.setWorldRef(WD);
    AI.setWorldRef(WD);

    touchDevice = isCoarse();
    IN.attach(canvas);
    IN.setVisibilityCb(function () {
      if (phase === "racing" || phase === "countdown") pauseGame();
    });

    bindButtons();

    window.addEventListener("resize", function () {
      R.resize();
      if (phase === "menu" && menuWorld) setupMenuWorld();
    });
    window.addEventListener("orientationchange", function () {
      setTimeout(function () { R.resize(); }, 60);
    });

    /* unlock audio on first interaction */
    window.addEventListener("pointerdown", function once() {
      AU.init();
      AU.resume();
    });
    window.addEventListener("keydown", function once() {
      AU.init();
      AU.resume();
    });

    SV.load();
    AU.setMuted(SV.getMuted());
    UI.setMuteIcon(SV.getMuted());
    UI.buildPips();
    UI.setLoading(true);

    A.load().then(function () {
      UI.setLoading(false);
      setupMenuWorld();
      phase = "menu";
      updateRaceNote();
      UI.renderHighScores(SV.getHighScores());
      UI.show("menu");
      booted = true;
    });

    R.resize();
    requestAnimationFrame(frame);
  }

  function setupMenuWorld() {
    menuWorld = WD.create({ runCount: 0 });
    menuBoat = PH.createBoat();
    menuBoat.y = 500;
    menuBoat.vy = menuWorld.flow;
    menuFx = EN.createFx();
  }

  function updateRaceNote() {
    var el = document.getElementById("race-note");
    if (el) {
      el.textContent = "Race #" + (SV.getRunCount() + 1) + " — the river grows stronger each run.";
    }
  }

  /* ---------------------------- screens ---------------------------- */

  function toMenu() {
    AU.stopAmbient();
    UI.showHUD(false);
    UI.show("menu");
    updateRaceNote();
    UI.renderHighScores(SV.getHighScores());
    phase = "menu";
  }

  function startRace() {
    var diff = SV.getRunCount();
    SV.incRunCount();
    updateRaceNote();

    world = WD.create({ runCount: diff });
    run = ST.createRun(world);
    boat = PH.createBoat();
    rivals = AI.spawnRivals(world);
    fx = EN.createFx();
    textFx = EN.createTextFx();
    events = [];

    countdownT = 3.5;
    countdownShown = 0;
    runReason = "";

    UI.buildPips();
    UI.show("");
    UI.showHUD(true);
    UI.showTouchHint(touchDevice);
    UI.hideCountdown();

    fx.burst("splash", boat.x, boat.y, 16, {
      speed: 80,
      life: 0.7,
      size: 3.5,
      color: "#ffffff"
    });
    AU.play("splash");
    AU.startAmbient();

    phase = "countdown";
  }

  function restartRace() {
    AU.stopAmbient();
    startRace();
  }

  function pauseGame() {
    if (phase !== "racing" && phase !== "countdown") return;
    phase = "paused";
    UI.show("pause");
    AU.stopAmbient();
  }

  function resumeGame() {
    if (phase !== "paused") return;
    phase = "racing";
    UI.show("");
    UI.showTouchHint(false);
    AU.startAmbient();
  }

  /* --------------------------- finish / loss --------------------------- */

  function finishRace(reason) {
    if (run.finished) return;
    run.finished = true;
    runReason = reason;
    if (reason === "capsize") {
      phase = "finishing";
      finishT = 1.4;
      UI.damageFlash();
      UI.flash("CAPSIZED!", "#e05a48");
      AU.play("capsize");
      WD.shake(world, 18, 0.8);
      fx.burst("foam", boat.x, boat.y, 24, {
        speed: 100,
        life: 0.9,
        size: 4,
        color: "#ffffff"
      });
    } else if (reason === "finished") {
      phase = "finishing";
      finishT = 1.3;
      UI.flash("FINISH!", "#ffd84d");
      AU.play("finish");
      run.placement = AI.placement(boat, rivals);
    } else {
      finishImmediately(reason);
    }
  }

  function finishImmediately(reason) {
    if (run.placement < 1) run.placement = AI.placement(boat, rivals);
    AU.stopAmbient();

    var placeBonus = [1000, 500, 300, 100][run.placement - 1];
    var comboBonus = run.combo * 40;
    var finalScore = run.score + placeBonus + comboBonus;
    var champion = reason === "finished" && run.placement === 1;

    run.score = finalScore;
    run.placement = run.placement;

    var title, sub;
    if (reason === "finished") {
      if (run.placement === 1) {
        title = "CHAMPION!";
        sub = "First across the line.";
      } else if (run.placement <= 3) {
        title = "Qualified!";
        sub = "A top-3 finish on the river.";
      } else {
        title = "Behind the pack";
        sub = "You placed 4th. The river waits for no one.";
      }
    } else if (reason === "timeout") {
      title = "Time is up!";
      sub = "The clock ran out at P" + run.placement + ". Faster next time!";
    } else {
      title = "Capsized!";
      sub = "Three heavy hits sank your run.";
    }

    SV.addResult({
      placement: run.placement,
      score: finalScore,
      coins: run.coins,
      dist: run.dist,
      champion: champion,
      combo: run.combo
    });

    UI.showHUD(false);
    UI.showResults({
      placement: run.placement,
      title: title,
      sub: sub,
      score: finalScore,
      distScore: run.distScore,
      coinGain: run.coinGain,
      comboBonus: comboBonus,
      placeBonus: placeBonus,
      coins: run.coins,
      champion: champion,
      streak: SV.getStreak(),
      bestStreak: SV.getBestStreak(),
      highScores: SV.getHighScores()
    });
    phase = "results";

    if (run.placement <= 3) AU.play("win");
    else AU.play("lose");
  }

  /* ----------------------------- events ----------------------------- */

  function championFired() {
    UI.flash("CHAMPION!", "#ffb648");
    AU.play("champion");
    boat.turbo = Math.max(boat.turbo, 1.5);
    boat.boostSpeed = Math.max(boat.boostSpeed, 40);
    fx.burst("aura", boat.x, boat.y, 18, {
      speed: 60,
      life: 0.8,
      size: 4,
      color: "#ffb648",
      add: true
    });
  }

  function drainEvents() {
    for (var i = 0; i < events.length; i++) {
      var e = events[i];
      switch (e.type) {
        case "pickup":
          if (e.kind === "coin") {
            var gain = ST.addCoins(run, 25);
            AU.play("coin", run.combo);
            textFx.add(e.x, e.y, "+" + gain, "#ffd84d", 15);
            fx.burst("sparkle", e.x, e.y, 6, {
              speed: 45,
              life: 0.5,
              size: 2.5,
              color: "#ffd84d",
              add: true
            });
          } else if (e.kind === "boost") {
            boat.turbo = 2.6;
            boat.boostSpeed = 55;
            AU.play("boost");
            WD.shake(world, 5, 0.3);
            textFx.add(e.x, e.y, "BOOST!", "#ffb648", 18);
            fx.burst("boost", e.x, e.y, 12, {
              speed: 85,
              life: 0.5,
              size: 4,
              color: "#ffb648",
              add: true
            });
          } else if (e.kind === "stamina") {
            ST.addStamina(run, 35);
            AU.play("stamina");
            textFx.add(e.x, e.y, "+STAMINA", "#6fc27a", 15);
            fx.burst("mote", e.x, e.y, 10, {
              speed: 50,
              life: 0.6,
              size: 3,
              color: "#6fc27a",
              add: true
            });
          }
          break;
        case "buoy":
          ST.addCombo(run, 1);
          AU.play("buoy");
          if (ST.addChampion(run, 8)) championFired();
          textFx.add(e.x, e.y, "BUOY!", "#ffcf8a", 14);
          fx.burst("sparkle", e.x, e.y, 5, {
            speed: 40,
            life: 0.5,
            size: 2.4,
            color: "#ffcf8a",
            add: true
          });
          break;
        case "nearmiss":
          ST.addCombo(run, 1);
          AU.play("combo", run.combo);
          textFx.add(e.x, e.y, "NEAR MISS!", "#ffcf8a", 14);
          fx.burst("sparkle", e.x, e.y, 6, {
            speed: 50,
            life: 0.5,
            size: 2.4,
            color: "#ffcf8a",
            add: true
          });
          break;
        case "overtake":
          ST.addCombo(run, 1);
          AU.play("overtake");
          if (ST.addChampion(run, 18)) championFired();
          textFx.add(e.x, e.y, "OVERTAKE!", "#ffb648", 16);
          fx.burst("boost", e.x, e.y, 8, {
            speed: 70,
            life: 0.5,
            size: 3.5,
            color: "#ffb648",
            add: true
          });
          break;
        case "rival":
          ST.drainStamina(run, 10);
          AU.play("bonk");
          WD.shake(world, 6, 0.25);
          UI.damageFlash();
          break;
        case "heavy":
          ST.drainStamina(run, 15);
          AU.play("heavy");
          UI.damageFlash();
          break;
        case "log":
          ST.drainStamina(run, 12);
          AU.play("bonk");
          UI.damageFlash();
          break;
        case "sand":
          ST.drainStamina(run, 6);
          AU.play("scrape");
          break;
      }
    }
  }

  /* ------------------------------ updates ------------------------------ */

  function updateCountdown(dt) {
    var zeroed = { steerX: 0, steerY: 0, sprint: false };
    PH.updateBoat(boat, zeroed, world, run, fx, dt);
    var view = R.computeView(world, boat);
    world.camY = view.camY;
    world.camX = view.camX;
    world.scale = view.scale;
    world.vw = view.vw;
    world.vh = view.vh;
    WD.spawn(world, view);
    WD.update(world, view, dt);
    fx.update(dt);

    countdownT -= dt;
    var shown = 0;
    if (countdownT < 0) shown = 0;
    else if (countdownT < 1) shown = 1;
    else if (countdownT < 2) shown = 2;
    else if (countdownT < 3) shown = 3;
    else shown = 4;

    if (shown !== countdownShown) {
      countdownShown = shown;
      if (shown === 0) {
        UI.countdown("GO!", true);
        AU.play("go");
        phase = "racing";
        UI.showTouchHint(false);
      } else if (shown <= 3) {
        UI.countdown(String(shown));
        AU.play("beep");
      }
    }
  }

  function updateRacing(dt) {
    events.length = 0;

    PH.updateBoat(boat, IN.state, world, run, fx, dt);
    AI.updateRivals(rivals, boat, world, run, fx, dt);

    var view = R.computeView(world, boat);
    world.camY = view.camY;
    world.camX = view.camX;
    world.scale = view.scale;
    world.vw = view.vw;
    world.vh = view.vh;

    WD.spawn(world, view);
    WD.update(world, view, dt);
    PH.collideAll(boat, rivals, world, run, fx, events);
    ST.update(run, dt, { vy: boat.vy });

    AU.setEngine(clamp((boat.vy - world.flow) / (world.flow * 1.2), 0, 1));
    drainEvents();

    var placement = AI.placement(boat, rivals);
    UI.updateHUD(run, world, placement);

    fx.update(dt);
    textFx.update(dt);

    if (run.timer <= 0) { finishRace("timeout"); return; }
    if (run.capsizes >= 3) { finishRace("capsize"); return; }
    if (boat.y >= world.finishDist) { finishRace("finished"); return; }
  }

  function updateFinishing(dt) {
    boat.vy += (world.flow * 0.4 - boat.vy) * Math.min(1, dt * 2);
    boat.y += boat.vy * dt;
    if (runReason === "capsize") {
      boat.rot += (Math.PI - boat.rot) * Math.min(1, dt * 3);
    }
    var view = R.computeView(world, boat);
    world.camY = view.camY;
    world.camX = view.camX;
    world.scale = view.scale;
    world.vw = view.vw;
    world.vh = view.vh;
    WD.spawn(world, view);
    WD.update(world, view, dt);
    fx.update(dt);
    textFx.update(dt);

    finishT -= dt;
    if (finishT <= 0) finishImmediately(runReason);
  }

  function updateMenu(dt) {
    menuWorld.time += dt;
    menuBoat.y += menuWorld.flow * 0.5 * dt;
    if (menuBoat.y > menuWorld.finishDist * 1.2) {
      menuWorld = WD.create({ runCount: 0 });
      menuBoat = PH.createBoat();
      menuBoat.y = 400;
      menuBoat.vy = menuWorld.flow;
      menuFx = EN.createFx();
    }
    var view = R.computeView(menuWorld, menuBoat);
    menuWorld.camY = view.camY;
    menuWorld.camX = view.camX;
    menuWorld.scale = view.scale;
    menuWorld.vw = view.vw;
    menuWorld.vh = view.vh;
    WD.spawn(menuWorld, view);
    WD.update(menuWorld, view, dt);
    menuFx.update(dt);
  }

  /* ------------------------------- loop ------------------------------- */

  function frame(t) {
    requestAnimationFrame(frame);
    if (!booted) return;
    var dt = clamp((t - lastT) / 1000, 0.001, 0.05);
    lastT = t;

    IN.poll();
    if (IN.consumePause()) {
      if (phase === "racing" || phase === "countdown") pauseGame();
      else if (phase === "paused") resumeGame();
    }

    if (phase === "countdown") updateCountdown(dt);
    else if (phase === "racing") updateRacing(dt);
    else if (phase === "finishing") updateFinishing(dt);
    else if (phase === "menu") updateMenu(dt);
    else if (phase === "paused") renderStatic();

    renderFrame();
  }

  function renderStatic() {
    /* paused: nothing changes, next render uses last state */
  }

  function renderFrame() {
    var view, scene;
    if (phase === "menu") {
      view = R.computeView(menuWorld, menuBoat);
      scene = {
        view: view,
        world: menuWorld,
        run: { championT: 0 },
        boat: menuBoat,
        rivals: [],
        fx: menuFx,
        textFx: { items: [] }
      };
    } else if (world) {
      view = R.computeView(world, boat);
      scene = { view: view, world: world, run: run, boat: boat, rivals: rivals, fx: fx, textFx: textFx };
    } else {
      return;
    }
    R.render(ctx, scene);
  }

  /* ------------------------------- go ------------------------------- */

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
