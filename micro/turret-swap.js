/* 032 · TURRET SWAP / 炮塔转向 — tap to rotate the turret and shoot incoming drones. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var CX = 480, CY = 300, CORE = 36;
  var DIRS = [{ x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }];
  function spawn() {
    var side = A.randInt(3);
    var x, y;
    if (side === 0) { x = A.rand(110, 850); y = -34; }
    else if (side === 1) { x = 994; y = A.rand(90, 510); }
    else if (side === 2) { x = A.rand(110, 850); y = 634; }
    else { x = -34; y = A.rand(90, 510); }
    var dx = CX - x, dy = CY - y;
    var d = Math.sqrt(dx * dx + dy * dy) || 1;
    var spd = Math.min(150, 58 + P.wave * 7);
    P.drones.push({ x: x, y: y, vx: dx / d * spd, vy: dy / d * spd, rot: A.rand(0, 6), spd: spd });
  }
  function damage() {
    P.lives--;
    P.flash = 1;
    A.shake(15);
    A.sfx('hit');
    A.buzz(45);
    A.burst(CX, CY, 20, '255,110,90', { speed: 3.6, life: 0.6, size: 3 });
    if (P.lives <= 0) {
      A.over({ score: P.kills, message: '核心被击穿，击落了 ' + P.kills + ' 架无人机。' });
    }
  }
  A.create({
    scoreLabel: 'KILLS',
    init: function () {
      P.idx = 0; P.fireT = 0.45; P.spawnT = 1.1;
      P.drones = []; P.bullets = [];
      P.kills = 0; P.lives = 3; P.wave = 1;
      P.flash = 0; P.tap = 0; P.dust = [];
      for (var i = 0; i < 48; i++) P.dust.push({ x: A.rand(A.W), y: A.rand(A.H), a: A.rand(0.02, 0.1) });
      A.setScore(0);
      A.setInfo('WAVE 1');
    },
    update: function (dt) {
      P.tap = Math.max(0, P.tap - dt * 4);
      P.flash = Math.max(0, P.flash - dt * 3);
      P.wave = 1 + Math.floor(P.kills / 8);
      // fire
      P.fireT -= dt;
      if (P.fireT <= 0) {
        P.fireT += 0.5;
        var dir = DIRS[P.idx];
        P.bullets.push({
          x: CX + dir.x * 36, y: CY + dir.y * 36,
          vx: dir.x * 860, vy: dir.y * 860, life: 1.1
        });
        A.sfx('laser');
      }
      // spawn
      P.spawnT -= dt;
      if (P.spawnT <= 0) {
        spawn();
        if (P.wave >= 4 && A.chance(0.4)) spawn();
        P.spawnT = Math.max(0.42, A.rand(1.15, 1.8) - P.wave * 0.07);
      }
      // drones
      for (var i = P.drones.length - 1; i >= 0; i--) {
        var d = P.drones[i];
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.rot += dt * 3;
        var cd = Math.sqrt((d.x - CX) * (d.x - CX) + (d.y - CY) * (d.y - CY));
        if (cd < CORE + 10) {
          P.drones.splice(i, 1);
          damage();
          if (A.state !== 'playing') return;
        }
      }
      // bullets
      for (var b = P.bullets.length - 1; b >= 0; b--) {
        var bu = P.bullets[b];
        bu.x += bu.vx * dt;
        bu.y += bu.vy * dt;
        bu.life -= dt;
        var hit = false;
        for (var j = P.drones.length - 1; j >= 0; j--) {
          var dr = P.drones[j];
          if (Math.sqrt((bu.x - dr.x) * (bu.x - dr.x) + (bu.y - dr.y) * (bu.y - dr.y)) < 20) {
            P.drones.splice(j, 1);
            hit = true;
            P.kills++;
            A.setScore(P.kills);
            A.sfx('pop');
            A.buzz(8);
            A.burst(dr.x, dr.y, 15, '255,209,102', { speed: 3.6, life: 0.55, size: 2.8 });
            break;
          }
        }
        if (hit || bu.life <= 0 || bu.x < -30 || bu.x > 990 || bu.y < -30 || bu.y > 630) {
          P.bullets.splice(b, 1);
        }
      }
      A.setScore(P.kills);
      A.setInfo('WAVE ' + P.wave + ' · ' + new Array(P.lives + 1).join('♥'));
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var bg = ctx.createRadialGradient(CX, CY, 40, CX, CY, 640);
      bg.addColorStop(0, '#1a1406');
      bg.addColorStop(0.6, '#08090f');
      bg.addColorStop(1, '#030508');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, A.W, A.H);
      for (var i = 0; i < P.dust.length; i++) {
        ctx.fillStyle = 'rgba(255,209,102,' + P.dust[i].a + ')';
        ctx.beginPath();
        ctx.arc(P.dust[i].x, P.dust[i].y, 1.2, 0, A.TAU);
        ctx.fill();
      }
      // cross lanes
      ctx.strokeStyle = 'rgba(255,209,102,0.055)';
      ctx.lineWidth = 58;
      ctx.beginPath();
      ctx.moveTo(CX, 0); ctx.lineTo(CX, A.H);
      ctx.moveTo(0, CY); ctx.lineTo(A.W, CY);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,209,102,0.11)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(CX, 0); ctx.lineTo(CX, A.H);
      ctx.moveTo(0, CY); ctx.lineTo(A.W, CY);
      ctx.stroke();
      // core
      ctx.save();
      ctx.shadowColor = accent;
      ctx.shadowBlur = 26;
      ctx.strokeStyle = 'rgba(255,209,102,0.75)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(CX, CY, CORE, 0, A.TAU);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = 'rgba(255,209,102,0.08)';
      ctx.beginPath();
      ctx.arc(CX, CY, CORE, 0, A.TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,209,102,0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(CX, CY, CORE + 8 + Math.sin(clock * 3) * 2, 0, A.TAU);
      ctx.stroke();
      // aim line
      var dir = DIRS[P.idx];
      ctx.setLineDash([5, 12]);
      ctx.strokeStyle = 'rgba(255,209,102,' + (0.16 + P.tap * 0.3) + ')';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(CX + dir.x * 40, CY + dir.y * 40);
      ctx.lineTo(CX + dir.x * 900, CY + dir.y * 900);
      ctx.stroke();
      ctx.setLineDash([]);
      // turret
      var ang = Math.atan2(dir.y, dir.x);
      ctx.save();
      ctx.translate(CX, CY);
      ctx.rotate(ang);
      ctx.shadowColor = accent;
      ctx.shadowBlur = 16;
      ctx.fillStyle = 'rgba(255,209,102,0.95)';
      ctx.beginPath();
      ctx.roundRect(10, -9, 34, 18, 4);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.translate(CX, CY);
      ctx.rotate(ang + Math.PI / 4);
      ctx.fillStyle = 'rgba(30,26,18,0.98)';
      ctx.strokeStyle = 'rgba(255,209,102,0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-17, -17, 34, 34, 7);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = 'rgba(255,240,190,0.95)';
      ctx.beginPath();
      ctx.arc(CX, CY, 7, 0, A.TAU);
      ctx.fill();
      // bullets
      for (var b = 0; b < P.bullets.length; b++) {
        var bu = P.bullets[b];
        ctx.save();
        ctx.shadowColor = accent;
        ctx.shadowBlur = 12;
        ctx.strokeStyle = 'rgba(255,230,160,0.9)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(bu.x, bu.y);
        ctx.lineTo(bu.x - bu.vx * 0.018, bu.y - bu.vy * 0.018);
        ctx.stroke();
        ctx.restore();
      }
      // drones
      for (var d = 0; d < P.drones.length; d++) {
        var dr = P.drones[d];
        ctx.save();
        ctx.translate(dr.x, dr.y);
        ctx.rotate(dr.rot);
        ctx.shadowColor = 'rgba(255,100,80,0.8)';
        ctx.shadowBlur = 12;
        ctx.fillStyle = 'rgba(255,105,85,0.9)';
        ctx.beginPath();
        for (var k = 0; k < 6; k++) {
          var a = k / 6 * A.TAU;
          if (k === 0) ctx.moveTo(Math.cos(a) * 15, Math.sin(a) * 15);
          else ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = 'rgba(255,225,210,0.95)';
        ctx.beginPath();
        ctx.arc(dr.x, dr.y, 4, 0, A.TAU);
        ctx.fill();
      }
      // lives
      for (var h = 0; h < 3; h++) {
        ctx.fillStyle = h < P.lives ? 'rgba(255,209,102,0.85)' : 'rgba(255,255,255,0.1)';
        ctx.beginPath();
        ctx.arc(440 + h * 20, 30, 5, 0, A.TAU);
        ctx.fill();
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,225,160,' + (0.3 + Math.sin(clock * 3) * 0.08) + ')';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TAP ANYWHERE TO ROTATE · THE TURRET FIRES EVERY 0.5s', 480, 592);
      ctx.textAlign = 'left';
      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255,80,70,' + (P.flash * 0.13) + ')';
        ctx.fillRect(0, 0, A.W, A.H);
      }
    },
    onPointerDown: function () {
      P.idx = (P.idx + 1) % 4;
      P.tap = 1;
      A.sfx('click');
      A.buzz(6);
    },
    onKey: function (code, down) {
      if (down && (code === 'Space' || code === 'Enter' || code === 'KeyJ')) {
        P.idx = (P.idx + 1) % 4;
        P.tap = 1;
        A.sfx('click');
      }
    }
  });
})();