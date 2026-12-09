/* 040 · BLACK HOLE KEEP / 黑洞守望 — survive 45s in the grip of a hungry singularity. */
(function () {
  'use strict';
  var A = Arcade, P = {};
  var CX = 480, CY = 300, HORIZON = 46, GOAL = 45, THRUST = 390;

  function spawnOrb() {
    for (var tries = 0; tries < 30; tries++) {
      var ang = A.rand(A.TAU), rad = A.rand(115, 282);
      var x = CX + Math.cos(ang) * rad, y = CY + Math.sin(ang) * rad;
      if (x < 60 || x > 900 || y < 58 || y > 542) continue;
      if (A.dist(x, y, P.sx, P.sy) < 45) continue;
      P.orbs.push({ x: x, y: y, ph: A.rand(A.TAU) });
      return;
    }
    P.orbs.push({ x: A.rand(120, 840), y: A.rand(90, 510), ph: A.rand(A.TAU) });
  }

  A.create({
    scoreLabel: 'SCORE',
    init: function () {
      P.sx = CX; P.sy = 466; P.vx = 0; P.vy = 0;
      P.orbs = []; P.orbsGot = 0; P.holding = false;
      P.fx = CX; P.fy = 520; P.trail = []; P.flash = 0;
      P.tx = 0; P.ty = 1;
      P.stars = [];
      for (var i = 0; i < 110; i++) {
        P.stars.push({ x: A.rand(960), y: A.rand(600), r: A.rand(0.5, 1.8), a: A.rand(0.12, 0.65), tw: A.rand(0.4, 2.2) });
      }
      for (var k = 0; k < 4; k++) spawnOrb();
      A.setScore(0);
      A.setInfo('ORBS 0 · 45.0s');
    },
    update: function (dt) {
      var t = A.time;
      var dx = P.sx - CX, dy = P.sy - CY, r = Math.hypot(dx, dy) || 1;
      var g = Math.min(760, 165 * Math.pow(215 / Math.max(r, 62), 1.15));
      P.vx += (dx / r) * g * dt;
      P.vy += (dy / r) * g * dt;

      var thrusting = false, tx = 0, ty = 0;
      if (P.holding) {
        var px = P.sx - P.fx, py = P.sy - P.fy, pl = Math.hypot(px, py);
        if (pl < 24) { px = dx / r; py = dy / r; pl = 1; }
        tx = px / pl; ty = py / pl;
        P.vx += tx * THRUST * dt;
        P.vy += ty * THRUST * dt;
        thrusting = true;
      }
      if (A.keys.ArrowLeft || A.keys.KeyA) { P.vx -= THRUST * 0.72 * dt; thrusting = true; }
      if (A.keys.ArrowRight || A.keys.KeyD) { P.vx += THRUST * 0.72 * dt; thrusting = true; }
      if (A.keys.ArrowUp || A.keys.KeyW) { P.vy -= THRUST * 0.72 * dt; thrusting = true; }
      if (A.keys.ArrowDown || A.keys.KeyS) { P.vy += THRUST * 0.72 * dt; thrusting = true; }
      P.vx *= 1 - Math.min(0.9, 0.55 * dt);
      P.vy *= 1 - Math.min(0.9, 0.55 * dt);
      P.sx += P.vx * dt; P.sy += P.vy * dt;
      if (P.sx < 30) { P.sx = 30; P.vx = Math.abs(P.vx) * 0.2; }
      if (P.sx > 930) { P.sx = 930; P.vx = -Math.abs(P.vx) * 0.2; }
      if (P.sy < 46) { P.sy = 46; P.vy = Math.abs(P.vy) * 0.2; }
      if (P.sy > 570) { P.sy = 570; P.vy = -Math.abs(P.vy) * 0.2; }

      P.thrusting = thrusting;
      if (thrusting) {
        P.tx = tx || (A.keys.ArrowLeft ? -1 : A.keys.ArrowRight ? 1 : 0);
        P.ty = ty || (A.keys.ArrowUp ? -1 : A.keys.ArrowDown ? 1 : 0);
        var tl = Math.hypot(P.tx, P.ty) || 1;
        P.tx /= tl; P.ty /= tl;
      }
      P.trail.push([P.sx, P.sy]);
      if (P.trail.length > 26) P.trail.shift();

      if (Math.hypot(P.sx - CX, P.sy - CY) < HORIZON + 10) {
        P.flash = 1;
        A.shake(24); A.buzz(90); A.sfx('fail');
        A.burst(P.sx, P.sy, 40, '178,141,255', { speed: 6, life: 1.1, size: 3 });
        A.over({
          score: P.orbsGot * 10 + Math.floor(t),
          message: '事件视界吞没了飞船。你坚持了 ' + t.toFixed(1) + ' 秒，收集 ' + P.orbsGot + ' 颗光球。'
        });
        return;
      }

      for (var i = P.orbs.length - 1; i >= 0; i--) {
        var o = P.orbs[i];
        o.ph += dt * 1.4;
        if (A.dist(o.x, o.y, P.sx, P.sy) < 24) {
          P.orbs.splice(i, 1); P.orbsGot++;
          A.sfx('coin'); A.buzz(10);
          A.burst(o.x, o.y, 16, '210,190,255', { speed: 3, life: 0.6, size: 2 });
          spawnOrb();
        }
      }
      A.setScore(P.orbsGot * 10 + Math.floor(t));
      A.setInfo('ORBS ' + P.orbsGot + ' · ' + Math.max(0, GOAL - t).toFixed(1) + 's');
      if (t >= GOAL) {
        A.win({ score: P.orbsGot * 10 + GOAL, message: '45 秒到，你还在视界之外。光球 × ' + P.orbsGot + '。' });
      }
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var bg = ctx.createRadialGradient(CX, CY, 30, CX, CY, 560);
      bg.addColorStop(0, 'rgba(38, 20, 58, 0.95)');
      bg.addColorStop(0.55, '#070611');
      bg.addColorStop(1, '#03040a');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, 960, 600);

      for (var s = 0; s < P.stars.length; s++) {
        var st = P.stars[s];
        ctx.fillStyle = 'rgba(200, 190, 255, ' + (st.a * (0.6 + Math.sin(clock * st.tw + s) * 0.4)) + ')';
        ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, A.TAU); ctx.fill();
      }

      var dist = Math.hypot(P.sx - CX, P.sy - CY);
      var danger = Math.max(0, 1 - (dist - 70) / 90);
      for (var i = 3; i >= 1; i--) {
        var rr = HORIZON + i * 24;
        ctx.save(); ctx.translate(CX, CY); ctx.rotate(clock * (0.16 + i * 0.05));
        ctx.strokeStyle = 'rgba(178, 141, 255, ' + (0.1 + i * 0.06 + danger * 0.16) + ')';
        ctx.lineWidth = 2 + danger * 2;
        ctx.beginPath(); ctx.ellipse(0, 0, rr * (1 + danger * 0.03), rr * 0.72, 0, 0.4, A.TAU - 0.9); ctx.stroke();
        ctx.restore();
      }
      var hole = ctx.createRadialGradient(CX, CY, HORIZON * 0.6, CX, CY, HORIZON * 2.6);
      hole.addColorStop(0, 'rgba(120, 60, 200, 0.5)');
      hole.addColorStop(0.45, 'rgba(90, 40, 160, 0.16)');
      hole.addColorStop(1, 'rgba(20, 8, 34, 0)');
      ctx.fillStyle = hole; ctx.beginPath(); ctx.arc(CX, CY, HORIZON * 2.6, 0, A.TAU); ctx.fill();
      ctx.fillStyle = '#010103'; ctx.beginPath(); ctx.arc(CX, CY, HORIZON, 0, A.TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(200, 170, 255, ' + (0.55 + Math.sin(clock * 3) * 0.2 + danger * 0.2) + ')';
      ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(CX, CY, HORIZON + 1, 0, A.TAU); ctx.stroke();
      if (danger > 0.02) {
        ctx.strokeStyle = 'rgba(255, 90, 120, ' + (danger * 0.55) + ')';
        ctx.beginPath(); ctx.arc(CX, CY, HORIZON + 14 + Math.sin(clock * 6) * 3, 0, A.TAU); ctx.stroke();
      }

      for (var o = 0; o < P.orbs.length; o++) {
        var orb = P.orbs[o], pr = 1 + Math.sin(orb.ph) * 0.15;
        ctx.save(); ctx.shadowColor = '#cdb6ff'; ctx.shadowBlur = 18; ctx.fillStyle = 'rgba(235, 225, 255, 0.95)';
        ctx.beginPath(); ctx.arc(orb.x, orb.y, 6 * pr, 0, A.TAU); ctx.fill(); ctx.restore();
        ctx.strokeStyle = 'rgba(178, 141, 255, 0.55)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(orb.x, orb.y, 11 + Math.sin(orb.ph + 1) * 2, 0, A.TAU); ctx.stroke();
      }

      for (var tr = 1; tr < P.trail.length; tr++) {
        var a = P.trail[tr - 1], b = P.trail[tr], k = tr / P.trail.length;
        ctx.strokeStyle = 'rgba(178, 141, 255, ' + (k * 0.3) + ')';
        ctx.lineWidth = 1 + k * 2;
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }

      var spd = Math.hypot(P.vx, P.vy);
      ctx.save(); ctx.translate(P.sx, P.sy);
      if (P.thrusting) {
        var fl = 16 + Math.sin(clock * 40) * 5;
        ctx.fillStyle = 'rgba(255, 190, 120, 0.85)';
        ctx.beginPath();
        ctx.moveTo(-P.tx * 8 - P.ty * 4, -P.ty * 8 + P.tx * 4);
        ctx.lineTo(-P.tx * (8 + fl) - P.ty * 2, -P.ty * (8 + fl) + P.tx * 2);
        ctx.lineTo(-P.tx * 8 + P.ty * 4, -P.ty * 8 - P.tx * 4);
        ctx.closePath(); ctx.fill();
      }
      ctx.rotate(spd > 14 ? Math.atan2(P.vy, P.vx) : -Math.PI / 2);
      ctx.shadowColor = accent; ctx.shadowBlur = 18; ctx.fillStyle = '#f2ecff';
      ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(-8, 7); ctx.lineTo(-4, 0); ctx.lineTo(-8, -7);
      ctx.closePath(); ctx.fill(); ctx.restore();

      var left = Math.max(0, GOAL - A.time);
      ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(235, 225, 255, 0.92)'; ctx.font = '600 30px "Cascadia Code", Consolas, monospace';
      ctx.fillText(left.toFixed(1) + 's', 44, 48);
      ctx.fillStyle = 'rgba(178, 141, 255, 0.5)'; ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('UNTIL RESCUE', 46, 74);
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(200, 170, 255, 0.4)'; ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('HOLD = SHIP REPELS YOUR FINGER · WASD / ARROWS', 480, 578);
      ctx.fillStyle = 'rgba(200, 170, 255, 0.16)'; ctx.font = '600 12px "Cascadia Code", Consolas, monospace';
      ctx.fillText('BLACK HOLE KEEP', 480, 26);
      ctx.textBaseline = 'alphabetic';
      if (P.flash > 0) { ctx.fillStyle = 'rgba(255, 80, 110, ' + (P.flash * 0.3) + ')'; ctx.fillRect(0, 0, 960, 600); }
    },
    onPointerDown: function (x, y) { P.holding = true; P.fx = x; P.fy = y; },
    onPointerMove: function (x, y) { if (P.holding) { P.fx = x; P.fy = y; } },
    onPointerUp: function () { P.holding = false; }
  });
})();
