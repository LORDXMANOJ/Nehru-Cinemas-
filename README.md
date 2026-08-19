# 🎬 Nehru Cinema — Premium Movie Ticket Booking Platform

[![Node.js](https://img.shields.io/badge/Node.js-v18+-68a063?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-f7df1e?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![License: Academic](https://img.shields.io/badge/License-Academic_Demo-red?style=for-the-badge)](LICENSE)
[![Status: Production--Ready](https://img.shields.io/badge/Status-Feature--Complete-success?style=for-the-badge)](#)

> A cinema ticket booking web application developed for academic demonstration, showcasing modern full-stack web architecture, private multi-user authentication, real-time seat locking, dynamic snack ordering, mock RuPay/UPI checkout, scannable QR ticket generation, real email confirmation dispatch (Gmail SMTP / Resend), and an executive administrative analytics dashboard.

---

## 📌 Table of Contents

- [Project Overview](#-project-overview)
- [Key Features](#-key-features)
- [Technology Stack](#-technology-stack)
- [Project Architecture & Directory Structure](#-project-architecture--directory-structure)
- [Installation & Setup Guide](#-installation--setup-guide)
- [Email Configuration (Gmail SMTP / Resend)](#-email-configuration)
- [Application Screens & User Flow](#-application-screens--user-flow)
- [Security & Resilience](#-security--resilience)
- [Administrative Capabilities](#-administrative-capabilities)
- [Future Scope](#-future-scope)
- [License & Disclaimer](#-license--disclaimer)

---

## 📖 Project Overview

**Nehru Cinema** is an end-to-end cinema management and online reservation web platform designed to replicate the refined user experience of premier entertainment platforms like *BookMyShow*, *PVR Luxe*, and *IMAX*. 

Built entirely with standard **Node.js** and high-performance **Vanilla JavaScript/CSS** (without heavy frontend frameworks or bloated dependencies), the application demonstrates clean software engineering principles:
1. **Modular Architecture**: Layered separation between Routing, Business Logic, Persistence, and Pluggable Notification Providers.
2. **Real-Time Data Consistency**: In-memory indexed database with atomic file persistence, concurrency-safe seat holding, and automatic expiration timers.
3. **True Data Isolation**: Session-based user authentication ensuring private bookings and secure access control.
4. **Real-World Notification Delivery**: Direct integration with Gmail SMTP and Resend API to deliver ticket passes with scannable entry QR codes to users' inboxes.

---

## ✨ Key Features

### 👤 1. Authentication & Private Account Isolation
- **User Registration & Login**: Account creation with PBKDF2 cryptographic salt/hash password protection.
- **Session-Based Security**: Cryptographically secure 64-character hex session tokens stored in local storage and validated via Bearer/Header tokens.
- **Strict Data Isolation**: Users can **only view their own bookings**; cross-user ticket inspection is blocked.
- **Dedicated Admin Authentication**: Role-based access control (RBAC) granting administrative access (`admin` vs `user`).

### 🎟️ 2. Movie Catalogue & Showtime Scheduling
- **Upcoming 2026 Movie Showcase**: Rich metadata cards featuring posters, directors, runtimes, genres, and audio formats for anticipated releases (*Spider-Man: Brand New Day*, *Coolie*, *The Odyssey*, *Avengers: Secret Wars*).
- **Interactive Calendar Date Picker**: Month navigation and 60-day advance booking calendar with automatic weekend and holiday scheduling.
- **Multi-Screen Scheduling**: Dynamic showtimes across 4 luxury auditoriums (IMAX 3D, Dolby Atmos 4K, 4DX, VIP Lounge).

### 💺 3. Interactive Seat Selection & Concurrency Locking
- **Live Visual Seat Matrix**: 120-seat interactive auditorium layout (Rows A–J, 12 seats per row, central walk-through aisle).
- **Three-Tier Seat States**: Real-time status indicators for `AVAILABLE`, `HELD`, and `BOOKED` seats.
- **Temporary Seat Hold (5-Minute Expiry)**: Selected seats are temporarily locked on the backend with a countdown timer to prevent double-booking.
- **Automatic Stale Hold Reclaim**: Expired holds are released back to the general pool automatically.

### 🍿 4. BookMyShow-Style Refreshment Ordering
- **Snack Stepper Cards (No Checkboxes)**: Product cards with food photography, descriptions, pricing, and `[-] Quantity [+]` stepper controls.
- **Live Cart Calculation**: Instant recalculation of ticket subtotals, food subtotals, and payable amounts.
- **Menu Items**: Classic Buttered Popcorn, Chilled Pepsi, Signature Coca-Cola, Hot Steamed Momos, and Warm Cheese Nachos.

### 💳 5. RuPay & UPI Checkout Experience
- **Dual-Mode RuPay Gateway**:
  - **UPI ID / VPA Tab**: Quick suggestions (`@upi`, `@okhdfcbank`, `@okaxis`, `@paytm`, `@ybl`) and popular UPI app selector (BHIM, Google Pay, PhonePe, Paytm).
  - **Scan RuPay QR Tab**: High-contrast RuPay QR frame with live countdown timer and NPCI Verified Merchant security banner.
  - **RuPay Debit / Credit Card Mode**: Interactive visual card preview with EMV chip, live cardholder name reflection, and Luhn/format checking.
- **Accurate Form Validation**: Input sanitization and format verification for email, mobile number, and payment inputs.

### 🎫 6. Scannable QR Pass & Email Confirmation
- **Instant Booking Confirmation Pass**: Cinema ticket displaying movie poster, auditorium, showtime, seat labels, customer details, and total paid.
- **Scannable QR Code Entry**: Unique admission barcode generated on-screen containing booking reference, seats, and movie verification payload.
- **Real Email Confirmation (SMTP / Resend)**: Delivers ticket email with embedded QR code directly to the customer's email address upon checkout.
- **Honest Delivery Status Reporting**: Clearly indicates whether the email was successfully sent (`✓ Digital Pass Delivered`) or encountered configuration issues (`⚠️ Email Notice`).
- **Post-Booking Action Suite**:
  - `🎬 Book Another Movie`: Completely resets session state, timer, and snacks, navigating to fresh seat maps.
  - `🖨️ Download PDF / Print`: Clean printer-friendly stylesheet.
  - `👁️ View Ticket`: Smooth scroll to digital pass.
  - `👤 My Bookings`: Direct access to private account order history.

### 📊 7. Executive Administrative Dashboard
- **Financial & Operations KPIs**: Real-time cards showing Total Revenue (INR), Ticket vs Snack Revenue split, Total Tickets Sold, Active Bookings, and Total Registered Users.
- **Movie Revenue & Occupancy Breakdown**: Table tracking performance per film (Total Shows, Tickets Sold, Occupancy Percentage Bar, Ticket Revenue, Snack Revenue, Total Earnings).
- **Master User Accounts Ledger**: Complete list of registered users with email, phone, role, total bookings, total spent, and join date.
- **Master Bookings Audit Log**: Searchable table of all customer bookings with payment references, live email delivery status badges (`Sent ✔`, `Failed ❌`, `Pending ⏳`), and **↻ Retry Email** dispatch buttons.
- **CSV Data Export**: One-click export downloading the entire booking database as `bookings.csv`.

### 💎 8. "The Nehru Experience" Luxury Showcase
- **PVR Luxe / IMAX Inspired Landing Section**: Sleek dark aesthetic showcasing cinema luxury.
- **Live Animated Statistics Counters**: Scroll-triggered counting animation for `120 Luxury Seats`, `4K Laser Projection`, `Dolby Atmos`, and `100% Air Conditioned`.
- **Glassmorphic Feature Cards**: Recliner seating, Dolby Atmos 3D, Gourmet snacks, and Laser projection cards with hover lift micro-animations.
- **Architectural Mosaic Gallery**: Asymmetric image layout showcasing the Main Auditorium, Grand Lobby, Acoustic walls, and Big Screen views.

---

## 🛠️ Technology Stack

| Layer | Technology | Description |
| :--- | :--- | :--- |
| **Frontend** | HTML5, Vanilla CSS3, Modern ES6+ JavaScript | Zero-framework, responsive, glassmorphism UI |
| **Backend** | Node.js (v18.x – v24.x) | Native HTTP/HTTPS modular router |
| **Database** | In-Memory Indexed JSON Store (`data/db.json`) | Atomic file persistence with memory maps |
| **Security** | Node.js `crypto` Module | PBKDF2 password hashing (10,000 iter, 64-byte salt) |
| **Email Transport** | `nodemailer` & `Resend REST API` | Pluggable dual-provider notification service |
| **Barcode / QR** | `qrcode` & QR Server API | Scannable admission tickets |

---

## 📂 Project Architecture & Directory Structure

```text
nehru-cinema/
├── data/
│   └── db.json                       # Atomic JSON database with memory index sync
├── public/
│   ├── assets/                       # Cinema branding, logos, and gallery images
│   │   ├── logo.jpg
│   │   ├── auditorium-front.jpg
│   │   ├── cinema-lobby.jpg
│   │   ├── auditorium-screen.jpg
│   │   ├── auditorium-side.jpg
│   │   ├── love-cinema.jpg
│   │   └── event-audience.jpg
│   ├── index.html                    # Single-page application markup
│   ├── styles.css                    # Luxury dark theme design system & print styles
│   └── app.js                        # Client state management, routing & event handlers
├── src/
│   ├── config/
│   │   └── index.js                  # Centralized configuration, environment, movies & snacks
│   ├── db/
│   │   └── index.js                  # Database manager with indexing & periodic cleanup
│   ├── middleware/
│   │   ├── auth.js                   # Session token authentication & role verification
│   │   ├── rateLimiter.js            # Sliding-window IP rate limiting
│   │   └── security.js               # Security headers & XSS input sanitization
│   ├── routes/
│   │   ├── adminRoutes.js            # Admin analytics, user ledger, CSV export & retry
│   │   ├── authRoutes.js             # Register, login, logout, and /me endpoints
│   │   ├── bookingRoutes.js          # Seat holds, RuPay payment & booking retrieval
│   │   ├── healthRoutes.js           # Platform uptime & health monitoring
│   │   ├── movieRoutes.js            # 2026 Movie catalogue
│   │   ├── showRoutes.js             # Showtimes & seat availability queries
│   │   └── index.js                  # Centralized HTTP request router & static handler
│   └── services/
│       ├── emailTemplate.js          # Responsive cinema ticket HTML email template
│       └── notifications/
│           ├── EmailProvider.js      # Abstract notification provider interface
│           ├── ResendProvider.js     # Resend API integration
│           ├── SmtpProvider.js       # Gmail / Custom SMTP Nodemailer integration
│           └── NotificationService.js# Pluggable email dispatch coordinator
├── .env                              # Environment variables (configured locally)
├── .env.example                      # Sample configuration template
├── .gitignore                        # Git exclusion rules (excluding .env, node_modules)
├── package.json                      # Project metadata & runtime dependencies
├── server.js                         # Application entrypoint & HTTP server bootstrap
└── README.md                         # Project documentation
```

---

## 🚀 Installation & Setup Guide

### Prerequisites
- **Node.js** (v18.0.0 or higher) installed on your system.
- Modern web browser (Chrome, Edge, Firefox, Safari).

### Step-by-Step Installation

1. **Clone or Extract the Repository**:
   ```bash
   git clone https://github.com/your-username/nehru-cinema.git
   cd "nehru cinema"
   ```

2. **Install Dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment Variables**:
   Create a `.env` file in the root directory (or edit `.env`):
   ```bash
   cp .env.example .env
   ```

4. **Start the Platform**:
   ```bash
   npm start
   # or
   node server.js
   ```

5. **Access the Application**:
   Open your browser and navigate to:
   ```text
   http://localhost:3000
   ```

---

## 📧 Email Configuration

Nehru Cinema features a **Pluggable Dual-Provider Notification Architecture**. You can toggle between **Gmail SMTP** and **Resend** without changing any application code.

### Option A: Gmail SMTP (Sends to Any Email Address)
To send real ticket emails directly from your Gmail account:
1. Turn on **2-Step Verification** on your Google Account.
2. Generate an App Password at [https://myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords) (select App name: *Cinema*).
3. Update your `.env` file:
   ```env
   EMAIL_PROVIDER=smtp
   EMAIL_FROM=Nehru Cinema <your-gmail@gmail.com>

   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_SECURE=false
   SMTP_USER=your-gmail@gmail.com
   SMTP_PASS=xxxx xxxx xxxx xxxx
   ```

### Option B: Resend API (3,000 Free Emails/Month)
To use the developer-friendly Resend API:
1. Create a free account at [https://resend.com](https://resend.com).
2. Generate an API Key under the **API Keys** tab.
3. Update your `.env` file:
   ```env
   EMAIL_PROVIDER=resend
   RESEND_API_KEY=re_your_api_key_here
   EMAIL_FROM=Nehru Cinema <onboarding@resend.dev>
   ```

---

## 🖥️ Application Screens & User Flow

```mermaid
flowchart LR
    A["🎬 Browse 2026 Movies"] --> B["📅 Select Date & Showtime"]
    B --> C["💺 Pick Seats (Live Map)"]
    C --> D["⏱️ 5-Min Concurrency Lock"]
    D --> E["🍿 Add Snacks & Steppers"]
    E --> F["💳 RuPay / UPI Checkout"]
    F --> G["🎟️ Scannable QR Ticket"]
    G --> H["✉️ Real Email Dispatched"]
    G --> I["👤 Saved to My Bookings"]
```

1. **Home / Hero Showcase**: Brand banner, cinema history, and direct movie navigation.
2. **2026 Movies Section**: High-resolution movie posters, language, format (IMAX, 2D, 3D), duration, and synopsis.
3. **Showtimes & Calendar**: 60-day interactive calendar with time slots (10:30 AM, 1:30 PM, 4:45 PM, 8:00 PM, 11:15 PM).
4. **Interactive Seat Picker**: Color-coded seat map, aisle navigation, row identifiers, and live ticket counter.
5. **Checkout & Snacks**: 2-column BookMyShow checkout layout with snack stepper cards, contact details, and RuPay payment method selector.
6. **Confirmation Pass**: On-screen boarding pass with poster, QR code, booking ID, payment reference, and PDF print actions.
7. **My Bookings**: Authenticated user portal listing all historical tickets with reprint and cancellation options.
8. **Admin Dashboard**: Analytics portal accessible at `#admin` with financial metrics, movie revenue tables, and audit logs.
9. **The Nehru Experience**: Luxury PVR Luxe/IMAX showcase section with animated statistics counters and architectural gallery.

---

## 🔒 Security & Resilience

- **Password Security**: Passwords are never stored in plain text. Stored with PBKDF2 key derivation (10,000 iterations with cryptographically random 64-byte salt).
- **Session Protection**: Timed session tokens with auto-expiration (7 days) and server-side revocation on logout.
- **XSS & Input Sanitization**: Strips HTML tags and script injections on all customer inputs (`sanitizeInput`).
- **Rate Limiting**: Sliding-window rate limiter preventing brute-force login attempts (5 requests/minute) and seat hold spam (15 holds/minute).
- **Security HTTP Headers**: Automatically enforces `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, and `X-XSS-Protection: 1; mode=block`.
- **Concurrency Protection**: Atomic in-memory seat status validation before payment confirmation prevents race conditions and overbooking.

---

## 📊 Administrative Capabilities

### Default Admin Credentials
| Role | Email Address | Default Password |
| :--- | :--- | :--- |
| **System Administrator** | `admin@nehrucinema.com` | `Admin@12345` |
| **Demo Customer** | `user@example.com` | `User@12345` |

### Administrative Features
- **Executive Revenue Metrics**: Monitor live gross earnings, ticket revenue, and food & beverage totals.
- **Auditorium Occupancy Analytics**: Visual progress bars displaying seat occupancy rate per movie.
- **User Account Oversight**: Search registered customer accounts, view contact details, and inspect spending history.
- **Email Delivery Ledger**: Audit every booking's notification status (`SENT` vs `FAILED`) with one-click **↻ Retry** dispatch.
- **CSV Data Export**: Download real-time master booking reports (`bookings.csv`) for offline accounting.

---

## 🔮 Future Scope

While the current version is feature-complete for college evaluation and demonstration, the modular architecture enables future expansion:
- **Database Migration**: Seamless transition from JSON storage to **SQLite / PostgreSQL** using the database manager abstraction.
- **Payment Gateway Integration**: Direct plug-in for live **Razorpay, Stripe, or Cashfree** payment webhooks.
- **SMS & WhatsApp Gateways**: Expanding `NotificationService` with Twilio / Gupshup providers.
- **Live Seat Synchronization**: WebSocket / Server-Sent Events (SSE) for instantaneous multi-device seat map updates.
- **AI Recommendation Engine**: Movie suggestions based on historical user booking genres.

---

## 📜 License & Disclaimer

This project is created strictly for **Academic Demonstration & Evaluation Purposes**. 
Movie posters and brand names (RuPay, UPI, Dolby Atmos, IMAX) belong to their respective copyright holders.

---

**Developed with ❤️ for Academic Excellence**
