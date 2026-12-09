/* 066 · SEQUENCE NEXT / 下一项 — read the pattern, pick the next number. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var FONT = '"Cascadia Code", Consolas, monospace';
  var SEQ = [
    { s: [3, 7, 11, 15, 19], a: 23, w: [27, 21, 25] },
    { s: [100, 92, 84, 76], a: 68, w: [72, 64, 70] },
    { s: [2, 6, 18, 54], a: 162, w: [108, 216, 150] },
    { s: [1, 4, 16, 64], a: 256, w: [128, 192, 320] },
    { s: [1, 4, 9, 16, 25], a: 36, w: [30, 49, 32] },
    { s: [1, 10, 2, 20, 3], a: 30, w: [4, 40, 25] },
    { s: [5, 50, 10, 40, 15], a: 30, w: [20, 35, 45] },
    { s: [2, 3, 5, 7, 11], a: 13, w: [9, 15, 17] },
    { s: [1, 1, 2, 3, 5, 8], a: 13, w: [11, 10, 16] },
    { s: [3, 5, 9, 17, 33], a: 65, w: [49, 63, 67] },
    { s: [1, 3, 7, 15, 31], a: 63, w: [47, 61, 65] },
    { s: [2, 4, 7, 9, 12], a: 14, w: [15, 13, 16] },
    { s: [1, 8, 27, 64], a: 125, w: [81, 100, 216] },
    { s: [2, 5, 11, 23, 47], a: 95, w: [71, 93, 94] },
    { s: [96, 48, 24, 12], a: 6, w: [8, 4, 10] },
    { s: [1, 2, 3, 6, 7, 14], a: 15, w: [21, 13, 16] }
  ];

  function button(i) {
    return { x: 95 + (i % 2) * 300, y: 430 + ((i / 2) | 0) * 110, w: 270, h: 88 };
  }

  function refresh() {
    A.setScore(P.score);
    A.setInfo('LIVES ' + P.lives + ' · ' + P.score + '/10');
  }

  function newQ() {
    var q = P.pool[P.i];
    P.terms = q.s;
    var opts = [q.a].concat(q.w);
    A.shuffle(opts);
    P.opts = opts;
    P.correct = opts.indexOf(q.a);
    P.phase = 'play';
    P.pick = -1;
    P.good = false;
    P.ending = false;
    refresh();
  }

  function answer(i) {
    if (P.phase !== 'play') return;
    P.pick = i;
    P.good = i === P.correct;
    var b = button(i);
    if (P.good) {
      P.score++;
      P.phase = 'reveal';
      P.timer = 0.5;
      A.sfx('coin');
      A.buzz(10);
      A.burst(b.x + b.w / 2, b.y + b.h / 2, 16, '255,196,106', { speed: 4, life: 0.5 });
    } else {
      P.lives--;
      P.phase = 'reveal';
      P.timer = 1.5;
      A.sfx('hit');
      A.shake(13);
      A.buzz(34);
      if (P.lives <= 0) P.ending = true;
    }
    refresh();
  }

  A.create({
    scoreLabel: 'CORRECT',
    init: function () {
      P.pool = A.shuffle(SEQ.slice()).slice(0, 10);
      P.i = 0;
      P.score = 0;
      P.lives = 3;
      P.timer = 0;
      P.pick = -1;
      P.good = false;
      P.ending = false;
      P.phase = 'play';
      newQ();
      A.setScore(0);
    },
    update: function (dt) {
      if (P.phase !== 'reveal') return;
      P.timer -= dt;
      if (P.timer > 0) return;
      if (P.ending) {
        A.over({ score: P.score, message: '三条命用完了，答对 ' + P.score + ' 道。' });
        return;
      }
      if (P.i >= 9) {
        P.phase = 'done';
        A.win({ score: P.score, message: '十道数列，答对 ' + P.score + ' 道。' });
        return;
      }
      P.i++;
      newQ();
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var W = A.W, H = A.H;
      var bg = ctx.createRadialGradient(W / 2, 250, 40, W / 2, 400, 580);
      bg.addColorStop(0, 'rgba(42, 28, 8, 0.92)');
      bg.addColorStop(0.62, '#0a080c');
      bg.addColorStop(1, '#04050a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 240, 215, 0.94)';
      ctx.font = '600 24px ' + FONT;
      ctx.fillText('SEQUENCE NEXT', W / 2, 42);
      ctx.fillStyle = 'rgba(255, 196, 106, 0.44)';
      ctx.font = '9px ' + FONT;
      ctx.fillText('找出规律 · 选择下一个数 · 答错扣 1 条命', W / 2, 68);

      for (var p = 0; p < 10; p++) {
        ctx.fillStyle = p < P.i ? accent : (p === P.i ? 'rgba(255,196,106,0.95)' : 'rgba(255,255,255,0.12)');
        ctx.beginPath();
        ctx.arc(W / 2 - 63 + p * 14, 100, p === P.i ? 5 : 4, 0, A.TAU);
        ctx.fill();
      }
      ctx.textAlign = 'right';
      for (var h = 0; h < 3; h++) {
        ctx.fillStyle = h < P.lives ? 'rgba(255, 110, 140, 0.95)' : 'rgba(255,255,255,0.12)';
        ctx.font = '600 16px ' + FONT;
        ctx.fillText('♥', W - 110 + h * 22, 100);
      }

      var line = P.terms.join('   ') + '   ?';
      ctx.textAlign = 'center';
      ctx.save();
      ctx.shadowColor = accent;
      ctx.shadowBlur = 24;
      ctx.fillStyle = 'rgba(255, 248, 232, 0.97)';
      ctx.font = '600 40px ' + FONT;
      ctx.fillText(line, W / 2, 240);
      ctx.restore();
      ctx.fillStyle = 'rgba(255, 230, 190, 0.32)';
      ctx.font = '10px ' + FONT;
      ctx.fillText('WHAT COMES NEXT?', W / 2, 320);

      for (var i = 0; i < 4; i++) {
        var b = button(i);
        var isCorrect = i === P.correct;
        var isPick = i === P.pick;
        var lit = P.phase === 'reveal' && (isCorrect || isPick);
        var col = '255,196,106';
        if (lit) col = isCorrect ? '94,242,160' : '255,90,100';
        ctx.fillStyle = lit ? 'rgba(' + col + ',0.2)' : 'rgba(255, 196, 106, 0.06)';
        ctx.strokeStyle = lit ? 'rgba(' + col + ',0.92)' : 'rgba(255, 196, 106, 0.28)';
        ctx.lineWidth = lit ? 2.2 : 1.3;
        ctx.beginPath();
        ctx.roundRect(b.x, b.y, b.w, b.h, 12);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 245, 225, 0.94)';
        ctx.font = '600 38px ' + FONT;
        ctx.fillText(String(P.opts[i]), b.x + b.w / 2, b.y + b.h / 2 + 2);
      }

      if (P.phase === 'reveal' && !P.good) {
        ctx.fillStyle = 'rgba(255, 120, 130, 0.9)';
        ctx.font = '600 15px ' + FONT;
        ctx.fillText('正确答案：' + String(P.opts[P.correct]), W / 2, 686);
      } else if (P.phase === 'reveal' && P.good) {
        ctx.fillStyle = 'rgba(94,242,160,0.9)';
        ctx.font = '600 16px ' + FONT;
        ctx.fillText('✓  CORRECT', W / 2, 686);
      } else {
        ctx.fillStyle = 'rgba(255, 220, 170, ' + (0.22 + Math.sin(clock * 2.3) * 0.05) + ')';
        ctx.font = '9px ' + FONT;
        ctx.fillText('等差 · 等比 · 平方 · 交错 · 递推', W / 2, 686);
      }
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.phase !== 'play') return;
      for (var i = 0; i < 4; i++) {
        var b = button(i);
        if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
          answer(i);
          return;
        }
      }
    }
  });
})();
