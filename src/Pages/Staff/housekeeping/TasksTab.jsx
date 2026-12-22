import React from "react";
import Pagination from "./Pagination";

export default function TasksTab({
  newTaskTitle,
  setNewTaskTitle,
  newTaskRoom,
  setNewTaskRoom,
  newTaskPriority,
  setNewTaskPriority,
  onCreateTask,
  taskStatusFilter,
  setTaskStatusFilter,
  setTaskPage,
  paginatedTasks,
  housekeepingTasks,
  safeTaskPage,
  taskTotalPages,
  onTaskStatus,
}) {
  return (
    <div className="space-y-4 rounded-2xl border border-base-300 bg-base-100 p-5">
      <form onSubmit={onCreateTask} className="grid grid-cols-1 gap-2.5 sm:grid-cols-4">
        <input
          type="text"
          required
          value={newTaskTitle}
          onChange={(e) => setNewTaskTitle(e.target.value)}
          placeholder="New cleaning / inspection task *"
          className="input input-bordered input-sm bg-base-100 sm:col-span-2"
        />
        <input
          type="text"
          value={newTaskRoom}
          onChange={(e) => setNewTaskRoom(e.target.value)}
          placeholder="Room # (optional)"
          className="input input-bordered input-sm bg-base-100"
        />
        <div className="flex gap-2">
          <select
            value={newTaskPriority}
            onChange={(e) => setNewTaskPriority(e.target.value)}
            className="select select-bordered select-sm flex-1 bg-base-100"
          >
            <option value="HIGH">HIGH</option>
            <option value="NORMAL">NORMAL</option>
          </select>
          <button type="submit" className="btn btn-primary btn-sm">
            Add
          </button>
        </div>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
        <h2 className="text-base font-bold">Housekeeping Tasks</h2>
        <div className="flex gap-1.5">
          {[
            { id: "OPEN", label: "Open" },
            { id: "COMPLETED", label: "Completed" },
            { id: "ALL", label: "All" },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                setTaskStatusFilter(f.id);
                setTaskPage(1);
              }}
              className={`btn btn-xs rounded-lg ${
                taskStatusFilter === f.id
                  ? "btn-primary"
                  : "btn-ghost border border-base-300"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {paginatedTasks.length === 0 ? (
        <p className="text-xs text-base-content/60">No tasks in this view.</p>
      ) : (
        <div className="space-y-2.5">
          {paginatedTasks.map((t) => {
            const st = String(t.status || "PENDING").toUpperCase();
            return (
              <div
                key={t.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-base-300/80 bg-base-200/35 p-3.5"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold">{t.title}</p>
                    <span className="badge badge-xs badge-outline">
                      {t.priority || "NORMAL"}
                    </span>
                    <span
                      className={`badge badge-xs ${
                        st === "COMPLETED" ? "badge-success text-white" : "badge-warning"
                      }`}
                    >
                      {st}
                    </span>
                  </div>
                  <p className="text-xs text-base-content/60">
                    {t.roomNumber ? `Room #${t.roomNumber} · ` : ""}
                    {t.notes || "Desk task"}
                  </p>
                </div>

                <div className="flex gap-2">
                  {st !== "COMPLETED" ? (
                    <button
                      type="button"
                      onClick={() => onTaskStatus(t.id, "COMPLETED")}
                      className="btn btn-success btn-xs text-white"
                    >
                      Complete
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onTaskStatus(t.id, "PENDING")}
                      className="btn btn-ghost btn-xs border border-base-300"
                    >
                      Reopen
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Pagination
        page={safeTaskPage}
        totalPages={taskTotalPages}
        totalItems={housekeepingTasks.length}
        onPageChange={setTaskPage}
      />
    </div>
  );
}
