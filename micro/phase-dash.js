/* 028 · PHASE DASH / 相位冲刺 — hold to phase through gates; release to recharge. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var PX = 270, PY = 300, PR = 16;
  var GATE_H = 380, GATE_Y = 110;

  function spawn() {
    P.gates.push({ x: 1020, w: 56, hit: false });
    P.orbs.push({ x: 1020 + A.rand(110, 190), taken: false, bob: A.rand(0, 6) });
  }

  function die() {
    A.shake(16);
    A.sfx('fail');
    A.buzz(50);
    A.burst(PX, PY, 26, '155,140,255', { speed: 4.2, life: 0.7, size: 3 });
    A.over({
      score: P.score,
      message: Math.floor(P.dist / 10) + ' 米 · 收集 ' + P.orbsGot + ' 个相位球。'
    });
  }

  A.create({
    scoreLabel: 'PTS',
    init: function () {
      P.dist = 0;
      P.speed = 360;
      P.gates = [];
      P.orbs = [];
      P.nextSpawn = 260;
      P.meter = 1;
      P.phasing = false;
      P.orbsGot = 0;
      P.score = 0;
      P.flash = 0;
      P.scan = [];
      for (var i = 0; i < 40; i++) P.scan.push({ x: A.rand(A.W), y: A.rand(A.H), a: A.rand(0.02, 0.09) });
      A.setScore(0);
      A.setInfo('PHASE 100%');
    },
    update: function (dt) {
      var hold = A.pointer.down || !!A.keys['Space'];
      if (hold && P.meter > 0) {
        P.phasing = true;
        P.meter -= dt * 0.46;
        if (P.meter <= 0) { P.meter = 0; P.phasing = false; }
      } else {
        P.phasing = false;
        if (!hold) P.meter = Math.min(1, P.meter + dt * 0.34);
      }

      P.speed = 360 + Math.min(320, P.dist * 0.03);
      P.dist += P.speed * dt;

      while (P.dist > P.nextSpawn) {
        spawn();
        P.nextSpawn = P.dist + A.rand(300, 430);
      }

      for (var i = P.gates.length - 1; i >= 0; i--) {
        var g = P.gates[i];
        g.x -= P.speed * dt;
        var overlap = g.x < PX + PR && g.x + g.w > PX - PR;
        if (overlap && !g.hit) {
          g.hit = true;
          if (!P.phasing) { die(); return; }
          A.sfx('tick');
          A.burst(PX, PY, 10, '155,140,255', { speed: 2.6, life: 0.4, size: 2.2 });
          P.flash = 0.5;
        }
        if (g.x < -90) P.gates.splice(i, 1);
      }

      for (var o = P.orbs.length - 1; o >= 0; o--) {
        var ob = P.orbs[o];
        ob.x -= P.speed * dt;
        if (!ob.taken && P.phasing && Math.abs(ob.x - PX) < 24) {
          ob.taken = true;
          P.orbsGot++;
          A.sfx('coin');
          A.buzz(8);
          A.burst(ob.x, PY, 12, '155,140,255', { speed: 2.8, life: 0.5, size: 2.4 });
        }
        if (ob.x < PX - 60) P.orbs.splice(o, 1);
      }

      P.score = Math.floor(P.dist / 10) + P.orbsGot * 5;
      A.setScore(P.score);
      A.setInfo('PHASE ' + Math.round(P.meter * 100) + '%');
      P.flash = Math.max(0, P.flash - dt * 4);
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var bg = ctx.createLinearGradient(0, 0, 0, A.H);
      bg.addColorStop(0, '#0a0820');
      bg.addColorStop(0.55, '#07061a');
      bg.addColorStop(1, '#03030a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, A.W, A.H);

      for (var s = 0; s < P.scan.length; s++) {
        ctx.fillStyle = 'rgba(155,140,255,' + P.scan[s].a + ')';
        ctx.beginPath();
        ctx.arc(P.scan[s].x, P.scan[s].y, 1.2, 0, A.TAU);
        ctx.fill();
      }

      // rushing floor lines
      var off = (P.dist * 0.65) % 90;
      ctx.lineWidth = 1;
      for (var y = 120; y < 500; y += 90) {
        ctx.strokeStyle = 'rgba(155,140,255,0.055)';
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(A.W, y); ctx.stroke();
      }
      for (var x = -off; x < A.W + 90; x += 90) {
        ctx.strokeStyle = 'rgba(155,140,255,0.06)';
        ctx.beginPath(); ctx.moveTo(x, 120); ctx.lineTo(x + 30, 500); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(155,140,255,0.3)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 108); ctx.lineTo(A.W, 108);
      ctx.moveTo(0, 494); ctx.lineTo(A.W, 494);
      ctx.stroke();

      // gates
      for (var i = 0; i < P.gates.length; i++) {
        var g = P.gates[i];
        ctx.save();
        ctx.shadowColor = 'rgba(155,140,255,0.8)';
        ctx.shadowBlur = 18;
        ctx.fillStyle = 'rgba(90,70,170,0.28)';
        ctx.strokeStyle = 'rgba(190,175,255,0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(g.x, GATE_Y, g.w, GATE_H, 8);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = 'rgba(200,185,255,0.18)';
        ctx.lineWidth = 1;
        for (var ly = GATE_Y + 16; ly < GATE_Y + GATE_H; ly += 18) {
          ctx.beginPath(); ctx.moveTo(g.x + 6, ly); ctx.lineTo(g.x + g.w - 6, ly); ctx.stroke();
        }
      }

      // orbs
      for (var o = 0; o < P.orbs.length; o++) {
        var ob = P.orbs[o];
        if (ob.taken) continue;
        var oy = PY + Math.sin(clock * 3 + ob.bob) * 8;
        ctx.save();
        ctx.shadowColor = accent;
        ctx.shadowBlur = 16;
        ctx.strokeStyle = 'rgba(210,200,255,0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ob.x, oy, 13, 0, A.TAU);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = 'rgba(155,140,255,0.35)';
        ctx.beginPath();
        ctx.arc(ob.x, oy, 10, 0, A.TAU);
        ctx.fill();
      }

      // afterimage
      if (P.phasing) {
        for (var k = 1; k <= 3; k++) {
          ctx.save();
          ctx.translate(PX - k * 16, PY);
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = 'rgba(155,140,255,' + (0.12 / k) + ')';
          ctx.fillRect(-PR, -PR, PR * 2, PR * 2);
          ctx.restore();
        }
      }

      // player
      ctx.save();
      ctx.translate(PX, PY);
      ctx.rotate(Math.PI / 4);
      ctx.shadowColor = accent;
      ctx.shadowBlur = 20;
      ctx.globalAlpha = P.phasing ? 0.38 : 1;
      ctx.fillStyle = P.phasing ? 'rgba(200,190,255,0.6)' : 'rgba(230,225,255,0.95)';
      ctx.fillRect(-PR, -PR, PR * 2, PR * 2);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(155,140,255,0.95)';
      ctx.lineWidth = 2;
      ctx.strokeRect(-PR, -PR, PR * 2, PR * 2);
      ctx.restore();
      if (P.phasing) {
        ctx.strokeStyle = 'rgba(155,140,255,0.35)';
        ctx.lineWidth = 1;
        for (var sy = PY - 30; sy < PY + 30; sy += 6) {
          ctx.beginPath();
          ctx.moveTo(PX - 24, sy + Math.sin(clock * 20 + sy) * 2);
          ctx.lineTo(PX + 24, sy);
          ctx.stroke();
        }
      }

      // phase meter
      var mx = 60, my = 554, mw = 330;
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath(); ctx.roundRect(mx, my, mw, 10, 5); ctx.fill();
      ctx.fillStyle = P.meter < 0.25 ? 'rgba(255,110,140,0.9)' : accent;
      ctx.beginPath(); ctx.roundRect(mx, my, Math.max(4, mw * P.meter), 10, 5); ctx.fill();
      ctx.fillStyle = 'rgba(210,200,255,0.55)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('PHASE', mx, my - 8);

      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(190,180,255,' + (0.3 + Math.sin(clock * 3) * 0.08) + ')';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('HOLD TO PHASE THROUGH GATES · RELEASE TO RECHARGE', 550, 590);

      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(155,140,255,' + (P.flash * 0.08) + ')';
        ctx.fillRect(0, 0, A.W, A.H);
      }
    }
  });
})();
