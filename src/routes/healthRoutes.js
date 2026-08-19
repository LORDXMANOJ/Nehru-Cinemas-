const CONFIG = require('../config');
const dbManager = require('../db');
const notificationService = require('../services/notifications/NotificationService');
const { sendJson } = require('../middleware/security');

function formatUptime(ms) {
  const sec = Math.floor(ms / 1000);
  const m = Math.floor(sec / 60);
  const h = Math.floor(m / 60);
  const d = Math.floor(h / 24);

  if (d > 0) return `${d}d ${h % 24}h ${m % 60}m`;
  if (h > 0) return `${h}h ${m % 60}m`;
  if (m > 0) return `${m}m ${sec % 60}s`;
  return `${sec}s`;
}

function handleHealth(req, res) {
  const uptimeMs = Date.now() - CONFIG.START_TIME;
  const emailStatus = notificationService.getProviderStatus();

  return sendJson(res, 200, {
    status: 'healthy',
    cinema: CONFIG.CINEMA_NAME,
    database: 'connected',
    storage: 'Optimized JSON DB (SQLite upgrade ready)',
    email: {
      activeProvider: emailStatus.activeProvider,
      isConfigured: emailStatus.isConfigured,
      status: emailStatus.isConfigured ? 'ready' : 'pending_credentials'
    },
    showsCount: dbManager.db.shows.length,
    usersCount: dbManager.db.users.length,
    bookingsCount: dbManager.db.bookings.length,
    uptime: formatUptime(uptimeMs),
    version: CONFIG.VERSION,
    timestamp: new Date().toISOString()
  });
}

module.exports = { handleHealth };
