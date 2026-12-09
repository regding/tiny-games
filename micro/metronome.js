/* 015 · METRONOME / 节拍器 — tap as the pendulum crosses the centre line. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};

  function rgbOf(hex) {
    hex = (hex || '#ff6ec7').replace('#', '');
    if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    var n = parseInt(hex, 16);
    return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255);
  }

  function tip() {
    var a = P.viewAngle;
    return {
      x: P.px + Math.sin(a) * P.len,
      y: P.py + Math.cos(a) * P.len
    };
  }

  function attempt() {
    if (A.state !== 'playing' || P.cd > 0) return;
    P.cd = 0.16;
    var interval = 60 / P.bpm;
    var frac = P.phase - Math.floor(P.phase);
    var id = Math.round(P.phase);
    var off = Math.min(frac, 1 - frac) * interval;
    if (id === P.hitBeat) return;

    if (off <= 0.055) {
      P.hitBeat = id;
      P.score++;
      P.bpm = Math.min(220, P.bpm + 2);
      P.flash = 1;
      P.msg = 'PERFECT';
      P.msgCol = '255, 235, 250';
      A.setScore(P.score);
      A.sfx('coin');
      A.buzz(10);
      var b = tip();
      A.burst(b.x, b.y, 18, rgbOf(A.meta.accent), { speed: 4, life: 0.6, size: 3 });
    } else if (off <= 0.12) {
      P.hitBeat = id;
      P.score++;
      P.bpm = Math.min(220, P.bpm + 2);
      P.flash = 0.6;
      P.msg = 'GOOD';
      P.msgCol = '180, 255, 230';
      A.setScore(P.score);
      A.sfx('pop');
      A.buzz(5);
    } else {
      P.misses++;
      P.flash = 1;
      P.msg = 'MISS';
      P.msgCol = '255, 90, 110';
      A.sfx('hit');
      A.buzz(40);
      A.shake(7);
      if (P.misses >= 3) {
        A.over({ score: P.score, message: '三次错过节拍，钟摆停了。' });
      }
    }
    P.msgT = 0.7;
    A.setInfo('BPM ' + P.bpm + ' · MISS ' + P.misses + '/3');
  }

  A.create({
    scoreLabel: 'BEATS',
    init: function () {
      P.px = A.W / 2;
      P.py = 126;
      P.len = 306;
      P.bpm = 100;
      P.phase = 0;
      P.lastBeat = 0;
      P.hitBeat = -1;
      P.score = 0;
      P.misses = 0;
      P.angle = 0;
      P.viewAngle = 0;
      P.flash = 0;
      P.msg = '';
      P.msgCol = '255,255,255';
      P.msgT = 0;
      P.cd = 0;
      P.beatFx = 0;
      A.setScore(0);
      A.setInfo('BPM 100 · MISS 0/3');
    },
    update: function (dt) {
      var interval = 60 / P.bpm;
      P.phase += dt / interval;
      P.angle = Math.sin(P.phase * Math.PI) * 0.9;
      P.viewAngle = P.angle;

      var b = Math.floor(P.phase);
      if (b !== P.lastBeat) {
        P.lastBeat = b;
        P.beatFx = 1;
        A.sfx('tick');
      }
      P.flash = Math.max(0, P.flash - dt * 2.8);
      P.msgT = Math.max(0, P.msgT - dt);
      P.cd = Math.max(0, P.cd - dt);
      P.beatFx = Math.max(0, P.beatFx - dt * 3.2);
    },
    draw: function (ctx, clock) {
      var ac = rgbOf(A.meta.accent);
      var bg = ctx.createRadialGradient(480, 300, 50, 480, 300, 560);
      bg.addColorStop(0, 'rgba(34, 10, 30, 0.95)');
      bg.addColorStop(0.6, '#08070e');
      bg.addColorStop(1, '#03050a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, A.W, A.H);

      var va = A.state === 'playing' ? P.angle : Math.sin(clock * 2) * 0.9;
      P.viewAngle = va;
      var b = tip();

      // swing arc
      ctx.strokeStyle = 'rgba(' + ac + ',0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(P.px, P.py, P.len, Math.PI / 2 - 0.9, Math.PI / 2 + 0.9);
      ctx.stroke();

      // centre strike line
      ctx.setLineDash([5, 9]);
      ctx.strokeStyle = 'rgba(255, 210, 240, 0.18)';
      ctx.beginPath();
      ctx.moveTo(P.px, P.py);
      ctx.lineTo(P.px, P.py + P.len + 40);
      ctx.stroke();
      ctx.setLineDash([]);

      // strike plate
      ctx.strokeStyle = 'rgba(' + ac + ',' + (0.5 + P.beatFx * 0.4) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(P.px, P.py + P.len + 12, 26 + P.beatFx * 16, 0, A.TAU);
      ctx.stroke();
      if (P.beatFx > 0) {
        ctx.strokeStyle = 'rgba(255, 230, 250, ' + (P.beatFx * 0.5) + ')';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(P.px, P.py + P.len + 12, 44 + (1 - P.beatFx) * 32, 0, A.TAU);
        ctx.stroke();
      }

      // pivot
      ctx.fillStyle = 'rgba(' + ac + ',0.85)';
      ctx.beginPath();
      ctx.arc(P.px, P.py, 7, 0, A.TAU);
      ctx.fill();

      // rod
      ctx.strokeStyle = 'rgba(255, 225, 245, 0.7)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(P.px, P.py);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      // heavy bob
      ctx.save();
      ctx.shadowColor = A.meta.accent;
      ctx.shadowBlur = 30;
      var g = ctx.createRadialGradient(b.x - 7, b.y - 9, 3, b.x, b.y, 32);
      g.addColorStop(0, '#fff0fa');
      g.addColorStop(0.45, 'rgba(255, 150, 220, 0.98)');
      g.addColorStop(1, 'rgba(' + ac + ',0.25)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 26, 0, A.TAU);
      ctx.fill();
      ctx.restore();

      // bpm readout
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 230, 250, 0.92)';
      ctx.font = '600 34px "Cascadia Code", Consolas, monospace';
      ctx.fillText(String(P.bpm), 62, 56);
      ctx.fillStyle = 'rgba(' + ac + ',0.45)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('BPM', 62, 82);

      // misses
      for (var m = 0; m < 3; m++) {
        ctx.fillStyle = m < 3 - P.misses ? 'rgba(' + ac + ',0.8)' : 'rgba(255,255,255,0.1)';
        ctx.beginPath();
        ctx.arc(842 + m * 20, 56, 5, 0, A.TAU);
        ctx.fill();
      }

      if (P.msgT > 0) {
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(' + P.msgCol + ',' + Math.min(1, P.msgT * 3) + ')';
        ctx.font = '600 22px "Cascadia Code", Consolas, monospace';
        ctx.fillText(P.msg, 480, 330);
      }

      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255, 200, 235, ' + (0.2 + Math.sin(clock * 3) * 0.05) + ')';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TAP ON THE CENTRE CROSSING · SPACE', 480, 580);
      ctx.textBaseline = 'alphabetic';

      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(' + (P.msg === 'MISS' ? '255, 50, 80' : '255, 180, 230') + ',' + (P.flash * 0.1) + ')';
        ctx.fillRect(0, 0, A.W, A.H);
      }
    },
    onPointerDown: function () { attempt(); },
    onKey: function (code, down) {
      if (down && (code === 'Space' || code === 'Enter')) attempt();
    }
  });
})();
