const API_BASE =
  import.meta?.env?.VITE_API_URL ||
  "https://hotel-backend-lemon-nine.vercel.app/api/v1";

const getAuthHeaders = () => {
  const token =
    localStorage.getItem("accessToken") ||
    localStorage.getItem("token") ||
    sessionStorage.getItem("accessToken");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

async function sendStatusAttempt(url, method, body, headers) {
  const res = await fetch(url, {
    method,
    headers,
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  return { res, json };
}

export const bookingApi = {
  async listBookings(params = "limit=100") {
    const query =
      typeof params === "string"
        ? params
        : new URLSearchParams({ limit: "100", ...params }).toString();
    const res = await fetch(`${API_BASE}/bookings?${query}`, {
      headers: getAuthHeaders(),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json?.success === false) {
      throw new Error(json?.message || "Failed to load bookings");
    }
    return json;
  },

  async listMyBookings() {
    const headers = getAuthHeaders();
    const endpoints = [
      `${API_BASE}/bookings/my`,
      `${API_BASE}/bookings/me`,
      `${API_BASE}/my-bookings`,
      `${API_BASE}/bookings?mine=true`,
      `${API_BASE}/bookings?limit=100`,
    ];

    for (const url of endpoints) {
      try {
        const res = await fetch(url, { headers });
        if (!res.ok) continue;
        const json = await res.json().catch(() => null);
        if (json && json?.success !== false) return json;
      } catch {
        // try next
      }
    }
    return { data: [] };
  },

  async getSingleBooking(bookingId) {
    const res = await fetch(`${API_BASE}/bookings/${bookingId}`, {
      headers: getAuthHeaders(),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json?.success === false) {
      throw new Error(json?.message || "Failed to load booking details");
    }
    return json?.data ?? json;
  },

  async createBooking(payload) {
    const res = await fetch(`${API_BASE}/bookings`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json?.success === false) {
      throw new Error(json?.message || "Failed to create booking");
    }
    return json?.data ?? json;
  },

  async updateBookingStatus(bookingId, payload) {
    const headers = getAuthHeaders();
    const statusUpper = String(payload?.status || "").toUpperCase();
    const isReject = statusUpper === "REJECTED" || statusUpper === "CANCELLED";

    const bodies = isReject
      ? [
          { status: "REJECTED", reason: payload?.reason || undefined },
          { status: "CANCELLED", reason: payload?.reason || undefined },
          { status: "REJECTED", rejectionReason: payload?.reason || undefined },
          { status: "CANCELLED", cancelReason: payload?.reason || undefined },
        ]
      : [payload];

    const urls = [
      { url: `${API_BASE}/bookings/${bookingId}/status`, method: "PATCH" },
      { url: `${API_BASE}/bookings/${bookingId}`, method: "PATCH" },
      ...(isReject
        ? [
            { url: `${API_BASE}/bookings/${bookingId}/reject`, method: "PATCH" },
            { url: `${API_BASE}/bookings/${bookingId}/reject`, method: "POST" },
            { url: `${API_BASE}/bookings/${bookingId}/cancel`, method: "PATCH" },
          ]
        : []),
    ];

    let lastError = null;

    for (const ep of urls) {
      for (const body of bodies) {
        const { res, json } = await sendStatusAttempt(
          ep.url,
          ep.method,
          body,
          headers
        );
        const msg = String(json?.message || "");

        if (res.ok && json?.success !== false) {
          return json?.data ?? json;
        }

        if (res.status === 404 || res.status === 405) {
          lastError = new Error(msg || `Endpoint not found (${ep.url})`);
          break;
        }
        if (res.status === 400 || res.status === 422) {
          lastError = new Error(msg || "Invalid status payload");
          continue;
        }

        throw new Error(msg || `Status update failed (${res.status})`);
      }
    }

    throw lastError || new Error("Could not update booking status");
  },
};
