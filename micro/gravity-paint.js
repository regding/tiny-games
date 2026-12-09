/* 055 · GRAVITY PAINT / 重力涂鸦 — drag a gravity well, steer bouncing balls, paint the dark. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var F = { x: (A.W - 880) / 2, y: 90, w: 880, h: 440 };
  var CS = 20, COLS = 44, ROWS = 22;
  var COLORS = ['#9b8cff', '#64d2ff', '#ff6ec7', '#5ef2c0', '#ffd166', '#ff9f43'];

  function cellIdx(x, y) {
    var c = Math.floor((x - F.x) / CS), r = Math.floor((y - F.y) / CS);
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return -1;
    return r * COLS + c;
  }
  function coverage() {
    var n = 0;
    for (var i = 0; i < P.cells.length; i++) if (P.cells[i] >= 0) n++;
    return Math.round(n / P.cells.length * 100);
  }
  function paint(x, y, color) {
    var c0 = Math.max(0, Math.floor((x - 18 - F.x) / CS));
    var c1 = Math.min(COLS - 1, Math.floor((x + 18 - F.x) / CS));
    var r0 = Math.max(0, Math.floor((y - 18 - F.y) / CS));
    var r1 = Math.min(ROWS - 1, Math.floor((y + 18 - F.y) / CS));
    for (var r = r0; r <= r1; r++) {
      for (var c = c0; c <= c1; c++) {
        var idx = r * COLS + c;
        if (P.cells[idx] >= 0) continue;
        var cx = F.x + c * CS + CS / 2, cy = F.y + r * CS + CS / 2;
        if (A.dist2(cx, cy, x, y) <= 18 * 18) P.cells[idx] = color;
      }
    }
  }

  A.create({
    scoreLabel: 'COVER %',
    init: function () {
      P.cells = new Array(COLS * ROWS).fill(-1);
      P.balls = [];
      P.attract = null;
      P.timeLeft = 45;
      P.done = false;
      P.flash = 0;
      P.screenPulse = 0;
      for (var i = 0; i < 6; i++) {
        var a = i * A.TAU / 6 + 0.3;
        P.balls.push({
          x: A.W / 2 + Math.cos(a) * 90,
          y: 310 + Math.sin(a) * 70,
          vx: Math.cos(a + 1.2) * 290,
          vy: Math.sin(a + 1.2) * 290,
          c: i,
          trail: []
        });
      }
      A.setScore(0);
      A.setInfo('TIME 45s · COVER 0%');
    },
    update: function (dt) {
      if (P.done) return;
      P.timeLeft -= dt;
      P.flash = Math.max(0, P.flash - dt * 3);
      P.screenPulse = Math.max(0, P.screenPulse - dt * 2);
      var ax = P.attract ? A.clamp(P.attract.x, F.x, F.x + F.w) : 0;
      var ay = P.attract ? A.clamp(P.attract.y, F.y, F.y + F.h) : 0;

      for (var i = 0; i < P.balls.length; i++) {
        var b = P.balls[i];
        if (P.attract) {
          var dx = ax - b.x, dy = ay - b.y;
          var d = Math.hypot(dx, dy);
          if (d < 280 && d > 1) {
            var pull = 980 * (1 - d / 280);
            b.vx += (dx / d * pull + dy / d * pull * 0.22) * dt;
            b.vy += (dy / d * pull - dx / d * pull * 0.22) * dt;
          }
        }
        b.vy += 16 * dt;
        var sp = Math.hypot(b.vx, b.vy);
        if (sp > 640) { b.vx *= 640 / sp; b.vy *= 640 / sp; }
        if (sp < 95) {
          var na = Math.atan2(b.vy, b.vx) + 0.7;
          if (!sp) na = A.rand(A.TAU);
          b.vx = Math.cos(na) * 130;
          b.vy = Math.sin(na) * 130;
        }
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        if (b.x < F.x + 12) { b.x = F.x + 12; b.vx = Math.abs(b.vx) * 0.98; }
        if (b.x > F.x + F.w - 12) { b.x = F.x + F.w - 12; b.vx = -Math.abs(b.vx) * 0.98; }
        if (b.y < F.y + 12) { b.y = F.y + 12; b.vy = Math.abs(b.vy) * 0.98; }
        if (b.y > F.y + F.h - 12) { b.y = F.y + F.h - 12; b.vy = -Math.abs(b.vy) * 0.98; }

        paint(b.x, b.y, b.c);
        b.trail.push({ x: b.x, y: b.y });
        if (b.trail.length > 12) b.trail.shift();
      }

      for (var p = 0; p < P.balls.length; p++) {
        for (var q = p + 1; q < P.balls.length; q++) {
          var a1 = P.balls[p], a2 = P.balls[q];
          var ddx = a2.x - a1.x, ddy = a2.y - a1.y;
          var dd = Math.hypot(ddx, ddy);
          if (dd > 24 || dd < 0.01) continue;
          var nx = ddx / dd, ny = ddy / dd;
          var overlap = 24 - dd;
          a1.x -= nx * overlap / 2; a1.y -= ny * overlap / 2;
          a2.x += nx * overlap / 2; a2.y += ny * overlap / 2;
          var rvx = a2.vx - a1.vx, rvy = a2.vy - a1.vy;
          var vn = rvx * nx + rvy * ny;
          if (vn < 0) {
            var imp = -vn * 0.92;
            a1.vx -= nx * imp; a1.vy -= ny * imp;
            a2.vx += nx * imp; a2.vy += ny * imp;
          }
        }
      }

      var cov = coverage();
      if (P.covTick === undefined) P.covTick = 0;
      P.covTick += dt;
      if (P.covTick > 0.15) {
        P.covTick = 0;
        A.setScore(cov);
        A.setInfo('TIME ' + Math.max(0, Math.ceil(P.timeLeft)) + 's · COVER ' + cov + '%');
      }
      if (P.timeLeft <= 0) {
        P.timeLeft = 0;
        P.done = true;
        if (cov >= 60) A.win({ score: cov, message: '涂鸦覆盖 ' + cov + '%，黑暗退散。' });
        else A.over({ score: cov, message: '只涂了 ' + cov + '%，目标 60%。' });
      } else if (cov >= 100) {
        P.done = true;
        A.shake(8);
        A.burst(480, 310, 40, '155,140,255', { speed: 5, life: 0.9, size: 3 });
        A.win({ score: 100, message: '每一格都亮了。' });
      }
    },
    draw: function (ctx, clock) {
      var ac = A.meta.accent;
      var bg = ctx.createRadialGradient(A.W / 2, 300, 40, A.W / 2, 300, 580);
      bg.addColorStop(0, 'rgba(26, 20, 52, 0.96)');
      bg.addColorStop(0.7, '#07060f');
      bg.addColorStop(1, '#04040a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, A.W, A.H);

      ctx.fillStyle = 'rgba(5, 4, 12, 0.85)';
      ctx.fillRect(F.x, F.y, F.w, F.h);
      ctx.strokeStyle = 'rgba(155, 140, 255, 0.25)';
      ctx.lineWidth = 2;
      ctx.strokeRect(F.x, F.y, F.w, F.h);

      // painted cells
      for (var r = 0; r < ROWS; r++) {
        for (var c = 0; c < COLS; c++) {
          var v = P.cells[r * COLS + c];
          if (v < 0) continue;
          ctx.fillStyle = COLORS[v];
          ctx.globalAlpha = 0.17;
          ctx.fillRect(F.x + c * CS + 1, F.y + r * CS + 1, CS - 2, CS - 2);
        }
      }
      ctx.globalAlpha = 1;

      // faint lattice
      ctx.strokeStyle = 'rgba(155, 140, 255, 0.045)';
      ctx.lineWidth = 1;
      for (var gx = 0; gx <= COLS; gx += 4) {
        ctx.beginPath();
        ctx.moveTo(F.x + gx * CS, F.y);
        ctx.lineTo(F.x + gx * CS, F.y + F.h);
        ctx.stroke();
      }
      for (var gy = 0; gy <= ROWS; gy += 4) {
        ctx.beginPath();
        ctx.moveTo(F.x, F.y + gy * CS);
        ctx.lineTo(F.x + F.w, F.y + gy * CS);
        ctx.stroke();
      }

      // attractor
      if (P.attract) {
        var ax = A.clamp(P.attract.x, F.x, F.x + F.w);
        var ay = A.clamp(P.attract.y, F.y, F.y + F.h);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        var gr = ctx.createRadialGradient(ax, ay, 4, ax, ay, 280);
        gr.addColorStop(0, 'rgba(155, 140, 255, 0.30)');
        gr.addColorStop(0.45, 'rgba(155, 140, 255, 0.10)');
        gr.addColorStop(1, 'rgba(155, 140, 255, 0)');
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.arc(ax, ay, 280, 0, A.TAU);
        ctx.fill();
        for (var w = 0; w < 3; w++) {
          var rr = 26 + w * 20 + Math.sin(clock * 3 + w) * 4;
          ctx.strokeStyle = 'rgba(190, 178, 255, ' + (0.5 - w * 0.13) + ')';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(ax, ay, rr, 0, A.TAU);
          ctx.stroke();
        }
        ctx.restore();
      }

      // trails + balls
      for (var i = 0; i < P.balls.length; i++) {
        var b = P.balls[i];
        var col = COLORS[b.c];
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (var t = 0; t < b.trail.length; t++) {
          var a = t / b.trail.length;
          ctx.fillStyle = col;
          ctx.globalAlpha = a * 0.22;
          ctx.beginPath();
          ctx.arc(b.trail[t].x, b.trail[t].y, 3 + a * 9, 0, A.TAU);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.shadowColor = col;
        ctx.shadowBlur = 20;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(b.x, b.y, 12, 0, A.TAU);
        ctx.fill();
        ctx.fillStyle = '#f4f0ff';
        ctx.beginPath();
        ctx.arc(b.x - 3, b.y - 4, 4.5, 0, A.TAU);
        ctx.fill();
        ctx.restore();
      }

      var cov = coverage();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(238, 232, 255, 0.94)';
      ctx.font = '600 20px "Cascadia Code", Consolas, monospace';
      ctx.fillText('GRAVITY PAINT', A.W / 2, 38);
      ctx.fillStyle = 'rgba(155, 140, 255, 0.5)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('DRAG TO OPEN A GRAVITY WELL · PAINT 60% OF THE FIELD', A.W / 2, 60);

      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.beginPath();
      ctx.roundRect(300, 552, 360, 8, 4);
      ctx.fill();
      ctx.fillStyle = 'rgba(155, 140, 255, 0.9)';
      ctx.beginPath();
      ctx.roundRect(300, 552, Math.max(2, 360 * Math.min(1, cov / 60)), 8, 4);
      ctx.fill();
      ctx.fillStyle = 'rgba(220, 214, 255, 0.75)';
      ctx.font = '10px "Cascadia Code", Consolas, monospace';
      ctx.fillText('COVER ' + cov + '% / 60%   ·   TIME ' + Math.ceil(P.timeLeft) + 's', A.W / 2, 578);
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.done) return;
      P.attract = { x: x, y: y };
      P.flash = 0.4;
      A.sfx('tick');
      A.buzz(4);
      A.burst(x, y, 8, '155,140,255', { speed: 2.4, life: 0.45, size: 2.2 });
    },
    onPointerMove: function (x, y) {
      if (P.attract) P.attract = { x: x, y: y };
    },
    onPointerUp: function () { P.attract = null; }
  });
})();
