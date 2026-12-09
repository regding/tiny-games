/* 047 · TOWER OF HANOI / 汉诺塔 — move all five discs to peg C in as few moves as possible. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var PEGX = [190, 380, 570];
  var BASE = 560;
  var PEGTOP = 286;
  var STEP = 27;
  var DH = 24;
  var DISCC = ['#5ef2c0', '#64d2ff', '#9b8cff', '#ffd166', '#ff6ec7'];
  var RESET = { x: 280, y: 676, w: 200, h: 48 };

  function newGame() {
    P.pegs = [[5, 4, 3, 2, 1], [], []];
    P.selected = -1;
    P.moves = 0;
    P.flash = 0;
    P.badPeg = -1;
    P.badT = 0;
    A.setScore(0);
    A.setInfo('MOVES 0 · A → C');
  }

  function discWidth(size) { return 58 + (size - 1) * 25; }

  function tryMove(from, to) {
    if (from === to) { P.selected = -1; return; }
    var src = P.pegs[from];
    var dst = P.pegs[to];
    if (!src.length) { P.selected = -1; return; }
    var disc = src[src.length - 1];
    var top = dst.length ? dst[dst.length - 1] : 99;
    if (disc > top) {
      P.badPeg = to;
      P.badT = 0.4;
      A.sfx('tick');
      A.buzz(12);
      A.shake(3);
      return;
    }
    src.pop();
    dst.push(disc);
    P.selected = -1;
    P.moves++;
    A.sfx('step');
    A.buzz(7);
    A.setScore(P.moves);
    A.setInfo('MOVES ' + P.moves + ' · C ' + P.pegs[2].length + '/5');
    A.burst(PEGX[to], BASE - dst.length * STEP, 8, '94,242,192', { speed: 2, life: 0.4, size: 1.8 });
    if (P.pegs[2].length === 5) {
      A.sfx('win');
      A.buzz(30);
      A.burst(PEGX[2], 420, 36, '94,242,192', { speed: 5, life: 0.9 });
      A.win({ score: P.moves, message: '五层塔搬到 C 柱，共 ' + P.moves + ' 步（最少 31 步）。' });
    }
  }

  A.create({
    scoreLabel: 'MOVES',
    scoreMode: 'low',
    init: function () {
      newGame();
    },
    update: function (dt) {
      if (P.badT > 0) P.badT = Math.max(0, P.badT - dt);
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var bg = ctx.createRadialGradient(380, 400, 40, 380, 400, 560);
      bg.addColorStop(0, 'rgba(10, 40, 34, 0.92)');
      bg.addColorStop(0.7, '#07080c');
      bg.addColorStop(1, '#04050a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 760, 760);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(230, 255, 245, 0.92)';
      ctx.font = '600 24px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TOWER OF HANOI', 380, 58);
      ctx.fillStyle = 'rgba(94, 242, 192, 0.45)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('点柱子拾起 / 放下 · 大盘永远不能压小盘', 380, 88);

      ctx.fillStyle = 'rgba(94, 242, 192, 0.08)';
      ctx.beginPath();
      ctx.roundRect(70, BASE + 8, 620, 20, 8);
      ctx.fill();

      for (var p = 0; p < 3; p++) {
        var x = PEGX[p];
        var sel = P.selected === p;
        ctx.save();
        ctx.fillStyle = 'rgba(94, 242, 192, ' + (sel ? 0.5 : 0.16) + ')';
        if (sel) {
          ctx.shadowColor = accent;
          ctx.shadowBlur = 20;
        }
        ctx.beginPath();
        ctx.roundRect(x - 5, PEGTOP, 10, BASE - PEGTOP, 4);
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = sel ? '#d8fff2' : 'rgba(170, 245, 220, 0.55)';
        ctx.font = '600 16px "Cascadia Code", Consolas, monospace';
        ctx.fillText(['A', 'B', 'C'][p], x, BASE + 40);

        var stack = P.pegs[p];
        for (var i = 0; i < stack.length; i++) {
          var size = stack[i];
          var w = discWidth(size);
          var dy = BASE - 6 - (i + 1) * STEP;
          var lift = sel && i === stack.length - 1 ? 14 : 0;
          var bad = P.badT > 0 && P.badPeg === p && i === stack.length - 1;
          ctx.save();
          ctx.fillStyle = bad ? 'rgba(255, 110, 110, 0.9)' : DISCC[size - 1];
          ctx.shadowColor = DISCC[size - 1];
          ctx.shadowBlur = sel && i === stack.length - 1 ? 22 : 7;
          ctx.beginPath();
          ctx.roundRect(x - w / 2, dy - lift, w, DH, 8);
          ctx.fill();
          ctx.restore();
          ctx.fillStyle = 'rgba(255,255,255,0.16)';
          ctx.beginPath();
          ctx.roundRect(x - w / 2 + 8, dy - lift + 4, w - 16, 4, 2);
          ctx.fill();
        }
      }

      ctx.fillStyle = 'rgba(200, 255, 235, 0.8)';
      ctx.font = '600 13px "Cascadia Code", Consolas, monospace';
      ctx.fillText(P.selected < 0 ? 'PICK A PEG' : 'NOW PICK A DESTINATION', 380, 628);
      ctx.fillStyle = 'rgba(160, 240, 215, 0.4)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('MOVES ' + P.moves + ' · MINIMUM 31', 380, 650);

      ctx.fillStyle = 'rgba(94, 242, 192, 0.09)';
      ctx.strokeStyle = 'rgba(94, 242, 192, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(RESET.x, RESET.y, RESET.w, RESET.h, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(200, 255, 235, 0.85)';
      ctx.font = '600 13px "Cascadia Code", Consolas, monospace';
      ctx.fillText('RESET TOWER', 380, RESET.y + RESET.h / 2 + 1);
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (x >= RESET.x && x <= RESET.x + RESET.w && y >= RESET.y && y <= RESET.y + RESET.h) {
        newGame();
        A.sfx('click');
        A.buzz(5);
        return;
      }
      if (y < 240 || y > 650) return;
      for (var p = 0; p < 3; p++) {
        if (Math.abs(x - PEGX[p]) < 96) {
          if (P.selected < 0) {
            if (P.pegs[p].length) {
              P.selected = p;
              A.sfx('tick');
              A.buzz(4);
            }
          } else {
            tryMove(P.selected, p);
          }
          return;
        }
      }
    }
  });
})();
