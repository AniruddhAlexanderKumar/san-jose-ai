const express = require('express');
const { getDb } = require('../db/schema');
const { requireAuth } = require('../middleware/auth');
const router = express.Router();

router.get('/', (req, res) => {
  const db = getDb();
  const members = db.prepare('SELECT * FROM team ORDER BY displayOrder ASC, id ASC').all();
  res.json(members);
});

router.get('/:id', (req, res) => {
  const db = getDb();
  const member = db.prepare('SELECT * FROM team WHERE id = ?').get(req.params.id);
  if (!member) return res.status(404).json({ error: 'Not found' });
  res.json(member);
});

router.post('/', requireAuth, (req, res) => {
  const { name, role, bio, image, displayOrder } = req.body;
  if (!name || !role || !bio) return res.status(400).json({ error: 'name, role, bio required' });
  const db = getDb();
  const result = db.prepare(
    'INSERT INTO team (name, role, bio, image, displayOrder) VALUES (?, ?, ?, ?, ?)'
  ).run(name, role, bio, image || '', displayOrder || 0);
  const member = db.prepare('SELECT * FROM team WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(member);
});

router.put('/:id', requireAuth, (req, res) => {
  const { name, role, bio, image, displayOrder } = req.body;
  const db = getDb();
  const existing = db.prepare('SELECT * FROM team WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Not found' });
  db.prepare(
    'UPDATE team SET name=?, role=?, bio=?, image=?, displayOrder=?, updatedAt=datetime(\'now\') WHERE id=?'
  ).run(
    name || existing.name,
    role || existing.role,
    bio || existing.bio,
    image !== undefined ? image : existing.image,
    displayOrder !== undefined ? displayOrder : existing.displayOrder,
    req.params.id
  );
  const member = db.prepare('SELECT * FROM team WHERE id = ?').get(req.params.id);
  res.json(member);
});

router.delete('/:id', requireAuth, (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM team WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Not found' });
  db.prepare('DELETE FROM team WHERE id = ?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

module.exports = router;
