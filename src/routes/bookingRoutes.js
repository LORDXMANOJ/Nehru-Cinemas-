const crypto = require('crypto');
const CONFIG = require('../config');
const dbManager = require('../db');
const notificationService = require('../services/notifications/NotificationService');
const { generateIcsCalendar } = require('../services/icsGenerator');
const { sendJson, parseJsonBody, sanitizeInput } = require('../middleware/security');
const { holdLimiter } = require('../middleware/rateLimiter');
const { getAuthenticatedUser } = require('../middleware/auth');

// Helper to parse snacks with quantities
function parseSnacksPayload(rawSnacks) {
  const result = { items: {}, total: 0, list: [] };
  if (!rawSnacks) return result;

  if (typeof rawSnacks === 'object' && !Array.isArray(rawSnacks)) {
    for (const [id, qty] of Object.entries(rawSnacks)) {
      const count = Math.max(0, parseInt(qty, 10) || 0);
      if (count > 0 && CONFIG.SNACKS[id]) {
        result.items[id] = count;
        result.total += CONFIG.SNACKS[id].price * count;
        result.list.push({ id, name: CONFIG.SNACKS[id].name, qty: count, price: CONFIG.SNACKS[id].price });
      }
    }
  } else if (Array.isArray(rawSnacks)) {
    for (const item of rawSnacks) {
      if (typeof item === 'string' && CONFIG.SNACKS[item]) {
        result.items[item] = (result.items[item] || 0) + 1;
        result.total += CONFIG.SNACKS[item].price;
      } else if (item && typeof item === 'object' && item.id && CONFIG.SNACKS[item.id]) {
        const count = Math.max(0, parseInt(item.qty, 10) || 1);
        result.items[item.id] = (result.items[item.id] || 0) + count;
        result.total += CONFIG.SNACKS[item.id].price * count;
      }
    }
    for (const [id, qty] of Object.entries(result.items)) {
      result.list.push({ id, name: CONFIG.SNACKS[id].name, qty, price: CONFIG.SNACKS[id].price });
    }
  }
  return result;
}

async function handleCreateHold(req, res) {
  const ip = req.socket.remoteAddress || '127.0.0.1';
  const rate = holdLimiter.check(ip, 'hold');
  if (!rate.allowed) {
    return sendJson(res, 429, { error: 'Too many seat hold attempts. Please wait a moment.' });
  }

  const authUser = getAuthenticatedUser(req);
  const body = await parseJsonBody(req);
  const showId = body.showId;
  const seats = Array.isArray(body.seats) ? [...new Set(body.seats.map(String))] : [];
  const customer = body.customer || {};
  const snackData = parseSnacksPayload(body.snacks);

  const show = dbManager.indexes.showsById.get(showId);
  if (!show) return sendJson(res, 404, { error: 'Show not found.' });
  if (!seats.length || seats.length > 10) {
    return sendJson(res, 400, { error: 'Please select between 1 and 10 seats.' });
  }

  const seatMap = dbManager.db.seats[showId] || [];
  const unavailable = seats.filter(id => {
    const s = seatMap.find(x => x.id === id);
    return !s || s.status !== 'AVAILABLE';
  });

  if (unavailable.length) {
    return sendJson(res, 409, { error: 'One or more selected seats are no longer available.', unavailable });
  }

  const hold = {
    id: dbManager.id('hold'),
    showId,
    seats,
    snacks: snackData.items,
    snackList: snackData.list,
    snackTotal: snackData.total,
    userId: authUser ? authUser.id : null,
    customer: {
      name: sanitizeInput(customer.name || (authUser ? authUser.name : '')),
      email: String(customer.email || (authUser ? authUser.email : '')).trim().toLowerCase(),
      phone: sanitizeInput(customer.phone || (authUser ? authUser.phone : ''))
    },
    status: 'HELD',
    createdAt: Date.now(),
    expiresAt: Date.now() + CONFIG.HOLD_MS
  };

  for (const seatId of seats) {
    const s = seatMap.find(x => x.id === seatId);
    s.status = 'HELD';
    s.holdId = hold.id;
  }
  dbManager.db.holds.push(hold);
  dbManager.save();

  return sendJson(res, 201, {
    holdId: hold.id,
    expiresAt: hold.expiresAt,
    ticketTotal: seats.length * CONFIG.TICKET_PRICE,
    snackTotal: snackData.total,
    amount: seats.length * CONFIG.TICKET_PRICE + snackData.total,
    currency: 'INR',
    snacks: snackData.items
  });
}

