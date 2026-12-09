/* 077 · ZOMBIE SIEGE / 尸潮 — hold three gaps for sixty seconds and keep the base alive. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var MONO = '"Cascadia Code", Consolas, monospace';
  var WALL = 312, GAPS = [190, 300, 410], GUN = { x: 212, y: 300 }, BASE = { x: 150, y: 300 };
  var ZT = {
    walker: { hp: 34, sp: 42, atk: 7, r: 14, col: '255, 77, 109' },
    runner: { hp: 22, sp: 78, atk: 5, r: 11, col: '255, 140, 120' },
    brute: { hp: 96, sp: 28, atk: 17, r: 20, col: '210, 40, 78' }
  };
  function sync() {
    var w = Math.min(5, Math.floor((60 - P.time) / 12) + 1);
    var s = 'WAVE ' + w + ' · KILLS ' + P.kills + ' · WOOD ' + Math.floor(P.wood); if (s !== P.info) { P.info = s; A.setInfo(s); }
  }
  function gapAt(x, y) {
    if (Math.abs(x - WALL) > 40) return -1;
    for (var i = 0; i < GAPS.length; i++) if (Math.abs(y - GAPS[i]) < 44) return i; return -1;
  }
  function spawn() {
    var elapsed = 60 - P.time, roll = Math.random();
    var type = roll < 0.18 ? 'runner' : roll < 0.31 ? 'brute' : 'walker';
    var t = ZT[type], y = A.rand(130, 470), gi = 0, best = 1e9;
    for (var i = 0; i < GAPS.length; i++) {
      var d = Math.abs(y - GAPS[i]);
      if (d < best) { best = d; gi = i; }
    }
    var hp = t.hp + elapsed * 0.35;
    P.zombies.push({ x: 990 + A.rand(0, 70), y: y, gy: GAPS[gi], type: type, hp: hp, max: hp, sp: t.sp, atk: t.atk, r: t.r, wob: Math.random() * 6 });
  }
  function killZ(i) {
    var z = P.zombies[i];
    P.zombies.splice(i, 1);
    P.kills++; A.setScore(P.kills); A.sfx('pop'); A.buzz(4);
    A.burst(z.x, z.y, 10, '255, 77, 109', { speed: 2.8, life: 0.45 });
    if (Math.random() < 0.3 && P.wood < 20) P.wood = Math.min(20, P.wood + 1);
    sync();
  }
  function hitZombie(x, y, dmg) {
    for (var i = 0; i < P.zombies.length; i++) {
      var z = P.zombies[i];
      if (A.dist(x, y, z.x, z.y) < z.r + 6) {
        z.hp -= dmg; if (z.hp <= 0) killZ(i);
        return true;
      }
    }
    return false;
  }
  function shoot(tx, ty) {
    var ang = Math.atan2(ty - GUN.y, tx - GUN.x);
    P.shots.push({ x: GUN.x, y: GUN.y, vx: Math.cos(ang) * 760, vy: Math.sin(ang) * 760, life: 1.0 });
    P.muzzle = 0.08; A.sfx('laser');
  }
  function repair(gi) {
    if (P.wood < 4) { A.sfx('tick'); return; }
    P.wood -= 4; var gy = GAPS[gi];
    for (var i = P.zombies.length - 1; i >= 0; i--) {
      var z = P.zombies[i];
      if (A.dist(z.x, z.y, WALL, gy) < 95) {
        z.x += 115; z.hp -= 14; if (z.hp <= 0) killZ(i);
      }
    }
    P.plank = 0.6; A.sfx('power'); A.buzz(14);
    A.burst(WALL, gy, 18, '255, 196, 106', { speed: 3, life: 0.5 });
    sync();
  }
  A.create({
    scoreLabel: 'KILLS',
    init: function () {
      P.zombies = []; P.shots = [];
      P.kills = 0; P.hp = 100; P.time = 60; P.wood = 14; P.spawnT = 1.2; P.autoT = 0.5;
      P.cool = 0; P.aim = null; P.muzzle = 0; P.plank = 0; P.flash = 0; P.info = ''; P.done = false;
      A.setScore(0);
      sync();
    },
    update: function (dt) {
      if (P.done) return;
      P.time -= dt;
      P.cool = Math.max(0, P.cool - dt); P.muzzle = Math.max(0, P.muzzle - dt);
      P.plank = Math.max(0, P.plank - dt); P.flash = Math.max(0, P.flash - dt * 3);
      P.wood = Math.min(20, P.wood + dt * 0.5);
      var elapsed = 60 - P.time; P.spawnT -= dt;
      var interval = Math.max(0.6, 1.5 - elapsed * 0.016);
      if (P.spawnT <= 0 && P.zombies.length < 26) { spawn(); P.spawnT = interval; }
      // zombies
      for (var i = P.zombies.length - 1; i >= 0; i--) {
        var z = P.zombies[i];
        z.wob += dt * 5;
        z.y += (z.gy - z.y) * Math.min(1, dt * 2.2);
        if (z.x > WALL + 8) {
          z.x -= z.sp * dt; z.y += Math.sin(z.wob) * 12 * dt;
        } else {
          z.x = WALL + 8;
          P.hp -= z.atk * dt;
          P.flash = Math.min(1, P.flash + dt * 2);
        }
      }
      if (P.hp <= 0) {
        P.hp = 0; P.done = true;
        A.over({ score: P.kills, message: '基地失守，顶住了 ' + Math.round(60 - P.time) + ' 秒。' });
        return;
      }
      // auto fire
      P.autoT -= dt;
      if (P.autoT <= 0) {
        var best = null, bd = 1e9;
        for (var k = 0; k < P.zombies.length; k++) {
          var zz = P.zombies[k], d2 = A.dist(GUN.x, GUN.y, zz.x, zz.y);
          if (d2 < bd) { bd = d2; best = zz; }
        }
        if (best) { shoot(best.x, best.y); P.autoT = 0.8; }
        else P.autoT = 0.18;
      }
      // manual drag fire
      if (A.pointer.down && P.aim && P.cool <= 0) {
        shoot(P.aim.x, P.aim.y);
        P.cool = 0.26;
      }
      // bullets
      for (var b = P.shots.length - 1; b >= 0; b--) {
        var s = P.shots[b];
        s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
        var hit = hitZombie(s.x, s.y, 16);
        if (hit || s.life <= 0 || s.x < 0 || s.x > 960 || s.y < 0 || s.y > 600) P.shots.splice(b, 1);
      }
      if (P.time <= 0) {
        P.time = 0; P.done = true;
        A.win({ score: P.kills, message: '天亮了，放倒 ' + P.kills + ' 只僵尸，基地仍在。' });
        return;
      }
      sync();
    },
    draw: function (ctx, clock) {
      var bg = ctx.createRadialGradient(480, 300, 60, 480, 300, 620);
      bg.addColorStop(0, 'rgba(42, 8, 16, 0.95)'); bg.addColorStop(0.72, '#0b0407'); bg.addColorStop(1, '#040203');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, 960, 600);
      // ground marks
      ctx.strokeStyle = 'rgba(255, 77, 109, 0.05)';
      ctx.lineWidth = 1;
      for (var g = 0; g < 8; g++) {
        ctx.beginPath(); ctx.moveTo(0, 80 + g * 62); ctx.lineTo(960, 80 + g * 62); ctx.stroke();
      }
      // base
      ctx.save(); ctx.shadowColor = '#ff4d6d'; ctx.shadowBlur = 22;
      ctx.fillStyle = 'rgba(30, 10, 18, 0.98)'; ctx.strokeStyle = 'rgba(255, 120, 140, 0.8)'; ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(BASE.x - 50, BASE.y + 48); ctx.lineTo(BASE.x - 50, BASE.y - 30);
      ctx.lineTo(BASE.x - 28, BASE.y - 30); ctx.lineTo(BASE.x - 28, BASE.y - 50);
      ctx.lineTo(BASE.x - 6, BASE.y - 50); ctx.lineTo(BASE.x - 6, BASE.y - 30);
      ctx.lineTo(BASE.x + 26, BASE.y - 30); ctx.lineTo(BASE.x + 26, BASE.y + 48);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = 'rgba(255, 190, 200, 0.7)'; ctx.font = '600 9px ' + MONO;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('BASE', BASE.x, BASE.y + 66);
      // base hp
      ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(BASE.x - 52, BASE.y + 78, 104, 6);
      ctx.fillStyle = P.hp < 35 ? '#ff4d6d' : '#ffb347'; ctx.fillRect(BASE.x - 52, BASE.y + 78, 104 * (P.hp / 100), 6);
      // barricade
      ctx.lineCap = 'round';
      var edges = [[130, GAPS[0] - 26], [GAPS[0] + 26, GAPS[1] - 26], [GAPS[1] + 26, GAPS[2] - 26], [GAPS[2] + 26, 470]];
      for (var e = 0; e < edges.length; e++) {
        ctx.strokeStyle = 'rgba(255, 179, 71, 0.6)'; ctx.lineWidth = 9;
        ctx.beginPath(); ctx.moveTo(WALL, edges[e][0]); ctx.lineTo(WALL, edges[e][1]); ctx.stroke();
        ctx.strokeStyle = 'rgba(40, 20, 10, 0.9)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(WALL, edges[e][0]); ctx.lineTo(WALL, edges[e][1]); ctx.stroke();
      }
      for (var gp = 0; gp < 3; gp++) {
        var gy = GAPS[gp];
        var under = false;
        for (var z2 = 0; z2 < P.zombies.length; z2++) {
          if (Math.abs(P.zombies[z2].x - WALL) < 40 && Math.abs(P.zombies[z2].y - gy) < 50) { under = true; break; }
        }
        ctx.strokeStyle = under ? 'rgba(255, 80, 100, 0.9)' : 'rgba(255, 179, 71, ' + (0.35 + (P.plank > 0 ? 0.4 : 0)) + ')';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(WALL - 20, gy); ctx.lineTo(WALL + 20, gy); ctx.stroke();
        for (var pl = 0; pl < 3; pl++) {
          ctx.strokeStyle = under ? 'rgba(255, 110, 120, 0.55)' : 'rgba(255, 196, 106, 0.28)';
          ctx.beginPath();
          ctx.moveTo(WALL - 18, gy - 16 + pl * 16);
          ctx.lineTo(WALL + 18, gy - 12 + pl * 16);
          ctx.stroke();
        }
        if (P.wood >= 4) {
          ctx.fillStyle = 'rgba(255, 220, 150, ' + (0.28 + Math.sin(clock * 4 + gp) * 0.12) + ')';
          ctx.font = '600 14px ' + MONO;
          ctx.fillText('+', WALL, gy - 38);
        }
      }
      // zombies
      for (var i = 0; i < P.zombies.length; i++) {
        var z = P.zombies[i];
        var info = ZT[z.type];
        ctx.save();
        ctx.shadowColor = 'rgb(' + info.col + ')'; ctx.shadowBlur = 14;
        ctx.fillStyle = 'rgba(' + info.col + ', 0.92)';
        ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, A.TAU); ctx.fill();
        ctx.restore();
        ctx.fillStyle = 'rgba(30, 8, 14, 0.9)';
        ctx.beginPath(); ctx.arc(z.x - z.r * 0.72, z.y - z.r * 0.16, z.r * 0.55, 0, A.TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255, 240, 240, 0.85)';
        ctx.beginPath(); ctx.arc(z.x - z.r * 0.9, z.y - z.r * 0.32, 1.8, 0, A.TAU); ctx.fill();
        if (z.hp < z.max) {
          ctx.fillStyle = 'rgba(0,0,0,0.5)';
          ctx.fillRect(z.x - 15, z.y - z.r - 10, 30, 3);
          ctx.fillStyle = 'rgba(255, 120, 130, 0.9)';
          ctx.fillRect(z.x - 15, z.y - z.r - 10, 30 * Math.max(0, z.hp / z.max), 3);
        }
      }
      // gun + bullets
      ctx.save();
      ctx.translate(GUN.x, GUN.y);
      ctx.fillStyle = 'rgba(255, 200, 160, 0.9)';
      ctx.fillRect(0, -6, 34, 12);
      ctx.fillStyle = 'rgba(255, 179, 71, 0.55)';
      ctx.beginPath(); ctx.arc(0, 0, 12, 0, A.TAU); ctx.fill();
      ctx.restore();
      if (P.muzzle > 0) {
        ctx.fillStyle = 'rgba(255, 240, 180, 0.9)';
        ctx.beginPath(); ctx.arc(GUN.x + 38, GUN.y, 7, 0, A.TAU); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255, 240, 190, 0.95)';
      for (var b = 0; b < P.shots.length; b++) {
        var s2 = P.shots[b];
        ctx.beginPath(); ctx.arc(s2.x, s2.y, 3, 0, A.TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(255, 200, 120, 0.3)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(s2.x, s2.y); ctx.lineTo(s2.x - s2.vx * 0.012, s2.y - s2.vy * 0.012); ctx.stroke();
      }
      // aim
      if (P.aim && A.pointer.down) {
        ctx.strokeStyle = 'rgba(255, 220, 160, 0.35)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([5, 7]);
        ctx.beginPath(); ctx.moveTo(GUN.x, GUN.y); ctx.lineTo(P.aim.x, P.aim.y); ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(255, 220, 160, 0.6)';
        ctx.beginPath(); ctx.arc(P.aim.x, P.aim.y, 12, 0, A.TAU); ctx.stroke();
      }
      // timer / hud
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 236, 238, 0.92)';
      ctx.font = '600 22px ' + MONO;
      ctx.fillText('ZOMBIE SIEGE', 480, 30);
      var bw = 360, bx = 480 - bw / 2;
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.beginPath(); ctx.roundRect(bx, 52, bw, 5, 3); ctx.fill();
      ctx.fillStyle = P.time < 12 ? 'rgba(255, 90, 110, 0.95)' : 'rgba(255, 179, 71, 0.8)';
      ctx.beginPath(); ctx.roundRect(bx, 52, bw * Math.max(0, P.time / 60), 5, 3); ctx.fill();
      ctx.fillStyle = 'rgba(255, 200, 180, 0.55)';
      ctx.font = '9px ' + MONO;
      ctx.fillText(Math.ceil(P.time) + 's LEFT · TAP A GAP TO REPAIR (4 WOOD) · DRAG TO AIM', 480, 576);
      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 40, 70, ' + P.flash * 0.12 + ')';
        ctx.fillRect(0, 0, 960, 600);
      }
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.done) return;
      var gi = gapAt(x, y);
      if (gi >= 0) { repair(gi); return; }
      P.aim = { x: x, y: y };
      if (P.cool <= 0) { shoot(x, y); P.cool = 0.26; }
    },
    onPointerMove: function (x, y) {
      if (P.aim) P.aim = { x: x, y: y };
    },
    onPointerUp: function () {
      P.aim = null;
    }
  });
})();