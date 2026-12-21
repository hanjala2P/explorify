import React, { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { useWishlist } from "../../hooks/useWishlist";

export default function WishlistHeartButton({ stay, className = "" }) {
  const { isSaved, toggleWishlist, syncing } = useWishlist();
  const id = stay?.id ?? stay?._id ?? stay?.roomId;
  const saved = id != null ? isSaved(id) : false;
  const [labelHint, setLabelHint] = useState("");

  useEffect(() => {
    if (!labelHint) return;
    const t = setTimeout(() => setLabelHint(""), 1600);
    return () => clearTimeout(t);
  }, [labelHint]);

  const handleClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (id == null) return;
    setLabelHint(saved ? "Removed" : "Add to wishlist");
    await toggleWishlist({ ...stay, id, _id: stay?._id ?? id });
  };

  return (
    <div className={`relative inline-flex items-center ${className}`}>
      {labelHint && (
        <span className="pointer-events-none absolute right-10 whitespace-nowrap rounded-md bg-slate-900/90 px-2 py-0.5 text-[11px] font-medium text-white shadow">
          {labelHint}
        </span>
      )}
      <button
        type="button"
        disabled={syncing || id == null}
        title={saved ? "Remove from wishlist" : "Add to wishlist"}
        aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
        aria-pressed={saved}
        onClick={handleClick}
        className={`btn btn-circle btn-sm border backdrop-blur ${
          saved
            ? "btn-error text-error-content"
            : "bg-base-100/90 text-base-content border-base-300 hover:border-primary"
        }`}
      >
        <Heart className={`h-4 w-4 ${saved ? "fill-current" : ""}`} />
      </button>
    </div>
  );
}
