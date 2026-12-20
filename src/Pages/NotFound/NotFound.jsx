import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, MotionConfig } from 'framer-motion';
import { Compass, ArrowLeft, Home, Search } from 'lucide-react';

const NotFound = () => {
  const navigate = useNavigate();

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto flex min-h-[72vh] max-w-3xl items-center justify-center px-4 py-16 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="w-full rounded-3xl border border-base-300 bg-base-200/50 p-8 text-center shadow-sm sm:p-12"
        >
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/15 text-primary">
            <Compass className="h-8 w-8" />
          </div>

          <p className="font-mono text-xs font-bold uppercase tracking-widest text-primary">
            Error 404
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Looks like this stay took a detour
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-base-content/70">
            The page you requested doesn&apos;t exist or may have moved. Head back to the lobby or
            browse available rooms.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="btn btn-outline btn-sm sm:btn-md gap-2 rounded-xl border-base-300 bg-base-100"
            >
              <ArrowLeft className="h-4 w-4" />
              Go Back
            </button>

            <Link
              to="/"
              className="btn btn-primary btn-sm sm:btn-md gap-2 rounded-xl font-semibold"
            >
              <Home className="h-4 w-4" />
              Back to Home
            </Link>

            <Link
              to="/rooms"
              className="btn btn-ghost btn-sm sm:btn-md gap-2 rounded-xl border border-base-300"
            >
              <Search className="h-4 w-4" />
              Browse Rooms
            </Link>
          </div>
        </motion.div>
      </div>
    </MotionConfig>
  );
};

export default NotFound;
