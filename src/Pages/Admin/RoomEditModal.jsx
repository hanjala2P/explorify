import React, { useEffect, useState } from 'react';
import { X, Save, BedDouble } from 'lucide-react';

const ROOM_STATUSES = ['AVAILABLE', 'OCCUPIED', 'RESERVED', 'CLEANING', 'MAINTENANCE'];
const HOUSEKEEPING_STATUSES = ['CLEANING', 'MAINTENANCE', 'AVAILABLE'];

const getEntityId = (item) => item?.id ?? item?._id ?? '';

const RoomEditModal = ({
  room,
  categories = [],
  isOpen,
  onClose,
  onSave,
  canEditFullDetails = true,
}) => {
  const [form, setForm] = useState({
    roomNumber: '',
    title: '',
    categoryId: '',
    price: '',
    floor: '0',
    beds: '',
    size: '',
    imageUrl: '',
    amenitiesText: '',
    status: 'AVAILABLE',
    isActive: true,
  });

  useEffect(() => {
    if (!room) return;
    const firstImage = Array.isArray(room.images)
      ? room.images[0] || ''
      : room.image || '';
    const amenitiesList = Array.isArray(room.amenities)
      ? room.amenities.join(', ')
      : '';
    const effectivePrice =
      room.price ?? room.pricePerNight ?? room.category?.basePrice ?? '';

    setForm({
      roomNumber: room.roomNumber || '',
      title: room.title || '',
      categoryId: room.categoryId || getEntityId(room.category) || '',
      price: effectivePrice !== '' ? String(effectivePrice) : '',
      floor: room.floor ?? 0,
      beds: room.beds || '',
      size: room.size || '',
      imageUrl: firstImage,
      amenitiesText: amenitiesList,
      status: String(room.status || 'AVAILABLE').toUpperCase(),
      isActive: room.isActive !== false && room.available !== false,
    });
  }, [room]);

  if (!isOpen || !room) return null;

  const roomId = getEntityId(room);
  const statusOptions = canEditFullDetails ? ROOM_STATUSES : HOUSEKEEPING_STATUSES;

  const handleSubmit = (e) => {
    e.preventDefault();

    const amenities = form.amenitiesText
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

    const trimmedUrl = form.imageUrl.trim();
    const existingImages = Array.isArray(room.images) ? room.images : [];
    const nextImages = trimmedUrl
      ? Array.from(new Set([trimmedUrl, ...existingImages]))
      : existingImages;

    const parsedPrice = Number(form.price);

    const payload = canEditFullDetails
      ? {
          roomNumber: form.roomNumber.trim() || room.roomNumber,
          title: form.title.trim() || undefined,
          ...(form.categoryId ? { categoryId: form.categoryId } : {}),
          ...(Number.isFinite(parsedPrice) && parsedPrice > 0 ? { price: parsedPrice } : {}),
          floor: Math.max(0, Number(form.floor) || 0),
          beds: form.beds.trim() || undefined,
          size: form.size.trim() || undefined,
          amenities,
          images: nextImages,
          status: form.status,
          isActive: Boolean(form.isActive),
        }
      : {
          status: HOUSEKEEPING_STATUSES.includes(form.status)
            ? form.status
            : 'CLEANING',
        };

    onSave?.(roomId, payload);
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
              <p className="text-xs text-base-content/65">
                Room #{room.roomNumber || roomId}
              </p>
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
                    Room Number
                  </label>
                  <input
                    type="text"
                    required
                    value={form.roomNumber}
                    onChange={(e) => setForm((p) => ({ ...p, roomNumber: e.target.value }))}
                    className="input input-bordered input-sm w-full"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-base-content/75">
                    Room Title
                  </label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                    placeholder="e.g. Deluxe King Room"
                    className="input input-bordered input-sm w-full"
                  />
                </div>

                {categories.length > 0 && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-base-content/75">
                      Category
                    </label>
                    <select
                      value={form.categoryId}
                      onChange={(e) => setForm((p) => ({ ...p, categoryId: e.target.value }))}
                      className="select select-bordered select-sm w-full"
                    >
                      {categories.map((cat) => {
                        const id = getEntityId(cat);
                        return (
                          <option key={id} value={id}>
                            {cat.name || cat.title || id}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-xs font-semibold text-base-content/75">
                    Price / Night ($)
                  </label>
                  <input
                    type="number"
                    min={1}
                    step="0.01"
                    value={form.price}
                    onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                    placeholder="Fallback: category basePrice"
                    className="input input-bordered input-sm w-full"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-base-content/75">
                    Floor
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.floor}
                    onChange={(e) => setForm((p) => ({ ...p, floor: e.target.value }))}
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

                <div>
                  <label className="mb-1 block text-xs font-semibold text-base-content/75">
                    Room Size
                  </label>
                  <input
                    type="text"
                    value={form.size}
                    onChange={(e) => setForm((p) => ({ ...p, size: e.target.value }))}
                    placeholder="e.g. 420 sq ft"
                    className="input input-bordered input-sm w-full"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-base-content/75">
                  Primary Image URL
                </label>
                <input
                  type="url"
                  value={form.imageUrl}
                  onChange={(e) => setForm((p) => ({ ...p, imageUrl: e.target.value }))}
                  className="input input-bordered input-sm w-full"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-base-content/75">
                  Amenities (comma separated)
                </label>
                <input
                  type="text"
                  value={form.amenitiesText}
                  onChange={(e) => setForm((p) => ({ ...p, amenitiesText: e.target.value }))}
                  className="input input-bordered input-sm w-full"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
                  className="checkbox checkbox-primary checkbox-sm"
                />
                Active in inventory
              </label>
            </>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-base-content/75">
              Room Status
            </label>
            <select
              value={form.status}
              onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
              className="select select-bordered select-sm w-full"
            >
              {statusOptions.map((st) => (
                <option key={st} value={st}>
                  {st}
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
