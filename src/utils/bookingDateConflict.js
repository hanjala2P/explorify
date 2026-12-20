const toUtcDayMs = (dateStr) => {
  if (!dateStr || typeof dateStr !== 'string') return NaN;
  const parts = dateStr.trim().split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return NaN;
  const [year, month, day] = parts;
  return Date.UTC(year, month - 1, day);
};

export const isValidDateRange = (checkIn, checkOut) => {
  const start = toUtcDayMs(checkIn);
  const end = toUtcDayMs(checkOut);
  return Number.isFinite(start) && Number.isFinite(end) && end > start;
};

export const doDateRangesOverlap = (startA, endA, startB, endB) => {
  const aStart = toUtcDayMs(startA);
  const aEnd = toUtcDayMs(endA);
  const bStart = toUtcDayMs(startB);
  const bEnd = toUtcDayMs(endB);

  if (
    !Number.isFinite(aStart) ||
    !Number.isFinite(aEnd) ||
    !Number.isFinite(bStart) ||
    !Number.isFinite(bEnd)
  ) {
    return false;
  }

  return aStart < bEnd && aEnd > bStart;
};

export const findBookingDateConflicts = ({
  bookings = [],
  roomId,
  roomTitle,
  checkIn,
  checkOut,
  ignoreBookingId = null,
}) => {
  if (!isValidDateRange(checkIn, checkOut)) return [];

  return bookings.filter((booking) => {
    if (!booking) return false;
    if (ignoreBookingId && String(booking.id) === String(ignoreBookingId)) return false;

    const status = (booking.status || '').toLowerCase();
    if (status === 'cancelled') return false;

    const sameRoom =
      (roomId && booking.roomId && String(booking.roomId) === String(roomId)) ||
      (roomTitle &&
        booking.roomTitle &&
        booking.roomTitle.trim().toLowerCase() === roomTitle.trim().toLowerCase());

    if (!sameRoom) return false;

    return doDateRangesOverlap(checkIn, checkOut, booking.checkIn, booking.checkOut);
  });
};

export const readStoredBookings = () => {
  try {
    const raw = localStorage.getItem('explorify-bookings');
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};
