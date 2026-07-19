require('dotenv').config();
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
  db.prepare('INSERT INTO admin (username, passwordHash) VALUES (?, ?)').run(
    'admin', hashPassword('sjai2026')
  );
  console.log('Default admin created: admin / sjai2026');
}

app.get('*', (req, res) => {
  const publicPath = path.join(__dirname, '..');
  const filePath = path.join(publicPath, req.path === '/' ? 'index.html' : req.path);
  res.sendFile(filePath, err => {
    if (err) {
      res.status(404).json({ error: 'Not found' });
    }
  });
});

app.listen(PORT, () => {
  console.log(`San Jose AI backend running at http://localhost:${PORT}`);
  console.log(`Admin panel at http://localhost:${PORT}/admin`);
});
