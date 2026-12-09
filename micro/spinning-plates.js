/* 088 · SPINNING PLATES / 转盘子 — keep five plates spinning for 45 seconds. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var GOAL = 45;
  var N = 5;
  var BASE_X = 120;
  var GAPX = 180;
  var PY = 410;

  function plateY(i) {
    return PY + Math.sin(P.clock * 2.2 + i * 1.7) * (1 - P.plates[i].e) * 10;
  }

  function resetPlates() {
    P.plates = [];
    for (var i = 0; i < N; i++) {
      P.plates.push({
        x: BASE_X + i * GAPX,
        e: 1,
        decay: 0.062 + i * 0.004 + A.rand(0.012),
        phase: A.rand(0, 6),
        stopT: 0
      });
    }
  }

  function spin(i) {
    var p = P.plates[i];
    p.e = 1;
    p.stopT = 0;
    A.sfx('tick');
    A.buzz(4);
    A.burst(p.x, plateY(i), 10, '255,196,106', { speed: 3, life: 0.45, size: 2 });
  }

  function loseLife(plate) {
    P.lives--;
    P.flash = 1;
    P.tension = 1;
    A.shake(14);
    A.buzz(45);
    A.sfx('thud');
    A.burst(plate.x, plateY(P.plates.indexOf(plate)), 22, '255,90,90', { speed: 4.5, life: 0.7 });
    if (P.lives <= 0) {
      A.over({
        score: Math.floor(P.t),
        title: 'PLATES DOWN',
        message: '坚持了 ' + Math.floor(P.t) + ' 秒，最后一只盘子还是停了。'
      });
      return;
    }
    A.setInfo('LIVES ' + new Array(P.lives + 1).join('♥') + ' · ' + GOAL + 's');
  }

  A.create({
    scoreLabel: 'SECONDS',
    init: function () {
      P.t = 0;
      P.lives = 3;
      P.flash = 0;
      P.tension = 0;
      P.clock = 0;
      P.lastBeep = 0;
      resetPlates();
      A.setScore(0);
      A.setInfo('LIVES ♥♥♥ · ' + GOAL + 's');
    },
    update: function (dt, t) {
      P.clock = t;
      P.t += dt;
      P.flash = Math.max(0, P.flash - dt * 3.2);
      if (P.t >= GOAL) {
        A.setScore(GOAL);
        A.win({ score: GOAL, message: '45 秒，五只盘子一刻没停。' });
        return;
      }
      A.setScore(Math.floor(P.t));
      var minE = 1;
      var ramp = 1 + P.t * 0.012;
      for (var i = 0; i < N; i++) {
        var p = P.plates[i];
        if (p.stopT > 0) { p.stopT -= dt; continue; }
        p.e -= p.decay * ramp * dt;
        if (p.e <= 0) {
          p.e = 0;
          p.stopT = 0.55;
          loseLife(p);
          if (A.state !== 'playing') return;
          p.e = 0.55;
        }
        minE = Math.min(minE, p.e);
      }
      P.tension += ((1 - minE) - P.tension) * Math.min(1, dt * 4);
      var beepEvery = P.t > 30 ? 1 : 5;
      if (P.t > GOAL - 5 && P.t - P.lastBeep >= beepEvery) {
        P.lastBeep = P.t;
        A.sfx('tick');
      }
    },
    draw: function (ctx, clock, t) {
      ctx.clearRect(0, 0, 960, 600);
      var bg = ctx.createLinearGradient(0, 0, 0, 600);
      bg.addColorStop(0, '#0c0906');
      bg.addColorStop(0.6, '#08090f');
      bg.addColorStop(1, '#04050a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 960, 600);

      // stage floor
      ctx.fillStyle = 'rgba(255, 196, 106, 0.05)';
      ctx.beginPath();
      ctx.ellipse(480, 520, 440, 70, 0, 0, A.TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 196, 106, 0.13)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // tension vignette
      var tens = Math.max(P.tension, P.flash * 0.6);
      if (tens > 0.02) {
        var vg = ctx.createRadialGradient(480, 300, 220, 480, 300, 560);
        vg.addColorStop(0, 'rgba(255, 40, 40, 0)');
        vg.addColorStop(1, 'rgba(255, 30, 40, ' + (0.28 * tens) + ')');
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, 960, 600);
      }

      var accent = A.meta.accent;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 236, 210, 0.92)';
      ctx.font = '600 24px "Cascadia Code", Consolas, monospace';
      ctx.fillText('SPINNING PLATES', 480, 46);
      ctx.fillStyle = 'rgba(255, 196, 106, 0.5)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TAP A PLATE TO RE-SPIN IT', 480, 72);

      for (var i = 0; i < N; i++) {
        var p = P.plates[i];
        var y = plateY(i);
        var left = 1 - p.e;

        // pole
        ctx.strokeStyle = 'rgba(255, 230, 190, 0.18)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(p.x, y + 10);
        ctx.lineTo(p.x, 510);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 196, 106, 0.12)';
        ctx.beginPath();
        ctx.ellipse(p.x, 512, 34, 9, 0, 0, A.TAU);
        ctx.fill();

        var wob = left * left;
        var tilt = Math.sin(clock * (5 + wob * 8) + p.phase) * wob * 0.28;
        ctx.save();
        ctx.translate(p.x, y);
        ctx.rotate(tilt);
        var glow = 0.25 + p.e * 0.75;
        ctx.shadowColor = 'rgba(255, 196, 106, ' + glow + ')';
        ctx.shadowBlur = 10 + p.e * 26;
        ctx.strokeStyle = p.stopT > 0 ? 'rgba(255, 90, 90, 0.9)' : 'rgba(255, 214, 140, ' + (0.5 + p.e * 0.5) + ')';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 0, 64, 16, 0, 0, A.TAU);
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(255, 196, 106, ' + (0.08 + p.e * 0.16) + ')';
        ctx.beginPath();
        ctx.ellipse(0, 0, 64, 16, 0, 0, A.TAU);
        ctx.fill();

        // spinning rim marks
        for (var k = 0; k < 8; k++) {
          var a = k / 8 * A.TAU + clock * (1.4 + p.e * 9) * (1 + i * 0.08);
          var mx = Math.cos(a) * 58;
          var my = Math.sin(a) * 13;
          ctx.fillStyle = 'rgba(255, 240, 210, ' + (0.25 + p.e * 0.55) + ')';
          ctx.beginPath();
          ctx.arc(mx, my, 1.6 + p.e * 1.4, 0, A.TAU);
          ctx.fill();
        }
        // plate top
        ctx.fillStyle = 'rgba(255, 225, 180, ' + (0.14 + p.e * 0.22) + ')';
        ctx.beginPath();
        ctx.ellipse(0, -2, 46, 10, 0, 0, A.TAU);
        ctx.fill();
        ctx.restore();

        // energy bar
        var bx = p.x - 44;
        ctx.fillStyle = 'rgba(255,255,255,0.07)';
        ctx.fillRect(bx, 548, 88, 5);
        ctx.fillStyle = p.e > 0.35 ? accent : '#ff5a5a';
        ctx.fillRect(bx, 548, 88 * p.e, 5);

        if (p.e < 0.3 && p.stopT <= 0) {
          ctx.fillStyle = 'rgba(255, 90, 90, ' + (0.4 + Math.sin(clock * 9) * 0.25) + ')';
          ctx.font = '600 10px "Cascadia Code", Consolas, monospace';
          ctx.fillText('TAP!', p.x, 578);
        }
      }

      // timer ring
      var frac = Math.min(1, P.t / GOAL);
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(480, 300, 258, -Math.PI / 2, -Math.PI / 2 + A.TAU);
      ctx.stroke();
      ctx.strokeStyle = accent;
      ctx.shadowColor = accent;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(480, 300, 258, -Math.PI / 2, -Math.PI / 2 + A.TAU * frac);
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.fillStyle = 'rgba(255, 240, 215, 0.92)';
      ctx.font = '600 28px "Cascadia Code", Consolas, monospace';
      ctx.fillText(Math.max(0, Math.ceil(GOAL - P.t)) + 's', 480, 300);
      ctx.fillStyle = 'rgba(255, 196, 106, 0.55)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('SURVIVE', 480, 328);

      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 50, 60, ' + (P.flash * 0.14) + ')';
        ctx.fillRect(0, 0, 960, 600);
      }
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      var best = -1, bd = 1e9;
      for (var i = 0; i < N; i++) {
        var dx = x - P.plates[i].x;
        var dy = y - plateY(i);
        var d = dx * dx + dy * dy;
        if (d < bd) { bd = d; best = i; }
      }
      if (best >= 0 && bd < 110 * 110) spin(best);
    },
    onKey: function (code, down) {
      if (!down) return;
      var idx = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(code);
      if (idx >= 0) spin(idx);
    }
  });
})();
