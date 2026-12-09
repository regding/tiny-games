/* 035 · COLOR FLOOD / 色彩泛滥 — flood the whole board from the corner. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var N = 12;
  var CELL = 42;
  var GAP = 2;
  var SIZE = N * CELL + (N - 1) * GAP;
  var X0 = (760 - SIZE) / 2;
  var Y0 = 154;
  var COLORS = ['#ff5c6c', '#4da3ff', '#ffd166', '#5ef2a0', '#b28dff'];
  var MAX_MOVES = 28;

  function generate() {
    P.board = new Uint8Array(N * N);
    for (var i = 0; i < P.board.length; i++) P.board[i] = (Math.random() * COLORS.length) | 0;
    P.used = 0;
    P.phase = 'play';
  }

  function regionColor() {
    return P.board[0];
  }

  function flood(to) {
    var from = P.board[0];
    if (from === to) return false;
    var stack = [0];
    var seen = new Uint8Array(N * N);
    seen[0] = 1;
    while (stack.length) {
      var i = stack.pop();
      P.board[i] = to;
      var x = i % N;
      var y = (i / N) | 0;
      if (x > 0) {
        var a = i - 1;
        if (!seen[a] && P.board[a] === from) { seen[a] = 1; stack.push(a); }
      }
      if (x < N - 1) {
        var b = i + 1;
        if (!seen[b] && P.board[b] === from) { seen[b] = 1; stack.push(b); }
      }
      if (y > 0) {
        var c = i - N;
        if (!seen[c] && P.board[c] === from) { seen[c] = 1; stack.push(c); }
      }
      if (y < N - 1) {
        var d = i + N;
        if (!seen[d] && P.board[d] === from) { seen[d] = 1; stack.push(d); }
      }
    }
    return true;
  }

  function unified() {
    var c = P.board[0];
    for (var i = 1; i < P.board.length; i++) if (P.board[i] !== c) return false;
    return true;
  }

  function pick(colorIndex) {
    if (P.phase !== 'play') return;
    if (!flood(colorIndex)) return;
    P.used++;
    A.setScore(P.used);
    A.sfx('pop');
    A.buzz(6);
    A.setInfo('MOVES LEFT ' + Math.max(0, MAX_MOVES - P.used));

    var c = P.board[0];
    var cx = X0 + (N / 2) * (CELL + GAP);
    A.burst(cx, Y0 + (N / 2) * (CELL + GAP), 10, '255,255,255', { speed: 2.4, life: 0.4 });

    if (unified()) {
      P.phase = 'done';
      A.win({ score: P.used, message: '整块画布只剩一种颜色，用了 ' + P.used + ' 步。' });
    } else if (P.used >= MAX_MOVES) {
      P.phase = 'done';
      A.over({ score: P.used, message: '步数用完了，画布还是花的。' });
    }
  }

  A.create({
    scoreLabel: 'MOVES',
    scoreMode: 'low',
    init: function () {
      generate();
      A.setScore(0);
      A.setInfo('MOVES LEFT ' + MAX_MOVES);
    },
    update: function () {},
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      ctx.fillStyle = '#05070b';
      ctx.fillRect(0, 0, 760, 760);

      var glow = ctx.createRadialGradient(380, 350, 30, 380, 350, 520);
      glow.addColorStop(0, 'rgba(255, 122, 89, 0.08)');
      glow.addColorStop(1, 'rgba(4, 6, 10, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 760, 760);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 240, 230, 0.88)';
      ctx.font = '600 24px "Cascadia Code", Consolas, monospace';
      ctx.fillText('COLOR FLOOD', 380, 62);
      ctx.fillStyle = 'rgba(255, 150, 120, 0.42)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('从左上角开始 · ' + MAX_MOVES + ' 步内统一颜色', 380, 92);

      ctx.strokeStyle = 'rgba(255, 122, 89, 0.12)';
      ctx.lineWidth = 1;
      ctx.strokeRect(X0 - 10, Y0 - 10, SIZE + 20, SIZE + 20);

      for (var y = 0; y < N; y++) {
        for (var x = 0; x < N; x++) {
          var i = y * N + x;
          var px = X0 + x * (CELL + GAP);
          var py = Y0 + y * (CELL + GAP);
          ctx.fillStyle = COLORS[P.board[i]];
          ctx.globalAlpha = 0.88;
          ctx.beginPath();
          ctx.roundRect(px, py, CELL, CELL, 4);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }

      // current region marker
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 2;
      ctx.strokeRect(X0 - 3, Y0 - 3, CELL + 6, CELL + 6);

      // colour buttons
      for (var c = 0; c < COLORS.length; c++) {
        var bx = 130 + c * 125;
        var by = 706;
        var on = P.board[0] === c;
        ctx.save();
        if (on) { ctx.shadowColor = COLORS[c]; ctx.shadowBlur = 24; }
        ctx.fillStyle = COLORS[c];
        ctx.globalAlpha = on ? 1 : 0.66;
        ctx.beginPath();
        ctx.arc(bx, by, 26, 0, A.TAU);
        ctx.fill();
        ctx.restore();
        if (on) {
          ctx.strokeStyle = 'rgba(255,255,255,0.85)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(bx, by, 34, 0, A.TAU);
          ctx.stroke();
        }
      }

      ctx.fillStyle = 'rgba(255, 180, 150, 0.45)';
      ctx.font = '10px "Cascadia Code", Consolas, monospace';
      ctx.fillText('MOVES LEFT ' + Math.max(0, MAX_MOVES - P.used), 380, 748);
      ctx.fillStyle = 'rgba(255, 160, 130, ' + (0.2 + Math.sin(clock * 2.3) * 0.05) + ')';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('点击颜色 · 吞并左上角的连通区域', 380, 122);
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (y < 650) return;
      var i = Math.round((x - 130) / 125);
      if (i >= 0 && i < COLORS.length) pick(i);
    }
  });
})();
