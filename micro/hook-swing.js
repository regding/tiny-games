/* 025 · HOOK SWING / 钩索飞荡 — hold to grapple an anchor, release to fly. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var G = 1500, GY = 536;
  function dist(ax, ay, bx, by) { return Math.sqrt((ax - bx) * (ax - bx) + (ay - by) * (ay - by)); }
  function genAhead() {
    while (P.nextX < P.cam + 1700) {
      P.anchors.push({ x: P.nextX, y: A.rand(120, 290), r: 0 });
      P.nextX += A.rand(262, 372);
    }
  }
  function release() {
    if (!P.att) return;
    var p = P.p;
    P.att = false;
    P.anchor = null;
    p.vx = Math.min(780, p.vx * 1.14 + 40);
    p.vy = Math.max(-620, p.vy - 40);
    A.sfx('jump');
    A.buzz(8);
    A.burst(p.x - P.cam, p.y, 10, '77,214,255', { speed: 2.6, life: 0.45, size: 2.4 });
  }
  function grab() {
    if (P.att || A.state !== 'playing') return;
    var p = P.p, best = null, bd = 470;
    for (var i = 0; i < P.anchors.length; i++) {
      var a = P.anchors[i];
      if (a.x < p.x - 30 || a.y > p.y - 26) continue;
      var d = dist(p.x, p.y, a.x, a.y);
      if (d < bd) { bd = d; best = a; }
    }
    if (!best) { A.sfx('click'); return; }
    P.att = true;
    P.anchor = best;
    P.rope = A.clamp(bd, 110, 342);
    P.autoGrace = 999;
    A.sfx('laser');
    A.burst(best.x - P.cam, best.y, 8, '77,214,255', { speed: 2, life: 0.4, size: 2 });
  }
  function die(msg) {
    if (A.state !== 'playing') return;
    A.shake(16);
    A.sfx('fail');
    A.buzz(50);
    A.over({ score: Math.floor(P.best / 10), message: msg });
  }
  A.create({
    scoreLabel: 'M',
    init: function () {
      P.anchors = [{ x: 440, y: 160 }];
      P.nextX = 440 + A.rand(262, 372);
      P.att = true;
      P.anchor = P.anchors[0];
      P.p = { x: 440, y: 420, vx: 320, vy: 0 };
      P.rope = 260;
      P.cam = 140;
      P.best = 440;
      P.autoGrace = 1.15;
      P.trail = [];
      P.stars = [];
      for (var i = 0; i < 70; i++) P.stars.push({ x: A.rand(1100), y: A.rand(500), d: A.rand(0.15, 0.6), a: A.rand(0.06, 0.22) });
      genAhead();
      A.setScore(44);
      A.setInfo('HOLD = GRAPPLE');
    },
    update: function (dt) {
      var p = P.p;
      p.vy += G * dt;
      if (P.att && !A.pointer.down) {
        P.autoGrace -= dt;
        if (P.autoGrace <= 0) release();
      }
      if (P.att && P.anchor) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        var ax = P.anchor.x, ay = P.anchor.y;
        var dx = p.x - ax, dy = p.y - ay;
        var d = Math.sqrt(dx * dx + dy * dy) || 1;
        if (d > P.rope) {
          var nx = dx / d, ny = dy / d;
          p.x = ax + nx * P.rope;
          p.y = ay + ny * P.rope;
          var rad = p.vx * nx + p.vy * ny;
          if (rad > 0) { p.vx -= rad * nx; p.vy -= rad * ny; }
        }
        P.anchor.r = Math.min(1, (P.anchor.r || 0) + dt * 4);
      } else {
        p.vx = Math.min(780, p.vx + 190 * dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      if (p.y < 34) { p.y = 34; p.vy = Math.max(0, p.vy); }
      if (p.y > 526) { die('你撞上了尖刺地面。'); return; }
      P.cam = Math.max(P.cam, p.x - 300);
      genAhead();
      for (var i = P.anchors.length - 1; i >= 0; i--) {
        if (P.anchors[i] !== P.anchor && P.anchors[i].x < P.cam - 160) P.anchors.splice(i, 1);
      }
      P.best = Math.max(P.best, p.x);
      A.setScore(Math.floor(P.best / 10));
      A.setInfo('SPD ' + Math.round(p.vx));
      P.trail.push({ x: p.x - P.cam, y: p.y, life: 0.32 });
      for (var t = P.trail.length - 1; t >= 0; t--) {
        P.trail[t].life -= dt;
        if (P.trail[t].life <= 0) P.trail.splice(t, 1);
      }
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var bg = ctx.createLinearGradient(0, 0, 0, A.H);
      bg.addColorStop(0, '#061826');
      bg.addColorStop(0.55, '#051019');
      bg.addColorStop(1, '#03070b');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, A.W, A.H);
      // parallax stars
      for (var s = 0; s < P.stars.length; s++) {
        var st = P.stars[s];
        var sx = ((st.x - P.cam * st.d) % 1100 + 1100) % 1100 - 70;
        ctx.fillStyle = 'rgba(160,225,255,' + st.a + ')';
        ctx.beginPath();
        ctx.arc(sx, st.y, 1.3, 0, A.TAU);
        ctx.fill();
      }
      // distance markers
      ctx.textAlign = 'center';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      var startM = Math.floor(P.cam / 300) * 300;
      for (var m = startM; m < P.cam + 1100; m += 300) {
        var mx = m - P.cam;
        if (mx < 0 || mx > 960) continue;
        ctx.strokeStyle = 'rgba(77,214,255,0.08)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(mx, 400); ctx.lineTo(mx, GY); ctx.stroke();
        ctx.fillStyle = 'rgba(77,214,255,0.25)';
        ctx.fillText(Math.round(m / 10) + 'm', mx, 394);
      }
      // anchors
      for (var i = 0; i < P.anchors.length; i++) {
        var a = P.anchors[i];
        var ax2 = a.x - P.cam;
        if (ax2 < -60 || ax2 > 1020) continue;
        var live = a === P.anchor;
        ctx.save();
        ctx.shadowColor = accent;
        ctx.shadowBlur = live ? 24 : 10;
        ctx.strokeStyle = live ? 'rgba(190,240,255,0.95)' : 'rgba(77,214,255,0.45)';
        ctx.lineWidth = live ? 2.5 : 1.5;
        ctx.beginPath();
        ctx.arc(ax2, a.y, 9 + (a.r || 0) * 3, 0, A.TAU);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath();
        ctx.arc(ax2, a.y, 2.5, 0, A.TAU);
        ctx.fill();
      }
      // cable
      var p = P.p, px = p.x - P.cam, py = p.y;
      if (P.att && P.anchor) {
        var a2x = P.anchor.x - P.cam;
        ctx.save();
        ctx.shadowColor = accent;
        ctx.shadowBlur = 10;
        ctx.strokeStyle = 'rgba(160,235,255,0.8)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(a2x, P.anchor.y);
        ctx.stroke();
        ctx.restore();
      }
      // ground spikes
      ctx.fillStyle = '#081019';
      ctx.fillRect(0, GY, A.W, A.H - GY);
      ctx.fillStyle = 'rgba(255,80,115,0.65)';
      var off = P.cam % 26;
      for (var gx = -off - 26; gx < A.W + 26; gx += 26) {
        ctx.beginPath();
        ctx.moveTo(gx, GY);
        ctx.lineTo(gx + 13, GY + 20);
        ctx.lineTo(gx + 26, GY);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255,80,115,0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, GY); ctx.lineTo(A.W, GY);
      ctx.stroke();
      // trail
      for (var t = 0; t < P.trail.length; t++) {
        var tr = P.trail[t];
        ctx.fillStyle = 'rgba(120,225,255,' + (tr.life * 0.5) + ')';
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, 8 * (tr.life / 0.32), 0, A.TAU);
        ctx.fill();
      }
      // speed lines
      var spd = Math.min(1, Math.abs(p.vx) / 620);
      for (var l = 0; l < 5; l++) {
        var ly = py + A.rand(-34, 34);
        ctx.strokeStyle = 'rgba(120,225,255,' + (spd * 0.16) + ')';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px - 30 - l * 18, ly);
        ctx.lineTo(px - 90 - l * 24 - spd * 40, ly);
        ctx.stroke();
      }
      // astronaut
      ctx.save();
      ctx.shadowColor = accent;
      ctx.shadowBlur = 18;
      ctx.fillStyle = 'rgba(225,248,255,0.95)';
      ctx.beginPath();
      ctx.arc(px, py, 11, 0, A.TAU);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = 'rgba(20,60,90,0.95)';
      ctx.beginPath();
      ctx.arc(px + 3, py - 1, 6, 0, A.TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(120,225,255,0.9)';
      ctx.beginPath();
      ctx.arc(px + 5, py - 2, 1.8, 0, A.TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(225,248,255,0.55)';
      ctx.beginPath();
      ctx.roundRect(px - 6, py + 10, 12, 8, 3);
      ctx.fill();
      ctx.fillStyle = 'rgba(140,225,255,' + (0.3 + Math.sin(clock * 3) * 0.08) + ')';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('HOLD TO GRAPPLE · RELEASE TO FLY · MIND THE GROUND', 480, 582);
      ctx.textAlign = 'left';
    },
    onPointerDown: function () { grab(); },
    onPointerUp: function () { release(); }
  });
})();