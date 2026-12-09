/* 068 · CARD PAIRS / 记忆翻牌 — flip two cards at a time and clear all eight pairs. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var MONO = '"Cascadia Code", Consolas, monospace';
  var GLYPHS = ['◆', '●', '▲', '★', '✦', '⬢', '✚', '☾'];
  var CELL = 116, GAP = 14;
  var X0 = (760 - (4 * CELL + 3 * GAP)) / 2;
  var Y0 = 178;

  function cardAt(x, y) {
    if (x < X0 || y < Y0) return -1;
    var c = Math.floor((x - X0) / (CELL + GAP));
    var r = Math.floor((y - Y0) / (CELL + GAP));
    if (c < 0 || c > 3 || r < 0 || r > 3) return -1;
    return r * 4 + c;
  }

  function sync() {
    var s = 'MOVES ' + P.moves + ' · ' + Math.ceil(P.time) + 's';
    if (s !== P.info) { P.info = s; A.setInfo(s); }
  }

  function finish(win) {
    if (P.ended) return;
    P.ended = true;
    var msg = win ? '八对全清，用了 ' + P.moves + ' 步。' : '时间到，只清掉 ' + P.pairs + ' 对。';
    if (win) A.win({ score: P.moves, message: msg });
    else A.over({ score: P.moves, message: msg });
  }

  function flipUp(i) {
    var c = P.cards[i];
    c.up = true;
    P.sel.push(i);
    A.sfx(P.sel.length === 1 ? 'click' : 'tick');
    if (P.sel.length < 2) return;
    P.moves++;
    A.setScore(P.moves);
    var a = P.cards[P.sel[0]];
    var b = P.cards[P.sel[1]];
    if (a.g === b.g) {
      a.done = b.done = true;
      a.glow = b.glow = 1;
      P.pairs++;
      P.sel = [];
      A.sfx('coin');
      A.buzz(10);
      A.burst(X0 + 260, Y0 + 260, 26, '155,140,255', { speed: 3.4, life: 0.6 });
      if (P.pairs === 8) { A.setScore(P.moves); finish(true); }
    } else {
      P.lock = 0.72;
    }
    sync();
  }

  A.create({
    scoreMode: 'low',
    scoreLabel: 'MOVES',
    init: function () {
      var g = GLYPHS.concat(GLYPHS);
      A.shuffle(g);
      P.cards = [];
      for (var i = 0; i < 16; i++) {
        P.cards.push({ g: g[i], up: false, done: false, f: 0, glow: 0 });
      }
      P.moves = 0; P.pairs = 0; P.time = 60; P.sel = []; P.lock = 0;
      P.ended = false; P.info = '';
      A.setScore(0);
      sync();
    },
    update: function (dt) {
      if (P.ended) return;
      P.time -= dt;
      if (P.lock > 0) {
        P.lock -= dt;
        if (P.lock <= 0) {
          for (var k = 0; k < P.sel.length; k++) {
            var c = P.cards[P.sel[k]];
            if (!c.done) c.up = false;
          }
          P.sel = [];
        }
      }
      for (var i = 0; i < 16; i++) {
        var cd = P.cards[i];
        var tgt = cd.up || cd.done ? 1 : 0;
        cd.f += (tgt - cd.f) * Math.min(1, dt * 15);
        if (cd.glow > 0) cd.glow = Math.max(0, cd.glow - dt * 1.4);
      }
      if (P.time <= 0) { P.time = 0; sync(); finish(false); return; }
      sync();
    },
    draw: function (ctx, clock) {
      var ac = A.meta.accent;
      var bg = ctx.createRadialGradient(380, 330, 40, 380, 330, 560);
      bg.addColorStop(0, 'rgba(30, 20, 58, 0.92)');
      bg.addColorStop(0.72, '#07060f');
      bg.addColorStop(1, '#04040a');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, 760, 760);

      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(240, 236, 255, 0.94)';
      ctx.font = '600 26px ' + MONO;
      ctx.fillText('CARD PAIRS', 380, 54);
      ctx.fillStyle = 'rgba(155, 140, 255, 0.5)';
      ctx.font = '9px ' + MONO;
      ctx.fillText('翻开两张相同的牌 · 八对全清', 380, 86);

      // time bar
      var tw = 430, tx = (760 - tw) / 2;
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.beginPath(); ctx.roundRect(tx, 112, tw, 6, 3); ctx.fill();
      ctx.fillStyle = P.time < 12 ? 'rgba(255, 100, 120, 0.9)' : 'rgba(155, 140, 255, 0.8)';
      ctx.beginPath(); ctx.roundRect(tx, 112, tw * (P.time / 60), 6, 3); ctx.fill();

      var menu = A.state === 'menu';
      for (var i = 0; i < 16; i++) {
        var c = P.cards[i];
        var cx = X0 + (i % 4) * (CELL + GAP) + CELL / 2;
        var cy = Y0 + Math.floor(i / 4) * (CELL + GAP) + CELL / 2;
        var face = c.up || c.done || (menu && (i * 5 + Math.floor(clock * 0.6)) % 9 === 0);
        var sx = Math.abs(Math.cos(Math.PI * c.f));
        if (sx < 0.06) sx = 0.06;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(sx, 1);
        var w = CELL, h = CELL;
        if (c.glow > 0) {
          ctx.shadowColor = ac; ctx.shadowBlur = 26 * c.glow;
        }
        ctx.beginPath();
        ctx.roundRect(-w / 2, -h / 2, w, h, 14);
        if (face) {
          ctx.fillStyle = c.done ? 'rgba(52, 40, 100, 0.95)' : 'rgba(28, 22, 54, 0.96)';
          ctx.fill();
          ctx.strokeStyle = c.done ? 'rgba(190, 176, 255, 0.95)' : 'rgba(155, 140, 255, 0.4)';
        } else {
          ctx.fillStyle = 'rgba(16, 13, 34, 0.96)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(155, 140, 255, 0.26)';
        }
        ctx.lineWidth = c.done ? 2.5 : 1.5;
        ctx.stroke();

        if (face) {
          ctx.fillStyle = c.done ? '#f2eeff' : 'rgba(226, 218, 255, 0.9)';
          ctx.font = '600 50px ' + MONO;
          ctx.fillText(c.g, 0, 2);
        } else {
          ctx.strokeStyle = 'rgba(155, 140, 255, 0.16)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(-w / 2 + 16, -h / 2 + 16); ctx.lineTo(w / 2 - 16, h / 2 - 16);
          ctx.moveTo(w / 2 - 16, -h / 2 + 16); ctx.lineTo(-w / 2 + 16, h / 2 - 16);
          ctx.stroke();
          ctx.fillStyle = 'rgba(155, 140, 255, 0.3)';
          ctx.font = '600 22px ' + MONO;
          ctx.fillText('✦', 0, 1);
        }
        ctx.restore();
      }

      ctx.fillStyle = 'rgba(220, 214, 255, 0.7)';
      ctx.font = '600 13px ' + MONO;
      ctx.fillText('PAIRS ' + P.pairs + ' / 8', 380, 700);
      ctx.fillStyle = 'rgba(155, 140, 255, 0.38)';
      ctx.font = '9px ' + MONO;
      ctx.fillText('FEWER MOVES IS BETTER', 380, 726);
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.ended || P.lock > 0 || P.sel.length >= 2) return;
      var i = cardAt(x, y);
      if (i < 0) return;
      var c = P.cards[i];
      if (c.up || c.done) return;
      flipUp(i);
    }
  });
})();
