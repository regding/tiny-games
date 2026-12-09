/* 023 · CHAIN POP / 连锁消消 — tap 3+ same-colour orbs to pop. 60 second run. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var COLS = 8, ROWS = 8, CELL = 52;
  var BW = COLS * CELL, BH = ROWS * CELL;
  var BX = (A.W - BW) / 2, BY = (A.H - BH) / 2;
  var RGB = ['255,209,102', '255,107,107', '94,242,192', '100,210,255', '178,141,255'];
  var COL = ['#ffd166', '#ff6b6b', '#5ef2c0', '#64d2ff', '#b28dff'];
  var RUN = 60;
  function orb(col) { return { c: col, oy: 0, vy: 0 }; }
  function fresh() {
    var g = [];
    for (var r = 0; r < ROWS; r++) {
      var row = [];
      for (var c = 0; c < COLS; c++) row.push(orb(A.randInt(4)));
      g.push(row);
    }
    return g;
  }
  function groupAt(c0, r0) {
    var color = P.grid[r0][c0].c;
    var seen = [], out = [];
    var stack = [[c0, r0]];
    while (stack.length) {
      var p = stack.pop(), c = p[0], r = p[1];
      if (c < 0 || c >= COLS || r < 0 || r >= ROWS) continue;
      if (seen[r * COLS + c]) continue;
      var o = P.grid[r][c];
      if (!o || o.c !== color) continue;
      seen[r * COLS + c] = 1;
      out.push([c, r]);
      stack.push([c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]);
    }
    return out;
  }
  function hasGroup() {
    var seen = [];
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        if (seen[r * COLS + c] || !P.grid[r][c]) continue;
        var g = groupAt(c, r);
        for (var i = 0; i < g.length; i++) seen[g[i][1] * COLS + g[i][0]] = 1;
        if (g.length >= 3) return true;
      }
    }
    return false;
  }
  function reshuffle() {
    do {
      for (var r = 0; r < ROWS; r++)
        for (var c = 0; c < COLS; c++)
          if (P.grid[r][c]) { P.grid[r][c].c = A.randInt(4); P.grid[r][c].oy = 0; P.grid[r][c].vy = 0; }
    } while (!hasGroup());
  }
  function collapse() {
    for (var c = 0; c < COLS; c++) {
      var stack = [];
      for (var r = ROWS - 1; r >= 0; r--) {
        var o = P.grid[r][c];
        if (o) stack.push({ o: o, absY: BY + r * CELL + o.oy });
      }
      var target = ROWS - 1;
      for (var i = 0; i < stack.length; i++) {
        var item = stack[i];
        P.grid[target][c] = item.o;
        item.o.oy = item.absY - (BY + target * CELL);
        item.o.vy = 0;
        target--;
      }
      for (; target >= 0; target--) {
        var n = orb(A.randInt(4));
        n.oy = -(CELL * (target + 1) + A.rand(0, 24));
        P.grid[target][c] = n;
      }
    }
    if (!hasGroup()) reshuffle();
  }
  function popGroup(cells) {
    var n = cells.length;
    var pts = n * n;
    P.score += pts;
    A.setScore(P.score);
    A.sfx(n >= 6 ? 'coin' : 'pop');
    A.buzz(n >= 6 ? 18 : 8);
    for (var i = 0; i < n; i++) {
      var r = cells[i][1], c = cells[i][0];
      var x = BX + c * CELL + CELL / 2, y = BY + r * CELL + CELL / 2;
      var col = P.grid[r][c].c;
      A.burst(x, y, 7, RGB[col], { speed: 3.2, life: 0.55, size: 3 });
      P.pops.push({ x: x, y: y, col: col, life: 0.5 });
      P.grid[r][c] = null;
    }
    P.texts.push({ x: BX + cells[0][0] * CELL + CELL / 2, y: BY + cells[0][1] * CELL, txt: '+' + pts, life: 1.1 });
    P.flash = 0.55;
    collapse();
  }
  function tap(x, y) {
    var c = Math.floor((x - BX) / CELL), r = Math.floor((y - BY) / CELL);
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return;
    if (!P.grid[r][c]) return;
    var g = groupAt(c, r);
    if (g.length >= 3) popGroup(g);
    else { A.sfx('click'); P.bad = 0.25; }
  }
  function drawOrb(ctx, x, y, col, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.shadowColor = COL[col];
    ctx.shadowBlur = 12;
    var g = ctx.createRadialGradient(x - 7, y - 8, 2, x, y, 21);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.25, COL[col]);
    g.addColorStop(1, 'rgba(10,8,18,0.9)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 20, 0, A.TAU);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.arc(x - 6, y - 7, 3.2, 0, A.TAU);
    ctx.fill();
  }
  A.create({
    scoreLabel: 'PTS',
    init: function () {
      P.grid = fresh();
      if (!hasGroup()) reshuffle();
      P.pops = []; P.texts = [];
      P.score = 0; P.flash = 0; P.bad = 0;
      P.dust = [];
      for (var i = 0; i < 34; i++) P.dust.push({ x: A.rand(A.W), y: A.rand(A.H), a: A.rand(0.03, 0.12) });
      A.setScore(0);
      A.setInfo(RUN + 's');
    },
    update: function (dt) {
      var left = Math.max(0, RUN - A.time);
      A.setInfo(Math.ceil(left) + 's');
      if (left <= 0) {
        A.over({ score: P.score, message: '时间到。你炸掉了 ' + P.score + ' 分。' });
        return;
      }
      for (var r = 0; r < ROWS; r++) {
        for (var c = 0; c < COLS; c++) {
          var o = P.grid[r][c];
          if (!o || o.oy >= 0) continue;
          o.vy += 2400 * dt;
          o.oy += o.vy * dt;
          if (o.oy >= 0) { o.oy = 0; o.vy = 0; }
        }
      }
      for (var i = P.pops.length - 1; i >= 0; i--) {
        P.pops[i].life -= dt;
        if (P.pops[i].life <= 0) P.pops.splice(i, 1);
      }
      for (var j = P.texts.length - 1; j >= 0; j--) {
        P.texts[j].life -= dt;
        P.texts[j].y -= 40 * dt;
        if (P.texts[j].life <= 0) P.texts.splice(j, 1);
      }
      P.flash = Math.max(0, P.flash - dt * 3); P.bad = Math.max(0, P.bad - dt);    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var bg = ctx.createRadialGradient(480, 300, 60, 480, 300, 620);
      bg.addColorStop(0, '#1a1206');
      bg.addColorStop(0.6, '#080a10');
      bg.addColorStop(1, '#03050a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, A.W, A.H);
      for (var d = 0; d < P.dust.length; d++) {
        ctx.fillStyle = 'rgba(255,209,102,' + P.dust[d].a + ')';
        ctx.beginPath();
        ctx.arc(P.dust[d].x, P.dust[d].y, 1.2, 0, A.TAU);
        ctx.fill();
      }
      // board panel
      ctx.save();
      ctx.shadowColor = 'rgba(255,209,102,0.25)';
      ctx.shadowBlur = 28;
      ctx.fillStyle = 'rgba(12,12,20,0.72)';
      ctx.beginPath();
      ctx.roundRect(BX - 14, BY - 14, BW + 28, BH + 28, 18);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,209,102,' + (0.28 + (P.bad > 0 ? P.bad : 0)) + ')';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(BX - 14, BY - 14, BW + 28, BH + 28, 18);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.035)';
      ctx.lineWidth = 1;
      for (var gx = 1; gx < COLS; gx++) {
        ctx.beginPath();
        ctx.moveTo(BX + gx * CELL, BY);
        ctx.lineTo(BX + gx * CELL, BY + BH);
        ctx.stroke();
      }
      for (var gy = 1; gy < ROWS; gy++) {
        ctx.beginPath();
        ctx.moveTo(BX, BY + gy * CELL);
        ctx.lineTo(BX + BW, BY + gy * CELL);
        ctx.stroke();
      }
      // orbs
      for (var r = 0; r < ROWS; r++) {
        for (var c = 0; c < COLS; c++) {
          var o = P.grid[r][c];
          if (!o) continue;
          drawOrb(ctx, BX + c * CELL + CELL / 2, BY + r * CELL + CELL / 2 + o.oy, o.c, 1);
        }
      }
      // pops
      for (var p = 0; p < P.pops.length; p++) {
        var po = P.pops[p];
        var k = po.life / 0.5;
        ctx.strokeStyle = 'rgba(' + RGB[po.col] + ',' + (k * 0.9) + ')';
        ctx.lineWidth = 2 + k * 4;
        ctx.beginPath();
        ctx.arc(po.x, po.y, 20 + (1 - k) * 28, 0, A.TAU);
        ctx.stroke();
      }
      // floating score
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (var q = 0; q < P.texts.length; q++) {
        var tx = P.texts[q];
        ctx.fillStyle = 'rgba(255,235,180,' + Math.min(1, tx.life) + ')';
        ctx.font = '700 18px "Cascadia Code", Consolas, monospace';
        ctx.fillText(tx.txt, tx.x, tx.y);
      }
      // time bar
      var frac = Math.max(0, 1 - A.time / RUN);
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      ctx.beginPath();
      ctx.roundRect(BX, 546, BW, 8, 4);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(BX, 546, Math.max(4, BW * frac), 8, 4);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,225,170,' + (0.3 + Math.sin(clock * 3) * 0.08) + ')';
      ctx.font = '10px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TAP A CONNECTED GROUP OF 3 OR MORE', 480, 576);
      ctx.textBaseline = 'alphabetic';
      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255,220,140,' + (P.flash * 0.08) + ')';
        ctx.fillRect(0, 0, A.W, A.H);
      }
    },
    onPointerDown: function (x, y) { tap(x, y); }
  });
})();