const crypto = require('crypto');
const dbManager = require('../db');
const { sendJson, parseJsonBody, sanitizeInput } = require('../middleware/security');
const { loginLimiter } = require('../middleware/rateLimiter');
const { getAuthenticatedUser } = require('../middleware/auth');

async function handleRegister(req, res) {
  const body = await parseJsonBody(req);
  const name = sanitizeInput(body.name);
  const email = String(body.email || '').trim().toLowerCase();
  const phone = sanitizeInput(body.phone);
  const password = String(body.password || '');

  if (!name || !email || !password) {
    return sendJson(res, 400, { error: 'Full name, email address, and password are required.' });
  }

  if (password.length < 6) {
    return sendJson(res, 400, { error: 'Password must be at least 6 characters long.' });
  }

  if (dbManager.indexes.usersByEmail.has(email)) {
    return sendJson(res, 409, { error: 'An account with this email address already exists.' });
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const newUser = {
    id: dbManager.id('user'),
    name,
    email,
    phone: phone || '+919876543210',
    role: 'user',
    salt,
    passwordHash: dbManager.hashPassword(password, salt),
    createdAt: Date.now()
  };
  dbManager.db.users.push(newUser);

  // Generate session token (7 days)
  const token = crypto.randomBytes(32).toString('hex');
  dbManager.db.sessions.push({
    token,
    userId: newUser.id,
    createdAt: Date.now(),
    expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000
  });
  dbManager.save();

  return sendJson(res, 201, {
    success: true,
    token,
    user: { id: newUser.id, name: newUser.name, email: newUser.email, phone: newUser.phone, role: newUser.role }
  });
}

async function handleLogin(req, res) {
  const ip = req.socket.remoteAddress || '127.0.0.1';
  const rate = loginLimiter.check(ip, 'login');
  if (!rate.allowed) {
    return sendJson(res, 429, { error: `Too many login attempts. Please retry after ${rate.retryAfter} seconds.` });
  }

  const body = await parseJsonBody(req);
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');

  if (!email || !password) {
    return sendJson(res, 400, { error: 'Email and password are required.' });
  }

  const user = dbManager.indexes.usersByEmail.get(email);
  if (!user) {
    return sendJson(res, 401, { error: 'Invalid email or password.' });
  }

  const computedHash = dbManager.hashPassword(password, user.salt);
  if (computedHash !== user.passwordHash) {
    return sendJson(res, 401, { error: 'Invalid email or password.' });
  }

  // Create active session
  const token = crypto.randomBytes(32).toString('hex');
  dbManager.db.sessions.push({
    token,
    userId: user.id,
    createdAt: Date.now(),
    expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000
  });
  dbManager.save();

  return sendJson(res, 200, {
    success: true,
    token,
    user: { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role }
  });
}

async function handleLogout(req, res) {
  const authHeader = req.headers['authorization'] || '';
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : (req.headers['x-session-token'] || '');

  if (token) {
    dbManager.db.sessions = dbManager.db.sessions.filter(s => s.token !== token);
    dbManager.save();
  }
  return sendJson(res, 200, { success: true, message: 'Logged out successfully.' });
}

function handleMe(req, res) {
  const authUser = getAuthenticatedUser(req);
  if (!authUser) {
    return sendJson(res, 401, { error: 'Not authenticated.' });
  }
  return sendJson(res, 200, { user: authUser });
}

module.exports = {
  handleRegister,
  handleLogin,
  handleLogout,
  handleMe
};
