/* 058 · MATH SPRINT / 算术冲刺 — answer as many equations as you can in 60 seconds. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};

  function button(i) {
    var w = 280, h = 100, gap = 20;
    var x0 = (A.W - w * 2 - gap) / 2;
    return { x: x0 + (i % 2) * (w + gap), y: 430 + ((i / 2) | 0) * 124, w: w, h: h };
  }

  function makeQuestion() {
    var lvl = P.score;
    var ops = ['+', '-'];
    if (lvl >= 3) ops.push('×');
    if (lvl >= 7) ops.push('÷');
    var op = A.pick(ops);
    var a, b, ans;
    if (op === '+') {
      a = A.randInt(2, 9 + Math.min(24, lvl * 2));
      b = A.randInt(2, 9 + Math.min(24, lvl * 2));
      ans = a + b;
    } else if (op === '-') {
      a = A.randInt(6, 14 + Math.min(30, lvl * 3));
      b = A.randInt(1, a - 1);
      ans = a - b;
    } else if (op === '×') {
      a = A.randInt(2, Math.min(9, 5 + Math.floor(lvl / 4)));
      b = A.randInt(2, 9);
      ans = a * b;
    } else {
      b = A.randInt(2, 9);
      ans = A.randInt(2, Math.min(12, 6 + Math.floor(lvl / 4)));
      a = b * ans;
    }
    var opts = [ans];
    var guard = 0;
    while (opts.length < 4 && guard++ < 200) {
      var d = ans + A.randInt(-6, 6);
      if (d < 0 || d === ans || opts.indexOf(d) >= 0) continue;
      opts.push(d);
    }
    A.shuffle(opts);
    P.a = a; P.b = b; P.op = op; P.ans = ans;
    P.opts = opts;
    P.correct = opts.indexOf(ans);
  }

  function endGame() {
    A.over({ score: P.score, message: '60 秒结束，你答对了 ' + P.score + ' 题。' });
  }

  function answer(i) {
    if (A.state !== 'playing' || P.phase !== 'play') return;
    var r = button(i);
    var cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    if (i === P.correct) {
      P.score++;
      A.setScore(P.score);
      P.msg = '+1';
      P.msgT = 0.5;
      A.sfx('coin');
      A.buzz(8);
      A.burst(cx, cy, 14, '100,210,255', { speed: 4, life: 0.5 });
    } else {
      P.left -= 3;
      P.flash = 1;
      P.msg = '-3s';
      P.msgT = 0.8;
      A.sfx('hit');
      A.shake(11);
      A.buzz(26);
      A.burst(cx, cy, 10, '255,90,100', { speed: 3, life: 0.4 });
      if (P.left <= 0) { P.left = 0; endGame(); return; }
    }
    makeQuestion();
    A.setInfo('CORRECT ' + P.score);
  }

  A.create({
    scoreLabel: 'CORRECT',
    init: function () {
      P.score = 0;
      P.left = 60;
      P.flash = 0;
      P.msg = '';
      P.msgT = 0;
      P.phase = 'play';
      P.a = 0; P.b = 0; P.op = '+';
      makeQuestion();
      A.setScore(0);
      A.setInfo('CORRECT 0');
    },
    update: function (dt) {
      P.flash = Math.max(0, P.flash - dt * 3);
      P.msgT = Math.max(0, P.msgT - dt);
      if (P.phase !== 'play') return;
      P.left -= dt;
      if (P.left <= 0) {
        P.left = 0;
        endGame();
      }
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var W = A.W, H = A.H;
      var bg = ctx.createRadialGradient(W / 2, H / 2, 30, W / 2, H / 2, 560);
      bg.addColorStop(0, 'rgba(8, 28, 42, 0.95)');
      bg.addColorStop(0.65, '#06080e');
      bg.addColorStop(1, '#03050a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(220, 245, 255, 0.92)';
      ctx.font = '600 24px "Cascadia Code", Consolas, monospace';
      ctx.fillText('MATH SPRINT', W / 2, 54);
      ctx.fillStyle = 'rgba(100, 210, 255, 0.42)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('60 秒 · 答对 +1 · 答错 −3 秒', W / 2, 84);

      // timer
      var frac = A.clamp(P.left / 60, 0, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      ctx.fillRect(110, 108, 540, 10);
      ctx.fillStyle = frac > 0.3 ? 'rgba(100,210,255,0.8)' : 'rgba(255,90,100,0.95)';
      ctx.fillRect(110, 108, 540 * frac, 10);
      ctx.fillStyle = frac > 0.3 ? 'rgba(160,225,255,0.8)' : 'rgba(255,120,130,0.95)';
      ctx.font = '600 14px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(P.left.toFixed(1) + 's', 650, 138);
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(150,200,230,0.45)';
      ctx.fillText('Q ' + P.score, 110, 138);

      // equation
      ctx.textAlign = 'center';
      ctx.save();
      ctx.shadowColor = accent;
      ctx.shadowBlur = 28;
      ctx.fillStyle = 'rgba(235, 250, 255, 0.96)';
      ctx.font = '600 76px "Cascadia Code", Consolas, monospace';
      ctx.fillText(P.a + ' ' + P.op + ' ' + P.b + ' = ?', W / 2, 282);
      ctx.restore();

      ctx.fillStyle = 'rgba(160, 205, 235, 0.35)';
      ctx.font = '10px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TAP THE ANSWER', W / 2, 356);

      // answer buttons
      for (var i = 0; i < 4; i++) {
        var r = button(i);
        ctx.save();
        ctx.fillStyle = 'rgba(100,210,255,0.08)';
        ctx.strokeStyle = 'rgba(100,210,255,0.3)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(r.x, r.y, r.w, r.h, 14);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = 'rgba(225, 245, 255, 0.9)';
        ctx.font = '600 42px "Cascadia Code", Consolas, monospace';
        ctx.fillText(String(P.opts[i]), r.x + r.w / 2, r.y + r.h / 2 + 2);
      }

      if (P.msgT > 0) {
        ctx.fillStyle = P.msg === '+1' ? 'rgba(94,242,160,' + Math.min(1, P.msgT * 1.6) + ')' : 'rgba(255,90,100,' + Math.min(1, P.msgT) + ')';
        ctx.font = '600 30px "Cascadia Code", Consolas, monospace';
        ctx.fillText(P.msg, W / 2, 400);
      }
      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 40, 70, ' + (P.flash * 0.12) + ')';
        ctx.fillRect(0, 0, W, H);
      }
      ctx.fillStyle = 'rgba(150, 200, 230, 0.22)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('1 2 3 4 也可以按键盘', W / 2, 706);
      ctx.textBaseline = 'alphabetic';
    },
    onKey: function (code, down) {
      if (!down) return;
      var n = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 }[code];
      if (n !== undefined) answer(n);
    },
    onPointerDown: function (x, y) {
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
