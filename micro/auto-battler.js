/* 071 · AUTO BATTLER / 自走棋 — draft three units, then let the counter triangle decide. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var MONO = '"Cascadia Code", Consolas, monospace';
  var KEYS = ['spear', 'sword', 'shield'];
  var TYPES = {
    spear: { label: 'SPEAR', glyph: '↑', color: '#ffb347', beats: 'sword' },
    sword: { label: 'SWORD', glyph: '✕', color: '#ff6b6b', beats: 'shield' },
    shield: { label: 'SHIELD', glyph: '⬢', color: '#64d2ff', beats: 'spear' }
  };
  var SHOP_X = 650, SHOP_W = 280, CARD_H = 64, SHOP_Y = 120, STEP_Y = 74;
  function power(team, foe) {
    var total = 0;
    for (var i = 0; i < team.length; i++) {
      var u = team[i], v = u.pw;
      for (var j = 0; j < foe.length; j++) {
        var f = foe[j];
        if (TYPES[u.type].beats === f.type) v += 2;
        else if (TYPES[f.type].beats === u.type) v -= 1;
      }
      total += v;
    }
    return total;
  }
  function sync() {
    var s = 'ROUND ' + P.round + '/5 · WINS ' + P.wins + ' · LOSSES ' + P.losses; if (s !== P.info) { P.info = s; A.setInfo(s); }
  }
  function newShop() {
    var costs = A.shuffle([2, 3, 3, 4, 4]);
    P.shop = costs.map(function (c) {
      return { cost: c, type: A.pick(KEYS), sold: false };
    });
  }
  function newFoe() {
    var costs = Math.random() < 0.5 ? [2, 4, 4] : [3, 3, 4];
    P.foe = costs.map(function (c) {
      return { cost: c, pw: c + 1, type: A.pick(KEYS) };
    });
  }
  function startRound() {
    P.gold = 10; P.team = []; P.shop = []; P.foe = [];
    P.phase = 'shop'; P.t = 0; P.result = ''; P.tie = false; P.pAtk = 0; P.fAtk = 0;
    newShop(); newFoe();
    A.setScore(P.wins);
    sync();
  }
  function buy(card) {
    if (P.phase !== 'shop' || card.sold || P.team.length >= 3 || P.gold < card.cost) {
      A.sfx('tick');
      return;
    }
    P.gold -= card.cost;
    card.sold = true;
    P.team.push({ type: card.type, pw: card.cost + 1, cost: card.cost });
    A.sfx('coin'); A.buzz(6); sync();
  }
  function sell(i) {
    if (P.phase !== 'shop') return;
    var u = P.team[i];
    if (!u) return;
    P.gold += u.cost;
    P.team.splice(i, 1);
    A.sfx('click'); sync();
  }
  function fight() {
    if (P.phase !== 'shop') return;
    if (P.team.length === 0) { A.sfx('tick'); return; }
    P.pAtk = power(P.team, P.foe);
    P.fAtk = power(P.foe, P.team);
    P.phase = 'battle'; P.t = 0; A.sfx('laser'); A.buzz(10);
  }
  function settle() {
    var win;
    if (P.pAtk !== P.fAtk) win = P.pAtk > P.fAtk;
    else {
      P.tie = true;
      var pb = 0, fb = 0;
      for (var i = 0; i < P.team.length; i++) pb += P.team[i].pw;
      for (var j = 0; j < P.foe.length; j++) fb += P.foe[j].pw;
      win = pb === fb ? P.round % 2 === 1 : pb > fb;
    }
    if (win) {
      P.wins++; P.result = 'WIN'; A.sfx('win'); A.buzz(20);
      A.burst(310, 260, 26, '255, 179, 71', { speed: 4, life: 0.7 });
    } else {
      P.losses++; P.result = 'LOSS'; A.sfx('fail'); A.shake(10);
    }
    P.phase = 'result';
    P.t = 0;
    A.setScore(P.wins);
    sync();
  }
  function finish() {
    if (P.wins >= 3) {
      A.win({ score: P.wins, message: '拿下 ' + P.wins + ' 回合，阵容克制得很到位。' });
    } else if (P.losses >= 3) {
      A.over({ score: P.wins, message: '连输三回合，只赢下 ' + P.wins + ' 场。' });
    } else {
      A.over({ score: P.wins, message: '五回合结束，赢 ' + P.wins + ' 场，未过三胜。' });
    }
  }
  function next() {
    if (P.wins >= 3 || P.losses >= 3 || P.round >= 5) { finish(); return; }
    P.round++;
    startRound();
  }
  function unitCard(ctx, cx, cy, size, u, dim) {
    if (!u) {
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 6]);
      ctx.beginPath(); ctx.roundRect(cx - size / 2, cy - size / 2, size, size, 12); ctx.stroke();
      ctx.setLineDash([]);
      return;
    }
    var t = TYPES[u.type];
    ctx.save();
    ctx.globalAlpha = dim ? 0.35 : 1;
    ctx.fillStyle = 'rgba(18, 14, 10, 0.92)';
    ctx.strokeStyle = t.color;
    ctx.lineWidth = 1.8;
    if (!dim) { ctx.shadowColor = t.color; ctx.shadowBlur = 10; }
    ctx.beginPath(); ctx.roundRect(cx - size / 2, cy - size / 2, size, size, 12); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = t.color;
    ctx.font = '600 30px ' + MONO;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(t.glyph, cx, cy - 6);
    ctx.fillStyle = 'rgba(255, 240, 220, 0.75)';
    ctx.font = '600 10px ' + MONO;
    ctx.fillText(t.label, cx, cy + 22);
    ctx.fillStyle = 'rgba(255, 220, 160, 0.8)';
    ctx.font = '9px ' + MONO;
    ctx.fillText('P' + u.pw, cx, cy + 36);
    ctx.restore();
  }
  A.create({
    scoreLabel: 'WINS',
    scoreMode: 'high',
    init: function () {
      P.round = 1; P.wins = 0; P.losses = 0; P.info = '';
      A.setScore(0);
      startRound();
    },
    update: function (dt) {
      P.t += dt;
      if (P.phase === 'battle' && P.t >= 1.5) settle();
      else if (P.phase === 'result' && P.t >= 1.5) next();
    },
    draw: function (ctx, clock) {
      var bg = ctx.createRadialGradient(360, 260, 60, 360, 260, 620);
      bg.addColorStop(0, 'rgba(48, 28, 8, 0.92)');
      bg.addColorStop(0.7, '#0c0804');
      bg.addColorStop(1, '#050403');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, 960, 600);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 242, 225, 0.94)';
      ctx.font = '600 24px ' + MONO;
      ctx.fillText('AUTO BATTLER', 310, 34);
      ctx.fillStyle = 'rgba(255, 179, 71, 0.45)';
      ctx.font = '9px ' + MONO;
      ctx.fillText('SPEAR > SWORD > SHIELD > SPEAR', 310, 60);
      // round pips
      for (var r = 0; r < 5; r++) {
        ctx.fillStyle = r < P.wins ? 'rgba(120, 255, 180, 0.9)' : r < P.wins + P.losses ? 'rgba(255, 90, 100, 0.8)' : 'rgba(255,255,255,0.1)';
        ctx.beginPath(); ctx.arc(500 + r * 18, 36, 4.5, 0, A.TAU); ctx.fill();
      }
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255, 150, 150, 0.5)';
      ctx.font = '600 10px ' + MONO;
      var fv = power(P.foe, P.team);
      var pv = power(P.team, P.foe);
      ctx.fillText('ENEMY · POWER ' + fv, 28, 96);
      ctx.fillStyle = 'rgba(255, 210, 150, 0.6)';
      ctx.fillText('YOU · POWER ' + pv, 28, 316);
      // teams
      for (var i = 0; i < 3; i++) {
        var jitter = P.phase === 'battle' ? Math.sin(clock * 22 + i) * 3 : 0;
        unitCard(ctx, 170 + i * 130, 160 + jitter, 96, P.foe[i], false);
        unitCard(ctx, 170 + i * 130, 376 + jitter, 96, P.team[i], false);
      }
      // clash / result
      var pulse = 0.5 + 0.5 * Math.sin(clock * (P.phase === 'battle' ? 16 : 4));
      ctx.strokeStyle = 'rgba(255, 179, 71, ' + (0.14 + pulse * 0.12) + ')';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(40, 268); ctx.lineTo(620, 268); ctx.stroke();
      ctx.textAlign = 'center';
      if (P.phase === 'battle') {
        ctx.save();
        ctx.shadowColor = '#ffb347'; ctx.shadowBlur = 24;
        ctx.fillStyle = 'rgba(255, 230, 180, ' + (0.7 + pulse * 0.3) + ')';
        ctx.font = '600 30px ' + MONO;
        ctx.fillText('⚔', 310, 268);
        ctx.restore();
        ctx.fillStyle = 'rgba(255, 200, 120, 0.6)';
        ctx.font = '600 12px ' + MONO;
        ctx.fillText(pv + '  vs  ' + fv, 310, 306);
      } else if (P.phase === 'result') {
        var col = P.result === 'WIN' ? 'rgba(130, 255, 190, 0.95)' : P.result === 'LOSS' ? 'rgba(255, 100, 110, 0.95)' : 'rgba(230, 230, 230, 0.8)';
        ctx.fillStyle = col;
        ctx.font = '600 28px ' + MONO;
        ctx.fillText(P.result, 310, 248);
        ctx.fillStyle = 'rgba(255, 220, 180, 0.55)';
        ctx.font = '600 11px ' + MONO;
        ctx.fillText((P.tie ? 'POWER TIE · ' : '') + pv + '  vs  ' + fv + '  ·  ' + (P.result === 'WIN' ? 'BREAK THEIR LINE' : P.result === 'LOSS' ? 'LINE COLLAPSED' : 'STALEMATE'), 310, 288);
      } else {
        ctx.fillStyle = 'rgba(255, 210, 150, 0.32)';
        ctx.font = '9px ' + MONO;
        ctx.fillText('TAP A SHOP CARD TO RECRUIT · TAP A UNIT TO SELL', 310, 268);
      }
      // shop panel
      ctx.fillStyle = 'rgba(10, 8, 5, 0.92)';
      ctx.strokeStyle = 'rgba(255, 179, 71, 0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.roundRect(636, 80, 308, 500, 16); ctx.fill(); ctx.stroke();
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255, 220, 170, 0.7)';
      ctx.font = '600 11px ' + MONO;
      ctx.fillText('SHOP', SHOP_X, 100);
      ctx.textAlign = 'right';
      ctx.fillStyle = P.gold > 0 ? 'rgba(255, 210, 120, 0.9)' : 'rgba(255, 255, 255, 0.3)';
      ctx.fillText('GOLD ' + P.gold, SHOP_X + SHOP_W, 100);
      for (var c = 0; c < P.shop.length; c++) {
        var card = P.shop[c], t = TYPES[card.type];
        var x = SHOP_X, y = SHOP_Y + c * STEP_Y;
        var afford = !card.sold && P.gold >= card.cost && P.team.length < 3 && P.phase === 'shop';
        ctx.fillStyle = afford ? 'rgba(255, 179, 71, 0.1)' : 'rgba(255,255,255,0.025)';
        ctx.strokeStyle = afford ? 'rgba(255, 179, 71, 0.45)' : 'rgba(255,255,255,0.08)';
        ctx.beginPath(); ctx.roundRect(x, y, SHOP_W, CARD_H, 10); ctx.fill(); ctx.stroke();
        ctx.fillStyle = card.sold ? 'rgba(255,255,255,0.18)' : t.color;
        ctx.font = '600 22px ' + MONO;
        ctx.textAlign = 'center';
        ctx.fillText(t.glyph, x + 28, y + CARD_H / 2);
        ctx.textAlign = 'left';
        ctx.fillStyle = card.sold ? 'rgba(255,255,255,0.2)' : 'rgba(255, 240, 220, 0.9)';
        ctx.font = '600 13px ' + MONO;
        ctx.fillText(card.sold ? 'SOLD' : t.label, x + 52, y + 25);
        ctx.fillStyle = card.sold ? 'rgba(255,255,255,0.16)' : 'rgba(255, 200, 130, 0.6)';
        ctx.font = '9px ' + MONO;
        ctx.fillText('POWER ' + (card.cost + 1), x + 52, y + 44);
        ctx.textAlign = 'right';
        ctx.fillStyle = afford ? 'rgba(255, 220, 140, 0.9)' : 'rgba(255,255,255,0.2)';
        ctx.font = '600 14px ' + MONO;
        ctx.fillText(card.sold ? '—' : card.cost + 'g', x + SHOP_W - 16, y + 26);
        ctx.textAlign = 'left';
      }
      // fight button
      var canFight = P.phase === 'shop' && P.team.length > 0;
      ctx.fillStyle = canFight ? 'rgba(255, 179, 71, 0.16)' : 'rgba(255,255,255,0.03)';
      ctx.strokeStyle = canFight ? 'rgba(255, 179, 71, 0.8)' : 'rgba(255,255,255,0.1)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.roundRect(660, 508, 270, 60, 12); ctx.fill(); ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = canFight ? 'rgba(255, 240, 210, 0.95)' : 'rgba(255,255,255,0.2)';
      ctx.font = '600 18px ' + MONO;
      ctx.fillText('FIGHT  →', 795, 538);
      ctx.fillStyle = 'rgba(255, 200, 140, 0.4)';
      ctx.font = '9px ' + MONO;
      ctx.fillText('BUY 3 UNITS · 10 GOLD', 795, 556);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.phase === 'shop') {
        if (x >= SHOP_X && x <= SHOP_X + SHOP_W) {
          for (var c = 0; c < 5; c++) {
            var cy = SHOP_Y + c * STEP_Y;
            if (y >= cy && y <= cy + CARD_H) { buy(P.shop[c]); return; }
          }
        }
        for (var i = 0; i < 3; i++) {
          if (A.dist(x, y, 170 + i * 130, 376) < 50) { sell(i); return; }
        }
        if (x >= 660 && x <= 930 && y >= 508 && y <= 568) { fight(); return; }
      }
      A.sfx('tick');
    }
  });
})();