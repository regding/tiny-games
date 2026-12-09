/* 010 · PERFECT PAUSE / 完美暂停 — stop the sweeping scanner inside the green zone. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var X0 = 130, X1 = 830, Y = 305;

  function newTarget() {
    var w = P.zoneW;
    P.target = A.rand(X0 + w / 2 + 10, X1 - w / 2 - 10);
  }

  function attempt() {
    if (P.phase !== 'spin') return;
    var inside = Math.abs(P.x - P.target) <= P.zoneW / 2;
    P.phase = 'result';
    P.resultT = inside ? 0.35 : 0.5;
    if (inside) {
      P.score++;
      A.setScore(P.score);
      P.zoneW = Math.max(24, P.zoneW * 0.9);
      P.speed = Math.min(780, P.speed + 24);
      P.good = true;
      P.hitX = P.x;
      A.sfx('coin');
      A.buzz(10);
      A.burst(P.x, Y, 18, '255,215,130', { speed: 4, life: 0.5 });
    } else {
      P.lives--;
      P.good = false;
      P.flash = 1;
      A.shake(11);
      A.sfx('hit');
      A.buzz(30);
      if (P.lives <= 0) {
        A.over({ score: P.score, message: '扫描线在绿区外被暂停了 ' + P.score + ' 次。' });
        return;
      }
      A.setInfo('LIVES ' + new Array(P.lives + 1).join('♥'));
    }
  }

  A.create({
    scoreLabel: 'PAUSES',
    init: function () {
      P.x = 180;
      P.dir = 1;
      P.speed = 250;
      P.zoneW = 120;
      P.score = 0;
      P.lives = 3;
      P.phase = 'spin';
      P.resultT = 0;
      P.flash = 0;
      P.good = false;
      P.hitX = 0;
      newTarget();
      A.setScore(0);
      A.setInfo('LIVES ♥♥♥');
    },
    update: function (dt) {
      P.flash = Math.max(0, P.flash - dt * 3.2);
      if (P.phase === 'spin') {
        P.x += P.speed * P.dir * dt;
        if (P.x > X1) { P.x = X1; P.dir = -1; }
        if (P.x < X0) { P.x = X0; P.dir = 1; }
      } else {
        P.resultT -= dt;
        if (P.resultT <= 0) {
          P.phase = 'spin';
          newTarget();
        }
      }
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var bg = ctx.createRadialGradient(480, 300, 20, 480, 300, 560);
      bg.addColorStop(0, 'rgba(30, 24, 10, 0.9)');
      bg.addColorStop(0.65, '#08080b');
      bg.addColorStop(1, '#04060a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 960, 600);

      // big score
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 245, 220, 0.94)';
      ctx.font = '600 58px "Cascadia Code", Consolas, monospace';
      ctx.fillText(String(P.score), 480, 180);
      ctx.fillStyle = 'rgba(255, 209, 102, 0.5)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('PERFECT PAUSES', 480, 220);

      // track
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.fillRect(X0, Y - 16, X1 - X0, 32);
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.16)';
      ctx.lineWidth = 1;
      ctx.strokeRect(X0, Y - 16, X1 - X0, 32);

      for (var x = X0; x <= X1; x += 25) {
        var major = (x - X0) % 100 === 0;
        ctx.strokeStyle = 'rgba(255, 209, 102, ' + (major ? 0.24 : 0.09) + ')';
        ctx.beginPath();
        ctx.moveTo(x, Y - 22);
        ctx.lineTo(x, Y + (major ? 22 : 16));
        ctx.stroke();
      }

      // green zone
      ctx.fillStyle = 'rgba(140, 255, 190, 0.16)';
      ctx.fillRect(P.target - P.zoneW / 2, Y - 22, P.zoneW, 44);
      ctx.strokeStyle = 'rgba(140, 255, 190, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(P.target - P.zoneW / 2, Y - 22, P.zoneW, 44);

      ctx.fillStyle = 'rgba(140, 255, 190, 0.55)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('PAUSE HERE', P.target, Y + 44);

      // scanner
      var frozen = P.phase === 'result';
      ctx.save();
      ctx.shadowColor = accent;
      ctx.shadowBlur = frozen ? 8 : 22;
      ctx.strokeStyle = frozen ? 'rgba(255, 230, 170, 0.6)' : '#fff5df';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(P.x, Y - 60);
      ctx.lineTo(P.x, Y + 60);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = frozen ? 'rgba(255, 230, 170, 0.6)' : '#fff5df';
      ctx.beginPath();
      ctx.moveTo(P.x, Y - 68);
      ctx.lineTo(P.x - 7, Y - 82);
      ctx.lineTo(P.x + 7, Y - 82);
      ctx.closePath();
      ctx.fill();

      // hit/miss feedback
      if (P.phase === 'result') {
        ctx.fillStyle = P.good ? 'rgba(140, 255, 190, 0.8)' : 'rgba(255, 80, 100, 0.8)';
        ctx.font = '10px "Cascadia Code", Consolas, monospace';
        ctx.fillText(P.good ? 'GOOD' : 'MISS', P.x, Y - 100);
      }

      // lives
      for (var h = 0; h < 3; h++) {
        ctx.fillStyle = h < P.lives ? 'rgba(255, 209, 102, 0.75)' : 'rgba(255,255,255,0.07)';
        ctx.beginPath();
        ctx.arc(456 + h * 24, 560, 5, 0, A.TAU);
        ctx.fill();
      }

      ctx.fillStyle = 'rgba(255, 220, 160, ' + (0.24 + Math.sin(clock * 2.6) * 0.06) + ')';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TAP TO STOP THE SCANNER', 480, 44);
      ctx.textBaseline = 'alphabetic';

      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 50, 70, ' + (P.flash * 0.12) + ')';
        ctx.fillRect(0, 0, 960, 600);
      }
    },
    onKey: function (code, down) {
      if (down && (code === 'Space' || code === 'Enter')) attempt();
    },
    onPointerDown: function () { attempt(); }
  });
})();
