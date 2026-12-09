/* 022 · SHIELD BUBBLE / 护盾泡泡 — rotate a shield arc to block incoming asteroids. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};

  function rgbOf(hex) {
    hex = (hex || '#ff6ec7').replace('#', '');
    if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    var n = parseInt(hex, 16);
    return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255);
  }

  function adiff(a, b) {
    var d = (a - b) % A.TAU;
    if (d > Math.PI) d -= A.TAU;
    if (d < -Math.PI) d += A.TAU;
    return d;
  }

  function spawnRock(dist) {
    P.rocks.push({
      a: A.rand(0, A.TAU), dist: dist || 440,
      size: A.rand(9, 17), speed: 55 + P.t * 1.25 + A.rand(0, 24),
      rot: A.rand(0, A.TAU), rotV: A.rand(-2.2, 2.2)
    });
  }

  function coreHit() {
    P.lives--; P.flash = 1;
    A.shake(20); A.sfx('hit'); A.buzz(70);
    A.burst(P.cx, P.cy, 26, '255, 100, 160', { speed: 5, life: 0.8, size: 3 });
    if (P.lives <= 0) {
      A.over({ score: P.score, message: '核心被击穿，坚持了 ' + P.t.toFixed(1) + ' 秒。' });
      return;
    }
    A.setInfo('LIVES ' + '♥'.repeat(P.lives));
  }

  A.create({
    scoreLabel: 'KILLS',
    init: function () {
      P.cx = A.W / 2; P.cy = A.H / 2; P.R = 150; P.arc = 0.45; P.core = 28;
      P.score = 0; P.lives = 3; P.t = 0; P.shield = -Math.PI / 2; P.target = P.shield;
      P.rocks = []; P.spawnT = 1.1; P.flash = 0; P.blockFx = 0;
      for (var i = 0; i < 4; i++) {
        var a = i * A.TAU / 4 + 0.4;
        P.rocks.push({ a: a, dist: 330 + i * 28, size: 10 + i * 2, speed: 55, rot: a, rotV: 1 });
      }
      A.setScore(0); A.setInfo('LIVES ♥♥♥');
    },
    update: function (dt) {
      P.t += dt;
      P.flash = Math.max(0, P.flash - dt * 3);
      P.blockFx = Math.max(0, P.blockFx - dt * 4);
      if (A.keys.KeyA || A.keys.ArrowLeft) P.target -= 2.8 * dt;
      if (A.keys.KeyD || A.keys.ArrowRight) P.target += 2.8 * dt;
      P.shield += adiff(P.target, P.shield) * Math.min(1, dt * 20);

      P.spawnT -= dt;
      if (P.spawnT <= 0) {
        spawnRock();
        if (P.t > 20 && A.chance(0.25)) spawnRock();
        P.spawnT = Math.max(0.34, 0.95 - P.t * 0.012) + A.rand(0, 0.24);
      }

      for (var i = P.rocks.length - 1; i >= 0; i--) {
        var r = P.rocks[i];
        r.dist -= r.speed * dt;
        r.rot += r.rotV * dt;
        var inArc = Math.abs(adiff(r.a, P.shield)) <= P.arc + r.size / P.R;
        if (r.dist <= P.R + r.size * 0.5 && r.dist > P.R - 18 && inArc) {
          P.score += 10; P.blockFx = 1;
          P.rocks.splice(i, 1);
          A.setScore(P.score); A.sfx('pop'); A.buzz(6);
          A.burst(P.cx + Math.cos(r.a) * P.R, P.cy + Math.sin(r.a) * P.R, 14, rgbOf(A.meta.accent), { speed: 3.4, life: 0.55, size: 2.5 });
          continue;
        }
        if (r.dist <= P.core + r.size * 0.55) {
          P.rocks.splice(i, 1);
          coreHit();
          if (A.state !== 'playing') return;
        }
      }

      if (P.t >= 45) {
        P.t = 45;
        A.win({ score: P.score, message: '45 秒守住核心，打碎 ' + P.score / 10 + ' 颗陨石。' });
      }
    },
    draw: function (ctx, clock) {
      var ac = rgbOf(A.meta.accent);
      var bg = ctx.createRadialGradient(P.cx, P.cy, 30, P.cx, P.cy, 560);
      bg.addColorStop(0, 'rgba(34, 8, 28, 0.95)'); bg.addColorStop(0.6, '#0a070f'); bg.addColorStop(1, '#03050a');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, A.W, A.H);
      for (var i = 0; i < 4; i++) {
        ctx.strokeStyle = 'rgba(' + ac + ',' + (0.08 - i * 0.012) + ')'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(P.cx, P.cy, 90 + i * 62, 0, A.TAU); ctx.stroke();
      }

      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.beginPath(); ctx.roundRect(300, 82, 360, 6, 3); ctx.fill();
      ctx.fillStyle = 'rgba(' + ac + ',0.85)';
      ctx.beginPath(); ctx.roundRect(300, 82, 360 * A.clamp(P.t / 45, 0, 1), 6, 3); ctx.fill();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 200, 235, 0.4)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText(Math.ceil(45 - P.t) + 's TO SURVIVE', 480, 66);

      var pulse = 1 + Math.sin(clock * 4) * 0.08;
      ctx.save(); ctx.shadowColor = A.meta.accent; ctx.shadowBlur = 34;
      var cg = ctx.createRadialGradient(P.cx - 6, P.cy - 6, 2, P.cx, P.cy, P.core * pulse);
      cg.addColorStop(0, '#fff2fb'); cg.addColorStop(0.5, 'rgba(255, 150, 220, 0.95)');
      cg.addColorStop(1, 'rgba(' + ac + ',0.18)');
      ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(P.cx, P.cy, P.core * pulse, 0, A.TAU); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(255, 220, 245, 0.28)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(P.cx, P.cy, P.core + 16 + Math.sin(clock * 3) * 5, 0, A.TAU); ctx.stroke();

      ctx.save(); ctx.shadowColor = A.meta.accent; ctx.shadowBlur = 26 + P.blockFx * 20;
      ctx.strokeStyle = 'rgba(255, 235, 250, 0.95)'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(P.cx, P.cy, P.R, P.shield - P.arc, P.shield + P.arc); ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = 'rgba(' + ac + ',0.45)'; ctx.lineWidth = 22;
      ctx.beginPath(); ctx.arc(P.cx, P.cy, P.R, P.shield - P.arc, P.shield + P.arc); ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 245, 252, 0.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(P.cx, P.cy, P.R, P.shield - P.arc, P.shield + P.arc); ctx.stroke();

      for (var r = 0; r < P.rocks.length; r++) {
        var rk = P.rocks[r];
        var rx = P.cx + Math.cos(rk.a) * rk.dist, ry = P.cy + Math.sin(rk.a) * rk.dist;
        ctx.strokeStyle = 'rgba(' + ac + ',0.18)'; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(P.cx + Math.cos(rk.a) * (rk.dist + rk.size * 1.8), P.cy + Math.sin(rk.a) * (rk.dist + rk.size * 1.8));
        ctx.lineTo(rx, ry); ctx.stroke();
        ctx.save(); ctx.translate(rx, ry); ctx.rotate(rk.rot);
        ctx.fillStyle = 'rgba(30, 18, 32, 0.95)'; ctx.strokeStyle = 'rgba(255, 165, 215, 0.8)'; ctx.lineWidth = 2;
        ctx.beginPath();
        for (var k = 0; k < 7; k++) {
          var ka = k / 7 * A.TAU, kr = rk.size * (0.72 + ((k * 37) % 10) / 32);
          if (k === 0) ctx.moveTo(Math.cos(ka) * kr, Math.sin(ka) * kr);
          else ctx.lineTo(Math.cos(ka) * kr, Math.sin(ka) * kr);
        }
        ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      }

      for (var h = 0; h < 3; h++) {
        ctx.fillStyle = h < P.lives ? 'rgba(' + ac + ',0.9)' : 'rgba(255,255,255,0.1)';
        ctx.beginPath(); ctx.arc(452 + h * 22, 560, 5.5, 0, A.TAU); ctx.fill();
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255, 190, 230, ' + (0.22 + Math.sin(clock * 2.8) * 0.05) + ')';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('DRAG AROUND THE CORE TO AIM · A / D', 480, 586);
      ctx.textBaseline = 'alphabetic';

      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 60, 100, ' + (P.flash * 0.20) + ')';
        ctx.fillRect(0, 0, A.W, A.H);
      }
      if (P.blockFx > 0) {
        ctx.fillStyle = 'rgba(255, 190, 235, ' + (P.blockFx * 0.04) + ')';
        ctx.fillRect(0, 0, A.W, A.H);
      }
    },
    onPointerDown: function (x, y) { aimAt(x, y); },
    onPointerMove: function (x, y) { aimAt(x, y); }
  });

  function aimAt(x, y) {
    var dx = x - P.cx, dy = y - P.cy;
    if (Math.hypot(dx, dy) > 22) P.target = Math.atan2(dy, dx);
  }
})();
