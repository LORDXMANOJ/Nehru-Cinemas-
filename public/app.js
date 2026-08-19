const $ = (s) => document.querySelector(s);

const SNACKS = {
  popcorn: { id: 'popcorn', name: 'Buttered Popcorn', desc: 'Fresh salted & golden buttered tub', price: 150, icon: '🍿' },
  pepsi: { id: 'pepsi', name: 'Pepsi Chill', desc: 'Chilled refreshing beverage 500ml', price: 90, icon: '🥤' },
  coke: { id: 'coke', name: 'Coca-Cola', desc: 'Cold signature fizz 500ml', price: 90, icon: '🥤' },
  momos: { id: 'momos', name: 'Steamed Momos', desc: 'Hot savoury dumplings with dip', price: 140, icon: '🥟' },
  nachos: { id: 'nachos', name: 'Cheese Nachos', desc: 'Crispy with warm cheese dip', price: 130, icon: '🧀' }
};

const state = {
  user: null,
  token: localStorage.getItem('nehru_session_token') || null,
  movies: [],
  date: null,
  selectedMovieId: null,
  show: null,
  seats: [],
  selected: new Set(),
  snackQuantities: {
    popcorn: 0,
    pepsi: 0,
    coke: 0,
    momos: 0,
    nachos: 0
  },
  hold: null,
  timer: null,
  lastBooking: null
};

const today = new Date();
today.setHours(12, 0, 0, 0);
const calendarCursor = new Date(today.getFullYear(), today.getMonth(), 1, 12);

const dateKey = d => {
  const y = d.getFullYear(),
    m = String(d.getMonth() + 1).padStart(2, '0'),
    day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const money = n => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0
}).format(n);

