/* 017 · ORBIT BREAKER / 环轨打砖 — breakout on the inside of a circular arena. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};

  function rgbOf(hex) {
    hex = (hex || '#4dd6ff').replace('#', '');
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

  function resetBall() {
    var a = -Math.PI / 2 + A.rand(-0.9, 0.9);
    P.ball = { x: P.cx, y: P.cy, vx: Math.cos(a) * P.speed, vy: Math.sin(a) * P.speed };
    P.trail = []; P.cool = 0.25;
  }

  function buildBricks() {
    var list = [];
    for (var ri = 0; ri < 3; ri++) {
      var r = 120 + ri * 55;
      var span = A.TAU / 8;
      for (var k = 0; k < 8; k++) {
        var a0 = ri * 0.27 + k * span + 0.04;
        list.push({ r: r, a0: a0, a1: a0 + span * 0.7 });
      }
    }
    P.bricks = list;
  }

  function winRoom() {
    P.score += P.balls * 50;
    A.setScore(P.score);
    A.win({ score: P.score, message: '环轨清空，剩余 ' + P.balls + ' 颗球全数兑现。' });
  }

  function loseBall() {
    P.balls--; P.flash = 1; A.shake(15); A.sfx('fail'); A.buzz(50);
    A.burst(P.ball.x, P.ball.y, 18, '255, 120, 120', { speed: 4, life: 0.6 });
    if (P.balls <= 0) {
      A.over({ score: P.score, message: '三颗球都用完了，环轨仍有余砖。' });
      return;
    }
    A.setInfo('BALLS ' + P.balls);
    resetBall();
  }

  A.create({
    scoreLabel: 'PTS',
    init: function () {
      P.cx = A.W / 2; P.cy = A.H / 2; P.R = 290; P.speed = 330;
      P.score = 0; P.balls = 3; P.pa = Math.PI / 2; P.targetA = P.pa;
      P.flash = 0; P.cool = 0; P.bricks = []; P.trail = [];
      buildBricks(); resetBall();
      A.setScore(0); A.setInfo('BALLS 3');
    },
    update: function (dt) {
      P.flash = Math.max(0, P.flash - dt * 3.2);
      P.cool = Math.max(0, P.cool - dt);
      if (A.keys.KeyA || A.keys.ArrowLeft) P.targetA -= 2.6 * dt;
      if (A.keys.KeyD || A.keys.ArrowRight) P.targetA += 2.6 * dt;
      P.pa += adiff(P.targetA, P.pa) * Math.min(1, dt * 18);

      var b = P.ball;
      b.x += b.vx * dt; b.y += b.vy * dt;
      P.trail.push({ x: b.x, y: b.y });
      if (P.trail.length > 18) P.trail.shift();

      var dx = b.x - P.cx;
      var dy = b.y - P.cy;
      var d = Math.hypot(dx, dy);
      var a = Math.atan2(dy, dx);

      if (P.cool <= 0) {
        for (var i = P.bricks.length - 1; i >= 0; i--) {
          var br = P.bricks[i];
          if (Math.abs(d - br.r) > 11) continue;
          if (Math.abs(adiff(a, (br.a0 + br.a1) / 2)) > (br.a1 - br.a0) / 2) continue;
          var nx = dx / (d || 1);
          var ny = dy / (d || 1);
          var dot = b.vx * nx + b.vy * ny;
          b.vx -= 2 * dot * nx; b.vy -= 2 * dot * ny;
          P.bricks.splice(i, 1);
          P.score += 10; P.cool = 0.06;
          A.setScore(P.score); A.sfx('pop');
          A.burst(P.cx + Math.cos(a) * br.r, P.cy + Math.sin(a) * br.r, 10, rgbOf(A.meta.accent), { speed: 3, life: 0.5, size: 2.5 });
          if (P.bricks.length === 0) { winRoom(); return; }
          break;
        }
      }

      if (d > P.R - 8) {
        var diff = adiff(a, P.pa);
        if (Math.abs(diff) <= 0.38) {
          var wx = dx / (d || 1);
          var wy = dy / (d || 1);
          var wdot = b.vx * wx + b.vy * wy;
          b.vx -= 2 * wdot * wx; b.vy -= 2 * wdot * wy;
          var na = Math.atan2(b.vy, b.vx) + diff * 0.6;
          b.vx = Math.cos(na) * P.speed; b.vy = Math.sin(na) * P.speed;
          b.x = P.cx + wx * (P.R - 12); b.y = P.cy + wy * (P.R - 12);
          A.sfx('click'); A.buzz(5);
          A.burst(b.x, b.y, 6, rgbOf(A.meta.accent), { speed: 2, life: 0.35, size: 2 });
        } else {
          loseBall(); return;
        }
      }
    },
    draw: function (ctx, clock) {
      var ac = rgbOf(A.meta.accent);
      var bg = ctx.createRadialGradient(P.cx, P.cy, 40, P.cx, P.cy, 520);
      bg.addColorStop(0, 'rgba(5, 22, 38, 0.95)'); bg.addColorStop(0.7, '#040a12'); bg.addColorStop(1, '#02060a');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, A.W, A.H);

      ctx.strokeStyle = 'rgba(' + ac + ',0.16)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(P.cx, P.cy, P.R, 0, A.TAU); ctx.stroke();
      ctx.strokeStyle = 'rgba(' + ac + ',0.35)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(P.cx, P.cy, P.R, 0, A.TAU); ctx.stroke();
      var rings = [120, 175, 230];
      ctx.strokeStyle = 'rgba(' + ac + ',0.07)'; ctx.lineWidth = 1;
      for (var r = 0; r < 3; r++) {
        ctx.beginPath(); ctx.arc(P.cx, P.cy, rings[r], 0, A.TAU); ctx.stroke();
      }
      for (var s = 0; s < 12; s++) {
        var sa = s * A.TAU / 12;
        ctx.strokeStyle = 'rgba(' + ac + ',0.05)';
        ctx.beginPath();
        ctx.moveTo(P.cx + Math.cos(sa) * 60, P.cy + Math.sin(sa) * 60);
        ctx.lineTo(P.cx + Math.cos(sa) * P.R, P.cy + Math.sin(sa) * P.R);
        ctx.stroke();
      }

      for (var i = 0; i < P.bricks.length; i++) {
        var br = P.bricks[i];
        ctx.save(); ctx.shadowColor = A.meta.accent; ctx.shadowBlur = 8;
        ctx.strokeStyle = 'rgba(' + ac + ',' + (0.38 + (br.r - 120) / 220 * 0.4) + ')'; ctx.lineWidth = 10;
        ctx.beginPath(); ctx.arc(P.cx, P.cy, br.r, br.a0, br.a1); ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = 'rgba(235, 252, 255, 0.65)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(P.cx, P.cy, br.r, br.a0 + 0.03, br.a1 - 0.03); ctx.stroke();
      }

      ctx.save(); ctx.shadowColor = A.meta.accent; ctx.shadowBlur = 24;
      ctx.strokeStyle = 'rgba(230, 252, 255, 0.95)'; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.arc(P.cx, P.cy, P.R - 10, P.pa - 0.38, P.pa + 0.38); ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = 'rgba(' + ac + ',0.5)'; ctx.lineWidth = 20;
      ctx.beginPath(); ctx.arc(P.cx, P.cy, P.R - 10, P.pa - 0.38, P.pa + 0.38); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(P.cx, P.cy, P.R - 10, P.pa - 0.38, P.pa + 0.38); ctx.stroke();

      for (var t = 0; t < P.trail.length; t++) {
        var tr = P.trail[t];
        var la = t / P.trail.length;
        ctx.fillStyle = 'rgba(' + ac + ',' + (la * 0.22) + ')';
        ctx.beginPath(); ctx.arc(tr.x, tr.y, 2 + la * 5, 0, A.TAU); ctx.fill();
      }
      ctx.save(); ctx.shadowColor = A.meta.accent; ctx.shadowBlur = 22;
      ctx.fillStyle = '#f2fdff'; ctx.beginPath(); ctx.arc(P.ball.x, P.ball.y, 7, 0, A.TAU); ctx.fill();
      ctx.restore();

      for (var k = 0; k < 3; k++) {
        ctx.fillStyle = k < P.balls ? 'rgba(' + ac + ',0.9)' : 'rgba(255,255,255,0.1)';
        ctx.beginPath(); ctx.arc(452 + k * 24, 560, 6, 0, A.TAU); ctx.fill();
      }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(180, 240, 255, ' + (0.22 + Math.sin(clock * 2.4) * 0.05) + ')';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('DRAG TO ROTATE THE ARC · A / D', 480, 586);
      ctx.textBaseline = 'alphabetic';

      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 60, 80, ' + (P.flash * 0.15) + ')';
        ctx.fillRect(0, 0, A.W, A.H);
      }
    },
    onPointerDown: function (x, y) {
      var dx = x - P.cx;
      var dy = y - P.cy;
      if (Math.hypot(dx, dy) > 24) P.targetA = Math.atan2(dy, dx);
    },
    onPointerMove: function (x, y) {
      var dx = x - P.cx;
      var dy = y - P.cy;
      if (A.pointer.down && Math.hypot(dx, dy) > 24) P.targetA = Math.atan2(dy, dx);
    }
  });
})();
