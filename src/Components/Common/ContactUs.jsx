import React, { useState } from 'react';
import { motion, MotionConfig } from 'framer-motion';
import {
  Mail,
  Phone,
  MapPin,
  Send,
  CheckCircle2,
  Clock,
} from 'lucide-react';

const ContactUs = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSubmitted(true);
    setName('');
    setEmail('');
    setSubject('');
    setMessage('');
  };

  return (
    <MotionConfig reducedMotion="user">
      <section id="contact" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-10">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Get in Touch
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            Contact Explorify Support
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-base-content/70">
            Need help with a reservation, special group or pet request, or payment inquiry? Send us a note and we&apos;ll get back to you promptly.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Contact Channels */}
          <div className="space-y-4 lg:col-span-5">
            <motion.div
              whileHover={{ y: -3 }}
              transition={{ duration: 0.2 }}
              className="flex items-start gap-4 rounded-2xl border border-base-300 bg-base-200/50 p-5"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
                <Mail className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold">Email Support</h3>
                <p className="mt-0.5 text-sm text-base-content/75">
                  support@explorify.stay
                </p>
                <p className="mt-1 text-xs text-base-content/55">
                  Typical reply within a few hours
                </p>
              </div>
            </motion.div>

            <motion.div
              whileHover={{ y: -3 }}
              transition={{ duration: 0.2 }}
              className="flex items-start gap-4 rounded-2xl border border-base-300 bg-base-200/50 p-5"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
                <Phone className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold">Guest Desk Hotline</h3>
                <p className="mt-0.5 text-sm text-base-content/75">
                  +880 1700-000000
                </p>
                <p className="mt-1 flex items-center gap-1 text-xs text-base-content/55">
                  <Clock className="h-3.5 w-3.5 text-primary" />
                  Available daily, 8:00 AM – 11:00 PM
                </p>
              </div>
            </motion.div>

            <motion.div
              whileHover={{ y: -3 }}
              transition={{ duration: 0.2 }}
              className="flex items-start gap-4 rounded-2xl border border-base-300 bg-base-200/50 p-5"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
                <MapPin className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold">Hospitality Hub</h3>
                <p className="mt-0.5 text-sm text-base-content/75">
                  Banani & Gulshan Stay Network, Dhaka
                </p>
                <p className="mt-1 text-xs text-base-content/55">
                  Partner hotels & social hostels across major cities
                </p>
              </div>
            </motion.div>
          </div>

          {/* Right Contact Form */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.3 }}
            className="rounded-2xl border border-base-300 bg-base-200/45 p-6 sm:p-7 lg:col-span-7"
          >
            {submitted ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <CheckCircle2 className="h-11 w-11 text-success" />
                <h3 className="mt-3 text-lg font-bold">Message sent!</h3>
                <p className="mt-1 max-w-md text-sm text-base-content/70">
                  Thanks for reaching out to Explorify. Our guest support team has received your message.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="btn btn-primary btn-sm mt-5 font-semibold"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-base-content/75">
                      Your Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Arafat Hossain"
                      className="input input-bordered w-full bg-base-100 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-base-content/75">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="input input-bordered w-full bg-base-100 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-base-content/75">
                    Subject
                  </label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Booking help, pet policy, group stay..."
                    className="input input-bordered w-full bg-base-100 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-base-content/75">
                    Message *
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us how we can help..."
                    className="textarea textarea-bordered w-full bg-base-100 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-primary gap-2 font-semibold"
                >
                  <Send className="h-4 w-4" />
                  Send Message
                </button>
              </form>
            )}
          </motion.div>
        </div>
      </section>
    </MotionConfig>
  );
};

export default ContactUs;
