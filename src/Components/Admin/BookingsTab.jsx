import React, { useMemo, useState } from "react";
import AdminBookingRequests from "./AdminBookingRequests";
import Pagination from "./Pagination";

const ITEMS_PER_PAGE = 12;

export default function BookingsTab({
  bookings = [],
  isLoading = false,
  onRefresh,
  onApprove,
  onReject,
  onSelectGuest,
}) {
  const [page, setPage] = useState(1);

  const safeBookings = useMemo(
    () => (Array.isArray(bookings) ? bookings : []),
    [bookings]
  );
  const paginatedBookings = useMemo(() => {
    const maxPage = Math.max(1, Math.ceil(safeBookings.length / ITEMS_PER_PAGE));
    const current = Math.min(page, maxPage);
    const start = (current - 1) * ITEMS_PER_PAGE;
    return safeBookings.slice(start, start + ITEMS_PER_PAGE);
  }, [safeBookings, page]);

  return (
    <div>
      <AdminBookingRequests
        bookings={paginatedBookings}
        isLoading={isLoading}
        onRefresh={onRefresh}
        onApprove={onApprove}
        onReject={onReject}
        onSelectGuest={onSelectGuest}
      />
      <Pagination
        currentPage={page}
        totalItems={safeBookings.length}
        pageSize={ITEMS_PER_PAGE}
        onPageChange={setPage}
        label="bookings"
      />
    </div>
  );
}
