/* 041 · RICOCHET ARENA / 弹射竞技场 — bank shots around pillars; your bullets can bite back. */
(function () {
  'use strict';
  var A = Arcade, P = {};
  var LEFT = 34, RIGHT = 926, TOP = 78, BOT = 560, PX = 480, PY = 512;
  var WALLS = [
    { x: 208, y: 176, w: 58, h: 196 },
    { x: 694, y: 176, w: 58, h: 196 },
    { x: 446, y: 296, w: 68, h: 68 }
  ];

  function spawnEnemy() {
    for (var i = 0; i < 40; i++) {
      var side = A.randInt(4), x, y;
      if (side === 0) { x = A.rand(LEFT + 30, RIGHT - 30); y = TOP + 24; }
      else if (side === 1) { x = RIGHT - 26; y = A.rand(TOP + 30, BOT - 30); }
      else if (side === 2) { x = A.rand(LEFT + 30, RIGHT - 30); y = BOT - 26; }
      else { x = LEFT + 26; y = A.rand(TOP + 30, BOT - 30); }
      if (A.dist(x, y, PX, PY) < 170) continue;
      P.enemies.push({ x: x, y: y, r: 11, spd: 22 + P.wave * 3.2 + A.rand(0, 10), ph: A.rand(A.TAU) });
      return;
    }
    P.enemies.push({ x: 140, y: 120, r: 11, spd: 24 + P.wave * 3, ph: 0 });
  }

  function spawnWave(n) {
    P.wave = n;
    var count = Math.min(9, 3 + n * 2);
    for (var i = 0; i < count; i++) spawnEnemy();
    A.setInfo('WAVE ' + P.wave + '/6 · LIVES ' + P.lives);
  }

  function inWall(x, y) {
    for (var i = 0; i < WALLS.length; i++) {
      var w = WALLS[i];
      if (x > w.x && x < w.x + w.w && y > w.y && y < w.y + w.h) return true;
    }
    return false;
  }

  function fire(ax, ay) {
    var dx = ax - PX, dy = ay - PY, l = Math.hypot(dx, dy);
    if (l < 16) { dx = P.aimX; dy = P.aimY; l = Math.hypot(dx, dy) || 1; }
    P.bullets.push({ x: PX + (dx / l) * 22, y: PY + (dy / l) * 22, vx: (dx / l) * 430, vy: (dy / l) * 430, age: 0, bounce: 0, trail: [] });
    A.sfx('laser'); A.buzz(8); A.shake(2);
  }

  function loseLife(x, y) {
    if (P.inv > 0) return;
    P.lives--;
    P.inv = 1.1;
    P.hitFlash = 0.5;
    A.shake(16); A.buzz(60); A.sfx('hit');
    A.burst(x, y, 24, '255,110,110', { speed: 4.5, life: 0.7 });
    A.setInfo('WAVE ' + P.wave + '/6 · LIVES ' + Math.max(0, P.lives));
    if (P.lives <= 0) {
      A.over({ score: P.kills, message: '护盾耗尽。你打掉了 ' + P.kills + ' 个目标，撑到第 ' + P.wave + ' 波。' });
    }
  }

  A.create({
    scoreLabel: 'TARGETS',
    init: function () {
      P.kills = 0; P.lives = 3; P.wave = 1;
      P.enemies = []; P.bullets = [];
      P.aiming = false; P.aimX = 0; P.aimY = -1;
      P.aimTx = PX; P.aimTy = PY - 100;
      P.hitFlash = 0; P.clearT = 0; P.inv = 0;
      spawnWave(1);
      A.setScore(0);
      A.setInfo('WAVE 1/6 · LIVES 3');
    },
    update: function (dt) {
      P.hitFlash = Math.max(0, P.hitFlash - dt);
      P.inv = Math.max(0, P.inv - dt);
      if (P.clearT > 0) {
        P.clearT -= dt;
        if (P.clearT <= 0) {
          if (P.wave >= 6) {
            A.win({ score: P.kills, message: '六波清场。你击落了 ' + P.kills + ' 个目标，还剩 ' + P.lives + ' 条命。' });
          } else {
            spawnWave(P.wave + 1);
            P.bullets.length = 0;
          }
        }
        return;
      }

      var i, j;
      for (i = P.enemies.length - 1; i >= 0; i--) {
        var e = P.enemies[i];
        e.ph += dt;
        var dx = PX - e.x, dy = PY - e.y, dl = Math.hypot(dx, dy) || 1;
        var mx = (dx / dl) * e.spd * dt, my = (dy / dl) * e.spd * dt;
        if (inWall(e.x + mx, e.y + my)) {
          mx = (dx / dl) * e.spd * dt * 0.2; my = (dy / dl) * e.spd * dt * 0.2;
          e.x += (dy / dl) * e.spd * dt * 0.75;
          e.y += -(dx / dl) * e.spd * dt * 0.75;
        }
        e.x = A.clamp(e.x + mx, LEFT + 12, RIGHT - 12);
        e.y = A.clamp(e.y + my, TOP + 12, BOT - 12);
        if (A.dist(e.x, e.y, PX, PY) < 23) {
          P.enemies.splice(i, 1);
          loseLife(e.x, e.y);
          if (P.lives <= 0) return;
        }
      }

      for (i = P.bullets.length - 1; i >= 0; i--) {
        var b = P.bullets[i];
        b.age += dt;
        b.trail.push([b.x, b.y]);
        if (b.trail.length > 10) b.trail.shift();
        var hit = false;
        for (var s = 0; s < 2 && !hit; s++) {
          b.x += b.vx * dt * 0.5; b.y += b.vy * dt * 0.5;
          if (b.x < LEFT + 4) { b.x = LEFT + 4; b.vx = Math.abs(b.vx); hit = true; }
          if (b.x > RIGHT - 4) { b.x = RIGHT - 4; b.vx = -Math.abs(b.vx); hit = true; }
          if (b.y < TOP + 4) { b.y = TOP + 4; b.vy = Math.abs(b.vy); hit = true; }
          if (b.y > BOT - 4) { b.y = BOT - 4; b.vy = -Math.abs(b.vy); hit = true; }
          for (j = 0; j < WALLS.length; j++) {
            var w = WALLS[j];
            if (b.x > w.x - 3 && b.x < w.x + w.w + 3 && b.y > w.y - 3 && b.y < w.y + w.h + 3) {
              var dl2 = b.x - w.x + 3, dr2 = w.x + w.w + 3 - b.x;
              var dt2 = b.y - w.y + 3, db2 = w.y + w.h + 3 - b.y;
              var mn = Math.min(dl2, dr2, dt2, db2);
              if (mn === dl2) { b.x = w.x - 3; b.vx = -Math.abs(b.vx); }
              else if (mn === dr2) { b.x = w.x + w.w + 3; b.vx = Math.abs(b.vx); }
              else if (mn === dt2) { b.y = w.y - 3; b.vy = -Math.abs(b.vy); }
              else { b.y = w.y + w.h + 3; b.vy = Math.abs(b.vy); }
              hit = true;
            }
          }
        }
        if (hit) {
          b.bounce++;
          A.sfx('tick');
          A.burst(b.x, b.y, 5, '255,179,71', { speed: 1.8, life: 0.35, size: 1.6 });
          if (b.bounce > 4) { P.bullets.splice(i, 1); continue; }
        }
        if (b.age > 4.5) { P.bullets.splice(i, 1); continue; }
        if (b.bounce >= 2 && b.age > 0.4 && A.dist(b.x, b.y, PX, PY) < 16) {
          P.bullets.splice(i, 1);
          loseLife(b.x, b.y);
          if (P.lives <= 0) return;
          continue;
        }
        var killed = false;
        for (j = P.enemies.length - 1; j >= 0; j--) {
          var en = P.enemies[j];
          if (A.dist(b.x, b.y, en.x, en.y) < en.r + 5) {
            P.enemies.splice(j, 1);
            P.bullets.splice(i, 1);
            P.kills++;
            A.setScore(P.kills); A.sfx('pop'); A.buzz(6);
            A.burst(en.x, en.y, 15, '255,170,90', { speed: 3.4, life: 0.55 });
            killed = true;
            break;
          }
        }
        if (killed) continue;
      }
      if (P.enemies.length === 0 && P.clearT <= 0) { P.clearT = 1.0; A.sfx('power'); }
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var bg = ctx.createRadialGradient(480, 320, 60, 480, 320, 620);
      bg.addColorStop(0, 'rgba(40, 24, 12, 0.9)');
      bg.addColorStop(0.7, '#08070a');
      bg.addColorStop(1, '#04050a');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, 960, 600);

      ctx.strokeStyle = 'rgba(255, 179, 71, 0.045)'; ctx.lineWidth = 1;
      for (var gx = LEFT; gx <= RIGHT; gx += 74) { ctx.beginPath(); ctx.moveTo(gx, TOP); ctx.lineTo(gx, BOT); ctx.stroke(); }
      for (var gy = TOP; gy <= BOT; gy += 74) { ctx.beginPath(); ctx.moveTo(LEFT, gy); ctx.lineTo(RIGHT, gy); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(255, 179, 71, 0.35)'; ctx.lineWidth = 2;
      ctx.strokeRect(LEFT, TOP, RIGHT - LEFT, BOT - TOP);
      for (var wi = 0; wi < WALLS.length; wi++) {
        var w = WALLS[wi];
        ctx.fillStyle = 'rgba(255, 179, 71, 0.1)'; ctx.fillRect(w.x, w.y, w.w, w.h);
        ctx.strokeStyle = 'rgba(255, 179, 71, 0.55)'; ctx.strokeRect(w.x, w.y, w.w, w.h);
      }

      for (var e = 0; e < P.enemies.length; e++) {
        var en = P.enemies[e], sc = 1 + Math.sin(en.ph * 3) * 0.08;
        ctx.save(); ctx.translate(en.x, en.y); ctx.rotate(en.ph * 0.8);
        ctx.strokeStyle = 'rgba(255, 120, 90, 0.9)'; ctx.fillStyle = 'rgba(255, 90, 80, 0.18)';
        ctx.shadowColor = '#ff6b5c'; ctx.shadowBlur = 14; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -en.r * sc); ctx.lineTo(en.r * sc, 0); ctx.lineTo(0, en.r * sc); ctx.lineTo(-en.r * sc, 0);
        ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
        if (A.dist(en.x, en.y, PX, PY) < 90) {
          ctx.strokeStyle = 'rgba(255, 90, 80, ' + ((1 - A.dist(en.x, en.y, PX, PY) / 90) * 0.35) + ')';
          ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(PX, PY, 30 + (90 - A.dist(en.x, en.y, PX, PY)) * 0.3, 0, A.TAU); ctx.stroke();
        }
      }

      if (P.aiming) {
        var adx = P.aimTx - PX, ady = P.aimTy - PY, al = Math.hypot(adx, ady) || 1;
        ctx.strokeStyle = 'rgba(255, 220, 160, 0.45)'; ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 8]); ctx.beginPath(); ctx.moveTo(PX, PY);
        ctx.lineTo(PX + (adx / al) * 260, PY + (ady / al) * 260); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(255, 220, 160, 0.8)'; ctx.beginPath(); ctx.arc(P.aimTx, P.aimTy, 6, 0, A.TAU); ctx.fill();
      }

      for (var b = 0; b < P.bullets.length; b++) {
        var bl = P.bullets[b];
        if (bl.bounce > 0) {
          ctx.fillStyle = 'rgba(255, 100, 90, 0.35)';
        } else {
          ctx.fillStyle = 'rgba(255, 210, 140, 0.3)';
        }
        for (var tr = 0; tr < bl.trail.length; tr++) {
          ctx.globalAlpha = tr / bl.trail.length;
          ctx.beginPath(); ctx.arc(bl.trail[tr][0], bl.trail[tr][1], 2, 0, A.TAU); ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.save(); ctx.fillStyle = bl.bounce > 0 ? '#ff6b5c' : '#ffe6b0';
        ctx.shadowColor = bl.bounce > 0 ? '#ff6b5c' : accent; ctx.shadowBlur = bl.bounce > 0 ? 18 : 10;
        ctx.beginPath(); ctx.arc(bl.x, bl.y, bl.bounce > 0 ? 4.6 : 3.6, 0, A.TAU); ctx.fill(); ctx.restore();
      }

      ctx.save(); ctx.translate(PX, PY); ctx.rotate(Math.atan2(P.aimTy - PY, P.aimTx - PX));
      ctx.fillStyle = 'rgba(255, 230, 180, 0.9)'; ctx.fillRect(0, -4, 26, 8); ctx.restore();
      ctx.save(); ctx.shadowColor = accent; ctx.shadowBlur = 18; ctx.fillStyle = '#fff3dc';
      ctx.beginPath(); ctx.arc(PX, PY, 13, 0, A.TAU); ctx.fill(); ctx.restore();
      ctx.strokeStyle = 'rgba(255, 179, 71, ' + (0.5 + Math.sin(clock * 3) * 0.12) + ')';
      ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(PX, PY, 21, 0, A.TAU); ctx.stroke();
      if (P.inv > 0) {
        ctx.strokeStyle = 'rgba(255, 245, 220, ' + (0.25 + P.inv * 0.4) + ')';
        ctx.beginPath(); ctx.arc(PX, PY, 27, 0, A.TAU); ctx.stroke();
      }

      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 235, 210, 0.9)'; ctx.font = '600 22px "Cascadia Code", Consolas, monospace';
      ctx.fillText('WAVE ' + P.wave + '/6', 44, 43);
      ctx.fillStyle = 'rgba(255, 179, 71, 0.4)'; ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TARGETS ' + P.kills, 46, 65);
      for (var l = 0; l < 3; l++) {
        ctx.fillStyle = l < P.lives ? 'rgba(255, 120, 100, 0.9)' : 'rgba(255,255,255,0.1)';
        ctx.beginPath(); ctx.arc(890 - l * 26, 48, 7, 0, A.TAU); ctx.fill();
      }
      ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255, 210, 160, 0.35)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('DRAG TO AIM · RELEASE TO FIRE · BOUNCE SHOTS', 480, 582);
      ctx.fillStyle = 'rgba(255, 210, 160, 0.16)'; ctx.font = '600 12px "Cascadia Code", Consolas, monospace';
      ctx.fillText('RICOCHET ARENA', 480, 26);
      if (P.clearT > 0) {
        ctx.fillStyle = 'rgba(255, 179, 71, 0.9)';
        ctx.font = '600 20px "Cascadia Code", Consolas, monospace';
        ctx.fillText('WAVE CLEARED', 480, 320);
      }
      ctx.textBaseline = 'alphabetic';
      if (P.hitFlash > 0) { ctx.fillStyle = 'rgba(255, 70, 70, ' + (P.hitFlash * 0.3) + ')'; ctx.fillRect(0, 0, 960, 600); }
    },
    onPointerDown: function (x, y) { P.aiming = true; P.aimTx = x; P.aimTy = y; },
    onPointerMove: function (x, y) {
      if (!P.aiming) return;
      P.aimTx = x; P.aimTy = y;
      var dx = x - PX, dy = y - PY, l = Math.hypot(dx, dy) || 1;
      P.aimX = dx / l; P.aimY = dy / l;
    },
    onPointerUp: function (x, y) {
      if (!P.aiming) return;
      P.aiming = false;
      fire(x, y);
    }
  });
})();
