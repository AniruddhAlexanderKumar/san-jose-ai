const express = require('express');
const { getDb } = require('../db/schema');
const { requireAuth } = require('../middleware/auth');
const router = express.Router();

router.get('/', (req, res) => {
  const db = getDb();
  const items = db.prepare('SELECT * FROM stats ORDER BY displayOrder ASC, id ASC').all();
  res.json(items);
});

router.post('/', requireAuth, (req, res) => {
  const { value, label, displayOrder } = req.body;
  if (!value || !label) return res.status(400).json({ error: 'value and label required' });
  const db = getDb();
  const result = db.prepare('INSERT INTO stats (value, label, displayOrder) VALUES (?, ?, ?)').run(value, label, displayOrder || 0);
  const item = db.prepare('SELECT * FROM stats WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(item);
});

router.put('/:id', requireAuth, (req, res) => {
  const { value, label, displayOrder } = req.body;
  const db = getDb();
  const existing = db.prepare('SELECT * FROM stats WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Not found' });
  db.prepare("UPDATE stats SET value=?, label=?, displayOrder=?, updatedAt=datetime('now') WHERE id=?")
    .run(value || existing.value, label || existing.label, displayOrder !== undefined ? displayOrder : existing.displayOrder, req.params.id);
  res.json(db.prepare('SELECT * FROM stats WHERE id = ?').get(req.params.id));
});

router.delete('/:id', requireAuth, (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM stats WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Not found' });
  db.prepare('DELETE FROM stats WHERE id = ?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

module.exports = router;
