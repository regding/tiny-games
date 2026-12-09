/* 078 · DIPLOMACY DICE / 骰子战争 — tap your land, then a neighbour; higher dice total takes a troop. */
(function () {
  'use strict';
  var A = Arcade, P = {};
  var PCOL = '#ffb347', ECOL = '#ff5f7a';

  function pips(v) {
    return [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]],
      [[-1, -1], [1, -1], [-1, 1], [1, 1]],
      [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
      [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]][v];
  }

  function die(ctx, x, y, v, col) {
    ctx.fillStyle = 'rgba(12,14,20,0.96)';
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, A.TAU);
    ctx.fill(); ctx.stroke();
    var d = pips(v);
    ctx.fillStyle = col;
    for (var i = 0; i < d.length; i++) {
      ctx.beginPath();
      ctx.arc(x + d[i][0] * 7, y + d[i][1] * 7, 3, 0, A.TAU);
      ctx.fill();
    }
  }

  function count(o) {
    var n = 0;
    for (var i = 0; i < 5; i++) if (P.own[i] === o) n++;
    return n;
  }

  function info() {
    A.setInfo('LAND ' + count(0) + '/5 · TURN ' + P.turns + (P.phase === 'aiWait' ? ' · AI' : ''));
  }

  function dice(n) {
    var a = [];
    for (var i = 0; i < n; i++) a.push(A.randInt(1, 6));
    return a;
  }

  function startAttack(from, to, byPlayer) {
    P.roll = {
      from: from, to: to, by: byPlayer ? 0 : 1,
      a: dice(Math.min(3, P.tr[from])), d: dice(Math.min(3, P.tr[to])),
      sa: dice(1), sd: dice(1), t: 0, j: 0, done: false, sumA: 0, sumD: 0
    };
    P.roll.sa = P.roll.a.slice(); P.roll.sd = P.roll.d.slice();
    P.phase = 'roll';
    P.sel = -1;
    A.sfx('tick');
    info();
  }

  function endCheck() {
    if (count(0) >= 4) { A.win({ score: P.turns, message: '四块领地归于你。用了 ' + P.turns + ' 个回合。' }); return true; }
    if (count(1) >= 4) { A.over({ score: 99, message: 'AI 拿下了四块领地。你守住了 ' + count(0) + ' 块，' + P.turns + ' 回合。' }); return true; }
    if (P.turns >= 40) { A.over({ score: 99, message: '四十回合仍未分胜负，谈判破裂。' }); return true; }
    return false;
  }

  function resolve() {
    var r = P.roll, sa = 0, sd = 0, i;
    for (i = 0; i < r.a.length; i++) sa += r.sa[i];
    for (i = 0; i < r.d.length; i++) sd += r.sd[i];
    r.sumA = sa; r.sumD = sd;
    r.done = true;
    var atk = r.from, def = r.to;
    if (sa > sd) {
      P.tr[def]--;
      if (P.tr[def] <= 0) {
        P.own[def] = r.by; P.tr[def] = 1; P.flash = 1;
        A.sfx('power'); A.buzz(18);
        A.burst(P.xs[def], P.y, 22, '255,179,71', { speed: 4, life: 0.8, size: 3 });
      } else { A.sfx('hit'); A.buzz(10); }
      P.msg = 'ATTACK WINS ' + sa + '–' + sd;
    } else {
      P.tr[atk]--;
      if (P.tr[atk] <= 0) {
        P.own[atk] = 1 - r.by; P.tr[atk] = 1; P.flash = 1;
        A.sfx('fail'); A.buzz(24);
        A.burst(P.xs[atk], P.y, 22, '255,95,122', { speed: 4, life: 0.8, size: 3 });
      } else { A.sfx('thud'); A.buzz(10); }
      P.msg = 'DEFENCE HOLDS ' + sd + '–' + sa;
    }
    P.last = { a: r.sa.slice(), d: r.sd.slice(), sa: sa, sd: sd, by: r.by };
    P.lastT = 1.6;
    A.setScore(P.turns); info();
    if (endCheck()) return;
    if (r.by === 0) { P.phase = 'aiWait'; P.aiT = 0.75; }
    else { P.phase = 'idle'; }
  }

  function aiMove() {
    var best = null, bestScore = -99, i, j;
    for (i = 0; i < 5; i++) {
      if (P.own[i] !== 1 || P.tr[i] < 2) continue;
      for (j = i - 1; j <= i + 1; j += 2) {
        if (j < 0 || j > 4 || P.own[j] !== 0) continue;
        var s = P.tr[i] - P.tr[j] + A.rand(0, 1.5);
        if (s > bestScore) { bestScore = s; best = [i, j]; }
      }
    }
    if (!best) { P.phase = 'idle'; info(); return; }
    startAttack(best[0], best[1], false);
  }

  function tap(x, y) {
    if (P.phase !== 'idle') return;
    var hit = -1, i;
    for (i = 0; i < 5; i++) if (A.dist(x, y, P.xs[i], P.y) < P.r + 16) hit = i;
    if (hit < 0) return;
    if (P.own[hit] === 0) {
      P.sel = P.sel === hit ? -1 : hit;
      A.sfx('click');
      return;
    }
    if (P.sel >= 0 && Math.abs(hit - P.sel) === 1) {
      P.turns++;
      startAttack(P.sel, hit, true);
    } else {
      P.msg = 'TAP YOUR LAND FIRST';
      A.sfx('tick');
    }
  }

  A.create({
    scoreLabel: 'TURNS', scoreMode: 'low',
    init: function () {
      P.own = [0, 1, 0, 1, 1];
      P.tr = [3, 2, 4, 3, 2];
      P.sel = -1; P.phase = 'idle'; P.turns = 0; P.roll = null;
      P.last = null; P.lastT = 0; P.aiT = 0; P.flash = 0;
      P.msg = 'TAP YOUR LAND, THEN A NEIGHBOUR';
      P.w = A.W; P.h = A.H; P.y = A.H * 0.47; P.r = A.W * 0.065;
      P.xs = [];
      var margin = A.W * 0.12, span = A.W - margin * 2;
      for (var i = 0; i < 5; i++) P.xs.push(margin + span * i / 4);
      P.stars = [];
      for (var k = 0; k < 40; k++) P.stars.push({ x: A.rand(A.W), y: A.rand(A.H), r: A.rand(0.5, 1.5), a: A.rand(0.05, 0.18) });
      A.setScore(0); info();
    },
    update: function (dt) {
      P.flash = Math.max(0, P.flash - dt * 3);
      if (P.lastT > 0) P.lastT -= dt;
      if (P.phase === 'roll') {
        var r = P.roll;
        r.t += dt; r.j += dt;
        if (r.t < 0.5 && r.j > 0.07) {
          r.j = 0;
          for (var i = 0; i < r.sa.length; i++) r.sa[i] = A.randInt(1, 6);
          for (var j = 0; j < r.sd.length; j++) r.sd[j] = A.randInt(1, 6);
        }
        if (r.t >= 0.55) resolve();
      } else if (P.phase === 'aiWait') {
        P.aiT -= dt;
        if (P.aiT <= 0) aiMove();
      }
    },
    draw: function (ctx, clock) {
      var W = A.W, H = A.H, accent = A.meta.accent;
      var bg = ctx.createRadialGradient(W / 2, P.y, 40, W / 2, P.y, W * 0.72);
      bg.addColorStop(0, 'rgba(46,26,12,0.85)');
      bg.addColorStop(0.6, '#0a0806');
      bg.addColorStop(1, '#030406');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      for (var s = 0; s < P.stars.length; s++) {
        var st = P.stars[s];
        ctx.fillStyle = 'rgba(255,220,170,' + st.a + ')';
        ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, A.TAU); ctx.fill();
      }

      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255,210,160,0.16)';
      ctx.font = '600 12px "Cascadia Code", Consolas, monospace';
      ctx.fillText('DIPLOMACY DICE', W / 2, 28);

      // roads
      ctx.strokeStyle = 'rgba(255,179,71,0.12)'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(P.xs[0], P.y); ctx.lineTo(P.xs[4], P.y); ctx.stroke();

      for (var i = 0; i < 5; i++) {
        var x = P.xs[i], own = P.own[i], col = own === 0 ? PCOL : ECOL;
        if (P.sel >= 0 && own === 1 && Math.abs(i - P.sel) === 1) {
          ctx.setLineDash([7, 7]);
          ctx.strokeStyle = 'rgba(255,230,180,' + (0.35 + Math.sin(clock * 6) * 0.2) + ')';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(x, P.y, P.r + 10, 0, A.TAU); ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.fillStyle = own === 0 ? 'rgba(255,179,71,0.09)' : 'rgba(255,95,122,0.09)';
        ctx.beginPath(); ctx.arc(x, P.y, P.r, 0, A.TAU); ctx.fill();
        ctx.strokeStyle = col; ctx.lineWidth = i === P.sel ? 4 : 2;
        ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = i === P.sel ? 20 : 7;
        ctx.beginPath(); ctx.arc(x, P.y, P.r, 0, A.TAU); ctx.stroke(); ctx.restore();

        for (var q = 0; q < 5; q++) {
          var px = x + (q - 2) * 10, py = P.y + P.r * 0.52;
          ctx.beginPath(); ctx.arc(px, py, 3.2, 0, A.TAU);
          ctx.fillStyle = q < P.tr[i] ? col : 'rgba(255,255,255,0.10)';
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(255,240,220,0.82)';
        ctx.font = '700 15px "Cascadia Code", Consolas, monospace';
        ctx.fillText(String(P.tr[i]), x, P.y - 6);
        ctx.fillStyle = own === 0 ? 'rgba(255,179,71,0.55)' : 'rgba(255,95,122,0.55)';
        ctx.font = '9px "Cascadia Code", Consolas, monospace';
        ctx.fillText(own === 0 ? 'YOU' : 'AI', x, P.y + P.r + 16);
      }

      // bottom report
      var by = H - 92;
      ctx.textAlign = 'center';
      if (P.phase === 'roll') {
        var r = P.roll, cx = W / 2;
        ctx.fillStyle = 'rgba(255,230,190,0.75)';
        ctx.font = '10px "Cascadia Code", Consolas, monospace';
        ctx.fillText('ATTACK', cx - 92, by - 34);
        ctx.fillText('DEFENCE', cx + 92, by - 34);
        for (var a = 0; a < r.sa.length; a++) die(ctx, cx - 120 + a * 48, by - 4, r.sa[a], PCOL);
        for (var d = 0; d < r.sd.length; d++) die(ctx, cx + 60 + d * 48, by - 4, r.sd[d], ECOL);
      } else if (P.lastT > 0 && P.last) {
        var L = P.last, cx2 = W / 2;
        for (var la = 0; la < L.a.length; la++) die(ctx, cx2 - 120 + la * 48, by - 4, L.a[la], PCOL);
        for (var ld = 0; ld < L.d.length; ld++) die(ctx, cx2 + 60 + ld * 48, by - 4, L.d[ld], ECOL);
        ctx.fillStyle = 'rgba(255,230,190,0.85)';
        ctx.font = '600 12px "Cascadia Code", Consolas, monospace';
        ctx.fillText(P.msg + '  (' + L.sa + '–' + L.sd + ')', W / 2, by - 42);
      } else {
        ctx.fillStyle = 'rgba(255,210,160,' + (0.45 + Math.sin(clock * 2.4) * 0.12) + ')';
        ctx.font = '11px "Cascadia Code", Consolas, monospace';
        ctx.fillText(P.msg, W / 2, by);
      }
      ctx.fillStyle = 'rgba(255,190,140,0.3)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('CONQUER 4 OF 5 LANDS · LOWEST TURNS WINS', W / 2, H - 26);
      if (P.flash > 0) { ctx.fillStyle = 'rgba(255,80,120,' + P.flash * 0.16 + ')'; ctx.fillRect(0, 0, W, H); }
    },
    onPointerDown: function (x, y) { tap(x, y); }
  });
})();
