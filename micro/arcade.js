/*
 * TINY GAMES — microgame framework
 * A small, dependency-free shell for one-screen games:
 * canvas letterboxing, input, audio, HUD, overlays, particles, best scores.
 *
 * A game file only needs:
 *   Arcade.create({ init, update, draw, onKey, onPointerDown, ... });
 */
(function (global) {
  'use strict';

  var A = {};
  var TAU = Math.PI * 2;
  A.TAU = TAU;

  /* ---------------------------------------------------------------- utils */
  A.clamp = function (v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; };
  A.lerp = function (a, b, t) { return a + (b - a) * t; };
  A.rand = function (a, b) {
    if (a === undefined) return Math.random();
    if (b === undefined) return Math.random() * a;
    return a + Math.random() * (b - a);
  };
  A.randInt = function (a, b) {
    if (b === undefined) { b = a; a = 0; }
    return Math.floor(a + Math.random() * (b - a + 1));
  };
  A.pick = function (arr) { return arr[(Math.random() * arr.length) | 0]; };
  A.chance = function (p) { return Math.random() < p; };
  A.dist = function (x1, y1, x2, y2) { return Math.hypot(x2 - x1, y2 - y1); };
  A.dist2 = function (x1, y1, x2, y2) { var dx = x2 - x1, dy = y2 - y1; return dx * dx + dy * dy; };
  A.angle = function (x1, y1, x2, y2) { return Math.atan2(y2 - y1, x2 - x1); };
  A.wrap = function (v, max) { return ((v % max) + max) % max; };
  A.fmt = function (v) {
    if (v === null || v === undefined) return '--';
    if (typeof v === 'number') return Number.isInteger(v) ? String(v) : v.toFixed(1);
    return String(v);
  };
  A.rng = function (seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  A.shuffle = function (arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = (Math.random() * (i + 1)) | 0;
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  };
  A.storage = {
    get: function (k, d) {
      try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); }
      catch (e) { return d; }
    },
    set: function (k, v) {
      try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
    }
  };

  /* ---------------------------------------------------------------- state */
  A.meta = null;
  A.cfg = null;
  A.W = 960;
  A.H = 600;
  A.state = 'menu';
  A.clock = 0;
  A.time = 0;
  A.frames = 0;
  A.scoreVal = 0;
  A.bestVal = null;
  A.scoreMode = 'high';
  A.scoreLabel = 'SCORE';
  A.infoText = '';
  A.particles = [];
  A.keys = Object.create(null);
  A.pressed = Object.create(null);
  A.pointer = { x: 0, y: 0, down: false, justDown: false, justUp: false, dx: 0, dy: 0 };
  A.view = { scale: 1, x: 0, y: 0 };
  A.shakeAmt = 0;
  A.canvas = null;
  A.ctx = null;
  A.dpr = 1;
  A.cw = 0;
  A.ch = 0;
  A.dom = {};
  A._lastTs = 0;

  var CATS = {
    reflex: '反应',
    arcade: '街机',
    puzzle: '解谜',
    physics: '物理',
    word: '文字',
    strategy: '策略',
    weird: '怪东西'
  };

  function hexRgb(hex) {
    hex = (hex || '#59e6ff').replace('#', '');
    if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    var n = parseInt(hex, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  /* ---------------------------------------------------------------- audio */
  A.audio = {
    ctx: null,
    master: null,
    muted: false,
    _resumeAt: 0,

    init: function () {
      var AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return;
      if (!this.ctx) {
        try {
          this.ctx = new AC();
          this.master = this.ctx.createGain();
          this.master.gain.value = this.muted ? 0 : 0.75;
          this.master.connect(this.ctx.destination);
        } catch (e) { this.ctx = null; return; }
      }
      if (this.ctx.state === 'suspended') {
        var now = performance.now();
        if (now - this._resumeAt > 1000) {
          this._resumeAt = now;
          var p = this.ctx.resume();
          if (p && p.catch) p.catch(function () {});
        }
      }
    },

    setMuted: function (m) {
      this.muted = !!m;
      if (this.master) this.master.gain.value = m ? 0 : 0.75;
      A.storage.set('tinygames.muted', m);
      if (A.dom.mute) {
        A.dom.mute.textContent = m ? 'AUDIO OFF' : 'AUDIO ON';
        A.dom.mute.classList.toggle('is-off', m);
      }
    },

    tone: function (freq, dur, opts) {
      if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
      opts = opts || {};
      var now = this.ctx.currentTime + (opts.delay || 0);
      var osc = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      osc.type = opts.type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (opts.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.to), now + dur);
      var peak = opts.gain == null ? 0.06 : opts.gain;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(peak, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    },

    noise: function (dur, gain, freq) {
      if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
      var len = Math.floor(this.ctx.sampleRate * Math.min(0.5, dur));
      var buf = this.ctx.createBuffer(1, Math.max(1, len), this.ctx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      var src = this.ctx.createBufferSource();
      src.buffer = buf;
      var filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = freq || 900;
      filter.Q.value = 1.1;
      var g = this.ctx.createGain();
      var now = this.ctx.currentTime;
      g.gain.setValueAtTime(gain == null ? 0.05 : gain, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filter); filter.connect(g); g.connect(this.master);
      src.start(now); src.stop(now + dur);
    },

    play: function (name) {
      var t = this.tone.bind(this);
      var n = this.noise.bind(this);
      switch (name) {
        case 'click': t(760, 0.05, { type: 'triangle', gain: 0.03 }); break;
        case 'tick': t(1200, 0.03, { type: 'square', gain: 0.02 }); break;
        case 'coin':
          t(880, 0.09, { type: 'triangle', gain: 0.05 });
          t(1320, 0.16, { type: 'triangle', gain: 0.04, delay: 0.07 });
          break;
        case 'pop': t(420, 0.09, { to: 1100, gain: 0.045, type: 'sine' }); break;
        case 'hit':
          n(0.06, 0.035, 1800);
          t(220, 0.12, { to: 90, gain: 0.05, type: 'triangle' });
          break;
        case 'jump': t(300, 0.12, { to: 720, gain: 0.04, type: 'sine' }); break;
        case 'laser': t(1400, 0.12, { to: 300, gain: 0.035, type: 'square' }); break;
        case 'power':
          t(440, 0.12, { to: 880, gain: 0.045, type: 'triangle' });
          t(660, 0.2, { gain: 0.03, type: 'sine', delay: 0.06 });
          break;
        case 'win':
          [523, 659, 784, 1046].forEach(function (f, i) {
            t(f, 0.28, { gain: 0.04, type: 'triangle', delay: i * 0.08 });
          });
          break;
        case 'fail':
          t(220, 0.5, { to: 55, gain: 0.08, type: 'sawtooth' });
          n(0.3, 0.05, 300);
          break;
        case 'thud': t(90, 0.2, { to: 40, gain: 0.09, type: 'sine' }); break;
        case 'step': n(0.03, 0.008, 600); break;
      }
    }
  };

  A.sfx = function (name) { A.audio.play(name); };

  /* ------------------------------------------------------------ particles */
  A.burst = function (x, y, count, color, opts) {
    opts = opts || {};
    for (var i = 0; i < count; i++) {
      var a = opts.angle != null ? opts.angle + (Math.random() - 0.5) * (opts.spread || TAU) : Math.random() * TAU;
      var sp = (opts.speed || 2.4) * (0.3 + Math.random() * 0.9);
      A.particles.push({
        x: x, y: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: (opts.life || 0.7) * (0.6 + Math.random() * 0.8),
        max: opts.life || 0.7,
        size: (opts.size || 3) * (0.5 + Math.random()),
        color: color || '255,255,255',
        gravity: opts.gravity || 0,
        drag: opts.drag == null ? 0.94 : opts.drag
      });
    }
  };

  function updateParticles(dt) {
    for (var i = A.particles.length - 1; i >= 0; i--) {
      var p = A.particles[i];
      p.life -= dt;
      if (p.life <= 0) { A.particles.splice(i, 1); continue; }
      p.vy += (p.gravity || 0) * dt;
      p.x += p.vx * dt * 60;
      p.y += p.vy * dt * 60;
      var d = Math.pow(p.drag == null ? 0.94 : p.drag, dt * 60);
      p.vx *= d;
      p.vy *= d;
    }
  }

  function drawParticles(ctx) {
    if (!A.particles.length) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < A.particles.length; i++) {
      var p = A.particles[i];
      var a = Math.max(0, Math.min(1, p.life / p.max));
      ctx.fillStyle = 'rgba(' + p.color + ',' + (a * 0.85) + ')';
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(0.5, p.size * a), 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  A.shake = function (n) { A.shakeAmt = Math.max(A.shakeAmt, n || 6); };
  A.buzz = function (ms) {
    try { if (navigator.vibrate) navigator.vibrate(ms || 15); } catch (e) {}
  };

  /* ---------------------------------------------------------------- shell */
  function buildShell() {
    var m = A.meta;
    var rgb = hexRgb(m.accent);
    var root = document.getElementById('tg-root') || document.body;
    document.documentElement.style.setProperty('--accent', m.accent);
    document.documentElement.style.setProperty('--accent-rgb', rgb.join(','));
    document.body.classList.add('tg-body');

    var cat = (global.TINY_CATEGORIES || CATS)[m.category] || '';
    var pad = m.no < 10 ? '00' + m.no : m.no < 100 ? '0' + m.no : String(m.no);
    var landscape = m.aspect !== 'portrait' && m.aspect !== 'square';

    root.innerHTML =
      '<div class="tg-shell">' +
        '<header class="tg-hud">' +
          '<a class="tg-back" href="index.html" aria-label="返回游戏库">← <span>游戏库</span></a>' +
          '<div class="tg-id">' +
            '<span class="tg-no">No.' + pad + '</span>' +
            '<span class="tg-title">' + m.title + '</span>' +
            '<span class="tg-cn">' + m.cn + '</span>' +
          '</div>' +
          '<div class="tg-stat"><span>SCORE</span><b id="tg-score">0</b></div>' +
          '<div class="tg-stat"><span>BEST</span><b id="tg-best">--</b></div>' +
          '<button class="tg-mute" id="tg-mute" type="button">AUDIO ON</button>' +
          '<button class="tg-mute tg-fs" id="tg-fs" type="button" aria-label="全屏">⛶</button>' +
        '</header>' +
        '<main class="tg-stage"><canvas id="tg-canvas"></canvas></main>' +
      '</div>' +

      '<div class="tg-overlay is-on" id="tg-menu">' +
        '<div class="tg-card">' +
          '<div class="tg-card-top">' +
            '<span class="tg-chip">' + cat + '</span>' +
            '<span class="tg-glyph" aria-hidden="true">' + (m.glyph || '◆') + '</span>' +
          '</div>' +
          '<p class="tg-eyebrow">TINY GAMES · No.' + pad + '</p>' +
          '<h1 class="tg-h1">' + m.title + '<span>' + m.cn + '</span></h1>' +
          '<p class="tg-tagline">' + m.tagline + '</p>' +
          '<ul class="tg-how">' + (m.how || []).map(function (h) { return '<li>' + h + '</li>'; }).join('') + '</ul>' +
          (landscape ? '<p class="tg-mobile-note">手机建议横屏；开始后将自动尝试全屏。</p>' : '') +
          '<button class="tg-btn" id="tg-start" type="button">开 始 <span>→</span></button>' +
          '<p class="tg-hint">点击画面或按 <kbd>空格</kbd> 开始</p>' +
        '</div>' +
      '</div>' +

      '<div class="tg-overlay" id="tg-over">' +
        '<div class="tg-card tg-card--result">' +
          '<p class="tg-eyebrow" id="tg-over-eyebrow">GAME OVER</p>' +
          '<h2 class="tg-h2" id="tg-over-title">差一点。</h2>' +
          '<div class="tg-result"><span id="tg-over-score">0</span><small id="tg-over-label">SCORE</small></div>' +
          '<p class="tg-over-text" id="tg-over-text"></p>' +
          '<p class="tg-best-line">BEST <b id="tg-over-best">--</b></p>' +
          '<button class="tg-btn" id="tg-again" type="button">再来一局 <span>↻</span></button>' +
          '<a class="tg-back-link" href="index.html">← 换个游戏</a>' +
          '<p class="tg-hint">按 <kbd>空格</kbd> / <kbd>R</kbd> 重开</p>' +
        '</div>' +
      '</div>';

    A.dom = {
      root: root,
      canvas: document.getElementById('tg-canvas'),
      score: document.getElementById('tg-score'),
      best: document.getElementById('tg-best'),
      mute: document.getElementById('tg-mute'),
      menu: document.getElementById('tg-menu'),
      over: document.getElementById('tg-over'),
      overEyebrow: document.getElementById('tg-over-eyebrow'),
      overTitle: document.getElementById('tg-over-title'),
      overScore: document.getElementById('tg-over-score'),
      overLabel: document.getElementById('tg-over-label'),
      overText: document.getElementById('tg-over-text'),
      overBest: document.getElementById('tg-over-best'),
      start: document.getElementById('tg-start'),
      again: document.getElementById('tg-again')
    };
    A.canvas = A.dom.canvas;
    A.ctx = A.canvas.getContext('2d');
    A.dom.overLabel.textContent = A.scoreLabel;
    A.dom.best.textContent = A.bestVal == null ? '--' : A.fmt(A.bestVal);

    A.dom.start.addEventListener('click', function (e) { e.stopPropagation(); begin(); });
    A.dom.again.addEventListener('click', function (e) { e.stopPropagation(); begin(); });
    A.dom.mute.addEventListener('click', function (e) {
      e.stopPropagation();
      A.audio.init();
      A.audio.setMuted(!A.audio.muted);
    });
    var fs = document.getElementById('tg-fs');
    if (fs) fs.addEventListener('click', function (e) {
      e.stopPropagation();
      var d = document.documentElement;
      if (!document.fullscreenElement) {
        var p = d.requestFullscreen ? d.requestFullscreen() : null;
        if (p && p.then) p.then(function () {
          try {
            if (screen.orientation && screen.orientation.lock) {
              var q = screen.orientation.lock('landscape');
              if (q && q.catch) q.catch(function () {});
            }
          } catch (err) {}
        }).catch(function () {});
      } else if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    });
    A.dom.menu.addEventListener('pointerdown', function (e) {
      if (e.target.closest('a,button')) return;
      begin();
    });
    A.dom.over.addEventListener('pointerdown', function (e) {
      if (e.target.closest('a,button')) return;
      begin();
    });
  }

  /* ---------------------------------------------------------------- input */
  function mapPointer(e) {
    var r = A.canvas.getBoundingClientRect();
    var v = A.view;
    return {
      x: (e.clientX - r.left - v.x) / v.scale,
      y: (e.clientY - r.top - v.y) / v.scale
    };
  }

  function bindInput() {
    document.addEventListener('keydown', function (e) {
      var code = e.code;
      if (code === 'Space' || code.indexOf('Arrow') === 0) e.preventDefault();
      A.keys[code] = true;
      if (!e.repeat) A.pressed[code] = true;

      if (A.state === 'menu' || A.state === 'over') {
        if (code === 'Space' || code === 'Enter' || code === 'KeyR') {
          e.preventDefault();
          begin();
        }
        return;
      }
      if (A.state === 'playing') {
        if (code === 'Escape') { A.menu(); return; }
        if (!e.repeat && A.cfg.onKey) A.cfg.onKey(code, true);
      }
    });
    document.addEventListener('keyup', function (e) {
      A.keys[e.code] = false;
      if (A.cfg && A.cfg.onKey) A.cfg.onKey(e.code, false);
    });

    A.canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    A.canvas.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      A.audio.init();
      if (A.canvas.setPointerCapture) {
        try { A.canvas.setPointerCapture(e.pointerId); } catch (err) {}
      }
      var p = mapPointer(e);
      var inside = p.x >= 0 && p.y >= 0 && p.x <= A.W && p.y <= A.H;
      if (!inside) return;
      A.pointer.x = p.x; A.pointer.y = p.y;
      A.pointer.down = true;
      A.pointer.justDown = true;
      A.pointer.dx = 0; A.pointer.dy = 0;
      if (A.state === 'playing' && A.cfg.onPointerDown) A.cfg.onPointerDown(p.x, p.y, e);
    });
    A.canvas.addEventListener('pointermove', function (e) {
      var p = mapPointer(e);
      A.pointer.dx = p.x - A.pointer.x;
      A.pointer.dy = p.y - A.pointer.y;
      A.pointer.x = p.x; A.pointer.y = p.y;
      if (A.state === 'playing' && A.cfg.onPointerMove) A.cfg.onPointerMove(p.x, p.y, e);
    });
    function up(e) {
      if (!A.pointer.down) return;
      A.pointer.down = false;
      A.pointer.justUp = true;
      var p = mapPointer(e);
      A.pointer.x = p.x; A.pointer.y = p.y;
      if (A.state === 'playing' && A.cfg.onPointerUp) A.cfg.onPointerUp(p.x, p.y, e);
    }
    A.canvas.addEventListener('pointerup', up);
    A.canvas.addEventListener('pointercancel', up);
  }

  /* --------------------------------------------------------------- lifecycle */
  function maybeImmersive() {
    if (A.meta.aspect === 'portrait' || A.meta.aspect === 'square') return;
    try {
      if (!global.matchMedia || !global.matchMedia('(pointer: coarse)').matches) return;
      if (global.innerHeight <= global.innerWidth) return;
      var d = document.documentElement;
      if (document.fullscreenElement || !d.requestFullscreen) return;
      var p = d.requestFullscreen();
      if (p && p.then) {
        p.then(function () {
          try {
            if (screen.orientation && screen.orientation.lock) {
              var q = screen.orientation.lock('landscape');
              if (q && q.catch) q.catch(function () {});
            }
          } catch (e) {}
        }).catch(function () {});
      }
    } catch (e) {}
  }

  function begin() {
    if (!A.cfg) return;
    A.audio.init();
    maybeImmersive();
    A.state = 'playing';
    A.time = 0;
    A.frames = 0;
    A.scoreVal = 0;
    A.particles.length = 0;
    A.shakeAmt = 0;
    A.pointer.down = false;
    A.setScore(0);
    A.setInfo('');
    A.dom.menu.classList.remove('is-on');
    A.dom.over.classList.remove('is-on');
    if (A.dom.start) A.dom.start.blur();
    if (A.dom.again) A.dom.again.blur();
    if (A.cfg.init) A.cfg.init();
    A.audio.play('click');
  }

  A.begin = begin;

  A.menu = function () {
    A.state = 'menu';
    A.dom.over.classList.remove('is-on');
    A.dom.menu.classList.add('is-on');
    A.setScore(0);
    A.setInfo('');
    if (A.cfg && A.cfg.init) A.cfg.init();
  };

  A.setScore = function (v) {
    A.scoreVal = v;
    if (A.dom.score) A.dom.score.textContent = A.fmt(v);
  };

  A.setInfo = function (v) {
    A.infoText = v == null ? '' : String(v);
    if (A.dom.info) A.dom.info.textContent = A.infoText;
  };

  A.over = function (opts) {
    if (A.state !== 'playing') return;
    opts = opts || {};
    A.state = 'over';
    var score = opts.score != null ? opts.score : A.scoreVal;
    A.setScore(score);

    var best = A.bestVal;
    var isNew = best == null || (A.scoreMode === 'low' ? score < best : score > best);
    if (isNew) {
      best = score;
      A.bestVal = best;
      A.storage.set('tinygames.' + A.meta.id + '.best', best);
    }
    if (A.dom.best) A.dom.best.textContent = A.fmt(A.bestVal);
    if (A.dom.overBest) A.dom.overBest.textContent = A.fmt(A.bestVal);
    if (A.dom.overEyebrow) A.dom.overEyebrow.textContent = opts.win ? 'CLEARED' : 'GAME OVER';
    if (A.dom.overTitle) A.dom.overTitle.textContent = opts.title || (opts.win ? '漂亮。' : '差一点。');
    if (A.dom.overScore) A.dom.overScore.textContent = A.fmt(score);
    if (A.dom.overLabel) A.dom.overLabel.textContent = opts.label || A.scoreLabel;
    if (A.dom.overText) A.dom.overText.textContent = opts.message || '';
    A.dom.over.classList.add('is-on');
    A.audio.play(opts.win ? 'win' : 'fail');
  };

  A.win = function (opts) {
    opts = opts || {};
    opts.win = true;
    A.over(opts);
  };

  /* ---------------------------------------------------------------- render */
  function syncCanvas() {
    var c = A.canvas;
    var w = c.clientWidth || 1;
    var h = c.clientHeight || 1;
    var dpr = Math.min(global.devicePixelRatio || 1, 2);
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    A.dpr = dpr;
    A.cw = w; A.ch = h;
    var scale = Math.min(w / A.W, h / A.H);
    A.view.scale = scale;
    A.view.x = (w - A.W * scale) / 2;
    A.view.y = (h - A.H * scale) / 2;
  }

  function render() {
    var ctx = A.ctx;
    if (!ctx) return;
    syncCanvas();
    var v = A.view;
    ctx.setTransform(A.dpr, 0, 0, A.dpr, 0, 0);
    ctx.fillStyle = '#03050a';
    ctx.fillRect(0, 0, A.cw, A.ch);

    ctx.save();
    ctx.translate(v.x, v.y);
    ctx.scale(v.scale, v.scale);
    ctx.beginPath();
    ctx.rect(0, 0, A.W, A.H);
    ctx.clip();

    if (A.shakeAmt > 0.1) {
      ctx.translate((Math.random() - 0.5) * A.shakeAmt, (Math.random() - 0.5) * A.shakeAmt);
    }

    // backdrop inside the field
    ctx.fillStyle = '#050910';
    ctx.fillRect(0, 0, A.W, A.H);

    if (A.cfg && A.cfg.draw) A.cfg.draw(ctx, A.clock, A.time);
    drawParticles(ctx);
    ctx.restore();

    var rgb = hexRgb(A.meta.accent);
    ctx.strokeStyle = 'rgba(' + rgb.join(',') + ',0.22)';
    ctx.lineWidth = 1;
    ctx.strokeRect(v.x + 0.5, v.y + 0.5, A.W * v.scale - 1, A.H * v.scale - 1);

    if (A.meta.aspect !== 'portrait' && A.meta.aspect !== 'square' && A.ch > A.cw * 1.05) {
      ctx.save();
      ctx.fillStyle = 'rgba(' + rgb.join(',') + ',0.38)';
      ctx.font = '11px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      var hintY = v.y - 24;
      if (hintY < 26) hintY = v.y + A.H * v.scale + 26;
      ctx.fillText('↻  横屏或点右上角 ⛶ 全屏', A.cw / 2, hintY);
      ctx.restore();
    }
  }

  function frame(ts) {
    if (!A._lastTs) A._lastTs = ts;
    var dt = Math.min(0.05, (ts - A._lastTs) / 1000);
    A._lastTs = ts;
    if (dt < 0) dt = 0;
    A.clock += dt;

    if (A.state === 'playing') {
      A.time += dt;
      A.frames++;
      if (A.cfg.update) A.cfg.update(dt, A.time);
      updateParticles(dt);
      A.shakeAmt *= Math.pow(0.0004, dt);
      if (A.shakeAmt < 0.15) A.shakeAmt = 0;
    } else if (A.state === 'over') {
      updateParticles(dt * 0.7);
    }

    render();

    for (var k in A.pressed) delete A.pressed[k];
    A.pointer.justDown = false;
    A.pointer.justUp = false;
    A.pointer.dx = 0;
    A.pointer.dy = 0;
    global.requestAnimationFrame(frame);
  }

  /* ---------------------------------------------------------------- boot */
  A.create = function (cfg) {
    A.cfg = cfg || {};
    A.meta = global.__META__ || {
      id: 'unknown', no: 0, title: 'TINY GAME', cn: '小游戏',
      tagline: '', how: [], accent: '#59e6ff', glyph: '◆', category: 'arcade'
    };
    A.scoreMode = A.cfg.scoreMode || A.meta.scoreMode || 'high';
    A.scoreLabel = A.cfg.scoreLabel || A.meta.scoreLabel || 'SCORE';

    if (A.meta.aspect === 'portrait') { A.W = 600; A.H = 900; }
    else if (A.meta.aspect === 'square') { A.W = 760; A.H = 760; }
    else { A.W = 960; A.H = 600; }

    A.bestVal = A.storage.get('tinygames.' + A.meta.id + '.best', null);
    if (typeof A.bestVal !== 'number') A.bestVal = null;

    buildShell();
    bindInput();

    A.audio.muted = A.storage.get('tinygames.muted', false) === true;
    A.audio.setMuted(A.audio.muted);

    if (A.cfg.init) A.cfg.init();
    A.dom.best.textContent = A.bestVal == null ? '--' : A.fmt(A.bestVal);

    global.__GAME__ = {
      meta: A.meta,
      start: begin,
      menu: A.menu,
      api: A,
      ready: true,
      get state() { return A.state; },
      get score() { return A.scoreVal; },
      get frames() { return A.frames; },
      get time() { return A.time; },
      get info() { return A.infoText; }
    };

    if (new URLSearchParams(global.location.search).has('auto')) {
      setTimeout(begin, 150);
    }

    global.requestAnimationFrame(frame);
  };

  A.CATS = CATS;
  global.Arcade = A;
})(typeof window !== 'undefined' ? window : this);
