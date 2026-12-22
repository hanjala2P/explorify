import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, MotionConfig } from 'framer-motion';
import { Compass, ArrowLeft, Home, Search, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const ROLE_WORKSPACE_MAP = {
  ADMIN: '/admin',
  MANAGER: '/manager',
  RECEPTIONIST: '/receptionist',
  HOUSEKEEPING: '/housekeeping',
};

const getWorkspacePath = (user) => {
  if (!user) return null;
  const role = String(
    user?.role ||
      user?.userRole ||
      user?.data?.role ||
      (Array.isArray(user?.roles) ? user.roles[0] : '') ||
      ''
  )
    .trim()
    .toUpperCase();

  return ROLE_WORKSPACE_MAP[role] || '/my-bookings';
};

const containerVariants = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.45,
      ease: [0.22, 1, 0.36, 1],
      staggerChildren: 0.08,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] },
  },
};

const NotFound = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const workspacePath = isAuthenticated ? getWorkspacePath(user) : null;

  const handleGoBack = () => {
    if (window.history.length > 2) {
      navigate(-1);
    } else {
      navigate('/', { replace: true });
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative mx-auto flex min-h-[75vh] max-w-3xl items-center justify-center overflow-hidden px-4 py-16 sm:px-6">
        {/* Subtle ambient glow */}
        <motion.div
          aria-hidden="true"
          animate={{ scale: [1, 1.08, 1], opacity: [0.35, 0.55, 0.35] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute h-72 w-72 rounded-full bg-primary/15 blur-3xl"
        />

        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="relative w-full overflow-hidden rounded-3xl border border-base-300/80 bg-base-200/60 p-8 text-center shadow-lg backdrop-blur-md sm:p-12"
        >
          {/* Watermark 404 */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-4 select-none font-mono text-7xl font-black tracking-tighter text-base-content/[0.04] sm:text-9xl"
          >
            404
          </span>

          <motion.div
            variants={itemVariants}
            className="relative mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/25 bg-primary/15 text-primary shadow-inner"
          >
            <motion.div
              animate={{ rotate: [-12, 14, -8, 12, -12] }}
              transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
            >
              <Compass className="h-8 w-8" />
            </motion.div>
          </motion.div>

          <motion.p
            variants={itemVariants}
            className="relative font-mono text-xs font-bold uppercase tracking-[0.22em] text-primary"
          >
            Page Unavailable
          </motion.p>

          <motion.h1
            variants={itemVariants}
            className="relative mt-2 text-3xl font-bold tracking-tight sm:text-4xl"
          >
            Looks like this stay took a detour
          </motion.h1>

          <motion.p
            variants={itemVariants}
            className="relative mx-auto mt-3 max-w-md text-sm leading-relaxed text-base-content/70"
          >
            The destination you're looking for isn't available anymore. Return to the
            lobby or explore rooms open for booking.
          </motion.p>

          <motion.div
            variants={itemVariants}
            className="relative mt-8 flex flex-wrap items-center justify-center gap-3"
          >
            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleGoBack}
              className="btn btn-outline btn-sm sm:btn-md gap-2 rounded-xl border-base-300 bg-base-100"
            >
              <ArrowLeft className="h-4 w-4" />
              Go Back
            </motion.button>

            <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.98 }}>
              <Link
                to="/"
                className="btn btn-primary btn-sm sm:btn-md gap-2 rounded-xl font-semibold shadow-sm"
              >
                <Home className="h-4 w-4" />
                Back to Home
              </Link>
            </motion.div>

            {workspacePath ? (
              <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.98 }}>
                <Link
                  to={workspacePath}
                  className="btn btn-ghost btn-sm sm:btn-md gap-2 rounded-xl border border-base-300 bg-base-100/60"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  My Workspace
                </Link>
              </motion.div>
            ) : (
              <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.98 }}>
                <Link
                  to="/rooms"
                  className="btn btn-ghost btn-sm sm:btn-md gap-2 rounded-xl border border-base-300 bg-base-100/60"
                >
                  <Search className="h-4 w-4" />
                  Browse Rooms
                </Link>
              </motion.div>
            )}
          </motion.div>
        </motion.div>
      </div>
    </MotionConfig>
  );
};

export default NotFound;
