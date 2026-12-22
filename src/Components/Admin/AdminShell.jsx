import React, { useMemo, useState } from "react";
import {
  LayoutDashboard,
  BedDouble,
  Building2,
  FolderKanban,
  CalendarCheck,
  ClipboardList,
  Wallet,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

const NAV_ITEMS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard, countKey: null },
  { id: "rooms", label: "Rooms", icon: BedDouble, countKey: "rooms" },
  { id: "properties", label: "Properties", icon: Building2, countKey: "properties" },
  { id: "categories", label: "Categories", icon: FolderKanban, countKey: "categories" },
  { id: "bookings", label: "Bookings", icon: CalendarCheck, countKey: "bookings" },
  {
    id: "tasks",
    label: "Staff Tasks",
    icon: ClipboardList,
    countKey: null,
    managerOnly: true,
  },
  {
    id: "earnings",
    label: "Earnings",
    icon: Wallet,
    countKey: null,
    adminOnly: true,
  },
  {
    id: "users",
    label: "Roles & Staff",
    icon: ShieldCheck,
    countKey: null,
    adminOnly: true,
  },
];

const WORKSPACE_TITLES = {
  overview: "Overview Workspace",
  rooms: "Rooms Workspace",
  properties: "Properties Workspace",
  categories: "Categories Workspace",
  bookings: "Bookings Workspace",
  tasks: "Staff Tasks Workspace",
  earnings: "Earnings Workspace",
  users: "Roles & Staff Workspace",
};

const AdminWorkspaceSkeleton = () => (
  <div className="space-y-6">
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {[1, 2, 3, 4].map((n) => (
        <div
          key={n}
          className="h-28 animate-pulse rounded-2xl border border-base-300 bg-base-100 p-5"
        />
      ))}
    </div>
    <div className="h-72 animate-pulse rounded-2xl border border-base-300 bg-base-100 p-5" />
  </div>
);

export default function AdminShell({
  activeNav = "overview",
  onSelectNav,
  showRoleManager = true,
  showStaffTasks = false,
  isLoading = true,
  counts = {},
  rightHeaderAction = null,
  children,
}) {
  const [collapsed, setCollapsed] = useState(false);

  const visibleNavItems = useMemo(
    () =>
      NAV_ITEMS.filter((item) => {
        if (item.adminOnly) return showRoleManager;
        if (item.managerOnly) return !showRoleManager && showStaffTasks;
        return true;
      }),
    [showRoleManager, showStaffTasks]
  );

  const safeActiveNav = visibleNavItems.some((item) => item.id === activeNav)
    ? activeNav
    : "overview";

  const headerTitle =
    !showRoleManager && safeActiveNav === "overview"
      ? "Manager Workspace"
      : WORKSPACE_TITLES[safeActiveNav] ||
        (showRoleManager ? "Admin Workspace" : "Manager Workspace");

  return (
    <div className="flex min-h-screen bg-base-200/40 text-base-content">
      <aside
        className={`shrink-0 border-r border-base-300 bg-base-100 transition-all duration-200 ${
          collapsed ? "w-20" : "w-60"
        }`}
      >
        <div className="flex items-center justify-between border-b border-base-300 px-4 py-4">
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-widest text-primary">
                Explorify
              </p>
              <h2 className="truncate text-sm font-bold text-base-content">
                {showRoleManager ? "Admin Studio" : "Manager Studio"}
              </h2>
            </div>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="btn btn-ghost btn-xs btn-square ml-auto border border-base-300"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="space-y-1.5 p-3" aria-label="Admin sidebar navigation">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = safeActiveNav === item.id;
            const count = item.countKey ? counts?.[item.countKey] : null;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectNav?.(item.id)}
                title={collapsed ? item.label : undefined}
                className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? "bg-primary text-primary-content shadow-xs"
                    : "text-base-content/75 hover:bg-base-200 hover:text-base-content"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </span>

                {!collapsed && typeof count === "number" && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      isActive
                        ? "bg-primary-content/20 text-primary-content"
                        : "bg-base-200 text-base-content/70"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-base-300 bg-base-100/80 px-5 py-4 backdrop-blur">
          <h1 className="text-lg font-bold tracking-tight sm:text-xl">
            {headerTitle}
          </h1>
          {rightHeaderAction}
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {isLoading ? <AdminWorkspaceSkeleton /> : children}
        </main>
      </div>
    </div>
  );
}
