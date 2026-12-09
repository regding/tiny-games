/* 020 · REVERSE INVADERS / 反向入侵 — descend through tracer fire to the city. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var Y0 = 112, Y1 = 492, GY = 540;

  function rgbOf(hex) {
    hex = (hex || '#ff4d6d').replace('#', '');
    if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    var n = parseInt(hex, 16);
    return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255);
  }

  function makeTurrets(level) {
    var n = Math.min(7, 2 + level), list = [];
    for (var i = 0; i < n; i++) list.push({ x: 120 + i * (720 / Math.max(1, n - 1)), cd: A.rand(0.7, 1.7) });
    return list;
  }

  function newLevel() {
    P.y = Y0; P.x = 480; P.tx = 480; P.dash = 0;
    P.bullets = []; P.turrets = makeTurrets(P.level); P.invuln = 1.0;
    A.setInfo('LEVEL ' + P.level + ' · LIVES ' + P.lives);
  }

  function hitByBullet() {
    P.lives--; P.invuln = 1.5; P.flash = 1;
    A.shake(16); A.sfx('hit'); A.buzz(60);
    A.burst(P.x, P.y, 20, rgbOf(A.meta.accent), { speed: 4, life: 0.6 });
    if (P.lives <= 0) {
      A.over({ score: P.score, message: '在深度 ' + P.level + ' 层被击落。' });
      return;
    }
    A.setInfo('LEVEL ' + P.level + ' · LIVES ' + P.lives);
  }

  A.create({
    scoreLabel: 'DEPTH',
    init: function () {
      P.level = 1; P.lives = 3; P.score = 0;
      P.x = 480; P.y = Y0; P.tx = 480; P.dash = 0; P.dashCd = 0;
      P.invuln = 1; P.flash = 0; P.bullets = []; P.turrets = makeTurrets(1);
      P.stars = [];
      for (var i = 0; i < 46; i++) P.stars.push({ x: A.rand(960), y: A.rand(70, 470), a: A.rand(0.05, 0.22) });
      A.setScore(0); A.setInfo('LEVEL 1 · LIVES 3');
    },
    update: function (dt) {
      P.flash = Math.max(0, P.flash - dt * 3);
      P.invuln = Math.max(0, P.invuln - dt);
      P.dashCd = Math.max(0, P.dashCd - dt);
      P.dash *= Math.pow(0.06, dt);
      if (A.keys.ArrowLeft || A.keys.KeyA) P.tx -= 330 * dt;
      if (A.keys.ArrowRight || A.keys.KeyD) P.tx += 330 * dt;
      P.tx = A.clamp(P.tx, 44, 916);
      P.x += (P.tx - P.x) * Math.min(1, dt * 13);

      P.y = A.clamp(P.y + (52 + P.level * 7 + P.dash) * dt, Y0, Y1);

      for (var t = 0; t < P.turrets.length; t++) {
        var tur = P.turrets[t];
        tur.cd -= dt;
        if (tur.cd > 0) continue;
        var ang = Math.atan2(P.y - GY + 18, P.x - tur.x) + A.rand(-0.16, 0.16);
        var sp = Math.min(320, 190 + P.level * 14);
        P.bullets.push({ x: tur.x, y: GY - 26, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp });
        tur.cd = Math.max(0.85, 1.9 - P.level * 0.12) + A.rand(0.15, 0.6);
        A.audio.tone(900 + P.level * 40, 0.05, { type: 'square', gain: 0.012 });
      }

      for (var b = P.bullets.length - 1; b >= 0; b--) {
        var bl = P.bullets[b];
        bl.x += bl.vx * dt; bl.y += bl.vy * dt;
        if (bl.y < -30 || bl.x < -30 || bl.x > 990) { P.bullets.splice(b, 1); continue; }
        if (P.invuln <= 0 && A.dist(bl.x, bl.y, P.x, P.y) < 18) {
          P.bullets.splice(b, 1);
          hitByBullet();
          if (A.state !== 'playing') return;
        }
      }

      var prog = A.clamp((P.y - Y0) / (Y1 - Y0), 0, 1);
      P.score = (P.level - 1) * 100 + Math.floor(prog * 100);
      A.setScore(P.score);

      if (P.y >= Y1) {
        P.level++;
        A.sfx('power'); A.buzz(30);
        A.burst(P.x, P.y, 24, '255, 200, 160', { speed: 5, life: 0.7 });
        newLevel();
        A.setScore((P.level - 1) * 100);
      }
    },
    draw: function (ctx, clock) {
      var ac = rgbOf(A.meta.accent);
      var bg = ctx.createLinearGradient(0, 0, 0, A.H);
      bg.addColorStop(0, '#150610'); bg.addColorStop(0.55, '#09070d'); bg.addColorStop(1, '#050509');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, A.W, A.H);

      for (var s = 0; s < P.stars.length; s++) {
        ctx.fillStyle = 'rgba(255, 220, 230, ' + P.stars[s].a + ')';
        ctx.fillRect(P.stars[s].x, P.stars[s].y, 1.6, 1.6);
      }

      for (var i = 0; i < 14; i++) {
        var bw = 44 + (i * 37) % 46, bh = 40 + (i * 53) % 90, bx = i * 70 - 10;
        ctx.fillStyle = 'rgba(255, 90, 120, 0.08)'; ctx.fillRect(bx, GY - bh, bw, bh);
        ctx.strokeStyle = 'rgba(255, 120, 150, 0.14)'; ctx.lineWidth = 1;
        ctx.strokeRect(bx, GY - bh, bw, bh);
        for (var w = 0; w < 3; w++) {
          ctx.fillStyle = 'rgba(255, 200, 180, 0.12)';
          ctx.fillRect(bx + 8 + w * 11, GY - bh + 14 + (i % 3) * 12, 4, 3);
        }
      }
      ctx.strokeStyle = 'rgba(' + ac + ',0.4)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, GY); ctx.lineTo(A.W, GY); ctx.stroke();

      for (var t = 0; t < P.turrets.length; t++) {
        var tu = P.turrets[t];
        ctx.save(); ctx.shadowColor = A.meta.accent; ctx.shadowBlur = 12;
        ctx.fillStyle = 'rgba(255, 90, 120, 0.85)'; ctx.beginPath();
        ctx.moveTo(tu.x - 16, GY); ctx.lineTo(tu.x, GY - 30); ctx.lineTo(tu.x + 16, GY);
        ctx.closePath(); ctx.fill(); ctx.restore();
      }

      for (var b = 0; b < P.bullets.length; b++) {
        var bl = P.bullets[b];
        var m = Math.hypot(bl.vx, bl.vy) || 1;
        ctx.save(); ctx.shadowColor = '#ff8095'; ctx.shadowBlur = 9;
        ctx.strokeStyle = 'rgba(255, 220, 225, 0.9)'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bl.x - bl.vx / m * 12, bl.y - bl.vy / m * 12);
        ctx.lineTo(bl.x, bl.y); ctx.stroke();
        ctx.restore();
      }

      ctx.strokeStyle = 'rgba(' + ac + ',0.14)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(928, Y0); ctx.lineTo(928, Y1); ctx.stroke();
      var prog = A.clamp((P.y - Y0) / (Y1 - Y0), 0, 1);
      ctx.strokeStyle = 'rgba(' + ac + ',0.8)';
      ctx.beginPath(); ctx.moveTo(928, Y0); ctx.lineTo(928, Y0 + (Y1 - Y0) * prog); ctx.stroke();
      ctx.fillStyle = 'rgba(255, 210, 220, 0.75)';
      ctx.beginPath(); ctx.arc(928, Y0 + (Y1 - Y0) * prog, 4, 0, A.TAU); ctx.fill();

      if (P.invuln <= 0 || Math.floor(clock * 20) % 2 === 0) {
        ctx.save(); ctx.translate(P.x, P.y);
        ctx.shadowColor = A.meta.accent; ctx.shadowBlur = 24;
        ctx.fillStyle = '#ffe8ec'; ctx.beginPath();
        ctx.moveTo(0, 18); ctx.lineTo(-15, -10); ctx.lineTo(0, -4); ctx.lineTo(15, -10);
        ctx.closePath(); ctx.fill(); ctx.restore();
        ctx.strokeStyle = 'rgba(' + ac + ',0.6)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(P.x, P.y, 25 + Math.sin(clock * 5) * 2, 0, A.TAU); ctx.stroke();
      }

      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 225, 230, 0.85)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('LEVEL ' + P.level, 58, 54);
      for (var h = 0; h < 3; h++) {
        ctx.fillStyle = h < P.lives ? 'rgba(' + ac + ',0.9)' : 'rgba(255,255,255,0.1)';
        ctx.beginPath(); ctx.arc(60 + h * 18, 76, 4, 0, A.TAU); ctx.fill();
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255, 190, 205, ' + (0.22 + Math.sin(clock * 3) * 0.05) + ')';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('DRAG TO DODGE · TAP TO DASH DOWN', 480, 584);
      ctx.textBaseline = 'alphabetic';

      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 60, 90, ' + (P.flash * 0.2) + ')';
        ctx.fillRect(0, 0, A.W, A.H);
      }
    },
    onPointerDown: function (x) {
      P.tx = x;
      if (P.dashCd <= 0) {
        P.dash = 380; P.dashCd = 0.5;
        A.sfx('jump'); A.buzz(8);
        A.burst(P.x, P.y + 12, 7, '255, 170, 190', { speed: 2, life: 0.35, angle: Math.PI / 2, spread: 1.2 });
      }
    },
    onPointerMove: function (x) { P.tx = x; },
    onKey: function (code, down) {
      if (down && (code === 'Space' || code === 'ArrowDown' || code === 'KeyS') && P.dashCd <= 0) {
        P.dash = 380; P.dashCd = 0.5; A.sfx('jump');
      }
    }
  });
})();
