/* 030 · SPACE CLEANER / 太空清洁工 — beam debris into the collector before it dents your hull. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var RUN = 60;
  var L = 46, R = 914, T = 50, B = 556;
  var CX = 480, CY = 298, CR = 64;
  var BX = 862, BY = 506, BR = 50;
  function makeDebris() {
    var d = { x: 0, y: 0, r: A.rand(9, 15), vx: A.rand(-34, 34), vy: A.rand(-34, 34), rot: A.rand(0, 6), spin: A.rand(-1.2, 1.2) };
    for (var i = 0; i < 24; i++) {
      d.x = A.rand(L + 50, R - 50);
      d.y = A.rand(T + 60, B - 60);
      var dc = Math.sqrt((d.x - CX) * (d.x - CX) + (d.y - CY) * (d.y - CY));
      var ds = Math.sqrt((d.x - P.ship.x) * (d.x - P.ship.x) + (d.y - P.ship.y) * (d.y - P.ship.y));
      if (dc > CR + 100 && ds > 130) break;
    }
    return d;
  }
  function die(msg) {
    A.shake(16);
    A.sfx('fail');
    A.buzz(50);
    A.over({ score: P.score, message: msg });
  }
  A.create({
    scoreLabel: 'PTS',
    init: function () {
      P.ship = { x: 480, y: 450, vx: 0, vy: 0 };
      P.debris = []; P.hull = 3; P.inv = 0;
      P.delivered = 0; P.score = 0;
      P.beam = false; P.stall = 0; P.flash = 0;
      P.dust = [];
      for (var i = 0; i < 42; i++) P.dust.push({ x: A.rand(L, R), y: A.rand(T, B), a: A.rand(0.03, 0.12) });
      for (var d = 0; d < 10; d++) P.debris.push(makeDebris());
      A.setScore(0);
      A.setInfo('HULL ♥♥♥ · 0 SALVAGED');
    },
    update: function (dt) {
      var s = P.ship;
      var left = Math.max(0, RUN - A.time);
      if (left <= 0) {
        A.over({ score: P.score, message: '回收了 ' + P.delivered + ' 块残骸，赚到 ' + P.score + ' 分。' });
        return;
      }
      // input
      var ix = 0, iy = 0;
      if (A.keys['KeyA'] || A.keys['ArrowLeft']) ix -= 1;
      if (A.keys['KeyD'] || A.keys['ArrowRight']) ix += 1;
      if (A.keys['KeyW'] || A.keys['ArrowUp']) iy -= 1;
      if (A.keys['KeyS'] || A.keys['ArrowDown']) iy += 1;
      s.x += ix * 330 * dt; s.y += iy * 330 * dt;
      var onBtn = false;
      if (A.pointer.down) {
        var pdx = A.pointer.x - BX, pdy = A.pointer.y - BY;
        onBtn = Math.sqrt(pdx * pdx + pdy * pdy) < BR + 8;
        var moved = Math.abs(A.pointer.dx) + Math.abs(A.pointer.dy) > 0.6;
        P.stall = moved ? 0 : P.stall + dt;
        if (!onBtn) {
          s.x = A.lerp(s.x, A.pointer.x, Math.min(1, dt * 9));
          s.y = A.lerp(s.y, A.pointer.y, Math.min(1, dt * 9));
        }
      }
      P.beam = onBtn || (A.pointer.down && P.stall > 0.2) || !!A.keys['Space'];
      s.x = A.clamp(s.x, L + 20, R - 20); s.y = A.clamp(s.y, T + 20, B - 20);
      // debris
      for (var i = 0; i < P.debris.length; i++) {
        var d = P.debris[i];
        d.rot += d.spin * dt;
        if (P.beam) {
          var dx = s.x - d.x, dy = s.y - d.y;
          var dd = Math.sqrt(dx * dx + dy * dy) || 1;
          if (dd < 230 && dd > 56) {
            var f = 760 * (1 - dd / 230) * dt;
            d.vx += (dx / dd) * f;
            d.vy += (dy / dd) * f;
          }
          d.vx *= 0.995;
          d.vy *= 0.995;
        }
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        if (d.x < L + d.r) { d.x = L + d.r; d.vx = Math.abs(d.vx); }
        if (d.x > R - d.r) { d.x = R - d.r; d.vx = -Math.abs(d.vx); }
        if (d.y < T + d.r) { d.y = T + d.r; d.vy = Math.abs(d.vy); }
        if (d.y > B - d.r) { d.y = B - d.r; d.vy = -Math.abs(d.vy); }
        // delivered
        var cd = Math.sqrt((d.x - CX) * (d.x - CX) + (d.y - CY) * (d.y - CY));
        if (cd < CR - 2) {
          P.delivered++;
          P.score += 10;
          A.setScore(P.score);
          A.sfx('coin');
          A.buzz(12);
          A.burst(d.x, d.y, 16, '94,242,192', { speed: 3.4, life: 0.6, size: 3 });
          P.debris[i] = makeDebris();
          continue;
        }
        // hull damage
        var sd = Math.sqrt((d.x - s.x) * (d.x - s.x) + (d.y - s.y) * (d.y - s.y));
        if (!P.beam && P.inv <= 0 && sd < 14 + d.r) {
          P.hull--;
          P.inv = 1.1;
          P.flash = 1;
          A.shake(14);
          A.sfx('hit');
          A.buzz(40);
          d.vx = (d.x - s.x) * 4;
          d.vy = (d.y - s.y) * 4;
          A.burst(d.x, d.y, 14, '255,210,110', { speed: 3.6, life: 0.55, size: 2.6 });
          A.setInfo('HULL ' + new Array(P.hull + 1).join('♥') + ' · ' + P.delivered + ' SALVAGED');
          if (P.hull <= 0) { die('船体报废，回收了 ' + P.delivered + ' 块残骸。'); return; }
        }
      }
      P.inv = Math.max(0, P.inv - dt);
      P.flash = Math.max(0, P.flash - dt * 3);
      A.setInfo('HULL ' + new Array(P.hull + 1).join('♥') + ' · ' + P.delivered + ' SALVAGED');
      A.setScore(P.score);
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var bg = ctx.createRadialGradient(480, 300, 40, 480, 300, 620);
      bg.addColorStop(0, '#061a16');
      bg.addColorStop(0.65, '#050b10');
      bg.addColorStop(1, '#030608');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, A.W, A.H);
      for (var i = 0; i < P.dust.length; i++) {
        ctx.fillStyle = 'rgba(94,242,192,' + P.dust[i].a + ')';
        ctx.beginPath();
        ctx.arc(P.dust[i].x, P.dust[i].y, 1.1, 0, A.TAU);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(94,242,192,0.14)';
      ctx.lineWidth = 1;
      ctx.strokeRect(L, T, R - L, B - T);
      // collector
      ctx.save();
      ctx.shadowColor = accent;
      ctx.shadowBlur = 24;
      ctx.strokeStyle = 'rgba(94,242,192,0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(CX, CY, CR, 0, A.TAU);
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = 'rgba(94,242,192,0.25)';
      ctx.lineWidth = 1.5;
      for (var a = 0; a < 4; a++) {
        var ang = clock * 0.6 + a * Math.PI / 2;
        ctx.beginPath();
        ctx.arc(CX, CY, CR - 10, ang, ang + 0.7);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(94,242,192,0.06)';
      ctx.beginPath();
      ctx.arc(CX, CY, CR, 0, A.TAU);
      ctx.fill();
      // debris
      for (var d = 0; d < P.debris.length; d++) {
        var de = P.debris[d];
        ctx.save();
        ctx.translate(de.x, de.y);
        ctx.rotate(de.rot);
        ctx.fillStyle = 'rgba(120,160,150,0.85)';
        ctx.strokeStyle = 'rgba(190,255,230,0.55)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        var n = 5;
        for (var k = 0; k < n; k++) {
          var an = (k / n) * A.TAU;
          var rr = de.r * (0.75 + (k % 2) * 0.35);
          if (k === 0) ctx.moveTo(Math.cos(an) * rr, Math.sin(an) * rr);
          else ctx.lineTo(Math.cos(an) * rr, Math.sin(an) * rr);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      // beam
      if (P.beam) {
        var rg = ctx.createRadialGradient(P.ship.x, P.ship.y, 20, P.ship.x, P.ship.y, 230);
        rg.addColorStop(0, 'rgba(94,242,192,0.22)');
        rg.addColorStop(0.6, 'rgba(94,242,192,0.06)');
        rg.addColorStop(1, 'rgba(94,242,192,0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(P.ship.x, P.ship.y, 230, 0, A.TAU);
        ctx.fill();
        ctx.strokeStyle = 'rgba(160,255,225,0.28)';
        ctx.lineWidth = 1;
        for (var b = 0; b < 3; b++) {
          var ba = clock * 2 + b * 2.1;
          ctx.beginPath();
          ctx.arc(P.ship.x, P.ship.y, 70 + b * 46 + Math.sin(clock * 4 + b) * 5, ba, ba + 1.2);
          ctx.stroke();
        }
      }
      // ship
      var s = P.ship;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.shadowColor = accent;
      ctx.shadowBlur = 20;
      ctx.fillStyle = P.inv > 0 && Math.floor(clock * 20) % 2 ? 'rgba(255,150,160,0.9)' : 'rgba(225,255,245,0.95)';
      ctx.beginPath();
      ctx.moveTo(0, -17);
      ctx.lineTo(13, 12);
      ctx.lineTo(0, 6);
      ctx.lineTo(-13, 12);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = 'rgba(94,242,192,0.9)'; ctx.beginPath();
      ctx.arc(s.x, s.y - 2, 3.5, 0, A.TAU);
      ctx.fill();
      // hull pips
      for (var h = 0; h < 3; h++) {
        ctx.fillStyle = h < P.hull ? 'rgba(94,242,192,0.85)' : 'rgba(255,255,255,0.1)'; ctx.beginPath();
        ctx.arc(L + 12 + h * 20, 30, 5, 0, A.TAU);
        ctx.fill();
      }
      // beam button
      ctx.save();
      ctx.shadowColor = accent; ctx.shadowBlur = P.beam ? 22 : 6;
      ctx.fillStyle = P.beam ? 'rgba(94,242,192,0.28)' : 'rgba(94,242,192,0.08)';
      ctx.strokeStyle = 'rgba(94,242,192,' + (P.beam ? 0.95 : 0.45) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(BX, BY, BR, 0, A.TAU);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = 'rgba(210,255,240,' + (P.beam ? 0.95 : 0.55) + ')';
      ctx.font = '10px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('BEAM', BX, BY);
      ctx.textBaseline = 'alphabetic';
      // timer
      var frac = Math.max(0, 1 - A.time / RUN);
      ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.beginPath();
      ctx.roundRect(L, 574, 420, 7, 3.5); ctx.fill();
      ctx.fillStyle = accent; ctx.beginPath();
      ctx.roundRect(L, 574, Math.max(4, 420 * frac), 7, 3.5); ctx.fill();
      ctx.fillStyle = 'rgba(150,255,220,' + (0.3 + Math.sin(clock * 3) * 0.08) + ')';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('DRAG TO FLY · HOLD STILL / BEAM BUTTON TO TRACTOR', 470, 594);
      ctx.textAlign = 'left';
      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255,80,110,' + (P.flash * 0.1) + ')';
        ctx.fillRect(0, 0, A.W, A.H);
      }
    }
  });
})();