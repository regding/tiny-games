'use strict';
/* Fast, browser-free checks for the microgame catalog. */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const errors = [];
const warnings = [];

function fail(msg) { errors.push(msg); }

const manifestPath = path.join(ROOT, 'micro', 'manifest.js');
if (!fs.existsSync(manifestPath)) {
  console.error('missing micro/manifest.js');
  process.exit(1);
}

const src = fs.readFileSync(manifestPath, 'utf8');
const sandbox = { window: {} };
let manifest;
try {
  const fn = new Function('window', src + '\nreturn window.TINY_MANIFEST;');
  manifest = fn(sandbox.window);
} catch (e) {
  console.error('manifest syntax error: ' + e.message);
  process.exit(1);
}

if (!Array.isArray(manifest) || manifest.length === 0) fail('manifest is empty');
if (!sandbox.window.TINY_CATEGORIES) fail('TINY_CATEGORIES is missing');

const ids = new Set();
const nos = new Set();
const required = ['id', 'no', 'title', 'cn', 'tagline', 'how', 'accent', 'glyph', 'category'];

for (const g of manifest) {
  for (const key of required) {
    if (g[key] === undefined || g[key] === null || g[key] === '') fail(`${g.id || '?'}: missing ${key}`);
  }
  if (g.id && !/^[a-z0-9-]+$/.test(g.id)) fail(`${g.id}: id must be lowercase kebab-case`);
  if (ids.has(g.id)) fail(`${g.id}: duplicate id`);
  ids.add(g.id);
  if (nos.has(g.no)) fail(`${g.id}: duplicate number ${g.no}`);
  nos.add(g.no);
  if (!Array.isArray(g.how) || !g.how.length) fail(`${g.id}: how must be a non-empty array`);

  const file = path.join(ROOT, 'micro', g.id + '.js');
  if (!fs.existsSync(file)) {
    fail(`${g.id}: missing micro/${g.id}.js`);
    continue;
  }
  const code = fs.readFileSync(file, 'utf8');
  try {
    new Function(code); // parse only
  } catch (e) {
    fail(`${g.id}: syntax error (${e.message})`);
  }
  if (!/\.create\s*\(/.test(code)) fail(`${g.id}: does not call Arcade.create()`);
  if (/document\.|window\.|localStorage|setTimeout|setInterval|requestAnimationFrame/.test(code)) {
    warnings.push(`${g.id}: contains DOM/timer globals (use the Arcade API)`);
  }
}

const microDir = path.join(ROOT, 'micro');
for (const f of fs.readdirSync(microDir)) {
  if (!f.endsWith('.js')) continue;
  if (f === 'arcade.js' || f === 'manifest.js') continue;
  const id = f.slice(0, -3);
  if (!ids.has(id)) warnings.push(`micro/${f} is not in the manifest`);
}

const pages = ['index.html', 'play.html', 'micro/arcade.css'];
for (const p of pages) {
  if (!fs.existsSync(path.join(ROOT, p))) fail(`missing ${p}`);
}

for (const w of warnings) console.log('WARN  ' + w);
for (const e of errors) console.log('ERROR ' + e);
console.log(`\n${manifest.length} games in catalog · ${errors.length} errors · ${warnings.length} warnings`);

if (errors.length) process.exit(1);
