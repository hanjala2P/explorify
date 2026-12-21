import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  Trash2,
  MapPin,
  Star,
  Link2,
  Upload,
  X,
  Building2,
  Layers,
  AlertCircle,
} from 'lucide-react';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80';

const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;

const getEntityId = (item) => String(item?.id ?? item?._id ?? '').trim();

const AdminRoomsTab = ({
  rooms = [],
  properties = [],
  categories = [],
  onAddRoom,
  onDeleteRoom,
  canAddRoom = true,
  canDeleteRoom = true,
  isSubmitting = false,
}) => {
  const fileInputRef = useRef(null);
  const filePreviewsRef = useRef([]);

  const validProperties = useMemo(
    () => properties.filter((p) => OBJECT_ID_REGEX.test(getEntityId(p))),
    [properties]
  );

  const validCategories = useMemo(
    () => categories.filter((c) => OBJECT_ID_REGEX.test(getEntityId(c))),
    [categories]
  );

  const [roomNumber, setRoomNumber] = useState('');
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [propertyId, setPropertyId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [floor, setFloor] = useState('1');
  const [beds, setBeds] = useState('1 Queen Bed');
  const [size, setSize] = useState('380 sq ft');
  const [amenitiesText, setAmenitiesText] = useState(
    'Free Wi-Fi, Air Conditioning, Daily Housekeeping'
  );
  const [imageUrl, setImageUrl] = useState('');
  const [files, setFiles] = useState([]);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (validProperties.length === 0) {
      setPropertyId('');
      return;
    }
    const exists = validProperties.some((p) => getEntityId(p) === propertyId);
    if (!exists) {
      setPropertyId(getEntityId(validProperties[0]));
    }
  }, [validProperties, propertyId]);

  const filteredCategories = useMemo(() => {
    if (!propertyId) return validCategories;
    const matched = validCategories.filter((cat) => {
      const catPropId = String(
        cat?.propertyId ?? cat?.property?.id ?? cat?.property?._id ?? ''
      ).trim();
      return catPropId === propertyId;
    });
    return matched.length > 0 ? matched : validCategories;
  }, [validCategories, propertyId]);

  useEffect(() => {
    if (filteredCategories.length === 0) {
      setCategoryId('');
      return;
    }
    const exists = filteredCategories.some((c) => getEntityId(c) === categoryId);
    if (!exists) {
      setCategoryId(getEntityId(filteredCategories[0]));
    }
  }, [filteredCategories, categoryId]);

  const filePreviews = useMemo(
    () => files.map((file) => ({ name: file.name, url: URL.createObjectURL(file) })),
    [files]
  );

  useEffect(() => {
    const prev = filePreviewsRef.current;
    filePreviewsRef.current = filePreviews;
    return () => {
      prev.forEach((item) => URL.revokeObjectURL(item.url));
    };
  }, [filePreviews]);

  useEffect(() => {
    return () => {
      filePreviewsRef.current.forEach((item) => URL.revokeObjectURL(item.url));
    };
  }, []);

  const selectedProperty = useMemo(
    () => validProperties.find((p) => getEntityId(p) === propertyId),
    [validProperties, propertyId]
  );

  const selectedCategory = useMemo(
    () => validCategories.find((c) => getEntityId(c) === categoryId),
    [validCategories, categoryId]
  );

  const isCatalogReady = validProperties.length > 0 && validCategories.length > 0;

  const handleFileChange = (e) => {
    const picked = Array.from(e.target.files || []);
    if (picked.length === 0) return;
    setFiles((prev) => [...prev, ...picked]);
    e.target.value = '';
  };

  const handleRemoveFile = (index) => {
    setFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canAddRoom || isSubmitting) return;

    const trimmedRoomNumber = roomNumber.trim();
    if (!trimmedRoomNumber) {
      setFormError('Room number is required.');
      return;
    }
    if (!OBJECT_ID_REGEX.test(propertyId)) {
      setFormError('Please select a valid property from the dropdown.');
      return;
    }
    if (!OBJECT_ID_REGEX.test(categoryId)) {
      setFormError('Please select a valid category from the dropdown.');
      return;
    }

    const parsedPrice = Number(price);
    if (price !== '' && (!Number.isFinite(parsedPrice) || parsedPrice <= 0)) {
      setFormError('Room price must be a positive number.');
      return;
    }

    setFormError('');

    const trimmedTitle = title.trim();
    const trimmedUrl = imageUrl.trim();
    const amenities = amenitiesText
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

    const payload = {
      roomNumber: trimmedRoomNumber,
      propertyId,
      categoryId,
      ...(trimmedTitle ? { title: trimmedTitle } : {}),
      ...(price !== '' ? { price: parsedPrice } : {}),
      floor: Math.max(0, Number(floor) || 0),
      ...(beds.trim() ? { beds: beds.trim() } : {}),
      ...(size.trim() ? { size: size.trim() } : {}),
      amenities,
      status: 'AVAILABLE',
      isActive: true,
      ...(trimmedUrl ? { images: [trimmedUrl] } : {}),
    };

    const ok = await onAddRoom?.(payload, files);
    if (ok !== false) {
      setRoomNumber('');
      setTitle('');
      setPrice('');
      setFloor('1');
      setBeds('1 Queen Bed');
      setSize('380 sq ft');
      setImageUrl('');
      setFiles([]);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      {canAddRoom && (
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border border-base-300 bg-base-100 p-5 shadow-xs sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-base-300/70 pb-4">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">Add New Room</h2>
              <p className="text-xs text-base-content/65">
                Select property and room category from dropdowns—IDs are attached automatically.
              </p>
            </div>
            {selectedCategory?.basePrice !== undefined && (
              <span className="badge badge-primary badge-outline badge-sm font-medium">
                Base Rate: ${selectedCategory.basePrice}/night
              </span>
            )}
          </div>

          {!isCatalogReady && (
            <div role="alert" className="alert alert-warning text-sm">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>
                {validProperties.length === 0 && validCategories.length === 0
                  ? 'No valid properties or room categories found. Create them first to enable room creation.'
                  : validProperties.length === 0
                    ? 'No valid properties found. Create a property first.'
                    : 'No valid room categories found. Create a category first.'}
              </span>
            </div>
          )}

          {formError && (
            <div role="alert" className="alert alert-error py-2.5 text-sm text-white">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="form-control">
              <label className="label pb-1.5 pt-0">
                <span className="label-text inline-flex items-center gap-1.5 font-medium">
                  <Building2 className="h-3.5 w-3.5 text-primary" />
                  Property *
                </span>
              </label>
              <select
                required
                disabled={validProperties.length === 0}
                value={propertyId}
                onChange={(e) => setPropertyId(e.target.value)}
                className="select select-bordered w-full bg-base-100"
              >
                <option value="">
                  {validProperties.length === 0 ? 'No properties available' : 'Select Property'}
                </option>
                {validProperties.map((prop) => {
                  const id = getEntityId(prop);
                  const city = prop.city ? ` — ${prop.city}` : '';
                  return (
                    <option key={id} value={id}>
                      {(prop.name || prop.title || 'Property') + city}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="form-control">
              <label className="label pb-1.5 pt-0">
                <span className="label-text inline-flex items-center gap-1.5 font-medium">
                  <Layers className="h-3.5 w-3.5 text-primary" />
                  Room Category *
                </span>
              </label>
              <select
                required
                disabled={filteredCategories.length === 0}
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="select select-bordered w-full bg-base-100"
              >
                <option value="">
                  {filteredCategories.length === 0 ? 'No categories available' : 'Select Category'}
                </option>
                {filteredCategories.map((cat) => {
                  const id = getEntityId(cat);
                  const rate =
                    cat?.basePrice !== undefined ? ` ($${cat.basePrice}/night)` : '';
                  return (
                    <option key={id} value={id}>
                      {(cat.name || cat.title || 'Category') + rate}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="form-control">
              <label className="label pb-1.5 pt-0">
                <span className="label-text font-medium">Room Number *</span>
              </label>
              <input
                type="text"
                required
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
                placeholder="e.g. 101"
                className="input input-bordered w-full bg-base-100"
              />
            </div>

            <div className="form-control">
              <label className="label pb-1.5 pt-0">
                <span className="label-text font-medium">Room Title</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Deluxe King Room"
                className="input input-bordered w-full bg-base-100"
              />
            </div>

            <div className="form-control">
              <label className="label pb-1.5 pt-0">
                <span className="label-text font-medium">Price / Night ($)</span>
              </label>
              <input
                type="number"
                min={1}
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder={
                  selectedCategory?.basePrice !== undefined
                    ? `Default $${selectedCategory.basePrice}`
                    : 'Optional'
                }
                className="input input-bordered w-full bg-base-100"
              />
            </div>

            <div className="form-control">
              <label className="label pb-1.5 pt-0">
                <span className="label-text font-medium">Floor</span>
              </label>
              <input
                type="number"
                min={0}
                value={floor}
                onChange={(e) => setFloor(e.target.value)}
                placeholder="1"
                className="input input-bordered w-full bg-base-100"
              />
            </div>

            <div className="form-control">
              <label className="label pb-1.5 pt-0">
                <span className="label-text font-medium">Room Size</span>
              </label>
              <input
                type="text"
                value={size}
                onChange={(e) => setSize(e.target.value)}
                placeholder="e.g. 380 sq ft"
                className="input input-bordered w-full bg-base-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="form-control">
              <label className="label pb-1.5 pt-0">
                <span className="label-text font-medium">Bed Configuration</span>
              </label>
              <input
                type="text"
                value={beds}
                onChange={(e) => setBeds(e.target.value)}
                placeholder="e.g. 1 King Bed"
                className="input input-bordered w-full bg-base-100"
              />
            </div>

            <div className="form-control lg:col-span-2">
              <label className="label pb-1.5 pt-0">
                <span className="label-text font-medium">Amenities (comma separated)</span>
              </label>
              <input
                type="text"
                value={amenitiesText}
                onChange={(e) => setAmenitiesText(e.target.value)}
                placeholder="Free Wi-Fi, Air Conditioning, Balcony"
                className="input input-bordered w-full bg-base-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="form-control">
              <label className="label pb-1.5 pt-0">
                <span className="label-text font-medium">Image URL (optional)</span>
              </label>
              <div className="input input-bordered flex w-full items-center gap-2 bg-base-100">
                <Link2 className="h-4 w-4 shrink-0 text-base-content/50" />
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://example.com/room.jpg"
                  className="w-full min-w-0 bg-transparent outline-none"
                />
              </div>
            </div>

            <div className="form-control">
              <label className="label pb-1.5 pt-0">
                <span className="label-text font-medium">Upload Photos (optional)</span>
              </label>
              <label className="btn btn-outline flex w-full cursor-pointer items-center justify-start gap-2 font-normal">
                <Upload className="h-4 w-4 shrink-0 text-base-content/60" />
                <span className="truncate text-sm">
                  {files.length > 0
                    ? `${files.length} photo(s) selected`
                    : 'Choose image files'}
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {(imageUrl.trim() || filePreviews.length > 0) && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-base-300/80 bg-base-200/40 p-3">
              {imageUrl.trim() && (
                <div className="relative h-20 w-28 overflow-hidden rounded-lg border border-base-300 bg-base-100">
                  <img
                    src={imageUrl.trim()}
                    alt="URL preview"
                    className="h-full w-full object-cover"
                  />
                  <span className="badge badge-neutral badge-xs absolute bottom-1 left-1">
                    URL
                  </span>
                </div>
              )}

              {filePreviews.map((item, idx) => (
                <div
                  key={`${item.name}-${idx}`}
                  className="relative h-20 w-28 overflow-hidden rounded-lg border border-base-300 bg-base-100"
                >
                  <img
                    src={item.url}
                    alt={item.name}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveFile(idx)}
                    className="btn btn-circle btn-error btn-xs absolute right-1 top-1 h-5 w-5 min-h-0 p-0"
                    aria-label={`Remove ${item.name}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-col items-stretch justify-between gap-3 border-t border-base-300/70 pt-4 sm:flex-row sm:items-center">
            <p className="text-xs text-base-content/60">
              {selectedProperty
                ? `Target: ${selectedProperty.name || selectedProperty.title}`
                : 'Select a property to continue'}
            </p>
            <button
              type="submit"
              disabled={isSubmitting || !isCatalogReady}
              className="btn btn-primary gap-1.5 font-semibold"
            >
              <Plus className="h-4 w-4" />
              {isSubmitting ? 'Saving Room...' : 'Add Room'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {rooms.map((room, index) => {
          const roomKey = getEntityId(room) || index;
          const roomImage =
            room.images?.[0] || room.image || room.imageUrl || FALLBACK_IMAGE;
          const locationLabel =
            room.property?.city || room.property?.name || room.location || 'Property';
          const priceLabel =
            room.price ?? room.category?.basePrice ?? room.pricePerNight ?? '-';
          const typeLabel = room.category?.name || room.type || 'Room';
          const roomStatus =
            room.status || (room.available === false ? 'CLEANING' : 'AVAILABLE');

          return (
            <div
              key={roomKey}
              className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-xs"
            >
              <div className="relative h-40 overflow-hidden bg-base-200">
                <img
                  src={roomImage}
                  alt={room.title || `Room ${room.roomNumber || ''}`}
                  className="h-full w-full object-cover"
                />
                <span className="badge badge-neutral absolute left-3 top-3 text-xs">
                  {typeLabel}
                </span>
              </div>

              <div className="space-y-2.5 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold">
                      {room.title || `Room #${room.roomNumber || roomKey}`}
                    </h3>
                    <p className="flex items-center gap-1 text-xs text-base-content/65">
                      <MapPin className="h-3.5 w-3.5 text-primary" />
                      {locationLabel}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {room.rating || 4.8}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {room.roomNumber && (
                    <span className="badge badge-outline badge-xs">#{room.roomNumber}</span>
                  )}
                  <span
                    className={`badge badge-xs ${
                      roomStatus === 'AVAILABLE'
                        ? 'badge-success badge-outline'
                        : 'badge-warning badge-outline'
                    }`}
                  >
                    {roomStatus}
                  </span>
                </div>

                <div className="flex items-center justify-between border-t border-base-300/70 pt-3">
                  <div>
                    <span className="text-base font-bold text-primary">${priceLabel}</span>
                    <span className="text-xs text-base-content/60"> / night</span>
                  </div>

                  {canDeleteRoom && (
                    <button
                      type="button"
                      onClick={() => onDeleteRoom?.(getEntityId(room))}
                      className="btn btn-ghost btn-xs gap-1 text-error"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AdminRoomsTab;
