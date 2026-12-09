/* 099 · BOMB DEFUSE / 拆弹 — deduce the single safe wire from two clues. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var WIRE_Y = 368;
  var GAP = 44;

  var BOMBS = [
    {
      wires: ['红', '蓝', '黄', '绿', '白'],
      colors: ['#ff5c6c', '#4da3ff', '#ffd166', '#5ef2a0', '#f2f7ff'],
      correct: 2,
      clues: ['它不在两端。', '它在绿色（4号）的左边。', '它不是蓝色（2号）。']
    },
    {
      wires: ['白', '绿', '红', '蓝', '黄'],
      colors: ['#f2f7ff', '#5ef2a0', '#ff5c6c', '#4da3ff', '#ffd166'],
      correct: 3,
      clues: ['它紧挨着红色（3号）的右边。', '它不是黄色（5号）。']
    },
    {
      wires: ['黄', '白', '绿', '红', '蓝'],
      colors: ['#ffd166', '#f2f7ff', '#5ef2a0', '#ff5c6c', '#4da3ff'],
      correct: 2,
      clues: ['它紧挨着白色（2号）的右边。', '它不是蓝色（5号）。']
    }
  ];

  function loadBomb(i) {
    P.index = i;
    P.bomb = BOMBS[i];
    P.time = 20;
    P.phase = 'play';
    P.flash = 0;
    P.spark = 0;
    P.cut = -1;
    A.setInfo('BOMB ' + (i + 1) + '/3 · LIVES ' + new Array(P.lives + 1).join('♥'));
    A.setScore(P.score);
  }

  function cutWire(i) {
    if (P.phase !== 'play') return;
    P.cut = i;
    if (i === P.bomb.correct) {
      P.score += 100 + Math.floor(P.time) * 4;
      A.setScore(P.score);
      P.phase = 'defused';
      P.phaseT = 0.9;
      A.sfx('win');
      A.buzz(15);
      A.burst(380, WIRE_Y, 26, '140,255,190', { speed: 4, life: 0.8 });
    } else {
      P.lives--;
      P.flash = 1;
      P.spark = 1;
      A.shake(16);
      A.sfx('fail');
      A.buzz(70);
      P.phase = 'boom';
      P.phaseT = 1.1;
      A.burst(380, WIRE_Y, 34, '255,90,110', { speed: 5, life: 0.9 });
      if (P.lives <= 0) {
        A.over({ score: P.score, message: '最后一根线，剪错了。' });
      }
    }
    A.setInfo('BOMB ' + (P.index + 1) + '/3 · LIVES ' + new Array(Math.max(0, P.lives) + 1).join('♥'));
  }

  function nextBomb() {
    if (P.index >= 2) {
      A.win({ score: P.score, message: '三颗炸弹，全部拆除。' });
      return;
    }
    loadBomb(P.index + 1);
  }

  A.create({
    scoreLabel: 'PTS',
    init: function () {
      P.lives = 3;
      P.score = 0;
      P.index = 0;
      P.phase = 'play';
      P.phaseT = 0;
      P.cut = -1;
      P.flash = 0;
      P.spark = 0;
      loadBomb(0);
    },
    update: function (dt) {
      P.flash = Math.max(0, P.flash - dt * 3);
      P.spark = Math.max(0, P.spark - dt * 2);
      if (P.phase === 'play') {
        P.time -= dt;
        if (P.time <= 0) {
          P.time = 0;
          P.lives--;
          P.phase = 'boom';
          P.phaseT = 1.0;
          A.shake(14);
          A.sfx('fail');
          if (P.lives <= 0) {
            A.over({ score: P.score, message: '计时器走到了零。' });
          }
        }
      } else {
        P.phaseT -= dt;
        if (P.phaseT <= 0) {
          if (P.lives <= 0) return;
          if (P.phase === 'defused' && P.index >= 2) {
            A.win({ score: P.score, message: '三颗炸弹，全部拆除。' });
          } else {
            nextBomb();
          }
        }
      }
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var bg = ctx.createRadialGradient(380, 380, 30, 380, 380, 540);
      bg.addColorStop(0, 'rgba(40, 10, 14, 0.92)');
      bg.addColorStop(0.7, '#090608');
      bg.addColorStop(1, '#04060a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 760, 760);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 230, 230, 0.9)';
      ctx.font = '600 24px "Cascadia Code", Consolas, monospace';
      ctx.fillText('BOMB DEFUSE', 380, 60);
      ctx.fillStyle = 'rgba(255, 110, 130, 0.42)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('根据两条线索，剪掉唯一安全的那根线', 380, 90);

      // timer
      var frac = Math.max(0, P.time / 20);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(160, 116, 440, 5);
      ctx.fillStyle = frac > 0.3 ? 'rgba(255, 190, 120, 0.8)' : 'rgba(255, 70, 90, 0.95)';
      ctx.fillRect(160, 116, 440 * frac, 5);
      ctx.fillStyle = 'rgba(255, 190, 150, 0.55)';
      ctx.font = '10px "Cascadia Code", Consolas, monospace';
      ctx.fillText(P.time.toFixed(1) + 's', 380, 140);

      // bomb body
      ctx.fillStyle = 'rgba(18, 8, 12, 0.9)';
      ctx.strokeStyle = 'rgba(255, 90, 110, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(110, 170, 540, 360, 24);
      ctx.fill();
      ctx.stroke();

      // top cap / timer
      ctx.fillStyle = 'rgba(255, 90, 110, 0.18)';
      ctx.beginPath();
      ctx.roundRect(300, 145, 160, 36, 8);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 210, 210, 0.8)';
      ctx.font = '14px "Cascadia Code", Consolas, monospace';
      ctx.fillText(P.time.toFixed(1), 380, 164);

      // clues
      ctx.textAlign = 'left';
      for (var c = 0; c < P.bomb.clues.length; c++) {
        ctx.fillStyle = 'rgba(255, 205, 205, 0.72)';
        ctx.font = '12px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillText('· ' + P.bomb.clues[c], 150, 208 + c * 24);
      }

      // wires
      for (var i = 0; i < 5; i++) {
        var y = WIRE_Y + (i - 2) * GAP;
        var cut = P.cut === i;
        ctx.save();
        ctx.strokeStyle = P.bomb.colors[i];
        ctx.lineWidth = cut ? 3 : 9;
        ctx.lineCap = 'round';
        if (cut) ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.moveTo(150, y);
        if (cut) {
          ctx.lineTo(330, y);
          ctx.moveTo(430, y);
          ctx.lineTo(610, y);
        } else {
          ctx.lineTo(610, y);
        }
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = 'rgba(255, 230, 230, 0.55)';
        ctx.font = '10px "Cascadia Code", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(String(i + 1), 132, y + 1);
        ctx.fillStyle = 'rgba(255, 230, 230, 0.4)';
        ctx.fillText(P.bomb.wires[i], 626, y + 1);
        ctx.textAlign = 'left';
      }

      ctx.textAlign = 'center';
      ctx.fillStyle = P.phase === 'play' ? 'rgba(255, 190, 190, ' + (0.35 + Math.sin(clock * 3) * 0.08) + ')' : 'rgba(255, 255, 255, 0.55)';
      ctx.font = '10px "Cascadia Code", Consolas, monospace';
      ctx.fillText(P.phase === 'play' ? 'TAP ONE WIRE' : P.phase === 'defused' ? 'DEFUSED' : 'BOOM', 380, 510);

      // lives / progress
      for (var h = 0; h < 3; h++) {
        ctx.fillStyle = h < P.lives ? 'rgba(255, 120, 130, 0.8)' : 'rgba(255,255,255,0.08)';
        ctx.beginPath();
        ctx.arc(350 + h * 24, 556, 5, 0, A.TAU);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255, 170, 170, 0.38)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('WIRE 1—5 · ' + (P.index + 1) + ' / 3', 380, 584);

      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 30, 50, ' + (P.flash * 0.22) + ')';
        ctx.fillRect(0, 0, 760, 760);
      }
      if (P.spark > 0) {
        ctx.fillStyle = 'rgba(255, 220, 150, ' + (P.spark * 0.8) + ')';
        for (var s = 0; s < 12; s++) {
          var a = Math.random() * A.TAU;
          var r = Math.random() * 100 * (1 - P.spark);
          ctx.beginPath();
          ctx.arc(380 + Math.cos(a) * r, WIRE_Y + Math.sin(a) * r, 2, 0, A.TAU);
          ctx.fill();
        }
      }
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.phase !== 'play') return;
      if (x < 120 || x > 640) return;
      for (var i = 0; i < 5; i++) {
        var wy = WIRE_Y + (i - 2) * GAP;
        if (Math.abs(y - wy) < 24) {
          cutWire(i);
          return;
        }
      }
    }
  });
})();
