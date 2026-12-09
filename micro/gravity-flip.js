/* 018 · GRAVITY FLIP / 重力翻转 — tap to flip between floor and ceiling in a tunnel. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var TOP = 118;
  var BOT = 482;
  var PX = 232;
  var R = 17;

  function rgbOf(hex) {
    hex = (hex || '#b28dff').replace('#', '');
    if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    var n = parseInt(hex, 16);
    return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255);
  }

  function surfaceY(side) { return side > 0 ? BOT - R : TOP + R; }

  function flip() {
    if (A.state !== 'playing') return;
    P.side = -P.side;
    P.flipFx = 1;
    P.targetY = surfaceY(P.side);
    A.sfx('jump'); A.buzz(8);
    A.burst(PX, P.y, 10, rgbOf(A.meta.accent), { speed: 2.6, life: 0.45, size: 2 });
  }

  function die() {
    if (A.state !== 'playing') return;
    P.flash = 1; A.shake(22); A.sfx('fail'); A.buzz(90);
    A.burst(PX, P.y, 30, '255, 110, 150', { speed: 6, life: 0.9 });
    A.over({ score: P.scoreNow, message: '在第 ' + Math.floor(P.dist / 10) + ' 米处撞上障碍。' });
  }

  A.create({
    scoreLabel: 'SCORE',
    init: function () {
      P.side = 1; P.y = surfaceY(1); P.targetY = P.y;
      P.dist = 0; P.t = 0; P.speed = 300; P.orbs = 0; P.scoreNow = 0;
      P.obstacles = []; P.pickups = []; P.trail = [];
      P.spawnT = 0.9; P.orbT = 1.7; P.flipFx = 0; P.flash = 0;
      P.obstacles.push({ x: 700, side: 1, type: 'spike' });
      P.obstacles.push({ x: 910, side: -1, type: 'block' });
      P.pickups.push({ x: 520, y: 300, taken: false });
      A.setScore(0); A.setInfo('ORBS 0');
    },
    update: function (dt) {
      P.t += dt;
      P.speed = 300 + Math.min(250, P.t * 9);
      P.dist += P.speed * dt;
      P.flipFx = Math.max(0, P.flipFx - dt * 3.2);
      P.flash = Math.max(0, P.flash - dt * 3);
      P.y += (P.targetY - P.y) * Math.min(1, dt * 16);
      P.trail.push({ x: PX, y: P.y });
      if (P.trail.length > 14) P.trail.shift();

      P.spawnT -= dt;
      if (P.spawnT <= 0) {
        P.obstacles.push({ x: A.W + 30, side: A.chance(0.5) ? 1 : -1, type: A.chance(0.45) ? 'block' : 'spike' });
        P.spawnT = A.rand(0.7, 1.1);
      }
      P.orbT -= dt;
      if (P.orbT <= 0) {
        P.pickups.push({ x: A.W + 30, y: A.rand(TOP + 55, BOT - 55), taken: false });
        P.orbT = A.rand(1.3, 2.2);
      }

      for (var i = P.obstacles.length - 1; i >= 0; i--) {
        var o = P.obstacles[i];
        o.x -= P.speed * dt;
        if (o.x < -50) { P.obstacles.splice(i, 1); continue; }
        if (o.side === P.side && Math.abs(o.x - PX) < 27 && Math.abs(P.y - surfaceY(P.side)) < 34) { die(); return; }
      }

      for (var j = P.pickups.length - 1; j >= 0; j--) {
        var p = P.pickups[j];
        p.x -= P.speed * dt;
        if (p.x < -40) { P.pickups.splice(j, 1); continue; }
        if (!p.taken && A.dist(PX, P.y, p.x, p.y) < R + 16) {
          p.taken = true; P.orbs++;
          A.sfx('coin'); A.buzz(8);
          A.burst(p.x, p.y, 12, '255, 235, 160', { speed: 3, life: 0.5, size: 2.5 });
          P.pickups.splice(j, 1);
        }
      }

      P.scoreNow = Math.floor(P.dist / 10) + P.orbs * 5;
      A.setScore(P.scoreNow);
      A.setInfo('ORBS ' + P.orbs);
    },
    draw: function (ctx, clock) {
      var ac = rgbOf(A.meta.accent);
      var bg = ctx.createLinearGradient(0, 0, 0, A.H);
      bg.addColorStop(0, '#0c0716'); bg.addColorStop(0.5, '#06070f'); bg.addColorStop(1, '#030509');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, A.W, A.H);
      var off = A.state === 'playing' ? P.dist % 120 : (clock * 50) % 120;

      for (var i = -1; i < 10; i++) {
        var x = i * 120 - off;
        ctx.strokeStyle = 'rgba(' + ac + ',0.05)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x, TOP); ctx.lineTo(x - 60, BOT); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x, BOT); ctx.lineTo(x - 60, TOP); ctx.stroke();
      }
      for (var s = 0; s < 5; s++) {
        var sy = TOP + 52 + s * 62;
        ctx.strokeStyle = 'rgba(' + ac + ',0.035)';
        ctx.beginPath(); ctx.moveTo(0, sy); ctx.lineTo(A.W, sy); ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(' + ac + ',0.7)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, TOP - 2); ctx.lineTo(A.W, TOP - 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, BOT + 2); ctx.lineTo(A.W, BOT + 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(' + ac + ',0.14)'; ctx.lineWidth = 16;
      ctx.beginPath(); ctx.moveTo(0, TOP - 2); ctx.lineTo(A.W, TOP - 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, BOT + 2); ctx.lineTo(A.W, BOT + 2); ctx.stroke();
      for (var k = 0; k < 10; k++) {
        var wx = k * 110 - off;
        ctx.strokeStyle = 'rgba(' + ac + ',0.18)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(wx, TOP); ctx.lineTo(wx + 18, TOP + 16); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(wx, BOT); ctx.lineTo(wx + 18, BOT - 16); ctx.stroke();
      }

      var dir = P.side < 0 ? -1 : 1;
      for (var a = 0; a < 3; a++) {
        var ax = 780 + a * 46;
        ctx.strokeStyle = 'rgba(' + ac + ',' + (0.16 + P.flipFx * 0.4) + ')'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ax, 300 - 14 * dir); ctx.lineTo(ax, 300 + 14 * dir);
        ctx.moveTo(ax - 6, 300 + 7 * dir); ctx.lineTo(ax, 300 + 14 * dir); ctx.lineTo(ax + 6, 300 + 7 * dir);
        ctx.stroke();
      }

      for (var o = 0; o < P.obstacles.length; o++) {
        var ob = P.obstacles[o];
        var sy2 = ob.side > 0 ? BOT : TOP;
        var h = ob.type === 'spike' ? 40 : 54;
        ctx.save(); ctx.shadowColor = 'rgb(255, 90, 130)'; ctx.shadowBlur = 14;
        ctx.fillStyle = 'rgba(255, 95, 130, 0.22)'; ctx.strokeStyle = 'rgba(255, 140, 170, 0.9)'; ctx.lineWidth = 2;
        if (ob.type === 'spike') {
          ctx.beginPath();
          ctx.moveTo(ob.x - 18, sy2); ctx.lineTo(ob.x, sy2 - ob.side * h); ctx.lineTo(ob.x + 18, sy2);
          ctx.closePath(); ctx.fill(); ctx.stroke();
        } else {
          ctx.beginPath(); ctx.roundRect(ob.x - 16, ob.side > 0 ? sy2 - h : sy2, 32, h, 4); ctx.fill(); ctx.stroke();
        }
        ctx.restore();
      }

      for (var p = 0; p < P.pickups.length; p++) {
        var pk = P.pickups[p];
        var pr = 8 + Math.sin(clock * 5 + p) * 1.5;
        ctx.save(); ctx.shadowColor = '#ffeaa0'; ctx.shadowBlur = 20;
        ctx.fillStyle = 'rgba(255, 238, 170, 0.95)';
        ctx.beginPath(); ctx.arc(pk.x, pk.y, pr, 0, A.TAU); ctx.fill();
        ctx.restore();
        ctx.strokeStyle = 'rgba(255, 240, 180, 0.3)';
        ctx.beginPath(); ctx.arc(pk.x, pk.y, pr + 7, 0, A.TAU); ctx.stroke();
      }

      for (var t = 0; t < P.trail.length; t++) {
        var tr = P.trail[t];
        ctx.fillStyle = 'rgba(' + ac + ',' + (t / P.trail.length * 0.24) + ')';
        ctx.beginPath(); ctx.arc(tr.x - (P.trail.length - t) * 6, tr.y, 5 + t * 0.3, 0, A.TAU); ctx.fill();
      }
      ctx.save(); ctx.shadowColor = A.meta.accent; ctx.shadowBlur = 28 + P.flipFx * 16;
      ctx.fillStyle = '#f0e8ff'; ctx.beginPath(); ctx.arc(PX, P.y, R, 0, A.TAU); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(' + ac + ',' + (0.4 + P.flipFx * 0.4) + ')'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(PX, P.y, R + 8, 0, A.TAU); ctx.stroke();

      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(230, 220, 255, 0.9)';
      ctx.font = '600 32px "Cascadia Code", Consolas, monospace';
      ctx.fillText(Math.floor(P.dist / 10) + 'm', 60, 50);
      ctx.fillStyle = 'rgba(' + ac + ',0.45)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('DEPTH · ORBS ' + P.orbs, 61, 76);
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(210, 190, 255, ' + (0.22 + Math.sin(clock * 3) * 0.05) + ')';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TAP TO FLIP GRAVITY', 480, 574);
      ctx.textBaseline = 'alphabetic';

      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 60, 90, ' + (P.flash * 0.2) + ')';
        ctx.fillRect(0, 0, A.W, A.H);
      }
      if (P.flipFx > 0) {
        ctx.fillStyle = 'rgba(' + ac + ',' + (P.flipFx * 0.06) + ')';
        ctx.fillRect(0, 0, A.W, A.H);
      }
    },
    onPointerDown: function () { flip(); },
    onKey: function (code, down) {
      if (down && (code === 'Space' || code === 'ArrowUp' || code === 'KeyW')) flip();
    }
  });
})();
