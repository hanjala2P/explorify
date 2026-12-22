import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Banknote,
  BedDouble,
  ClipboardCheck,
  DoorOpen,
  History,
  LayoutDashboard,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Wallet,
  X,
} from "lucide-react";
import { bookingApi } from "../../api/bookingApi";
import { useAuth } from "../../context/AuthContext";
import {
  createStaffTask,
  readStaffTasks,
  updateStaffTaskStatus,
} from "../../utils/staffTaskStorage";
import {
  createInstantWalkInBooking,
  grantReviewEligibility,
  markBookingPaidAndEligible,
  readCashLedger,
  readWalkInBookings,
  recordHandCashPayment,
} from "../../utils/frontDeskStorage";
import {
  canAssignWalkIn,
  checkoutRoomToCleaning,
  subscribeHotelSync,
  transitionRoomStatus,
} from "../../utils/hotelSync";
import {
  API_BASE,
  STAY_OVERRIDES_KEY,
  broadcastFrontDeskSync,
  getAuthHeaders,
  getId,
  isRoomBlockedForWalkIn,
  isSameLocalDay,
  readHotelRoomOverrides,
  readStayOverrides,
  syncCashToBackend,
  syncRoomStatusToBackend,
  syncTaskStatusToBackend,
  taskMatchesCurrentUser,
} from "./receptionist/receptionistHelpers";
import OverviewTab from "./receptionist/OverviewTab";
import FrontDeskTab from "./receptionist/FrontDeskTab";
import StaysTab from "./receptionist/StaysTab";
import TasksTab from "./receptionist/TasksTab";
import HistoryTab from "./receptionist/HistoryTab";
import AccountsTab from "./receptionist/AccountsTab";
import { ReceiptModal } from "./receptionist/ReceiptModal";
import { RefundModal } from "./receptionist/RefundModal";

