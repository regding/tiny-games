/* 057 · BALLOON CRATE / 气球空投 — pop balloons to steer the crate onto the target pad. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var GROUND = 520;
  var CRATE = 62;
  var GRAV = 620;
  var LIFT = 118;

  function setupRound() {
    P.phase = 'descend';
    P.landT = 0;
    P.points = 0;
    P.padX = A.rand(290, 670);
    P.wind = A.rand(18, 44) * (A.chance(0.5) ? -1 : 1);
    P.crate = { x: A.W / 2, y: 230, vx: 0, vy: 12 };
    var n = 3 + A.randInt(0, 2);
    P.balloons = [];
    for (var i = 0; i < n; i++) {
      P.balloons.push({
        dx: (i - (n - 1) / 2) * 42,
        dy: -104 - (i % 2) * 30,
        phase: A.rand(A.TAU),
        popped: false,
        popT: 0,
        color: i % 2 ? '#ff6ec7' : '#c58cff'
      });
    }
    P.lift = n;
    P.roundStart = P.round;
    A.setScore(P.total);
    A.setInfo('DROP ' + (P.round + 1) + '/5 · TAP BALLOONS');
  }

  function land() {
    var d = Math.abs(P.crate.x - P.padX);
    P.points = P.crate.x < -80 || P.crate.x > 1040 ? 0 : Math.round(A.clamp(100 - d * 0.4, 0, 100));
    P.total += P.points;
    P.phase = 'land';
    P.landT = 1.5;
    P.crate.vy = 0;
    P.crate.vx = 0;
    A.setScore(P.total);
    A.setInfo('DROP ' + (P.round + 1) + '/5 · +' + P.points);
    A.sfx(P.points > 60 ? 'coin' : 'thud');
    A.buzz(P.points > 60 ? 20 : 40);
    A.shake(P.points > 60 ? 5 : 12);
    A.burst(P.crate.x, GROUND - 8, P.points > 60 ? 26 : 14, '255,110,199', { speed: 4, life: 0.8, size: 3 });
  }

  A.create({
    scoreLabel: 'ACCURACY',
    init: function () {
      P.round = 0;
      P.total = 0;
      P.flash = 0;
      P.done = false;
      setupRound();
    },
    update: function (dt) {
      if (P.done) return;
      P.flash = Math.max(0, P.flash - dt * 2.5);
      if (P.phase === 'land') {
        P.landT -= dt;
        for (var b = 0; b < P.balloons.length; b++) {
          if (P.balloons[b].popped) P.balloons[b].popT += dt;
        }
        if (P.landT <= 0) {
          P.round++;
          if (P.round >= 5) {
            P.done = true;
            A.win({ score: P.total, message: '五次空投结束，总精度 ' + P.total + ' / 500。' });
          } else {
            setupRound();
            A.sfx('power');
          }
        }
        return;
      }

      var c = P.crate;
      var liftCount = 0;
      for (var i = 0; i < P.balloons.length; i++) {
        if (P.balloons[i].popped) P.balloons[i].popT += dt;
        else liftCount++;
      }
      c.vy = Math.min(c.vy + (GRAV - liftCount * LIFT) * dt, 780);
      c.vx += (P.wind + Math.sin(A.clock * 1.2) * 16) * dt;
      c.vx *= Math.pow(0.995, dt * 60);
      c.vx = A.clamp(c.vx, -420, 420);
      c.x = A.clamp(c.x + c.vx * dt, -110, 1070);
      c.y += c.vy * dt;

      if (c.y >= GROUND - CRATE / 2) {
        c.y = GROUND - CRATE / 2;
        land();
      }
    },
    draw: function (ctx, clock) {
      var ac = A.meta.accent;
      var bg = ctx.createLinearGradient(0, 0, 0, 600);
      bg.addColorStop(0, '#140a1a');
      bg.addColorStop(0.55, '#0b0710');
      bg.addColorStop(1, '#05040a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, A.W, A.H);

      // stars
      for (var s = 0; s < 30; s++) {
        var sx = (s * 137 + 40) % 940 + 10;
        var sy = (s * 71 + 20) % 380 + 20;
        ctx.fillStyle = 'rgba(255, 200, 235, ' + (0.1 + (s % 5) * 0.05) + ')';
        ctx.beginPath();
        ctx.arc(sx, sy, 1.2, 0, A.TAU);
        ctx.fill();
      }
      var mo = ctx.createRadialGradient(800, 110, 10, 800, 110, 120);
      mo.addColorStop(0, 'rgba(255, 170, 220, 0.2)');
      mo.addColorStop(1, 'rgba(255, 170, 220, 0)');
      ctx.fillStyle = mo;
      ctx.fillRect(680, 0, 240, 240);
      ctx.fillStyle = 'rgba(255, 226, 245, 0.5)';
      ctx.beginPath();
      ctx.arc(800, 110, 30, 0, A.TAU);
      ctx.fill();

      // wind streaks
      var wdir = P.wind > 0 ? 1 : -1;
      for (var w = 0; w < 4; w++) {
        var wy = 180 + w * 80;
        var wx = A.wrap(clock * 40 * wdir + w * 210, 1100) - 70;
        ctx.strokeStyle = 'rgba(255, 150, 220, ' + (0.05 + w * 0.015) + ')';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx + 60 * wdir, wy);
        ctx.stroke();
      }

      // ground + pad
      ctx.strokeStyle = 'rgba(255, 110, 199, 0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, GROUND);
      ctx.lineTo(960, GROUND);
      ctx.stroke();

      var padW = 160;
      for (var r = 3; r >= 1; r--) {
        ctx.fillStyle = 'rgba(255, 110, 199, ' + (0.045 * r) + ')';
        ctx.beginPath();
        ctx.ellipse(P.padX, GROUND + 4, padW / 2 * (0.55 + r * 0.15), 12 + r * 4, 0, 0, A.TAU);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255, 110, 199, 0.22)';
      ctx.strokeStyle = 'rgba(255, 190, 235, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(P.padX - padW / 2, GROUND - 8, padW, 14, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 220, 245, 0.65)';
      ctx.font = '8px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('TARGET PAD', P.padX, GROUND + 26);

      var c = P.crate;
      var bob = P.phase === 'land' ? 0 : Math.sin(clock * 2) * 2;
      c.y += 0;

      // ropes
      for (var i = 0; i < P.balloons.length; i++) {
        var b = P.balloons[i];
        if (b.popped) continue;
        var bx = c.x + b.dx, by = c.y + b.dy + Math.sin(clock * 2.2 + b.phase) * 5;
        ctx.strokeStyle = 'rgba(255, 200, 235, 0.45)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(c.x - 20 + i * 12, c.y - CRATE / 2 + 4);
        ctx.quadraticCurveTo((c.x + bx) / 2, by + 20, bx, by + 16);
        ctx.stroke();
      }

      // crate
      ctx.save();
      ctx.translate(c.x, c.y + bob);
      ctx.shadowColor = ac;
      ctx.shadowBlur = 14;
      var cg = ctx.createLinearGradient(-CRATE / 2, -CRATE / 2, CRATE / 2, CRATE / 2);
      cg.addColorStop(0, 'rgba(110, 74, 58, 0.98)');
      cg.addColorStop(1, 'rgba(48, 30, 28, 0.98)');
      ctx.fillStyle = cg;
      ctx.strokeStyle = 'rgba(255, 200, 160, 0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-CRATE / 2, -CRATE / 2, CRATE, CRATE, 6);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 220, 190, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-CRATE / 2 + 8, -CRATE / 2 + 8); ctx.lineTo(CRATE / 2 - 8, CRATE / 2 - 8);
      ctx.moveTo(CRATE / 2 - 8, -CRATE / 2 + 8); ctx.lineTo(-CRATE / 2 + 8, CRATE / 2 - 8);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 235, 220, 0.8)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('CRATE', 0, 3);
      ctx.restore();

      // balloons
      for (var k = 0; k < P.balloons.length; k++) {
        var bl = P.balloons[k];
        var px = c.x + bl.dx, py = c.y + bl.dy + Math.sin(clock * 2.2 + bl.phase) * 5;
        var sc = bl.popped ? Math.max(0, 1 - bl.popT * 3) : 1;
        if (sc <= 0) continue;
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(sc, sc);
        ctx.shadowColor = bl.color;
        ctx.shadowBlur = 16;
        var bg2 = ctx.createRadialGradient(-6, -8, 2, 0, 0, 30);
        bg2.addColorStop(0, 'rgba(255, 235, 250, 0.95)');
        bg2.addColorStop(0.35, bl.color);
        bg2.addColorStop(1, 'rgba(90, 20, 70, 0.9)');
        ctx.fillStyle = bg2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 24, 28, 0, 0, A.TAU);
        ctx.fill();
        ctx.fillStyle = bl.color;
        ctx.beginPath();
        ctx.moveTo(-6, 26); ctx.lineTo(6, 26); ctx.lineTo(0, 34);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // landing points
      if (P.phase === 'land') {
        ctx.fillStyle = 'rgba(255, 240, 250, 0.96)';
        ctx.font = '600 34px "Cascadia Code", Consolas, monospace';
        ctx.fillText('+' + P.points, c.x, c.y - 70);
      }

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 236, 248, 0.94)';
      ctx.font = '600 20px "Cascadia Code", Consolas, monospace';
      ctx.fillText('BALLOON CRATE', A.W / 2, 34);
      ctx.fillStyle = 'rgba(255, 110, 199, 0.45)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TAP BALLOONS TO DROP · LEFT POPS PUSH RIGHT, RIGHT POPS PUSH LEFT', A.W / 2, 56);

      ctx.fillStyle = 'rgba(255, 200, 235, 0.7)';
      ctx.font = '10px "Cascadia Code", Consolas, monospace';
      ctx.fillText('DROP ' + (Math.min(P.round, 4) + 1) + ' / 5   ·   SCORE ' + P.total + '   ·   BALLOONS ' + P.lift, A.W / 2, 586);
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.phase !== 'descend') return;
      var c = P.crate;
      for (var i = 0; i < P.balloons.length; i++) {
        var b = P.balloons[i];
        if (b.popped) continue;
        var bx = c.x + b.dx, by = c.y + b.dy + Math.sin(A.clock * 2.2 + b.phase) * 5;
        if (A.dist(x, y, bx, by) < 34) {
          b.popped = true;
          b.popT = 0;
          P.lift--;
          P.crate.vx += (b.dx < 0 ? 62 : -62);
          P.crate.vy += 18;
          A.sfx('pop');
          A.buzz(10);
          A.burst(bx, by, 14, b.dx < 0 ? '255,110,199' : '197,140,255', { speed: 3.4, life: 0.5, size: 2.5 });
          return;
        }
      }
    }
  });
})();
