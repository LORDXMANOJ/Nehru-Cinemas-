const dbManager = require('../db');

/**
 * Extracts and verifies the authenticated user from session tokens.
 */
function getAuthenticatedUser(req) {
  const authHeader = req.headers['authorization'] || '';
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : (req.headers['x-session-token'] || '');

  if (!token) return null;

  const session = dbManager.indexes.sessionsByToken.get(token);
  if (!session || session.expiresAt <= Date.now()) return null;

  const user = dbManager.db.users.find(u => u.id === session.userId);
  if (!user) return null;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role || 'user'
  };
}

module.exports = {
  getAuthenticatedUser
};
