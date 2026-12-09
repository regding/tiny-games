/* 080 · BLIND DRAW / 盲画 — memorise a shape for two seconds, then trace it blind. */
(function () {
  'use strict';
  var A = Arcade, P = {};
  var STEP = 4, TOL = 46;

  function shapeStar(cx, cy, ro, ri, n) {
    var pts = [];
    for (var i = 0; i < n * 2; i++) {
      var a = -Math.PI / 2 + i * Math.PI / n;
      var r = i % 2 ? ri : ro;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    return pts;
  }

  function shapeSpiral(cx, cy, R, turns) {
    var pts = [], N = 100;
    for (var i = 0; i <= N; i++) {
      var t = i / N, a = t * turns * A.TAU;
      var r = 10 + t * (R - 10);
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    return pts;
  }

  function shapeHouse() {
    return [[0.5, 0.06], [0.87, 0.34], [0.79, 0.34], [0.79, 0.92], [0.6, 0.92],
      [0.6, 0.63], [0.4, 0.63], [0.4, 0.92], [0.21, 0.92], [0.21, 0.34], [0.13, 0.34]];
  }

  function buildShapes() {
    var star = shapeStar(0.5, 0.5, 0.46, 0.19, 5);
    var spiral = shapeSpiral(0.5, 0.5, 0.46, 2.6);
    var house = shapeHouse();
    var all = [
      { pts: star, closed: true },
      { pts: spiral, closed: false },
      { pts: house, closed: true }
    ];
    var s = Math.min(A.W, A.H) * 0.68;
    var x0 = (A.W - s) / 2, y0 = (A.H - s) / 2 + A.H * 0.01;
    P.box = { x: x0, y: y0, s: s };
    for (var k = 0; k < all.length; k++) {
      var src = all[k].pts, dst = [];
      for (var i = 0; i < src.length; i++) dst.push([x0 + src[i][0] * s, y0 + src[i][1] * s]);
      all[k].pts = dst;
    }
    return all;
  }

  function resample(pts, step) {
    if (pts.length < 2) return pts.slice();
    var out = [pts[0]], acc = 0;
    for (var i = 1; i < pts.length; i++) {
      var ax = pts[i - 1][0], ay = pts[i - 1][1], bx = pts[i][0], by = pts[i][1];
      var seg = Math.hypot(bx - ax, by - ay);
      while (acc + seg >= step) {
        var t = (step - acc) / seg;
        out.push([ax + (bx - ax) * t, ay + (by - ay) * t]);
        ax = out[out.length - 1][0]; ay = out[out.length - 1][1];
        seg = Math.hypot(bx - ax, by - ay); acc = 0;
        if (seg < 0.001 || out.length > 900) break;
      }
      acc += seg;
    }
    if (out.length > 900) out.length = 900;
    return out;
  }

  function segDist(px, py, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay;
    var l2 = dx * dx + dy * dy;
    var t = l2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
  }

  function distToPoly(px, py, poly, closed) {
    var best = 1e9, n = poly.length;
    for (var i = 1; i < n; i++) {
      var d = segDist(px, py, poly[i - 1][0], poly[i - 1][1], poly[i][0], poly[i][1]);
      if (d < best) best = d;
    }
    if (closed && n > 2) best = Math.min(best, segDist(px, py, poly[n - 1][0], poly[n - 1][1], poly[0][0], poly[0][1]));
    return best;
  }

  function accuracy(user, target, closed) {
    if (user.length < 2) return 0;
    var us = resample(user, STEP), ts = resample(target, STEP);
    var cov = 0, prec = 0, i;
    for (i = 0; i < ts.length; i++) cov += A.clamp(1 - distToPoly(ts[i][0], ts[i][1], us, false) / TOL, 0, 1);
    for (i = 0; i < us.length; i++) prec += A.clamp(1 - distToPoly(us[i][0], us[i][1], ts, closed) / TOL, 0, 1);
    cov /= Math.max(1, ts.length); prec /= Math.max(1, us.length);
    return Math.round(100 * Math.sqrt(Math.max(0, cov * prec)));
  }

  function setInfo() {
    var label = P.phase === 'show' ? 'MEMORIZE' : P.phase === 'draw' ? 'TRACE' : 'REVEAL';
    A.setInfo('SHAPE ' + (P.idx + 1) + '/3 · ' + label);
  }

  function beginShape() {
    P.phase = 'show'; P.phaseT = 2; P.trace = []; P.drawing = false;
    P.result = null; P.done = false; setInfo();
  }

  function finishTrace() {
    if (P.done) return;
    P.done = true; P.drawing = false;
    var sh = P.shapes[P.idx];
    var acc = P.trace.length > 1 ? accuracy(P.trace, sh.pts, sh.closed) : 0;
    P.result = acc; P.scores.push(acc);
    var sum = 0;
    for (var i = 0; i < P.scores.length; i++) sum += P.scores[i];
    A.setScore(Math.round(sum / P.scores.length));
    P.phase = 'reveal'; P.phaseT = 2.5; setInfo();
    if (acc >= 70) { A.sfx('coin'); A.buzz(10); }
    else { A.sfx('tick'); }
    A.burst(A.W / 2, A.H * 0.2, 12, '155,140,255', { speed: 2.5, life: 0.7, size: 2 });
  }

  function nextShape() {
    P.idx++;
    if (P.idx >= 3) {
      var sum = 0;
      for (var i = 0; i < P.scores.length; i++) sum += P.scores[i];
      var avg = Math.round(sum / 3);
      A.win({ score: avg, message: '记忆重合度 ' + avg + '%。' + (avg > 75 ? ' 你有照相般的肌肉记忆。' : ' 再画一次会更准。') });
      return;
    }
    beginShape();
  }

  A.create({
    scoreLabel: 'ACCURACY',
    init: function () {
      P.shapes = buildShapes();
      P.idx = 0; P.scores = []; P.mx = A.W / 2; P.my = A.H / 2;
      beginShape();
      A.setScore(0);
    },
    update: function (dt) {
      P.phaseT -= dt;
      if (P.phase === 'show' && P.phaseT <= 0) {
        P.phase = 'draw'; P.phaseT = 25; P.trace = []; P.drawing = false; setInfo();
        A.sfx('pop');
      } else if (P.phase === 'draw' && P.phaseT <= 0) {
        finishTrace();
      } else if (P.phase === 'reveal' && P.phaseT <= 0) {
        nextShape();
      }
    },
    draw: function (ctx, clock) {
      var W = A.W, H = A.H, accent = A.meta.accent;
      var bg = ctx.createRadialGradient(W / 2, H * 0.45, 30, W / 2, H / 2, W * 0.72);
      bg.addColorStop(0, 'rgba(31,22,54,0.9)');
      bg.addColorStop(0.62, '#080710');
      bg.addColorStop(1, '#030407');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      var sh = P.shapes[Math.min(P.idx, 2)];
      var targetAlpha = P.phase === 'show' ? 0.85 : P.phase === 'reveal' ? 0.32 : 0;
      ctx.strokeStyle = 'rgba(155,140,255,' + targetAlpha + ')';
      ctx.lineWidth = P.phase === 'draw' ? 3 : 6;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.shadowColor = accent; ctx.shadowBlur = P.phase === 'show' ? 16 : 0;
      ctx.beginPath();
      ctx.moveTo(sh.pts[0][0], sh.pts[0][1]);
      for (var i = 1; i < sh.pts.length; i++) ctx.lineTo(sh.pts[i][0], sh.pts[i][1]);
      if (sh.closed) ctx.closePath();
      ctx.stroke();
      ctx.shadowBlur = 0;

      if (P.phase === 'draw' && P.trace.length > 1) {
        // invisible while drawing: only a cursor ring leaks through
      }
      if (P.phase === 'reveal' && P.trace.length > 1) {
        ctx.strokeStyle = 'rgba(235,225,255,0.92)';
        ctx.lineWidth = 4;
        ctx.shadowColor = '#cdb9ff'; ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(P.trace[0][0], P.trace[0][1]);
        for (var j = 1; j < P.trace.length; j++) ctx.lineTo(P.trace[j][0], P.trace[j][1]);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      if (P.phase === 'draw') {
        ctx.strokeStyle = 'rgba(210,195,255,' + (P.drawing ? 0.9 : 0.45) + ')';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(P.mx, P.my, P.drawing ? 8 : 5, 0, A.TAU); ctx.stroke();
        ctx.fillStyle = 'rgba(235,225,255,0.8)';
        ctx.beginPath(); ctx.arc(P.mx, P.my, 2, 0, A.TAU); ctx.fill();
      }

      // header
      ctx.fillStyle = 'rgba(235,225,255,0.9)';
      ctx.font = '600 15px "Cascadia Code", Consolas, monospace';
      var head = P.phase === 'show' ? 'MEMORIZE' : P.phase === 'draw' ? 'TRACE FROM MEMORY' : 'OVERLAP';
      ctx.fillText(head, W / 2, A.H * 0.09);
      ctx.font = '10px "Cascadia Code", Consolas, monospace';
      ctx.fillStyle = 'rgba(180,165,255,0.55)';
      if (P.phase === 'show') ctx.fillText(Math.max(0, P.phaseT).toFixed(1) + 's', W / 2, A.H * 0.13);
      else if (P.phase === 'draw') ctx.fillText(Math.max(0, P.phaseT).toFixed(0) + 's · HOLD ONE DRAG · LIFT TO SUBMIT', W / 2, A.H * 0.13);
      else if (P.result != null) {
        ctx.fillStyle = 'rgba(235,225,255,0.95)';
        ctx.font = '600 26px "Cascadia Code", Consolas, monospace';
        ctx.fillText(P.result + '%', W / 2, A.H * 0.135);
      }

      // pips
      for (var p = 0; p < 3; p++) {
        var px = W / 2 - 26 + p * 26;
        ctx.fillStyle = p < P.idx ? 'rgba(155,140,255,0.8)' : p === P.idx ? 'rgba(235,225,255,0.85)' : 'rgba(155,140,255,0.16)';
        ctx.beginPath(); ctx.arc(px, A.H * 0.045, 4, 0, A.TAU); ctx.fill();
      }

      ctx.fillStyle = 'rgba(180,165,255,0.32)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('3 SHAPES · AVERAGE ACCURACY · GENEROUS STROKE', W / 2, H - 22);
      ctx.strokeStyle = 'rgba(155,140,255,0.10)';
      ctx.lineWidth = 1;
      ctx.strokeRect(P.box.x, P.box.y, P.box.s, P.box.s);
      if (P.phase === 'draw' && Math.sin(clock * 4) > 0) {
        ctx.fillStyle = 'rgba(235,225,255,0.18)';
        ctx.font = '9px "Cascadia Code", Consolas, monospace';
        ctx.fillText('THE TARGET IS HIDDEN', W / 2, H - 46);
      }
    },
    onPointerDown: function (x, y) {
      P.mx = x; P.my = y;
      if (P.phase !== 'draw' || P.done) return;
      P.drawing = true; P.trace = [[x, y]];
      A.sfx('click');
    },
    onPointerMove: function (x, y) {
      P.mx = x; P.my = y;
      if (!P.drawing || P.phase !== 'draw') return;
      var last = P.trace[P.trace.length - 1];
      if (P.trace.length < 700 && A.dist(last[0], last[1], x, y) > 3) P.trace.push([x, y]);
    },
    onPointerUp: function () {
      if (P.drawing) finishTrace();
    }
  });
})();
