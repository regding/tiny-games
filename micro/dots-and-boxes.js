/* 097 · DOTS & BOXES / 点格棋 — claim more boxes than a greedy little AI. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var N = 5, S = 116, X0 = 148, Y0 = 176;
  var YOU = '#ffc46a', AI = '#7cc7ff';
  function dotX(i) { return X0 + i * S; }
  function dotY(j) { return Y0 + j * S; }
  function reset() {
    P.H = []; P.V = []; P.owner = []; P.Ho = []; P.Vo = [];
    for (var y = 0; y < 5; y++) P.H.push(new Array(4).fill(false));
    for (var y2 = 0; y2 < 4; y2++) P.V.push(new Array(5).fill(false));
    for (var b = 0; b < 4; b++) P.owner.push([0, 0, 0, 0]);
    for (var hh = 0; hh < 5; hh++) P.Ho.push(new Array(4).fill(0));
    for (var vv = 0; vv < 4; vv++) P.Vo.push(new Array(5).fill(0));
    P.you = 0;
    P.ai = 0;
    P.turn = 'you';
    P.aiT = 0;
    P.phase = 'play';
    P.flash = 0;
    P.last = null;
    A.setScore(0);
    A.setInfo('YOU 0 · AI 0 · YOUR TURN');
  }
  function boxDone(x, y) {
    return P.H[y][x] && P.H[y + 1][x] && P.V[y][x] && P.V[y][x + 1];
  }
  function sides(x, y) {
    return (P.H[y][x] ? 1 : 0) + (P.H[y + 1][x] ? 1 : 0) +
      (P.V[y][x] ? 1 : 0) + (P.V[y][x + 1] ? 1 : 0);
  }
  function edgeFree(e) {
    return e.t === 'h' ? !P.H[e.j][e.i] : !P.V[e.j][e.i];
  }
  function applyEdge(e, who) {
    if (e.t === 'h') { P.H[e.j][e.i] = true; P.Ho[e.j][e.i] = who; }
    else { P.V[e.j][e.i] = true; P.Vo[e.j][e.i] = who; }
    var got = [];
    // boxes touching this edge
    if (e.t === 'h') {
      if (e.j > 0 && boxDone(e.i, e.j - 1) && !P.owner[e.j - 1][e.i]) got.push([e.i, e.j - 1]);
      if (e.j < 4 && boxDone(e.i, e.j) && !P.owner[e.j][e.i]) got.push([e.i, e.j]);
    } else {
      if (e.i > 0 && boxDone(e.i - 1, e.j) && !P.owner[e.j][e.i - 1]) got.push([e.i - 1, e.j]);
      if (e.i < 4 && boxDone(e.i, e.j) && !P.owner[e.j][e.i]) got.push([e.i, e.j]);
    }
    for (var i = 0; i < got.length; i++) {
      var bx = got[i][0], by = got[i][1];
      P.owner[by][bx] = who;
      if (who === 'you') P.you++; else P.ai++;
      var cx = dotX(bx) + S / 2, cy = dotY(by) + S / 2;
      A.sfx('coin');
      A.buzz(6);
      A.burst(cx, cy, 12, who === 'you' ? '255,196,106' : '124,199,255', { speed: 3, life: 0.55, size: 2.5 });
    }
    A.setScore(P.you);
    P.last = e;
    return got.length;
  }
  function finish() {
    P.phase = 'done';
    if (P.you > P.ai) {
      A.win({ score: P.you, message: '你以 ' + P.you + ' : ' + P.ai + ' 拿下这张棋盘。' });
    } else {
      A.over({
        score: P.you,
        title: P.you === P.ai ? 'DRAW' : 'AI WINS',
        message: '终局 ' + P.you + ' : ' + P.ai + '。'
      });
    }
  }
  function allDone() {
    return P.you + P.ai >= 16;
  }
  function refreshTurn() {
    A.setInfo('YOU ' + P.you + ' · AI ' + P.ai + ' · ' +
      (P.phase === 'done' ? 'FINISHED' : P.turn === 'you' ? 'YOUR TURN' : 'AI THINKING'));
  }
  function playerMove(e) {
    if (P.phase !== 'play' || P.turn !== 'you' || !edgeFree(e)) { A.sfx('tick'); return; }
    var got = applyEdge(e, 'you');
    refreshTurn();
    if (allDone()) { finish(); return; }
    if (got > 0) return;
    P.turn = 'ai';
    P.aiT = 0.45;
    refreshTurn();
  }
  function candidates() {
    var list = [];
    for (var y = 0; y < 5; y++) {
      for (var x = 0; x < 4; x++) if (!P.H[y][x]) list.push({ t: 'h', i: x, j: y });
    }
    for (var y2 = 0; y2 < 4; y2++) {
      for (var x2 = 0; x2 < 5; x2++) if (!P.V[y2][x2]) list.push({ t: 'v', i: x2, j: y2 });
    }
    return list;
  }
  function riskOf(e) {
    var risky = 0;
    var touches = [];
    if (e.t === 'h') {
      if (e.j > 0) touches.push([e.i, e.j - 1]);
      if (e.j < 4) touches.push([e.i, e.j]);
    } else {
      if (e.i > 0) touches.push([e.i - 1, e.j]);
      if (e.i < 4) touches.push([e.i, e.j]);
    }
    for (var i = 0; i < touches.length; i++) {
      var bx = touches[i][0], by = touches[i][1];
      if (P.owner[by][bx]) continue;
      if (sides(bx, by) === 2) risky++;
    }
    return risky;
  }
  function aiMove() {
    var list = candidates();
    if (!list.length) return;
    var best = null, bestScore = -1e9;
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      var score = 0;
      // immediate box count (simulate cheaply)
      var gain = 0;
      if (e.t === 'h') {
        P.H[e.j][e.i] = true;
        if (e.j > 0 && boxDone(e.i, e.j - 1) && !P.owner[e.j - 1][e.i]) gain++;
        if (e.j < 4 && boxDone(e.i, e.j) && !P.owner[e.j][e.i]) gain++;
      } else {
        P.V[e.j][e.i] = true;
        if (e.i > 0 && boxDone(e.i - 1, e.j) && !P.owner[e.j][e.i - 1]) gain++;
        if (e.i < 4 && boxDone(e.i, e.j) && !P.owner[e.j][e.i]) gain++;
      }
      if (e.t === 'h') P.H[e.j][e.i] = false; else P.V[e.j][e.i] = false;
      score = gain * 100 - riskOf(e) * 3 + A.rand();
      if (score > bestScore) { bestScore = score; best = e; }
    }
    var got = applyEdge(best, 'ai');
    refreshTurn();
    if (allDone()) { finish(); return; }
    if (got > 0) {
      P.aiT = 0.4;
    } else {
      P.turn = 'you';
      refreshTurn();
    }
  }
  function nearestEdge(x, y) {
    var best = null, bd = 1e9;
    function d2seg(x1, y1, x2, y2) {
      var vx = x2 - x1, vy = y2 - y1;
      var t = A.clamp(((x - x1) * vx + (y - y1) * vy) / (vx * vx + vy * vy), 0, 1);
      var dx = x - (x1 + vx * t), dy = y - (y1 + vy * t);
      return dx * dx + dy * dy;
    }
    for (var j = 0; j < 5; j++) {
      for (var i = 0; i < 4; i++) {
        var d = d2seg(dotX(i), dotY(j), dotX(i + 1), dotY(j));
        if (d < bd) { bd = d; best = { t: 'h', i: i, j: j }; }
      }
    }
    for (var j2 = 0; j2 < 4; j2++) {
      for (var i2 = 0; i2 < 5; i2++) {
        var d2 = d2seg(dotX(i2), dotY(j2), dotX(i2), dotY(j2 + 1));
        if (d2 < bd) { bd = d2; best = { t: 'v', i: i2, j: j2 }; }
      }
    }
    return bd <= 30 * 30 ? best : null;
  }
  A.create({
    scoreLabel: 'BOXES',
    init: function () {
      reset();
      P.hover = null;
    },
    update: function (dt) {
      P.flash = Math.max(0, P.flash - dt * 3);
      if (P.phase === 'play' && P.turn === 'ai') {
        P.aiT -= dt;
        if (P.aiT <= 0) aiMove();
      }
    },
    draw: function (ctx, clock) {
      ctx.clearRect(0, 0, 760, 760);
      var accent = A.meta.accent;
      var bg = ctx.createRadialGradient(380, 400, 50, 380, 400, 580);
      bg.addColorStop(0, 'rgba(36, 26, 8, 0.96)');
      bg.addColorStop(0.65, '#0a0907');
      bg.addColorStop(1, '#04050a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 760, 760);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 244, 220, 0.95)'; ctx.font = '600 24px "Cascadia Code", Consolas, monospace';
      ctx.fillText('DOTS & BOXES', 380, 48);
      ctx.fillStyle = 'rgba(255, 196, 106, 0.55)'; ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TAP AN EDGE · CLOSE A BOX TO KEEP YOUR TURN', 380, 76);
      // claimed boxes
      for (var by = 0; by < 4; by++) {
        for (var bx = 0; bx < 4; bx++) {
          var own = P.owner[by][bx];
          if (!own) continue;
          var col = own === 'you' ? YOU : AI;
          ctx.fillStyle = own === 'you' ? 'rgba(255, 196, 106, 0.14)' : 'rgba(124, 199, 255, 0.11)';
          ctx.fillRect(dotX(bx) + 5, dotY(by) + 5, S - 10, S - 10);
          ctx.strokeStyle = col; ctx.globalAlpha = 0.35; ctx.lineWidth = 1;
          ctx.strokeRect(dotX(bx) + 8, dotY(by) + 8, S - 16, S - 16);
          ctx.globalAlpha = 0.5; ctx.fillStyle = col;
          ctx.font = '600 15px "Cascadia Code", Consolas, monospace';
          ctx.fillText(own === 'you' ? 'Y' : 'A', dotX(bx) + S / 2, dotY(by) + S / 2 + 1);
          ctx.globalAlpha = 1;
        }
      }
      // hover preview
      if (P.hover && P.phase === 'play' && P.turn === 'you' && edgeFree(P.hover)) {
        var he = P.hover;
        ctx.strokeStyle = 'rgba(255, 230, 180, 0.5)'; ctx.lineWidth = 4;
        ctx.beginPath();
        if (he.t === 'h') { ctx.moveTo(dotX(he.i), dotY(he.j)); ctx.lineTo(dotX(he.i + 1), dotY(he.j)); }
        else { ctx.moveTo(dotX(he.i), dotY(he.j)); ctx.lineTo(dotX(he.i), dotY(he.j + 1)); }
        ctx.stroke();
      }
      // drawn edges
      ctx.lineCap = 'round';
      for (var hj = 0; hj < 5; hj++) {
        for (var hi = 0; hi < 4; hi++) {
          if (!P.H[hj][hi]) continue;
          var yEdge = dotY(hj);
          ctx.strokeStyle = P.Ho[hj][hi] === 'you' ? YOU : AI;
          ctx.globalAlpha = 0.85; ctx.lineWidth = 5;
          if (P.last && P.last.t === 'h' && P.last.i === hi && P.last.j === hj) ctx.lineWidth = 7;
          ctx.beginPath(); ctx.moveTo(dotX(hi), yEdge); ctx.lineTo(dotX(hi + 1), yEdge); ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
      for (var vj = 0; vj < 4; vj++) {
        for (var vi = 0; vi < 5; vi++) {
          if (!P.V[vj][vi]) continue;
          var xEdge = dotX(vi);
          ctx.strokeStyle = P.Vo[vj][vi] === 'you' ? YOU : AI;
          ctx.globalAlpha = 0.85; ctx.lineWidth = 5;
          if (P.last && P.last.t === 'v' && P.last.i === vi && P.last.j === vj) ctx.lineWidth = 7;
          ctx.beginPath(); ctx.moveTo(xEdge, dotY(vj)); ctx.lineTo(xEdge, dotY(vj + 1)); ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
      // dots
      for (var y = 0; y < 5; y++) {
        for (var x = 0; x < 5; x++) {
          ctx.fillStyle = 'rgba(255, 240, 210, 0.8)';
          ctx.beginPath(); ctx.arc(dotX(x), dotY(y), 6, 0, A.TAU); ctx.fill();
          ctx.fillStyle = 'rgba(255, 196, 106, 0.22)';
          ctx.beginPath(); ctx.arc(dotX(x), dotY(y), 12, 0, A.TAU); ctx.fill();
        }
      }
      // footer
      ctx.fillStyle = 'rgba(255, 236, 200, 0.9)'; ctx.font = '600 14px "Cascadia Code", Consolas, monospace';
      ctx.fillText('YOU ' + P.you, 210, 690);
      ctx.fillStyle = 'rgba(124, 199, 255, 0.85)'; ctx.fillText('AI ' + P.ai, 550, 690);
      ctx.fillStyle = P.turn === 'you' ? 'rgba(255, 196, 106, 0.75)' : 'rgba(124, 199, 255, 0.65)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText(P.phase === 'done' ? 'BOARD COMPLETE' : P.turn === 'you' ? 'YOUR TURN' : 'AI THINKING...', 380, 722);
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.phase !== 'play' || P.turn !== 'you') return;
      var e = nearestEdge(x, y);
      if (e) playerMove(e);
    },
    onPointerMove: function (x, y) {
      P.hover = nearestEdge(x, y);
    }
  });
})();