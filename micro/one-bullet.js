/* 019 · ONE BULLET / 一弹到底 — bank one shot around the room to hit all targets. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var L = 40, R = 920, T = 40, B = 560, TR = 16;
  var BASE = [[300, 156], [660, 156], [480, 262], [258, 326], [702, 326]];

  function rgbOf(hex) {
    hex = (hex || '#ffb347').replace('#', '');
    if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    var n = parseInt(hex, 16);
    return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255);
  }

  function makeTargets() {
    var list = [];
    for (var i = 0; i < 5; i++) {
      list.push({ x: BASE[i][0] + A.rand(-32, 32), y: BASE[i][1] + A.rand(-24, 24), alive: true });
    }
    return list;
  }

  function aimAngle() {
    var dx = P.aimX - P.cx, dy = P.aimY - P.gunY;
    if (dy > -24) dy = -24;
    var a = Math.atan2(dy, dx);
    return A.clamp(a, -Math.PI + 0.13, -0.13);
  }

  function newRoom() {
    P.targets = makeTargets();
    P.hitsThisRoom = 0; P.phase = 'aim'; P.bullet = null; P.bounces = 0;
    P.aimX = P.cx; P.aimY = P.gunY - 210; P.trail = [];
    A.setInfo('ROOM ' + P.room + ' · LIVES ' + P.lives);
  }

  function missShot() {
    P.lives--; P.flash = 1;
    A.shake(15); A.sfx('fail'); A.buzz(50);
    if (P.lives <= 0) {
      A.over({ score: P.score, message: '子弹在第 ' + P.room + ' 间房里用完了。' });
      return;
    }
    newRoom();
  }

  function clearRoom() {
    P.score += 5; P.room++;
    A.setScore(P.score); A.sfx('power'); A.buzz(25);
    A.burst(P.cx, 200, 26, rgbOf(A.meta.accent), { speed: 4, life: 0.8, size: 3 });
    newRoom();
  }

  function fire() {
    if (P.phase !== 'aim') return;
    var a = aimAngle();
    P.phase = 'fly'; P.life = 6; P.bounces = 0;
    P.bullet = { x: P.cx, y: P.gunY - 26, vx: Math.cos(a) * 640, vy: Math.sin(a) * 640 };
    P.trail = []; A.sfx('laser'); A.buzz(12);
  }

  function trace() {
    var x = P.cx, y = P.gunY - 26, a = aimAngle();
    var vx = Math.cos(a), vy = Math.sin(a), pts = [{ x: x, y: y }], bnc = 0;
    for (var i = 0; i < 240; i++) {
      x += vx * 16; y += vy * 16;
      var hit = false;
      if (x < L) { x = L; vx = -vx; hit = true; }
      if (x > R) { x = R; vx = -vx; hit = true; }
      if (y < T) { y = T; vy = -vy; hit = true; }
      if (y > B) { y = B; vy = -vy; hit = true; }
      if (hit && ++bnc > 8) break;
      pts.push({ x: x, y: y });
    }
    return pts;
  }

  A.create({
    scoreLabel: 'SCORE',
    init: function () {
      P.cx = A.W / 2; P.gunY = A.H - 74;
      P.lives = 3; P.score = 0; P.room = 1; P.phase = 'aim';
      P.bullet = null; P.bounces = 0; P.hitsThisRoom = 0; P.dragging = false;
      P.flash = 0; P.trail = []; P.aimX = P.cx; P.aimY = P.gunY - 210;
      P.targets = makeTargets(); P.life = 6;
      A.setScore(0); A.setInfo('ROOM 1 · LIVES 3');
    },
    update: function (dt) {
      P.flash = Math.max(0, P.flash - dt * 3.4);
      if (P.phase !== 'fly' || !P.bullet) return;
      var b = P.bullet;
      var steps = Math.max(1, Math.ceil(Math.hypot(b.vx, b.vy) * dt / 8));
      var sdt = dt / steps;
      for (var s = 0; s < steps; s++) {
        b.x += b.vx * sdt; b.y += b.vy * sdt;
        P.trail.push({ x: b.x, y: b.y });
        if (P.trail.length > 26) P.trail.shift();
        var bounce = false;
        if (b.x < L) { b.x = L; b.vx = -b.vx; bounce = true; }
        if (b.x > R) { b.x = R; b.vx = -b.vx; bounce = true; }
        if (b.y < T) { b.y = T; b.vy = -b.vy; bounce = true; }
        if (b.y > B) { b.y = B; b.vy = -b.vy; bounce = true; }
        if (bounce) {
          P.bounces++;
          A.sfx('tick');
          A.burst(b.x, b.y, 5, '255, 200, 120', { speed: 2, life: 0.3, size: 2 });
          if (P.bounces > 8) { missShot(); return; }
        }
        for (var i = 0; i < P.targets.length; i++) {
          var tg = P.targets[i];
          if (!tg.alive || A.dist(b.x, b.y, tg.x, tg.y) >= TR + 7) continue;
          tg.alive = false; P.hitsThisRoom++; P.score++;
          A.setScore(P.score); A.sfx('coin');
          A.burst(tg.x, tg.y, 18, rgbOf(A.meta.accent), { speed: 4, life: 0.7, size: 3 });
          if (P.hitsThisRoom >= 5) { clearRoom(); return; }
          break;
        }
        P.life -= sdt;
        if (P.life <= 0) { missShot(); return; }
      }
    },
    draw: function (ctx, clock) {
      var ac = rgbOf(A.meta.accent);
      var bg = ctx.createLinearGradient(0, 0, 0, A.H);
      bg.addColorStop(0, '#120d07'); bg.addColorStop(0.6, '#08090e'); bg.addColorStop(1, '#04060a');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, A.W, A.H);

      ctx.strokeStyle = 'rgba(' + ac + ',0.34)'; ctx.lineWidth = 2;
      ctx.strokeRect(L, T, R - L, B - T);
      ctx.strokeStyle = 'rgba(' + ac + ',0.07)'; ctx.lineWidth = 14;
      ctx.strokeRect(L, T, R - L, B - T);
      ctx.lineWidth = 1;
      for (var gx = L + 60; gx < R; gx += 60) {
        ctx.strokeStyle = 'rgba(' + ac + ',0.035)';
        ctx.beginPath(); ctx.moveTo(gx, T); ctx.lineTo(gx, B); ctx.stroke();
      }
      for (var gy = T + 60; gy < B; gy += 60) {
        ctx.beginPath(); ctx.moveTo(L, gy); ctx.lineTo(R, gy); ctx.stroke();
      }

      if (P.phase === 'aim') {
        var pts = trace();
        for (var i = 1; i < pts.length; i += 2) {
          ctx.fillStyle = 'rgba(' + ac + ',' + ((1 - i / pts.length) * (P.dragging ? 0.55 : 0.3)) + ')';
          ctx.beginPath(); ctx.arc(pts[i].x, pts[i].y, 2.4, 0, A.TAU); ctx.fill();
        }
        ctx.strokeStyle = 'rgba(' + ac + ',0.1)';
        ctx.beginPath(); ctx.arc(P.cx, P.gunY, 44 + Math.sin(clock * 4) * 4, 0, A.TAU); ctx.stroke();
      }

      for (var t = 0; t < P.targets.length; t++) {
        var tg = P.targets[t];
        if (!tg.alive) continue;
        ctx.save(); ctx.shadowColor = A.meta.accent; ctx.shadowBlur = 16;
        ctx.strokeStyle = 'rgba(255, 220, 160, 0.9)'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(tg.x, tg.y, TR, 0, A.TAU); ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = 'rgba(' + ac + ',0.28)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(tg.x, tg.y, TR + 7, 0, A.TAU); ctx.stroke();
        ctx.fillStyle = 'rgba(255, 235, 190, 0.85)';
        ctx.beginPath(); ctx.arc(tg.x, tg.y, 4, 0, A.TAU); ctx.fill();
      }

      for (var k = 0; k < P.trail.length; k++) {
        var tr = P.trail[k];
        ctx.fillStyle = 'rgba(' + ac + ',' + (k / P.trail.length * 0.32) + ')';
        ctx.beginPath(); ctx.arc(tr.x, tr.y, 2 + k / P.trail.length * 4, 0, A.TAU); ctx.fill();
      }
      if (P.bullet) {
        ctx.save(); ctx.shadowColor = '#ffd28a'; ctx.shadowBlur = 22;
        ctx.fillStyle = '#fff4d8'; ctx.beginPath(); ctx.arc(P.bullet.x, P.bullet.y, 6.5, 0, A.TAU); ctx.fill();
        ctx.restore();
      }

      var ang = aimAngle();
      ctx.save(); ctx.translate(P.cx, P.gunY); ctx.rotate(ang + Math.PI / 2);
      ctx.fillStyle = 'rgba(' + ac + ',0.32)'; ctx.strokeStyle = 'rgba(255, 220, 160, 0.8)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(-7, -34, 14, 36, 4); ctx.fill(); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = 'rgba(' + ac + ',0.5)'; ctx.beginPath(); ctx.arc(P.cx, P.gunY, 15, 0, A.TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255, 240, 210, 0.9)'; ctx.beginPath(); ctx.arc(P.cx, P.gunY, 6, 0, A.TAU); ctx.fill();

      for (var b = 0; b < 8; b++) {
        ctx.fillStyle = b < 8 - P.bounces ? 'rgba(' + ac + ',0.7)' : 'rgba(255,255,255,0.08)';
        ctx.beginPath(); ctx.arc(816 + b * 15, 584, 3.5, 0, A.TAU); ctx.fill();
      }
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(' + ac + ',0.35)'; ctx.font = '8px "Cascadia Code", Consolas, monospace';
      ctx.fillText('BOUNCES', 806, 584);
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255, 230, 190, 0.8)'; ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('ROOM ' + P.room, 58, 62);
      for (var h = 0; h < 3; h++) {
        ctx.fillStyle = h < P.lives ? 'rgba(' + ac + ',0.9)' : 'rgba(255,255,255,0.1)';
        ctx.beginPath(); ctx.arc(60 + h * 18, 82, 4, 0, A.TAU); ctx.fill();
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255, 225, 175, ' + (0.22 + Math.sin(clock * 2.6) * 0.05) + ')';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText(P.phase === 'aim' ? 'DRAG TO AIM · RELEASE TO FIRE' : 'RICOCHET', 480, 584);
      ctx.textBaseline = 'alphabetic';
      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 60, 80, ' + (P.flash * 0.16) + ')';
        ctx.fillRect(0, 0, A.W, A.H);
      }
    },
    onPointerDown: function (x, y) {
      if (P.phase !== 'aim') return;
      P.dragging = true; P.aimX = x; P.aimY = y;
    },
    onPointerMove: function (x, y) { if (P.dragging) { P.aimX = x; P.aimY = y; } },
    onPointerUp: function (x, y) {
      if (!P.dragging) return;
      P.dragging = false; P.aimX = x; P.aimY = y; fire();
    }
  });
})();
