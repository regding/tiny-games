/* 002 · BEAT GATES / 节拍之门 — tap when the shrinking ring meets the gate. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var CX = 480;
  var CY = 300;

  function resetRing() {
    P.ringR = Math.max(430, P.targetR + 260);
    P.speed = 205 + P.score * 13;
  }

  function refreshInfo() {
    A.setInfo('LIVES ' + new Array(P.lives + 1).join('♥'));
  }

  function hit() {
    P.score++;
    P.tol = Math.max(7, P.tol - 0.8);
    P.speed = 205 + P.score * 13;
    P.targetR = A.rand(100, 255);
    P.ringR = P.targetR + A.rand(250, 330);
    P.pulse = 1;
    A.setScore(P.score);
    A.sfx('coin');
    A.buzz(8);
    A.burst(CX, CY, 18, '255,110,199', { speed: 4, life: 0.6, size: 3 });
  }

  function miss() {
    P.lives--;
    P.flash = 1;
    A.shake(12);
    A.sfx('hit');
    A.buzz(30);
    if (P.lives <= 0) {
      A.over({ score: P.score, message: '光环一共溜走了 ' + P.score + ' 次。' });
      return;
    }
    refreshInfo();
    resetRing();
  }

  function attempt() {
    if (A.state !== 'playing') return;
    if (Math.abs(P.ringR - P.targetR) <= P.tol) hit();
    else miss();
  }

  A.create({
    scoreLabel: 'HITS',
    init: function () {
      P.score = 0;
      P.lives = 3;
      P.targetR = 140;
      P.tol = 20;
      P.pulse = 0;
      P.flash = 0;
      P.ringR = 430;
      P.speed = 205;
      P.dust = [];
      for (var i = 0; i < 40; i++) {
        P.dust.push({ x: A.rand(960), y: A.rand(600), r: A.rand(0.4, 1.6), a: A.rand(0.04, 0.16) });
      }
      resetRing();
      A.setScore(0);
      A.setInfo('LIVES ♥♥♥');
    },
    update: function (dt) {
      P.ringR -= P.speed * dt;
      P.pulse = Math.max(0, P.pulse - dt * 3.2);
      P.flash = Math.max(0, P.flash - dt * 3.6);
      if (P.ringR < P.targetR - P.tol) miss();
    },
    draw: function (ctx, clock, t) {
      var accent = A.meta.accent;

      var bg = ctx.createRadialGradient(CX, CY, 40, CX, CY, 520);
      bg.addColorStop(0, 'rgba(40, 8, 26, 0.9)');
      bg.addColorStop(0.55, 'rgba(10, 6, 14, 0.95)');
      bg.addColorStop(1, '#04060a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 960, 600);

      // dust
      for (var i = 0; i < P.dust.length; i++) {
        var d = P.dust[i];
        ctx.fillStyle = 'rgba(255, 160, 220, ' + d.a + ')';
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, A.TAU);
        ctx.fill();
      }

      // crosshair
      ctx.strokeStyle = 'rgba(255, 110, 199, 0.07)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(CX - 420, CY); ctx.lineTo(CX + 420, CY);
      ctx.moveTo(CX, CY - 280); ctx.lineTo(CX, CY + 280);
      ctx.stroke();

      // target gate
      ctx.strokeStyle = 'rgba(255, 110, 199, 0.30)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(CX, CY, P.targetR - P.tol, 0, A.TAU);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(CX, CY, P.targetR + P.tol, 0, A.TAU);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 110, 199, 0.06)';
      ctx.beginPath();
      ctx.arc(CX, CY, P.targetR + P.tol, 0, A.TAU);
      ctx.arc(CX, CY, Math.max(1, P.targetR - P.tol), 0, A.TAU, true);
      ctx.fill();

      ctx.setLineDash([6, 12]);
      ctx.strokeStyle = 'rgba(255, 190, 230, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(CX, CY, P.targetR, 0, A.TAU);
      ctx.stroke();
      ctx.setLineDash([]);

      // gate ticks
      ctx.strokeStyle = 'rgba(255, 170, 220, 0.5)';
      ctx.lineWidth = 2;
      for (var k = 0; k < 4; k++) {
        var a = k * Math.PI / 2 + Math.PI / 4;
        var r0 = P.targetR - P.tol - 8;
        var r1 = P.targetR + P.tol + 8;
        ctx.beginPath();
        ctx.moveTo(CX + Math.cos(a) * r0, CY + Math.sin(a) * r0);
        ctx.lineTo(CX + Math.cos(a) * r1, CY + Math.sin(a) * r1);
        ctx.stroke();
      }

      // shrinking ring
      var close = 1 - Math.min(1, Math.abs(P.ringR - P.targetR) / 120);
      ctx.save();
      ctx.shadowColor = accent;
      ctx.shadowBlur = 14 + close * 26;
      ctx.strokeStyle = 'rgba(255, 230, 245, ' + (0.55 + close * 0.45) + ')';
      ctx.lineWidth = 3 + close * 2;
      ctx.beginPath();
      ctx.arc(CX, CY, Math.max(2, P.ringR), 0, A.TAU);
      ctx.stroke();
      ctx.restore();

      // hit pulse
      if (P.pulse > 0) {
        ctx.strokeStyle = 'rgba(255, 150, 215, ' + (P.pulse * 0.6) + ')';
        ctx.lineWidth = 2 + P.pulse * 6;
        ctx.beginPath();
        ctx.arc(CX, CY, P.targetR + (1 - P.pulse) * 90, 0, A.TAU);
        ctx.stroke();
      }

      // center readout
      ctx.fillStyle = 'rgba(255, 245, 250, 0.94)';
      ctx.font = '600 64px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(P.score), CX, CY - 6);

      ctx.fillStyle = 'rgba(255, 150, 210, 0.55)';
      ctx.font = '10px "Cascadia Code", Consolas, monospace';
      ctx.fillText('HITS', CX, CY + 38);

      ctx.fillStyle = 'rgba(255, 170, 220, ' + (0.32 + Math.sin(clock * 3) * 0.08) + ')';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TAP WHEN THE RINGS MEET', CX, 548);

      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 40, 90, ' + (P.flash * 0.12) + ')';
        ctx.fillRect(0, 0, 960, 600);
      }
    },
    onKey: function (code, down) {
      if (down && (code === 'Space' || code === 'Enter' || code === 'KeyJ')) attempt();
    },
    onPointerDown: function () { attempt(); }
  });
})();
