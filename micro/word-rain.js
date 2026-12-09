/* 061 · WORD RAIN / 单词雨 — tap falling words in alphabetical order. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var WORDS = ('apple bread candle cloud dream eagle flame grape house island jungle kite ' +
    'lemon music night ocean piano queen river stone tiger water yellow zebra').split(' ');
  var LANES = 5;
  var TOP = 96;
  var DANGER = 548;
  var FONT = '"Cascadia Code", Consolas, monospace';

  function laneX(i) { return (A.W / LANES) * (i + 0.5); }
  function wordW(w) { return Math.max(74, w.length * 13.2 + 30); }

  function spawn(preview) {
    var active = {};
    for (var i = 0; i < P.words.length; i++) active[P.words[i].w] = true;
    var pool = [];
    for (var k = 0; k < WORDS.length; k++) if (!active[WORDS[k]]) pool.push(WORDS[k]);
    if (!pool.length) return null;

    var lane = 0, bestY = -1e9;
    for (var l = 0; l < LANES; l++) {
      var top = 1e9;
      for (var j = 0; j < P.words.length; j++) {
        if (P.words[j].lane === l && P.words[j].y < top) top = P.words[j].y;
      }
      if (top > bestY) { bestY = top; lane = l; }
    }

    var word = A.pick(pool);
    return {
      w: word,
      lane: lane,
      x: laneX(lane) + A.rand(-24, 24),
      y: preview ? preview : -26,
      sp: A.rand(36, 50),
      wpx: wordW(word)
    };
  }

  function expected() {
    var best = null;
    for (var i = 0; i < P.words.length; i++) {
      if (!best || P.words[i].w < best.w) best = P.words[i];
    }
    return best;
  }

  function refresh() {
    A.setScore(P.cleared);
    A.setInfo('LIVES ' + P.lives + ' · CLEARED ' + P.cleared);
  }

  function loseLife(reason) {
    P.lives--;
    P.flash = 1;
    P.msg = reason;
    P.msgT = 1.2;
    A.sfx('hit');
    A.shake(14);
    A.buzz(35);
    refresh();
    if (P.lives <= 0) {
      A.over({ score: P.cleared, message: '雨停了，共清除 ' + P.cleared + ' 个单词。' });
    }
  }

  A.create({
    scoreLabel: 'WORDS',
    init: function () {
      P.words = [];
      P.lives = 3;
      P.cleared = 0;
      P.spawnT = 1.2;
      P.flash = 0;
      P.msg = '';
      P.msgT = 0;
      P.phase = 'play';
      refresh();
      // menu preview: a few static-ish words already in the field
      for (var i = 0; i < 4; i++) {
        var wd = spawn(120 + i * 80);
        if (wd) P.words.push(wd);
      }
    },
    update: function (dt) {
      P.flash = Math.max(0, P.flash - dt * 3);
      P.msgT = Math.max(0, P.msgT - dt);
      P.spawnT -= dt;

      var interval = Math.max(0.62, 1.25 - P.cleared * 0.012);
      if (P.spawnT <= 0 && P.words.length < 8) {
        var wd = spawn(0);
        if (wd) {
          wd.sp = A.rand(34, 48) + Math.min(26, P.cleared * 1.3);
          P.words.push(wd);
        }
        P.spawnT = interval;
      }

      for (var i = P.words.length - 1; i >= 0; i--) {
        var w = P.words[i];
        w.y += w.sp * dt;
        if (w.y + 22 > DANGER) {
          var wasNext = w === expected();
          P.words.splice(i, 1);
          if (wasNext) {
            loseLife('漏掉了 ' + w.w);
          } else {
            A.sfx('tick');
            A.burst(w.x, DANGER, 4, '77,240,176', { speed: 2, life: 0.3, size: 2 });
          }
          if (A.state !== 'playing') return;
        }
      }
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var W = A.W, H = A.H;
      var bg = ctx.createRadialGradient(W / 2, 240, 40, W / 2, 380, 640);
      bg.addColorStop(0, 'rgba(6, 38, 28, 0.95)');
      bg.addColorStop(0.6, '#050a0b');
      bg.addColorStop(1, '#03060a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // lanes
      ctx.strokeStyle = 'rgba(77, 240, 176, 0.05)';
      ctx.lineWidth = 1;
      for (var l = 1; l < LANES; l++) {
        ctx.beginPath();
        ctx.moveTo((W / LANES) * l, TOP);
        ctx.lineTo((W / LANES) * l, DANGER);
        ctx.stroke();
      }

      // danger line
      var dg = ctx.createLinearGradient(0, DANGER - 26, 0, DANGER + 8);
      dg.addColorStop(0, 'rgba(255, 80, 90, 0)');
      dg.addColorStop(1, 'rgba(255, 80, 90, 0.22)');
      ctx.fillStyle = dg;
      ctx.fillRect(0, DANGER - 26, W, 34);
      ctx.strokeStyle = 'rgba(255, 90, 100, 0.45)';
      ctx.beginPath();
      ctx.moveTo(0, DANGER);
      ctx.lineTo(W, DANGER);
      ctx.stroke();

      // words
      for (var i = 0; i < P.words.length; i++) {
        var w = P.words[i];
        w.wpx = wordW(w.w);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.055)';
        ctx.strokeStyle = 'rgba(77, 240, 176, 0.22)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(w.x - w.wpx / 2, w.y - 22, w.wpx, 44, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(210, 235, 230, 0.86)';
        ctx.font = '600 22px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText(w.w, w.x, w.y + 1);
      }

      // header on top of the falling field
      var hb = ctx.createLinearGradient(0, 0, 0, 104);
      hb.addColorStop(0, 'rgba(5, 10, 11, 0.97)');
      hb.addColorStop(0.78, 'rgba(5, 10, 11, 0.8)');
      hb.addColorStop(1, 'rgba(5, 10, 11, 0)');
      ctx.fillStyle = hb;
      ctx.fillRect(0, 0, W, 104);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(220, 255, 245, 0.94)';
      ctx.font = '600 24px ' + FONT;
      ctx.fillText('WORD RAIN', W / 2, 38);
      ctx.fillStyle = 'rgba(77, 240, 176, 0.42)';
      ctx.font = '9px ' + FONT;
      ctx.fillText('按字母顺序点下落的单词 · 点错扣命', W / 2, 64);

      ctx.textAlign = 'left';
      ctx.font = '600 16px ' + FONT;
      for (var h = 0; h < 3; h++) {
        ctx.fillStyle = h < P.lives ? 'rgba(255, 110, 140, 0.9)' : 'rgba(255,255,255,0.12)';
        ctx.fillText('♥', W - 96 + h * 24, 42);
      }

      // next panel
      ctx.textAlign = 'center';
      var exp = expected();
      var label = exp ? 'NEXT ▶ ' + exp.w : 'NEXT ▶ —';
      var pw = Math.max(240, label.length * 14 + 44);
      ctx.fillStyle = 'rgba(77, 240, 176, 0.1)';
      ctx.strokeStyle = 'rgba(77, 240, 176, 0.4)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(W / 2 - pw / 2, 566, pw, 32, 16);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.font = '600 15px ' + FONT;
      ctx.fillText(exp ? 'NEXT ▶ ' + exp.w.toUpperCase() : 'NEXT ▶ —', W / 2, 583);

      if (P.msgT > 0) {
        ctx.fillStyle = 'rgba(255, 110, 120, ' + Math.min(1, P.msgT) + ')';
        ctx.font = '600 14px ' + FONT;
        ctx.fillText(P.msg, W / 2, 92);
      }

      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 40, 70, ' + (P.flash * 0.14) + ')';
        ctx.fillRect(0, 0, W, H);
      }
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.lives <= 0) return;
      var hit = null;
      for (var i = P.words.length - 1; i >= 0; i--) {
        var w = P.words[i];
        if (x >= w.x - w.wpx / 2 && x <= w.x + w.wpx / 2 && y >= w.y - 22 && y <= w.y + 22) {
          hit = w;
          break;
        }
      }
      if (!hit) return;
      var exp = expected();
      if (hit !== exp) {
        loseLife('顺序错了 — 先点 ' + (exp ? exp.w : ''));
        return;
      }
      P.words.splice(P.words.indexOf(hit), 1);
      P.cleared++;
      P.spawnT = Math.max(P.spawnT, 0.28);
      A.sfx('coin');
      A.buzz(8);
      A.burst(hit.x, hit.y, 12, '77,240,176', { speed: 3.5, life: 0.5 });
      refresh();
    }
  });
})();
