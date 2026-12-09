/* 027 · BULLET TIME / 子弹时间 — move to make time flow; stand still and bullets crawl. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var RUN = 45;
  var AL = 64, AR = 896, AT = 76, AB = 524;
  var SPOTS = [
    { x: 120, y: 118 }, { x: 840, y: 118 }, { x: 890, y: 300 },
    { x: 840, y: 482 }, { x: 120, y: 482 }, { x: 70, y: 300 }
  ];

  function die() {
    A.shake(15);
    A.sfx('fail');
    A.buzz(45);
    A.burst(P.p.x, P.p.y, 24, '100,210,255', { speed: 4.2, life: 0.7, size: 3 });
    A.over({ score: Math.floor(A.time), message: '被子弹追上了，坚持了 ' + Math.floor(A.time) + ' 秒。' });
  }

  A.create({
    scoreLabel: 'SEC',
    init: function () {
      P.p = { x: 480, y: 300, vx: 0, vy: 0 };
      P.turrets = [];
      for (var i = 0; i < SPOTS.length; i++) {
        P.turrets.push({ x: SPOTS[i].x, y: SPOTS[i].y, timer: i === 0 ? 0.1 : A.rand(0.7, 1.8), ang: 0, flash: 0 });
      }
      P.bullets = [];
      P.trail = [];
      P.scale = 1;
      P.flash = 0;
      P.sndT = 0;
      P.dust = [];
      for (var d = 0; d < 44; d++) P.dust.push({ x: A.rand(A.W), y: A.rand(A.H), a: A.rand(0.02, 0.09) });
      A.setScore(0);
      A.setInfo('SURVIVE ' + RUN + 's');
    },
    update: function (dt) {
      if (A.time >= RUN) {
        A.setScore(RUN);
        A.win({ score: RUN, message: '45 秒，弹幕里全身而退。' });
        return;
      }

      var p = P.p, ix = 0, iy = 0;
      if (A.keys['KeyA'] || A.keys['ArrowLeft']) ix -= 1;
      if (A.keys['KeyD'] || A.keys['ArrowRight']) ix += 1;
      if (A.keys['KeyW'] || A.keys['ArrowUp']) iy -= 1;
      if (A.keys['KeyS'] || A.keys['ArrowDown']) iy += 1;
      if (A.pointer.down) {
        var dx = A.pointer.x - p.x, dy = A.pointer.y - p.y;
        var dd = Math.sqrt(dx * dx + dy * dy);
        if (dd > 6) { ix = dx / dd; iy = dy / dd; }
      }
      var moving = ix !== 0 || iy !== 0;
      if (moving) {
        var len = Math.sqrt(ix * ix + iy * iy);
        p.x += (ix / len) * 340 * dt;
        p.y += (iy / len) * 340 * dt;
        p.x = A.clamp(p.x, AL + 14, AR - 14);
        p.y = A.clamp(p.y, AT + 14, AB - 14);
        P.trail.push({ x: p.x, y: p.y, life: 0.35 });
      }
      for (var t = P.trail.length - 1; t >= 0; t--) {
        P.trail[t].life -= dt;
        if (P.trail[t].life <= 0) P.trail.splice(t, 1);
      }

      P.scale = A.lerp(P.scale, moving ? 1 : 0.15, Math.min(1, dt * 4.5));
      var sdt = dt * P.scale;
      P.sndT = Math.max(0, P.sndT - dt);

      // turrets fire on real time, so idling is not free
      for (var i = 0; i < P.turrets.length; i++) {
        var tu = P.turrets[i];
        tu.ang = Math.atan2(p.y - tu.y, p.x - tu.x);
        tu.flash = Math.max(0, tu.flash - dt * 6);
        tu.timer -= dt;
        if (tu.timer <= 0) {
          tu.timer = A.rand(1.55, 2.5);
          tu.flash = 1;
          var ang = tu.ang + A.rand(-0.07, 0.07);
          P.bullets.push({
            x: tu.x + Math.cos(ang) * 20, y: tu.y + Math.sin(ang) * 20,
            vx: Math.cos(ang) * 160, vy: Math.sin(ang) * 160, life: 25
          });
          if (P.sndT <= 0) { A.sfx('laser'); P.sndT = 0.16; }
        }
      }

      for (var b = P.bullets.length - 1; b >= 0; b--) {
        var bu = P.bullets[b];
        bu.x += bu.vx * sdt;
        bu.y += bu.vy * sdt;
        bu.life -= sdt;
        var bd = Math.sqrt((bu.x - p.x) * (bu.x - p.x) + (bu.y - p.y) * (bu.y - p.y));
        if (bd < 16) { die(); return; }
        if (bu.life <= 0 || bu.x < AL - 30 || bu.x > AR + 30 || bu.y < AT - 30 || bu.y > AB + 30) {
          P.bullets.splice(b, 1);
        }
      }

      A.setScore(Math.floor(A.time));
      A.setInfo('SURVIVE ' + Math.ceil(RUN - A.time) + 's');
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var bg = ctx.createRadialGradient(480, 300, 40, 480, 300, 620);
      bg.addColorStop(0, '#071724');
      bg.addColorStop(0.6, '#050a10');
      bg.addColorStop(1, '#030508');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, A.W, A.H);

      for (var d = 0; d < P.dust.length; d++) {
        ctx.fillStyle = 'rgba(100,210,255,' + P.dust[d].a + ')';
        ctx.beginPath();
        ctx.arc(P.dust[d].x, P.dust[d].y, 1.1, 0, A.TAU);
        ctx.fill();
      }

      // arena floor grid
      ctx.strokeStyle = 'rgba(100,210,255,0.055)';
      ctx.lineWidth = 1;
      for (var gx = AL; gx <= AR; gx += 64) {
        ctx.beginPath(); ctx.moveTo(gx, AT); ctx.lineTo(gx, AB); ctx.stroke();
      }
      for (var gy = AT; gy <= AB; gy += 64) {
        ctx.beginPath(); ctx.moveTo(AL, gy); ctx.lineTo(AR, gy); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(100,210,255,0.22)';
      ctx.lineWidth = 2;
      ctx.strokeRect(AL, AT, AR - AL, AB - AT);

      // turrets
      for (var i = 0; i < P.turrets.length; i++) {
        var tu = P.turrets[i];
        ctx.save();
        ctx.translate(tu.x, tu.y);
        ctx.rotate(tu.ang);
        ctx.fillStyle = 'rgba(20,40,58,0.95)';
        ctx.strokeStyle = 'rgba(100,210,255,0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, A.TAU);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = tu.flash > 0 ? 'rgba(220,250,255,0.95)' : 'rgba(100,210,255,0.4)';
        ctx.fillRect(8, -4, 18, 8);
        ctx.restore();
        ctx.fillStyle = 'rgba(100,210,255,0.8)';
        ctx.beginPath();
        ctx.arc(tu.x, tu.y, 5, 0, A.TAU);
        ctx.fill();
      }

      // bullets
      for (var b = 0; b < P.bullets.length; b++) {
        var bu = P.bullets[b];
        var sl = Math.sqrt(bu.vx * bu.vx + bu.vy * bu.vy) || 1;
        ctx.strokeStyle = 'rgba(100,210,255,0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bu.x, bu.y);
        ctx.lineTo(bu.x - bu.vx / sl * 16, bu.y - bu.vy / sl * 16);
        ctx.stroke();
        ctx.save();
        ctx.shadowColor = accent;
        ctx.shadowBlur = 10;
        ctx.fillStyle = 'rgba(225,250,255,0.95)';
        ctx.beginPath();
        ctx.arc(bu.x, bu.y, 4, 0, A.TAU);
        ctx.fill();
        ctx.restore();
      }

      // player trail
      for (var t = 0; t < P.trail.length; t++) {
        var tr = P.trail[t];
        ctx.fillStyle = 'rgba(100,210,255,' + (tr.life * 0.35) + ')';
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, 9 * (tr.life / 0.35), 0, A.TAU);
        ctx.fill();
      }

      // player
      var p = P.p;
      ctx.save();
      ctx.shadowColor = accent;
      ctx.shadowBlur = 22;
      ctx.strokeStyle = 'rgba(225,250,255,0.95)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 12, 0, A.TAU);
      ctx.stroke();
      ctx.fillStyle = 'rgba(100,210,255,0.18)';
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = 'rgba(225,250,255,0.95)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, A.TAU);
      ctx.fill();

      // slow-mo vignette
      var slow = 1 - P.scale;
      if (slow > 0.05) {
        var vg = ctx.createRadialGradient(p.x, p.y, 90, p.x, p.y, 520);
        vg.addColorStop(0, 'rgba(60,140,220,0)');
        vg.addColorStop(1, 'rgba(60,140,220,' + (slow * 0.22) + ')');
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, A.W, A.H);
        ctx.strokeStyle = 'rgba(140,220,255,' + (slow * 0.35) + ')';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 34 + slow * 14 + Math.sin(clock * 4) * 3, 0, A.TAU);
        ctx.stroke();
      }

      // timer
      var frac = A.clamp(1 - A.time / RUN, 0, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      ctx.beginPath(); ctx.roundRect(AL, 566, AR - AL, 7, 3.5); ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.roundRect(AL, 566, Math.max(4, (AR - AL) * frac), 7, 3.5); ctx.fill();

      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(150,225,255,' + (0.3 + Math.sin(clock * 3) * 0.08) + ')';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('MOVE TO FLOW · STOP TO SLOW · BULLETS SLOW TO ' + Math.round(15) + '%', 480, 592);
      ctx.fillStyle = 'rgba(150,225,255,' + (slow * 0.55) + ')';
      ctx.font = '10px "Cascadia Code", Consolas, monospace';
      ctx.fillText('SLOW-MO', 480, 56);
      ctx.textAlign = 'left';
    }
  });
})();
