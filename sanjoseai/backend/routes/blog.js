const express = require('express');
const { getDb } = require('../db/schema');
const { requireAuth } = require('../middleware/auth');
const router = express.Router();

router.get('/', (req, res) => {
  const db = getDb();
  const { category } = req.query;
  let posts;
  if (category) {
    posts = db.prepare('SELECT * FROM blog WHERE category = ? ORDER BY date DESC, id DESC').all(category);
  } else {
    posts = db.prepare('SELECT * FROM blog ORDER BY date DESC, id DESC').all();
  }
  res.json(posts);
});

router.get('/:id', (req, res) => {
  const db = getDb();
  const post = db.prepare('SELECT * FROM blog WHERE id = ?').get(req.params.id);
  if (!post) return res.status(404).json({ error: 'Not found' });
  res.json(post);
});

router.post('/', requireAuth, (req, res) => {
  const { title, category, date, excerpt, image, tags, displayOrder } = req.body;
  if (!title || !date || !excerpt) {
    return res.status(400).json({ error: 'title, date, excerpt required' });
  }
  const db = getDb();
  const result = db.prepare(
    'INSERT INTO blog (title, category, date, excerpt, image, tags, displayOrder) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(title, category || 'AI World', date, excerpt, image || '', tags || '', displayOrder || 0);
  const post = db.prepare('SELECT * FROM blog WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(post);
});

router.put('/:id', requireAuth, (req, res) => {
  const fields = ['title','category','date','excerpt','image','tags','displayOrder'];
  const db = getDb();
  const existing = db.prepare('SELECT * FROM blog WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Not found' });
  const updates = {};
  fields.forEach(f => { updates[f] = req.body[f] !== undefined ? req.body[f] : existing[f]; });
  db.prepare(
    `UPDATE blog SET title=?, category=?, date=?, excerpt=?, image=?, tags=?, displayOrder=?, updatedAt=datetime('now') WHERE id=?`
  ).run(updates.title, updates.category, updates.date, updates.excerpt, updates.image, updates.tags, updates.displayOrder, req.params.id);
  const post = db.prepare('SELECT * FROM blog WHERE id = ?').get(req.params.id);
  res.json(post);
});

router.delete('/:id', requireAuth, (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM blog WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Not found' });
  db.prepare('DELETE FROM blog WHERE id = ?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

module.exports = router;
