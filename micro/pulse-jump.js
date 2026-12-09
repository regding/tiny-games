/* 016 · PULSE JUMP / 脉冲跳跃 — one-button runner; tap to clear pulse barriers. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var GY = 468;
  var PX = 214;
  var R = 16;

  function rgbOf(hex) {
    hex = (hex || '#5ef2c0').replace('#', '');
    if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    var n = parseInt(hex, 16);
    return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255);
  }

  function doJump() {
    P.vy = -750; P.h = Math.max(P.h, 0.1); P.coyote = 0; P.jumpFx = 1;
    A.sfx('jump');
    A.burst(PX, GY - R, 6, rgbOf(A.meta.accent), { speed: 2, life: 0.35, size: 2, angle: Math.PI / 2, spread: 1.4 });
  }

  function jump() {
    if (A.state !== 'playing') return;
    if (P.h <= 0.6 || P.coyote > 0) doJump();
    else P.jumpBuf = 0.12;
  }

  function die(b) {
    if (A.state !== 'playing') return;
    P.flash = 1; A.shake(22); A.sfx('fail'); A.buzz(90);
    A.burst(PX, GY - R - P.h, 30, '255, 120, 150', { speed: 6, life: 0.9, gravity: 300 });
    A.burst(b.x + 12, GY - b.h, 16, rgbOf(A.meta.accent), { speed: 4, life: 0.6 });
    A.over({ score: Math.floor(P.dist / 12), message: '撞上第 ' + (P.cleared + 1) + ' 道脉冲。' });
  }

  A.create({
    scoreLabel: 'METRES',
    init: function () {
      P.h = 0; P.vy = 0; P.coyote = 0; P.dist = 0; P.t = 0;
      P.speed = 280; P.spawnT = 0.9; P.barriers = []; P.trail = [];
      P.cleared = 0; P.flash = 0; P.jumpFx = 0; P.jumpBuf = 0;
      P.barriers.push({ x: 690, h: 58 }, { x: 950, h: 76 });
      A.setScore(0); A.setInfo('DIST 0 m');
    },
    update: function (dt) {
      P.t += dt;
      P.speed = 280 + Math.min(280, P.t * 11);
      P.dist += P.speed * dt;
      P.flash = Math.max(0, P.flash - dt * 3);
      P.jumpFx = Math.max(0, P.jumpFx - dt * 4);
      P.coyote = Math.max(0, P.coyote - dt);
      P.jumpBuf = Math.max(0, P.jumpBuf - dt);
      if (P.h <= 0.05) P.coyote = 0.1;

      P.vy += 2100 * dt;
      P.h -= P.vy * dt;
      if (P.h <= 0) {
        P.h = 0; P.vy = 0; P.coyote = 0.1;
        if (P.jumpBuf > 0) { P.jumpBuf = 0; doJump(); }
      }

      P.trail.push({ x: PX, y: GY - R - P.h, life: 1 });
      if (P.trail.length > 16) P.trail.shift();
      for (var i = 0; i < P.trail.length; i++) P.trail[i].life -= dt * 3;

      P.spawnT -= dt;
      if (P.spawnT <= 0) {
        var maxH = Math.min(104, 54 + P.t * 1.5);
        P.barriers.push({ x: A.W + 40, h: A.rand(34, maxH) });
        P.spawnT = A.rand(0.78, 1.08);
      }

      for (var j = P.barriers.length - 1; j >= 0; j--) {
        var b = P.barriers[j];
        b.x -= P.speed * dt;
        if (b.x < -60) { P.barriers.splice(j, 1); P.cleared++; continue; }
        if (b.x + 24 > PX - R + 4 && b.x < PX + R - 4 && P.h < b.h - 7) { die(b); return; }
      }

      A.setScore(Math.floor(P.dist / 12));
      A.setInfo('DIST ' + Math.floor(P.dist / 12) + ' m');
    },
    draw: function (ctx, clock) {
      var ac = rgbOf(A.meta.accent);
      var bg = ctx.createLinearGradient(0, 0, 0, A.H);
      bg.addColorStop(0, '#04110f'); bg.addColorStop(0.6, '#050a0d'); bg.addColorStop(1, '#020508');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, A.W, A.H);

      var off = A.state === 'playing' ? P.dist % 150 : (clock * 60) % 150;
      for (var i = -1; i < 9; i++) {
        var x = i * 150 - off;
        ctx.fillStyle = 'rgba(' + ac + ',0.035)'; ctx.fillRect(x, 90, 60, GY - 90);
        ctx.strokeStyle = 'rgba(' + ac + ',0.11)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x, 90); ctx.lineTo(x, GY); ctx.stroke();
      }
      for (var s = 0; s < 34; s++) {
        var sx = (s * 137 + 40 - off * 0.35) % 960;
        if (sx < 0) sx += 960;
        ctx.fillStyle = 'rgba(180, 255, 235, ' + (0.05 + (s % 4) * 0.03) + ')';
        ctx.fillRect(sx, 60 + (s * 53) % 250, 2, 2);
      }

      ctx.strokeStyle = 'rgba(' + ac + ',0.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, GY); ctx.lineTo(A.W, GY); ctx.stroke();
      ctx.strokeStyle = 'rgba(' + ac + ',0.1)'; ctx.lineWidth = 14; ctx.stroke();
      for (var g = -1; g < 12; g++) {
        var gx = g * 90 - off * 0.6;
        ctx.strokeStyle = 'rgba(' + ac + ',0.08)'; ctx.beginPath();
        ctx.moveTo(gx, GY + 2); ctx.lineTo(gx + 34, GY + 26); ctx.stroke();
      }

      for (var b = 0; b < P.barriers.length; b++) {
        var bar = P.barriers[b];
        var bt = GY - bar.h;
        ctx.save(); ctx.shadowColor = 'rgb(255, 90, 120)'; ctx.shadowBlur = 14;
        ctx.fillStyle = 'rgba(255, 95, 125, 0.22)'; ctx.fillRect(bar.x, bt, 24, bar.h);
        ctx.strokeStyle = 'rgba(255, 130, 155, 0.85)'; ctx.lineWidth = 2;
        ctx.strokeRect(bar.x, bt, 24, bar.h);
        ctx.restore();
        ctx.strokeStyle = 'rgba(255, 200, 215, 0.6)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(bar.x + 4, bt + 8); ctx.lineTo(bar.x + 20, bt + 8); ctx.stroke();
      }

      for (var t = 0; t < P.trail.length; t++) {
        var tr = P.trail[t];
        ctx.fillStyle = 'rgba(' + ac + ',' + Math.max(0, tr.life * 0.22) + ')';
        ctx.beginPath(); ctx.arc(tr.x - (P.trail.length - t) * 5, tr.y, 6 + t * 0.25, 0, A.TAU); ctx.fill();
      }

      var py = GY - R - P.h;
      ctx.save(); ctx.shadowColor = A.meta.accent; ctx.shadowBlur = 26 + P.jumpFx * 18;
      ctx.fillStyle = '#dfffee'; ctx.beginPath(); ctx.arc(PX, py, R, 0, A.TAU); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(' + ac + ',' + (0.25 + P.jumpFx * 0.5) + ')'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(PX, py, R + 7 + Math.sin(clock * 6) * 2, 0, A.TAU); ctx.stroke();

      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath();
      ctx.ellipse(PX, GY + 2, 15 - P.h * 0.04, 4, 0, 0, A.TAU); ctx.fill();

      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(210, 255, 240, 0.9)';
      ctx.font = '600 34px "Cascadia Code", Consolas, monospace';
      ctx.fillText(Math.floor(P.dist / 12) + 'm', 60, 54);
      ctx.fillStyle = 'rgba(' + ac + ',0.45)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('DISTANCE', 61, 80);
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(160, 255, 225, ' + (0.22 + Math.sin(clock * 3) * 0.05) + ')';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TAP / SPACE TO JUMP', 480, 566);
      ctx.textBaseline = 'alphabetic';

      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 60, 90, ' + (P.flash * 0.2) + ')';
        ctx.fillRect(0, 0, A.W, A.H);
      }
    },
    onPointerDown: function () { jump(); },
    onKey: function (code, down) {
      if (down && (code === 'Space' || code === 'ArrowUp' || code === 'KeyW')) jump();
    }
  });
})();
