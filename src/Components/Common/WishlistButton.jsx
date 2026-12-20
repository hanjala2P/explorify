import React from 'react';
import { Heart } from 'lucide-react';
import { useWishlist } from '../../hooks/useWishlist';

const WishlistButton = ({ stay, className = '' }) => {
  const { isSaved, toggleWishlist } = useWishlist();
  const saved = isSaved(stay?.id);

  const handleClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(stay);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={saved ? 'Remove from saved stays' : 'Save stay'}
      className={`btn btn-circle btn-sm border border-base-300/70 bg-base-100/90 backdrop-blur-sm transition hover:scale-105 ${className}`}
    >
      <Heart
        className={`h-4 w-4 transition ${
          saved ? 'fill-rose-500 text-rose-500' : 'text-base-content/75'
        }`}
      />
    </button>
  );
};

export default WishlistButton;
