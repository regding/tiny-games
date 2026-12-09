/* 051 · SLINGSHOT CASTLE / 弹弓城堡 — fling five stones and bring the whole castle down. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var GRAV = 620;
  var PLAT = { x0: 260, x1: 760, y: 520 };

  function build() {
    P.blocks = [];
    function add(cx, bottom, w, h) {
      P.blocks.push({ x: cx, y: bottom - h / 2, w: w, h: h, vx: 0, vy: 0, rot: 0, vr: 0, awake: false, fell: false });
    }
    add(620, 520, 40, 26); add(664, 520, 40, 26); add(708, 520, 40, 26);
    add(642, 494, 40, 26); add(686, 494, 40, 26); add(664, 468, 44, 26); add(664, 442, 24, 22);
    P.total = P.blocks.length;
    P.toppled = 0;
  }

  function supported(b) {
    var bottom = b.y + b.h / 2;
    if (bottom > PLAT.y - 4 && bottom < PLAT.y + 4 && b.x > PLAT.x0 && b.x < PLAT.x1) return true;
    for (var i = 0; i < P.blocks.length; i++) {
      var o = P.blocks[i];
      if (o === b || o.fell) continue;
      var ox = Math.min(b.x + b.w / 2, o.x + o.w / 2) - Math.max(b.x - b.w / 2, o.x - o.w / 2);
      if (Math.abs(o.y - o.h / 2 - bottom) < 5 && ox > 10) return true;
    }
    return false;
  }

  function hitBlock(b, sx, sy) {
    b.awake = true;
    b.vx = A.clamp(b.vx + sx * 0.55, -520, 520);
    b.vy = A.clamp(b.vy + sy * 0.22 - 40, -420, 420);
    b.vr = A.clamp(b.vr + sx * 0.004, -5, 5);
    A.sfx('hit'); A.buzz(10);
    A.shake(5);
    A.burst(b.x, b.y, 10, '255,179,71', { speed: 3, life: 0.55, size: 2.5 });
  }

  function fire() {
    if (!P.aim) return;
    var px = 150 - P.aim.x, py = 438 - P.aim.y;
    var d = Math.hypot(px, py);
    if (d < 18) { P.aim = null; return; }
    var k = Math.min(235, d) / d * 3.5;
    P.stones.push({ x: 150, y: 438, vx: px * k, vy: py * k, life: 5, trail: [], cool: 0 });
    P.stonesLeft--;
    P.aim = null;
    P.flash = 0.6;
    A.setInfo('STONES ' + P.stonesLeft + ' · TOPPLED ' + P.toppled);
    A.sfx('jump'); A.buzz(8);
  }

  function stepStone(st, dt) {
    st.vy = Math.min(st.vy + GRAV * dt, 900);
    st.x += st.vx * dt; st.y += st.vy * dt; st.life -= dt;
    st.trail.push({ x: st.x, y: st.y });
    if (st.trail.length > 14) st.trail.shift();
    for (var i = 0; i < P.blocks.length; i++) {
      var b = P.blocks[i];
      if (b.fell) continue;
      var nx = A.clamp(st.x, b.x - b.w / 2, b.x + b.w / 2);
      var ny = A.clamp(st.y, b.y - b.h / 2, b.y + b.h / 2);
      if (Math.hypot(st.x - nx, st.y - ny) < 10) {
        if (st.cool > 0) continue;
        st.cool = 0.12;
        var sp = Math.hypot(st.vx, st.vy), ix = st.vx, iy = st.vy;
        st.vx *= 0.45; st.vy *= 0.3;
        hitBlock(b, ix * 2.2, iy + sp * 0.5);
        return;
      }
    }
    if (st.y > PLAT.y - 11 && st.y < 600 && st.x > PLAT.x0 && st.x < PLAT.x1 && st.vy > 0) {
      st.y = PLAT.y - 11; st.vy *= -0.32; st.vx *= 0.7;
      A.sfx('thud');
      A.burst(st.x, PLAT.y, 8, '255,200,120', { speed: 2.4, life: 0.4, size: 2 });
    }
    if (st.y > 640 || st.x < -30 || st.x > 990) st.life = 0;
  }

  A.create({
    scoreLabel: 'TOPPLED',
    init: function () {
      P.stonesLeft = 5; P.stones = []; P.aim = null; P.flash = 0; P.settle = 0;
      build();
      A.setScore(0);
      A.setInfo('STONES 5 · TOPPLED 0');
    },
    update: function (dt) {
      P.flash = Math.max(0, P.flash - dt * 3);
      var guard = 0, remaining = dt;
      while (remaining > 0 && guard++ < 3) {
        var step = Math.min(remaining, 1 / 60);
        remaining -= step;
        for (var i = P.stones.length - 1; i >= 0; i--) {
          var st = P.stones[i];
          st.cool = Math.max(0, st.cool - step);
          for (var s = 0; s < 3; s++) stepStone(st, step / 3);
          if (st.life <= 0) P.stones.splice(i, 1);
        }
      }

      for (var b = 0; b < P.blocks.length; b++) {
        var blk = P.blocks[b];
        if (blk.fell) continue;
        if (!blk.awake) { if (!supported(blk)) blk.awake = true; continue; }
        blk.vy = Math.min(blk.vy + 950 * dt, 850);
        blk.vx = A.clamp(blk.vx, -520, 520);
        blk.x += blk.vx * dt; blk.y += blk.vy * dt; blk.rot += blk.vr * dt;
        blk.vr *= Math.pow(0.5, dt);
        var bottom = blk.y + blk.h / 2;
        if (bottom >= PLAT.y && blk.vy >= 0 && bottom < PLAT.y + 60 &&
            blk.x > PLAT.x0 + 18 && blk.x < PLAT.x1 - 18) {
          blk.y = PLAT.y - blk.h / 2; blk.vy = 0;
          blk.vx *= Math.pow(0.18, dt);
          if (Math.abs(blk.vx) < 22) { blk.vx = 0; blk.awake = false; blk.rot *= Math.pow(0.02, dt); }
        }
        if (blk.y > 660 || blk.x < -60 || blk.x > 1020) {
          blk.fell = true; P.toppled++;
          A.setScore(P.toppled);
          A.setInfo('STONES ' + P.stonesLeft + ' · TOPPLED ' + P.toppled);
          A.burst(480, 560, 12, '255,179,71', { speed: 3, life: 0.6, size: 3 });
          A.sfx('pop');
        }
        if (Math.abs(blk.vx) > 30 && Math.random() < dt * 8) {
          A.burst(blk.x, blk.y + blk.h / 2, 1, '255,190,110', { speed: 1, life: 0.35, size: 1.8 });
        }
      }

      if (P.blocks.length && P.blocks.every(function (q) { return q.fell; })) {
        A.win({ score: P.toppled, message: '五石之内清空城堡，' + P.toppled + ' 块全部落地。' });
        return;
      }
      var moving = P.stones.length > 0;
      for (var m = 0; m < P.blocks.length; m++) if (P.blocks[m].awake && !P.blocks[m].fell) moving = true;
      if (P.stonesLeft <= 0 && !moving) {
        P.settle += dt;
        if (P.settle > 1.4) {
          A.over({ score: P.toppled, message: '石头用尽，还剩 ' + (P.total - P.toppled) + ' 块没落地。' });
        }
      }
    },
    draw: function (ctx, clock) {
      var ac = A.meta.accent;
      var bg = ctx.createLinearGradient(0, 0, 0, 600);
      bg.addColorStop(0, '#0a0714'); bg.addColorStop(0.6, '#0d0912'); bg.addColorStop(1, '#1a0d07');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, A.W, A.H);

      var mo = ctx.createRadialGradient(720, 130, 10, 720, 130, 120);
      mo.addColorStop(0, 'rgba(255,210,140,0.22)'); mo.addColorStop(1, 'rgba(255,180,80,0)');
      ctx.fillStyle = mo; ctx.fillRect(600, 10, 240, 240);
      ctx.fillStyle = 'rgba(255,225,170,0.55)'; ctx.beginPath(); ctx.arc(720, 130, 34, 0, A.TAU); ctx.fill();

      ctx.fillStyle = 'rgba(24,16,12,0.75)'; ctx.beginPath();
      ctx.moveTo(0, 520); ctx.lineTo(0, 470); ctx.lineTo(110, 430); ctx.lineTo(250, 500);
      ctx.lineTo(420, 460); ctx.lineTo(520, 505); ctx.lineTo(960, 470); ctx.lineTo(960, 600);
      ctx.lineTo(0, 600); ctx.closePath(); ctx.fill();

      ctx.save(); ctx.shadowColor = ac; ctx.shadowBlur = 20;
      var pg = ctx.createLinearGradient(0, PLAT.y, 0, PLAT.y + 22);
      pg.addColorStop(0, 'rgba(255,210,140,0.9)'); pg.addColorStop(1, 'rgba(80,44,18,0.9)');
      ctx.fillStyle = pg; ctx.beginPath(); ctx.roundRect(PLAT.x0, PLAT.y, PLAT.x1 - PLAT.x0, 18, 4); ctx.fill();
      ctx.restore();

      ctx.strokeStyle = 'rgba(255,190,120,0.9)'; ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(150, 520); ctx.lineTo(150, 476);
      ctx.moveTo(150, 476); ctx.lineTo(132, 442);
      ctx.moveTo(150, 476); ctx.lineTo(168, 442);
      ctx.stroke(); ctx.lineCap = 'butt';

      var stone = null;
      if (P.aim) {
        var pullX = A.clamp(P.aim.x - 150, -240, 240), pullY = A.clamp(P.aim.y - 438, -240, 240);
        stone = { x: 150 + pullX * 0.55, y: 438 + pullY * 0.55 };
      } else if (P.stonesLeft > 0) stone = { x: 150, y: 438 };
      if (stone) {
        ctx.strokeStyle = 'rgba(255,200,130,0.65)'; ctx.lineWidth = 3; ctx.beginPath();
        ctx.moveTo(132, 442); ctx.lineTo(stone.x, stone.y);
        ctx.moveTo(168, 442); ctx.lineTo(stone.x, stone.y); ctx.stroke();
        ctx.fillStyle = '#ffe7b8'; ctx.beginPath(); ctx.arc(stone.x, stone.y, 9, 0, A.TAU); ctx.fill();
      }

      for (var i = 0; i < P.blocks.length; i++) {
        var b = P.blocks[i];
        if (b.fell) continue;
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot);
        ctx.shadowColor = ac; ctx.shadowBlur = 8;
        var g = ctx.createLinearGradient(0, -b.h / 2, 0, b.h / 2);
        g.addColorStop(0, 'rgba(80,100,130,0.98)'); g.addColorStop(1, 'rgba(26,34,52,0.98)');
        ctx.fillStyle = g; ctx.strokeStyle = 'rgba(255,190,120,0.72)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(-b.w / 2, -b.h / 2, b.w, b.h, 4); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,220,170,0.32)'; ctx.fillRect(-b.w / 2 + 3, -b.h / 2 + 3, b.w - 6, 2);
        ctx.restore();
      }

      for (var s = 0; s < P.stones.length; s++) {
        var st = P.stones[s];
        for (var tr = 0; tr < st.trail.length; tr++) {
          var q = tr / st.trail.length;
          ctx.fillStyle = 'rgba(255,210,150,' + (q * 0.4) + ')';
          ctx.beginPath(); ctx.arc(st.trail[tr].x, st.trail[tr].y, 1.5 + q * 3.5, 0, A.TAU); ctx.fill();
        }
        ctx.save(); ctx.shadowColor = ac; ctx.shadowBlur = 18;
        ctx.fillStyle = '#fff3d6'; ctx.beginPath(); ctx.arc(st.x, st.y, 8, 0, A.TAU); ctx.fill();
        ctx.restore();
      }

      if (P.aim) {
        var d = Math.hypot(150 - P.aim.x, 438 - P.aim.y);
        if (d > 18) {
          var kk = Math.min(235, d) / d * 3.5;
          var px = 150, py = 438, vx = (150 - P.aim.x) * kk, vy = (438 - P.aim.y) * kk;
          for (var p = 0; p < 26; p++) {
            vy = Math.min(vy + GRAV * 0.055, 900); px += vx * 0.055; py += vy * 0.055;
            if (py > PLAT.y) break;
            ctx.fillStyle = 'rgba(255,220,160,' + (0.5 - p * 0.016) + ')';
            ctx.beginPath(); ctx.arc(px, py, 2.4, 0, A.TAU); ctx.fill();
          }
        }
      }

      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255,232,200,0.9)'; ctx.font = '600 20px "Cascadia Code", Consolas, monospace';
      ctx.fillText('SLINGSHOT CASTLE', A.W / 2, 34);
      ctx.fillStyle = 'rgba(255,179,71,0.45)'; ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('DRAG BACK FROM THE SLING · RELEASE TO FIRE', A.W / 2, 56);
      ctx.fillStyle = 'rgba(255,220,170,0.75)'; ctx.font = '10px "Cascadia Code", Consolas, monospace';
      ctx.fillText('STONES ' + P.stonesLeft + '   ·   TOPPLED ' + P.toppled + ' / ' + P.total, A.W / 2, 582);
      ctx.textBaseline = 'alphabetic';

      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255,220,160,' + (P.flash * 0.06) + ')';
        ctx.fillRect(0, 0, A.W, A.H);
      }
    },
    onPointerDown: function (x, y) { if (P.stonesLeft > 0) P.aim = { x: x, y: y }; },
    onPointerMove: function (x, y) { if (P.aim) { P.aim.x = x; P.aim.y = y; } },
    onPointerUp: function () { if (P.aim) fire(); }
  });
})();
