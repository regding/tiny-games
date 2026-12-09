/* 094 · COLOR SWITCH / 换色 — tap to match each gate's colour and run 1000m. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var PX = 250, PY = 300, PR = 15;
  var CYAN = '#5ef2ff', MAG = '#ff6ec7';
  var GOAL = 1000;
  var COLS = [CYAN, MAG];

  function speed() { return Math.min(470, 265 + P.dist * 0.19); }
  function px() { return PX; }

  function toggle() {
    P.side = 1 - P.side;
    P.togglePulse = 1;
    A.sfx('click');
    A.buzz(4);
    A.burst(px(), PY, 8, P.side ? '255,110,199' : '94,242,255', { speed: 2.4, life: 0.4, size: 2 });
  }

  function spawnGate() {
    P.gates.push({ x: 1030, side: A.chance(0.5) ? 1 : 0, spin: A.rand(0, 6), done: false, hit: 0 });
  }

  function die(gate) {
    P.flash = 1;
    A.shake(18);
    A.buzz(55);
    A.sfx('fail');
    A.burst(px() + 10, PY, 34, '255,90,120', { speed: 5.5, life: 0.9, size: 3 });
    A.over({
      score: Math.floor(P.dist),
      title: 'COLOR CLASH',
      message: '跑到 ' + Math.floor(P.dist) + ' 米，颜色没对上。'
    });
    if (gate) gate.hit = 1;
  }

  A.create({
    scoreLabel: 'METERS',
    init: function () {
      P.dist = 0;
      P.side = 0;
      P.gates = [];
      P.orbs = [];
      P.gateT = 0.8;
      P.orbT = 0.5;
      P.flash = 0;
      P.togglePulse = 0;
      P.orbsGot = 0;
      P.t = 0;
      A.setScore(0);
      A.setInfo('DIST 0m · ORBS 0');
    },
    update: function (dt) {
      P.t += dt;
      P.dist += speed() * dt / 10;
      P.flash = Math.max(0, P.flash - dt * 3);
      P.togglePulse = Math.max(0, P.togglePulse - dt * 4);
      A.setScore(Math.floor(P.dist));
      A.setInfo('DIST ' + Math.floor(P.dist) + 'm · ORBS ' + P.orbsGot);
      if (P.dist >= GOAL) {
        A.setScore(GOAL);
        A.win({ score: GOAL, message: '1000 米零失误，霓虹跑道为你让路。' });
        return;
      }

      P.gateT -= dt;
      if (P.gateT <= 0) {
        spawnGate();
        P.gateT = Math.max(0.62, 1.18 - P.dist * 0.00035) + A.rand(0.08);
      }
      P.orbT -= dt;
      if (P.orbT <= 0) {
        P.orbs.push({ x: 1020, y: PY, got: false });
        P.orbT = A.rand(0.75, 1.15);
      }

      var sp = speed() * dt;
      var i;
      for (i = P.gates.length - 1; i >= 0; i--) {
        var g = P.gates[i];
        g.x -= sp;
        if (!g.done && Math.abs(g.x - px()) < PR + 9) {
          g.done = true;
          if (g.side !== P.side) { die(g); return; }
          A.sfx('power');
          A.buzz(6);
          A.burst(px(), PY, 14, g.side ? '255,110,199' : '94,242,255', { speed: 3.5, life: 0.5 });
        }
        if (g.x < -80) P.gates.splice(i, 1);
      }
      for (i = P.orbs.length - 1; i >= 0; i--) {
        var o = P.orbs[i];
        o.x -= sp;
        if (!o.got && Math.abs(o.x - px()) < 26) {
          o.got = true;
          P.orbsGot++;
          P.dist += 4;
          A.sfx('coin');
          A.burst(px(), o.y, 10, '255,230,150', { speed: 2.6, life: 0.5, size: 2 });
        }
        if (o.x < -40) P.orbs.splice(i, 1);
      }
    },
    draw: function (ctx, clock) {
      ctx.clearRect(0, 0, 960, 600);
      var bg = ctx.createLinearGradient(0, 0, 960, 0);
      bg.addColorStop(0, '#0a0612');
      bg.addColorStop(0.5, '#0b0716');
      bg.addColorStop(1, '#170a1e');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 960, 600);

      // moving grid floor & stars
      var off = P.dist * 6;
      ctx.strokeStyle = 'rgba(255, 110, 199, 0.08)';
      ctx.lineWidth = 1;
      for (var x = -((off % 80)); x < 1020; x += 80) {
        ctx.beginPath();
        ctx.moveTo(x, 180);
        ctx.lineTo(x - 60, 470);
        ctx.stroke();
      }
      for (var y = 200; y < 500; y += 50) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(960, y);
        ctx.stroke();
      }
      // tweak stars
      for (var s = 0; s < 26; s++) {
        var sx = A.wrap(s * 137 + off * 2, 1000);
        var sy = 180 + (s * 53) % 300;
        ctx.fillStyle = 'rgba(255, 200, 240, 0.12)';
        ctx.fillRect(sx, sy, 2, 2);
      }

      // centre lane
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.beginPath();
      ctx.moveTo(0, PY);
      ctx.lineTo(960, PY);
      ctx.stroke();

      // gates
      for (var i = 0; i < P.gates.length; i++) {
        var g = P.gates[i];
        var col = COLS[g.side];
        var match = g.side === P.side && !g.done;
        ctx.save();
        ctx.translate(g.x, PY);
        ctx.rotate(clock * 0.8 + g.spin);
        ctx.strokeStyle = col;
        ctx.globalAlpha = g.hit > 0 ? 1 : match ? 0.95 : 0.72;
        ctx.lineWidth = 7;
        ctx.shadowColor = col;
        ctx.shadowBlur = match ? 26 : 14;
        ctx.setLineDash([26, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, 104, 0, A.TAU);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 0.16;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(0, 0, 101, 0, A.TAU);
        ctx.fill();
        ctx.globalAlpha = 1;
        // colour tag
        ctx.rotate(-(clock * 0.8 + g.spin));
        ctx.fillStyle = col;
        ctx.font = '600 9px "Cascadia Code", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.globalAlpha = 0.55;
        ctx.fillText(g.side ? 'M' : 'C', 0, -124);
        ctx.globalAlpha = 1;
        ctx.restore();
      }

      // orbs
      for (var o = 0; o < P.orbs.length; o++) {
        var orb = P.orbs[o];
        if (orb.got) continue;
        ctx.save();
        ctx.shadowColor = '#ffe08a';
        ctx.shadowBlur = 16;
        ctx.fillStyle = 'rgba(255, 228, 150, 0.9)';
        ctx.beginPath();
        ctx.arc(orb.x, orb.y + Math.sin(clock * 3 + o) * 3, 8, 0, A.TAU);
        ctx.fill();
        ctx.restore();
      }

      // player
      var pc = P.side ? MAG : CYAN;
      ctx.save();
      ctx.shadowColor = pc;
      ctx.shadowBlur = 28 + P.togglePulse * 26;
      ctx.fillStyle = pc;
      ctx.beginPath();
      ctx.arc(px(), PY, PR + P.togglePulse * 4, 0, A.TAU);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(px() - 4, PY - 5, 4, 0, A.TAU);
      ctx.fill();

      // speed trail
      ctx.strokeStyle = pc;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 3;
      for (var t = 1; t <= 3; t++) {
        ctx.beginPath();
        ctx.arc(px() - t * 20, PY, PR - t * 3, 0, A.TAU);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // header
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 236, 248, 0.95)';
      ctx.font = '600 24px "Cascadia Code", Consolas, monospace';
      ctx.fillText('COLOR SWITCH', 480, 42);
      ctx.fillStyle = 'rgba(255, 110, 199, 0.55)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TAP ANYWHERE TO SWITCH', 480, 68);

      // distance bar
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      ctx.fillRect(250, 520, 460, 7);
      ctx.fillStyle = A.meta.accent;
      ctx.fillRect(250, 520, 460 * Math.min(1, P.dist / GOAL), 7);
      ctx.fillStyle = 'rgba(255, 220, 245, 0.6)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText(Math.floor(P.dist) + 'm / ' + GOAL + 'm', 480, 545);

      // colour chips
      var chips = [{ c: CYAN, label: 'CYAN' }, { c: MAG, label: 'MAGENTA' }];
      for (var c = 0; c < 2; c++) {
        var on = P.side === c;
        ctx.globalAlpha = on ? 1 : 0.25;
        ctx.fillStyle = chips[c].c;
        ctx.beginPath();
        ctx.roundRect(690 + c * 100, 548, 86, 28, 14);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = on ? '#08101a' : 'rgba(255,255,255,0.5)';
        ctx.font = '600 9px "Cascadia Code", Consolas, monospace';
        ctx.fillText(chips[c].label, 733 + c * 100, 562);
      }

      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 50, 90, ' + (P.flash * 0.14) + ')';
        ctx.fillRect(0, 0, 960, 600);
      }
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function () { toggle(); },
    onKey: function (code, down) {
      if (down && (code === 'Space' || code === 'ArrowUp' || code === 'KeyJ')) toggle();
    }
  });
})();
