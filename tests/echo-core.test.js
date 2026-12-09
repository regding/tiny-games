'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Core = require('../games/echo/js/core.js');

const { FLOOR, WALL, generateLevel, bfsDistances, findPath, circleHitsWall, moveCircle } = Core;

function tile(level, x, y) {
  return level.tiles[y * level.cols + x];
}

test('mulberry32 is deterministic and stays in [0, 1)', () => {
  const a = Core.mulberry32(12345);
  const b = Core.mulberry32(12345);
  for (let i = 0; i < 500; i++) {
    const va = a();
    const vb = b();
    assert.equal(va, vb);
    assert.ok(va >= 0 && va < 1);
  }
});

test('levels are odd-sized and bordered by walls', () => {
  for (let depth = 1; depth <= 6; depth++) {
    const level = generateLevel(depth, 100 + depth);
    assert.equal(level.cols % 2, 1);
    assert.equal(level.rows % 2, 1);
    for (let x = 0; x < level.cols; x++) {
      assert.equal(tile(level, x, 0), WALL);
      assert.equal(tile(level, x, level.rows - 1), WALL);
    }
    for (let y = 0; y < level.rows; y++) {
      assert.equal(tile(level, 0, y), WALL);
      assert.equal(tile(level, level.cols - 1, y), WALL);
    }
  }
});

test('mazes get larger with depth, then cap', () => {
  const l1 = generateLevel(1, 7);
  const l5 = generateLevel(5, 7);
  assert.ok(l5.cols > l1.cols);
  assert.equal(generateLevel(20, 7).cols, generateLevel(40, 7).cols);
});

test('every floor tile is reachable', () => {
  for (let depth = 1; depth <= 4; depth++) {
    for (let seed = 1; seed <= 4; seed++) {
      const level = generateLevel(depth, seed * 977);
      const dist = bfsDistances(level, level.start.x, level.start.y);
      for (let y = 0; y < level.rows; y++) {
        for (let x = 0; x < level.cols; x++) {
          if (tile(level, x, y) === FLOOR) {
            assert.ok(dist[y * level.cols + x] >= 0, `unreachable floor at ${x},${y}`);
          }
        }
      }
    }
  }
});

test('start, exit and four shards are valid and reachable', () => {
  for (let depth = 1; depth <= 5; depth++) {
    const level = generateLevel(depth, 4242 + depth);
    assert.equal(tile(level, level.start.x, level.start.y), FLOOR);
    assert.equal(tile(level, level.exit.x, level.exit.y), FLOOR);
    assert.equal(level.shards.length, 4);

    const dist = bfsDistances(level, level.start.x, level.start.y);
    assert.ok(dist[level.exit.y * level.cols + level.exit.x] >= 0);

    const seen = new Set();
    for (const shard of level.shards) {
      assert.equal(tile(level, shard.x, shard.y), FLOOR);
      assert.ok(dist[shard.y * level.cols + shard.x] > 0);
      const key = shard.x + ',' + shard.y;
      assert.ok(!seen.has(key), 'duplicate shard');
      seen.add(key);
      assert.ok(!(shard.x === level.start.x && shard.y === level.start.y));
      assert.ok(!(shard.x === level.exit.x && shard.y === level.exit.y));
    }
  }
});

test('exit sits at the maximum BFS distance from start', () => {
  for (let depth = 1; depth <= 4; depth++) {
    const level = generateLevel(depth, 99 + depth);
    const dist = bfsDistances(level, level.start.x, level.start.y);
    const exitDist = dist[level.exit.y * level.cols + level.exit.x];
    assert.equal(exitDist, level.maxDist);
  }
});

test('hunter spawns far from the player and off the shards', () => {
  for (let depth = 1; depth <= 6; depth++) {
    const level = generateLevel(depth, 31 * depth);
    const dist = bfsDistances(level, level.start.x, level.start.y);
    const h = level.hunter;
    assert.equal(tile(level, h.x, h.y), FLOOR);
    assert.ok(dist[h.y * level.cols + h.x] >= 5);
    for (const shard of level.shards) {
      assert.ok(!(shard.x === h.x && shard.y === h.y));
    }
  }
});

