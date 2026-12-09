/* 054 · CHAIN REACTION / 连锁机关 — tap the contraption in track order to run the machine. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var MAX_MISTAKES = 5;
  var MACHINES = [
    {
      parts: ['lever', 'ball', 'gear', 'fan', 'lamp'],
      pos: [[210, 390], [330, 300], [450, 390], [570, 300], [690, 390]],
      seq: [0, 1, 2, 3, 4]
    },
    {
      parts: ['magnet', 'spring', 'ball', 'piston', 'gear', 'lamp'],
      pos: [[160, 420], [290, 300], [420, 420], [550, 300], [680, 420], [800, 320]],
      seq: [0, 2, 1, 3, 5, 4]
    },
    {
      parts: ['fan', 'lever', 'magnet', 'ball', 'spring', 'piston', 'lamp'],
      pos: [[150, 430], [270, 300], [390, 430], [510, 300], [630, 430], [750, 300], [750, 170]],
      seq: [0, 1, 3, 2, 4, 5, 6]
    }
  ];

  function machine() { return MACHINES[P.machine]; }

  function resetChain() {
    P.step = 0;
    P.animT = 0;
    P.ball = null;
  }

  function trigger(i) {
    var m = machine();
    if (i === m.seq[P.step]) {
      var from = P.step > 0 ? m.pos[m.seq[P.step - 1]] : [110, 470];
      P.ball = { x: from[0], y: from[1], tx: m.pos[i][0], ty: m.pos[i][1], t: 0 };
      P.animT = 0.3;
      P.step++;
      P.flash = 0.5;
      A.sfx(P.step === m.seq.length ? 'power' : 'tick');
      A.buzz(8);
      A.burst(m.pos[i][0], m.pos[i][1], 12, '94,242,192', { speed: 3, life: 0.5, size: 2.5 });
      if (P.step >= m.seq.length) {
        P.machineDone = 1.1;
        A.sfx('coin');
        A.shake(5);
        A.burst(m.pos[i][0], m.pos[i][1], 28, '94,242,192', { speed: 5, life: 0.8, size: 3 });
      }
      A.setInfo('MACHINE ' + (P.machine + 1) + '/3 · MISTAKES ' + P.mistakes + '/' + MAX_MISTAKES);
    } else {
      P.mistakes++;
      P.flash = 1;
      A.setScore(P.mistakes);
      A.shake(10);
      A.sfx('hit');
      A.buzz(40);
      resetChain();
      A.setInfo('MACHINE ' + (P.machine + 1) + '/3 · MISTAKES ' + P.mistakes + '/' + MAX_MISTAKES);
      if (P.mistakes >= MAX_MISTAKES) {
        A.over({ score: P.mistakes, message: '机关卡死 ' + MAX_MISTAKES + ' 次，连锁停了。' });
      }
    }
  }

  A.create({
    scoreLabel: 'MISTAKES',
    scoreMode: 'low',
    init: function () {
      P.machine = 0;
      P.mistakes = 0;
      P.step = 0;
      P.animT = 0;
      P.ball = null;
      P.flash = 0;
      P.machineDone = 0;
      P.pulse = 0;
      A.setScore(0);
      A.setInfo('MACHINE 1/3 · MISTAKES 0/' + MAX_MISTAKES);
    },
    update: function (dt) {
      P.flash = Math.max(0, P.flash - dt * 3);
      P.animT = Math.max(0, P.animT - dt);
      P.pulse += dt;
      if (P.ball) {
        P.ball.t = Math.min(1, P.ball.t + dt / 0.3);
        P.ball.x = A.lerp(P.ball.x, P.ball.tx, Math.min(1, dt * 14 + 0.05));
        P.ball.y = A.lerp(P.ball.y, P.ball.ty, Math.min(1, dt * 14 + 0.05));
        if (P.ball.t >= 1) P.ball = null;
      }
      if (P.machineDone > 0) {
        P.machineDone -= dt;
        if (P.machineDone <= 0) {
          P.machineDone = 0;
          P.machine++;
          if (P.machine >= MACHINES.length) {
            A.win({ score: P.mistakes, message: '三台机关全部联动，失误 ' + P.mistakes + ' 次。' });
          } else {
            resetChain();
            A.sfx('power');
            A.setInfo('MACHINE ' + (P.machine + 1) + '/3 · MISTAKES ' + P.mistakes + '/' + MAX_MISTAKES);
          }
        }
      }
    },
    draw: function (ctx, clock) {
      var ac = A.meta.accent;
      var bg = ctx.createRadialGradient(A.W / 2, 300, 30, A.W / 2, 300, 560);
      bg.addColorStop(0, 'rgba(6, 34, 30, 0.95)');
      bg.addColorStop(0.7, '#05090c');
      bg.addColorStop(1, '#03060a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, A.W, A.H);

      var m = MACHINES[Math.min(P.machine, MACHINES.length - 1)];
      var done = P.machineDone > 0;

      ctx.strokeStyle = 'rgba(94, 242, 192, 0.10)';
      ctx.lineWidth = 1;
      for (var gx = 60; gx < A.W; gx += 60) {
        ctx.beginPath(); ctx.moveTo(gx, 100); ctx.lineTo(gx, 540); ctx.stroke();
      }

      // start handle
      ctx.strokeStyle = 'rgba(94, 242, 192, 0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(70, 470); ctx.lineTo(110, 470); ctx.stroke();
      ctx.fillStyle = 'rgba(94, 242, 192, 0.25)';
      ctx.beginPath(); ctx.arc(64, 470, 10, 0, A.TAU); ctx.fill();
      ctx.fillStyle = 'rgba(180, 255, 230, 0.55)';
      ctx.font = '8px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('START', 92, 496);

      // tracks
      for (var k = 0; k < m.seq.length - 1; k++) {
        var a = m.pos[m.seq[k]], b = m.pos[m.seq[k + 1]];
        var hot = k < P.step - 1 || done;
        ctx.save();
        ctx.setLineDash([5, 7]);
        ctx.strokeStyle = hot ? 'rgba(94, 242, 192, 0.7)' : 'rgba(94, 242, 192, 0.16)';
        ctx.lineWidth = hot ? 2.4 : 1.4;
        if (hot) { ctx.shadowColor = ac; ctx.shadowBlur = 7; }
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
        ctx.restore();
      }
      // start to first
      if (m.seq.length) {
        var f = m.pos[m.seq[0]];
        ctx.setLineDash([5, 7]);
        ctx.strokeStyle = 'rgba(94, 242, 192, 0.14)';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(110, 470); ctx.lineTo(f[0], f[1]); ctx.stroke();
        ctx.setLineDash([]);
      }

      // parts
      for (var i = 0; i < m.parts.length; i++) {
        var p = m.pos[i];
        var lit = false;
        for (var s = 0; s < P.step; s++) if (m.seq[s] === i) lit = true;
        var next = !done && P.step < m.seq.length && m.seq[P.step] === i;
        drawPart(ctx, p[0], p[1], m.parts[i], lit || done, next && P.pulse, clock);
      }

      // ball
      if (P.ball) {
        ctx.save();
        ctx.shadowColor = ac;
        ctx.shadowBlur = 24;
        ctx.fillStyle = '#effff9';
        ctx.beginPath();
        ctx.arc(P.ball.x, P.ball.y, 8, 0, A.TAU);
        ctx.fill();
        ctx.restore();
      }

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(220, 255, 244, 0.94)';
      ctx.font = '600 20px "Cascadia Code", Consolas, monospace';
      ctx.fillText('CHAIN REACTION', A.W / 2, 34);
      ctx.fillStyle = 'rgba(94, 242, 192, 0.45)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TAP THE MECHANISMS IN TRACK ORDER · A WRONG TAP RESETS THE CHAIN', A.W / 2, 56);

      ctx.fillStyle = 'rgba(150, 240, 215, 0.6)';
      ctx.font = '10px "Cascadia Code", Consolas, monospace';
      ctx.fillText('MACHINE ' + (Math.min(P.machine, 2) + 1) + ' / 3   ·   STEP ' + P.step + '/' + m.seq.length + '   ·   MISTAKES ' + P.mistakes + '/' + MAX_MISTAKES, A.W / 2, 578);
      ctx.textBaseline = 'alphabetic';

      if (done) {
        ctx.fillStyle = 'rgba(94, 242, 192, 0.10)';
        ctx.fillRect(0, 0, A.W, A.H);
        ctx.fillStyle = 'rgba(225, 255, 246, 0.95)';
        ctx.font = '600 24px "Cascadia Code", Consolas, monospace';
        ctx.fillText('MACHINE ONLINE', A.W / 2, 150);
      }
      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 70, 90,' + (P.flash * 0.12) + ')';
        ctx.fillRect(0, 0, A.W, A.H);
      }
    },
    onPointerDown: function (x, y) {
      if (P.machineDone > 0 || P.animT > 0) return;
      var m = machine();
      for (var i = 0; i < m.pos.length; i++) {
        if (A.dist(x, y, m.pos[i][0], m.pos[i][1]) < 38) {
          trigger(i);
          return;
        }
      }
    }
  });

  function drawPart(ctx, x, y, type, lit, pulse, clock) {
    var on = lit ? 1 : 0.22;
    ctx.save();
    ctx.translate(x, y);
    if (lit) { ctx.shadowColor = A.meta.accent; ctx.shadowBlur = 18; }
    ctx.fillStyle = 'rgba(8, 24, 22, 0.95)';
    ctx.strokeStyle = lit ? 'rgba(160, 255, 225, 0.95)' : 'rgba(94, 242, 192, ' + (0.35 + (pulse ? Math.sin(pulse * 6) * 0.12 : 0)) + ')';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-31, -31, 62, 62, 12); ctx.fill(); ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = 'rgba(94, 242, 192, ' + on + ')';
    ctx.fillStyle = 'rgba(94, 242, 192, ' + (lit ? 0.85 : 0.28) + ')';
    ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    if (type === 'lever') {
      ctx.beginPath(); ctx.moveTo(-16, 14); ctx.lineTo(12, -14); ctx.stroke();
      ctx.beginPath(); ctx.arc(12, -14, 5, 0, A.TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-16, 14); ctx.lineTo(-16, 4); ctx.stroke();
    } else if (type === 'ball') {
      ctx.beginPath(); ctx.arc(0, 0, 13, 0, A.TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,' + (0.6 * on + 0.1) + ')';
      ctx.beginPath(); ctx.arc(-4, -4, 4, 0, A.TAU); ctx.fill();
    } else if (type === 'gear') {
      ctx.beginPath(); ctx.arc(0, 0, 13, 0, A.TAU); ctx.stroke();
      for (var i = 0; i < 8; i++) {
        var a = i * A.TAU / 8;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * 15, Math.sin(a) * 15); ctx.lineTo(Math.cos(a) * 20, Math.sin(a) * 20); ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(0, 0, 4, 0, A.TAU); ctx.fill();
    } else if (type === 'fan') {
      for (var f = 0; f < 3; f++) {
        var fa = f * A.TAU / 3 + clock * 0.8;
        ctx.beginPath(); ctx.ellipse(Math.cos(fa) * 9, Math.sin(fa) * 9, 8, 4, fa, 0, A.TAU); ctx.fill();
      }
      ctx.beginPath(); ctx.arc(0, 0, 4, 0, A.TAU); ctx.fill();
    } else if (type === 'lamp') {
      ctx.beginPath(); ctx.arc(0, -2, 11, 0, A.TAU); ctx.fill();
      ctx.fillRect(-5, 9, 10, 5);
      ctx.strokeStyle = 'rgba(255, 255, 230, ' + (lit ? 0.8 : 0.2) + ')';
      ctx.lineWidth = 1.6;
      for (var r = 0; r < 4; r++) {
        var ra = r * Math.PI / 2 + Math.PI / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ra) * 15, -2 + Math.sin(ra) * 15);
        ctx.lineTo(Math.cos(ra) * 20, -2 + Math.sin(ra) * 20); ctx.stroke();
      }
    } else if (type === 'magnet') {
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(0, 2, 12, Math.PI, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-12, 2); ctx.lineTo(-12, 15); ctx.moveTo(12, 2); ctx.lineTo(12, 15); ctx.stroke();
      ctx.fillStyle = 'rgba(255, 120, 140, ' + on + ')';
      ctx.fillRect(-16, 13, 8, 5); ctx.fillRect(8, 13, 8, 5);
    } else if (type === 'spring') {
      ctx.beginPath(); ctx.moveTo(-14, 14);
      for (var s = 0; s < 5; s++) ctx.lineTo(s % 2 ? -14 : 14, 10 - s * 5);
      ctx.lineTo(-14, -14); ctx.stroke();
    } else if (type === 'piston') {
      ctx.strokeRect(-15, 2, 30, 16);
      ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, -16); ctx.stroke();
      ctx.fillRect(-7, -20, 14, 6);
    }
    ctx.restore();
  }
})();
