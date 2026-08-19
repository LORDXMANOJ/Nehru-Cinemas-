const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const CONFIG = require('../config');

/**
 * Storage Layer: Optimized JSON Database
 * Designed with a repository abstraction so that migrating to SQLite / PostgreSQL
 * only requires swapping this module without touching business logic.
 */
class DatabaseManager {
  constructor() {
    this.db = {
      users: [],
      sessions: [],
      shows: [],
      seats: {},
      holds: [],
      bookings: []
    };
    this.indexes = {
      usersByEmail: new Map(),
      sessionsByToken: new Map(),
      showsById: new Map(),
      bookingsById: new Map(),
      bookingsByUserId: new Map()
    };
    this.init();
  }

  init() {
    fs.mkdirSync(CONFIG.DATA_DIR, { recursive: true });
    this.load();
    this.seed();
    this.rebuildIndexes();

    // Periodic cleanup of expired holds and sessions
    setInterval(() => this.cleanupExpired(), 15000).unref();
  }

  hashPassword(password, salt) {
    return crypto.pbkdf2Sync(password, salt, 1000, 32, 'sha256').toString('hex');
  }

  id(prefix) {
    return `${prefix}_${crypto.randomBytes(8).toString('hex')}`;
  }

  load() {
    if (!fs.existsSync(CONFIG.DB_FILE)) {
      this.save();
    } else {
      try {
        const raw = fs.readFileSync(CONFIG.DB_FILE, 'utf8');
        const parsed = JSON.parse(raw);
        this.db.users = parsed.users || [];
        this.db.sessions = parsed.sessions || [];
        this.db.shows = parsed.shows || [];
        this.db.seats = parsed.seats || {};
        this.db.holds = parsed.holds || [];
        this.db.bookings = parsed.bookings || [];
      } catch (err) {
        console.error('Error loading db.json, initializing fresh database:', err);
      }
    }
  }

  save() {
    const tmp = `${CONFIG.DB_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.db, null, 2));
    fs.renameSync(tmp, CONFIG.DB_FILE);
    this.rebuildIndexes();
  }

  rebuildIndexes() {
    this.indexes.usersByEmail.clear();
    for (const u of this.db.users) this.indexes.usersByEmail.set(u.email.toLowerCase(), u);

    this.indexes.sessionsByToken.clear();
    for (const s of this.db.sessions) this.indexes.sessionsByToken.set(s.token, s);

    this.indexes.showsById.clear();
    for (const s of this.db.shows) this.indexes.showsById.set(s.id, s);

    this.indexes.bookingsById.clear();
    this.indexes.bookingsByUserId.clear();
    for (const b of this.db.bookings) {
      this.indexes.bookingsById.set(b.id, b);
      if (b.userId) {
        const list = this.indexes.bookingsByUserId.get(b.userId) || [];
        list.push(b);
        this.indexes.bookingsByUserId.set(b.userId, list);
      }
    }
  }

  seed() {
    // Seed default Admin
    if (!this.db.users.some(u => u.email === 'admin@nehrucinema.com')) {
      const salt = crypto.randomBytes(16).toString('hex');
      this.db.users.push({
        id: 'user_admin',
        name: 'Nehru Cinema Admin',
        email: 'admin@nehrucinema.com',
        phone: '+919876543210',
        role: 'admin',
        salt,
        passwordHash: this.hashPassword('Admin@12345', salt),
        createdAt: Date.now()
      });
    }

    // Seed demo customer
    if (!this.db.users.some(u => u.email === 'user@example.com')) {
      const salt = crypto.randomBytes(16).toString('hex');
      this.db.users.push({
        id: 'user_demo',
        name: 'Arjun Menon',
        email: 'user@example.com',
        phone: '+919876543210',
        role: 'user',
        salt,
        passwordHash: this.hashPassword('User@12345', salt),
        createdAt: Date.now()
      });
    }

    // Generate rolling shows for the 2026 movies
    const today = this.isoDate();
    for (let day = 0; day < 60; day++) {
      const date = this.addDays(today, day);
      for (let slot = 0; slot < 4; slot++) {
        for (let m = 0; m < CONFIG.MOVIES.length; m++) {
          const movie = CONFIG.MOVIES[m];
          const times = ['10:30', '13:30', '17:00', '20:30'];
          const showId = `show_${date}_${slot + 1}_${movie.id}`;
          if (!this.db.shows.some(s => s.id === showId)) {
            this.db.shows.push({
              id: showId,
              date,
              time: times[slot],
              movieId: movie.id,
              title: movie.title,
              language: movie.language,
              format: movie.format,
              screen: movie.screen,
              duration: movie.duration,
              poster: movie.poster
            });
            this.db.seats[showId] = this.createSeatMap();
          } else if (!this.db.seats[showId]) {
            this.db.seats[showId] = this.createSeatMap();
          }
        }
      }
    }
    this.save();
  }

  createSeatMap() {
    const seats = [];
    for (const row of 'ABCDEFGHIJ') {
      for (let n = 1; n <= 12; n++) {
        seats.push({ id: `${row}${n}`, row, number: n, status: 'AVAILABLE' });
      }
    }
    return seats;
  }

  isoDate(d = new Date()) {
    const x = new Date(d);
    const y = x.getFullYear();
    const m = String(x.getMonth() + 1).padStart(2, '0');
    const day = String(x.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  addDays(date, n) {
    const d = new Date(`${date}T12:00:00`);
    d.setDate(d.getDate() + n);
    return this.isoDate(d);
  }

  cleanupExpired() {
    const now = Date.now();
    let changed = false;

    // Cleanup seat holds
    for (const hold of this.db.holds) {
      if (hold.status === 'HELD' && hold.expiresAt <= now) {
        hold.status = 'EXPIRED';
        const seatMap = this.db.seats[hold.showId] || [];
        for (const seatId of hold.seats) {
          const seat = seatMap.find(s => s.id === seatId);
          if (seat && seat.status === 'HELD' && seat.holdId === hold.id) {
            seat.status = 'AVAILABLE';
            delete seat.holdId;
          }
        }
        changed = true;
      }
    }

    // Cleanup expired sessions
    const prevSessions = this.db.sessions.length;
    this.db.sessions = this.db.sessions.filter(s => s.expiresAt > now);
    if (this.db.sessions.length !== prevSessions) changed = true;

    if (changed) this.save();
  }
}

const dbManager = new DatabaseManager();
module.exports = dbManager;
