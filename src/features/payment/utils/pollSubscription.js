import { apiClient } from "../../../lib/apiClient.js";
import { API_PATHS } from "../../../config/api.js";

/**
 * Poll GET /api/v1/payments/subscription until the verified Razorpay webhook
 * updates the user's subscription state (F-32).
 *
 * @param {Object} options
 * @param {(subscription: Object|null, quota: Object|null) => boolean} options.isConfirmed
 * @param {number} [options.intervalMs=2000]
 * @param {number} [options.maxAttempts=15]
 * @param {() => boolean} [options.shouldStop]
 * @returns {Promise<{confirmed: boolean, timedOut?: boolean, subscription?: Object|null, quota?: Object|null}>}
 */
export async function pollSubscriptionUpdate({
  isConfirmed,
  intervalMs = 2000,
  maxAttempts = 15,
  shouldStop = () => false,
}) {
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    if (shouldStop()) {
      return { confirmed: false, aborted: true };
    }

    try {
      const data = await apiClient.get(`${API_PATHS.PAYMENT}/subscription`);
      const subscription = data?.subscription || null;
      const quota = data?.quota || null;

      if (isConfirmed(subscription, quota)) {
        return { confirmed: true, subscription, quota };
      }
    } catch {
      // Transient polling error — keep retrying until timeout
    }

    if (attempt < maxAttempts - 1) {
      await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }
  }

  return { confirmed: false, timedOut: true };
}
