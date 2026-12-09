/* 069 · SHADOW MATCH / 影子配对 — identify which rotated outline matches the shadow. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var MONO = '"Cascadia Code", Consolas, monospace';
  var SHAPES = [
    [[-0.8, 0.7], [0.1, -0.9], [0.9, 0.45]],
    [[-0.1, -1], [0.55, -1], [0.15, -0.1], [0.75, -0.1], [-0.2, 1], [0.05, 0.05], [-0.6, 0.05]],
    [[-0.7, -0.9], [-0.45, -0.9], [-0.45, -0.5], [0.8, -0.5], [0.6, -0.2], [0.8, 0.1], [-0.45, 0.1], [-0.45, 0.9], [-0.7, 0.9]],
    [[-0.5, -0.9], [0.15, -0.9], [0.15, 0.1], [0.82, 0.1], [0.82, 0.5], [-0.5, 0.5]],
    [[0, -1], [0.72, -0.3], [0.36, 0.6], [0, 0.2], [-0.5, 1], [-0.26, -0.1], [-0.78, -0.4]],
    [[-0.7, -0.9], [-0.3, -0.9], [-0.3, 0.35], [0.25, 0.35], [0.25, -0.25], [0.6, -0.25], [0.6, 0.7], [-0.7, 0.7]]
  ];
  var CW = 160, CH = 160, X0 = 42, Y0 = 500, STEP = 172;

  function pathShape(ctx, pts, cx, cy, s, rot) {
    var co = Math.cos(rot), si = Math.sin(rot);
    ctx.beginPath();
    for (var i = 0; i < pts.length; i++) {
      var x = pts[i][0] * s, y = pts[i][1] * s;
      var px = cx + x * co - y * si;
      var py = cy + x * si + y * co;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function newRound() {
    var shape = A.pick(SHAPES);
    var rot = A.rand(0, A.TAU);
    var offs = A.shuffle([0, 1.25, 2.5, 3.75]);
    P.round = { shape: shape, rot: rot, ans: offs.indexOf(0), rots: offs.map(function (o) { return rot + o; }) };
    P.rt = 5;
    P.phase = 'play';
    P.picked = -1;
    P.good = false;
    P.revealT = 0;
    sync();
  }

  function sync() {
    var s = 'ROUND ' + P.roundNo + '/10 · LIVES ' + P.lives;
    if (s !== P.info) { P.info = s; A.setInfo(s); }
  }

  function resolve(pick, ok) {
    if (P.phase !== 'play') return;
    P.phase = 'reveal';
    P.revealT = 0.62;
    P.picked = pick;
    P.good = ok;
    if (ok) {
      P.correct++;
      A.setScore(P.correct);
      A.sfx('coin');
      A.buzz(8);
      if (pick >= 0) A.burst(X0 + pick * STEP + CW / 2, Y0 + CH / 2, 20, '100,210,255', { speed: 3.4, life: 0.55 });
    } else {
      P.lives--;
      A.sfx('hit');
      A.shake(12);
      A.buzz(45);
    }
    sync();
  }

  A.create({
    scoreLabel: 'CORRECT',
    init: function () {
      P.roundNo = 1;
      P.lives = 3;
      P.correct = 0;
      P.info = '';
      A.setScore(0);
      newRound();
    },
    update: function (dt) {
      if (P.phase === 'play') {
        P.rt -= dt;
        if (P.rt <= 0) resolve(-1, false);
        return;
      }
      P.revealT -= dt;
      if (P.revealT > 0) return;
      if (P.lives <= 0) {
        A.over({ score: P.correct, message: '三条命用完了，第 ' + P.roundNo + ' 轮失手。' });
        return;
      }
      if (P.roundNo >= 10) {
        A.win({ score: P.correct, message: '十轮影子全部看完，答对 ' + P.correct + ' 次。' });
        return;
      }
      P.roundNo++;
      newRound();
    },
    draw: function (ctx, clock) {
      var bg = ctx.createRadialGradient(380, 300, 40, 380, 300, 560);
      bg.addColorStop(0, 'rgba(8, 38, 56, 0.95)');
      bg.addColorStop(0.7, '#050d16');
      bg.addColorStop(1, '#02060b');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, 760, 760);

      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(226, 250, 255, 0.94)';
      ctx.font = '600 26px ' + MONO;
      ctx.fillText('SHADOW MATCH', 380, 48);
      ctx.fillStyle = 'rgba(100, 210, 255, 0.45)';
      ctx.font = '9px ' + MONO;
      ctx.fillText('选出与影子完全相同的朝向', 380, 76);

      // timer
      var tw = 380, tx = (760 - tw) / 2;
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.beginPath(); ctx.roundRect(tx, 96, tw, 6, 3); ctx.fill();
      ctx.fillStyle = P.rt < 1.6 ? 'rgba(255, 100, 110, 0.92)' : 'rgba(100, 210, 255, 0.85)';
      ctx.beginPath(); ctx.roundRect(tx, 96, tw * Math.max(0, P.rt / 5), 6, 3); ctx.fill();

      // silhouette panel
      ctx.fillStyle = 'rgba(100, 210, 255, 0.07)';
      ctx.strokeStyle = 'rgba(100, 210, 255, 0.2)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(210, 128, 340, 300, 22); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(210, 245, 255, 0.5)';
      ctx.font = '600 11px ' + MONO;
      ctx.fillText('THE SHADOW', 380, 150);

      ctx.save();
      ctx.shadowColor = '#64d2ff';
      ctx.shadowBlur = 26;
      pathShape(ctx, P.round.shape, 380, 282, 118, P.round.rot);
      ctx.fillStyle = '#061019';
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(120, 224, 255, 0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      // four outlines
      for (var i = 0; i < 4; i++) {
        var cx = X0 + i * STEP + CW / 2;
        var cy = Y0 + CH / 2;
        var isAns = i === P.round.ans;
        var border = 'rgba(100, 210, 255, 0.18)';
        var stroke = 'rgba(140, 224, 255, 0.62)';
        if (P.phase === 'reveal') {
          if (isAns) { border = 'rgba(100, 255, 180, 0.8)'; stroke = 'rgba(150, 255, 205, 0.95)'; }
          else if (i === P.picked) { border = 'rgba(255, 90, 110, 0.8)'; stroke = 'rgba(255, 130, 150, 0.9)'; }
        }
        ctx.fillStyle = 'rgba(10, 20, 34, 0.82)';
        ctx.strokeStyle = border;
        ctx.lineWidth = isAns && P.phase === 'reveal' ? 2.5 : 1.4;
        ctx.beginPath(); ctx.roundRect(X0 + i * STEP, Y0, CW, CH, 16); ctx.fill(); ctx.stroke();

        ctx.save();
        ctx.shadowColor = '#64d2ff'; ctx.shadowBlur = 10;
        pathShape(ctx, P.round.shape, cx, cy, 55, P.round.rots[i]);
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2.4;
        ctx.lineJoin = 'round';
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = 'rgba(100, 210, 255, 0.28)';
        ctx.font = '9px ' + MONO;
        ctx.fillText('0' + (i + 1), cx, Y0 + CH - 14);
      }

      // lives
      for (var k = 0; k < 3; k++) {
        ctx.fillStyle = k < P.lives ? 'rgba(255, 130, 150, 0.9)' : 'rgba(255,255,255,0.1)';
        ctx.beginPath(); ctx.arc(636 + k * 18, 704, 5, 0, A.TAU); ctx.fill();
      }
      ctx.fillStyle = 'rgba(170, 230, 250, 0.55)';
      ctx.font = '600 12px ' + MONO;
      ctx.textAlign = 'right';
      ctx.fillText('LIVES', 620, 708);
      ctx.textAlign = 'center';

      if (P.phase === 'reveal') {
        ctx.fillStyle = P.good ? 'rgba(120, 255, 190, 0.9)' : 'rgba(255, 120, 140, 0.9)';
        ctx.font = '600 16px ' + MONO;
        ctx.fillText(P.good ? 'MATCH' : (P.picked < 0 ? 'TOO SLOW' : 'WRONG'), 380, 452);
      } else {
        ctx.fillStyle = 'rgba(140, 220, 245, ' + (0.35 + Math.sin(clock * 3) * 0.12) + ')';
        ctx.font = '9px ' + MONO;
        ctx.fillText('TAP THE IDENTICAL OUTLINE', 380, 452);
      }
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.phase !== 'play') return;
      if (y < Y0 || y > Y0 + CH) { A.sfx('tick'); return; }
      var i = Math.floor((x - X0) / STEP);
      if (i < 0 || i > 3) return;
      resolve(i, i === P.round.ans);
    }
  });
})();
