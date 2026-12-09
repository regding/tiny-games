/* 053 · DOMINO RUN / 多米诺 — place a lean chain of tiles, then push it into the target. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var GROUND = 476;
  var START = 100;
  var STEP = 24;
  var REACH = 70;
  var H = 64;
  var PUSH = { x: 742, y: 520, w: 168, h: 54 };
  var LEVELS = [
    { budget: 14, target: 700, crates: [], name: 'OPEN LANE' },
    { budget: 14, target: 760, crates: [268, 460, 652], name: 'STONE POSTS' },
    { budget: 15, target: 820, crates: [220, 364, 508, 652, 772], name: 'THE LONG HALL' }
  ];

  function loadLevel() {
    var L = LEVELS[P.level];
    P.items = [];
    for (var i = 0; i < L.crates.length; i++) {
      P.items.push({ x: L.crates[i], angle: 0, state: 'stand', crate: true, reach: 90, dead: false });
    }
    P.target = { x: L.target, angle: 0, state: 'stand', dead: false };
    P.used = 0;
    P.running = false;
    P.clearT = 0;
    P.chainWait = 0;
    P.flash = 0;
    A.setScore(P.total);
    A.setInfo('LEVEL ' + (P.level + 1) + '/3 · PLACED 0/' + L.budget);
  }

  function push() {
    if (P.running || A.state !== 'playing') return;
    if (P.used < 1) { A.sfx('hit'); A.shake(3); return; }
    P.running = true;
    P.chainWait = 0;
    A.sfx('power');
    A.buzz(10);
    var first = null;
    for (var i = 0; i < P.items.length; i++) {
      var it = P.items[i];
      if (!it.dead && (!first || it.x < first.x)) first = it;
    }
    if (first) first.state = 'fall';
  }

  function startNext(from) {
    var best = null;
    for (var i = 0; i < P.items.length; i++) {
      var it = P.items[i];
      if (it === from || it.dead || it.state !== 'stand') continue;
      var gap = it.x - from.x;
      if (gap > 6 && gap <= from.reach && (!best || it.x < best.x)) best = it;
    }
    var tg = P.target;
    if (!tg.dead && tg.state === 'stand' && P.clearT <= 0) {
      var tgap = tg.x - from.x;
      if (tgap > 6 && tgap <= from.reach) {
        tg.state = 'fall';
        P.running = false;
        P.clearT = 1.0;
        P.total += P.used;
        A.setScore(P.total);
        A.sfx('hit');
        A.burst(tg.x, GROUND - 40, 20, '255,209,102', { speed: 4, life: 0.7, size: 3 });
        A.buzz(24);
        A.shake(9);
        return;
      }
    }
    if (best) {
      best.state = 'fall';
      A.sfx('tick');
      A.burst(best.x, GROUND - 20, 4, '255,209,102', { speed: 2, life: 0.3, size: 2 });
    }
  }

  A.create({
    scoreLabel: 'DOMINOES',
    scoreMode: 'low',
    init: function () {
      P.total = 0;
      P.level = 0;
      loadLevel();
    },
    update: function (dt) {
      P.flash = Math.max(0, P.flash - dt * 3);
      if (P.clearT > 0) {
        P.clearT -= dt;
        P.target.angle = Math.min(1.4, P.target.angle + 4 * dt);
        if (P.clearT <= 0) {
          P.level++;
          if (P.level >= LEVELS.length) {
            A.win({ score: P.total, message: '三关全倒，共用 ' + P.total + ' 块多米诺。' });
          } else {
            loadLevel();
            A.sfx('power');
          }
        }
        return;
      }
      var falling = false;
      for (var i = 0; i < P.items.length; i++) {
        var it = P.items[i];
        if (it.state !== 'fall') continue;
        falling = true;
        it.angle += 6.0 * dt;
        if (it.angle >= 0.72) {
          it.angle = 0.72;
          it.state = 'down';
          startNext(it);
        }
      }
      if (P.running && !falling) {
        P.chainWait += dt;
        if (P.chainWait > 0.7) {
          P.running = false;
          A.over({ score: P.total + P.used + 50, message: '链条断了：这一关用了 ' + P.used + ' 块，目标还站着。' });
        }
      }
    },
    draw: function (ctx, clock) {
      var ac = A.meta.accent;
      var L = LEVELS[Math.min(P.level, LEVELS.length - 1)];
      var bg = ctx.createLinearGradient(0, 0, 0, 600);
      bg.addColorStop(0, '#0a0c16');
      bg.addColorStop(0.6, '#0d0b0e');
      bg.addColorStop(1, '#1a1208');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, A.W, A.H);

      // skyline glow
      var gl = ctx.createRadialGradient(760, 120, 10, 760, 120, 220);
      gl.addColorStop(0, 'rgba(255, 209, 102, 0.16)');
      gl.addColorStop(1, 'rgba(255, 209, 102, 0)');
      ctx.fillStyle = gl;
      ctx.fillRect(A.W / 2, 0, A.W / 2, 360);
      ctx.fillStyle = 'rgba(20, 16, 14, 0.8)';
      for (var b = 0; b < 9; b++) {
        var bh = 40 + (b * 61) % 120;
        ctx.fillRect(b * 115 - 20, GROUND - 120 - bh + 120, 82, bh);
      }

      ctx.strokeStyle = 'rgba(255, 209, 102, 0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(60, GROUND + 1);
      ctx.lineTo(900, GROUND + 1);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.09)';
      ctx.lineWidth = 1;
      for (var g = START; g <= 796; g += STEP) {
        ctx.beginPath();
        ctx.moveTo(g, GROUND + 2);
        ctx.lineTo(g, GROUND + 10);
        ctx.stroke();
      }

      // target pad
      ctx.fillStyle = 'rgba(255, 209, 102, 0.10)';
      ctx.beginPath();
      ctx.roundRect(P.target.x - 40, GROUND - 6, 80, 12, 4);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 209, 102, 0.55)';
      ctx.font = '8px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('TARGET', P.target.x, GROUND + 24);
      drawPiece(ctx, P.target.x, P.target.angle, 18, 92, '#ffd166', true, clock);

      for (var i = 0; i < P.items.length; i++) {
        var it = P.items[i];
        if (it.dead) continue;
        drawPiece(ctx, it.x, it.angle, it.crate ? 28 : 12, it.crate ? 54 : H, it.crate ? '#c08552' : '#ffe0a0', false, clock);
      }

      // ghost grid hint
      ctx.fillStyle = 'rgba(255, 224, 160, 0.16)';
      for (var hx = START; hx <= 796; hx += STEP) {
        ctx.fillRect(hx - 1, GROUND - 5, 2, 5);
      }

      // push button
      var canPush = P.used > 0 && !P.running;
      ctx.save();
      if (canPush) { ctx.shadowColor = ac; ctx.shadowBlur = 16; }
      ctx.fillStyle = canPush ? 'rgba(255, 209, 102, 0.18)' : 'rgba(255,255,255,0.04)';
      ctx.strokeStyle = canPush ? 'rgba(255, 224, 150, 0.95)' : 'rgba(255, 224, 150, 0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(PUSH.x, PUSH.y, PUSH.w, PUSH.h, 9);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = canPush ? 'rgba(255, 240, 200, 0.95)' : 'rgba(255, 240, 200, 0.35)';
      ctx.font = '600 15px "Cascadia Code", Consolas, monospace';
      ctx.fillText('PUSH  ▶', PUSH.x + PUSH.w / 2, PUSH.y + PUSH.h / 2);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 235, 200, 0.92)';
      ctx.font = '600 20px "Cascadia Code", Consolas, monospace';
      ctx.fillText('DOMINO RUN', A.W / 2, 34);
      ctx.fillStyle = 'rgba(255, 209, 102, 0.45)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TAP THE LANE TO PLACE · TAP A TILE TO REMOVE · THEN PUSH', A.W / 2, 56);
      ctx.fillStyle = 'rgba(255, 220, 160, 0.65)';
      ctx.font = '10px "Cascadia Code", Consolas, monospace';
      ctx.fillText('LEVEL ' + (Math.min(P.level, 2) + 1) + ' / 3   ·   ' + L.name + '   ·   LEFT ' + Math.max(0, L.budget - P.used), 260, 554);
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.running) return;
      if (x >= PUSH.x && x <= PUSH.x + PUSH.w && y >= PUSH.y && y <= PUSH.y + PUSH.h) {
        push();
        return;
      }
      if (y < 400 || x < 60 || x > 900) return;
      var idx = Math.round((x - START) / STEP);
      var px = START + idx * STEP;
      if (px < START || px > 796 || px > LEVELS[P.level].target - 30) return;
      var hit = null;
      for (var i = 0; i < P.items.length; i++) if (Math.abs(P.items[i].x - px) < 18) hit = P.items[i];
      if (hit) {
        if (hit.crate) { A.sfx('hit'); return; }
        P.items.splice(P.items.indexOf(hit), 1);
        P.used--;
        A.setScore(P.total + P.used);
        A.setInfo('LEVEL ' + (P.level + 1) + '/3 · PLACED ' + P.used + '/' + LEVELS[P.level].budget);
        A.sfx('click');
        A.buzz(4);
        return;
      }
      if (P.used >= LEVELS[P.level].budget) { A.sfx('hit'); A.shake(3); return; }
      P.items.push({ x: px, angle: 0, state: 'stand', crate: false, reach: REACH, dead: false });
      P.used++;
      A.setScore(P.total + P.used);
      A.setInfo('LEVEL ' + (P.level + 1) + '/3 · PLACED ' + P.used + '/' + LEVELS[P.level].budget);
      P.flash = 0.4;
      A.sfx('tick');
      A.buzz(5);
    },
    onKey: function (code, down) { if (down && (code === 'Space' || code === 'Enter')) push(); }
  });

  function drawPiece(ctx, x, angle, w, h, color, isTarget, clock) {
    ctx.save();
    ctx.translate(x, GROUND);
    ctx.rotate(-angle);
    ctx.shadowColor = color;
    ctx.shadowBlur = isTarget ? 18 : 6;
    var pg = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
    pg.addColorStop(0, 'rgba(255,255,255,0.18)');
    pg.addColorStop(0.5, color);
    pg.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = pg;
    ctx.strokeStyle = 'rgba(255, 245, 220, 0.7)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h, w, h, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(40, 24, 8, 0.55)';
    for (var p = 0; p < 2; p++) {
      ctx.beginPath();
      ctx.arc(0, -h * (0.72 - p * 0.45), Math.max(1.5, w * 0.13), 0, A.TAU);
      ctx.fill();
    }
    if (isTarget) {
      ctx.fillStyle = 'rgba(255, 245, 210, 0.9)';
      ctx.font = '600 12px "Cascadia Code", Consolas, monospace';
      ctx.save();
      ctx.rotate(Math.PI / 2);
      ctx.fillText('GOAL', 0, 0);
      ctx.restore();
    }
    ctx.restore();
    if (isTarget && P.clearT > 0) {
      ctx.fillStyle = 'rgba(255, 230, 160,' + (0.2 + Math.sin(clock * 8) * 0.1) + ')';
      ctx.fillRect(0, 0, A.W, A.H);
    }
  }
})();
