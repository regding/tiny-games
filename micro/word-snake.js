/* 090 · WORD SNAKE / 单词蛇 — eat the target word's letters in order, five words. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var COLS = 22, ROWS = 12, CELL = 40, X0 = 40, Y0 = 96;
  var WORDS = ['NEON', 'GAME', 'ARCADE', 'PIXEL', 'TINY'];
  var ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  function snakeCells() {
    var out = {};
    for (var i = 0; i < P.snake.length; i++) out[P.snake[i].x + ',' + P.snake[i].y] = 1;
    return out;
  }
  function spawnLetter(ch) {
    for (var k = 0; k < 300; k++) {
      var x = A.randInt(0, COLS - 1), y = A.randInt(0, ROWS - 1);
      var key = x + ',' + y;
      if (snakeCells()[key]) continue;
      var taken = false;
      for (var i = 0; i < P.letters.length; i++) {
        if (P.letters[i].x === x && P.letters[i].y === y) { taken = true; break; }
      }
      if (taken) continue;
      P.letters.push({ x: x, y: y, ch: ch });
      return true;
    }
    return false;
  }
  function targetCh() {
    var w = WORDS[P.wordIdx] || '';
    return w.charAt(P.charIdx);
  }
  function refill() {
    var t = targetCh();
    var has = false;
    for (var i = 0; i < P.letters.length; i++) if (P.letters[i].ch === t) has = true;
    if (t && !has) spawnLetter(t);
    var guard = 0;
    while (P.letters.length < 6 && guard++ < 30) {
      var ch;
      do { ch = ALPHA.charAt(A.randInt(0, 25)); } while (ch === t);
      if (!spawnLetter(ch)) break;
    }
  }
  function startWord() {
    P.charIdx = 0; P.letters = []; refill();
    A.setInfo('LIVES ' + new Array(Math.max(0, P.lives) + 1).join('♥') + ' · WORD ' + (P.wordIdx + 1) + '/5');
  }
  function respawnSnake() {
    P.snake = [{ x: 5, y: 6 }, { x: 4, y: 6 }, { x: 3, y: 6 }, { x: 2, y: 6 }];
    P.dir = { x: 1, y: 0 }; P.nextDir = { x: 1, y: 0 }; P.grace = 0.7;
    P.letters = P.letters.filter(function (l) {
      return !P.snake.some(function (s) { return s.x === l.x && s.y === l.y; });
    });
    refill();
  }
  function loseLife() {
    P.lives--; P.flash = 1;
    A.shake(10); A.buzz(30); A.sfx('fail');
    A.setInfo('LIVES ' + new Array(Math.max(0, P.lives) + 1).join('♥') + ' · WORD ' + (P.wordIdx + 1) + '/5');
    if (P.lives <= 0) {
      A.over({ score: P.score, title: 'SNAKE DOWN', message: '拼出 ' + P.score + ' 个字母。单词还差一点。' });
      return false;
    }
    return true;
  }
  function eat(letter) {
    var isTarget = letter.ch === targetCh();
    P.letters.splice(P.letters.indexOf(letter), 1);
    if (isTarget) {
      P.score++; P.grow += 1;
      A.sfx('coin'); A.buzz(5);
      A.burst(X0 + letter.x * CELL + CELL / 2, Y0 + letter.y * CELL + CELL / 2, 12, '77,240,176',
        { speed: 3.5, life: 0.5, size: 2.5 });
      P.charIdx++;
      A.setScore(P.score);
      if (P.charIdx >= WORDS[P.wordIdx].length) {
        P.wordIdx++;
        A.sfx('power');
        if (P.wordIdx >= WORDS.length) {
          A.win({ score: P.score, message: '五个单词全部拼完，蛇形词库满格。' });
          return;
        }
        startWord();
      } else {
        refill();
      }
    } else {
      P.shrink += 2;
      P.flash = 0.8;
      A.sfx('hit'); A.shake(8);
      if (!loseLife()) return;
      refill();
    }
  }
  function step() {
    P.dir = P.nextDir;
    var head = P.snake[0];
    var nx = A.wrap(head.x + P.dir.x, COLS);
    var ny = A.wrap(head.y + P.dir.y, ROWS);
    var body = P.snake.slice(0, P.snake.length - 1);
    var hitSelf = false;
    for (var i = 0; i < body.length; i++) {
      if (body[i].x === nx && body[i].y === ny) { hitSelf = true; break; }
    }
    if (hitSelf && P.grace <= 0) {
      if (!loseLife()) return;
      respawnSnake();
      P.stepT = 0.7;
      return;
    }
    P.snake.unshift({ x: nx, y: ny });
    if (P.grow > 0) P.grow--;
    else P.snake.pop();
    if (P.shrink > 0) {
      P.shrink--;
      if (P.snake.length > 3) P.snake.pop();
    }
    for (var j = 0; j < P.letters.length; j++) {
      if (P.letters[j].x === nx && P.letters[j].y === ny) {
        eat(P.letters[j]);
        return;
      }
    }
  }
  A.create({
    scoreLabel: 'LETTERS',
    init: function () {
      P.wordIdx = 0; P.charIdx = 0; P.score = 0; P.lives = 3;
      P.flash = 0; P.grace = 0.7; P.grow = 0; P.shrink = 0; P.stepT = 0; P.t = 0;
      P.snake = [{ x: 5, y: 6 }, { x: 4, y: 6 }, { x: 3, y: 6 }, { x: 2, y: 6 }];
      P.dir = { x: 1, y: 0 }; P.nextDir = { x: 1, y: 0 }; P.letters = [];
      refill();
      A.setScore(0);
      A.setInfo('LIVES ♥♥♥ · WORD 1/5');
    },
    update: function (dt) {
      P.t += dt;
      P.flash = Math.max(0, P.flash - dt * 3);
      P.grace = Math.max(0, P.grace - dt);
      P.stepT -= dt;
      if (P.stepT <= 0) {
        P.stepT = Math.max(0.075, 0.145 - P.wordIdx * 0.008);
        step();
      }
      if (P.t > 100 && A.state === 'playing') {
        A.over({ score: P.score, title: 'TIME UP', message: '100 秒到，拼出 ' + P.score + ' 个字母。' });
      }
    },
    draw: function (ctx, clock) {
      ctx.clearRect(0, 0, 960, 600);
      var bg = ctx.createRadialGradient(480, 300, 30, 480, 300, 640);
      bg.addColorStop(0, 'rgba(8, 34, 26, 0.95)');
      bg.addColorStop(0.65, '#060b10');
      bg.addColorStop(1, '#03060a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 960, 600);
      // grid
      ctx.strokeStyle = 'rgba(77, 240, 176, 0.055)';
      ctx.lineWidth = 1;
      for (var gx = 0; gx <= COLS; gx++) {
        ctx.beginPath();
        ctx.moveTo(X0 + gx * CELL, Y0);
        ctx.lineTo(X0 + gx * CELL, Y0 + ROWS * CELL);
        ctx.stroke();
      }
      for (var gy = 0; gy <= ROWS; gy++) {
        ctx.beginPath();
        ctx.moveTo(X0, Y0 + gy * CELL);
        ctx.lineTo(X0 + COLS * CELL, Y0 + gy * CELL);
        ctx.stroke();
      }
      var accent = A.meta.accent;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(225, 255, 244, 0.94)';
      ctx.font = '600 22px "Cascadia Code", Consolas, monospace'; ctx.fillText('WORD SNAKE', 480, 30);
      // target word
      var word = WORDS[P.wordIdx] || '';
      var totalW = word.length * 26;
      ctx.font = '700 22px "Cascadia Code", Consolas, monospace';
      for (var i = 0; i < word.length; i++) {
        var cx = 480 - totalW / 2 + i * 26 + 13;
        var done = i < P.charIdx;
        var cur = i === P.charIdx;
        if (cur) {
          ctx.fillStyle = 'rgba(255,255,255,' + (0.75 + Math.sin(clock * 7) * 0.25) + ')';
          ctx.fillRect(cx - 12, 48, 24, 28);
        }
        ctx.fillStyle = done ? accent : cur ? '#06332a' : 'rgba(200, 255, 235, 0.28)';
        ctx.fillText(word.charAt(i), cx, 62);
      }
      ctx.fillStyle = 'rgba(77, 240, 176, 0.5)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('WORD ' + (Math.min(P.wordIdx + 1, 5)) + '/5 · EAT IN ORDER', 480, 84);
      var want = targetCh();
      for (var L = 0; L < P.letters.length; L++) {
        var l = P.letters[L];
        var lx = X0 + l.x * CELL + CELL / 2;
        var ly = Y0 + l.y * CELL + CELL / 2;
        var hot = l.ch === want;
        ctx.fillStyle = hot ? 'rgba(30, 120, 90, 0.85)' : 'rgba(22, 34, 40, 0.85)';
        ctx.strokeStyle = hot ? 'rgba(77, 240, 176, 0.8)' : 'rgba(180, 220, 210, 0.28)';
        ctx.lineWidth = hot ? 2 : 1;
        ctx.beginPath();
        ctx.arc(lx, ly, 14, 0, A.TAU);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = hot ? 'rgba(235, 255, 245, 0.95)' : 'rgba(190, 220, 210, 0.5)';
        ctx.font = '600 14px "Cascadia Code", Consolas, monospace';
        ctx.fillText(l.ch, lx, ly + 1);
      }
      // snake
      for (var s = P.snake.length - 1; s >= 0; s--) {
        var seg = P.snake[s];
        var sx = X0 + seg.x * CELL + CELL / 2;
        var sy = Y0 + seg.y * CELL + CELL / 2;
        var head = s === 0;
        var a = head ? 0.95 : 0.65 - s * 0.015;
        ctx.fillStyle = head ? accent : 'rgba(77, 240, 176, ' + Math.max(0.18, a) + ')';
        ctx.shadowColor = accent;
        ctx.shadowBlur = head ? 14 : 4;
        ctx.beginPath();
        ctx.roundRect(sx - 17, sy - 17, 34, 34, head ? 10 : 12);
        ctx.fill();
        ctx.shadowBlur = 0;
        if (head) {
          ctx.fillStyle = '#04120e';
          var ex = P.dir.x * 4, ey = P.dir.y * 4;
          ctx.beginPath();
          ctx.arc(sx - 5 + ex, sy - 5 + ey, 2.4, 0, A.TAU);
          ctx.arc(sx + 5 + ex, sy + 5 + ey, 2.4, 0, A.TAU);
          ctx.fill();
        }
      }
      // lives / words
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(77, 240, 176, 0.75)';
      ctx.font = '600 11px "Cascadia Code", Consolas, monospace';
      ctx.fillText(new Array(Math.max(0, P.lives) + 1).join('♥'), 40, 582);
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(77, 240, 176, ' + (P.t > 80 ? 0.9 : 0.45) + ')';
      ctx.fillText(Math.ceil(100 - P.t) + 's', 920, 582);
      ctx.textAlign = 'center';
      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 60, 90, ' + (P.flash * 0.15) + ')';
        ctx.fillRect(0, 0, 960, 600);
      }
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      P.swX = x; P.swY = y; P.swiping = true;
    },
    onPointerUp: function (x, y) {
      if (!P.swiping) return;
      P.swiping = false;
      var dx = x - P.swX, dy = y - P.swY;
      if (Math.abs(dx) < 16 && Math.abs(dy) < 16) return;
      var d;
      if (Math.abs(dx) > Math.abs(dy)) d = { x: dx > 0 ? 1 : -1, y: 0 };
      else d = { x: 0, y: dy > 0 ? 1 : -1 };
      if (d.x === -P.dir.x && d.y === -P.dir.y) return;
      P.nextDir = d;
      A.sfx('tick');
    },
    onKey: function (code, down) {
      if (!down) return;
      var d = null;
      if (code === 'ArrowLeft') d = { x: -1, y: 0 };
      else if (code === 'ArrowRight') d = { x: 1, y: 0 };
      else if (code === 'ArrowUp') d = { x: 0, y: -1 };
      else if (code === 'ArrowDown') d = { x: 0, y: 1 };
      if (!d) return;
      if (d.x === -P.dir.x && d.y === -P.dir.y) return;
      P.nextDir = d;
    }
  });
})();