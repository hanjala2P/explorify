import React from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  MapPin,
  Calendar,
  Users,
  User,
  Mail,
  Phone,
  CreditCard,
  FileText,
  ExternalLink,
  XCircle,
  Download,
} from 'lucide-react';
import { downloadBookingInvoice } from '../../utils/downloadInvoice';

const BookingDetailsModal = ({ booking, onClose, onCancel, isCancelling }) => {
  if (!booking) return null;

  const isCancelled = booking.status === 'Cancelled';

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/50 backdrop-blur-xs"
        />

        {/* Modal Content */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ duration: 0.2 }}
          className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-base-300 bg-base-100 p-6 shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-4 border-b border-base-300 pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-semibold text-base-content/60">
                  #{booking.id}
                </span>
                <span
                  className={`badge badge-sm font-semibold ${
                    isCancelled ? 'badge-error badge-outline' : 'badge-success'
                  }`}
                >
                  {booking.status}
                </span>
                {booking.paymentStatus && (
                  <span className="badge badge-sm badge-outline badge-primary font-medium">
                    {booking.paymentStatus}
                  </span>
                )}
              </div>
              <h2 className="mt-1.5 text-xl font-bold">{booking.roomTitle}</h2>
              <p className="mt-0.5 flex items-center gap-1 text-xs text-base-content/70">
                <MapPin className="h-3.5 w-3.5 text-primary" />
                {booking.location}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="btn btn-ghost btn-sm btn-square rounded-xl"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Room Image Banner (if available) */}
          {booking.image && (
            <div className="mt-4 h-44 overflow-hidden rounded-xl border border-base-300">
              <img
                src={booking.image}
                alt={booking.roomTitle}
                className="h-full w-full object-cover"
              />
            </div>
          )}

          {/* Stay & Guest Details Grid */}
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Trip Info */}
            <div className="space-y-2 rounded-xl border border-base-300/70 bg-base-200/40 p-4 text-sm">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-base-content/60">
                Trip Details
              </h3>
              <p className="flex items-center gap-2">
                <Calendar className="h-4 w-4 shrink-0 text-primary" />
                <span>
                  {booking.checkIn} → {booking.checkOut} ({booking.nights}{' '}
                  {booking.nights > 1 ? 'nights' : 'night'})
                </span>
              </p>
              <p className="flex items-center gap-2">
                <Users className="h-4 w-4 shrink-0 text-primary" />
                <span>{booking.guests}</span>
              </p>
            </div>

            {/* Guest Info */}
            <div className="space-y-2 rounded-xl border border-base-300/70 bg-base-200/40 p-4 text-sm">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-base-content/60">
                Guest Information
              </h3>
              <p className="flex items-center gap-2">
                <User className="h-4 w-4 shrink-0 text-primary" />
                <span>{booking.guestName || 'Guest'}</span>
              </p>
              {booking.guestEmail && (
                <p className="flex items-center gap-2 truncate">
                  <Mail className="h-4 w-4 shrink-0 text-primary" />
                  <span className="truncate">{booking.guestEmail}</span>
                </p>
              )}
              {booking.guestPhone && (
                <p className="flex items-center gap-2">
                  <Phone className="h-4 w-4 shrink-0 text-primary" />
                  <span>{booking.guestPhone}</span>
                </p>
              )}
            </div>
          </div>

          {/* Billing & Payment Summary */}
          <div className="mt-4 rounded-xl border border-base-300/70 bg-base-200/40 p-4 text-sm">
            <h3 className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-base-content/60">
              <CreditCard className="h-3.5 w-3.5 text-primary" />
              Payment & Billing
            </h3>

            <div className="grid grid-cols-2 gap-y-2 sm:grid-cols-4 sm:gap-x-4">
              <div>
                <p className="text-xs text-base-content/60">Method</p>
                <p className="font-semibold capitalize">
                  {booking.paymentMethod?.replace('-', ' ') || 'Online'}
                </p>
              </div>
              <div>
                <p className="text-xs text-base-content/60">Total Amount</p>
                <p className="font-bold">${booking.totalAmount}</p>
              </div>
              <div>
                <p className="text-xs text-base-content/60">Paid Now</p>
                <p className="font-bold text-success">
                  ${booking.paidAmount ?? booking.totalAmount}
                </p>
              </div>
              <div>
                <p className="text-xs text-base-content/60">Due at Check-in</p>
                <p className="font-bold text-primary">
                  ${booking.dueAmount ?? 0}
                </p>
              </div>
            </div>

            {booking.transactionId && (
              <p className="mt-3 border-t border-base-300/70 pt-2 text-xs text-base-content/75">
                Transaction ID:{' '}
                <span className="font-mono font-semibold">{booking.transactionId}</span>
              </p>
            )}
          </div>

          {/* Special Request */}
          {booking.specialRequest && (
            <div className="mt-4 rounded-xl border border-base-300/70 bg-base-200/40 p-4 text-sm">
              <h3 className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-base-content/60">
                <FileText className="h-3.5 w-3.5 text-primary" />
                Special Requests
              </h3>
              <p className="text-base-content/85">{booking.specialRequest}</p>
            </div>
          )}

          {/* Footer Actions */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-base-300 pt-4">
            <Link
              to={`/rooms/${booking.roomId}`}
              className="btn btn-ghost btn-sm gap-1.5 border border-base-300"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              View Room
            </Link>

            <div className="flex items-center gap-2">
              {!isCancelled && (
                <button
                  type="button"
                  disabled={isCancelling}
                  onClick={() => {
                    onCancel(booking.id);
                    onClose();
                  }}
                  className="btn btn-outline btn-error btn-sm gap-1.5"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Cancel Booking
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="btn btn-primary btn-sm"
              >
                Close
              </button>
              <button
  type="button"
  onClick={() => downloadBookingInvoice(booking)}
  className="btn btn-primary btn-sm gap-1.5 font-semibold"
>
  <Download className="h-4 w-4" />
  Download Invoice
</button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default BookingDetailsModal;
