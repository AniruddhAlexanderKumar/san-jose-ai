const express = require('express');
const { getDb } = require('../db/schema');
const { requireAuth } = require('../middleware/auth');
const router = express.Router();

router.get('/', (req, res) => {
  const db = getDb();
  const items = db.prepare('SELECT * FROM apps ORDER BY displayOrder ASC, id ASC').all();
  res.json(items);
});

router.get('/:id', (req, res) => {
  const db = getDb();
  const item = db.prepare('SELECT * FROM apps WHERE id = ?').get(req.params.id);
  if (!item) return res.status(404).json({ error: 'Not found' });
  res.json(item);
});

router.post('/', requireAuth, (req, res) => {
  const { title, url, description, icon, bullets, stats, displayOrder } = req.body;
  if (!title || !url || !description) {
    return res.status(400).json({ error: 'title, url, description required' });
  }
  const db = getDb();
  const result = db.prepare(
    'INSERT INTO apps (title, url, description, icon, bullets, stats, displayOrder) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(title, url, description, icon || '', bullets || '', stats || '', displayOrder || 0);
  const item = db.prepare('SELECT * FROM apps WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(item);
});

router.put('/:id', requireAuth, (req, res) => {
  const fields = ['title','url','description','icon','bullets','stats','displayOrder'];
  const db = getDb();
  const existing = db.prepare('SELECT * FROM apps WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Not found' });
  const updates = {};
  fields.forEach(f => { updates[f] = req.body[f] !== undefined ? req.body[f] : existing[f]; });
  db.prepare(
    `UPDATE apps SET title=?, url=?, description=?, icon=?, bullets=?, stats=?, displayOrder=?, updatedAt=datetime('now') WHERE id=?`
  ).run(updates.title, updates.url, updates.description, updates.icon, updates.bullets, updates.stats, updates.displayOrder, req.params.id);
  const item = db.prepare('SELECT * FROM apps WHERE id = ?').get(req.params.id);
  res.json(item);
});

router.delete('/:id', requireAuth, (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM apps WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Not found' });
  db.prepare('DELETE FROM apps WHERE id = ?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

module.exports = router;
