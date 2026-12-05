#!/usr/bin/env node
'use strict';
// Case-sensitivity audit: every local asset referenced by the built site must
// exist with EXACT case (Vercel builds on case-sensitive Linux).
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', 'public');
const files = new Set();
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else files.add(path.relative(root, p).split(path.sep).join('/'));
  }
})(root);

const refRe = /(?:src|href)\s*=\s*["']([^"']+)["']|url\(\s*["']?([^"')]+)["']?\s*\)/g;
let checked = 0;
const missing = [];
for (const rel of [...files].filter((f) => /\.(html|css)$/i.test(f))) {
  const text = fs.readFileSync(path.join(root, rel), 'utf8');
  let m;
  while ((m = refRe.exec(text))) {
    const ref = (m[1] || m[2] || '').trim();
    if (!ref || /^(https?:|\/\/|mailto:|tel:|#|data:|javascript:)/i.test(ref)) continue;
    const clean = ref.split(/[?#]/)[0];
    if (!clean) continue;
    const base = clean.startsWith('/')
      ? clean.slice(1)
      : path.posix.join(path.posix.dirname(rel.split(path.sep).join('/')), clean);
    const norm = path.posix.normalize(base).replace(/^\.\//, '');
    checked++;
    if (!files.has(norm)) missing.push(`${rel} -> ${ref} (resolved: ${norm})`);
  }
}
console.log(`checked ${checked} local references in ${[...files].filter((f) => /\.(html|css)$/i.test(f)).length} files`);
if (missing.length) {
  console.log('MISSING / case-mismatched:');
  missing.forEach((x) => console.log('  ' + x));
  process.exit(1);
}
console.log('all references resolve with exact case ✓');
