import { API_BASE_URL } from "../config/api.js";

/**
 * Centralized API Client
 *
 * Provides unified HTTP methods for all API calls with:
 * - Automatic base URL handling
 * - Consistent authentication via HTTP-only cookies
 * - Unified error handling
 * - Query string building utilities
 */

/**
 * Build query string from params object
 */
export function buildQueryString(params) {
  if (!params) return "";
  const filtered = Object.entries(params)
    .filter(([_, value]) => value !== null && value !== undefined && value !== "")
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
    .join("&");
  return filtered ? `?${filtered}` : "";
}

/**
 * Unified response handler
 */
async function handleResponse(res) {
  const contentType = res.headers.get("content-type");
  const isJson = contentType && contentType.includes("application/json");

  if (!res.ok) {
    let message = `Request failed with status ${res.status}`;
    let code = null;
    if (isJson) {
      const data = await res.json().catch(() => ({}));
      message = data.message || data.error || message;
      code = data.code || null;
    }

    // Status-specific fallback messages while preserving backend error code & status (F-42)
    let finalMessage = message;
    if (res.status === 401) finalMessage = message || "Session expired. Please log in again.";
    else if (res.status === 403) finalMessage = message || "You do not have permission to perform this action.";
    else if (res.status === 429) finalMessage = message || "Too many requests. Please try again later.";
    else if (res.status === 500) finalMessage = message || "Server error. Please try again.";

    const err = new Error(finalMessage);
    err.status = res.status;
    if (code) err.code = code;
    throw err;
  }

  return isJson ? res.json() : { success: true };
}

/**
 * Core request method
 */
async function request(path, options = {}) {
  // Build full URL
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${API_BASE_URL}${cleanPath}`;

  // Handle headers
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...options.headers,
  };

  // Make request
  const res = await fetch(url, {
    ...options,
    headers,
    credentials: "include", // Always include cookies for authentication
  });

  return handleResponse(res);
}

/**
 * HTTP Methods
 */
export const apiClient = {
  get: (path, options = {}) => request(path, { ...options, method: "GET" }),

  post: (path, body, options = {}) => request(path, {
    ...options,
    method: "POST",
    body: body instanceof FormData ? body : JSON.stringify(body),
  }),

  patch: (path, body, options = {}) => request(path, {
    ...options,
    method: "PATCH",
    body: body instanceof FormData ? body : JSON.stringify(body),
  }),

  put: (path, body, options = {}) => request(path, {
    ...options,
    method: "PUT",
    body: body instanceof FormData ? body : JSON.stringify(body),
  }),

  delete: (path, options = {}) => request(path, { ...options, method: "DELETE" }),
};

export default apiClient;
