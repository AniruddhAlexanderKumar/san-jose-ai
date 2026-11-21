require('dotenv').config();
// Also load backend/.env when the server is started from the repo root.
require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const path = require('path');
const { getDb } = require('./db/schema');
const { generateToken, hashPassword } = require('./middleware/auth');
const authRoutes = require('./routes/auth');
const teamRoutes = require('./routes/team');
const eventsRoutes = require('./routes/events');
const blogRoutes = require('./routes/blog');
const researchRoutes = require('./routes/research');
const booksRoutes = require('./routes/books');
const appsRoutes = require('./routes/apps');
const statsRoutes = require('./routes/stats');
const positionsRoutes = require('./routes/positions');
const valuesRoutes = require('./routes/values');
const contactRoutes = require('./routes/contact');
const newsletterRoutes = require('./routes/newsletter');
const agentRoutes = require('./routes/agent');

const app = express();
const PORT = process.env.PORT || 3456;

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/team', teamRoutes);
app.use('/api/events', eventsRoutes);
app.use('/api/blog', blogRoutes);
app.use('/api/research', researchRoutes);
app.use('/api/books', booksRoutes);
app.use('/api/apps', appsRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/positions', positionsRoutes);
app.use('/api/values', valuesRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/newsletter', newsletterRoutes);
app.use('/api/agent', agentRoutes);

app.use('/admin', express.static(path.join(__dirname, 'admin')));

const db = getDb();
const existing = db.prepare('SELECT id FROM admin LIMIT 1').get();
if (!existing) {
  const password = process.env.ADMIN_DEFAULT_PASSWORD || require('crypto').randomBytes(9).toString('base64url');
  db.prepare('INSERT INTO admin (username, passwordHash) VALUES (?, ?)').run(
    'admin', hashPassword(password)
  );
  console.log('Default admin created: admin / ' + password);
  console.log('Save this password now - change it under Admin > Settings, it will not be shown again.');
}

app.get('*', (req, res) => {
  const publicPath = path.join(__dirname, '..');
  const relPath = req.path === '/' ? 'index.html' : req.path.replace(/^\/+/, '');
  // Never expose backend sources, .env, or the database over HTTP
  // (the admin panel is served above from /admin, not /backend/admin).
  if (relPath === 'backend' || relPath.startsWith('backend/')) {
    return res.status(404).json({ error: 'Not found' });
  }
  res.sendFile(relPath, { root: publicPath }, err => {
    if (err) {
      res.status(404).json({ error: 'Not found' });
    }
  });
});

// Exported for the Vercel serverless entry point (api/index.js).
module.exports = app;

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`San Jose AI backend running at http://localhost:${PORT}`);
    console.log(`Admin panel at http://localhost:${PORT}/admin`);
  });
}
