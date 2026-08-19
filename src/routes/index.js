const { sendJson } = require('../middleware/security');
const { handleHealth } = require('./healthRoutes');
const { handleRegister, handleLogin, handleLogout, handleMe } = require('./authRoutes');
const { handleGetMovies } = require('./movieRoutes');
const { handleGetShows, handleGetSeats } = require('./showRoutes');
const {
  handleCreateHold,
  handlePayment,
  handleGetBookings,
  handleGetSingleBooking,
  handleCancelBooking,
  handleGetCalendarIcs
} = require('./bookingRoutes');
const {
  handleAdminStats,
  handleAdminUsers,
  handleExportCsv,
  handleResendEmail
} = require('./adminRoutes');

async function handleApiRequest(req, res, pathname, url) {
  // Normalize path to strip /api/v1 or /api prefix
  let route = pathname;
  if (route.startsWith('/api/v1')) {
    route = route.slice('/api/v1'.length);
  } else if (route.startsWith('/api')) {
    route = route.slice('/api'.length);
  }

  // Pre-flight CORS OPTIONS
  if (req.method === 'OPTIONS') {
    return sendJson(res, 200, { ok: true });
  }

  // 1. Health & System
  if (req.method === 'GET' && (route === '/health' || route === '')) {
    return handleHealth(req, res);
  }

  if (req.method === 'GET' && route === '/config') {
    return handleHealth(req, res);
  }

  // 2. Authentication
  if (req.method === 'POST' && route === '/auth/register') {
    return handleRegister(req, res);
  }
  if (req.method === 'POST' && route === '/auth/login') {
    return handleLogin(req, res);
  }
  if (req.method === 'POST' && route === '/auth/logout') {
    return handleLogout(req, res);
  }
  if (req.method === 'GET' && route === '/auth/me') {
    return handleMe(req, res);
  }

  // 3. Movies
  if (req.method === 'GET' && route === '/movies') {
    return handleGetMovies(req, res);
  }

  // 4. Shows & Seats
  if (req.method === 'GET' && route === '/shows') {
    return handleGetShows(req, res, url);
  }
  if (req.method === 'GET' && route === '/seats') {
    return handleGetSeats(req, res, url);
  }

  // 5. Holds & Payments
  if (req.method === 'POST' && route === '/holds') {
    return handleCreateHold(req, res);
  }
  if (req.method === 'POST' && (route === '/payments' || route === '/payments/mock')) {
    return handlePayment(req, res);
  }

  // 6. Bookings
  if (req.method === 'GET' && route === '/bookings') {
    return handleGetBookings(req, res, url);
  }

  // Booking details & actions
  if (route.startsWith('/bookings/')) {
    const parts = route.split('/').filter(Boolean);
    // /bookings/:id/calendar.ics
    if (parts.length === 3 && parts[2] === 'calendar.ics') {
      return handleGetCalendarIcs(req, res, parts[1]);
    }
    // /bookings/:id/cancel
    if (parts.length === 3 && parts[2] === 'cancel' && req.method === 'POST') {
      return handleCancelBooking(req, res, parts[1]);
    }
    // /bookings/:id
    if (parts.length === 2 && req.method === 'GET') {
      return handleGetSingleBooking(req, res, parts[1]);
    }
  }

  // 7. Admin
  if (req.method === 'GET' && route === '/admin/stats') {
    return handleAdminStats(req, res);
  }
  if (req.method === 'GET' && route === '/admin/users') {
    return handleAdminUsers(req, res);
  }
  if (req.method === 'GET' && route === '/admin/export/bookings.csv') {
    return handleExportCsv(req, res);
  }
  if (req.method === 'POST' && route.startsWith('/admin/bookings/') && route.endsWith('/resend-email')) {
    const bookingId = route.split('/')[3];
    return handleResendEmail(req, res, bookingId);
  }

  return false;
}

module.exports = { handleApiRequest };
