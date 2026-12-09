/* 073 · SUMO PUSH / 相扑推挤 — drag to dash and shove the CPU out of the ring. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var MONO = '"Cascadia Code", Consolas, monospace';
  var CX = 480, CY = 315, R = 248, SR = 34;

  function sync() {
    var s = 'ROUND ' + P.round + ' · YOU ' + P.wins + ' — CPU ' + P.losses;
    if (s !== P.info) { P.info = s; A.setInfo(s); }
  }

  function resetPositions() {
    P.p = { x: CX - 118, y: CY, vx: 0, vy: 0 };
    P.a = { x: CX + 118, y: CY, vx: 0, vy: 0 };
    P.cool = 0;
    P.aiT = 0.8;
    P.drag = null;
    P.flash = 0;
  }

  function dashPlayer() {
    if (P.phase !== 'fight' || !P.drag) return;
    var dx = P.drag.x - P.drag.sx, dy = P.drag.y - P.drag.sy;
    var len = Math.hypot(dx, dy);
    if (len < 16) {
      dx = P.drag.x - P.p.x;
      dy = P.drag.y - P.p.y;
      len = Math.hypot(dx, dy);
      if (len < 16) {
        dx = P.a.x - P.p.x;
        dy = P.a.y - P.p.y;
        len = Math.hypot(dx, dy) || 1;
      }
    }
    if (P.cool > 0) { A.sfx('tick'); P.drag = null; return; }
    var pw = A.clamp(len * 2.1, 170, 480);
    P.p.vx += dx / len * pw;
    P.p.vy += dy / len * pw;
    P.cool = 0.6;
    A.sfx('jump');
    A.buzz(8);
    A.burst(P.p.x, P.p.y, 10, '255, 179, 71', { speed: 2.6, life: 0.4 });
    P.drag = null;
  }

  function aiDash(dt) {
    var d = A.dist(P.a.x, P.a.y, CX, CY);
    var ang;
    if (d > R - 92) {
      ang = Math.atan2(CY - P.a.y, CX - P.a.x);
    } else {
      var px = P.p.x - CX, py = P.p.y - CY;
      var pl = Math.hypot(px, py) || 1;
      var tx = P.p.x + px / pl * 55, ty = P.p.y + py / pl * 55;
      ang = Math.atan2(ty - P.a.y, tx - P.a.x) + A.rand(-0.08, 0.08);
    }
    var pw = 380 + A.rand(0, 170);
    P.a.vx += Math.cos(ang) * pw;
    P.a.vy += Math.sin(ang) * pw;
    A.sfx('thud');
    A.burst(P.a.x, P.a.y, 8, '255, 180, 190', { speed: 2.2, life: 0.35 });
  }

  function out(o) {
    if (P.phase !== 'fight') return;
    var playerOut = o === P.p;
    P.outText = playerOut ? 'YOU ARE OUT' : 'CPU OUT';
    if (playerOut) {
      P.losses++;
      A.sfx('fail'); A.shake(20); A.buzz(70);
    } else {
      P.wins++;
      A.sfx('win'); A.shake(14); A.buzz(35);
    }
    A.setScore(P.wins);
    A.burst(o.x, o.y, 28, playerOut ? '255, 120, 130' : '255, 210, 140', { speed: 4.4, life: 0.7 });
    P.phase = 'settle';
    P.t = 1.5;
    P.flash = 1;
    sync();
  }

  A.create({
    scoreLabel: 'ROUNDS',
    init: function () {
      P.wins = 0; P.losses = 0; P.round = 1; P.score = 0;
      P.phase = 'fight'; P.t = 0; P.info = ''; P.outText = '';
      resetPositions();
      A.setScore(0);
      sync();
    },
    update: function (dt) {
      P.flash = Math.max(0, P.flash - dt * 2);
      if (P.phase === 'settle') {
        P.t -= dt;
        if (P.t <= 0) {
          if (P.wins >= 3) {
            A.win({ score: P.wins, message: '三回合把 CPU 推出土俵，横纲级表现。' });
          } else if (P.losses >= 3) {
            A.over({ score: P.wins, message: 'CPU 先拿三回合，你只赢了 ' + P.wins + ' 场。' });
          } else {
            P.round++;
            P.phase = 'fight';
            resetPositions();
            sync();
          }
        }
        return;
      }

      // player cool + AI dash
      P.cool = Math.max(0, P.cool - dt);
      P.aiT -= dt;
      if (P.aiT <= 0) { aiDash(dt); P.aiT = A.rand(0.65, 1.0); }

      var p = P.p, a = P.a;
      p.x += p.vx * dt; p.y += p.vy * dt;
      a.x += a.vx * dt; a.y += a.vy * dt;
      var fr = Math.pow(0.13, dt);
      p.vx *= fr; p.vy *= fr;
      a.vx *= fr; a.vy *= fr;

      // elastic collision
      var dx = a.x - p.x, dy = a.y - p.y;
      var d = Math.hypot(dx, dy) || 0.001;
      if (d < SR * 2) {
        var nx = dx / d, ny = dy / d;
        var overlap = SR * 2 - d;
        p.x -= nx * overlap / 2; p.y -= ny * overlap / 2;
        a.x += nx * overlap / 2; a.y += ny * overlap / 2;
        var rel = (a.vx - p.vx) * nx + (a.vy - p.vy) * ny;
        if (rel < 0) {
          var j = -(1.18) * rel / 2;
          p.vx -= j * nx; p.vy -= j * ny;
          a.vx += j * nx; a.vy += j * ny;
          if (rel < -55) {
            var mx = (p.x + a.x) / 2, my = (p.y + a.y) / 2;
            A.shake(Math.min(14, -rel * 0.03));
            A.sfx('hit');
            A.buzz(14);
            A.burst(mx, my, 12, '255, 220, 180', { speed: 3, life: 0.4 });
          }
        }
      }

      if (A.dist(p.x, p.y, CX, CY) > R - 6) { out(p); return; }
      if (A.dist(a.x, a.y, CX, CY) > R - 6) { out(a); return; }
    },
    draw: function (ctx, clock) {
      var bg = ctx.createRadialGradient(CX, CY, 60, CX, CY, 560);
      bg.addColorStop(0, 'rgba(42, 26, 8, 0.95)');
      bg.addColorStop(0.7, '#0b0804');
      bg.addColorStop(1, '#040302');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, 960, 600);

      // ring
      var rg = ctx.createRadialGradient(CX, CY, 20, CX, CY, R);
      rg.addColorStop(0, 'rgba(255, 196, 110, 0.13)');
      rg.addColorStop(0.7, 'rgba(255, 179, 71, 0.05)');
      rg.addColorStop(1, 'rgba(255, 179, 71, 0.01)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(CX, CY, R, 0, A.TAU); ctx.fill();
      ctx.save();
      ctx.shadowColor = '#ffb347'; ctx.shadowBlur = 22;
      ctx.strokeStyle = 'rgba(255, 199, 110, 0.9)';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(CX, CY, R, 0, A.TAU); ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = 'rgba(255, 230, 190, 0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(CX, CY, R - 16, 0, A.TAU); ctx.stroke();
      ctx.setLineDash([2, 16]);
      ctx.strokeStyle = 'rgba(255, 230, 190, 0.12)';
      ctx.beginPath(); ctx.moveTo(CX, CY - R + 20); ctx.lineTo(CX, CY + R - 20); ctx.stroke();
      ctx.setLineDash([]);

      // power cooldown arc
      if (P.cool > 0) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(P.p.x, P.p.y, SR + 8, -Math.PI / 2, -Math.PI / 2 + A.TAU * (1 - P.cool / 0.6));
        ctx.stroke();
      }

      // player
      drawSumo(ctx, P.p, '#ffb347', '#5a3408', 1);
      drawSumo(ctx, P.a, '#ff8a9a', '#4a1018', -1);

      // aim arrow
      if (P.drag && P.phase === 'fight') {
        var dx = P.drag.x - P.drag.sx, dy = P.drag.y - P.drag.sy;
        var len = Math.min(150, Math.hypot(dx, dy));
        if (len > 8) {
          var ux = dx / (Math.hypot(dx, dy) || 1), uy = dy / (Math.hypot(dx, dy) || 1);
          var ex = P.p.x + ux * (SR + len), ey = P.p.y + uy * (SR + len);
          ctx.strokeStyle = 'rgba(255, 230, 170, 0.9)';
          ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(P.p.x + ux * SR, P.p.y + uy * SR); ctx.lineTo(ex, ey); ctx.stroke();
          ctx.fillStyle = 'rgba(255, 230, 170, 0.95)';
          ctx.beginPath();
          ctx.moveTo(ex + ux * 14, ey + uy * 14);
          ctx.lineTo(ex - uy * 9, ey + ux * 9);
          ctx.lineTo(ex + uy * 9, ey - ux * 9);
          ctx.closePath(); ctx.fill();
        }
      }

      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 240, 220, 0.94)';
      ctx.font = '600 24px ' + MONO;
      ctx.fillText('SUMO PUSH', CX, 40);
      ctx.fillStyle = 'rgba(255, 179, 71, 0.42)';
      ctx.font = '9px ' + MONO;
      ctx.fillText('DRAG TO AIM · RELEASE TO DASH · FIRST TO 3', CX, 66);

      // round pips
      for (var i = 0; i < 3; i++) {
        ctx.fillStyle = i < P.wins ? 'rgba(140, 255, 190, 0.9)' : 'rgba(255,255,255,0.1)';
        ctx.beginPath(); ctx.arc(CX - 70 + i * 20, 552, 5, 0, A.TAU); ctx.fill();
        ctx.fillStyle = i < P.losses ? 'rgba(255, 100, 110, 0.9)' : 'rgba(255,255,255,0.1)';
        ctx.beginPath(); ctx.arc(CX + 30 + i * 20, 552, 5, 0, A.TAU); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255, 200, 140, 0.4)';
      ctx.font = '9px ' + MONO;
      ctx.fillText('YOU', CX - 104, 552);
      ctx.fillText('CPU', CX + 104, 552);

      if (P.phase === 'settle') {
        ctx.fillStyle = 'rgba(10, 8, 4, 0.6)';
        ctx.fillRect(0, 0, 960, 600);
        ctx.fillStyle = 'rgba(255, 235, 200, 0.95)';
        ctx.font = '600 28px ' + MONO;
        ctx.fillText(P.outText || 'RING OUT', CX, CY);
      }

      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 220, 160, ' + P.flash * 0.08 + ')';
        ctx.fillRect(0, 0, 960, 600);
      }
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.phase !== 'fight') return;
      P.drag = { sx: x, sy: y, x: x, y: y };
    },
    onPointerMove: function (x, y) {
      if (P.drag) { P.drag.x = x; P.drag.y = y; }
    },
    onPointerUp: function (x, y) {
      if (!P.drag) return;
      P.drag.x = x; P.drag.y = y;
      dashPlayer();
    }
  });

  function drawSumo(ctx, o, col, dark, face) {
    ctx.save();
    ctx.shadowColor = col; ctx.shadowBlur = 18;
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(o.x, o.y, SR, 0, A.TAU); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.arc(o.x, o.y - SR * 0.62, SR * 0.2, 0, A.TAU); ctx.fill();
    // belt
    ctx.strokeStyle = 'rgba(20, 12, 6, 0.65)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(o.x - SR * 0.9, o.y + SR * 0.18);
    ctx.lineTo(o.x + SR * 0.9, o.y + SR * 0.18);
    ctx.stroke();
    // face
    ctx.fillStyle = 'rgba(25, 12, 8, 0.85)';
    ctx.beginPath(); ctx.arc(o.x + face * 9, o.y - 6, 3.2, 0, A.TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(o.x + face * 9, o.y + 8, 3.2, 0, A.TAU); ctx.fill();
    ctx.restore();
  }
})();
