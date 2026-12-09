/* 095 · ORBIT RUN / 环轨奔跑 — tap to hop gaps and spikes on a speeding ring. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var CX = 480, CY = 300, R = 205;
  var GOAL_LAPS = 6;
  var JUMP = 0.31;
  function makeLap() {
    var base = P.lap * A.TAU;
    var count = 3 + Math.min(2, P.lap);
    var angles = [];
    var guard = 0;
    while (angles.length < count && guard++ < 200) {
      var a = A.rand(0.85, A.TAU - 0.35);
      var ok = true;
      for (var i = 0; i < angles.length; i++) {
        if (Math.abs(a - angles[i]) < 0.90) { ok = false; break; }
      }
      if (ok) angles.push(a);
    }
    angles.sort(function (x, y) { return x - y; });
    for (var j = 0; j < angles.length; j++) {
      var gap = A.chance(0.52);
      P.obs.push({
        a: base + angles[j],
        type: gap ? 'gap' : 'spike',
        w: gap ? 0.075 : 0.032
      });
    }
  }

  function die(kind) {
    P.flash = 1;
    A.shake(20);
    A.buzz(60);
    A.sfx('fail');
    A.burst(CX + Math.cos(P.ang) * (R + 10), CY + Math.sin(P.ang) * (R + 10), 30, '100,210,255',
      { speed: 5, life: 0.8, size: 3 });
    A.over({
      score: P.lap,
      title: kind === 'gap' ? 'FELL OFF ORBIT' : 'SPIKED OUT',
      message: '完成 ' + P.lap + ' 圈。环轨不会等人。'
    });
  }

  A.create({
    scoreLabel: 'LAPS',
    init: function () {
      P.ang = 0;
      P.lap = 0;
      P.jumpT = 0;
      P.obs = [];
      P.flash = 0;
      P.speed = 1.25;
      P.prev = 0;
      makeLap();
      A.setScore(0);
      A.setInfo('LAP 1/' + GOAL_LAPS);
    },
    update: function (dt) {
      P.flash = Math.max(0, P.flash - dt * 3);
      P.prev = P.ang;
      P.speed = 1.25 + P.lap * 0.17;
      P.ang += P.speed * dt;
      if (P.jumpT > 0) P.jumpT -= dt;

      // lap boundary
      if (P.ang >= (P.lap + 1) * A.TAU) {
        P.lap++;
        A.setScore(P.lap);
        A.sfx('coin');
        A.buzz(10);
        A.burst(CX, CY, 18, '100,210,255', { speed: 3, life: 0.6, size: 2 });
        if (P.lap >= GOAL_LAPS) {
          A.win({ score: P.lap, message: '六圈零碰撞，环轨之王。' });
          return;
        }
        makeLap();
        A.setInfo('LAP ' + (P.lap + 1) + '/' + GOAL_LAPS);
        P.obs = P.obs.filter(function (o) { return o.a > P.ang - A.TAU; });
      }

      if (P.jumpT <= 0) {
        for (var i = 0; i < P.obs.length; i++) {
          var o = P.obs[i];
          var inside = Math.abs(P.ang - o.a) <= o.w;
          var swept = o.a > P.prev && o.a < P.ang + o.w;
          if (inside || swept) {
            die(o.type);
            return;
          }
        }
      }
    },
    draw: function (ctx, clock) {
      ctx.clearRect(0, 0, 960, 600);
      var bg = ctx.createRadialGradient(CX, CY, 60, CX, CY, 560);
      bg.addColorStop(0, 'rgba(8, 24, 40, 0.96)');
      bg.addColorStop(0.65, '#060a12');
      bg.addColorStop(1, '#03050a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 960, 600);

      var accent = A.meta.accent;

      // orbit ring base
      ctx.strokeStyle = 'rgba(100, 210, 255, 0.16)';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(CX, CY, R, 0, A.TAU);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(100, 210, 255, 0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(CX, CY, R - 8, 0, A.TAU);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(CX, CY, R + 8, 0, A.TAU);
      ctx.stroke();

      // gaps cut into the ring
      for (var i = 0; i < P.obs.length; i++) {
        if (P.obs[i].type !== 'gap') continue;
        var g = P.obs[i];
        if (g.a < P.ang - 3) continue;
        ctx.strokeStyle = '#060a12';
        ctx.lineWidth = 16;
        ctx.beginPath();
        ctx.arc(CX, CY, R, g.a - g.w, g.a + g.w);
        ctx.stroke();
      }

      // spikes
      for (var s = 0; s < P.obs.length; s++) {
        var o = P.obs[s];
        if (o.type !== 'spike') continue;
        if (o.a < P.ang - 3) continue;
        var ca = Math.cos(o.a), sa = Math.sin(o.a);
        var tx = CX + ca * R, ty = CY + sa * R;
        var nx = -sa, ny = ca;
        ctx.save();
        ctx.shadowColor = '#ff5a6e';
        ctx.shadowBlur = 14;
        ctx.fillStyle = 'rgba(255, 90, 110, 0.95)';
        ctx.beginPath();
        ctx.moveTo(tx + ca * 22, ty + sa * 22);
        ctx.lineTo(tx + nx * 9, ty + ny * 9);
        ctx.lineTo(tx - nx * 9, ty - ny * 9);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // trail
      ctx.strokeStyle = 'rgba(100, 210, 255, 0.35)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(CX, CY, R, P.ang - 0.42, P.ang);
      ctx.stroke();

      // runner
      var lift = 0;
      if (P.jumpT > 0) lift = Math.sin((1 - P.jumpT / JUMP) * Math.PI) * 68;
      var rx = CX + Math.cos(P.ang) * (R + lift);
      var ry = CY + Math.sin(P.ang) * (R + lift);
      ctx.save();
      ctx.shadowColor = accent;
      ctx.shadowBlur = 24 + (lift > 4 ? 16 : 0);
      ctx.fillStyle = '#eafaff';
      ctx.beginPath();
      ctx.arc(rx, ry, 11, 0, A.TAU);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(rx, ry, 6, 0, A.TAU);
      ctx.fill();
      ctx.restore();
      if (P.jumpT > 0) {
        ctx.strokeStyle = 'rgba(100, 210, 255, 0.3)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(CX, CY, R + lift, P.ang - 0.16, P.ang + 0.16);
        ctx.stroke();
      }

      // center readout
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(235, 250, 255, 0.95)';
      ctx.font = '700 58px "Cascadia Code", Consolas, monospace';
      ctx.fillText(String(P.lap), CX, CY - 10);
      ctx.fillStyle = 'rgba(100, 210, 255, 0.6)';
      ctx.font = '10px "Cascadia Code", Consolas, monospace';
      ctx.fillText('LAPS / ' + GOAL_LAPS, CX, CY + 32);
      ctx.fillStyle = 'rgba(100, 210, 255, 0.3)';
      ctx.font = '8px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TAP TO JUMP', CX, CY + 54);

      // header
      ctx.fillStyle = 'rgba(232, 250, 255, 0.94)';
      ctx.font = '600 24px "Cascadia Code", Consolas, monospace';
      ctx.fillText('ORBIT RUN', CX, 44);
      ctx.fillStyle = 'rgba(100, 210, 255, 0.5)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('HOP THE GAPS AND SPIKES · 6 LAPS', CX, 70);

      // lap pips
      for (var k = 0; k < GOAL_LAPS; k++) {
        ctx.fillStyle = k < P.lap ? accent : k === P.lap ? 'rgba(100,210,255,0.5)' : 'rgba(255,255,255,0.1)';
        ctx.beginPath();
        ctx.arc(430 + k * 20, 542, 4, 0, A.TAU);
        ctx.fill();
      }

      // jump meter
      var jm = P.jumpT > 0 ? P.jumpT / JUMP : 1;
      ctx.strokeStyle = 'rgba(100, 210, 255, 0.2)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(830, 500, 22, 0, A.TAU);
      ctx.stroke();
      ctx.strokeStyle = accent;
      ctx.beginPath();
      ctx.arc(830, 500, 22, -Math.PI / 2, -Math.PI / 2 + A.TAU * jm);
      ctx.stroke();
      ctx.fillStyle = 'rgba(100, 210, 255, 0.4)';
      ctx.font = '7px "Cascadia Code", Consolas, monospace';
      ctx.fillText('JUMP', 830, 534);

      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 60, 90, ' + (P.flash * 0.14) + ')';
        ctx.fillRect(0, 0, 960, 600);
      }
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function () {
      if (P.jumpT <= 0) {
        P.jumpT = JUMP;
        A.sfx('jump');
        A.buzz(8);
        A.burst(CX + Math.cos(P.ang) * R, CY + Math.sin(P.ang) * R, 8, '100,210,255',
          { speed: 2.5, life: 0.4, size: 2 });
      }
    },
    onKey: function (code, down) {
      if (down && (code === 'Space' || code === 'ArrowUp')) {
        if (P.jumpT <= 0) { P.jumpT = JUMP; A.sfx('jump'); }
      }
    }
  });
})();
