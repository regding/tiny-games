/* 026 · WALL JUMPER / 蹬墙者 — tap a wall half to leap across and climb the shaft. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var L = 250, R = 710, PW = 15;
  var G = 1650, JX = 880, JY = -780;
  function burst(x, y) {
    A.burst(x, y, 12, '178,141,255', { speed: 3.2, life: 0.5, size: 2.6 });
  }
  function jump(side) {
    if (A.state !== 'playing') return;
    var p = P.p;
    var nearL = p.x <= L + PW + 22, nearR = p.x >= R - PW - 22;
    if (side === 0 && !nearL) side = nearR ? 1 : -1;
    if (side === 1 && !nearR) side = nearL ? 0 : -1;
    if (side < 0) { A.sfx('click'); return; }
    P.grip = 0;
    P.launched = true;
    p.vx = side === 0 ? JX : -JX;
    p.vy = JY;
    A.sfx('jump');
    A.buzz(10);
    burst(side === 0 ? L + 6 : R - 6, p.y - P.camY);
  }
  function genSpikes() {
    while (P.spikeY > P.minY - 1500) {
      P.spikes.push({ side: P.spikeSide, y: P.spikeY, h: 38 });
      P.spikeSide = 1 - P.spikeSide;
      P.spikeY -= A.rand(330, 470);
    }
  }
  function die(msg) {
    if (A.state !== 'playing') return;
    A.shake(16);
    A.sfx('fail');
    A.buzz(50);
    A.over({ score: P.score, message: msg });
  }
  A.create({
    scoreLabel: 'M',
    init: function () {
      P.p = { x: L + PW, y: -40, vx: 0, vy: 0 };
      P.camY = -300;
      P.startY = -40;
      P.minY = -40;
      P.grip = 3.4;
      P.launched = false;
      P.score = 0;
      P.spikes = [];
      P.spikeY = -640;
      P.spikeSide = 0;
      P.trail = [];
      P.flash = 0;
      P.dust = [];
      for (var i = 0; i < 36; i++) P.dust.push({ x: A.rand(A.W), y: A.rand(A.H), a: A.rand(0.03, 0.1) });
      genSpikes();
      A.setScore(0);
      A.setInfo('HEIGHT 0m');
    },
    update: function (dt) {
      var p = P.p;
      if (P.grip > 0 && !P.launched) {
        P.grip -= dt;
        p.x = L + PW;
        p.vx = 0;
        p.vy = 0;
      } else {
        p.vy += G * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      var onL = false, onR = false;
      if (p.x <= L + PW) { p.x = L + PW; p.vx = 0; onL = true; }
      if (p.x >= R - PW) { p.x = R - PW; p.vx = 0; onR = true; }
      if ((onL || onR) && p.vx === 0) p.vy = Math.min(p.vy, 80);
      P.camY = Math.min(P.camY, p.y - 300);
      var sy = p.y - P.camY;
      if (sy > 620) { die('你掉出了竖井。'); return; }
      // spikes
      for (var i = 0; i < P.spikes.length; i++) {
        var s = P.spikes[i];
        var nearWall = s.side === 0 ? p.x < L + PW + 18 : p.x > R - PW - 18;
        if (nearWall && p.y + PW > s.y && p.y - PW < s.y + s.h) {
          die('你撞上了墙刺。');
          return;
        }
      }
      if (p.y < P.minY) {
        P.minY = p.y;
        genSpikes();
      }
      P.score = Math.round((P.startY - P.minY) / 10);
      A.setScore(P.score);
      A.setInfo('HEIGHT ' + P.score + 'm');
      P.trail.push({ x: p.x, y: sy, life: 0.4 });
      for (var t = P.trail.length - 1; t >= 0; t--) {
        P.trail[t].life -= dt;
        if (P.trail[t].life <= 0) P.trail.splice(t, 1);
      }
      P.flash = Math.max(0, P.flash - dt * 4);
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var bg = ctx.createLinearGradient(0, 0, 0, A.H);
      bg.addColorStop(0, '#0a0818');
      bg.addColorStop(0.5, '#07060f');
      bg.addColorStop(1, '#030408');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, A.W, A.H);
      for (var d = 0; d < P.dust.length; d++) {
        ctx.fillStyle = 'rgba(178,141,255,' + P.dust[d].a + ')';
        ctx.beginPath();
        ctx.arc(P.dust[d].x, P.dust[d].y, 1.2, 0, A.TAU);
        ctx.fill();
      }
      // shaft glow
      var glow = ctx.createLinearGradient(L, 0, R, 0);
      glow.addColorStop(0, 'rgba(178,141,255,0.10)');
      glow.addColorStop(0.5, 'rgba(178,141,255,0.015)');
      glow.addColorStop(1, 'rgba(178,141,255,0.10)');
      ctx.fillStyle = glow;
      ctx.fillRect(L, 0, R - L, A.H);
      // walls
      ctx.fillStyle = 'rgba(14,10,28,0.95)';
      ctx.fillRect(0, 0, L, A.H);
      ctx.fillRect(R, 0, A.W - R, A.H);
      ctx.save();
      ctx.shadowColor = accent;
      ctx.shadowBlur = 14;
      ctx.strokeStyle = 'rgba(200,175,255,0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(L, 0); ctx.lineTo(L, A.H);
      ctx.moveTo(R, 0); ctx.lineTo(R, A.H);
      ctx.stroke();
      ctx.restore();
      // grips
      var off = ((-P.camY % 44) + 44) % 44;
      ctx.strokeStyle = 'rgba(178,141,255,0.18)';
      ctx.lineWidth = 2;
      for (var gy = off; gy < A.H + 44; gy += 44) {
        ctx.beginPath();
        ctx.moveTo(L - 16, gy); ctx.lineTo(L + 8, gy);
        ctx.moveTo(R - 8, gy); ctx.lineTo(R + 16, gy);
        ctx.stroke();
      }
      // spikes
      for (var i = 0; i < P.spikes.length; i++) {
        var s = P.spikes[i];
        var sy2 = s.y - P.camY;
        if (sy2 < -80 || sy2 > A.H + 80) continue;
        ctx.save();
        ctx.shadowColor = 'rgba(255,80,110,0.8)';
        ctx.shadowBlur = 10;
        ctx.fillStyle = 'rgba(255,85,115,0.85)';
        var baseX = s.side === 0 ? L : R;
        var dir = s.side === 0 ? 1 : -1;
        var n = Math.max(1, Math.round(s.h / 13));
        for (var k = 0; k < n; k++) {
          var top = sy2 + k * (s.h / n);
          ctx.beginPath();
          ctx.moveTo(baseX, top);
          ctx.lineTo(baseX + dir * 20, top + s.h / n * 0.55);
          ctx.lineTo(baseX, top + s.h / n);
          ctx.fill();
        }
        ctx.restore();
      }
      // trail
      for (var t = 0; t < P.trail.length; t++) {
        var tr = P.trail[t];
        ctx.fillStyle = 'rgba(190,160,255,' + (tr.life * 0.5) + ')';
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, 4.5 * (tr.life / 0.4), 0, A.TAU);
        ctx.fill();
      }
      // height markers
      ctx.textAlign = 'right';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      var startY = Math.floor((P.camY - 200) / 300) * 300;
      for (var my = startY; my < P.camY + A.H + 200; my += 300) {
        var msy = my - P.camY;
        if (msy < 0 || msy > A.H) continue;
        var metres = Math.round(-my / 10);
        if (metres <= 0) continue;
        ctx.strokeStyle = 'rgba(178,141,255,0.12)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(L + 2, msy); ctx.lineTo(R - 2, msy); ctx.stroke();
        ctx.fillStyle = 'rgba(178,141,255,0.35)';
        ctx.fillText(metres + 'm', L - 44, msy + 3);
      }
      // player (astronaut)
      var p = P.p, px = p.x, py = p.y - P.camY;
      ctx.save();
      ctx.shadowColor = accent;
      ctx.shadowBlur = 22;
      ctx.fillStyle = 'rgba(235,225,255,0.95)';
      ctx.beginPath();
      ctx.arc(px, py, PW, 0, A.TAU);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = 'rgba(45,25,80,0.95)';
      ctx.beginPath();
      ctx.arc(px + 2, py - 2, 8, 0, A.TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(190,160,255,0.95)';
      ctx.beginPath();
      ctx.arc(px + 4, py - 4, 2.5, 0, A.TAU);
      ctx.fill();
      if (P.grip > 0 && !P.launched) {
        var gp = 0.5 + Math.sin(clock * 5) * 0.25;
        ctx.strokeStyle = 'rgba(255,235,180,' + gp + ')';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, PW + 8 + gp * 6, 0, A.TAU);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,235,180,' + (0.5 + gp * 0.4) + ')';
        ctx.font = '10px "Cascadia Code", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('TAP A WALL TO JUMP', px + 92, py - 26);
      }
      // wall-jump side indicators
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(178,141,255,' + (0.22 + Math.sin(clock * 3) * 0.06) + ')';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TAP LEFT HALF AT THE LEFT WALL', 190, 570);
      ctx.fillText('TAP RIGHT HALF AT THE RIGHT WALL', 770, 570);
      ctx.fillStyle = 'rgba(178,141,255,' + (0.3 + Math.sin(clock * 3.3) * 0.08) + ')';
      ctx.fillText('CLIMB · DON\'T FALL', 480, 592);
      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255,60,100,' + (P.flash * 0.12) + ')';
        ctx.fillRect(0, 0, A.W, A.H);
      }
      ctx.textAlign = 'left';
    },
    onPointerDown: function (x) { jump(x < A.W / 2 ? 0 : 1); },
    onKey: function (code, down) {
      if (!down) return;
      if (code === 'KeyA' || code === 'ArrowLeft') jump(0);
      else if (code === 'KeyD' || code === 'ArrowRight') jump(1);
    }
  });
})();