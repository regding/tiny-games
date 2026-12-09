/* 059 · TWENTY FOUR / 算 24 — combine four tiles with + − × ÷ until one tile reads 24. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var OPS = ['+', '-', '×', '÷'];
  var F = '"Cascadia Code", Consolas, monospace';

  function gcd(a, b) { while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function R(n, d) {
    if (d === undefined) d = 1;
    if (d < 0) { n = -n; d = -d; }
    var g = gcd(Math.abs(n), Math.abs(d));
    return { n: n / g, d: d / g };
  }
  function rstr(r) { return r.d === 1 ? String(r.n) : r.n + '/' + r.d; }
  function combine(a, b, op) {
    if (op === '+') return R(a.n * b.d + b.n * a.d, a.d * b.d);
    if (op === '-') return R(a.n * b.d - b.n * a.d, a.d * b.d);
    if (op === '×') return R(a.n * b.n, a.d * b.d);
    if (b.n === 0) return null;
    return R(a.n * b.d, a.d * b.n);
  }
  function solve(list) {
    if (list.length === 1) return list[0].n === 24 * list[0].d;
    for (var i = 0; i < list.length; i++) {
      for (var j = 0; j < list.length; j++) {
        if (i === j) continue;
        var rest = [];
        for (var k = 0; k < list.length; k++) if (k !== i && k !== j) rest.push(list[k]);
        for (var o = 0; o < 4; o++) {
          var r = combine(list[i], list[j], OPS[o]);
          if (r && solve(rest.concat([r]))) return true;
        }
      }
    }
    return false;
  }
  function genSet() {
    for (var t = 0; t < 220; t++) {
      var nums = [A.randInt(1, 9), A.randInt(1, 9), A.randInt(1, 9), A.randInt(1, 9)];
      var rs = [];
      for (var i = 0; i < 4; i++) rs.push(R(nums[i]));
      if (solve(rs)) return nums;
    }
    return [3, 3, 8, 8];
  }

  function tileRect(i, n) {
    var sz = 104, gap = 16, total = n * sz + (n - 1) * gap;
    return { x: (A.W - total) / 2 + i * (sz + gap), y: 164, w: sz, h: sz };
  }
  function opRect(i) {
    var w = 140, gap = 14, x0 = (A.W - (w * 4 + gap * 3)) / 2;
    return { x: x0 + i * (w + gap), y: 500, w: w, h: 62 };
  }
  function resetRect() { return { x: A.W / 2 - 90, y: 594, w: 180, h: 48 }; }
  function box(ctx, r, fill, stroke, lw, rad) {
    ctx.fillStyle = fill; ctx.strokeStyle = stroke; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, rad); ctx.fill(); ctx.stroke();
  }

  function refresh() {
    A.setScore(P.totalMoves);
    A.setInfo('ROUND ' + (P.round + 1) + '/3 · MOVES ' + P.totalMoves);
  }
  function restore() {
    P.values = [];
    for (var i = 0; i < 4; i++) P.values.push(R(P.base[i]));
    P.history = []; P.sel = -1; P.op = ''; P.phase = 'play';
  }
  function startRound() { P.base = genSet(); restore(); refresh(); }

  function apply(i, j) {
    var a = P.values[i], b = P.values[j];
    var r = combine(a, b, P.op);
    if (!r) { A.sfx('thud'); P.op = ''; return; }
    P.history.push(rstr(a) + ' ' + P.op + ' ' + rstr(b) + ' = ' + rstr(r));
    var rest = [];
    for (var k = 0; k < P.values.length; k++) if (k !== i && k !== j) rest.push(P.values[k]);
    rest.splice(Math.min(i, j), 0, r);
    P.values = rest;
    P.sel = -1; P.op = ''; P.totalMoves++;
    refresh();
    A.sfx('pop'); A.buzz(6);
    if (P.values.length !== 1) return;
    if (P.values[0].n === 24 && P.values[0].d === 1) {
      P.phase = 'next'; P.timer = 0.9;
      A.sfx('win'); A.buzz(25);
      A.burst(A.W / 2, 216, 34, '255,209,102', { speed: 5, life: 0.9 });
    } else {
      P.phase = 'bad'; P.timer = 1.0;
      A.sfx('fail'); A.shake(12); A.buzz(40);
    }
  }

  A.create({
    scoreLabel: 'MOVES',
    scoreMode: 'low',
    init: function () {
      P.round = 0; P.totalMoves = 0; P.sel = -1; P.op = '';
      P.history = []; P.phase = 'play'; P.timer = 0;
      startRound();
    },
    update: function (dt) {
      if (P.phase === 'play') return;
      P.timer -= dt;
      if (P.timer > 0) return;
      if (P.phase === 'bad') { startRound(); return; }
      P.round++;
      if (P.round >= 3) {
        A.win({ score: P.totalMoves, message: '三关都凑出了 24，共用 ' + P.totalMoves + ' 步。' });
      } else {
        startRound();
      }
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent, W = A.W, H = A.H;
      var bg = ctx.createRadialGradient(W / 2, 220, 30, W / 2, 380, 560);
      bg.addColorStop(0, 'rgba(40, 30, 8, 0.92)');
      bg.addColorStop(0.62, '#08080c');
      bg.addColorStop(1, '#04050a');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 240, 210, 0.94)';
      ctx.font = '600 24px ' + F;
      ctx.fillText('TWENTY FOUR', W / 2, 50);
      ctx.fillStyle = 'rgba(255, 209, 102, 0.42)';
      ctx.font = '9px ' + F;
      ctx.fillText('先点一个数字 · 再点运算符 · 再点另一个数字', W / 2, 78);

      for (var s = 0; s < 3; s++) {
        ctx.fillStyle = s < P.round ? accent : (s === P.round ? 'rgba(255,209,102,0.9)' : 'rgba(255,255,255,0.12)');
        ctx.beginPath(); ctx.arc(W / 2 - 22 + s * 22, 106, 5, 0, A.TAU); ctx.fill();
      }

      var n = P.values.length;
      for (var i = 0; i < n; i++) {
        var r = tileRect(i, n), sel = i === P.sel;
        ctx.save();
        if (sel) { ctx.shadowColor = accent; ctx.shadowBlur = 30; }
        box(ctx, r, sel ? 'rgba(255,209,102,0.25)' : 'rgba(255,209,102,0.09)',
          sel ? 'rgba(255,209,102,0.95)' : 'rgba(255,209,102,0.34)', sel ? 2.5 : 1.4, 14);
        ctx.restore();
        var txt = rstr(P.values[i]);
        var fs = txt.length > 5 ? 22 : (txt.length > 3 ? 30 : 46);
        ctx.fillStyle = 'rgba(255, 246, 225, 0.96)';
        ctx.font = '600 ' + fs + 'px ' + F;
        ctx.fillText(txt, r.x + r.w / 2, r.y + r.h / 2 + 2);
      }

      ctx.fillStyle = 'rgba(255, 235, 200, 0.4)';
      ctx.font = '11px ' + F;
      ctx.fillText(P.sel < 0 ? 'TAP A TILE' : (P.op === '' ? 'TAP AN OPERATOR' : 'TAP ANOTHER TILE'), W / 2, 320);

      var start = Math.max(0, P.history.length - 3);
      for (var h = start; h < P.history.length; h++) {
        var age = P.history.length - 1 - h;
        ctx.fillStyle = 'rgba(255, 225, 170, ' + (0.5 - age * 0.13) + ')';
        ctx.font = '600 20px ' + F;
        ctx.fillText(P.history[h], W / 2, 380 + (h - start) * 34);
      }

      for (var o = 0; o < 4; o++) {
        var b = opRect(o), on = P.op === OPS[o];
        ctx.save();
        if (on) { ctx.shadowColor = accent; ctx.shadowBlur = 22; }
        box(ctx, b, on ? 'rgba(255,209,102,0.9)' : 'rgba(255,209,102,0.07)',
          on ? accent : 'rgba(255,209,102,0.28)', 1.4, 12);
        ctx.restore();
        ctx.fillStyle = on ? '#1a1206' : 'rgba(255, 230, 180, 0.9)';
        ctx.font = '600 30px ' + F;
        ctx.fillText(OPS[o], b.x + b.w / 2, b.y + b.h / 2 + 2);
      }

      var rb = resetRect();
      box(ctx, rb, 'rgba(255,255,255,0.05)', 'rgba(255,255,255,0.2)', 1, 10);
      ctx.fillStyle = 'rgba(230, 235, 245, 0.65)';
      ctx.font = '11px ' + F;
      ctx.fillText('RESET ROUND', W / 2, rb.y + 24);

      if (P.phase === 'bad') {
        ctx.fillStyle = 'rgba(255, 90, 100, 0.85)';
        ctx.font = '600 20px ' + F;
        ctx.fillText('不是 24 — 换一组数字', W / 2, 700);
      } else if (P.phase === 'next') {
        ctx.fillStyle = 'rgba(255, 209, 102, 0.95)';
        ctx.font = '600 22px ' + F;
        ctx.fillText('24!  ROUND CLEAR', W / 2, 700);
      } else {
        ctx.fillStyle = 'rgba(255, 220, 160, ' + (0.24 + Math.sin(clock * 2.2) * 0.05) + ')';
        ctx.font = '9px ' + F;
        ctx.fillText('合成一个 24 · 只用 + − × ÷ · 分数越低越好', W / 2, 700);
      }
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.phase !== 'play') return;
      var rb = resetRect();
      if (x >= rb.x && x <= rb.x + rb.w && y >= rb.y && y <= rb.y + rb.h) {
        restore(); refresh(); A.sfx('click'); A.buzz(6); return;
      }
      for (var o = 0; o < 4; o++) {
        var b = opRect(o);
        if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
          if (P.sel < 0) { A.sfx('tick'); return; }
          P.op = P.op === OPS[o] ? '' : OPS[o];
          A.sfx('click'); A.buzz(5);
          return;
        }
      }
      var n = P.values.length;
      for (var i = 0; i < n; i++) {
        var r = tileRect(i, n);
        if (x < r.x || x > r.x + r.w || y < r.y || y > r.y + r.h) continue;
        if (P.sel < 0 || P.op === '') { P.sel = i; P.op = ''; A.sfx('tick'); }
        else if (i === P.sel) { P.sel = -1; P.op = ''; A.sfx('tick'); }
        else apply(P.sel, i);
        return;
      }
    }
  });
})();
