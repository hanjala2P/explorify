import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, MotionConfig } from 'framer-motion';
import {
  Calendar,
  MapPin,
  Users,
  CheckCircle2,
  XCircle,
  ArrowRight,
  BookmarkCheck,
  Eye,
} from 'lucide-react';
import { useBookings, useCancelBooking } from '../../hooks/useBookings';
import BookingDetailsModal from '../Booking/BookingDetailsModal';

const MyBookings = () => {
  const location = useLocation();
  const showSuccess = Boolean(location.state?.bookingSuccess);

  const { data: bookings = [], isLoading, isError } = useBookings();
  const { mutate: cancelBooking, isPending: isCancelling } = useCancelBooking();

  const [selectedBooking, setSelectedBooking] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [toast, setToast] = useState(null); // { type: 'success' | 'error', message: string }

  const showToast = (type, message) => {
    setToast({ type, message });
  };

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleCancel = (id) => {
    setCancellingId(id);
    cancelBooking(id, {
      onSuccess: () => {
        showToast('success', 'Booking cancelled successfully.');
        setSelectedBooking((prev) =>
          prev?.id === id ? { ...prev, status: 'Cancelled' } : prev
        );
      },
      onError: (err) => {
        const message =
          err?.response?.data?.message ||
          err?.message ||
          'Failed to cancel booking. Please try again.';
        showToast('error', message);
      },
      onSettled: () => {
        setCancellingId(null);
      },
    });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Guest Portal
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              My Bookings
            </h1>
            <p className="mt-1 text-sm text-base-content/70">
              Click any booking to view full trip details, guest info, and payment status.
            </p>
          </div>

          <Link to="/rooms" className="btn btn-primary btn-sm gap-1.5">
            Book Another Stay
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {showSuccess && (
          <div className="mb-6 flex items-center gap-2.5 rounded-2xl border border-success/30 bg-success/10 p-4 text-sm font-medium text-success">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span>Your booking is confirmed! Click on it anytime to see full details.</span>
          </div>
        )}

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-36 animate-pulse rounded-2xl border border-base-300 bg-base-200/70"
              />
            ))}
          </div>
        ) : isError ? (
          <div className="rounded-2xl border border-error/30 bg-error/10 p-6 text-sm text-error">
            Unable to load your bookings right now.
          </div>
        ) : bookings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-base-300 bg-base-200/40 p-12 text-center">
            <BookmarkCheck className="mx-auto h-10 w-10 text-base-content/40" />
            <h2 className="mt-3 text-lg font-semibold">No bookings yet</h2>
            <p className="mt-1 text-sm text-base-content/70">
              Explore our hotel suites and hostel pods to reserve your next stay.
            </p>
            <Link to="/rooms" className="btn btn-primary btn-sm mt-5">
              Explore Rooms
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking, index) => {
              const isCancelled = booking.status === 'Cancelled';
              const isThisCancelling = isCancelling && cancellingId === booking.id;

              return (
                <motion.article
                  key={booking.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: index * 0.04 }}
                  onClick={() => setSelectedBooking(booking)}
                  className="flex cursor-pointer flex-col justify-between gap-4 rounded-2xl border border-base-300 bg-base-200/45 p-5 transition hover:border-primary/50 hover:shadow-md sm:flex-row sm:items-center"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-base-content/65">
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

                    <h2 className="text-lg font-semibold">{booking.roomTitle}</h2>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-base-content/75">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-primary" />
                        {booking.location}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-primary" />
                        {booking.checkIn} → {booking.checkOut} ({booking.nights}{' '}
                        {booking.nights > 1 ? 'nights' : 'night'})
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-primary" />
                        {booking.guests}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-base-300/70 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                    <div className="text-left sm:text-right">
                      <p className="text-xs text-base-content/65">Total</p>
                      <p className="text-xl font-bold text-primary">
                        ${booking.totalAmount}
                      </p>
                    </div>

                    <div
                      className="flex items-center gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedBooking(booking)}
                        className="btn btn-ghost btn-xs sm:btn-sm gap-1 border border-base-300 bg-base-100"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Details
                      </button>

                      {!isCancelled ? (
                        <button
                          type="button"
                          disabled={isThisCancelling}
                          onClick={() => handleCancel(booking.id)}
                          className="btn btn-outline btn-error btn-xs sm:btn-sm gap-1"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          {isThisCancelling ? 'Cancelling...' : 'Cancel'}
                        </button>
                      ) : (
                        <Link
                          to={`/rooms/${booking.roomId}`}
                          className="btn btn-primary btn-xs sm:btn-sm"
                        >
                          Book Again
                        </Link>
                      )}
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}

        {/* Booking Details Modal */}
        <BookingDetailsModal
          booking={selectedBooking}
          onClose={() => setSelectedBooking(null)}
          onCancel={handleCancel}
          isCancelling={isCancelling && cancellingId === selectedBooking?.id}
        />

        {/* Floating Toast */}
        {toast && (
          <div className="toast toast-top toast-end z-50 mt-16">
            <div
              role="alert"
              className={`alert shadow-lg ${
                toast.type === 'success' ? 'alert-success text-white' : 'alert-error text-white'
              }`}
            >
              {toast.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <XCircle className="h-4 w-4 shrink-0" />
              )}
              <span className="text-sm font-medium">{toast.message}</span>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="btn btn-ghost btn-xs text-white"
                aria-label="Close toast"
              >
                ✕
              </button>
            </div>
          </div>
        )}
      </div>
    </MotionConfig>
  );
};

export default MyBookings;
