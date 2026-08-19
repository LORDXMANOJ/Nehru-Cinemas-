const EmailProvider = require('./EmailProvider');
const CONFIG = require('../../config');

/**
 * Resend Email Provider
 * Uses Resend REST API (https://api.resend.com/emails).
 */
class ResendProvider extends EmailProvider {
  constructor() {
    super();
    this.name = 'resend';
    this.apiKey = CONFIG.EMAIL.RESEND_API_KEY;
    this.defaultFrom = CONFIG.EMAIL.FROM || 'Nehru Cinema <onboarding@resend.dev>';
  }

  isConfigured() {
    return Boolean(this.apiKey && this.apiKey.startsWith('re_'));
  }

  async sendEmail({ to, subject, html, text, from }) {
    if (!this.isConfigured()) {
      return {
        status: 'FAILED',
        provider: this.name,
        error: 'Resend API key missing or invalid in .env (RESEND_API_KEY).'
      };
    }

    try {
      const payload = {
        from: from || this.defaultFrom,
        to: Array.isArray(to) ? to : [to],
        subject,
        html,
        text
      };

      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        return {
          status: 'FAILED',
          provider: this.name,
          error: data.message || `Resend API returned HTTP ${response.status}`
        };
      }

      return {
        status: 'SENT',
        provider: this.name,
        messageId: data.id || '',
        recipient: to
      };
    } catch (err) {
      return {
        status: 'FAILED',
        provider: this.name,
        error: err.message || 'Network failure communicating with Resend.'
      };
    }
  }
}

module.exports = ResendProvider;
