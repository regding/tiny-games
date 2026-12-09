/* 060 · HIGHER LOWER / 猜数字 — find 1–100 in eight guesses, three rounds. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var FONT = '"Cascadia Code", Consolas, monospace';
  function line() {
    var x0 = (A.W - 520) / 2;
    return { x0: x0, x1: x0 + 520 };
  }
  function xOf(n) {
    var l = line();
    return l.x0 + ((n - 1) / 99) * (l.x1 - l.x0);
  }
  function setGuess(x) {
    var l = line();
    var f = (A.clamp(x, l.x0, l.x1) - l.x0) / (l.x1 - l.x0);
    P.guess = A.clamp(Math.round(1 + f * 99), P.lo, P.hi);
  }
  function nudge(d) { P.guess = A.clamp(P.guess + d, P.lo, P.hi); }
  function newRound() {
    P.target = A.randInt(1, 100);
    P.lo = 1; P.hi = 100;
    P.roundGuesses = 0;
    P.guesses = [];
    P.dir = '';
    P.guess = 50;
    P.phase = 'play';
    P.timer = 0;
    A.setInfo('ROUND ' + (P.round + 1) + '/3 · GUESS 1/8');
    A.setScore(P.total);
  }
  function submit() {
    if (P.phase !== 'play') return;
    var n = P.guess;
    if (P.guesses.indexOf(n) >= 0) { A.sfx('tick'); return; }
    P.guesses.push(n);
    P.roundGuesses++;
    P.total++;
    A.setScore(P.total);
    var mx = xOf(n);
    if (n === P.target) {
      P.phase = 'clear';
      P.timer = 0.8;
      A.sfx('coin');
      A.buzz(15);
      A.burst(mx, 390, 24, '94,242,192', { speed: 4.2, life: 0.7 });
      A.setInfo('ROUND ' + (P.round + 1) + '/3 · FOUND IN ' + P.roundGuesses);
      return;
    }
    if (n < P.target) { P.lo = n + 1; P.dir = 'higher'; }
    else { P.hi = n - 1; P.dir = 'lower'; }
    A.sfx('tick');
    A.buzz(5);
    if (P.roundGuesses >= 8) {
      P.phase = 'dead';
      P.timer = 1.4;
      A.sfx('fail');
      A.shake(10);
      A.buzz(35);
      A.setInfo('ROUND ' + (P.round + 1) + '/3 · OUT OF GUESSES');
      return;
    }
    P.guess = Math.round((P.lo + P.hi) / 2);
    A.setInfo('ROUND ' + (P.round + 1) + '/3 · GUESS ' + (P.roundGuesses + 1) + '/8');
  }
  A.create({
    scoreLabel: 'GUESSES',
    scoreMode: 'low',
    init: function () {
      P.round = 0; P.total = 0; P.phase = 'play'; P.timer = 0;
      P.target = 50; P.lo = 1; P.hi = 100; P.dir = '';
      P.guesses = []; P.guess = 50; P.roundGuesses = 0; P.solved = 0;
      P.dragging = false;
      newRound();
    },
    update: function (dt) {
      if (P.phase !== 'clear' && P.phase !== 'dead') return;
      P.timer -= dt;
      if (P.timer > 0) return;
      if (P.phase === 'clear') P.solved++;
      P.round++;
      if (P.round >= 3) {
        if (P.solved >= 3) {
          A.win({ score: P.total, message: '三轮全中，共用 ' + P.total + ' 次猜测。' });
        } else {
          A.over({ score: P.total, message: '猜中 ' + P.solved + '/3 轮，共用 ' + P.total + ' 次猜测。' });
        }
      } else {
        newRound();
      }
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var W = A.W, H = A.H;
      var bg = ctx.createRadialGradient(W / 2, 280, 40, W / 2, 420, 600);
      bg.addColorStop(0, 'rgba(6, 36, 30, 0.95)');
      bg.addColorStop(0.62, '#06090d');
      bg.addColorStop(1, '#03060a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(220, 255, 245, 0.94)'; ctx.font = '600 24px ' + FONT;
      ctx.fillText('HIGHER LOWER', W / 2, 38);
      ctx.fillStyle = 'rgba(94, 242, 192, 0.4)'; ctx.font = '9px ' + FONT;
      ctx.fillText('1–100 · 每轮 8 次机会 · 猜中进入下一轮', W / 2, 64);
      ctx.fillStyle = accent; ctx.font = '600 15px ' + FONT;
      ctx.fillText('RANGE  ' + P.lo + ' — ' + P.hi, W / 2, 96);
      ctx.fillStyle = 'rgba(220, 255, 245, 0.32)'; ctx.font = '10px ' + FONT;
      ctx.fillText('ROUND ' + (P.round + 1) + '/3 · GUESS ' + Math.min(8, P.roundGuesses + 1) + '/8', W / 2, 120);
      // current value
      ctx.save();
      ctx.shadowColor = accent;
      ctx.shadowBlur = 30;
      ctx.fillStyle = 'rgba(235, 255, 248, 0.97)';
      ctx.font = '600 108px ' + FONT;
      ctx.fillText(String(P.guess), W / 2, 212);
      ctx.restore();
      if (P.phase === 'play' && P.dir) {
        ctx.fillStyle = P.dir === 'higher' ? 'rgba(94,242,192,0.95)' : 'rgba(255,170,110,0.95)';
        ctx.font = '600 20px ' + FONT;
        ctx.fillText(P.dir === 'higher' ? '▲  TARGET IS HIGHER' : '▼  TARGET IS LOWER', W / 2, 286);
      } else if (P.phase === 'clear') {
        ctx.fillStyle = 'rgba(94,242,192,0.95)'; ctx.font = '600 20px ' + FONT;
        ctx.fillText('✓  GOT IT', W / 2, 286);
      } else if (P.phase === 'dead') {
        ctx.fillStyle = 'rgba(255,120,130,0.95)'; ctx.font = '600 20px ' + FONT;
        ctx.fillText('答案 ' + P.target + ' · 下一轮', W / 2, 286);
      } else {
        ctx.fillStyle = 'rgba(200, 255, 240, 0.3)';
        ctx.font = '10px ' + FONT;
        ctx.fillText('拖动滑块或点 ±1 微调，然后按 GUESS', W / 2, 286);
      }
      // number line
      var l = line();
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      ctx.fillRect(l.x0, 386, l.x1 - l.x0, 8);
      var ax = xOf(P.lo), bx = xOf(P.hi);
      ctx.fillStyle = 'rgba(94, 242, 192, 0.22)';
      ctx.fillRect(ax, 386, Math.max(3, bx - ax), 8);
      for (var t = 1; t <= 100; t += 10) {
        var tx = xOf(t);
        ctx.fillStyle = 'rgba(200, 255, 240, 0.18)';
        ctx.fillRect(tx, 398, 1, 7);
        if (t === 1 || t === 100) {
          ctx.fillStyle = 'rgba(200, 255, 240, 0.35)';
          ctx.font = '9px ' + FONT;
          ctx.fillText(String(t), tx, 420);
        }
      }
      // previous guesses on the line
      for (var g = 0; g < P.guesses.length; g++) {
        var gx = xOf(P.guesses[g]);
        ctx.fillStyle = 'rgba(255, 209, 102, 0.65)';
        ctx.beginPath();
        ctx.arc(gx, 390, 4, 0, A.TAU);
        ctx.fill();
      }
      // knob
      var kx = xOf(P.guess);
      ctx.save();
      ctx.shadowColor = accent;
      ctx.shadowBlur = 18;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(kx, 390, 16, 0, A.TAU);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#04120d';
      ctx.beginPath();
      ctx.arc(kx, 390, 6, 0, A.TAU);
      ctx.fill();
      if (P.phase === 'clear' || P.phase === 'dead') {
        var trx = xOf(P.target);
        ctx.strokeStyle = 'rgba(255, 209, 102, 0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(trx, 390, 24, 0, A.TAU);
        ctx.stroke();
      }
      // nudge buttons
      function circleBtn(cx, label) {
        ctx.fillStyle = 'rgba(94, 242, 192, 0.08)';
        ctx.strokeStyle = 'rgba(94, 242, 192, 0.35)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(cx, 390, 28, 0, A.TAU);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(210, 255, 240, 0.85)'; ctx.font = '600 24px ' + FONT;
        ctx.fillText(label, cx, 391);
      }
      circleBtn(l.x0 - 60, '−1');
      circleBtn(l.x1 + 60, '+1');
      // confirm
      var cb = { x: W / 2 - 140, y: 462, w: 280, h: 74 };
      ctx.save();
      ctx.shadowColor = accent;
      ctx.shadowBlur = 20;
      ctx.fillStyle = 'rgba(94, 242, 192, 0.16)';
      ctx.strokeStyle = 'rgba(94, 242, 192, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cb.x, cb.y, cb.w, cb.h, 14);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = 'rgba(225, 255, 246, 0.95)'; ctx.font = '600 22px ' + FONT;
      ctx.fillText('GUESS  ' + P.guess, W / 2, cb.y + 39);
      // previous guess chips
      ctx.fillStyle = 'rgba(200, 255, 240, 0.28)'; ctx.font = '9px ' + FONT;
      ctx.fillText('PREVIOUS GUESSES', W / 2, 570);
      var shown = P.guesses.slice(Math.max(0, P.guesses.length - 8));
      var cw = 46, gap = 6, total = shown.length * cw + (shown.length - 1) * gap;
      var cx0 = W / 2 - total / 2;
      for (var c = 0; c < shown.length; c++) {
        var qx = cx0 + c * (cw + gap);
        ctx.fillStyle = 'rgba(94, 242, 192, 0.08)';
        ctx.strokeStyle = 'rgba(94, 242, 192, 0.3)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(qx, 584, cw, 40, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(220, 255, 245, 0.85)'; ctx.font = '600 ' + (shown[c] >= 100 ? 10 : 12) + 'px ' + FONT;
        ctx.fillText(String(shown[c]), qx + cw / 2, 600);
        ctx.fillStyle = 'rgba(255, 209, 102, 0.9)'; ctx.font = '9px ' + FONT;
        ctx.fillText(shown[c] === P.target ? '✓' : (shown[c] < P.target ? '▲' : '▼'), qx + cw / 2, 616);
      }
      ctx.fillStyle = 'rgba(160, 230, 210, ' + (0.2 + Math.sin(clock * 2.2) * 0.04) + ')'; ctx.font = '9px ' + FONT;
      ctx.fillText('分数是三轮猜中所需的总次数 · 越低越好', W / 2, 706);
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.phase !== 'play') return;
      var W = A.W;
      if (x >= W / 2 - 140 && x <= W / 2 + 140 && y >= 462 && y <= 536) {
        submit();
        return;
      }
      var l = line();
      if (A.dist(x, y, l.x0 - 60, 390) <= 32) { nudge(-1); A.sfx('tick'); return; }
      if (A.dist(x, y, l.x1 + 60, 390) <= 32) { nudge(1); A.sfx('tick'); return; }
      if (x >= l.x0 - 20 && x <= l.x1 + 20 && y >= 356 && y <= 424) {
        P.dragging = true;
        setGuess(x);
        A.sfx('tick');
      }
    },
    onPointerMove: function (x, y) {
      if (P.dragging && A.pointer.down) setGuess(x);
    },
    onPointerUp: function () { P.dragging = false; }
  });
})();
