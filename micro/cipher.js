/* 100 · CIPHER / 密码信 — crack a substitution cipher, one letter at a time. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  var PHRASES = [
    { text: 'THE MOON IS BRIGHT', hint: '太空' },
    { text: 'HELLO WORLD', hint: '问候' },
    { text: 'STAY CURIOUS', hint: '建议' }
  ];

  function setup(i) {
    P.index = i;
    P.phrase = PHRASES[i].text;
    var letters = [];
    for (var k = 0; k < P.phrase.length; k++) {
      var ch = P.phrase[k];
      if (ch !== ' ' && letters.indexOf(ch) === -1) letters.push(ch);
    }

    var pool = A.shuffle(ALPHA.slice());
    var enc = {};
    for (var j = 0; j < letters.length; j++) enc[letters[j]] = pool[j % 26];
    // avoid too many fixed points (cosmetic only)
    for (var pass = 0; pass < 8; pass++) {
      for (var q = 0; q < letters.length; q++) {
        if (enc[letters[q]] === letters[q]) {
          var other = letters[(q + 1) % letters.length];
          var t = enc[letters[q]];
          enc[letters[q]] = enc[other];
          enc[other] = t;
        }
      }
    }
    P.enc = enc;
    P.answer = {};
    for (var a = 0; a < letters.length; a++) P.answer[enc[letters[a]]] = letters[a];
    P.decode = {};
    P.selected = '';
    P.phase = 'play';
    P.phaseT = 0;
    P.flash = 0;
    P.good = 0;
    // free hint: reveal the first distinct letter
    var first = letters[0];
    P.decode[enc[first]] = first;
    P.hintLetter = enc[first];
    P.selected = '';
    selectNext();
    A.setInfo('PHRASE ' + (i + 1) + '/3 · STRIKES ' + new Array(3 - P.strikes + 1).join('♥'));
  }

  function selectNext() {
    var all = uniqueCipherLetters();
    var start = all.indexOf(P.selected);
    for (var step = 1; step <= all.length; step++) {
      var c = all[(start + step) % all.length];
      if (!P.decode[c]) { P.selected = c; return; }
    }
    P.selected = '';
  }

  function uniqueCipherLetters() {
    var out = [];
    for (var i = 0; i < P.phrase.length; i++) {
      var ch = P.phrase[i];
      if (ch === ' ') continue;
      var c = P.enc[ch];
      if (out.indexOf(c) === -1) out.push(c);
    }
    return out;
  }

  function solvedAll() {
    var all = uniqueCipherLetters();
    for (var i = 0; i < all.length; i++) if (!P.decode[all[i]]) return false;
    return true;
  }

  function assign(letter) {
    if (P.phase !== 'play' || !P.selected) return;
    if (P.decode[P.selected]) return;
    if (letter === P.answer[P.selected]) {
      P.decode[P.selected] = letter;
      P.selected = '';
      P.good = 1;
      A.sfx('coin');
      A.buzz(6);
      A.burst(380, 300, 12, '255,230,160', { speed: 3, life: 0.5 });
      if (solvedAll()) {
        P.phase = 'clear';
        P.phaseT = 1.0;
        A.sfx('win');
        A.burst(380, 300, 30, '255,230,160', { speed: 4, life: 0.9 });
      } else {
        selectNext();
      }
    } else {
      P.strikes--;
      P.flash = 1;
      A.shake(10);
      A.sfx('hit');
      A.buzz(30);
      selectNext();
      if (P.strikes <= 0) {
        A.over({ score: P.elapsed, message: '密文没有解开，灯灭了。' });
      }
    }
    A.setInfo('PHRASE ' + (P.index + 1) + '/3 · STRIKES ' + new Array(Math.max(0, P.strikes) + 1).join('♥'));
  }

  function pickTile(x, y) {
    for (var i = 0; i < (P.tiles || []).length; i++) {
      var t = P.tiles[i];
      if (x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h) {
        if (!P.decode[t.cipher]) {
          P.selected = t.cipher;
          A.sfx('click');
        }
        return;
      }
    }
  }

  function paletteRect(i) {
    var col = i % 7;
    var row = (i / 7) | 0;
    return { x: 118 + col * 76, y: 430 + row * 50, w: 68, h: 42 };
  }

  A.create({
    scoreLabel: 'TIME',
    scoreMode: 'low',
    init: function () {
      P.strikes = 3;
      P.elapsed = 0;
      P.tiles = [];
      setup(0);
      A.setScore(0);
    },
    update: function (dt) {
      if (P.phase === 'play') P.elapsed += dt;
      P.flash = Math.max(0, P.flash - dt * 3);
      P.good = Math.max(0, P.good - dt * 3);
      if (P.phase === 'clear') {
        P.phaseT -= dt;
        if (P.phaseT <= 0) {
          if (P.index >= 2) {
            A.win({ score: P.elapsed, message: '三封密信，全部破译。' });
          } else {
            setup(P.index + 1);
          }
        }
      }
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var bg = ctx.createRadialGradient(380, 340, 30, 380, 340, 540);
      bg.addColorStop(0, 'rgba(34, 26, 8, 0.92)');
      bg.addColorStop(0.7, '#08080a');
      bg.addColorStop(1, '#04060a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 760, 760);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 245, 220, 0.9)';
      ctx.font = '600 24px "Cascadia Code", Consolas, monospace';
      ctx.fillText('CIPHER', 380, 58);
      ctx.fillStyle = 'rgba(255, 209, 102, 0.42)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('先点密文字母，再点它对应的明文字母', 380, 88);
      ctx.fillStyle = 'rgba(255, 220, 170, 0.35)';
      ctx.font = '9px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText('提示：' + PHRASES[P.index].hint, 380, 116);

      // cipher text
      var chars = P.phrase.split('');
      var spacing = 24;
      var startX = 380 - (chars.length * spacing) / 2;
      P.tiles = [];
      for (var i = 0; i < chars.length; i++) {
        var ch = chars[i];
        if (ch === ' ') continue;
        var cipher = P.enc[ch];
        var solved = P.decode[cipher];
        var x = startX + i * spacing;
        var y = 220;
        var sel = P.selected === cipher;
        ctx.fillStyle = sel ? 'rgba(255, 209, 102, 0.22)' : solved ? 'rgba(255, 209, 102, 0.08)' : 'rgba(255,255,255,0.03)';
        ctx.strokeStyle = sel ? 'rgba(255, 220, 140, 0.9)' : solved ? 'rgba(255, 209, 102, 0.4)' : 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(x - 10, y - 20, 20, 40, 3);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = solved ? 'rgba(255, 232, 170, 0.95)' : 'rgba(230, 240, 255, 0.8)';
        ctx.font = '600 20px "Cascadia Code", Consolas, monospace';
        ctx.fillText(solved || cipher, x, y);
        P.tiles.push({ cipher: cipher, x: x - 10, y: y - 20, w: 20, h: 40 });
      }

      // selected display
      if (P.selected) {
        ctx.fillStyle = 'rgba(255, 230, 170, 0.7)';
        ctx.font = '12px "Cascadia Code", Consolas, monospace';
        ctx.fillText('密文 ' + P.selected + '  →  ?', 380, 292);
      } else {
        ctx.fillStyle = 'rgba(200, 220, 240, 0.35)';
        ctx.font = '10px "Cascadia Code", Consolas, monospace';
        ctx.fillText('TAP A CIPHER LETTER', 380, 292);
      }

      // next-letter button (mobile-friendly: no need to hit tiny tiles)
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.35)';
      ctx.fillStyle = 'rgba(255, 209, 102, 0.06)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(290, 316, 180, 36, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 232, 180, 0.75)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('NEXT UNSOLVED  →', 380, 334);

      // palette
      for (var p = 0; p < 26; p++) {
        var r = paletteRect(p);
        var used = false;
        for (var key in P.decode) if (P.decode[key] === ALPHA[p]) used = true;
        ctx.fillStyle = used ? 'rgba(255, 209, 102, 0.10)' : 'rgba(255,255,255,0.03)';
        ctx.strokeStyle = used ? 'rgba(255, 209, 102, 0.4)' : 'rgba(255, 220, 170, 0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(r.x, r.y, r.w, r.h, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = used ? 'rgba(255, 232, 170, 0.5)' : 'rgba(240, 246, 255, 0.78)';
        ctx.font = '600 15px "Cascadia Code", Consolas, monospace';
        ctx.fillText(ALPHA[p], r.x + r.w / 2, r.y + r.h / 2);
      }

      if (P.good > 0) {
        ctx.fillStyle = 'rgba(255, 230, 160, ' + (P.good * 0.6) + ')';
        ctx.font = '11px "Cascadia Code", Consolas, monospace';
        ctx.fillText('+', 380, 350);
      }

      ctx.fillStyle = 'rgba(255, 200, 140, 0.4)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('TIME ' + P.elapsed.toFixed(1) + 's · ' + (P.index + 1) + ' / 3', 380, 646);

      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 60, 80, ' + (P.flash * 0.16) + ')';
        ctx.fillRect(0, 0, 760, 760);
      }
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.phase !== 'play') return;
      if (x >= 290 && x <= 470 && y >= 316 && y <= 352) {
        selectNext();
        A.sfx('click');
        return;
      }
      pickTile(x, y);
      for (var p = 0; p < 26; p++) {
        var r = paletteRect(p);
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
          assign(ALPHA[p]);
          return;
        }
      }
    }
  });
})();
