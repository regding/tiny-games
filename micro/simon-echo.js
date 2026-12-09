/* 011 · SIMON ECHO / 回声序列 — repeat the growing light sequence. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var PADS = [
    { x: 480, y: 148, color: '#4dd6ff', freq: 330 },
    { x: 652, y: 300, color: '#ff6ec7', freq: 440 },
    { x: 480, y: 452, color: '#ffd166', freq: 550 },
    { x: 308, y: 300, color: '#5ef2a0', freq: 660 }
  ];

  function tone(i) {
    A.audio.tone(PADS[i].freq, 0.32, { type: 'sine', gain: 0.06 });
  }

  function startShow() {
    P.phase = 'show';
    P.showIndex = 0;
    P.showTimer = 0.45;
    P.lit = -1;
    P.inputIndex = 0;
    A.setInfo('WATCH · LENGTH ' + P.seq.length);
  }

  function tapPad(i) {
    if (A.state !== 'playing' || P.phase !== 'input') return;
    P.pressFx[i] = 1;
    tone(i);
    if (P.seq[P.inputIndex] !== i) {
      P.flash = 1;
      A.shake(14);
      A.sfx('fail');
      A.buzz(60);
      A.over({
        score: Math.max(0, P.seq.length - 1),
        message: '序列在第 ' + (P.inputIndex + 1) + ' 个音断掉了。'
      });
      return;
    }
    P.inputIndex++;
    if (P.inputIndex >= P.seq.length) {
      P.score = P.seq.length;
      A.setScore(P.score);
      A.sfx('coin');
      A.buzz(12);
      A.burst(480, 300, 18, '180,240,255', { speed: 4, life: 0.6 });
      P.phase = 'gap';
      P.gapT = 0.8;
      P.lit = -1;
      A.setInfo('CLEARED · LENGTH ' + P.seq.length);
    }
  }

  A.create({
    scoreLabel: 'LENGTH',
    init: function () {
      P.seq = [A.randInt(3)];
      P.score = 0;
      P.phase = 'show';
      P.showIndex = 0;
      P.showTimer = 0.7;
      P.lit = -1;
      P.inputIndex = 0;
      P.gapT = 0;
      P.flash = 0;
      P.pressFx = [0, 0, 0, 0];
      A.setScore(0);
      A.setInfo('WATCH · LENGTH 1');
    },
    update: function (dt) {
      P.flash = Math.max(0, P.flash - dt * 3);
      for (var f = 0; f < 4; f++) P.pressFx[f] = Math.max(0, P.pressFx[f] - dt * 4);

      if (P.phase === 'show') {
        P.showTimer -= dt;
        if (P.lit >= 0) {
          if (P.showTimer <= 0) {
            P.lit = -1;
            P.showTimer = 0.15;
          }
        } else if (P.showTimer <= 0) {
          if (P.showIndex < P.seq.length) {
            P.lit = P.seq[P.showIndex++];
            P.showTimer = Math.max(0.26, 0.46 - P.seq.length * 0.012);
            tone(P.lit);
          } else {
            P.phase = 'input';
            P.inputIndex = 0;
            P.lit = -1;
            A.setInfo('REPEAT · LENGTH ' + P.seq.length);
          }
        }
      } else if (P.phase === 'gap') {
        P.gapT -= dt;
        if (P.gapT <= 0) {
          P.seq.push(A.randInt(3));
          startShow();
        }
      }
    },
    draw: function (ctx, clock) {
      var bg = ctx.createRadialGradient(480, 300, 30, 480, 300, 560);
      bg.addColorStop(0, 'rgba(10, 24, 40, 0.9)');
      bg.addColorStop(0.65, '#05080f');
      bg.addColorStop(1, '#03050a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 960, 600);

      // connecting lines
      ctx.strokeStyle = 'rgba(120, 220, 255, 0.06)';
      ctx.lineWidth = 1;
      for (var l = 0; l < 4; l++) {
        ctx.beginPath();
        ctx.moveTo(480, 300);
        ctx.lineTo(PADS[l].x, PADS[l].y);
        ctx.stroke();
      }

      for (var i = 0; i < 4; i++) {
        var p = PADS[i];
        var active = P.lit === i;
        var press = P.pressFx[i];
        ctx.save();
        if (active || press > 0) {
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 28 + press * 20;
        }
        ctx.fillStyle = p.color;
        ctx.globalAlpha = active ? 1 : 0.14 + press * 0.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 66, 0, A.TAU);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = active ? 3 : 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 66, 0, A.TAU);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = active ? 'rgba(0,0,0,0.45)' : 'rgba(255,255,255,0.25)';
        ctx.font = '10px "Cascadia Code", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(i + 1), p.x, p.y);
      }

      // centre status
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(220, 250, 255, 0.85)';
      ctx.font = '600 34px "Cascadia Code", Consolas, monospace';
      ctx.fillText(String(P.seq.length), 480, 286);
      ctx.fillStyle = P.phase === 'input' ? 'rgba(140, 255, 220, 0.7)' : 'rgba(120, 200, 240, 0.4)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText(P.phase === 'input' ? 'REPEAT' : P.phase === 'show' ? 'WATCH' : 'NEXT', 480, 318);

      // progress
      for (var d = 0; d < P.seq.length; d++) {
        var on = P.phase === 'input' && d < P.inputIndex;
        ctx.fillStyle = on ? 'rgba(140, 255, 220, 0.8)' : 'rgba(255,255,255,0.10)';
        ctx.beginPath();
        ctx.arc(480 + (d - (P.seq.length - 1) / 2) * 15, 372, 3, 0, A.TAU);
        ctx.fill();
      }

      ctx.fillStyle = 'rgba(120, 200, 240, 0.28)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TAP THE PADS IN ORDER · 1 2 3 4', 480, 548);

      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 40, 80, ' + (P.flash * 0.16) + ')';
        ctx.fillRect(0, 0, 960, 600);
      }
      ctx.textBaseline = 'alphabetic';
    },
    onKey: function (code, down) {
      if (!down) return;
      var n = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 }[code];
      if (n !== undefined) tapPad(n);
    },
    onPointerDown: function (x, y) {
      for (var i = 0; i < 4; i++) {
        if (A.dist(x, y, PADS[i].x, PADS[i].y) <= 78) {
          tapPad(i);
          return;
        }
      }
    }
  });
})();
