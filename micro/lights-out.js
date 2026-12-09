/* 033 · LIGHTS OUT / 关灯 — toggle crosses until the whole board is dark. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var N = 5;
  var CELL = 80;
  var GAP = 8;
  var SIZE = N * CELL + (N - 1) * GAP;
  var X0 = (760 - SIZE) / 2;
  var Y0 = 190;

  function generate(stage) {
    P.board = new Uint8Array(N * N);
    var flips = 6 + stage * 4;
    for (var i = 0; i < flips; i++) toggle(Math.floor(Math.random() * N * N), true);
    var any = false;
    for (var k = 0; k < P.board.length; k++) if (P.board[k]) any = true;
    if (!any) toggle(12, true);
    P.moves = 0;
    P.phase = 'play';
    P.clearT = 0;
    A.setScore(P.total);
    A.setInfo('BOARD ' + (stage + 1) + '/3 · MOVES 0/20');
  }

  function toggle(i, silent) {
    if (i < 0 || i >= N * N) return;
    var x = i % N;
    var y = (i / N) | 0;
    function flip(cx, cy) {
      if (cx < 0 || cy < 0 || cx >= N || cy >= N) return;
      var j = cy * N + cx;
      P.board[j] = P.board[j] ? 0 : 1;
      P.flash[j] = 1;
    }
    flip(x, y);
    flip(x - 1, y);
    flip(x + 1, y);
    flip(x, y - 1);
    flip(x, y + 1);
    if (!silent) {
      A.sfx('click');
      A.buzz(6);
    }
  }

  function solved() {
    for (var i = 0; i < P.board.length; i++) if (P.board[i]) return false;
    return true;
  }

  A.create({
    scoreLabel: 'MOVES',
    scoreMode: 'low',
    init: function () {
      P.stage = 0;
      P.total = 0;
      P.flash = new Float32Array(N * N);
      P.phase = 'play';
      P.clearT = 0;
      generate(0);
    },
    update: function (dt) {
      for (var i = 0; i < P.flash.length; i++) P.flash[i] = Math.max(0, P.flash[i] - dt * 4);
      if (P.phase === 'clear') {
        P.clearT -= dt;
        if (P.clearT <= 0) {
          P.stage++;
          if (P.stage >= 3) {
            A.win({ score: P.total, message: '三块电路，全部熄灭。' });
          } else {
            generate(P.stage);
          }
        }
      }
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var bg = ctx.createRadialGradient(380, 380, 30, 380, 380, 560);
      bg.addColorStop(0, 'rgba(30, 24, 10, 0.9)');
      bg.addColorStop(0.7, '#07080b');
      bg.addColorStop(1, '#04060a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 760, 760);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 240, 210, 0.85)';
      ctx.font = '600 24px "Cascadia Code", Consolas, monospace';
      ctx.fillText('LIGHTS OUT', 380, 64);
      ctx.fillStyle = 'rgba(255, 210, 150, 0.38)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('点击灯格 · 十字五格一起翻转', 380, 94);

      // board frame
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.12)';
      ctx.lineWidth = 1;
      ctx.strokeRect(X0 - 14, Y0 - 14, SIZE + 28, SIZE + 28);

      for (var y = 0; y < N; y++) {
        for (var x = 0; x < N; x++) {
          var i = y * N + x;
          var cx = X0 + x * (CELL + GAP);
          var cy = Y0 + y * (CELL + GAP);
          var on = P.board[i];
          var fl = P.flash[i];

          if (on) {
            ctx.save();
            ctx.shadowColor = accent;
            ctx.shadowBlur = 22;
            ctx.fillStyle = 'rgba(255, 209, 102, 0.88)';
            ctx.beginPath();
            ctx.roundRect(cx, cy, CELL, CELL, 8);
            ctx.fill();
            ctx.restore();
            ctx.fillStyle = 'rgba(255, 250, 230, 0.55)';
            ctx.beginPath();
            ctx.roundRect(cx + 8, cy + 8, CELL - 16, 8, 4);
            ctx.fill();
          } else {
            ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.035 + fl * 0.2) + ')';
            ctx.strokeStyle = 'rgba(255, 209, 102, ' + (0.18 + fl * 0.4) + ')';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.roundRect(cx, cy, CELL, CELL, 8);
            ctx.fill();
            ctx.stroke();
          }
        }
      }

      // progress pips
      for (var s = 0; s < 3; s++) {
        ctx.fillStyle = s < P.stage ? accent : 'rgba(255,255,255,0.1)';
        ctx.beginPath();
        ctx.arc(350 + s * 30, 704, 5, 0, A.TAU);
        ctx.fill();
      }

      ctx.fillStyle = 'rgba(255, 220, 160, 0.45)';
      ctx.font = '10px "Cascadia Code", Consolas, monospace';
      ctx.fillText('MOVES ' + P.moves + ' / 20', 380, 740);
      ctx.fillStyle = 'rgba(255, 220, 160, ' + (0.2 + Math.sin(clock * 2.4) * 0.05) + ')';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('20 步之内熄灭整块电路', 380, 130);
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.phase !== 'play') return;
      var gx = Math.floor((x - X0) / (CELL + GAP));
      var gy = Math.floor((y - Y0) / (CELL + GAP));
      if (gx < 0 || gy < 0 || gx >= N || gy >= N) return;
      var lx = (x - X0) - gx * (CELL + GAP);
      var ly = (y - Y0) - gy * (CELL + GAP);
      if (lx > CELL || ly > CELL) return;

      toggle(gy * N + gx, false);
      P.moves++;
      A.setScore(P.total + P.moves);
      A.setInfo('BOARD ' + (P.stage + 1) + '/3 · MOVES ' + P.moves + '/20');

      if (solved()) {
        P.total += P.moves;
        P.phase = 'clear';
        P.clearT = 0.85;
        A.sfx('win');
        A.buzz(20);
        A.burst(380, 400, 30, '255,225,150', { speed: 5, life: 0.9 });
      } else if (P.moves >= 20) {
        A.over({ score: P.total + P.moves, message: '20 步用完了，电路还亮着。' });
      }
    }
  });
})();
