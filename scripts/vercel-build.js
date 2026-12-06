#!/usr/bin/env node
'use strict';

// Assembles the static site into public/ for Vercel:
//   - copies the front-end (sanjoseai/), excluding build-only source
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
const EXCLUDE = new Set(['backend', 'components', 'make-logo.js']);

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

for (const entry of fs.readdirSync(src)) {
  if (EXCLUDE.has(entry)) continue;
  fs.cpSync(path.join(src, entry), path.join(out, entry), { recursive: true });
}

const siteHeader = fs.readFileSync(path.join(src, 'components', 'site-header.html'), 'utf8');
const siteFooter = fs.readFileSync(path.join(src, 'components', 'site-footer.html'), 'utf8');
const pageIntros = {
  about: 'Our mission',
  apps: 'Technology',
  'blog-ai': 'Field notes · Artificial intelligence',
  'blog-quantum': 'Field notes · Quantum computing',
  books: 'Learning resources',
  contact: 'Connect with us',
  'join-us': 'Participate',
  'ongoing-events': 'Education · Current sessions',
  'past-events': 'Education · Archive',
  programs: 'Education',
  research: 'Research',
  team: 'People',
  'upcoming-events': 'Education · Upcoming sessions',
};

for (const entry of fs.readdirSync(out)) {
  if (!entry.endsWith('.html')) continue;
  const file = path.join(out, entry);
  const slug = path.basename(entry, '.html');
  let html = fs.readFileSync(file, 'utf8');
  if (!html.includes('<!-- SITE_HEADER -->') || !html.includes('<!-- SITE_FOOTER -->')) {
    throw new Error(`Missing shared shell marker in ${entry}`);
  }
  html = html.replace('<!-- SITE_HEADER -->', siteHeader).replace('<!-- SITE_FOOTER -->', siteFooter);
  html = html.replace(/<body\b([^>]*)>/i, `<body$1 data-page="${slug}">`);

  if (slug !== 'index') {
    const description = html.match(/<meta\s+name=["']description["']\s+content=(["'])(.*?)\1/i);
    const pageTitle = html.match(/<h1\b[^>]*class=["'][^"']*\bpage-title\b[^"']*["'][^>]*>[\s\S]*?<\/h1>/i);
    if (description && pageTitle && !html.includes('class="page-subtitle"')) {
      const subtitle = `<p class="page-subtitle">${description[2]}</p>`;
      html = html.replace(pageTitle[0], `<p class="page-eyebrow">${pageIntros[slug] || 'San Jose AI'}</p>${pageTitle[0]}${subtitle}`);
    }
  }

  if (html.includes('<!-- SITE_HEADER -->') || html.includes('<!-- SITE_FOOTER -->')) {
    throw new Error(`Unexpanded shared shell marker in ${entry}`);
  }
  fs.writeFileSync(file, html);
}

// The admin panel is static (HTML/CSS/JS) and talks to /api/* on the same
// origin, so it can be served straight from the CDN at /admin.
fs.cpSync(path.join(src, 'backend', 'admin'), path.join(out, 'admin'), {
  recursive: true,
});

console.log(`Static site assembled in ${path.relative(root, out)}/`);