// ==========================================
// TOAST NOTIFICATIONS (No browser alerts)
// ==========================================
function showToast(message, type = 'info') {
  const container = $('#toastContainer') || document.body;
  const toast = document.createElement('div');
  toast.className = `toast-pill toast-${type}`;
  
  const icons = {
    success: '✓',
    error: '✕',
    warning: '⚠️',
    info: 'ℹ️'
  };
  
  toast.innerHTML = `
    <span class="toast-icon">${icons[type] || 'ℹ️'}</span>
    <span class="toast-message">${message}</span>
  `;
  
  container.appendChild(toast);
  setTimeout(() => toast.classList.add('visible'), 10);
  
  setTimeout(() => {
    toast.classList.remove('visible');
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// ==========================================
// API HELPER
// ==========================================
async function api(url, options = {}) {
  options.headers = options.headers || {};
  if (state.token) {
    options.headers['Authorization'] = `Bearer ${state.token}`;
    options.headers['x-session-token'] = state.token;
  }
  const r = await fetch(url, options);
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'Request failed');
  return data;
}

function isBookableDate(d) {
  const min = new Date(today);
  min.setHours(12, 0, 0, 0);
  const max = new Date(today);
  max.setDate(max.getDate() + 59);
  max.setHours(12, 0, 0, 0);
  return d >= min && d <= max;
}

// ==========================================
// 1. AUTHENTICATION & USER MANAGEMENT
// ==========================================
async function initAuth() {
  if (state.token) {
    try {
      const data = await api('/api/v1/auth/me');
      state.user = data.user;
    } catch (e) {
      state.token = null;
      state.user = null;
      localStorage.removeItem('nehru_session_token');
    }
  }
  renderAuthBar();
}

function renderAuthBar() {
  const authNav = $('#authNav');
  const adminNav = $('#navAdmin');

  if (state.user) {
    const isAdmin = state.user.role === 'admin';
    if (adminNav) adminNav.classList.toggle('hidden', !isAdmin);

    authNav.innerHTML = `
      <div class="user-chip">
        <div class="user-avatar">${state.user.name.charAt(0).toUpperCase()}</div>
        <div class="user-info">
          <strong>${state.user.name}</strong>
          <small>${isAdmin ? '⚡ Admin' : '👤 Customer'}</small>
        </div>
        <button class="btn-logout" id="logoutBtn" title="Sign Out">✕</button>
      </div>
    `;
    $('#logoutBtn').onclick = logout;

    // Prefill checkout inputs
    const custName = $('#custNameInput');
    const custEmail = $('#custEmailInput');
    const custPhone = $('#custPhoneInput');
    if (custName && !custName.value) custName.value = state.user.name;
    if (custEmail && !custEmail.value) custEmail.value = state.user.email;
    if (custPhone && !custPhone.value && state.user.phone) custPhone.value = state.user.phone.replace(/^\+91/, '');
  } else {
    if (adminNav) adminNav.classList.add('hidden');
    authNav.innerHTML = `
      <button class="btn-auth" onclick="openAuthModal('login')">Sign In</button>
    `;
  }
}

window.openAuthModal = (tab = 'login') => {
  $('#authModal').classList.remove('hidden');
  switchAuthTab(tab);
};

window.closeAuthModal = () => {
  $('#authModal').classList.add('hidden');
  $('#loginError').textContent = '';
  $('#registerError').textContent = '';
  $('#adminLoginError').textContent = '';
};

function switchAuthTab(tab) {
  $('#tabLogin').classList.toggle('active', tab === 'login');
  $('#tabRegister').classList.toggle('active', tab === 'register');
  $('#tabAdminLogin').classList.toggle('active', tab === 'admin');

  $('#loginForm').classList.toggle('hidden', tab !== 'login');
  $('#registerForm').classList.toggle('hidden', tab !== 'register');
  $('#adminForm').classList.toggle('hidden', tab !== 'admin');
}

async function login(email, password, errorEl) {
  errorEl.textContent = '';
  try {
    const data = await api('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    state.token = data.token;
    state.user = data.user;
    localStorage.setItem('nehru_session_token', data.token);
    renderAuthBar();
    closeAuthModal();
    showToast(`Welcome back, ${data.user.name}!`, 'success');
    loadMyBookings();
    if (data.user.role === 'admin') {
      location.hash = 'admin';
      loadAdminDashboard();
    }
  } catch (err) {
    errorEl.textContent = err.message;
  }
}

async function register(name, email, phone, password, errorEl) {
  errorEl.textContent = '';
  try {
    const data = await api('/api/v1/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, phone, password })
    });
    state.token = data.token;
    state.user = data.user;
    localStorage.setItem('nehru_session_token', data.token);
    renderAuthBar();
    closeAuthModal();
    showToast('Account created successfully!', 'success');
    loadMyBookings();
  } catch (err) {
    errorEl.textContent = err.message;
  }
}

async function logout() {
  try {
    await api('/api/v1/auth/logout', { method: 'POST' });
  } catch (e) {}
  state.token = null;
  state.user = null;
  localStorage.removeItem('nehru_session_token');
  renderAuthBar();
  showToast('You have been signed out.', 'info');
  loadMyBookings();
  if (location.hash === '#admin') location.hash = 'movies';
}

// ==========================================
// 2. 2026 MOVIES CATALOGUE
// ==========================================
async function loadMovies() {
  try {
    const data = await api('/api/v1/movies');
    state.movies = data.movies;
    renderMoviesGrid(data.movies);
  } catch (e) {
    console.error('Failed to load 2026 movies:', e);
  }
}

function renderMoviesGrid(movies) {
  const container = $('#moviesGrid');
  if (!container) return;

  container.innerHTML = movies.map(m => `
    <article class="movie-card" data-movie-id="${m.id}">
      <div class="movie-poster-wrap">
        <img src="${m.poster}" alt="${m.title} poster" loading="lazy">
        <span class="movie-badge">${m.badge || '2026 RELEASE'}</span>
      </div>
      <div class="movie-body">
        <div>
          <span class="movie-meta-pill">${m.format}</span>
          <h3 class="movie-title">${m.title}</h3>
          <p class="movie-genre">${m.genre} · ${m.duration}</p>
          <p class="movie-synopsis">${m.synopsis}</p>
        </div>
        <div class="movie-footer">
          <span class="movie-director">Dir: <strong>${m.director}</strong></span>
          <button class="btn primary btn-movie-book" onclick="selectMovieShows('${m.id}')">View Shows →</button>
        </div>
      </div>
    </article>
  `).join('');
}

window.selectMovieShows = (movieId) => {
  state.selectedMovieId = movieId;
  // Reset previous booking states
  resetBookingFlow();
  location.hash = 'shows';
  loadShows();
};

// ==========================================
// 3. SHOWTIMES & CALENDAR DATE PICKER
// ==========================================
function renderDates() {
  const monthLabel = $('#calendarMonthLabel');
  if (monthLabel) {
    monthLabel.textContent = calendarCursor.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  }

  const grid = $('#calendarGrid');
  if (!grid) return;
  grid.innerHTML = '';

  const y = calendarCursor.getFullYear();
  const m = calendarCursor.getMonth();
  const firstDay = new Date(y, m, 1).getDay();
  const daysInMonth = new Date(y, m + 1, 0).getDate();

  for (let i = 0; i < firstDay; i++) {
    const empty = document.createElement('div');
    empty.className = 'calendar-empty';
    grid.appendChild(empty);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateObj = new Date(y, m, day, 12, 0, 0);
    const key = dateKey(dateObj);
    const btn = document.createElement('button');
    btn.className = 'calendar-day';
    btn.type = 'button';

    const isAvailable = isBookableDate(dateObj);
    if (!isAvailable) {
      btn.disabled = true;
    } else {
      if (key === dateKey(today)) btn.classList.add('today');
      if (key === state.date) btn.classList.add('active');
      btn.onclick = () => {
        state.date = key;
        renderDates();
        loadShows();
      };
    }

    btn.innerHTML = `
      <strong>${day}</strong>
      <small>${dateObj.toLocaleDateString('en-IN', { weekday: 'narrow' })}</small>
    `;
    grid.appendChild(btn);
  }
}

const prevBtn = $('#prevMonthBtn');
if (prevBtn) {
  prevBtn.onclick = () => {
    calendarCursor.setMonth(calendarCursor.getMonth() - 1);
    renderDates();
  };
}
const nextBtn = $('#nextMonthBtn');
if (nextBtn) {
  nextBtn.onclick = () => {
    calendarCursor.setMonth(calendarCursor.getMonth() + 1);
    renderDates();
  };
}

async function loadShows() {
  const container = $('#showList');
  if (!container) return;
  container.innerHTML = '<div class="empty-bookings">Loading available showtimes…</div>';

  try {
    let url = `/api/v1/shows?date=${state.date}`;
    if (state.selectedMovieId) url += `&movieId=${state.selectedMovieId}`;
    const data = await api(url);

    if (!data.shows.length) {
      container.innerHTML = '<div class="empty-bookings">No shows scheduled for this date. Please pick another date.</div>';
      return;
    }

    container.innerHTML = data.shows.map(s => `
      <article class="show-card">
        <div>
          <span class="show-time">${s.time}</span>
          <div class="show-title">${s.title}</div>
          <div class="show-meta">${s.screen} · ${s.format} (${s.language || 'English'})</div>
        </div>
        <button class="btn primary full" onclick="selectShow('${s.id}')">Select Seats (₹220)</button>
      </article>
    `).join('');
  } catch (e) {
    container.innerHTML = `<div class="empty-bookings">${e.message}</div>`;
  }
}

window.selectShow = async (showId) => {
  resetBookingFlow();

  try {
    const data = await api(`/api/v1/seats?showId=${showId}`);
    state.show = data.show;
    state.seats = data.seats;

    $('#movies').classList.add('hidden');
    $('#shows').classList.add('hidden');
    $('#experience').classList.add('hidden');
    $('#my-bookings').classList.add('hidden');
    $('#admin').classList.add('hidden');
    $('#payment').classList.add('hidden');
    $('#confirmation').classList.add('hidden');
    $('#booking').classList.remove('hidden');

    $('#bookingTitle').textContent = `Select Seats — ${data.show.title}`;
    $('#summaryShow').textContent = `${data.show.title}`;
    $('#summaryDate').textContent = `${data.show.date} at ${data.show.time}`;
    $('#summaryMeta').textContent = `${data.show.screen} (${data.show.format})`;

    renderSeatMap();
    updateSummary();
    location.hash = 'booking';
  } catch (e) {
    showToast(e.message, 'error');
  }
};

// ==========================================
// 4. SEAT MAP & SELECTION
// ==========================================
function renderSeatMap() {
  const map = $('#seatMap');
  map.innerHTML = '';
  const rows = 'ABCDEFGHIJ'.split('');

  rows.forEach(row => {
    const rowWrap = document.createElement('div');
    rowWrap.className = 'seat-row';
    const label = document.createElement('span');
    label.className = 'row-label';
    label.textContent = row;
    rowWrap.appendChild(label);

    for (let num = 1; num <= 12; num++) {
      if (num === 7) {
        const aisle = document.createElement('div');
        aisle.className = 'aisle';
        rowWrap.appendChild(aisle);
      }

      const seatId = `${row}${num}`;
      const seatObj = state.seats.find(s => s.id === seatId);
      const btn = document.createElement('button');
      btn.className = 'seat';
      btn.type = 'button';
      btn.textContent = num;

      if (!seatObj || seatObj.status === 'BOOKED') {
        btn.classList.add('booked');
        btn.disabled = true;
      } else if (seatObj.status === 'HELD') {
        btn.classList.add('held');
        btn.disabled = true;
      } else {
        if (state.selected.has(seatId)) btn.classList.add('selected');
        btn.onclick = () => toggleSeat(seatId);
      }
      rowWrap.appendChild(btn);
    }
    map.appendChild(rowWrap);
  });
}

function toggleSeat(seatId) {
  if (state.selected.has(seatId)) {
    state.selected.delete(seatId);
  } else {
    if (state.selected.size >= 10) {
      showToast('Maximum 10 seats allowed per booking.', 'warning');
      return;
    }
    state.selected.add(seatId);
  }
  renderSeatMap();
  updateSummary();
}

function updateSummary() {
  const seats = [...state.selected].sort();
  $('#selectedSeats').textContent = seats.join(', ') || 'None';
  
  const snackTotal = getSnackTotal();
  const total = seats.length * 220 + snackTotal;
  
  $('#totalAmount').textContent = money(total);
  $('#continueBtn').disabled = seats.length === 0;
}

async function refreshSeats() {
  if (!state.show) return;
  try {
    const data = await api(`/api/v1/seats?showId=${state.show.id}`);
    state.seats = data.seats;
    renderSeatMap();
  } catch (e) {}
}

// ==========================================
// 5. SNACK STEPPERS & BOOKMYSHOW CHECKOUT
// ==========================================
function getSnackTotal() {
  let total = 0;
  for (const [id, qty] of Object.entries(state.snackQuantities)) {
    if (qty > 0 && SNACKS[id]) {
      total += SNACKS[id].price * qty;
    }
  }
  return total;
}

window.updateSnackQty = (snackId, delta) => {
  const current = state.snackQuantities[snackId] || 0;
  const next = Math.max(0, current + delta);
  state.snackQuantities[snackId] = next;

  const displayEl = $(`#qty_${snackId}`);
  if (displayEl) displayEl.textContent = next;

  const card = document.querySelector(`[data-snack-id="${snackId}"]`);
  if (card) {
    card.classList.toggle('has-qty', next > 0);
  }

  updateOrderSummary();
};

function updateOrderSummary() {
  const s = state.show;
  if (!s) return;

  const seats = [...state.selected].sort();
  const ticketTotal = seats.length * 220;
  const snackTotal = getSnackTotal();
  const grandTotal = ticketTotal + snackTotal;

  // Header
  $('#summaryMoviePoster').src = s.poster || 'https://images.unsplash.com/photo-1635805737707-575885ab0820?auto=format&fit=crop&w=300&q=80';
  $('#payShowTitle').textContent = s.title;
  $('#payShowMeta').textContent = `${s.screen} · ${s.format}`;
  $('#payShowTime').textContent = `${s.date} at ${s.time}`;

  // Seats breakdown
  $('#paySeatCount').textContent = seats.length;
  $('#payTicketTotal').textContent = money(ticketTotal);
  $('#paySeatsPills').innerHTML = seats.map(seat => `<span class="seat-pill-tag">${seat}</span>`).join('');

  // Snacks breakdown
  const snacksContainer = $('#paySnacksBreakdown');
  const activeSnacks = [];
  for (const [id, qty] of Object.entries(state.snackQuantities)) {
    if (qty > 0 && SNACKS[id]) {
      activeSnacks.push({ name: SNACKS[id].name, qty, price: SNACKS[id].price * qty });
    }
  }

  $('#paySnackTotalDisplay').textContent = money(snackTotal);

  if (!activeSnacks.length) {
    snacksContainer.innerHTML = '<span class="no-snacks-text">No snacks added yet</span>';
  } else {
    snacksContainer.innerHTML = activeSnacks.map(item => `
      <div class="snack-breakdown-row">
        <span>${item.qty}x ${item.name}</span>
        <strong>${money(item.price)}</strong>
      </div>
    `).join('');
  }

  // Grand Total & Pay button
  $('#payGrandTotal').textContent = money(grandTotal);
  $('#qrDisplayTotal').textContent = money(grandTotal);
  $('#payButton').innerHTML = `<span>Pay ${money(grandTotal)} via RuPay Secure</span>`;
}

async function startCheckout() {
  const seats = [...state.selected];
  if (!seats.length) return;

  $('#continueBtn').disabled = true;
  $('#continueBtn').textContent = 'Locking seats…';

  try {
    const holdData = await api('/api/v1/holds', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        showId: state.show.id,
        seats,
        snacks: state.snackQuantities
      })
    });
    state.hold = holdData;

    $('#booking').classList.add('hidden');
    $('#payment').classList.remove('hidden');
    location.hash = 'payment';

    // Reset stepper displays matching state
    for (const [id, qty] of Object.entries(state.snackQuantities)) {
      const displayEl = $(`#qty_${id}`);
      if (displayEl) displayEl.textContent = qty;
    }
    updateOrderSummary();

    startTimer(holdData.expiresAt);
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    $('#continueBtn').disabled = false;
    $('#continueBtn').textContent = 'Continue to payment →';
  }
}

