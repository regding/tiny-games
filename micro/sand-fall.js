/* 101 · SAND FALL / 流沙寻宝 — dig through falling sand to uncover three treasures. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var CELL = 10;
  var COLS = 96;
  var ROWS = 60;

  function idx(x, y) { return y * COLS + x; }

  function initSand() {
    P.grid = new Uint8Array(COLS * ROWS);
    for (var y = 10; y < ROWS - 1; y++) {
      for (var x = 0; x < COLS; x++) {
        if (Math.random() < 0.86) P.grid[idx(x, y)] = 1;
      }
    }
    P.treasures = [];
    for (var t = 0; t < 3; t++) {
      for (var tries = 0; tries < 60; tries++) {
        var tx = 10 + Math.floor(Math.random() * (COLS - 20));
        var ty = 16 + Math.floor(Math.random() * (ROWS - 26));
        var ok = true;
        for (var k = 0; k < P.treasures.length; k++) {
          if (Math.abs(P.treasures[k].x - tx) + Math.abs(P.treasures[k].y - ty) < 18) ok = false;
        }
        if (ok) {
          P.treasures.push({ x: tx, y: ty, found: false, phase: Math.random() * 6.28 });
          break;
        }
      }
    }
    P.found = 0;
    P.tick = 0;
    P.elapsed = 0;
    P.digging = false;
    P.hx = 480;
    P.hy = 300;
    P.flash = 0;
    A.setScore(0);
    A.setInfo('TREASURE 0/3 · TIME 60');
  }

  function dig(wx, wy) {
    if (P.phase !== 'play') return;
    var gx = Math.floor(wx / CELL);
    var gy = Math.floor(wy / CELL);
    var cleared = 0;
    for (var y = gy - 3; y <= gy + 3; y++) {
      for (var x = gx - 3; x <= gx + 3; x++) {
        if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue;
        if ((x - gx) * (x - gx) + (y - gy) * (y - gy) > 9) continue;
        var i = idx(x, y);
        if (P.grid[i]) {
          P.grid[i] = 0;
          cleared++;
          if (cleared % 6 === 0) {
            A.burst(x * CELL + 5, y * CELL + 5, 1, '230,190,110', { speed: 1.6, life: 0.45, size: 2 });
          }
        }
      }
    }
    for (var t = 0; t < P.treasures.length; t++) {
      var tr = P.treasures[t];
      if (!tr.found && Math.abs(tr.x - gx) + Math.abs(tr.y - gy) < 4) {
        tr.found = true;
        P.found++;
        A.sfx('coin');
        A.buzz(14);
        A.burst(tr.x * CELL + 5, tr.y * CELL + 5, 20, '255,230,150', { speed: 4, life: 0.8 });
        if (P.found >= 3) {
          P.phase = 'done';
          A.win({ score: P.elapsed, message: '三件宝物都重见天日。' });
          return;
        }
      }
    }
    if (P.found < 3) {
      A.setInfo('TREASURE ' + P.found + '/3 · TIME ' + Math.max(0, 60 - P.elapsed).toFixed(1));
    }
  }

  function stepSand() {
    for (var y = ROWS - 2; y >= 0; y--) {
      var dir = Math.random() < 0.5 ? 1 : -1;
      for (var n = 0; n < COLS; n++) {
        var x = dir > 0 ? n : COLS - 1 - n;
        var i = idx(x, y);
        if (!P.grid[i]) continue;
        var below = idx(x, y + 1);
        if (!P.grid[below]) {
          P.grid[below] = 1;
          P.grid[i] = 0;
          continue;
        }
        if (Math.random() < 0.22) {
          var sx = x + (Math.random() < 0.5 ? -1 : 1);
          if (sx >= 0 && sx < COLS && !P.grid[idx(sx, y + 1)] && !P.grid[idx(sx, y)]) {
            P.grid[idx(sx, y + 1)] = 1;
            P.grid[i] = 0;
          }
        }
      }
    }
  }

  A.create({
    scoreLabel: 'TIME',
    scoreMode: 'low',
    init: function () {
      P.phase = 'play';
      initSand();
    },
    update: function (dt) {
      if (P.phase !== 'play') return;
      P.elapsed += dt;
      P.tick -= dt;
      if (P.tick <= 0) {
        P.tick = 0.07;
        stepSand();
      }
      if (P.digging) dig(P.hx, P.hy);
      if (P.elapsed >= 60) {
        P.phase = 'done';
        A.over({ score: P.elapsed, message: '沙子落定，宝物还埋在下面。' });
      }
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var bg = ctx.createLinearGradient(0, 0, 0, 600);
      bg.addColorStop(0, '#120d07');
      bg.addColorStop(0.6, '#0a0806');
      bg.addColorStop(1, '#04060a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 960, 600);

      // sand, batched by colour band
      var bands = ['rgba(226,184,106,0.82)', 'rgba(210,166,90,0.82)', 'rgba(190,148,78,0.82)', 'rgba(245,208,138,0.82)'];
      for (var b = 0; b < 4; b++) {
        ctx.fillStyle = bands[b];
        for (var y = 0; y < ROWS; y++) {
          for (var x = 0; x < COLS; x++) {
            if (!P.grid[idx(x, y)]) continue;
            if ((x * 7 + y * 13) % 4 !== b) continue;
            ctx.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
          }
        }
      }

      // treasures (faint through the sand)
      for (var t = 0; t < P.treasures.length; t++) {
        var tr = P.treasures[t];
        if (tr.found) continue;
        var tx = tr.x * CELL + CELL / 2;
        var ty = tr.y * CELL + CELL / 2;
        ctx.save();
        ctx.shadowColor = '#ffe08a';
        ctx.shadowBlur = 18;
        ctx.fillStyle = 'rgba(255, 230, 150, ' + (0.28 + Math.sin(clock * 3 + tr.phase) * 0.08) + ')';
        ctx.beginPath();
        ctx.moveTo(tx, ty - 7);
        ctx.lineTo(tx + 6, ty);
        ctx.lineTo(tx, ty + 7);
        ctx.lineTo(tx - 6, ty);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // cursor / dig ring
      ctx.strokeStyle = P.digging ? 'rgba(255, 230, 160, 0.9)' : 'rgba(255, 220, 150, 0.35)';
      ctx.lineWidth = P.digging ? 2 : 1;
      ctx.beginPath();
      ctx.arc(P.hx, P.hy, P.digging ? 30 : 18, 0, A.TAU);
      ctx.stroke();
      if (P.digging) {
        ctx.fillStyle = 'rgba(255, 230, 160, 0.08)';
        ctx.beginPath();
        ctx.arc(P.hx, P.hy, 30, 0, A.TAU);
        ctx.fill();
      }

      // frame
      ctx.strokeStyle = 'rgba(255, 196, 106, 0.18)';
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 0.5, 959, 599);

      // header
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 240, 210, 0.9)';
      ctx.font = '600 22px "Cascadia Code", Consolas, monospace';
      ctx.fillText('SAND FALL', 480, 34);
      ctx.fillStyle = 'rgba(255, 200, 140, 0.45)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('按住拖动挖开沙层 · 找齐 3 件宝物', 480, 58);

      // top mask so the title stays readable
      var mask = ctx.createLinearGradient(0, 0, 0, 78);
      mask.addColorStop(0, 'rgba(8, 6, 4, 0.92)');
      mask.addColorStop(1, 'rgba(8, 6, 4, 0)');
      ctx.fillStyle = mask;
      ctx.fillRect(0, 0, 960, 78);

      // HUD
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255, 230, 190, 0.7)';
      ctx.font = '10px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TREASURE ' + P.found + ' / 3', 20, 580);
      ctx.textAlign = 'right';
      ctx.fillText('TIME ' + Math.max(0, 60 - P.elapsed).toFixed(1) + 's', 940, 580);

      if (P.phase === 'done') {
        ctx.fillStyle = 'rgba(255, 230, 160, ' + (0.05 + Math.sin(clock * 2) * 0.02) + ')';
        ctx.fillRect(0, 0, 960, 600);
      }
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.phase !== 'play') return;
      P.hx = x;
      P.hy = y;
      P.digging = true;
      A.sfx('step');
      dig(x, y);
    },
    onPointerMove: function (x, y) {
      P.hx = x;
      P.hy = y;
      if (P.digging) dig(x, y);
    },
    onPointerUp: function () { P.digging = false; }
  });
})();
