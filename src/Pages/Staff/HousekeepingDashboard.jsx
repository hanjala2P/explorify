import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ClipboardCheck,
  History,
  LayoutDashboard,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Sparkles,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import {
  createStaffTask,
  readStaffTasks,
  updateStaffTaskStatus,
} from "../../utils/staffTaskStorage";
import {
  subscribeHotelSync,
  transitionRoomStatus,
} from "../../utils/hotelSync";
import {
  API_BASE,
  LOGS_KEY,
  ROOM_OVERRIDES_KEY,
  broadcastHousekeepingSync,
  getAuthHeaders,
  getId,
  getRoomStatus,
  readJsonStorage,
  syncRoomStatusToBackend,
  syncTaskStatusToBackend,
} from "./housekeeping/housekeepingHelpers";
import OverviewTab from "./housekeeping/OverviewTab";
import RoomsQueueTab from "./housekeeping/RoomsQueueTab";
import TasksTab from "./housekeeping/TasksTab";
import HistoryTab from "./housekeeping/HistoryTab";
import { TurnoverSlipModal } from "./housekeeping/TurnoverSlipModal";

export default function HousekeepingDashboard() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState("overview");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [roomStatusFilter, setRoomStatusFilter] = useState("ACTION_NEEDED");
  const [roomSearch, setRoomSearch] = useState("");
  const [roomPage, setRoomPage] = useState(1);
  const [busyRoomId, setBusyRoomId] = useState("");

  const [roomOverrides, setRoomOverrides] = useState(() =>
    readJsonStorage(ROOM_OVERRIDES_KEY, {})
  );
  const [turnoverLogs, setTurnoverLogs] = useState(() =>
    readJsonStorage(LOGS_KEY, [])
  );

  const [tasks, setTasks] = useState(() => readStaffTasks());
  const [taskStatusFilter, setTaskStatusFilter] = useState("OPEN");
  const [taskPage, setTaskPage] = useState(1);

  const [historyPage, setHistoryPage] = useState(1);

  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskRoom, setNewTaskRoom] = useState("");
  const [newTaskPriority, setNewTaskPriority] = useState("HIGH");

  const [slipModal, setSlipModal] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const ROOMS_PER_PAGE = 6;
  const TASKS_PER_PAGE = 6;
  const HISTORY_PER_PAGE = 8;

  useEffect(() => {
    try {
      localStorage.setItem(ROOM_OVERRIDES_KEY, JSON.stringify(roomOverrides));
    } catch {
      // Ignore storage quota issues
    }
  }, [roomOverrides]);

  useEffect(() => {
    try {
      localStorage.setItem(LOGS_KEY, JSON.stringify(turnoverLogs));
    } catch {
      // Ignore storage quota issues
    }
  }, [turnoverLogs]);

  const syncLocalState = useCallback(() => {
    setTasks(readStaffTasks());
    setRoomOverrides(readJsonStorage(ROOM_OVERRIDES_KEY, {}));
    setTurnoverLogs(readJsonStorage(LOGS_KEY, []));
  }, []);

  useEffect(() => {
    const unsubscribeHotel = subscribeHotelSync(() => syncLocalState());
    window.addEventListener("staff:tasks-updated", syncLocalState);
    window.addEventListener("frontdesk:updated", syncLocalState);
    window.addEventListener("housekeeping:updated", syncLocalState);
    window.addEventListener("storage", syncLocalState);
    return () => {
      unsubscribeHotel?.();
      window.removeEventListener("staff:tasks-updated", syncLocalState);
      window.removeEventListener("frontdesk:updated", syncLocalState);
      window.removeEventListener("housekeeping:updated", syncLocalState);
      window.removeEventListener("storage", syncLocalState);
    };
  }, [syncLocalState]);

  const roomsQuery = useQuery({
    queryKey: ["housekeeping-rooms"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/rooms?limit=100`, {
        headers: getAuthHeaders(),
      });
      const json = await res.json().catch(() => ({}));
      const raw = json?.data?.rooms ?? json?.rooms ?? json?.data ?? [];
      return Array.isArray(raw) ? raw : [];
    },
    staleTime: 1000 * 60 * 2,
  });

  const rooms = useMemo(() => {
    const raw = roomsQuery.data ?? [];
    const seen = new Set();
    const list = [];
    for (const r of raw) {
      const id = String(getId(r) || "").trim();
      const num = String(r?.roomNumber || "").trim();
      const key = id || `room-${num}`;
      if (!key || seen.has(key)) continue;
      seen.add(key);

      const override =
        (id && roomOverrides[id]) || (num && roomOverrides[num]) || null;
      list.push(
        override?.status
          ? { ...r, status: override.status, updatedAt: override.updatedAt }
          : r
      );
    }
    return list;
  }, [roomsQuery.data, roomOverrides]);

  const roomCounts = useMemo(() => {
    let cleaning = 0;
    let maintenance = 0;
    let available = 0;
    let occupied = 0;
    for (const r of rooms) {
      const st = getRoomStatus(r);
      if (st === "CLEANING") cleaning += 1;
      else if (st === "MAINTENANCE" || st === "OUT_OF_SERVICE") maintenance += 1;
      else if (st === "OCCUPIED") occupied += 1;
      else available += 1;
    }
    return {
      cleaning,
      maintenance,
      available,
      occupied,
      actionNeeded: cleaning + maintenance,
    };
  }, [rooms]);

  const filteredRooms = useMemo(() => {
    const q = roomSearch.trim().toLowerCase();
    return rooms.filter((r) => {
      const st = getRoomStatus(r);
      if (
        roomStatusFilter === "ACTION_NEEDED" &&
        !["CLEANING", "MAINTENANCE", "OUT_OF_SERVICE"].includes(st)
      ) {
        return false;
      }
      if (roomStatusFilter === "CLEANING" && st !== "CLEANING") return false;
      if (
        roomStatusFilter === "MAINTENANCE" &&
        !["MAINTENANCE", "OUT_OF_SERVICE"].includes(st)
      ) {
        return false;
      }
      if (roomStatusFilter === "AVAILABLE" && st !== "AVAILABLE") return false;
      if (roomStatusFilter === "OCCUPIED" && st !== "OCCUPIED") return false;

      if (!q) return true;
      const num = String(r?.roomNumber || "");
      const title = String(r?.title || r?.type || "");
      return `${num} ${title} ${st}`.toLowerCase().includes(q);
    });
  }, [rooms, roomStatusFilter, roomSearch]);

  const roomTotalPages = Math.max(1, Math.ceil(filteredRooms.length / ROOMS_PER_PAGE));
  const safeRoomPage = Math.min(roomPage, roomTotalPages);
  const paginatedRooms = filteredRooms.slice(
    (safeRoomPage - 1) * ROOMS_PER_PAGE,
    safeRoomPage * ROOMS_PER_PAGE
  );

  const housekeepingTasks = useMemo(() => {
    const roleTasks = tasks.filter((t) => t.assigneeRole === "HOUSEKEEPING");
    if (taskStatusFilter === "OPEN") {
      return roleTasks.filter((t) => String(t.status).toUpperCase() !== "COMPLETED");
    }
    if (taskStatusFilter === "COMPLETED") {
      return roleTasks.filter((t) => String(t.status).toUpperCase() === "COMPLETED");
    }
    return roleTasks;
  }, [tasks, taskStatusFilter]);

  const taskTotalPages = Math.max(
    1,
    Math.ceil(housekeepingTasks.length / TASKS_PER_PAGE)
  );
  const safeTaskPage = Math.min(taskPage, taskTotalPages);
  const paginatedTasks = housekeepingTasks.slice(
    (safeTaskPage - 1) * TASKS_PER_PAGE,
    safeTaskPage * TASKS_PER_PAGE
  );

  const historyTotalPages = Math.max(
    1,
    Math.ceil(turnoverLogs.length / HISTORY_PER_PAGE)
  );
  const safeHistoryPage = Math.min(historyPage, historyTotalPages);
  const paginatedHistory = turnoverLogs.slice(
    (safeHistoryPage - 1) * HISTORY_PER_PAGE,
    safeHistoryPage * HISTORY_PER_PAGE
  );

  const invalidateAll = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["housekeeping-rooms"] }),
      queryClient.invalidateQueries({ queryKey: ["receptionist-rooms"] }),
      queryClient.invalidateQueries({ queryKey: ["admin-rooms"] }),
      queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
    ]);
    broadcastHousekeepingSync();
    syncLocalState();
  }, [queryClient, syncLocalState]);

  const handleRoomStatusChange = async (room, nextStatus) => {
    const id = String(getId(room) || "");
    if (!id || busyRoomId === id) return;

    const roomNumber = String(room?.roomNumber || id);
    const prevStatus = getRoomStatus(room);

    if (roomNumber) {
      const transition = transitionRoomStatus(roomNumber, nextStatus, {
        lockedForWalkIn: nextStatus !== "AVAILABLE",
      });
      if (!transition.ok) {
        setFeedback({ type: "error", text: transition.reason });
        return;
      }
    }

    setBusyRoomId(id);
    try {
      const backend = await syncRoomStatusToBackend(id, nextStatus);
      const updatedAt = new Date().toISOString();

      setRoomOverrides((prev) => ({
        ...prev,
        [id]: { status: nextStatus, updatedAt },
        ...(roomNumber ? { [roomNumber]: { status: nextStatus, updatedAt } } : {}),
      }));

      const staffName = user?.fullName || user?.email || "Housekeeping";
      const logEntry = {
        id: `hk_${Date.now()}_${id}`,
        roomId: id,
        roomNumber,
        fromStatus: prevStatus,
        toStatus: nextStatus,
        staffName,
        synced: backend.synced,
        createdAt: updatedAt,
      };
      setTurnoverLogs((prev) => [logEntry, ...prev]);

      if (nextStatus === "AVAILABLE") {
        tasks
          .filter(
            (t) =>
              t.assigneeRole === "HOUSEKEEPING" &&
              String(t.status).toUpperCase() !== "COMPLETED" &&
              String(t.roomNumber || "") === roomNumber
          )
          .forEach((t) => {
            updateStaffTaskStatus(t.id, "COMPLETED");
            syncTaskStatusToBackend(t.id, "COMPLETED");
          });
      }

      await invalidateAll();

      setSlipModal({
        slipNo: `HK-${roomNumber.slice(-4)}-${Date.now().toString().slice(-4)}`,
        roomNumber,
        roomTitle: room?.title || room?.type || "Guest Room",
        fromStatus: prevStatus,
        toStatus: nextStatus,
        staffName,
        synced: backend.synced,
        issuedAt: updatedAt,
      });

      setFeedback({
        type: "success",
        text:
          nextStatus === "AVAILABLE"
            ? `Room #${roomNumber} cleaned & marked AVAILABLE (unlocked for Receptionist walk-ins).`
            : `Room #${roomNumber} updated to ${nextStatus}.`,
      });
    } finally {
      setBusyRoomId("");
    }
  };

  const handleTaskStatus = async (taskId, nextStatus) => {
    updateStaffTaskStatus(taskId, nextStatus);
    const backend = await syncTaskStatusToBackend(taskId, nextStatus);
    broadcastHousekeepingSync();
    syncLocalState();
    setFeedback({
      type: "success",
      text: backend.synced
        ? `Task marked ${nextStatus} (synced with server).`
        : `Task marked ${nextStatus} (synced locally).`,
    });
  };

  const handleCreateTask = (e) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    createStaffTask({
      title: newTaskTitle.trim(),
      assigneeRole: "HOUSEKEEPING",
      roomNumber: newTaskRoom.trim(),
      priority: newTaskPriority,
      notes: "Created from Housekeeping desk",
      createdBy: user?.fullName || user?.email || "Housekeeping",
    });
    setNewTaskTitle("");
    setNewTaskRoom("");
    broadcastHousekeepingSync();
    syncLocalState();
    setFeedback({ type: "success", text: "Housekeeping task added." });
  };

  const openTasksCount = useMemo(
    () =>
      tasks.filter(
        (t) =>
          t.assigneeRole === "HOUSEKEEPING" &&
          String(t.status).toUpperCase() !== "COMPLETED"
      ).length,
    [tasks]
  );

  const navItems = [
    { id: "overview", label: "Overview", icon: LayoutDashboard, badge: null },
    {
      id: "rooms",
      label: "Rooms Queue",
      icon: Sparkles,
      badge: roomCounts.actionNeeded || null,
    },
    { id: "tasks", label: "Tasks", icon: ClipboardCheck, badge: openTasksCount || null },
    { id: "history", label: "History", icon: History, badge: turnoverLogs.length || null },
  ];

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-base-300 px-3.5 py-4">
        {(!sidebarCollapsed || isMobile) && (
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-widest text-primary">
              Explorify
            </p>
            <h2 className="truncate text-sm font-bold text-base-content">
              Housekeeping
            </h2>
          </div>
        )}
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="btn btn-ghost btn-xs btn-square border border-base-300"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setSidebarCollapsed((p) => !p)}
            className="btn btn-ghost btn-xs btn-square ml-auto border border-base-300"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1.5 p-2.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                if (isMobile) setMobileNavOpen(false);
              }}
              className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                isActive
                  ? "bg-primary text-primary-content shadow-xs"
                  : "text-base-content/75 hover:bg-base-200 hover:text-base-content"
              }`}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Icon className="h-4 w-4 shrink-0" />
                {(!sidebarCollapsed || isMobile) && (
                  <span className="truncate">{item.label}</span>
                )}
              </span>
              {(!sidebarCollapsed || isMobile) && typeof item.badge === "number" && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    isActive
                      ? "bg-primary-content/20 text-primary-content"
                      : "bg-base-200 text-base-content/70"
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {(!sidebarCollapsed || isMobile) && (
        <div className="border-t border-base-300 p-3">
          <div className="rounded-xl border border-base-300 bg-base-200/50 p-3 text-xs">
            <p className="font-semibold text-warning">
              Needs Cleaning: {roomCounts.cleaning}
            </p>
            <p className="mt-0.5 text-base-content/65">
              Ready (Available): {roomCounts.available}
            </p>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex min-h-screen w-full bg-base-200/40 text-base-content">
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #explorify-hk-slip, #explorify-hk-slip * {
            visibility: visible !important;
          }
          #explorify-hk-slip {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            box-shadow: none !important;
            border: none !important;
            background: #ffffff !important;
            color: #0f172a !important;
          }
          .no-print { display: none !important; }
        }
      `}</style>

      <aside
        className={`hidden shrink-0 border-r border-base-300 bg-base-100 transition-all duration-200 md:block ${
          sidebarCollapsed ? "w-20" : "w-64"
        }`}
      >
        <div className="sticky top-0 h-screen overflow-y-auto">
          {renderSidebarContent(false)}
        </div>
      </aside>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 border-r border-base-300 bg-base-100 shadow-xl">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-base-300 bg-base-100/90 px-4 py-3.5 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="btn btn-ghost btn-sm btn-square border border-base-300 md:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <h1 className="text-lg font-bold tracking-tight sm:text-xl">
                Housekeeping Workspace
              </h1>
              <p className="text-xs text-base-content/65">
                Checkout cleaning queue, maintenance, turnover checklist, and tasks
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => invalidateAll()}
            className="btn btn-outline btn-xs gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Sync Queue
          </button>
        </header>

        <main className="w-full flex-1 space-y-6 p-4 sm:p-6">
          {feedback && (
            <div
              className={`flex items-center justify-between rounded-xl border px-4 py-2.5 text-sm font-medium ${
                feedback.type === "error"
                  ? "border-error/40 bg-error/10 text-error"
                  : "border-success/40 bg-success/10 text-success"
              }`}
            >
              <span>{feedback.text}</span>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className="text-xs underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {activeTab === "overview" && (
            <OverviewTab
              roomCounts={roomCounts}
              openTasksCount={openTasksCount}
              turnoverLogsCount={turnoverLogs.length}
              onNavigateTab={setActiveTab}
              onSelectRoomFilter={(status) => {
                setRoomStatusFilter(status);
                setRoomPage(1);
              }}
            />
          )}

          {activeTab === "rooms" && (
            <RoomsQueueTab
              roomsCount={rooms.length}
              roomCounts={roomCounts}
              roomStatusFilter={roomStatusFilter}
              setRoomStatusFilter={setRoomStatusFilter}
              setRoomPage={setRoomPage}
              roomSearch={roomSearch}
              setRoomSearch={setRoomSearch}
              paginatedRooms={paginatedRooms}
              filteredRooms={filteredRooms}
              safeRoomPage={safeRoomPage}
              roomTotalPages={roomTotalPages}
              busyRoomId={busyRoomId}
              onRoomStatusChange={handleRoomStatusChange}
            />
          )}

          {activeTab === "tasks" && (
            <TasksTab
              newTaskTitle={newTaskTitle}
              setNewTaskTitle={setNewTaskTitle}
              newTaskRoom={newTaskRoom}
              setNewTaskRoom={setNewTaskRoom}
              newTaskPriority={newTaskPriority}
              setNewTaskPriority={setNewTaskPriority}
              onCreateTask={handleCreateTask}
              taskStatusFilter={taskStatusFilter}
              setTaskStatusFilter={setTaskStatusFilter}
              setTaskPage={setTaskPage}
              paginatedTasks={paginatedTasks}
              housekeepingTasks={housekeepingTasks}
              safeTaskPage={safeTaskPage}
              taskTotalPages={taskTotalPages}
              onTaskStatus={handleTaskStatus}
            />
          )}

          {activeTab === "history" && (
            <HistoryTab
              paginatedHistory={paginatedHistory}
              turnoverLogsCount={turnoverLogs.length}
              safeHistoryPage={safeHistoryPage}
              historyTotalPages={historyTotalPages}
              setHistoryPage={setHistoryPage}
            />
          )}
        </main>
      </div>

      <TurnoverSlipModal slipModal={slipModal} onClose={() => setSlipModal(null)} />
    </div>
  );
}
