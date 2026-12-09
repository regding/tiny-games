/* 079 · ONE PIXEL / 一个像素 — follow a faint compass to a hidden goal in three dark fields. */
(function () {
  'use strict';
  var A = Arcade, P = {};
  var MAXV = 255, LIMIT = 180;

  function newGoal() {
    var tries = 0;
    do {
      P.gx = A.rand(70, A.W - 70);
      P.gy = A.rand(100, A.H - 70);
      tries++;
    } while (tries < 40 && A.dist(P.gx, P.gy, P.x, P.y) < 230);
    P.goalPulse = 0;
  }

  function band() {
    var d = A.dist(P.x, P.y, P.gx, P.gy);
    if (d < 55) return 'HERE';
    if (d < 155) return 'NEAR';
    if (d < 320) return 'MID';
    return 'FAR';
  }

  function info() {
    A.setInfo('LEVEL ' + P.level + '/3 · ' + band());
  }

  function arrive() {
    A.sfx('coin'); A.buzz(14);
    A.burst(P.gx, P.gy, 26, '100,210,255', { speed: 4, life: 0.9, size: 3 });
    P.level++;
    if (P.level > 3) {
      var sec = Math.round(A.time * 10) / 10;
      A.win({ score: sec, message: '三个隐藏坐标全部找到，用时 ' + sec + ' 秒。' });
      return;
    }
    P.flash = 1;
    A.sfx('power');
    newGoal();
    info();
  }

  A.create({
    scoreLabel: 'SECONDS', scoreMode: 'low',
    init: function () {
      P.x = A.W / 2; P.y = A.H * 0.56;
      P.vx = 0; P.vy = 0;
      P.level = 1; P.flash = 0; P.shown = -1;
      P.joyOn = false; P.ox = 0; P.oy = 0;
      P.jx = 0; P.jy = 0;
      P.dust = [];
      for (var i = 0; i < 70; i++) {
        P.dust.push({ x: A.rand(A.W), y: A.rand(A.H), r: A.rand(0.4, 1.5), a: A.rand(0.04, 0.2), ph: A.rand(A.TAU) });
      }
      newGoal();
      A.setScore(0); info();
    },
    update: function (dt) {
      var dx = 0, dy = 0;
      if (P.joyOn) { dx = P.jx; dy = P.jy; }
      if (A.keys.ArrowLeft || A.keys.KeyA) dx -= 1;
      if (A.keys.ArrowRight || A.keys.KeyD) dx += 1;
      if (A.keys.ArrowUp || A.keys.KeyW) dy -= 1;
      if (A.keys.ArrowDown || A.keys.KeyS) dy += 1;
      var len = Math.hypot(dx, dy);
      if (len > 1) { dx /= len; dy /= len; }
      P.vx += (dx * MAXV - P.vx) * Math.min(1, dt * 9);
      P.vy += (dy * MAXV - P.vy) * Math.min(1, dt * 9);
      P.x += P.vx * dt; P.y += P.vy * dt;
      P.x = A.clamp(P.x, 26, A.W - 26);
      P.y = A.clamp(P.y, 26, A.H - 26);
      P.flash = Math.max(0, P.flash - dt * 2.6);
      P.goalPulse += dt;
      if (A.dist(P.x, P.y, P.gx, P.gy) < 26) arrive();
      if (A.state !== 'playing') return;
      if (A.time > LIMIT) {
        A.over({ score: 999, message: '三分钟到，隐藏坐标仍未被全部找到。' });
        return;
      }
      if (A.time - P.shown >= 0.1) {
        P.shown = A.time;
        A.setScore(Math.round(A.time * 10) / 10);
        info();
      }
    },
    draw: function (ctx, clock) {
      var W = A.W, H = A.H, accent = A.meta.accent;
      var bg = ctx.createRadialGradient(P.x, P.y, 20, W / 2, H / 2, W * 0.78);
      bg.addColorStop(0, 'rgba(10,30,44,0.8)');
      bg.addColorStop(0.6, '#050a10');
      bg.addColorStop(1, '#020407');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

      for (var i = 0; i < P.dust.length; i++) {
        var d = P.dust[i];
        ctx.fillStyle = 'rgba(140,220,255,' + (d.a * (0.6 + Math.sin(clock * 0.8 + d.ph) * 0.4)) + ')';
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, A.TAU); ctx.fill();
      }

      var ang = Math.atan2(P.gy - P.y, P.gx - P.x);
      // faint arrow at the dot
      ctx.save(); ctx.translate(P.x, P.y); ctx.rotate(ang);
      ctx.strokeStyle = 'rgba(100,210,255,0.16)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(34, 0);
      ctx.moveTo(27, -5); ctx.lineTo(34, 0); ctx.lineTo(27, 5); ctx.stroke();
      ctx.restore();

      // compass
      var cx = W / 2, cy = 62;
      ctx.strokeStyle = 'rgba(100,210,255,0.18)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, 36, 0, A.TAU); ctx.stroke();
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
      ctx.fillStyle = 'rgba(190,240,255,0.8)';
      ctx.shadowColor = accent; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(-8, 7); ctx.lineTo(-3, 0); ctx.lineTo(-8, -7);
      ctx.closePath(); ctx.fill(); ctx.restore();

      // band meter
      var d2 = A.dist(P.x, P.y, P.gx, P.gy);
      var lvl = d2 < 155 ? 3 : d2 < 320 ? 2 : 1;
      for (var b = 0; b < 4; b++) {
        ctx.fillStyle = b < lvl ? 'rgba(100,210,255,0.72)' : 'rgba(100,210,255,0.13)';
        ctx.fillRect(cx - 30 + b * 16, cy + 46, 10, 4);
      }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(150,225,255,0.55)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText(band(), cx, cy + 66);

      // player dot
      ctx.save();
      ctx.shadowColor = accent; ctx.shadowBlur = 16;
      ctx.fillStyle = '#e8fbff';
      ctx.beginPath(); ctx.arc(P.x, P.y, 3, 0, A.TAU); ctx.fill();
      ctx.restore();

      if (P.joyOn) {
        ctx.strokeStyle = 'rgba(100,210,255,0.16)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(P.ox, P.oy, 42, 0, A.TAU); ctx.stroke();
        ctx.fillStyle = 'rgba(100,210,255,0.25)';
        ctx.beginPath(); ctx.arc(P.ox + P.jx * 36, P.oy + P.jy * 36, 5, 0, A.TAU); ctx.fill();
      }

      ctx.fillStyle = 'rgba(160,230,255,0.3)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('DRAG TO STEER · FOLLOW THE COMPASS · 3 LEVELS · 3:00 LIMIT', W / 2, H - 24);
      if (A.state !== 'playing') {
        ctx.fillStyle = 'rgba(160,230,255,0.18)';
        ctx.font = '600 11px "Cascadia Code", Consolas, monospace';
        ctx.fillText('THE GOAL IS INVISIBLE', W / 2, H - 48);
      }
      if (P.flash > 0) { ctx.fillStyle = 'rgba(100,210,255,' + P.flash * 0.12 + ')'; ctx.fillRect(0, 0, W, H); }
    },
    onPointerDown: function (x, y) {
      P.joyOn = true; P.ox = x; P.oy = y; P.jx = 0; P.jy = 0;
    },
    onPointerMove: function (x, y) {
      if (!P.joyOn) return;
      var dx = x - P.ox, dy = y - P.oy, l = Math.hypot(dx, dy);
      if (l > 60) { P.ox = x - dx / l * 60; P.oy = y - dy / l * 60; dx *= 60 / l; dy *= 60 / l; }
      P.jx = dx / 60; P.jy = dy / 60;
    },
    onPointerUp: function () { P.joyOn = false; P.jx = 0; P.jy = 0; }
  });
})();
