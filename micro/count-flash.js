/* 065 · COUNT FLASH / 数一数 — a dot cloud flashes, then count it from memory. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var FONT = '"Cascadia Code", Consolas, monospace';

  function makeDots(n) {
    var dots = [];
    for (var i = 0; i < n; i++) {
      var d = null;
      for (var t = 0; t < 90; t++) {
        var x = A.rand(150, 610);
        var y = A.rand(178, 442);
        var ok = true;
        for (var j = 0; j < dots.length; j++) {
          if (A.dist2(x, y, dots[j].x, dots[j].y) < 900) { ok = false; break; }
        }
        if (ok) { d = { x: x, y: y }; break; }
      }
      dots.push(d || { x: A.rand(150, 610), y: A.rand(178, 442) });
    }
    return dots;
  }

  function makeOpts(n) {
    var opts = [n];
    var deltas = [1, -1, 2, -2, 3, -3, 4, -4];
    for (var i = 0; i < deltas.length && opts.length < 4; i++) {
      var d = n + deltas[i];
      if (d >= 1 && opts.indexOf(d) < 0) opts.push(d);
    }
    A.shuffle(opts);
    return opts;
  }

  function newRound() {
    P.count = A.randInt(5, 24);
    P.dots = makeDots(P.count);
    P.opts = makeOpts(P.count);
    P.correct = P.opts.indexOf(P.count);
    P.pick = -1;
    P.good = false;
    P.phase = 'flash';
    P.timer = 0.8;
    A.setInfo('ROUND ' + (P.round + 1) + '/10 · ' + P.score + ' CORRECT');
  }

  function button(i) {
    return { x: 95 + (i % 2) * 300, y: 500 + ((i / 2) | 0) * 98, w: 270, h: 84 };
  }

  function answer(i) {
    if (P.phase !== 'answer') return;
    P.pick = i;
    P.good = i === P.correct;
    var b = button(i);
    if (P.good) {
      P.score++;
      A.setScore(P.score);
      A.sfx('coin');
      A.buzz(10);
      A.burst(b.x + b.w / 2, b.y + b.h / 2, 16, '255,110,199', { speed: 4, life: 0.5 });
      P.timer = 0.95;
    } else {
      A.sfx('hit');
      A.shake(12);
      A.buzz(30);
      P.timer = 1.55;
    }
    P.phase = 'reveal';
    A.setInfo('ROUND ' + (P.round + 1) + '/10 · ' + P.score + ' CORRECT');
  }

  A.create({
    scoreLabel: 'CORRECT',
    init: function () {
      P.round = 0;
      P.score = 0;
      P.count = 5;
      P.dots = [];
      P.opts = [];
      P.correct = 0;
      P.pick = -1;
      P.good = false;
      P.phase = 'flash';
      P.timer = 0.8;
      newRound();
      A.setScore(0);
    },
    update: function (dt) {
      if (P.phase === 'flash') {
        P.timer -= dt;
        if (P.timer <= 0) {
          P.phase = 'answer';
          A.sfx('tick');
        }
        return;
      }
      if (P.phase !== 'reveal') return;
      P.timer -= dt;
      if (P.timer > 0) return;
      P.round++;
      if (P.round >= 10) {
        A.win({ score: P.score, message: '十轮数数，答对 ' + P.score + ' 轮。' });
      } else {
        newRound();
      }
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var W = A.W, H = A.H;
      var bg = ctx.createRadialGradient(W / 2, 280, 40, W / 2, 400, 580);
      bg.addColorStop(0, 'rgba(42, 8, 32, 0.95)');
      bg.addColorStop(0.62, '#0a060d');
      bg.addColorStop(1, '#040308');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 225, 245, 0.94)';
      ctx.font = '600 24px ' + FONT;
      ctx.fillText('COUNT FLASH', W / 2, 42);
      ctx.fillStyle = 'rgba(255, 110, 199, 0.44)';
      ctx.font = '9px ' + FONT;
      ctx.fillText('圆点只闪 0.8 秒 · 记住数量再作答', W / 2, 68);

      for (var p = 0; p < 10; p++) {
        ctx.fillStyle = p < P.round ? accent : (p === P.round ? 'rgba(255,110,199,0.95)' : 'rgba(255,255,255,0.12)');
        ctx.beginPath();
        ctx.arc(W / 2 - 63 + p * 14, 100, p === P.round ? 5 : 4, 0, A.TAU);
        ctx.fill();
      }

      var showDots = P.phase === 'flash' || P.phase === 'reveal';
      if (showDots) {
        for (var i = 0; i < P.dots.length; i++) {
          var d = P.dots[i];
          ctx.fillStyle = 'rgba(255, 110, 199, 0.16)';
          ctx.beginPath();
          ctx.arc(d.x, d.y, 17, 0, A.TAU);
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 150, 215, 0.98)';
          ctx.beginPath();
          ctx.arc(d.x, d.y, 11, 0, A.TAU);
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 240, 250, 0.55)';
          ctx.beginPath();
          ctx.arc(d.x - 3, d.y - 3, 3.5, 0, A.TAU);
          ctx.fill();
        }
      } else {
        ctx.strokeStyle = 'rgba(255, 110, 199, 0.1)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 8]);
        ctx.beginPath();
        ctx.roundRect(130, 160, 500, 300, 20);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.save();
        ctx.shadowColor = accent;
        ctx.shadowBlur = 30;
        ctx.fillStyle = 'rgba(255, 140, 210, 0.7)';
        ctx.font = '600 110px ' + FONT;
        ctx.fillText('?', W / 2, 300);
        ctx.restore();
        ctx.fillStyle = 'rgba(255, 200, 235, 0.35)';
        ctx.font = '10px ' + FONT;
        ctx.fillText('HOW MANY DOTS?', W / 2, 390);
      }

      if (P.phase === 'flash') {
        var f = A.clamp(P.timer / 0.8, 0, 1);
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(200, 478, 360, 5);
        ctx.fillStyle = 'rgba(255,110,199,0.8)';
        ctx.fillRect(200, 478, 360 * f, 5);
        ctx.fillStyle = 'rgba(255, 190, 230, 0.5)';
        ctx.font = '10px ' + FONT;
        ctx.fillText('LOOK!', W / 2, 463);
      } else if (P.phase === 'reveal') {
        ctx.fillStyle = 'rgba(255, 140, 210, 0.95)';
        ctx.font = '600 20px ' + FONT;
        ctx.fillText(P.count + ' DOTS', W / 2, 465);
      }

      for (var b = 0; b < 4; b++) {
        var r = button(b);
        var isCorrect = b === P.correct;
        var isPick = b === P.pick;
        var lit = P.phase === 'reveal' && (isCorrect || isPick);
        var col = '255,110,199';
        if (lit) col = isCorrect ? '94,242,160' : '255,90,100';
        ctx.fillStyle = lit ? 'rgba(' + col + ',0.2)' : 'rgba(255, 110, 199, 0.06)';
        ctx.strokeStyle = lit ? 'rgba(' + col + ',0.9)' : 'rgba(255, 110, 199, 0.28)';
        ctx.lineWidth = lit ? 2.2 : 1.3;
        ctx.beginPath();
        ctx.roundRect(r.x, r.y, r.w, r.h, 12);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = P.phase === 'flash' ? 'rgba(255,255,255,0.1)' : 'rgba(255, 235, 248, 0.92)';
        ctx.font = '600 40px ' + FONT;
        ctx.fillText(String(P.opts[b]), r.x + r.w / 2, r.y + r.h / 2 + 2);
      }

      if (P.phase === 'flash') {
        ctx.fillStyle = 'rgba(255, 180, 225, ' + (0.3 + Math.sin(clock * 8) * 0.1) + ')';
        ctx.font = '9px ' + FONT;
        ctx.fillText('WATCH THE DOTS', W / 2, 648);
      }
      ctx.fillStyle = 'rgba(255, 180, 225, 0.2)';
      ctx.font = '9px ' + FONT;
      ctx.fillText('圆点消失后从四个数字里选 · 共 10 轮', W / 2, 712);
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.phase !== 'answer') return;
      for (var i = 0; i < 4; i++) {
        var r = button(i);
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
          answer(i);
          return;
        }
      }
    }
  });
})();
