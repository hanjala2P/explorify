import  { useState } from "react";

const NAV_ICONS = {
  rooms: (
    <svg
      className="w-4 h-4 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 10v11" />
      <path d="M21 10v11" />
      <path d="M3 15h18" />
      <path d="M6 15v-3a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v3" />
      <path d="M3 6h18" />
    </svg>
  ),
  properties: (
    <svg
      className="w-4 h-4 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 21h18" />
      <path d="M5 21V7l7-4 7 4v14" />
      <path d="M9 10h1" />
      <path d="M14 10h1" />
      <path d="M9 14h1" />
      <path d="M14 14h1" />
    </svg>
  ),
  categories: (
    <svg
      className="w-4 h-4 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </svg>
  ),
  bookings: (
    <svg
      className="w-4 h-4 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4" />
      <path d="M8 2v4" />
      <path d="M3 10h18" />
    </svg>
  ),
  users: (
    <svg
      className="w-4 h-4 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 2l7 4v6c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6l7-4z" />
      <path d="M9.5 12l1.8 1.8 3.7-3.8" />
    </svg>
  ),
};

export default function AdminShell({
  activeNav,
  onSelectNav,
  counts,
  userRole,
  rightHeaderAction,
  children,
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAdmin = String(userRole || "").toUpperCase() === "ADMIN";

  const navItems = [
    { id: "rooms", label: "Rooms", badge: counts?.rooms ?? 0 },
    { id: "properties", label: "Properties", badge: counts?.properties ?? 0 },
    { id: "categories", label: "Categories", badge: counts?.categories ?? 0 },
    { id: "bookings", label: "Bookings", badge: counts?.bookings ?? 0 },
    ...(isAdmin
      ? [{ id: "users", label: "Roles & Staff", badge: counts?.users ?? null }]
      : []),
  ];

  return (
    <div className="min-h-screen bg-base-200 text-base-content flex transition-colors">
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-30 bg-neutral/60 backdrop-blur-[1px] md:hidden"
        />
      )}

      <aside
        className={`fixed md:sticky top-0 h-screen z-40 shrink-0 bg-base-100 border-r border-base-300 transition-all duration-200 flex flex-col justify-between ${
          collapsed ? "md:w-20" : "md:w-64"
        } w-64 ${mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}
      >
        <div className="p-4 space-y-6">
          <div className="flex items-center justify-between gap-2">
            <div className={`min-w-0 flex-1 overflow-hidden ${collapsed ? "md:hidden" : ""}`}>
              <p className="text-[11px] uppercase tracking-widest text-primary font-semibold truncate">
                Explorify
              </p>
              <h2 className="text-sm sm:text-base font-bold leading-tight truncate">
                Admin Studio
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="hidden md:inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-base-300 bg-base-200 hover:border-primary text-sm"
            >
              {collapsed ? "»" : "«"}
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="md:hidden h-9 w-9 shrink-0 rounded-lg border border-base-300"
            >
              ✕
            </button>
          </div>

          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={collapsed ? item.label : undefined}
                  onClick={() => {
                    onSelectNav(item.id);
                    setMobileOpen(false);
                  }}
                  className={`w-full flex items-center ${
                    collapsed ? "md:justify-center" : "justify-between"
                  } gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                    active
                      ? "bg-primary text-primary-content"
                      : "text-base-content/80 hover:bg-base-200"
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    {NAV_ICONS[item.id]}
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </span>

                  {!collapsed && item.badge !== null && (
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${
                        active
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
        </div>

        <div className="p-4 border-t border-base-300 text-xs text-base-content/60 truncate">
          {!collapsed ? "30/70 Studio Layout" : "30/70"}
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 bg-base-100/90 backdrop-blur border-b border-base-300 px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="md:hidden rounded-lg border border-base-300 bg-base-200 px-3 py-2 text-sm"
            >
              ☰
            </button>
            <h1 className="text-base sm:text-lg font-semibold capitalize truncate">
              {activeNav === "users" ? "Roles & Staff Workspace" : `${activeNav} Workspace`}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {rightHeaderAction}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
