const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const SECRET = 'sjai-admin-secret-2026';
const TOKEN_EXPIRY = '24h';

function generateToken() {
  return jwt.sign({ role: 'admin' }, SECRET, { expiresIn: TOKEN_EXPIRY });
}

function verifyToken(token) {
  try {
    return jwt.verify(token, SECRET);
  } catch {
    return null;
  }
}

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const token = authHeader.split(' ')[1];
  const decoded = verifyToken(token);
  if (!decoded) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
  req.admin = decoded;
  next();
}

module.exports = { generateToken, verifyToken, hashPassword, requireAuth, SECRET };
