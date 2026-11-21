#!/usr/bin/env node
'use strict';

// Assembles the static site into public/ for Vercel:
//   - copies the front-end (sanjoseai/), excluding the backend source code
//   - copies the admin panel to public/admin so it is served statically
//
// The API is deployed separately as a serverless function (api/index.js),
// so nothing in sanjoseai/backend/ needs to ship as a static file.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const src = path.join(root, 'sanjoseai');
const out = path.join(root, 'public');

// Front-end-only entries that must not be published as static files.
const EXCLUDE = new Set(['backend', 'make-logo.js']);

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

for (const entry of fs.readdirSync(src)) {
  if (EXCLUDE.has(entry)) continue;
  fs.cpSync(path.join(src, entry), path.join(out, entry), { recursive: true });
}

// The admin panel is static (HTML/CSS/JS) and talks to /api/* on the same
// origin, so it can be served straight from the CDN at /admin.
fs.cpSync(path.join(src, 'backend', 'admin'), path.join(out, 'admin'), {
  recursive: true,
});

console.log(`Static site assembled in ${path.relative(root, out)}/`);
