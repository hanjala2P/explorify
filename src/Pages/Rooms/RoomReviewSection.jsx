import React, { useEffect, useState } from "react";
import { Star, Lock } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { canGuestLeaveReview } from "../../utils/frontDeskStorage";

export default function RoomReviewSection({
  roomId,
  roomNumber = "",
  reviews = [],
  onSubmitReview,
}) {
  const { user, isAuthenticated } = useAuth();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [eligible, setEligible] = useState(() =>
    canGuestLeaveReview({
      roomId,
      roomNumber,
      guestEmail: user?.email,
    })
  );

  useEffect(() => {
    const sync = () => {
      setEligible(
        canGuestLeaveReview({
          roomId,
          roomNumber,
          guestEmail: user?.email,
        })
      );
    };
    sync();
    window.addEventListener("frontdesk:updated", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("frontdesk:updated", sync);
      window.removeEventListener("storage", sync);
    };
  }, [roomId, roomNumber, user?.email]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!eligible || !comment.trim()) return;
    setError("");
    setSubmitting(true);
    try {
      await onSubmitReview?.({ rating: Number(rating), comment: comment.trim() });
      setComment("");
      setRating(5);
    } catch (err) {
      setError(err?.message || "Could not submit review");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="space-y-5 rounded-2xl border border-base-300 bg-base-100 p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Guest Reviews ({reviews.length})</h2>
        {eligible && (
          <span className="badge badge-success badge-sm gap-1">
            <Star className="h-3 w-3" /> Paid · Review Unlocked
          </span>
        )}
      </div>

      {/* Review Form or Locked Notice */}
      {!isAuthenticated ? (
        <div className="rounded-xl border border-dashed border-base-300 bg-base-200/40 p-4 text-xs text-base-content/70">
          Please log in to check your booking payment and leave a review.
        </div>
      ) : !eligible ? (
        <div className="flex items-center gap-2.5 rounded-xl border border-base-300 bg-base-200/40 p-4 text-xs text-base-content/75">
          <Lock className="h-4 w-4 shrink-0 text-base-content/60" />
          <span>
            Review section unlocks once your room payment is completed (online or hand cash at reception).
          </span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3 rounded-xl border border-base-300 bg-base-200/30 p-4">
          {error && <p className="text-xs font-medium text-error">{error}</p>}

          <div className="flex items-center gap-3">
            <label className="text-xs font-semibold">Rating:</label>
            <select
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              className="select select-bordered select-xs bg-base-100"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} Stars
                </option>
              ))}
            </select>
          </div>

          <textarea
            rows={3}
            required
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share your stay experience in this room..."
            className="textarea textarea-bordered w-full bg-base-100 text-sm"
          />

          <button type="submit" disabled={submitting} className="btn btn-primary btn-sm">
            {submitting ? "Submitting..." : "Submit Review"}
          </button>
        </form>
      )}

      {/* Existing Reviews */}
      <div className="space-y-3">
        {reviews.length === 0 ? (
          <p className="text-xs text-base-content/60">No reviews yet.</p>
        ) : (
          reviews.map((rev, idx) => (
            <div
              key={rev?._id || rev?.id || idx}
              className="rounded-xl border border-base-300/80 bg-base-200/25 p-3.5"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold">
                  {rev?.user?.fullName || rev?.guestName || "Verified Guest"}
                </span>
                <span className="font-bold text-warning">★ {rev?.rating || 5}</span>
              </div>
              <p className="mt-1.5 text-sm text-base-content/85">{rev?.comment}</p>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
