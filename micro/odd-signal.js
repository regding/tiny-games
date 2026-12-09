/* 008 · ODD SIGNAL / 异类信号 — are the two dot patterns identical? */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var L = { x: 300, y: 285 };
  var R = { x: 660, y: 285 };

  function makeDots(n) {
    var dots = [];
    for (var i = 0; i < n; i++) {
      var a = A.rand(A.TAU);
      var r = A.rand(12, 95);
      dots.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, s: A.rand(5, 11) });
    }
    return dots;
  }

  function newRound() {
    var n = 6 + Math.min(4, Math.floor(P.score / 3));
    P.dots = makeDots(n);
    P.same = A.chance(0.5);
    P.moved = -1;
    if (!P.same && P.dots.length) {
      P.moved = A.randInt(P.dots.length - 1);
      P.dots[P.moved] = {
        x: P.dots[P.moved].x + A.rand(34, 66) * (A.chance(0.5) ? 1 : -1),
        y: P.dots[P.moved].y + A.rand(20, 58) * (A.chance(0.5) ? 1 : -1),
        s: P.dots[P.moved].s
      };
    }
    P.phase = 'play';
    P.maxT = Math.max(1.0, 2.9 - P.score * 0.07);
    P.timer = P.maxT;
    P.flash = 0;
  }

  function answer(same) {
    if (P.phase !== 'play') return;
    if (same === P.same) {
      P.score++;
      A.setScore(P.score);
      A.sfx('coin');
      A.buzz(8);
      A.burst(480, 285, 12, '100,210,255', { speed: 3.4, life: 0.5 });
      P.phase = 'gap';
      P.gapT = 0.18;
    } else {
      P.lives--;
      P.flash = 1;
      A.shake(10);
      A.sfx('hit');
      A.buzz(26);
      if (P.lives <= 0) {
        A.over({ score: P.score, message: '信号看错了 ' + P.score + ' 次。' });
        return;
      }
      A.setInfo('LIVES ' + new Array(P.lives + 1).join('♥'));
      P.phase = 'gap';
      P.gapT = 0.4;
    }
  }

  A.create({
    scoreLabel: 'READS',
    init: function () {
      P.score = 0;
      P.lives = 3;
      P.flash = 0;
      P.phase = 'play';
      P.gapT = 0;
      newRound();
      A.setScore(0);
      A.setInfo('LIVES ♥♥♥');
    },
    update: function (dt) {
      P.flash = Math.max(0, P.flash - dt * 3.2);
      if (P.phase === 'play') {
        P.timer -= dt;
        if (P.timer <= 0) {
          P.phase = 'gap';
          P.gapT = 0.4;
          P.lives--;
          P.flash = 1;
          A.shake(8);
          A.sfx('hit');
          if (P.lives <= 0) {
            A.over({ score: P.score, message: '犹豫太久，信号消失了。' });
          } else {
            A.setInfo('LIVES ' + new Array(P.lives + 1).join('♥'));
          }
        }
      } else {
        P.gapT -= dt;
        if (P.gapT <= 0 && A.state === 'playing') newRound();
      }
    },
    draw: function (ctx, clock) {
      var bg = ctx.createRadialGradient(480, 285, 20, 480, 285, 560);
      bg.addColorStop(0, 'rgba(10, 24, 38, 0.9)');
      bg.addColorStop(0.65, '#05090f');
      bg.addColorStop(1, '#03060a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 960, 600);

      // timer bar
      var frac = A.clamp(P.timer / P.maxT, 0, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(200, 86, 560, 4);
      ctx.fillStyle = frac > 0.35 ? 'rgba(100, 210, 255, 0.7)' : 'rgba(255, 90, 90, 0.9)';
      ctx.fillRect(200, 86, 560 * frac, 4);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(180, 230, 250, 0.35)';
      ctx.font = '10px "Cascadia Code", Consolas, monospace';
      ctx.fillText('SAME SIGNAL?', 480, 130);

      function panel(cx, cy, dots, label) {
        ctx.strokeStyle = 'rgba(100, 210, 255, 0.16)';
        ctx.lineWidth = 1;
        ctx.strokeRect(cx - 140, cy - 140, 280, 280);
        ctx.fillStyle = 'rgba(100, 210, 255, 0.03)';
        ctx.fillRect(cx - 140, cy - 140, 280, 280);

        for (var i = 0; i < dots.length; i++) {
          var d = dots[i];
          ctx.fillStyle = 'rgba(210, 245, 255, 0.9)';
          ctx.beginPath();
          ctx.arc(cx + d.x, cy + d.y, d.s, 0, A.TAU);
          ctx.fill();
          ctx.strokeStyle = 'rgba(100, 210, 255, 0.35)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(cx + d.x, cy + d.y, d.s + 4, 0, A.TAU);
          ctx.stroke();
        }

        ctx.fillStyle = 'rgba(100, 210, 255, 0.3)';
        ctx.font = '9px "Cascadia Code", Consolas, monospace';
        ctx.fillText(label, cx, cy + 168);
      }

      panel(L.x, L.y, P.dots, 'SIGNAL A');
      panel(R.x, R.y, P.dots, 'SIGNAL B');

      // connector line
      ctx.strokeStyle = 'rgba(100, 210, 255, 0.08)';
      ctx.setLineDash([4, 8]);
      ctx.beginPath();
      ctx.moveTo(L.x + 150, L.y);
      ctx.lineTo(R.x - 150, R.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // buttons
      function button(cx, text, key) {
        ctx.strokeStyle = 'rgba(100, 210, 255, 0.3)';
        ctx.lineWidth = 1;
        ctx.fillStyle = 'rgba(10, 28, 40, 0.5)';
        ctx.beginPath();
        ctx.roundRect(cx - 130, 470, 260, 62, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(210, 245, 255, 0.85)';
        ctx.font = '13px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillText(text, cx, 502);
        ctx.fillStyle = 'rgba(100, 210, 255, 0.35)';
        ctx.font = '8px "Cascadia Code", Consolas, monospace';
        ctx.fillText(key, cx, 522);
      }
      button(300, '相 同', '← / A');
      button(660, '不 同', '→ / D');

      // lives
      for (var h = 0; h < 3; h++) {
        ctx.fillStyle = h < P.lives ? 'rgba(100, 210, 255, 0.7)' : 'rgba(255,255,255,0.07)';
        ctx.beginPath();
        ctx.arc(456 + h * 24, 570, 5, 0, A.TAU);
        ctx.fill();
      }

      ctx.fillStyle = 'rgba(150, 215, 245, ' + (0.2 + Math.sin(clock * 2.4) * 0.05) + ')';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TAP SAME OR DIFFERENT', 480, 44);
      ctx.textBaseline = 'alphabetic';

      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 50, 80, ' + (P.flash * 0.12) + ')';
        ctx.fillRect(0, 0, 960, 600);
      }
    },
    onKey: function (code, down) {
      if (!down) return;
      if (code === 'ArrowLeft' || code === 'KeyA') answer(true);
      if (code === 'ArrowRight' || code === 'KeyD') answer(false);
    },
    onPointerDown: function (x, y) {
      if (y < 440) return;
      answer(x < 480);
    }
  });
})();
