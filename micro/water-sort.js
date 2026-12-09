/* 049 · WATER SORT / 倒水排序 — pour matching colours between glass tubes. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var CAP = 4;
  var SP = 112;
  var TW = 66;
  var TOP = 196;
  var BOT = 462;
  var UH = (BOT - TOP) / CAP;
  var RB = { x: 60, y: 524, w: 128, h: 46 };
  var CMAP = { A: '#ff6b6b', B: '#ffd166', C: '#5ee6b5', D: '#64d2ff', E: '#b58cff' };
  var LEVELS = [
    [['A', 'A', 'B', 'C'], ['B', 'C', 'D', 'E'], ['D', 'E', 'A', 'B'], ['C', 'D', 'E', 'A'], ['E', 'B', 'C', 'D'], [], []],
    [['A', 'B', 'C', 'D'], ['B', 'C', 'D', 'E'], ['C', 'D', 'E', 'A'], ['D', 'E', 'A', 'B'], ['E', 'A', 'B', 'C'], [], []],
    [['C', 'A', 'E', 'B'], ['A', 'D', 'B', 'C'], ['E', 'B', 'A', 'D'], ['B', 'C', 'D', 'A'], ['D', 'E', 'C', 'E'], [], []]
  ];

  function loadLevel() {
    P.tubes = LEVELS[P.level].map(function (t) { return t.slice(); });
    P.sel = -1;
    P.anim = null;
    P.pours = 0;
    P.clearT = 0;
    P.flash = 0;
    A.setScore(P.total + P.pours);
    A.setInfo('LEVEL ' + (P.level + 1) + '/3 · POURS ' + P.pours);
  }

  function tx(i) { return A.W / 2 + (i - 3) * SP - TW / 2; }

  function isWin() {
    for (var i = 0; i < P.tubes.length; i++) {
      var t = P.tubes[i];
      if (!t.length) continue;
      if (t.length !== CAP) return false;
      for (var j = 1; j < t.length; j++) if (t[j] !== t[0]) return false;
    }
    return true;
  }

  function tryPour(a, b) {
    if (a === b) return false;
    var src = P.tubes[a], dst = P.tubes[b];
    if (!src.length || dst.length >= CAP) return false;
    var col = src[src.length - 1];
    if (dst.length && dst[dst.length - 1] !== col) return false;
    var run = 0;
    for (var i = src.length - 1; i >= 0 && src[i] === col; i--) run++;
    var amount = Math.min(run, CAP - dst.length);
    for (var k = 0; k < amount; k++) src.pop();
    P.anim = { a: a, b: b, key: col, color: CMAP[col], amount: amount, t: 0 };
    P.sel = -1;
    P.pours++;
    P.flash = 0.5;
    A.setScore(P.total + P.pours);
    A.setInfo('LEVEL ' + (P.level + 1) + '/3 · POURS ' + P.pours);
    A.sfx('click');
    A.buzz(6);
    return true;
  }

  function finishPour() {
    var a = P.anim;
    P.anim = null;
    var col = a.key;
    for (var i = 0; i < a.amount; i++) P.tubes[a.b].push(col);
    A.sfx('pop');
    if (isWin()) {
      P.total += P.pours;
      P.clearT = 1.05;
      A.setScore(P.total);
      A.sfx('coin');
      A.buzz(20);
      A.shake(6);
      A.burst(480, 330, 30, '100,210,255', { speed: 4.5, life: 0.9, size: 3 });
    }
  }

  A.create({
    scoreLabel: 'POURS',
    scoreMode: 'low',
    init: function () {
      P.level = 0;
      P.total = 0;
      loadLevel();
    },
    update: function (dt) {
      P.flash = Math.max(0, P.flash - dt * 2.5);
      if (P.anim) {
        P.anim.t += dt / 0.3;
        if (P.anim.t >= 1) finishPour();
      }
      if (P.clearT > 0) {
        P.clearT -= dt;
        if (P.clearT <= 0) {
          P.level++;
          if (P.level >= LEVELS.length) {
            A.win({ score: P.total, message: '七管归色，共 ' + P.total + ' 次倾倒。' });
          } else {
            loadLevel();
            A.sfx('power');
          }
        }
      }
    },
    draw: function (ctx, clock) {
      var bg = ctx.createRadialGradient(A.W / 2, 300, 40, A.W / 2, 300, 560);
      bg.addColorStop(0, 'rgba(6, 30, 40, 0.95)');
      bg.addColorStop(0.7, '#05090f');
      bg.addColorStop(1, '#03060a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, A.W, A.H);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(220, 250, 255, 0.92)';
      ctx.font = '600 20px "Cascadia Code", Consolas, monospace';
      ctx.fillText('WATER SORT', A.W / 2, 34);
      ctx.fillStyle = 'rgba(100, 210, 255, 0.45)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TAP A TUBE, THEN TAP WHERE IT POURS · SORT EVERY COLOUR', A.W / 2, 56);

      for (var i = 0; i < 7; i++) {
        var x = tx(i);
        var lift = (P.sel === i ? -12 : 0) + (P.clearT > 0 ? Math.sin(clock * 6 + i) * 3 : 0);
        var y0 = TOP + lift, yb = BOT + lift;
        var tube = P.tubes[i];

        ctx.save();
        if (P.sel === i) {
          ctx.shadowColor = A.meta.accent;
          ctx.shadowBlur = 22;
        }
        ctx.fillStyle = 'rgba(10, 24, 34, 0.78)';
        ctx.strokeStyle = P.sel === i ? 'rgba(190, 240, 255, 0.95)' : 'rgba(100, 210, 255, 0.35)';
        ctx.lineWidth = P.sel === i ? 2.2 : 1.4;
        ctx.beginPath();
        ctx.roundRect(x, y0, TW, yb - y0, 12);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        for (var u = 0; u < tube.length; u++) {
          var c = CMAP[tube[u]];
          var ly = yb - (u + 1) * UH;
          ctx.fillStyle = c;
          ctx.globalAlpha = 0.86;
          ctx.beginPath();
          ctx.roundRect(x + 5, ly + 1.5, TW - 10, UH - 3, u === tube.length - 1 ? 6 : 2);
          ctx.fill();
          ctx.globalAlpha = 1;
          if (u === tube.length - 1) {
            ctx.fillStyle = 'rgba(255,255,255,0.28)';
            ctx.fillRect(x + 12, ly + 5, TW - 40, 3);
          }
        }

        ctx.strokeStyle = 'rgba(210, 245, 255, 0.14)';
        ctx.lineWidth = 1;
        for (var g = 1; g < CAP; g++) {
          var gy = yb - g * UH;
          ctx.beginPath();
          ctx.moveTo(x + 6, gy);
          ctx.lineTo(x + TW - 6, gy);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(130, 210, 240, 0.3)';
        ctx.font = '8px "Cascadia Code", Consolas, monospace';
        ctx.fillText(String(i + 1), x + TW / 2, BOT + 14);
      }

      if (P.anim) {
        var a = P.anim;
        var ax = tx(a.a) + TW / 2, bx = tx(a.b) + TW / 2;
        var ay = TOP - 16, by = TOP - 16;
        var mx = (ax + bx) / 2, my = ay - 90 - Math.abs(ax - bx) * 0.12;
        for (var d = 0; d < 7; d++) {
          var q = A.clamp(a.t * 1.3 - d * 0.05, 0, 1);
          var px = (1 - q) * (1 - q) * ax + 2 * (1 - q) * q * mx + q * q * bx;
          var py = (1 - q) * (1 - q) * ay + 2 * (1 - q) * q * my + q * q * by;
          ctx.fillStyle = a.color;
          ctx.globalAlpha = 0.55 + q * 0.4;
          ctx.beginPath();
          ctx.arc(px, py, 4.5, 0, A.TAU);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      ctx.strokeStyle = 'rgba(100, 210, 255, 0.4)';
      ctx.fillStyle = 'rgba(100, 210, 255, 0.08)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(RB.x, RB.y, RB.w, RB.h, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(210, 245, 255, 0.8)';
      ctx.font = '10px "Cascadia Code", Consolas, monospace';
      ctx.fillText('RESET', RB.x + RB.w / 2, RB.y + RB.h / 2);

      ctx.fillStyle = 'rgba(130, 210, 240, 0.55)';
      ctx.font = '10px "Cascadia Code", Consolas, monospace';
      ctx.fillText('LEVEL ' + (Math.min(P.level, 2) + 1) + ' / 3', 210, 548);
      for (var l = 0; l < 3; l++) {
        ctx.fillStyle = l < P.level ? 'rgba(100,210,255,0.85)' : l === P.level ? 'rgba(220,250,255,0.95)' : 'rgba(255,255,255,0.12)';
        ctx.beginPath();
        ctx.arc(310 + l * 22, 544, 5, 0, A.TAU);
        ctx.fill();
      }

      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(100,210,255,' + (P.flash * 0.06) + ')';
        ctx.fillRect(0, 0, A.W, A.H);
      }
      if (P.clearT > 0) {
        ctx.fillStyle = 'rgba(100,210,255,' + (P.clearT * 0.14) + ')';
        ctx.fillRect(0, 0, A.W, A.H);
        ctx.fillStyle = 'rgba(230,250,255,0.95)';
        ctx.font = '600 28px "Cascadia Code", Consolas, monospace';
        ctx.fillText('SORTED', A.W / 2, 300);
      }
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.anim || P.clearT > 0) return;
      if (x >= RB.x && x <= RB.x + RB.w && y >= RB.y && y <= RB.y + RB.h) {
        loadLevel();
        A.sfx('click');
        return;
      }
      var idx = -1;
      for (var i = 0; i < 7; i++) {
        var lx = tx(i);
        if (x >= lx - 18 && x <= lx + TW + 18 && y >= TOP - 24 && y <= BOT + 24) idx = i;
      }
      if (idx < 0) return;
      if (P.sel < 0) {
        if (!P.tubes[idx].length) { A.sfx('hit'); return; }
        P.sel = idx;
        A.sfx('tick');
        A.buzz(4);
        return;
      }
      if (P.sel === idx) {
        P.sel = -1;
        A.sfx('click');
        return;
      }
      if (!tryPour(P.sel, idx)) {
        P.sel = -1;
        A.sfx('hit');
        A.shake(4);
      }
    }
  });
})();
