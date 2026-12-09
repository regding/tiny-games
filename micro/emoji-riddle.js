/* 063 · EMOJI RIDDLE / 看图猜词 — guess ten emoji rebus riddles. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var FONT = '"Cascadia Code", Consolas, monospace';
  var CJK = '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif';
  var RIDDLES = [
    { e: '🦁👑', a: '狮子王', o: ['狮子王', '老虎王', '森林王子', '猫和老鼠'] },
    { e: '🕷️🕸️', a: '蜘蛛侠', o: ['蝙蝠侠', '蜘蛛侠', '钢铁侠', '超人'] },
    { e: '🚢🧊', a: '泰坦尼克号', o: ['泰坦尼克号', '加勒比海盗', '海上钢琴师', '少年派的奇幻漂流'] },
    { e: '🦖🌴', a: '侏罗纪公园', o: ['侏罗纪公园', '金刚', '冰河世纪', '疯狂动物城'] },
    { e: '🍎📱', a: '苹果手机', o: ['苹果手机', '小米手机', '苹果电脑', '手机壳'] },
    { e: '☀️🌻', a: '向日葵', o: ['向日葵', '玫瑰花', '郁金香', '荷花'] },
    { e: '🐂🎹', a: '对牛弹琴', o: ['对牛弹琴', '牛气冲天', '九牛一毛', '弹琴说爱'] },
    { e: '🐍🦶', a: '画蛇添足', o: ['画蛇添足', '杯弓蛇影', '引蛇出洞', '蛇吞象'] },
    { e: '🦊🐯', a: '狐假虎威', o: ['狐假虎威', '如虎添翼', '虎头蛇尾', '狼吞虎咽'] },
    { e: '🌳🐇', a: '守株待兔', o: ['守株待兔', '狡兔三窟', '龟兔赛跑', '动如脱兔'] }
  ];

  function makeRounds() {
    var deck = A.shuffle(RIDDLES.slice());
    P.rounds = [];
    for (var i = 0; i < deck.length; i++) {
      var r = deck[i];
      var opts = A.shuffle(r.o.slice());
      P.rounds.push({ e: r.e, a: r.a, opts: opts, ci: opts.indexOf(r.a) });
    }
  }

  function button(i) {
    return { x: 90 + (i % 2) * 300, y: 430 + ((i / 2) | 0) * 114, w: 280, h: 92 };
  }

  function refresh() {
    A.setScore(P.score);
    A.setInfo('RIDDLE ' + Math.min(10, P.i + 1) + '/10');
  }

  function newRound() {
    P.phase = 'play';
    P.pick = -1;
    P.timer = 0;
    P.good = false;
    refresh();
  }

  function answer(i) {
    if (P.phase !== 'play') return;
    var r = button(i);
    P.pick = i;
    P.good = i === P.rounds[P.i].ci;
    if (P.good) {
      P.score++;
      P.phase = 'good';
      P.timer = 0.55;
      A.sfx('coin');
      A.buzz(10);
      A.burst(r.x + r.w / 2, r.y + r.h / 2, 16, '255,209,102', { speed: 4, life: 0.5 });
      A.setScore(P.score);
    } else {
      P.phase = 'bad';
      P.timer = 1.5;
      A.sfx('hit');
      A.shake(12);
      A.buzz(32);
    }
    A.setInfo('RIDDLE ' + (P.i + 1) + '/10 · ' + P.score + ' CORRECT');
  }

  A.create({
    scoreLabel: 'CORRECT',
    init: function () {
      P.i = 0;
      P.score = 0;
      P.pick = -1;
      P.phase = 'play';
      P.timer = 0;
      P.good = false;
      makeRounds();
      refresh();
    },
    update: function (dt) {
      if (P.phase === 'play' || P.phase === 'done') return;
      P.timer -= dt;
      if (P.timer > 0) return;
      if (P.i >= 9) {
        P.phase = 'done';
        A.win({ score: P.score, message: '十道看图猜词，答对 ' + P.score + ' 道。' });
      } else {
        P.i++;
        newRound();
      }
    },
    draw: function (ctx, clock) {
      var accent = A.meta.accent;
      var W = A.W, H = A.H;
      var bg = ctx.createRadialGradient(W / 2, 230, 30, W / 2, 380, 560);
      bg.addColorStop(0, 'rgba(42, 30, 8, 0.92)');
      bg.addColorStop(0.62, '#08080c');
      bg.addColorStop(1, '#04050a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 240, 210, 0.94)';
      ctx.font = '600 24px ' + FONT;
      ctx.fillText('EMOJI RIDDLE', W / 2, 44);
      ctx.fillStyle = 'rgba(255, 209, 102, 0.44)';
      ctx.font = '9px ' + FONT;
      ctx.fillText('看图猜词 · 共 10 题 · 答错也会公布答案', W / 2, 70);

      // progress
      for (var p = 0; p < 10; p++) {
        ctx.fillStyle = p < P.i ? accent : (p === P.i ? 'rgba(255,209,102,0.95)' : 'rgba(255,255,255,0.12)');
        ctx.beginPath();
        ctx.arc(W / 2 - 63 + p * 14, 102, p === P.i ? 5 : 4, 0, A.TAU);
        ctx.fill();
      }

      var r = P.rounds[P.i];
      ctx.save();
      ctx.shadowColor = accent;
      ctx.shadowBlur = 30;
      ctx.font = '84px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
      ctx.fillText(r.e, W / 2, 226);
      ctx.restore();

      ctx.fillStyle = 'rgba(255, 235, 200, 0.35)';
      ctx.font = '11px ' + FONT;
      ctx.fillText('这是什么？', W / 2, 340);

      if (P.phase === 'bad') {
        ctx.fillStyle = 'rgba(255, 120, 130, 0.95)';
        ctx.font = '600 20px ' + CJK;
        ctx.fillText('答案是：' + r.a, W / 2, 380);
      } else if (P.phase === 'good') {
        ctx.fillStyle = 'rgba(255, 209, 102, 0.95)';
        ctx.font = '600 20px ' + CJK;
        ctx.fillText('✓  ' + r.a, W / 2, 380);
      } else {
        ctx.fillStyle = 'rgba(255, 235, 200, ' + (0.2 + Math.sin(clock * 2.2) * 0.05) + ')';
        ctx.font = '9px ' + FONT;
        ctx.fillText('TAP THE ANSWER', W / 2, 380);
      }

      for (var i = 0; i < 4; i++) {
        var b = button(i);
        var isCorrect = i === r.ci;
        var isPick = i === P.pick;
        var lit = (P.phase === 'bad' || P.phase === 'good') && (isCorrect || isPick);
        var col = '255,209,102';
        if (lit) col = isCorrect ? '94,242,160' : '255,90,100';
        ctx.fillStyle = lit ? 'rgba(' + col + ',0.2)' : 'rgba(255, 209, 102, 0.06)';
        ctx.strokeStyle = lit ? 'rgba(' + col + ',0.9)' : 'rgba(255, 209, 102, 0.26)';
        ctx.lineWidth = lit ? 2 : 1.3;
        ctx.beginPath();
        ctx.roundRect(b.x, b.y, b.w, b.h, 12);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = lit ? 'rgba(255, 250, 235, 0.98)' : 'rgba(250, 240, 220, 0.88)';
        var label = r.opts[i];
        var fs = label.length > 7 ? 18 : (label.length > 5 ? 22 : 26);
        ctx.font = '600 ' + fs + 'px ' + CJK;
        ctx.fillText(label, b.x + b.w / 2, b.y + b.h / 2 + 2);
      }

      ctx.fillStyle = 'rgba(255, 220, 160, 0.22)';
      ctx.font = '9px ' + FONT;
      ctx.fillText('点击下方四个选项之一', W / 2, 700);
      ctx.textBaseline = 'alphabetic';
    },
    onPointerDown: function (x, y) {
      if (P.phase !== 'play') return;
      for (var i = 0; i < 4; i++) {
        var b = button(i);
        if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
          answer(i);
          return;
        }
      }
    }
  });
})();
