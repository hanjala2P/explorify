import React, { useState } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import { ChevronDown, HelpCircle } from 'lucide-react';

const faqItems = [
  {
    id: 'faq-1',
    question: 'Can I pay with bKash, Nagad, Stripe, or Pay Later in hand cash?',
    answer:
      'Yes. During booking you can pay online using Stripe (card), bKash, or Nagad—or choose Pay Later (Hand Cash) to settle your balance directly at the hotel or hostel location upon check-in.',
  },
  {
    id: 'faq-2',
    question: 'How does the Half Payment (50% advance) option work?',
    answer:
      'When paying online, you can select Half Payment to pay 50% now and reserve your stay, while the remaining 50% shows clearly as Due at Check-in in both your summary and My Bookings details modal.',
  },
  {
    id: 'faq-3',
    question: 'Can I bring children or pets on my reservation?',
    answer:
      'Yes. On the booking page you can specify Adults, Children, and Pets separately. If you add pets, a transparent per-night pet fee is calculated automatically and shown in your price breakdown.',
  },
  {
    id: 'faq-4',
    question: 'Can I view full booking details or cancel a booking later?',
    answer:
      'Go to My Bookings and click any booking card or its Details button to inspect dates, guest info, payment status, and due amounts—or cancel directly from the card or modal.',
  },
  {
    id: 'faq-5',
    question: 'Can I update my profile photo, location, address, or age?',
    answer:
      'Yes. Open your Profile page from the avatar menu in the navbar, click Edit Profile, upload an image from your device, and update your name, location, address, and age.',
  },
];

const FaqSection = () => {
  const [openId, setOpenId] = useState(faqItems[0].id);

  const handleToggle = (id) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <MotionConfig reducedMotion="user">
      <section id="faq" className="border-y border-base-300/60 bg-base-200/45 py-14">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="mb-9 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3.5 py-1 text-xs font-semibold text-primary">
              <HelpCircle className="h-3.5 w-3.5" />
              Frequently Asked Questions
            </span>
            <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Quick answers before you book
            </h2>
            <p className="mt-1.5 text-sm text-base-content/70">
              Everything you need to know about payments, guests, pets, and managing stays.
            </p>
          </div>

          <div className="space-y-3">
            {faqItems.map((item) => {
              const isOpen = openId === item.id;
              return (
                <div
                  key={item.id}
                  className={`overflow-hidden rounded-2xl border transition ${
                    isOpen
                      ? 'border-primary/50 bg-base-100 shadow-sm'
                      : 'border-base-300 bg-base-100/80 hover:border-primary/35'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleToggle(item.id)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span className="text-sm font-semibold sm:text-base">
                      {item.question}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-primary transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22, ease: 'easeOut' }}
                      >
                        <div className="border-t border-base-300/60 px-5 pb-4 pt-3 text-sm leading-relaxed text-base-content/75">
                          {item.answer}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </MotionConfig>
  );
};

export default FaqSection;
