/* 038 · LASER PATH / 光路 — flip mirrors to steer one beam through every crystal. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var N = 6;
  var CELL = 82;
  var GAP = 5;
  var SIZE = N * CELL + (N - 1) * GAP;
  var X0 = (760 - SIZE) / 2;
  var Y0 = 156;
  var DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];

  // each mirror stores its solved orientation; the room starts fully scrambled
  var LEVELS = [
    {
      entry: 1,
      mirrors: [[2, 1, '\\'], [2, 3, '/']],
      targets: [[0, 3]]
    },
    {
      entry: 0,
      mirrors: [[1, 0, '\\'], [1, 2, '\\'], [4, 2, '/'], [4, 0, '\\']],
      targets: [[1, 1], [2, 0]]
    },
    {
      entry: 3,
      mirrors: [[1, 3, '/'], [1, 1, '/'], [4, 1, '\\'], [4, 4, '/'], [5, 5, '/']],
      targets: [[1, 2], [2, 4]]
    }
  ];

  function loadLevel(i) {
    var src = LEVELS[i];
    P.room = i;
    P.entry = src.entry;
    P.flips = 0;
    P.total = P.total || 0;
    P.phase = 'play';
    P.clearT = 0;
    P.mirrors = [];
    for (var k = 0; k < src.mirrors.length; k++) {
      var m = src.mirrors[k];
      // one wrong rotation at the start; decoy mirrors are wrong too
      P.mirrors.push({ x: m[0], y: m[1], o: m[2] === '/' ? '\\' : '/' });
    }
    P.targets = [];
    for (var j = 0; j < src.targets.length; j++) {
      P.targets.push({ x: src.targets[j][0], y: src.targets[j][1], lit: false });
    }
    trace();
    A.setScore(P.total);
    A.setInfo('ROOM ' + (i + 1) + '/3 · FLIPS ' + P.flips);
  }

  function mirrorAt(x, y) {
    for (var i = 0; i < P.mirrors.length; i++) {
      if (P.mirrors[i].x === x && P.mirrors[i].y === y) return P.mirrors[i];
    }
    return null;
  }

  function targetAt(x, y) {
    for (var i = 0; i < P.targets.length; i++) {
      if (P.targets[i].x === x && P.targets[i].y === y) return P.targets[i];
    }
    return null;
  }

  function trace() {
    var path = [[-0.25, P.entry + 0.5]];
    var x = 0;
    var y = P.entry;
    var d = 1; // heading right
    var guard = 0;
    for (var i = 0; i < P.targets.length; i++) P.targets[i].lit = false;
    while (guard++ < 80) {
      path.push([x + 0.5, y + 0.5]);
      var tg = targetAt(x, y);
      if (tg) tg.lit = true;
      var m = mirrorAt(x, y);
      if (m) {
        if (m.o === '/') d = [1, 0, 3, 2][d]; // right->up, up->right, left->down, down->left
        else d = [3, 2, 1, 0][d];
      }
      var nx = x + DIRS[d][0];
      var ny = y + DIRS[d][1];
      if (nx < 0 || ny < 0 || nx >= N || ny >= N) {
        path.push([x + 0.5 + DIRS[d][0] * 0.55, y + 0.5 + DIRS[d][1] * 0.55]);
        break;
      }
      x = nx;
      y = ny;
    }
    P.beam = path;
    var all = true;
    for (var j = 0; j < P.targets.length; j++) if (!P.targets[j].lit) all = false;
    return all;
  }

  function solved() {
    var all = trace();
    if (!all) return false;
    P.phase = 'clear';
    P.clearT = 0.9;
    A.sfx('win');
    A.buzz(24);
    A.burst(380, 400, 34, '255,170,230', { speed: 5, life: 0.9 });
    return true;
  }

  A.create({
    scoreLabel: 'FLIPS',
    scoreMode: 'low',
    init: function () {
      P.total = 0;
      loadLevel(0);
    },
    update: function (dt) {
      if (P.phase !== 'clear') return;
      P.clearT -= dt;
      if (P.clearT > 0) return;
      P.total += P.flips;
      if (P.room >= LEVELS.length - 1) {
        A.win({ score: P.total, message: '三个房间的晶体全部点亮，共翻转 ' + P.total + ' 次。' });
      } else {
        loadLevel(P.room + 1);
      }
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var bg = ctx.createRadialGradient(380, 400, 40, 380, 400, 560);
      bg.addColorStop(0, 'rgba(42, 16, 38, 0.9)');
      bg.addColorStop(0.7, '#08070c'); bg.addColorStop(1, '#04050a');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, 760, 760);

      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 235, 248, 0.92)'; ctx.font = '600 24px "Cascadia Code", Consolas, monospace';
      ctx.fillText('LASER PATH', 380, 62);
      ctx.fillStyle = 'rgba(255, 110, 199, 0.42)'; ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('点击镜面翻转方向 · 让光束点亮所有晶体', 380, 92);

      ctx.strokeStyle = 'rgba(255, 110, 199, 0.1)'; ctx.lineWidth = 1;
      ctx.strokeRect(X0 - 12, Y0 - 12, SIZE + 24, SIZE + 24);

      for (var y = 0; y < N; y++) {
        for (var x = 0; x < N; x++) {
          var cx = X0 + x * (CELL + GAP), cy = Y0 + y * (CELL + GAP);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.022)';
          ctx.beginPath(); ctx.roundRect(cx, cy, CELL, CELL, 6); ctx.fill();
          ctx.strokeStyle = 'rgba(255, 110, 199, 0.08)'; ctx.stroke();
        }
      }

      // beam glow, twice for bloom
      for (var pass = 0; pass < 2; pass++) {
        ctx.save();
        ctx.strokeStyle = pass ? 'rgba(255, 235, 250, 0.95)' : 'rgba(255, 70, 190, 0.45)';
        ctx.lineWidth = pass ? 2 : 8;
        if (pass === 0) { ctx.shadowColor = accent; ctx.shadowBlur = 22; }
        ctx.beginPath();
        ctx.moveTo(X0 - 40, Y0 + (P.entry + 0.5) * (CELL + GAP));
        for (var i = 0; i < P.beam.length; i++) {
          ctx.lineTo(X0 + P.beam[i][0] * (CELL + GAP), Y0 + P.beam[i][1] * (CELL + GAP));
        }
        ctx.stroke(); ctx.restore();
      }

      // source
      var sy = Y0 + (P.entry + 0.5) * (CELL + GAP);
      ctx.fillStyle = '#ff9ade';
      ctx.beginPath();
      ctx.moveTo(X0 - 40, sy); ctx.lineTo(X0 - 18, sy - 10); ctx.lineTo(X0 - 18, sy + 10);
      ctx.closePath(); ctx.fill();

      for (var m = 0; m < P.mirrors.length; m++) {
        var mm = P.mirrors[m];
        var mx = X0 + mm.x * (CELL + GAP) + CELL / 2, my = Y0 + mm.y * (CELL + GAP) + CELL / 2;
        var h = CELL * 0.29;
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 220, 245, 0.9)';
        ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.shadowColor = accent; ctx.shadowBlur = 12;
        ctx.beginPath();
        if (mm.o === '/') { ctx.moveTo(mx - h, my + h); ctx.lineTo(mx + h, my - h); }
        else { ctx.moveTo(mx - h, my - h); ctx.lineTo(mx + h, my + h); }
        ctx.stroke(); ctx.restore();
      }

      for (var t = 0; t < P.targets.length; t++) {
        var tg = P.targets[t];
        var tx = X0 + tg.x * (CELL + GAP) + CELL / 2, ty = Y0 + tg.y * (CELL + GAP) + CELL / 2;
        var pulse = 0.75 + Math.sin(clock * 5 + t) * 0.15;
        ctx.save();
        ctx.strokeStyle = tg.lit ? 'rgba(255, 245, 252, 0.95)' : 'rgba(255, 110, 199, 0.4)';
        ctx.lineWidth = 3;
        if (tg.lit) { ctx.shadowColor = accent; ctx.shadowBlur = 26; }
        ctx.beginPath(); ctx.arc(tx, ty, CELL * 0.25 * (tg.lit ? pulse : 0.8), 0, A.TAU); ctx.stroke();
        ctx.beginPath(); ctx.arc(tx, ty, CELL * 0.09, 0, A.TAU);
        ctx.fillStyle = tg.lit ? '#ffe8f7' : 'rgba(255, 110, 199, 0.25)';
        ctx.fill(); ctx.restore();
      }

      for (var s = 0; s < LEVELS.length; s++) {
        ctx.fillStyle = s <= P.room ? accent : 'rgba(255,255,255,0.1)';
        ctx.beginPath(); ctx.arc(352 + s * 28, 700, 5, 0, A.TAU); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255, 190, 225, 0.5)'; ctx.font = '10px "Cascadia Code", Consolas, monospace';
      ctx.fillText('ROOM ' + (P.room + 1) + '/3 · FLIPS ' + (P.total + P.flips), 380, 732);

      if (P.phase === 'clear') {
        ctx.fillStyle = 'rgba(255, 110, 199, ' + (P.clearT * 0.18) + ')';
        ctx.fillRect(0, 0, 760, 760);
        ctx.fillStyle = 'rgba(255, 235, 250, 0.9)';
        ctx.font = '12px "Cascadia Code", Consolas, monospace';
        ctx.fillText('ALL CRYSTALS LIT', 380, 676);
      }
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.phase !== 'play') return;
      var gx = Math.floor((x - X0) / (CELL + GAP));
      var gy = Math.floor((y - Y0) / (CELL + GAP));
      if (gx < 0 || gy < 0 || gx >= N || gy >= N) return;
      var lx = (x - X0) - gx * (CELL + GAP);
      var ly = (y - Y0) - gy * (CELL + GAP);
      if (lx > CELL || ly > CELL) return;
      var m = mirrorAt(gx, gy);
      if (!m) return;
      m.o = m.o === '/' ? '\\' : '/';
      P.flips++;
      A.sfx('tick');
      A.buzz(5);
      A.setScore(P.total + P.flips);
      A.setInfo('ROOM ' + (P.room + 1) + '/3 · FLIPS ' + P.flips);
      solved();
    }
  });
})();
