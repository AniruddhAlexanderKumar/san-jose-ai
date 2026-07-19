const express = require('express');
const { getDb } = require('../db/schema');
const { requireAuth } = require('../middleware/auth');
const router = express.Router();

router.get('/', (req, res) => {
  const db = getDb();
  const items = db.prepare('SELECT * FROM values_t ORDER BY displayOrder ASC, id ASC').all();
  res.json(items);
});

router.post('/', requireAuth, (req, res) => {
  const { title, description, displayOrder } = req.body;
  if (!title || !description) return res.status(400).json({ error: 'title and description required' });
  const db = getDb();
  const result = db.prepare('INSERT INTO values_t (title, description, displayOrder) VALUES (?, ?, ?)').run(title, description, displayOrder || 0);
  const item = db.prepare('SELECT * FROM values_t WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(item);
});

router.put('/:id', requireAuth, (req, res) => {
  const { title, description, displayOrder } = req.body;
  const db = getDb();
  const existing = db.prepare('SELECT * FROM values_t WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Not found' });
  db.prepare("UPDATE values_t SET title=?, description=?, displayOrder=?, updatedAt=datetime('now') WHERE id=?")
    .run(title || existing.title, description || existing.description, displayOrder !== undefined ? displayOrder : existing.displayOrder, req.params.id);
  res.json(db.prepare('SELECT * FROM values_t WHERE id = ?').get(req.params.id));
});

router.delete('/:id', requireAuth, (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM values_t WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Not found' });
  db.prepare('DELETE FROM values_t WHERE id = ?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

module.exports = router;
