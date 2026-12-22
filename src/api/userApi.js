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

export const ROLE_OPTIONS = [
  { value: "GUEST", label: "Guest" },
  { value: "RECEPTIONIST", label: "Receptionist" },
  { value: "HOUSEKEEPING", label: "Housekeeping" },
  { value: "MANAGER", label: "Manager" },
  { value: "ADMIN", label: "Admin" },
];

export const normalizeRole = (raw) => String(raw || "GUEST").toUpperCase();


export const userApi = {
  async listUsers(params = "limit=100") {
    const query =
      typeof params === "string"
        ? params
        : new URLSearchParams({ limit: "100", ...params }).toString();

    const endpoints = [
      `${API_BASE}/users?${query}`,
      `${API_BASE}/admin/users?${query}`,
    ];

    let lastError = null;
    for (const url of endpoints) {
      try {
        const res = await fetch(url, { headers: getAuthHeaders() });
        const json = await res.json().catch(() => ({}));
        if (res.ok && json?.success !== false) {
          return json;
        }
        if (res.status === 404) {
          lastError = new Error(json?.message || "Users endpoint not found");
          continue;
        }
        throw new Error(json?.message || `Failed to load users (${res.status})`);
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError || new Error("Could not fetch users");
  },

  async updateUserRole(userId, role) {
    const normalizedRole = normalizeRole(role);
    const headers = getAuthHeaders();

    const attempts = [
      { url: `${API_BASE}/users/${userId}/role`, method: "PATCH", body: { role: normalizedRole } },
      { url: `${API_BASE}/users/${userId}/role`, method: "PUT", body: { role: normalizedRole } },
      { url: `${API_BASE}/admin/users/${userId}/role`, method: "PATCH", body: { role: normalizedRole } },
      { url: `${API_BASE}/users/${userId}`, method: "PATCH", body: { role: normalizedRole } },
    ];

    let lastError = null;

    for (const attempt of attempts) {
      const res = await fetch(attempt.url, {
        method: attempt.method,
        headers,
        body: JSON.stringify(attempt.body),
      });
      const json = await res.json().catch(() => ({}));

      if (res.ok && json?.success !== false) {
        return json?.data ?? json;
      }

      if (res.status === 404 || res.status === 405) {
        lastError = new Error(json?.message || `Endpoint not found (${attempt.url})`);
        continue;
      }

      throw new Error(json?.message || `Failed to update role (${res.status})`);
    }

    throw lastError || new Error("Could not update user role");
  },
};
