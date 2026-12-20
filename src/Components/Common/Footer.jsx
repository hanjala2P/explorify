import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, Heart, LayoutDashboard, Mail, MapPin } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useWishlist } from '../../hooks/useWishlist';

const STAFF_ROLES = ['admin', 'manager', 'receptionist', 'room-keeper'];

const Footer = () => {
  const { user, isAuthenticated } = useAuth();
  const { wishlist = [] } = useWishlist();

  const role = (user?.role || 'guest').toLowerCase();
  const canAccessAdmin = isAuthenticated && STAFF_ROLES.includes(role);

  return (
    <footer className="border-t border-base-300/80 bg-base-200/55 text-base-content">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          {/* Brand Summary */}
          <div className="space-y-3 md:col-span-5">
            <Link to="/" className="inline-flex items-center gap-2 text-lg font-bold tracking-tight">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-content">
                <Compass className="h-5 w-5" />
              </span>
              <span>Explorify</span>
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-base-content/70">
              Curated hotel suites, boutique stays, and social hostel pods with flexible online or
              pay-later check-ins.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-base-content/65">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-primary" />
                Dhaka &amp; Global Stays
              </span>
              <a
                href="mailto:support@explorify.stay"
                className="inline-flex items-center gap-1 hover:text-primary"
              >
                <Mail className="h-3.5 w-3.5 text-primary" />
                support@explorify.stay
              </a>
            </div>
          </div>

          {/* Company & Support */}
          <div className="space-y-2.5 md:col-span-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-base-content/60">
              Company &amp; Help
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/#about" className="text-base-content/80 transition hover:text-primary">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/#faq" className="text-base-content/80 transition hover:text-primary">
                  FAQ
                </Link>
              </li>
              <li>
                <Link to="/#contact" className="text-base-content/80 transition hover:text-primary">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Stays & Console */}
          <div className="space-y-2.5 md:col-span-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-base-content/60">
              Explore &amp; Account
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/rooms" className="text-base-content/80 transition hover:text-primary">
                  All Rooms
                </Link>
              </li>
              <li>
                <Link
                  to="/saved"
                  className="inline-flex items-center gap-1.5 text-base-content/80 transition hover:text-primary"
                >
                  <Heart className="h-3.5 w-3.5 text-rose-500" />
                  Wishlist ({wishlist.length})
                </Link>
              </li>
              <li>
                <Link
                  to="/my-bookings"
                  className="text-base-content/80 transition hover:text-primary"
                >
                  My Bookings
                </Link>
              </li>
              {canAccessAdmin && (
                <li>
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline"
                  >
                    <LayoutDashboard className="h-3.5 w-3.5" />
                    Admin Dashboard
                  </Link>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-base-300/70 pt-6 text-xs text-base-content/60 sm:flex-row">
          <p>© {new Date().getFullYear()} Explorify. All rights reserved.</p>
          <p>Built with React, Tailwind CSS &amp; daisyUI</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
