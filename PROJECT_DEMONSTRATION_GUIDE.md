# 🎓 Nehru Cinema — Project Demonstration & Faculty Viva Guide

> **A Step-by-Step Presentation Script and Technical Walkthrough for College Evaluation & Faculty Review.**

---

## 📋 Table of Contents

1. [Starting the Project Live](#1-starting-the-project-live)
2. [Demonstrating User Authentication & Data Isolation](#2-demonstrating-user-authentication--data-isolation)
3. [End-to-End Ticket Booking Demonstration](#3-end-to-end-ticket-booking-demonstration)
4. [Demonstrating Customer "My Bookings" Portal](#4-demonstrating-customer-my-bookings-portal)
5. [Demonstrating "The Nehru Experience" Luxury Showcase](#5-demonstrating-the-nehru-experience-luxury-showcase)
6. [Demonstrating the Executive Admin Dashboard](#6-demonstrating-the-executive-admin-dashboard)
7. [Live Faculty Demonstration Checklist](#7-live-faculty-demonstration-checklist)
8. [Key Technical & Architectural Highlights](#8-key-technical--architectural-highlights)
9. [Transparent Project Limitations](#9-transparent-project-limitations)
10. [Future Scope & Production Roadmap](#10-future-scope--production-roadmap)

---

## 1. Starting the Project Live

Follow these exact steps before your presentation begins:

### Step 1: Open the Terminal & Install Dependencies
Open PowerShell or your terminal in the project root directory:
```powershell
cd "c:\Users\manoj\Downloads\nehru cinema 6\nehru cinema 6"
npm install
```

### Step 2: Verify the Environment Configuration
Ensure your `.env` file contains your working email settings (e.g. Gmail SMTP or Resend):
```env
PORT=3000
HOST=0.0.0.0
NODE_ENV=development
EMAIL_PROVIDER=smtp
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-16-char-app-password
EMAIL_FROM=Nehru Cinema <your-email@gmail.com>
```

### Step 3: Launch the Server
```powershell
node server.js
```
*Expected Console Output:*
```text
🎬 Nehru Cinema platform running at http://localhost:3000
📧 Email Provider: SMTP
```

### Step 4: Open in Web Browser
Open Google Chrome or Microsoft Edge and navigate to:
```text
http://localhost:3000
```

---

## 2. Demonstrating User Authentication & Data Isolation

### What to Explain to Faculty:
> *"We implemented a private multi-user authentication system. Every customer has their own private account. User passwords are protected using PBKDF2 cryptographic hashing with salt, and sessions use secure 64-character tokens. Most importantly, a user can only view their own private bookings, guaranteeing data isolation."*

### Step-by-Step Demo Flow:
1. **Show the Top Navigation Bar**:
   - Point out the **"Sign In"** button on the top right.
2. **Click "Sign In"**:
   - A modal opens with 3 tabs: `Sign In`, `Create Account`, and `Admin Access`.
3. **Register a New Account**:
   - Click the **"Create Account"** tab.
   - Enter:
     - **Name**: `Faculty Evaluator`
     - **Email**: `evaluator@example.com`
     - **Mobile**: `9876543210`
     - **Password**: `Test@12345`
   - Click **"Create Account →"**.
4. **Observe the Instant Login**:
   - A green toast appears: *"Account created successfully!"*.
   - The top bar displays an avatar pill: `[F] Faculty Evaluator (👤 Customer)` with a sign-out button.
5. **Demonstrate Data Isolation**:
   - Scroll down to the **"My Bookings"** section.
   - It displays: *"No bookings found for Faculty Evaluator. Book your first show from the 2026 Movies section!"*
   - Explain to faculty: *"Even though other users have made bookings in the system, this new user cannot see anyone else's tickets."*

---

## 3. End-to-End Ticket Booking Demonstration

### Step-by-Step Demo Flow:

#### Step 1: Browse 2026 Movies Catalogue
- Scroll to the **"2026 Movies"** section.
- Show the 4 upcoming titles:
  - *Spider-Man: Brand New Day* (IMAX 3D)
  - *Coolie* (Dolby Atmos 2D)
  - *The Odyssey* (Laser 2D)
  - *Avengers: Secret Wars* (4DX 3D)
- Click **"View Shows →"** on any movie card (e.g. *Coolie*).

#### Step 2: Date & Showtime Selection
- The page smoothly scrolls to the calendar and showtimes.
- Demonstrate clicking different dates in the interactive calendar (e.g. today's date).
- Click **"Select Seats (₹220)"** on an afternoon or evening show.

#### Step 3: Interactive Visual Seat Map & 5-Minute Hold Timer
- Explain: *"This is a 120-seat interactive auditorium (Rows A to J, 12 seats across, with a central aisle)."*
- Click **2 seats** (e.g. `E5`, `E6`).
- Notice the live seat counter and subtotal update to `₹440`.
- Click **"Continue to payment →"**.
- Explain the **Concurrency Seat Hold**: *"The system immediately locks these seats on the server and starts a 5-minute reservation timer so nobody else can take them while we complete checkout."*

#### Step 4: BookMyShow-Style Snacks Steppers
- Point out the left column:
  - Explain: *"We replaced traditional HTML checkboxes with BookMyShow-style product cards with quantity steppers."*
- Click `[+]` on **Buttered Popcorn** (quantity becomes `2`).
- Click `[+]` on **Chilled Pepsi** (quantity becomes `1`).
- Watch the **Sticky Order Summary** on the right update in real-time:
  - *Selected Seats (2): ₹440*
  - *Food & Beverages: ₹390 (2x Buttered Popcorn, 1x Pepsi Chill)*
  - *Amount Payable: ₹830*

#### Step 5: RuPay & UPI Payment Gateway
- In the Customer Details form:
  - Name: `Faculty Evaluator`
  - Email: Enter your real email address (e.g. `your-email@gmail.com`) to receive the live ticket.
  - Mobile: `9876543210`
- Show the **Payment Gateway Selection**:
  - Switch between **"RuPay UPI & QR"** and **"Debit / Credit Card"**.
  - Show the **UPI App selector** (BHIM, Google Pay, PhonePe, Paytm) and quick VPA chips (`@upi`, `@okhdfcbank`, `@paytm`).
  - Click the **"Scan RuPay QR"** tab to show the RuPay QR frame with the live countdown timer and NPCI verified badge.

#### Step 6: Instant Payment & Ticket Confirmation Pass
- Click **"Pay ₹830 via RuPay Secure"**.
- The page transitions to the **Confirmation Pass View**:
  1. **Movie Poster & Show Details**: *Coolie (Screen 4 · Dolby Atmos 2D)*.
  2. **Seat Labels**: `E5, E6`.
  3. **Unique Booking Code**: `NC-2026-XXXX`.
  4. **Scannable QR Code**: High-contrast QR containing ticket payload.
  5. **Honest Email Status Badge**: Displays `✓ Digital Pass Delivered to your-email@gmail.com`.

#### Step 7: Live Email Verification
- Open your Gmail inbox in another tab on the projector/screen.
- Show the received email from **Nehru Cinema**:
  - Contains movie artwork, screening time, customer details, itemized snacks, and scannable barcode.

#### Step 8: Action Buttons & Print / PDF Preview
- Click **"🖨️ Download PDF / Print"**:
  - Demonstrates the dedicated `@media print` print-preview dialog, formatting the ticket pass for printing or saving as a clean PDF.
- Click **"🎬 Book Another Movie"**:
  - Demonstrates that the state, timer, and selected seats are completely and cleanly reset, allowing another ticket to be booked immediately without errors.

---

## 4. Demonstrating Customer "My Bookings" Portal

1. Scroll to the **"My Account / Confirmed Tickets"** section.
2. The newly booked ticket is now listed under the user's private history.
3. Show the ticket details:
   - Movie Title, Date, Showtime, Screen, Seats, Total Paid, and Payment Reference.
4. Show the **"Cancel"** action button:
   - Cancelling a ticket immediately releases the seats back to `AVAILABLE` status.

---

## 5. Demonstrating "The Nehru Experience" Luxury Showcase

1. Scroll to the **"The Nehru Experience"** section (`#experience`).
2. Show the **Luxury Dark Design System**:
   - **Hero Banner**: *"Experience premium cinema like never before."* with highlight tags.
   - **Statistics Counters Bar**: Scroll into view to show the counting numbers animating up:
     - `120` Luxury Seats
     - `4K` Laser Projection
     - `Dolby` Atmos Sound
     - `100%` Air Conditioned
   - **Four Feature Cards**: Hover over each glassmorphic card (*Recliners, Dolby Atmos, Fresh Snacks, 4K Laser*) to demonstrate the lift-on-hover micro-animation.
   - **Architectural Mosaic Gallery**: Show the asymmetric grid with hover-zoom on the Main Auditorium and Grand Lobby.
   - **Gourmet Refreshments Showcase**: Product cards for Popcorn, Pepsi, Nachos, and Momos.

---

## 6. Demonstrating the Executive Admin Dashboard

### Step 1: Accessing the Admin Portal
1. In the top navigation bar, click **"Admin"** (or click **"Sign In"** $\rightarrow$ **"Admin Access"**).
2. Enter the official Admin credentials:
   - **Email**: `admin@nehrucinema.com`
   - **Password**: `Admin@12345`
3. Click **"Sign In →"**.

### Step 2: What to Show the Faculty in the Admin Dashboard

| Admin Dashboard Section | What to Point Out to Faculty |
| :--- | :--- |
| **KPI Metrics Cards** | Total Gross Revenue (INR), Ticket vs Snack revenue breakdown, Total Tickets Sold, Total Active Bookings, and Total Registered Users. |
| **Movie Revenue & Occupancy Table** | Detailed per-movie financial performance: Shows count, Tickets sold, visual **Occupancy Bar (%)**, Ticket Revenue, Snack Revenue, and Total Gross Earnings. |
| **Registered Users Ledger** | Complete table of all user accounts: Name, Email, Phone, Role (`admin` vs `user`), Total Bookings Made, Total Amount Spent, and Joined Date. |
| **Master Bookings Audit Log** | Master database table showing every transaction with Customer info, Show details, Seat numbers, Amount, Payment Ref, and real **Email Status Badges** (`Sent ✔` vs `Failed ❌`). |
| **Email Live Retry Button (`↻ Retry`)** | If an email delivery ever failed due to network issues, clicking `↻ Retry` re-dispatches the ticket email directly from the admin panel! |
| **Export Bookings CSV** | Click **"Export CSV"** to download `bookings.csv` containing the entire booking ledger for accounting. |

---

## 7. Live Faculty Demonstration Checklist

Use this checklist during your viva presentation:

```text
[ ] 1. Platform starts with a single terminal command ('node server.js').
[ ] 2. User registration with cryptographic password hashing.
[ ] 3. Private session authentication with data isolation between users.
[ ] 4. 2026 Upcoming Movie Catalogue with format & genre metadata.
[ ] 5. 60-day interactive calendar & multi-showtime scheduling.
[ ] 6. 120-seat interactive visual auditorium with row/aisle layout.
[ ] 7. Real-time concurrency seat hold with a 5-minute countdown timer.
[ ] 8. BookMyShow-style snack product cards with [-] [+] quantity steppers.
[ ] 9. Dual-mode RuPay & UPI checkout with QR code & card visual.
[ ] 10. Instant booking confirmation with scannable admission QR pass.
[ ] 11. Real email ticket delivered to customer's Gmail inbox.
[ ] 12. Honest delivery status reporting in UI.
[ ] 13. Download PDF / Print-friendly stylesheet formatting.
[ ] 14. "Book Another Movie" seamless state reset.
[ ] 15. Customer "My Bookings" portal with private history & cancellation.
[ ] 16. "The Nehru Experience" luxury section with animated counters.
[ ] 17. Executive Admin Dashboard with financial KPIs & occupancy graphs.
[ ] 18. Master bookings ledger with live email retry (↻) & CSV export.
```

---

## 8. Key Technical & Architectural Highlights

When asked: *"What makes this project technically sound?"*, mention these points:

1. **Modular Architecture & Zero Framework Bloat**:
   - The entire backend is structured with clean modular separation (`routes/`, `middleware/`, `services/`, `db/`, `config/`), written in standard Node.js without heavy frameworks.
2. **Pluggable Dual-Provider Notification Architecture**:
   - Implements the **Strategy Pattern** via `EmailProvider`, `SmtpProvider` (Gmail), and `ResendProvider` coordinated by `NotificationService`. Switching providers requires changing only one `.env` variable without code alterations.
3. **Robust Security & Defensive Engineering**:
   - Passwords hashed using PBKDF2 with 10,000 iterations and unique random salts.
   - Sliding-window rate limiters on sensitive endpoints (login, seat holds).
   - XSS sanitization and security HTTP headers (`nosniff`, `SAMEORIGIN`).
4. **Concurrency Safety & Atomic Persistence**:
   - In-memory Map indexes (`showsById`, `usersByEmail`, `sessionsByToken`) ensure $O(1)$ fast lookups, while background holds and seats are checked atomically before payment confirmation to prevent double bookings.

---

## 9. Transparent Project Limitations

Being honest about project boundaries shows technical maturity:

1. **Mock Payment Gateway**:
   - The payment gateway simulates real Indian RuPay/UPI protocols and NPCI verification for academic safety without charging real bank accounts.
2. **Local In-Memory JSON Database**:
   - Data persists to `data/db.json` with in-memory caching. In a large-scale production deployment, this would be upgraded to SQLite or PostgreSQL.
3. **Email Configuration Dependency**:
   - Real email delivery requires a valid Gmail App Password or Resend API key in `.env`.

---

## 10. Future Scope & Production Roadmap

When asked: *"How would you take this project to enterprise production?"*:

1. **Database Tier**: Migrate from JSON to **SQLite / PostgreSQL** using an ORM like Prisma or Knex.
2. **Live Payment Webhooks**: Integrate **Razorpay, Stripe, or Cashfree** webhooks for automated reconciliation.
3. **Omnichannel Notifications**: Extend `NotificationService` with **Twilio (SMS)** and **Gupshup / Meta Cloud API (WhatsApp)**.
4. **Real-Time WebSocket Seat Sync**: Implement WebSockets for instant seat updates across multiple concurrent devices.
5. **AI Recommendation Engine**: Movie suggestions based on user viewing history and genre preferences.

---

**Prepared for Academic Viva & Project Presentation.**
