/* 096 · BATTLESHIP / 海战棋 — sink three hidden ships in 20 shots or fewer. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var N = 6, CELL = 82, X0 = 134, Y0 = 150;
  var LENGTHS = [3, 2, 2];

  function key(x, y) { return x + ',' + y; }

  function tryPlace() {
    var taken = {};
    var ships = [];
    for (var s = 0; s < LENGTHS.length; s++) {
      var len = LENGTHS[s], placed = false;
      for (var tries = 0; tries < 300 && !placed; tries++) {
        var horiz = A.chance(0.5);
        var x = A.randInt(0, N - (horiz ? len : 1));
        var y = A.randInt(0, N - (horiz ? 1 : len));
        var cells = [];
        var ok = true;
        for (var i = 0; i < len; i++) {
          var cx = x + (horiz ? i : 0), cy = y + (horiz ? 0 : i);
          cells.push([cx, cy]);
          for (var dx = -1; dx <= 1 && ok; dx++) {
            for (var dy = -1; dy <= 1; dy++) {
              if (taken[key(cx + dx, cy + dy)]) { ok = false; break; }
            }
          }
        }
        if (!ok) continue;
        for (var j = 0; j < cells.length; j++) taken[key(cells[j][0], cells[j][1])] = 1;
        ships.push({ cells: cells, hit: 0, sunk: false });
        placed = true;
      }
      if (!placed) return null;
    }
    return ships;
  }

  function fallback() {
    var layouts = [
      [[[0, 0], [1, 0], [2, 0]], [[0, 2], [1, 2]], [[3, 4], [4, 4]]],
      [[[0, 0], [0, 1], [0, 2]], [[2, 0], [2, 1]], [[4, 3], [4, 4]]]
    ];
    var lay = layouts[A.randInt(0, layouts.length - 1)];
    return lay.map(function (cells) {
      return { cells: cells, hit: 0, sunk: false };
    });
  }

  function makeBoard() {
    P.ships = tryPlace() || fallback();
    P.fired = {};
    P.hits = 0;
    P.shots = 0;
    P.splash = [];
    P.flash = 0;
    P.winT = 0;
    A.setScore(0);
    A.setInfo('SHOTS 0/20 · HITS 0');
  }

  function refresh() {
    A.setScore(P.shots);
    A.setInfo('SHOTS ' + P.shots + '/20 · HITS ' + P.hits + ' · SUNK ' + P.sunkCount + '/3');
  }

  function fire(cx, cy) {
    if (P.phase !== 'play') return;
    var k = key(cx, cy);
    if (P.fired[k]) { A.sfx('tick'); return; }
    P.fired[k] = true;
    P.shots++;
    var ship = null;
    for (var i = 0; i < P.ships.length; i++) {
      for (var j = 0; j < P.ships[i].cells.length; j++) {
        if (P.ships[i].cells[j][0] === cx && P.ships[i].cells[j][1] === cy) ship = P.ships[i];
      }
    }
    var px = X0 + cx * CELL + CELL / 2;
    var py = Y0 + cy * CELL + CELL / 2;
    if (ship) {
      ship.hit++;
      P.hits++;
      P.splash.push({ x: px, y: py, t: 1, hit: true });
      A.sfx('hit');
      A.buzz(18);
      A.shake(5);
      A.burst(px, py, 10, '77,214,255', { speed: 3, life: 0.5, size: 2 });
      if (ship.hit >= ship.cells.length && !ship.sunk) {
        ship.sunk = true;
        P.sunkCount++;
        A.sfx('power');
        A.buzz(35);
        A.shake(9);
        var first = ship.cells[0], last = ship.cells[ship.cells.length - 1];
        A.burst(X0 + ((first[0] + last[0]) / 2) * CELL + CELL / 2,
          Y0 + ((first[1] + last[1]) / 2) * CELL + CELL / 2, 26, '255,220,140',
          { speed: 4.5, life: 0.8, size: 3 });
      }
    } else {
      P.splash.push({ x: px, y: py, t: 1, hit: false });
      A.sfx('thud');
      A.buzz(6);
    }
    refresh();

    if (P.sunkCount >= 3) {
      P.phase = 'won';
      P.winT = 0.8;
      A.setInfo('ALL SHIPS SUNK · ' + P.shots + ' SHOTS');
      A.win({ score: P.shots, message: '三艘船全部命中，只用了 ' + P.shots + ' 发炮弹。' });
      return;
    }
    if (P.shots >= 20) {
      P.phase = 'lost';
      A.over({ score: 20, title: 'OUT OF SHELLS', message: '20 发打完，还有 ' + (3 - P.sunkCount) + ' 艘船没沉。' });
    }
  }

  A.create({
    scoreLabel: 'SHOTS',
    scoreMode: 'low',
    init: function () {
      P.sunkCount = 0;
      P.phase = 'play';
      P.flash = 0;
      P.winT = 0;
      makeBoard();
    },
    update: function (dt) {
      P.flash = Math.max(0, P.flash - dt * 2.5);
      for (var i = P.splash.length - 1; i >= 0; i--) {
        P.splash[i].t -= dt * 1.8;
        if (P.splash[i].t <= 0) P.splash.splice(i, 1);
      }
      if (P.phase === 'won') {
        P.winT -= dt;
        if (P.winT <= 0) P.phase = 'over';
      }
    },
    draw: function (ctx, clock) {
      ctx.clearRect(0, 0, 760, 760);
      var bg = ctx.createRadialGradient(380, 400, 50, 380, 400, 580);
      bg.addColorStop(0, 'rgba(6, 30, 48, 0.96)');
      bg.addColorStop(0.65, '#050b12');
      bg.addColorStop(1, '#03060a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 760, 760);

      var accent = A.meta.accent;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(226, 248, 255, 0.95)';
      ctx.font = '600 24px "Cascadia Code", Consolas, monospace';
      ctx.fillText('BATTLESHIP', 380, 48);
      ctx.fillStyle = 'rgba(77, 214, 255, 0.55)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('SINK 3 SHIPS · 20 SHOTS · 6×6 GRID', 380, 76);

      // board
      ctx.fillStyle = 'rgba(6, 22, 36, 0.92)';
      ctx.strokeStyle = 'rgba(77, 214, 255, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(X0 - 8, Y0 - 8, N * CELL + 16, N * CELL + 16, 10);
      ctx.fill();
      ctx.stroke();

      for (var y = 0; y < N; y++) {
        for (var x = 0; x < N; x++) {
          var px = X0 + x * CELL, py = Y0 + y * CELL;
          var isFired = P.fired[key(x, y)];
          var shipCell = false, sunkShip = null;
          for (var s = 0; s < P.ships.length; s++) {
            for (var c = 0; c < P.ships[s].cells.length; c++) {
              if (P.ships[s].cells[c][0] === x && P.ships[s].cells[c][1] === y) {
                shipCell = true;
                if (P.ships[s].sunk) sunkShip = P.ships[s];
              }
            }
          }
          if (sunkShip) {
            ctx.fillStyle = 'rgba(255, 210, 120, 0.16)';
            ctx.fillRect(px + 2, py + 2, CELL - 4, CELL - 4);
            ctx.strokeStyle = 'rgba(255, 210, 120, 0.55)';
            ctx.lineWidth = 2;
            ctx.strokeRect(px + 7, py + 7, CELL - 14, CELL - 14);
          }
          // grid line
          ctx.strokeStyle = 'rgba(77, 214, 255, 0.12)';
          ctx.lineWidth = 1;
          ctx.strokeRect(px, py, CELL, CELL);
          if (isFired) {
            if (shipCell) {
              ctx.strokeStyle = accent;
              ctx.lineWidth = 4;
              ctx.beginPath();
              ctx.moveTo(px + 28, py + 28);
              ctx.lineTo(px + CELL - 28, py + CELL - 28);
              ctx.moveTo(px + CELL - 28, py + 28);
              ctx.lineTo(px + 28, py + CELL - 28);
              ctx.stroke();
            } else {
              ctx.fillStyle = 'rgba(77, 214, 255, 0.3)';
              ctx.beginPath();
              ctx.arc(px + CELL / 2, py + CELL / 2, 7, 0, A.TAU);
              ctx.fill();
              ctx.strokeStyle = 'rgba(77, 214, 255, 0.16)';
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.arc(px + CELL / 2, py + CELL / 2, 16, 0, A.TAU);
              ctx.stroke();
            }
          }
        }
      }

      // shot splashes
      for (var p = 0; p < P.splash.length; p++) {
        var sp = P.splash[p];
        var rr = 8 + (1 - sp.t) * 36;
        ctx.strokeStyle = sp.hit ? 'rgba(120, 240, 255, ' + (sp.t * 0.7) + ')' : 'rgba(180, 225, 240, ' + (sp.t * 0.4) + ')';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, rr, 0, A.TAU);
        ctx.stroke();
      }

      // legend / fleet status
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(200, 235, 250, 0.45)';
      ctx.fillText('FLEET', X0, 676);
      for (var f = 0; f < P.ships.length; f++) {
        var lit = P.ships[f].sunk;
        var lx = X0 + 58 + f * 108;
        ctx.fillStyle = lit ? 'rgba(255, 210, 120, 0.85)' : 'rgba(77, 214, 255, 0.18)';
        for (var q = 0; q < P.ships[f].cells.length; q++) {
          ctx.fillRect(lx + q * 13, 671, 10, 10);
        }
        ctx.fillStyle = lit ? 'rgba(255, 210, 120, 0.7)' : 'rgba(200, 235, 250, 0.25)';
        ctx.fillText(lit ? 'SUNK' : P.ships[f].cells.length + ' CELL', lx, 696);
      }

      // shot pips
      var pips = 20, pw = 15, gap = 4;
      var startX = 760 - X0 - pips * (pw + gap) + gap;
      for (var k = 0; k < pips; k++) {
        ctx.fillStyle = k < P.shots ? 'rgba(255, 120, 120, 0.75)' : 'rgba(77, 214, 255, 0.13)';
        ctx.fillRect(startX + k * (pw + gap), 724, pw, 10);
      }
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(255, 210, 210, 0.55)';
      ctx.fillText(P.shots + ' / 20 SHOTS', 760 - X0, 748);
      ctx.textAlign = 'center';

      if (P.phase === 'lost' || P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 60, 70, ' + (0.06 + P.flash * 0.1) + ')';
        ctx.fillRect(0, 0, 760, 760);
      }
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.phase !== 'play') return;
      if (x < X0 || y < Y0 || x >= X0 + N * CELL || y >= Y0 + N * CELL) return;
      fire(Math.floor((x - X0) / CELL), Math.floor((y - Y0) / CELL));
    }
  });
})();
