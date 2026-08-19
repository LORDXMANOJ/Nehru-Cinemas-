const nodemailer = require('nodemailer');
const EmailProvider = require('./EmailProvider');
const CONFIG = require('../../config');

/**
 * SMTP Email Provider (Gmail / Brevo / SendGrid / Custom SMTP)
 * Uses Nodemailer for reliable transport.
 */
class SmtpProvider extends EmailProvider {
  constructor() {
    super();
    this.name = 'smtp';
    this.transporter = null;
    this.initTransporter();
  }

  initTransporter() {
    const { HOST, PORT, SECURE, USER, PASS } = CONFIG.EMAIL.SMTP;
    if (HOST && USER && PASS) {
      try {
        this.transporter = nodemailer.createTransport({
          host: HOST,
          port: PORT,
          secure: SECURE,
          auth: {
            user: USER,
            pass: PASS
          }
        });
      } catch (err) {
        console.error('Failed to initialize SMTP transporter:', err);
      }
    }
  }

  isConfigured() {
    return Boolean(CONFIG.EMAIL.SMTP.HOST && CONFIG.EMAIL.SMTP.USER && CONFIG.EMAIL.SMTP.PASS);
  }

  async sendEmail({ to, subject, html, text, from }) {
    if (!this.isConfigured()) {
      return {
        status: 'FAILED',
        provider: this.name,
        error: 'SMTP credentials missing in .env (SMTP_HOST, SMTP_USER, SMTP_PASS).'
      };
    }

    if (!this.transporter) {
      this.initTransporter();
    }

    try {
      const info = await this.transporter.sendMail({
        from: from || CONFIG.EMAIL.FROM || `Nehru Cinema <${CONFIG.EMAIL.SMTP.USER}>`,
        to,
        subject,
        html,
        text
      });

      return {
        status: 'SENT',
        provider: this.name,
        messageId: info.messageId || '',
        recipient: to
      };
    } catch (err) {
      return {
        status: 'FAILED',
        provider: this.name,
        error: err.message || 'SMTP sending failed.'
      };
    }
  }
}

module.exports = SmtpProvider;
