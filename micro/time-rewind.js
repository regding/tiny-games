/* 082 · TIME REWIND / 时间倒流 — hold rewind to undo two seconds; the saw rewinds with you. */
(function () {
  'use strict';
  var A = Arcade, P = {};
  var AR = 46, AT = 92, AB = 52, SPEED = 300, GOAL = 45;

  function clampArena() {
    P.px = A.clamp(P.px, AR + 14, A.W - AR - 14);
    P.py = A.clamp(P.py, AT + 14, A.H - AB - 14);
    P.sx = A.clamp(P.sx, AR + 20, A.W - AR - 20);
    P.sy = A.clamp(P.sy, AT + 20, A.H - AB - 20);
  }

  function info() {
    A.setInfo('REWIND ' + Math.round(P.energy * 100) + '% · ' + Math.max(0, GOAL - A.time).toFixed(1) + 's');
  }

  function die() {
    P.flash = 1;
    A.shake(24); A.buzz(120); A.sfx('fail');
    A.burst(P.px, P.py, 34, '100,210,255', { speed: 6, life: 1, size: 3 });
    A.over({ score: Math.round(A.time * 10) / 10, message: '锯片追上了你。坚持了 ' + A.time.toFixed(1) + ' 秒。' });
  }

  A.create({
    scoreLabel: 'SECONDS',
    init: function () {
      P.px = AR + 130; P.py = (AT + A.H - AB) / 2;
      P.sx = A.W - AR - 120; P.sy = (AT + A.H - AB) / 2;
      P.vx = 0; P.vy = 0; P.svx = 0; P.svy = 0;
      P.hist = []; P.energy = 1; P.rewinding = false; P.rwHeld = false;
      P.rwAcc = 0; P.rwTick = 0; P.inv = 0;
      P.flash = 0; P.shown = -1;
      P.strail = []; P.ptrail = []; P.spin = 0;
      A.setScore(0); info();
    },
    update: function (dt) {
      var t = A.time;
      var want = P.rwHeld || A.keys.KeyR;
      var wasRw = P.rewinding;
      P.rewinding = want && (P.rewinding ? P.energy > 0.02 : P.energy > 0.15) && P.hist.length > 6;
      if (wasRw && !P.rewinding) P.inv = Math.max(P.inv, 0.45);

      if (P.rewinding) {
        P.energy = Math.max(0, P.energy - dt * 0.62);
        P.rwAcc += dt * 100;
        while (P.rwAcc >= 1 && P.hist.length > 2) {
          var s = P.hist.pop();
          P.px = s[0]; P.py = s[1]; P.sx = s[2]; P.sy = s[3];
          P.rwAcc -= 1;
        }
        P.rwTick -= dt;
        if (P.rwTick <= 0) { P.rwTick = 0.14; A.sfx('tick'); }
        if (P.energy <= 0.001 || P.hist.length <= 2) { P.rewinding = false; P.inv = Math.max(P.inv, 0.45); }
      } else {
        P.energy = Math.min(1, P.energy + dt * 0.24);
        P.rwAcc = 0;
        P.hist.push([P.px, P.py, P.sx, P.sy]);
        if (P.hist.length > 130) P.hist.shift();
      }

      P.inv = Math.max(0, P.inv - dt);
      P.flash = Math.max(0, P.flash - dt * 3);

      if (!P.rewinding) {
        var ix = 0, iy = 0;
        if (A.keys.ArrowLeft || A.keys.KeyA) ix -= 1;
        if (A.keys.ArrowRight || A.keys.KeyD) ix += 1;
        if (A.keys.ArrowUp || A.keys.KeyW) iy -= 1;
        if (A.keys.ArrowDown || A.keys.KeyS) iy += 1;
        if (A.pointer.down && !P.rwHeld && !(ix || iy)) {
          var ddx = A.pointer.x - P.px, ddy = A.pointer.y - P.py;
          var dl = Math.hypot(ddx, ddy);
          if (dl > 5) { ix = ddx / dl; iy = ddy / dl; }
        }
        var il = Math.hypot(ix, iy);
        if (il > 1) { ix /= il; iy /= il; }
        P.vx += (ix * SPEED - P.vx) * Math.min(1, dt * 10);
        P.vy += (iy * SPEED - P.vy) * Math.min(1, dt * 10);
        P.px += P.vx * dt; P.py += P.vy * dt;
        clampArena();

        var spd = 150 + Math.min(95, t * 2.1);
        var aa = Math.atan2(P.py - P.sy, P.px - P.sx);
        P.svx += (Math.cos(aa) * spd - P.svx) * Math.min(1, dt * 2.4);
        P.svy += (Math.sin(aa) * spd - P.svy) * Math.min(1, dt * 2.4);
        P.sx += P.svx * dt; P.sy += P.svy * dt;
        clampArena();

        P.ptrail.push([P.px, P.py]);
        if (P.ptrail.length > 14) P.ptrail.shift();
        P.strail.push([P.sx, P.sy]);
        if (P.strail.length > 12) P.strail.shift();

        if (A.dist(P.px, P.py, P.sx, P.sy) < 28 && P.inv <= 0) { die(); return; }
      }

      P.spin += dt * (P.rewinding ? -14 : 9);
      if (A.time - P.shown > 0.1) { P.shown = A.time; A.setScore(Math.round(A.time * 10) / 10); info(); }
      if (t >= GOAL) {
        A.win({ score: GOAL, message: '45 秒到，锯片还在打转。' });
      }
    },
    draw: function (ctx, clock) {
      var W = A.W, H = A.H, accent = A.meta.accent;
      var bg = ctx.createRadialGradient(W / 2, H / 2, 30, W / 2, H / 2, W * 0.7);
      bg.addColorStop(0, 'rgba(8,30,42,0.9)');
      bg.addColorStop(0.62, '#050a10');
      bg.addColorStop(1, '#020407');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

      // arena
      ctx.strokeStyle = 'rgba(100,210,255,0.24)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(AR, AT, W - AR * 2, H - AT - AB);
      ctx.strokeStyle = 'rgba(100,210,255,0.05)';
      ctx.lineWidth = 1;
      for (var gx = AR + 60; gx < W - AR; gx += 60) {
        ctx.beginPath(); ctx.moveTo(gx, AT); ctx.lineTo(gx, H - AB); ctx.stroke();
      }
      for (var gy = AT + 60; gy < H - AB; gy += 60) {
        ctx.beginPath(); ctx.moveTo(AR, gy); ctx.lineTo(W - AR, gy); ctx.stroke();
      }

      // trails
      for (var i = 1; i < P.strail.length; i++) {
        var a = P.strail[i - 1], b = P.strail[i], k = i / P.strail.length;
        ctx.strokeStyle = 'rgba(255,120,140,' + k * 0.25 + ')';
        ctx.lineWidth = 2 + k * 4;
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }
      for (var j = 1; j < P.ptrail.length; j++) {
        var p = P.ptrail[j - 1], q = P.ptrail[j], kk = j / P.ptrail.length;
        ctx.strokeStyle = 'rgba(100,210,255,' + kk * 0.28 + ')';
        ctx.lineWidth = 1 + kk * 3;
        ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
      }

      // saw
      ctx.save(); ctx.translate(P.sx, P.sy); ctx.rotate(P.spin);
      ctx.fillStyle = 'rgba(255,90,120,0.13)';
      ctx.beginPath(); ctx.arc(0, 0, 28, 0, A.TAU); ctx.fill();
      ctx.fillStyle = '#ffb3c2';
      for (var s = 0; s < 12; s++) {
        var ang = s / 12 * A.TAU;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * 17, Math.sin(ang) * 17);
        ctx.lineTo(Math.cos(ang + 0.13) * 27, Math.sin(ang + 0.13) * 27);
        ctx.lineTo(Math.cos(ang + 0.26) * 17, Math.sin(ang + 0.26) * 17);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#1a0710';
      ctx.beginPath(); ctx.arc(0, 0, 16, 0, A.TAU); ctx.fill();
      ctx.strokeStyle = '#ff8fa6'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, 16, 0, A.TAU); ctx.stroke();
      ctx.restore();

      // player
      var flick = P.inv > 0 && Math.sin(clock * 30) > 0;
      ctx.save(); ctx.shadowColor = accent; ctx.shadowBlur = 20;
      ctx.fillStyle = flick ? 'rgba(220,250,255,0.35)' : '#e6fbff';
      ctx.beginPath(); ctx.arc(P.px, P.py, 9, 0, A.TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(100,210,255,0.7)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(P.px, P.py, 14, 0, A.TAU); ctx.stroke();
      ctx.restore();

      // timer
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(200,245,255,0.92)';
      ctx.font = '600 28px "Cascadia Code", Consolas, monospace';
      ctx.fillText(Math.max(0, GOAL - A.time).toFixed(1) + 's', 54, 52);
      ctx.fillStyle = 'rgba(100,210,255,0.45)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('UNTIL EXTRACTION', 56, 76);

      // rewind button
      var bx = 92, by = H - 62, br = 42;
      ctx.fillStyle = P.rewinding ? 'rgba(100,210,255,0.22)' : 'rgba(100,210,255,0.08)';
      ctx.beginPath(); ctx.arc(bx, by, br, 0, A.TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(100,210,255,0.28)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(bx, by, br, 0, A.TAU); ctx.stroke();
      ctx.strokeStyle = P.energy < 0.2 ? 'rgba(255,100,120,0.9)' : 'rgba(140,235,255,0.95)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(bx, by, br - 5, -Math.PI / 2, -Math.PI / 2 + A.TAU * P.energy); ctx.stroke();
      ctx.fillStyle = 'rgba(225,250,255,0.9)';
      ctx.textAlign = 'center';
      ctx.font = '600 10px "Cascadia Code", Consolas, monospace';
      ctx.fillText('◀◀', bx, by - 4);
      ctx.fillText('REWIND', bx, by + 14);

      if (P.rewinding) {
        ctx.fillStyle = 'rgba(100,210,255,0.07)';
        ctx.fillRect(AR, AT, W - AR * 2, H - AT - AB);
        for (var sy2 = AT; sy2 < H - AB; sy2 += 22) {
          ctx.fillStyle = 'rgba(150,235,255,0.045)';
          ctx.fillRect(AR, sy2 + (clock * 90 % 22), W - AR * 2, 2);
        }
        ctx.fillStyle = 'rgba(190,245,255,0.75)';
        ctx.font = '600 16px "Cascadia Code", Consolas, monospace';
        ctx.fillText('REWINDING', W / 2, AT + 40);
      }

      ctx.fillStyle = 'rgba(130,220,250,0.36)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('HOLD REWIND / R · SAW REWINDS TOO · SURVIVE 45s', W / 2, H - 18);
      ctx.fillStyle = 'rgba(130,220,250,0.16)';
      ctx.font = '600 12px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TIME REWIND', W / 2, 24);
      if (P.flash > 0) { ctx.fillStyle = 'rgba(255,60,90,' + P.flash * 0.2 + ')'; ctx.fillRect(0, 0, W, H); }
    },
    onPointerDown: function (x, y) {
      if (A.dist(x, y, 92, A.H - 62) < 62) P.rwHeld = true;
    },
    onPointerUp: function () { P.rwHeld = false; }
  });
})();
