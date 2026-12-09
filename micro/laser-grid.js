/* 031 · LASER GRID / 激光网格 — dodge sweeping lasers and reach the exit door. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var COLS = 9, ROWS = 7, CELL = 64;
  var GW = COLS * CELL, GH = ROWS * CELL;
  var BX = (A.W - GW) / 2, BY = (A.H - GH) / 2;
  var START = { c: 0, r: 3 }, EXIT = { c: 8, r: 3 };
  function cellX(c) { return BX + (c + 0.5) * CELL; }
  function cellY(r) { return BY + (r + 0.5) * CELL; }
  function beamPos(b) {
    var o = Math.sin(P.bt * b.spd + b.ph) * b.amp;
    if (b.v) return A.clamp(BX + (b.base + 0.5) * CELL + o, BX + 8, BX + GW - 8);
    return A.clamp(BY + (b.base + 0.5) * CELL + o, BY + 8, BY + GH - 8);
  }
  function buildRoom() {
    P.beams = [];
    var count = Math.min(7, 2 + Math.floor(P.rooms / 2));
    for (var i = 0; i < count; i++) {
      var v = A.chance(0.5);
      P.beams.push({
        v: v,
        base: v ? A.randInt(1, COLS - 2) : A.randInt(1, ROWS - 2),
        amp: A.rand(16, CELL * 1.15),
        spd: A.rand(0.7, 1.5) + P.rooms * 0.06,
        ph: A.rand(0, A.TAU)
      });
    }
  }
  function respawn() {
    P.p = { x: cellX(START.c), y: cellY(START.r) };
    P.inv = 1.35;
  }
  function clearRoom() {
    P.rooms++;
    P.score = P.rooms;
    A.setScore(P.rooms);
    A.sfx('power');
    A.buzz(18);
    A.burst(P.p.x, P.p.y, 24, '255,77,109', { speed: 4, life: 0.7, size: 3 });
    P.flash = 1;
    buildRoom();
    respawn();
  }
  function hit() {
    P.lives--;
    A.shake(15);
    A.sfx('hit');
    A.buzz(45);
    A.burst(P.p.x, P.p.y, 18, '255,77,109', { speed: 3.6, life: 0.6, size: 2.8 });
    P.flash = 1;
    if (P.lives <= 0) {
      A.over({ score: P.rooms, message: '倒在了第 ' + (P.rooms + 1) + ' 间房。' });
      return;
    }
    respawn();
  }
  A.create({
    scoreLabel: 'ROOMS',
    init: function () {
      P.rooms = 0; P.score = 0; P.lives = 3;
      P.bt = 0; P.flash = 0; P.inv = 1;
      P.trail = []; P.dust = [];
      for (var i = 0; i < 40; i++) P.dust.push({ x: A.rand(A.W), y: A.rand(A.H), a: A.rand(0.02, 0.08) });
      P.p = { x: cellX(START.c), y: cellY(START.r) };
      buildRoom();
      A.setScore(0);
      A.setInfo('ROOM 1 · ♥♥♥');
    },
    update: function (dt) {
      P.bt += dt;
      P.inv = Math.max(0, P.inv - dt);
      P.flash = Math.max(0, P.flash - dt * 3);
      var p = P.p, ix = 0, iy = 0;
      if (A.keys['KeyA'] || A.keys['ArrowLeft']) ix -= 1;
      if (A.keys['KeyD'] || A.keys['ArrowRight']) ix += 1;
      if (A.keys['KeyW'] || A.keys['ArrowUp']) iy -= 1;
      if (A.keys['KeyS'] || A.keys['ArrowDown']) iy += 1;
      if (A.pointer.down) {
        var dx = A.pointer.x - p.x, dy = A.pointer.y - p.y;
        var dd = Math.sqrt(dx * dx + dy * dy);
        if (dd > 4) { ix = dx / dd; iy = dy / dd; }
      }
      var moving = ix !== 0 || iy !== 0;
      if (moving) {
        var len = Math.sqrt(ix * ix + iy * iy) || 1;
        p.x = A.clamp(p.x + (ix / len) * 315 * dt, BX + 9, BX + GW - 9);
        p.y = A.clamp(p.y + (iy / len) * 315 * dt, BY + 9, BY + GH - 9);
        P.trail.push({ x: p.x, y: p.y, life: 0.28 });
      }
      for (var t = P.trail.length - 1; t >= 0; t--) {
        P.trail[t].life -= dt;
        if (P.trail[t].life <= 0) P.trail.splice(t, 1);
      }
      // beams
      if (P.inv <= 0) {
        for (var i = 0; i < P.beams.length; i++) {
          var b = P.beams[i];
          var pos = beamPos(b);
          if (b.v) {
            if (Math.abs(p.x - pos) < 8.5) { hit(); return; }
          } else {
            if (Math.abs(p.y - pos) < 8.5) { hit(); return; }
          }
        }
      }
      // exit
      var ex = cellX(EXIT.c), ey = cellY(EXIT.r);
      if (Math.sqrt((p.x - ex) * (p.x - ex) + (p.y - ey) * (p.y - ey)) < 21) clearRoom();
      A.setInfo('ROOM ' + (P.rooms + 1) + ' · ' + new Array(P.lives + 1).join('♥'));
      A.setScore(P.rooms);
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var bg = ctx.createRadialGradient(480, 300, 50, 480, 300, 640);
      bg.addColorStop(0, '#1c0610');
      bg.addColorStop(0.65, '#0a0610');
      bg.addColorStop(1, '#030308');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, A.W, A.H);
      for (var i = 0; i < P.dust.length; i++) {
        ctx.fillStyle = 'rgba(255,77,109,' + P.dust[i].a + ')';
        ctx.beginPath();
        ctx.arc(P.dust[i].x, P.dust[i].y, 1.1, 0, A.TAU);
        ctx.fill();
      }
      // floor
      ctx.fillStyle = 'rgba(24,8,16,0.75)';
      ctx.fillRect(BX, BY, GW, GH);
      ctx.strokeStyle = 'rgba(255,77,109,0.10)';
      ctx.lineWidth = 1;
      for (var c = 0; c <= COLS; c++) {
        ctx.beginPath(); ctx.moveTo(BX + c * CELL, BY); ctx.lineTo(BX + c * CELL, BY + GH); ctx.stroke();
      }
      for (var r = 0; r <= ROWS; r++) {
        ctx.beginPath(); ctx.moveTo(BX, BY + r * CELL); ctx.lineTo(BX + GW, BY + r * CELL); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255,77,109,0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(BX, BY, GW, GH);
      // start pad
      ctx.strokeStyle = 'rgba(255,140,160,0.3)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cellX(START.c), cellY(START.r), 20, 0, A.TAU);
      ctx.stroke();
      // exit door
      var ex = cellX(EXIT.c), ey = cellY(EXIT.r);
      var pulse = 0.5 + Math.sin(clock * 4) * 0.16;
      ctx.save();
      ctx.shadowColor = accent;
      ctx.shadowBlur = 22;
      ctx.fillStyle = 'rgba(255,77,109,' + (pulse * 0.28) + ')';
      ctx.strokeStyle = 'rgba(255,150,170,' + pulse + ')';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(ex - 18, ey - 24, 36, 48, 6);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,220,230,0.6)';
      ctx.lineWidth = 2;
      for (var k = 0; k < 2; k++) {
        ctx.beginPath();
        ctx.moveTo(ex + 2 + k * 7, ey - 9);
        ctx.lineTo(ex + 8 + k * 7, ey);
        ctx.lineTo(ex + 2 + k * 7, ey + 9);
        ctx.stroke();
      }
      // beams + emitters
      for (var b = 0; b < P.beams.length; b++) {
        var bm = P.beams[b];
        var pos = beamPos(bm);
        ctx.save();
        ctx.shadowColor = 'rgba(255,60,100,0.9)';
        ctx.shadowBlur = 16;
        ctx.strokeStyle = 'rgba(255,80,120,0.9)';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        if (bm.v) {
          ctx.moveTo(pos, BY); ctx.lineTo(pos, BY + GH);
        } else {
          ctx.moveTo(BX, pos); ctx.lineTo(BX + GW, pos);
        }
        ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = 'rgba(255,220,230,0.9)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        if (bm.v) {
          ctx.moveTo(pos, BY); ctx.lineTo(pos, BY + GH);
        } else {
          ctx.moveTo(BX, pos); ctx.lineTo(BX + GW, pos);
        }
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,120,150,0.9)';
        if (bm.v) {
          ctx.fillRect(pos - 5, BY - 4, 10, 8);
          ctx.fillRect(pos - 5, BY + GH - 4, 10, 8);
        } else {
          ctx.fillRect(BX - 4, pos - 5, 8, 10);
          ctx.fillRect(BX + GW - 4, pos - 5, 8, 10);
        }
      }
      // trail
      for (var t = 0; t < P.trail.length; t++) {
        var tr = P.trail[t];
        ctx.fillStyle = 'rgba(255,160,180,' + (tr.life * 0.5) + ')';
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, 6 * (tr.life / 0.28), 0, A.TAU);
        ctx.fill();
      }
      // player
      var p = P.p;
      var blink = P.inv > 0 && Math.floor(clock * 14) % 2 === 0;
      if (!blink) {
        ctx.save();
        ctx.shadowColor = accent;
        ctx.shadowBlur = 20;
        ctx.fillStyle = 'rgba(255,225,235,0.95)';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - 10);
        ctx.lineTo(p.x + 9, p.y);
        ctx.lineTo(p.x, p.y + 10);
        ctx.lineTo(p.x - 9, p.y);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = 'rgba(255,77,109,0.95)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.6, 0, A.TAU);
        ctx.fill();
      }
      // lives
      for (var h = 0; h < 3; h++) {
        ctx.fillStyle = h < P.lives ? 'rgba(255,77,109,0.85)' : 'rgba(255,255,255,0.1)';
        ctx.beginPath();
        ctx.arc(BX + 12 + h * 20, 30, 5, 0, A.TAU);
        ctx.fill();
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,160,180,' + (0.3 + Math.sin(clock * 3) * 0.08) + ')';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('DRAG TO MOVE · TOUCH A BEAM AND YOU LOSE A LIFE · REACH THE DOOR', 480, 592);
      ctx.textAlign = 'left';
      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255,77,109,' + (P.flash * 0.12) + ')';
        ctx.fillRect(0, 0, A.W, A.H);
      }
    }
  });
})();