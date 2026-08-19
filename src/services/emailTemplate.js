const QRCode = require('qrcode');
const CONFIG = require('../config');

// Escape HTML characters to prevent XSS injection in emails
function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Builds rich human-readable QR code payload for ticket scanning.
 */
function buildQrText(booking, show) {
  return [
    `🎬 NEHRU CINEMA - DIGITAL TICKET`,
    `Booking ID : ${booking.bookingCode}`,
    `Movie      : ${show?.title || 'Main Screen'}`,
    `Date & Time: ${show?.date} at ${show?.time}`,
    `Screen     : ${show?.screen || 'Screen 1'} (${show?.format || '2D'})`,
    `Seats      : ${booking.seats.join(', ')}`,
    `Customer   : ${booking.customer.name}`,
    `Total Paid : ₹${booking.amount} (${booking.paymentMethod.toUpperCase()})`,
    `Payment Ref: ${booking.paymentRef}`,
    `Status     : CONFIRMED`
  ].join('\n');
}

/**
 * Generates high-polish cinema ticket HTML & plain text version.
 */
async function generateTicketEmail(booking, show) {
  const qrDataText = buildQrText(booking, show);
  let qrCodeDataUrl = '';
  try {
    qrCodeDataUrl = await QRCode.toDataURL(qrDataText, {
      width: 180,
      margin: 1,
      color: {
        dark: '#000000',
        light: '#ffffff'
      }
    });
  } catch (err) {
    console.error('QR Code generation error:', err);
  }

  let snackList = 'None';
  if (booking.snackList && booking.snackList.length) {
    snackList = booking.snackList.map(s => `${s.qty}x ${s.name}`).join(', ');
  } else if (booking.snacks && typeof booking.snacks === 'object') {
    const list = [];
    for (const [id, qty] of Object.entries(booking.snacks)) {
      if (qty > 0 && CONFIG.SNACKS[id]) list.push(`${qty}x ${CONFIG.SNACKS[id].name}`);
    }
    if (list.length) snackList = list.join(', ');
  }

  const customerName = escapeHtml(booking.customer.name);
  const movieTitle = escapeHtml(show?.title || 'Nehru Cinema');
  const moviePoster = show?.poster || 'https://images.unsplash.com/photo-1635805737707-575885ab0820?auto=format&fit=crop&w=800&q=80';
  const showDate = escapeHtml(show?.date);
  const showTime = escapeHtml(show?.time);
  const showScreen = escapeHtml(show?.screen || 'Screen 1');
  const showFormat = escapeHtml(show?.format || 'Dolby 2D');
  const seatsList = escapeHtml(booking.seats.join(', '));
  const bookingCode = escapeHtml(booking.bookingCode);
  const paymentRef = escapeHtml(booking.paymentRef);
  const totalAmount = booking.amount;
  const bookingTime = new Date(booking.paidAt || Date.now()).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short'
  });

  const subject = `🎬 Your Nehru Cinema Ticket – ${movieTitle} (${showTime})`;

  const text = `
🎬 NEHRU CINEMA - BOOKING CONFIRMATION
=======================================
Hi ${customerName}, your booking is confirmed!

Booking ID   : ${bookingCode}
Movie        : ${movieTitle}
Showtime     : ${showDate} at ${showTime}
Screen       : ${showScreen} (${showFormat})
Seats        : ${seatsList}
Snacks       : ${snackList}
Total Paid   : ₹${totalAmount}
Payment Ref  : ${paymentRef}
Booked On    : ${bookingTime}

Please arrive 10 minutes prior to showtime.
Enjoy your movie at Nehru Cinema!
`.trim();

  const html = `
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${subject}</title>
</head>
<body style="margin:0; padding:20px 0; background-color:#0b0b0d; font-family:'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color:#ffffff;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color:#0b0b0d;">
    <tr>
      <td align="center">
        <!-- Main Container -->
        <table role="presentation" width="600" border="0" cellspacing="0" cellpadding="0" style="max-width:600px; width:100%; background:#141419; border:1px solid #282836; border-radius:20px; overflow:hidden; box-shadow:0 20px 60px rgba(0,0,0,0.6);">
          
          <!-- Cinema Header -->
          <tr>
            <td style="padding:28px 30px; background:linear-gradient(135deg, #e50920 0%, #800511 100%); text-align:center;">
              <h1 style="margin:0; font-size:26px; font-weight:900; letter-spacing:2px; color:#ffffff; text-transform:uppercase;">NEHRU CINEMA</h1>
              <p style="margin:4px 0 0; font-size:11px; letter-spacing:1.5px; color:#ffd3d6; text-transform:uppercase; font-weight:600;">Bringing The World Inside · Kerala</p>
            </td>
          </tr>

          <!-- Confirmation Banner -->
          <tr>
            <td style="padding:24px 30px 10px; text-align:center;">
              <div style="display:inline-block; padding:6px 16px; background:#112a1d; border:1px solid #1f643f; border-radius:30px; color:#61e29a; font-size:12px; font-weight:bold; letter-spacing:0.08em; text-transform:uppercase;">
                ✓ Booking Confirmed &amp; Seats Locked
              </div>
              <h2 style="margin:16px 0 4px; font-size:20px; color:#ffffff;">Hi ${customerName}, your digital movie pass is ready!</h2>
              <p style="margin:0; font-size:13px; color:#9b9997;">Present this digital ticket at the cinema entry gate.</p>
            </td>
          </tr>

          <!-- Movie Poster & Details Card -->
          <tr>
            <td style="padding:20px 30px;">
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background:#1a1a24; border:1px solid #2e2e3e; border-radius:16px; overflow:hidden;">
                <tr>
                  <td width="130" valign="top" style="padding:16px 0 16px 16px;">
                    <img src="${moviePoster}" alt="${movieTitle}" width="120" style="width:120px; height:160px; object-fit:cover; border-radius:12px; display:block; border:1px solid #3d3d52;" />
                  </td>
                  <td valign="top" style="padding:18px 20px;">
                    <span style="font-size:10px; font-weight:800; color:#ffbf59; letter-spacing:1px; text-transform:uppercase;">${showFormat}</span>
                    <h3 style="margin:4px 0 8px; font-size:20px; font-weight:800; color:#ffffff;">${movieTitle}</h3>
                    <p style="margin:0 0 6px; font-size:13px; color:#d0cfcd;">
                      📍 <strong>${showScreen}</strong> · Nehru Cinema
                    </p>
                    <p style="margin:0 0 6px; font-size:13px; color:#d0cfcd;">
                      🗓️ <strong>${showDate}</strong> at <span style="color:#ff5660; font-weight:bold; font-size:15px;">${showTime}</span>
                    </p>
                    <p style="margin:0; font-size:13px; color:#d0cfcd;">
                      🎟️ Seats: <strong style="color:#61e29a; font-size:16px; letter-spacing:1px;">${seatsList}</strong>
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Ticket Ledger Breakdown -->
          <tr>
            <td style="padding:0 30px 20px;">
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background:#16161d; border:1px solid #262633; border-radius:14px; padding:16px 20px; font-size:13px;">
                <tr>
                  <td style="padding:8px 0; color:#8e8b87;">Booking ID</td>
                  <td style="padding:8px 0; text-align:right; font-weight:bold; color:#ff6871; font-family:monospace; font-size:15px;">${bookingCode}</td>
                </tr>
                <tr>
                  <td style="padding:8px 0; color:#8e8b87; border-top:1px solid #232330;">Snacks &amp; Beverages</td>
                  <td style="padding:8px 0; text-align:right; color:#ffffff; border-top:1px solid #232330;">${snackList}</td>
                </tr>
                <tr>
                  <td style="padding:8px 0; color:#8e8b87; border-top:1px solid #232330;">Payment Ref</td>
                  <td style="padding:8px 0; text-align:right; color:#aaa; font-family:monospace; border-top:1px solid #232330;">${paymentRef}</td>
                </tr>
                <tr>
                  <td style="padding:8px 0; color:#8e8b87; border-top:1px solid #232330;">Transaction Time</td>
                  <td style="padding:8px 0; text-align:right; color:#aaa; border-top:1px solid #232330;">${bookingTime}</td>
                </tr>
                <tr>
                  <td style="padding:12px 0 4px; font-size:15px; font-weight:bold; color:#ffffff; border-top:1px solid #2f2f3f;">Total Paid</td>
                  <td style="padding:12px 0 4px; text-align:right; font-size:20px; font-weight:900; color:#61e29a; border-top:1px solid #2f2f3f;">₹${totalAmount}</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Scannable Gate QR Code -->
          ${qrCodeDataUrl ? `
          <tr>
            <td align="center" style="padding:10px 30px 24px;">
              <table role="presentation" border="0" cellspacing="0" cellpadding="0" style="background:#ffffff; border-radius:16px; padding:16px; text-align:center; box-shadow:0 8px 24px rgba(0,0,0,0.4);">
                <tr>
                  <td align="center">
                    <img src="${qrCodeDataUrl}" alt="Scannable Ticket QR Code" width="160" height="160" style="display:block; width:160px; height:160px;" />
                    <p style="margin:8px 0 0; font-size:11px; font-weight:bold; color:#333; letter-spacing:0.06em; text-transform:uppercase;">SCAN AT ADMISSION GATE</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          ` : ''}

          <!-- Cinema Policies & Instructions -->
          <tr>
            <td style="padding:0 30px 24px;">
              <div style="background:#1c1417; border:1px dashed #542228; border-radius:12px; padding:14px 18px; color:#ffb2b7; font-size:12px; line-height:1.5;">
                🍿 <strong>Cinema Policy:</strong> Snacks &amp; beverages purchased at Nehru Cinema are permitted inside. Please arrive 10 minutes before showtime.
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:20px 30px; background:#0e0e12; border-top:1px solid #22222d; text-align:center; color:#777573; font-size:11px; line-height:1.6;">
              <p style="margin:0 0 6px;">Nehru Cinema · Premium 2026 Big Screen Experience</p>
              <p style="margin:0;">This is an automated booking confirmation. Need help? Contact cinema support.</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`.trim();

  return { subject, html, text };
}

module.exports = { generateTicketEmail, buildQrText };
