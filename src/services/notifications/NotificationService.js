const CONFIG = require('../../config');
const ResendProvider = require('./ResendProvider');
const SmtpProvider = require('./SmtpProvider');
const { generateTicketEmail } = require('../emailTemplate');

/**
 * NotificationService
 * Orchestrates multi-channel notifications (Email, and future WhatsApp/SMS).
 * Automatically selects the configured email provider (Resend vs SMTP).
 */
class NotificationService {
  constructor() {
    this.resendProvider = new ResendProvider();
    this.smtpProvider = new SmtpProvider();
  }

  getActiveEmailProvider() {
    const selected = CONFIG.EMAIL.PROVIDER;
    if (selected === 'smtp') {
      return this.smtpProvider;
    }
    return this.resendProvider;
  }

  getProviderStatus() {
    const active = this.getActiveEmailProvider();
    return {
      activeProvider: active.name,
      isConfigured: active.isConfigured(),
      resendReady: this.resendProvider.isConfigured(),
      smtpReady: this.smtpProvider.isConfigured()
    };
  }

  /**
   * Dispatches real booking confirmation email.
   * Ensures non-blocking execution and returns structured delivery logs.
   */
  async sendBookingConfirmation(booking, show) {
    const targetEmail = String(booking.customer?.email || '').trim();
    if (!targetEmail || !targetEmail.includes('@')) {
      return {
        status: 'FAILED',
        error: 'No valid recipient email address provided.'
      };
    }

    try {
      const emailContent = await generateTicketEmail(booking, show);
      const provider = this.getActiveEmailProvider();

      const result = await provider.sendEmail({
        to: targetEmail,
        subject: emailContent.subject,
        html: emailContent.html,
        text: emailContent.text
      });

      return {
        ...result,
        dispatchedAt: Date.now(),
        subject: emailContent.subject
      };
    } catch (err) {
      return {
        status: 'FAILED',
        provider: CONFIG.EMAIL.PROVIDER,
        error: err.message || 'Unexpected error during email dispatch.',
        dispatchedAt: Date.now()
      };
    }
  }
}

const notificationService = new NotificationService();
module.exports = notificationService;
