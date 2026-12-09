/* 072 · TERRITORY / 领地争夺 — claim adjacent cells before the AI swallows the board. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var MONO = '"Cascadia Code", Consolas, monospace';
  var N = 10, CELL = 62, GAP = 2, PITCH = CELL + GAP;
  var X0 = (760 - (N * CELL + (N - 1) * GAP)) / 2, Y0 = 100;
  var PCOL = '255, 110, 199', ACOL = '100, 210, 255';

  function idxAt(x, y) {
    if (x < X0 || y < Y0) return -1;
    var c = Math.floor((x - X0) / PITCH), r = Math.floor((y - Y0) / PITCH);
    if (c < 0 || c > 9 || r < 0 || r > 9) return -1;
    return r * 10 + c;
  }

  function adjacent(i, who) {
    var r = (i / 10) | 0, c = i % 10;
    return (r > 0 && P.cells[i - 10] === who) ||
      (r < 9 && P.cells[i + 10] === who) ||
      (c > 0 && P.cells[i - 1] === who) ||
      (c < 9 && P.cells[i + 1] === who);
  }

  function setCell(i, who) {
    var old = P.cells[i];
    if (old === 1) P.you--;
    else if (old === 2) P.ai--;
    P.cells[i] = who;
    if (who === 1) P.you++;
    else if (who === 2) P.ai++;
  }

  function sync() {
    var s = 'YOU ' + P.you + ' · AI ' + P.ai + ' · ' + Math.ceil(P.time) + 's';
    if (s !== P.info) { P.info = s; A.setInfo(s); }
  }

  function total() { return P.you + P.ai; }

  function finish() {
    if (P.done) return;
    P.done = true;
    var pct = Math.round(P.you);
    A.setScore(pct);
    var msg = '你占 ' + P.you + ' 格，AI 占 ' + P.ai + ' 格。';
    if (pct > 50) A.win({ score: pct, message: msg });
    else A.over({ score: pct, message: msg });
  }

  function claim(i) {
    if (P.done || P.cooldown > 0) return;
    if (i < 0) return;
    if (P.cells[i] === 1 || !adjacent(i, 1)) {
      P.bad = i;
      P.badT = 0.3;
      A.sfx('tick');
      return;
    }
    var flipped = P.cells[i] === 2;
    setCell(i, 1);
    P.cooldown = 0.6;
    A.setScore(P.you);
    A.sfx(flipped ? 'power' : 'pop');
    A.buzz(flipped ? 14 : 5);
    var cx = X0 + (i % 10) * PITCH + CELL / 2;
    var cy = Y0 + ((i / 10) | 0) * PITCH + CELL / 2;
    A.burst(cx, cy, flipped ? 16 : 8, PCOL, { speed: 2.6, life: 0.45 });
    if (flipped) A.shake(5);
    if (total() >= 100) finish();
    sync();
  }

  function aiMove() {
    var best = -1, bs = -1;
    for (var i = 0; i < 100; i++) {
      if (P.cells[i] === 2 || !adjacent(i, 2)) continue;
      var sc = (P.cells[i] === 1 ? 4 : 1) + A.rand(0, 2);
      if (sc > bs) { bs = sc; best = i; }
    }
    if (best < 0) return;
    setCell(best, 2);
    A.sfx('tick');
    A.buzz(4);
    var cx = X0 + (best % 10) * PITCH + CELL / 2;
    var cy = Y0 + ((best / 10) | 0) * PITCH + CELL / 2;
    A.burst(cx, cy, 7, ACOL, { speed: 2.2, life: 0.4 });
    if (total() >= 100) finish();
    sync();
  }

  A.create({
    scoreLabel: '%',
    init: function () {
      P.cells = new Array(100).fill(0);
      P.cells[90] = 1; P.cells[80] = 1;
      P.cells[9] = 2; P.cells[19] = 2;
      P.you = 2; P.ai = 2;
      P.time = 60; P.cooldown = 0; P.aiT = 1.2;
      P.bad = -1; P.badT = 0; P.done = false; P.info = '';
      A.setScore(2);
      sync();
    },
    update: function (dt) {
      P.cooldown = Math.max(0, P.cooldown - dt);
      if (P.badT > 0) P.badT -= dt;
      P.time -= dt;
      P.aiT -= dt;
      if (P.aiT <= 0) { P.aiT = 1.2; aiMove(); }
      if (P.time <= 0) { P.time = 0; finish(); return; }
      sync();
    },
    draw: function (ctx, clock) {
      var bg = ctx.createRadialGradient(380, 380, 40, 380, 380, 580);
      bg.addColorStop(0, 'rgba(44, 12, 34, 0.94)');
      bg.addColorStop(0.72, '#0a050c');
      bg.addColorStop(1, '#050306');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, 760, 760);

      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 236, 248, 0.94)';
      ctx.font = '600 24px ' + MONO;
      ctx.fillText('TERRITORY', 380, 40);
      ctx.fillStyle = 'rgba(255, 110, 199, 0.45)';
      ctx.font = '9px ' + MONO;
      ctx.fillText('占领相邻格子 · 控制超过 50%', 380, 66);

      // split bar
      var bw = 560, bx = (760 - bw) / 2;
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.beginPath(); ctx.roundRect(bx, 80, bw, 6, 3); ctx.fill();
      ctx.fillStyle = 'rgba(255, 110, 199, 0.85)';
      ctx.beginPath(); ctx.roundRect(bx, 80, bw * (P.you / 100), 6, 3); ctx.fill();
      ctx.fillStyle = 'rgba(100, 210, 255, 0.7)';
      ctx.beginPath(); ctx.roundRect(bx + bw * (P.you / 100), 80, bw * (P.ai / 100), 6, 3); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.fillRect(bx + bw / 2 - 1, 76, 2, 14);

      // board
      for (var i = 0; i < 100; i++) {
        var r = (i / 10) | 0, c = i % 10;
        var x = X0 + c * PITCH, y = Y0 + r * PITCH;
        var v = P.cells[i];
        var validP = v !== 1 && adjacent(i, 1) && !P.done;
        ctx.beginPath(); ctx.roundRect(x, y, CELL, CELL, 9);
        if (v === 1) {
          ctx.fillStyle = 'rgba(255, 110, 199, 0.7)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 190, 230, 0.8)';
        } else if (v === 2) {
          ctx.fillStyle = 'rgba(100, 210, 255, 0.48)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(170, 235, 255, 0.65)';
        } else {
          ctx.fillStyle = 'rgba(255,255,255,0.025)';
          ctx.fill();
          ctx.strokeStyle = validP ? 'rgba(255, 110, 199, 0.35)' : 'rgba(255,255,255,0.05)';
        }
        ctx.lineWidth = 1;
        ctx.stroke();

        if (validP && v === 0) {
          ctx.fillStyle = 'rgba(255, 140, 215, ' + (0.32 + Math.sin(clock * 4 + i) * 0.18) + ')';
          ctx.beginPath(); ctx.arc(x + CELL / 2, y + CELL / 2, 3.4, 0, A.TAU); ctx.fill();
        }
        if (validP && v === 2) {
          ctx.strokeStyle = 'rgba(255, 110, 199, ' + (0.5 + Math.sin(clock * 5 + i) * 0.25) + ')';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 5]);
          ctx.beginPath(); ctx.roundRect(x + 4, y + 4, CELL - 8, CELL - 8, 7); ctx.stroke();
          ctx.setLineDash([]);
        }
        if (P.bad === i && P.badT > 0) {
          ctx.fillStyle = 'rgba(255, 70, 90, ' + P.badT * 0.8 + ')';
          ctx.beginPath(); ctx.roundRect(x, y, CELL, CELL, 9); ctx.fill();
        }
      }

      ctx.fillStyle = 'rgba(255, 110, 199, 0.9)';
      ctx.font = '600 13px ' + MONO;
      ctx.textAlign = 'left';
      ctx.fillText('YOU ' + P.you, 61, 756);
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(100, 210, 255, 0.8)';
      ctx.fillText('AI ' + P.ai, 699, 756);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      claim(idxAt(x, y));
    }
  });
})();
