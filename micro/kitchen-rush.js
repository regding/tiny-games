/* 091 · KITCHEN RUSH / 厨房冲刺 — fill tickets from ingredient tiles, serve fast. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var GOAL = 90;
  var ING = [
    { id: 'BUN', col: '#e8b06a' },
    { id: 'PATTY', col: '#c96a4a' },
    { id: 'CHEESE', col: '#ffd166' },
    { id: 'LETTUCE', col: '#6ee7a0' },
    { id: 'TOMATO', col: '#ff6b6b' },
    { id: 'SAUCE', col: '#b38cff' }
  ];
  var BTN = { x: 60, y: 424, w: 130, h: 96, gap: 14 };
  function newOrder() {
    var maxLen = P.t > 55 ? 4 : P.t > 22 ? 3 : 2;
    var len = A.randInt(2, maxLen);
    var items = [];
    for (var i = 0; i < len; i++) items.push(ING[A.randInt(0, ING.length - 1)].id);
    P.order = { items: items, max: Math.max(5.5, 11 - P.t * 0.045), time: 0 };
    P.order.time = P.order.max;
    P.tray = [];
    P.ticketPulse = 1;
  }
  function refresh() {
    A.setScore(P.served);
    A.setInfo('LIVES ' + new Array(Math.max(0, P.lives) + 1).join('♥') + ' · SERVED ' + P.served);
  }
  function loseLife(msg) {
    P.lives--;
    P.flash = 1;
    A.shake(11);
    A.buzz(35);
    A.sfx('fail');
    refresh();
    if (P.lives <= 0) {
      A.over({ score: P.served, title: 'KITCHEN CLOSED', message: msg + '共出餐 ' + P.served + ' 单。' });
      return false;
    }
    return true;
  }
  function sameItems(a, b) {
    if (a.length !== b.length) return false;
    var ca = {}, cb = {};
    for (var i = 0; i < a.length; i++) {
      ca[a[i]] = (ca[a[i]] || 0) + 1;
      cb[b[i]] = (cb[b[i]] || 0) + 1;
    }
    for (var k in ca) if (ca[k] !== cb[k]) return false;
    return true;
  }
  function serve() {
    if (!P.order) return;
    if (P.tray.length === 0) { A.sfx('tick'); return; }
    if (sameItems(P.tray, P.order.items)) {
      P.served++;
      A.sfx('coin');
      A.buzz(10);
      A.burst(240, 250, 24, '255,209,102', { speed: 4, life: 0.65, size: 3 });
      refresh();
      newOrder();
    } else {
      P.tray = [];
      if (loseLife('送错单。')) P.order.time = P.order.max;
    }
  }
  function tapAt(x, y) {
    // ingredient tiles
    if (y > BTN.y - 8 && y < BTN.y + BTN.h + 8) {
      for (var i = 0; i < ING.length; i++) {
        var bx = BTN.x + i * (BTN.w + BTN.gap);
        if (x >= bx && x <= bx + BTN.w) {
          if (P.tray.length >= P.order.items.length) {
            A.sfx('tick');
            return;
          }
          P.tray.push(ING[i].id);
          A.sfx('pop');
          A.buzz(4);
          A.burst(bx + BTN.w / 2, BTN.y + BTN.h / 2, 7, '255,209,102',
            { speed: 2, life: 0.35, size: 2 });
          return;
        }
      }
      return;
    }
    // serve / clear
    if (x > 470 && x < 660 && y > 330 && y < 406) { serve(); return; }
    if (x > 686 && x < 876 && y > 330 && y < 406) {
      P.tray = [];
      A.sfx('click');
    }
  }
  A.create({
    scoreLabel: 'ORDERS',
    init: function () {
      P.t = 0; P.lives = 3; P.served = 0; P.flash = 0;
      P.tray = []; P.order = null;
      newOrder();
      P.t = 0; P.ticketPulse = 0;
      refresh();
    },
    update: function (dt) {
      P.t += dt;
      P.flash = Math.max(0, P.flash - dt * 3);
      P.ticketPulse = Math.max(0, P.ticketPulse - dt * 3);
      if (P.t >= GOAL) {
        A.win({ score: P.served, message: '90 秒打烊，共出餐 ' + P.served + ' 单。' });
        return;
      }
      if (!P.order) return;
      P.order.time -= dt;
      if (P.order.time <= 0) {
        if (!loseLife('订单超时。')) return;
        newOrder();
      }
    },
    draw: function (ctx, clock) {
      ctx.clearRect(0, 0, 960, 600);
      var bg = ctx.createLinearGradient(0, 0, 0, 600);
      bg.addColorStop(0, '#141006');
      bg.addColorStop(0.6, '#0a090e');
      bg.addColorStop(1, '#04050a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 960, 600);
      var accent = A.meta.accent;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 244, 220, 0.94)';
      ctx.font = '600 24px "Cascadia Code", Consolas, monospace';
      ctx.fillText('KITCHEN RUSH', 480, 40);
      ctx.fillStyle = 'rgba(255, 209, 102, 0.5)'; ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TAP INGREDIENTS TO FILL THE TRAY, THEN SERVE', 480, 66);
      // ticket
      ctx.save();
      if (P.ticketPulse > 0) ctx.translate(Math.sin(clock * 60) * P.ticketPulse * 2, 0);
      ctx.fillStyle = 'rgba(28, 22, 12, 0.96)';
      ctx.strokeStyle = 'rgba(255, 209, 102, ' + (0.3 + P.ticketPulse * 0.5) + ')';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.roundRect(60, 104, 370, 286, 12); ctx.fill(); ctx.stroke();
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255, 220, 150, 0.55)'; ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('ORDER TICKET', 84, 128);
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(255, 209, 102, 0.9)'; ctx.font = '600 11px "Cascadia Code", Consolas, monospace';
      ctx.fillText('#' + ('0' + (P.served + 1)).slice(-2), 406, 128);
      ctx.textAlign = 'left';
      // order timer bar
      var frac = P.order ? Math.max(0, P.order.time / P.order.max) : 0;
      ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(84, 146, 322, 7);
      ctx.fillStyle = frac < 0.3 ? '#ff5a5a' : accent;
      ctx.fillRect(84, 146, 322 * frac, 7);
      if (P.order) {
        for (var i = 0; i < P.order.items.length; i++) {
          var yy = 194 + i * 44;
          ctx.fillStyle = 'rgba(255,255,255,0.06)';
          ctx.beginPath(); ctx.roundRect(84, yy - 17, 322, 34, 8); ctx.fill();
          ctx.fillStyle = 'rgba(255, 209, 102, 0.9)';
          ctx.font = '600 13px "Cascadia Code", Consolas, monospace';
          ctx.fillText(P.order.items[i], 100, yy);
        }
      }
      ctx.restore();
      // tray
      ctx.fillStyle = 'rgba(10, 14, 22, 0.9)';
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.2)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.roundRect(470, 154, 410, 140, 14); ctx.fill(); ctx.stroke();
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255, 220, 160, 0.4)'; ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TRAY', 490, 174);
      var perRow = 4;
      for (var j = 0; j < P.tray.length; j++) {
        var row = Math.floor(j / perRow), col = j % perRow;
        var px = 500 + col * 92, py = 204 + row * 50;
        var ing = null;
        for (var k = 0; k < ING.length; k++) if (ING[k].id === P.tray[j]) ing = ING[k];
        ctx.fillStyle = ing ? ing.col : '#fff';
        ctx.globalAlpha = 0.16;
        ctx.beginPath(); ctx.roundRect(px - 36, py - 15, 76, 32, 8); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = ing ? ing.col : '#fff'; ctx.globalAlpha = 0.5;
        ctx.beginPath(); ctx.roundRect(px - 36, py - 15, 76, 32, 8); ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = ing ? ing.col : '#fff';
        ctx.font = '600 8px "Cascadia Code", Consolas, monospace'; ctx.textAlign = 'center';
        ctx.fillText(P.tray[j], px, py + 1);
      }
      if (P.tray.length === 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.font = '9px "Cascadia Code", Consolas, monospace'; ctx.textAlign = 'center';
        ctx.fillText('EMPTY', 675, 226);
      }
      // serve + clear
      var sOn = P.tray.length > 0;
      ctx.fillStyle = sOn ? 'rgba(255, 209, 102, 0.92)' : 'rgba(255, 209, 102, 0.12)';
      ctx.beginPath(); ctx.roundRect(470, 330, 190, 76, 12); ctx.fill();
      ctx.fillStyle = sOn ? '#1a1205' : 'rgba(255, 220, 150, 0.3)';
      ctx.font = '700 15px "Cascadia Code", Consolas, monospace'; ctx.textAlign = 'center';
      ctx.fillText('SERVE', 565, 360);
      ctx.font = '8px "Cascadia Code", Consolas, monospace';
      ctx.fillText('CHECK TICKET', 565, 382);
      ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.strokeStyle = 'rgba(255, 209, 102, 0.2)';
      ctx.beginPath(); ctx.roundRect(686, 330, 190, 76, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255, 230, 180, 0.55)';
      ctx.font = '700 14px "Cascadia Code", Consolas, monospace';
      ctx.fillText('CLEAR', 781, 362);
      ctx.font = '8px "Cascadia Code", Consolas, monospace'; ctx.fillStyle = 'rgba(255, 230, 180, 0.3)';
      ctx.fillText('EMPTY TRAY', 781, 382);
      // ingredient tiles
      for (var b = 0; b < ING.length; b++) {
        var bx = BTN.x + b * (BTN.w + BTN.gap);
        ctx.fillStyle = 'rgba(12, 18, 28, 0.95)'; ctx.strokeStyle = ING[b].col;
        ctx.globalAlpha = 0.55; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(bx, BTN.y, BTN.w, BTN.h, 12); ctx.fill(); ctx.stroke();
        ctx.globalAlpha = 1; ctx.fillStyle = ING[b].col;
        ctx.beginPath(); ctx.arc(bx + BTN.w / 2, BTN.y + 32, 15, 0, A.TAU);
        ctx.globalAlpha = 0.4; ctx.fill(); ctx.globalAlpha = 1;
        ctx.font = '600 10px "Cascadia Code", Consolas, monospace'; ctx.textAlign = 'center';
        ctx.fillText(ING[b].id, bx + BTN.w / 2, BTN.y + 68);
        ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.font = '8px "Cascadia Code", Consolas, monospace';
        ctx.fillText('TAP', bx + BTN.w / 2, BTN.y + 84);
      }
      // run timer
      ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(60, 552, 840, 5);
      ctx.fillStyle = accent; ctx.fillRect(60, 552, 840 * (1 - P.t / GOAL), 5);
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(255, 220, 160, 0.55)'; ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText(Math.ceil(GOAL - P.t) + 's', 900, 574);
      ctx.textAlign = 'center';
      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 60, 60, ' + (P.flash * 0.14) + ')';
        ctx.fillRect(0, 0, 960, 600);
      }
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) { tapAt(x, y); },
    onKey: function (code, down) {
      if (!down) return;
      if (code === 'Space' || code === 'Enter') serve();
      else if (code === 'Backspace') P.tray = [];
      else {
        var i = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'].indexOf(code);
        if (i >= 0 && P.tray.length < P.order.items.length) {
          P.tray.push(ING[i].id);
          A.sfx('pop');
        }
      }
    }
  });
})();