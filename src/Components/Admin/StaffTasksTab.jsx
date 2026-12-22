import React, { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, UserCheck } from "lucide-react";
import {
  readStaffTasks,
  createStaffTask,
  deleteStaffTask,
  updateStaffTaskStatus,
  normalizeStaffRole,
} from "../../utils/staffTaskStorage";
import { useAuth } from "../../context/AuthContext";

const TASK_QUERY_KEY = ["staff-tasks"];
const STAFF_USERS_QUERY_KEY = ["manager-staff-users"];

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

const extractUsers = (json) => {
  if (Array.isArray(json)) return json;
  const data = json?.data;
  if (Array.isArray(data)) return data;
  for (const key of ["users", "items", "results"]) {
    if (Array.isArray(data?.[key])) return data[key];
    if (Array.isArray(json?.[key])) return json[key];
  }
  return [];
};

const getUserId = (u) => u?.id ?? u?._id ?? "";
const getUserLabel = (u) => u?.fullName || u?.name || u?.email || "Staff Member";

export default function StaffTasksTab({ rooms = [] }) {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [roleFilter, setRoleFilter] = useState("ALL"); // ALL | RECEPTIONIST | HOUSEKEEPING
  const [title, setTitle] = useState("");
  const [assigneeRole, setAssigneeRole] = useState("HOUSEKEEPING");
  const [selectedStaffId, setSelectedStaffId] = useState("");
  const [roomNumber, setRoomNumber] = useState("");
  const [priority, setPriority] = useState("NORMAL");
  const [notes, setNotes] = useState("");

  const tasksQuery = useQuery({
    queryKey: TASK_QUERY_KEY,
    queryFn: readStaffTasks,
    staleTime: Infinity,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });

  const staffUsersQuery = useQuery({
    queryKey: STAFF_USERS_QUERY_KEY,
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/users?limit=100`, {
        headers: getAuthHeaders(),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json?.success === false) {
        return [];
      }
      return extractUsers(json);
    },
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 15,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });

  const tasks = tasksQuery.data ?? [];
  const allUsers = staffUsersQuery.data ?? [];

  // সিলেক্টেড রোল অনুযায়ী Receptionist বা Housekeeping ইউজার ফিল্টার
  const roleUsers = useMemo(() => {
    const targetRole = normalizeStaffRole(assigneeRole);
    return allUsers.filter(
      (u) => String(u?.role || "").trim().toUpperCase() === targetRole
    );
  }, [allUsers, assigneeRole]);

  // রোল বদলালে প্রথম ইউজার অটো সিলেক্ট (না থাকলে ফাঁকা = Shift/Unassigned)
  useEffect(() => {
    if (roleUsers.length === 0) {
      setSelectedStaffId("");
      return;
    }
    const stillExists = roleUsers.some((u) => getUserId(u) === selectedStaffId);
    if (!stillExists) {
      setSelectedStaffId(getUserId(roleUsers[0]));
    }
  }, [roleUsers, selectedStaffId]);

  const selectedStaff = useMemo(
    () => roleUsers.find((u) => getUserId(u) === selectedStaffId) || null,
    [roleUsers, selectedStaffId]
  );

  const filteredTasks = useMemo(() => {
    if (roleFilter === "ALL") return tasks;
    return tasks.filter((t) => t.assigneeRole === roleFilter);
  }, [tasks, roleFilter]);

  const counts = useMemo(() => {
    const receptionist = tasks.filter((t) => t.assigneeRole === "RECEPTIONIST").length;
    const housekeeping = tasks.filter((t) => t.assigneeRole === "HOUSEKEEPING").length;
    const completed = tasks.filter((t) => t.status === "COMPLETED").length;
    return { receptionist, housekeeping, completed, total: tasks.length };
  }, [tasks]);

  const syncTasks = (nextList) => {
    queryClient.setQueryData(TASK_QUERY_KEY, nextList);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    createStaffTask({
      title,
      assigneeRole,
      assigneeId: selectedStaff ? getUserId(selectedStaff) : "",
      assigneeEmail: selectedStaff?.email || "",
      assigneeName: selectedStaff ? getUserLabel(selectedStaff) : "Shift Queue",
      roomNumber,
      priority,
      notes,
      createdBy: user?.fullName || user?.email || "Manager",
    });

    syncTasks(readStaffTasks());
    setTitle("");
    setRoomNumber("");
    setNotes("");
    setPriority("NORMAL");
  };

  const handleStatusChange = (taskId, nextStatus) => {
    syncTasks(updateStaffTaskStatus(taskId, nextStatus));
  };

  const handleDelete = (taskId) => {
    syncTasks(deleteStaffTask(taskId));
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-base-300 bg-base-100 p-4">
          <p className="text-xs text-base-content/65">Total Tasks</p>
          <p className="mt-1 text-xl font-bold">{counts.total}</p>
        </div>
        <div className="rounded-2xl border border-base-300 bg-base-100 p-4">
          <p className="text-xs text-base-content/65">Receptionist</p>
          <p className="mt-1 text-xl font-bold text-primary">{counts.receptionist}</p>
        </div>
        <div className="rounded-2xl border border-base-300 bg-base-100 p-4">
          <p className="text-xs text-base-content/65">Housekeeping</p>
          <p className="mt-1 text-xl font-bold text-warning">{counts.housekeeping}</p>
        </div>
        <div className="rounded-2xl border border-base-300 bg-base-100 p-4">
          <p className="text-xs text-base-content/65">Completed</p>
          <p className="mt-1 text-xl font-bold text-success">{counts.completed}</p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-base-300 bg-base-100 p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold">Assign New Staff Task</h2>
          <span className="inline-flex items-center gap-1 text-xs text-base-content/60">
            <UserCheck className="h-3.5 w-3.5 text-primary" />
            {staffUsersQuery.isLoading
              ? "Loading staff users..."
              : `${roleUsers.length} ${assigneeRole.toLowerCase()} user(s) available`}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-base-content/75">
              Task Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Deep clean VIP suite / Prepare early check-in"
              className="input input-bordered input-sm w-full bg-base-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-base-content/75">
              Staff Role
            </label>
            <select
              value={assigneeRole}
              onChange={(e) => setAssigneeRole(e.target.value)}
              className="select select-bordered select-sm w-full bg-base-100"
            >
              <option value="HOUSEKEEPING">Housekeeping</option>
              <option value="RECEPTIONIST">Receptionist</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-base-content/75">
              Assign Staff User
            </label>
            <select
              value={selectedStaffId}
              onChange={(e) => setSelectedStaffId(e.target.value)}
              className="select select-bordered select-sm w-full bg-base-100"
            >
              <option value="">Any {assigneeRole} (Shift Queue)</option>
              {roleUsers.map((u) => {
                const id = getUserId(u);
                return (
                  <option key={id} value={id}>
                    {getUserLabel(u)} {u?.email ? `(${u.email})` : ""}
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-base-content/75">
              Priority
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="select select-bordered select-sm w-full bg-base-100"
            >
              <option value="LOW">Low</option>
              <option value="NORMAL">Normal</option>
              <option value="HIGH">High</option>
              <option value="URGENT">Urgent</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-base-content/75">
              Room (Optional)
            </label>
            <input
              list="staff-task-rooms"
              value={roomNumber}
              onChange={(e) => setRoomNumber(e.target.value)}
              placeholder="e.g. 304"
              className="input input-bordered input-sm w-full bg-base-100"
            />
            <datalist id="staff-task-rooms">
              {rooms.map((r, i) => (
                <option key={r?.id ?? r?._id ?? i} value={r?.roomNumber || r?.title || ""} />
              ))}
            </datalist>
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-base-content/75">
              Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Extra instructions for the shift..."
              className="input input-bordered input-sm w-full bg-base-100"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" className="btn btn-primary btn-sm gap-1.5">
            <Plus className="h-4 w-4" />
            Assign Task
          </button>
        </div>
      </form>

      <div className="rounded-2xl border border-base-300 bg-base-100 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold">Staff Task Monitor</h2>
          <div className="flex gap-1.5">
            {["ALL", "RECEPTIONIST", "HOUSEKEEPING"].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setRoleFilter(tab)}
                className={`btn btn-xs rounded-lg ${
                  roleFilter === tab ? "btn-primary" : "btn-ghost border border-base-300"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {filteredTasks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-base-300 p-8 text-center text-sm text-base-content/60">
            No tasks assigned yet.
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredTasks.map((task) => (
              <div
                key={task.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-base-300/80 bg-base-200/35 p-3.5"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="badge badge-xs badge-primary">{task.assigneeRole}</span>
                    <span className="badge badge-xs badge-ghost">{task.priority}</span>
                    {task.roomNumber && (
                      <span className="text-xs font-semibold text-base-content/75">
                        Room #{task.roomNumber}
                      </span>
                    )}
                    {task.assigneeName && (
                      <span className="text-xs text-base-content/70">
                        • {task.assigneeName}
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-semibold">{task.title}</p>
                  {task.notes && <p className="text-xs text-base-content/65">{task.notes}</p>}
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={task.status}
                    onChange={(e) => handleStatusChange(task.id, e.target.value)}
                    className="select select-bordered select-xs bg-base-100"
                  >
                    <option value="PENDING">PENDING</option>
                    <option value="IN_PROGRESS">IN_PROGRESS</option>
                    <option value="COMPLETED">COMPLETED</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => handleDelete(task.id)}
                    className="btn btn-ghost btn-xs text-error"
                    aria-label="Delete task"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
