/* 036 · ICE SLIDE / 冰面滑行 — slide until you hit a wall, collect every gem, then leave. */
(function () {
  'use strict';
  var A = Arcade;
  var P = {};
  var N = 9;
  var CELL = 52;
  var SIZE = N * CELL;
  var X0 = (760 - SIZE) / 2;
  var Y0 = 150;
  var BTN_Y = 660;

  var LEVELS = [
    ['#########', '#E..*..##', '#.*#..#.#', '#.......#', '#.......#', '#..#S*###', '##....###', '#...#...#', '#########'],
    ['#########', '#.....E.#', '#..#...##', '#.S#.#..#', '##.#....#', '#.......#', '#..*#.*.#', '###.*...#', '#########'],
    ['#########', '##...*..#', '#..#....#', '#...#S.##', '##...#..#', '#...E#..#', '#...*.*.#', '##..#...#', '#########'],
    ['#########', '##..#..*#', '#..##...#', '#......E#', '#*...##.#', '#....#..#', '#..*....#', '#.S.#.#.#', '#########']
  ];

  function parse(rows) {
    var walls = [];
    var gems = [];
    var start = null;
    var exit = null;
    for (var y = 0; y < N; y++) {
      walls.push([]);
      for (var x = 0; x < N; x++) {
        var ch = rows[y][x];
        walls[y].push(ch === '#');
        if (ch === 'S') start = { x: x, y: y };
        if (ch === 'E') exit = { x: x, y: y };
        if (ch === '*') gems.push({ x: x, y: y });
      }
    }
    return { walls: walls, gems: gems, start: start, exit: exit };
  }

  function loadLevel(index) {
    var data = parse(LEVELS[index]);
    P.walls = data.walls;
    P.start = data.start;
    P.exit = data.exit;
    P.player = { x: data.start.x, y: data.start.y };
    P.gems = data.gems.map(function (g) { return { x: g.x, y: g.y, taken: false }; });
    P.levelMoves = 0;
    P.phase = 'play';
    P.clearT = 0;
    P.trail = null;
    P.flash = 0;
    updateHud();
  }

  function remaining() {
    var n = 0;
    for (var i = 0; i < P.gems.length; i++) if (!P.gems[i].taken) n++;
    return n;
  }

  function updateHud() {
    A.setScore(P.total + P.levelMoves);
    A.setInfo('LEVEL ' + (P.level + 1) + '/4 · MOVES ' + P.levelMoves + ' · GEMS ' + (P.gems.length - remaining()) + '/' + P.gems.length);
  }

  function inside(x, y) {
    return x >= 0 && y >= 0 && x < N && y < N && !P.walls[y][x];
  }

  function move(dx, dy) {
    if (P.phase !== 'play') return;
    var x = P.player.x;
    var y = P.player.y;
    var nx = x;
    var ny = y;
    var moved = false;
    while (inside(nx + dx, ny + dy)) {
      nx += dx;
      ny += dy;
      moved = true;
      for (var i = 0; i < P.gems.length; i++) {
        var g = P.gems[i];
        if (!g.taken && g.x === nx && g.y === ny) {
          g.taken = true;
          A.sfx('coin');
          A.burst(X0 + (nx + 0.5) * CELL, Y0 + (ny + 0.5) * CELL, 8, '190,245,255', { speed: 2.4, life: 0.4 });
        }
      }
    }
    if (!moved) {
      A.shake(4);
      A.sfx('hit');
      return;
    }

    P.player.x = nx;
    P.player.y = ny;
    P.levelMoves++;
    P.trail = { x1: X0 + (x + 0.5) * CELL, y1: Y0 + (y + 0.5) * CELL, x2: X0 + (nx + 0.5) * CELL, y2: Y0 + (ny + 0.5) * CELL, t: 1 };
    A.sfx('pop');
    A.buzz(6);
    updateHud();

    if (nx === P.exit.x && ny === P.exit.y && remaining() === 0) {
      P.phase = 'clear';
      P.clearT = 0.8;
      A.sfx('win');
      A.burst(X0 + (nx + 0.5) * CELL, Y0 + (ny + 0.5) * CELL, 26, '140,255,190', { speed: 4, life: 0.8 });
    }
  }

  function resetLevel() {
    if (P.phase !== 'play') return;
    P.levelMoves += 5;
    var keep = P.level;
    loadLevel(keep);
    P.levelMoves = 5;
    P.flash = 1;
    A.sfx('thud');
    A.shake(7);
    updateHud();
  }

  A.create({
    scoreLabel: 'MOVES',
    scoreMode: 'low',
    init: function () {
      P.total = 0;
      P.level = 0;
      P.flash = 0;
      loadLevel(0);
    },
    update: function (dt) {
      if (P.trail) {
        P.trail.t -= dt * 2;
        if (P.trail.t <= 0) P.trail = null;
      }
      P.flash = Math.max(0, P.flash - dt * 3);
      if (P.phase === 'clear') {
        P.clearT -= dt;
        if (P.clearT <= 0) {
          P.total += P.levelMoves;
          P.level++;
          if (P.level >= LEVELS.length) {
            A.win({ score: P.total, message: '四块冰面，都留下了你的轨迹。' });
          } else {
            loadLevel(P.level);
          }
        }
      }
    },
    draw: function (ctx, clock) {
      ctx.fillStyle = '#04070c';
      ctx.fillRect(0, 0, 760, 760);
      var glow = ctx.createRadialGradient(380, 360, 30, 380, 360, 520);
      glow.addColorStop(0, 'rgba(64, 190, 235, 0.08)');
      glow.addColorStop(1, 'rgba(4, 7, 12, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 760, 760);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(225, 248, 255, 0.88)';
      ctx.font = '600 24px "Cascadia Code", Consolas, monospace';
      ctx.fillText('ICE SLIDE', 380, 62);
      ctx.fillStyle = 'rgba(100, 210, 255, 0.4)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('滑到撞墙为止 · 吃光宝石 · 停在出口', 380, 92);

      // board
      for (var y = 0; y < N; y++) {
        for (var x = 0; x < N; x++) {
          var px = X0 + x * CELL;
          var py = Y0 + y * CELL;
          if (P.walls[y][x]) {
            ctx.fillStyle = 'rgba(86, 226, 255, 0.16)';
            ctx.fillRect(px + 1, py + 1, CELL - 2, CELL - 2);
            ctx.strokeStyle = 'rgba(150, 240, 255, 0.22)';
            ctx.lineWidth = 1;
            ctx.strokeRect(px + 1, py + 1, CELL - 2, CELL - 2);
          } else {
            ctx.fillStyle = 'rgba(90, 210, 255, 0.025)';
            ctx.fillRect(px, py, CELL, CELL);
            ctx.strokeStyle = 'rgba(90, 210, 255, 0.06)';
            ctx.strokeRect(px, py, CELL, CELL);
          }
        }
      }

      // exit
      var ex = X0 + (P.exit.x + 0.5) * CELL;
      var ey = Y0 + (P.exit.y + 0.5) * CELL;
      var open = remaining() === 0;
      ctx.save();
      if (open) { ctx.shadowColor = '#8dffc4'; ctx.shadowBlur = 20; }
      ctx.strokeStyle = open ? 'rgba(141, 255, 196, 0.9)' : 'rgba(141, 255, 196, 0.2)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ex, ey, CELL * 0.28 + (open ? Math.sin(clock * 4) * 2 : 0), 0, A.TAU);
      ctx.stroke();
      ctx.restore();

      // gems
      for (var i = 0; i < P.gems.length; i++) {
        var g = P.gems[i];
        if (g.taken) continue;
        var gx = X0 + (g.x + 0.5) * CELL;
        var gy = Y0 + (g.y + 0.5) * CELL;
        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = 'rgba(220, 252, 255, 0.95)';
        ctx.shadowColor = '#bff8ff';
        ctx.shadowBlur = 12;
        ctx.fillRect(-7, -7, 14, 14);
        ctx.restore();
      }

      if (P.trail) {
        ctx.strokeStyle = 'rgba(255, 210, 130, ' + (P.trail.t * 0.5) + ')';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(P.trail.x1, P.trail.y1);
        ctx.lineTo(P.trail.x2, P.trail.y2);
        ctx.stroke();
      }

      // player
      var px = X0 + (P.player.x + 0.5) * CELL;
      var py = Y0 + (P.player.y + 0.5) * CELL;
      ctx.save();
      ctx.shadowColor = '#ffd166';
      ctx.shadowBlur = 20;
      ctx.fillStyle = '#fff2d0';
      ctx.beginPath();
      ctx.arc(px, py, CELL * 0.24, 0, A.TAU);
      ctx.fill();
      ctx.restore();

      // controls
      var labels = ['←', '↑', '↓', '→'];
      var dirs = [[-1, 0], [0, -1], [0, 1], [1, 0]];
      for (var b = 0; b < 4; b++) {
        var bx = 142 + b * 122;
        ctx.fillStyle = 'rgba(10, 26, 38, 0.6)';
        ctx.strokeStyle = 'rgba(100, 210, 255, 0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(bx, BTN_Y, 108, 48, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(210, 245, 255, 0.7)';
        ctx.font = '16px "Cascadia Code", Consolas, monospace';
        ctx.fillText(labels[b], bx + 54, BTN_Y + 25);
      }

      // reset
      ctx.strokeStyle = 'rgba(255, 140, 140, 0.3)';
      ctx.fillStyle = 'rgba(255, 140, 140, 0.45)';
      ctx.beginPath();
      ctx.roundRect(626, 52, 82, 28, 4);
      ctx.stroke();
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('RESET +5', 667, 67);

      ctx.fillStyle = 'rgba(130, 205, 235, 0.42)';
      ctx.font = '9px "Cascadia Code", Consolas, monospace';
      ctx.fillText('SWIPE / 方向键 / 屏幕按钮', 380, 740);

      if (P.flash > 0) {
        ctx.fillStyle = 'rgba(255, 80, 100, ' + (P.flash * 0.08) + ')';
        ctx.fillRect(0, 0, 760, 760);
      }
      ctx.textBaseline = 'alphabetic';
    },
    onKey: function (code, down) {
      if (!down) return;
      if (code === 'ArrowLeft' || code === 'KeyA') move(-1, 0);
      if (code === 'ArrowRight' || code === 'KeyD') move(1, 0);
      if (code === 'ArrowUp' || code === 'KeyW') move(0, -1);
      if (code === 'ArrowDown' || code === 'KeyS') move(0, 1);
      if (code === 'KeyR') resetLevel();
    },
    onPointerDown: function (x, y) {
      P.dragStart = { x: x, y: y };
      if (x > 620 && y < 92) resetLevel();
      if (y >= BTN_Y && y <= BTN_Y + 48) {
        var i = Math.floor((x - 142) / 122);
        if (i >= 0 && i < 4) {
          var dirs = [[-1, 0], [0, -1], [0, 1], [1, 0]];
          move(dirs[i][0], dirs[i][1]);
        }
      }
    },
    onPointerUp: function (x, y) {
      if (!P.dragStart) return;
      var dx = x - P.dragStart.x;
      var dy = y - P.dragStart.y;
      P.dragStart = null;
      if (Math.abs(dx) < 28 && Math.abs(dy) < 28) return;
      if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 1 : -1, 0);
      else move(0, dy > 0 ? 1 : -1);
    }
  });
})();
