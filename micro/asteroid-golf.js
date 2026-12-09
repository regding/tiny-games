/* 021 · ASTEROID GOLF / 引力高尔夫 — slingshot a comet through gravity wells into the hole. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var WL = 28, WR = 932, WT = 28, WB = 574, G = 3600;
  var HOLES = [
    { ball: { x: 190, y: 470 }, hole: { x: 780, y: 150 },
      planets: [{ x: 470, y: 260, m: 1050, r: 46 }, { x: 700, y: 440, m: 900, r: 38 }] },
    { ball: { x: 200, y: 150 }, hole: { x: 780, y: 450 },
      planets: [{ x: 430, y: 330, m: 1250, r: 50 }, { x: 640, y: 180, m: 850, r: 34 }] },
    { ball: { x: 150, y: 300 }, hole: { x: 800, y: 160 },
      planets: [{ x: 400, y: 150, m: 1050, r: 44 }, { x: 500, y: 420, m: 1000, r: 38 }, { x: 690, y: 430, m: 800, r: 32 }] }
  ];

  function rgbOf(hex) {
    hex = (hex || '#64d2ff').replace('#', '');
    if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    var n = parseInt(hex, 16);
    return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255);
  }

  function stepBall(b, dt) {
    var ax = 0, ay = 0;
    for (var i = 0; i < P.planets.length; i++) {
      var p = P.planets[i];
      var dx = p.x - b.x, dy = p.y - b.y;
      var d2 = Math.max(900, dx * dx + dy * dy), d = Math.sqrt(d2);
      var f = G * p.m / d2;
      ax += dx / d * f; ay += dy / d * f;
    }
    b.vx = (b.vx + ax * dt) * Math.pow(0.62, dt);
    b.vy = (b.vy + ay * dt) * Math.pow(0.62, dt);
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.x < WL) { b.x = WL; b.vx = Math.abs(b.vx) * 0.72; }
    if (b.x > WR) { b.x = WR; b.vx = -Math.abs(b.vx) * 0.72; }
    if (b.y < WT) { b.y = WT; b.vy = Math.abs(b.vy) * 0.72; }
    if (b.y > WB) { b.y = WB; b.vy = -Math.abs(b.vy) * 0.72; }
    for (var j = 0; j < P.planets.length; j++) {
      var pl = P.planets[j];
      var pdx = b.x - pl.x, pdy = b.y - pl.y;
      var pd = Math.hypot(pdx, pdy) || 1;
      if (pd >= pl.r + 8) continue;
      var nx = pdx / pd, ny = pdy / pd;
      b.x = pl.x + nx * (pl.r + 8); b.y = pl.y + ny * (pl.r + 8);
      var dot = b.vx * nx + b.vy * ny;
      if (dot < 0) {
        b.vx = (b.vx - 2 * dot * nx) * 0.58;
        b.vy = (b.vy - 2 * dot * ny) * 0.58;
      }
    }
  }

  function setupHole(i) {
    var h = HOLES[i];
    P.ball = { x: h.ball.x, y: h.ball.y, vx: 0, vy: 0 };
    P.holePos = { x: h.hole.x, y: h.hole.y };
    P.planets = h.planets; P.holeStrokes = 0; P.phase = 'aim'; P.aiming = false;
    P.aimX = h.ball.x; P.aimY = h.ball.y - 90; P.trail = []; P.shotT = 0;
    A.setInfo('HOLE ' + (i + 1) + '/3 · 5 STROKES');
  }

  function launch() {
    var dx = P.ball.x - P.aimX, dy = P.ball.y - P.aimY;
    var pull = Math.hypot(dx, dy);
    if (pull < 18) return;
    var sp = A.clamp(pull * 5.2, 160, 820);
    P.ball.vx = dx / pull * sp; P.ball.vy = dy / pull * sp;
    P.phase = 'move'; P.strokes++; P.holeStrokes++; P.shotT = 0; P.trail = [];
    A.setScore(P.strokes); A.sfx('jump'); A.buzz(10);
    A.setInfo('HOLE ' + (P.hole + 1) + '/3 · STROKE ' + P.holeStrokes + '/5');
  }

  function rest() {
    P.ball.vx = 0; P.ball.vy = 0;
    if (P.holeStrokes >= 5) {
      A.over({ score: P.strokes, message: '5 杆用完，洞还在 ' + Math.round(A.dist(P.ball.x, P.ball.y, P.holePos.x, P.holePos.y)) + 'px 外。' });
      return;
    }
    P.phase = 'aim'; P.aimX = P.ball.x; P.aimY = P.ball.y - 90;
  }

  function sink() {
    A.sfx('coin'); A.buzz(20);
    A.burst(P.holePos.x, P.holePos.y, 28, rgbOf(A.meta.accent), { speed: 4, life: 0.8, size: 3 });
    A.setScore(P.strokes);
    if (P.hole >= 2) {
      A.win({ score: P.strokes, message: '三洞完成，共 ' + P.strokes + ' 杆。' });
      return;
    }
    P.hole++; setupHole(P.hole); A.sfx('power');
  }

  A.create({
    scoreLabel: 'STROKES',
    scoreMode: 'low',
    init: function () {
      P.hole = 0; P.strokes = 0; P.planets = HOLES[0].planets;
      setupHole(0); A.setScore(0);
    },
    update: function (dt) {
      if (P.phase !== 'move') return;
      P.shotT += dt;
      stepBall(P.ball, dt);
      P.trail.push({ x: P.ball.x, y: P.ball.y });
      if (P.trail.length > 22) P.trail.shift();
      if (A.dist(P.ball.x, P.ball.y, P.holePos.x, P.holePos.y) < 17) { sink(); return; }
      if (Math.hypot(P.ball.vx, P.ball.vy) < 32 || P.shotT > 7.5) rest();
    },
    draw: function (ctx, clock) {
      var ac = rgbOf(A.meta.accent);
      var bg = ctx.createRadialGradient(480, 300, 40, 480, 300, 620);
      bg.addColorStop(0, 'rgba(6, 20, 34, 0.95)'); bg.addColorStop(0.65, '#040a12'); bg.addColorStop(1, '#02050a');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, A.W, A.H);
      for (var s = 0; s < 50; s++) {
        ctx.fillStyle = 'rgba(190, 235, 255, ' + (0.04 + (s % 5) * 0.02) + ')';
        ctx.fillRect((s * 173 + 61) % 960, (s * 97 + 29) % 600, 1.6, 1.6);
      }

      for (var i = 0; i < P.planets.length; i++) {
        var pl = P.planets[i];
        ctx.strokeStyle = 'rgba(' + ac + ',0.1)'; ctx.lineWidth = 1;
        for (var r = 1; r <= 3; r++) {
          ctx.beginPath(); ctx.ellipse(pl.x, pl.y, pl.r + r * 17, pl.r * 0.55 + r * 9, 0.5, 0, A.TAU); ctx.stroke();
        }
        var pg = ctx.createRadialGradient(pl.x - pl.r * 0.3, pl.y - pl.r * 0.3, 2, pl.x, pl.y, pl.r);
        pg.addColorStop(0, 'rgba(' + ac + ',0.6)'); pg.addColorStop(0.7, 'rgba(' + ac + ',0.13)');
        pg.addColorStop(1, 'rgba(8, 22, 36, 0.9)');
        ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(pl.x, pl.y, pl.r, 0, A.TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(' + ac + ',0.4)'; ctx.stroke();
      }

      var hp = P.holePos, pulse = 1 + Math.sin(clock * 3) * 0.16;
      ctx.save(); ctx.shadowColor = A.meta.accent; ctx.shadowBlur = 20;
      ctx.strokeStyle = 'rgba(' + ac + ',0.8)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(hp.x, hp.y, 17 * pulse, 0, A.TAU); ctx.stroke(); ctx.restore();
      ctx.fillStyle = 'rgba(2, 8, 14, 0.95)'; ctx.beginPath(); ctx.arc(hp.x, hp.y, 13, 0, A.TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(' + ac + ',0.22)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(hp.x, hp.y, 30 * pulse, 0, A.TAU); ctx.stroke();

      for (var t = 0; t < P.trail.length; t++) {
        ctx.fillStyle = 'rgba(' + ac + ',' + (t / P.trail.length * 0.2) + ')';
        ctx.beginPath(); ctx.arc(P.trail[t].x, P.trail[t].y, 2 + t * 0.18, 0, A.TAU); ctx.fill();
      }

      if (P.phase === 'aim' && P.aiming) {
        var dx = P.ball.x - P.aimX, dy = P.ball.y - P.aimY;
        var pull = Math.hypot(dx, dy);
        if (pull > 1) {
          ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1; ctx.setLineDash([3, 5]);
          ctx.beginPath(); ctx.moveTo(P.ball.x, P.ball.y); ctx.lineTo(P.aimX, P.aimY); ctx.stroke();
          ctx.setLineDash([]);
          var sp = A.clamp(pull * 5.2, 160, 820);
          var sim = { x: P.ball.x, y: P.ball.y, vx: dx / pull * sp, vy: dy / pull * sp };
          for (var k = 0; k < 150; k++) {
            stepBall(sim, 1 / 60);
            if (k % 4 === 0) {
              ctx.fillStyle = 'rgba(' + ac + ',' + (0.5 * (1 - k / 150)) + ')';
              ctx.beginPath(); ctx.arc(sim.x, sim.y, 2.2, 0, A.TAU); ctx.fill();
            }
          }
        }
      }

      ctx.save(); ctx.shadowColor = A.meta.accent; ctx.shadowBlur = 26;
      ctx.fillStyle = '#e9fbff'; ctx.beginPath(); ctx.arc(P.ball.x, P.ball.y, 10, 0, A.TAU); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(' + ac + ',0.55)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(P.ball.x, P.ball.y, 17 + Math.sin(clock * 4) * 2, 0, A.TAU); ctx.stroke();

      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(220, 245, 255, 0.9)';
      ctx.font = '600 30px "Cascadia Code", Consolas, monospace';
      ctx.fillText(String(P.strokes), 60, 52);
      ctx.fillStyle = 'rgba(' + ac + ',0.45)'; ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('STROKES · HOLE ' + (P.hole + 1) + '/3', 61, 78);
      for (var d = 0; d < 5; d++) {
        ctx.fillStyle = d < 5 - P.holeStrokes ? 'rgba(' + ac + ',0.8)' : 'rgba(255,255,255,0.1)';
        ctx.beginPath(); ctx.arc(836 + d * 18, 58, 4, 0, A.TAU); ctx.fill();
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(180, 230, 255, ' + (0.2 + Math.sin(clock * 2.5) * 0.05) + ')';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('DRAG FROM THE COMET · RELEASE TO LAUNCH', 480, 594);
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.phase !== 'aim') return;
      if (A.dist(x, y, P.ball.x, P.ball.y) < 140) { P.aiming = true; P.aimX = x; P.aimY = y; }
    },
    onPointerMove: function (x, y) { if (P.aiming) { P.aimX = x; P.aimY = y; } },
    onPointerUp: function () { if (P.aiming) { P.aiming = false; launch(); } }
  });
})();
