export const STORAGE_KEYS = {
  STAY_OVERRIDES: 'explorify_reception_stay_overrides_v1',
  ROOM_OVERRIDES: 'explorify_housekeeping_room_overrides_v1',
  CASH_LEDGER: 'explorify_hand_cash_ledger_v1',
};

const VALID_TRANSITIONS = {
  AVAILABLE: ['OCCUPIED', 'MAINTENANCE'],
  OCCUPIED: ['CLEANING'],
  CLEANING: ['AVAILABLE', 'MAINTENANCE'],
  MAINTENANCE: ['CLEANING', 'AVAILABLE'],
};

const readJson = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const writeJson = (key, value) => {
  localStorage.setItem(key, JSON.stringify(value));
};

export const emitHotelSync = (eventName, payload = {}) => {
  const detail = { ...payload, at: Date.now() };
  window.dispatchEvent(new CustomEvent(eventName, { detail }));
};

export const canAssignWalkIn = (roomNumber) => {
  const rooms = readJson(STORAGE_KEYS.ROOM_OVERRIDES, {});
  const status = String(rooms[roomNumber]?.status || 'AVAILABLE').toUpperCase();
  return status === 'AVAILABLE';
};

export const transitionRoomStatus = (roomNumber, nextStatus, meta = {}) => {
  const rooms = readJson(STORAGE_KEYS.ROOM_OVERRIDES, {});
  const current = String(rooms[roomNumber]?.status || 'AVAILABLE').toUpperCase();
  const target = String(nextStatus).toUpperCase();

  if (current !== target) {
    const allowed = VALID_TRANSITIONS[current] || [];
    if (!allowed.includes(target)) {
      return { ok: false, reason: `Invalid turnover: ${current} -> ${target}` };
    }
  }

  rooms[roomNumber] = {
    ...(rooms[roomNumber] || {}),
    status: target,
    updatedAt: new Date().toISOString(),
    ...meta,
  };

  writeJson(STORAGE_KEYS.ROOM_OVERRIDES, rooms);
  emitHotelSync('housekeeping:updated', { roomNumber, status: target });
  emitHotelSync('frontdesk:updated', { roomNumber, status: target });
  return { ok: true, status: target };
};

export const checkoutRoomToCleaning = ({ stayId, roomNumber, cashEntry = null }) => {
  const stays = readJson(STORAGE_KEYS.STAY_OVERRIDES, {});
  if (stayId) {
    stays[stayId] = {
      ...(stays[stayId] || {}),
      status: 'CHECKED_OUT',
      checkedOutAt: new Date().toISOString(),
    };
    writeJson(STORAGE_KEYS.STAY_OVERRIDES, stays);
  }

  // Hand-cash ledger duplication guard (by receipt/txId)
  if (cashEntry?.txId) {
    const ledger = readJson(STORAGE_KEYS.CASH_LEDGER, []);
    const exists = ledger.some((item) => item.txId === cashEntry.txId);
    if (!exists) {
      ledger.unshift({ ...cashEntry, recordedAt: new Date().toISOString() });
      writeJson(STORAGE_KEYS.CASH_LEDGER, ledger);
    }
  }

  const turnover = transitionRoomStatus(roomNumber, 'CLEANING', {
    stayId,
    lockedForWalkIn: true,
  });

  emitHotelSync('staff:tasks-updated', { roomNumber, task: 'TURNOVER_CLEANING' });
  return turnover;
};

export const subscribeHotelSync = (onSync) => {
  const events = ['frontdesk:updated', 'housekeeping:updated', 'staff:tasks-updated'];
  const handleCustom = (e) => onSync(e.type, e.detail);
  const handleStorage = (e) => {
    if (Object.values(STORAGE_KEYS).includes(e.key)) {
      onSync('storage', { key: e.key });
    }
  };

  events.forEach((ev) => window.addEventListener(ev, handleCustom));
  window.addEventListener('storage', handleStorage);

  return () => {
    events.forEach((ev) => window.removeEventListener(ev, handleCustom));
    window.removeEventListener('storage', handleStorage);
  };
};
