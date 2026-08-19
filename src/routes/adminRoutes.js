const CONFIG = require('../config');
const dbManager = require('../db');
const notificationService = require('../services/notifications/NotificationService');
const { sendJson } = require('../middleware/security');
const { getAuthenticatedUser } = require('../middleware/auth');

function handleAdminStats(req, res) {
  const authUser = getAuthenticatedUser(req);
  if (!authUser || authUser.role !== 'admin') {
    return sendJson(res, 403, { error: 'Admin authorization required.' });
  }

  const confirmedBookings = dbManager.db.bookings.filter(b => b.status === 'CONFIRMED');
  const totalRevenue = confirmedBookings.reduce((sum, b) => sum + (b.amount || 0), 0);
  const totalTickets = confirmedBookings.reduce((sum, b) => sum + (b.seats?.length || 0), 0);
  const totalSnackRevenue = confirmedBookings.reduce((sum, b) => sum + (b.snackTotal || 0), 0);
  const totalTicketRevenue = totalRevenue - totalSnackRevenue;

  // Movie-by-Movie Revenue & Occupancy Analysis
  const movieStats = CONFIG.MOVIES.map(movie => {
    const movieShows = dbManager.db.shows.filter(s =>
      s.movieId === movie.id || s.title.toLowerCase().includes(movie.title.toLowerCase())
    );
    const movieShowIds = new Set(movieShows.map(s => s.id));

    const movieBookings = confirmedBookings.filter(b => movieShowIds.has(b.showId));
    const movieTicketsSold = movieBookings.reduce((sum, b) => sum + (b.seats?.length || 0), 0);
    const movieGrossRevenue = movieBookings.reduce((sum, b) => sum + (b.amount || 0), 0);
    const movieSnackRevenue = movieBookings.reduce((sum, b) => sum + (b.snackTotal || 0), 0);
    const movieTicketRevenue = movieGrossRevenue - movieSnackRevenue;

    const totalSeatsCapacity = movieShows.length * 120;
    const occupancyRate = totalSeatsCapacity > 0 ? Math.round((movieTicketsSold / totalSeatsCapacity) * 100) : 0;

    return {
      id: movie.id,
      title: movie.title,
      poster: movie.poster,
      language: movie.language,
      format: movie.format,
      screen: movie.screen,
      totalShows: movieShows.length,
      bookingsCount: movieBookings.length,
      ticketsSold: movieTicketsSold,
      ticketRevenue: movieTicketRevenue,
      snackRevenue: movieSnackRevenue,
      totalRevenue: movieGrossRevenue,
      occupancyRate
    };
  });

  return sendJson(res, 200, {
    totalRevenue,
    totalTicketRevenue,
    totalSnackRevenue,
    totalTickets,
    totalBookings: confirmedBookings.length,
    totalUsers: dbManager.db.users.length,
    movieStats,
    currency: 'INR'
  });
}

function handleAdminUsers(req, res) {
  const authUser = getAuthenticatedUser(req);
  if (!authUser || authUser.role !== 'admin') {
    return sendJson(res, 403, { error: 'Admin authorization required.' });
  }

  const userList = dbManager.db.users.map(u => {
    const userBookings = dbManager.db.bookings.filter(b =>
      b.userId === u.id || String(b.customer?.email || '').toLowerCase() === u.email.toLowerCase()
    );
    const totalSpent = userBookings
      .filter(b => b.status === 'CONFIRMED')
      .reduce((sum, b) => sum + (b.amount || 0), 0);

    return {
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      role: u.role || 'user',
      joinedAt: u.createdAt,
      bookingsCount: userBookings.length,
      totalSpent
    };
  });

  return sendJson(res, 200, { users: userList });
}

function handleExportCsv(req, res) {
  const authUser = getAuthenticatedUser(req);
  if (!authUser || authUser.role !== 'admin') {
    return sendJson(res, 403, { error: 'Admin authorization required.' });
  }

  const headers = ['Booking ID', 'Customer Name', 'Customer Email', 'Customer Phone', 'Movie', 'Showtime', 'Screen', 'Seats', 'Total Amount', 'Payment Ref', 'Status', 'Email Status', 'Booking Date'];
  const rows = dbManager.db.bookings.map(b => {
    const show = dbManager.indexes.showsById.get(b.showId);
    return [
      `"${b.bookingCode}"`,
      `"${b.customer?.name || ''}"`,
      `"${b.customer?.email || ''}"`,
      `"${b.customer?.phone || ''}"`,
      `"${show?.title || ''}"`,
      `"${show?.date || ''} ${show?.time || ''}"`,
      `"${show?.screen || ''}"`,
      `"${(b.seats || []).join(', ')}"`,
      b.amount || 0,
      `"${b.paymentRef || ''}"`,
      `"${b.status || ''}"`,
      `"${b.notification?.email?.status || 'PENDING'}"`,
      `"${new Date(b.paidAt || Date.now()).toISOString()}"`
    ].join(',');
  });

  const csv = [headers.join(','), ...rows].join('\r\n');

  res.writeHead(200, {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="nehru-cinema-bookings-${new Date().toISOString().split('T')[0]}.csv"`,
    'Cache-Control': 'no-store'
  });
  res.end(csv);
}

async function handleResendEmail(req, res, bookingId) {
  const authUser = getAuthenticatedUser(req);
  if (!authUser || authUser.role !== 'admin') {
    return sendJson(res, 403, { error: 'Admin authorization required.' });
  }

  const booking = dbManager.db.bookings.find(b => b.id === bookingId || b.bookingCode === bookingId);
  if (!booking) return sendJson(res, 404, { error: 'Booking not found.' });

  const show = dbManager.indexes.showsById.get(booking.showId);
  if (!show) return sendJson(res, 404, { error: 'Show details not found.' });

  const emailResult = await notificationService.sendBookingConfirmation(booking, show);
  booking.notification = booking.notification || {};
  booking.notification.email = emailResult;
  dbManager.save();

  return sendJson(res, 200, {
    success: true,
    message: emailResult.status === 'SENT' ? 'Email sent successfully.' : `Email retry failed: ${emailResult.error}`,
    emailResult
  });
}

module.exports = {
  handleAdminStats,
  handleAdminUsers,
  handleExportCsv,
  handleResendEmail
};
