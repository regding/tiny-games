'use strict';
/*
 * Generates assets/echo-cover.svg from the real level generator.
 * Run: node scripts/generate-cover.js
 */
const fs = require('fs');
const path = require('path');
const Core = require('../games/echo/js/core.js');

const W = 1200;
const H = 760;
const DEPTH = 5;
const TILE = 25;

const level = Core.generateLevel(DEPTH, 0x0ec40);
const cols = level.cols;
const rows = level.rows;
const mazeW = cols * TILE;
const mazeH = rows * TILE;
const ox = (W - mazeW) / 2;
const oy = (H - mazeH) / 2;

// pick the floor tile closest to the centre of the maze as the "player"
const cx = (cols - 1) / 2;
const cy = (rows - 1) / 2;
let player = null;
let bestD = Infinity;
for (let y = 1; y < rows - 1; y++) {
  for (let x = 1; x < cols - 1; x++) {
    if (level.tiles[y * cols + x] !== Core.FLOOR) continue;
    const d = (x - cx) ** 2 + (y - cy) ** 2;
    if (d < bestD) { bestD = d; player = { x, y }; }
  }
}
const px = player.x + 0.5;
const py = player.y + 0.5;

// a second, older echo to break the symmetry
const oldEcho = level.shards[1];
const oldX = oldEcho.x + 0.5;
const oldY = oldEcho.y + 0.5;

function f(n) { return Number(n.toFixed(3)); }

function brightness(x, y) {
  const tx = x + 0.5;
  const ty = y + 0.5;
  const d1 = Math.hypot(tx - px, ty - py);
  const d2 = Math.hypot(tx - oldX, ty - oldY);
  const bubble = Math.max(0, 1 - (d1 - 1) / 9.5);
  const old = Math.max(0, 1 - (d2 - 1) / 6.5);
  const b = 0.045 + Math.pow(bubble, 1.5) * 0.95 + Math.pow(old, 2) * 0.38;
  return Math.min(1, b);
}

let walls = '';
for (let y = 0; y < rows; y++) {
  for (let x = 0; x < cols; x++) {
    if (level.tiles[y * cols + x] !== Core.WALL) continue;
    const b = brightness(x, y);
    if (b < 0.03) continue;
    const sx = f(ox + x * TILE + 0.7);
    const sy = f(oy + y * TILE + 0.7);
    walls += `<rect x="${sx}" y="${sy}" width="${TILE - 1.4}" height="${TILE - 1.4}" rx="2" fill="#56e2ff" opacity="${f(b * 0.86)}"/>`;
  }
}

let shards = '';
for (const sh of level.shards) {
  const sx = f(ox + (sh.x + 0.5) * TILE);
  const sy = f(oy + (sh.y + 0.5) * TILE);
  const r = TILE * 0.42;
  shards += `
    <g transform="translate(${sx} ${sy})">
      <circle r="${r * 2.4}" fill="url(#shardGlow)"/>
      <rect x="${-r / 2}" y="${-r / 2}" width="${r}" height="${r}" transform="rotate(45)" fill="#e6ffff" opacity="0.95"/>
      <rect x="${-r / 2}" y="${-r / 2}" width="${r}" height="${r}" transform="rotate(45)" fill="none" stroke="#8ff4ff" stroke-width="1" opacity="0.8"/>
    </g>`;
}

const hunterX = f(ox + (level.hunter.x + 0.5) * TILE);
const hunterY = f(oy + (level.hunter.y + 0.5) * TILE);
const playerX = f(ox + px * TILE);
const playerY = f(oy + py * TILE);

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="ECHO sonar maze cover art">
  <defs>
    <radialGradient id="bg" cx="50%" cy="48%" r="72%">
      <stop offset="0%" stop-color="#0a1a26"/>
      <stop offset="55%" stop-color="#050b12"/>
      <stop offset="100%" stop-color="#020408"/>
    </radialGradient>
    <radialGradient id="playerGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffd166" stop-opacity="0.55"/>
      <stop offset="35%" stop-color="#ff9f43" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#ff9f43" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="shardGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#bff8ff" stop-opacity="0.5"/>
      <stop offset="100%" stop-color="#bff8ff" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="hunterGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ff3b5c" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#ff3b5c" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="vignette" cx="50%" cy="50%" r="60%">
      <stop offset="55%" stop-color="#000" stop-opacity="0"/>
      <stop offset="100%" stop-color="#000" stop-opacity="0.72"/>
    </radialGradient>
    <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="3.2" result="blur"/>
      <feMerge>
        <feMergeNode in="blur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
    <filter id="strongGlow" x="-80%" y="-80%" width="260%" height="260%">
      <feGaussianBlur stdDeviation="7" result="blur"/>
      <feMerge>
        <feMergeNode in="blur"/>
        <feMergeNode in="blur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
    <pattern id="scan" width="4" height="4" patternUnits="userSpaceOnUse">
      <rect width="4" height="1" fill="#ffffff" opacity="0.018"/>
    </pattern>
  </defs>

  <rect width="${W}" height="${H}" fill="url(#bg)"/>

  <g filter="url(#soft)">${walls}</g>

  <g fill="none" stroke="#6ff0ff">
    <circle cx="${playerX}" cy="${playerY}" r="${TILE * 5.4}" stroke-width="2.4" opacity="0.32"/>
    <circle cx="${playerX}" cy="${playerY}" r="${TILE * 7.6}" stroke-width="1.4" opacity="0.16"/>
    <circle cx="${playerX}" cy="${playerY}" r="${TILE * 10.2}" stroke-width="1" opacity="0.07"/>
    <circle cx="${f(ox + oldX * TILE)}" cy="${f(oy + oldY * TILE)}" r="${TILE * 3.2}" stroke-width="1.2" opacity="0.12"/>
  </g>

  ${shards}

  <g transform="translate(${hunterX} ${hunterY})">
    <circle r="46" fill="url(#hunterGlow)"/>
    <circle r="7" fill="#12040a" stroke="#ff3b5c" stroke-width="1.2" opacity="0.9"/>
    <circle cx="-2.6" cy="-1.6" r="1.4" fill="#ff8095"/>
    <circle cx="2.6" cy="-1.6" r="1.4" fill="#ff8095"/>
  </g>

  <g transform="translate(${playerX} ${playerY})" filter="url(#strongGlow)">
    <circle r="58" fill="url(#playerGlow)"/>
    <circle r="6.5" fill="#fff6e2"/>
    <circle r="3" fill="#ffd166"/>
  </g>

  <rect width="${W}" height="${H}" fill="url(#vignette)"/>
  <rect width="${W}" height="${H}" fill="url(#scan)"/>
</svg>
`;

const out = path.join(__dirname, '..', 'assets', 'echo-cover.svg');
fs.writeFileSync(out, svg);
console.log('wrote ' + out + ' (' + svg.length + ' bytes, ' + cols + 'x' + rows + ' maze)');
