/* 076 · ANT COLONY / 蚁群 — paint a pheromone road so ants can haul food home. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var MONO = '"Cascadia Code", Consolas, monospace';
  var CELL = 20, GW = 48, GH = 30;
  var NEST = { x: 72, y: 300 }, FOOD = { x: 886, y: 300 };
  var SPEED = 88, NEED = 12;

  function adiff(a, b) {
    var d = (a - b) % A.TAU;
    if (d > Math.PI) d -= A.TAU;
    if (d < -Math.PI) d += A.TAU;
    return d;
  }

  function field(x, y) {
    var gx = A.clamp((x / CELL) | 0, 0, GW - 1);
    var gy = A.clamp((y / CELL) | 0, 0, GH - 1);
    return P.grid[gy * GW + gx];
  }

  function deposit(x, y, amt) {
    var gx = A.clamp((x / CELL) | 0, 0, GW - 1);
    var gy = A.clamp((y / CELL) | 0, 0, GH - 1);
    var i = gy * GW + gx;
    P.grid[i] = Math.min(2.5, P.grid[i] + amt);
  }

  function paint(x, y) {
    var gx = (x / CELL) | 0, gy = (y / CELL) | 0;
    for (var dy = -2; dy <= 2; dy++) {
      for (var dx = -2; dx <= 2; dx++) {
        if (dx * dx + dy * dy > 6) continue;
        var cx = gx + dx, cy = gy + dy;
        if (cx < 0 || cy < 0 || cx >= GW || cy >= GH) continue;
        var i = cy * GW + cx;
        P.grid[i] = Math.min(2.5, P.grid[i] + 0.65);
      }
    }
  }

  function sync() {
    var s = 'FOOD ' + P.delivered + '/' + NEED + ' · ' + Math.ceil(P.time) + 's';
    if (s !== P.info) { P.info = s; A.setInfo(s); }
  }

  function spawn() {
    P.ants.push({
      x: NEST.x + A.rand(-8, 8), y: NEST.y + A.rand(-22, 22),
      a: A.rand(0, A.TAU), back: false, carry: false
    });
  }

  function finish(win) {
    if (P.done) return;
    P.done = true;
    if (win) A.win({ score: P.delivered, message: '十二份食物全部入库，蚁群饱餐一顿。' });
    else A.over({ score: P.delivered, message: '时间到，只运回 ' + P.delivered + ' 份食物。' });
  }

  A.create({
    scoreLabel: 'FOOD',
    init: function () {
      P.grid = new Float32Array(GW * GH);
      P.ants = [];
      P.spawnT = 0.8;
      P.time = 60;
      P.delivered = 0;
      P.foodLeft = 18;
      P.done = false;
      P.info = '';
      P.paintT = 0;
      A.setScore(0);
      for (var i = 0; i < 4; i++) {
        P.ants.push({ x: 150 + i * 170, y: 300 + A.rand(-14, 14), a: 0, back: false, carry: false });
      }
      sync();
    },
    update: function (dt) {
      if (P.done) return;
      P.time -= dt;
      var decay = Math.pow(0.84, dt);
      for (var g = 0; g < P.grid.length; g++) P.grid[g] *= decay;

      P.spawnT -= dt;
      if (P.spawnT <= 0 && P.ants.length < 18) { spawn(); P.spawnT = 0.95; }

      for (var i = 0; i < P.ants.length; i++) {
        var a = P.ants[i];
        var desired;
        if (a.back) {
          desired = Math.atan2(NEST.y - a.y, NEST.x - a.x);
          a.a += adiff(desired, a.a) * Math.min(1, dt * 8);
        } else {
          var best = 0.05, bestA = a.a;
          for (var k = -1; k <= 1; k++) {
            var ang = a.a + k * 0.65;
            var v = field(a.x + Math.cos(ang) * 30, a.y + Math.sin(ang) * 30);
            if (v > best) { best = v; bestA = ang; }
          }
          if (best > 0.05) {
            a.a += adiff(bestA, a.a) * Math.min(1, dt * 8);
            deposit(a.x, a.y, 0.85 * dt);
          } else {
            a.a += A.rand(-1, 1) * dt * 2.6;
          }
        }

        a.x += Math.cos(a.a) * SPEED * dt;
        a.y += Math.sin(a.a) * SPEED * dt;
        if (a.x < 12) { a.x = 12; a.a = Math.PI - a.a; }
        if (a.x > 948) { a.x = 948; a.a = Math.PI - a.a; }
        if (a.y < 12) { a.y = 12; a.a = -a.a; }
        if (a.y > 588) { a.y = 588; a.a = -a.a; }

        if (!a.back && P.foodLeft > 0 && A.dist(a.x, a.y, FOOD.x, FOOD.y) < 42) {
          a.back = true;
          a.carry = true;
          P.foodLeft--;
          A.sfx('tick');
          A.burst(FOOD.x, FOOD.y, 6, '255, 196, 106', { speed: 2, life: 0.4 });
          a.a = Math.atan2(NEST.y - a.y, NEST.x - a.x);
        }
        if (a.back && A.dist(a.x, a.y, NEST.x, NEST.y) < 32) {
          P.delivered++;
          A.setScore(P.delivered);
          A.sfx('coin');
          A.buzz(6);
          A.burst(NEST.x, NEST.y, 10, '255, 196, 106', { speed: 2.4, life: 0.45 });
          a.back = false;
          a.carry = false;
          a.a = Math.atan2(FOOD.y - a.y, FOOD.x - a.x) + A.rand(-0.5, 0.5);
          if (P.delivered >= NEED) { finish(true); return; }
        }
      }

      if (P.time <= 0) { P.time = 0; finish(false); return; }
      sync();
    },
    draw: function (ctx, clock) {
      var bg = ctx.createRadialGradient(480, 300, 60, 480, 300, 620);
      bg.addColorStop(0, 'rgba(42, 26, 8, 0.94)');
      bg.addColorStop(0.7, '#0c0804');
      bg.addColorStop(1, '#050302');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, 960, 600);

      if (A.state === 'menu') {
        ctx.strokeStyle = 'rgba(255, 196, 106, 0.12)';
        ctx.lineWidth = 22;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(105, 300); ctx.lineTo(845, 300); ctx.stroke();
      }

      // pheromone field
      for (var gy = 0; gy < GH; gy++) {
        for (var gx = 0; gx < GW; gx++) {
          var v = P.grid[gy * GW + gx];
          if (v < 0.03) continue;
          ctx.fillStyle = 'rgba(255, 196, 106, ' + Math.min(0.3, v * 0.16) + ')';
          ctx.fillRect(gx * CELL + 1, gy * CELL + 1, CELL - 2, CELL - 2);
        }
      }

      // nest
      ctx.save();
      ctx.shadowColor = '#ffc46a'; ctx.shadowBlur = 24;
      ctx.fillStyle = 'rgba(60, 36, 10, 0.95)';
      ctx.strokeStyle = 'rgba(255, 196, 106, 0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(NEST.x, NEST.y, 48, 38, 0, 0, A.TAU); ctx.fill(); ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = 'rgba(255, 196, 106, 0.22)';
      for (var r = 1; r < 4; r++) {
        ctx.beginPath(); ctx.ellipse(NEST.x, NEST.y, 12 * r + 4, 9 * r + 3, 0, 0, A.TAU); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255, 220, 160, 0.55)';
      ctx.font = '600 9px ' + MONO;
      ctx.textAlign = 'center';
      ctx.fillText('NEST', NEST.x, NEST.y + 58);

      // food pile
      ctx.save();
      ctx.shadowColor = '#ffc46a'; ctx.shadowBlur = 18;
      for (var f = 0; f < 12; f++) {
        var fx = FOOD.x + Math.cos(f * 2.4) * (8 + (f % 4) * 7);
        var fy = FOOD.y + Math.sin(f * 2.4) * (6 + (f % 3) * 8);
        ctx.fillStyle = f < Math.min(12, P.foodLeft) ? 'rgba(170, 235, 110, 0.95)' : 'rgba(120, 170, 90, 0.22)';
        ctx.beginPath(); ctx.arc(fx, fy, 5, 0, A.TAU); ctx.fill();
      }
      ctx.restore();
      ctx.fillStyle = 'rgba(255, 220, 160, 0.55)';
      ctx.fillText('FOOD', FOOD.x, FOOD.y + 66);

      // ants
      for (var i = 0; i < P.ants.length; i++) {
        var a = P.ants[i];
        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.rotate(a.a);
        ctx.fillStyle = a.carry ? 'rgba(190, 255, 130, 0.95)' : 'rgba(255, 210, 140, 0.9)';
        ctx.beginPath(); ctx.ellipse(0, 0, 5, 2.4, 0, 0, A.TAU); ctx.fill();
        ctx.beginPath(); ctx.arc(5, 0, 2.4, 0, A.TAU); ctx.fill();
        if (a.carry) {
          ctx.fillStyle = 'rgba(180, 245, 110, 0.95)';
          ctx.beginPath(); ctx.arc(9, 0, 2.6, 0, A.TAU); ctx.fill();
        }
        ctx.restore();
      }

      // header
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 242, 222, 0.92)';
      ctx.font = '600 22px ' + MONO;
      ctx.fillText('ANT COLONY', 480, 34);
      ctx.fillStyle = 'rgba(255, 196, 106, 0.45)';
      ctx.font = '9px ' + MONO;
      ctx.fillText('按住拖动 · 画出通往食物的信息素路', 480, 58);

      // progress / time
      var bw = 300, bx = 480 - bw / 2;
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.beginPath(); ctx.roundRect(bx, 74, bw, 5, 3); ctx.fill();
      ctx.fillStyle = P.time < 12 ? 'rgba(255, 110, 110, 0.9)' : 'rgba(255, 196, 106, 0.75)';
      ctx.beginPath(); ctx.roundRect(bx, 74, bw * Math.max(0, P.time / 60), 5, 3); ctx.fill();
      ctx.fillStyle = 'rgba(255, 225, 180, 0.7)';
      ctx.font = '600 12px ' + MONO;
      ctx.fillText('DELIVERED ' + P.delivered + ' / ' + NEED, 480, 100);

      if (P.done) {
        ctx.fillStyle = 'rgba(5, 3, 2, 0.5)';
        ctx.fillRect(0, 0, 960, 600);
      }
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (!P.done) paint(x, y);
    },
    onPointerMove: function (x, y) {
      if (!P.done && A.pointer.down) paint(x, y);
    }
  });
})();
