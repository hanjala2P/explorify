import React from 'react';
import { BedDouble, CalendarCheck2, CheckCircle2, DollarSign } from 'lucide-react';

const AdminStats = ({ totalRooms, totalBookings, confirmed, revenue }) => {
  const items = [
    { label: 'Total Rooms', value: totalRooms, icon: BedDouble, color: 'text-primary' },
    { label: 'Total Bookings', value: totalBookings, icon: CalendarCheck2, color: 'text-primary' },
    { label: 'Confirmed Stays', value: confirmed, icon: CheckCircle2, color: 'text-success' },
    { label: 'Active Revenue', value: `$${revenue}`, icon: DollarSign, color: 'text-success', highlight: true },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map(({ label, value, icon: Icon, color, highlight }) => (
        <div
          key={label}
          className="rounded-2xl border border-base-300 bg-base-200/45 p-5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-base-content/60">
              {label}
            </span>
            <Icon className={`h-5 w-5 ${color}`} />
          </div>
          <p className={`mt-2 text-3xl font-bold ${highlight ? 'text-primary' : ''}`}>
            {value}
          </p>
        </div>
      ))}
    </div>
  );
};

export default AdminStats;
