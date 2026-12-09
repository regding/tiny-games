/* 075 · MARKET TRADER / 低买高卖 — ten days, one price, buy low and sell high. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var MONO = '"Cascadia Code", Consolas, monospace';
  var EVENTS = [
    { n: 'HARVEST BOOM', cn: '丰收', d: -0.16 },
    { n: 'FROST CRISIS', cn: '霜灾', d: 0.2 },
    { n: 'PORT STRIKE', cn: '港口罢工', d: 0.12 },
    { n: 'RECORD CROP', cn: '创纪录产量', d: -0.14 },
    { n: 'TOURIST RUSH', cn: '旅游旺季', d: 0.1 },
    { n: 'OVERSUPPLY', cn: '供应过剩', d: -0.12 },
    { n: 'EXPORT BAN', cn: '出口禁令', d: 0.18 },
    { n: 'QUIET MARKET', cn: '市场平淡', d: 0.0 }
  ];
  var X0 = 45, BW = 160, BY = 480, BH = 66;

  function sync() {
    var nw = Math.round(P.cash + P.units * P.price);
    A.setScore(nw);
    var s = 'DAY ' + P.day + '/10 · CASH $' + Math.round(P.cash);
    if (s !== P.info) { P.info = s; A.setInfo(s); }
  }

  function trade(dir, want) {
    if (P.done) return;
    if (dir > 0) {
      var qty = Math.min(want, Math.floor(P.cash / P.price));
      if (qty <= 0) { A.sfx('tick'); P.action = 'NOT ENOUGH CASH'; return; }
      P.cash -= qty * P.price;
      P.units += qty;
      P.action = 'BOUGHT ' + qty + ' @ $' + P.price.toFixed(1);
    } else {
      var q2 = Math.min(want, P.units);
      if (q2 <= 0) { A.sfx('tick'); P.action = 'NO UNITS TO SELL'; return; }
      P.units -= q2;
      P.cash += q2 * P.price;
      P.action = 'SOLD ' + q2 + ' @ $' + P.price.toFixed(1);
    }
    P.flash = 0.3;
    A.sfx('coin');
    A.buzz(5);
    sync();
  }

  function nextDay() {
    if (P.done) return;
    if (P.day >= 10) { cashOut(); return; }
    var ev = A.pick(EVENTS);
    P.price = Math.round(Math.max(6, P.price * (1 + ev.d + A.rand(-0.05, 0.05))) * 10) / 10;
    P.news = ev.n;
    P.newsCn = ev.cn;
    P.newsD = ev.d;
    P.history.push(P.price);
    P.day++;
    P.action = '';
    A.sfx('step');
    sync();
  }

  function cashOut() {
    if (P.done) return;
    P.done = true;
    var final = Math.round(P.cash + P.units * P.price);
    A.setScore(final);
    if (final > 100) {
      A.win({ score: final, message: '十天收官，净值 $' + final + '，净赚 $' + (final - 100) + '。' });
    } else {
      A.over({ score: final, message: '十天收官，净值 $' + final + '，没能跑赢开盘的 $100。' });
    }
  }

  A.create({
    scoreLabel: 'NET WORTH',
    scoreMode: 'high',
    init: function () {
      P.day = 1;
      P.price = 50;
      P.cash = 100;
      P.units = 0;
      P.history = [50];
      P.news = 'MARKET OPENS';
      P.newsCn = '开市';
      P.newsD = 0;
      P.action = '';
      P.flash = 0;
      P.done = false;
      P.info = '';
      A.setScore(100);
      sync();
    },
    update: function (dt) {
      if (P.flash > 0) P.flash -= dt;
    },
    draw: function (ctx, clock) {
      var bg = ctx.createRadialGradient(380, 300, 50, 380, 300, 560);
      bg.addColorStop(0, 'rgba(6, 36, 32, 0.94)');
      bg.addColorStop(0.72, '#040c0b');
      bg.addColorStop(1, '#020605');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, 760, 760);

      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(228, 255, 246, 0.94)';
      ctx.font = '600 24px ' + MONO;
      ctx.fillText('MARKET TRADER', 380, 34);
      ctx.fillStyle = 'rgba(94, 242, 192, 0.45)';
      ctx.font = '9px ' + MONO;
      ctx.fillText('十天 · 一个价格 · 低买高卖', 380, 60);

      // chart panel
      ctx.fillStyle = 'rgba(255,255,255,0.02)';
      ctx.strokeStyle = 'rgba(94, 242, 192, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.roundRect(55, 90, 480, 300, 14); ctx.fill(); ctx.stroke();

      var hist = A.state === 'menu' ? [46, 50, 48, 54, 51, 49, 53, 50] : P.history;
      var lo = 1e9, hi = -1e9;
      for (var i = 0; i < hist.length; i++) { lo = Math.min(lo, hist[i]); hi = Math.max(hi, hist[i]); }
      var padY = Math.max(3, (hi - lo) * 0.25);
      lo -= padY; hi += padY;
      if (hi - lo < 8) { hi += 4; lo -= 4; }
      var cx0 = 75, cw = 440, cy0 = 120, ch = 235;
      function px(i) { return cx0 + (i / 9) * cw; }
      function py(v) { return cy0 + ch - (v - lo) / (hi - lo) * ch; }

      ctx.strokeStyle = 'rgba(94, 242, 192, 0.06)';
      for (var g = 0; g < 4; g++) {
        var gy = cy0 + (g / 3) * ch;
        ctx.beginPath(); ctx.moveTo(cx0, gy); ctx.lineTo(cx0 + cw, gy); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(150, 240, 215, 0.35)';
      ctx.font = '9px ' + MONO;
      ctx.textAlign = 'right';
      ctx.fillText('$' + hi.toFixed(0), 68, cy0 + 4);
      ctx.fillText('$' + lo.toFixed(0), 68, cy0 + ch - 4);

      // line + fill
      ctx.beginPath();
      for (var h = 0; h < hist.length; h++) {
        var hx = px(h), hy = py(hist[h]);
        if (h === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
      }
      ctx.strokeStyle = 'rgba(94, 242, 192, 0.9)';
      ctx.lineWidth = 2.5;
      ctx.lineJoin = 'round';
      ctx.stroke();
      if (hist.length > 1) {
        ctx.lineTo(px(hist.length - 1), cy0 + ch);
        ctx.lineTo(px(0), cy0 + ch);
        ctx.closePath();
        var grad = ctx.createLinearGradient(0, cy0, 0, cy0 + ch);
        grad.addColorStop(0, 'rgba(94, 242, 192, 0.18)');
        grad.addColorStop(1, 'rgba(94, 242, 192, 0)');
        ctx.fillStyle = grad;
        ctx.fill();
      }
      for (var d = 0; d < hist.length; d++) {
        ctx.fillStyle = d === hist.length - 1 ? '#eafff8' : 'rgba(94, 242, 192, 0.75)';
        ctx.beginPath(); ctx.arc(px(d), py(hist[d]), d === hist.length - 1 ? 4.5 : 3, 0, A.TAU); ctx.fill();
      }
      // day ticks
      ctx.fillStyle = 'rgba(150, 240, 215, 0.3)';
      ctx.font = '8px ' + MONO;
      ctx.textAlign = 'center';
      for (var t = 0; t < 10; t += 3) ctx.fillText('D' + (t + 1), px(t), cy0 + ch + 18);

      // side stats
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(94, 242, 192, 0.45)';
      ctx.font = '600 9px ' + MONO;
      ctx.fillText('PRICE', 560, 112);
      ctx.fillStyle = 'rgba(235, 255, 248, 0.96)';
      ctx.font = '600 34px ' + MONO;
      ctx.fillText('$' + P.price.toFixed(1), 558, 142);
      var rows = [
        ['DAY', P.day + ' / 10'],
        ['CASH', '$' + Math.round(P.cash)],
        ['UNITS', String(P.units)],
        ['NET', '$' + Math.round(P.cash + P.units * P.price)]
      ];
      for (var r = 0; r < rows.length; r++) {
        ctx.fillStyle = 'rgba(150, 240, 215, 0.36)';
        ctx.font = '9px ' + MONO;
        ctx.fillText(rows[r][0], 560, 190 + r * 40);
        ctx.fillStyle = 'rgba(235, 255, 248, 0.9)';
        ctx.font = '600 15px ' + MONO;
        ctx.fillText(rows[r][1], 560, 208 + r * 40);
      }
      ctx.fillStyle = 'rgba(94, 242, 192, 0.18)';
      ctx.fillRect(548, 178, 1, 210);

      // news
      var up = P.newsD > 0;
      ctx.fillStyle = 'rgba(8, 20, 18, 0.9)';
      ctx.strokeStyle = 'rgba(94, 242, 192, 0.2)';
      ctx.beginPath(); ctx.roundRect(55, 405, 650, 55, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(94, 242, 192, 0.4)';
      ctx.font = '9px ' + MONO;
      ctx.fillText('NEWS', 72, 422);
      ctx.fillStyle = up ? 'rgba(255, 150, 130, 0.95)' : P.newsD < 0 ? 'rgba(120, 230, 255, 0.95)' : 'rgba(220, 240, 235, 0.8)';
      ctx.font = '600 15px ' + MONO;
      ctx.fillText(P.news, 72, 444);
      ctx.fillStyle = 'rgba(180, 240, 225, 0.45)';
      ctx.font = '9px ' + MONO;
      ctx.fillText(P.newsCn, 250, 444);
      ctx.textAlign = 'right';
      ctx.fillStyle = up ? 'rgba(255, 150, 130, 0.8)' : P.newsD < 0 ? 'rgba(120, 230, 255, 0.8)' : 'rgba(220, 240, 235, 0.4)';
      ctx.font = '600 13px ' + MONO;
      ctx.fillText(P.newsD === 0 ? 'FLAT' : (P.newsD > 0 ? '+' : '') + Math.round(P.newsD * 100) + '%', 688, 444);

      // trade buttons
      var canBuy = Math.floor(P.cash / P.price) > 0;
      var canSell = P.units > 0;
      var labels = [
        { t: 'BUY 1', dir: 1, q: 1, on: canBuy, col: '94, 242, 192' },
        { t: 'BUY 5', dir: 1, q: 5, on: canBuy, col: '94, 242, 192' },
        { t: 'SELL 1', dir: -1, q: 1, on: canSell, col: '255, 150, 130' },
        { t: 'SELL 5', dir: -1, q: 5, on: canSell, col: '255, 150, 130' }
      ];
      for (var b = 0; b < 4; b++) {
        var lb = labels[b], bx = X0 + b * 170;
        ctx.fillStyle = lb.on ? 'rgba(' + lb.col + ', 0.12)' : 'rgba(255,255,255,0.03)';
        ctx.strokeStyle = lb.on ? 'rgba(' + lb.col + ', 0.55)' : 'rgba(255,255,255,0.08)';
        ctx.beginPath(); ctx.roundRect(bx, BY, BW, BH, 12); ctx.fill(); ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillStyle = lb.on ? 'rgba(240, 255, 250, 0.95)' : 'rgba(255,255,255,0.2)';
        ctx.font = '600 16px ' + MONO;
        ctx.fillText(lb.t, bx + BW / 2, BY + BH / 2);
      }

      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(180, 240, 225, 0.55)';
      ctx.font = '10px ' + MONO;
      ctx.fillText(P.action || 'BUY LOW · SELL HIGH · CASH OUT ON DAY 10', 380, 578);

      // next / cash out
      var last = P.day >= 10;
      ctx.fillStyle = last ? 'rgba(255, 179, 71, 0.15)' : 'rgba(94, 242, 192, 0.12)';
      ctx.strokeStyle = last ? 'rgba(255, 179, 71, 0.75)' : 'rgba(94, 242, 192, 0.6)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.roundRect(230, 610, 300, 70, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(240, 255, 250, 0.95)';
      ctx.font = '600 20px ' + MONO;
      ctx.fillText(last ? 'CASH OUT →' : 'NEXT DAY →', 380, 645);
      ctx.fillStyle = 'rgba(180, 240, 225, 0.35)';
      ctx.font = '9px ' + MONO;
      ctx.fillText(last ? 'FINAL NET WORTH' : 'PRICE WILL MOVE', 380, 712);

      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(94, 242, 192, ' + P.flash * 0.1 + ')';
        ctx.fillRect(0, 0, 760, 760);
      }
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.done) return;
      for (var b = 0; b < 4; b++) {
        var bx = X0 + b * 170;
        if (x >= bx && x <= bx + BW && y >= BY && y <= BY + BH) {
          var dir = b < 2 ? 1 : -1;
          var q = b % 2 === 0 ? 1 : 5;
          trade(dir, q);
          return;
        }
      }
      if (x >= 230 && x <= 530 && y >= 610 && y <= 680) {
        nextDay();
        return;
      }
      A.sfx('tick');
    }
  });
})();
