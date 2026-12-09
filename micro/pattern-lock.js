/* 092 · PATTERN LOCK / 图案锁 — watch the flash, then drag the same pattern. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var GX = 230, GY = 230, SP = 150, R = 34;
  var LENS = [3, 4, 5, 6, 6];
  function dotPos(i) {
    return { x: GX + (i % 3) * SP, y: GY + Math.floor(i / 3) * SP };
  }
  function makePattern(len) {
    var pool = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    var seq = [];
    for (var i = 0; i < len; i++) {
      var k = A.randInt(0, pool.length - 1);
      seq.push(pool[k]);
      pool.splice(k, 1);
    }
    P.pattern = seq;
  }
  function startRound() {
    P.phase = 'show';
    P.showT = 1.15;
    P.seq = [];
    P.dragging = false;
    P.pointer = null;
    makePattern(LENS[P.round]);
    A.setInfo('ROUND ' + (P.round + 1) + '/5 · LIVES ' + new Array(P.lives + 1).join('♥'));
    A.sfx('tick');
  }
  function success() {
    P.score++;
    A.setScore(P.score);
    A.sfx('coin');
    A.buzz(12);
    A.burst(380, 380, 26, '155,140,255', { speed: 4.5, life: 0.7, size: 3 });
    P.phase = 'clear';
    P.clearT = 0.85;
  }
  function fail() {
    P.lives--;
    P.phase = 'fail';
    P.failT = 0.95;
    P.flash = 1;
    P.seq = [];
    A.sfx('fail');
    A.shake(14);
    A.buzz(40);
    if (P.lives <= 0) {
      P.dead = true;
    } else {
      A.setInfo('ROUND ' + (P.round + 1) + '/5 · LIVES ' + new Array(P.lives + 1).join('♥'));
    }
  }
  function enterDot(i) {
    if (P.phase !== 'input' || !P.dragging) return;
    if (P.seq.indexOf(i) >= 0) return;
    var expect = P.pattern[P.seq.length];
    if (i === expect) {
      P.seq.push(i);
      A.sfx('tick');
      A.buzz(3);
      A.burst(dotPos(i).x, dotPos(i).y, 6, '155,140,255', { speed: 2, life: 0.35, size: 2 });
      if (P.seq.length === P.pattern.length) {
        P.dragging = false;
        success();
      }
    } else {
      P.dragging = false;
      fail();
    }
  }
  function nearestDot(x, y) {
    var best = -1, bd = 1e9;
    for (var i = 0; i < 9; i++) {
      var p = dotPos(i);
      var d = (x - p.x) * (x - p.x) + (y - p.y) * (y - p.y);
      if (d < bd) { bd = d; best = i; }
    }
    return bd <= R * R ? best : -1;
  }
  A.create({
    scoreLabel: 'PATTERNS',
    init: function () {
      P.round = 0;
      P.score = 0;
      P.lives = 3;
      P.flash = 0;
      P.dead = false;
      P.phase = 'show';
      P.showT = 1.15;
      P.seq = [];
      P.dragging = false;
      P.pointer = null;
      P.pulse = 0;
      makePattern(LENS[0]);
      A.setScore(0);
      A.setInfo('ROUND 1/5 · LIVES ♥♥♥');
    },
    update: function (dt) {
      P.flash = Math.max(0, P.flash - dt * 3);
      P.pulse += dt;
      if (P.phase === 'show') {
        P.showT -= dt;
        if (P.showT <= 0) {
          P.phase = 'input';
          A.sfx('click');
        }
      } else if (P.phase === 'fail') {
        P.failT -= dt;
        if (P.failT <= 0) {
          if (P.dead) {
            A.over({ score: P.score, title: 'LOCKED OUT', message: '记住并复刻了 ' + P.score + ' 个图案。' });
          } else {
            startRound();
          }
        }
      } else if (P.phase === 'clear') {
        P.clearT -= dt;
        if (P.clearT <= 0) {
          if (P.round >= 4) {
            A.win({ score: P.score, message: '五个图案全部解锁，手感满分。' });
          } else {
            P.round++;
            startRound();
          }
        }
      }
      if (P.phase === 'input') {
        var p = A.pointer;
        if (p.down) {
          var d = nearestDot(p.x, p.y);
          if (d >= 0) enterDot(d);
        }
      }
    },
    draw: function (ctx, clock) {
      ctx.clearRect(0, 0, 760, 760);
      var accent = A.meta.accent;
      var bg = ctx.createRadialGradient(380, 380, 30, 380, 380, 560);
      bg.addColorStop(0, 'rgba(32, 24, 66, 0.95)');
      bg.addColorStop(0.6, '#080a14');
      bg.addColorStop(1, '#04050a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 760, 760);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(240, 236, 255, 0.95)';
      ctx.font = '600 24px "Cascadia Code", Consolas, monospace';
      ctx.fillText('PATTERN LOCK', 380, 54);
      ctx.fillStyle = 'rgba(155, 140, 255, 0.55)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      var hint = P.phase === 'show' ? 'WATCH THE FLASH' : P.phase === 'input' ? 'DRAG THE PATTERN' : '...';
      ctx.fillText(hint, 380, 84);
      // connecting lines
      if (P.phase === 'show') {
        ctx.strokeStyle = 'rgba(200, 190, 255, 0.55)';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        for (var i = 1; i < P.pattern.length; i++) {
          var a = dotPos(P.pattern[i - 1]), b = dotPos(P.pattern[i]);
          var lit = P.showT > 1.15 - (i / P.pattern.length) * 0.75;
          ctx.globalAlpha = lit ? 0.85 : 0.15;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      if (P.seq.length > 0) {
        ctx.strokeStyle = accent;
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        for (var s = 1; s < P.seq.length; s++) {
          var c = dotPos(P.seq[s - 1]), d = dotPos(P.seq[s]);
          ctx.beginPath();
          ctx.moveTo(c.x, c.y);
          ctx.lineTo(d.x, d.y);
          ctx.stroke();
        }
        if (P.dragging && P.pointer) {
          var last = dotPos(P.seq[P.seq.length - 1]);
          ctx.globalAlpha = 0.3;
          ctx.beginPath();
          ctx.moveTo(last.x, last.y);
          ctx.lineTo(P.pointer.x, P.pointer.y);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      // dots
      for (var k = 0; k < 9; k++) {
        var dp = dotPos(k);
        var inPattern = P.phase === 'show' && P.pattern.indexOf(k) >= 0;
        var litInShow = false;
        if (inPattern) {
          var idx = P.pattern.indexOf(k);
          litInShow = P.showT > 1.15 - ((idx + 1) / P.pattern.length) * 0.8;
        }
        var visited = P.seq.indexOf(k) >= 0;
        var isLast = P.seq.length > 0 && P.seq[P.seq.length - 1] === k;
        var rr = isLast ? R + 4 + Math.sin(clock * 10) * 2 : R;
        ctx.fillStyle = visited ? 'rgba(155, 140, 255, 0.32)' : 'rgba(255,255,255,0.045)';
        ctx.strokeStyle = (litInShow || visited) ? accent : 'rgba(200, 195, 255, 0.25)';
        ctx.lineWidth = (litInShow || visited) ? 3 : 1.5;
        ctx.beginPath();
        ctx.arc(dp.x, dp.y, rr, 0, A.TAU);
        ctx.fill();
        ctx.stroke();
        if (litInShow || visited) {
          ctx.save();
          ctx.shadowColor = accent;
          ctx.shadowBlur = 22;
          ctx.fillStyle = 'rgba(225, 218, 255, 0.9)';
          ctx.beginPath();
          ctx.arc(dp.x, dp.y, 11, 0, A.TAU);
          ctx.fill();
          ctx.restore();
        } else {
          ctx.fillStyle = 'rgba(200, 195, 255, 0.2)';
          ctx.beginPath();
          ctx.arc(dp.x, dp.y, 5, 0, A.TAU);
          ctx.fill();
        }
      }
      // progress
      ctx.fillStyle = 'rgba(155, 140, 255, 0.5)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('DOTS ' + P.seq.length + '/' + P.pattern.length, 380, 660);
      for (var w = 0; w < 5; w++) {
        ctx.fillStyle = w < P.round ? accent : w === P.round ? 'rgba(155,140,255,0.55)' : 'rgba(255,255,255,0.1)';
        ctx.beginPath();
        ctx.arc(332 + w * 24, 694, 5, 0, A.TAU);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(220, 214, 255, 0.6)';
      ctx.font = '600 11px "Cascadia Code", Consolas, monospace';
      ctx.fillText(new Array(Math.max(0, P.lives) + 1).join('♥'), 380, 726);
      if (P.phase === 'show') {
        ctx.strokeStyle = 'rgba(155, 140, 255, ' + (0.25 + Math.sin(clock * 8) * 0.12) + ')';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(380, 380, 300, 0, A.TAU);
        ctx.stroke();
      }
      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 50, 90, ' + (P.flash * 0.13) + ')';
        ctx.fillRect(0, 0, 760, 760);
      }
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.phase !== 'input') return;
      var d = nearestDot(x, y);
      if (d < 0) return;
      P.dragging = true;
      P.seq = [];
      P.pointer = { x: x, y: y };
      enterDot(d);
    },
    onPointerMove: function (x, y) {
      P.pointer = { x: x, y: y };
      if (P.phase !== 'input' || !P.dragging) return;
      var d = nearestDot(x, y);
      if (d >= 0) enterDot(d);
    },
    onPointerUp: function () {
      if (P.phase !== 'input' || !P.dragging) return;
      P.dragging = false;
      if (P.seq.length < P.pattern.length) {
        P.seq = [];
        A.sfx('tick');
      }
    }
  });
})();