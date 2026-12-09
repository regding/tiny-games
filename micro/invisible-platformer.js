/* 081 · INVISIBLE PLATFORMER / 隐形平台 — climb by jumping; nearby ledges glow for half a second. */
(function () {
  'use strict';
  var A = Arcade, P = {};
  var G = 1750, JUMP = 590, MAXV = 290, FINISH = 2400;

  function jumpZone() { return { x: A.W - 78, y: A.H - 72, r: 50 }; }

  function generate() {
    P.plats = [{ x: -200, y: 0, w: A.W + 400, cp: true, ground: true }];
    P.lastC = A.W / 2;
    P.genY = 0; P.genIdx = 0;
    while (P.genY < FINISH + 320 && P.plats.length < 52) {
      P.genY += A.rand(70, 94);
      var w = A.rand(86, 146);
      var cx = A.clamp(P.lastC + A.rand(-118, 118), 76, A.W - 76);
      P.plats.push({ x: cx - w / 2, y: P.genY, w: w, cp: P.genIdx % 6 === 5 });
      P.lastC = cx; P.genIdx++;
    }
  }

  function info() {
    A.setInfo('HEIGHT ' + Math.floor(P.bestH / 10) + 'm · FALLS ' + P.falls);
  }

  function respawn() {
    P.px = P.cp.x; P.py = P.cp.y + 2; P.vx = 0; P.vy = 0;
    P.cam = Math.max(0, P.cp.y - 260); P.reveal = 0.8;
    P.falls++; P.flash = 1;
    A.shake(14); A.sfx('thud'); A.buzz(35);
    A.burst(P.px, A.H - 70 - (P.py - P.cam), 18, '178,141,255', { speed: 3, life: 0.7, size: 2 });
    info();
  }

  A.create({
    scoreLabel: 'HEIGHT',
    init: function () {
      P.px = A.W / 2; P.py = 0; P.vx = 0; P.vy = 0;
      P.onGround = true; P.cam = 0; P.reveal = 0.7; P.bestH = 0;
      P.falls = 0; P.buffer = 0; P.coyote = 0.1; P.trail = [];
      P.cp = { x: A.W / 2, y: 0 };
      P.drag = false; P.targetX = P.px; P.downX = 0; P.downT = 0; P.moved = false;
      P.prevScore = -1; P.flash = 0;
      generate();
      A.setScore(0); info();
    },
    update: function (dt) {
      var dir = 0;
      if (A.keys.ArrowLeft || A.keys.KeyA) dir -= 1;
      if (A.keys.ArrowRight || A.keys.KeyD) dir += 1;
      if (P.drag) dir = A.clamp((P.targetX - P.px) / 45, -1, 1);
      P.vx += (dir * MAXV - P.vx) * Math.min(1, dt * 11);
      P.px += P.vx * dt;
      if (P.px < 18) { P.px = 18; P.vx = 0; }
      if (P.px > A.W - 18) { P.px = A.W - 18; P.vx = 0; }

      P.coyote = Math.max(0, P.coyote - dt);
      P.buffer = Math.max(0, P.buffer - dt);
      if (P.buffer > 0 && (P.onGround || P.coyote > 0)) {
        P.vy = JUMP; P.onGround = false; P.coyote = 0; P.buffer = 0;
        P.reveal = 0.58;
        A.sfx('jump'); A.buzz(8);
        A.burst(P.px, A.H - 70 - (P.py - P.cam), 8, '178,141,255', { speed: 2, life: 0.4, size: 2 });
      }

      var prev = P.py;
      P.vy -= G * dt;
      P.py += P.vy * dt;
      P.onGround = false;
      for (var i = 0; i < P.plats.length; i++) {
        var pl = P.plats[i];
        if (P.vy <= 0 && prev >= pl.y - 0.01 && P.py <= pl.y && P.px + 10 > pl.x && P.px - 10 < pl.x + pl.w) {
          P.py = pl.y; P.vy = 0; P.onGround = true; P.coyote = 0.1;
          if (pl.cp && pl.y > P.cp.y + 40) {
            P.cp = { x: A.clamp(P.px, pl.x + 20, pl.x + pl.w - 20), y: pl.y };
            A.sfx('power'); A.buzz(12);
            A.burst(P.px, A.H - 70 - (P.py - P.cam), 16, '178,141,255', { speed: 3, life: 0.7, size: 2 });
            info();
          }
          break;
        }
      }
      P.reveal = Math.max(0, P.reveal - dt);
      P.flash = Math.max(0, P.flash - dt * 3);

      var targetCam = Math.max(0, P.py - 260);
      P.cam += (targetCam - P.cam) * Math.min(1, dt * 5);
      if (P.py < P.cp.y - 220 || P.py < P.cam - 190) { respawn(); return; }

      P.trail.push([P.px, P.py]);
      if (P.trail.length > 12) P.trail.shift();

      if (P.py > P.bestH) {
        P.bestH = P.py;
        var sc = Math.floor(P.bestH / 10);
        if (sc !== P.prevScore) { P.prevScore = sc; A.setScore(sc); info(); }
      }
      if (P.py >= FINISH) {
        A.burst(P.px, A.H - 70 - (FINISH - P.cam), 34, '178,141,255', { speed: 5, life: 1, size: 3 });
        A.win({ score: Math.floor(P.bestH / 10), message: '你爬到了 ' + Math.floor(P.bestH / 10) + ' 米，坠落 ' + P.falls + ' 次。' });
      }
    },
    draw: function (ctx, clock) {
      var W = A.W, H = A.H, accent = A.meta.accent;
      var bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#0a0714');
      bg.addColorStop(0.55, '#07060f');
      bg.addColorStop(1, '#020307');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

      // sparse stars
      for (var s = 0; s < 50; s++) {
        var sx = (s * 197 + 31) % W;
        var sy = ((s * 113 + P.cam * 0.25) % H + H) % H;
        ctx.fillStyle = 'rgba(190,170,255,' + (0.05 + (s % 5) * 0.02) + ')';
        ctx.fillRect(sx, sy, 1.4, 1.4);
      }

      var reveal = A.state === 'playing' ? A.clamp(P.reveal / 0.58, 0, 1) : 0.14;
      for (var i = 0; i < P.plats.length; i++) {
        var pl = P.plats[i];
        var sy = H - 70 - (pl.y - P.cam);
        if (sy < -30 || sy > H + 30) continue;
        var near = Math.abs(pl.y - P.py) < 300;
        var a = reveal * (pl.ground ? 1 : near ? 0.9 : 0.28);
        if (a <= 0.012) continue;
        ctx.fillStyle = 'rgba(178,141,255,' + a * (pl.cp ? 0.34 : 0.2) + ')';
        ctx.strokeStyle = 'rgba(210,190,255,' + a * (pl.cp ? 0.95 : 0.7) + ')';
        ctx.lineWidth = pl.cp ? 3 : 2;
        ctx.save(); ctx.shadowColor = accent; ctx.shadowBlur = pl.cp ? 16 : 8;
        ctx.fillRect(pl.x, sy, pl.w, 12);
        ctx.strokeRect(pl.x, sy, pl.w, 12);
        ctx.restore();
        if (pl.cp) {
          ctx.fillStyle = 'rgba(235,220,255,' + a * 0.9 + ')';
          ctx.fillRect(pl.x + pl.w / 2 - 2, sy - 8, 4, 8);
        }
      }

      var fy = H - 70 - (FINISH - P.cam);
      if (fy > -40 && fy < H + 40) {
        ctx.strokeStyle = 'rgba(178,141,255,0.8)';
        ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
        ctx.beginPath(); ctx.moveTo(0, fy); ctx.lineTo(W, fy); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(220,205,255,0.75)';
        ctx.font = '600 11px "Cascadia Code", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('TOP · ' + Math.round(FINISH / 10) + 'm', W / 2, fy - 12);
      }

      // trail
      for (var tr = 1; tr < P.trail.length; tr++) {
        var q = P.trail[tr], k = tr / P.trail.length;
        ctx.fillStyle = 'rgba(178,141,255,' + k * 0.22 + ')';
        ctx.beginPath();
        ctx.arc(q[0], H - 70 - (q[1] - P.cam), 2 + k * 3, 0, A.TAU);
        ctx.fill();
      }

      var py = H - 70 - (P.py - P.cam);
      ctx.save(); ctx.shadowColor = accent; ctx.shadowBlur = 18;
      ctx.fillStyle = '#efe8ff';
      ctx.fillRect(P.px - 8, py - 14, 16, 16);
      ctx.fillStyle = accent;
      ctx.fillRect(P.px - 3, py - 19, 6, 5);
      ctx.restore();

      // height meter
      var mx = W - 26, mh = 240, my = 120;
      ctx.strokeStyle = 'rgba(178,141,255,0.2)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx, my + mh); ctx.stroke();
      var fill = A.clamp(P.bestH / FINISH, 0, 1) * mh;
      ctx.fillStyle = 'rgba(178,141,255,0.7)';
      ctx.fillRect(mx - 3, my + mh - fill, 6, fill);
      ctx.fillStyle = 'rgba(220,205,255,0.55)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(Math.floor(P.bestH / 10) + 'm', mx - 8, my + mh - fill);

      // jump button
      var jz = jumpZone();
      ctx.strokeStyle = 'rgba(178,141,255,0.8)'; ctx.lineWidth = 2;
      ctx.fillStyle = 'rgba(178,141,255,0.12)';
      ctx.beginPath(); ctx.arc(jz.x, jz.y, jz.r, 0, A.TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(225,212,255,0.9)';
      ctx.beginPath();
      ctx.moveTo(jz.x, jz.y - 15); ctx.lineTo(jz.x + 15, jz.y + 4); ctx.lineTo(jz.x + 6, jz.y + 4);
      ctx.lineTo(jz.x + 6, jz.y + 16); ctx.lineTo(jz.x - 6, jz.y + 16); ctx.lineTo(jz.x - 6, jz.y + 4);
      ctx.lineTo(jz.x - 15, jz.y + 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(190,170,255,0.45)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('JUMP', jz.x, jz.y + 32);

      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(200,185,255,0.35)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('DRAG LEFT / RIGHT · TAP JUMP · LEDGES GLOW WHEN YOU JUMP', W / 2, H - 20);
      ctx.fillStyle = 'rgba(200,185,255,0.32)';
      ctx.font = '600 12px "Cascadia Code", Consolas, monospace';
      ctx.fillText('INVISIBLE PLATFORMER', W / 2, 24);
      if (P.flash > 0) { ctx.fillStyle = 'rgba(178,141,255,' + P.flash * 0.15 + ')'; ctx.fillRect(0, 0, W, H); }
    },
    onPointerDown: function (x, y) {
      var j = jumpZone();
      if (A.dist(x, y, j.x, j.y) < j.r + 8) { P.buffer = 0.14; return; }
      P.drag = true; P.targetX = x; P.downX = x; P.downT = A.time; P.moved = false;
    },
    onPointerMove: function (x) {
      if (!P.drag) return;
      P.targetX = x;
      if (Math.abs(x - P.downX) > 12) P.moved = true;
    },
    onPointerUp: function (x) {
      if (P.drag && !P.moved && A.time - P.downT < 0.28) P.buffer = 0.14;
      P.drag = false;
    },
    onKey: function (code, down) {
      if (down && (code === 'Space' || code === 'ArrowUp' || code === 'KeyW')) P.buffer = 0.14;
    }
  });
})();
