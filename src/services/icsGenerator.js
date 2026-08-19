/**
 * Generates a standards-compliant iCalendar (.ics) file
 * that can be imported into Google Calendar, Apple Calendar, Outlook,
 * and other calendar applications.
 */
function generateIcsCalendar(booking, show) {
  const formatIcsDate = (dateStr, timeStr) => {
    // dateStr: YYYY-MM-DD, timeStr: HH:MM
    const [y, m, d] = dateStr.split('-').map(Number);
    const [hour, min] = timeStr.split(':').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d, hour, min, 0));
    return dt.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  };

  const formatIcsEndDate = (dateStr, timeStr) => {
    const [y, m, d] = dateStr.split('-').map(Number);
    const [hour, min] = timeStr.split(':').map(Number);
    // Approximate 2h 45m duration
    const dt = new Date(Date.UTC(y, m - 1, d, hour + 2, min + 45, 0));
    return dt.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  };

  const dtStart = formatIcsDate(show.date, show.time);
  const dtEnd = formatIcsEndDate(show.date, show.time);
  const dtStamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const uid = `NC-${booking.bookingCode}-${Date.now()}@nehrucinema.com`;

  const summary = `🎬 Movie: ${show.title} - Nehru Cinema`;
  const location = `Nehru Cinema, ${show.screen || 'Main Screen'}, Kerala`;
  const description = `Your movie tickets for ${show.title} at Nehru Cinema.\\n\\n` +
    `Booking ID: ${booking.bookingCode}\\n` +
    `Seats: ${booking.seats.join(', ')}\\n` +
    `Screen: ${show.screen} (${show.format})\\n` +
    `Showtime: ${show.time}, ${show.date}\\n` +
    `Customer: ${booking.customer.name}\\n` +
    `Payment Ref: ${booking.paymentRef}\\n\\n` +
    `Please arrive 10 minutes before showtime. Snacks and beverages are available inside.`;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Nehru Cinema//Ticket Booking System//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${summary}`,
    `LOCATION:${location}`,
    `DESCRIPTION:${description}`,
    'STATUS:CONFIRMED',
    'BEGIN:VALARM',
    'TRIGGER:-PT30M',
    'ACTION:DISPLAY',
    `DESCRIPTION:Reminder: Movie ${show.title} starts in 30 minutes!`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');
}

module.exports = { generateIcsCalendar };
