import React, { useEffect, useState } from 'react';
import { X, Save, BedDouble } from 'lucide-react';

const STAY_TYPES = ['Hotel Suite', 'Hostel Stay', 'Boutique Stay'];
const HOUSEKEEPING_STATES = ['Clean', 'Cleaning Needed', 'Maintenance'];

const RoomEditModal = ({ room, isOpen, onClose, onSave, canEditFullDetails = true }) => {
  const [form, setForm] = useState({
    title: '',
    type: 'Hotel Suite',
    location: '',
    price: '',
    guests: '2',
    beds: '',
    image: '',
    available: true,
    housekeepingStatus: 'Clean',
  });

  useEffect(() => {
    if (!room) return;
    setForm({
      title: room.title || '',
      type: room.type || 'Hotel Suite',
      location: room.location || '',
      price: room.price ?? '',
      guests: room.guests ?? 2,
      beds: room.beds || '',
      image: room.image || '',
      available: room.available !== false,
      housekeepingStatus: room.housekeepingStatus || 'Clean',
    });
  }, [room]);

  if (!isOpen || !room) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(room.id, {
      ...room,
      ...(canEditFullDetails
        ? {
            title: form.title.trim() || room.title,
            type: form.type,
            location: form.location.trim() || room.location,
            price: Math.max(0, Number(form.price) || 0),
            guests: Math.max(1, Number(form.guests) || 1),
            beds: form.beds.trim() || room.beds,
            image: form.image.trim() || room.image,
            available: Boolean(form.available),
          }
        : {}),
      housekeepingStatus: form.housekeepingStatus,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-xl rounded-2xl border border-base-300 bg-base-100 p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-base-300/70 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <BedDouble className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold">
                {canEditFullDetails ? 'Edit Room' : 'Update Housekeeping Status'}
              </h2>
              <p className="text-xs text-base-content/65">Room ID: {room.id}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="btn btn-ghost btn-sm btn-square"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {canEditFullDetails && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-base-content/75">
                    Room Title
                  </label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                    className="input input-bordered input-sm w-full"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-base-content/75">
                    Stay Type
                  </label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
                    className="select select-bordered select-sm w-full"
                  >
                    {STAY_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-base-content/75">
                    Location
                  </label>
                  <input
                    type="text"
                    required
                    value={form.location}
                    onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
                    className="input input-bordered input-sm w-full"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-base-content/75">
                    Nightly Price (USD)
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={form.price}
                    onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                    className="input input-bordered input-sm w-full"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-base-content/75">
                    Max Guests
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={form.guests}
                    onChange={(e) => setForm((p) => ({ ...p, guests: e.target.value }))}
                    className="input input-bordered input-sm w-full"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-base-content/75">
                    Bed Setup
                  </label>
                  <input
                    type="text"
                    value={form.beds}
                    onChange={(e) => setForm((p) => ({ ...p, beds: e.target.value }))}
                    placeholder="e.g. 1 King Bed"
                    className="input input-bordered input-sm w-full"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-base-content/75">
                  Image URL
                </label>
                <input
                  type="url"
                  value={form.image}
                  onChange={(e) => setForm((p) => ({ ...p, image: e.target.value }))}
                  className="input input-bordered input-sm w-full"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={form.available}
                  onChange={(e) => setForm((p) => ({ ...p, available: e.target.checked }))}
                  className="checkbox checkbox-primary checkbox-sm"
                />
                Available for guest bookings
              </label>
            </>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-base-content/75">
              Housekeeping Status
            </label>
            <select
              value={form.housekeepingStatus}
              onChange={(e) =>
                setForm((p) => ({ ...p, housekeepingStatus: e.target.value }))
              }
              className="select select-bordered select-sm w-full"
            >
              {HOUSEKEEPING_STATES.map((state) => (
                <option key={state} value={state}>
                  {state}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 border-t border-base-300/70 pt-4">
            <button type="button" onClick={onClose} className="btn btn-ghost btn-sm">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary btn-sm gap-1.5 font-semibold">
              <Save className="h-4 w-4" />
              Save Room
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RoomEditModal;
