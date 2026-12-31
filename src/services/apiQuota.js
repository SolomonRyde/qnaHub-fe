import { apiClient } from "../lib/apiClient.js";
import { API_PATHS } from "../config/api.js";

/* ========================================
   HELPERS
   ======================================== */

function assertSuccess(data) {
  if (!data?.success) {
    throw new Error(data?.message || "Operation failed");
  }
  return data;
}

/* ========================================
   QUOTA APIS (Authenticated Users)
   ======================================== */

/**
 * Get user's subscription details with quota information
 * @returns {Promise<Object>} Subscription and quota data
 */
export async function getSubscriptionWithQuota() {
  const data = assertSuccess(
    await apiClient.get(`${API_PATHS.PAYMENT}/subscription`)
  );
  return {
    subscription: data.subscription,
    quota: data.quota,
  };
}