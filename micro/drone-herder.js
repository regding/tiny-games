/* 024 · DRONE HERDER / 无人机牧人 — drag a repulsor ring to push six drones into the pen. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var RUN = 60;
  var L = 40, R = 920, T = 42, B = 560;
  var PEN = { x: 338, y: 44, w: 284, h: 104 };
  var RR = 96;
  function drone(i) {
    return {
      x: L + 40 + A.rand(R - L - 80),
      y: 320 + A.rand(180),
      ang: A.rand(A.TAU),
      spd: A.rand(42, 66),
      vx: 0, vy: 0, spin: A.rand(0, 6), pen: false, slot: 0, bob: A.rand(0, 6)
    };
  }
  function inPen(d) {
    return d.x > PEN.x + 10 && d.x < PEN.x + PEN.w - 10 && d.y > PEN.y + 10 && d.y < PEN.y + PEN.h - 10;
  }
  function slotPos(slot) {
    var col = slot % 3, row = (slot / 3) | 0;
    return { x: PEN.x + 54 + col * 88, y: PEN.y + 36 + row * 42 };
  }
  A.create({
    scoreLabel: 'SEC',
    init: function () {
      P.drones = [];
      for (var i = 0; i < 6; i++) P.drones.push(drone(i));
      P.herded = 0;
      P.rx = 480;
      P.ry = 420;
      P.tx = 480;
      P.ty = 420;
      P.pulse = 0;
      P.flash = 0;
      P.stars = [];
      for (var s = 0; s < 42; s++) P.stars.push({ x: A.rand(A.W), y: A.rand(A.H), a: A.rand(0.03, 0.12) });
      A.setScore(0);
      A.setInfo('HERDED 0/6');
    },
    update: function (dt) {
      var left = Math.max(0, RUN - A.time);
      A.setScore(Math.ceil(left));
      A.setInfo('HERDED ' + P.herded + '/6');
      if (left <= 0) {
        A.over({ score: 0, message: '时间到，只赶进 ' + P.herded + ' 架。' });
        return;
      }
      // repulsor follows drag
      if (A.pointer.down) { P.tx = A.pointer.x; P.ty = A.pointer.y; }
      P.tx = A.clamp(P.tx, L + 20, R - 20);
      P.ty = A.clamp(P.ty, T + 20, B - 20);
      P.rx = A.lerp(P.rx, P.tx, Math.min(1, dt * 16));
      P.ry = A.lerp(P.ry, P.ty, Math.min(1, dt * 16));
      P.pulse += dt * 2.6;
      P.flash = Math.max(0, P.flash - dt * 3);
      for (var i = 0; i < P.drones.length; i++) {
        var d = P.drones[i];
        d.spin += dt * 14;
        if (d.pen) {
          var sp = slotPos(d.slot);
          d.x = A.lerp(d.x, sp.x, Math.min(1, dt * 4));
          d.y = A.lerp(d.y, sp.y + Math.sin(P.pulse + d.bob) * 2.5, Math.min(1, dt * 4));
          continue;
        }
        // wander
        d.wander = (d.wander || 0) - dt;
        if (d.wander <= 0) {
          d.ang += A.rand(-1.8, 1.8);
          d.wander = A.rand(0.7, 1.9);
        }
        d.vx += (Math.cos(d.ang) * d.spd - d.vx) * Math.min(1, dt * 1.7);
        d.vy += (Math.sin(d.ang) * d.spd - d.vy) * Math.min(1, dt * 1.7);
        // repulsor
        if (A.pointer.down) {
          var dx = d.x - P.rx, dy = d.y - P.ry;
          var dist = Math.sqrt(dx * dx + dy * dy) || 1;
          if (dist < RR) {
            var f = (1 - dist / RR) * 980 * dt;
            d.vx += (dx / dist) * f;
            d.vy += (dy / dist) * f;
          }
        }
        var sp2 = Math.sqrt(d.vx * d.vx + d.vy * d.vy);
        if (sp2 > 210) { d.vx *= 210 / sp2; d.vy *= 210 / sp2; }
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        if (d.x < L + 16) { d.x = L + 16; d.vx = Math.abs(d.vx); d.ang = Math.PI - d.ang; }
        if (d.x > R - 16) { d.x = R - 16; d.vx = -Math.abs(d.vx); d.ang = Math.PI - d.ang; }
        if (d.y < T + 16) { d.y = T + 16; d.vy = Math.abs(d.vy); d.ang = -d.ang; }
        if (d.y > B - 16) { d.y = B - 16; d.vy = -Math.abs(d.vy); d.ang = -d.ang; }
        if (inPen(d)) {
          d.pen = true;
          d.slot = P.herded;
          P.herded++;
          P.flash = 0.8;
          A.sfx('coin');
          A.buzz(14);
          A.burst(d.x, d.y, 16, '94,242,192', { speed: 3.4, life: 0.6, size: 3 });
          if (P.herded >= 6) {
            A.win({ score: Math.ceil(left), message: '六架全部归位，还剩 ' + Math.ceil(left) + ' 秒。' });
            return;
          }
        }
      }
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var bg = ctx.createRadialGradient(480, 300, 60, 480, 300, 660);
      bg.addColorStop(0, '#071a17');
      bg.addColorStop(0.65, '#050b10');
      bg.addColorStop(1, '#030608');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, A.W, A.H);
      for (var s = 0; s < P.stars.length; s++) {
        ctx.fillStyle = 'rgba(94,242,192,' + P.stars[s].a + ')';
        ctx.beginPath();
        ctx.arc(P.stars[s].x, P.stars[s].y, 1.1, 0, A.TAU);
        ctx.fill();
      }
      // field grid
      ctx.strokeStyle = 'rgba(94,242,192,0.05)';
      ctx.lineWidth = 1;
      for (var gx = L; gx <= R; gx += 80) {
        ctx.beginPath(); ctx.moveTo(gx, T); ctx.lineTo(gx, B); ctx.stroke();
      }
      for (var gy = T; gy <= B; gy += 80) {
        ctx.beginPath(); ctx.moveTo(L, gy); ctx.lineTo(R, gy); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(94,242,192,0.18)';
      ctx.strokeRect(L, T, R - L, B - T);
      // pen
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(PEN.x, PEN.y, PEN.w, PEN.h, 16);
      ctx.clip();
      ctx.fillStyle = 'rgba(94,242,192,0.055)';
      ctx.fillRect(PEN.x, PEN.y, PEN.w, PEN.h);
      ctx.strokeStyle = 'rgba(94,242,192,0.12)';
      ctx.lineWidth = 10;
      for (var k = -PEN.h; k < PEN.w; k += 34) {
        ctx.beginPath();
        ctx.moveTo(PEN.x + k, PEN.y + PEN.h);
        ctx.lineTo(PEN.x + k + PEN.h, PEN.y);
        ctx.stroke();
      }
      ctx.restore();
      ctx.save();
      ctx.shadowColor = accent;
      ctx.shadowBlur = 18;
      ctx.strokeStyle = 'rgba(94,242,192,0.75)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(PEN.x, PEN.y + PEN.h);
      ctx.lineTo(PEN.x, PEN.y + 10);
      ctx.quadraticCurveTo(PEN.x, PEN.y, PEN.x + 10, PEN.y);
      ctx.lineTo(PEN.x + PEN.w - 10, PEN.y);
      ctx.quadraticCurveTo(PEN.x + PEN.w, PEN.y, PEN.x + PEN.w, PEN.y + 10);
      ctx.lineTo(PEN.x + PEN.w, PEN.y + PEN.h);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = 'rgba(94,242,192,0.5)';
      ctx.font = '10px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PEN', PEN.x + PEN.w / 2, PEN.y + PEN.h + 22);
      // repulsor
      var on = A.pointer.down;
      for (var r = 0; r < 3; r++) {
        var k2 = (P.pulse + r * 0.33) % 1;
        ctx.strokeStyle = 'rgba(94,242,192,' + ((1 - k2) * (on ? 0.35 : 0.12)) + ')';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(P.rx, P.ry, RR * (0.55 + k2 * 0.55), 0, A.TAU);
        ctx.stroke();
      }
      ctx.save();
      ctx.shadowColor = accent;
      ctx.shadowBlur = on ? 24 : 10;
      ctx.strokeStyle = 'rgba(180,255,230,' + (on ? 0.9 : 0.35) + ')';
      ctx.lineWidth = on ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.arc(P.rx, P.ry, RR, 0, A.TAU);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = 'rgba(200,255,235,' + (on ? 0.7 : 0.3) + ')';
      ctx.beginPath();
      ctx.arc(P.rx, P.ry, 4, 0, A.TAU);
      ctx.fill();
      // drones
      for (var i = 0; i < P.drones.length; i++) {
        var d = P.drones[i];
        var col = d.pen ? 'rgba(160,255,220,0.85)' : 'rgba(94,242,192,0.95)';
        ctx.save();
        ctx.shadowColor = accent;
        ctx.shadowBlur = d.pen ? 6 : 14;
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(d.x, d.y, 15, 0, A.TAU);
        ctx.stroke();
        ctx.fillStyle = d.pen ? 'rgba(94,242,192,0.12)' : 'rgba(94,242,192,0.22)';
        ctx.fill();
        ctx.restore();
        // rotors
        for (var q = 0; q < 4; q++) {
          var a = d.spin + q * Math.PI / 2;
          var ox = Math.cos(a) * 20, oy = Math.sin(a) * 20;
          ctx.fillStyle = 'rgba(190,255,235,0.55)';
          ctx.beginPath();
          ctx.arc(d.x + ox, d.y + oy, 3, 0, A.TAU);
          ctx.fill();
          ctx.strokeStyle = 'rgba(94,242,192,0.25)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(d.x + Math.cos(a) * 12, d.y + Math.sin(a) * 12);
          ctx.lineTo(d.x + ox, d.y + oy);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(220,255,245,0.9)';
        ctx.beginPath();
        ctx.arc(d.x, d.y, 3.5, 0, A.TAU);
        ctx.fill();
      }
      // timer
      var frac = Math.max(0, 1 - A.time / RUN);
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      ctx.beginPath(); ctx.roundRect(L, 576, R - L, 7, 3.5); ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.roundRect(L, 576, Math.max(4, (R - L) * frac), 7, 3.5); ctx.fill();
      ctx.fillStyle = 'rgba(150,255,220,' + (0.3 + Math.sin(clock * 3) * 0.08) + ')';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('DRAG THE RING TO PUSH DRONES UP INTO THE PEN', 480, 596);
      ctx.textAlign = 'left';
      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(94,242,192,' + (P.flash * 0.05) + ')';
        ctx.fillRect(0, 0, A.W, A.H);
      }
    }
  });
})();