test('findPath returns a legal adjacent route', () => {
  const level = generateLevel(3, 2024);
  for (const shard of level.shards) {
    const path = findPath(level, level.start.x, level.start.y, shard.x, shard.y);
    assert.ok(path.length > 0);
    let px = level.start.x;
    let py = level.start.y;
    for (const step of path) {
      assert.ok(Math.abs(step.x - px) + Math.abs(step.y - py) === 1, 'path must be 4-connected');
      assert.equal(tile(level, step.x, step.y), FLOOR);
      px = step.x;
      py = step.y;
    }
    assert.deepEqual({ x: px, y: py }, { x: shard.x, y: shard.y });

    const dist = bfsDistances(level, level.start.x, level.start.y);
    assert.equal(path.length, dist[shard.y * level.cols + shard.x]);
  }
});

test('findPath returns an empty array for unreachable targets', () => {
  const level = generateLevel(1, 5);
  // produce a level where the target is the same tile as the start
  assert.deepEqual(findPath(level, level.start.x, level.start.y, level.start.x, level.start.y), []);
  // and one where the target is a wall
  let wall = null;
  for (let y = 1; y < level.rows - 1 && !wall; y++) {
    for (let x = 1; x < level.cols - 1; x++) {
      if (tile(level, x, y) === WALL) { wall = { x, y }; break; }
    }
  }
  assert.ok(wall);
  assert.deepEqual(findPath(level, level.start.x, level.start.y, wall.x, wall.y), []);
});

test('hunter spawn path exists from anywhere it spawns', () => {
  const level = generateLevel(4, 808);
  const path = findPath(level, level.hunter.x, level.hunter.y, level.start.x, level.start.y);
  assert.ok(path.length > 0);
});

test('circleHitsWall detects walls and clears open floor', () => {
  const level = generateLevel(2, 17);
  // centre of any floor tile must be clear for a small circle
  assert.equal(circleHitsWall(level, level.start.x + 0.5, level.start.y + 0.5, 0.22), false);
  // deep inside a wall tile must hit
  let hitWall = false;
  for (let y = 1; y < level.rows - 1 && !hitWall; y++) {
    for (let x = 1; x < level.cols - 1; x++) {
      if (tile(level, x, y) === WALL) {
        assert.equal(circleHitsWall(level, x + 0.5, y + 0.5, 0.22), true);
        hitWall = true;
        break;
      }
    }
  }
  assert.ok(hitWall);
});

test('moveCircle cannot tunnel through a wall', () => {
  const level = generateLevel(1, 3);
  // find a vertical wall segment with floor on both sides far apart
  let found = null;
  for (let y = 1; y < level.rows - 1 && !found; y++) {
    for (let x = 1; x < level.cols - 1; x++) {
      if (tile(level, x, y) === WALL && tile(level, x - 1, y) === FLOOR && tile(level, x + 1, y) === FLOOR) {
        found = { x, y };
        break;
      }
    }
  }
  assert.ok(found);
  const startX = found.x - 0.5;
  const y = found.y + 0.5;
  const result = moveCircle(level, startX, y, 3, 0, 0.22);
  // it should be stopped before crossing the wall tile's left edge
  assert.ok(result.x <= found.x - 0.22 + 1e-9);
});

test('moveCircle slides along walls instead of sticking', () => {
  const level = generateLevel(2, 21);
  const start = { x: level.start.x + 0.5, y: level.start.y + 0.5 };
  const result = moveCircle(level, start.x, start.y, 0.3, 0.3, 0.22);
  assert.ok(result.x >= start.x);
  assert.ok(result.y >= start.y);
  assert.ok(!circleHitsWall(level, result.x, result.y, 0.22));
});
