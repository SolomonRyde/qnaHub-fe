import { apiClient } from "../lib/apiClient.js";
import { API_PATHS } from "../config/api.js";

/* ========================================
   HELPERS
   ======================================== */

// apiClient already handles base URL, cookies, headers and HTTP errors.
// This only keeps the old behaviour of failing when the backend
// responds with 200 but `success: false`.
function assertSuccess(data) {
  if (!data?.success) {
    throw new Error(data?.message || "Operation failed");
  }
  return data;
}

/* ========================================
   ADMIN REFUND APIS
   ======================================== */

/**
 * Create a refund for a payment
 * @param {Object} refundData - Refund details
 * @param {number} refundData.payment_id - Payment ID to refund
 * @param {number} refundData.amount - Refund amount
 * @param {string} refundData.reason - Reason for refund
 * @returns {Promise<Object>} Created refund details
 */
export async function createRefund({ payment_id, amount, reason }) {
  const data = assertSuccess(
    await apiClient.post(`${API_PATHS.ADMIN}/refunds`, {
      payment_id,
      amount,
      reason,
    }),
  );
  return data.data; // Unwrap to get the actual refund object
}

/**
 * List all refunds with pagination and optional status filter
 * @param {number} page - Page number (default: 1)
 * @param {number} limit - Items per page (default: 20)
 * @param {string|null} status - Optional status filter ('pending' | 'processed' | 'failed')
 * @returns {Promise<Object>} Refunds list with pagination metadata
 */
export async function listRefunds(page = 1, limit = 20, status = null) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (status) {
    params.set("status", status);
  }

  const data = assertSuccess(
    await apiClient.get(`${API_PATHS.ADMIN}/refunds?${params.toString()}`),
  );
  return data;
}