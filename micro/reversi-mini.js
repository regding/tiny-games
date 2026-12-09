/* 098 · REVERSI / 黑白棋 — 6x6 Othello against a greedy AI. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var N = 6;
  var CELL = 70;
  var SIZE = N * CELL;
  var X0 = (760 - SIZE) / 2;
  var Y0 = 176;
  var DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

  function idx(x, y) { return y * N + x; }
  function inside(x, y) { return x >= 0 && y >= 0 && x < N && y < N; }

  function captures(x, y, who) {
    var out = [];
    if (P.board[idx(x, y)] !== 0) return out;
    for (var d = 0; d < 8; d++) {
      var dx = DIRS[d][0], dy = DIRS[d][1];
      var cx = x + dx, cy = y + dy;
      var line = [];
      while (inside(cx, cy) && P.board[idx(cx, cy)] === 3 - who) {
        line.push([cx, cy]);
        cx += dx; cy += dy;
      }
      if (line.length && inside(cx, cy) && P.board[idx(cx, cy)] === who) {
        out = out.concat(line);
      }
    }
    return out;
  }

  function legalMoves(who) {
    var out = [];
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
      if (P.board[idx(x, y)] === 0 && captures(x, y, who).length) out.push([x, y]);
    }
    return out;
  }

  function counts() {
    var a = 0, b = 0;
    for (var i = 0; i < P.board.length; i++) {
      if (P.board[i] === 1) a++;
      else if (P.board[i] === 2) b++;
    }
    return [a, b];
  }

  function refresh() {
    var c = counts();
    A.setInfo('YOU ' + c[0] + ' · AI ' + c[1] + ' · ' + (P.turn === 'you' ? 'YOUR TURN' : P.turn === 'ai' ? 'AI TURN' : 'GAME OVER'));
    A.setScore(c[0]);
  }

  function place(x, y, who) {
    var caps = captures(x, y, who);
    if (!caps.length) return false;
    P.board[idx(x, y)] = who;
    for (var i = 0; i < caps.length; i++) P.board[idx(caps[i][0], caps[i][1])] = who;
    P.last = { x: x, y: y };
    A.sfx('click');
    A.buzz(5);
    A.burst(X0 + (x + 0.5) * CELL, Y0 + (y + 0.5) * CELL, 10, who === 1 ? '94,242,192' : '255,196,106', { speed: 2.4, life: 0.45 });
    return true;
  }

  function nextTurn() {
    if (P.turn === 'done') return;
    var other = P.turn === 'you' ? 'ai' : 'you';
    if (legalMoves(other === 'you' ? 1 : 2).length) {
      P.turn = other;
      P.aiT = 0.55;
    } else if (legalMoves(P.turn === 'you' ? 1 : 2).length) {
      // pass: same player moves again
      A.setInfo('PASS · YOU ' + counts()[0] + ' · AI ' + counts()[1]);
      P.passT = 0.8;
      P.aiT = 0.55;
    } else {
      finish();
      return;
    }
    refresh();
  }

  function finish() {
    P.turn = 'done';
    var c = counts();
    var win = c[0] > c[1];
    var msg = '你 ' + c[0] + ' 枚 · AI ' + c[1] + ' 枚。';
    if (win) A.win({ score: c[0], message: msg + '棋盘归你。' });
    else A.over({ score: c[0], message: msg + (c[0] === c[1] ? '平局。' : '再试一次？') });
    refresh();
  }

  function aiMove() {
    var moves = legalMoves(2);
    if (!moves.length) { nextTurn(); return; }
    var best = moves[0];
    var bestScore = -1;
    for (var i = 0; i < moves.length; i++) {
      var m = moves[i];
      var caps = captures(m[0], m[1], 2).length;
      var corner = (m[0] === 0 || m[0] === N - 1) && (m[1] === 0 || m[1] === N - 1) ? 8 : 0;
      var edge = m[0] === 0 || m[0] === N - 1 || m[1] === 0 || m[1] === N - 1 ? 2 : 0;
      var score = caps + corner + edge;
      if (score > bestScore) { bestScore = score; best = m; }
    }
    place(best[0], best[1], 2);
    nextTurn();
  }

  A.create({
    scoreLabel: 'DISCS',
    init: function () {
      P.board = new Array(N * N).fill(0);
      P.board[idx(2, 2)] = 1;
      P.board[idx(3, 3)] = 1;
      P.board[idx(2, 3)] = 2;
      P.board[idx(3, 2)] = 2;
      P.turn = 'you';
      P.aiT = 0;
      P.last = null;
      A.setScore(2);
      refresh();
    },
    update: function (dt) {
      if (P.turn === 'ai') {
        P.aiT -= dt;
        if (P.aiT <= 0) {
          P.aiT = 999;
          aiMove();
        }
      } else if (P.passT > 0) {
        P.passT -= dt;
        if (P.passT <= 0) {
          if (P.turn === 'ai') aiMove(); else refresh();
        }
      }
    },
    draw: function (ctx, clock) {
      var bg = ctx.createRadialGradient(380, 360, 30, 380, 360, 540);
      bg.addColorStop(0, 'rgba(10, 34, 26, 0.9)');
      bg.addColorStop(0.7, '#060b09');
      bg.addColorStop(1, '#03060a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 760, 760);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(220, 255, 240, 0.88)';
      ctx.font = '600 24px "Cascadia Code", Consolas, monospace';
      ctx.fillText('REVERSI', 380, 62);
      ctx.fillStyle = 'rgba(94, 242, 192, 0.38)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('夹住对方的棋子 · 最后棋子多的人赢', 380, 92);

      // board
      ctx.fillStyle = 'rgba(8, 30, 22, 0.8)';
      ctx.strokeStyle = 'rgba(94, 242, 192, 0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(X0 - 10, Y0 - 10, SIZE + 20, SIZE + 20, 10);
      ctx.fill();
      ctx.stroke();

      for (var y = 0; y < N; y++) {
        for (var x = 0; x < N; x++) {
          var px = X0 + x * CELL;
          var py = Y0 + y * CELL;
          ctx.strokeStyle = 'rgba(94, 242, 192, 0.09)';
          ctx.strokeRect(px, py, CELL, CELL);
          var v = P.board[idx(x, y)];
          if (v) {
            var cx = px + CELL / 2;
            var cy = py + CELL / 2;
            var grad = ctx.createRadialGradient(cx - 8, cy - 8, 2, cx, cy, 26);
            if (v === 1) {
              grad.addColorStop(0, '#eafff9');
              grad.addColorStop(0.5, 'rgba(120, 255, 220, 0.9)');
              grad.addColorStop(1, 'rgba(30, 150, 120, 0.75)');
            } else {
              grad.addColorStop(0, '#fff2d0');
              grad.addColorStop(0.5, 'rgba(255, 196, 106, 0.9)');
              grad.addColorStop(1, 'rgba(150, 90, 20, 0.75)');
            }
            ctx.save();
            ctx.shadowColor = v === 1 ? '#5ef2c0' : '#ffc46a';
            ctx.shadowBlur = 10;
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(cx, cy, CELL * 0.34, 0, A.TAU);
            ctx.fill();
            ctx.restore();
            if (P.last && P.last.x === x && P.last.y === y) {
              ctx.strokeStyle = 'rgba(255,255,255,0.65)';
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.arc(cx, cy, CELL * 0.4, 0, A.TAU);
              ctx.stroke();
            }
          }
        }
      }

      // legal moves for player
      if (P.turn === 'you') {
        var moves = legalMoves(1);
        for (var i = 0; i < moves.length; i++) {
          var lx = X0 + (moves[i][0] + 0.5) * CELL;
          var ly = Y0 + (moves[i][1] + 0.5) * CELL;
          ctx.save();
          ctx.shadowColor = '#5ef2c0';
          ctx.shadowBlur = 14;
          ctx.fillStyle = 'rgba(160, 255, 225, ' + (0.5 + Math.sin(clock * 4) * 0.15) + ')';
          ctx.beginPath();
          ctx.arc(lx, ly, 7, 0, A.TAU);
          ctx.fill();
          ctx.restore();
        }
      }

      var c = counts();
      ctx.fillStyle = 'rgba(220, 255, 240, 0.7)';
      ctx.font = '11px "Cascadia Code", Consolas, monospace';
      ctx.fillText('YOU ' + c[0] + '   ·   AI ' + c[1], 380, 648);
      ctx.fillStyle = 'rgba(94, 242, 192, 0.32)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText(P.turn === 'you' ? 'TAP A DOTTED CELL' : P.turn === 'ai' ? 'AI THINKING…' : 'GAME OVER', 380, 676);
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.turn !== 'you') return;
      var gx = Math.floor((x - X0) / CELL);
      var gy = Math.floor((y - Y0) / CELL);
      if (gx < 0 || gy < 0 || gx >= N || gy >= N) return;
      if (!captures(gx, gy, 1).length) {
        A.sfx('hit');
        A.shake(3);
        return;
      }
      place(gx, gy, 1);
      nextTurn();
    }
  });
})();
