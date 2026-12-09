/* 083 · REVERSE CONTROL / 反向操控 — collect 20 orbs while the controls flip every few seconds. */
(function () {
  'use strict';
  var A = Arcade, P = {};
  var AR = 42, AT = 92, AB = 44, SPEED = 255, GOAL = 45, NEED = 20;

  function area() {
    return { x0: AR, y0: AT, x1: A.W - AR, y1: A.H - AB };
  }

  function info() {
    A.setInfo('ORBS ' + P.orbs + '/' + NEED + ' · ' + Math.max(0, GOAL - A.time).toFixed(1) + 's');
  }

  function spawnOrb() {
    var a = area();
    for (var i = 0; i < 40; i++) {
      var x = A.rand(a.x0 + 30, a.x1 - 30), y = A.rand(a.y0 + 30, a.y1 - 30);
      if (A.dist(x, y, P.px, P.py) < 90) continue;
      var bad = false;
      for (var m = 0; m < P.mines.length; m++) if (A.dist(x, y, P.mines[m].x, P.mines[m].y) < 55) bad = true;
      if (!bad) { P.orbsArr.push({ x: x, y: y, ph: A.rand(A.TAU) }); return; }
    }
    P.orbsArr.push({ x: A.rand(a.x0 + 40, a.x1 - 40), y: A.rand(a.y0 + 40, a.y1 - 40), ph: A.rand(A.TAU) });
  }

  function spawnMine() {
    var a = area(), x = 0, y = 0;
    for (var i = 0; i < 40; i++) {
      x = A.rand(a.x0 + 30, a.x1 - 30); y = A.rand(a.y0 + 30, a.y1 - 30);
      if (A.dist(x, y, P.px, P.py) > 150) break;
    }
    var ang = A.rand(A.TAU), sp = A.rand(32, 68);
    P.mines.push({ x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, ph: A.rand(A.TAU) });
  }

  function hurt(x, y) {
    if (P.inv > 0) return;
    P.hearts--; P.inv = 1.3; P.flash = 1;
    A.shake(18); A.buzz(70); A.sfx('hit');
    A.burst(x, y, 20, '255,60,90', { speed: 4, life: 0.7, size: 3 });
    var dx = P.px - x, dy = P.py - y, d = Math.hypot(dx, dy) || 1;
    P.px += dx / d * 34; P.py += dy / d * 34;
    var a = area();
    P.px = A.clamp(P.px, a.x0 + 16, a.x1 - 16);
    P.py = A.clamp(P.py, a.y0 + 16, a.y1 - 16);
    if (P.hearts <= 0) {
      A.over({ score: P.orbs, message: '护盾耗尽，收集了 ' + P.orbs + ' 颗光球。' });
    }
    info();
  }

  A.create({
    scoreLabel: 'ORBS',
    init: function () {
      P.px = A.W / 2; P.py = (AT + A.H - AB) / 2;
      P.vx = 0; P.vy = 0; P.orbs = 0; P.hearts = 3; P.inv = 0; P.flash = 0;
      P.orbsArr = []; P.mines = []; P.trail = []; P.spawnT = 0; P.shown = -1;
      P.wasWarn = false; P.wasInv = false; P.invert = false; P.warn = false;
      for (var i = 0; i < 5; i++) spawnMine();
      for (var k = 0; k < 3; k++) spawnOrb();
      A.setScore(0); info();
    },
    update: function (dt) {
      var t = A.time, a = area();
      var cyc = t % 8;
      P.invert = cyc >= 5 && cyc < 8;
      P.warn = cyc >= 4 && cyc < 5;
      if (P.warn && !P.wasWarn) {
        A.sfx('laser'); A.buzz(40);
        A.audio.tone(180, 0.22, { type: 'sawtooth', gain: 0.055 });
      }
      if (P.invert && !P.wasInv) {
        A.audio.tone(90, 0.3, { type: 'sawtooth', gain: 0.07 });
        A.sfx('laser'); A.buzz(90);
      }
      P.wasWarn = P.warn; P.wasInv = P.invert;

      var ix = 0, iy = 0;
      if (A.keys.ArrowLeft || A.keys.KeyA) ix -= 1;
      if (A.keys.ArrowRight || A.keys.KeyD) ix += 1;
      if (A.keys.ArrowUp || A.keys.KeyW) iy -= 1;
      if (A.keys.ArrowDown || A.keys.KeyS) iy += 1;
      if (A.pointer.down && !(ix || iy)) {
        var dx = A.pointer.x - P.px, dy = A.pointer.y - P.py, d = Math.hypot(dx, dy);
        if (d > 8) { ix = dx / d; iy = dy / d; }
      }
      if (P.invert) { ix = -ix; iy = -iy; }
      var il = Math.hypot(ix, iy);
      if (il > 1) { ix /= il; iy /= il; }
      P.vx += (ix * SPEED - P.vx) * Math.min(1, dt * 9);
      P.vy += (iy * SPEED - P.vy) * Math.min(1, dt * 9);
      P.px += P.vx * dt; P.py += P.vy * dt;
      if (P.px < a.x0 + 16) { P.px = a.x0 + 16; P.vx = 0; }
      if (P.px > a.x1 - 16) { P.px = a.x1 - 16; P.vx = 0; }
      if (P.py < a.y0 + 16) { P.py = a.y0 + 16; P.vy = 0; }
      if (P.py > a.y1 - 16) { P.py = a.y1 - 16; P.vy = 0; }

      P.inv = Math.max(0, P.inv - dt);
      P.flash = Math.max(0, P.flash - dt * 3);
      P.trail.push([P.px, P.py]);
      if (P.trail.length > 12) P.trail.shift();

      P.spawnT -= dt;
      if (P.spawnT <= 0 && P.mines.length < 9) { P.spawnT = 7; spawnMine(); }

      for (var m = 0; m < P.mines.length; m++) {
        var mi = P.mines[m];
        mi.x += mi.vx * dt; mi.y += mi.vy * dt;
        if (mi.x < a.x0 + 22) { mi.x = a.x0 + 22; mi.vx = Math.abs(mi.vx); }
        if (mi.x > a.x1 - 22) { mi.x = a.x1 - 22; mi.vx = -Math.abs(mi.vx); }
        if (mi.y < a.y0 + 22) { mi.y = a.y0 + 22; mi.vy = Math.abs(mi.vy); }
        if (mi.y > a.y1 - 22) { mi.y = a.y1 - 22; mi.vy = -Math.abs(mi.vy); }
        if (A.dist(P.px, P.py, mi.x, mi.y) < 28) hurt(mi.x, mi.y);
        if (A.state !== 'playing') return;
      }

      for (var o = P.orbsArr.length - 1; o >= 0; o--) {
        var orb = P.orbsArr[o];
        orb.ph += dt * 2;
        if (A.dist(P.px, P.py, orb.x, orb.y) < 26) {
          P.orbsArr.splice(o, 1);
          P.orbs++;
          A.sfx('coin'); A.buzz(10);
          A.burst(orb.x, orb.y, 14, '255,110,199', { speed: 3, life: 0.6, size: 2 });
          A.setScore(P.orbs); info();
          if (P.orbs >= NEED) {
            A.win({ score: P.orbs, message: '20 颗光球到手。反向操控也没能拦住你。' });
            return;
          }
          spawnOrb();
        }
      }

      if (t >= GOAL) { A.over({ score: P.orbs, message: '45 秒到，只收集了 ' + P.orbs + ' 颗光球。' }); return; }
      if (A.time - P.shown > 0.1) { P.shown = A.time; info(); }
    },
    draw: function (ctx, clock) {
      var W = A.W, H = A.H, accent = A.meta.accent, a = area();
      var bg = ctx.createRadialGradient(W / 2, H / 2, 30, W / 2, H / 2, W * 0.7);
      bg.addColorStop(0, P.invert ? 'rgba(50,8,30,0.92)' : 'rgba(14,18,34,0.9)');
      bg.addColorStop(0.62, '#07070f');
      bg.addColorStop(1, '#020307');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = P.invert ? 'rgba(255,80,150,0.55)' : 'rgba(255,110,199,0.28)';
      ctx.lineWidth = P.invert ? 3 : 1.5;
      ctx.strokeRect(a.x0, a.y0, a.x1 - a.x0, a.y1 - a.y0);
      ctx.strokeStyle = 'rgba(255,110,199,0.05)';
      for (var gx = a.x0 + 60; gx < a.x1; gx += 60) {
        ctx.beginPath(); ctx.moveTo(gx, a.y0); ctx.lineTo(gx, a.y1); ctx.stroke();
      }
      for (var gy = a.y0 + 60; gy < a.y1; gy += 60) {
        ctx.beginPath(); ctx.moveTo(a.x0, gy); ctx.lineTo(a.x1, gy); ctx.stroke();
      }

      for (var i = 0; i < P.mines.length; i++) {
        var m = P.mines[i], mr = 15 + Math.sin(clock * 3 + m.ph) * 1.6;
        ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(clock * 0.8 + m.ph);
        ctx.fillStyle = 'rgba(255,60,90,0.18)';
        ctx.beginPath(); ctx.arc(0, 0, mr + 8, 0, A.TAU); ctx.fill();
        ctx.fillStyle = '#ff4d6d';
        ctx.beginPath();
        for (var s = 0; s < 8; s++) {
          var ag = s / 8 * A.TAU;
          ctx.lineTo(Math.cos(ag) * (mr + 7), Math.sin(ag) * (mr + 7));
          ctx.lineTo(Math.cos(ag + 0.22) * mr, Math.sin(ag + 0.22) * mr);
        }
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#26060d';
        ctx.beginPath(); ctx.arc(0, 0, 6, 0, A.TAU); ctx.fill();
        ctx.restore();
      }

      for (var o = 0; o < P.orbsArr.length; o++) {
        var orb = P.orbsArr[o], pr = 1 + Math.sin(orb.ph) * 0.15;
        ctx.save(); ctx.shadowColor = accent; ctx.shadowBlur = 18;
        ctx.fillStyle = '#ffe4f6';
        ctx.beginPath(); ctx.arc(orb.x, orb.y, 7 * pr, 0, A.TAU); ctx.fill();
        ctx.restore();
        ctx.strokeStyle = 'rgba(255,110,199,0.55)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(orb.x, orb.y, 13 + Math.sin(orb.ph + 1) * 2, 0, A.TAU); ctx.stroke();
      }

      for (var tr = 1; tr < P.trail.length; tr++) {
        var q = P.trail[tr - 1], r = P.trail[tr], k = tr / P.trail.length;
        ctx.strokeStyle = 'rgba(255,110,199,' + k * 0.22 + ')';
        ctx.lineWidth = 1 + k * 3;
        ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(r[0], r[1]); ctx.stroke();
      }

      var flick = P.inv > 0 && Math.sin(clock * 28) > 0;
      ctx.save(); ctx.shadowColor = accent; ctx.shadowBlur = 18;
      ctx.fillStyle = flick ? 'rgba(255,230,250,0.3)' : '#fff0fa';
      ctx.beginPath(); ctx.arc(P.px, P.py, 9, 0, A.TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,110,199,0.75)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(P.px, P.py, 14, 0, A.TAU); ctx.stroke();
      ctx.restore();

      // hearts
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.font = '18px "Cascadia Code", Consolas, monospace';
      for (var hh = 0; hh < 3; hh++) {
        ctx.fillStyle = hh < P.hearts ? 'rgba(255,110,199,0.95)' : 'rgba(255,110,199,0.18)';
        ctx.fillText('♥', 54 + hh * 22, 54);
      }
      ctx.fillStyle = 'rgba(255,180,225,0.55)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('SHIELDS', 54, 76);

      // timer / orbs
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(255,230,250,0.92)';
      ctx.font = '600 24px "Cascadia Code", Consolas, monospace';
      ctx.fillText(Math.max(0, GOAL - A.time).toFixed(1) + 's', W - 54, 52);
      ctx.fillStyle = 'rgba(255,180,225,0.55)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('ORBS ' + P.orbs + ' / ' + NEED, W - 54, 76);

      // inversion banner
      if (P.invert) {
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(255,70,140,' + (0.6 + Math.sin(clock * 9) * 0.25) + ')';
        ctx.font = '700 22px "Cascadia Code", Consolas, monospace';
        ctx.fillText('⇄ INVERTED ⇄', W / 2, a.y0 + 34);
      } else if (P.warn) {
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(255,190,80,' + (0.45 + Math.sin(clock * 14) * 0.3) + ')';
        ctx.font = '700 16px "Cascadia Code", Consolas, monospace';
        ctx.fillText('CONTROLS FLIP IN ' + Math.max(0, 5 - (A.time % 8)).toFixed(1) + 's', W / 2, a.y0 + 34);
      }

      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255,170,220,0.35)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('DRAG / WASD · AVOID RED MINES · COLLECT 20 ORBS · ' + GOAL + 's', W / 2, H - 18);
      if (P.flash > 0) { ctx.fillStyle = 'rgba(255,40,80,' + P.flash * 0.18 + ')'; ctx.fillRect(0, 0, W, H); }
    },
    onPointerDown: function () {},
    onPointerUp: function () {}
  });
})();