function startTimer(expiresAt) {
  clearInterval(state.timer);
  const update = () => {
    const remaining = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
    const m = String(Math.floor(remaining / 60)).padStart(2, '0');
    const s = String(remaining % 60).padStart(2, '0');
    const timeStr = `${m}:${s}`;
    
    if ($('#timer')) $('#timer').textContent = timeStr;
    if ($('#qrTimer')) $('#qrTimer').textContent = timeStr;

    if (remaining <= 0) {
      clearInterval(state.timer);
      showToast('Seat reservation expired. Please re-select your seats.', 'warning');
      state.hold = null;
      $('#payment').classList.add('hidden');
      $('#booking').classList.remove('hidden');
      location.hash = 'booking';
      refreshSeats();
    }
  };
  update();
  state.timer = setInterval(update, 1000);
}

// ==========================================
// 6. RUPAY / UPI GATEWAY INTERACTION
// ==========================================
function setupRuPayPaymentControls() {
  const methodUpiChip = $('#methodUpiChip');
  const methodCardChip = $('#methodCardChip');
  const upiFields = $('#upiFields');
  const cardFields = $('#cardFields');

  if (methodUpiChip && methodCardChip) {
    methodUpiChip.onclick = () => {
      methodUpiChip.classList.add('active');
      methodCardChip.classList.remove('active');
      upiFields.classList.remove('hidden');
      cardFields.classList.add('hidden');
    };
    methodCardChip.onclick = () => {
      methodCardChip.classList.add('active');
      methodUpiChip.classList.remove('active');
      cardFields.classList.remove('hidden');
      upiFields.classList.add('hidden');
    };
  }

  const tabVpa = $('#tabUpiVpa');
  const tabQr = $('#tabUpiQr');
  const viewApp = $('#upiAppView');
  const viewQr = $('#upiQrView');

  if (tabVpa && tabQr) {
    tabVpa.onclick = () => {
      tabVpa.classList.add('active');
      tabQr.classList.remove('active');
      viewApp.classList.remove('hidden');
      viewQr.classList.add('hidden');
    };
    tabQr.onclick = () => {
      tabQr.classList.add('active');
      tabVpa.classList.remove('active');
      viewQr.classList.remove('hidden');
      viewApp.classList.add('hidden');
    };
  }

  // UPI Chips
  document.querySelectorAll('.upi-chip').forEach(chip => {
    chip.onclick = () => {
      const vpaSuffix = chip.dataset.vpa;
      const input = $('#upiIdInput');
      const current = input.value.trim();
      if (!current) {
        input.value = `customer${vpaSuffix}`;
      } else if (current.includes('@')) {
        input.value = current.split('@')[0] + vpaSuffix;
      } else {
        input.value = current + vpaSuffix;
      }
      input.focus();
    };
  });

  // Card Live Preview Formatting
  const cardNum = $('#cardNumberInput');
  const cardHolder = $('#custNameInput');
  const cardExp = $('#cardExpiryInput');

  if (cardNum) {
    cardNum.oninput = (e) => {
      let val = e.target.value.replace(/\D/g, '').slice(0, 16);
      let formatted = val.match(/.{1,4}/g)?.join(' ') || val;
      e.target.value = formatted;
      $('#previewCardNumber').textContent = formatted || '•••• •••• •••• ••••';
    };
  }

  if (cardHolder) {
    cardHolder.oninput = (e) => {
      $('#previewCardHolder').textContent = e.target.value.toUpperCase() || 'ARJUN MENON';
    };
  }

  if (cardExp) {
    cardExp.oninput = (e) => {
      let val = e.target.value.replace(/\D/g, '').slice(0, 4);
      if (val.length >= 3) val = `${val.slice(0, 2)}/${val.slice(2)}`;
      e.target.value = val;
      $('#previewCardExpiry').textContent = val || 'MM/YY';
    };
  }
}

