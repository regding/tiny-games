/* 043 · NONOGRAM / 数织 — read the clues and paint three tiny pixel pictures. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var N = 5;
  var CELL = 82;
  var X0 = 210;
  var Y0 = 212;
  var BTN = { x: 250, y: 676, w: 260, h: 46 };
  var PUZZLES = [
    ['01110', '11111', '11111', '01110', '00100'],
    ['10001', '01110', '11111', '11011', '10001'],
    ['01010', '11111', '10101', '11111', '01010']
  ];

  function clueOf(vals) {
    var out = [];
    var run = 0;
    for (var i = 0; i < vals.length; i++) {
      if (vals[i]) run++;
      else if (run) { out.push(run); run = 0; }
    }
    if (run) out.push(run);
    return out.length ? out : [0];
  }

  function loadPuzzle(i) {
    P.puzzle = i;
    P.fills = 0;
    P.total = P.total || 0;
    P.phase = 'play';
    P.clearT = 0;
    P.cell = [];
    P.sol = [];
    P.rowClues = [];
    P.colClues = [];
    var rows = PUZZLES[i];
    for (var y = 0; y < N; y++) {
      P.cell.push(new Array(N).fill(0));
      P.sol.push([]);
      for (var x = 0; x < N; x++) P.sol[y].push(rows[y][x] === '1');
      P.rowClues.push(clueOf(P.sol[y]));
    }
    for (var x2 = 0; x2 < N; x2++) {
      var col = [];
      for (var y2 = 0; y2 < N; y2++) col.push(P.sol[y2][x2]);
      P.colClues.push(clueOf(col));
    }
    A.setScore(P.total);
    A.setInfo('PUZZLE ' + (i + 1) + '/3 · FILLS ' + P.fills);
  }

  function isSolved() {
    for (var y = 0; y < N; y++) {
      for (var x = 0; x < N; x++) {
        if ((P.cell[y][x] === 1) !== P.sol[y][x]) return false;
      }
    }
    return true;
  }

  function check() {
    if (!isSolved()) return;
    P.phase = 'clear';
    P.clearT = 0.9;
    A.sfx('win');
    A.buzz(24);
    A.burst(415, 410, 34, '255,220,140', { speed: 5, life: 0.9 });
  }

  A.create({
    scoreLabel: 'FILLS',
    scoreMode: 'low',
    init: function () {
      P.total = 0;
      P.mode = 'fill';
      loadPuzzle(0);
    },
    update: function (dt) {
      if (P.phase !== 'clear') return;
      P.clearT -= dt;
      if (P.clearT > 0) return;
      P.total += P.fills;
      if (P.puzzle >= PUZZLES.length - 1) {
        A.win({ score: P.total, message: '三幅图全部显影，共落笔 ' + P.total + ' 次。' });
      } else {
        loadPuzzle(P.puzzle + 1);
      }
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var bg = ctx.createRadialGradient(380, 380, 40, 380, 380, 560);
      bg.addColorStop(0, 'rgba(40, 32, 12, 0.95)');
      bg.addColorStop(0.7, '#08080c');
      bg.addColorStop(1, '#04050a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 760, 760);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 248, 230, 0.92)';
      ctx.font = '600 24px "Cascadia Code", Consolas, monospace';
      ctx.fillText('NONOGRAM', 380, 58);
      ctx.fillStyle = 'rgba(255, 209, 102, 0.45)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('按线索涂格 · 数字是连续的色块长度', 380, 88);

      ctx.strokeStyle = 'rgba(255, 209, 102, 0.12)';
      ctx.lineWidth = 1;
      ctx.strokeRect(X0 - 10, Y0 - 10, N * CELL + 20, N * CELL + 20);

      ctx.font = '600 14px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'right';
      for (var r = 0; r < N; r++) {
        var rc = P.rowClues[r];
        for (var i = 0; i < rc.length; i++) {
          ctx.fillStyle = rc[i] === 0 ? 'rgba(255, 235, 190, 0.25)' : 'rgba(255, 235, 190, 0.85)';
          ctx.fillText(String(rc[i]), X0 - 16 - (rc.length - 1 - i) * 18, Y0 + r * CELL + CELL / 2 + 1);
        }
      }
      ctx.textAlign = 'center';
      for (var c = 0; c < N; c++) {
        var cc = P.colClues[c];
        for (var j = 0; j < cc.length; j++) {
          ctx.fillStyle = cc[j] === 0 ? 'rgba(255, 235, 190, 0.25)' : 'rgba(255, 235, 190, 0.85)';
          ctx.fillText(String(cc[j]), X0 + c * CELL + CELL / 2, Y0 - 14 - (cc.length - 1 - j) * 17);
        }
      }

      for (var y = 0; y < N; y++) {
        for (var x = 0; x < N; x++) {
          var cx = X0 + x * CELL;
          var cy = Y0 + y * CELL;
          var v = P.cell[y][x];
          ctx.fillStyle = v === 1 ? 'rgba(255, 209, 102, 0.82)' : 'rgba(255, 255, 255, 0.035)';
          ctx.beginPath();
          ctx.roundRect(cx + 2, cy + 2, CELL - 4, CELL - 4, 4);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 209, 102, ' + (v === 1 ? 0.7 : 0.15) + ')';
          ctx.lineWidth = 1;
          ctx.stroke();
          if (v === 1) {
            ctx.save();
            ctx.strokeStyle = 'rgba(255, 245, 210, 0.45)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(cx + 12, cy + 12);
            ctx.lineTo(cx + CELL - 16, cy + CELL - 16);
            ctx.stroke();
            ctx.restore();
          } else if (v === 2) {
            ctx.strokeStyle = 'rgba(255, 150, 120, 0.85)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(cx + 22, cy + 22);
            ctx.lineTo(cx + CELL - 22, cy + CELL - 22);
            ctx.moveTo(cx + CELL - 22, cy + 22);
            ctx.lineTo(cx + 22, cy + CELL - 22);
            ctx.stroke();
          }
        }
      }

      for (var s = 0; s < PUZZLES.length; s++) {
        ctx.fillStyle = s <= P.puzzle ? accent : 'rgba(255,255,255,0.1)';
        ctx.beginPath();
        ctx.arc(352 + s * 28, 650, 5, 0, A.TAU);
        ctx.fill();
      }

      var fillMode = P.mode === 'fill';
      ctx.fillStyle = fillMode ? 'rgba(255, 209, 102, 0.16)' : 'rgba(255, 150, 120, 0.13)';
      ctx.strokeStyle = fillMode ? 'rgba(255, 209, 102, 0.7)' : 'rgba(255, 150, 120, 0.7)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(BTN.x, BTN.y, BTN.w, BTN.h, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 240, 210, 0.9)';
      ctx.font = '600 13px "Cascadia Code", Consolas, monospace';
      ctx.fillText(fillMode ? 'MODE: FILL' : 'MODE: X', 380, BTN.y + BTN.h / 2 + 1);
      ctx.fillStyle = 'rgba(255, 220, 150, 0.3)';
      ctx.font = '8px "Cascadia Code", Consolas, monospace';
      ctx.fillText('点击方格 · 底部切换填充 / 标记', 380, 735);

      if (P.phase === 'clear') {
        ctx.fillStyle = 'rgba(255, 209, 102, ' + (P.clearT * 0.2) + ')';
        ctx.fillRect(0, 0, 760, 760);
        ctx.fillStyle = 'rgba(255, 250, 235, 0.95)';
        ctx.font = '600 16px "Cascadia Code", Consolas, monospace';
        ctx.fillText('IMAGE COMPLETE', 380, 418);
      }
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.phase !== 'play') return;
      if (x >= BTN.x && x <= BTN.x + BTN.w && y >= BTN.y && y <= BTN.y + BTN.h) {
        P.mode = P.mode === 'fill' ? 'x' : 'fill';
        A.sfx('click');
        A.buzz(5);
        return;
      }
      var gx = Math.floor((x - X0) / CELL);
      var gy = Math.floor((y - Y0) / CELL);
      if (gx < 0 || gy < 0 || gx >= N || gy >= N) return;
      var v = P.cell[gy][gx];
      if (P.mode === 'fill') {
        P.cell[gy][gx] = v === 1 ? 0 : 1;
        if (v !== 1) {
          P.fills++;
          A.sfx('pop');
          A.buzz(4);
          A.burst(X0 + gx * CELL + CELL / 2, Y0 + gy * CELL + CELL / 2, 6, '255,220,140', { speed: 1.8, life: 0.3, size: 1.6 });
        } else {
          A.sfx('tick');
        }
      } else {
        P.cell[gy][gx] = v === 2 ? 0 : 2;
        A.sfx('tick');
        A.buzz(3);
      }
      A.setScore(P.total + P.fills);
      A.setInfo('PUZZLE ' + (P.puzzle + 1) + '/3 · FILLS ' + P.fills);
      check();
    }
  });
})();
