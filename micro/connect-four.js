/* 044 · CONNECT FOUR / 四子棋 — out-drop a simple AI, then survive the next round. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var COLS = 7;
  var ROWS = 6;
  var CELL = 74;
  var GAP = 6;
  var PITCH = CELL + GAP;
  var X0 = (760 - (COLS * CELL + (COLS - 1) * GAP)) / 2;
  var Y0 = 152;
  var ORDER = [3, 2, 4, 1, 5, 0, 6];

  function newBoard() {
    P.board = [];
    for (var y = 0; y < ROWS; y++) P.board.push(new Array(COLS).fill(0));
  }

  function dropRow(col) {
    for (var y = ROWS - 1; y >= 0; y--) if (!P.board[y][col]) return y;
    return -1;
  }

  function winLine(board, x, y, who) {
    var dirs = [[1, 0], [0, 1], [1, 1], [1, -1]];
    for (var d = 0; d < 4; d++) {
      var line = [[x, y]];
      var dx = dirs[d][0], dy = dirs[d][1];
      for (var s = 1; s < 4; s++) {
        var nx = x + dx * s, ny = y + dy * s;
        if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS || board[ny][nx] !== who) break;
        line.push([nx, ny]);
      }
      for (var s2 = 1; s2 < 4; s2++) {
        var mx = x - dx * s2, my = y - dy * s2;
        if (mx < 0 || my < 0 || mx >= COLS || my >= ROWS || board[my][mx] !== who) break;
        line.push([mx, my]);
      }
      if (line.length >= 4) return line;
    }
    return null;
  }

  function checkWin(board, x, y, who) {
    return winLine(board, x, y, who);
  }

  function findWin(who) {
    for (var c = 0; c < COLS; c++) {
      var r = dropRow(c);
      if (r < 0) continue;
      P.board[r][c] = who;
      var w = checkWin(P.board, c, r, who);
      P.board[r][c] = 0;
      if (w) return c;
    }
    return -1;
  }

  function resetRound() {
    newBoard();
    P.phase = 'play';
    P.aiT = 0;
    P.winLine = null;
    P.draw = false;
    P.selCol = 3;
    P.pressing = false;
    P.clearT = 0;
    A.setInfo('WINS ' + P.wins + '/5');
  }

  function place(col, who) {
    var row = dropRow(col);
    if (row < 0) return -1;
    P.board[row][col] = who;
    A.sfx(who === 1 ? 'pop' : 'tick');
    A.buzz(6);
    A.burst(X0 + col * PITCH + CELL / 2, Y0 + row * PITCH + CELL / 2, 12,
      who === 1 ? '255,110,110' : '255,209,102', { speed: 2.8, life: 0.5 });
    return row;
  }

  function finishRound(playerWon, line) {
    if (playerWon) {
      P.wins++;
      A.setScore(P.wins);
      A.sfx('win');
      A.buzz(30);
      P.winLine = line;
      A.burst(380, 390, 36, '255,140,140', { speed: 5, life: 0.9 });
      if (P.wins >= 5) {
        A.setInfo('WINS 5/5');
        A.win({ score: 5, message: '五连胜 — AI 已经被你读穿。' });
        return;
      }
    } else {
      P.draw = true;
      A.sfx('power');
      A.buzz(12);
    }
    P.phase = 'clear';
    P.clearT = playerWon ? 1.6 : 1.0;
    A.setInfo('WINS ' + P.wins + '/5');
  }

  function aiMove() {
    var c = findWin(2);
    if (c < 0) c = findWin(1);
    if (c < 0) {
      for (var i = 0; i < ORDER.length; i++) {
        if (dropRow(ORDER[i]) >= 0) { c = ORDER[i]; break; }
      }
    }
    if (c < 0) { finishRound(false, null); return; }
    var r = place(c, 2);
    if (r < 0) return;
    var w = checkWin(P.board, c, r, 2);
    if (w) {
      A.setScore(P.wins);
      A.over({ score: P.wins, message: 'AI 连成四子。你赢了 ' + P.wins + ' 局。' });
      return;
    }
    if (P.board.every(function (row) { return row.every(function (v) { return v !== 0; }); })) {
      finishRound(false, null);
      return;
    }
    P.phase = 'play';
  }

  A.create({
    scoreLabel: 'WINS',
    init: function () {
      P.wins = 0;
      resetRound();
      A.setScore(0);
    },
    update: function (dt) {
      if (P.phase === 'ai') {
        P.aiT -= dt;
        if (P.aiT <= 0) aiMove();
      } else if (P.phase === 'clear') {
        P.clearT -= dt;
        if (P.clearT <= 0) resetRound();
      }
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var bg = ctx.createRadialGradient(380, 380, 40, 380, 380, 560);
      bg.addColorStop(0, 'rgba(42, 16, 20, 0.92)');
      bg.addColorStop(0.7, '#08070c'); bg.addColorStop(1, '#04050a');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, 760, 760);

      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 236, 236, 0.92)'; ctx.font = '600 24px "Cascadia Code", Consolas, monospace';
      ctx.fillText('CONNECT FOUR', 380, 58);
      ctx.fillStyle = 'rgba(255, 107, 107, 0.45)'; ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('点一列落子 · 先连成四子的一局获胜', 380, 88);

      ctx.fillStyle = 'rgba(8, 12, 22, 0.85)';
      ctx.strokeStyle = 'rgba(255, 107, 107, 0.22)'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(X0 - 14, Y0 - 14, COLS * CELL + (COLS - 1) * GAP + 28, ROWS * CELL + (ROWS - 1) * GAP + 28, 16);
      ctx.fill(); ctx.stroke();

      for (var y = 0; y < ROWS; y++) {
        for (var x = 0; x < COLS; x++) {
          var cx = X0 + x * PITCH + CELL / 2, cy = Y0 + y * PITCH + CELL / 2;
          var v = P.board[y][x];
          ctx.fillStyle = 'rgba(255,255,255,0.03)';
          ctx.beginPath(); ctx.arc(cx, cy, CELL * 0.42, 0, A.TAU); ctx.fill();
          if (v) {
            var col = v === 1 ? '#ff6b6b' : '#ffd166';
            ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 16;
            ctx.fillStyle = v === 1 ? 'rgba(255, 90, 90, 0.9)' : 'rgba(255, 205, 95, 0.9)';
            ctx.beginPath(); ctx.arc(cx, cy, CELL * 0.36, 0, A.TAU); ctx.fill(); ctx.restore();
            ctx.fillStyle = 'rgba(255,255,255,0.18)';
            ctx.beginPath(); ctx.arc(cx - 6, cy - 7, CELL * 0.11, 0, A.TAU); ctx.fill();
          }
        }
      }

      // drop preview
      if (P.phase === 'play' && P.pressing) {
        var px = X0 + P.selCol * PITCH + CELL / 2;
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = '#ff6b6b';
        ctx.beginPath();
        ctx.arc(px, Y0 - 40, CELL * 0.3, 0, A.TAU);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = 'rgba(255, 107, 107, 0.35)';
        ctx.setLineDash([4, 8]);
        ctx.beginPath();
        ctx.moveTo(px, Y0 - 12);
        ctx.lineTo(px, Y0 + ROWS * PITCH - GAP);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // winning line
      if (P.winLine) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 245, 230, 0.9)';
        ctx.shadowColor = '#fff0e0';
        ctx.shadowBlur = 22;
        ctx.lineWidth = 5;
        var a = P.winLine[0];
        var b = P.winLine[P.winLine.length - 1];
        ctx.beginPath();
        ctx.moveTo(X0 + a[0] * PITCH + CELL / 2, Y0 + a[1] * PITCH + CELL / 2);
        ctx.lineTo(X0 + b[0] * PITCH + CELL / 2, Y0 + b[1] * PITCH + CELL / 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.fillStyle = 'rgba(255, 220, 220, 0.9)';
      ctx.font = '600 13px "Cascadia Code", Consolas, monospace';
      var status = P.phase === 'ai' ? 'AI THINKING...' : P.phase === 'clear' ? (P.draw ? 'DRAW' : 'ROUND WON') : 'YOUR TURN';
      ctx.fillText(status, 380, 668);
      ctx.fillStyle = 'rgba(255, 140, 140, 0.4)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('YOU: RED   ·   AI: GOLD', 380, 696);

      for (var w = 0; w < 5; w++) {
        ctx.fillStyle = w < P.wins ? accent : 'rgba(255,255,255,0.1)';
        ctx.beginPath();
        ctx.arc(352 + w * 24, 726, 5, 0, A.TAU);
        ctx.fill();
      }
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.phase !== 'play') return;
      if (y < 118 || x < X0 || x > X0 + COLS * PITCH - GAP) return;
      P.pressing = true;
      P.selCol = A.clamp(Math.floor((x - X0) / PITCH), 0, COLS - 1);
    },
    onPointerMove: function (x) {
      if (!P.pressing || P.phase !== 'play') return;
      P.selCol = A.clamp(Math.floor((x - X0) / PITCH), 0, COLS - 1);
    },
    onPointerUp: function () {
      if (!P.pressing) return;
      P.pressing = false;
      if (P.phase !== 'play') return;
      var c = P.selCol;
      if (dropRow(c) < 0) { A.sfx('tick'); return; }
      var r = place(c, 1);
      var w = checkWin(P.board, c, r, 1);
      if (w) { finishRound(true, w); return; }
      if (P.board.every(function (row) { return row.every(function (v) { return v !== 0; }); })) {
        finishRound(false, null);
        return;
      }
      P.phase = 'ai';
      P.aiT = 0.42;
    }
  });
})();
