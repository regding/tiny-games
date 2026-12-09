/* 012 · BLINK WATCH / 眨眼之间 — press only while the eye is open. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};

  function refreshInfo() {
    A.setInfo('LIVES ' + new Array(P.lives + 1).join('♥'));
  }

  function press() {
    if (A.state !== 'playing') return;
    if (P.open) {
      P.score++;
      A.setScore(P.score);
      P.open = false;
      P.timer = A.rand(0.5, 0.95);
      P.pressFx = 1;
      A.sfx('coin');
      A.buzz(10);
      A.burst(480, 292, 18, '200,175,255', { speed: 4.2, life: 0.55 });
    } else {
      P.lives--;
      P.flash = 1;
      A.shake(13);
      A.sfx('hit');
      A.buzz(40);
      if (P.lives <= 0) {
        A.over({ score: P.score, message: '你在它闭眼的时候动了。' });
        return;
      }
      refreshInfo();
    }
  }

  A.create({
    scoreLabel: 'OPENINGS',
    init: function () {
      P.score = 0;
      P.lives = 3;
      P.open = false;
      P.timer = 0.9;
      P.eye = 0;
      P.flash = 0;
      P.pressFx = 0;
      A.setScore(0);
      refreshInfo();
    },
    update: function (dt) {
      P.flash = Math.max(0, P.flash - dt * 3.2);
      P.pressFx = Math.max(0, P.pressFx - dt * 3);
      P.eye += ((P.open ? 1 : 0) - P.eye) * (1 - Math.exp(-20 * dt));

      P.timer -= dt;
      if (P.timer <= 0) {
        if (P.open) {
          P.open = false;
          P.timer = A.rand(0.5, 1.0);
          A.sfx('tick');
        } else {
          P.open = true;
          P.timer = Math.max(0.58, 1.65 - P.score * 0.035) * A.rand(0.85, 1.15);
          A.sfx('power');
        }
      }
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var bg = ctx.createRadialGradient(480, 292, 30, 480, 292, 560);
      bg.addColorStop(0, 'rgba(24, 16, 40, 0.92)');
      bg.addColorStop(0.65, '#07060c');
      bg.addColorStop(1, '#04050a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 960, 600);

      // halo
      var halo = ctx.createRadialGradient(480, 292, 10, 480, 292, 260);
      halo.addColorStop(0, 'rgba(178, 141, 255, ' + (0.10 + P.eye * 0.10) + ')');
      halo.addColorStop(1, 'rgba(178, 141, 255, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(480, 292, 260, 0, A.TAU);
      ctx.fill();

      // eye
      ctx.save();
      ctx.translate(480, 292);
      var sy = 0.14 + 0.86 * P.eye;
      ctx.scale(1, sy);

      ctx.beginPath();
      ctx.moveTo(-195, 0);
      ctx.quadraticCurveTo(0, -165, 195, 0);
      ctx.quadraticCurveTo(0, 165, -195, 0);
      ctx.closePath();
      ctx.fillStyle = 'rgba(16, 12, 28, 0.95)';
      ctx.fill();
      ctx.strokeStyle = P.open ? accent : 'rgba(150, 125, 210, 0.4)';
      ctx.lineWidth = 3 / sy;
      ctx.stroke();

      if (P.eye > 0.08) {
        var iris = ctx.createRadialGradient(0, 0, 4, 0, 0, 72);
        iris.addColorStop(0, '#f6f0ff');
        iris.addColorStop(0.18, '#c9a8ff');
        iris.addColorStop(0.5, '#6b4dbb');
        iris.addColorStop(1, '#24143f');
        ctx.fillStyle = iris;
        ctx.beginPath();
        ctx.arc(0, 0, 70, 0, A.TAU);
        ctx.fill();

        ctx.fillStyle = '#08050f';
        ctx.beginPath();
        ctx.arc(0, 0, 30, 0, A.TAU);
        ctx.fill();

        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath();
        ctx.arc(-18, -20, 11, 0, A.TAU);
        ctx.fill();
      }
      ctx.restore();

      // eyelid line when closed
      if (P.eye < 0.3) {
        ctx.strokeStyle = 'rgba(200, 175, 255, ' + (0.5 * (1 - P.eye / 0.3)) + ')';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(285, 292);
        ctx.quadraticCurveTo(480, 320, 675, 292);
        ctx.stroke();
      }

      // score
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(240, 230, 255, 0.9)';
      ctx.font = '600 52px "Cascadia Code", Consolas, monospace';
      ctx.fillText(String(P.score), 480, 486);
      ctx.fillStyle = 'rgba(178, 141, 255, 0.45)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('CAUGHT OPENINGS', 480, 522);

      // lives
      for (var h = 0; h < 3; h++) {
        ctx.fillStyle = h < P.lives ? 'rgba(200, 175, 255, 0.8)' : 'rgba(255,255,255,0.07)';
        ctx.beginPath();
        ctx.arc(456 + h * 24, 556, 5, 0, A.TAU);
        ctx.fill();
      }

      // status hint
      ctx.fillStyle = P.open ? 'rgba(160, 255, 210, 0.65)' : 'rgba(255, 110, 140, 0.6)';
      ctx.font = '10px "Cascadia Code", Consolas, monospace';
      ctx.fillText(P.open ? 'PRESS NOW' : 'HOLD', 480, 90);

      if (P.pressFx > 0) {
        ctx.strokeStyle = 'rgba(220, 200, 255, ' + (P.pressFx * 0.5) + ')';
        ctx.lineWidth = 2 + P.pressFx * 5;
        ctx.beginPath();
        ctx.arc(480, 292, 150 + (1 - P.pressFx) * 120, 0, A.TAU);
        ctx.stroke();
      }
      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 40, 80, ' + (P.flash * 0.18) + ')';
        ctx.fillRect(0, 0, 960, 600);
      }

      ctx.fillStyle = 'rgba(178, 141, 255, ' + (0.22 + Math.sin(clock * 2.4) * 0.06) + ')';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TAP ON OPEN · NEVER ON CLOSED', 480, 574);
      ctx.textBaseline = 'alphabetic';
    },
    onKey: function (code, down) {
      if (down && (code === 'Space' || code === 'Enter')) press();
    },
    onPointerDown: function () { press(); }
  });
})();