export default function ReceptionistDashboard() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState("overview");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [walkInGuest, setWalkInGuest] = useState("");
  const [walkInEmail, setWalkInEmail] = useState("");
  const [selectedRoomId, setSelectedRoomId] = useState("");
  const [walkInAmount, setWalkInAmount] = useState("");
  const [collectCashNow, setCollectCashNow] = useState(true);

  const [cashInputs, setCashInputs] = useState({});
  const [confirmingId, setConfirmingId] = useState("");
  const [collectingId, setCollectingId] = useState("");
  const [stayActionId, setStayActionId] = useState("");

  const [cashFilter, setCashFilter] = useState("ALL");
  const [bookingStatusFilter, setBookingStatusFilter] = useState("ALL");
  const [bookingSearch, setBookingSearch] = useState("");
  const [bookingPage, setBookingPage] = useState(1);

  const [staysSubTab, setStaysSubTab] = useState("CHECKED_IN");
  const [staysPage, setStaysPage] = useState(1);

  const [stayOverrides, setStayOverrides] = useState(() => readStayOverrides());
  const [roomStatusOverrides, setRoomStatusOverrides] = useState({});
  const [hotelRoomOverrides, setHotelRoomOverrides] = useState(() =>
    readHotelRoomOverrides()
  );

  const [taskFilter, setTaskFilter] = useState("ALL_ROLE");
  const [taskPage, setTaskPage] = useState(1);

  const [historyTypeFilter, setHistoryTypeFilter] = useState("ALL");
  const [historyPage, setHistoryPage] = useState(1);

  const [ledgerPage, setLedgerPage] = useState(1);

  const [receiptSlip, setReceiptSlip] = useState(null);
  const [refundTarget, setRefundTarget] = useState(null);
  const [refundAmount, setRefundAmount] = useState("");
  const [refundNote, setRefundNote] = useState("");

  const [feedback, setFeedback] = useState(null);

  const [tasks, setTasks] = useState(() => readStaffTasks());
  const [cashLedger, setCashLedger] = useState(() => readCashLedger());
  const [walkIns, setWalkIns] = useState(() => readWalkInBookings());

  const BOOKINGS_PER_PAGE = 6;
  const STAYS_PER_PAGE = 8;
  const TASKS_PER_PAGE = 6;
  const HISTORY_PER_PAGE = 8;
  const LEDGER_PER_PAGE = 8;

  useEffect(() => {
    try {
      localStorage.setItem(STAY_OVERRIDES_KEY, JSON.stringify(stayOverrides));
    } catch {
      // Ignore storage quota issues
    }
  }, [stayOverrides]);

  const syncAllLocal = useCallback(() => {
    setTasks(readStaffTasks());
    setCashLedger(readCashLedger());
    setWalkIns(readWalkInBookings());
    setStayOverrides(readStayOverrides());
    setHotelRoomOverrides(readHotelRoomOverrides());
  }, []);

  useEffect(() => {
    const unsubscribeHotel = subscribeHotelSync(() => syncAllLocal());
    window.addEventListener("staff:tasks-updated", syncAllLocal);
    window.addEventListener("frontdesk:updated", syncAllLocal);
    window.addEventListener("storage", syncAllLocal);
    return () => {
      unsubscribeHotel?.();
      window.removeEventListener("staff:tasks-updated", syncAllLocal);
      window.removeEventListener("frontdesk:updated", syncAllLocal);
      window.removeEventListener("storage", syncAllLocal);
    };
  }, [syncAllLocal]);

  const bookingsQuery = useQuery({
    queryKey: ["bookings", "receptionist-queue"],
    queryFn: async () => {
      const json = await bookingApi.listBookings("limit=100");
      const raw = json?.data?.bookings ?? json?.bookings ?? json?.data ?? [];
      return Array.isArray(raw) ? raw : [];
    },
    staleTime: 1000 * 60 * 2,
  });

  const roomsQuery = useQuery({
    queryKey: ["receptionist-rooms"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/rooms?limit=100`, {
        headers: getAuthHeaders(),
      });
      const json = await res.json().catch(() => ({}));
      const raw = json?.data?.rooms ?? json?.rooms ?? json?.data ?? [];
      return Array.isArray(raw) ? raw : [];
    },
    staleTime: 1000 * 60 * 5,
  });

  const bookings = useMemo(() => {
    const raw = bookingsQuery.data ?? [];
    const seen = new Set();
    const out = [];
    for (const b of raw) {
      const id = String(getId(b) || "").trim();
      const guest = String(
        b?.guestName || b?.user?.fullName || b?.user?.email || ""
      ).trim();
      const room = String(b?.room?.roomNumber || b?.roomNumber || "").trim();
      const checkIn = String(b?.checkIn || b?.checkInDate || "").trim();
      const key = id || `${guest}|${room}|${checkIn}|${b?.status || ""}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(b);
    }
    return out;
  }, [bookingsQuery.data]);

  const rooms = useMemo(() => {
    const raw = roomsQuery.data ?? [];
    return raw.map((r) => {
      const rid = String(getId(r) || "");
      const roomNum = String(r?.roomNumber || "");
      const localOverride = roomNum ? hotelRoomOverrides[roomNum]?.status : "";
      const override = rid ? roomStatusOverrides[rid] : "";
      const finalStatus = localOverride || override || "";
      return finalStatus ? { ...r, status: finalStatus } : r;
    });
  }, [roomsQuery.data, roomStatusOverrides, hotelRoomOverrides]);

  const getEffectiveStatus = (booking) => {
    const id = String(getId(booking) || "");
    if (id && stayOverrides[id]?.status) return stayOverrides[id].status;
    return String(booking?.status || "PENDING").toUpperCase();
  };

  const collectedByBookingId = useMemo(() => {
    const map = new Map();
    for (const entry of cashLedger) {
      const bid = String(entry?.bookingId || "");
      if (!bid) continue;
      map.set(bid, (map.get(bid) || 0) + (Number(entry?.amount) || 0));
    }
    return map;
  }, [cashLedger]);

  const activeQueueBookings = useMemo(
    () => bookings.filter((b) => getEffectiveStatus(b) !== "CHECKED_OUT"),
    [bookings, stayOverrides]
  );

  const checkedInBookings = useMemo(
    () => bookings.filter((b) => getEffectiveStatus(b) === "CHECKED_IN"),
    [bookings, stayOverrides]
  );

  const checkedOutBookings = useMemo(
    () => bookings.filter((b) => getEffectiveStatus(b) === "CHECKED_OUT"),
    [bookings, stayOverrides]
  );

  const cashCounts = useMemo(() => {
    let collected = 0;
    let unpaid = 0;
    for (const b of activeQueueBookings) {
      const id = String(getId(b) || "");
      const amt = collectedByBookingId.get(id) || 0;
      if (amt > 0) collected += 1;
      else unpaid += 1;
    }
    return { collected, unpaid };
  }, [activeQueueBookings, collectedByBookingId]);

  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();
    return activeQueueBookings.filter((b) => {
      const id = String(getId(b) || "");
      const collectedAmt = collectedByBookingId.get(id) || 0;
      const status = getEffectiveStatus(b);

      if (cashFilter === "COLLECTED" && collectedAmt <= 0) return false;
      if (cashFilter === "UNPAID" && collectedAmt > 0) return false;
      if (bookingStatusFilter !== "ALL" && status !== bookingStatusFilter) return false;

      if (!q) return true;
      const guest = b?.guestName || b?.user?.fullName || b?.user?.email || "";
      const room = b?.room?.roomNumber || b?.roomNumber || "";
      return `${guest} ${room} ${status}`.toLowerCase().includes(q);
    });
  }, [
    activeQueueBookings,
    bookingSearch,
    cashFilter,
    bookingStatusFilter,
    collectedByBookingId,
    stayOverrides,
  ]);

  const bookingTotalPages = Math.max(
    1,
    Math.ceil(filteredBookings.length / BOOKINGS_PER_PAGE)
  );
  const safeBookingPage = Math.min(bookingPage, bookingTotalPages);
  const paginatedBookings = filteredBookings.slice(
    (safeBookingPage - 1) * BOOKINGS_PER_PAGE,
    safeBookingPage * BOOKINGS_PER_PAGE
  );

  const currentStaysList =
    staysSubTab === "CHECKED_IN" ? checkedInBookings : checkedOutBookings;
  const staysTotalPages = Math.max(
    1,
    Math.ceil(currentStaysList.length / STAYS_PER_PAGE)
  );
  const safeStaysPage = Math.min(staysPage, staysTotalPages);
  const paginatedStays = currentStaysList.slice(
    (safeStaysPage - 1) * STAYS_PER_PAGE,
    safeStaysPage * STAYS_PER_PAGE
  );

  const receptionistTasks = useMemo(() => {
    const roleTasks = tasks.filter((t) => t.assigneeRole === "RECEPTIONIST");
    if (taskFilter === "ALL_ROLE") return roleTasks;
    return roleTasks.filter((t) => taskMatchesCurrentUser(t, user));
  }, [tasks, taskFilter, user]);

  const taskTotalPages = Math.max(
    1,
    Math.ceil(receptionistTasks.length / TASKS_PER_PAGE)
  );
  const safeTaskPage = Math.min(taskPage, taskTotalPages);
  const paginatedTasks = receptionistTasks.slice(
    (safeTaskPage - 1) * TASKS_PER_PAGE,
    safeTaskPage * TASKS_PER_PAGE
  );

  const accounts = useMemo(() => {
    const handCash = cashLedger.reduce((s, x) => s + (Number(x?.amount) || 0), 0);
    const todayCash = cashLedger
      .filter((x) => isSameLocalDay(x?.createdAt))
      .reduce((s, x) => s + (Number(x?.amount) || 0), 0);
    const walkInTotal = walkIns.reduce((s, x) => s + (Number(x?.amount) || 0), 0);
    const confirmedBookingsRevenue = bookings
      .filter((b) =>
        ["CONFIRMED", "CHECKED_IN", "CHECKED_OUT", "COMPLETED", "PAID"].includes(
          getEffectiveStatus(b)
        )
      )
      .reduce(
        (s, b) =>
          s +
          (Number(b?.totalPrice ?? b?.totalAmount ?? b?.amount ?? b?.price ?? 0) || 0),
        0
      );

    return {
      handCash,
      todayCash,
      walkInTotal,
      confirmedBookingsRevenue,
      combinedTotal: handCash + walkInTotal + confirmedBookingsRevenue,
    };
  }, [cashLedger, walkIns, bookings, stayOverrides]);

  const ledgerTotalPages = Math.max(
    1,
    Math.ceil(cashLedger.length / LEDGER_PER_PAGE)
  );
  const safeLedgerPage = Math.min(ledgerPage, ledgerTotalPages);
  const paginatedLedger = cashLedger.slice(
    (safeLedgerPage - 1) * LEDGER_PER_PAGE,
    safeLedgerPage * LEDGER_PER_PAGE
  );

  const workHistory = useMemo(() => {
    const cashItems = cashLedger.map((c) => {
      const amt = Number(c.amount || 0);
      const isAdjustment = amt < 0 || String(c.method || "").includes("REFUND");
      return {
        id: c.id,
        type: "CASH",
        title: isAdjustment
          ? `Cash Adjustment / Refund — $${amt.toFixed(2)}`
          : `Hand Cash Collected — $${amt.toFixed(2)}`,
        subtitle: `${c.guestName || "Guest"} · ${
          c.roomNumber ? `Room #${c.roomNumber}` : "Front Desk"
        } · ${c.note || `By ${c.collectedBy || "Receptionist"}`}`,
        time: c.createdAt || "",
        raw: c,
      };
    });

    const walkInItems = walkIns.map((w) => ({
      id: w.id,
      type: "WALKIN",
      title: `Instant Walk-in Check-in — Room #${w.roomNumber || "—"}`,
      subtitle: `${w.guestName || "Guest"} · $${Number(w.amount || 0).toFixed(2)} · ${
        w.paymentMethod || "HAND_CASH"
      }`,
      time: w.createdAt || "",
      raw: w,
    }));

    const stayItems = Object.entries(stayOverrides).map(([bid, info]) => ({
      id: `stay_${bid}_${info.status}`,
      type: "STAY",
      title: `Guest ${
        info.status === "CHECKED_IN" ? "Checked In" : "Checked Out"
      } — Booking #${bid}`,
      subtitle:
        info.status === "CHECKED_OUT"
          ? "Moved to Stays → Checked-Out & Housekeeping CLEANING queue"
          : "Active stay in Stays → Checked-In",
      time: info.updatedAt || new Date().toISOString(),
    }));

    const taskItems = tasks
      .filter((t) => t.assigneeRole === "RECEPTIONIST" && t.status === "COMPLETED")
      .map((t) => ({
        id: `task_${t.id}`,
        type: "TASK",
        title: `Task [COMPLETED] — ${t.title}`,
        subtitle: `${t.roomNumber ? `Room #${t.roomNumber} · ` : ""}${
          t.assigneeName || "Receptionist"
        }`,
        time: t.updatedAt || t.createdAt || "",
      }));

    return [...cashItems, ...walkInItems, ...stayItems, ...taskItems].sort((a, b) => {
      const ta = new Date(a.time || 0).getTime();
      const tb = new Date(b.time || 0).getTime();
      return tb - ta;
    });
  }, [cashLedger, walkIns, tasks, stayOverrides]);

  const filteredHistory = useMemo(() => {
    if (historyTypeFilter === "ALL") return workHistory;
    return workHistory.filter((item) => item.type === historyTypeFilter);
  }, [workHistory, historyTypeFilter]);

  const historyTotalPages = Math.max(
    1,
    Math.ceil(filteredHistory.length / HISTORY_PER_PAGE)
  );
  const safeHistoryPage = Math.min(historyPage, historyTotalPages);
  const paginatedHistory = filteredHistory.slice(
    (safeHistoryPage - 1) * HISTORY_PER_PAGE,
    safeHistoryPage * HISTORY_PER_PAGE
  );

  const invalidateAdminAndBookingQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["bookings"] }),
      queryClient.invalidateQueries({ queryKey: ["admin-bookings"] }),
      queryClient.invalidateQueries({ queryKey: ["admin-rooms"] }),
      queryClient.invalidateQueries({ queryKey: ["housekeeping-rooms"] }),
      queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
    ]);
    broadcastFrontDeskSync();
    syncAllLocal();
  };

  const openReceiptForBooking = (booking, amount, label = "Official Cash Receipt") => {
    const id = String(getId(booking) || "WALK-IN");
    const roomNum = booking?.room?.roomNumber || booking?.roomNumber || "—";
    const roomTitle = booking?.room?.title || booking?.roomTitle || "Standard Room";
    const guestEmail =
      booking?.user?.email || booking?.guestEmail || booking?.email || "—";
    const guestName =
      booking?.guestName || booking?.user?.fullName || guestEmail || "Guest";
    const checkIn = booking?.checkIn || booking?.checkInDate || "";
    const checkOut = booking?.checkOut || booking?.checkOutDate || "";
    const paidAmount = Number(amount || 0);
    const subtotal = Number((paidAmount / 1.05).toFixed(2));
    const tax = Number((paidAmount - subtotal).toFixed(2));

    setReceiptSlip({
      receiptNo: `RCP-${id.slice(-6).toUpperCase()}-${Date.now().toString().slice(-4)}`,
      title: label,
      bookingId: id,
      guestName,
      guestEmail,
      roomNumber: roomNum,
      roomTitle,
      checkIn,
      checkOut,
      paymentMethod: "HAND CASH",
      subtotal,
      tax,
      amount: paidAmount,
      collectedBy: user?.fullName || user?.email || "Receptionist",
      issuedAt: new Date().toISOString(),
      note: "Settled at front desk counter. Thank you for staying with Explorify.",
    });
  };

  const handleTaskStatusChange = async (taskId, nextStatus) => {
    updateStaffTaskStatus(taskId, nextStatus);
    const backend = await syncTaskStatusToBackend(taskId, nextStatus);
    broadcastFrontDeskSync();
    syncAllLocal();
    setFeedback({
      type: "success",
      text: backend.synced
        ? `Task status updated to ${nextStatus} (synced to Manager & server).`
        : `Task status updated to ${nextStatus} (synced locally to Manager).`,
    });
  };

  const handleCheckInOut = async (booking, nextStayStatus) => {
    const id = getId(booking);
    if (!id || stayActionId === id) return;

    const roomId = getId(booking?.room) || booking?.roomId || "";
    const roomNum = booking?.room?.roomNumber || booking?.roomNumber || "";
    const guestName =
      booking?.guestName || booking?.user?.fullName || booking?.user?.email || "Guest";

    setStayActionId(id);
    try {
      try {
        await bookingApi.updateBookingStatus(id, { status: nextStayStatus });
      } catch {
        // Keep local stay override if backend rejects custom enum
      }

      setStayOverrides((prev) => ({
        ...prev,
        [String(id)]: { status: nextStayStatus, updatedAt: new Date().toISOString() },
      }));

      if (nextStayStatus === "CHECKED_IN") {
        if (roomNum) {
          transitionRoomStatus(roomNum, "OCCUPIED", {
            stayId: id,
            lockedForWalkIn: true,
          });
        }
        if (roomId) {
          setRoomStatusOverrides((prev) => ({ ...prev, [String(roomId)]: "OCCUPIED" }));
          await syncRoomStatusToBackend(roomId, "OCCUPIED");
        }
        setStaysSubTab("CHECKED_IN");
      } else if (nextStayStatus === "CHECKED_OUT") {
        if (roomNum) {
          checkoutRoomToCleaning({ stayId: id, roomNumber: roomNum });
        }
        if (roomId) {
          setRoomStatusOverrides((prev) => ({ ...prev, [String(roomId)]: "CLEANING" }));
          await syncRoomStatusToBackend(roomId, "CLEANING");
        }
        createStaffTask({
          title: "Checkout room cleaning & inspection",
          assigneeRole: "HOUSEKEEPING",
          roomNumber: roomNum,
          priority: "HIGH",
          notes: `Auto-queued after checkout for ${guestName}`,
          createdBy: user?.fullName || "Receptionist",
        });
        setStaysSubTab("CHECKED_OUT");
      }

      await invalidateAdminAndBookingQueries();
      setFeedback({
        type: "success",
        text:
          nextStayStatus === "CHECKED_IN"
            ? `${guestName} checked in → Room #${roomNum || "—"} marked OCCUPIED.`
            : `${guestName} checked out → Room #${roomNum || "—"} locked for CLEANING until Housekeeping marks AVAILABLE.`,
      });
    } finally {
      setStayActionId("");
    }
  };

  const handleConfirmBooking = async (booking) => {
    const id = getId(booking);
    if (!id || confirmingId === id) return;

    const roomNum = booking?.room?.roomNumber || booking?.roomNumber || "";
    const roomId = getId(booking?.room) || booking?.roomId || "";
    const guestEmail =
      booking?.user?.email || booking?.guestEmail || booking?.email || "";
    const guestName =
      booking?.guestName || booking?.user?.fullName || guestEmail || "Guest";
    const enteredCash = Number(
      cashInputs[id] ??
        booking?.totalPrice ??
        booking?.totalAmount ??
        booking?.amount ??
        0
    );

    setConfirmingId(id);
    try {
      await bookingApi.updateBookingStatus(id, { status: "CONFIRMED" });

      if (enteredCash > 0 && (collectedByBookingId.get(String(id)) || 0) <= 0) {
        recordHandCashPayment({
          bookingId: id,
          roomNumber: roomNum,
          guestName,
          amount: enteredCash,
          collectedBy: user?.fullName || user?.email || "Receptionist",
          note: "Confirmed at reception desk",
        });
        await syncCashToBackend({
          bookingId: id,
          amount: enteredCash,
          roomNumber: roomNum,
          guestName,
          note: "Confirmed at reception desk",
        });
      }

      markBookingPaidAndEligible({
        bookingId: id,
        roomId,
        roomNumber: roomNum,
        guestEmail,
        guestName,
        amount: enteredCash,
        method: enteredCash > 0 ? "HAND_CASH" : "CONFIRMED_AT_DESK",
      });

      setCashInputs((prev) => ({ ...prev, [id]: "" }));
      await invalidateAdminAndBookingQueries();
      if (enteredCash > 0) {
        openReceiptForBooking(booking, enteredCash, "Confirmation & Cash Receipt");
      }
      setFeedback({
        type: "success",
        text: `Booking confirmed, cash synced & review unlocked for ${guestName}`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err?.response?.data?.message ||
          err?.message ||
          "Failed to confirm booking on server.",
      });
    } finally {
      setConfirmingId("");
    }
  };

  const handleCollectCashOnly = async (booking) => {
    const id = getId(booking);
    if (!id || collectingId === id) return;
    if ((collectedByBookingId.get(String(id)) || 0) > 0) return;

    const roomNum = booking?.room?.roomNumber || booking?.roomNumber || "";
    const roomId = getId(booking?.room) || booking?.roomId || "";
    const guestEmail =
      booking?.user?.email || booking?.guestEmail || booking?.email || "";
    const guestName =
      booking?.guestName || booking?.user?.fullName || guestEmail || "Guest";
    const amount = Number(
      cashInputs[id] ??
        booking?.totalPrice ??
        booking?.totalAmount ??
        booking?.amount ??
        0
    );

    if (amount <= 0) {
      setFeedback({
        type: "error",
        text: `Please enter a valid cash amount for ${guestName}.`,
      });
      return;
    }

    setCollectingId(id);
    try {
      recordHandCashPayment({
        bookingId: id,
        roomNumber: roomNum,
        guestName,
        amount,
        collectedBy: user?.fullName || user?.email || "Receptionist",
        note: "Hand cash collected for confirmed booking",
      });

      grantReviewEligibility({
        bookingId: id,
        roomId,
        roomNumber: roomNum,
        guestEmail,
        guestName,
      });

      const backendResult = await syncCashToBackend({
        bookingId: id,
        amount,
        roomNumber: roomNum,
        guestName,
        note: "Hand cash collected for confirmed booking",
      });

      setCashInputs((prev) => ({ ...prev, [id]: "" }));
      await invalidateAdminAndBookingQueries();
      openReceiptForBooking(booking, amount, "Official Cash Receipt");
      setFeedback({
        type: "success",
        text: backendResult.synced
          ? `$${amount.toFixed(2)} hand cash saved to backend & Admin for ${guestName}.`
          : `$${amount.toFixed(2)} hand cash recorded & synced to Admin/History for ${guestName}.`,
      });
    } finally {
      setCollectingId("");
    }
  };

  const handleSubmitRefundAdjustment = async (e) => {
    e.preventDefault();
    if (!refundTarget) return;
    const amt = Math.abs(Number(refundAmount || 0));
    if (amt <= 0) {
      setFeedback({ type: "error", text: "Enter a valid refund/adjustment amount." });
      return;
    }

    const noteText = refundNote.trim() || "Cash refund / adjustment (audit trail)";
    recordHandCashPayment({
      bookingId: refundTarget.bookingId || "",
      roomNumber: refundTarget.roomNumber || "",
      guestName: refundTarget.guestName || "Guest",
      amount: -amt,
      method: "CASH_REFUND_ADJUSTMENT",
      collectedBy: user?.fullName || user?.email || "Receptionist",
      note: noteText,
    });

    if (refundTarget.bookingId) {
      await syncCashToBackend({
        bookingId: refundTarget.bookingId,
        amount: -amt,
        roomNumber: refundTarget.roomNumber || "",
        guestName: refundTarget.guestName || "Guest",
        type: "CASH_REFUND_ADJUSTMENT",
        note: noteText,
      });
    }

    setRefundTarget(null);
    setRefundAmount("");
    setRefundNote("");
    await invalidateAdminAndBookingQueries();
    setFeedback({
      type: "success",
      text: `Audit adjustment (-$${amt.toFixed(2)}) recorded for ${refundTarget.guestName}.`,
    });
  };

  const handleInstantAssign = async (e) => {
    e.preventDefault();
    if (!selectedRoomId) {
      setFeedback({ type: "error", text: "Please select a room first." });
      return;
    }

    const room = rooms.find((r) => getId(r) === selectedRoomId);
    if (!room) {
      setFeedback({ type: "error", text: "Selected room was not found." });
      return;
    }

    const roomId = getId(room) || selectedRoomId;
    const roomNumber = String(room?.roomNumber || selectedRoomId || "");

    if (isRoomBlockedForWalkIn(room) || (roomNumber && !canAssignWalkIn(roomNumber))) {
      setFeedback({
        type: "error",
        text: `Room #${roomNumber || selectedRoomId} cannot be assigned until Housekeeping marks it AVAILABLE.`,
      });
      return;
    }

    const amount =
      Number(walkInAmount) || Number(room?.price ?? room?.basePrice ?? 0);

    const walkIn = createInstantWalkInBooking({
      roomId,
      roomNumber,
      roomTitle: room?.title || "",
      guestName: walkInGuest || "Walk-in Guest",
      guestEmail: walkInEmail,
      amount,
      paymentMethod: collectCashNow ? "HAND_CASH" : "PENDING_CASH",
      createdBy: user?.fullName || user?.email || "Receptionist",
    });

    if (collectCashNow) {
      markBookingPaidAndEligible({
        bookingId: walkIn.id,
        roomId,
        roomNumber,
        guestEmail: walkInEmail,
        guestName: walkInGuest || "Walk-in Guest",
        amount,
        method: "HAND_CASH",
      });
      await syncCashToBackend({
        bookingId: walkIn.id,
        amount,
        roomNumber,
        guestName: walkInGuest || "Walk-in Guest",
        note: "Walk-in instant hand cash",
      });
    }

    if (roomNumber) {
      transitionRoomStatus(roomNumber, "OCCUPIED", {
        stayId: walkIn.id,
        lockedForWalkIn: true,
      });
    }
    setRoomStatusOverrides((prev) => ({ ...prev, [String(roomId)]: "OCCUPIED" }));
    await syncRoomStatusToBackend(roomId, "OCCUPIED");

    createStaffTask({
      title: "Post-check-in room prep & welcome check",
      assigneeRole: "HOUSEKEEPING",
      roomNumber,
      priority: "NORMAL",
      notes: `Assigned automatically after instant check-in for ${walkInGuest || "Guest"}`,
      createdBy: user?.fullName || "Receptionist",
    });

    setWalkInGuest("");
    setWalkInEmail("");
    setWalkInAmount("");
    setSelectedRoomId("");
    await invalidateAdminAndBookingQueries();
    openReceiptForBooking(
      {
        id: walkIn.id,
        guestName: walkIn.guestName || "Walk-in Guest",
        guestEmail: walkInEmail,
        roomNumber,
        roomTitle: room?.title || "Walk-in Room",
      },
      amount,
      "Walk-in Check-in Receipt"
    );
    setFeedback({
      type: "success",
      text: `Room #${roomNumber} assigned & marked OCCUPIED. Housekeeping notified.`,
    });
  };

  const openTasksCount = useMemo(
    () => receptionistTasks.filter((t) => t.status !== "COMPLETED").length,
    [receptionistTasks]
  );

  const navItems = [
    { id: "overview", label: "Overview", icon: LayoutDashboard, badge: null },
    {
      id: "desk",
      label: "Front Desk",
      icon: DoorOpen,
      badge: activeQueueBookings.length || null,
    },
    {
      id: "stays",
      label: "Stays (In / Out)",
      icon: BedDouble,
      badge: checkedInBookings.length || null,
    },
    { id: "tasks", label: "Tasks", icon: ClipboardCheck, badge: openTasksCount || null },
    { id: "history", label: "History", icon: History, badge: workHistory.length || null },
    { id: "accounts", label: "Accounts Ledger", icon: Wallet, badge: null },
  ];

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-base-300 px-3.5 py-4">
        {(!sidebarCollapsed || isMobile) && (
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-widest text-primary">
              Explorify
            </p>
            <h2 className="truncate text-sm font-bold text-base-content">
              Reception Desk
            </h2>
          </div>
        )}

        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close sidebar"
            className="btn btn-ghost btn-xs btn-square border border-base-300"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="btn btn-ghost btn-xs btn-square ml-auto border border-base-300"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1.5 p-2.5" aria-label="Receptionist navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                if (isMobile) setMobileNavOpen(false);
              }}
              className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                isActive
                  ? "bg-primary text-primary-content shadow-xs"
                  : "text-base-content/75 hover:bg-base-200 hover:text-base-content"
              }`}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Icon className="h-4 w-4 shrink-0" />
                {(!sidebarCollapsed || isMobile) && (
                  <span className="truncate">{item.label}</span>
                )}
              </span>

              {(!sidebarCollapsed || isMobile) && typeof item.badge === "number" && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    isActive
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

      {(!sidebarCollapsed || isMobile) && (
        <div className="space-y-2 border-t border-base-300 p-3">
          <div className="rounded-xl border border-base-300 bg-base-200/50 p-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-success">
              <Banknote className="h-4 w-4" />
              Hand Cash Total
            </div>
            <p className="mt-1 text-base font-bold text-base-content">
              ${accounts.handCash.toFixed(2)}
            </p>
            <p className="text-[11px] text-base-content/60">
              Today: ${accounts.todayCash.toFixed(2)}
            </p>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex min-h-screen w-full bg-base-200/40 text-base-content">
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #explorify-receipt-print, #explorify-receipt-print * {
            visibility: visible !important;
          }
          #explorify-receipt-print {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            box-shadow: none !important;
            border: none !important;
            background: #ffffff !important;
            color: #0f172a !important;
          }
          .no-print { display: none !important; }
        }
      `}</style>

      <aside
        className={`hidden shrink-0 border-r border-base-300 bg-base-100 transition-all duration-200 md:block ${
          sidebarCollapsed ? "w-20" : "w-64"
        }`}
      >
        <div className="sticky top-0 h-screen overflow-y-auto">
          {renderSidebarContent(false)}
        </div>
      </aside>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 border-r border-base-300 bg-base-100 shadow-xl">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-base-300 bg-base-100/90 px-4 py-3.5 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="btn btn-ghost btn-sm btn-square border border-base-300 md:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <h1 className="text-lg font-bold tracking-tight sm:text-xl">
                Receptionist Workspace
              </h1>
              <p className="text-xs text-base-content/65">
                Active queue, stays log, walk-ins, tasks, history, and accounts
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-2xl border border-base-300 bg-base-100 px-3.5 py-2">
              <Banknote className="h-4 w-4 text-success" />
              <span className="text-xs text-base-content/70">Today:</span>
              <span className="text-sm font-bold text-primary">
                ${accounts.todayCash.toFixed(2)}
              </span>
              <span className="text-base-content/30">|</span>
              <span className="text-xs text-base-content/70">Hand Cash:</span>
              <span className="text-sm font-bold text-success">
                ${accounts.handCash.toFixed(2)}
              </span>
            </div>
          </div>
        </header>

        <main className="w-full flex-1 space-y-6 p-4 sm:p-6">
          {feedback && (
            <div
              className={`flex items-center justify-between rounded-xl border px-4 py-2.5 text-sm font-medium ${
                feedback.type === "error"
                  ? "border-error/40 bg-error/10 text-error"
                  : "border-success/40 bg-success/10 text-success"
              }`}
            >
              <span>{feedback.text}</span>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className="text-xs underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {activeTab === "overview" && (
            <OverviewTab
              accounts={accounts}
              activeQueueCount={activeQueueBookings.length}
              unpaidCashCount={cashCounts.unpaid}
              checkedInCount={checkedInBookings.length}
              checkedOutCount={checkedOutBookings.length}
              openTasksCount={openTasksCount}
              workHistory={workHistory}
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === "desk" && (
            <FrontDeskTab
              walkInGuest={walkInGuest}
              setWalkInGuest={setWalkInGuest}
              walkInEmail={walkInEmail}
              setWalkInEmail={setWalkInEmail}
              selectedRoomId={selectedRoomId}
              setSelectedRoomId={setSelectedRoomId}
              walkInAmount={walkInAmount}
              setWalkInAmount={setWalkInAmount}
              collectCashNow={collectCashNow}
              setCollectCashNow={setCollectCashNow}
              rooms={rooms}
              onInstantAssign={handleInstantAssign}
              activeQueueCount={activeQueueBookings.length}
              cashCounts={cashCounts}
              cashFilter={cashFilter}
              setCashFilter={setCashFilter}
              bookingStatusFilter={bookingStatusFilter}
              setBookingStatusFilter={setBookingStatusFilter}
              bookingSearch={bookingSearch}
              setBookingSearch={setBookingSearch}
              setBookingPage={setBookingPage}
              paginatedBookings={paginatedBookings}
              filteredBookings={filteredBookings}
              safeBookingPage={safeBookingPage}
              bookingTotalPages={bookingTotalPages}
              getEffectiveStatus={getEffectiveStatus}
              collectedByBookingId={collectedByBookingId}
              confirmingId={confirmingId}
              collectingId={collectingId}
              stayActionId={stayActionId}
              cashInputs={cashInputs}
              setCashInputs={setCashInputs}
              onConfirmBooking={handleConfirmBooking}
              onCollectCashOnly={handleCollectCashOnly}
              onCheckInOut={handleCheckInOut}
              onOpenReceipt={openReceiptForBooking}
            />
          )}

          {activeTab === "stays" && (
            <StaysTab
              staysSubTab={staysSubTab}
              setStaysSubTab={setStaysSubTab}
              setStaysPage={setStaysPage}
              checkedInCount={checkedInBookings.length}
              checkedOutCount={checkedOutBookings.length}
              paginatedStays={paginatedStays}
              currentStaysList={currentStaysList}
              safeStaysPage={safeStaysPage}
              staysTotalPages={staysTotalPages}
              getEffectiveStatus={getEffectiveStatus}
              collectedByBookingId={collectedByBookingId}
              stayOverrides={stayOverrides}
              stayActionId={stayActionId}
              onCheckInOut={handleCheckInOut}
              onOpenReceipt={openReceiptForBooking}
            />
          )}

          {activeTab === "tasks" && (
            <TasksTab
              taskFilter={taskFilter}
              setTaskFilter={setTaskFilter}
              setTaskPage={setTaskPage}
              receptionistTasks={receptionistTasks}
              paginatedTasks={paginatedTasks}
              safeTaskPage={safeTaskPage}
              taskTotalPages={taskTotalPages}
              onTaskStatusChange={handleTaskStatusChange}
            />
          )}

          {activeTab === "history" && (
            <HistoryTab
              historyTypeFilter={historyTypeFilter}
              setHistoryTypeFilter={setHistoryTypeFilter}
              setHistoryPage={setHistoryPage}
              paginatedHistory={paginatedHistory}
              filteredHistory={filteredHistory}
              safeHistoryPage={safeHistoryPage}
              historyTotalPages={historyTotalPages}
              onSelectRefundTarget={(entry) => {
                setRefundTarget(entry);
                setRefundAmount("");
                setRefundNote("");
              }}
            />
          )}

          {activeTab === "accounts" && (
            <AccountsTab
              accounts={accounts}
              cashLedger={cashLedger}
              paginatedLedger={paginatedLedger}
              safeLedgerPage={safeLedgerPage}
              ledgerTotalPages={ledgerTotalPages}
              setLedgerPage={setLedgerPage}
              onSelectRefundTarget={(entry) => {
                setRefundTarget(entry);
                setRefundAmount("");
                setRefundNote("");
              }}
            />
          )}
        </main>
      </div>

      <ReceiptModal receiptSlip={receiptSlip} onClose={() => setReceiptSlip(null)} />

      <RefundModal
        refundTarget={refundTarget}
        refundAmount={refundAmount}
        setRefundAmount={setRefundAmount}
        refundNote={refundNote}
        setRefundNote={setRefundNote}
        onSubmit={handleSubmitRefundAdjustment}
        onClose={() => setRefundTarget(null)}
      />
    </div>
  );
}
