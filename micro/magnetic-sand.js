/* 056 · MAGNETIC SAND / 磁力沙 — drag the magnet, bend the falling sand into the cup, dodge the drain. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var TARGET = 160;
  var CUP = { x: 590, y: 420, w: 152, h: 140, line: 100 };
  var DRAIN = { x: 280, w: 120, y: 556 };
  var FLOOR = 558;

  function spawnGrain() {
    P.grains.push({
      x: A.W / 2 + A.rand(-24, 24),
      y: 74,
      vx: A.rand(-16, 16),
      vy: A.rand(20, 55),
      s: A.rand(1.2, 2.4),
      tint: A.rand(0.55, 1)
    });
  }

  function collect(n) {
    P.collected += n;
    A.setScore(P.collected);
    A.setInfo('CUP ' + P.collected + '/' + TARGET + ' · TIME ' + Math.max(0, Math.ceil(P.timeLeft)) + 's');
    if (P.collected % 5 === 0) { A.sfx('tick'); A.buzz(3); }
    if (P.collected >= TARGET) {
      P.done = true;
      A.shake(10);
      A.win({ score: P.collected, message: '杯子装满，共接住 ' + P.collected + ' 粒沙。' });
    }
  }

  A.create({
    scoreLabel: 'GRAINS',
    init: function () {
      P.grains = [];
      P.collected = 0;
      P.timeLeft = 45;
      P.spawnAcc = 0;
      P.magnet = { x: 420, y: 300 };
      P.holding = false;
      P.done = false;
      P.flash = 0;
      P.lost = 0;
      P.stream = 0;
      A.setScore(0);
      A.setInfo('CUP 0/' + TARGET + ' · TIME 45s');
    },
    update: function (dt) {
      if (P.done) return;
      P.timeLeft -= dt;
      P.flash = Math.max(0, P.flash - dt * 2.5);
      P.spawnAcc += dt * 30;
      while (P.spawnAcc >= 1) {
        P.spawnAcc -= 1;
        if (P.grains.length < 400) spawnGrain();
      }

      var mx = P.magnet.x, my = P.magnet.y;
      for (var i = P.grains.length - 1; i >= 0; i--) {
        var g = P.grains[i];
        if (P.holding) {
          var dx = mx - g.x, dy = my - g.y;
          var d = Math.hypot(dx, dy);
          if (d < 220 && d > 0.1) {
            var pull = 1120 * (1 - d / 220);
            g.vx += dx / d * pull * dt;
            g.vy += dy / d * pull * dt;
          }
        }
        g.vy = Math.min(g.vy + 310 * dt, 470);
        g.vx = A.clamp(g.vx, -330, 330);
        g.x += g.vx * dt;
        g.y += g.vy * dt;

        if (g.x < 18) { g.x = 18; g.vx = Math.abs(g.vx) * 0.5; }
        if (g.x > 942) { g.x = 942; g.vx = -Math.abs(g.vx) * 0.5; }

        if (g.y > CUP.y + 6 && g.x > CUP.x + 6 && g.x < CUP.x + CUP.w - 6 && g.y < FLOOR) {
          P.grains.splice(i, 1);
          collect(1);
          A.burst(g.x, CUP.y + 10, 3, '255,196,106', { speed: 1.4, life: 0.3, size: 1.6 });
          if (P.done) return;
          continue;
        }
        if (g.y > FLOOR) {
          P.grains.splice(i, 1);
          P.lost++;
          if (g.x > DRAIN.x && g.x < DRAIN.x + DRAIN.w) {
            P.flash = 1;
            if (P.lost % 12 === 0) A.sfx('thud');
          }
          continue;
        }
      }

      if (P.timeLeft <= 0) {
        P.timeLeft = 0;
        P.done = true;
        A.over({ score: P.collected, message: '时间到，只接住 ' + P.collected + ' / ' + TARGET + ' 粒。' });
        return;
      }
      A.setInfo('CUP ' + P.collected + '/' + TARGET + ' · TIME ' + Math.ceil(P.timeLeft) + 's');
    },
    draw: function (ctx, clock) {
      var ac = A.meta.accent;
      var bg = ctx.createRadialGradient(A.W / 2, 300, 40, A.W / 2, 300, 580);
      bg.addColorStop(0, 'rgba(40, 26, 8, 0.95)');
      bg.addColorStop(0.65, '#0a0806');
      bg.addColorStop(1, '#04040a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, A.W, A.H);

      // hopper
      ctx.fillStyle = 'rgba(30, 24, 16, 0.95)';
      ctx.strokeStyle = 'rgba(255, 196, 106, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(440, 30);
      ctx.lineTo(520, 30);
      ctx.lineTo(500, 74);
      ctx.lineTo(460, 74);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 196, 106, 0.3)';
      ctx.fillRect(462, 68, 36, 6);

      // drain
      var dp = 0.5 + Math.sin(clock * 2.4) * 0.3;
      ctx.fillStyle = 'rgba(255, 70, 90, ' + (0.06 + dp * 0.05) + ')';
      ctx.beginPath();
      ctx.rect(DRAIN.x, FLOOR - 4, DRAIN.w, 26);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 90, 110, ' + (0.3 + dp * 0.3) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(DRAIN.x, FLOOR);
      ctx.lineTo(DRAIN.x + DRAIN.w, FLOOR);
      ctx.stroke();
      for (var d = 0; d < 7; d++) {
        ctx.beginPath();
        ctx.moveTo(DRAIN.x + 8 + d * 17, FLOOR);
        ctx.lineTo(DRAIN.x + 8 + d * 17, FLOOR + 14);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255, 110, 120, 0.55)';
      ctx.font = '8px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('DRAIN', DRAIN.x + DRAIN.w / 2, FLOOR + 28);

      // floor
      ctx.strokeStyle = 'rgba(255, 196, 106, 0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, FLOOR);
      ctx.lineTo(960, FLOOR);
      ctx.stroke();

      // cup
      ctx.fillStyle = 'rgba(20, 16, 10, 0.8)';
      ctx.strokeStyle = 'rgba(255, 196, 106, 0.8)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(CUP.x, CUP.y);
      ctx.lineTo(CUP.x + 8, CUP.y + CUP.h);
      ctx.lineTo(CUP.x + CUP.w - 8, CUP.y + CUP.h);
      ctx.lineTo(CUP.x + CUP.w, CUP.y);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 196, 106, 0.06)';
      ctx.fillRect(CUP.x, CUP.y, CUP.w, CUP.h);

      var f = Math.min(1, P.collected / TARGET);
      var fillH = f * CUP.line;
      var fy = CUP.y + CUP.h - fillH;
      var sg = ctx.createLinearGradient(0, fy, 0, CUP.y + CUP.h);
      sg.addColorStop(0, 'rgba(255, 226, 160, 0.95)');
      sg.addColorStop(1, 'rgba(196, 126, 40, 0.95)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(CUP.x + 9, CUP.y + CUP.h - 2);
      ctx.lineTo(CUP.x + CUP.w - 9, CUP.y + CUP.h - 2);
      ctx.lineTo(CUP.x + CUP.w - 8, fy);
      for (var wv = 0; wv <= 10; wv++) {
        var wx = CUP.x + CUP.w - 8 - wv * (CUP.w - 16) / 10;
        ctx.lineTo(wx, fy + Math.sin(clock * 2.4 + wv) * 1.6);
      }
      ctx.closePath();
      ctx.fill();

      // fill line
      var ly = CUP.y + CUP.h - CUP.line;
      ctx.setLineDash([5, 6]);
      ctx.strokeStyle = 'rgba(255, 236, 190, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(CUP.x + 4, ly);
      ctx.lineTo(CUP.x + CUP.w - 4, ly);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255, 236, 190, 0.6)';
      ctx.font = '8px "Cascadia Code", Consolas, monospace';
      ctx.fillText('LINE', CUP.x + CUP.w + 22, ly);

      // grains
      for (var i = 0; i < P.grains.length; i++) {
        var g = P.grains[i];
        ctx.fillStyle = 'rgba(255, 196, 106, ' + (0.5 + g.tint * 0.5) + ')';
        ctx.fillRect(g.x - g.s / 2, g.y - g.s / 2, g.s, g.s);
      }

      // magnet
      var mx = P.magnet.x, my = P.magnet.y;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      if (P.holding) {
        var mg = ctx.createRadialGradient(mx, my, 5, mx, my, 220);
        mg.addColorStop(0, 'rgba(255, 196, 106, 0.16)');
        mg.addColorStop(0.6, 'rgba(255, 150, 70, 0.06)');
        mg.addColorStop(1, 'rgba(255, 150, 70, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(mx, my, 220, 0, A.TAU);
        ctx.fill();
        for (var q = 0; q < 3; q++) {
          ctx.strokeStyle = 'rgba(255, 210, 140, ' + (0.28 - q * 0.07) + ')';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.arc(mx, my, 30 + q * 26 + Math.sin(clock * 2 + q) * 4, 0, A.TAU);
          ctx.stroke();
        }
      }
      ctx.restore();

      ctx.save();
      ctx.translate(mx, my);
      ctx.shadowColor = ac;
      ctx.shadowBlur = P.holding ? 20 : 10;
      ctx.strokeStyle = 'rgba(255, 235, 200, 0.95)';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(0, 0, 15, Math.PI * 0.8, Math.PI * 2.2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 90, 100, 0.95)';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(-12, 8); ctx.lineTo(-12, 20);
      ctx.moveTo(12, 8); ctx.lineTo(12, 20);
      ctx.stroke();
      ctx.restore();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 238, 210, 0.94)';
      ctx.font = '600 20px "Cascadia Code", Consolas, monospace';
      ctx.fillText('MAGNETIC SAND', A.W / 2, 34);
      ctx.fillStyle = 'rgba(255, 196, 106, 0.45)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('DRAG THE MAGNET · FILL THE CUP · KEEP SAND OUT OF THE DRAIN', A.W / 2, 56);

      ctx.fillStyle = 'rgba(255, 196, 106, 0.75)';
      ctx.font = '10px "Cascadia Code", Consolas, monospace';
      ctx.fillText('CUP ' + P.collected + ' / ' + TARGET + '   ·   TIME ' + Math.ceil(P.timeLeft) + 's', A.W / 2, 588);
      ctx.textBaseline = 'alphabetic';

      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 60, 80,' + (P.flash * 0.10) + ')';
        ctx.fillRect(DRAIN.x - 20, FLOOR - 20, DRAIN.w + 40, 40);
      }
    },
    onPointerDown: function (x, y) {
      P.holding = true;
      P.magnet.x = A.clamp(x, 60, 900);
      P.magnet.y = A.clamp(y, 100, 520);
      A.sfx('tick');
      A.buzz(3);
    },
    onPointerMove: function (x, y) {
      if (!P.holding) return;
      P.magnet.x = A.clamp(x, 60, 900);
      P.magnet.y = A.clamp(y, 100, 520);
    },
    onPointerUp: function () { P.holding = false; }
  });
})();
