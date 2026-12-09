/*
 * ECHO — core logic
 * Pure, deterministic, DOM-free. Runs in the browser (window.EchoCore)
 * and in Node (module.exports) so it can be unit tested.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.EchoCore = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var WALL = 1;
  var FLOOR = 0;

  /** Small, fast, deterministic PRNG. */
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function idx(cols, x, y) {
    return y * cols + x;
  }

  function isSolid(level, x, y) {
    if (x < 0 || y < 0 || x >= level.cols || y >= level.rows) return true;
    return level.tiles[idx(level.cols, x, y)] === WALL;
  }

  function distance(ax, ay, bx, by) {
    var dx = bx - ax;
    var dy = by - ay;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /**
   * Build a maze for a given depth.
   * Odd-sized grid, recursive-backtracker carve, then a few loops punched
   * through so chases are survivable and the map is not a pure tree.
   */
  function generateLevel(level, seed) {
    level = Math.max(1, level | 0);
    seed = (seed >>> 0) || 1;
    var rng = mulberry32((seed ^ Math.imul(level, 0x9e3779b9)) >>> 0);

    var cellCols = Math.min(9 + level, 15);
    var cols = cellCols * 2 + 1;
    var rows = cols;
    var tiles = new Uint8Array(cols * rows);
    tiles.fill(WALL);

    // --- carve -------------------------------------------------------
    var visited = new Uint8Array(cellCols * cellCols);
    var stack = [{ x: 0, y: 0 }];
    visited[0] = 1;
    tiles[idx(cols, 1, 1)] = FLOOR;

    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];

    while (stack.length) {
      var cur = stack[stack.length - 1];
      var options = [];
      for (var d = 0; d < dirs.length; d++) {
        var nx = cur.x + dirs[d][0];
        var ny = cur.y + dirs[d][1];
        if (nx >= 0 && ny >= 0 && nx < cellCols && ny < cellCols && !visited[ny * cellCols + nx]) {
          options.push([nx, ny, dirs[d][0], dirs[d][1]]);
        }
      }
      if (!options.length) {
        stack.pop();
        continue;
      }
      var pick = options[(rng() * options.length) | 0];
      var cx = pick[0];
      var cy = pick[1];
      visited[cy * cellCols + cx] = 1;
      tiles[idx(cols, 1 + cur.x * 2 + pick[2], 1 + cur.y * 2 + pick[3])] = FLOOR;
      tiles[idx(cols, 1 + cx * 2, 1 + cy * 2)] = FLOOR;
      stack.push({ x: cx, y: cy });
    }

    // --- punch a few loops -------------------------------------------
    var loopCount = Math.max(2, Math.round(cols * rows * 0.035));
    var punched = 0;
    var guard = 0;
    while (punched < loopCount && guard < 5000) {
      guard++;
      var wx = 1 + ((rng() * (cols - 2)) | 0);
      var wy = 1 + ((rng() * (rows - 2)) | 0);
      if (tiles[idx(cols, wx, wy)] !== WALL) continue;
      // only walls that separate two cells (not corners)
      if ((wx % 2 === 0) === (wy % 2 === 0)) continue;
      var horizontal = tiles[idx(cols, wx - 1, wy)] === FLOOR && tiles[idx(cols, wx + 1, wy)] === FLOOR;
      var vertical = tiles[idx(cols, wx, wy - 1)] === FLOOR && tiles[idx(cols, wx, wy + 1)] === FLOOR;
      if (!horizontal && !vertical) continue;
      tiles[idx(cols, wx, wy)] = FLOOR;
      punched++;
    }

    var levelData = { cols: cols, rows: rows, tiles: tiles, level: level, seed: seed };
    var start = { x: 1, y: 1 };
    var dist = bfsDistances(levelData, start.x, start.y);

    // --- exit: the farthest reachable tile ---------------------------
    var maxD = 0;
    var i;
    for (i = 0; i < dist.length; i++) if (dist[i] > maxD) maxD = dist[i];
    var farthest = [];
    for (var y = 0; y < rows; y++) {
      for (var x = 0; x < cols; x++) {
        if (dist[idx(cols, x, y)] === maxD) farthest.push({ x: x, y: y });
      }
    }
    var exitTile = farthest[(rng() * farthest.length) | 0];

    // --- shards: dead ends first, then far corners --------------------
    var floors = [];
    for (y = 1; y < rows - 1; y++) {
      for (x = 1; x < cols - 1; x++) {
        if (tiles[idx(cols, x, y)] === FLOOR) {
          floors.push({ x: x, y: y, d: dist[idx(cols, x, y)] });
        }
      }
    }

    function floorNeighbours(p) {
      var n = 0;
      if (tiles[idx(cols, p.x + 1, p.y)] === FLOOR) n++;
      if (tiles[idx(cols, p.x - 1, p.y)] === FLOOR) n++;
      if (tiles[idx(cols, p.x, p.y + 1)] === FLOOR) n++;
      if (tiles[idx(cols, p.x, p.y - 1)] === FLOOR) n++;
      return n;
    }

    function excluded(p) {
      return (p.x === start.x && p.y === start.y) || (p.x === exitTile.x && p.y === exitTile.y);
    }

    var deadEnds = floors.filter(function (p) {
      return floorNeighbours(p) === 1 && !excluded(p) && p.d > 3;
    }).sort(function (a, b) { return b.d - a.d; });

    var others = floors.filter(function (p) {
      return !excluded(p) && p.d > 4;
    }).sort(function (a, b) { return b.d - a.d; });

    var chosen = [];
    function tryAdd(p) {
      if (chosen.length >= 4) return;
      for (var k = 0; k < chosen.length; k++) {
        var q = chosen[k];
        if (Math.abs(q.x - p.x) + Math.abs(q.y - p.y) < 4) return;
      }
      if (Math.abs(p.x - exitTile.x) + Math.abs(p.y - exitTile.y) < 3) return;
      chosen.push(p);
    }
    deadEnds.forEach(tryAdd);
    others.forEach(tryAdd);
    // relax spacing if the level is cramped
    for (var oi = 0; oi < others.length && chosen.length < 4; oi++) {
      var cand = others[oi];
      var dup = chosen.some(function (q) { return q.x === cand.x && q.y === cand.y; });
      if (!dup) chosen.push(cand);
    }

    var shards = chosen.slice(0, 4).map(function (p) { return { x: p.x, y: p.y }; });

    // --- hunter spawn: far from the player, never on a shard ----------
    var candidates = floors.filter(function (p) {
      return p.d >= Math.max(8, maxD * 0.55) && !shards.some(function (s) { return s.x === p.x && s.y === p.y; });
    });
    if (!candidates.length) {
      candidates = floors.filter(function (p) { return p.d >= 5; });
    }
    var hunterTile = candidates[(rng() * candidates.length) | 0] || { x: cols - 2, y: rows - 2 };

    levelData.start = start;
    levelData.exit = exitTile;
    levelData.shards = shards;
    levelData.hunter = hunterTile;
    levelData.dist = dist;
    levelData.maxDist = maxD;
    return levelData;
  }

  /** BFS from a tile; returns Int32Array of distances (-1 = unreachable). */
  function bfsDistances(level, sx, sy) {
    var cols = level.cols;
    var rows = level.rows;
    var dist = new Int32Array(cols * rows);
    dist.fill(-1);
    if (isSolid(level, sx, sy)) return dist;

    var queue = new Int32Array(cols * rows);
    var head = 0;
    var tail = 0;
    var start = idx(cols, sx, sy);
    dist[start] = 0;
    queue[tail++] = start;

    while (head < tail) {
      var cur = queue[head++];
      var x = cur % cols;
      var y = (cur / cols) | 0;
      var nd = dist[cur] + 1;
      if (x > 0 && level.tiles[cur - 1] === FLOOR && dist[cur - 1] < 0) {
        dist[cur - 1] = nd;
        queue[tail++] = cur - 1;
      }
      if (x < cols - 1 && level.tiles[cur + 1] === FLOOR && dist[cur + 1] < 0) {
        dist[cur + 1] = nd;
        queue[tail++] = cur + 1;
      }
      if (y > 0 && level.tiles[cur - cols] === FLOOR && dist[cur - cols] < 0) {
        dist[cur - cols] = nd;
        queue[tail++] = cur - cols;
      }
      if (y < rows - 1 && level.tiles[cur + cols] === FLOOR && dist[cur + cols] < 0) {
        dist[cur + cols] = nd;
        queue[tail++] = cur + cols;
      }
    }
    return dist;
  }

  /** Shortest tile path start -> target (excludes start). Empty if none. */
  function findPath(level, sx, sy, tx, ty) {
    var cols = level.cols;
    var rows = level.rows;
    if (isSolid(level, sx, sy) || isSolid(level, tx, ty)) return [];
    if (sx === tx && sy === ty) return [];

    var prev = new Int32Array(cols * rows);
    prev.fill(-1);
    var start = idx(cols, sx, sy);
    var target = idx(cols, tx, ty);
    var queue = new Int32Array(cols * rows);
    var head = 0;
    var tail = 0;
    prev[start] = start;
    queue[tail++] = start;
    var found = false;

    while (head < tail) {
      var cur = queue[head++];
      if (cur === target) { found = true; break; }
      var x = cur % cols;
      var y = (cur / cols) | 0;
      var n;
      if (x > 0) {
        n = cur - 1;
        if (level.tiles[n] === FLOOR && prev[n] < 0) { prev[n] = cur; queue[tail++] = n; }
      }
      if (x < cols - 1) {
        n = cur + 1;
        if (level.tiles[n] === FLOOR && prev[n] < 0) { prev[n] = cur; queue[tail++] = n; }
      }
      if (y > 0) {
        n = cur - cols;
        if (level.tiles[n] === FLOOR && prev[n] < 0) { prev[n] = cur; queue[tail++] = n; }
      }
      if (y < rows - 1) {
        n = cur + cols;
        if (level.tiles[n] === FLOOR && prev[n] < 0) { prev[n] = cur; queue[tail++] = n; }
      }
    }
    if (!found) return [];

    var path = [];
    var c = target;
    while (c !== start) {
      path.push({ x: c % cols, y: (c / cols) | 0 });
      c = prev[c];
    }
    path.reverse();
    return path;
  }

  /** Circle (in tile units) vs. solid tiles. */
  function circleHitsWall(level, x, y, r) {
    var minX = Math.floor(x - r);
    var maxX = Math.floor(x + r);
    var minY = Math.floor(y - r);
    var maxY = Math.floor(y + r);
    var r2 = r * r;
    for (var ty = minY; ty <= maxY; ty++) {
      for (var tx = minX; tx <= maxX; tx++) {
        if (!isSolid(level, tx, ty)) continue;
        var cx = Math.max(tx, Math.min(x, tx + 1));
        var cy = Math.max(ty, Math.min(y, ty + 1));
        var dx = x - cx;
        var dy = y - cy;
        if (dx * dx + dy * dy < r2) return true;
      }
    }
    return false;
  }

  /**
   * Move a circle with axis-separated collision, substepped so it cannot
   * tunnel through thin walls at high speed. Returns a new position.
   */
  function moveCircle(level, x, y, dx, dy, r) {
    var steps = Math.max(1, Math.ceil(Math.sqrt(dx * dx + dy * dy) / (r * 0.75)));
    var stepX = dx / steps;
    var stepY = dy / steps;
    for (var i = 0; i < steps; i++) {
      if (!circleHitsWall(level, x + stepX, y, r)) x += stepX;
      if (!circleHitsWall(level, x, y + stepY, r)) y += stepY;
    }
    return { x: x, y: y };
  }

  return {
    WALL: WALL,
    FLOOR: FLOOR,
    mulberry32: mulberry32,
    generateLevel: generateLevel,
    bfsDistances: bfsDistances,
    findPath: findPath,
    circleHitsWall: circleHitsWall,
    moveCircle: moveCircle,
    distance: distance,
    isSolid: isSolid
  };
});
