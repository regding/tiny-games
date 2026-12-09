/* 013 · TWITCH GRID / 闪烁网格 — tap the lit cell before its window closes. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var N = 5;
  var CELL = 72;
  var GAP = 12;

  function rgbOf(hex) {
    hex = (hex || '#64d2ff').replace('#', '');
    if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    var n = parseInt(hex, 16);
    return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255);
  }

  function cellRect(i) {
    var c = i % N;
    var r = (i / N) | 0;
    return { x: P.gx + c * (CELL + GAP), y: P.gy + r * (CELL + GAP) };
  }

  function nextTarget() {
    var t = P.target;
    while (t === P.target) t = A.randInt(0, N * N - 1);
    P.target = t;
    P.window = Math.max(0.45, 1.4 - P.score * 0.04);
    P.timer = P.window;
    P.ring = 1;
  }

  function loseLife(reason) {
    P.lives--;
    P.flash = 1;
    P.msg = reason;
    P.msgT = 0.9;
    A.shake(10);
    A.sfx('hit');
    A.buzz(35);
    if (P.lives <= 0) {
      A.over({ score: P.score, message: '网格吞掉了 ' + P.score + ' 次闪烁。' });
      return;
    }
    A.setInfo('LIVES ' + '♥'.repeat(P.lives));
    nextTarget();
  }

  function tapCell(x, y) {
    if (A.state !== 'playing') return;
    for (var i = 0; i < N * N; i++) {
      var r = cellRect(i);
      if (x >= r.x && x <= r.x + CELL && y >= r.y && y <= r.y + CELL) {
        if (i === P.target) {
          P.score++;
          P.pop = 1;
          P.timer = P.window;
          A.setScore(P.score);
          A.sfx('coin');
          A.buzz(10);
          A.burst(r.x + CELL / 2, r.y + CELL / 2, 12, rgbOf(A.meta.accent), { speed: 3, life: 0.5, size: 2.5 });
          nextTarget();
        } else {
          loseLife('WRONG CELL');
        }
        return;
      }
    }
  }

  A.create({
    scoreLabel: 'HITS',
    init: function () {
      P.gx = (A.W - (N * CELL + (N - 1) * GAP)) / 2;
      P.gy = (A.H - (N * CELL + (N - 1) * GAP)) / 2 - 8;
      P.score = 0;
      P.lives = 3;
      P.target = 12;
      P.window = 1.4;
      P.timer = 1.4;
      P.ring = 1;
      P.pop = 0;
      P.flash = 0;
      P.msg = '';
      P.msgT = 0;
      A.setScore(0);
      A.setInfo('LIVES ♥♥♥');
    },
    update: function (dt) {
      P.timer -= dt;
      P.pop = Math.max(0, P.pop - dt * 4);
      P.flash = Math.max(0, P.flash - dt * 3.4);
      P.msgT = Math.max(0, P.msgT - dt);
      P.ring = A.clamp(P.timer / P.window, 0, 1);
      if (P.timer <= 0) loseLife('TOO SLOW');
    },
    draw: function (ctx, clock) {
      var ac = rgbOf(A.meta.accent);
      var bg = ctx.createRadialGradient(480, 300, 60, 480, 300, 560);
      bg.addColorStop(0, 'rgba(8, 26, 42, 0.95)');
      bg.addColorStop(0.6, '#050b14');
      bg.addColorStop(1, '#03060a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, A.W, A.H);

      ctx.strokeStyle = 'rgba(' + ac + ',0.05)';
      ctx.lineWidth = 1;
      for (var gx = 0; gx < A.W; gx += 60) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, A.H); ctx.stroke();
      }
      for (var gy = 0; gy < A.H; gy += 60) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(A.W, gy); ctx.stroke();
      }

      var timerW = N * CELL + (N - 1) * GAP;
      for (var i = 0; i < N * N; i++) {
        var r = cellRect(i);
        var isT = i === P.target;
        ctx.fillStyle = isT
          ? 'rgba(' + ac + ',' + (0.16 + P.ring * 0.16) + ')'
          : 'rgba(255,255,255,0.018)';
        ctx.beginPath();
        ctx.roundRect(r.x, r.y, CELL, CELL, 10);
        ctx.fill();
        ctx.strokeStyle = isT ? 'rgba(' + ac + ',0.75)' : 'rgba(150, 210, 235, 0.07)';
        ctx.lineWidth = isT ? 2 : 1;
        ctx.stroke();

        if (isT) {
          var cx = r.x + CELL / 2;
          var cy = r.y + CELL / 2;
          var rr = 12 + P.ring * 24;
          ctx.save();
          ctx.shadowColor = A.meta.accent;
          ctx.shadowBlur = 22;
          ctx.strokeStyle = 'rgba(235, 250, 255, ' + (0.35 + P.ring * 0.55) + ')';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(cx, cy, rr, 0, A.TAU);
          ctx.stroke();
          ctx.restore();
          ctx.strokeStyle = 'rgba(' + ac + ',0.35)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(cx, cy, 22, 0, A.TAU);
          ctx.stroke();
        }
      }

      // shrinking window bar
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.beginPath();
      ctx.roundRect(P.gx, P.gy + timerW + 22, timerW, 5, 2.5);
      ctx.fill();
      ctx.fillStyle = 'rgba(' + ac + ',0.85)';
      ctx.beginPath();
      ctx.roundRect(P.gx, P.gy + timerW + 22, timerW * P.ring, 5, 2.5);
      ctx.fill();

      for (var h = 0; h < 3; h++) {
        ctx.fillStyle = h < P.lives ? 'rgba(' + ac + ',0.9)' : 'rgba(255,255,255,0.1)';
        ctx.beginPath();
        ctx.arc(452 + h * 22, 556, 5.5, 0, A.TAU);
        ctx.fill();
      }

      if (P.msgT > 0) {
        ctx.fillStyle = 'rgba(255, 90, 110, ' + (P.msgT * 0.9) + ')';
        ctx.font = '600 13px "Cascadia Code", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(P.msg, 480, 74);
      }

      // hit pulse ring
      if (P.pop > 0) {
        ctx.strokeStyle = 'rgba(' + ac + ',' + (P.pop * 0.55) + ')';
        ctx.lineWidth = 2 + P.pop * 4;
        ctx.beginPath();
        ctx.arc(480, 300, 120 + (1 - P.pop) * 120, 0, A.TAU);
        ctx.stroke();
      }

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(150, 215, 240, ' + (0.24 + Math.sin(clock * 2.6) * 0.06) + ')';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TAP THE GLOWING CELL · 3 LIVES', 480, 582);
      ctx.textBaseline = 'alphabetic';

      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 40, 70, ' + (P.flash * 0.14) + ')';
        ctx.fillRect(0, 0, A.W, A.H);
      }
    },
    onPointerDown: function (x, y) { tapCell(x, y); }
  });
})();
