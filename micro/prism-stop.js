/* 003 · PRISM STOP / 棱镜急停 — freeze the spinning needle inside the gap. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var CX = 480, CY = 300, R = 212;

  function resetRound() {
    P.phase = 'spin';
    P.angle = A.rand(A.TAU);
    P.target = A.rand(A.TAU);
    P.width = Math.max(0.20, 0.55 - P.score * 0.022);
    P.speed = Math.min(4.0, 1.5 + P.score * 0.11);
    P.freeze = 0;
  }

  function judge() {
    if (P.phase !== 'spin') return;
    var d = Math.abs(Math.atan2(Math.sin(P.angle - P.target), Math.cos(P.angle - P.target)));
    if (d <= P.width) {
      P.score++;
      A.setScore(P.score);
      A.sfx('coin');
      A.buzz(10);
      A.burst(CX + Math.cos(P.angle) * R, CY + Math.sin(P.angle) * R, 16, '190,170,255', { speed: 4, life: 0.6 });
      P.hitFx = 1;
    } else {
      P.lives--;
      P.flash = 1;
      A.shake(11);
      A.sfx('hit');
      A.buzz(30);
      if (P.lives <= 0) {
        A.over({ score: P.score, message: '光针在缺口外停住了 ' + P.score + ' 次。' });
        return;
      }
      A.setInfo('LIVES ' + new Array(P.lives + 1).join('♥'));
    }
    P.phase = 'freeze';
    P.freeze = 0.42;
  }

  A.create({
    scoreLabel: 'GATES',
    init: function () {
      P.score = 0;
      P.lives = 3;
      P.flash = 0;
      P.hitFx = 0;
      resetRound();
      A.setScore(0);
      A.setInfo('LIVES ♥♥♥');
    },
    update: function (dt) {
      P.flash = Math.max(0, P.flash - dt * 3.5);
      P.hitFx = Math.max(0, P.hitFx - dt * 3);
      if (P.phase === 'spin') {
        P.angle = (P.angle + P.speed * dt) % A.TAU;
      } else {
        P.freeze -= dt;
        if (P.freeze <= 0) resetRound();
      }
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;

      var bg = ctx.createRadialGradient(CX, CY, 30, CX, CY, 540);
      bg.addColorStop(0, 'rgba(26, 20, 56, 0.95)');
      bg.addColorStop(0.6, 'rgba(8, 8, 18, 1)');
      bg.addColorStop(1, '#04060a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 960, 600);

      // outer ring
      ctx.strokeStyle = 'rgba(139, 123, 255, 0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(CX, CY, R, 0, A.TAU);
      ctx.stroke();

      // ticks
      for (var i = 0; i < 24; i++) {
        var a = (i / 24) * A.TAU;
        var long = i % 6 === 0;
        ctx.strokeStyle = long ? 'rgba(139, 123, 255, 0.4)' : 'rgba(139, 123, 255, 0.16)';
        ctx.lineWidth = long ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(CX + Math.cos(a) * (R + 8), CY + Math.sin(a) * (R + 8));
        ctx.lineTo(CX + Math.cos(a) * (R + (long ? 22 : 14)), CY + Math.sin(a) * (R + (long ? 22 : 14)));
        ctx.stroke();
      }

      // target gap
      var t0 = P.target - P.width;
      var t1 = P.target + P.width;
      ctx.strokeStyle = 'rgba(180, 160, 255, 0.22)';
      ctx.lineWidth = 34;
      ctx.lineCap = 'butt';
      ctx.beginPath();
      ctx.arc(CX, CY, R, t0, t1);
      ctx.stroke();

      ctx.strokeStyle = accent;
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(CX, CY, R - 19, t0, t1);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(CX, CY, R + 19, t0, t1);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // gap labels
      ctx.fillStyle = 'rgba(200, 185, 255, 0.55)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('GAP', CX + Math.cos(P.target) * 52, CY + Math.sin(P.target) * 52);

      // needle
      var frozen = P.phase === 'freeze';
      ctx.save();
      ctx.shadowColor = accent;
      ctx.shadowBlur = frozen ? 6 : 18;
      ctx.strokeStyle = frozen ? 'rgba(180, 168, 255, 0.55)' : '#efeaff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(CX, CY);
      ctx.lineTo(CX + Math.cos(P.angle) * (R + 2), CY + Math.sin(P.angle) * (R + 2));
      ctx.stroke();
      ctx.restore();

      // needle tip
      var tx = CX + Math.cos(P.angle) * (R + 2);
      var ty = CY + Math.sin(P.angle) * (R + 2);
      ctx.fillStyle = frozen ? 'rgba(180, 168, 255, 0.6)' : '#ffffff';
      ctx.beginPath();
      ctx.arc(tx, ty, 5, 0, A.TAU);
      ctx.fill();

      // center core
      ctx.fillStyle = 'rgba(10, 8, 20, 0.9)';
      ctx.strokeStyle = 'rgba(139, 123, 255, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(CX, CY, 68, 0, A.TAU);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f5f2ff';
      ctx.font = '600 46px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(P.score), CX, CY - 4);
      ctx.fillStyle = 'rgba(160, 145, 220, 0.6)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('GAPS', CX, CY + 30);

      // prism decorations
      for (var k = 0; k < 3; k++) {
        var ang = clock * 0.12 + k * (A.TAU / 3);
        var px = CX + Math.cos(ang) * 330;
        var py = CY + Math.sin(ang) * 190;
        ctx.strokeStyle = 'rgba(139, 123, 255, ' + (0.08 + Math.sin(clock + k) * 0.03) + ')';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px, py - 16);
        ctx.lineTo(px + 14, py + 10);
        ctx.lineTo(px - 14, py + 10);
        ctx.closePath();
        ctx.stroke();
      }

      ctx.fillStyle = 'rgba(190, 175, 255, ' + (0.28 + Math.sin(clock * 2.4) * 0.08) + ')';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TAP WHEN THE NEEDLE IS IN THE GAP', CX, 552);
      ctx.textBaseline = 'alphabetic';

      if (P.hitFx > 0) {
        ctx.strokeStyle = 'rgba(200, 185, 255, ' + (P.hitFx * 0.5) + ')';
        ctx.lineWidth = 2 + P.hitFx * 5;
        ctx.beginPath();
        ctx.arc(CX, CY, R + (1 - P.hitFx) * 70, 0, A.TAU);
        ctx.stroke();
      }
      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 50, 90, ' + (P.flash * 0.12) + ')';
        ctx.fillRect(0, 0, 960, 600);
      }
    },
    onKey: function (code, down) {
      if (down && (code === 'Space' || code === 'Enter')) judge();
    },
    onPointerDown: function () { judge(); }
  });
})();
