import React, { useMemo, useState } from "react";
import { RefreshCw, Search, Shield, UserCheck } from "lucide-react";
import { useAdminUsers, useUpdateUserRole } from "../../hooks/useUsers";
import { normalizeRole, ROLE_OPTIONS } from "../../api/userApi";
import Pagination from "./Pagination";

const ITEMS_PER_PAGE = 12;

const extractUsers = (data) => {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.users)) return data.users;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.data?.users)) return data.data.users;
  if (Array.isArray(data?.data?.items)) return data.data.items;
  return [];
};

const roleBadgeStyle = (role) => {
  switch (normalizeRole(role)) {
    case "ADMIN":
      return "border-rose-600/30 bg-rose-100 text-rose-900 dark:border-rose-400/40 dark:bg-rose-950/70 dark:text-rose-200";
    case "MANAGER":
      return "border-amber-600/30 bg-amber-100 text-amber-950 dark:border-amber-400/40 dark:bg-amber-950/70 dark:text-amber-200";
    case "RECEPTIONIST":
      return "border-violet-600/30 bg-violet-100 text-violet-900 dark:border-violet-400/40 dark:bg-violet-950/70 dark:text-violet-200";
    case "HOUSEKEEPING":
      return "border-sky-600/30 bg-sky-100 text-sky-900 dark:border-sky-400/40 dark:bg-sky-950/70 dark:text-sky-200";
    default:
      return "border-base-300 bg-base-200 text-base-content/80";
  }
};

export default function RoleManager({ currentUserId }) {
  const { data, isLoading, isError, error, refetch } = useAdminUsers();
  const updateRoleMutation = useUpdateUserRole();

  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [draftRoles, setDraftRoles] = useState({});
  const [feedback, setFeedback] = useState(null);
  const [page, setPage] = useState(1);

  const users = useMemo(() => extractUsers(data), [data]);

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      const role = normalizeRole(u?.role);
      if (roleFilter !== "ALL" && role !== roleFilter) return false;
      if (!q) return true;
      const name = String(u?.fullName || u?.name || "").toLowerCase();
      const email = String(u?.email || "").toLowerCase();
      return name.includes(q) || email.includes(q) || role.toLowerCase().includes(q);
    });
  }, [users, query, roleFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / ITEMS_PER_PAGE));
  const currentPage = Math.min(page, totalPages);

  const paginatedUsers = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredUsers.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredUsers, currentPage]);

  const handleQueryChange = (e) => {
    setQuery(e.target.value);
    setPage(1);
  };

  const handleFilterChange = (role) => {
    setRoleFilter(role);
    setPage(1);
  };

  const handleRoleChange = (userId, nextRole) => {
    setDraftRoles((prev) => ({ ...prev, [userId]: nextRole }));
    setFeedback(null);
  };

  const handleSaveRole = async (user) => {
    const userId = user?.id || user?._id;
    if (!userId) return;

    const currentRole = normalizeRole(user?.role);
    const nextRole = normalizeRole(draftRoles[userId] ?? currentRole);

    if (nextRole === currentRole) return;

    try {
      await updateRoleMutation.mutateAsync({ userId, role: nextRole });
      setDraftRoles((prev) => {
        const copy = { ...prev };
        delete copy[userId];
        return copy;
      });
      setFeedback({
        type: "success",
        text: `Updated ${user?.email || user?.fullName || user?.name || "user"} to ${nextRole}.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err?.message || "Failed to update role.",
      });
    }
  };

  return (
    <div className="space-y-5 rounded-2xl border border-base-300 bg-base-100 p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-3 border-b border-base-300 pb-4 sm:flex-row sm:items-center">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
            <Shield className="h-3.5 w-3.5" />
            Access Control
          </p>
          <h2 className="mt-1 text-xl font-bold tracking-tight">User Role Management</h2>
          <p className="text-xs text-base-content/65">
            Assign Admin, Manager, Receptionist, Housekeeping, or Guest roles from one place.
          </p>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          className="btn btn-outline btn-sm rounded-xl"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
          Refresh Users
        </button>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
            feedback.type === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="input input-bordered flex h-10 w-full items-center gap-2 rounded-xl sm:max-w-sm">
          <Search className="h-4 w-4 text-base-content/50" />
          <input
            type="text"
            value={query}
            onChange={handleQueryChange}
            placeholder="Search by name, email, or role..."
            className="w-full bg-transparent text-sm outline-none"
          />
        </label>

        <div className="flex flex-wrap gap-1.5">
          {["ALL", ...ROLE_OPTIONS.map((r) => r.value)].map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => handleFilterChange(role)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                roleFilter === role
                  ? "border-primary bg-primary text-primary-content"
                  : "border-base-300 bg-base-100 text-base-content/75 hover:bg-base-200"
              }`}
            >
              {role}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2.5">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-14 animate-pulse rounded-xl bg-base-200" />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300">
          {error?.message || "Failed to load users."}
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="rounded-xl border border-dashed border-base-300 p-8 text-center text-sm text-base-content/60">
          No matching users found.
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="table w-full text-sm">
              <thead>
                <tr className="border-base-300 text-xs uppercase text-base-content/60">
                  <th>User</th>
                  <th>Current Role</th>
                  <th>Assign Role</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {paginatedUsers.map((u) => {
                  const userId = u?.id || u?._id;
                  const currentRole = normalizeRole(u?.role);
                  const selectedRole = normalizeRole(draftRoles[userId] ?? currentRole);
                  const isDirty = selectedRole !== currentRole;
                  const isSaving =
                    updateRoleMutation.isPending &&
                    updateRoleMutation.variables?.userId === userId;
                  const isSelf = currentUserId && String(currentUserId) === String(userId);

                  return (
                    <tr key={userId} className="border-base-300/70">
                      <td>
                        <div className="font-semibold text-base-content">
                          {u?.fullName || u?.name || "Unnamed User"}
                          {isSelf && (
                            <span className="ml-2 rounded-md bg-base-200 px-1.5 py-0.5 text-[10px] font-medium text-base-content/65">
                              You
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-base-content/60">{u?.email || "—"}</div>
                      </td>
                      <td>
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${roleBadgeStyle(currentRole)}`}
                        >
                          {currentRole}
                        </span>
                      </td>
                      <td>
                        <select
                          value={selectedRole}
                          onChange={(e) => handleRoleChange(userId, e.target.value)}
                          className="select select-bordered select-sm rounded-xl bg-base-100"
                        >
                          {ROLE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="text-right">
                        <button
                          type="button"
                          disabled={!isDirty || isSaving}
                          onClick={() => handleSaveRole(u)}
                          className="btn btn-primary btn-sm rounded-xl disabled:opacity-40"
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          {isSaving ? "Saving..." : "Save Role"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={currentPage}
            totalItems={filteredUsers.length}
            pageSize={ITEMS_PER_PAGE}
            onPageChange={setPage}
            label="users"
          />
        </>
      )}
    </div>
  );
}
