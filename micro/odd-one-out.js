/* 064 · ODD ONE OUT / 找不同 — spot the one glyph that differs, on a 5-second clock. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var N = 6, CELL = 84, GAP = 6, GY = 150;
  var FONT = '"Cascadia Code", "PingFang SC", "Microsoft YaHei", "Noto Sans SC", Consolas, monospace';
  var PAIRS = [
    ['C', 'G'], ['E', 'F'], ['O', 'Q'], ['8', 'B'], ['日', '曰'], ['未', '末'],
    ['土', '士'], ['大', '太'], ['木', '本'], ['天', '夫'], ['王', '玉'], ['乌', '鸟'],
    ['田', '由'], ['人', '入'], ['白', '自'], ['干', '千']
  ];

  function gx0() { return (A.W - (N * CELL + (N - 1) * GAP)) / 2; }

  function newGrid() {
    var pair = A.pick(PAIRS);
    var flip = A.chance(0.5);
    P.base = pair[flip ? 1 : 0];
    P.oddChar = pair[flip ? 0 : 1];
    P.odd = A.randInt(N * N - 1);
    P.t = 5;
    P.phase = 'play';
    P.ending = false;
    P.brk = '';
    P.pick = -1;
  }

  function refresh() {
    A.setScore(P.score);
    A.setInfo('LIVES ' + P.lives + ' · FOUND ' + P.score);
  }

  function miss(reason) {
    P.lives--;
    P.flash = 1;
    P.brk = reason;
    P.phase = 'reveal';
    P.timer = 0.85;
    P.good = false;
    A.sfx('hit');
    A.shake(14);
    A.buzz(38);
    refresh();
    if (P.lives <= 0) P.ending = true;
  }

  function hit(i) {
    if (i === P.odd) {
      P.score++;
      P.phase = 'reveal';
      P.timer = 0.38;
      P.good = true;
      P.pick = i;
      A.sfx('coin');
      A.buzz(10);
      var gx = gx0() + (i % N) * (CELL + GAP) + CELL / 2;
      var gy = GY + ((i / N) | 0) * (CELL + GAP) + CELL / 2;
      A.burst(gx, gy, 18, '100,210,255', { speed: 4, life: 0.6 });
      refresh();
    } else {
      P.pick = i;
      miss('那不是不同的字符');
    }
  }

  A.create({
    scoreLabel: 'FOUND',
    init: function () {
      P.lives = 3;
      P.score = 0;
      P.flash = 0;
      P.timer = 0;
      P.good = false;
      P.ending = false;
      P.brk = '';
      P.pick = -1;
      newGrid();
      refresh();
    },
    update: function (dt) {
      P.flash = Math.max(0, P.flash - dt * 3);
      if (P.phase === 'play') {
        P.t -= dt;
        if (P.t <= 0) {
          P.t = 0;
          miss('5 秒到了');
        }
        return;
      }
      P.timer -= dt;
      if (P.timer > 0) return;
      if (P.ending) {
        A.over({ score: P.score, message: '找到 ' + P.score + ' 个，三条命用完了。' });
      } else {
        newGrid();
      }
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var W = A.W, H = A.H;
      var bg = ctx.createRadialGradient(W / 2, 320, 40, W / 2, 420, 580);
      bg.addColorStop(0, 'rgba(8, 28, 44, 0.95)');
      bg.addColorStop(0.62, '#06080d');
      bg.addColorStop(1, '#03050a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(225, 245, 255, 0.94)';
      ctx.font = '600 24px "Cascadia Code", Consolas, monospace';
      ctx.fillText('ODD ONE OUT', W / 2, 40);
      ctx.fillStyle = 'rgba(100, 210, 255, 0.42)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('36 个字符里有一个不同 · 5 秒内找出来', W / 2, 66);

      var frac = A.clamp(P.t / 5, 0, 1);
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(138, 104, 25, 0, A.TAU);
      ctx.stroke();
      ctx.strokeStyle = frac > 0.3 ? accent : 'rgba(255,90,100,0.9)';
      ctx.beginPath();
      ctx.arc(138, 104, 25, -Math.PI / 2, -Math.PI / 2 + A.TAU * frac);
      ctx.stroke();
      ctx.fillStyle = 'rgba(200, 240, 255, 0.6)';
      ctx.font = '10px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(P.t.toFixed(1), 138, 105);

      ctx.textAlign = 'right';
      for (var h = 0; h < 3; h++) {
        ctx.fillStyle = h < P.lives ? 'rgba(255, 110, 140, 0.95)' : 'rgba(255,255,255,0.12)';
        ctx.font = '600 16px "Cascadia Code", Consolas, monospace';
        ctx.fillText('♥', 630 - h * 22, 96);
      }

      var X0 = gx0();
      for (var i = 0; i < N * N; i++) {
        var x = X0 + (i % N) * (CELL + GAP);
        var y = GY + ((i / N) | 0) * (CELL + GAP);
        var reveal = P.phase === 'reveal';
        var isOdd = i === P.odd;
        var ringOdd = reveal && isOdd;
        var ringBad = reveal && !P.good && i === P.pick && !isOdd;

        ctx.fillStyle = 'rgba(255,255,255,0.025)';
        ctx.strokeStyle = 'rgba(100, 210, 255, 0.1)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(x, y, CELL, CELL, 10);
        ctx.fill();
        ctx.stroke();

        if (ringOdd || ringBad) {
          ctx.save();
          ctx.strokeStyle = ringOdd ? 'rgba(94,242,160,0.95)' : 'rgba(255,90,100,0.95)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(x + 2, y + 2, CELL - 4, CELL - 4, 9);
          ctx.stroke();
          ctx.restore();
        }

        ctx.fillStyle = ringOdd ? 'rgba(235, 255, 245, 0.98)' : 'rgba(225, 245, 255, 0.86)';
        ctx.font = '600 54px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText(isOdd ? P.oddChar : P.base, x + CELL / 2, y + CELL / 2 + 2);
      }

      ctx.textAlign = 'center';
      if (P.phase === 'reveal' && !P.good) {
        ctx.fillStyle = 'rgba(255, 120, 130, 0.95)';
        ctx.font = '600 20px "Cascadia Code", Consolas, monospace';
        ctx.fillText(P.brk, W / 2, 718);
      } else if (P.phase === 'reveal' && P.good) {
        ctx.fillStyle = 'rgba(100, 210, 255, 0.95)';
        ctx.font = '600 20px "Cascadia Code", Consolas, monospace';
        ctx.fillText('+1  FOUND IT', W / 2, 718);
      } else {
        ctx.fillStyle = 'rgba(170, 220, 245, ' + (0.22 + Math.sin(clock * 2.4) * 0.05) + ')';
        ctx.font = '9px "Cascadia Code", Consolas, monospace';
        ctx.fillText('点击那个不一样的字符 · 点错扣 1 条命', W / 2, 718);
      }
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.phase !== 'play') return;
      var X0 = gx0();
      var col = Math.floor((x - X0) / (CELL + GAP));
      var row = Math.floor((y - GY) / (CELL + GAP));
      if (col < 0 || col > N - 1 || row < 0 || row > N - 1) return;
      var lx = (x - X0) - col * (CELL + GAP);
      var ly = (y - GY) - row * (CELL + GAP);
      if (lx > CELL || ly > CELL) return;
      hit(row * N + col);
    }
  });
})();
