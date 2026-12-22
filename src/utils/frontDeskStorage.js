const CASH_LEDGER_KEY = "explorify_cash_ledger_v1";
const WALKIN_KEY = "explorify_walkin_bookings_v1";
const REVIEW_ELIGIBILITY_KEY = "explorify_review_eligible_v1";
const PAID_BOOKINGS_KEY = "explorify_paid_bookings_v1";

const safeRead = (key) => {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const safeWrite = (key, value, eventName) => {
  if (typeof window === "undefined") return;
  localStorage.setItem(key, JSON.stringify(value));
  if (eventName) window.dispatchEvent(new Event(eventName));
};

export function recordHandCashPayment({
  bookingId,
  roomNumber = "",
  guestName = "Guest",
  amount = 0,
  collectedBy = "Receptionist",
  note = "",
}) {
  const entries = safeRead(CASH_LEDGER_KEY);
  const record = {
    id: `cash_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    bookingId: String(bookingId || ""),
    roomNumber: String(roomNumber || ""),
    guestName: String(guestName || "Guest").trim(),
    amount: Number(amount) || 0,
    method: "HAND_CASH",
    status: "COLLECTED",
    collectedBy,
    note,
    createdAt: new Date().toISOString(),
  };
  const next = [record, ...entries];
  safeWrite(CASH_LEDGER_KEY, next, "frontdesk:updated");
  return record;
}

export function readCashLedger() {
  return safeRead(CASH_LEDGER_KEY);
}

export function createInstantWalkInBooking({
  roomId,
  roomNumber,
  roomTitle = "",
  guestName,
  guestEmail = "",
  nights = 1,
  amount = 0,
  paymentMethod = "HAND_CASH",
  createdBy = "Receptionist",
}) {
  const list = safeRead(WALKIN_KEY);
  const booking = {
    id: `walkin_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type: "WALK_IN",
    roomId: roomId || "",
    roomNumber: String(roomNumber || ""),
    roomTitle,
    guestName: String(guestName || "Walk-in Guest").trim(),
    guestEmail: String(guestEmail || "").trim().toLowerCase(),
    nights: Math.max(1, Number(nights) || 1),
    amount: Number(amount) || 0,
    paymentMethod,
    status: "CHECKED_IN",
    createdBy,
    createdAt: new Date().toISOString(),
  };
  safeWrite(WALKIN_KEY, [booking, ...list], "frontdesk:updated");

  if (Number(amount) > 0 && paymentMethod === "HAND_CASH") {
    recordHandCashPayment({
      bookingId: booking.id,
      roomNumber,
      guestName: booking.guestName,
      amount,
      collectedBy: createdBy,
      note: "Instant walk-in room assignment",
    });
  }

  grantReviewEligibility({
    bookingId: booking.id,
    roomId,
    roomNumber,
    guestEmail: booking.guestEmail,
    guestName: booking.guestName,
  });

  return booking;
}

export function readWalkInBookings() {
  return safeRead(WALKIN_KEY);
}

export function grantReviewEligibility({
  bookingId,
  roomId = "",
  roomNumber = "",
  guestEmail = "",
  guestName = "",
}) {
  const list = safeRead(REVIEW_ELIGIBILITY_KEY);
  const normalizedEmail = String(guestEmail || "").trim().toLowerCase();
  const normalizedBookingId = String(bookingId || "");
  const normalizedRoomId = String(roomId || "");
  const normalizedRoomNumber = String(roomNumber || "");

  const matchIndex = list.findIndex(
    (item) =>
      (normalizedBookingId && String(item.bookingId) === normalizedBookingId) ||
      (normalizedEmail &&
        normalizedRoomNumber &&
        item.guestEmail === normalizedEmail &&
        String(item.roomNumber) === normalizedRoomNumber) ||
      (normalizedEmail &&
        normalizedRoomId &&
        item.guestEmail === normalizedEmail &&
        String(item.roomId) === normalizedRoomId)
  );

  if (matchIndex !== -1) {
    const existing = list[matchIndex];
    const updated = {
      ...existing,
      bookingId: existing.bookingId || normalizedBookingId,
      roomId: existing.roomId || normalizedRoomId,
      roomNumber: existing.roomNumber || normalizedRoomNumber,
      guestEmail: existing.guestEmail || normalizedEmail,
      guestName: existing.guestName || guestName,
      eligible: true,
      unlockedAt: existing.unlockedAt || new Date().toISOString(),
    };
    const next = list.map((item, idx) => (idx === matchIndex ? updated : item));
    safeWrite(REVIEW_ELIGIBILITY_KEY, next, "frontdesk:updated");
    return next;
  }

  const entry = {
    id: `rev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    bookingId: normalizedBookingId,
    roomId: normalizedRoomId,
    roomNumber: normalizedRoomNumber,
    guestEmail: normalizedEmail,
    guestName,
    eligible: true,
    unlockedAt: new Date().toISOString(),
  };
  const next = [entry, ...list];
  safeWrite(REVIEW_ELIGIBILITY_KEY, next, "frontdesk:updated");
  return next;
}

export function markBookingPaidAndEligible({
  bookingId,
  roomId = "",
  roomNumber = "",
  guestEmail = "",
  guestName = "",
  amount = 0,
  method = "ONLINE_PAID",
}) {
  const paidList = safeRead(PAID_BOOKINGS_KEY);
  const normalizedEmail = String(guestEmail || "").trim().toLowerCase();
  const normalizedBookingId = String(bookingId || "");
  const normalizedRoomId = String(roomId || "");
  const normalizedRoomNumber = String(roomNumber || "");

  const record = {
    id: `pay_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    bookingId: normalizedBookingId,
    roomId: normalizedRoomId,
    roomNumber: normalizedRoomNumber,
    guestEmail: normalizedEmail,
    guestName: String(guestName || "").trim(),
    amount: Number(amount) || 0,
    method,
    paid: true,
    paidAt: new Date().toISOString(),
  };

  const filtered = paidList.filter(
    (p) =>
      !(
        (normalizedBookingId && String(p.bookingId) === normalizedBookingId) ||
        (normalizedEmail &&
          normalizedRoomId &&
          p.guestEmail === normalizedEmail &&
          String(p.roomId) === normalizedRoomId)
      )
  );

  safeWrite(PAID_BOOKINGS_KEY, [record, ...filtered], "frontdesk:updated");

  grantReviewEligibility({
    bookingId: normalizedBookingId,
    roomId: normalizedRoomId,
    roomNumber: normalizedRoomNumber,
    guestEmail: normalizedEmail,
    guestName: record.guestName,
  });

  return record;
}

export function readPaidBookings() {
  return safeRead(PAID_BOOKINGS_KEY);
}

export function hasPaidForRoom({
  bookingId = "",
  roomId = "",
  roomNumber = "",
  guestEmail = "",
}) {
  const paidList = safeRead(PAID_BOOKINGS_KEY);
  const normalizedEmail = String(guestEmail || "").trim().toLowerCase();

  return paidList.some((p) => {
    if (!p?.paid) return false;
    if (bookingId && String(p.bookingId) === String(bookingId)) return true;
    const sameGuest = normalizedEmail ? p.guestEmail === normalizedEmail : true;
    if (!sameGuest) return false;
    if (roomId && String(p.roomId) === String(roomId)) return true;
    if (roomNumber && String(p.roomNumber) === String(roomNumber)) return true;
    return false;
  });
}

export function canGuestLeaveReview({ bookingId, roomId, roomNumber, guestEmail }) {
  if (hasPaidForRoom({ bookingId, roomId, roomNumber, guestEmail })) {
    return true;
  }

  const list = safeRead(REVIEW_ELIGIBILITY_KEY);
  const normalizedEmail = String(guestEmail || "").trim().toLowerCase();
  return list.some(
    (item) =>
      item.eligible &&
      ((bookingId && String(item.bookingId) === String(bookingId)) ||
        (roomId &&
          String(item.roomId) === String(roomId) &&
          (!normalizedEmail || item.guestEmail === normalizedEmail)) ||
        (roomNumber &&
          String(item.roomNumber) === String(roomNumber) &&
          (!normalizedEmail || item.guestEmail === normalizedEmail)))
  );
}
