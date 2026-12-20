import React from 'react';
import { Link } from 'react-router-dom';
import { motion, MotionConfig } from 'framer-motion';
import {
  Compass,
  ShieldCheck,
  Sparkles,
  Users,
  ArrowRight,
  HeartHandshake,
} from 'lucide-react';

const highlights = [
  {
    title: 'Curated Hotels & Social Pods',
    desc: 'From quiet boutique suites to budget-friendly hostel beds, every stay is selected for comfort, cleanliness, and honest pricing.',
    icon: Compass,
  },
  {
    title: 'Flexible Billing for Real Trips',
    desc: 'Pay in full or 50% advance via Stripe, bKash, or Nagad—or select Pay Later to settle in hand cash at the location.',
    icon: HeartHandshake,
  },
  {
    title: 'Family, Kids & Pet Welcoming',
    desc: 'Add adults, children, or pets seamlessly during booking with clear night-by-night fee transparency and zero surprises.',
    icon: Users,
  },
];

const AboutUs = () => {
  return (
    <MotionConfig reducedMotion="user">
      <section id="about" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          {/* Left Story */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.35 }}
            className="space-y-5 lg:col-span-6"
          >
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3.5 py-1 text-xs font-semibold text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              About Explorify
            </span>

            <h2 className="text-2xl font-bold tracking-tight sm:text-4xl">
              Designed for travelers who value clarity, warmth, and flexibility.
            </h2>

            <p className="text-sm leading-relaxed text-base-content/75 sm:text-base">
              Explorify brings together thoughtfully run hotels, boutique lofts, and lively hostel stays under one roof. Whether you are traveling solo, bringing family and kids, or traveling with a pet, we keep planning simple from search to check-out.
            </p>

            {/* Quick Metrics */}
            <div className="grid grid-cols-3 gap-3 pt-2">
              <div className="rounded-2xl border border-base-300 bg-base-200/50 p-3.5">
                <p className="text-xl font-bold text-primary sm:text-2xl">120+</p>
                <p className="mt-0.5 text-xs text-base-content/65">Verified Stays</p>
              </div>
              <div className="rounded-2xl border border-base-300 bg-base-200/50 p-3.5">
                <p className="text-xl font-bold text-primary sm:text-2xl">4.8★</p>
                <p className="mt-0.5 text-xs text-base-content/65">Guest Rating</p>
              </div>
              <div className="rounded-2xl border border-base-300 bg-base-200/50 p-3.5">
                <p className="text-xl font-bold text-primary sm:text-2xl">24/7</p>
                <p className="mt-0.5 text-xs text-base-content/65">Guest Support</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/rooms"
                className="btn btn-primary btn-sm sm:btn-md gap-1.5 font-semibold"
              >
                Explore All Rooms
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#contact"
                className="btn btn-ghost btn-sm sm:btn-md border border-base-300"
              >
                Talk to Our Team
              </a>
            </div>
          </motion.div>

          {/* Right Feature Pillars */}
          <div className="space-y-4 lg:col-span-6">
            {highlights.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  whileHover={{ y: -4 }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{ duration: 0.28, delay: idx * 0.07 }}
                  className="group rounded-2xl border border-base-300 bg-base-200/45 p-5 transition duration-300 hover:border-primary/45 hover:bg-base-200/75 hover:shadow-md"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary transition duration-300 group-hover:scale-105 group-hover:bg-primary group-hover:text-primary-content">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-semibold transition-colors group-hover:text-primary">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-base-content/70">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                </motion.div>
              );
            })}

            <div className="flex items-center gap-2.5 rounded-2xl border border-success/30 bg-success/10 px-4 py-3 text-xs font-medium text-success">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Transparent stay pricing with instant booking confirmation & easy management.</span>
            </div>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
};

export default AboutUs;
