/* 029 · TUNNEL RUN / 隧道穿梭 — drag up and down to thread a bending neon tunnel. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var PX = 260, PR = 13;

  function tube(x) {
    var s = x + P.scroll;
    var cy = 300 + Math.sin(s * 0.0041) * 72 + Math.sin(s * 0.0107 + 1.3) * 22;
    var hh = 168 + Math.sin(s * 0.0032 + 0.7) * 36 + Math.sin(s * 0.0079 + 2.1) * 14 - Math.min(34, P.scroll * 0.0018);
    return { cy: cy, hh: Math.max(82, hh) };
  }

  function die() {
    A.shake(18);
    A.sfx('fail');
    A.buzz(55);
    A.burst(PX, P.py, 30, '77,240,176', { speed: 4.5, life: 0.8, size: 3 });
    A.over({ score: P.score, message: '在 ' + Math.floor(P.scroll / 20) + ' 米处撞上了隧道壁。' });
  }

  A.create({
    scoreLabel: 'M',
    init: function () {
      P.scroll = 0;
      P.speed = 320;
      P.py = 300;
      P.rings = [];
      P.ringT = 1.1;
      P.ringsGot = 0;
      P.score = 0;
      P.flash = 0;
      P.prevY = 300;
      P.streaks = [];
      for (var i = 0; i < 40; i++) P.streaks.push({ x: A.rand(A.W), y: A.rand(A.H), len: A.rand(20, 90), a: A.rand(0.04, 0.16) });
      A.setScore(0);
      A.setInfo('RINGS 0');
    },
    update: function (dt) {
      P.speed = 320 + Math.min(390, P.scroll * 0.02);
      P.scroll += P.speed * dt;
      P.prevY = P.py;

      if (A.pointer.down) P.py = A.lerp(P.py, A.pointer.y, Math.min(1, dt * 10));
      var ky = 0;
      if (A.keys['KeyW'] || A.keys['ArrowUp']) ky -= 1;
      if (A.keys['KeyS'] || A.keys['ArrowDown']) ky += 1;
      if (ky) P.py += ky * 430 * dt;
      P.py = A.clamp(P.py, 26, 574);

      var tb = tube(PX);
      if (P.py < tb.cy - tb.hh + 10 || P.py > tb.cy + tb.hh - 10) { die(); return; }

      P.ringT -= dt;
      if (P.ringT <= 0) {
        P.rings.push({ x: 1040, got: false });
        P.ringT = A.rand(0.85, 1.55);
      }
      for (var r = P.rings.length - 1; r >= 0; r--) {
        var ring = P.rings[r];
        ring.x -= P.speed * dt;
        var tc = tube(ring.x).cy;
        if (!ring.got && Math.abs(ring.x - PX) < 28 && Math.abs(P.py - tc) < 48) {
          ring.got = true;
          P.ringsGot++;
          P.score = Math.floor(P.scroll / 20) + P.ringsGot * 10;
          A.setScore(P.score);
          A.setInfo('RINGS ' + P.ringsGot);
          A.sfx('coin');
          A.buzz(10);
          A.burst(ring.x, tc, 14, '77,240,176', { speed: 3, life: 0.5, size: 2.6 });
          P.flash = 0.45;
        }
        if (ring.x < -50) P.rings.splice(r, 1);
      }

      for (var s = 0; s < P.streaks.length; s++) {
        var st = P.streaks[s];
        st.x -= P.speed * dt * 1.5;
        if (st.x < -120) { st.x = A.rand(900, 1100); st.y = A.rand(A.H); }
      }

      P.score = Math.floor(P.scroll / 20) + P.ringsGot * 10;
      A.setScore(P.score);
      P.flash = Math.max(0, P.flash - dt * 4);
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var bg = ctx.createLinearGradient(0, 0, A.W, 0);
      bg.addColorStop(0, '#041410');
      bg.addColorStop(0.5, '#04101a');
      bg.addColorStop(1, '#020608');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, A.W, A.H);

      // central glow
      var cg = ctx.createRadialGradient(600, 300, 30, 600, 300, 520);
      cg.addColorStop(0, 'rgba(77,240,176,0.09)');
      cg.addColorStop(1, 'rgba(77,240,176,0)');
      ctx.fillStyle = cg;
      ctx.fillRect(0, 0, A.W, A.H);

      // speed streaks
      for (var s = 0; s < P.streaks.length; s++) {
        var st = P.streaks[s];
        ctx.strokeStyle = 'rgba(140,255,210,' + st.a + ')';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(st.x, st.y);
        ctx.lineTo(st.x + st.len, st.y);
        ctx.stroke();
      }

      // tunnel ribs
      var base = Math.floor((P.scroll - 160) / 150) * 150;
      for (var wr = base; wr < P.scroll + 1150; wr += 150) {
        var sx = wr - P.scroll;
        if (sx < -30 || sx > 990) continue;
        var rt = tube(sx);
        ctx.strokeStyle = 'rgba(77,240,176,0.11)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(sx, rt.cy, 16, rt.hh * 0.92, 0, 0, A.TAU);
        ctx.stroke();
      }

      // walls
      var top = [], bot = [], xx;
      for (xx = 0; xx <= 960; xx += 16) {
        var tt = tube(xx);
        top.push([xx, tt.cy - tt.hh]);
        bot.push([xx, tt.cy + tt.hh]);
      }
      ctx.beginPath();
      ctx.moveTo(0, 0);
      for (var i = 0; i < top.length; i++) ctx.lineTo(top[i][0], top[i][1]);
      ctx.lineTo(960, 0);
      ctx.closePath();
      ctx.fillStyle = 'rgba(4,14,16,0.96)';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, A.H);
      for (var j = 0; j < bot.length; j++) ctx.lineTo(bot[j][0], bot[j][1]);
      ctx.lineTo(960, A.H);
      ctx.closePath();
      ctx.fillStyle = 'rgba(2,8,12,0.96)';
      ctx.fill();

      ctx.save();
      ctx.shadowColor = accent;
      ctx.shadowBlur = 16;
      ctx.strokeStyle = 'rgba(140,255,210,0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (var k = 0; k < top.length; k++) {
        if (k === 0) ctx.moveTo(top[k][0], top[k][1]);
        else ctx.lineTo(top[k][0], top[k][1]);
      }
      ctx.stroke();
      ctx.beginPath();
      for (var m = 0; m < bot.length; m++) {
        if (m === 0) ctx.moveTo(bot[m][0], bot[m][1]);
        else ctx.lineTo(bot[m][0], bot[m][1]);
      }
      ctx.stroke();
      ctx.restore();

      // rings
      for (var r = 0; r < P.rings.length; r++) {
        var ring = P.rings[r];
        if (ring.got) continue;
        var rt2 = tube(ring.x);
        ctx.save();
        ctx.shadowColor = accent;
        ctx.shadowBlur = 18;
        ctx.strokeStyle = 'rgba(210,255,235,0.9)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(ring.x, rt2.cy, 24, 46, 0, 0, A.TAU);
        ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = 'rgba(77,240,176,0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(ring.x, rt2.cy, 32, 58, 0, 0, A.TAU);
        ctx.stroke();
      }

      // ship
      var tilt = A.clamp((P.py - P.prevY) * 0.05, -0.5, 0.5);
      ctx.save();
      ctx.translate(PX, P.py);
      ctx.rotate(tilt);
      ctx.shadowColor = accent;
      ctx.shadowBlur = 22;
      ctx.fillStyle = 'rgba(220,255,240,0.95)';
      ctx.beginPath();
      ctx.moveTo(20, 0);
      ctx.lineTo(-12, -11);
      ctx.lineTo(-6, 0);
      ctx.lineTo(-12, 11);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(77,240,176,0.85)';
      ctx.beginPath();
      ctx.moveTo(-8, -4);
      ctx.lineTo(-24 - A.rand(0, 10), 0);
      ctx.lineTo(-8, 4);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.arc(PX + 4, P.py, 2.5, 0, A.TAU);
      ctx.fill();

      // readout
      var hh = tube(PX).hh;
      ctx.fillStyle = 'rgba(150,255,220,0.35)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('TUNNEL ' + Math.round(hh * 2) + 'u', 480, 40);
      ctx.fillStyle = 'rgba(150,255,220,' + (0.3 + Math.sin(clock * 3) * 0.08) + ')';
      ctx.fillText('DRAG UP / DOWN TO STEER · COLLECT RINGS IN THE CENTRE', 480, 590);
      ctx.textAlign = 'left';

      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(140,255,210,' + (P.flash * 0.07) + ')';
        ctx.fillRect(0, 0, A.W, A.H);
      }
    }
  });
})();
