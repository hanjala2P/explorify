import React, { useMemo, useState } from 'react';
import { Calendar, Search } from 'lucide-react';

const STATUS_OPTIONS = ['Confirmed', 'Checked-In', 'Completed', 'Cancelled'];

const badgeClass = (status) => {
  switch (status) {
    case 'Cancelled':
      return 'badge-error badge-outline';
    case 'Completed':
      return 'badge-neutral';
    case 'Checked-In':
      return 'badge-info';
    default:
      return 'badge-success';
  }
};

const AdminBookingsTab = ({
  bookings = [],
  onStatusChange,
  canUpdateStatus = true,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      const matchesStatus = statusFilter === 'All' || b.status === statusFilter;
      const matchesQuery =
        !q ||
        String(b.id).toLowerCase().includes(q) ||
        b.roomTitle?.toLowerCase().includes(q) ||
        b.guestName?.toLowerCase().includes(q) ||
        b.guestEmail?.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [bookings, search, statusFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-base-content/50" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by ID, guest, or room..."
            className="input input-bordered input-sm w-full bg-base-100 pl-9"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="select select-bordered select-sm bg-base-100 w-full sm:w-44"
        >
          <option value="All">All Statuses</option>
          {STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-base-300 bg-base-200/35 p-10 text-center text-sm text-base-content/70">
          No bookings match the current filter.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-base-300 bg-base-100">
          <table className="table table-zebra text-sm">
            <thead>
              <tr className="bg-base-200/70 text-xs uppercase text-base-content/70">
                <th>Booking</th>
                <th>Guest</th>
                <th>Dates</th>
                <th>Amount</th>
                <th>Status</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((b) => (
                <tr key={b.id}>
                  <td>
                    <p className="font-semibold">{b.roomTitle || 'Explorify Stay'}</p>
                    <p className="font-mono text-xs text-base-content/60">#{b.id}</p>
                  </td>
                  <td>
                    <p className="font-medium">{b.guestName || 'Guest'}</p>
                    <p className="text-xs text-base-content/60">{b.guestEmail || '-'}</p>
                  </td>
                  <td>
                    <span className="inline-flex items-center gap-1 text-xs">
                      <Calendar className="h-3.5 w-3.5 text-primary" />
                      {b.checkIn || '-'} → {b.checkOut || '-'}
                    </span>
                  </td>
                  <td className="font-bold text-primary">
                    ${Number(b.totalAmount || 0).toFixed(2)}
                  </td>
                  <td>
                    <span className={`badge badge-sm font-semibold ${badgeClass(b.status)}`}>
                      {b.status || 'Confirmed'}
                    </span>
                  </td>
                  <td className="text-right">
                    <select
                      disabled={!canUpdateStatus}
                      value={b.status || 'Confirmed'}
                      onChange={(e) => onStatusChange?.(b.id, e.target.value)}
                      className="select select-bordered select-xs bg-base-100"
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AdminBookingsTab;
