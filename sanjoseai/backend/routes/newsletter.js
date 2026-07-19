const express = require('express');
const { getDb } = require('../db/schema');
const { requireAuth } = require('../middleware/auth');
const router = express.Router();

router.post('/', (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'email required' });
  const db = getDb();
  try {
    db.prepare('INSERT INTO newsletter (email) VALUES (?)').run(email);
    res.status(201).json({ message: 'Subscribed successfully' });
  } catch (err) {
    if (err.message.includes('UNIQUE')) {
      return res.status(409).json({ error: 'Email already subscribed' });
    }
    throw err;
  }
});

router.get('/', requireAuth, (req, res) => {
  const db = getDb();
  const subscribers = db.prepare('SELECT * FROM newsletter ORDER BY createdAt DESC').all();
  res.json(subscribers);
});

router.delete('/:id', requireAuth, (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM newsletter WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Not found' });
  db.prepare('DELETE FROM newsletter WHERE id = ?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

module.exports = router;