async function handlePayment(req, res) {
  const authUser = getAuthenticatedUser(req);
  const body = await parseJsonBody(req);

  const hold = dbManager.db.holds.find(h => h.id === body.holdId);
  if (!hold) return sendJson(res, 404, { error: 'Payment session not found.' });

  if (hold.status !== 'HELD' || hold.expiresAt <= Date.now()) {
    dbManager.cleanupExpired();
    return sendJson(res, 409, { error: 'Seat hold has expired. Please select your seats again.' });
  }

  const name = sanitizeInput(body.name);
  const email = String(body.email || '').trim().toLowerCase();
  const phone = sanitizeInput(body.phone);
  const method = body.method;

  if (!name || !email || !method) {
    return sendJson(res, 400, { error: 'Full name, email, and payment method are required.' });
  }

  if (method === 'upi') {
    const upiId = String(body.upiId || '').trim();
    if (!upiId || !upiId.includes('@')) {
      return sendJson(res, 400, { error: 'Enter a valid UPI ID (e.g. username@okhdfcbank).' });
    }
  }

  if (method === 'card') {
    if (!body.cardNumber || !body.expiry || !body.cvv) {
      return sendJson(res, 400, { error: 'Complete the card details (Card Number, Expiry, CVV).' });
    }
    const digits = String(body.cardNumber).replace(/\D/g, '');
    if (digits.length < 12) {
      return sendJson(res, 400, { error: 'Enter a valid RuPay or Debit/Credit card number.' });
    }
  }

  // Recalculate snacks if updated on payment screen
  const snackData = parseSnacksPayload(body.snacks || hold.snacks);
  hold.snacks = snackData.items;
  hold.snackList = snackData.list;
  hold.snackTotal = snackData.total;

  const seatMap = dbManager.db.seats[hold.showId] || [];
  for (const seatId of hold.seats) {
    const s = seatMap.find(x => x.id === seatId);
    if (!s || s.status !== 'HELD' || s.holdId !== hold.id) {
      return sendJson(res, 409, { error: 'Seat availability has changed.' });
    }
  }

  const show = dbManager.indexes.showsById.get(hold.showId);
  const totalAmount = hold.seats.length * CONFIG.TICKET_PRICE + (hold.snackTotal || 0);

  const booking = {
    id: dbManager.id('NCB'),
    bookingCode: `NC-${new Date().getFullYear()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
    userId: authUser ? authUser.id : (hold.userId || null),
    showId: hold.showId,
    seats: hold.seats,
    snacks: hold.snacks || {},
    snackList: hold.snackList || [],
    snackTotal: hold.snackTotal || 0,
    customer: { name, email, phone },
    amount: totalAmount,
    currency: 'INR',
    status: 'CONFIRMED',
    paidAt: Date.now(),
    paymentMethod: method,
    upiApp: method === 'upi' ? String(body.upiApp || 'RuPay UPI') : '',
    paymentRef: `PAY-${crypto.randomBytes(6).toString('hex').toUpperCase()}`,
    notification: {
      email: { status: 'PENDING', dispatchedAt: Date.now() }
    }
  };

  // 1. SAVE BOOKING & LOCK SEATS FIRST
  hold.status = 'PAID';
  hold.bookingId = booking.id;
  for (const seatId of hold.seats) {
    const s = seatMap.find(x => x.id === seatId);
    s.status = 'BOOKED';
    s.bookingId = booking.id;
    delete s.holdId;
  }
  dbManager.db.bookings.push(booking);
  dbManager.save();

  // 2. DISPATCH REAL EMAIL & RECORD ACTUAL DELIVERY STATUS
  let emailDeliveryResult = { status: 'FAILED', error: 'Email service unconfigured' };
  try {
    emailDeliveryResult = await notificationService.sendBookingConfirmation(booking, show);
  } catch (err) {
    emailDeliveryResult = {
      status: 'FAILED',
      error: err.message || 'Email delivery failed'
    };
  }

  booking.notification.email = emailDeliveryResult;
  dbManager.save();

  return sendJson(res, 200, {
    success: true,
    booking: {
      ...booking,
      show
    },
    email: emailDeliveryResult
  });
}

function handleGetBookings(req, res, url) {
  const authUser = getAuthenticatedUser(req);

  // Admin: view all or filter
  if (authUser && authUser.role === 'admin') {
    const emailFilter = String(url.searchParams.get('email') || '').trim().toLowerCase();
    let items = dbManager.db.bookings;
    if (emailFilter) {
      items = items.filter(b => String(b.customer?.email || '').toLowerCase() === emailFilter);
    }
    return sendJson(res, 200, {
      bookings: items.map(b => ({ ...b, show: dbManager.indexes.showsById.get(b.showId) }))
    });
  }

  // Regular authenticated user: strictly isolated to own account
  if (authUser) {
    const items = dbManager.db.bookings.filter(b =>
      b.userId === authUser.id || String(b.customer?.email || '').toLowerCase() === authUser.email.toLowerCase()
    );
    return sendJson(res, 200, {
      bookings: items.map(b => ({ ...b, show: dbManager.indexes.showsById.get(b.showId) }))
    });
  }

  // Unauthenticated: required email match check
  const email = String(url.searchParams.get('email') || '').trim().toLowerCase();
  if (!email) {
    return sendJson(res, 401, { error: 'Please sign in to view your private bookings.' });
  }
  const items = dbManager.db.bookings.filter(b => String(b.customer?.email || '').toLowerCase() === email);
  return sendJson(res, 200, {
    bookings: items.map(b => ({ ...b, show: dbManager.indexes.showsById.get(b.showId) }))
  });
}

function handleGetSingleBooking(req, res, bookingId) {
  const authUser = getAuthenticatedUser(req);
  const booking = dbManager.db.bookings.find(b => b.id === bookingId || b.bookingCode === bookingId);
  if (!booking) return sendJson(res, 404, { error: 'Booking not found.' });

  if (authUser && authUser.role !== 'admin' && booking.userId && booking.userId !== authUser.id) {
    return sendJson(res, 403, { error: 'Access denied.' });
  }

  const show = dbManager.indexes.showsById.get(booking.showId);
  return sendJson(res, 200, { booking, show });
}

function handleCancelBooking(req, res, bookingId) {
  const authUser = getAuthenticatedUser(req);
  const booking = dbManager.db.bookings.find(b => b.id === bookingId || b.bookingCode === bookingId);
  if (!booking) return sendJson(res, 404, { error: 'Booking not found.' });

  if (!authUser) {
    return sendJson(res, 401, { error: 'Authentication required to cancel a booking.' });
  }

  if (authUser.role !== 'admin' && booking.userId && booking.userId !== authUser.id && booking.customer?.email !== authUser.email) {
    return sendJson(res, 403, { error: 'Unauthorized to cancel this booking.' });
  }

  if (booking.status !== 'CONFIRMED') {
    return sendJson(res, 400, { error: 'Booking is already cancelled or expired.' });
  }

  booking.status = 'CANCELLED';
  const seatMap = dbManager.db.seats[booking.showId] || [];
  for (const seatId of booking.seats) {
    const s = seatMap.find(x => x.id === seatId);
    if (s && s.status === 'BOOKED' && s.bookingId === booking.id) {
      s.status = 'AVAILABLE';
      delete s.bookingId;
    }
  }
  dbManager.save();
  return sendJson(res, 200, { success: true, booking });
}

function handleGetCalendarIcs(req, res, bookingId) {
  const booking = dbManager.db.bookings.find(b => b.id === bookingId || b.bookingCode === bookingId);
  if (!booking) return sendJson(res, 404, { error: 'Booking not found.' });

  const show = dbManager.indexes.showsById.get(booking.showId);
  if (!show) return sendJson(res, 404, { error: 'Show details not found.' });

  const icsData = generateIcsCalendar(booking, show);
  res.writeHead(200, {
    'Content-Type': 'text/calendar; charset=utf-8',
    'Content-Disposition': `attachment; filename="${booking.bookingCode}.ics"`,
    'Cache-Control': 'no-store'
  });
  res.end(icsData);
}

module.exports = {
  handleCreateHold,
  handlePayment,
  handleGetBookings,
  handleGetSingleBooking,
  handleCancelBooking,
  handleGetCalendarIcs
};
