import { apiClient } from "../lib/apiClient.js";
import { API_PATHS } from "../config/api.js";

/* ========================================
   HELPERS
   ======================================== */

// apiClient already handles base URL, cookies, headers and HTTP errors.
// This only fails when the backend responds 200 but `success: false`.
function assertSuccess(res) {
  if (!res?.success) {
    throw new Error(res?.message || "Operation failed");
  }
  return res;
}

/* ========================================
   COUPON STATISTICS
   ======================================== */

export async function getCouponStats() {
  const res = assertSuccess(
    await apiClient.get(`${API_PATHS.PAYMENT}/coupons/stats`),
  );
  return res.data;
}

/* ========================================
   PUBLIC COUPON APIS
   ======================================== */

export async function validateCoupon(code, planId) {
  const res = assertSuccess(
    await apiClient.post(`${API_PATHS.PAYMENT}/coupons/validate`, {
      code,
      plan_id: planId,
    }),
  );
  // validate endpoint returns { coupon, pricing } at the top level
  return { coupon: res.coupon, pricing: res.pricing };
}

/* ========================================
   ADMIN COUPON MANAGEMENT
   ======================================== */

export async function createCoupon(couponData) {
  const res = assertSuccess(
    await apiClient.post(`${API_PATHS.PAYMENT}/coupons`, couponData),
  );
  return res.data; // { id, code }
}

export async function listCoupons(page = 1, limit = 20) {
  const params = new URLSearchParams({
    page: page.toString(),
    limit: limit.toString(),
  });

  const res = assertSuccess(
    await apiClient.get(`${API_PATHS.PAYMENT}/coupons?${params.toString()}`),
  );

  // FIX: backend nests everything under `data`
  return {
    coupons: res.data?.coupons || [],
    pagination: res.data?.pagination || {
      page,
      limit,
      total: 0,
      total_pages: 1,
    },
  };
}

export async function updateCoupon(id, updates) {
  const res = assertSuccess(
    await apiClient.patch(`${API_PATHS.PAYMENT}/coupons/${id}`, updates),
  );
  return res.data; // { id }
}

export async function deleteCoupon(id) {
  return assertSuccess(
    await apiClient.delete(`${API_PATHS.PAYMENT}/coupons/${id}`),
  );
}
