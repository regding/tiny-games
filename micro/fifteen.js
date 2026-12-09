/* 034 · FIFTEEN / 十五滑块 — slide the tiles back into order. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var N4 = 4;
  var CELL = 120;
  var GAP = 8;
  var SIZE = N4 * CELL + (N4 - 1) * GAP;
  var X0 = (760 - SIZE) / 2;
  var Y0 = 186;

  function target() {
    var t = [];
    for (var i = 1; i < 16; i++) t.push(i);
    t.push(0);
    return t;
  }

  function neighbours(idx) {
    var x = idx % N4;
    var y = (idx / N4) | 0;
    var out = [];
    if (x > 0) out.push(idx - 1);
    if (x < N4 - 1) out.push(idx + 1);
    if (y > 0) out.push(idx - N4);
    if (y < N4 - 1) out.push(idx + N4);
    return out;
  }

  function swap(a, b) {
    var t = P.tiles[a];
    P.tiles[a] = P.tiles[b];
    P.tiles[b] = t;
  }

  function shuffle() {
    P.tiles = target();
    var blank = 15;
    var last = -1;
    for (var i = 0; i < 300; i++) {
      var opts = neighbours(blank).filter(function (n) { return n !== last; });
      var pick = opts[(Math.random() * opts.length) | 0];
      last = blank;
      swap(blank, pick);
      blank = pick;
    }
    if (isSolved()) {
      swap(14, 15);
      swap(11, 14);
    }
    P.blank = P.tiles.indexOf(0);
  }

  function isSolved() {
    for (var i = 0; i < 15; i++) if (P.tiles[i] !== i + 1) return false;
    return P.tiles[15] === 0;
  }

  A.create({
    scoreLabel: 'MOVES',
    scoreMode: 'low',
    init: function () {
      P.moves = 0;
      P.elapsed = 0;
      P.flash = -1;
      P.flashT = 0;
      P.won = false;
      shuffle();
      A.setScore(0);
      A.setInfo('MOVES 0 · 点击空格旁的数字');
    },
    update: function (dt) {
      if (P.flashT > 0) P.flashT = Math.max(0, P.flashT - dt * 3);
      if (!P.won && A.state === 'playing') P.elapsed += dt;
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var bg = ctx.createRadialGradient(380, 380, 30, 380, 380, 560);
      bg.addColorStop(0, 'rgba(10, 26, 38, 0.9)');
      bg.addColorStop(0.7, '#06090f');
      bg.addColorStop(1, '#04060a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 760, 760);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(225, 248, 255, 0.88)';
      ctx.font = '600 24px "Cascadia Code", Consolas, monospace';
      ctx.fillText('FIFTEEN', 380, 64);
      ctx.fillStyle = 'rgba(100, 210, 255, 0.38)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('把 1—15 推回原位 · 空格是唯一的入口', 380, 94);

      ctx.strokeStyle = 'rgba(100, 210, 255, 0.13)';
      ctx.lineWidth = 1;
      ctx.strokeRect(X0 - 12, Y0 - 12, SIZE + 24, SIZE + 24);

      for (var i = 0; i < 16; i++) {
        var x = X0 + (i % N4) * (CELL + GAP);
        var y = Y0 + ((i / N4) | 0) * (CELL + GAP);
        var v = P.tiles[i];
        if (v === 0) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
          ctx.strokeStyle = 'rgba(100, 210, 255, 0.12)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(x, y, CELL, CELL, 10);
          ctx.fill();
          ctx.stroke();
          continue;
        }

        var adjacent = false;
        var ix = i % N4;
        var iy = (i / N4) | 0;
        var bx = P.blank % N4;
        var by = (P.blank / N4) | 0;
        if (ix === bx && Math.abs(iy - by) === 1) adjacent = true;
        if (iy === by && Math.abs(ix - bx) === 1) adjacent = true;

        ctx.save();
        if (adjacent) {
          ctx.shadowColor = accent;
          ctx.shadowBlur = 12;
        }
        var g = ctx.createLinearGradient(x, y, x, y + CELL);
        g.addColorStop(0, adjacent ? 'rgba(30, 58, 76, 0.95)' : 'rgba(16, 26, 36, 0.95)');
        g.addColorStop(1, 'rgba(8, 14, 20, 0.95)');
        ctx.fillStyle = g;
        ctx.strokeStyle = adjacent ? 'rgba(100, 210, 255, 0.65)' : 'rgba(100, 210, 255, 0.16)';
        ctx.lineWidth = adjacent ? 2 : 1;
        ctx.beginPath();
        ctx.roundRect(x, y, CELL, CELL, 10);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = adjacent ? 'rgba(230, 252, 255, 0.96)' : 'rgba(190, 225, 240, 0.75)';
        ctx.font = '600 34px "Cascadia Code", Consolas, monospace';
        ctx.fillText(String(v), x + CELL / 2, y + CELL / 2);
      }

      ctx.fillStyle = 'rgba(140, 210, 240, 0.5)';
      ctx.font = '10px "Cascadia Code", Consolas, monospace';
      ctx.fillText('MOVES ' + P.moves + ' · TIME ' + P.elapsed.toFixed(1) + 's', 380, 724);

      ctx.fillStyle = 'rgba(100, 210, 255, ' + (0.2 + Math.sin(clock * 2.2) * 0.05) + ')';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('点击与空格相邻的数字', 380, 132);
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.won) return;
      var gx = Math.floor((x - X0) / (CELL + GAP));
      var gy = Math.floor((y - Y0) / (CELL + GAP));
      if (gx < 0 || gy < 0 || gx >= N4 || gy >= N4) return;
      var lx = (x - X0) - gx * (CELL + GAP);
      var ly = (y - Y0) - gy * (CELL + GAP);
      if (lx > CELL || ly > CELL) return;
      var i = gy * N4 + gx;
      if (Math.abs(i - P.blank) !== 1 && Math.abs(i - P.blank) !== N4) return;
      if (Math.abs(i - P.blank) === 1 && ((i / N4) | 0) !== ((P.blank / N4) | 0)) return;

      swap(i, P.blank);
      P.blank = i;
      P.moves++;
      P.flash = i;
      P.flashT = 1;
      A.setScore(P.moves);
      A.setInfo('MOVES ' + P.moves + ' · TIME ' + P.elapsed.toFixed(1) + 's');
      A.sfx('click');
      A.buzz(5);

      if (isSolved()) {
        P.won = true;
        A.win({ score: P.moves, message: '归位。' + P.moves + ' 次滑动，' + P.elapsed.toFixed(1) + ' 秒。' });
      }
    }
  });
})();
