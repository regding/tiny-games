/* 062 · WORD CHAIN / 接龙 — keep the chain alive by matching the last letter. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var WORDS = (
    'apple arrow amber atlas bread brush boat bird cloud crane candle coin chair ' +
    'dream drum duck door eagle ember echo engine flame frost fish field ' +
    'ghost grape glass guitar house honey horse hedge ice island iron igloo ' +
    'jungle jewel joker jelly kite koala knot kettle lemon light lake ladder ' +
    'moon maple music mirror night needle north noodle ocean onion orbit olive ' +
    'piano peach planet puzzle queen quilt quiet quest river robot rocket rabbit ' +
    'stone sugar storm snake tiger tower train tulip unity uncle urban ultra ' +
    'violin vapor velvet vivid water wolf window wizard yacht yellow yogurt yonder ' +
    'zebra zipper zone zephyr'
  ).split(' ');
  var FONT = '"Cascadia Code", Consolas, monospace';

  function hasFollower(word) {
    var last = word.charAt(word.length - 1);
    for (var i = 0; i < WORDS.length; i++) {
      if (WORDS[i].charAt(0) === last && !P.used[WORDS[i]]) return true;
    }
    return false;
  }

  function pickChoices() {
    var lastWord = P.chain[P.chain.length - 1];
    var letter = lastWord.charAt(lastWord.length - 1);
    var pool = [];
    for (var i = 0; i < WORDS.length; i++) {
      if (WORDS[i].charAt(0) === letter && !P.used[WORDS[i]]) pool.push(WORDS[i]);
    }
    if (!pool.length) return false;

    var good = [];
    for (i = 0; i < pool.length; i++) if (hasFollower(pool[i])) good.push(pool[i]);
    P.correct = A.pick(good.length ? good : pool);
    var opts = [P.correct];
    var guard = 0;
    while (opts.length < 3 && guard++ < 400) {
      var cand = A.pick(WORDS);
      if (cand.charAt(0) === letter) continue;
      if (opts.indexOf(cand) >= 0) continue;
      opts.push(cand);
    }
    P.letter = letter;
    P.opts = A.shuffle(opts);
    return true;
  }

  function button(i) {
    return { x: 90, y: 358 + i * 80, w: A.W - 180, h: 68 };
  }

  function refresh() {
    A.setScore(P.chain.length);
    A.setInfo('CHAIN ' + P.chain.length);
  }

  function choose(i) {
    var word = P.opts[i];
    A.buzz(6);
    if (word === P.correct) {
      P.chain.push(word);
      P.used[word] = true;
      A.sfx('coin');
      A.burst(button(i).x + button(i).w / 2, button(i).y + button(i).h / 2, 16, '155,140,255', { speed: 4, life: 0.5 });
      refresh();
      if (!pickChoices()) {
        A.win({ score: P.chain.length, message: '词库接完了，链条长度 ' + P.chain.length + '。' });
      }
    } else {
      A.sfx('fail');
      A.shake(14);
      A.buzz(40);
      A.over({ score: P.chain.length, message: '「' + word + '」不以「' + P.letter.toUpperCase() + '」开头，链条断了。' });
    }
  }

  A.create({
    scoreLabel: 'CHAIN',
    init: function () {
      P.chain = [];
      P.used = {};
      P.letter = '';
      P.opts = [];
      P.correct = '';
      P.time = 60;
      var start = A.pick(WORDS);
      P.chain.push(start);
      P.used[start] = true;
      pickChoices();
      refresh();
    },
    update: function (dt) {
      P.time -= dt;
      if (P.time <= 0) {
        P.time = 0;
        A.over({ score: P.chain.length, message: '60 秒到，链条停在 ' + P.chain.length + ' 个词。' });
      }
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var W = A.W, H = A.H;
      var bg = ctx.createRadialGradient(W / 2, 260, 40, W / 2, 400, 580);
      bg.addColorStop(0, 'rgba(26, 20, 48, 0.95)');
      bg.addColorStop(0.62, '#08070f');
      bg.addColorStop(1, '#04040a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(235, 230, 255, 0.94)';
      ctx.font = '600 24px ' + FONT;
      ctx.fillText('WORD CHAIN', W / 2, 44);
      ctx.fillStyle = 'rgba(155, 140, 255, 0.45)';
      ctx.font = '9px ' + FONT;
      ctx.fillText('下一个单词必须以当前单词的最后一个字母开头', W / 2, 70);

      var frac = A.clamp(P.time / 60, 0, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(130, 96, 500, 6);
      ctx.fillStyle = frac > 0.25 ? 'rgba(155,140,255,0.8)' : 'rgba(255,90,100,0.9)';
      ctx.fillRect(130, 96, 500 * frac, 6);
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(210, 200, 255, 0.65)';
      ctx.font = '600 13px ' + FONT;
      ctx.fillText(Math.ceil(P.time) + 's', 630, 118);
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(200, 190, 255, 0.35)';
      ctx.font = '10px ' + FONT;
      ctx.fillText('CHAIN ' + P.chain.length, 130, 118);

      // chain cards (last three)
      var shown = P.chain.slice(Math.max(0, P.chain.length - 3));
      ctx.textAlign = 'center';
      var cw = [], total = 0;
      for (var i = 0; i < shown.length; i++) {
        cw[i] = Math.max(72, shown[i].length * 11.5 + 28);
        total += cw[i];
      }
      total += (shown.length - 1) * 30;
      var cx = W / 2 - total / 2;
      for (i = 0; i < shown.length; i++) {
        var isLast = i === shown.length - 1;
        var x = cx + cw[i] / 2;
        ctx.fillStyle = isLast ? 'rgba(155,140,255,0.22)' : 'rgba(255,255,255,0.04)';
        ctx.strokeStyle = isLast ? 'rgba(155,140,255,0.85)' : 'rgba(155,140,255,0.18)';
        ctx.lineWidth = isLast ? 2 : 1;
        ctx.beginPath();
        ctx.roundRect(cx, 148, cw[i], 62, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isLast ? 'rgba(245, 240, 255, 0.98)' : 'rgba(220, 210, 255, 0.55)';
        ctx.font = '600 20px ' + FONT;
        ctx.fillText(shown[i], x, 180);
        cx += cw[i];
        if (!isLast) {
          ctx.fillStyle = 'rgba(155, 140, 255, 0.5)';
          ctx.font = '16px ' + FONT;
          ctx.fillText('→', cx + 15, 180);
          cx += 30;
        }
      }

      // next letter
      ctx.fillStyle = 'rgba(210, 200, 255, 0.45)';
      ctx.font = '10px ' + FONT;
      ctx.fillText('NEXT WORD STARTS WITH', W / 2, 248);
      ctx.save();
      ctx.shadowColor = accent;
      ctx.shadowBlur = 26;
      ctx.fillStyle = 'rgba(155, 140, 255, 0.16)';
      ctx.strokeStyle = 'rgba(155, 140, 255, 0.8)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(W / 2 - 34, 264, 68, 64, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(245, 240, 255, 0.98)';
      ctx.font = '600 40px ' + FONT;
      ctx.fillText(P.letter.toUpperCase(), W / 2, 297);
      ctx.restore();

      // choices
      for (i = 0; i < P.opts.length; i++) {
        var b = button(i);
        ctx.fillStyle = 'rgba(155, 140, 255, 0.07)';
        ctx.strokeStyle = 'rgba(155, 140, 255, 0.3)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(b.x, b.y, b.w, b.h, 12);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(240, 235, 255, 0.92)';
        ctx.font = '600 26px ' + FONT;
        ctx.fillText(P.opts[i], W / 2, b.y + b.h / 2 + 1);
      }

      ctx.fillStyle = 'rgba(200, 190, 255, ' + (0.26 + Math.sin(clock * 2.3) * 0.06) + ')';
      ctx.font = '9px ' + FONT;
      ctx.fillText('答对 +1 · 答错结束 · 60 秒', W / 2, 648);
      ctx.fillStyle = 'rgba(200, 190, 255, 0.14)';
      ctx.fillText('接过的单词不会再次作为答案', W / 2, 668);
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      for (var i = 0; i < P.opts.length; i++) {
        var b = button(i);
        if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
          choose(i);
          return;
        }
      }
    }
  });
})();
