import React, { useState } from 'react';
import { motion, MotionConfig } from 'framer-motion';
import { Star, Quote, MapPin, ShieldCheck } from 'lucide-react';
import { useReviews } from '../../hooks/useReviews';

const GuestReviews = () => {
  const { data: reviews = [], isLoading, isError } = useReviews();
  const [isPaused, setIsPaused] = useState(false);

  if (isError) {
    return null;
  }

  // বাম দিকে নিরবচ্ছিন্ন স্লাইডের জন্য লিস্ট ডুপ্লিকেট করা হয়েছে
  const loopingReviews = reviews.length > 1 ? [...reviews, ...reviews] : reviews;

  return (
    <MotionConfig reducedMotion="user">
      <section className="mx-auto max-w-7xl overflow-hidden px-4 py-14 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Guest Stories
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              Loved by travelers like you
            </h2>
            <p className="mt-1 text-sm text-base-content/70">
              Verified stays and honest feedback from guests across our hotels and hostels.
            </p>
          </div>

          <div className="inline-flex items-center gap-2 rounded-xl border border-base-300 bg-base-200/60 px-3.5 py-2 text-xs font-semibold">
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
            <span>4.8 / 5.0</span>
            <span className="text-base-content/50">• Auto-scrolling Reviews</span>
          </div>
        </div>

        {/* Loading Skeleton */}
        {isLoading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-56 animate-pulse rounded-2xl border border-base-300 bg-base-200/70"
              />
            ))}
          </div>
        ) : (
          <div
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onTouchStart={() => setIsPaused(true)}
            onTouchEnd={() => setIsPaused(false)}
            className="relative overflow-hidden py-1"
          >
            <motion.div
              className="flex w-max gap-6"
              animate={isPaused ? undefined : { x: ['0%', '-50%'] }}
              transition={{
                x: {
                  repeat: Infinity,
                  repeatType: 'loop',
                  duration: Math.max(reviews.length * 6, 18),
                  ease: 'linear',
                },
              }}
            >
              {loopingReviews.map((review, idx) => (
                <article
                  key={`${review.id}-${idx}`}
                  className="flex w-[310px] shrink-0 flex-col justify-between rounded-2xl border border-base-300 bg-base-200/45 p-6 shadow-xs transition hover:border-primary/40 hover:shadow-md sm:w-[360px] lg:w-[390px]"
                >
                  <div>
                    {/* Quote Icon + Stars */}
                    <div className="mb-4 flex items-center justify-between">
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`h-4 w-4 ${
                              i < review.rating
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-base-content/25'
                            }`}
                          />
                        ))}
                      </div>
                      <Quote className="h-5 w-5 text-primary/30" />
                    </div>

                    {/* Comment */}
                    <p className="text-sm leading-relaxed text-base-content/85">
                      &ldquo;{review.comment}&rdquo;
                    </p>

                    {/* Stay Tag */}
                    {review.stay && (
                      <div className="mt-4 inline-flex items-center gap-1 rounded-md border border-base-300 bg-base-100 px-2.5 py-1 text-[11px] font-medium text-base-content/75">
                        <ShieldCheck className="h-3.5 w-3.5 text-success" />
                        Stayed at{' '}
                        <span className="font-semibold text-base-content">
                          {review.stay}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Reviewer Footer */}
                  <div className="mt-6 flex items-center gap-3 border-t border-base-300/70 pt-4">
                    <img
                      src={
                        review.avatar ||
                        `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(
                          review.name || 'Guest'
                        )}`
                      }
                      alt={review.name}
                      className="h-10 w-10 rounded-full border border-base-300 object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{review.name}</p>
                      <p className="flex items-center gap-1 truncate text-xs text-base-content/65">
                        <MapPin className="h-3 w-3 shrink-0 text-primary" />
                        {review.location}
                      </p>
                    </div>
                    <span className="text-[11px] text-base-content/55">
                      {review.date}
                    </span>
                  </div>
                </article>
              ))}
            </motion.div>
          </div>
        )}
      </section>
    </MotionConfig>
  );
};

export default GuestReviews;
