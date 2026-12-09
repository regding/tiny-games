/* 085 · FEEDBACK LOOP / 反馈回路 — tune one oscillator to the ghost wave, five rounds by ear and eye. */
(function () {
  'use strict';
  var A = Arcade, P = {};
  var ROUNDS = 5;

  function fOf(v) { return 120 * Math.pow(5.5, A.clamp(v, 0, 1)); }

  function cents(a, b) { return Math.abs(1200 * Math.log(a / b) / Math.LN2); }

  function geo() {
    return {
      x0: A.W * 0.145, x1: A.W * 0.855,
      cy: A.H * 0.4, amp: A.H * 0.085,
      sy: A.H * 0.71,
      bx: A.W / 2, by: A.H * 0.83, bw: A.W * 0.29, bh: A.H * 0.072
    };
  }

  function startRound() {
    P.targetFreq = A.rand(155, 545);
    P.targetVal = A.clamp(Math.log(P.targetFreq / 120) / Math.log(5.5), 0.03, 0.97);
    P.value = A.clamp(P.targetVal + (A.chance(0.5) ? -1 : 1) * A.rand(0.2, 0.34), 0.02, 0.98);
    P.freq = fOf(P.value);
    P.phase = 'tune';
    P.phaseT = 25;
    P.needTone = true;
    P.toneVal = -1;
    P.toneT = 0.3;
  }

  function confirm() {
    if (P.phase !== 'tune') return;
    var err = Math.round(cents(P.freq, P.targetFreq));
    P.scores.push(err);
    P.total += err;
    P.lastErr = err;
    P.phase = 'result';
    P.phaseT = 1.8;
    A.setScore(P.total);
    A.setInfo('ROUND ' + Math.min(P.round, ROUNDS) + '/' + ROUNDS + ' · ERROR ' + P.total);
    if (err < 30) { A.sfx('win'); }
    else if (err < 120) { A.sfx('coin'); }
    else { A.sfx('thud'); }
  }

  function next() {
    if (P.round >= ROUNDS) {
      A.win({ score: P.total, message: '五轮总误差 ' + P.total + ' 音分（平均 ' + Math.round(P.total / ROUNDS) + '）。' });
      return;
    }
    P.round++;
    startRound();
    A.setInfo('ROUND ' + P.round + '/' + ROUNDS);
  }

  A.create({
    scoreLabel: 'ERROR', scoreMode: 'low',
    init: function () {
      P.round = 1; P.scores = []; P.total = 0; P.lastErr = 0;
      P.drag = false;
      startRound();
      A.setScore(0); A.setInfo('ROUND 1/' + ROUNDS);
    },
    update: function (dt) {
      var g = geo();
      if (P.phase === 'tune') {
        P.phaseT -= dt;
        if (P.phaseT <= 0) { confirm(); return; }
        if (A.keys.ArrowLeft || A.keys.KeyA) P.value = A.clamp(P.value - dt * 0.27, 0, 1);
        if (A.keys.ArrowRight || A.keys.KeyD) P.value = A.clamp(P.value + dt * 0.27, 0, 1);
        P.freq = fOf(P.value);
        P.toneT -= dt;
        if (P.toneT <= 0 && (P.needTone || Math.abs(P.value - P.toneVal) > 0.002)) {
          P.toneVal = P.value; P.needTone = false; P.toneT = 0.16;
          A.audio.tone(P.freq, 0.13, { type: 'sine', gain: 0.045 });
          if (cents(P.freq, P.targetFreq) < 45) A.audio.tone(P.freq * 1.5, 0.11, { type: 'sine', gain: 0.02, delay: 0.02 });
        }
      } else if (P.phase === 'result') {
        P.phaseT -= dt;
        if (P.phaseT <= 0) next();
      }
    },
    draw: function (ctx, clock) {
      var W = A.W, H = A.H, accent = A.meta.accent, g = geo();
      var bg = ctx.createRadialGradient(W / 2, H * 0.38, 30, W / 2, H / 2, W * 0.72);
      bg.addColorStop(0, 'rgba(45,36,10,0.9)');
      bg.addColorStop(0.62, '#0a0906');
      bg.addColorStop(1, '#030407');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

      // round pips
      for (var i = 0; i < ROUNDS; i++) {
        var px = W / 2 - (ROUNDS - 1) * 14 + i * 28;
        ctx.beginPath(); ctx.arc(px, A.H * 0.075, 4.5, 0, A.TAU);
        if (i < P.scores.length) { ctx.fillStyle = 'rgba(255,209,102,0.85)'; ctx.fill(); }
        else if (i === P.round - 1) {
          ctx.strokeStyle = 'rgba(255,240,200,0.9)'; ctx.lineWidth = 1.5; ctx.stroke();
        } else { ctx.fillStyle = 'rgba(255,209,102,0.16)'; ctx.fill(); }
      }

      // waves
      ctx.lineCap = 'round';
      function wave(freq, phase, col, width, dash) {
        ctx.strokeStyle = col; ctx.lineWidth = width;
        if (dash) ctx.setLineDash(dash);
        ctx.beginPath();
        for (var x = g.x0; x <= g.x1; x += 3) {
          var y = g.cy + Math.sin((x - g.x0) / (g.x1 - g.x0) * (freq / 88) * A.TAU + phase) * g.amp;
          if (x === g.x0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke(); ctx.setLineDash([]);
      }
      wave(P.targetFreq, clock * 1.6, 'rgba(255,209,102,0.22)', 2.5, [5, 9]);
      var close = cents(P.freq, P.targetFreq) < 30;
      ctx.save();
      if (close) { ctx.shadowColor = accent; ctx.shadowBlur = 18; }
      wave(P.freq, clock * 1.6, 'rgba(255,240,200,0.92)', 2.6);
      ctx.restore();

      // centre line + labels
      ctx.strokeStyle = 'rgba(255,209,102,0.09)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(g.x0, g.cy); ctx.lineTo(g.x1, g.cy); ctx.stroke();
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255,209,102,0.35)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TARGET', g.x0, g.cy - g.amp - 18);
      ctx.fillStyle = 'rgba(255,240,200,0.7)';
      ctx.fillText('YOURS · ' + Math.round(P.freq) + 'Hz', g.x0, g.cy + g.amp + 20);

      // slider
      ctx.strokeStyle = 'rgba(255,209,102,0.22)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(g.x0, g.sy); ctx.lineTo(g.x1, g.sy); ctx.stroke();
      for (var tk = 0; tk <= 10; tk++) {
        var tx = g.x0 + (g.x1 - g.x0) * tk / 10;
        ctx.strokeStyle = 'rgba(255,209,102,0.16)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(tx, g.sy - 9); ctx.lineTo(tx, g.sy + 9); ctx.stroke();
      }
      if (P.phase === 'result') {
        var tvx = g.x0 + (g.x1 - g.x0) * P.targetVal;
        ctx.strokeStyle = 'rgba(255,209,102,0.85)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(tvx, g.sy - 18); ctx.lineTo(tvx, g.sy + 18); ctx.stroke();
      }
      var vx = g.x0 + (g.x1 - g.x0) * P.value;
      ctx.save(); ctx.shadowColor = accent; ctx.shadowBlur = 16;
      ctx.fillStyle = '#fff4d6';
      ctx.beginPath(); ctx.arc(vx, g.sy, 13, 0, A.TAU); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,240,200,0.55)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(vx, g.sy, 18, 0, A.TAU); ctx.stroke();

      // confirm button
      ctx.fillStyle = P.phase === 'tune' ? 'rgba(255,209,102,0.14)' : 'rgba(255,209,102,0.05)';
      ctx.strokeStyle = 'rgba(255,209,102,' + (0.65 + Math.sin(clock * 3) * 0.1) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath();
      var bx = g.bx - g.bw / 2, by = g.by - g.bh / 2;
      ctx.rect(bx, by, g.bw, g.bh);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,245,215,0.92)';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '600 13px "Cascadia Code", Consolas, monospace';
      ctx.fillText(P.phase === 'tune' ? 'CONFIRM PITCH' : 'LOCKED', g.bx, g.by);

      // readouts
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255,225,160,0.7)';
      ctx.font = '600 12px "Cascadia Code", Consolas, monospace';
      ctx.fillText('ROUND ' + Math.min(P.round, ROUNDS) + ' / ' + ROUNDS, A.W * 0.145, A.H * 0.14);
      ctx.textAlign = 'right';
      ctx.fillStyle = P.phaseT < 5 && P.phase === 'tune' ? 'rgba(255,120,100,0.9)' : 'rgba(255,225,160,0.55)';
      ctx.fillText(Math.max(0, P.phaseT).toFixed(1) + 's', A.W * 0.855, A.H * 0.14);

      ctx.textAlign = 'center';
      if (P.phase === 'result') {
        ctx.fillStyle = 'rgba(255,245,215,0.95)';
        ctx.font = '600 24px "Cascadia Code", Consolas, monospace';
        ctx.fillText('ERROR ' + P.lastErr + '¢', W / 2, A.H * 0.2);
        ctx.fillStyle = 'rgba(255,225,160,0.5)';
        ctx.font = '10px "Cascadia Code", Consolas, monospace';
        ctx.fillText('TARGET ' + Math.round(P.targetFreq) + 'Hz · TOTAL ' + P.total + '¢', W / 2, A.H * 0.245);
      } else {
        ctx.fillStyle = 'rgba(255,225,160,0.35)';
        ctx.font = '9px "Cascadia Code", Consolas, monospace';
        ctx.fillText('DRAG THE SLIDER · TAP CONFIRM WHEN THE WAVES ALIGN', W / 2, H - 22);
        ctx.fillStyle = 'rgba(255,225,160,0.18)';
        ctx.fillText('SAME WAVE = HARMONY', W / 2, H - 44);
      }
    },
    onPointerDown: function (x, y) {
      var g = geo();
      if (Math.abs(x - g.bx) < g.bw / 2 && Math.abs(y - g.by) < g.bh / 2) { confirm(); return; }
      if (y > g.sy - 42 && y < g.sy + 42) { P.drag = true; P.value = A.clamp((x - g.x0) / (g.x1 - g.x0), 0, 1); }
    },
    onPointerMove: function (x) {
      if (!P.drag) return;
      var g = geo();
      P.value = A.clamp((x - g.x0) / (g.x1 - g.x0), 0, 1);
    },
    onPointerUp: function () { P.drag = false; },
    onKey: function (code, down) {
      if (down && (code === 'Space' || code === 'Enter')) confirm();
    }
  });
})();
