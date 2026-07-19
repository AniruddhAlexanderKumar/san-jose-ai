const express = require('express');
const { getDb } = require('../db/schema');
const { requireAuth } = require('../middleware/auth');
const router = express.Router();

router.get('/', (req, res) => {
  const db = getDb();
  const { type } = req.query;
  let events;
  if (type && ['upcoming','ongoing','past'].includes(type)) {
    events = db.prepare('SELECT * FROM events WHERE type = ? ORDER BY displayOrder ASC, id ASC').all(type);
  } else {
    events = db.prepare('SELECT * FROM events ORDER BY type ASC, displayOrder ASC, id ASC').all();
  }
  res.json(events);
});

router.get('/:id', (req, res) => {
  const db = getDb();
  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id);
  if (!event) return res.status(404).json({ error: 'Not found' });
  res.json(event);
});

router.post('/', requireAuth, (req, res) => {
  const { title, category, type, date, description, image, bullets, ctaText, ctaLink, displayOrder } = req.body;
  if (!title || !category || !type || !date || !description) {
    return res.status(400).json({ error: 'title, category, type, date, description required' });
  }
  if (!['upcoming','ongoing','past'].includes(type)) {
    return res.status(400).json({ error: 'type must be upcoming, ongoing, or past' });
  }
  const db = getDb();
  const result = db.prepare(
    'INSERT INTO events (title, category, type, date, description, image, bullets, ctaText, ctaLink, displayOrder) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(title, category, type, date, description, image || '', bullets || '', ctaText || '', ctaLink || '', displayOrder || 0);
  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(event);
});

router.put('/:id', requireAuth, (req, res) => {
  const fields = ['title','category','type','date','description','image','bullets','ctaText','ctaLink','displayOrder'];
  const db = getDb();
  const existing = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Not found' });
  const updates = {};
  fields.forEach(f => { updates[f] = req.body[f] !== undefined ? req.body[f] : existing[f]; });
  db.prepare(
    `UPDATE events SET title=?, category=?, type=?, date=?, description=?, image=?, bullets=?, ctaText=?, ctaLink=?, displayOrder=?, updatedAt=datetime('now') WHERE id=?`
  ).run(updates.title, updates.category, updates.type, updates.date, updates.description, updates.image, updates.bullets, updates.ctaText, updates.ctaLink, updates.displayOrder, req.params.id);
  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id);
  res.json(event);
});

router.delete('/:id', requireAuth, (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Not found' });
  db.prepare('DELETE FROM events WHERE id = ?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

module.exports = router;
