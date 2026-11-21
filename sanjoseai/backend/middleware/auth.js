const jwt = require('jsonwebtoken');
const crypto = require('crypto');

// Resolved lazily so a missing JWT_SECRET only affects auth endpoints
// (not the whole site, e.g. on a serverless host where env vars are optional).
function getSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error(
      'JWT_SECRET is not set. Add it to backend/.env (see .env.example) or to your deployment environment variables (e.g. Vercel Project Settings → Environment Variables).'
    );
  }
  return secret;
}
const TOKEN_EXPIRY = '24h';

function generateToken() {
  return jwt.sign({ role: 'admin' }, getSecret(), { expiresIn: TOKEN_EXPIRY });
}

function verifyToken(token) {
  try {
    return jwt.verify(token, getSecret());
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

module.exports = { generateToken, verifyToken, hashPassword, requireAuth, getSecret };
