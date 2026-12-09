/* 074 · CASTLE SIEGE / 攻城 — split ten resources between attack and defense for five rounds. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var MONO = '"Cascadia Code", Consolas, monospace';

  function sync() {
    var s = 'ROUND ' + P.round + '/5 · YOU ' + P.wins + ' — CPU ' + P.losses;
    if (s !== P.info) { P.info = s; A.setInfo(s); }
  }

  function shift(which, n) {
    if (P.phase !== 'alloc') return;
    if (which === 'atk') {
      var v = A.clamp(P.atk + n, 0, 10);
      if (v === P.atk) return;
      P.def += P.atk - v;
      P.atk = v;
    } else {
      var v2 = A.clamp(P.def + n, 0, 10);
      if (v2 === P.def) return;
      P.atk += P.def - v2;
      P.def = v2;
    }
    A.sfx('click');
    sync();
  }

  function charge() {
    if (P.phase !== 'alloc') return;
    P.lastAtk = P.atk;
    // hidden AI split: rolled independently so the two breach checks are not perfectly symmetric
    P.aiAtk = A.clamp(2 + A.randInt(0, 5) + (P.lastAtk <= 3 ? 1 : 0), 2, 7);
    P.aiDef = A.clamp(2 + A.randInt(0, 5) - (P.lastAtk >= 7 ? 1 : 0), 2, 7);
    var yb = P.atk > P.aiDef;
    var ab = P.aiAtk > P.def;
    var my = P.atk - P.aiDef;
    var ay = P.aiAtk - P.def;
    var oc = 0;
    if (yb && !ab) oc = 1;
    else if (!yb && ab) oc = -1;
    else if (yb && ab) oc = my > ay ? 1 : my < ay ? -1 : 0;
    P.res = { yb: yb, ab: ab, my: my, ay: ay, oc: oc };
    if (oc > 0) {
      P.wins++;
      A.setScore(P.wins);
      A.sfx('win');
      A.shake(12);
      A.buzz(30);
      A.burst(570, 190, 26, '255, 107, 107', { speed: 4, life: 0.7 });
    } else if (oc < 0) {
      P.losses++;
      A.sfx('fail');
      A.shake(14);
      A.buzz(50);
      A.burst(190, 190, 22, '100, 210, 255', { speed: 4, life: 0.7 });
    } else {
      A.sfx('power');
    }
    P.phase = 'resolve';
    P.t = 2.2;
    sync();
  }

  function nextRound() {
    if (P.wins >= 3) {
      A.win({ score: P.wins, message: '三次破城，五回合内拿下战役。' });
      return;
    }
    if (P.losses >= 3) {
      A.over({ score: P.wins, message: '城墙先塌了，你只攻破 ' + P.wins + ' 次。' });
      return;
    }
    if (P.round >= 5) {
      if (P.wins > P.losses) A.win({ score: P.wins, message: '五回合结束，你以 ' + P.wins + ':' + P.losses + ' 取胜。' });
      else A.over({ score: P.wins, message: '五回合结束，比分 ' + P.wins + ':' + P.losses + '。' });
      return;
    }
    P.round++;
    P.atk = 5;
    P.def = 5;
    P.res = null;
    P.phase = 'alloc';
    sync();
  }

  function button(ctx, x, y, w, h, label, on) {
    ctx.fillStyle = on ? 'rgba(255, 107, 107, 0.14)' : 'rgba(255,255,255,0.03)';
    ctx.strokeStyle = on ? 'rgba(255, 140, 140, 0.7)' : 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = on ? 'rgba(255, 235, 230, 0.95)' : 'rgba(255,255,255,0.22)';
    ctx.font = '600 34px ' + MONO;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2 - 2);
  }

  A.create({
    scoreLabel: 'WINS',
    init: function () {
      P.round = 1; P.wins = 0; P.losses = 0;
      P.atk = 5; P.def = 5; P.lastAtk = 5;
      P.aiAtk = 0; P.aiDef = 0; P.res = null;
      P.phase = 'alloc'; P.t = 0; P.info = ''; P.spark = 0;
      A.setScore(0);
      sync();
    },
    update: function (dt) {
      if (P.phase !== 'resolve') return;
      P.t -= dt;
      P.spark += dt;
      if (P.t <= 0) nextRound();
    },
    draw: function (ctx, clock) {
      var bg = ctx.createRadialGradient(380, 300, 50, 380, 300, 560);
      bg.addColorStop(0, 'rgba(46, 12, 18, 0.94)');
      bg.addColorStop(0.72, '#0b0508');
      bg.addColorStop(1, '#050204');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, 760, 760);

      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 236, 234, 0.94)';
      ctx.font = '600 24px ' + MONO;
      ctx.fillText('CASTLE SIEGE', 380, 36);
      ctx.fillStyle = 'rgba(255, 107, 107, 0.45)';
      ctx.font = '9px ' + MONO;
      ctx.fillText('分配 10 点资源 · 攻破对方三次', 380, 62);

      // scene
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(60, 252); ctx.lineTo(700, 252); ctx.stroke();
      drawTower(ctx, 190, 200, '#ff6b6b', P.atk > 0);
      drawTower(ctx, 570, 200, '#64d2ff', P.aiAtk > 0);
      ctx.fillStyle = 'rgba(255, 236, 230, 0.45)';
      ctx.font = '9px ' + MONO;
      ctx.fillText('YOU', 190, 262);
      ctx.fillText('ENEMY', 570, 262);

      if (P.phase === 'resolve' && P.res) {
        var burst = Math.max(0, 1 - Math.abs(P.t - 1.3) * 1.6);
        var dir = P.res.yb ? 1 : -1;
        if (P.res.yb || P.res.ab) {
          var sx = P.res.yb ? 270 : 490;
          var ex = P.res.yb ? 490 : 270;
          ctx.save();
          ctx.shadowColor = '#ffb347'; ctx.shadowBlur = 18;
          ctx.strokeStyle = 'rgba(255, 220, 150, ' + (0.4 + burst * 0.5) + ')';
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(sx, 205); ctx.lineTo(ex, 205); ctx.stroke();
          ctx.restore();
        }
        ctx.fillStyle = 'rgba(255, 220, 190, 0.9)';
        ctx.font = '600 15px ' + MONO;
        ctx.fillText('ENEMY  ATK ' + P.aiAtk + '  ·  DEF ' + P.aiDef, 380, 290);
        var oc = P.res.oc;
        ctx.fillStyle = oc > 0 ? 'rgba(130, 255, 190, 0.95)' : oc < 0 ? 'rgba(255, 110, 120, 0.95)' : 'rgba(220, 220, 220, 0.8)';
        ctx.font = '600 30px ' + MONO;
        ctx.fillText(oc > 0 ? 'BREACH!' : oc < 0 ? 'WALL BREACHED' : 'STALEMATE', 380, 330);

        // overlay detail panel
        ctx.fillStyle = 'rgba(8, 4, 6, 0.9)';
        ctx.strokeStyle = 'rgba(255, 107, 107, 0.25)';
        ctx.beginPath(); ctx.roundRect(150, 370, 460, 250, 16); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255, 220, 210, 0.75)';
        ctx.font = '600 13px ' + MONO;
        ctx.fillText('YOUR  ATK ' + P.atk + '  ·  DEF ' + P.def, 380, 410);
        ctx.fillStyle = 'rgba(255, 150, 150, 0.7)';
        ctx.font = '11px ' + MONO;
        ctx.fillText('ATK ' + P.atk + ' vs DEF ' + P.aiDef + '   →   ' + P.res.my, 380, 452);
        ctx.fillText('ATK ' + P.aiAtk + ' vs DEF ' + P.def + '   →   ' + P.res.ay, 380, 486);
        ctx.fillStyle = 'rgba(255, 236, 220, 0.55)';
        ctx.font = '9px ' + MONO;
        ctx.fillText(P.res.oc > 0 ? 'YOU SCORED A BREACH' : P.res.oc < 0 ? 'THEY SCORED A BREACH' : 'NO BREACH — ROUND DRAWN', 380, 530);
        return;
      }

      // attack / defense allocations
      var rows = [
        { label: 'ATTACK', value: P.atk, y: 360, col: '255, 107, 107' },
        { label: 'DEFENSE', value: P.def, y: 470, col: '100, 210, 255' }
      ];
      for (var r = 0; r < 2; r++) {
        var row = rows[r];
        ctx.textAlign = 'left';
        ctx.fillStyle = 'rgba(' + row.col + ', 0.6)';
        ctx.font = '600 11px ' + MONO;
        ctx.fillText(row.label, 42, row.y - 46);
        button(ctx, 200, row.y - 36, 72, 72, '−', row.value > 0);
        button(ctx, 488, row.y - 36, 72, 72, '+', row.value < 10);
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(255, 240, 236, 0.95)';
        ctx.font = '600 52px ' + MONO;
        ctx.fillText(row.value, 380, row.y + 2);
        // pip bar for this stat
        for (var k = 0; k < 10; k++) {
          ctx.fillStyle = k < row.value ? 'rgba(' + row.col + ', 0.78)' : 'rgba(255,255,255,0.05)';
          ctx.beginPath(); ctx.roundRect(236 + k * 29, row.y + 44, 22, 6, 3); ctx.fill();
        }
      }

      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255, 200, 190, 0.4)';
      ctx.font = '9px ' + MONO;
      ctx.fillText('10 RESOURCES TOTAL · + AND − MOVE ONE POINT', 380, 548);

      var can = true;
      button(ctx, 230, 590, 300, 80, '', can);
      ctx.fillStyle = 'rgba(255, 220, 205, 0.95)';
      ctx.font = '600 24px ' + MONO;
      ctx.fillText('CHARGE!', 380, 626);
      ctx.fillStyle = 'rgba(255, 150, 140, 0.45)';
      ctx.font = '9px ' + MONO;
      ctx.fillText('COMMIT YOUR SPLIT', 380, 652);

      // round pips
      for (var w = 0; w < 3; w++) {
        ctx.fillStyle = w < P.wins ? 'rgba(255, 120, 120, 0.9)' : 'rgba(255,255,255,0.09)';
        ctx.beginPath(); ctx.arc(330 + w * 20, 710, 5, 0, A.TAU); ctx.fill();
        ctx.fillStyle = w < P.losses ? 'rgba(100, 210, 255, 0.8)' : 'rgba(255,255,255,0.09)';
        ctx.beginPath(); ctx.arc(390 + w * 20, 710, 5, 0, A.TAU); ctx.fill();
      }
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.phase !== 'alloc') return;
      if (x >= 200 && x <= 272 && y >= 324 && y <= 396) { shift('atk', -1); return; }
      if (x >= 488 && x <= 560 && y >= 324 && y <= 396) { shift('atk', 1); return; }
      if (x >= 200 && x <= 272 && y >= 434 && y <= 506) { shift('def', -1); return; }
      if (x >= 488 && x <= 560 && y >= 434 && y <= 506) { shift('def', 1); return; }
      if (x >= 230 && x <= 530 && y >= 590 && y <= 670) { charge(); return; }
    }
  });

  function drawTower(ctx, x, y, col, hot) {
    ctx.save();
    ctx.shadowColor = col; ctx.shadowBlur = hot ? 18 : 6;
    ctx.fillStyle = 'rgba(24, 12, 16, 1)';
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 46, y + 44);
    ctx.lineTo(x - 46, y - 16);
    ctx.lineTo(x - 62, y - 16);
    ctx.lineTo(x - 62, y - 34);
    ctx.lineTo(x - 36, y - 34);
    ctx.lineTo(x - 36, y - 16);
    ctx.lineTo(x + 36, y - 16);
    ctx.lineTo(x + 36, y - 34);
    ctx.lineTo(x + 62, y - 34);
    ctx.lineTo(x + 62, y - 16);
    ctx.lineTo(x + 46, y - 16);
    ctx.lineTo(x + 46, y + 44);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.7;
    ctx.fillRect(x - 14, y - 4, 28, 20);
    ctx.restore();
  }
})();
