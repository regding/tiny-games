/* 050 · STACK TOWER / 叠塔 — drop sliding blocks, keep the overlap, climb forever. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var BH = 26;
  var GROUND = 520;

  function topBlock() { return P.blocks[P.blocks.length - 1]; }

  function spawn() {
    P.dir = P.dir > 0 ? -1 : 1;
    var w = topBlock().w;
    P.slider = { x: P.dir > 0 ? 150 + w / 2 : 810 - w / 2, w: w };
    P.speed = Math.min(470, 215 + P.blocks.length * 13);
    P.perfect = 0;
  }

  function height() { return P.blocks.length - 1; }

  function drop() {
    if (A.state !== 'playing') return;
    var top = topBlock();
    var s = P.slider;
    var lo = Math.max(top.x - top.w / 2, s.x - s.w / 2);
    var hi = Math.min(top.x + top.w / 2, s.x + s.w / 2);
    var overlap = hi - lo;
    if (overlap <= 0.5) {
      A.shake(18); A.sfx('fail'); A.buzz(70);
      A.burst(s.x, 300, 26, '255,120,120', { speed: 5, life: 0.8, size: 3 });
      A.over({ score: height(), message: '差之毫厘。塔高 ' + height() + ' 层。' });
      return;
    }
    var cx = (lo + hi) / 2;
    var nw = overlap;
    var whole = Math.abs(cx - top.x) < 4.5 || overlap >= top.w - 1;
    if (whole) {
      nw = top.w;
      cx = top.x;
      P.perfect = 1;
      A.sfx('coin');
      A.buzz(14);
      A.burst(cx, 330, 20, '255,209,102', { speed: 3.6, life: 0.7, size: 3 });
    } else {
      A.sfx('thud');
      A.buzz(8);
      var cut = cx < top.x ? hi : lo;
      A.burst(cut, 300, 10, '255,160,90', { speed: 3, life: 0.6, size: 2.5, gravity: 8 });
      if (nw < 8) {
        A.shake(16);
        A.sfx('fail');
        A.over({ score: height(), message: '最后一块太窄，塔倒了。高度 ' + height() + ' 层。' });
        return;
      }
    }
    P.blocks.push({ x: cx, w: nw });
    A.setScore(height());
    A.setInfo('HEIGHT ' + height());
    A.shake(whole ? 3 : 7);
    spawn();
  }

  A.create({
    scoreLabel: 'HEIGHT',
    init: function () {
      P.blocks = [{ x: A.W / 2, w: 250 }];
      P.dir = 1;
      P.perfect = 0;
      P.stars = [];
      for (var i = 0; i < 34; i++) P.stars.push({ x: A.rand(960), y: A.rand(600), r: A.rand(0.5, 1.6), a: A.rand(0.1, 0.55) });
      P.slider = { x: 0, w: 250 };
      P.speed = 215;
      spawn();
      A.setScore(0);
      A.setInfo('HEIGHT 0');
    },
    update: function (dt, t) {
      P.perfect = Math.max(0, P.perfect - dt * 2.2);
      var s = P.slider;
      s.x += P.dir * P.speed * dt;
      var minX = 110 + s.w / 2, maxX = 850 - s.w / 2;
      if (s.x < minX) { s.x = minX; P.dir = 1; }
      if (s.x > maxX) { s.x = maxX; P.dir = -1; }
    },
    draw: function (ctx, clock, t) {
      var ac = A.meta.accent;
      var bg = ctx.createLinearGradient(0, 0, 0, 600);
      bg.addColorStop(0, '#0b0d1c');
      bg.addColorStop(0.55, '#120d12');
      bg.addColorStop(1, '#1b1208');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, A.W, A.H);

      var n = P.blocks.length;
      var cam = Math.max(0, n * BH - 240);
      for (var i = 0; i < P.stars.length; i++) {
        var st = P.stars[i];
        var sy = A.wrap(st.y + cam * 0.4, A.H);
        ctx.fillStyle = 'rgba(255, 235, 190, ' + st.a + ')';
        ctx.beginPath();
        ctx.arc(st.x, sy, st.r, 0, A.TAU);
        ctx.fill();
      }

      // distant skyline
      var skyY = 430;
      ctx.fillStyle = 'rgba(30, 22, 18, 0.85)';
      for (var b = 0; b < 11; b++) {
        var bw = 58 + (b * 37) % 40;
        var bh = 60 + (b * 83) % 150;
        ctx.fillRect(b * 92 - 20, skyY - bh + cam * 0.12, bw, bh + 200);
        ctx.fillStyle = 'rgba(255, 200, 120, 0.14)';
        for (var wy = 0; wy < 4; wy++) {
          for (var wx = 0; wx < 2; wx++) {
            if ((b + wy + wx) % 3 === 0) continue;
            ctx.fillRect(b * 92 - 8 + wx * 24, skyY - bh + 14 + wy * 22 + cam * 0.12, 11, 8);
          }
        }
        ctx.fillStyle = 'rgba(30, 22, 18, 0.85)';
      }

      var baseBottom = GROUND + cam;
      var topTop = baseBottom - n * BH;
      var pulse = 0.5 + Math.sin(clock * 3) * 0.5;

      // tower
      for (var k = 0; k < n; k++) {
        var blk = P.blocks[k];
        var sy = baseBottom - (k + 1) * BH;
        var x = blk.x - blk.w / 2;
        var lit = k === n - 1;
        var gr = ctx.createLinearGradient(0, sy, 0, sy + BH);
        gr.addColorStop(0, lit ? 'rgba(255, 226, 160, 0.98)' : 'rgba(255, 200, 110, 0.82)');
        gr.addColorStop(0.22, lit ? 'rgba(255, 190, 90, 0.92)' : 'rgba(180, 120, 50, 0.8)');
        gr.addColorStop(1, 'rgba(70, 44, 20, 0.92)');
        ctx.fillStyle = gr;
        ctx.save();
        ctx.shadowColor = ac;
        ctx.shadowBlur = lit ? 18 : 4;
        ctx.beginPath();
        ctx.roundRect(x, sy, blk.w, BH - 2, 4);
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = 'rgba(255, 245, 215, 0.5)';
        ctx.fillRect(x + 4, sy + 3, Math.max(2, blk.w - 8), 2);
        if (blk.w > 24) {
          ctx.fillStyle = 'rgba(60, 32, 12, 0.5)';
          ctx.fillRect(x + blk.w / 2 - 1, sy + 7, 2, BH - 12);
        }
      }

      // sliding block
      var s = P.slider;
      var syTop = topTop - BH - 6;
      ctx.setLineDash([4, 8]);
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(80, syTop + BH + 3);
      ctx.lineTo(880, syTop + BH + 3);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.save();
      ctx.shadowColor = ac;
      ctx.shadowBlur = 20 + pulse * 10;
      var sg = ctx.createLinearGradient(0, syTop, 0, syTop + BH);
      sg.addColorStop(0, '#fff0c2');
      sg.addColorStop(0.35, '#ffd166');
      sg.addColorStop(1, '#9a5c1c');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.roundRect(s.x - s.w / 2, syTop, s.w, BH - 2, 4);
      ctx.fill();
      ctx.restore();

      // guide marks
      var top = topBlock();
      ctx.strokeStyle = 'rgba(255, 220, 150, 0.18)';
      ctx.beginPath();
      ctx.moveTo(top.x - top.w / 2, syTop + BH);
      ctx.lineTo(top.x - top.w / 2, syTop + BH + 12);
      ctx.moveTo(top.x + top.w / 2, syTop + BH);
      ctx.lineTo(top.x + top.w / 2, syTop + BH + 12);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 232, 190, 0.9)';
      ctx.font = '600 34px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (P.perfect > 0) {
        ctx.fillStyle = 'rgba(255, 245, 200,' + P.perfect + ')';
        ctx.font = '600 30px "Cascadia Code", Consolas, monospace';
        ctx.fillText('PERFECT', A.W / 2, 170);
      }
      ctx.fillStyle = 'rgba(255, 230, 180, 0.62)';
      ctx.font = '600 26px "Cascadia Code", Consolas, monospace';
      ctx.fillText('HEIGHT ' + height(), A.W / 2, 74);

      ctx.fillStyle = 'rgba(255, 210, 140, ' + (0.35 + Math.sin(clock * 3.2) * 0.1) + ')';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TAP ANYWHERE TO DROP · PERFECT KEEPS WIDTH', A.W / 2, 574);
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function () { if (A.state === 'playing') drop(); },
    onKey: function (code, down) { if (down && (code === 'Space' || code === 'Enter')) drop(); }
  });
})();
