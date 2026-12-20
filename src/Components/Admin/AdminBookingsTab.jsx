import React from 'react';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';

const AdminBookingsTab = ({ bookings, onStatusChange }) => {
  if (bookings.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-base-300 bg-base-200/35 p-10 text-center text-sm text-base-content/70">
        No guest bookings yet. Once a guest books a room, it will appear here.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-base-300 bg-base-100">
      <table className="table table-zebra w-full text-sm">
        <thead>
          <tr className="bg-base-200/70 text-xs uppercase tracking-wider text-base-content/70">
            <th>Booking ID</th>
            <th>Guest</th>
            <th>Room</th>
            <th>Dates</th>
            <th>Payment</th>
            <th>Amount</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {bookings.map((booking) => (
            <tr key={booking.id}>
              <td className="font-mono text-xs font-semibold">#{booking.id}</td>
              <td>
                <p className="font-semibold">{booking.guestName || 'Guest'}</p>
                <p className="text-xs text-base-content/60">{booking.guestEmail}</p>
              </td>
              <td>{booking.roomTitle}</td>
              <td className="whitespace-nowrap text-xs">
                {booking.checkIn} → {booking.checkOut}
              </td>
              <td>
                <span className="badge badge-outline badge-sm capitalize">
                  {booking.paymentMethod?.replace('-', ' ') || 'Online'}
                </span>
              </td>
              <td className="font-bold text-primary">${booking.totalAmount}</td>
              <td>
                <span
                  className={`badge badge-sm font-semibold ${
                    booking.status === 'Cancelled'
                      ? 'badge-error badge-outline'
                      : booking.status === 'Pending'
                        ? 'badge-warning'
                        : 'badge-success'
                  }`}
                >
                  {booking.status}
                </span>
              </td>
              <td>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onStatusChange(booking.id, 'Confirmed')}
                    title="Confirm"
                    className="btn btn-ghost btn-xs text-success"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onStatusChange(booking.id, 'Pending')}
                    title="Mark Pending"
                    className="btn btn-ghost btn-xs text-warning"
                  >
                    <Clock className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onStatusChange(booking.id, 'Cancelled')}
                    title="Cancel"
                    className="btn btn-ghost btn-xs text-error"
                  >
                    <XCircle className="h-4 w-4" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default AdminBookingsTab;
