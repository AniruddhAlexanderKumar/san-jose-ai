const express = require('express');
const { getDb } = require('../db/schema');
const { requireAuth } = require('../middleware/auth');
const router = express.Router();

router.post('/', (req, res) => {
  const { firstName, lastName, email, message } = req.body;
  if (!firstName || !lastName || !email) {
    return res.status(400).json({ error: 'firstName, lastName, email required' });
  }
  const db = getDb();
  const result = db.prepare(
    'INSERT INTO contacts (firstName, lastName, email, message) VALUES (?, ?, ?, ?)'
  ).run(firstName, lastName, email, message || '');
  res.status(201).json({ id: result.lastInsertRowid, message: 'Message received' });
});

router.get('/', requireAuth, (req, res) => {
  const db = getDb();
  const submissions = db.prepare('SELECT * FROM contacts ORDER BY createdAt DESC').all();
  res.json(submissions);
});

router.delete('/:id', requireAuth, (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM contacts WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Not found' });
  db.prepare('DELETE FROM contacts WHERE id = ?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

module.exports = router;
