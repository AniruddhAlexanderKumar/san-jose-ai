'use strict';

// Vercel serverless entry point.
//
// vercel.json rewrites every /api/* request to this function. Express sees the
// original request URL, so all existing /api routes in the backend work as-is.
// Static files (the site + the /admin panel) are served directly by Vercel's
// CDN from the build output — see scripts/vercel-build.js.
const app = require('../sanjoseai/backend/server');

module.exports = app;
