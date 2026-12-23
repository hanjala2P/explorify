import axiosInstance from "./axiosInstance";

const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  axiosInstance?.defaults?.baseURL ||
  "";

const getToken = () =>
  localStorage.getItem("accessToken") ||
  localStorage.getItem("token") ||
  sessionStorage.getItem("accessToken");

export const ROLE_OPTIONS = [
  { value: "GUEST", label: "Guest" },
  { value: "RECEPTIONIST", label: "Receptionist" },
  { value: "HOUSEKEEPING", label: "Housekeeping" },
  { value: "MANAGER", label: "Manager" },
  { value: "ADMIN", label: "Admin" },
];

export const normalizeRole = (raw) => String(raw || "GUEST").toUpperCase();

const cleanProfileData = (data = {}) =>
  Object.fromEntries(
    Object.entries(data || {}).filter(
      ([, value]) => value !== undefined && value !== null && String(value).trim() !== ""
    )
  );

const buildProfileFormData = (data = {}, avatarFile = null, fieldName = "avatar") => {
  const formData = new FormData();
  const cleanData = cleanProfileData(data);

  // Backends that expect JSON string under `data`
  formData.append("data", JSON.stringify(cleanData));

  if (avatarFile) {
    formData.append(fieldName, avatarFile);
  }

  return formData;
};

const extractErrorMessage = (json, fallback, status) => {
  const sources = Array.isArray(json?.errorSources)
    ? json.errorSources
    : Array.isArray(json?.errors)
      ? json.errors
      : [];

  const details = sources
    .map((item) => {
      if (typeof item === "string") return item;
      const path = item?.path || item?.field || "";
      const msg = item?.message || item?.msg || "";
      return path && msg ? `${path}: ${msg}` : msg || path;
    })
    .filter(Boolean)
    .join(", ");

  const baseMsg = json?.message || json?.error || fallback;
  const withStatus = status ? `${baseMsg} (${status})` : baseMsg;
  return details ? `${withStatus}: ${details}` : withStatus;
};

const isValidationOrBodyError = (message = "") => {
  const m = String(message).toLowerCase();
  return (
    m.includes("expected object") ||
    m.includes("received undefined") ||
    m.includes("validation failed") ||
    m.includes("unexpected field") ||
    m.includes("multer")
  );
};

const requestAxiosWithFallback = async (attempts, fallbackMessage) => {
  let lastError = null;

  for (const attempt of attempts) {
    try {
      const token = getToken();
      const res = await axiosInstance.request({
        url: attempt.url,
        method: attempt.method,
        data: attempt.data,
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      const body = res?.data;
      if (body && body.success === false) {
        const msg = extractErrorMessage(body, fallbackMessage, res.status);
        const err = new Error(msg);
        err.status = res.status;
        err.data = body;
        throw err;
      }

      return body;
    } catch (err) {
      const status = err?.response?.status ?? err?.status;
      const payload = err?.response?.data ?? err?.data;
      const msg = extractErrorMessage(
        payload,
        err?.message || fallbackMessage,
        status
      );

      const wrapped = new Error(msg);
      wrapped.status = status;
      wrapped.data = payload;

      if (status === 404 || status === 405) {
        lastError = wrapped;
        continue;
      }

      throw wrapped;
    }
  }

  throw lastError || new Error(fallbackMessage);
};

const sendMultipartFetch = async (url, method, formData) => {
  const token = getToken();
  const base = String(API_BASE || "").replace(/\/+$/, "");
  const fullUrl = /^https?:\/\//i.test(url)
    ? url
    : `${base}${url.startsWith("/") ? "" : "/"}${url}`;

  const res = await fetch(fullUrl, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    credentials: "include",
    body: formData,
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok || json?.success === false) {
    const err = new Error(
      extractErrorMessage(json, "Failed to update profile photo", res.status)
    );
    err.status = res.status;
    err.data = json;
    throw err;
  }

  return json;
};

export const userApi = {
  async listUsers(params = "limit=100") {
    const query =
      typeof params === "string"
        ? params
        : new URLSearchParams({ limit: "100", ...params }).toString();

    return requestAxiosWithFallback(
      [
        { url: `/users?${query}`, method: "GET" },
        { url: `/admin/users?${query}`, method: "GET" },
      ],
      "Could not fetch users"
    );
  },

  async updateMyProfile(data = {}) {
    const cleanData = cleanProfileData(data);

    return requestAxiosWithFallback(
      [
        { url: "/users/me", method: "PATCH", data: cleanData },
        { url: "/users/profile", method: "PATCH", data: cleanData },
        { url: "/auth/me", method: "PATCH", data: cleanData },
        { url: "/users/me", method: "PUT", data: cleanData },
      ],
      "Failed to update profile"
    );
  },

  async updateUserProfile(data = {}, avatarFile = null) {
    if (!avatarFile) {
      return this.updateMyProfile(data);
    }

    const fieldCandidates = ["avatar", "image", "file"];
    const routeCandidates = [
      { url: "/users/me", method: "PATCH" },
      { url: "/users/profile", method: "PATCH" },
      { url: "/users/avatar", method: "PATCH" },
      { url: "/users/me/avatar", method: "PATCH" },
      { url: "/users/me", method: "PUT" },
    ];

    let lastError = null;

    for (const fieldName of fieldCandidates) {
      for (const route of routeCandidates) {
        try {
          const formData = buildProfileFormData(data, avatarFile, fieldName);
          return await sendMultipartFetch(route.url, route.method, formData);
        } catch (err) {
          lastError = err;
          const status = err?.status;

          // Endpoint missing -> try next route
          if (status === 404 || status === 405) {
            continue;
          }

          // Multer field mismatch -> try next fieldName
          if (
            status === 400 &&
            String(err?.message || "").toLowerCase().includes("unexpected field")
          ) {
            break;
          }

          // Schema validation error on `req.body` -> try next route/field before giving up
          if (status === 400 && isValidationOrBodyError(err?.message)) {
            continue;
          }

          throw err;
        }
      }
    }

    throw lastError || new Error("Failed to update profile photo");
  },

  async updateUserRole(userId, role) {
    const normalizedRole = normalizeRole(role);

    const res = await requestAxiosWithFallback(
      [
        { url: `/users/${userId}/role`, method: "PATCH", data: { role: normalizedRole } },
        { url: `/users/${userId}/role`, method: "PUT", data: { role: normalizedRole } },
        { url: `/admin/users/${userId}/role`, method: "PATCH", data: { role: normalizedRole } },
        { url: `/users/${userId}`, method: "PATCH", data: { role: normalizedRole } },
      ],
      "Failed to update role"
    );

    return res?.data ?? res;
  },
};
