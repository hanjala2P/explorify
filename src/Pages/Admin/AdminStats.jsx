import React from 'react';
import { BedDouble, BookmarkCheck, CheckCircle2, DollarSign } from 'lucide-react';

const AdminStats = ({
  totalRooms = 0,
  totalBookings = 0,
  confirmed = 0,
  revenue = 0,
}) => {
  const cards = [
    {
      label: 'Listed Rooms',
      value: totalRooms,
      sub: 'Active inventory',
      icon: BedDouble,
      accent: 'text-primary',
    },
    {
      label: 'Total Bookings',
      value: totalBookings,
      sub: 'All reservations',
      icon: BookmarkCheck,
      accent: 'text-info',
    },
    {
      label: 'Confirmed',
      value: confirmed,
      sub: 'Ready for check-in',
      icon: CheckCircle2,
      accent: 'text-success',
    },
    {
      label: 'Revenue',
      value: `$${Number(revenue || 0).toLocaleString()}`,
      sub: 'Excl. cancelled',
      icon: DollarSign,
      accent: 'text-amber-500',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-2xl border border-base-300 bg-base-200/45 p-5 shadow-xs"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-base-content/60">
                {card.label}
              </span>
              <Icon className={`h-5 w-5 ${card.accent}`} />
            </div>
            <p className="mt-2 text-3xl font-bold tracking-tight">{card.value}</p>
            <p className="mt-0.5 text-xs text-base-content/65">{card.sub}</p>
          </div>
        );
      })}
    </div>
  );
};

export default AdminStats;
