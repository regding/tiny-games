/* 084 · GRAVITY GARDEN / 引力花园 — drag to bend a growing vine against gravity, toward the sun. */
(function () {
  'use strict';
  var A = Arcade, P = {};
  var GROW = 92, BUDGET = 950, PENALTY = 3000;

  function setupLevel(n) {
    P.level = n;
    P.segs = [[A.W / 2, A.H - 74]];
    P.dir = -Math.PI / 2;
    P.levelLen = 0;
    P.sun = { x: A.rand(A.W * 0.2, A.W * 0.8), y: A.rand(96, 146), r: 34 };
    P.rocks = [];
    var want = n + 1;
    for (var i = 0; i < want; i++) {
      for (var tries = 0; tries < 50; tries++) {
        var r = A.rand(23, 38);
        var x = A.rand(70, A.W - 70), y = A.rand(230, A.H - 190);
        if (A.dist(x, y, P.sun.x, P.sun.y) < r + 90) continue;
        if (A.dist(x, y, A.W / 2, A.H - 74) < r + 90) continue;
        var ok = true;
        for (var j = 0; j < P.rocks.length; j++) if (A.dist(x, y, P.rocks[j].x, P.rocks[j].y) < r + P.rocks[j].r + 55) ok = false;
        if (!ok) continue;
        P.rocks.push({ x: x, y: y, r: r, ph: A.rand(A.TAU) });
        break;
      }
    }
    P.flash = 0;
  }

  function finish(win) {
    if (win) {
      A.sfx('power'); A.buzz(20);
      A.burst(P.sun.x, P.sun.y, 30, '94,242,192', { speed: 4.5, life: 0.9, size: 3 });
      P.level++;
      if (P.level > 3) {
        var sc = Math.round(P.totalLen);
        A.win({ score: sc, message: '藤蔓触到太阳。总生长 ' + sc + ' 单位。' });
        return;
      }
      setupLevel(P.level);
      A.setScore(Math.round(P.totalLen)); info();
    } else {
      A.shake(18); A.buzz(70); A.sfx('fail');
      A.burst(P.segs[P.segs.length - 1][0], P.segs[P.segs.length - 1][1], 26, '255,120,140', { speed: 4, life: 0.8, size: 3 });
      A.over({ score: PENALTY, message: '藤蔓枯死了。良好的修剪应少于 ' + BUDGET * 3 + ' 单位。' });
    }
  }

  function info() {
    A.setInfo('LEVEL ' + Math.min(P.level, 3) + '/3 · GROWTH ' + Math.round(P.totalLen + P.levelLen));
  }

  A.create({
    scoreLabel: 'GROWTH', scoreMode: 'low',
    init: function () {
      P.totalLen = 0;
      setupLevel(1);
      P.shown = -1;
      if (A.state === 'menu') {
        // decorative preview sprout
        var x = A.W / 2, y = A.H - 74;
        P.segs = [[x, y]];
        for (var i = 1; i < 60; i++) {
          var a = -Math.PI / 2 + Math.sin(i * 0.13) * 0.52;
          x += Math.cos(a) * 8; y += Math.sin(a) * 8;
          P.segs.push([x, y]);
        }
      }
      A.setScore(0); info();
    },
    update: function (dt) {
      var tip = P.segs[P.segs.length - 1];
      var tx = tip[0], ty = tip[1];
      if (A.pointer.down) {
        var dx = A.pointer.x - tx, dy = A.pointer.y - ty;
        var d = Math.hypot(dx, dy);
        if (d > 26) {
          var aim = Math.atan2(dy, dx);
          var diff = Math.atan2(Math.sin(aim - P.dir), Math.cos(aim - P.dir));
          if (Math.cos(diff) > -0.2) P.dir += A.clamp(diff * 3.4, -3.4, 3.4) * dt;
        }
      }
      P.dir += 0.52 * dt;
      var step = GROW * dt;
      tx += Math.cos(P.dir) * step;
      ty += Math.sin(P.dir) * step;
      P.segs.push([tx, ty]);
      if (P.segs.length > 1000) P.segs.splice(1, 1);
      P.levelLen += step;
      P.totalLen += step;

      if (A.dist(tx, ty, P.sun.x, P.sun.y) < P.sun.r + 4) { finish(true); return; }
      for (var i = 0; i < P.rocks.length; i++) {
        var r = P.rocks[i];
        if (A.dist(tx, ty, r.x, r.y) < r.r + 4) { finish(false); return; }
      }
      if (tx < 18 || tx > A.W - 18 || ty < 18 || ty > A.H - 8 || P.levelLen > BUDGET) { finish(false); return; }
      if (A.time - P.shown > 0.12) { P.shown = A.time; A.setScore(Math.round(P.totalLen)); info(); }
      P.flash = Math.max(0, P.flash - dt * 3);
    },
    draw: function (ctx, clock) {
      var W = A.W, H = A.H, accent = A.meta.accent;
      var bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, 'rgba(16,38,34,0.95)');
      bg.addColorStop(0.6, '#060d0c');
      bg.addColorStop(1, '#030607');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

      // faint gravity arrows
      ctx.strokeStyle = 'rgba(94,242,192,0.055)';
      ctx.lineWidth = 1;
      for (var g = 0; g < 9; g++) {
        var gx = 60 + g * (W - 120) / 8;
        ctx.beginPath(); ctx.moveTo(gx, 180); ctx.lineTo(gx, H - 40);
        ctx.moveTo(gx - 5, H - 50); ctx.lineTo(gx, H - 40); ctx.lineTo(gx + 5, H - 50);
        ctx.stroke();
      }

      // sun
      var sg = ctx.createRadialGradient(P.sun.x, P.sun.y, 4, P.sun.x, P.sun.y, P.sun.r * 3.4);
      sg.addColorStop(0, 'rgba(255,245,190,0.95)');
      sg.addColorStop(0.25, 'rgba(255,220,120,0.55)');
      sg.addColorStop(1, 'rgba(255,200,80,0)');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(P.sun.x, P.sun.y, P.sun.r * 3.4, 0, A.TAU); ctx.fill();
      ctx.fillStyle = '#fff6cf';
      ctx.beginPath(); ctx.arc(P.sun.x, P.sun.y, P.sun.r, 0, A.TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,240,170,0.5)';
      ctx.lineWidth = 1.5;
      for (var q = 0; q < 10; q++) {
        var ra = q / 10 * A.TAU + clock * 0.15;
        ctx.beginPath();
        ctx.moveTo(P.sun.x + Math.cos(ra) * (P.sun.r + 8), P.sun.y + Math.sin(ra) * (P.sun.r + 8));
        ctx.lineTo(P.sun.x + Math.cos(ra) * (P.sun.r + 18), P.sun.y + Math.sin(ra) * (P.sun.r + 18));
        ctx.stroke();
      }

      // rocks
      for (var i = 0; i < P.rocks.length; i++) {
        var r = P.rocks[i];
        ctx.fillStyle = '#0a1512';
        ctx.strokeStyle = 'rgba(140,180,170,0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, A.TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,95,120,0.22)';
        ctx.beginPath(); ctx.arc(r.x - r.r * 0.25, r.y - r.r * 0.3, r.r * 0.28, 0, A.TAU); ctx.fill();
      }

      // seed
      var seed = P.segs[0];
      ctx.fillStyle = 'rgba(94,242,192,0.6)';
      ctx.beginPath(); ctx.arc(seed[0], seed[1], 6, 0, A.TAU); ctx.fill();

      // vine
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(94,242,192,0.12)';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(P.segs[0][0], P.segs[0][1]);
      for (var v = 1; v < P.segs.length; v++) ctx.lineTo(P.segs[v][0], P.segs[v][1]);
      ctx.stroke();
      ctx.save(); ctx.shadowColor = accent; ctx.shadowBlur = 12;
      ctx.strokeStyle = 'rgba(150,255,220,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(P.segs[0][0], P.segs[0][1]);
      for (var v2 = 1; v2 < P.segs.length; v2++) ctx.lineTo(P.segs[v2][0], P.segs[v2][1]);
      ctx.stroke(); ctx.restore();

      // tip
      var tp = P.segs[P.segs.length - 1];
      ctx.save(); ctx.translate(tp[0], tp[1]); ctx.rotate(P.dir);
      ctx.fillStyle = '#d8fff2';
      ctx.beginPath(); ctx.ellipse(5, 0, 7, 4, 0, 0, A.TAU); ctx.fill();
      ctx.restore();

      // growth budget bar
      var bw = 240, bx = W / 2 - bw / 2, by = H - 30;
      ctx.fillStyle = 'rgba(94,242,192,0.13)';
      ctx.fillRect(bx, by, bw, 5);
      var frac = A.clamp(P.levelLen / BUDGET, 0, 1);
      ctx.fillStyle = frac > 0.82 ? 'rgba(255,100,120,0.85)' : 'rgba(94,242,192,0.75)';
      ctx.fillRect(bx, by, bw * frac, 5);

      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(160,255,225,0.4)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('DRAG AHEAD OF THE TIP · AVOID ROCKS · REACH THE SUN', W / 2, H - 48);

      ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(160,255,225,0.55)';
      ctx.font = '600 11px "Cascadia Code", Consolas, monospace';
      ctx.fillText('LEVEL ' + Math.min(P.level, 3) + ' / 3', 40, 42);
      ctx.textAlign = 'right';
      ctx.fillText(Math.round(P.totalLen + P.levelLen) + ' GROWTH', W - 40, 42);
      if (P.flash > 0) { ctx.fillStyle = 'rgba(255,120,140,' + P.flash * 0.15 + ')'; ctx.fillRect(0, 0, W, H); }
    },
    onPointerDown: function () {},
    onPointerMove: function () {},
    onPointerUp: function () {}
  });
})();
