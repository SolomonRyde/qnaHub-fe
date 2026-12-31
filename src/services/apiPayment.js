import { apiClient } from "../lib/apiClient.js";
import { API_PATHS, buildApiUrl } from "../config/api.js";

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
   PUBLIC APIS
   ======================================== */

/**
 * Get all available subscription plans
 * @returns {Promise<Array>} Array of plan objects
 */
export async function getPlans() {
  const data = assertSuccess(await apiClient.get(`${API_PATHS.PAYMENT}/plans`));
  return data.plans;
}

/* ========================================
   PAYMENT APIS (Authenticated Users)
   ======================================== */

/**
 * Create order for subscription purchase
 * @param {number} planId - Plan ID to purchase
 * @param {string} couponCode - Optional coupon code
 * @returns {Promise<Object>} Order details with razorpay_order_id
 */
export async function createOrder(planId, couponCode = null) {
  const data = assertSuccess(
    await apiClient.post(`${API_PATHS.PAYMENT}/orders`, {
      plan_id: planId,
      ...(couponCode && { coupon_code: couponCode }),
    }),
  );
  return data.order;
}

/**
 * Verify payment after Razorpay checkout
 * @param {Object} paymentData - Razorpay payment response
 * @returns {Promise<Object>} Verification result
 */
export async function verifyPayment(paymentData) {
  return assertSuccess(
    await apiClient.post(`${API_PATHS.PAYMENT}/verify`, paymentData),
  );
}

/**
 * Get user's invoices
 * @returns {Promise<Array>} Array of invoice objects
 */
export async function getInvoices() {
  const res = assertSuccess(
    await apiClient.get(`${API_PATHS.PAYMENT}/invoices`),
  );

  return res.data.invoices;
}

/**
 * Download invoice as PDF
 * @param {number} invoiceId - Invoice ID to download
 * @returns {Promise<Blob>} PDF file blob
 */
export async function downloadInvoice(invoiceId) {
  const response = await fetch(
    buildApiUrl(`${API_PATHS.PAYMENT}/invoices/${invoiceId}/pdf`),
    { method: "GET", credentials: "include" },
  );

  if (!response.ok) {
    throw new Error("Failed to download invoice");
  }

  const type = response.headers.get("content-type") || "";
  if (!type.includes("application/pdf")) {
    throw new Error("Server did not return a PDF");
  }

  return response.blob();
}

/**
 * Preview upgrade plan details and pricing
 * @param {number} newPlanId - New plan ID to upgrade to
 * @returns {Promise<Object>} Upgrade preview details
 */
export async function previewUpgrade(newPlanId) {
  const params = new URLSearchParams({ new_plan_id: newPlanId.toString() });
  const data = assertSuccess(
    await apiClient.get(`${API_PATHS.PAYMENT}/upgrade/preview?${params.toString()}`)
  );
  return data.data;
}

/**
 * Create order for plan upgrade
 * @param {number} newPlanId - New plan ID to upgrade to
 * @returns {Promise<Object>} Order details with razorpay_order_id
 */
export async function createUpgradeOrder(newPlanId) {
  const data = assertSuccess(
    await apiClient.post(`${API_PATHS.PAYMENT}/upgrade`, {
      new_plan_id: newPlanId,
    })
  );
  return data.order;
}

/**
 * Verify upgrade payment after Razorpay checkout
 * @param {Object} paymentData - Razorpay payment response
 * @returns {Promise<Object>} Verification result
 */
export async function verifyUpgrade(paymentData) {
  return assertSuccess(
    await apiClient.post(`${API_PATHS.PAYMENT}/upgrade/verify`, paymentData)
  );
}

/* ========================================
   ADMIN PAYMENT MANAGEMENT
   ======================================== */

/**
 * Get all payments (admin only)
 * @param {number} page - Page number
 * @param {number} limit - Items per page
 * @param {string} status - Optional status filter
 * @returns {Promise<Object>} Payments list with pagination
 */
export async function getPayments(page = 1, limit = 20, status = null) {
  const params = new URLSearchParams({ page: page.toString(), limit: limit.toString() });
  if (status) {
    params.append('status', status);
  }

  const data = assertSuccess(
    await apiClient.get(`${API_PATHS.ADMIN}/payments?${params.toString()}`)
  );

  return {
    payments: data.payments || [],
    pagination: data.pagination || {}
  };
}

/**
 * Get all subscriptions (admin only)
 * @param {number} page - Page number
 * @param {number} limit - Items per page
 * @param {string} status - Optional status filter
 * @param {string} search - Optional search term
 * @returns {Promise<Object>} Subscriptions list with pagination
 */
export async function getSubscriptions(page = 1, limit = 20, status = null, search = null) {
  const params = new URLSearchParams({ page: page.toString(), limit: limit.toString() });
  if (status) {
    params.append('status', status);
  }
  if (search) {
    params.append('search', search);
  }

  const data = assertSuccess(
    await apiClient.get(`${API_PATHS.ADMIN}/subscriptions?${params.toString()}`)
  );

  return {
    subscriptions: data.subscriptions || [],
    pagination: data.pagination || {}
  };
}

/**
 * Get all orders (admin only)
 * @param {number} page - Page number
 * @param {number} limit - Items per page
 * @param {string} status - Optional status filter
 * @param {string} search - Optional search term
 * @returns {Promise<Object>} Orders list with pagination
 */
export async function getOrders(page = 1, limit = 20, status = null, search = null) {
  const params = new URLSearchParams({ page: page.toString(), limit: limit.toString() });
  if (status) {
    params.append('status', status);
  }
  if (search) {
    params.append('search', search);
  }

  const data = assertSuccess(
    await apiClient.get(`${API_PATHS.ADMIN}/orders?${params.toString()}`)
  );

  return {
    orders: data.orders || [],
    pagination: data.pagination || {}
  };
}

/**
 * Get all Razorpay webhook events (admin only)
 * @param {number} page - Page number
 * @param {number} limit - Items per page
 * @param {string|null} status - Optional status filter ('received'|'processed'|'failed')
 * @param {string|null} eventType - Optional Razorpay event type filter
 * @param {string|null} search - Optional search term
 * @returns {Promise<Object>} Webhook events list with stats, eventTypes, and pagination
 */
export async function getWebhookEvents(
  page = 1,
  limit = 10,
  status = null,
  eventType = null,
  search = null
) {
  const params = new URLSearchParams({
    page: page.toString(),
    limit: limit.toString(),
  });
  if (status) {
    params.append("status", status);
  }
  if (eventType) {
    params.append("event_type", eventType);
  }
  if (search) {
    params.append("search", search);
  }

  const data = assertSuccess(
    await apiClient.get(`${API_PATHS.ADMIN}/webhook-events?${params.toString()}`)
  );

  return {
    events: data.events || [],
    stats: data.stats || { total: 0, processed: 0, received: 0, failed: 0 },
    eventTypes: data.eventTypes || [],
    pagination: data.pagination || {},
  };
}

/**
 * Get single webhook event details including signature and payload (admin only)
 * @param {number} id - Webhook event DB ID
 * @returns {Promise<Object>} Webhook event details
 */
export async function getWebhookEventById(id) {
  const data = assertSuccess(
    await apiClient.get(`${API_PATHS.ADMIN}/webhook-events/${id}`)
  );
  return data.event;
}