// Payment Form Submission
$('#paymentForm').onsubmit = async (e) => {
  e.preventDefault();
  const btn = $('#payButton');
  const err = $('#paymentError');
  err.textContent = '';
  btn.disabled = true;
  btn.innerHTML = '<span>⏳ Processing Payment &amp; Sending Ticket…</span>';

  const f = new FormData(e.target);
  const method = f.get('method') || 'upi';
  const name = f.get('name');
  const email = f.get('email');
  const phone = f.get('phone');

  try {
    const data = await api('/api/v1/payments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        holdId: state.hold.holdId,
        name,
        email,
        phone,
        method,
        upiId: f.get('upiId') || 'customer@okhdfcbank',
        upiApp: f.get('upiApp') || 'RuPay / BHIM',
        snacks: state.snackQuantities,
        cardNumber: f.get('cardNumber'),
        expiry: f.get('expiry'),
        cvv: f.get('cvv')
      })
    });

    clearInterval(state.timer);
    state.lastBooking = data.booking;
    showToast('Booking Confirmed!', 'success');
    showConfirmation(data.booking, data.email);
  } catch (ex) {
    err.textContent = ex.message;
    btn.disabled = false;
    updateOrderSummary();
  }
};

// ==========================================
// 7. CONFIRMATION PAGE & ACTIONS
// ==========================================
function showConfirmation(b, emailResult) {
  $('#payment').classList.add('hidden');
  $('#confirmation').classList.remove('hidden');
  const s = b.show || state.show;

  $('#confirmationText').textContent = `Thank you, ${b.customer.name}. Your payment is confirmed and your seats are reserved for ${s.title}.`;

  // Movie and Ticket Preview
  $('#confirmMoviePoster').src = s.poster || 'https://images.unsplash.com/photo-1635805737707-575885ab0820?auto=format&fit=crop&w=300&q=80';
  $('#confirmMovieTitle').textContent = s.title;
  $('#confirmScreenTime').textContent = `${s.screen} (${s.format}) · ${s.date} at ${s.time}`;
  $('#confirmSeatsList').textContent = b.seats.join(', ');

  $('#bookingCode').textContent = b.bookingCode;
  $('#confirmCustomerName').textContent = b.customer.name;
  $('#confirmTotalAmount').textContent = money(b.amount);
  $('#paymentRef').textContent = `${b.paymentRef} · ${b.paymentMethod.toUpperCase()}`;

  // Honest Real Email Status Display
  const emailBadge = $('#emailStatusBadge');
  const emailTitle = $('#emailStatusTitle');
  const emailText = $('#emailStatusText');
  const emailIcon = $('#emailStatusIcon');

  if (emailResult && emailResult.status === 'SENT') {
    emailBadge.className = 'notify-badge success';
    emailIcon.textContent = '✓';
    emailTitle.textContent = `Digital Pass Delivered to ${b.customer.email}`;
    emailText.textContent = `A cinema pass with booking barcode was sent to ${b.customer.email}.`;
  } else {
    emailBadge.className = 'notify-badge warning';
    emailIcon.textContent = '⚠️';
    emailTitle.textContent = 'Email Confirmation Notice';
    emailText.textContent = `Email could not be delivered (${emailResult?.error || 'Service unconfigured'}). Your ticket is 100% confirmed above.`;
  }

  // Scannable QR Code representation
  const qrDataText = encodeURIComponent(`NEHRU CINEMA\nBooking: ${b.bookingCode}\nMovie: ${s.title}\nSeats: ${b.seats.join(', ')}\nPaid: ₹${b.amount}`);
  $('#confirmQrImage').src = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${qrDataText}&color=0-0-0&bgcolor=255-255-255`;

  // 4 Clear Buttons
  $('#bookAnother').onclick = () => {
    resetBookingFlow();
    $('#confirmation').classList.add('hidden');
    $('#movies').classList.remove('hidden');
    $('#shows').classList.remove('hidden');
    $('#experience').classList.remove('hidden');
    $('#my-bookings').classList.remove('hidden');
    location.hash = 'movies';
    loadShows();
  };

  $('#printTicketBtn').onclick = () => {
    window.print();
  };

  $('#viewTicketBtn').onclick = () => {
    document.querySelector('.ticket-pass-container').scrollIntoView({ behavior: 'smooth' });
    showToast('Viewing your digital ticket pass.', 'info');
  };

  $('#goToMyBookingsBtn').onclick = () => {
    $('#confirmation').classList.add('hidden');
    $('#movies').classList.remove('hidden');
    $('#shows').classList.remove('hidden');
    $('#experience').classList.remove('hidden');
    $('#my-bookings').classList.remove('hidden');
    location.hash = 'my-bookings';
    loadMyBookings();
  };

  loadMyBookings();
  location.hash = 'confirmation';
}

function resetBookingFlow() {
  state.show = null;
  state.hold = null;
  state.selected = new Set();
  state.snackQuantities = {
    popcorn: 0,
    pepsi: 0,
    coke: 0,
    momos: 0,
    nachos: 0
  };
  clearInterval(state.timer);
  document.querySelectorAll('.qty-display').forEach(el => el.textContent = '0');
  document.querySelectorAll('.snack-product-card').forEach(c => c.classList.remove('has-qty'));
  const err = $('#paymentError');
  if (err) err.textContent = '';
}

// ==========================================
// 8. USER ISOLATED MY BOOKINGS
// ==========================================
async function loadMyBookings() {
  const target = $('#bookingResults');
  if (!target) return;

  if (!state.user) {
    target.innerHTML = `
      <div class="empty-bookings auth-required-card">
        <h3>Sign In to View Your Tickets</h3>
        <p>Your movie bookings are private and secured to your account. Sign in to view and manage your confirmed passes.</p>
        <button class="btn primary" onclick="openAuthModal('login')">Sign In to Your Account</button>
      </div>
    `;
    return;
  }

  target.innerHTML = '<div class="empty-bookings">Loading your confirmed tickets…</div>';
  try {
    const data = await api('/api/v1/bookings');
    if (!data.bookings.length) {
      target.innerHTML = `<div class="empty-bookings">No bookings found for ${state.user.name}. Book your first show from the 2026 Movies section!</div>`;
      return;
    }

    target.innerHTML = data.bookings.map(b => {
      const isConfirmed = b.status === 'CONFIRMED';
      return `
        <article class="booking-result ${!isConfirmed ? 'cancelled' : ''}">
          <div>
            <div class="booking-code">${b.bookingCode}</div>
            <h4>${b.show?.title || 'Nehru Cinema'}</h4>
            <p><strong>${b.show?.date || ''} · ${b.show?.time || ''}</strong> (${b.show?.screen || 'Screen 1'} · ${b.show?.format || '2D'})</p>
            <p>Seats: <span class="seat-badge-list">${b.seats.join(', ')}</span> · Paid: <strong>₹${b.amount}</strong></p>
            <p class="small text-muted">Customer: ${b.customer?.name} (${b.customer?.email}) · Ref: ${b.paymentRef}</p>
          </div>
          <div class="booking-actions">
            <span class="status ${isConfirmed ? 'status-confirmed' : 'status-cancelled'}">${b.status}</span>
            <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:6px;">
              <button class="btn secondary" style="padding:4px 8px; font-size:11px;" onclick="window.print()">🖨️ Print</button>
              ${isConfirmed ? `<button class="btn-cancel-ticket" onclick="cancelBooking('${b.id}')">Cancel</button>` : ''}
            </div>
          </div>
        </article>
      `;
    }).join('');
  } catch (e) {
    target.innerHTML = `<div class="empty-bookings">${e.message}</div>`;
  }
}

window.cancelBooking = async (id) => {
  if (!confirm('Are you sure you want to cancel this booking? The seats will be released.')) return;
  try {
    await api(`/api/v1/bookings/${id}/cancel`, { method: 'POST' });
    showToast('Booking cancelled successfully.', 'info');
    loadMyBookings();
    if (state.user?.role === 'admin') loadAdminDashboard();
  } catch (e) {
    showToast(e.message, 'error');
  }
};

// ==========================================
// 9. ADMIN DASHBOARD & EMAIL RETRY LEDGER
// ==========================================
async function loadAdminDashboard() {
  if (!state.user || state.user.role !== 'admin') return;

  try {
    const [stats, usersData, bookingsData] = await Promise.all([
      api('/api/v1/admin/stats'),
      api('/api/v1/admin/users'),
      api('/api/v1/bookings')
    ]);

    // KPI Metrics
    $('#adminTotalRevenue').textContent = money(stats.totalRevenue);
    $('#adminRevenueSub').textContent = `Tickets: ${money(stats.totalTicketRevenue)} | Snacks: ${money(stats.totalSnackRevenue)}`;
    $('#adminTotalTickets').textContent = stats.totalTickets;
    $('#adminTotalBookings').textContent = stats.totalBookings;
    $('#adminTotalUsers').textContent = stats.totalUsers;

    // Movie Revenue Breakdown Table
    const movieTbody = $('#movieRevenueTableBody');
    movieTbody.innerHTML = stats.movieStats.map(m => `
      <tr>
        <td>
          <div class="table-movie-cell">
            <img src="${m.poster}" alt="${m.title} thumbnail">
            <strong>${m.title}</strong>
          </div>
        </td>
        <td>${m.format}<br><small class="text-muted">${m.screen}</small></td>
        <td><strong>${m.totalShows}</strong></td>
        <td><strong>${m.ticketsSold}</strong></td>
        <td>
          <div class="occupancy-bar-wrap">
            <div class="occupancy-bar" style="width: ${Math.min(100, m.occupancyRate)}%"></div>
            <span>${m.occupancyRate}%</span>
          </div>
        </td>
        <td>${money(m.ticketRevenue)}</td>
        <td>${money(m.snackRevenue)}</td>
        <td><strong class="revenue-highlight">${money(m.totalRevenue)}</strong></td>
      </tr>
    `).join('') || '<tr><td colspan="8">No movie revenue stats available yet.</td></tr>';

    // Users Table
    const usersTbody = $('#adminUsersTableBody');
    usersTbody.innerHTML = usersData.users.map(u => `
      <tr>
        <td><strong>${u.name}</strong></td>
        <td>${u.email}</td>
        <td>${u.phone}</td>
        <td><span class="role-badge ${u.role}">${u.role}</span></td>
        <td>${u.bookingsCount}</td>
        <td><strong>${money(u.totalSpent)}</strong></td>
        <td>${new Date(u.joinedAt).toLocaleDateString('en-IN')}</td>
      </tr>
    `).join('');

    // Master Bookings Table with Email Status & Live Retry
    const bookingsTbody = $('#adminBookingsTableBody');
    bookingsTbody.innerHTML = bookingsData.bookings.map(b => {
      const emailStatus = b.notification?.email?.status || 'PENDING';
      let emailBadgeHtml = '';
      if (emailStatus === 'SENT') {
        emailBadgeHtml = `<span class="email-status-badge sent">Sent ✔ (${b.notification?.email?.provider || 'email'})</span>`;
      } else if (emailStatus === 'FAILED') {
        emailBadgeHtml = `<span class="email-status-badge failed" title="${b.notification?.email?.error || 'Delivery issue'}">Failed ❌</span>`;
      } else {
        emailBadgeHtml = `<span class="email-status-badge pending">Pending ⏳</span>`;
      }

      return `
        <tr>
          <td><code class="code-badge">${b.bookingCode}</code></td>
          <td><strong>${b.customer?.name}</strong><br><small class="text-muted">${b.customer?.email}</small></td>
          <td>${b.show?.title || 'Nehru Cinema'}<br><small class="text-muted">${b.show?.date} ${b.show?.time}</small></td>
          <td>${b.seats.join(', ')}</td>
          <td><strong>${money(b.amount)}</strong></td>
          <td><small>${b.paymentRef}</small></td>
          <td>${emailBadgeHtml}</td>
          <td>
            <div style="display:flex; gap:6px;">
              <button class="btn-sm-retry" onclick="resendEmail('${b.id}')" title="Re-dispatch confirmation email">↻ Retry</button>
              ${b.status === 'CONFIRMED' ? `<button class="btn-sm-cancel" onclick="cancelBooking('${b.id}')">Cancel</button>` : ''}
            </div>
          </td>
        </tr>
      `;
    }).join('') || '<tr><td colspan="8">No bookings in master ledger.</td></tr>';

    // Hook CSV Export Button
    const exportBtn = $('#exportCsvBtn');
    if (exportBtn) {
      exportBtn.onclick = () => {
        window.open('/api/v1/admin/export/bookings.csv', '_blank');
        showToast('Downloading Master Bookings CSV…', 'info');
      };
    }

  } catch (e) {
    console.error('Admin loading failed:', e);
  }
}

window.resendEmail = async (id) => {
  try {
    showToast('Sending confirmation email…', 'info');
    const result = await api(`/api/v1/admin/bookings/${id}/resend-email`, { method: 'POST' });
    showToast(result.message, result.emailResult?.status === 'SENT' ? 'success' : 'warning');
    loadAdminDashboard();
  } catch (err) {
    showToast(err.message, 'error');
  }
};

// ==========================================
// 10. NAVIGATION & ROUTING
// ==========================================
function handleHashChange() {
  const hash = location.hash || '#movies';
  if (hash === '#admin') {
    if (!state.user || state.user.role !== 'admin') {
      openAuthModal('admin');
      return;
    }
    $('#movies').classList.add('hidden');
    $('#shows').classList.add('hidden');
    $('#experience').classList.add('hidden');
    $('#my-bookings').classList.add('hidden');
    $('#booking').classList.add('hidden');
    $('#payment').classList.add('hidden');
    $('#confirmation').classList.add('hidden');
    $('#admin').classList.remove('hidden');
    loadAdminDashboard();
    return;
  }

  if (hash === '#booking' || hash === '#payment' || hash === '#confirmation') return;

  $('#movies').classList.remove('hidden');
  $('#shows').classList.remove('hidden');
  $('#experience').classList.remove('hidden');
  $('#my-bookings').classList.remove('hidden');
  $('#admin').classList.add('hidden');
  $('#booking').classList.add('hidden');
  $('#payment').classList.add('hidden');
  $('#confirmation').classList.add('hidden');
}

window.addEventListener('hashchange', handleHashChange);

// Form Submissions
$('#loginForm').onsubmit = (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  login(f.get('email'), f.get('password'), $('#loginError'));
};

$('#registerForm').onsubmit = (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  register(f.get('name'), f.get('email'), f.get('phone'), f.get('password'), $('#registerError'));
};

$('#adminForm').onsubmit = (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  login(f.get('email'), f.get('password'), $('#adminLoginError'));
};

// Modal tab buttons
$('#tabLogin').onclick = () => switchAuthTab('login');
$('#tabRegister').onclick = () => switchAuthTab('register');
$('#tabAdminLogin').onclick = () => switchAuthTab('admin');
$('#closeAuthModalBtn').onclick = closeAuthModal;

$('#continueBtn').onclick = startCheckout;
$('#backToShows').onclick = () => {
  resetBookingFlow();
  $('#booking').classList.add('hidden');
  $('#movies').classList.remove('hidden');
  $('#shows').classList.remove('hidden');
  $('#experience').classList.remove('hidden');
  $('#my-bookings').classList.remove('hidden');
  location.hash = 'shows';
};

$('#refreshBookingsBtn').onclick = loadMyBookings;

// Initialization
(async function init() {
  state.date = dateKey(today);
  renderDates();
  setupRuPayPaymentControls();
  setupExperienceCounterObserver();
  await initAuth();
  await loadMovies();
  await loadShows();
  await loadMyBookings();
  $('#year').textContent = new Date().getFullYear();
  handleHashChange();
})();

// Scroll Observer for Experience Statistics Animation
function setupExperienceCounterObserver() {
  const statsBar = document.querySelector('.exp-stats-bar');
  if (!statsBar) return;

  let animated = false;
  const observer = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting && !animated) {
      animated = true;
      const numEls = statsBar.querySelectorAll('.exp-stat-num');
      numEls.forEach(el => {
        const text = el.textContent.trim();
        if (text === '120') {
          animateCount(el, 0, 120, 1500, '');
        } else if (text === '100%') {
          animateCount(el, 0, 100, 1500, '%');
        }
      });
    }
  }, { threshold: 0.3 });

  observer.observe(statsBar);
}

function animateCount(el, start, end, duration, suffix = '') {
  let startTime = null;
  function step(timestamp) {
    if (!startTime) startTime = timestamp;
    const progress = Math.min((timestamp - startTime) / duration, 1);
    const easeOutQuad = 1 - (1 - progress) * (1 - progress);
    const current = Math.floor(easeOutQuad * (end - start) + start);
    el.textContent = `${current}${suffix}`;
    if (progress < 1) {
      window.requestAnimationFrame(step);
    } else {
      el.textContent = `${end}${suffix}`;
    }
  }
  window.requestAnimationFrame(step);
}

setInterval(() => {
  if (state.show && !state.hold) refreshSeats();
}, 5000);

