/* 070 · TOWER DEFENSE - build turrets on three pads and survive five waves. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var MONO = '"Cascadia Code", Consolas, monospace';
  var PATH = [[-30, 140], [190, 140], [190, 340], [370, 340], [370, 140], [550, 140], [550, 380], [730, 380], [880, 380]];
  var PADS = [{ x: 330, y: 240 }, { x: 465, y: 270 }, { x: 650, y: 250 }];
  var WAVES = [{ n: 5, i: 0.95, hp: 30, sp: 62 }, { n: 7, i: 0.9, hp: 44, sp: 66 }, { n: 9, i: 0.85, hp: 60, sp: 70 }, { n: 11, i: 0.8, hp: 78, sp: 74 }, { n: 13, i: 0.75, hp: 98, sp: 78 }];
  var TYPES = [
    { name: 'FAST', cost: 20, rate: 0.3, dmg: 7, range: 162, color: '#5ef2c0' },
    { name: 'SPLASH', cost: 40, rate: 0.9, dmg: 16, range: 168, color: '#ffb347', splash: 48 },
    { name: 'SLOW', cost: 32, rate: 0.6, dmg: 6, range: 158, color: '#64d2ff', slow: 1.3 }
  ];
  var SEGS = [], TOTAL = 0;
  (function () {
    for (var i = 0; i < PATH.length - 1; i++) {
      var a = PATH[i], b = PATH[i + 1], len = A.dist(a[0], a[1], b[0], b[1]);
      SEGS.push({ a: a, b: b, len: len, at: TOTAL });
      TOTAL += len;
    }
  })();
  function pointAt(d) {
    if (d < 0) d = 0;
    for (var i = 0; i < SEGS.length; i++) {
      var s = SEGS[i];
      if (d <= s.at + s.len) {
        var k = (d - s.at) / s.len;
        return { x: A.lerp(s.a[0], s.b[0], k), y: A.lerp(s.a[1], s.b[1], k) };
      }
    }
    return { x: PATH[PATH.length - 1][0], y: PATH[PATH.length - 1][1] };
  }
  function sync() {
    var s = 'WAVE ' + P.waveNo + '/5 · GOLD ' + P.gold + ' · CORE ' + Math.max(0, Math.ceil(P.core)); if (s !== P.info) { P.info = s; A.setInfo(s); }
  }
  function btnRect(i) { return { x: 480 + (i - 1) * 190 - 85, y: 512, w: 170, h: 64 }; }
  function padAt(x, y) {
    for (var i = 0; i < PADS.length; i++) if (A.dist(x, y, PADS[i].x, PADS[i].y) < 42) return i; return -1;
  }
  function buy(i, type) {
    var pad = P.pads[i], cfg = TYPES[type];
    if (pad.t || P.gold < cfg.cost) { A.sfx('tick'); return; }
    P.gold -= cfg.cost;
    pad.t = { type: type, lvl: 1, cool: 0, ang: 0 };
    P.selPad = -1; A.sfx('power'); A.buzz(10);
    A.burst(pad.x, pad.y, 16, '94,242,192', { speed: 3.2, life: 0.55 });
    sync();
  }
  function upgrade(i) {
    var pad = P.pads[i], t = pad.t, cost = 30 + t.lvl * 20;
    if (t.lvl >= 3 || P.gold < cost) { A.sfx('tick'); return; }
    P.gold -= cost;
    t.lvl++; A.sfx('power'); A.buzz(10);
    A.burst(pad.x, pad.y, 14, '255, 210, 120', { speed: 3, life: 0.5 });
    sync();
  }
  function spawn() {
    var w = WAVES[P.waveNo - 1];
    P.enemies.push({ d: 0, hp: w.hp, max: w.hp, speed: w.sp + A.rand(-5, 5), slow: 0, r: 12, x: -40, y: 140 });
  }
  function kill(e) {
    var i = P.enemies.indexOf(e);
    if (i < 0) return;
    P.enemies.splice(i, 1);
    P.kills++; P.gold += 7; A.setScore(P.kills); A.sfx('pop');
    A.burst(e.x, e.y, 12, '94,242,192', { speed: 3, life: 0.5 });
    sync();
  }
  function hurt(e, dmg) { if (e.hp <= 0) return; e.hp -= dmg; if (e.hp <= 0) kill(e); }
  function splash(x, y, dmg, skip) {
    for (var i = P.enemies.length - 1; i >= 0; i--) {
      var e = P.enemies[i];
      if (e !== skip && A.dist(x, y, e.x, e.y) < 48) hurt(e, dmg * 0.7);
    }
  }
  function leak(e) {
    var i = P.enemies.indexOf(e);
    if (i >= 0) P.enemies.splice(i, 1);
    P.core -= 12; A.shake(10); A.sfx('thud');
    A.burst(880, 380, 18, '255, 90, 100', { speed: 3.5, life: 0.6 });
    if (P.core <= 0) {
      P.core = 0;
      A.over({ score: P.kills, message: 'The core fell on wave ' + P.waveNo + '.' });
    }
    sync();
  }
  A.create({
    scoreLabel: 'KILLS',
    init: function () {
      P.enemies = []; P.shots = [];
      P.pads = PADS.map(function (p) { return { x: p.x, y: p.y, t: null }; });
      P.gold = 60; P.core = 100; P.kills = 0;
      P.waveNo = 1; P.spawned = 0; P.spawnT = 2.4;
      P.phase = 'wave'; P.breakT = 0; P.selPad = -1; P.bannerT = 0; P.info = '';
      A.setScore(0);
      sync();
    },
    update: function (dt) {
      if (P.bannerT > 0) P.bannerT -= dt;
      if (P.phase === 'wave') {
        var w = WAVES[P.waveNo - 1];
        if (P.spawned < w.n) {
          P.spawnT -= dt;
          if (P.spawnT <= 0) { spawn(); P.spawned++; P.spawnT = w.i; }
        }
        if (P.spawned >= w.n) {
          if (P.waveNo >= 5) P.phase = 'final';
          else { P.phase = 'break'; P.breakT = 1.4; P.bannerT = 1.4; }
        }
      } else if (P.phase === 'break') {
        P.breakT -= dt;
        if (P.breakT <= 0) {
          P.waveNo++; P.spawned = 0; P.spawnT = 0.6; P.phase = 'wave'; P.bannerT = 1.4;
          sync();
        }
      }
      for (var i = P.enemies.length - 1; i >= 0; i--) {
        var e = P.enemies[i];
        if (e.slow > 0) e.slow -= dt;
        e.d += e.speed * (e.slow > 0 ? 0.45 : 1) * dt;
        var pt = pointAt(e.d);
        e.x = pt.x; e.y = pt.y;
        if (e.d >= TOTAL) leak(e);
      }
      for (var p = 0; p < P.pads.length; p++) {
        var pad = P.pads[p];
        if (!pad.t) continue;
        var t = pad.t, cfg = TYPES[t.type];
        var dmg = cfg.dmg * (1 + 0.35 * (t.lvl - 1));
        var rate = cfg.rate / (1 + 0.15 * (t.lvl - 1));
        t.cool -= dt;
        var target = null, bestD = -1;
        for (var k = 0; k < P.enemies.length; k++) {
          var en = P.enemies[k];
          if (en.hp > 0 && A.dist(pad.x, pad.y, en.x, en.y) < cfg.range && en.d > bestD) { target = en; bestD = en.d; }
        }
        if (target) t.ang = Math.atan2(target.y - pad.y, target.x - pad.x);
        if (target && t.cool <= 0) {
          t.cool = rate;
          P.shots.push({ x: pad.x, y: pad.y, tx: target.x, ty: target.y, target: target, dmg: dmg, splash: cfg.splash || 0, slow: cfg.slow || 0, speed: 470, life: 1.4 });
        }
      }
      for (var s = P.shots.length - 1; s >= 0; s--) {
        var sh = P.shots[s], tgt = sh.target;
        if (tgt && tgt.hp > 0 && P.enemies.indexOf(tgt) >= 0) { sh.tx = tgt.x; sh.ty = tgt.y; }
        var ang = Math.atan2(sh.ty - sh.y, sh.tx - sh.x);
        sh.x += Math.cos(ang) * sh.speed * dt;
        sh.y += Math.sin(ang) * sh.speed * dt;
        sh.life -= dt;
        var hit = false;
        if (tgt && tgt.hp > 0 && P.enemies.indexOf(tgt) >= 0 && A.dist(sh.x, sh.y, tgt.x, tgt.y) < 15) {
          hurt(tgt, sh.dmg);
          if (sh.splash) splash(tgt.x, tgt.y, sh.dmg, tgt);
          if (sh.slow && tgt.hp > 0) tgt.slow = sh.slow;
          hit = true;
        } else if ((!tgt || tgt.hp <= 0) && A.dist(sh.x, sh.y, sh.tx, sh.ty) < 12) hit = true;
        if (hit || sh.life <= 0) P.shots.splice(s, 1);
      }
      if (P.phase === 'final' && P.enemies.length === 0) {
        A.win({ score: P.kills, message: 'Five waves cleared. Core ' + Math.ceil(P.core) + '.' });
      }
    },
    draw: function (ctx, clock) {
      var bg = ctx.createRadialGradient(480, 300, 60, 480, 300, 620);
      bg.addColorStop(0, 'rgba(6, 34, 28, 0.95)');
      bg.addColorStop(0.72, '#040b0c');
      bg.addColorStop(1, '#020507');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, 960, 600);
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(PATH[0][0], PATH[0][1]);
      for (var i = 1; i < PATH.length; i++) ctx.lineTo(PATH[i][0], PATH[i][1]);
      ctx.strokeStyle = 'rgba(94, 242, 192, 0.08)'; ctx.lineWidth = 46; ctx.stroke();
      ctx.strokeStyle = 'rgba(94, 242, 192, 0.16)'; ctx.lineWidth = 30; ctx.stroke();
      ctx.strokeStyle = 'rgba(180, 255, 230, 0.16)'; ctx.lineWidth = 1.5;
      ctx.setLineDash([10, 14]); ctx.stroke(); ctx.setLineDash([]);
      ctx.save();
      ctx.shadowColor = '#5ef2c0'; ctx.shadowBlur = 24;
      ctx.fillStyle = 'rgba(16, 40, 34, 0.95)'; ctx.strokeStyle = 'rgba(94, 242, 192, 0.9)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(880, 380, 34, 0, A.TAU); ctx.fill(); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = 'rgba(94, 242, 192, ' + (0.45 + Math.sin(clock * 3) * 0.12) + ')';
      ctx.beginPath(); ctx.arc(880, 380, 15, 0, A.TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(820, 430, 120, 6);
      ctx.fillStyle = P.core < 35 ? '#ff5a6e' : '#5ef2c0';
      ctx.fillRect(820, 430, 120 * Math.max(0, P.core / 100), 6);
      for (var p = 0; p < P.pads.length; p++) {
        var pad = P.pads[p], sel = p === P.selPad;
        ctx.strokeStyle = sel ? 'rgba(255, 230, 160, 0.9)' : 'rgba(94, 242, 192, 0.28)';
        ctx.lineWidth = sel ? 2.5 : 1.5;
        ctx.setLineDash(pad.t ? [] : [5, 7]);
        ctx.beginPath(); ctx.arc(pad.x, pad.y, 34, 0, A.TAU); ctx.stroke();
        ctx.setLineDash([]);
        if (!pad.t) {
          ctx.fillStyle = 'rgba(94, 242, 192, ' + (0.25 + Math.sin(clock * 2 + p) * 0.08) + ')';
          ctx.font = '600 26px ' + MONO; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('+', pad.x, pad.y + 1);
        } else {
          var cfg = TYPES[pad.t.type];
          ctx.save(); ctx.translate(pad.x, pad.y);
          ctx.fillStyle = 'rgba(8, 20, 20, 0.95)'; ctx.strokeStyle = cfg.color; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(0, 0, 20, 0, A.TAU); ctx.fill(); ctx.stroke();
          ctx.rotate(pad.t.ang); ctx.fillStyle = cfg.color; ctx.fillRect(6, -3.5, 18, 7);
          ctx.restore();
          for (var lv = 0; lv < pad.t.lvl; lv++) {
            ctx.fillStyle = 'rgba(255, 220, 140, 0.85)';
            ctx.beginPath(); ctx.arc(pad.x - 8 + lv * 8, pad.y + 27, 2.4, 0, A.TAU); ctx.fill();
          }
        }
      }
      for (var e = 0; e < P.enemies.length; e++) {
        var en = P.enemies[e];
        if (en.hp <= 0) continue;
        ctx.save();
        ctx.shadowColor = '#ff5a6e'; ctx.shadowBlur = 12;
        ctx.fillStyle = en.slow > 0 ? 'rgba(120, 200, 255, 0.9)' : 'rgba(255, 90, 110, 0.9)';
        ctx.beginPath(); ctx.arc(en.x, en.y, en.r, 0, A.TAU); ctx.fill();
        ctx.restore();
        ctx.strokeStyle = 'rgba(255, 220, 220, 0.5)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(en.x, en.y, en.r + 2, 0, A.TAU); ctx.stroke();
        ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(en.x - 13, en.y - en.r - 10, 26, 4);
        ctx.fillStyle = '#ff7a8a';
        ctx.fillRect(en.x - 13, en.y - en.r - 10, 26 * Math.max(0, en.hp / en.max), 4);
      }
      ctx.fillStyle = 'rgba(220, 255, 245, 0.9)';
      for (var s = 0; s < P.shots.length; s++) {
        ctx.beginPath(); ctx.arc(P.shots[s].x, P.shots[s].y, 3, 0, A.TAU); ctx.fill();
      }
      if (P.selPad >= 0) {
        ctx.fillStyle = 'rgba(6, 16, 16, 0.94)'; ctx.strokeStyle = 'rgba(94, 242, 192, 0.3)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.roundRect(190, 500, 580, 84, 14); ctx.fill(); ctx.stroke();
        for (var b = 0; b < 3; b++) {
          var r = btnRect(b), cfg2 = TYPES[b], afford = P.gold >= cfg2.cost;
          ctx.fillStyle = afford ? 'rgba(94, 242, 192, 0.12)' : 'rgba(255,255,255,0.03)';
          ctx.strokeStyle = afford ? 'rgba(94, 242, 192, 0.55)' : 'rgba(255,255,255,0.1)';
          ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 10); ctx.fill(); ctx.stroke();
          ctx.fillStyle = afford ? cfg2.color : 'rgba(255,255,255,0.25)';
          ctx.font = '600 15px ' + MONO; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(cfg2.name, r.x + r.w / 2, r.y + 20);
          ctx.fillStyle = afford ? 'rgba(230, 255, 245, 0.8)' : 'rgba(255,255,255,0.22)';
          ctx.font = '11px ' + MONO;
          ctx.fillText(cfg2.cost + ' GOLD', r.x + r.w / 2, r.y + 45);
        }
      } else {
        ctx.fillStyle = 'rgba(150, 240, 210, 0.3)'; ctx.font = '9px ' + MONO; ctx.textAlign = 'center';
        ctx.fillText('TAP A PAD TO BUILD · TAP A TURRET TO UPGRADE', 480, 570);
      }
      if (P.bannerT > 0) {
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(220, 255, 240, ' + Math.min(1, P.bannerT) * 0.9 + ')';
        ctx.font = '600 30px ' + MONO;
        ctx.fillText(P.phase === 'break' ? 'NEXT WAVE' : 'WAVE ' + P.waveNo, 480, 62);
        ctx.fillStyle = 'rgba(94, 242, 192, 0.5)'; ctx.font = '10px ' + MONO;
        ctx.fillText(P.phase === 'break' ? 'BUILD NOW' : 'INCOMING', 480, 88);
      }
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      var p = padAt(x, y);
      if (p >= 0) {
        if (P.pads[p].t) { upgrade(p); P.selPad = -1; }
        else { P.selPad = P.selPad === p ? -1 : p; A.sfx('click'); }
        return;
      }
      if (P.selPad >= 0) {
        for (var b = 0; b < 3; b++) {
          var r = btnRect(b);
          if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) { buy(P.selPad, b); return; }
        }
        P.selPad = -1;
      }
    }
  });
})();

