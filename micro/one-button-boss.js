/* 087 · ONE BUTTON BOSS / 一键 Boss — tap when the telegraph flares; wrong timing costs a heart. */
(function () {
  'use strict';
  var A = Arcade, P = {};
  var ACT = ['ATTACK', 'DODGE', 'PARRY'];
  var COL = ['#ff4d6d', '#64d2ff', '#ffd166'];
  var PENALTY = 999;

  function info() {
    A.setInfo('PHASE ' + Math.min(P.phase, 3) + '/3 · HEARTS ' + P.hearts);
  }

  function startPrompt() {
    P.prompt = A.randInt(0, 2);
    P.state = 'telegraph';
    P.tele = 0.78 - P.phase * 0.05;
    P.timer = P.tele;
    P.window = 0.5 - P.phase * 0.04;
    P.grace = 0.12;
    P.lastMsg = '';
    A.sfx('tick');
    info();
  }

  function hit() {
    P.hits++;
    P.state = 'recover'; P.timer = 0.5;
    P.bossHurt = 1; P.lastMsg = 'CLEAN HIT';
    A.sfx('hit'); A.buzz(12);
    A.burst(A.W * 0.66, A.H * 0.5, 22, '255,77,109', { speed: 4, life: 0.7, size: 3 });
    A.shake(5);
  }

  function miss(msg) {
    P.hearts--;
    P.state = 'recover'; P.timer = 0.62;
    P.flash = 1; P.playerHurt = 1; P.lastMsg = msg;
    A.sfx('hit'); A.buzz(80); A.shake(18);
    A.burst(A.W * 0.26, A.H * 0.72, 20, '255,77,109', { speed: 3.5, life: 0.7, size: 3 });
    info();
    if (P.hearts <= 0) {
      A.over({ score: PENALTY, message: '五颗心耗尽，倒在第 ' + Math.min(P.phase, 3) + ' 阶段。' });
    }
  }

  function phaseClear() {
    P.phase++;
    if (P.phase > 3) {
      var sec = Math.round(A.time * 10) / 10;
      A.win({ score: sec, message: '三阶段全部击破，用时 ' + sec + ' 秒。' });
      return;
    }
    P.state = 'break'; P.timer = 1.35;
    A.sfx('power'); A.buzz(30);
    A.burst(A.W * 0.66, A.H * 0.5, 34, '255,180,90', { speed: 5, life: 1, size: 3 });
    info();
  }

  function afterRecover() {
    if (P.hits >= 5) phaseClear();
    else if (P.hearts > 0) startPrompt();
  }

  A.create({
    scoreLabel: 'TIME', scoreMode: 'low',
    init: function () {
      P.phase = 1; P.hits = 0; P.hearts = 5;
      P.state = 'intro'; P.timer = 1.0;
      P.prompt = 0; P.flash = 0; P.bossHurt = 0; P.playerHurt = 0;
      P.lastMsg = ''; P.grace = 0; P.shown = -1;
      A.setScore(0); info();
    },
    update: function (dt) {
      P.flash = Math.max(0, P.flash - dt * 3.2);
      P.bossHurt = Math.max(0, P.bossHurt - dt * 3.4);
      P.playerHurt = Math.max(0, P.playerHurt - dt * 3);
      P.grace = Math.max(0, P.grace - dt);
      P.timer -= dt;

      if (P.state === 'intro' || P.state === 'idle') {
        if (P.timer <= 0) startPrompt();
      } else if (P.state === 'telegraph') {
        if (P.timer <= 0) { P.state = 'active'; P.timer = P.window; A.sfx('laser'); A.buzz(10); }
      } else if (P.state === 'active') {
        if (P.timer <= 0) miss('TOO SLOW');
      } else if (P.state === 'recover') {
        if (P.timer <= 0) afterRecover();
      } else if (P.state === 'break') {
        A.setScore(Math.round(A.time * 10) / 10);
        if (P.timer <= 0) { P.hits = 0; P.state = 'idle'; P.timer = 0.5; }
      }
      if (A.state !== 'playing') return;
      if (A.time - P.shown > 0.1) { P.shown = A.time; A.setScore(Math.round(A.time * 10) / 10); }
    },
    draw: function (ctx, clock) {
      var W = A.W, H = A.H;
      var bg = ctx.createRadialGradient(A.W * 0.66, A.H * 0.5, 40, A.W * 0.66, A.H * 0.5, 650);
      bg.addColorStop(0, 'rgba(56,10,22,0.95)');
      bg.addColorStop(0.55, '#0d0509');
      bg.addColorStop(1, '#030305');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

      // floor
      ctx.strokeStyle = 'rgba(255,77,109,0.12)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, A.H * 0.83); ctx.lineTo(W, A.H * 0.83); ctx.stroke();
      for (var f = 0; f < 12; f++) {
        ctx.beginPath();
        ctx.moveTo(f * 90 - 200, H); ctx.lineTo(A.W / 2, A.H * 0.83); ctx.stroke();
      }

      var active = P.state === 'active';
      var tele = P.state === 'telegraph';
      var bob = Math.sin(clock * 1.5) * 6;
      var hurt = P.bossHurt > 0 ? (Math.random() - 0.5) * 14 * P.bossHurt : 0;
      var bx = A.W * 0.66 + (active ? -14 : 0) + hurt;
      var by = A.H * 0.5 + bob;

      // aura
      var ag = ctx.createRadialGradient(bx, by, 50, bx, by, 230);
      ag.addColorStop(0, active ? 'rgba(255,77,109,0.30)' : 'rgba(255,77,109,0.12)');
      ag.addColorStop(1, 'rgba(255,77,109,0)');
      ctx.fillStyle = ag;
      ctx.beginPath(); ctx.arc(bx, by, 230, 0, A.TAU); ctx.fill();

      // horns
      ctx.fillStyle = '#25080f';
      ctx.strokeStyle = 'rgba(255,110,130,0.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(bx - 92, by - 86); ctx.lineTo(bx - 145, by - 178); ctx.lineTo(bx - 42, by - 126); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(bx + 92, by - 86); ctx.lineTo(bx + 145, by - 178); ctx.lineTo(bx + 42, by - 126); ctx.closePath(); ctx.fill(); ctx.stroke();

      // body
      ctx.fillStyle = '#18070c';
      ctx.strokeStyle = '#ff4d6d'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(bx, by, 124, 0, A.TAU); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,140,160,0.22)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(bx, by, 104, 0, A.TAU); ctx.stroke();

      // eyes
      var eyeGlow = active ? 1 : 0.55 + Math.sin(clock * 3) * 0.12;
      ctx.save(); ctx.shadowColor = '#ff4d6d'; ctx.shadowBlur = 18 * eyeGlow;
      ctx.fillStyle = 'rgba(255,190,200,' + eyeGlow + ')';
      ctx.beginPath(); ctx.ellipse(bx - 40, by - 16, 18, 7, -0.25, 0, A.TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(bx + 40, by - 16, 18, 7, 0.25, 0, A.TAU); ctx.fill();
      ctx.restore();

      // mouth
      ctx.strokeStyle = 'rgba(255,120,140,0.55)'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(bx, by + 30, 46, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,120,140,0.3)';
      for (var t = 0; t < 6; t++) {
        var tx = bx - 38 + t * 15;
        ctx.beginPath(); ctx.moveTo(tx, by + 58); ctx.lineTo(tx + 8, by + 58); ctx.lineTo(tx + 4, by + 70); ctx.closePath(); ctx.fill();
      }

      // hero
      var hx = A.W * 0.26, hy = A.H * 0.72 + Math.sin(clock * 2) * 2;
      ctx.save(); ctx.translate(hx, hy);
      if (P.playerHurt > 0) ctx.translate((Math.random() - 0.5) * 8, 0);
      ctx.fillStyle = 'rgba(255,77,109,0.12)';
      ctx.beginPath(); ctx.arc(0, 0, 34, 0, A.TAU); ctx.fill();
      ctx.fillStyle = '#e8f6ff';
      ctx.beginPath(); ctx.arc(0, -14, 9, 0, A.TAU); ctx.fill();
      ctx.strokeStyle = '#9bdcff'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(0, 20); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 3); ctx.lineTo(-14, 14); ctx.moveTo(0, 3); ctx.lineTo(14, 14); ctx.stroke();
      ctx.strokeStyle = '#d9f4ff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(12, 6); ctx.lineTo(26, -14); ctx.stroke();
      ctx.restore();

      // hearts
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.font = '20px "Cascadia Code", Consolas, monospace';
      for (var h = 0; h < 5; h++) {
        ctx.fillStyle = h < P.hearts ? 'rgba(255,77,109,0.95)' : 'rgba(255,77,109,0.16)';
        ctx.fillText('♥', 42 + h * 24, 42);
      }

      // phase pips
      for (var p = 0; p < 3; p++) {
        var px = W / 2 - 30 + p * 30, py = 40;
        ctx.save(); ctx.translate(px, py); ctx.rotate(Math.PI / 4);
        if (p < P.phase - 1) { ctx.fillStyle = 'rgba(255,209,102,0.85)'; ctx.fillRect(-7, -7, 14, 14); }
        else if (p === P.phase - 1) { ctx.strokeStyle = 'rgba(255,235,210,0.9)'; ctx.lineWidth = 2; ctx.strokeRect(-7, -7, 14, 14); }
        else { ctx.fillStyle = 'rgba(255,235,210,0.14)'; ctx.fillRect(-7, -7, 14, 14); }
        ctx.restore();
      }

      // boss hp
      var hpw = 180, hpx = W / 2 - hpw / 2, hpy = 62;
      ctx.fillStyle = 'rgba(255,235,210,0.12)'; ctx.fillRect(hpx, hpy, hpw, 5);
      ctx.fillStyle = 'rgba(255,77,109,0.8)'; ctx.fillRect(hpx, hpy, hpw * (P.hits / 5), 5);

      // readout
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(255,220,225,0.6)';
      ctx.font = '600 12px "Cascadia Code", Consolas, monospace';
      ctx.fillText(A.time.toFixed(1) + 's', W - 42, 42);

      // prompt
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (P.state === 'telegraph' || P.state === 'active') {
        var word = ACT[P.prompt], col = COL[P.prompt];
        ctx.fillStyle = tele ? 'rgba(255,235,235,0.42)' : col;
        ctx.font = '700 ' + (active ? 40 : 30) + 'px "Cascadia Code", Consolas, monospace';
        ctx.fillText(word, W / 2, 150);
        ctx.font = '9px "Cascadia Code", Consolas, monospace';
        ctx.fillStyle = tele ? 'rgba(255,220,220,0.4)' : 'rgba(255,255,255,0.75)';
        ctx.fillText(tele ? 'GET READY' : 'TAP!', W / 2, 184);

        var frac = tele ? 1 - P.timer / P.tele : P.timer / P.window;
        ctx.fillStyle = 'rgba(255,235,235,0.12)';
        ctx.fillRect(W / 2 - 150, 206, 300, 5);
        ctx.fillStyle = tele ? 'rgba(255,120,140,0.65)' : col;
        ctx.fillRect(W / 2 - 150, 206, 300 * A.clamp(frac, 0, 1), 5);
        if (active) {
          var rr = 34 + P.timer / P.window * 34;
          ctx.strokeStyle = col; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(W / 2, 150, rr, 0, A.TAU); ctx.stroke();
        }
      } else if (P.state === 'break') {
        ctx.fillStyle = 'rgba(255,230,200,0.92)';
        ctx.font = '700 34px "Cascadia Code", Consolas, monospace';
        ctx.fillText('PHASE ' + Math.min(P.phase, 3), W / 2, 150);
        ctx.fillStyle = 'rgba(255,210,160,0.45)';
        ctx.font = '10px "Cascadia Code", Consolas, monospace';
        ctx.fillText('BREAK THE NEXT GUARD', W / 2, 184);
      } else {
        ctx.fillStyle = 'rgba(255,230,220,0.5)';
        ctx.font = '11px "Cascadia Code", Consolas, monospace';
        ctx.fillText(P.lastMsg || 'WATCH THE TELEGRAPH', W / 2, 150);
      }

      // tap zone
      var tapR = 40 + Math.sin(clock * 4) * 3;
      ctx.strokeStyle = active ? 'rgba(255,255,255,0.65)' : 'rgba(255,120,140,0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(W / 2, H - 52, tapR, 0, A.TAU); ctx.stroke();
      ctx.fillStyle = active ? 'rgba(255,245,245,0.85)' : 'rgba(255,180,190,0.3)';
      ctx.font = '600 11px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TAP', W / 2, H - 52);

      ctx.fillStyle = 'rgba(255,170,180,0.32)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TAP ANYWHERE / SPACE WHEN THE WORD FLARES · FIVE HEARTS · THREE PHASES', W / 2, H - 16);
      if (P.flash > 0) { ctx.fillStyle = 'rgba(255,30,60,' + P.flash * 0.2 + ')'; ctx.fillRect(0, 0, W, H); }
    },
    onPointerDown: function () {
      if (A.state !== 'playing') return;
      if (P.state === 'active') hit();
      else if (P.state === 'telegraph' && P.grace <= 0) miss('TOO EARLY');
    },
    onKey: function (code, down) {
      if (!down) return;
      if (code === 'Space' || code === 'Enter' || code === 'KeyJ') {
        if (A.state !== 'playing') return;
        if (P.state === 'active') hit();
        else if (P.state === 'telegraph' && P.grace <= 0) miss('TOO EARLY');
      }
    }
  });
})();
