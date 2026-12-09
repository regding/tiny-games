/* 089 · THERMAL KEEP / 恒温 — hold heat or cool to ride a drifting green band for 60s. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var GOAL = 60;
  var TOP = 78, BOT = 512;
  var TX = 300;
  function tempY(v) { return BOT - (BOT - TOP) * (v / 100); }
  function bandWidth() { return Math.max(11, 19 - P.t * 0.11); }
  function bandCenter() {
    return 50 + Math.sin(P.t * 0.55) * 20 + Math.sin(P.t * 1.27 + 1.3) * 8;
  }
  function inBand() { return Math.abs(P.temp - bandCenter()) <= bandWidth() / 2; }
  function scheduleSurge() {
    P.warnT = 0.75;
    P.surgeDir = A.chance(0.5) ? 1 : -1;
    P.nextSurge = A.rand(2.4, 3.8);
  }
  function press(x, y) {
    if (y > 330 && y < 500) {
      if (x > 540 && x < 700) {
        if (P.hold !== 'heat') { P.hold = 'heat'; A.sfx('click'); }
        return true;
      }
      if (x > 720 && x < 880) {
        if (P.hold !== 'cool') { P.hold = 'cool'; A.sfx('click'); }
        return true;
      }
    }
    return false;
  }
  function endRun(win) {
    if (win) {
      A.win({ score: Math.round(P.bandT * 10) / 10, message: '60 秒恒温完成，反应堆稳如老狗。' });
    } else {
      A.over({
        score: Math.round(P.bandT * 10) / 10,
        title: P.temp > 50 ? 'MELTDOWN' : 'FREEZE',
        message: '温度失控。本次在绿区停留 ' + (Math.round(P.bandT * 10) / 10) + ' 秒。'
      });
    }
  }
  A.create({
    scoreLabel: 'IN BAND',
    scoreMode: 'high',
    init: function () {
      P.t = 0;
      P.temp = 50;
      P.bandT = 0;
      P.flash = 0;
      P.hold = '';
      P.nextSurge = 2.2;
      P.warnT = 0;
      P.surgeDir = 1;
      P.surgeT = 0;
      P.best = 0;
      P.over = false;
      A.setScore(0);
      A.setInfo('IN BAND 0.0s · 60s LEFT');
    },
    update: function (dt) {
      if (P.over) return;
      P.t += dt;
      if (P.t >= GOAL) {
        P.over = true;
        P.t = GOAL;
        endRun(true);
        return;
      }
      var h = P.hold === 'heat' || A.keys['KeyH'];
      var c = P.hold === 'cool' || A.keys['KeyC'];
      P.temp += ((h ? 1 : 0) - (c ? 1 : 0)) * 27 * dt;
      if (P.surgeT > 0) {
        P.temp += P.surgeDir * (24 / 0.6) * dt;
        P.surgeT -= dt;
      }
      if (P.warnT > 0) {
        P.warnT -= dt;
        if (P.warnT <= 0) {
          P.surgeT = 0.6;
          P.flash = 0.7;
          A.shake(7);
          A.sfx('thud');
          A.buzz(18);
        }
      } else {
        P.nextSurge -= dt;
        if (P.nextSurge <= 0) scheduleSurge();
      }
      P.temp = A.clamp(P.temp, 0, 100);
      P.flash = Math.max(0, P.flash - dt * 2.6);
      if (inBand()) {
        P.bandT += dt;
        P.best = Math.max(P.best, P.bandT);
        A.setScore(Math.round(P.bandT * 10) / 10);
      }
      A.setInfo('IN BAND ' + (Math.round(P.bandT * 10) / 10) + 's · ' + Math.ceil(GOAL - P.t) + 's LEFT');
      if (P.temp <= 1.5 || P.temp >= 98.5) {
        P.over = true;
        endRun(false);
      }
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      ctx.clearRect(0, 0, 960, 600);
      var bg = ctx.createRadialGradient(480, 300, 60, 480, 300, 620);
      bg.addColorStop(0, 'rgba(44, 12, 16, 0.95)');
      bg.addColorStop(0.6, '#0b070c');
      bg.addColorStop(1, '#04050a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 960, 600);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 232, 232, 0.94)';
      ctx.font = '600 24px "Cascadia Code", Consolas, monospace';
      ctx.fillText('THERMAL KEEP', 480, 44);
      ctx.fillStyle = 'rgba(255, 107, 107, 0.55)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('HOLD HEAT / COOL TO STAY IN THE GREEN BAND', 480, 70);
      // gauge frame
      ctx.fillStyle = 'rgba(10, 13, 22, 0.9)';
      ctx.strokeStyle = 'rgba(255, 107, 107, 0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(TX - 58, TOP - 34, 116, BOT - TOP + 60, 22);
      ctx.fill();
      ctx.stroke();
      // tube
      ctx.fillStyle = 'rgba(255,255,255,0.045)';
      ctx.beginPath();
      ctx.roundRect(TX - 20, TOP, 40, BOT - TOP, 20);
      ctx.fill();
      // green band
      var bc = bandCenter();
      var bw = bandWidth();
      var by = tempY(bc + bw / 2);
      var bh = tempY(bc - bw / 2) - by;
      ctx.fillStyle = 'rgba(80, 245, 160, 0.22)';
      ctx.fillRect(TX - 50, by, 100, bh);
      ctx.strokeStyle = 'rgba(100, 255, 180, 0.7)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(TX - 50, by);
      ctx.lineTo(TX + 50, by);
      ctx.moveTo(TX - 50, by + bh);
      ctx.lineTo(TX + 50, by + bh);
      ctx.stroke();
      ctx.fillStyle = 'rgba(140, 255, 200, 0.85)';
      ctx.font = '600 9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('SAFE', TX + 76, by + bh / 2);
      // mercury
      var my = tempY(P.temp);
      var mh = BOT - my;
      if (mh > 0) {
        var grad = ctx.createLinearGradient(0, BOT, 0, TOP);
        grad.addColorStop(0, 'rgba(255, 120, 90, 0.55)');
        grad.addColorStop(0.6, 'rgba(255, 90, 80, 0.85)');
        grad.addColorStop(1, 'rgba(255, 235, 210, 0.95)');
        ctx.save();
        ctx.shadowColor = accent;
        ctx.shadowBlur = 18;
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(TX - 12, my, 24, mh, 12);
        ctx.fill();
        ctx.restore();
      }
      // bulb
      ctx.fillStyle = 'rgba(255, 110, 100, 0.85)';
      ctx.beginPath();
      ctx.arc(TX, BOT + 10, 30, 0, A.TAU);
      ctx.fill();
      // ticks
      ctx.strokeStyle = 'rgba(255, 220, 220, 0.22)';
      ctx.lineWidth = 1;
      for (var v = 0; v <= 100; v += 10) {
        var ty = tempY(v);
        ctx.beginPath();
        ctx.moveTo(TX + 30, ty);
        ctx.lineTo(TX + 42, ty);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 220, 220, 0.35)';
        ctx.font = '8px "Cascadia Code", Consolas, monospace';
        ctx.textAlign = 'left';
        ctx.fillText(String(v), TX + 48, ty);
        ctx.textAlign = 'center';
      }
      // temperature readout
      ctx.fillStyle = P.temp > 82 || P.temp < 18 ? '#ff6b6b' : 'rgba(255, 235, 225, 0.95)';
      ctx.font = '700 34px "Cascadia Code", Consolas, monospace';
      ctx.fillText(Math.round(P.temp) + '°', 480, 176);
      ctx.fillStyle = 'rgba(255, 170, 160, 0.55)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText(inBand() ? 'STABLE' : 'OFF BAND', 480, 206);
      if (inBand()) {
        ctx.strokeStyle = 'rgba(100, 255, 180, ' + (0.25 + Math.sin(clock * 6) * 0.1) + ')';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(480, 176, 62, 0, A.TAU);
        ctx.stroke();
      }
      // surge warning
      if (P.warnT > 0) {
        ctx.fillStyle = 'rgba(255, 90, 70, ' + (0.45 + Math.sin(clock * 16) * 0.35) + ')';
        ctx.font = '700 13px "Cascadia Code", Consolas, monospace';
        ctx.fillText('⚠ ' + (P.surgeDir > 0 ? 'HEAT SURGE ↑' : 'COLD SURGE ↓') + ' INCOMING', 480, 252);
      }
      // buttons
      var buttons = [
        { x: 540, y: 330, w: 160, h: 150, id: 'heat', label: 'HEAT', col: '#ff6b6b', icon: '▲' },
        { x: 720, y: 330, w: 160, h: 150, id: 'cool', label: 'COOL', col: '#64d2ff', icon: '▼' }
      ];
      for (var i = 0; i < buttons.length; i++) {
        var b = buttons[i];
        var on = P.hold === b.id;
        ctx.fillStyle = on ? 'rgba(255,255,255,0.13)' : 'rgba(12, 18, 28, 0.92)';
        ctx.strokeStyle = b.col;
        ctx.globalAlpha = on ? 1 : 0.35;
        ctx.lineWidth = on ? 3 : 1.5;
        ctx.beginPath();
        ctx.roundRect(b.x, b.y, b.w, b.h, 18);
        ctx.fill();
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(255,255,255,' + (on ? 0.95 : 0.55) + ')';
        ctx.font = '700 16px "Cascadia Code", Consolas, monospace';
        ctx.fillText(b.icon, b.x + b.w / 2, b.y + 48);
        ctx.fillStyle = b.col;
        ctx.font = '700 15px "Cascadia Code", Consolas, monospace';
        ctx.fillText(b.label, b.x + b.w / 2, b.y + 96);
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.font = '8px "Cascadia Code", Consolas, monospace';
        ctx.fillText('HOLD', b.x + b.w / 2, b.y + 120);
      }
      // run timer
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      ctx.fillRect(540, 526, 340, 6);
      ctx.fillStyle = accent;
      ctx.fillRect(540, 526, 340 * (1 - P.t / GOAL), 6);
      ctx.fillStyle = 'rgba(255, 200, 200, 0.6)';
      ctx.font = '10px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(Math.ceil(GOAL - P.t) + 's LEFT', 880, 512);
      ctx.textAlign = 'center';
      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 70, 50, ' + (P.flash * 0.12) + ')';
        ctx.fillRect(0, 0, 960, 600);
      }
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) { press(x, y); },
    onPointerMove: function (x, y) {
      if (P.hold && !press(x, y)) P.hold = '';
    },
    onPointerUp: function () { P.hold = ''; },
    onKey: function (code, down) {
      if (code === 'KeyH' || code === 'KeyC') {
        P.hold = down ? (code === 'KeyH' ? 'heat' : 'cool') : '';
      }
    }
  });
})();