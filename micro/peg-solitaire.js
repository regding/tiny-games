/* 067 · PEG SOLITAIRE / 孔明棋 — jump pegs until only one remains. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var CELL = 76, SIZE = CELL * 7;
  var FONT = '"Cascadia Code", Consolas, monospace';
  var DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  function x0() { return (A.W - SIZE) / 2; }
  function y0() { return 126; }
  function isHole(x, y) { return (x >= 2 && x <= 4) || (y >= 2 && y <= 4); }
  function at(x, y) { return y * 7 + x; }
  function px(x) { return x0() + x * CELL + CELL / 2; }
  function py(y) { return y0() + y * CELL + CELL / 2; }

  function countPegs() {
    var n = 0;
    for (var y = 0; y < 7; y++) {
      for (var x = 0; x < 7; x++) if (isHole(x, y) && P.pegs[at(x, y)]) n++;
    }
    return n;
  }

  function movesFor(x, y) {
    var out = [];
    for (var d = 0; d < 4; d++) {
      var mx = x + DIRS[d][0], my = y + DIRS[d][1];
      var tx = x + DIRS[d][0] * 2, ty = y + DIRS[d][1] * 2;
      if (tx < 0 || ty < 0 || tx > 6 || ty > 6) continue;
      if (!isHole(mx, my) || !isHole(tx, ty)) continue;
      if (P.pegs[at(mx, my)] && !P.pegs[at(tx, ty)]) out.push({ x: tx, y: ty, mx: mx, my: my });
    }
    return out;
  }

  function anyMove() {
    for (var y = 0; y < 7; y++) {
      for (var x = 0; x < 7; x++) {
        if (isHole(x, y) && P.pegs[at(x, y)] && movesFor(x, y).length) return true;
      }
    }
    return false;
  }

  function refresh() {
    var left = countPegs();
    A.setScore(left);
    A.setInfo('PEGS ' + left + ' · MOVES ' + P.moves);
    return left;
  }

  function setup() {
    P.pegs = new Uint8Array(49);
    for (var y = 0; y < 7; y++) {
      for (var x = 0; x < 7; x++) if (isHole(x, y)) P.pegs[at(x, y)] = 1;
    }
    P.pegs[at(3, 3)] = 0;
    P.sel = -1;
    P.dests = [];
    P.hist = [];
    P.moves = 0;
    P.done = false;
    refresh();
  }

  function moveTo(to) {
    var from = P.sel;
    P.pegs[from] = 0;
    P.pegs[at(to.mx, to.my)] = 0;
    P.pegs[at(to.x, to.y)] = 1;
    P.hist.push({ f: from, m: at(to.mx, to.my), t: at(to.x, to.y) });
    P.moves++;
    P.sel = at(to.x, to.y);
    P.dests = movesFor(to.x, to.y);

    A.sfx('jump');
    A.buzz(8);
    A.burst(px(to.x), py(to.y), 14, '94,242,192', { speed: 3.2, life: 0.5 });
    var left = refresh();

    if (left === 1) {
      P.done = true;
      A.win({ score: 1, message: '只剩一枚棋子，完美！共 ' + P.moves + ' 步。' });
    } else if (!anyMove()) {
      P.done = true;
      A.over({ score: left, message: '没有可跳的步了，还剩 ' + left + ' 枚棋子。' });
    }
  }

  function undo() {
    if (!P.hist.length) return;
    var h = P.hist.pop();
    P.pegs[h.f] = 1;
    P.pegs[h.m] = 1;
    P.pegs[h.t] = 0;
    P.moves = Math.max(0, P.moves - 1);
    P.sel = -1;
    P.dests = [];
    P.done = false;
    refresh();
    A.sfx('click');
    A.buzz(5);
  }

  function inRect(x, y, r) {
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }

  A.create({
    scoreLabel: 'PEGS',
    scoreMode: 'low',
    init: function () { setup(); },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var W = A.W, H = A.H;
      var bg = ctx.createRadialGradient(W / 2, 330, 40, W / 2, 400, 560);
      bg.addColorStop(0, 'rgba(6, 34, 28, 0.95)');
      bg.addColorStop(0.62, '#06090c');
      bg.addColorStop(1, '#03060a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(220, 255, 245, 0.94)';
      ctx.font = '600 24px ' + FONT;
      ctx.fillText('PEG SOLITAIRE', W / 2, 40);
      ctx.fillStyle = 'rgba(94, 242, 192, 0.42)';
      ctx.font = '9px ' + FONT;
      ctx.fillText('跳过相邻棋子到空位 · 被跳过的棋子移除 · 只剩一枚即完美', W / 2, 66);
      ctx.fillStyle = 'rgba(94, 242, 192, 0.26)';
      ctx.fillText('PEGS ' + countPegs() + '   ·   MOVES ' + P.moves, W / 2, 96);

      ctx.strokeStyle = 'rgba(94, 242, 192, 0.12)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x0() - 10, y0() - 10, SIZE + 20, SIZE + 20);

      for (var y = 0; y < 7; y++) {
        for (var x = 0; x < 7; x++) {
          if (!isHole(x, y)) continue;
          var cx = px(x), cy = py(y), i = at(x, y);
          var sel = P.sel === i;

          ctx.fillStyle = '#08120f';
          ctx.strokeStyle = 'rgba(94, 242, 192, ' + (sel ? 0.5 : 0.14) + ')';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(cx, cy, 25, 0, A.TAU);
          ctx.fill();
          ctx.stroke();

          if (P.pegs[i]) {
            ctx.save();
            ctx.shadowColor = accent;
            ctx.shadowBlur = 14;
            ctx.fillStyle = 'rgba(94, 242, 192, 0.9)';
            ctx.beginPath();
            ctx.arc(cx, cy, 20, 0, A.TAU);
            ctx.fill();
            ctx.restore();
            ctx.fillStyle = 'rgba(235, 255, 250, 0.45)';
            ctx.beginPath();
            ctx.arc(cx - 5, cy - 6, 6, 0, A.TAU);
            ctx.fill();
          }

          if (sel) {
            ctx.strokeStyle = 'rgba(255, 209, 102, ' + (0.55 + Math.sin(clock * 6) * 0.3) + ')';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(cx, cy, 27, 0, A.TAU);
            ctx.stroke();
          }

          for (var d = 0; d < P.dests.length; d++) {
            if (P.dests[d].x === x && P.dests[d].y === y) {
              ctx.fillStyle = 'rgba(94, 242, 192, 0.5)';
              ctx.beginPath();
              ctx.arc(cx, cy, 8, 0, A.TAU);
              ctx.fill();
              ctx.strokeStyle = 'rgba(94, 242, 192, 0.55)';
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.arc(cx, cy, 19, 0, A.TAU);
              ctx.stroke();
            }
          }
        }
      }

      var ub = { x: 200, y: 686, w: 150, h: 50 };
      var rb = { x: 410, y: 686, w: 150, h: 50 };
      ctx.fillStyle = P.hist.length ? 'rgba(94,242,192,0.1)' : 'rgba(255,255,255,0.03)';
      ctx.strokeStyle = P.hist.length ? 'rgba(94,242,192,0.45)' : 'rgba(255,255,255,0.1)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(ub.x, ub.y, ub.w, ub.h, 10);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(rb.x, rb.y, rb.w, rb.h, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = P.hist.length ? 'rgba(210, 255, 240, 0.85)' : 'rgba(210, 255, 240, 0.25)';
      ctx.font = '600 12px ' + FONT;
      ctx.fillText('UNDO', ub.x + ub.w / 2, ub.y + 26);
      ctx.fillText('RESET', rb.x + rb.w / 2, rb.y + 26);
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.done) return;
      var ub = { x: 200, y: 686, w: 150, h: 50 };
      var rb = { x: 410, y: 686, w: 150, h: 50 };
      if (inRect(x, y, ub)) { undo(); return; }
      if (inRect(x, y, rb)) { setup(); A.sfx('click'); A.buzz(8); return; }

      var gx = Math.floor((x - x0()) / CELL);
      var gy = Math.floor((y - y0()) / CELL);
      if (gx < 0 || gy < 0 || gx > 6 || gy > 6) return;
      if (A.dist(x, y, px(gx), py(gy)) > 32) return;
      if (!isHole(gx, gy)) return;
      var i = at(gx, gy);

      for (var d = 0; d < P.dests.length; d++) {
        if (P.dests[d].x === gx && P.dests[d].y === gy) {
          moveTo(P.dests[d]);
          return;
        }
      }
      if (P.pegs[i]) {
        if (P.sel === i) {
          P.sel = -1;
          P.dests = [];
        } else {
          P.sel = i;
          P.dests = movesFor(gx, gy);
        }
        A.sfx('tick');
        A.buzz(4);
      } else {
        P.sel = -1;
        P.dests = [];
      }
    }
  });
})();
