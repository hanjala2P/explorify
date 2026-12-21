import React from "react";

const FALLBACK_IMG =
  "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=900&q=80";

const getRoomPrice = (room) => {
  const candidates = [
    room?.price,
    room?.pricePerNight,
    room?.basePrice,
    room?.category?.basePrice,
    room?.roomCategory?.basePrice,
  ];
  for (const val of candidates) {
    const num = Number(val);
    if (Number.isFinite(num) && num > 0) return num;
  }
  return null;
};

const getRoomImage = (room) => {
  const candidates = [
    ...(Array.isArray(room?.images) ? room.images : []),
    room?.image,
    room?.imageUrl,
    ...(Array.isArray(room?.category?.images) ? room.category.images : []),
  ];
  for (const item of candidates) {
    const url = typeof item === "string" ? item : item?.url;
    if (typeof url === "string" && url.trim().length > 0) return url.trim();
  }
  return FALLBACK_IMG;
};

export function RoomCard({ room, selected, onSelect }) {
  const price = getRoomPrice(room);
  const imageSrc = getRoomImage(room);
  const categoryName =
    room?.category?.name ||
    (typeof room?.category === "string" ? room.category : null) ||
    "Category";

  return (
    <button
      type="button"
      onClick={() => onSelect(room)}
      className={`text-left rounded-2xl overflow-hidden border transition bg-base-100 text-base-content flex flex-col ${
        selected
          ? "border-primary ring-1 ring-primary/50"
          : "border-base-300 hover:border-primary/60"
      }`}
    >
      <div className="relative h-36 w-full bg-base-200">
        <img
          src={imageSrc}
          alt={room?.title || room?.roomNumber || "Room"}
          onError={(e) => {
            e.currentTarget.src = FALLBACK_IMG;
          }}
          className="h-full w-full object-cover"
        />
        <span className="absolute top-2.5 left-2.5 rounded-full bg-base-100/90 backdrop-blur px-2.5 py-0.5 text-[11px] font-medium text-primary border border-primary/30">
          {categoryName}
        </span>
      </div>

      <div className="p-3.5 space-y-1 w-full">
        <div className="flex items-center justify-between gap-2">
          <p className="font-semibold text-sm truncate">
            #{room?.roomNumber} · {room?.title || "Room"}
          </p>
          {price != null && (
            <span className="text-xs font-bold text-primary shrink-0">
              ${price}
            </span>
          )}
        </div>
        <p className="text-xs text-base-content/65 truncate">
          {room?.property?.name || "Property"}
        </p>
      </div>
    </button>
  );
}

export function RoomDetailsDrawer({ room, onClose, onDelete }) {
  if (!room) return null;

  const price = getRoomPrice(room);
  const imageSrc = getRoomImage(room);
  const categoryName =
    room?.category?.name ||
    (typeof room?.category === "string" ? room.category : null) ||
    "—";
  const roomId = room?.id ?? room?._id ?? "";

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-neutral/60 backdrop-blur-[2px]">
      <div className="w-full max-w-lg bg-base-100 text-base-content border-l border-base-300 h-full overflow-y-auto p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-primary font-medium">
              {room?.property?.name}
            </p>
            <h3 className="text-xl font-bold mt-0.5">
              Room #{room?.roomNumber} — {room?.title || "Details"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-base-300 bg-base-200 px-3 py-1.5 text-sm hover:border-primary"
          >
            ✕
          </button>
        </div>

        <img
          src={imageSrc}
          alt={room?.title || room?.roomNumber || "Room"}
          onError={(e) => {
            e.currentTarget.src = FALLBACK_IMG;
          }}
          className="w-full h-56 object-cover rounded-2xl border border-base-300"
        />

        <div className="grid grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl bg-base-200 border border-base-300 p-3">
            <p className="text-base-content/60">Category</p>
            <p className="font-semibold mt-1">{categoryName}</p>
          </div>
          <div className="rounded-xl bg-base-200 border border-base-300 p-3">
            <p className="text-base-content/60">Floor / Size</p>
            <p className="font-semibold mt-1">
              F{room?.floor ?? 1} · {room?.size || "—"}
            </p>
          </div>
          <div className="rounded-xl bg-base-200 border border-base-300 p-3">
            <p className="text-base-content/60">Rate</p>
            <p className="font-semibold text-primary mt-1">
              {price != null ? `$${price}/nt` : "—"}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <h4 className="text-xs uppercase tracking-wider text-base-content/60">
            Amenities
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {(room?.amenities || []).length ? (
              room.amenities.map((a) => (
                <span
                  key={a}
                  className="text-xs px-2.5 py-1 rounded-full bg-base-200 border border-base-300"
                >
                  {a}
                </span>
              ))
            ) : (
              <span className="text-xs text-base-content/50">
                No amenities listed
              </span>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-base-300 flex items-center justify-between gap-3">
          <span className="text-xs text-base-content/50 font-mono truncate">
            ID: {roomId}
          </span>
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(roomId)}
              className="rounded-xl bg-error/15 border border-error/40 text-error hover:bg-error/25 px-4 py-2 text-xs font-semibold shrink-0"
            >
              Delete Room
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
