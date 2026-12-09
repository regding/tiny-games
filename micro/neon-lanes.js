/* 006 · NEON LANES / 霓虹音轨 — tap the four lanes as notes cross the line. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var LANES = [240, 420, 600, 780];
  var HIT_Y = 468;

  function spawn() {
    var lane = A.randInt(3);
    P.notes.push({ lane: lane, y: -30, dead: false });
  }

  function hitLane(lane) {
    if (A.state !== 'playing' || lane < 0 || lane > 3) return;
    P.flashLane[lane] = 1;
    var best = null;
    var bestD = 999;
    for (var i = 0; i < P.notes.length; i++) {
      var n = P.notes[i];
      if (n.dead || n.lane !== lane) continue;
      var d = Math.abs(n.y - HIT_Y);
      if (d < bestD) { bestD = d; best = n; }
    }
    if (!best || bestD > 86) {
      A.sfx('click');
      return;
    }
    best.dead = true;
    var perfect = bestD < 22;
    P.combo++;
    P.score += 10 + (perfect ? 10 : 0) + Math.min(20, P.combo * 2);
    A.setScore(P.score);
    A.setInfo('COMBO x' + P.combo);
    A.sfx('coin');
    A.buzz(perfect ? 12 : 6);
    A.burst(LANES[lane], HIT_Y, perfect ? 16 : 9, perfect ? '255,255,255' : '77,240,176', {
      speed: 3.6, life: 0.5, angle: -Math.PI / 2, spread: 2.4
    });
    if (perfect) {
      P.perfectFx = 1;
      P.perfectLane = lane;
    }
  }

  function miss(note) {
    note.dead = true;
    P.lives--;
    P.combo = 0;
    P.flash = 1;
    A.setInfo('COMBO x0');
    A.shake(7);
    A.sfx('hit');
    A.buzz(20);
    if (P.lives <= 0) {
      A.over({ score: P.score, message: '你漏掉了最后一个音符。' });
    }
  }

  A.create({
    scoreLabel: 'PTS',
    init: function () {
      P.notes = [];
      P.spawnT = 0.35;
      P.lives = 3;
      P.combo = 0;
      P.score = 0;
      P.flash = 0;
      P.flashLane = [0, 0, 0, 0];
      P.perfectFx = 0;
      P.perfectLane = 0;
      P.dust = [];
      for (var i = 0; i < 26; i++) P.dust.push({ x: A.rand(960), y: A.rand(600), a: A.rand(0.02, 0.1) });
      A.setScore(0);
      A.setInfo('COMBO x0');
    },
    update: function (dt) {
      P.flash = Math.max(0, P.flash - dt * 3);
      P.perfectFx = Math.max(0, P.perfectFx - dt * 3);
      for (var f = 0; f < 4; f++) P.flashLane[f] = Math.max(0, P.flashLane[f] - dt * 4);

      P.spawnT -= dt;
      if (P.spawnT <= 0) {
        spawn();
        P.spawnT = Math.max(0.30, 0.64 - P.score * 0.0035);
      }

      var speed = Math.min(560, 265 + P.score * 2.6);
      for (var i = 0; i < P.notes.length; i++) {
        var n = P.notes[i];
        if (n.dead) continue;
        n.y += speed * dt;
        if (n.y > HIT_Y + 58) miss(n);
      }
      for (var j = P.notes.length - 1; j >= 0; j--) {
        if (P.notes[j].dead || P.notes[j].y > 660) P.notes.splice(j, 1);
      }
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var bg = ctx.createLinearGradient(0, 0, 0, 600);
      bg.addColorStop(0, '#06120f');
      bg.addColorStop(0.6, '#050b10');
      bg.addColorStop(1, '#030608');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 960, 600);

      for (var d = 0; d < P.dust.length; d++) {
        ctx.fillStyle = 'rgba(90, 255, 200, ' + P.dust[d].a + ')';
        ctx.beginPath();
        ctx.arc(P.dust[d].x, P.dust[d].y, 1.2, 0, A.TAU);
        ctx.fill();
      }

      // lanes
      for (var l = 0; l < 4; l++) {
        var x = LANES[l];
        ctx.fillStyle = l % 2 === 0 ? 'rgba(255,255,255,0.012)' : 'rgba(255,255,255,0.022)';
        ctx.fillRect(x - 110, 0, 220, 600);
        ctx.strokeStyle = 'rgba(77, 240, 176, 0.10)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x - 110, 0);
        ctx.lineTo(x - 110, 600);
        ctx.stroke();

        if (P.flashLane[l] > 0) {
          var g = ctx.createLinearGradient(0, HIT_Y - 150, 0, 600);
          g.addColorStop(0, 'rgba(77, 240, 176, 0)');
          g.addColorStop(1, 'rgba(77, 240, 176, ' + (P.flashLane[l] * 0.14) + ')');
          ctx.fillStyle = g;
          ctx.fillRect(x - 108, HIT_Y - 150, 216, 300);
        }
      }

      // hit line
      ctx.strokeStyle = 'rgba(77, 240, 176, 0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(120, HIT_Y);
      ctx.lineTo(840, HIT_Y);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(77, 240, 176, 0.12)';
      ctx.lineWidth = 18;
      ctx.stroke();

      // notes
      for (var n = 0; n < P.notes.length; n++) {
        var note = P.notes[n];
        if (note.dead) continue;
        var nx = LANES[note.lane];
        ctx.save();
        ctx.shadowColor = accent;
        ctx.shadowBlur = 16;
        var grad = ctx.createLinearGradient(nx - 46, 0, nx + 46, 0);
        grad.addColorStop(0, 'rgba(77, 240, 176, 0.25)');
        grad.addColorStop(0.5, 'rgba(220, 255, 240, 0.95)');
        grad.addColorStop(1, 'rgba(77, 240, 176, 0.25)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(nx - 48, note.y - 9, 96, 18, 9);
        ctx.fill();
        ctx.restore();
      }

      // lane labels
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      var keys = ['D', 'F', 'J', 'K'];
      for (var k = 0; k < 4; k++) {
        ctx.fillStyle = 'rgba(140, 220, 200, 0.28)';
        ctx.font = '11px "Cascadia Code", Consolas, monospace';
        ctx.fillText(keys[k], LANES[k], 552);
        ctx.strokeStyle = 'rgba(140, 220, 200, 0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(LANES[k], 552, 16, 0, A.TAU);
        ctx.stroke();
      }

      // lives
      for (var h = 0; h < 3; h++) {
        ctx.fillStyle = h < P.lives ? 'rgba(77, 240, 176, 0.8)' : 'rgba(255,255,255,0.08)';
        ctx.beginPath();
        ctx.arc(452 + h * 20, 44, 5, 0, A.TAU);
        ctx.fill();
      }

      // perfect flash
      if (P.perfectFx > 0) {
        ctx.fillStyle = 'rgba(220, 255, 240, ' + (P.perfectFx * 0.06) + ')';
        ctx.fillRect(0, 0, 960, 600);
        ctx.fillStyle = 'rgba(220, 255, 240, ' + (P.perfectFx * 0.6) + ')';
        ctx.font = '10px "Cascadia Code", Consolas, monospace';
        ctx.fillText('PERFECT', LANES[P.perfectLane], HIT_Y - 60);
      }

      ctx.fillStyle = 'rgba(150, 230, 205, ' + (0.25 + Math.sin(clock * 3) * 0.06) + ')';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TAP THE LANE AS THE NOTE CROSSES THE LINE', 480, 586);
      ctx.textBaseline = 'alphabetic';

      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 60, 90, ' + (P.flash * 0.1) + ')';
        ctx.fillRect(0, 0, 960, 600);
      }
    },
    onKey: function (code, down) {
      if (!down) return;
      if (code === 'KeyD') hitLane(0);
      else if (code === 'KeyF') hitLane(1);
      else if (code === 'KeyJ') hitLane(2);
      else if (code === 'KeyK') hitLane(3);
    },
    onPointerDown: function (x) {
      hitLane(A.clamp(Math.floor(x / 240), 0, 3));
    }
  });
})();
