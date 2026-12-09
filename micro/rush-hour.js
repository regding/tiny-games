/* 048 · RUSH HOUR / 华容道 — slide the neon cars until the red car escapes right. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var CELL = 72;
  var GX = (A.W - CELL * 6) / 2;
  var GY = 76;
  var RB = { x: 790, y: 534, w: 132, h: 46 };
  var COLORS = ['#5ee6b5', '#7ab8ff', '#ffd166', '#b58cff', '#ff9f43', '#64d2ff', '#f78fb3', '#9be15d', '#ff6b6b'];
  var LEVELS = [
    [[0, 2, 2, 1], [3, 1, 2, 1], [0, 0, 1, 2], [3, 0, 3, 1], [4, 4, 1, 2], [2, 1, 1, 2], [1, 4, 1, 2], [4, 2, 1, 2]],
    [[0, 2, 2, 1], [2, 2, 1, 3], [4, 5, 2, 1], [1, 3, 1, 3], [4, 1, 2, 1], [1, 0, 1, 2], [3, 1, 1, 3], [4, 2, 1, 2], [3, 0, 3, 1], [3, 4, 2, 1]],
    [[0, 2, 2, 1], [2, 4, 2, 1], [5, 1, 1, 2], [0, 4, 1, 2], [4, 4, 1, 2], [4, 2, 1, 2], [2, 3, 2, 1], [3, 0, 1, 2], [0, 0, 3, 1], [2, 1, 1, 2]]
  ];

  function loadLevel() {
    P.cars = LEVELS[P.level].map(function (d, i) {
      return { x: d[0], y: d[1], w: d[2], h: d[3], color: i === 0 ? '#ff6b6b' : COLORS[(i - 1) % (COLORS.length - 1)] };
    });
    P.moves = 0;
    P.drag = null;
    P.clearT = 0;
    A.setScore(P.total + P.moves);
    A.setInfo('LEVEL ' + (P.level + 1) + '/3 · MOVES ' + P.moves);
  }

  function cellAt(x, y) {
    var cx = Math.floor((x - GX) / CELL), cy = Math.floor((y - GY) / CELL);
    if (cx < 0 || cy < 0 || cx > 5 || cy > 5) return null;
    return { x: cx, y: cy };
  }

  function carAt(x, y) {
    var c = cellAt(x, y);
    if (!c) return null;
    for (var i = 0; i < P.cars.length; i++) {
      var d = P.cars[i];
      if (c.x >= d.x && c.x < d.x + d.w && c.y >= d.y && c.y < d.y + d.h) return d;
    }
    return null;
  }

  function canMove(car, dx, dy) {
    var nx = car.x + dx, ny = car.y + dy;
    if (nx < 0 || ny < 0 || nx + car.w > 6 || ny + car.h > 6) return false;
    for (var i = 0; i < P.cars.length; i++) {
      var o = P.cars[i];
      if (o === car) continue;
      if (nx < o.x + o.w && nx + car.w > o.x && ny < o.y + o.h && ny + car.h > o.y) return false;
    }
    return true;
  }

  function step(car, dir) {
    var horiz = car.w > car.h;
    if (canMove(car, horiz ? dir : 0, horiz ? 0 : dir)) {
      if (horiz) car.x += dir; else car.y += dir;
      P.moves++;
      A.setScore(P.total + P.moves);
      A.setInfo('LEVEL ' + (P.level + 1) + '/3 · MOVES ' + P.moves);
      A.sfx('tick');
      A.buzz(4);
      return true;
    }
    return false;
  }

  function checkExit() {
    var red = P.cars[0];
    if (red.x + red.w < 6 || P.clearT > 0) return;
    P.total += P.moves;
    P.clearT = 1.15;
    P.drag = null;
    A.setScore(P.total);
    A.sfx('coin');
    A.buzz(20);
    A.shake(5);
    A.burst(GX + 6 * CELL + 24, GY + 2.5 * CELL, 26, '255,107,107', { speed: 4, life: 0.8, size: 3 });
  }

  A.create({
    scoreLabel: 'MOVES',
    scoreMode: 'low',
    init: function () {
      P.level = 0;
      P.total = 0;
      loadLevel();
    },
    update: function (dt) {
      if (P.clearT > 0) {
        P.clearT -= dt;
        if (P.clearT <= 0) {
          P.level++;
          if (P.level >= 3) {
            A.win({ score: P.total, message: '三关全部疏通，共 ' + P.total + ' 步。' });
          } else {
            loadLevel();
            A.sfx('power');
          }
        }
      }
    },
    draw: function (ctx, clock) {
      var ac = A.meta.accent;
      var bg = ctx.createRadialGradient(A.W / 2, 300, 40, A.W / 2, 300, 560);
      bg.addColorStop(0, 'rgba(42, 10, 14, 0.9)');
      bg.addColorStop(0.65, '#08070c');
      bg.addColorStop(1, '#04050a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, A.W, A.H);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 225, 225, 0.92)';
      ctx.font = '600 20px "Cascadia Code", Consolas, monospace';
      ctx.fillText('RUSH HOUR', A.W / 2, 34);
      ctx.fillStyle = 'rgba(255, 140, 140, 0.42)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('DRAG OR TAP A CAR · REACH THE RIGHT EXIT', A.W / 2, 56);

      ctx.strokeStyle = 'rgba(255,107,107,0.22)';
      ctx.lineWidth = 2;
      ctx.strokeRect(GX - 10, GY - 10, CELL * 6 + 20, CELL * 6 + 20);
      ctx.strokeStyle = 'rgba(255,107,107,0.07)';
      ctx.lineWidth = 1;
      for (var g = 0; g <= 6; g++) {
        ctx.beginPath();
        ctx.moveTo(GX + g * CELL, GY);
        ctx.lineTo(GX + g * CELL, GY + 6 * CELL);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(GX, GY + g * CELL);
        ctx.lineTo(GX + 6 * CELL, GY + g * CELL);
        ctx.stroke();
      }

      var ey = GY + 2 * CELL;
      ctx.fillStyle = 'rgba(255,107,107,0.10)';
      ctx.fillRect(GX + 6 * CELL, ey, 34, CELL);
      ctx.strokeStyle = 'rgba(255,107,107,0.85)';
      ctx.lineWidth = 2;
      for (var k = 0; k < 3; k++) {
        var bx = GX + 6 * CELL + 20 + k * 11 + Math.sin(clock * 3 + k) * 3;
        ctx.beginPath();
        ctx.moveTo(bx - 7, ey + 28);
        ctx.lineTo(bx, ey + 36);
        ctx.lineTo(bx - 7, ey + 44);
        ctx.stroke();
      }

      for (var i = 0; i < P.cars.length; i++) {
        var d = P.cars[i];
        var x = GX + d.x * CELL + 4, y = GY + d.y * CELL + 4;
        var w = d.w * CELL - 8, h = d.h * CELL - 8;
        var red = i === 0;
        ctx.save();
        ctx.shadowColor = d.color;
        ctx.shadowBlur = red ? 20 + Math.sin(clock * 4) * 5 : 8;
        var gr = ctx.createLinearGradient(x, y, x, y + h);
        gr.addColorStop(0, red ? 'rgba(90, 24, 32, 0.98)' : 'rgba(20, 28, 38, 0.98)');
        gr.addColorStop(1, 'rgba(8, 10, 16, 0.98)');
        ctx.fillStyle = gr;
        ctx.strokeStyle = d.color;
        ctx.lineWidth = red ? 2.6 : 1.6;
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 9);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = 'rgba(255,255,255,' + (red ? 0.55 : 0.22) + ')';
        if (d.w > d.h) ctx.fillRect(x + 10, y + h * 0.34, w - 20, 3);
        else ctx.fillRect(x + w * 0.34, y + 10, 3, h - 20);
        if (red) {
          ctx.fillStyle = 'rgba(255, 225, 225, 0.9)';
          ctx.font = '9px "Cascadia Code", Consolas, monospace';
          ctx.fillText('EXIT →', x + w / 2, y + h / 2);
        }
      }

      ctx.fillStyle = 'rgba(255, 180, 180, 0.55)';
      ctx.font = '10px "Cascadia Code", Consolas, monospace';
      ctx.fillText('LEVEL ' + (Math.min(P.level, 2) + 1) + ' / 3', 200, 566);
      for (var l = 0; l < 3; l++) {
        ctx.fillStyle = l < P.level ? 'rgba(255,107,107,0.85)' : l === P.level ? 'rgba(255,200,200,0.9)' : 'rgba(255,255,255,0.12)';
        ctx.beginPath();
        ctx.arc(290 + l * 22, 562, 5, 0, A.TAU);
        ctx.fill();
      }

      ctx.strokeStyle = 'rgba(255,107,107,' + (P.drag ? 0.8 : 0.35) + ')';
      ctx.fillStyle = 'rgba(255,107,107,0.08)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(RB.x, RB.y, RB.w, RB.h, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 220, 220, 0.8)';
      ctx.font = '10px "Cascadia Code", Consolas, monospace';
      ctx.fillText('RESET', RB.x + RB.w / 2, RB.y + RB.h / 2);

      if (P.clearT > 0) {
        ctx.fillStyle = 'rgba(255,107,107,' + (P.clearT * 0.18) + ')';
        ctx.fillRect(0, 0, A.W, A.H);
        ctx.fillStyle = 'rgba(255, 240, 240, 0.95)';
        ctx.font = '600 28px "Cascadia Code", Consolas, monospace';
        ctx.fillText('LEVEL CLEAR', A.W / 2, 300);
      }
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.clearT > 0) return;
      if (x >= RB.x && x <= RB.x + RB.w && y >= RB.y && y <= RB.y + RB.h) {
        loadLevel();
        A.sfx('click');
        return;
      }
      var car = carAt(x, y);
      if (!car) return;
      P.drag = { car: car, px: x, py: y, sx: car.x, sy: car.y, moved: false };
    },
    onPointerMove: function (x, y) {
      if (!P.drag) return;
      var car = P.drag.car;
      var horiz = car.w > car.h;
      var d = horiz ? Math.round((x - P.drag.px) / CELL) : Math.round((y - P.drag.py) / CELL);
      var goal = (horiz ? P.drag.sx : P.drag.sy) + d;
      var guard = 0;
      while (guard++ < 8) {
        var cur = horiz ? car.x : car.y;
        if (cur === goal) break;
        var s = goal > cur ? 1 : -1;
        if (!step(car, s)) { P.drag.sx = car.x; P.drag.sy = car.y; P.drag.px = x; P.drag.py = y; break; }
        P.drag.moved = true;
        if (checkExit()) break;
      }
    },
    onPointerUp: function (x, y) {
      var d = P.drag;
      P.drag = null;
      if (!d || d.moved || P.clearT > 0) return;
      var car = d.car;
      var horiz = car.w > car.h;
      var neg = 0, pos = 0;
      while (canMove(car, horiz ? -(neg + 1) : 0, horiz ? 0 : -(neg + 1))) neg++;
      while (canMove(car, horiz ? pos + 1 : 0, horiz ? 0 : pos + 1)) pos++;
      var dir = 0;
      if (neg && !pos) dir = -1;
      else if (pos && !neg) dir = 1;
      else if (neg && pos) {
        var rel = horiz ? (x - (GX + (car.x + car.w / 2) * CELL)) : (y - (GY + (car.y + car.h / 2) * CELL));
        dir = rel < 0 ? -1 : 1;
      }
      if (!dir) return;
      step(car, dir);
      checkExit();
    }
  });
})();
