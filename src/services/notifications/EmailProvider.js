/**
 * Abstract Base Class for Email Providers
 * Ensures all concrete adapters adhere to the same contract.
 */
class EmailProvider {
  /**
   * @param {Object} options - { to, subject, html, text, from }
   * @returns {Promise<{ status: 'SENT' | 'FAILED', provider: string, messageId?: string, error?: string }>}
   */
  async sendEmail(options) {
    throw new Error('Method sendEmail() must be implemented by concrete subclass.');
  }

  /**
   * Returns whether the provider has the minimum required credentials configured.
   */
  isConfigured() {
    return false;
  }
}

module.exports = EmailProvider;
