/* 045 · MASTERMIND / 猜色 — crack a four-peg code in eight guesses. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var COLORS = ['#9b8cff', '#5ef2c0', '#ffd166', '#ff6b6b', '#64d2ff'];
  var X0 = 150;
  var PITCH = 56;
  var RY = 144;
  var RH = 47;
  var PALY = 610;

  function newRow() { return [-1, -1, -1, -1]; }

  function scoreGuess(guess) {
    var exact = 0;
    var ca = [0, 0, 0, 0, 0];
    var cb = [0, 0, 0, 0, 0];
    for (var i = 0; i < 4; i++) {
      if (guess[i] === P.secret[i]) exact++;
      ca[guess[i]]++;
      cb[P.secret[i]]++;
    }
    var common = 0;
    for (var c = 0; c < 5; c++) common += Math.min(ca[c], cb[c]);
    return { exact: exact, partial: common - exact };
  }

  A.create({
    scoreLabel: 'GUESSES',
    scoreMode: 'low',
    init: function () {
      P.secret = [];
      for (var i = 0; i < 4; i++) P.secret.push(A.randInt(5));
      P.history = [];
      P.cur = newRow();
      P.sel = 0;
      P.flash = 0;
      P.shakeRow = 0;
      P.reveal = false;
      P.done = false;
      A.setScore(0);
      A.setInfo('GUESS 1/8 · PICK A COLOUR');
    },
    update: function (dt) {
      if (P.flash > 0) P.flash = Math.max(0, P.flash - dt * 3);
      if (P.shakeRow > 0) P.shakeRow = Math.max(0, P.shakeRow - dt);
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var bg = ctx.createRadialGradient(380, 360, 40, 380, 360, 560);
      bg.addColorStop(0, 'rgba(30, 24, 52, 0.95)');
      bg.addColorStop(0.7, '#08070d');
      bg.addColorStop(1, '#04050a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 760, 760);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(240, 236, 255, 0.92)';
      ctx.font = '600 24px "Cascadia Code", Consolas, monospace';
      ctx.fillText('MASTERMIND', 380, 58);
      ctx.fillStyle = 'rgba(155, 140, 255, 0.45)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('选颜色 → 点槽位 · ⬤ 位置对  ◯ 颜色对位置错', 380, 88);

      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(170, 155, 240, 0.35)';
      ctx.font = '8px "Cascadia Code", Consolas, monospace';
      ctx.fillText('EXACT', 448, 122);
      ctx.fillText('MISPLACED', 500, 122);

      for (var r = 0; r < 8; r++) {
        var y = RY + r * RH + RH / 2;
        var current = r === P.history.length && !P.done;
        if (current) {
          ctx.fillStyle = 'rgba(155, 140, 255, 0.09)';
          ctx.beginPath();
          ctx.roundRect(112, y - 21, 486, 42, 8);
          ctx.fill();
        }
        ctx.fillStyle = current ? 'rgba(200, 185, 255, 0.8)' : 'rgba(160, 145, 235, 0.3)';
        ctx.font = '9px "Cascadia Code", Consolas, monospace';
        ctx.fillText(String(r + 1), 118, y);

        var pegs = current ? P.cur : (r < P.history.length ? P.history[r].pegs : null);
        for (var c = 0; c < 4; c++) {
          var cx = X0 + c * PITCH;
          var pressed = current && P.shakeRow > 0 ? Math.sin(P.shakeRow * 70) * 5 : 0;
          ctx.beginPath();
          ctx.arc(cx + pressed, y, 20, 0, A.TAU);
          if (pegs && pegs[c] >= 0) {
            ctx.save();
            ctx.fillStyle = COLORS[pegs[c]];
            ctx.shadowColor = COLORS[pegs[c]];
            ctx.shadowBlur = 12;
            ctx.fill();
            ctx.restore();
          } else {
            ctx.fillStyle = 'rgba(255,255,255,0.035)';
            ctx.fill();
            ctx.strokeStyle = current ? 'rgba(180, 165, 255, 0.45)' : 'rgba(150, 135, 220, 0.14)';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
        }

        if (r < P.history.length) {
          var fb = P.history[r];
          for (var k = 0; k < 4; k++) {
            var fx = 462 + (k % 2) * 22;
            var fy = y - 9 + ((k / 2) | 0) * 18;
            ctx.beginPath();
            ctx.arc(fx, fy, 5.5, 0, A.TAU);
            if (k < fb.exact) {
              ctx.fillStyle = 'rgba(220, 210, 255, 0.95)';
              ctx.fill();
            } else if (k < fb.exact + fb.partial) {
              ctx.strokeStyle = 'rgba(190, 175, 255, 0.85)';
              ctx.lineWidth = 1.6;
              ctx.stroke();
            } else {
              ctx.fillStyle = 'rgba(255,255,255,0.06)';
              ctx.fill();
            }
          }
        }
      }

      // palette
      for (var p = 0; p < 5; p++) {
        var px = 230 + p * 62;
        var sel = p === P.sel;
        ctx.save();
        ctx.fillStyle = COLORS[p];
        ctx.shadowColor = COLORS[p];
        ctx.shadowBlur = sel ? 24 : 8;
        ctx.beginPath();
        ctx.arc(px, PALY, sel ? 27 : 23, 0, A.TAU);
        ctx.fill();
        ctx.restore();
        if (sel) {
          ctx.strokeStyle = accent;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(px, PALY, 32, 0, A.TAU);
          ctx.stroke();
        }
      }

      var buttons = [
        { x: 150, w: 190, label: 'CLEAR' },
        { x: 420, w: 190, label: 'SUBMIT' }
      ];
      for (var b = 0; b < buttons.length; b++) {
        var bt = buttons[b];
        ctx.fillStyle = b ? 'rgba(155, 140, 255, 0.2)' : 'rgba(255,255,255,0.05)';
        ctx.strokeStyle = b ? accent : 'rgba(255,255,255,0.18)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(bt.x, 664, bt.w, 52, 12);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = b ? 'rgba(240, 235, 255, 0.95)' : 'rgba(220, 210, 250, 0.7)';
        ctx.font = '600 14px "Cascadia Code", Consolas, monospace';
        ctx.fillText(bt.label, bt.x + bt.w / 2, 690);
      }

      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(180, 165, 240, 0.4)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('GUESS ' + Math.min(8, P.history.length + 1) + '/8', 380, 736);

      if (P.reveal) {
        ctx.fillStyle = 'rgba(20, 16, 36, 0.75)';
        ctx.fillRect(0, 0, 760, 760);
        ctx.fillStyle = 'rgba(240, 235, 255, 0.9)';
        ctx.font = '600 14px "Cascadia Code", Consolas, monospace';
        ctx.fillText('THE CODE WAS', 380, 300);
        for (var q = 0; q < 4; q++) {
          ctx.fillStyle = COLORS[P.secret[q]];
          ctx.beginPath();
          ctx.arc(290 + q * 60, 350, 20, 0, A.TAU);
          ctx.fill();
        }
      }
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.done) return;
      if (y > 578 && y < 640) {
        for (var p = 0; p < 5; p++) {
          var px = 230 + p * 62;
          if (A.dist(x, y, px, PALY) < 34) {
            P.sel = p;
            A.sfx('tick');
            A.buzz(4);
            return;
          }
        }
      }
      if (y > 660 && y < 720) {
        if (x > 150 && x < 340) {
          P.cur = newRow();
          A.setInfo('GUESS ' + (P.history.length + 1) + '/8 · 0/4 SET');
          A.sfx('click');
          return;
        }
        if (x > 420 && x < 610) {
          submit();
          return;
        }
      }
      var row = Math.floor((y - RY) / RH);
      if (row !== P.history.length || y < RY || y > RY + 8 * RH) return;
      for (var c = 0; c < 4; c++) {
        var cx = X0 + c * PITCH;
        if (A.dist(x, y, cx, RY + row * RH + RH / 2) < 28) {
          P.cur[c] = P.sel;
          A.sfx('pop');
          A.buzz(4);
          A.setInfo('GUESS ' + (P.history.length + 1) + '/8 · ' + filledCount() + '/4 SET');
          return;
        }
      }
    }
  });

  function filledCount() {
    var n = 0;
    for (var i = 0; i < 4; i++) if (P.cur[i] >= 0) n++;
    return n;
  }

  function submit() {
    if (P.done) return;
    if (filledCount() < 4) {
      P.shakeRow = 0.5;
      A.sfx('tick');
      A.buzz(20);
      return;
    }
    var fb = scoreGuess(P.cur);
    P.history.push({ pegs: P.cur.slice(), exact: fb.exact, partial: fb.partial });
    P.cur = newRow();
    P.flash = 1;
    A.sfx(fb.exact === 4 ? 'win' : 'click');
    A.buzz(10);
    A.setScore(P.history.length);
    if (fb.exact === 4) {
      P.done = true;
      A.win({ score: P.history.length, message: '密码破解，用了 ' + P.history.length + ' 次猜测。' });
      return;
    }
    if (P.history.length >= 8) {
      P.done = true;
      P.reveal = true;
      A.over({ score: 8, message: '八次机会用尽。正确颜色组合已亮出。' });
      return;
    }
    A.setInfo('GUESS ' + (P.history.length + 1) + '/8 · ' + fb.exact + ' EXACT · ' + fb.partial + ' NEAR');
  }
})();
