/*
 * ECHO — a sonar maze.
 * You are blind in the dark. Every ping shows you the maze...
 * and tells the hunter exactly where you are.
 */
(function () {
  'use strict';

  var Core = window.EchoCore;
  var $ = function (id) { return document.getElementById(id); };

  var canvas = $('game');
  var ctx = canvas.getContext('2d');

  var ui = {
    depth: $('depthVal'),
    pips: Array.prototype.slice.call(document.querySelectorAll('#shardPips .pip')),
    best: $('bestVal'),
    mute: $('muteBtn'),
    toast: $('toast'),
    menu: $('menuOverlay'),
    pause: $('pauseOverlay'),
    dead: $('deadOverlay'),
    deadDepth: $('deadDepth'),
    deadBest: $('deadBest'),
    clear: $('clearOverlay'),
    clearDepth: $('clearDepth'),
    playBtn: $('playBtn'),
    retryBtn: $('retryBtn'),
    resumeBtn: $('resumeBtn'),
    restartBtn: $('pauseRestartBtn'),
    touchStick: $('touchStick')
  };

  var PARAMS = new URLSearchParams(location.search);
  var DEMO = PARAMS.has('demo');
  if (PARAMS.has('still')) document.documentElement.classList.add('no-anim');

  var S = {
    mode: 'menu',
    time: 0,
    levelNum: 1,
    level: null,
    player: { x: 0, y: 0, vx: 0, vy: 0, r: 0.21, dirX: 1, dirY: 0 },
    hunter: null,
    shards: [],
    exit: null,
    exitOpen: false,
    echoes: [],
    revealAt: null,
    hunterRevealAt: -99,
    pingCd: 0,
    heartTimer: 0,
    shake: 0,
    flash: 0,
    deathTimer: 0,
    clearTimer: 0,
    particles: [],
    dust: [],
    floors: [],
    input: { up: false, down: false, left: false, right: false },
    touch: { active: false, id: null, ox: 0, oy: 0, x: 0, y: 0, moved: 0, t0: 0 },
    best: 0,
    layout: { tile: 20, ox: 0, oy: 0, w: 0, h: 0 },
    menuEchoAt: 0,
    demoPath: [],
    demoPingAt: 0,
    lastHud: ''
  };

  try {
    S.best = parseInt(localStorage.getItem('tinygames.echo.best') || '0', 10) || 0;
  } catch (e) { S.best = 0; }

  /* ------------------------------------------------------------------ *
   * Audio — tiny WebAudio synth, no assets.
   * ------------------------------------------------------------------ */
  var Sound = {
    ac: null,
    master: null,
    muted: false,
    noiseBuffer: null,

    init: function () {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!this.ac) {
        try {
          this.ac = new AC();
          this.master = this.ac.createGain();
          this.master.gain.value = 0.85;
          this.master.connect(this.ac.destination);
        } catch (e) { this.ac = null; return; }
      }
      if (this.ac.state === 'suspended') {
        var now = performance.now();
        if (!this._lastResume || now - this._lastResume > 1200) {
          this._lastResume = now;
          var p = this.ac.resume();
          if (p && p.catch) p.catch(function () {});
        }
      }
    },

    setMuted: function (muted) {
      this.muted = muted;
      try { localStorage.setItem('tinygames.echo.muted', muted ? '1' : '0'); } catch (e) {}
      if (this.ac) this.master.gain.value = muted ? 0 : 0.85;
      ui.mute.textContent = muted ? 'AUDIO OFF' : 'AUDIO ON';
      ui.mute.classList.toggle('is-off', muted);
    },

    tone: function (freq, dur, opts) {
      if (!this.ac || this.muted || this.ac.state !== 'running') return;
      opts = opts || {};
      var now = this.ac.currentTime + (opts.delay || 0);
      var osc = this.ac.createOscillator();
      var gain = this.ac.createGain();
      osc.type = opts.type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (opts.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.to), now + dur);
      var peak = opts.gain == null ? 0.06 : opts.gain;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(peak, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    },

    noise: function (dur, gain, freq, delay) {
      if (!this.ac || this.muted || this.ac.state !== 'running') return;
      if (!this.noiseBuffer) {
        var len = Math.floor(this.ac.sampleRate * 0.5);
        this.noiseBuffer = this.ac.createBuffer(1, len, this.ac.sampleRate);
        var data = this.noiseBuffer.getChannelData(0);
        for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      }
      var now = this.ac.currentTime + (delay || 0);
      var src = this.ac.createBufferSource();
      src.buffer = this.noiseBuffer;
      var filter = this.ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = freq || 900;
      filter.Q.value = 1.2;
      var g = this.ac.createGain();
      g.gain.setValueAtTime(gain == null ? 0.05 : gain, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.master);
      src.start(now);
      src.stop(now + dur);
    },

    ping: function () {
      this.tone(820, 0.5, { to: 210, gain: 0.09, type: 'sine' });
      this.tone(1400, 0.32, { to: 420, gain: 0.025, type: 'triangle', delay: 0.01 });
      this.noise(0.12, 0.018, 1400);
    },

    shard: function () {
      this.tone(880, 0.16, { gain: 0.055, type: 'triangle' });
      this.tone(1320, 0.22, { gain: 0.04, type: 'sine', delay: 0.07 });
    },

    unlock: function () {
      var notes = [523.25, 659.25, 783.99, 1046.5];
      for (var i = 0; i < notes.length; i++) {
        this.tone(notes[i], 0.35, { gain: 0.05, type: 'sine', delay: i * 0.09 });
      }
    },

    win: function () {
      var notes = [392, 523.25, 659.25, 783.99, 1046.5];
      for (var i = 0; i < notes.length; i++) {
        this.tone(notes[i], 0.4, { gain: 0.045, type: 'triangle', delay: i * 0.08 });
      }
    },

    death: function () {
      this.tone(190, 1.1, { to: 42, gain: 0.12, type: 'sawtooth' });
      this.noise(0.7, 0.09, 220);
      this.tone(70, 0.9, { to: 30, gain: 0.1, type: 'sine' });
    },

    heartbeat: function (intensity) {
      var g = 0.04 + intensity * 0.09;
      this.tone(58, 0.13, { gain: g, type: 'sine' });
      this.tone(52, 0.16, { gain: g * 0.8, type: 'sine', delay: 0.17 });
    },

    alert: function () {
      this.tone(120, 0.5, { to: 70, gain: 0.06, type: 'sawtooth' });
    },

    step: function () {
      this.noise(0.035, 0.008, 500 + Math.random() * 300);
    },

    ui: function () {
      this.tone(660, 0.06, { gain: 0.03, type: 'sine' });
    }
  };

  try {
    Sound.muted = localStorage.getItem('tinygames.echo.muted') === '1';
  } catch (e) { Sound.muted = false; }

  /* ------------------------------------------------------------------ *
   * Level setup
   * ------------------------------------------------------------------ */
  function startGame() {
    Sound.init();
    Sound.setMuted(Sound.muted);
    blurActive();
    S.levelNum = 1;
    S.mode = 'playing';
    hideOverlays();
    startLevel();
  }

  function blurActive() {
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
  }

  function startLevel() {
    var seed = (Date.now() ^ Math.imul(S.levelNum, 2654435761)) >>> 0;
    S.level = Core.generateLevel(S.levelNum, seed);
    var lvl = S.level;

    S.player.x = lvl.start.x + 0.5;
    S.player.y = lvl.start.y + 0.5;
    S.player.vx = 0;
    S.player.vy = 0;
    S.player.dirX = 1;
    S.player.dirY = 0;

    S.shards = lvl.shards.map(function (p) {
      return { x: p.x + 0.5, y: p.y + 0.5, taken: false, revealAt: -99, phase: Math.random() * Math.PI * 2 };
    });
    S.exit = { x: lvl.exit.x + 0.5, y: lvl.exit.y + 0.5 };
    S.exitOpen = false;

    S.echoes = [];
    S.revealAt = new Float32Array(lvl.cols * lvl.rows);
    S.revealAt.fill(-1);
    S.hunterRevealAt = -99;
    S.pingCd = 0;
    S.heartTimer = 0;
    S.shake = 0;
    S.flash = 0;
    S.deathTimer = 0;
    S.clearTimer = 0;
    S.particles = [];
    S.demoPath = [];
    S.demoPingAt = 0;

    S.floors = [];
    for (var y = 1; y < lvl.rows - 1; y++) {
      for (var x = 1; x < lvl.cols - 1; x++) {
        if (lvl.tiles[y * lvl.cols + x] === Core.FLOOR) S.floors.push({ x: x, y: y });
      }
    }

    spawnHunter();
    S.best = Math.max(S.best, S.levelNum);
    saveBest();
    updateHud(true);
    showToast('DEPTH ' + pad(S.levelNum) + ' — 找到 4 枚碎片，唤醒出口');
    // a free, silent first ping so the player can orient
    doPing(true);

    if (DEMO) S.demoPingAt = 0.6;
  }

  function spawnHunter() {
    var lvl = S.level;
    var dist = lvl.dist || Core.bfsDistances(lvl, lvl.start.x, lvl.start.y);
    var candidates = [];
    for (var i = 0; i < S.floors.length; i++) {
      var p = S.floors[i];
      var d = dist[p.y * lvl.cols + p.x];
      var onShard = lvl.shards.some(function (s) { return s.x === p.x && s.y === p.y; });
      if (d >= 10 && !onShard) candidates.push({ x: p.x, y: p.y, d: d });
    }
    if (!candidates.length) candidates = S.floors.slice();
    // prefer the far half, but pick randomly so runs differ
    candidates.sort(function (a, b) { return b.d - a.d; });
    var pool = candidates.slice(0, Math.max(3, Math.ceil(candidates.length * 0.35)));
    var pick = pool[(Math.random() * pool.length) | 0];
    S.hunter = {
      x: pick.x + 0.5,
      y: pick.y + 0.5,
      r: 0.27,
      mode: 'wander',
      target: null,
      path: [],
      repath: 0,
      lastSense: -99,
      reachedAt: 0,
      size: 1
    };
  }

  function saveBest() {
    try { localStorage.setItem('tinygames.echo.best', String(S.best)); } catch (e) {}
  }

  /* ------------------------------------------------------------------ *
   * Sonar
   * ------------------------------------------------------------------ */
  function doPing(silent) {
    if (S.mode !== 'playing' || S.pingCd > 0 || !S.level) return;
    var px = S.player.x;
    var py = S.player.y;
    var maxR = 7.2;

    S.pingCd = 1.05;
    S.echoes.push({ x: px, y: py, r: 0.3, maxR: maxR, age: 0 });
    if (S.echoes.length > 6) S.echoes.shift();

    var lvl = S.level;
    var cols = lvl.cols;
    var minX = Math.max(0, Math.floor(px - maxR));
    var maxX = Math.min(cols - 1, Math.ceil(px + maxR));
    var minY = Math.max(0, Math.floor(py - maxR));
    var maxY = Math.min(lvl.rows - 1, Math.ceil(py + maxR));
    var waveSpeed = 13;

    for (var ty = minY; ty <= maxY; ty++) {
      for (var tx = minX; tx <= maxX; tx++) {
        var d = Core.distance(px, py, tx + 0.5, ty + 0.5);
        if (d > maxR) continue;
        var i = ty * cols + tx;
        var arrival = S.time + d / waveSpeed;
        if (S.revealAt[i] < arrival) S.revealAt[i] = arrival;
      }
    }

    for (var s = 0; s < S.shards.length; s++) {
      var sh = S.shards[s];
      var sd = Core.distance(px, py, sh.x, sh.y);
      if (sd <= maxR) {
        sh.revealAt = Math.max(sh.revealAt, S.time + sd / waveSpeed);
      }
    }

    var hd = Core.distance(px, py, S.hunter.x, S.hunter.y);
    if (hd <= maxR + 1.5) {
      S.hunterRevealAt = Math.max(S.hunterRevealAt, S.time + hd / waveSpeed);
    }

    if (silent) {
      Sound.init();
    } else {
      Sound.ping();
      // the hunter hears every ping
      S.hunter.mode = 'investigate';
      S.hunter.target = { x: px, y: py };
      S.hunter.lastSense = S.time;
      S.hunter.path = [];
      S.hunter.repath = 0;
      Sound.alert();
    }
  }

  function revealBrightness(at) {
    if (at < 0) return 0;
    var age = S.time - at;
    if (age < 0) return 0;
    return Math.pow(Math.max(0, 1 - age / 2.7), 1.6);
  }

  /* ------------------------------------------------------------------ *
   * Update
   * ------------------------------------------------------------------ */
  function update(dt) {
    S.time += dt;

    if (S.mode === 'menu') {
      updateMenu(dt);
      return;
    }

    updateParticles(dt);

    if (S.mode === 'dying') {
      S.deathTimer -= dt;
      S.shake = Math.max(0, S.shake - dt * 1.4);
      S.flash = Math.max(0, S.flash - dt * 1.8);
      if (S.deathTimer <= 0) {
        S.mode = 'dead';
        ui.deadDepth.textContent = String(S.levelNum);
        ui.deadBest.textContent = String(S.best);
        show(ui.dead);
      }
      return;
    }

    if (S.mode === 'clear') {
      S.clearTimer -= dt;
      S.shake = Math.max(0, S.shake - dt * 2);
      if (S.clearTimer <= 0) {
        S.levelNum++;
        S.mode = 'playing';
        hide(ui.clear);
        startLevel();
      }
      return;
    }

    if (S.mode !== 'playing') return;

    S.shake = Math.max(0, S.shake - dt * 2.4);
    S.flash = Math.max(0, S.flash - dt * 2.2);
    S.pingCd = Math.max(0, S.pingCd - dt);

    updatePlayer(dt);
    updateHunter(dt);
    updateEchoes(dt);
    updateDanger(dt);

    if (DEMO) updateDemo(dt);

    updateHud(false);
    checkInteractions();
  }

  function updatePlayer(dt) {
    var ix = (S.input.right ? 1 : 0) - (S.input.left ? 1 : 0);
    var iy = (S.input.down ? 1 : 0) - (S.input.up ? 1 : 0);

    if (S.touch.active) {
      ix += S.touch.x;
      iy += S.touch.y;
    }

    var len = Math.sqrt(ix * ix + iy * iy);
    if (len > 1) { ix /= len; iy /= len; }

    var speed = 4.0 + Math.min(0.5, (S.levelNum - 1) * 0.045);
    var smooth = 1 - Math.exp(-14 * dt);
    S.player.vx += (ix * speed - S.player.vx) * smooth;
    S.player.vy += (iy * speed - S.player.vy) * smooth;

    if (Math.abs(S.player.vx) < 0.001) S.player.vx = 0;
    if (Math.abs(S.player.vy) < 0.001) S.player.vy = 0;

    var moved = Core.moveCircle(
      S.level,
      S.player.x, S.player.y,
      S.player.vx * dt, S.player.vy * dt,
      S.player.r
    );
    S.player.x = moved.x;
    S.player.y = moved.y;

    var moving = Math.abs(S.player.vx) + Math.abs(S.player.vy) > 0.6;
    if (moving) {
      var l = Math.sqrt(S.player.vx * S.player.vx + S.player.vy * S.player.vy) || 1;
      S.player.dirX = S.player.vx / l;
      S.player.dirY = S.player.vy / l;
      if (Math.random() < dt * 14) {
        S.particles.push({
          x: S.player.x - S.player.dirX * 0.15,
          y: S.player.y - S.player.dirY * 0.15,
          vx: (Math.random() - 0.5) * 0.4,
          vy: (Math.random() - 0.5) * 0.4,
          life: 0.5, max: 0.5, size: 0.05 + Math.random() * 0.05,
          color: '255,180,80'
        });
      }
      if (Math.random() < dt * 3.5) Sound.step();
    }

    // cooldown tick for the HUD arc
  }

  function updateHunter(dt) {
    var h = S.hunter;
    var dPlayer = Core.distance(h.x, h.y, S.player.x, S.player.y);

    if (dPlayer < 2.7) {
      h.lastSense = S.time;
      if (h.mode !== 'chase') {
        h.mode = 'chase';
        h.path = [];
        h.repath = 0;
      }
    }

    if (h.mode === 'chase') {
      if (dPlayer > 6.2 && S.time - h.lastSense > 3.2) {
        h.mode = 'investigate';
        h.path = [];
        h.repath = 0;
      } else {
        h.lastSense = S.time;
      }
    }

    var speed;
    if (h.mode === 'chase') speed = Math.min(3.45, 2.75 + S.levelNum * 0.055);
    else if (h.mode === 'investigate') speed = Math.min(2.55, 1.95 + S.levelNum * 0.04);
    else speed = Math.min(1.45, 1.05 + S.levelNum * 0.025);

    h.repath -= dt;

    var goal = null;
    if (h.mode === 'chase') {
      goal = { x: S.player.x, y: S.player.y };
    } else if (h.mode === 'investigate') {
      goal = h.target;
    } else if (h.mode === 'wander') {
      if (!h.target) pickWanderTarget(h);
      goal = h.target;
    }

    if (h.repath <= 0 && goal) {
      var gx = Math.max(0, Math.min(S.level.cols - 1, Math.floor(goal.x)));
      var gy = Math.max(0, Math.min(S.level.rows - 1, Math.floor(goal.y)));
      var hx = Math.max(0, Math.min(S.level.cols - 1, Math.floor(h.x)));
      var hy = Math.max(0, Math.min(S.level.rows - 1, Math.floor(h.y)));
      h.path = Core.findPath(S.level, hx, hy, gx, gy);
      h.repath = h.mode === 'chase' ? 0.28 : 0.6;
    }

    // walk the path
    if (h.path && h.path.length) {
      var node = h.path[0];
      var tx = node.x + 0.5;
      var ty = node.y + 0.5;
      var dx = tx - h.x;
      var dy = ty - h.y;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d < 0.16) {
        h.path.shift();
        if (!h.path.length) {
          if (h.mode === 'wander') { h.target = null; }
          else if (h.mode === 'investigate') { h.mode = 'wander'; h.target = null; }
        }
      } else {
        var step = Math.min(d, speed * dt);
        var moved = Core.moveCircle(S.level, h.x, h.y, (dx / d) * step, (dy / d) * step, h.r);
        h.x = moved.x;
        h.y = moved.y;
      }
    } else if (h.mode === 'wander') {
      pickWanderTarget(h);
      h.repath = 0;
    }

    // reach the noise: sniff around, then wander again
    if (h.mode === 'investigate' && h.target) {
      if (Core.distance(h.x, h.y, h.target.x, h.target.y) < 0.7) {
        h.mode = 'wander';
        h.target = null;
        h.path = [];
        h.repath = 0;
      }
    }

    if (h.mode === 'wander' && h.target) {
      if (Core.distance(h.x, h.y, h.target.x, h.target.y) < 0.8) {
        h.target = null;
        h.path = [];
      }
    }
  }

  function pickWanderTarget(h) {
    for (var attempts = 0; attempts < 24; attempts++) {
      var p = S.floors[(Math.random() * S.floors.length) | 0];
      var d = Math.abs(p.x + 0.5 - h.x) + Math.abs(p.y + 0.5 - h.y);
      if (d > 6) {
        h.target = { x: p.x + 0.5, y: p.y + 0.5 };
        h.path = [];
        h.repath = 0;
        return;
      }
    }
    var fallback = S.floors[(Math.random() * S.floors.length) | 0];
    h.target = { x: fallback.x + 0.5, y: fallback.y + 0.5 };
    h.path = [];
    h.repath = 0;
  }

  function updateEchoes(dt) {
    for (var i = S.echoes.length - 1; i >= 0; i--) {
      var e = S.echoes[i];
      e.age += dt;
      e.r += 14.5 * dt;
      if (e.age > 2.4) S.echoes.splice(i, 1);
    }
  }

  function updateParticles(dt) {
    for (var i = S.particles.length - 1; i >= 0; i--) {
      var p = S.particles[i];
      p.life -= dt;
      if (p.life <= 0) { S.particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
    }
  }

  function updateDanger(dt) {
    var d = Core.distance(S.player.x, S.player.y, S.hunter.x, S.hunter.y);
    var intensity = Math.max(0, 1 - d / 5.2);
    if (intensity > 0.02) {
      S.heartTimer -= dt;
      if (S.heartTimer <= 0) {
        Sound.heartbeat(intensity);
        S.heartTimer = 0.95 - intensity * 0.55;
      }
    } else {
      S.heartTimer = 0;
    }
  }

  function checkInteractions() {
    var i;
    for (i = 0; i < S.shards.length; i++) {
      var sh = S.shards[i];
      if (sh.taken) continue;
      if (Core.distance(S.player.x, S.player.y, sh.x, sh.y) < 0.55) {
        sh.taken = true;
        Sound.shard();
        burst(sh.x, sh.y, '180,250,255', 18);
        if (S.shards.every(function (s) { return s.taken; })) {
          S.exitOpen = true;
          Sound.unlock();
          burst(S.exit.x, S.exit.y, '140,255,190', 28);
          showToast('出口已唤醒 — 循着绿光离开');
        }
        updateHud(true);
      }
    }

    if (S.exitOpen && Core.distance(S.player.x, S.player.y, S.exit.x, S.exit.y) < 0.55) {
      clearLevel();
      return;
    }

    if (Core.distance(S.player.x, S.player.y, S.hunter.x, S.hunter.y) < S.player.r + S.hunter.r + 0.05) {
      die();
    }
  }

  function burst(x, y, color, count) {
    for (var i = 0; i < count; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 0.8 + Math.random() * 2.4;
      S.particles.push({
        x: x, y: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.5 + Math.random() * 0.6,
        max: 1.1,
        size: 0.04 + Math.random() * 0.07,
        color: color
      });
    }
  }

  function die() {
    S.mode = 'dying';
    S.deathTimer = 1.05;
    S.shake = 1.2;
    S.flash = 1;
    S.best = Math.max(S.best, S.levelNum);
    saveBest();
    Sound.death();
    burst(S.player.x, S.player.y, '255,90,90', 34);
  }

  function clearLevel() {
    S.mode = 'clear';
    S.clearTimer = 1.7;
    S.shake = 0.35;
    Sound.win();
    burst(S.exit.x, S.exit.y, '140,255,190', 40);
    ui.clearDepth.textContent = String(S.levelNum);
    show(ui.clear);
  }

  /* ------------------------------------------------------------------ *
   * Menu ambience / demo pilot
   * ------------------------------------------------------------------ */
  function updateMenu(dt) {
    if (S.time > S.menuEchoAt) {
      S.menuEchoAt = S.time + 2.2;
      S.echoes.push({ x: 0, y: 0, r: 0.2, maxR: 100, age: 0, menu: true });
      if (S.echoes.length > 3) S.echoes.shift();
    }
    for (var i = S.echoes.length - 1; i >= 0; i--) {
      var e = S.echoes[i];
      e.age += dt;
      e.r += 0.75 * dt;
      if (e.age > 3.4) S.echoes.splice(i, 1);
    }
    updateParticles(dt);
    if (S.dust.length < 60) {
      S.dust.push({
        x: Math.random() * 100,
        y: Math.random() * 100,
        vx: (Math.random() - 0.5) * 0.12,
        vy: (Math.random() - 0.5) * 0.12,
        s: 0.4 + Math.random() * 1.3,
        a: 0.05 + Math.random() * 0.22
      });
    }
    for (var d = 0; d < S.dust.length; d++) {
      var p = S.dust[d];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.x < -2) p.x = 102;
      if (p.x > 102) p.x = -2;
      if (p.y < -2) p.y = 102;
      if (p.y > 102) p.y = -2;
    }
  }

  function updateDemo(dt) {
    if (S.pingCd <= 0 && S.time > S.demoPingAt) {
      doPing(false);
      S.demoPingAt = S.time + 0.8;
    }
    if (!S.demoPath.length) {
      var target = null;
      var bestD = Infinity;
      for (var i = 0; i < S.shards.length; i++) {
        if (S.shards[i].taken) continue;
        var d = Core.distance(S.player.x, S.player.y, S.shards[i].x, S.shards[i].y);
        if (d < bestD) { bestD = d; target = S.shards[i]; }
      }
      if (!target && S.exitOpen) target = S.exit;
      if (target) {
        S.demoPath = Core.findPath(
          S.level,
          Math.floor(S.player.x), Math.floor(S.player.y),
          Math.floor(target.x), Math.floor(target.y)
        );
        if (!S.demoPath.length) S.demoPath = [{ x: Math.floor(target.x), y: Math.floor(target.y) }];
      }
    }
    if (S.demoPath.length) {
      var node = S.demoPath[0];
      var nx = node.x + 0.5;
      var ny = node.y + 0.5;
      var dx = nx - S.player.x;
      var dy = ny - S.player.y;
      var d2 = Math.sqrt(dx * dx + dy * dy);
      if (d2 < 0.12) {
        S.demoPath.shift();
      } else {
        S.input.right = dx > 0.05;
        S.input.left = dx < -0.05;
        S.input.down = dy > 0.05;
        S.input.up = dy < -0.05;
      }
    }
  }

  /* ------------------------------------------------------------------ *
   * Render
   * ------------------------------------------------------------------ */
  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = canvas.clientWidth || window.innerWidth;
    var h = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function computeLayout() {
    var w = canvas.clientWidth || window.innerWidth;
    var h = canvas.clientHeight || window.innerHeight;
    var cols = S.level ? S.level.cols : 21;
    var rows = S.level ? S.level.rows : 21;
    var pad = Math.min(w, h) < 520 ? 10 : 26;
    var size = Math.min(w - pad * 2, h - pad * 2);
    var tile = size / Math.max(cols, rows);
    return {
      w: w, h: h, tile: tile,
      ox: (w - tile * cols) / 2,
      oy: (h - tile * rows) / 2
    };
  }

  function worldX(tx) { return S.layout.ox + tx * S.layout.tile; }
  function worldY(ty) { return S.layout.oy + ty * S.layout.tile; }

  function render() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    resizeIfNeeded();
    var w = canvas.clientWidth || window.innerWidth;
    var h = canvas.clientHeight || window.innerHeight;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#04060a';
    ctx.fillRect(0, 0, w, h);

    drawBackground(w, h);

    if (S.mode === 'menu' || !S.level) {
      drawMenuScene(w, h);
      drawParticles();
      return;
    }

    S.layout = computeLayout();
    var tile = S.layout.tile;

    ctx.save();
    if (S.shake > 0) {
      var mag = S.shake * 8;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    drawFrame(tile);
    drawMaze(tile);
    drawExit(tile);    drawShards(tile);
    drawEchoes(tile);
    drawHunter(tile);
    drawPlayer(tile);
    drawParticles();

    ctx.restore();

    drawDangerVignette(w, h);
    if (S.flash > 0.01) {
      ctx.fillStyle = 'rgba(255, 40, 60, ' + (S.flash * 0.28) + ')';
      ctx.fillRect(0, 0, w, h);
    }
  }

  var lastW = 0;
  var lastH = 0;
  function resizeIfNeeded() {
    if (canvas.clientWidth !== lastW || canvas.clientHeight !== lastH) {
      lastW = canvas.clientWidth;
      lastH = canvas.clientHeight;
      resize();
    }
  }

  function drawBackground(w, h) {
    var g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.65);
    g.addColorStop(0, 'rgba(12, 26, 40, 0.55)');
    g.addColorStop(1, 'rgba(2, 4, 8, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  function drawMenuScene(w, h) {
    var cx = w / 2;
    var cy = h / 2;

    // drifting dust
    ctx.save();
    for (var i = 0; i < S.dust.length; i++) {
      var p = S.dust[i];
      ctx.fillStyle = 'rgba(120, 220, 255, ' + p.a + ')';
      ctx.beginPath();
      ctx.arc((p.x / 100) * w, (p.y / 100) * h, p.s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // slow sonar rings behind the title
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var e = 0; e < S.echoes.length; e++) {
      var echo = S.echoes[e];
      var prog = echo.age / 3.4;
      var alpha = Math.max(0, 1 - prog) * 0.18;
      if (alpha <= 0) continue;
      ctx.strokeStyle = 'rgba(90, 230, 255, ' + alpha + ')';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, echo.r * Math.min(w, h), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFrame(tile) {
    var lvl = S.level;
    var x = S.layout.ox;
    var y = S.layout.oy;
    var w = lvl.cols * tile;
    var h = lvl.rows * tile;
    var m = Math.max(5, tile * 0.35);
    var len = Math.min(30, tile * 1.4);

    ctx.save();
    ctx.strokeStyle = 'rgba(110, 225, 255, 0.10)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - m, y - m, w + m * 2, h + m * 2);

    ctx.strokeStyle = 'rgba(140, 240, 255, 0.28)';
    ctx.beginPath();
    ctx.moveTo(x - m, y - m + len); ctx.lineTo(x - m, y - m); ctx.lineTo(x - m + len, y - m);
    ctx.moveTo(x + w + m - len, y - m); ctx.lineTo(x + w + m, y - m); ctx.lineTo(x + w + m, y - m + len);
    ctx.moveTo(x - m, y + h + m - len); ctx.lineTo(x - m, y + h + m); ctx.lineTo(x - m + len, y + h + m);
    ctx.moveTo(x + w + m - len, y + h + m); ctx.lineTo(x + w + m, y + h + m); ctx.lineTo(x + w + m, y + h + m - len);
    ctx.stroke();
    ctx.restore();
  }

  function drawMaze(tile) {
    var lvl = S.level;
    var px = S.player.x;
    var py = S.player.y;
    var cols = lvl.cols;
    var rows = lvl.rows;

    // Walls, batched into alpha bands for fewer state changes.
    for (var y = 0; y < rows; y++) {
      for (var x = 0; x < cols; x++) {
        var solid = lvl.tiles[y * cols + x] === Core.WALL;
        var dx = px - (x + 0.5);
        var dy = py - (y + 0.5);
        var dist = Math.sqrt(dx * dx + dy * dy);
        var prox = Math.max(0, 1 - (dist - 0.3) / 2.15);
        prox = Math.pow(prox, 1.7) * (solid ? 0.5 : 0.16);
        var echo = solid ? revealBrightness(S.revealAt[y * cols + x]) : Math.min(1, revealBrightness(S.revealAt[y * cols + x]));
        var b = Math.max(prox, solid ? echo : echo * 0.55);
        if (b <= 0.015) continue;

        var sx = worldX(x);
        var sy = worldY(y);

        if (solid) {
          ctx.fillStyle = 'rgba(86, 226, 255, ' + (b * 0.82).toFixed(3) + ')';
          ctx.fillRect(sx + 0.6, sy + 0.6, tile - 1.2, tile - 1.2);
          if (b > 0.1) {
            ctx.fillStyle = 'rgba(220, 255, 255, ' + (b * 0.32).toFixed(3) + ')';
            ctx.fillRect(sx + 0.6, sy + 0.6, tile - 1.2, 1);
            ctx.fillRect(sx + 0.6, sy + 0.6, 1, tile - 1.2);
          }
          if (b > 0.28) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.fillStyle = 'rgba(20, 170, 255, ' + (b * 0.10).toFixed(3) + ')';
            ctx.fillRect(sx - 1.5, sy - 1.5, tile + 3, tile + 3);
            ctx.restore();
          }
        } else {
          ctx.fillStyle = 'rgba(150, 225, 255, ' + (b * 0.16).toFixed(3) + ')';
          ctx.fillRect(sx + tile * 0.44, sy + tile * 0.44, tile * 0.12, tile * 0.12);
        }
      }
    }
  }

  function drawExit(tile) {
    var x = worldX(S.exit.x);
    var y = worldY(S.exit.y);
    var t = S.time;

    if (!S.exitOpen) {
      ctx.save();
      ctx.strokeStyle = 'rgba(120, 255, 190, 0.10)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y, tile * 0.28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }

    var pulse = 0.75 + Math.sin(t * 4.5) * 0.25;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // beacon visible through the dark
    var g = ctx.createRadialGradient(x, y, 0, x, y, tile * 2.2);
    g.addColorStop(0, 'rgba(140, 255, 195, ' + (0.30 * pulse) + ')');
    g.addColorStop(1, 'rgba(140, 255, 195, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, tile * 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(160, 255, 205, ' + (0.75 * pulse) + ')';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, tile * (0.34 + Math.sin(t * 3) * 0.05), 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(160, 255, 205, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, tile * (0.5 + ((t * 0.7) % 1) * 0.5), 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(220, 255, 235, ' + (0.85 * pulse) + ')';
    ctx.beginPath();
    ctx.arc(x, y, tile * 0.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawShards(tile) {
    for (var i = 0; i < S.shards.length; i++) {
      var sh = S.shards[i];
      if (sh.taken) continue;
      var echo = revealBrightness(sh.revealAt);
      var alpha = Math.max(0.16, echo);
      if (alpha <= 0.02) continue;
      var x = worldX(sh.x);
      var y = worldY(sh.y);
      var pulse = 1 + Math.sin(S.time * 3.2 + sh.phase) * 0.14;
      var r = tile * 0.30 * pulse;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      var g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.6);
      g.addColorStop(0, 'rgba(180, 250, 255, ' + (alpha * 0.55) + ')');
      g.addColorStop(1, 'rgba(180, 250, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r * 2.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(x, y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = 'rgba(225, 255, 255, ' + alpha + ')';
      ctx.fillRect(-r * 0.5, -r * 0.5, r, r);
      ctx.strokeStyle = 'rgba(120, 240, 255, ' + (alpha * 0.9) + ')';
      ctx.lineWidth = 1;
      ctx.strokeRect(-r * 0.5, -r * 0.5, r, r);

      ctx.restore();
    }
  }

  function drawEchoes(tile) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < S.echoes.length; i++) {
      var e = S.echoes[i];
      if (e.menu) continue;
      var prog = Math.min(1, e.age / 2.4);
      var alpha = Math.pow(1 - prog, 2) * 0.5;
      if (alpha <= 0.01) continue;
      var x = worldX(e.x);
      var y = worldY(e.y);
      var r = e.r * tile;

      ctx.strokeStyle = 'rgba(110, 235, 255, ' + alpha.toFixed(3) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(110, 235, 255, ' + (alpha * 0.4).toFixed(3) + ')';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(0.1, r - 4), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawHunter(tile) {
    var h = S.hunter;
    var echo = revealBrightness(S.hunterRevealAt);
    var dPlayer = Core.distance(h.x, h.y, S.player.x, S.player.y);
    var close = Math.max(0, 1 - dPlayer / 4.2);
    var alpha = Math.max(echo * 0.95, close * 0.25);
    if (alpha <= 0.02) return;

    var x = worldX(h.x);
    var y = worldY(h.y);
    var t = S.time;
    var pulse = 1 + Math.sin(t * 6) * 0.08;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    var g = ctx.createRadialGradient(x, y, 0, x, y, tile * 1.8);
    g.addColorStop(0, 'rgba(255, 50, 80, ' + (alpha * 0.35) + ')');
    g.addColorStop(1, 'rgba(255, 50, 80, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, tile * 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(20, 4, 8, ' + Math.min(1, alpha * 1.2) + ')';
    ctx.strokeStyle = 'rgba(255, 60, 90, ' + alpha + ')';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(x, y, tile * 0.27 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // eyes look toward the player
    var ex = Math.cos(t * 1.5) * tile * 0.05;
    var ey = Math.sin(t * 1.5) * tile * 0.05;
    ctx.fillStyle = 'rgba(255, 120, 140, ' + Math.min(1, alpha * 1.4) + ')';
    ctx.beginPath();
    ctx.arc(x - tile * 0.09 + ex, y - tile * 0.05 + ey, Math.max(1, tile * 0.035), 0, Math.PI * 2);
    ctx.arc(x + tile * 0.09 + ex, y - tile * 0.05 + ey, Math.max(1, tile * 0.035), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawPlayer(tile) {
    var x = worldX(S.player.x);
    var y = worldY(S.player.y);
    var t = S.time;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    var aura = ctx.createRadialGradient(x, y, 0, x, y, tile * 3);
    aura.addColorStop(0, 'rgba(255, 190, 100, 0.12)');
    aura.addColorStop(0.5, 'rgba(255, 150, 60, 0.04)');
    aura.addColorStop(1, 'rgba(255, 140, 50, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(x, y, tile * 3, 0, Math.PI * 2);
    ctx.fill();

    var body = ctx.createRadialGradient(x - tile * 0.05, y - tile * 0.05, 0, x, y, tile * 0.32);
    body.addColorStop(0, 'rgba(255, 250, 230, 0.98)');
    body.addColorStop(0.45, 'rgba(255, 196, 105, 0.95)');
    body.addColorStop(1, 'rgba(255, 130, 40, 0.25)');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(x, y, tile * 0.26, 0, Math.PI * 2);
    ctx.fill();

    // direction tail
    ctx.strokeStyle = 'rgba(255, 180, 90, 0.5)';
    ctx.lineWidth = Math.max(1.5, tile * 0.09);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - S.player.dirX * tile * 0.38, y - S.player.dirY * tile * 0.38);
    ctx.stroke();

    // ping cooldown arc
    if (S.pingCd > 0) {
      var ready = 1 - S.pingCd / 1.05;
      ctx.strokeStyle = 'rgba(255, 200, 120, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, tile * 0.42, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(120, 240, 255, 0.8)';
      ctx.beginPath();
      ctx.arc(x, y, tile * 0.42, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ready);
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(120, 240, 255, ' + (0.25 + Math.sin(t * 4) * 0.15) + ')';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y, tile * 0.42, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawParticles() {
    if (!S.particles.length) return;
    var tile = S.layout.tile || 20;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < S.particles.length; i++) {
      var p = S.particles[i];
      var a = Math.max(0, p.life / p.max);
      ctx.fillStyle = 'rgba(' + p.color + ', ' + (a * 0.75) + ')';
      ctx.beginPath();
      ctx.arc(worldX(p.x), worldY(p.y), Math.max(0.6, p.size * tile), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawDangerVignette(w, h) {
    if (S.mode === 'menu') return;
    var d = Core.distance(S.player.x, S.player.y, S.hunter.x, S.hunter.y);
    var intensity = Math.max(0, 1 - d / 5.5);
    if (intensity <= 0.02) return;
    var pulse = 0.75 + Math.sin(S.time * 6) * 0.25;
    var g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.75);
    g.addColorStop(0, 'rgba(255, 20, 50, 0)');
    g.addColorStop(1, 'rgba(255, 20, 50, ' + (intensity * 0.22 * pulse).toFixed(3) + ')');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  /* ------------------------------------------------------------------ *
   * HUD / overlays
   * ------------------------------------------------------------------ */
  function pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function updateHud(force) {
    if (!S.shards.length) return;
    var taken = 0;
    for (var i = 0; i < S.shards.length; i++) if (S.shards[i].taken) taken++;
    var key = S.levelNum + ':' + taken;
    if (!force && key === S.lastHud) return;
    S.lastHud = key;
    ui.depth.textContent = pad(S.levelNum);
    ui.best.textContent = pad(S.best);
    for (var p = 0; p < ui.pips.length; p++) {
      ui.pips[p].classList.toggle('is-filled', p < taken);
    }
  }

  var toastTimer = null;
  function showToast(text) {
    ui.toast.textContent = text;
    ui.toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      ui.toast.classList.remove('is-visible');
    }, 3000);
  }

  function show(el) { el.classList.add('is-visible'); }
  function hide(el) { el.classList.remove('is-visible'); }
  function hideOverlays() {
    hide(ui.menu); hide(ui.pause); hide(ui.dead); hide(ui.clear);
  }

  function togglePause() {
    if (S.mode === 'playing') {
      S.mode = 'paused';
      show(ui.pause);
      Sound.ui();
    } else if (S.mode === 'paused') {
      S.mode = 'playing';
      hide(ui.pause);
      Sound.ui();
    }
  }

  /* ------------------------------------------------------------------ *
   * Input
   * ------------------------------------------------------------------ */
  var KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right'
  };

  document.addEventListener('keydown', function (e) {
    if (KEYMAP[e.code]) {
      S.input[KEYMAP[e.code]] = true;
      e.preventDefault();
    }

    if (e.code === 'Space') e.preventDefault();
    if (e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      e.preventDefault();
    }

    if (e.code === 'KeyM') {
      Sound.init();
      Sound.setMuted(!Sound.muted);
      return;
    }

    if (S.mode === 'menu') {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        startGame();
      }
      return;
    }

    if (S.mode === 'playing') {
      if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) doPing(false);
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        togglePause();
      }
      return;
    }

    if (S.mode === 'paused') {
      if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
      else if (e.code === 'KeyR') { S.mode = 'playing'; hide(ui.pause); startGame(); }
      return;
    }

    if (S.mode === 'dead') {
      if (e.code === 'KeyR' || e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        startGame();
      }
    }
  });

  document.addEventListener('keyup', function (e) {
    if (KEYMAP[e.code]) {
      S.input[KEYMAP[e.code]] = false;
      e.preventDefault();
    }
  });

  window.addEventListener('blur', function () {
    S.input.up = S.input.down = S.input.left = S.input.right = false;
    if (S.mode === 'playing') togglePause();
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden && S.mode === 'playing') togglePause();
  });

  canvas.addEventListener('pointerdown', function (e) {
    if (S.mode === 'menu') {
      startGame();
      return;
    }
    if (S.mode !== 'playing') return;

    if (e.pointerType === 'mouse') {
      doPing(false);
      return;
    }

    var t = S.touch;
    if (t.active) return;
    t.active = true;
    t.id = e.pointerId;
    t.ox = e.clientX;
    t.oy = e.clientY;
    t.x = 0;
    t.y = 0;
    t.moved = 0;
    t.t0 = performance.now();
    canvas.setPointerCapture(e.pointerId);
    showStick(e.clientX, e.clientY);
  });

  canvas.addEventListener('pointermove', function (e) {
    var t = S.touch;
    if (!t.active || e.pointerId !== t.id) return;
    var dx = e.clientX - t.ox;
    var dy = e.clientY - t.oy;
    t.moved += Math.abs(dx) + Math.abs(dy);
    var max = 52;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len > max) {
      t.ox += dx * (1 - max / len);
      t.oy += dy * (1 - max / len);
      dx = e.clientX - t.ox;
      dy = e.clientY - t.oy;
      len = max;
    }
    var dead = 7;
    if (len <= dead) {
      t.x = 0;
      t.y = 0;
    } else {
      t.x = (dx / max);
      t.y = (dy / max);
    }
    moveStick(e.clientX, e.clientY);
  });

  function endTouch(e) {
    var t = S.touch;
    if (!t.active || e.pointerId !== t.id) return;
    var quick = performance.now() - t.t0 < 260;
    if (t.moved < 16 && quick) doPing(false);
    t.active = false;
    t.id = null;
    t.x = 0;
    t.y = 0;
    hideStick();
  }
  canvas.addEventListener('pointerup', endTouch);
  canvas.addEventListener('pointercancel', endTouch);

  function showStick(x, y) {
    if (!ui.touchStick) return;
    ui.touchStick.style.left = x + 'px';
    ui.touchStick.style.top = y + 'px';
    ui.touchStick.classList.add('is-visible');
  }
  function moveStick(x, y) {
    if (!ui.touchStick) return;
    var t = S.touch;
    var dx = Math.max(-52, Math.min(52, x - t.ox));
    var dy = Math.max(-52, Math.min(52, y - t.oy));
    var knob = ui.touchStick.querySelector('.stick__knob');
    if (knob) knob.style.transform = 'translate(' + dx + 'px, ' + dy + 'px)';
  }
  function hideStick() {
    if (!ui.touchStick) return;
    ui.touchStick.classList.remove('is-visible');
    var knob = ui.touchStick.querySelector('.stick__knob');
    if (knob) knob.style.transform = 'translate(0, 0)';
  }

  if (ui.playBtn) ui.playBtn.addEventListener('click', function (e) { e.stopPropagation(); startGame(); });
  if (ui.retryBtn) ui.retryBtn.addEventListener('click', function (e) { e.stopPropagation(); startGame(); });
  if (ui.resumeBtn) ui.resumeBtn.addEventListener('click', function (e) { e.stopPropagation(); togglePause(); });
  if (ui.restartBtn) ui.restartBtn.addEventListener('click', function (e) { e.stopPropagation(); S.mode = 'playing'; hide(ui.pause); startGame(); });
  if (ui.mute) ui.mute.addEventListener('click', function (e) {
    e.stopPropagation();
    Sound.init();
    Sound.setMuted(!Sound.muted);
    e.currentTarget.blur();
  });

  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  /* ------------------------------------------------------------------ *
   * Boot
   * ------------------------------------------------------------------ */
  Sound.setMuted(Sound.muted);
  if (ui.best) ui.best.textContent = pad(S.best);
  hideOverlays();
  show(ui.menu);
  resize();

  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  window.addEventListener('resize', function () {
    lastW = -1;
  });

  if (DEMO) {
    setTimeout(function () {
      startGame();
      // keep the menu out of the screenshot
      hideOverlays();
    }, 120);
  }

  // Small debug surface: handy for automated smoke tests, harmless in prod.
  window.__ECHO__ = S;
  window.__ECHO_START__ = startGame;
})();
