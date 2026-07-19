const express = require('express');
const { getDb } = require('../db/schema');
const { generateToken, hashPassword } = require('../middleware/auth');
const router = express.Router();

router.post('/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }
  const db = getDb();
  const admin = db.prepare('SELECT * FROM admin WHERE username = ?').get(username);
  if (!admin || admin.passwordHash !== hashPassword(password)) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  const token = generateToken();
  res.json({ token });
});

router.put('/password', (req, res) => {
  const { username, currentPassword, newPassword } = req.body;
  if (!username || !currentPassword || !newPassword) {
    return res.status(400).json({ error: 'All fields required' });
  }
  const db = getDb();
  const admin = db.prepare('SELECT * FROM admin WHERE username = ?').get(username);
  if (!admin || admin.passwordHash !== hashPassword(currentPassword)) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  db.prepare('UPDATE admin SET passwordHash = ? WHERE id = ?').run(hashPassword(newPassword), admin.id);
  res.json({ message: 'Password updated' });
});

module.exports = router;
