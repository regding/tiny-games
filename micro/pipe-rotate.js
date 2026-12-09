/* 037 · PIPE ROTATE / 接管 — rotate the pipe grid until source meets sink. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  var BIT = [1, 2, 4, 8];

  function build(n) {
    // randomized DFS spanning tree, then random rotations
    var mask = [];
    var seen = [];
    for (var y = 0; y < n; y++) {
      mask.push(new Array(n).fill(0));
      seen.push(new Array(n).fill(false));
    }
    var stack = [[0, 0]];
    seen[0][0] = true;
    while (stack.length) {
      var cur = stack[stack.length - 1];
      var x = cur[0], y = cur[1];
      var opts = [];
      for (var d = 0; d < 4; d++) {
        var nx = x + DIRS[d][0], ny = y + DIRS[d][1];
        if (nx >= 0 && ny >= 0 && nx < n && ny < n && !seen[ny][nx]) opts.push([nx, ny, d]);
      }
      if (!opts.length) { stack.pop(); continue; }
      var pick = opts[(Math.random() * opts.length) | 0];
      var nx2 = pick[0], ny2 = pick[1], d2 = pick[2];
      mask[y][x] |= BIT[d2];
      mask[ny2][nx2] |= BIT[(d2 + 2) % 4];
      seen[ny2][nx2] = true;
      stack.push([nx2, ny2]);
    }

    var rot = [];
    for (var yy = 0; yy < n; yy++) {
      rot.push([]);
      for (var xx = 0; xx < n; xx++) rot[yy].push(A.randInt(3));
    }

    function rotate(m, r) {
      var out = 0;
      for (var k = 0; k < 4; k++) if (m & BIT[k]) out |= BIT[(k + r) % 4];
      return out;
    }

    // rotate in place until the tree is not already solved
    var tries = 0;
    do {
      for (var y3 = 0; y3 < n; y3++) for (var x3 = 0; x3 < n; x3++) rot[y3][x3] = A.randInt(3);
      tries++;
    } while (connected(mask, rot, n) && tries < 40);

    return {
      n: n,
      base: mask,
      rot: rot,
      source: { x: 0, y: (n / 2) | 0 },
      sink: { x: n - 1, y: (n / 2) | 0 },
      moves: 0
    };
  }

  function cellMask(lvl, x, y) {
    var m = lvl.base[y][x];
    var r = lvl.rot[y][x] & 3;
    var out = 0;
    for (var k = 0; k < 4; k++) if (m & BIT[k]) out |= BIT[(k + r) % 4];
    return out;
  }

  function connected(base, rot, n) {
    var lvl = { base: base, rot: rot };
    var seen = [];
    for (var i = 0; i < n; i++) seen.push(new Array(n).fill(false));
    var sx = 0, sy = (n / 2) | 0;
    var tx = n - 1, ty = (n / 2) | 0;
    var stack = [[sx, sy]];
    while (stack.length) {
      var p = stack.pop();
      var x = p[0], y = p[1];
      if (seen[y][x]) continue;
      seen[y][x] = true;
      if (x === tx && y === ty) return true;
      var m = cellMask(lvl, x, y);
      for (var d = 0; d < 4; d++) {
        if (!(m & BIT[d])) continue;
        var nx = x + DIRS[d][0], ny = y + DIRS[d][1];
        if (nx < 0 || ny < 0 || nx >= n || ny >= n) continue;
        var nm = cellMask(lvl, nx, ny);
        if (nm & BIT[(d + 2) % 4]) stack.push([nx, ny]);
      }
    }
    return false;
  }

  function loadLevel(index) {
    var n = 5 + index;
    P.lvl = build(n);
    P.level = index;
    P.total = P.total || 0;
    P.flash = null;
    P.phase = 'play';
    P.clearT = 0;
    A.setScore(P.total + P.lvl.moves);
    A.setInfo('LEVEL ' + (index + 1) + '/3 · ROTATIONS ' + P.lvl.moves);
  }

  function rotateAt(x, y) {
    if (P.phase !== 'play') return;
    var lvl = P.lvl;
    var cell = 520 / lvl.n;
    var x0 = (760 - 520) / 2;
    var y0 = 160;
    var gx = Math.floor((x - x0) / cell);
    var gy = Math.floor((y - y0) / cell);
    if (gx < 0 || gy < 0 || gx >= lvl.n || gy >= lvl.n) return;
    lvl.rot[gy][gx] = (lvl.rot[gy][gx] + 1) & 3;
    lvl.moves++;
    P.flash = { x: gx, y: gy, t: 1 };
    A.sfx('click');
    A.buzz(5);
    A.setScore(P.total + lvl.moves);
    A.setInfo('LEVEL ' + (P.level + 1) + '/3 · ROTATIONS ' + lvl.moves);

    if (connected(lvl.base, lvl.rot, lvl.n)) {
      P.phase = 'clear';
      P.clearT = 0.9;
      A.sfx('win');
      A.burst(380, 400, 30, '140,255,190', { speed: 4.5, life: 0.8 });
    }
  }

  A.create({
    scoreLabel: 'ROTATIONS',
    scoreMode: 'low',
    init: function () {
      P.total = 0;
      loadLevel(0);
    },
    update: function (dt) {
      if (P.flash) P.flash.t = Math.max(0, P.flash.t - dt * 3);
      if (P.phase === 'clear') {
        P.clearT -= dt;
        if (P.clearT <= 0) {
          P.total += P.lvl.moves;
          if (P.level >= 2) {
            A.win({ score: P.total, message: '三张管道图，全部接通。' });
          } else {
            loadLevel(P.level + 1);
          }
        }
      }
    },
    draw: function (ctx, clock) {
      var n = P.lvl.n;
      var cell = 520 / n;
      var x0 = (760 - 520) / 2;
      var y0 = 160;

      ctx.fillStyle = '#04070c';
      ctx.fillRect(0, 0, 760, 760);
      var glow = ctx.createRadialGradient(380, 370, 40, 380, 370, 520);
      glow.addColorStop(0, 'rgba(94, 242, 192, 0.07)');
      glow.addColorStop(1, 'rgba(4, 7, 12, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 760, 760);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(230, 255, 246, 0.9)';
      ctx.font = '600 24px "Cascadia Code", Consolas, monospace';
      ctx.fillText('PIPE ROTATE', 380, 64);
      ctx.fillStyle = 'rgba(94, 242, 192, 0.4)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('点击管道顺时针旋转 90° · 接通左端与右端', 380, 94);

      ctx.strokeStyle = 'rgba(94, 242, 192, 0.08)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x0 - 12, y0 - 12, 544, 544);

      for (var y = 0; y < n; y++) {
        for (var x = 0; x < n; x++) {
          var cx = x0 + (x + 0.5) * cell;
          var cy = y0 + (y + 0.5) * cell;
          var m = cellMask(P.lvl, x, y);
          var isFlash = P.flash && P.flash.x === x && P.flash.y === y;

          ctx.strokeStyle = 'rgba(94, 242, 192, ' + (isFlash ? 0.35 + P.flash.t * 0.5 : 0.14) + ')';
          ctx.lineWidth = 1;
          ctx.strokeRect(x0 + x * cell + 1, y0 + y * cell + 1, cell - 2, cell - 2);

          ctx.save();
          ctx.strokeStyle = isFlash ? 'rgba(210, 255, 235, 0.95)' : 'rgba(120, 255, 205, 0.62)';
          ctx.lineWidth = Math.max(4, cell * 0.16);
          ctx.lineCap = 'round';
          ctx.shadowColor = '#5ef2c0';
          ctx.shadowBlur = isFlash ? 18 : 6;
          for (var d = 0; d < 4; d++) {
            if (!(m & BIT[d])) continue;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + DIRS[d][0] * cell * 0.5, cy + DIRS[d][1] * cell * 0.5);
            ctx.stroke();
          }
          ctx.fillStyle = 'rgba(160, 255, 220, 0.75)';
          ctx.beginPath();
          ctx.arc(cx, cy, Math.max(2, cell * 0.07), 0, A.TAU);
          ctx.fill();
          ctx.restore();
        }
      }

      // source / sink markers
      var sy = y0 + (P.lvl.source.y + 0.5) * cell;
      var ty = y0 + (P.lvl.sink.y + 0.5) * cell;
      ctx.fillStyle = '#8dffc4';
      ctx.beginPath();
      ctx.moveTo(x0 - 34, sy);
      ctx.lineTo(x0 - 10, sy - 12);
      ctx.lineTo(x0 - 10, sy + 12);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x0 + 520 + 34, ty);
      ctx.lineTo(x0 + 520 + 10, ty - 12);
      ctx.lineTo(x0 + 520 + 10, ty + 12);
      ctx.closePath();
      ctx.fill();
      ctx.font = '8px "Cascadia Code", Consolas, monospace';
      ctx.fillStyle = 'rgba(141, 255, 196, 0.6)';
      ctx.fillText('IN', x0 - 22, sy - 26);
      ctx.fillText('OUT', x0 + 542, ty - 26);

      for (var s = 0; s < 3; s++) {
        ctx.fillStyle = s <= P.level ? 'rgba(94, 242, 192, 0.8)' : 'rgba(255,255,255,0.1)';
        ctx.beginPath();
        ctx.arc(350 + s * 30, 706, 5, 0, A.TAU);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(130, 230, 195, 0.42)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('ROTATIONS ' + (P.total + P.lvl.moves), 380, 738);

      if (P.phase === 'clear') {
        ctx.fillStyle = 'rgba(141, 255, 196, ' + (P.clearT * 0.15) + ')';
        ctx.fillRect(0, 0, 760, 760);
        ctx.fillStyle = 'rgba(200, 255, 230, 0.85)';
        ctx.font = '12px "Cascadia Code", Consolas, monospace';
        ctx.fillText('CONNECTED', 380, 690);
      }
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) { rotateAt(x, y); }
  });
})();
