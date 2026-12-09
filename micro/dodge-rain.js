/* 009 · DODGE RAIN / 躲避暴雨 — drag the light through falling rain. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var RAD = 12;

  function resetInput() {
    P.targetX = P.x;
    P.targetY = P.y;
    P.dragging = false;
  }

  A.create({
    scoreLabel: 'SCORE',
    init: function () {
      P.x = 480;
      P.y = 460;
      P.vx = 0;
      P.vy = 0;
      P.drops = [];
      P.spawnT = 0.4;
      P.t = 0;
      P.graze = 0;
      P.flash = 0;
      P.alive = true;
      P.px0 = 0;
      P.py0 = 0;
      P.ox = 0;
      P.oy = 0;
      P.targetX = P.x;
      P.targetY = P.y;
      P.dragging = false;
      P.speedMul = 1;
      A.setScore(0);
      A.setInfo('GRAZE 0');
    },
    update: function (dt) {
      P.t += dt;
      P.flash = Math.max(0, P.flash - dt * 3);

      var ax = 0;
      var ay = 0;
      if (A.keys.ArrowLeft || A.keys.KeyA) ax -= 1;
      if (A.keys.ArrowRight || A.keys.KeyD) ax += 1;
      if (A.keys.ArrowUp || A.keys.KeyW) ay -= 1;
      if (A.keys.ArrowDown || A.keys.KeyS) ay += 1;
      if (ax || ay) {
        var l = Math.hypot(ax, ay) || 1;
        P.x += (ax / l) * 340 * dt;
        P.y += (ay / l) * 340 * dt;
        P.targetX = P.x;
        P.targetY = P.y;
      }

      if (P.dragging) {
        var k = 1 - Math.exp(-16 * dt);
        P.x += (P.targetX - P.x) * k;
        P.y += (P.targetY - P.y) * k;
      }
      P.x = A.clamp(P.x, 18, 942);
      P.y = A.clamp(P.y, 40, 570);

      P.spawnT -= dt;
      if (P.spawnT <= 0) {
        var difficulty = Math.min(1, P.t / 40);
        P.spawnT = A.rand(0.11, 0.20) - difficulty * 0.04;
        if (P.spawnT < 0.045) P.spawnT = 0.045;
        var count = A.chance(0.2 + difficulty * 0.25) ? 2 : 1;
        for (var c = 0; c < count; c++) {
          P.drops.push({
            x: A.rand(-10, 970),
            y: A.rand(-90, -20),
            len: A.rand(26, 70),
            vy: A.rand(230, 380) + difficulty * 220,
            grazed: false
          });
        }
      }

      for (var i = P.drops.length - 1; i >= 0; i--) {
        var d = P.drops[i];
        d.y += d.vy * dt;
        if (d.y > 620) { P.drops.splice(i, 1); continue; }

        var cx = A.clamp(P.x, d.x - 2, d.x + 2);
        var cy = A.clamp(P.y, d.y, d.y + d.len);
        var dd = A.dist(P.x, P.y, cx, cy);
        if (dd < RAD + 2) {
          P.alive = false;
          P.flash = 1;
          A.shake(18);
          A.sfx('fail');
          A.buzz(70);
          A.burst(P.x, P.y, 26, '190,170,255', { speed: 5, life: 0.8 });
          A.over({
            score: Math.floor(P.t * 10) + P.graze * 5,
            message: '雨追上了你。撑了 ' + P.t.toFixed(1) + ' 秒。'
          });
          return;
        }
        if (!d.grazed && Math.abs(d.y + d.len * 0.5 - P.y) < 60 && Math.abs(d.x - P.x) < 38) {
          d.grazed = true;
          P.graze++;
          A.setInfo('GRAZE ' + P.graze);
          A.burst(d.x, d.y + d.len, 4, '150,255,220', { speed: 1.6, life: 0.35, size: 2 });
        }
      }

      A.setScore(Math.floor(P.t * 10) + P.graze * 5);
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var bg = ctx.createRadialGradient(480, 360, 40, 480, 360, 620);
      bg.addColorStop(0, 'rgba(22, 18, 46, 0.9)');
      bg.addColorStop(0.7, '#06070d');
      bg.addColorStop(1, '#03050a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 960, 600);

      // grid floor
      ctx.strokeStyle = 'rgba(155, 140, 255, 0.05)';
      ctx.lineWidth = 1;
      for (var gx = 0; gx < 960; gx += 80) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, 600); ctx.stroke();
      }
      for (var gy = 0; gy < 600; gy += 80) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(960, gy); ctx.stroke();
      }

      // rain
      for (var i = 0; i < P.drops.length; i++) {
        var d = P.drops[i];
        var grd = ctx.createLinearGradient(d.x, d.y, d.x, d.y + d.len);
        grd.addColorStop(0, 'rgba(190, 170, 255, 0)');
        grd.addColorStop(0.6, 'rgba(200, 185, 255, 0.6)');
        grd.addColorStop(1, 'rgba(255, 240, 255, 0.9)');
        ctx.strokeStyle = grd;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x, d.y + d.len);
        ctx.stroke();
      }

      // player
      ctx.save();
      ctx.shadowColor = accent;
      ctx.shadowBlur = 24;
      ctx.fillStyle = '#f0eaff';
      ctx.beginPath();
      ctx.arc(P.x, P.y, RAD - 3, 0, A.TAU);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = 'rgba(190, 170, 255, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(P.x, P.y, 24 + Math.sin(clock * 4) * 3, 0, A.TAU);
      ctx.stroke();

      // target line while dragging
      if (P.dragging) {
        ctx.strokeStyle = 'rgba(190, 170, 255, 0.12)';
        ctx.setLineDash([3, 6]);
        ctx.beginPath();
        ctx.arc(P.targetX, P.targetY, 14, 0, A.TAU);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.fillStyle = 'rgba(200, 190, 255, 0.9)';
      ctx.font = '600 38px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(P.t.toFixed(1) + 's', 60, 58);
      ctx.fillStyle = 'rgba(160, 145, 230, 0.45)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('SURVIVED', 62, 84);

      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(170, 155, 240, ' + (0.22 + Math.sin(clock * 2.2) * 0.05) + ')';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('DRAG TO MOVE · WASD / ARROWS', 480, 574);
      ctx.textBaseline = 'alphabetic';

      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 60, 90, ' + (P.flash * 0.2) + ')';
        ctx.fillRect(0, 0, 960, 600);
      }
    },
    onPointerDown: function (x, y) {
      P.dragging = true;
      P.ox = x;
      P.oy = y;
      P.px0 = P.x;
      P.py0 = P.y;
      P.targetX = P.x;
      P.targetY = P.y;
    },
    onPointerMove: function (x, y) {
      if (!P.dragging) return;
      P.targetX = A.clamp(P.px0 + (x - P.ox), 18, 942);
      P.targetY = A.clamp(P.py0 + (y - P.oy), 40, 570);
    },
    onPointerUp: function () {
      P.dragging = false;
    }
  });
})();
