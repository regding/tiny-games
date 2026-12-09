/* 052 · PENDULUM PAINTER / 摆锤画家 — time the swinging bucket, splatter paint, cover the canvas. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var PIVX = A.W / 2, PIVY = 96, LEN = 270;
  var CV = { x: (A.W - 600) / 2, y: 250, w: 600, h: 240 };
  var COLS = 20, ROWS = 8, CS = 30;
  var RAD = 50;
  var TARGETS = [[300, 320], [480, 290], [660, 330], [390, 440], [570, 440]];

  function angle() { return 1.15 * Math.sin(A.clock * 1.7); }
  function bucket() {
    var a = angle();
    return { x: PIVX + LEN * Math.sin(a), y: PIVY + LEN * Math.cos(a), a: a };
  }
  function tangent() {
    var a = angle();
    var da = 1.15 * 1.7 * Math.cos(A.clock * 1.7);
    return LEN * Math.cos(a) * da;
  }
  function cov() {
    var n = 0;
    for (var i = 0; i < P.grid.length; i++) if (P.grid[i]) n++;
    return Math.round(n / P.grid.length * 100);
  }
  function isTargetOn(t) {
    var c = Math.floor((t[0] - CV.x) / CS), r = Math.floor((t[1] - CV.y) / CS);
    return P.grid[r * COLS + c] === 1;
  }

  function splat(x, y) {
    var color = A.pick(['255,110,199', '255,150,220', '190,120,255', '255,90,160']);
    P.splats.push({ x: x, y: y, r: RAD * A.rand(0.9, 1.12), c: color });
    if (P.splats.length > 60) P.splats.shift();
    var n = 0;
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        var idx = r * COLS + c;
        if (P.grid[idx]) continue;
        var cx = CV.x + c * CS + CS / 2, cy = CV.y + r * CS + CS / 2;
        if (A.dist2(cx, cy, x, y) <= RAD * RAD) { P.grid[idx] = 1; n++; }
      }
    }
    if (n) {
      P.hits++;
      A.setScore(cov());
      A.sfx('pop');
      A.buzz(4);
      A.shake(2);
      A.burst(x, y, 8, color, { speed: 2.2, life: 0.5, size: 2.5 });
    }
  }

  A.create({
    scoreLabel: 'COVER %',
    init: function () {
      P.grid = new Array(COLS * ROWS).fill(0);
      P.splats = [];
      P.drops = [];
      P.timeLeft = 45;
      P.hits = 0;
      P.done = false;
      P.flash = 0;
      A.setScore(0);
      A.setInfo('TIME 45s · COVER 0%');
    },
    update: function (dt) {
      if (P.done) return;
      P.flash = Math.max(0, P.flash - dt * 3);
      P.timeLeft -= dt;
      for (var i = P.drops.length - 1; i >= 0; i--) {
        var d = P.drops[i];
        d.vy = Math.min(d.vy + 900 * dt, 1000);
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        if (d.y - d.startY >= 90) {
          splat(d.x, d.y);
          P.drops.splice(i, 1);
        }
      }
      var pct = cov();
      A.setInfo('TIME ' + Math.max(0, Math.ceil(P.timeLeft)) + 's · COVER ' + pct + '%');
      if (P.timeLeft <= 0) {
        P.timeLeft = 0;
        P.done = true;
        var allTargets = true;
        for (var ti = 0; ti < TARGETS.length; ti++) if (!isTargetOn(TARGETS[ti])) allTargets = false;
        if (pct >= 60 || allTargets) A.win({ score: pct, message: '画布覆盖 ' + pct + '%，目标全部点亮。' });
        else A.over({ score: pct, message: '只覆盖了 ' + pct + '%，目标 60%。' });
      }
    },
    draw: function (ctx, clock) {
      var ac = A.meta.accent;
      var bg = ctx.createRadialGradient(A.W / 2, 300, 30, A.W / 2, 300, 560);
      bg.addColorStop(0, 'rgba(34, 8, 28, 0.95)');
      bg.addColorStop(0.7, '#08060c');
      bg.addColorStop(1, '#04040a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, A.W, A.H);

      // canvas panel
      ctx.fillStyle = 'rgba(16, 12, 22, 0.95)';
      ctx.strokeStyle = 'rgba(255, 110, 199, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(CV.x - 10, CV.y - 10, CV.w + 20, CV.h + 20, 8);
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.beginPath();
      ctx.rect(CV.x, CV.y, CV.w, CV.h);
      ctx.clip();

      ctx.strokeStyle = 'rgba(255, 150, 220, 0.06)';
      ctx.lineWidth = 1;
      for (var gx = 0; gx <= COLS; gx++) {
        ctx.beginPath();
        ctx.moveTo(CV.x + gx * CS, CV.y);
        ctx.lineTo(CV.x + gx * CS, CV.y + CV.h);
        ctx.stroke();
      }
      for (var gy = 0; gy <= ROWS; gy++) {
        ctx.beginPath();
        ctx.moveTo(CV.x, CV.y + gy * CS);
        ctx.lineTo(CV.x + CV.w, CV.y + gy * CS);
        ctx.stroke();
      }

      for (var t = 0; t < TARGETS.length; t++) {
        var tg = TARGETS[t];
        var on = isTargetOn(tg);
        ctx.save();
        if (on) { ctx.shadowColor = ac; ctx.shadowBlur = 18; }
        ctx.fillStyle = on ? 'rgba(255, 110, 199, 0.35)' : 'rgba(255, 110, 199, 0.05)';
        ctx.strokeStyle = on ? 'rgba(255, 220, 240, 0.95)' : 'rgba(255, 150, 220, 0.5)';
        ctx.lineWidth = 2;
        ctx.setLineDash(on ? [] : [4, 5]);
        ctx.beginPath();
        ctx.arc(tg[0], tg[1], 28, 0, A.TAU);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      ctx.globalCompositeOperation = 'lighter';
      for (var s = 0; s < P.splats.length; s++) {
        var sp = P.splats[s];
        ctx.fillStyle = 'rgba(' + sp.c + ',0.22)';
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, A.TAU);
        ctx.fill();
        ctx.fillStyle = 'rgba(' + sp.c + ',0.34)';
        ctx.beginPath();
        ctx.arc(sp.x - sp.r * 0.16, sp.y - sp.r * 0.12, sp.r * 0.62, 0, A.TAU);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';

      for (var d = 0; d < P.drops.length; d++) {
        var dr = P.drops[d];
        ctx.fillStyle = 'rgba(255, 190, 235, 0.95)';
        ctx.beginPath();
        ctx.arc(dr.x, dr.y, 5, 0, A.TAU);
        ctx.fill();
      }
      ctx.restore();

      // pendulum
      var b = bucket();
      ctx.strokeStyle = 'rgba(255, 170, 225, 0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(PIVX, PIVY);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 190, 235, 0.9)';
      ctx.beginPath();
      ctx.arc(PIVX, PIVY, 6, 0, A.TAU);
      ctx.fill();

      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(-b.a * 0.5);
      ctx.shadowColor = ac;
      ctx.shadowBlur = 22;
      var bg2 = ctx.createLinearGradient(0, -10, 0, 26);
      bg2.addColorStop(0, '#ffd0ee');
      bg2.addColorStop(0.4, '#ff6ec7');
      bg2.addColorStop(1, '#8a2058');
      ctx.fillStyle = bg2;
      ctx.beginPath();
      ctx.moveTo(-17, -10);
      ctx.lineTo(17, -10);
      ctx.lineTo(12, 22);
      ctx.lineTo(-12, 22);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 230, 245, 0.85)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 235, 250, 0.8)';
      ctx.beginPath();
      ctx.arc(-16, -8, 3, 0, A.TAU);
      ctx.arc(16, -8, 3, 0, A.TAU);
      ctx.fill();
      ctx.restore();

      // HUD text
      var pctNow = cov();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 232, 246, 0.92)';
      ctx.font = '600 20px "Cascadia Code", Consolas, monospace';
      ctx.fillText('PENDULUM PAINTER', A.W / 2, 34);
      ctx.fillStyle = 'rgba(255, 110, 199, 0.45)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TAP TO FLING PAINT · COVER 60% OR ALL TARGETS BEFORE TIME RUNS OUT', A.W / 2, 56);

      ctx.fillStyle = 'rgba(255, 150, 220, 0.12)';
      ctx.beginPath();
      ctx.roundRect(330, 556, 300, 8, 4);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 110, 199, 0.8)';
      ctx.beginPath();
      ctx.roundRect(330, 556, 300 * Math.min(1, pctNow / 60), 8, 4);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 210, 235, 0.75)';
      ctx.font = '10px "Cascadia Code", Consolas, monospace';
      ctx.fillText('COVER ' + pctNow + '% / 60%   ·   TIME ' + Math.ceil(P.timeLeft) + 's', A.W / 2, 580);
      ctx.textBaseline = 'alphabetic';

      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 110, 199,' + (P.flash * 0.06) + ')';
        ctx.fillRect(0, 0, A.W, A.H);
      }
    },
    onPointerDown: function () {
      if (P.done || A.state !== 'playing') return;
      var b = bucket();
      P.drops.push({ x: b.x, y: b.y, vy: 120, vx: tangent() * 0.4, startY: b.y });
      P.flash = 0.5;
      A.sfx('tick');
      A.buzz(3);
      if (P.drops.length > 8) P.drops.shift();
    }
  });
})();
