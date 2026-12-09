/* 014 · BALANCE BEAM / 平衡木 — hold a side to tilt the beam and keep the ball on. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};

  function rgbOf(hex) {
    hex = (hex || '#ffc46a').replace('#', '');
    if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    var n = parseInt(hex, 16);
    return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255);
  }

  function ballPos() {
    var len = P.half * P.s;
    return { x: P.cx + Math.cos(P.angle) * len, y: P.cy + Math.sin(P.angle) * len - 20 };
  }

  function finish(win) {
    var sec = Math.round(P.t * 10) / 10;
    A.setScore(sec);
    if (win) A.win({ score: sec, message: '30 秒，一步没掉。' });
    else A.over({ score: sec, message: '球从' + (P.s < 0 ? '左' : '右') + '端滚下去了。' });
  }

  A.create({
    scoreLabel: 'SECONDS',
    init: function () {
      P.cx = A.W / 2; P.cy = A.H / 2 + 30; P.half = 330;
      P.angle = 0; P.angVel = 0; P.s = 0; P.sv = 0;
      P.wind = 0; P.windTgt = 0; P.windT = 2.2;
      P.t = 0; P.hold = 0; P.done = false; P.flash = 0;
      A.setScore(0); A.setInfo('HOLD LEFT / RIGHT');
    },
    update: function (dt) {
      if (P.done) return;
      P.t += dt;
      P.flash = Math.max(0, P.flash - dt * 3);

      var dir = P.hold;
      if (A.keys.KeyA || A.keys.ArrowLeft) dir = -1;
      if (A.keys.KeyD || A.keys.ArrowRight) dir = 1;
      if (dir) P.angVel += dir * 2.4 * dt;
      else P.angVel += -P.angle * 5.0 * dt;
      P.angVel *= Math.pow(0.10, dt);
      P.angVel = A.clamp(P.angVel, -2.4, 2.4);
      P.angle += P.angVel * dt;
      if (P.angle > 0.26) { P.angle = 0.26; P.angVel = Math.min(0, P.angVel); }
      if (P.angle < -0.26) { P.angle = -0.26; P.angVel = Math.max(0, P.angVel); }

      P.windT -= dt;
      if (P.windT <= 0) {
        P.windTgt = (A.chance(0.5) ? -1 : 1) * A.rand(0.45, 1);
        P.windT = A.rand(2.4, 4.2);
      }
      P.wind += (P.windTgt - P.wind) * Math.min(1, dt * 0.9);

      P.sv += (Math.sin(P.angle) * 3.0 + P.wind * 0.7) * dt;
      P.sv *= Math.pow(0.18, dt);
      P.s += P.sv * dt;
      A.setScore(Math.round(P.t * 10) / 10);

      if (Math.abs(P.s) > 1.02) {
        P.done = true; P.flash = 1;
        A.shake(20); A.sfx('fail'); A.buzz(80);
        var b = ballPos();
        A.burst(b.x, b.y, 24, rgbOf(A.meta.accent), { speed: 5, life: 0.8 });
        finish(false); return;
      }
      if (P.t >= 30) {
        P.t = 30; P.done = true; A.sfx('win'); finish(true);
      }
    },
    draw: function (ctx, clock) {
      var ac = rgbOf(A.meta.accent);
      var bg = ctx.createLinearGradient(0, 0, 0, A.H);
      bg.addColorStop(0, '#141007'); bg.addColorStop(0.55, '#0a0908'); bg.addColorStop(1, '#040508');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, A.W, A.H);
      ctx.strokeStyle = 'rgba(' + ac + ',0.05)'; ctx.lineWidth = 1;
      for (var gx = 60; gx < A.W; gx += 80) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, A.H); ctx.stroke();
      }

      var prog = A.clamp(P.t / 30, 0, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.beginPath(); ctx.roundRect(240, 78, 480, 7, 3.5); ctx.fill();
      ctx.fillStyle = 'rgba(' + ac + ',0.85)';
      ctx.beginPath(); ctx.roundRect(240, 78, 480 * prog, 7, 3.5); ctx.fill();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 224, 180, 0.45)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('30 SECOND SURVIVAL', 480, 62);

      var strength = Math.abs(P.wind);
      var wdir = P.wind < 0 ? -1 : 1;
      for (var w = 0; w < 3; w++) {
        var wx = 480 + wdir * (150 + w * 58) - (wdir < 0 ? 0 : 34);
        ctx.strokeStyle = 'rgba(' + ac + ',' + Math.max(0.04, 0.12 + strength * 0.35 - w * 0.05) + ')';
        ctx.lineWidth = 3; ctx.beginPath();
        ctx.moveTo(wx - 18 * wdir, 168); ctx.lineTo(wx + 18 * wdir, 180); ctx.lineTo(wx - 18 * wdir, 192);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(' + ac + ',0.4)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('WIND ' + (P.wind < 0 ? '◀' : '▶') + ' ' + strength.toFixed(1), 480, 208);

      ctx.fillStyle = 'rgba(' + ac + ',0.14)'; ctx.beginPath();
      ctx.moveTo(P.cx - 42, P.cy + 78); ctx.lineTo(P.cx + 42, P.cy + 78); ctx.lineTo(P.cx, P.cy);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(' + ac + ',0.35)'; ctx.lineWidth = 1.5; ctx.stroke();

      ctx.save(); ctx.translate(P.cx, P.cy); ctx.rotate(P.angle);
      ctx.shadowColor = A.meta.accent; ctx.shadowBlur = 18;
      ctx.strokeStyle = 'rgba(255, 232, 190, 0.92)'; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(-P.half, 0); ctx.lineTo(P.half, 0); ctx.stroke();
      ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(' + ac + ',0.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-P.half, -9); ctx.lineTo(P.half, -9); ctx.stroke();
      ctx.fillStyle = 'rgba(' + ac + ',0.7)'; ctx.beginPath();
      ctx.arc(-P.half, 0, 5, 0, A.TAU); ctx.arc(P.half, 0, 5, 0, A.TAU); ctx.fill();
      ctx.restore();

      var b = ballPos();
      ctx.save(); ctx.shadowColor = A.meta.accent; ctx.shadowBlur = 26;
      var bg2 = ctx.createRadialGradient(b.x - 5, b.y - 6, 2, b.x, b.y, 20);
      bg2.addColorStop(0, '#fff7e6'); bg2.addColorStop(0.5, 'rgba(255, 220, 150, 0.98)');
      bg2.addColorStop(1, 'rgba(' + ac + ',0.35)');
      ctx.fillStyle = bg2; ctx.beginPath(); ctx.arc(b.x, b.y, 17, 0, A.TAU); ctx.fill();
      ctx.restore();

      for (var e = -1; e <= 1; e += 2) {
        var ex = P.cx + Math.cos(P.angle) * P.half * e;
        var ey = P.cy + Math.sin(P.angle) * P.half * e;
        var d = A.clamp((Math.abs(P.s) - 0.55) / 0.45, 0, 1);
        ctx.fillStyle = 'rgba(255, 70, 90, ' + (d * 0.35) + ')';
        ctx.beginPath(); ctx.arc(ex, ey, 22 + d * 12, 0, A.TAU); ctx.fill();
      }

      ctx.fillStyle = 'rgba(255, 226, 180, 0.9)';
      ctx.font = '600 38px "Cascadia Code", Consolas, monospace';
      ctx.fillText(P.t.toFixed(1), 480, 508);
      ctx.fillStyle = 'rgba(' + ac + ',0.4)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('HOLD LEFT / RIGHT HALF · A / D', 480, 566);
      ctx.textBaseline = 'alphabetic';

      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 60, 70, ' + (P.flash * 0.18) + ')';
        ctx.fillRect(0, 0, A.W, A.H);
      }
    },
    onPointerDown: function (x) { P.hold = x < P.cx ? -1 : 1; A.sfx('click'); },
    onPointerMove: function (x) { if (A.pointer.down) P.hold = x < P.cx ? -1 : 1; },
    onPointerUp: function () { P.hold = 0; }
  });
})();
