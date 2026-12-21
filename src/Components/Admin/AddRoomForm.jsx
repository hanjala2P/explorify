import React, { useEffect, useMemo, useRef, useState } from "react";

const PRESETS = ["Wi-Fi", "AC", "Breakfast", "Smart TV", "Housekeeping"];
const getId = (item) => item?.id ?? item?._id ?? "";

export default function AddRoomForm({
  properties = [],
  categories = [],
  onSubmit,
}) {
  const fileInputRef = useRef(null);
  const uploadedFilesRef = useRef([]);

  const [propertyId, setPropertyId] = useState(() => getId(properties[0]));
  const [categoryId, setCategoryId] = useState(() => getId(categories[0]));
  const [roomNumber, setRoomNumber] = useState("");
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [floor, setFloor] = useState(1);
  const [size, setSize] = useState("380 sq ft");
  const [beds, setBeds] = useState("1 Queen Bed");
  const [amenities, setAmenities] = useState(["Wi-Fi", "AC", "Housekeeping"]);
  const [imageUrl, setImageUrl] = useState("");
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    uploadedFilesRef.current = uploadedFiles;
  }, [uploadedFiles]);

  useEffect(() => {
    if (!propertyId && properties[0]) setPropertyId(getId(properties[0]));
  }, [properties, propertyId]);

  useEffect(() => {
    if (!categoryId && categories[0]) setCategoryId(getId(categories[0]));
  }, [categories, categoryId]);

  useEffect(() => {
    return () => {
      uploadedFilesRef.current.forEach((u) => URL.revokeObjectURL(u.preview));
    };
  }, []);

  const selectedCategory = useMemo(
    () => categories.find((c) => getId(c) === categoryId),
    [categories, categoryId]
  );

  const previews = useMemo(() => {
    const list = [];
    if (imageUrl.trim()) list.push({ type: "url", src: imageUrl.trim(), idx: null });
    uploadedFiles.forEach((u, idx) =>
      list.push({ type: "file", src: u.preview, idx })
    );
    return list;
  }, [imageUrl, uploadedFiles]);

  const handleFiles = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const mapped = files.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
    }));
    setUploadedFiles((prev) => [...prev, ...mapped]);
    e.target.value = "";
  };

  const removeUploadedFile = (targetIdx) => {
    setUploadedFiles((prev) => {
      const target = prev[targetIdx];
      if (target?.preview) URL.revokeObjectURL(target.preview);
      return prev.filter((_, idx) => idx !== targetIdx);
    });
  };

  const toggleAmenity = (item) => {
    setAmenities((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!propertyId || !categoryId || !roomNumber.trim()) return;

    const parsedPrice = Number(price);
    const filesToSend = uploadedFiles.map((u) => u.file);

    setSaving(true);
    try {
      await onSubmit?.({
        payload: {
          propertyId,
          categoryId,
          roomNumber: roomNumber.trim(),
          title: title.trim() || "Deluxe Room",
          ...(price !== "" && Number.isFinite(parsedPrice) && parsedPrice > 0
            ? { price: parsedPrice }
            : {}),
          floor: Number(floor) || 1,
          size: size.trim(),
          beds: beds.trim(),
          amenities,
          ...(imageUrl.trim() ? { images: [imageUrl.trim()] } : {}),
          status: "AVAILABLE",
          isActive: true,
        },
        files: filesToSend,
      });

      uploadedFiles.forEach((u) => URL.revokeObjectURL(u.preview));
      setRoomNumber("");
      setTitle("");
      setPrice("");
      setImageUrl("");
      setUploadedFiles([]);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl bg-base-100 text-base-content border border-base-300 p-4 sm:p-5 space-y-4 transition-colors"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold">Add New Room</h2>
          <p className="text-xs text-base-content/65">
            URL বা ফাইল আপলোড—উভয়ই সাপোর্টেড
          </p>
        </div>
        {selectedCategory && (
          <span className="rounded-full bg-primary/15 border border-primary/35 text-primary px-2.5 py-1 text-xs font-medium">
            ${price !== "" ? price : selectedCategory.basePrice}/nt
          </span>
        )}
      </div>

      <div className="space-y-3 text-xs">
        <select
          value={propertyId}
          onChange={(e) => setPropertyId(e.target.value)}
          className="w-full rounded-xl bg-base-200 border border-base-300 px-3 py-2.5 text-base-content focus:outline-none focus:border-primary"
        >
          {properties.map((p) => {
            const id = getId(p);
            return (
              <option key={id} value={id}>
                {p.name} ({p.city})
              </option>
            );
          })}
        </select>

        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="w-full rounded-xl bg-base-200 border border-base-300 px-3 py-2.5 text-base-content focus:outline-none focus:border-primary"
        >
          {categories.map((c) => {
            const id = getId(c);
            return (
              <option key={id} value={id}>
                {c.name} — ${c.basePrice}
              </option>
            );
          })}
        </select>

        <div className="grid grid-cols-2 gap-2.5">
          <input
            required
            value={roomNumber}
            onChange={(e) => setRoomNumber(e.target.value)}
            placeholder="Room # (101)"
            className="rounded-xl bg-base-200 border border-base-300 px-3 py-2 text-base-content placeholder:text-base-content/50 focus:outline-none focus:border-primary"
          />
          <input
            type="number"
            value={floor}
            onChange={(e) => setFloor(e.target.value)}
            placeholder="Floor"
            className="rounded-xl bg-base-200 border border-base-300 px-3 py-2 text-base-content placeholder:text-base-content/50 focus:outline-none focus:border-primary"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Room Title (e.g. Ocean King Suite)"
            className="rounded-xl bg-base-200 border border-base-300 px-3 py-2 text-base-content placeholder:text-base-content/50 focus:outline-none focus:border-primary"
          />
          <input
            type="number"
            min={1}
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder={
              selectedCategory?.basePrice != null
                ? `Price override ($${selectedCategory.basePrice})`
                : "Price override ($)"
            }
            className="rounded-xl bg-base-200 border border-base-300 px-3 py-2 text-base-content placeholder:text-base-content/50 focus:outline-none focus:border-primary"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <input
            value={size}
            onChange={(e) => setSize(e.target.value)}
            placeholder="380 sq ft"
            className="rounded-xl bg-base-200 border border-base-300 px-3 py-2 text-base-content placeholder:text-base-content/50 focus:outline-none focus:border-primary"
          />
          <input
            value={beds}
            onChange={(e) => setBeds(e.target.value)}
            placeholder="1 Queen Bed"
            className="rounded-xl bg-base-200 border border-base-300 px-3 py-2 text-base-content placeholder:text-base-content/50 focus:outline-none focus:border-primary"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((item) => {
            const active = amenities.includes(item);
            return (
              <button
                type="button"
                key={item}
                onClick={() => toggleAmenity(item)}
                className={`px-2.5 py-1 rounded-full border transition ${
                  active
                    ? "bg-primary/15 border-primary text-primary font-medium"
                    : "bg-base-200 border-base-300 text-base-content/70 hover:text-base-content"
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>

        <input
          value={imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
          placeholder="Paste Image URL (https://...)"
          className="w-full rounded-xl bg-base-200 border border-base-300 px-3 py-2 text-base-content placeholder:text-base-content/50 focus:outline-none focus:border-primary"
        />

        <label className="block cursor-pointer rounded-xl border border-dashed border-base-300 hover:border-primary bg-base-200/70 p-3 text-center text-base-content/70 transition">
          <span>
            {uploadedFiles.length > 0
              ? `${uploadedFiles.length} file(s) selected — click to add more`
              : "Upload images from device"}
          </span>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFiles}
            className="hidden"
          />
        </label>

        {previews.length > 0 && (
          <div className="grid grid-cols-3 gap-2">
            {previews.map((p, idx) => (
              <div key={`${p.type}-${idx}`} className="relative">
                <img
                  src={p.src}
                  alt="Preview"
                  className="h-16 w-full object-cover rounded-lg border border-base-300"
                />
                {p.type === "file" && (
                  <button
                    type="button"
                    onClick={() => removeUploadedFile(p.idx)}
                    aria-label="Remove uploaded image"
                    className="absolute top-1 right-1 h-5 w-5 rounded-full bg-error text-error-content text-[11px] font-bold flex items-center justify-center"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <button
        type="submit"
        disabled={saving}
        className="w-full rounded-xl bg-primary hover:opacity-95 disabled:opacity-60 text-primary-content font-semibold py-2.5 text-sm transition"
      >
        {saving ? "Creating..." : "+ Add Room"}
      </button>
    </form>
  );
}
