/* 007 · STROOP RUSH / 色彩骗局 — tap the ink colour, not the word. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var COLORS = [
    { name: '红', hex: '#ff5c6c' },
    { name: '蓝', hex: '#4da3ff' },
    { name: '黄', hex: '#ffd166' },
    { name: '绿', hex: '#5ef2a0' },
    { name: '紫', hex: '#b28dff' }
  ];

  function newRound() {
    P.phase = 'play';
    P.ink = A.randInt(COLORS.length - 1);
    do {
      P.word = A.randInt(COLORS.length - 1);
    } while (P.word === P.ink && A.chance(0.72));
    P.maxT = Math.max(0.85, 2.35 - P.score * 0.055);
    P.timer = P.maxT;
    P.chosen = -1;
  }

  function refreshInfo() {
    A.setInfo('LIVES ' + new Array(P.lives + 1).join('♥'));
  }

  function wrong(message) {
    P.lives--;
    P.flash = 1;
    P.feedback = 0.45;
    P.feedbackGood = false;
    P.phase = 'feedback';
    P.badText = message;
    A.shake(9);
    A.sfx('hit');
    A.buzz(24);
    if (P.lives <= 0) {
      A.over({ score: P.score, message: message });
      return;
    }
    refreshInfo();
  }

  function answered(index) {
    if (P.phase !== 'play') return;
    P.chosen = index;
    if (index === P.ink) {
      P.score++;
      A.setScore(P.score);
      P.feedback = 0.18;
      P.feedbackGood = true;
      P.phase = 'feedback';
      A.sfx('coin');
      A.buzz(8);
      A.burst(96 + index * 192, 500, 14, '255,255,255', { speed: 3.5, life: 0.45 });
    } else {
      wrong('那是「' + COLORS[index].name + '」，不是墨水的颜色。');
    }
  }

  A.create({
    scoreLabel: 'CORRECT',
    init: function () {
      P.score = 0;
      P.lives = 3;
      P.flash = 0;
      P.feedback = 0;
      P.feedbackGood = false;
      P.badText = '';
      newRound();
      A.setScore(0);
      refreshInfo();
    },
    update: function (dt) {
      P.flash = Math.max(0, P.flash - dt * 3.2);
      if (P.phase === 'play') {
        P.timer -= dt;
        if (P.timer <= 0) wrong('犹豫也是一种答案。');
      } else {
        P.feedback -= dt;
        if (P.feedback <= 0) newRound();
      }
    },
    draw: function (ctx, clock) {
      var ink = COLORS[P.ink];
      var bg = ctx.createRadialGradient(480, 280, 20, 480, 280, 560);
      bg.addColorStop(0, 'rgba(28, 14, 10, 0.9)');
      bg.addColorStop(0.65, '#07080c');
      bg.addColorStop(1, '#04060a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 960, 600);

      // timer bar
      var frac = A.clamp(P.timer / P.maxT, 0, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(180, 92, 600, 4);
      ctx.fillStyle = frac > 0.35 ? 'rgba(255, 210, 150, 0.62)' : 'rgba(255, 90, 90, 0.9)';
      ctx.fillRect(180, 92, 600 * frac, 4);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.fillStyle = 'rgba(255, 225, 200, 0.34)';
      ctx.font = '10px "Cascadia Code", Consolas, monospace';
      ctx.fillText('READ THE INK · IGNORE THE WORD', 480, 150);

      // the stroop word
      ctx.save();
      ctx.shadowColor = ink.hex;
      ctx.shadowBlur = 34;
      ctx.fillStyle = ink.hex;
      ctx.font = '700 150px "PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif';
      ctx.fillText(COLORS[P.word].name, 480, 300);
      ctx.restore();

      // hint
      ctx.fillStyle = 'rgba(255, 240, 230, 0.26)';
      ctx.font = '11px "Cascadia Code", Consolas, monospace';
      ctx.fillText('只看颜色，不要读字', 480, 390);

      // colour buttons
      for (var i = 0; i < COLORS.length; i++) {
        var x = 96 + i * 192;
        var y = 500;
        var c = COLORS[i];
        var active = i === P.chosen;
        ctx.save();
        if (active) { ctx.shadowColor = c.hex; ctx.shadowBlur = 30; }
        ctx.fillStyle = c.hex;
        ctx.globalAlpha = active ? 1 : 0.82;
        ctx.beginPath();
        ctx.arc(x, y, 40, 0, A.TAU);
        ctx.fill();
        ctx.restore();
        ctx.strokeStyle = 'rgba(0,0,0,0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 40, 0, A.TAU);
        ctx.stroke();

        ctx.fillStyle = 'rgba(240, 250, 255, 0.8)';
        ctx.font = '11px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillText(c.name, x, y + 66);
        ctx.fillStyle = 'rgba(160, 200, 220, 0.3)';
        ctx.font = '8px "Cascadia Code", Consolas, monospace';
        ctx.fillText(String(i + 1), x, y + 82);
      }

      // lives are shown in the HUD; keep the playfield clean
      if (P.phase === 'feedback') {
        ctx.fillStyle = P.feedbackGood ? 'rgba(94, 242, 160, ' + (P.feedback * 0.6) + ')' : 'rgba(255, 70, 90, ' + (P.feedback * 0.6) + ')';
        ctx.font = '10px "Cascadia Code", Consolas, monospace';
        ctx.fillText(P.feedbackGood ? '+1' : '✕', 480, 220);
      }

      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 30, 60, ' + (P.flash * 0.15) + ')';
        ctx.fillRect(0, 0, 960, 600);
      }
      ctx.fillStyle = 'rgba(255, 200, 170, 0.2)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('CLICK THE COLOUR OF THE INK', 480, 46);
      ctx.textBaseline = 'alphabetic';
    },
    onKey: function (code, down) {
      if (!down) return;
      var n = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4 }[code];
      if (n !== undefined) answered(n);
    },
    onPointerDown: function (x, y) {
      if (y < 430) return;
      var i = A.clamp(Math.floor(x / 192), 0, 4);
      answered(i);
    }
  });
})();
