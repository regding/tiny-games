/* 042 · MINESWEEPER / 扫雷 — clear 54 safe cells without waking a mine. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var N = 8;
  var MINES = 10;
  var CELL = 66;
  var GAP = 4;
  var SIZE = N * CELL + (N - 1) * GAP;
  var X0 = (760 - SIZE) / 2;
  var Y0 = 126;
  var BTN = { x: 250, y: 694, w: 260, h: 48 };
  var NUMCOL = ['', '#64d2ff', '#5ef2c0', '#ffd166', '#ff9f6e', '#ff6b6b', '#ff6ec7', '#c7a6ff', '#ffffff'];

  function neighbors(i) {
    var out = [];
    var x = i % N;
    var y = (i / N) | 0;
    for (var dy = -1; dy <= 1; dy++) {
      for (var dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        var nx = x + dx;
        var ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < N && ny < N) out.push(ny * N + nx);
      }
    }
    return out;
  }

  function placeMines(safe) {
    P.mine = new Uint8Array(N * N);
    var banned = {};
    banned[safe] = true;
    var neigh = neighbors(safe);
    for (var b = 0; b < neigh.length; b++) banned[neigh[b]] = true;
    var placed = 0;
    while (placed < MINES) {
      var idx = A.randInt(N * N);
      if (P.mine[idx] || banned[idx]) continue;
      P.mine[idx] = 1;
      placed++;
    }
    P.opened = new Uint8Array(N * N);
    P.openCount = 0;
    P.first = false;
  }

  function adj(i) {
    var list = neighbors(i);
    var n = 0;
    for (var k = 0; k < list.length; k++) if (P.mine[list[k]]) n++;
    return n;
  }

  function reveal(start) {
    var stack = [start];
    while (stack.length) {
      var i = stack.pop();
      if (P.opened[i] || P.flag[i]) continue;
      P.opened[i] = 1;
      P.openCount++;
      if (adj(i) === 0) {
        var list = neighbors(i);
        for (var k = 0; k < list.length; k++) {
          if (!P.opened[list[k]] && !P.flag[list[k]] && !P.mine[list[k]]) stack.push(list[k]);
        }
      }
    }
  }

  function elapsed() { return Math.round(P.t * 10) / 10; }

  function lose(i) {
    P.dead = true;
    P.boom = i;
    A.shake(20);
    A.buzz(80);
    A.sfx('fail');
    A.burst(X0 + (i % N + 0.5) * (CELL + GAP), Y0 + (((i / N) | 0) + 0.5) * (CELL + GAP), 30, '255,110,110', { speed: 5, life: 0.9 });
    A.over({ score: elapsed(), message: '踩到地雷。你清了 ' + P.openCount + ' 格，用时 ' + P.t.toFixed(1) + ' 秒。' });
  }

  A.create({
    scoreLabel: 'TIME',
    scoreMode: 'low',
    init: function () {
      P.mine = new Uint8Array(N * N);
      P.opened = new Uint8Array(N * N);
      P.flag = new Uint8Array(N * N);
      P.openCount = 0;
      P.first = true;
      P.flagMode = false;
      P.t = 0;
      P.dead = false;
      P.boom = -1;
      A.setScore(0);
      A.setInfo('FLAG MODE OFF');
    },
    update: function (dt) {
      if (P.dead) return;
      P.t += dt;
      A.setScore(elapsed());
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var bg = ctx.createRadialGradient(380, 380, 40, 380, 380, 560);
      bg.addColorStop(0, 'rgba(10, 30, 44, 0.95)');
      bg.addColorStop(0.7, '#06080d');
      bg.addColorStop(1, '#03050a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 760, 760);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(230, 248, 255, 0.92)';
      ctx.font = '600 24px "Cascadia Code", Consolas, monospace';
      ctx.fillText('MINESWEEPER', 380, 58);
      ctx.fillStyle = 'rgba(100, 210, 255, 0.42)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('首格永远安全 · 掀开全部 54 个安全格', 380, 88);

      ctx.textAlign = 'right';
      ctx.fillStyle = accent;
      ctx.font = '13px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TIME ' + P.t.toFixed(1), 660, 110);
      ctx.textAlign = 'left';
      ctx.fillText('MINES ' + MINES, 100, 110);

      ctx.strokeStyle = 'rgba(100, 210, 255, 0.1)';
      ctx.lineWidth = 1;
      ctx.strokeRect(X0 - 10, Y0 - 10, SIZE + 20, SIZE + 20);

      for (var i = 0; i < N * N; i++) {
        var x = X0 + (i % N) * (CELL + GAP);
        var y = Y0 + ((i / N) | 0) * (CELL + GAP);
        var open = P.opened[i];
        if (open) {
          var n = adj(i);
          ctx.fillStyle = n === 0 ? 'rgba(100, 210, 255, 0.04)' : 'rgba(100, 210, 255, 0.09)';
          ctx.beginPath();
          ctx.roundRect(x + 1, y + 1, CELL - 2, CELL - 2, 5);
          ctx.fill();
          if (n > 0) {
            ctx.fillStyle = NUMCOL[n];
            ctx.font = '600 28px "Cascadia Code", Consolas, monospace';
            ctx.textAlign = 'center';
            ctx.fillText(String(n), x + CELL / 2, y + CELL / 2 + 2);
          }
        } else {
          var isBoom = P.dead && i === P.boom;
          var isMine = P.dead && P.mine[i];
          ctx.fillStyle = isBoom ? 'rgba(255, 90, 90, 0.4)' : 'rgba(255, 255, 255, 0.055)';
          ctx.strokeStyle = 'rgba(100, 210, 255, ' + (isBoom ? 0.8 : 0.16) + ')';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(x + 1, y + 1, CELL - 2, CELL - 2, 5);
          ctx.fill();
          ctx.stroke();
          if (isMine) {
            ctx.fillStyle = 'rgba(255, 120, 120, 0.9)';
            ctx.beginPath();
            ctx.arc(x + CELL / 2, y + CELL / 2, 9, 0, A.TAU);
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 120, 120, 0.7)';
            for (var a = 0; a < 4; a++) {
              var an = a * Math.PI / 4;
              ctx.beginPath();
              ctx.moveTo(x + CELL / 2 - Math.cos(an) * 16, y + CELL / 2 - Math.sin(an) * 16);
              ctx.lineTo(x + CELL / 2 + Math.cos(an) * 16, y + CELL / 2 + Math.sin(an) * 16);
              ctx.stroke();
            }
          } else if (P.flag[i]) {
            ctx.fillStyle = 'rgba(255, 209, 102, 0.95)';
            ctx.beginPath();
            ctx.moveTo(x + CELL / 2 - 8, y + CELL / 2 - 13);
            ctx.lineTo(x + CELL / 2 + 12, y + CELL / 2 - 5);
            ctx.lineTo(x + CELL / 2 - 8, y + CELL / 2 + 3);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 209, 102, 0.8)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x + CELL / 2 - 8, y + CELL / 2 - 15);
            ctx.lineTo(x + CELL / 2 - 8, y + CELL / 2 + 16);
            ctx.stroke();
          }
        }
      }

      var flagOn = P.flagMode;
      ctx.fillStyle = flagOn ? 'rgba(255, 209, 102, 0.17)' : 'rgba(100, 210, 255, 0.1)';
      ctx.strokeStyle = flagOn ? 'rgba(255, 209, 102, 0.8)' : 'rgba(100, 210, 255, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(BTN.x, BTN.y, BTN.w, BTN.h, 10);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = flagOn ? '#ffe6a8' : 'rgba(200, 240, 255, 0.85)';
      ctx.font = '600 13px "Cascadia Code", Consolas, monospace';
      ctx.fillText(flagOn ? 'MODE: FLAG' : 'MODE: REVEAL', 380, BTN.y + BTN.h / 2 + 1);
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.dead) return;
      if (x >= BTN.x && x <= BTN.x + BTN.w && y >= BTN.y && y <= BTN.y + BTN.h) {
        P.flagMode = !P.flagMode;
        A.sfx('click');
        A.buzz(6);
        A.setInfo('FLAG MODE ' + (P.flagMode ? 'ON' : 'OFF'));
        return;
      }
      var gx = Math.floor((x - X0) / (CELL + GAP));
      var gy = Math.floor((y - Y0) / (CELL + GAP));
      if (gx < 0 || gy < 0 || gx >= N || gy >= N) return;
      var lx = (x - X0) - gx * (CELL + GAP);
      var ly = (y - Y0) - gy * (CELL + GAP);
      if (lx > CELL || ly > CELL) return;
      var i = gy * N + gx;

      if (P.flagMode) {
        if (P.opened[i]) return;
        P.flag[i] = P.flag[i] ? 0 : 1;
        A.sfx('tick');
        A.buzz(5);
        return;
      }
      if (P.opened[i] || P.flag[i]) return;
      if (P.first) placeMines(i);
      if (P.mine[i]) { lose(i); return; }

      reveal(i);
      A.sfx('pop');
      A.buzz(4);
      A.burst(x, y, 6, '100,210,255', { speed: 2, life: 0.35, size: 1.8 });
      if (P.openCount >= N * N - MINES) {
        var sc = elapsed();
        A.setScore(sc);
        A.win({ score: sc, message: '全部安全格清空，用时 ' + sc.toFixed(1) + ' 秒。' });
      }
    }
  });
})();
