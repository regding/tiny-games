/* 039 · GRAVITY MAZE / 重力迷宫 — rotate gravity, slide the ball, collect every key. */
(function () {
  'use strict';
  var A = Arcade, P = {};
  var N = 9, CELL = 54, GAP = 2;
  var SIZE = N * CELL + (N - 1) * GAP;
  var X0 = (760 - SIZE) / 2, Y0 = 144;
  var DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  var PAD = 56, PADG = 12;
  var PADX = (760 - (PAD * 4 + PADG * 3)) / 2, PADY = 686;

  // hand-verified: 4 / 7 / 8 rotations minimum
  var LEVELS = [
    ['....k....', '.........', '.........', '..#...#..', '.B.....E.', '........#', '.........', '.........', '.........'],
    ['.........', '..#...#..', '.........', '.#.....#.', '.B.....E.', '........#', '.........', '..#...#..', '....kk...'],
    ['k.......k', '.........', '..#####..', '.........', '.B.....E.', '........#', '.#####...', '.........', '........k']
  ];

  function loadLevel(i) {
    var rows = LEVELS[i];
    P.level = i; P.rot = 0; P.total = P.total || 0;
    P.walls = []; P.keys = [];
    P.phase = 'play'; P.clearT = 0; P.animT = 0;
    P.lastDir = -1; P.flash = 0;
    for (var y = 0; y < N; y++) {
      for (var x = 0; x < N; x++) {
        var c = rows[y][x];
        if (c === '#') P.walls.push({ x: x, y: y });
        else if (c === 'B') { P.bx = x; P.by = y; }
        else if (c === 'E') P.exit = { x: x, y: y };
        else if (c === 'k') P.keys.push({ x: x, y: y, got: false });
      }
    }
    P.ax = P.bx; P.ay = P.by;
    A.setScore(P.total);
    updateInfo();
  }

  function wallAt(x, y) {
    for (var i = 0; i < P.walls.length; i++) if (P.walls[i].x === x && P.walls[i].y === y) return true;
    return false;
  }

  function keysLeft() {
    var n = 0;
    for (var i = 0; i < P.keys.length; i++) if (!P.keys[i].got) n++;
    return n;
  }

  function updateInfo() {
    A.setInfo('ROOM ' + (P.level + 1) + '/3 · ROTATIONS ' + P.rot + ' · KEYS ' + (P.keys.length - keysLeft()) + '/' + P.keys.length);
  }

  function rotate(dir) {
    if (P.phase !== 'play' || P.animT > 0) return;
    P.lastDir = dir; P.flash = 0.18; P.rot++;
    var x = P.bx, y = P.by, moved = false;
    while (true) {
      var nx = x + DIRS[dir][0], ny = y + DIRS[dir][1];
      if (nx < 0 || ny < 0 || nx >= N || ny >= N || wallAt(nx, ny)) break;
      x = nx; y = ny; moved = true;
      for (var i = 0; i < P.keys.length; i++) {
        var k = P.keys[i];
        if (!k.got && k.x === x && k.y === y) {
          k.got = true;
          A.sfx('coin');
          A.burst(X0 + (x + 0.5) * (CELL + GAP), Y0 + (y + 0.5) * (CELL + GAP), 12, '255,225,150', { speed: 2.6, life: 0.6, size: 2 });
        }
      }
      if (x === P.exit.x && y === P.exit.y) break;
    }
    if (moved) {
      P.ax = P.bx; P.ay = P.by;
      P.bx = x; P.by = y;
      P.animT = 0.16;
      A.sfx('step'); A.buzz(6);
    } else {
      A.sfx('tick'); A.shake(2);
    }
    A.setScore(P.total + P.rot);
    updateInfo();
    if (P.bx === P.exit.x && P.by === P.exit.y && keysLeft() === 0) {
      P.phase = 'clear'; P.clearT = 0.85;
      A.sfx('win'); A.buzz(26);
      A.burst(X0 + (P.exit.x + 0.5) * (CELL + GAP), Y0 + (P.exit.y + 0.5) * (CELL + GAP), 34, '178,141,255', { speed: 4.5, life: 0.9 });
    }
  }

  A.create({
    scoreLabel: 'ROTATIONS',
    scoreMode: 'low',
    init: function () { P.total = 0; loadLevel(0); },
    update: function (dt) {
      if (P.animT > 0) P.animT = Math.max(0, P.animT - dt);
      if (P.flash > 0) P.flash = Math.max(0, P.flash - dt);
      if (P.phase !== 'clear') return;
      P.clearT -= dt;
      if (P.clearT > 0) return;
      P.total += P.rot;
      if (P.level >= LEVELS.length - 1) {
        A.win({ score: P.total, message: '重力听话了，所有钥匙都已回收。共旋转 ' + P.total + ' 次。' });
      } else {
        loadLevel(P.level + 1);
      }
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var bg = ctx.createRadialGradient(380, 380, 40, 380, 380, 540);
      bg.addColorStop(0, 'rgba(32, 22, 52, 0.95)');
      bg.addColorStop(0.7, '#08070d');
      bg.addColorStop(1, '#04050a');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, 760, 760);

      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(240, 235, 255, 0.92)'; ctx.font = '600 24px "Cascadia Code", Consolas, monospace';
      ctx.fillText('GRAVITY MAZE', 380, 62);
      ctx.fillStyle = 'rgba(178, 141, 255, 0.45)'; ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('点箭头旋转重力 · 收齐钥匙再进出口', 380, 92);

      ctx.strokeStyle = 'rgba(178, 141, 255, 0.045)'; ctx.lineWidth = 1;
      for (var g = 0; g <= N; g++) {
        var gp = Y0 + g * (CELL + GAP) - GAP / 2;
        ctx.beginPath(); ctx.moveTo(X0 - GAP / 2, gp); ctx.lineTo(X0 + SIZE + GAP / 2, gp); ctx.stroke();
        var gq = X0 + g * (CELL + GAP) - GAP / 2;
        ctx.beginPath(); ctx.moveTo(gq, Y0 - GAP / 2); ctx.lineTo(gq, Y0 + SIZE + GAP / 2); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(178, 141, 255, 0.1)';
      ctx.strokeRect(X0 - 10, Y0 - 10, SIZE + 20, SIZE + 20);

      for (var i = 0; i < P.walls.length; i++) {
        var w = P.walls[i], wx = X0 + w.x * (CELL + GAP), wy = Y0 + w.y * (CELL + GAP);
        ctx.fillStyle = 'rgba(178, 141, 255, 0.13)';
        ctx.beginPath(); ctx.roundRect(wx + 1, wy + 1, CELL - 2, CELL - 2, 5); ctx.fill();
        ctx.strokeStyle = 'rgba(178, 141, 255, 0.28)'; ctx.stroke();
      }

      var ex = X0 + (P.exit.x + 0.5) * (CELL + GAP), ey = Y0 + (P.exit.y + 0.5) * (CELL + GAP);
      var ep = 1 + Math.sin(clock * 4) * 0.12;
      ctx.save(); ctx.strokeStyle = 'rgba(94, 242, 192, 0.85)'; ctx.lineWidth = 3;
      ctx.shadowColor = '#5ef2c0'; ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.arc(ex, ey, CELL * 0.29 * ep, 0, A.TAU); ctx.stroke(); ctx.restore();

      for (var k = 0; k < P.keys.length; k++) {
        var kk = P.keys[k];
        if (kk.got) continue;
        var kx = X0 + (kk.x + 0.5) * (CELL + GAP), ky = Y0 + (kk.y + 0.5) * (CELL + GAP);
        ctx.save(); ctx.fillStyle = 'rgba(255, 224, 140, 0.95)'; ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 14;
        ctx.beginPath(); ctx.moveTo(kx, ky - 8); ctx.lineTo(kx + 8, ky); ctx.lineTo(kx, ky + 8); ctx.lineTo(kx - 8, ky);
        ctx.closePath(); ctx.fill(); ctx.restore();
      }

      var k2 = P.animT > 0 ? 1 - P.animT / 0.16 : 1;
      var bpx = X0 + (A.lerp(P.ax, P.bx, k2) + 0.5) * (CELL + GAP);
      var bpy = Y0 + (A.lerp(P.ay, P.by, k2) + 0.5) * (CELL + GAP);
      if (P.animT > 0) {
        ctx.strokeStyle = 'rgba(200, 175, 255, 0.35)'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(X0 + (P.ax + 0.5) * (CELL + GAP), Y0 + (P.ay + 0.5) * (CELL + GAP));
        ctx.lineTo(bpx, bpy); ctx.stroke();
      }
      ctx.save(); ctx.fillStyle = '#f3edff'; ctx.shadowColor = accent; ctx.shadowBlur = 22;
      ctx.beginPath(); ctx.arc(bpx, bpy, CELL * 0.3, 0, A.TAU); ctx.fill(); ctx.restore();

      ctx.strokeStyle = 'rgba(178, 141, 255, 0.35)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(694, 66, 20, 0, A.TAU); ctx.stroke();
      if (P.lastDir >= 0) {
        var dd = DIRS[P.lastDir];
        ctx.fillStyle = 'rgba(220, 200, 255, 0.9)';
        ctx.beginPath(); ctx.arc(694 + dd[0] * 10, 66 + dd[1] * 10, 4, 0, A.TAU); ctx.fill();
      }

      var labels = ['UP', 'RIGHT', 'DOWN', 'LEFT'];
      for (var b = 0; b < 4; b++) {
        var px = PADX + b * (PAD + PADG);
        var lit = P.flash > 0 && P.lastDir === b;
        ctx.fillStyle = lit ? 'rgba(178, 141, 255, 0.3)' : 'rgba(255,255,255,0.045)';
        ctx.strokeStyle = lit ? 'rgba(220, 200, 255, 0.8)' : 'rgba(178, 141, 255, 0.3)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(px, PADY, PAD, PAD, 10); ctx.fill(); ctx.stroke();
        var cx = px + PAD / 2, cy = PADY + PAD / 2, d = DIRS[b];
        ctx.fillStyle = lit ? '#f0e8ff' : 'rgba(200, 180, 255, 0.75)';
        ctx.beginPath();
        ctx.moveTo(cx + d[0] * 13, cy + d[1] * 13);
        ctx.lineTo(cx - d[1] * 9 - d[0] * 5, cy + d[0] * 9 - d[1] * 5);
        ctx.lineTo(cx + d[1] * 9 - d[0] * 5, cy - d[0] * 9 - d[1] * 5);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(200, 185, 245, 0.4)'; ctx.font = '7px "Cascadia Code", Consolas, monospace';
        ctx.fillText(labels[b], cx, PADY + PAD + 12);
      }

      ctx.fillStyle = 'rgba(190, 165, 255, 0.55)'; ctx.font = '10px "Cascadia Code", Consolas, monospace';
      ctx.fillText('ROTATIONS ' + (P.total + P.rot) + ' · KEYS ' + (P.keys.length - keysLeft()) + '/' + P.keys.length, 380, 664);
      if (P.phase === 'clear') {
        ctx.fillStyle = 'rgba(178, 141, 255, ' + (P.clearT * 0.2) + ')'; ctx.fillRect(0, 0, 760, 760);
        ctx.fillStyle = 'rgba(240, 235, 255, 0.9)'; ctx.font = '12px "Cascadia Code", Consolas, monospace';
        ctx.fillText('EXIT REACHED', 380, 664);
      }
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      for (var b = 0; b < 4; b++) {
        var px = PADX + b * (PAD + PADG);
        if (x >= px && x <= px + PAD && y >= PADY && y <= PADY + PAD) { rotate(b); return; }
      }
      P.swipe = { x: x, y: y, used: false };
    },
    onPointerMove: function (x, y) {
      if (!P.swipe || P.swipe.used) return;
      var dx = x - P.swipe.x, dy = y - P.swipe.y;
      if (Math.abs(dx) < 28 && Math.abs(dy) < 28) return;
      P.swipe.used = true;
      rotate(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0));
    },
    onPointerUp: function () { P.swipe = null; }
  });
})();
