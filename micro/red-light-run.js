/* 004 · RED LIGHT RUN / 红绿灯冲刺 — run on green, freeze on red. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};

  function caught() {
    P.flash = 1;
    A.shake(16);
    A.sfx('fail');
    A.buzz(60);
    A.over({
      score: Math.floor(P.dist / 8),
      message: '红灯亮着的时候，你还在跑。'
    });
  }

  A.create({
    scoreLabel: 'METERS',
    init: function () {
      P.dist = 0;
      P.speed = 0;
      P.light = 'green';
      P.lightT = 2.4;
      P.redGrace = 0;
      P.flash = 0;
      P.runT = 0;
      P.trail = [];
      A.setScore(0);
      A.setInfo('GREEN · RUN');
    },
    update: function (dt) {
      P.runT += dt;
      P.flash = Math.max(0, P.flash - dt * 3);

      P.lightT -= dt;
      if (P.lightT <= 0) {
        if (P.light === 'green') {
          P.light = 'yellow';
          P.lightT = 0.55;
          A.sfx('tick');
        } else if (P.light === 'yellow') {
          P.light = 'red';
          P.lightT = 1.1;
          P.redGrace = 0.14;
          A.sfx('tick');
        } else {
          P.light = 'green';
          P.lightT = A.rand(1.7, 2.7);
        }
        A.setInfo(P.light === 'red' ? 'RED · STOP' : P.light === 'yellow' ? 'YELLOW · READY' : 'GREEN · RUN');
      }

      var holding = A.pointer.down || A.keys.Space || A.keys.KeyD || A.keys.ArrowRight;

      if (P.light === 'red') {
        P.redGrace -= dt;
        if (holding && P.redGrace <= 0) { caught(); return; }
        P.speed = Math.max(0, P.speed - dt * 1600);
      } else {
        P.speed = Math.min(360 + Math.min(120, P.runT * 3), P.speed + (holding ? 1200 : -1500) * dt);
        if (P.speed < 0) P.speed = 0;
        P.dist += P.speed * dt;
      }

      if (P.speed > 60 && A.chance(dt * 22)) {
        P.trail.push({ x: 250 - A.rand(0, 18), y: A.rand(390, 410), life: 0.4, max: 0.4 });
      }
      for (var i = P.trail.length - 1; i >= 0; i--) {
        P.trail[i].life -= dt;
        if (P.trail[i].life <= 0) P.trail.splice(i, 1);
      }

      A.setScore(Math.floor(P.dist / 8));
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var bg = ctx.createLinearGradient(0, 0, 0, 600);
      bg.addColorStop(0, '#070b14');
      bg.addColorStop(0.55, '#0c0a12');
      bg.addColorStop(1, '#140a10');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 960, 600);

      // distant skyline
      ctx.fillStyle = 'rgba(30, 30, 52, 0.45)';
      for (var i = 0; i < 14; i++) {
        var w = 38 + ((i * 37) % 50);
        var h = 50 + ((i * 71) % 130);
        ctx.fillRect(i * 76 - 20, 300 - h, w, h);
      }

      // road
      ctx.fillStyle = '#080a10';
      ctx.fillRect(0, 340, 960, 180);
      ctx.strokeStyle = 'rgba(255, 77, 109, 0.18)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 340);
      ctx.lineTo(960, 340);
      ctx.stroke();

      var off = (P.dist * 0.55) % 90;
      for (var x = -90; x < 1050; x += 90) {
        ctx.fillStyle = 'rgba(255, 210, 120, 0.18)';
        ctx.fillRect(x - off, 430, 46, 3);
      }
      for (var m = 0; m < 10; m++) {
        var mx = m * 260 - ((P.dist * 0.12) % 260);
        ctx.fillStyle = 'rgba(120, 140, 170, 0.12)';
        ctx.fillRect(mx, 350, 2, 170);
      }

      // player
      for (var t = 0; t < P.trail.length; t++) {
        var tr = P.trail[t];
        ctx.fillStyle = 'rgba(255, 180, 90, ' + (tr.life / tr.max * 0.35) + ')';
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, 4, 0, A.TAU);
        ctx.fill();
      }
      var px = 250;
      var py = 400;
      ctx.save();
      ctx.shadowColor = '#ffb347';
      ctx.shadowBlur = 22;
      ctx.fillStyle = '#fff3d6';
      ctx.beginPath();
      ctx.arc(px, py, 13, 0, A.TAU);
      ctx.fill();
      ctx.restore();

      // speed streaks
      if (P.speed > 100) {
        ctx.strokeStyle = 'rgba(255, 220, 160, ' + Math.min(0.4, P.speed / 900) + ')';
        ctx.lineWidth = 1;
        for (var s = 0; s < 6; s++) {
          var sy = 360 + s * 18;
          ctx.beginPath();
          ctx.moveTo(px - 30 - (P.speed % 60), sy);
          ctx.lineTo(px - 90 - (P.speed % 60), sy);
          ctx.stroke();
        }
      }

      // traffic light
      var lx = 820, ly = 120;
      ctx.fillStyle = 'rgba(5, 8, 12, 0.9)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(lx - 42, ly - 92, 84, 196, 18);
      ctx.fill();
      ctx.stroke();

      var lamps = [
        { c: '#ff4d6d', on: P.light === 'red', y: ly - 52 },
        { c: '#ffd166', on: P.light === 'yellow', y: ly },
        { c: '#4df0b0', on: P.light === 'green', y: ly + 52 }
      ];
      for (var l = 0; l < lamps.length; l++) {
        var L = lamps[l];
        ctx.save();
        if (L.on) { ctx.shadowColor = L.c; ctx.shadowBlur = 30; }
        ctx.fillStyle = L.on ? L.c : 'rgba(255,255,255,0.06)';
        ctx.beginPath();
        ctx.arc(lx, L.y, 23, 0, A.TAU);
        ctx.fill();
        ctx.restore();
      }

      // big distance
      ctx.fillStyle = 'rgba(255, 245, 235, 0.92)';
      ctx.font = '600 64px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(Math.floor(P.dist / 8)).padStart(4, '0'), 70, 150);
      ctx.fillStyle = 'rgba(255, 120, 140, 0.55)';
      ctx.font = '10px "Cascadia Code", Consolas, monospace';
      ctx.fillText('METERS', 72, 196);

      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255, 210, 170, ' + (0.3 + Math.sin(clock * 3) * 0.08) + ')';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('HOLD TO RUN · RELEASE ON RED', 480, 560);
      ctx.textBaseline = 'alphabetic';

      if (P.light === 'red') {
        ctx.fillStyle = 'rgba(255, 40, 70, ' + (0.08 + Math.sin(clock * 8) * 0.03) + ')';
        ctx.fillRect(0, 0, 960, 600);
      }
      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 20, 60, ' + (P.flash * 0.25) + ')';
        ctx.fillRect(0, 0, 960, 600);
      }
    }
  });
})();
