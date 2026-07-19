const express = require('express');
const { getDb } = require('../db/schema');
const { requireAuth } = require('../middleware/auth');
const router = express.Router();

router.get('/', (req, res) => {
  const db = getDb();
  const items = db.prepare('SELECT * FROM research ORDER BY displayOrder ASC, id DESC').all();
  res.json(items);
});

router.get('/:id', (req, res) => {
  const db = getDb();
  const item = db.prepare('SELECT * FROM research WHERE id = ?').get(req.params.id);
  if (!item) return res.status(404).json({ error: 'Not found' });
  res.json(item);
});

router.post('/', requireAuth, (req, res) => {
  const { title, authors, venue, description, link, displayOrder } = req.body;
  if (!title || !authors || !venue || !description) {
    return res.status(400).json({ error: 'title, authors, venue, description required' });
  }
  const db = getDb();
  const result = db.prepare(
    'INSERT INTO research (title, authors, venue, description, link, displayOrder) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(title, authors, venue, description, link || '', displayOrder || 0);
  const item = db.prepare('SELECT * FROM research WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(item);
});

router.put('/:id', requireAuth, (req, res) => {
  const fields = ['title','authors','venue','description','link','displayOrder'];
  const db = getDb();
  const existing = db.prepare('SELECT * FROM research WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Not found' });
  const updates = {};
  fields.forEach(f => { updates[f] = req.body[f] !== undefined ? req.body[f] : existing[f]; });
  db.prepare(
    `UPDATE research SET title=?, authors=?, venue=?, description=?, link=?, displayOrder=?, updatedAt=datetime('now') WHERE id=?`
  ).run(updates.title, updates.authors, updates.venue, updates.description, updates.link, updates.displayOrder, req.params.id);
  const item = db.prepare('SELECT * FROM research WHERE id = ?').get(req.params.id);
  res.json(item);
});

router.delete('/:id', requireAuth, (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM research WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Not found' });
  db.prepare('DELETE FROM research WHERE id = ?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

module.exports = router;
