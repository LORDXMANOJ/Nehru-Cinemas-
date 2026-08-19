const path = require('path');
const fs = require('fs');

// Load .env file safely without third-party dependencies
function loadDotEnv() {
  const envFile = path.join(__dirname, '..', '..', '.env');
  if (!fs.existsSync(envFile)) return;
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const idx = trimmed.indexOf('=');
    if (idx < 0) continue;
    const key = trimmed.slice(0, idx).trim();
    let value = trimmed.slice(idx + 1).trim();
    if ((value.startsWith('\"') && value.endsWith('\"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = value;
  }
}
loadDotEnv();

const ROOT_DIR = path.resolve(__dirname, '..', '..');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const DB_FILE = path.join(DATA_DIR, 'db.json');

const CONFIG = {
  PORT: Number(process.env.PORT || 3000),
  HOST: process.env.HOST || '0.0.0.0',
  ENV: process.env.NODE_ENV || 'development',
  VERSION: '1.0.0',
  START_TIME: Date.now(),
  ROOT_DIR,
  DATA_DIR,
  PUBLIC_DIR,
  DB_FILE,
  CINEMA_NAME: 'Nehru Cinema',
  TAGLINE: 'Bringing the world inside',
  CITY: 'Kerala',
  HOLD_MS: 5 * 60 * 1000,
  TICKET_PRICE: 220,
  SNACKS: {
    popcorn: {
      id: 'popcorn',
      name: 'Buttered Popcorn',
      desc: 'Fresh salted & golden buttered tub',
      price: 150,
      icon: '🍿',
      image: 'https://images.unsplash.com/photo-1578849278619-e73505e9610f?auto=format&fit=crop&w=300&q=80'
    },
    pepsi: {
      id: 'pepsi',
      name: 'Pepsi Chill',
      desc: 'Chilled refreshing beverage 500ml',
      price: 90,
      icon: '🥤',
      image: 'https://images.unsplash.com/photo-1629203851122-3726ecdf080e?auto=format&fit=crop&w=300&q=80'
    },
    coke: {
      id: 'coke',
      name: 'Coca-Cola',
      desc: 'Cold signature fizz 500ml',
      price: 90,
      icon: '🥤',
      image: 'https://images.unsplash.com/photo-1554866585-cd94860890b7?auto=format&fit=crop&w=300&q=80'
    },
    momos: {
      id: 'momos',
      name: 'Steamed Momos',
      desc: 'Hot savoury dumplings with spicy dip (6 pcs)',
      price: 140,
      icon: '🥟',
      image: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=300&q=80'
    },
    nachos: {
      id: 'nachos',
      name: 'Cheese Nachos',
      desc: 'Crispy corn tortilla chips with warm cheese dip',
      price: 130,
      icon: '🧀',
      image: 'https://images.unsplash.com/photo-1513456852971-30c0b8199d4d?auto=format&fit=crop&w=300&q=80'
    }
  },
  EMAIL: {
    PROVIDER: String(process.env.EMAIL_PROVIDER || 'resend').toLowerCase(), // 'resend' or 'smtp'
    FROM: process.env.EMAIL_FROM || 'Nehru Cinema <onboarding@resend.dev>',
    RESEND_API_KEY: process.env.RESEND_API_KEY || '',
    SMTP: {
      HOST: process.env.SMTP_HOST || 'smtp.gmail.com',
      PORT: Number(process.env.SMTP_PORT || 587),
      SECURE: process.env.SMTP_SECURE === 'true',
      USER: process.env.SMTP_USER || '',
      PASS: process.env.SMTP_PASS || ''
    }
  },
  // 2026 Upcoming Movie Catalogue (Real public posters)
  MOVIES: [
    {
      id: 'spiderman-2026',
      title: 'Spider-Man: Brand New Day',
      year: 2026,
      language: 'English / Tamil',
      duration: '2h 30m',
      genre: 'Action, Adventure, Sci-Fi',
      rating: 'UA',
      director: 'Destin Daniel Cretton',
      cast: 'Tom Holland, Zendaya, Mark Ruffalo',
      synopsis: 'Peter Parker embarks on a fresh chapter facing uncharted multiverse perils and street-level heroism in New York City.',
      poster: 'https://images.unsplash.com/photo-1635805737707-575885ab0820?auto=format&fit=crop&w=800&q=80',
      banner: 'https://images.unsplash.com/photo-1604200213928-ba3cf4fc8436?auto=format&fit=crop&w=1200&q=80',
      format: 'IMAX 3D · Dolby Atmos',
      screen: 'Screen 1 (IMAX)',
      badge: 'UPCOMING 2026 BLOCKBUSTER'
    },
    {
      id: 'the-odyssey-2026',
      title: 'The Odyssey',
      year: 2026,
      language: 'English',
      duration: '2h 45m',
      genre: 'Epic, Drama, Adventure',
      rating: 'UA',
      director: 'Christopher Nolan',
      cast: 'Cillian Murphy, Charlize Theron, Ralph Fiennes',
      synopsis: 'Homer\'s legendary mythological voyage across treacherous seas and mythical beasts, rendered in grand cinematic 70mm scale.',
      poster: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=800&q=80',
      banner: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=1200&q=80',
      format: 'IMAX 70mm · Dolby 2D',
      screen: 'Screen 2',
      badge: 'EPIC 2026 MASTERPIECE'
    },
    {
      id: 'supergirl-2026',
      title: 'Supergirl: Woman of Tomorrow',
      year: 2026,
      language: 'English / Hindi',
      duration: '2h 20m',
      genre: 'Sci-Fi, Superhero, Fantasy',
      rating: 'UA',
      director: 'Craig Gillespie',
      cast: 'Milly Alcock, Matthias Schoenaerts, Jason Momoa',
      synopsis: 'DC Studios presents Kara Zor-El\'s cosmic journey across star systems to defend peace and find her own identity.',
      poster: 'https://images.unsplash.com/photo-1563089145-599997674d42?auto=format&fit=crop&w=800&q=80',
      banner: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=80',
      format: 'Dolby Cinema 2D',
      screen: 'Screen 3',
      badge: 'DC STUDIOS 2026'
    },
    {
      id: 'coolie-2026',
      title: 'Coolie',
      year: 2026,
      language: 'Tamil / Malayalam',
      duration: '2h 35m',
      genre: 'Action, Crime Thriller',
      rating: 'UA',
      director: 'Lokesh Kanagaraj',
      cast: 'Rajinikanth, Nagarjuna, Soubin Shahir, Shruti Haasan',
      synopsis: 'Superstar Rajinikanth stars in a high-octane gold syndicate action drama filled with relentless thrills and pulsating Anirudh music.',
      poster: 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=800&q=80',
      banner: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1200&q=80',
      format: 'Dolby Atmos 2D · 4K',
      screen: 'Screen 4',
      badge: 'TAMIL 2026 MEGASTAR'
    }
  ]
};

module.exports = CONFIG;
