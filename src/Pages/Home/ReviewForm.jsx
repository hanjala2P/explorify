import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, Send, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAddReview } from '../../hooks/useReviews';

const ReviewForm = ({ defaultStay = '' }) => {
  const { user, isAuthenticated } = useAuth();
  const addReview = useAddReview();

  const [stay, setStay] = useState(defaultStay);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;

    const now = new Date();
    const formattedDate = now.toLocaleDateString('en-US', {
      month: 'short',
      year: 'numeric',
    });

    await addReview.mutateAsync({
      id: `rev-${Date.now()}`,
      name: user?.name || 'Explorify Guest',
      location: user?.location || 'Bangladesh',
      stay: stay.trim() || 'Explorify Stay',
      rating,
      date: formattedDate,
      comment: comment.trim(),
      avatar:
        user?.avatar ||
        `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(
          user?.name || 'Guest'
        )}`,
    });

    setComment('');
    setStay(defaultStay);
    setRating(5);
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 3000);
  };

  if (!isAuthenticated) {
    return (
      <div className="rounded-2xl border border-base-300 bg-base-200/45 p-6 text-center">
        <h3 className="text-base font-semibold">Share your stay experience</h3>
        <p className="mt-1 text-sm text-base-content/70">
          Please sign in to post a verified guest review on Explorify.
        </p>
        <Link to="/login" className="btn btn-primary btn-sm mt-4 font-semibold">
          Sign In to Review
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-2xl border border-base-300 bg-base-200/45 p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold">Write a Guest Review</h3>
          <p className="text-xs text-base-content/65">
            Posting as <span className="font-semibold text-base-content">{user?.name}</span>
          </p>
        </div>

        {submitted && (
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-success/30 bg-success/10 px-3 py-1 text-xs font-semibold text-success">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Review published!
          </span>
        )}
      </div>

      {/* Star Rating Selector */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-base-content/75">
          Your Rating
        </label>
        <div className="flex items-center gap-1.5">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setRating(value)}
              className="transition hover:scale-110"
              aria-label={`Rate ${value} stars`}
            >
              <Star
                className={`h-6 w-6 ${
                  value <= rating
                    ? 'fill-amber-400 text-amber-400'
                    : 'text-base-content/25'
                }`}
              />
            </button>
          ))}
          <span className="ml-2 text-xs font-semibold text-base-content/70">
            {rating} / 5
          </span>
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold text-base-content/75">
          Room / Stay Name
        </label>
        <input
          type="text"
          value={stay}
          onChange={(e) => setStay(e.target.value)}
          placeholder="e.g. Deluxe King Suite"
          className="input input-bordered input-sm w-full bg-base-100 text-sm"
        />
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold text-base-content/75">
          Your Feedback *
        </label>
        <textarea
          rows={3}
          required
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="How was the room, cleanliness, check-in, or staff?"
          className="textarea textarea-bordered w-full bg-base-100 text-sm"
        />
      </div>

      <button
        type="submit"
        disabled={addReview.isPending}
        className="btn btn-primary btn-sm gap-1.5 font-semibold"
      >
        <Send className="h-3.5 w-3.5" />
        {addReview.isPending ? 'Publishing...' : 'Submit Review'}
      </button>
    </form>
  );
};

export default ReviewForm;
