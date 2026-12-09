/* 086 · SOUND MAZE / 声音迷宫 — an invisible maze; panned pings tell you where the nearest wall is. */
(function () {
  'use strict';
  var A = Arcade, P = {};
  var BITS = [1, 2, 4, 8], OPP = [4, 8, 1, 2], LIMIT = 180, PENALTY = 999;

  function carve(cells, n, cur, d) {
    var nc = cur + (d === 0 ? -n : d === 2 ? n : 0) + (d === 1 ? 1 : d === 3 ? -1 : 0);
    cells[cur] &= ~BITS[d];
    cells[nc] &= ~OPP[d];
    return nc;
  }

  function buildMaze(n) {
    var total = n * n, cells = [], i;
    for (i = 0; i < total; i++) cells.push(15);
    var seen = [], stack = [0];
    for (i = 0; i < total; i++) seen.push(false);
    seen[0] = true;
    while (stack.length) {
      var cur = stack[stack.length - 1], r = (cur / n) | 0, c = cur % n;
      var opts = [];
      if (r > 0 && !seen[cur - n]) opts.push(0);
      if (c < n - 1 && !seen[cur + 1]) opts.push(1);
      if (r < n - 1 && !seen[cur + n]) opts.push(2);
      if (c > 0 && !seen[cur - 1]) opts.push(3);
      if (opts.length) {
        var d = A.pick(opts);
        var nc = carve(cells, n, cur, d);
        seen[nc] = true;
        stack.push(nc);
      } else stack.pop();
    }
    P.n = n; P.cells = cells; P.at = 0;
    var avail = Math.min(600, A.H - 150);
    P.cell = Math.min(48, avail / n);
    P.ox = (A.W - n * P.cell) / 2;
    P.oy = 90 + (avail - n * P.cell) / 2;
    P.tx = P.ox + P.cell / 2; P.ty = P.oy + P.cell / 2;
    P.x = P.tx; P.y = P.ty;
    P.pingT = 0.5; P.echo = null; P.bumpFx = 0; P.bumpT = 0;
    P.keyCool = 0; P.cool = 0; P.drag = false;
  }

  function cellR() { return (P.at / P.n) | 0; }
  function cellC() { return P.at % P.n; }

  function centerOf(idx) {
    var r = (idx / P.n) | 0, c = idx % P.n;
    return [P.ox + (c + 0.5) * P.cell, P.oy + (r + 0.5) * P.cell];
  }

  function info() {
    A.setInfo('LEVEL ' + P.level + '/3 · ' + A.time.toFixed(1) + 's');
  }

  function levelClear() {
    var c = centerOf(P.at);
    A.sfx('power'); A.buzz(20);
    A.burst(c[0], c[1], 26, '77,214,255', { speed: 3.5, life: 0.9, size: 3 });
    P.level++;
    if (P.level > 3) {
      var sec = Math.round(A.time * 10) / 10;
      A.win({ score: sec, message: '三个迷宫全部走出，用时 ' + sec + ' 秒。' });
      return;
    }
    buildMaze(7 + P.level * 2);
    A.setScore(Math.round(A.time * 10) / 10);
    info();
  }

  function bump() {
    if (P.bumpT > 0) return;
    P.bumpT = 0.22; P.bumpFx = 1;
    A.sfx('thud'); A.buzz(10);
  }

  function step(d) {
    if (P.cool > 0 || A.state !== 'playing') return;
    if (P.cells[P.at] & BITS[d]) { bump(); P.cool = 0.1; return; }
    var r = cellR(), c = cellC();
    var nr = r + (d === 0 ? -1 : d === 2 ? 1 : 0);
    var nc = c + (d === 1 ? 1 : d === 3 ? -1 : 0);
    P.at = nr * P.n + nc;
    var p = centerOf(P.at);
    P.tx = p[0]; P.ty = p[1];
    P.cool = 0.13;
    A.sfx('step');
    if (P.at === P.n * P.n - 1) levelClear();
  }

  function panTone(pan, freq, gain) {
    var au = A.audio;
    if (!au.ctx || au.muted || au.ctx.state !== 'running') {
      A.audio.tone(freq, 0.1, { type: 'sine', gain: gain });
      return;
    }
    var now = au.ctx.currentTime;
    var osc = au.ctx.createOscillator(), g = au.ctx.createGain();
    osc.type = 'sine'; osc.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gain, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
    osc.connect(g);
    var out = g;
    if (au.ctx.createStereoPanner) {
      var p = au.ctx.createStereoPanner();
      p.pan.value = A.clamp(pan, -1, 1);
      g.connect(p); out = p;
    }
    out.connect(au.master);
    osc.start(now); osc.stop(now + 0.18);
  }

  function pingNearby() {
    var pc = centerOf(P.at), pr = cellR(), pcc = cellC();
    var best = null, bestD = 1e9;
    for (var rr = pr - 2; rr <= pr + 2; rr++) {
      for (var cc = pcc - 2; cc <= pcc + 2; cc++) {
        if (rr < 0 || cc < 0 || rr >= P.n || cc >= P.n) continue;
        var idx = rr * P.n + cc, cx = P.ox + (cc + 0.5) * P.cell, cy = P.oy + (rr + 0.5) * P.cell;
        for (var d = 0; d < 4; d++) {
          if (!(P.cells[idx] & BITS[d])) continue;
          var wx = cx + (d === 1 ? P.cell / 2 : d === 3 ? -P.cell / 2 : 0);
          var wy = cy + (d === 0 ? -P.cell / 2 : d === 2 ? P.cell / 2 : 0);
          var dd = A.dist(pc[0], pc[1], wx, wy);
          if (dd < bestD) { bestD = dd; best = [wx - pc[0], wy - pc[1], dd]; }
        }
      }
    }
    if (!best) return;
    var pan = A.clamp(best[0] / (P.cell * 1.7), -1, 1);
    var pitch = A.clamp(500 - best[1] / (P.cell * 2) * 170 - best[2] * 0.18, 190, 900);
    var gain = 0.05 * (1 - Math.min(1, best[2] / (P.cell * 2.8))) + 0.012;
    panTone(pan, pitch, gain);
    P.echo = { ang: Math.atan2(best[1], best[0]), t: 0.4 };
  }

  A.create({
    scoreLabel: 'SECONDS', scoreMode: 'low',
    init: function () {
      P.level = 1;
      buildMaze(9);
      P.shown = -1;
      A.setScore(0); info();
    },
    update: function (dt) {
      P.cool = Math.max(0, P.cool - dt);
      P.bumpT = Math.max(0, P.bumpT - dt);
      P.bumpFx = Math.max(0, P.bumpFx - dt * 4);
      P.keyCool = Math.max(0, P.keyCool - dt);
      P.x += (P.tx - P.x) * Math.min(1, dt * 16);
      P.y += (P.ty - P.y) * Math.min(1, dt * 16);
      if (P.echo) { P.echo.t -= dt; if (P.echo.t <= 0) P.echo = null; }

      var hk = 0;
      if (A.keys.ArrowUp || A.keys.KeyW) hk = 1;
      else if (A.keys.ArrowRight || A.keys.KeyD) hk = 2;
      else if (A.keys.ArrowDown || A.keys.KeyS) hk = 3;
      else if (A.keys.ArrowLeft || A.keys.KeyA) hk = 4;
      if (hk && P.keyCool <= 0) { P.keyCool = 0.16; step(hk - 1); }
      if (A.state !== 'playing') return;

      P.pingT -= dt;
      if (P.pingT <= 0) { P.pingT = 0.62; pingNearby(); }

      if (A.time - P.shown > 0.1) { P.shown = A.time; A.setScore(Math.round(A.time * 10) / 10); info(); }
      if (A.time > LIMIT) A.over({ score: PENALTY, message: '在迷宫里迷路太久。三个迷宫需要在三分钟内走完。' });
    },
    draw: function (ctx, clock) {
      var W = A.W, H = A.H, accent = A.meta.accent;
      var bg = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, W * 0.74);
      bg.addColorStop(0, 'rgba(7,26,36,0.9)');
      bg.addColorStop(0.65, '#04090e');
      bg.addColorStop(1, '#020406');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

      // preview only: ghost maze
      if (A.state !== 'playing') {
        ctx.strokeStyle = 'rgba(77,214,255,0.07)';
        ctx.lineWidth = 1;
        for (var i = 0; i < P.cells.length; i++) {
          var r = (i / P.n) | 0, c = i % P.n;
          var x = P.ox + c * P.cell, y = P.oy + r * P.cell;
          if (P.cells[i] & 1) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + P.cell, y); ctx.stroke(); }
          if (P.cells[i] & 2) { ctx.beginPath(); ctx.moveTo(x + P.cell, y); ctx.lineTo(x + P.cell, y + P.cell); ctx.stroke(); }
          if (P.cells[i] & 4) { ctx.beginPath(); ctx.moveTo(x + P.cell, y + P.cell); ctx.lineTo(x, y + P.cell); ctx.stroke(); }
          if (P.cells[i] & 8) { ctx.beginPath(); ctx.moveTo(x, y + P.cell); ctx.lineTo(x, y); ctx.stroke(); }
        }
      }

      // proximity ring
      var er = ((P.n * P.n - 1) / P.n) | 0, ec = (P.n * P.n - 1) % P.n;
      var dc = Math.hypot(er - cellR(), ec - cellC());
      var ringR = 22 + Math.min(8, dc) * 6.5;
      ctx.strokeStyle = 'rgba(77,214,255,' + (0.10 + Math.sin(clock * 2.2) * 0.04) + ')';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(P.x, P.y, ringR, 0, A.TAU); ctx.stroke();

      // echo cue
      if (P.echo) {
        var al = P.echo.t / 0.4;
        ctx.strokeStyle = 'rgba(140,235,255,' + al * 0.5 + ')';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(P.x, P.y, 30 + (1 - al) * 22, P.echo.ang - 0.32, P.echo.ang + 0.32);
        ctx.stroke();
      }

      // dot
      ctx.save(); ctx.shadowColor = accent; ctx.shadowBlur = 18;
      ctx.fillStyle = P.bumpFx > 0 ? '#ffb3c2' : '#e6fbff';
      ctx.beginPath(); ctx.arc(P.x, P.y, 6, 0, A.TAU); ctx.fill();
      ctx.restore();

      // compass toward exit
      var ex = P.ox + (ec + 0.5) * P.cell, ey = P.oy + (er + 0.5) * P.cell;
      var ca = Math.atan2(ey - P.y, ex - P.x);
      var cx = W / 2, cy = 48;
      ctx.strokeStyle = 'rgba(77,214,255,0.14)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, 24, 0, A.TAU); ctx.stroke();
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(ca);
      ctx.strokeStyle = 'rgba(150,235,255,0.55)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(12, 0);
      ctx.moveTo(5, -5); ctx.lineTo(12, 0); ctx.lineTo(5, 5); ctx.stroke();
      ctx.restore();

      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(140,235,255,0.34)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('LEVEL ' + Math.min(P.level, 3) + ' / 3 · DRAG OR ARROWS · 3:00 LIMIT', W / 2, H - 20);
      ctx.fillStyle = 'rgba(140,235,255,0.22)';
      ctx.font = '600 12px "Cascadia Code", Consolas, monospace';
      ctx.fillText('SOUND MAZE', W / 2, 18);
      if (A.state !== 'playing') {
        ctx.fillStyle = 'rgba(140,235,255,0.18)';
        ctx.font = '9px "Cascadia Code", Consolas, monospace';
        ctx.fillText('THE MAZE IS INVISIBLE', W / 2, H - 44);
      }
    },
    onPointerDown: function (x, y) {
      P.drag = true; P.dx0 = x; P.dy0 = y;
    },
    onPointerMove: function (x, y) {
      if (!P.drag || P.cool > 0) return;
      var dx = x - P.dx0, dy = y - P.dy0;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return;
      if (Math.abs(dx) > Math.abs(dy)) step(dx > 0 ? 1 : 3);
      else step(dy > 0 ? 2 : 0);
      P.dx0 = x; P.dy0 = y;
    },
    onPointerUp: function () { P.drag = false; },
    onKey: function (code, down) {
      if (!down) return;
      if (code === 'ArrowUp' || code === 'KeyW') step(0);
      else if (code === 'ArrowRight' || code === 'KeyD') step(1);
      else if (code === 'ArrowDown' || code === 'KeyS') step(2);
      else if (code === 'ArrowLeft' || code === 'KeyA') step(3);
    }
  });
})();
