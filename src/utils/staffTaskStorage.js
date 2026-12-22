const STORAGE_KEY = "explorify_staff_tasks_v1";

const getId = (item) => item?.id ?? item?._id ?? "";

export const normalizeStaffRole = (role) => {
  const r = String(role || "").trim().toUpperCase();
  if (r === "RECEPTIONIST" || r === "HOUSEKEEPING") return r;
  return "RECEPTIONIST";
};

export function readStaffTasks() {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeStaffTasks(tasks) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  window.dispatchEvent(new Event("staff:tasks-updated"));
}

export function createStaffTask({
  title,
  assigneeRole,
  assigneeId = "",
  assigneeEmail = "",
  assigneeName = "",
  roomNumber = "",
  priority = "NORMAL",
  notes = "",
  createdBy = "Manager",
}) {
  const tasks = readStaffTasks();
  const nextTask = {
    id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title: String(title || "").trim(),
    assigneeRole: normalizeStaffRole(assigneeRole),
    assigneeId: String(assigneeId || "").trim(),
    assigneeEmail: String(assigneeEmail || "").trim().toLowerCase(),
    assigneeName: String(assigneeName || "").trim(),
    roomNumber: String(roomNumber || "").trim(),
    priority: String(priority || "NORMAL").toUpperCase(),
    notes: String(notes || "").trim(),
    status: "PENDING", // PENDING | IN_PROGRESS | COMPLETED
    createdBy,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const updated = [nextTask, ...tasks];
  writeStaffTasks(updated);
  return nextTask;
}

export function updateStaffTaskStatus(taskId, status) {
  const tasks = readStaffTasks();
  const updated = tasks.map((t) =>
    getId(t) === taskId
      ? { ...t, status: String(status).toUpperCase(), updatedAt: new Date().toISOString() }
      : t
  );
  writeStaffTasks(updated);
  return updated;
}

export function deleteStaffTask(taskId) {
  const tasks = readStaffTasks();
  const updated = tasks.filter((t) => getId(t) !== taskId);
  writeStaffTasks(updated);
  return updated;
}
