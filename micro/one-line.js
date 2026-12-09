/* 093 · ONE LINE / 一笔画 — trace all three Euler graphs without lifting. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var GRAPHS = [
    {
      nodes: [[260, 320], [500, 320], [500, 540], [260, 540]],
      edges: [[0, 1], [1, 2], [2, 3], [3, 0]]
    },
    {
      nodes: [[260, 320], [500, 320], [500, 540], [260, 540]],
      edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2]]
    },
    {
      nodes: [[260, 420], [500, 420], [500, 550], [260, 550], [380, 290]],
      edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [1, 4]]
    }
  ];
  var DMAX = 20;

  function G() { return GRAPHS[P.gi]; }

  function edgeIndex(a, b) {
    var es = G().edges;
    for (var i = 0; i < es.length; i++) {
      if ((es[i][0] === a && es[i][1] === b) || (es[i][0] === b && es[i][1] === a)) return i;
    }
    return -1;
  }

  function startGraph() {
    P.phase = 'play';
    P.used = G().edges.map(function () { return false; });
    P.current = -1;
    P.strokeLen = 0;
    P.active = false;
    P.pulse = 0;
    P.doneT = 0;
    A.setInfo('GRAPH ' + (P.gi + 1) + '/3 · ATTEMPTS ' + P.attempts);
  }

  function resetStroke(penalty) {
    if (penalty) {
      P.attempts++;
      P.flash = 1;
      A.shake(12);
      A.buzz(25);
      A.sfx('fail');
      A.setInfo('GRAPH ' + (P.gi + 1) + '/3 · ATTEMPTS ' + P.attempts);
      A.setScore(P.attempts);
      if (P.attempts > DMAX) {
        A.over({ score: P.attempts, title: 'OUT OF TRIES', message: '一笔画没完成，用了 ' + P.attempts + ' 次尝试。' });
        return;
      }
    } else {
      A.sfx('tick');
    }
    P.used = G().edges.map(function () { return false; });
    P.current = -1;
    P.strokeLen = 0;
    P.active = false;
  }

  function tryMove(i) {
    if (i === P.current) return;
    var e = edgeIndex(P.current, i);
    if (e < 0) return;
    if (P.used[e]) { resetStroke(true); return; }
    P.used[e] = true;
    P.strokeLen++;
    P.current = i;
    P.pulse = 1;
    A.sfx('tick');
    A.buzz(3);
    A.burst(G().nodes[i][0], G().nodes[i][1], 7, '94,242,192', { speed: 2.4, life: 0.4, size: 2 });
    if (P.strokeLen === G().edges.length) {
      P.active = false;
      P.phase = 'done';
      P.doneT = 1.1;
      A.sfx('coin');
      A.burst(380, 420, 30, '94,242,192', { speed: 5, life: 0.8, size: 3 });
      if (P.gi >= GRAPHS.length - 1) {
        A.setInfo('ALL GRAPHS CLEARED · ATTEMPTS ' + P.attempts);
        A.win({ score: P.attempts, message: '三张图一笔画完，只用了 ' + P.attempts + ' 次尝试。' });
      }
    }
  }

  function nearestDot(x, y) {
    var nodes = G().nodes;
    var best = -1, bd = 1e9;
    for (var i = 0; i < nodes.length; i++) {
      var d = (x - nodes[i][0]) * (x - nodes[i][0]) + (y - nodes[i][1]) * (y - nodes[i][1]);
      if (d < bd) { bd = d; best = i; }
    }
    return bd <= 38 * 38 ? best : -1;
  }

  A.create({
    scoreLabel: 'ATTEMPTS',
    scoreMode: 'low',
    init: function () {
      P.gi = 0;
      P.attempts = 1;
      P.flash = 0;
      P.pulse = 0;
      P.active = false;
      P.dragging = false;
      P.cursor = null;
      P.phase = 'play';
      P.used = [];
      P.current = -1;
      P.strokeLen = 0;
      A.setScore(P.attempts);
      A.setInfo('GRAPH 1/3 · ATTEMPTS ' + P.attempts);
      P.used = G().edges.map(function () { return false; });
    },
    update: function (dt) {
      P.flash = Math.max(0, P.flash - dt * 3);
      P.pulse = Math.max(0, P.pulse - dt * 3);
      if (P.phase === 'done') {
        P.doneT -= dt;
        if (P.doneT <= 0 && P.gi < GRAPHS.length - 1) {
          P.gi++;
          P.attempts++;
          A.setScore(P.attempts);
          startGraph();
        }
      }
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      ctx.clearRect(0, 0, 760, 760);
      var bg = ctx.createRadialGradient(380, 400, 40, 380, 400, 560);
      bg.addColorStop(0, 'rgba(8, 40, 34, 0.95)');
      bg.addColorStop(0.65, '#060b10');
      bg.addColorStop(1, '#03060a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 760, 760);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(230, 255, 246, 0.95)';
      ctx.font = '600 24px "Cascadia Code", Consolas, monospace';
      ctx.fillText('ONE LINE', 380, 48);
      ctx.fillStyle = 'rgba(94, 242, 192, 0.55)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('DRAG ONE STROKE · COVER EVERY EDGE ONCE', 380, 76);

      var g = G();
      var es = g.edges;

      // faint edges
      ctx.lineCap = 'round';
      for (var i = 0; i < es.length; i++) {
        var a = g.nodes[es[i][0]], b = g.nodes[es[i][1]];
        ctx.strokeStyle = P.used[i] ? accent : 'rgba(160, 230, 210, 0.16)';
        ctx.lineWidth = P.used[i] ? 7 : 3;
        if (P.used[i]) {
          ctx.save();
          ctx.shadowColor = accent;
          ctx.shadowBlur = 16;
        }
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
        if (P.used[i]) ctx.restore();
      }

      // drag preview from current dot
      if (P.active && P.current >= 0 && P.cursor) {
        var c = g.nodes[P.current];
        ctx.strokeStyle = 'rgba(220, 255, 242, 0.35)';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 10]);
        ctx.beginPath();
        ctx.moveTo(c[0], c[1]);
        ctx.lineTo(P.cursor.x, P.cursor.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // dots
      for (var n = 0; n < g.nodes.length; n++) {
        var nd = g.nodes[n];
        var isCur = P.current === n;
        ctx.fillStyle = isCur ? 'rgba(94, 242, 192, 0.9)' : 'rgba(10, 30, 26, 0.95)';
        ctx.strokeStyle = isCur ? accent : 'rgba(180, 240, 222, 0.55)';
        ctx.lineWidth = isCur ? 3 : 2;
        if (isCur) {
          ctx.save();
          ctx.shadowColor = accent;
          ctx.shadowBlur = 20;
        }
        ctx.beginPath();
        ctx.arc(nd[0], nd[1], isCur ? 16 : 13, 0, A.TAU);
        ctx.fill();
        ctx.stroke();
        if (isCur) ctx.restore();
        ctx.fillStyle = isCur ? '#04120e' : 'rgba(94, 242, 192, 0.7)';
        ctx.beginPath();
        ctx.arc(nd[0], nd[1], 4, 0, A.TAU);
        ctx.fill();
      }

      // pulse at last node
      if (P.pulse > 0 && P.current >= 0) {
        var pc = g.nodes[P.current];
        ctx.strokeStyle = 'rgba(94, 242, 192, ' + (P.pulse * 0.6) + ')';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pc[0], pc[1], 18 + (1 - P.pulse) * 26, 0, A.TAU);
        ctx.stroke();
      }

      // status
      ctx.fillStyle = 'rgba(94, 242, 192, 0.75)';
      ctx.font = '600 12px "Cascadia Code", Consolas, monospace';
      ctx.fillText('GRAPH ' + (P.gi + 1) + '/3', 380, 618);
      ctx.fillStyle = 'rgba(220, 255, 244, 0.9)';
      ctx.font = '600 15px "Cascadia Code", Consolas, monospace';
      ctx.fillText(P.strokeLen + ' / ' + es.length + ' EDGES', 380, 644);
      ctx.fillStyle = 'rgba(160, 230, 210, 0.45)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('ATTEMPTS ' + P.attempts, 380, 670);
      ctx.fillStyle = 'rgba(160, 230, 210, 0.3)';
      ctx.fillText('LIFTING EARLY RESETS THE STROKE', 380, 700);

      // progress dots
      for (var q = 0; q < 3; q++) {
        ctx.fillStyle = q < P.gi ? accent : q === P.gi ? 'rgba(94,242,192,0.55)' : 'rgba(255,255,255,0.1)';
        ctx.beginPath();
        ctx.arc(338 + q * 22, 728, 4, 0, A.TAU);
        ctx.fill();
      }

      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 70, 90, ' + (P.flash * 0.12) + ')';
        ctx.fillRect(0, 0, 760, 760);
      }
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.phase !== 'play') return;
      var d = nearestDot(x, y);
      if (d < 0) return;
      P.active = true;
      P.dragging = true;
      P.current = d;
      P.strokeLen = 0;
      P.pulse = 1;
      P.cursor = { x: x, y: y };
      A.sfx('click');
    },
    onPointerMove: function (x, y) {
      P.cursor = { x: x, y: y };
      if (P.phase !== 'play' || !P.dragging || P.current < 0) return;
      var d = nearestDot(x, y);
      if (d >= 0) tryMove(d);
    },
    onPointerUp: function () {
      if (P.phase !== 'play' || !P.dragging) return;
      P.dragging = false;
      if (P.strokeLen > 0) resetStroke(true);
      else { P.active = false; P.current = -1; }
    }
  });
})();
