/* 046 · NIM / 取火柴 — take 1–3 from one pile; the last match wins. Beat the AI. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var XS = [230, 380, 530];
  var BASE = 522;
  var STEP = 28;
  var MATCH = 42;
  var BY = 604;

  function total() { return P.piles[0] + P.piles[1] + P.piles[2]; }

  function newGame() {
    P.piles = [5, 7, 9];
    P.moves = 0;
    P.turn = 'you';
    P.sel = 0;
    P.aiT = 0;
    P.flash = 0;
    P.done = false;
    A.setScore(0);
    A.setInfo('YOUR TURN · 5 / 7 / 9');
  }

  var memo = {};
  function winning(a, b, c) {
    if (a + b + c === 0) return false;
    var key = a + ',' + b + ',' + c;
    if (memo[key] !== undefined) return memo[key];
    var arr = [a, b, c];
    var res = false;
    for (var i = 0; i < 3; i++) {
      for (var d = 1; d <= 3 && d <= arr[i]; d++) {
        var n = arr.slice();
        n[i] -= d;
        if (!winning(n[0], n[1], n[2])) { res = true; i = 3; break; }
      }
    }
    memo[key] = res;
    return res;
  }

  function aiTurn() {
    if (P.done) return;
    var arr = P.piles;
    var bestPile = -1;
    var bestD = 1;
    for (var i = 0; i < 3 && bestPile < 0; i++) {
      for (var d = 1; d <= 3 && d <= arr[i]; d++) {
        var n = arr.slice();
        n[i] -= d;
        if (!winning(n[0], n[1], n[2])) { bestPile = i; bestD = d; break; }
      }
    }
    if (bestPile < 0) {
      // no winning move: take one from the largest pile
      bestPile = 0;
      for (var j = 1; j < 3; j++) if (arr[j] > arr[bestPile]) bestPile = j;
      bestD = 1;
    }
    arr[bestPile] -= bestD;
    P.flash = 0.4;
    A.sfx('thud');
    A.buzz(10);
    A.burst(XS[bestPile], BASE - arr[bestPile] * STEP - 20, 10, '255,179,71', { speed: 2.5, life: 0.5 });
    if (total() === 0) {
      P.done = true;
      A.setScore(P.moves);
      A.over({ score: P.moves, message: 'AI 拿走了最后一根火柴。你出了 ' + P.moves + ' 手。' });
      return;
    }
    P.turn = 'you';
    A.setInfo('YOUR TURN · ' + P.piles.join(' / '));
  }

  A.create({
    scoreLabel: 'MOVES',
    scoreMode: 'low',
    init: function () {
      memo = {};
      newGame();
    },
    update: function (dt) {
      if (P.flash > 0) P.flash = Math.max(0, P.flash - dt);
      if (P.turn !== 'ai') return;
      P.aiT -= dt;
      if (P.aiT <= 0) {
        P.turn = 'you';
        aiTurn();
      }
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var bg = ctx.createRadialGradient(380, 380, 40, 380, 380, 560);
      bg.addColorStop(0, 'rgba(42, 28, 12, 0.92)');
      bg.addColorStop(0.7, '#08070c');
      bg.addColorStop(1, '#04050a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 760, 760);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 242, 225, 0.92)';
      ctx.font = '600 24px "Cascadia Code", Consolas, monospace';
      ctx.fillText('NIM', 380, 58);
      ctx.fillStyle = 'rgba(255, 179, 71, 0.45)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('选一堆 → 取 1/2/3 根 · 拿走最后一根的人赢', 380, 88);

      var labels = ['A', 'B', 'C'];
      for (var i = 0; i < 3; i++) {
        var x = XS[i];
        var n = P.piles[i];
        var sel = P.sel === i && P.turn === 'you';
        if (sel) {
          ctx.fillStyle = 'rgba(255, 179, 71, 0.07)';
          ctx.beginPath();
          ctx.roundRect(x - 56, BASE - 300, 112, 330, 14);
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(255, 245, 225, 0.12)';
        ctx.fillRect(x - 44, BASE + 10, 88, 2);

        for (var m = 0; m < n; m++) {
          var my = BASE - m * STEP;
          var hot = sel && P.flash > 0;
          ctx.save();
          ctx.fillStyle = hot ? 'rgba(255, 245, 210, 0.95)' : 'rgba(255, 198, 110, 0.85)';
          ctx.shadowColor = accent;
          ctx.shadowBlur = sel ? 12 : 5;
          ctx.beginPath();
          ctx.roundRect(x - 5, my - MATCH, 10, MATCH, 4);
          ctx.fill();
          ctx.restore();
          ctx.fillStyle = 'rgba(255, 120, 60, 0.95)';
          ctx.beginPath();
          ctx.arc(x, my - MATCH + 2, 5, 0, A.TAU);
          ctx.fill();
        }

        ctx.fillStyle = sel ? '#ffe0a8' : 'rgba(220, 190, 145, 0.5)';
        ctx.font = '600 16px "Cascadia Code", Consolas, monospace';
        ctx.fillText(labels[i], x, BASE + 34);
        ctx.font = '11px "Cascadia Code", Consolas, monospace';
        ctx.fillStyle = sel ? 'rgba(255, 224, 168, 0.85)' : 'rgba(220, 190, 145, 0.4)';
        ctx.fillText(String(n), x, BASE + 58);
      }

      for (var b = 0; b < 3; b++) {
        var bx = 225 + b * 110;
        var can = P.turn === 'you' && P.piles[P.sel] > b;
        ctx.fillStyle = can ? 'rgba(255, 179, 71, 0.14)' : 'rgba(255,255,255,0.03)';
        ctx.strokeStyle = can ? 'rgba(255, 200, 120, 0.7)' : 'rgba(255,255,255,0.09)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(bx, BY, 90, 54, 12);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = can ? 'rgba(255, 240, 215, 0.95)' : 'rgba(255, 240, 215, 0.2)';
        ctx.font = '600 17px "Cascadia Code", Consolas, monospace';
        ctx.fillText('-' + (b + 1), bx + 45, BY + 28);
      }

      ctx.fillStyle = 'rgba(255, 225, 175, 0.75)';
      ctx.font = '600 12px "Cascadia Code", Consolas, monospace';
      ctx.fillText(P.turn === 'ai' ? 'AI MOVES…' : 'YOUR MOVE · ' + P.moves + ' TAKEN', 380, 692);
      ctx.fillStyle = 'rgba(255, 195, 120, 0.3)';
      ctx.font = '8px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TOUCH A PILE, THEN CHOOSE 1 / 2 / 3', 380, 720);
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.turn !== 'you' || P.done) return;
      // pile selection
      if (y > 190 && y < 600) {
        for (var i = 0; i < 3; i++) {
          if (Math.abs(x - XS[i]) < 66) {
            P.sel = i;
            A.sfx('tick');
            A.buzz(4);
            A.setInfo('YOUR TURN · SELECTED ' + ['A', 'B', 'C'][i]);
            return;
          }
        }
      }
      // remove buttons
      for (var b = 0; b < 3; b++) {
        var bx = 225 + b * 110;
        if (x >= bx && x <= bx + 90 && y >= BY && y <= BY + 54) {
          var take = b + 1;
          if (P.piles[P.sel] < take) {
            A.sfx('tick');
            A.buzz(8);
            return;
          }
          P.piles[P.sel] -= take;
          P.moves++;
          P.flash = 0.35;
          A.sfx('click');
          A.buzz(8);
          A.burst(XS[P.sel], BASE - P.piles[P.sel] * STEP - 18, 9, '255,190,110', { speed: 2.4, life: 0.45 });
          A.setScore(P.moves);
          if (total() === 0) {
            P.done = true;
            A.win({ score: P.moves, message: '最后一根被你拿走，AI 无路可走。用了 ' + P.moves + ' 手。' });
            return;
          }
          P.turn = 'ai';
          P.aiT = 0.55;
          A.setInfo('AI THINKING · ' + P.piles.join(' / '));
          return;
        }
      }
    }
  });
})();
