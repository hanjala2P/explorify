import React from "react";
import { ClipboardCheck } from "lucide-react";
import Pagination from "./Pagination";
import { formatDateTime } from "./receptionistHelpers";

export default function TasksTab({
  taskFilter,
  setTaskFilter,
  setTaskPage,
  receptionistTasks,
  paginatedTasks,
  safeTaskPage,
  taskTotalPages,
  onTaskStatusChange,
}) {
  return (
    <div className="rounded-2xl border border-base-300 bg-base-100 p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ClipboardCheck className="h-4 w-4 text-primary" />
          <h2 className="text-base font-bold">Tasks Assigned by Manager</h2>
          <span className="badge badge-primary badge-sm">{receptionistTasks.length}</span>
        </div>

        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => {
              setTaskFilter("MINE");
              setTaskPage(1);
            }}
            className={`btn btn-xs rounded-lg ${
              taskFilter === "MINE"
                ? "btn-primary"
                : "btn-ghost border border-base-300"
            }`}
          >
            My Queue
          </button>
          <button
            type="button"
            onClick={() => {
              setTaskFilter("ALL_ROLE");
              setTaskPage(1);
            }}
            className={`btn btn-xs rounded-lg ${
              taskFilter === "ALL_ROLE"
                ? "btn-primary"
                : "btn-ghost border border-base-300"
            }`}
          >
            All Receptionist
          </button>
        </div>
      </div>

      {paginatedTasks.length === 0 ? (
        <p className="text-xs text-base-content/60">No tasks assigned yet.</p>
      ) : (
        <div className="space-y-2.5">
          {paginatedTasks.map((task) => {
            const status = String(task.status || "PENDING").toUpperCase();
            return (
              <div
                key={task.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-base-300/80 bg-base-200/35 p-3.5"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold">{task.title}</p>
                    <span
                      className={`badge badge-xs font-semibold ${
                        status === "COMPLETED"
                          ? "badge-success text-white"
                          : status === "IN_PROGRESS"
                            ? "badge-warning"
                            : "badge-ghost border border-base-300"
                      }`}
                    >
                      {status}
                    </span>
                  </div>
                  <p className="text-xs text-base-content/60">
                    {task.roomNumber ? `Room #${task.roomNumber} · ` : ""}
                    {task.assigneeName || "Shift"}
                    {task.updatedAt ? ` · Updated ${formatDateTime(task.updatedAt)}` : ""}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {status !== "IN_PROGRESS" && status !== "COMPLETED" && (
                    <button
                      type="button"
                      onClick={() => onTaskStatusChange(task.id, "IN_PROGRESS")}
                      className="btn btn-warning btn-xs"
                    >
                      Start
                    </button>
                  )}
                  {status !== "COMPLETED" && (
                    <button
                      type="button"
                      onClick={() => onTaskStatusChange(task.id, "COMPLETED")}
                      className="btn btn-success btn-xs text-white"
                    >
                      Complete
                    </button>
                  )}
                  {status === "COMPLETED" && (
                    <button
                      type="button"
                      onClick={() => onTaskStatusChange(task.id, "PENDING")}
                      className="btn btn-ghost btn-xs border border-base-300"
                    >
                      Reopen
                    </button>
                  )}

                  <select
                    aria-label={`Update status for ${task.title}`}
                    value={status}
                    onChange={(e) => onTaskStatusChange(task.id, e.target.value)}
                    className="select select-bordered select-xs bg-base-100"
                  >
                    <option value="PENDING">PENDING</option>
                    <option value="IN_PROGRESS">IN_PROGRESS</option>
                    <option value="COMPLETED">COMPLETED</option>
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Pagination
        page={safeTaskPage}
        totalPages={taskTotalPages}
        totalItems={receptionistTasks.length}
        onPageChange={setTaskPage}
      />
    </div>
  );
}
