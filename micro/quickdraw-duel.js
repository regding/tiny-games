/* 005 · QUICKDRAW / 拔枪对决 — wait for DRAW, then beat the opponent's draw. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};

  function lose(message) {
    P.flash = 1;
    A.shake(14);
    A.sfx('fail');
    A.buzz(50);
    A.over({ score: P.wins, message: message });
  }

  function nextRound() {
    P.phase = 'wait';
    P.waitT = A.rand(1.1, 3.1);
    P.drawT = 0;
    P.reaction = 0;
    A.setInfo('ROUND ' + (P.wins + 1) + ' · OPPONENT ' + Math.round(P.opponent * 1000) + 'ms');
  }

  function attempt() {
    if (A.state !== 'playing') return;
    if (P.phase === 'wait') {
      lose('你抢跑了。枪声比信号更早。');
      return;
    }
    if (P.phase === 'draw') {
      var r = P.drawT;
      if (r <= P.opponent) {
        P.wins++;
        P.reaction = r;
        P.score = P.wins;
        A.setScore(P.wins);
        P.opponent = Math.max(0.135, P.opponent - 0.016);
        P.phase = 'result';
        P.resultT = 1.0;
        P.flash = 1;
        A.sfx('laser');
        A.buzz(12);
        A.burst(330, 330, 16, '255,210,130', { speed: 5, life: 0.5 });
        A.setInfo('HIT · ' + Math.round(r * 1000) + 'ms');
      } else {
        lose('你比它慢了 ' + Math.round((r - P.opponent) * 1000) + ' 毫秒。');
      }
    }
  }

  A.create({
    scoreLabel: 'WINS',
    init: function () {
      P.wins = 0;
      P.score = 0;
      P.opponent = 0.32;
      P.phase = 'wait';
      P.waitT = A.rand(1.2, 3.0);
      P.drawT = 0;
      P.resultT = 0;
      P.flash = 0;
      P.reaction = 0;
      A.setScore(0);
      A.setInfo('ROUND 1 · OPPONENT 320ms');
    },
    update: function (dt) {
      P.flash = Math.max(0, P.flash - dt * 3.5);
      if (P.phase === 'wait') {
        P.waitT -= dt;
        if (P.waitT <= 0) {
          P.phase = 'draw';
          P.drawT = 0;
          A.sfx('power');
        }
      } else if (P.phase === 'draw') {
        P.drawT += dt;
        if (P.drawT >= P.opponent) {
          lose('它先拔出了枪。');
        }
      } else if (P.phase === 'result') {
        P.resultT -= dt;
        if (P.resultT <= 0) nextRound();
      }
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var bg = ctx.createLinearGradient(0, 0, 0, 600);
      bg.addColorStop(0, '#160d0a');
      bg.addColorStop(0.55, '#0b0708');
      bg.addColorStop(1, '#050405');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 960, 600);

      // moon
      ctx.fillStyle = 'rgba(255, 228, 180, 0.30)';
      ctx.beginPath();
      ctx.arc(760, 130, 70, 0, A.TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 244, 214, 0.26)';
      ctx.beginPath();
      ctx.arc(760, 130, 54, 0, A.TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(210, 180, 140, 0.12)';
      ctx.beginPath();
      ctx.arc(738, 112, 9, 0, A.TAU);
      ctx.arc(778, 150, 12, 0, A.TAU);
      ctx.fill();

      // horizon
      ctx.fillStyle = 'rgba(30, 18, 14, 0.8)';
      ctx.fillRect(0, 430, 960, 170);
      ctx.strokeStyle = 'rgba(255, 179, 71, 0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, 430);
      ctx.lineTo(960, 430);
      ctx.stroke();

      // duelists
      function figure(x, flip, tone) {
        ctx.save();
        ctx.translate(x, 0);
        ctx.scale(flip, 1);
        // body
        ctx.fillStyle = tone;
        ctx.fillRect(-16, 320, 32, 78);
        ctx.fillRect(-16, 398, 12, 34);
        ctx.fillRect(6, 398, 12, 34);
        // head
        ctx.beginPath();
        ctx.arc(0, 300, 20, 0, A.TAU);
        ctx.fill();
        // hat
        ctx.fillRect(-27, 278, 54, 5);
        ctx.fillRect(-13, 258, 26, 21);
        // gun arm + revolver
        ctx.fillRect(-2, 346, 34, 10);
        ctx.fillRect(30, 344, 18, 5);
        ctx.fillRect(38, 348, 4, 9);
        // belt
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(-18, 372, 36, 5);
        ctx.restore();
      }
      figure(300, 1, 'rgba(255, 220, 190, 0.62)');
      figure(660, -1, 'rgba(255, 90, 110, 0.66)');

      // shadows
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(300, 438, 46, 8, 0, 0, A.TAU);
      ctx.ellipse(660, 438, 46, 8, 0, 0, A.TAU);
      ctx.fill();

      // signal
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (P.phase === 'wait') {
        ctx.fillStyle = 'rgba(255, 215, 170, 0.28)';
        ctx.font = '10px "Cascadia Code", Consolas, monospace';
        ctx.fillText('H O L D . . .', 480, 190);
      } else if (P.phase === 'draw') {
        var pulse = 1 + Math.sin(clock * 30) * 0.03;
        ctx.save();
        ctx.translate(480, 190);
        ctx.scale(pulse, pulse);
        ctx.fillStyle = '#ffe3a8';
        ctx.shadowColor = accent;
        ctx.shadowBlur = 30;
        ctx.font = '700 78px "Cascadia Code", Consolas, monospace';
        ctx.fillText('DRAW!', 0, 0);
        ctx.restore();
      } else {
        ctx.fillStyle = 'rgba(180, 255, 210, 0.9)';
        ctx.font = '700 38px "Cascadia Code", Consolas, monospace';
        ctx.fillText('HIT · ' + Math.round(P.reaction * 1000) + 'ms', 480, 190);
      }

      // score
      ctx.fillStyle = 'rgba(255, 240, 220, 0.42)';
      ctx.font = '11px "Cascadia Code", Consolas, monospace';
      ctx.fillText('DUELS WON · ' + P.wins, 480, 350);

      if (P.phase === 'result') {
        ctx.strokeStyle = 'rgba(255, 240, 190, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(348, 346);
        ctx.lineTo(648, 330);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 240, 190, 0.9)';
        ctx.beginPath();
        ctx.arc(350, 346, 10, 0, A.TAU);
        ctx.fill();
      }

      ctx.fillStyle = 'rgba(255, 200, 150, ' + (0.24 + Math.sin(clock * 2.5) * 0.06) + ')';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TAP ON DRAW · NOT BEFORE', 480, 548);

      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 220, 150, ' + (P.flash * 0.14) + ')';
        ctx.fillRect(0, 0, 960, 600);
      }
      ctx.textBaseline = 'alphabetic';
    },
    onKey: function (code, down) {
      if (down && (code === 'Space' || code === 'Enter')) attempt();
    },
    onPointerDown: function () { attempt(); }
  });
})();
