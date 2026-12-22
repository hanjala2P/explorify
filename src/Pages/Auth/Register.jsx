import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, MotionConfig } from 'framer-motion';
import {
  User,
  Mail,
  Lock,
  UserPlus,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const ROLE_REDIRECT_MAP = {
  ADMIN: '/admin',
  MANAGER: '/manager',
  RECEPTIONIST: '/receptionist',
  HOUSEKEEPING: '/housekeeping',
  ROOM_KEEPER: '/housekeeping',
  'ROOM-KEEPER': '/housekeeping',
  GUEST: '/',
};

const resolveRoleRoute = (role) => {
  const normalized = String(role || 'GUEST').trim().toUpperCase();
  return ROLE_REDIRECT_MAP[normalized] || '/';
};

const Register = () => {
  const { user, register, verifyOtp, resendOtp, loginWithGoogle } = useAuth();
  const { toast, openModal } = useToast();
  const navigate = useNavigate();

  // 'register' | 'otp'
  const [step, setStep] = useState('register');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const normalizedName = fullName.trim();
  const normalizedEmail = email.trim().toLowerCase();

  const resetMessages = () => {
    setErrorMsg('');
    setInfoMsg('');
  };

  const resolveAuthTarget = (authResult) => {
    const role =
      authResult?.user?.role ??
      authResult?.data?.user?.role ??
      authResult?.role ??
      user?.role;
    return resolveRoleRoute(role);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    resetMessages();

    if (normalizedName.length < 2) {
      const msg = 'Full name must be at least 2 characters.';
      setErrorMsg(msg);
      toast.error(msg, 'Invalid Name');
      return;
    }

    if (password.length < 8) {
      const msg = 'Password must be at least 8 characters.';
      setErrorMsg(msg);
      toast.error(msg, 'Weak Password');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await register({
        fullName: normalizedName,
        email: normalizedEmail,
        password,
      });
      if (res?.requiresOtp) {
        setOtp('');
        setShowPassword(false);
        setStep('otp');
        const msg = 'We sent a verification OTP to your email.';
        setInfoMsg(msg);
        toast.info(msg, 'Verify Email');
      } else {
        const target = resolveAuthTarget(res);
        toast.success('Account created and signed in!', 'Welcome to Explorify');
        openModal({
          type: 'success',
          title: 'Account Created',
          message: 'Your account is ready and you are now signed in.',
          confirmText: 'Continue',
          onConfirm: () => navigate(target, { replace: true }),
        });
      }
    } catch (err) {
      const msg = err?.message || 'Registration failed. Please try again.';
      setErrorMsg(msg);
      toast.error(msg, 'Registration Failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleRegister = async () => {
    resetMessages();
    setIsGoogleLoading(true);
    try {
      const res = await loginWithGoogle();
      const target = resolveAuthTarget(res);
      toast.success('Account connected with Google!', 'Welcome to Explorify');
      navigate(target, { replace: true });
    } catch (err) {
      const msg = err?.message || 'Google sign-up failed.';
      setErrorMsg(msg);
      toast.error(msg, 'Google Auth Failed');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    resetMessages();
    setIsSubmitting(true);
    try {
      const res = await verifyOtp({ email: normalizedEmail, otp: otp.trim() });
      const target = resolveAuthTarget(res);
      toast.success('Email verified successfully!', 'Welcome to Explorify');
      openModal({
        type: 'success',
        title: 'Email Verified',
        message: 'Your account has been verified and you are now signed in.',
        confirmText: 'Continue',
        onConfirm: () => navigate(target, { replace: true }),
      });
    } catch (err) {
      const msg = err?.message || 'Invalid or expired OTP.';
      setErrorMsg(msg);
      toast.error(msg, 'Verification Failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResend = async () => {
    resetMessages();
    setIsSubmitting(true);
    try {
      await resendOtp({ email: normalizedEmail, purpose: 'verify' });
      const msg = 'A new OTP has been sent to your email.';
      setInfoMsg(msg);
      toast.success(msg, 'OTP Resent');
    } catch (err) {
      const msg = err?.message || 'Could not resend OTP.';
      setErrorMsg(msg);
      toast.error(msg, 'Resend Failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isBusy = isSubmitting || isGoogleLoading;

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-[80vh] items-center justify-center px-4 py-12">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="w-full max-w-md rounded-3xl border border-base-300 bg-base-200/45 p-7 shadow-lg sm:p-8"
        >
          <div className="mb-6 text-center">
            <h1 className="text-2xl font-bold tracking-tight">
              {step === 'register' ? 'Create an account' : 'Verify your email'}
            </h1>
            <p className="mt-1 text-sm text-base-content/70">
              {step === 'register'
                ? 'Join Explorify to book suites, hostel pods, and manage trips.'
                : `Enter the OTP sent to ${normalizedEmail || email}`}
            </p>
          </div>

          {infoMsg && (
            <div className="mb-4 rounded-xl border border-success/30 bg-success/10 p-3 text-xs font-medium text-success">
              {infoMsg}
            </div>
          )}

          {errorMsg && (
            <div className="mb-4 rounded-xl border border-error/30 bg-error/10 p-3 text-xs font-medium text-error">
              {errorMsg}
            </div>
          )}

          {step === 'register' ? (
            <>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-base-content/75">
                    <User className="h-3.5 w-3.5 text-primary" />
                    Full Name
                  </label>
                  <input
                    type="text"
                    autoComplete="name"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Arafat Hossain"
                    className="input input-bordered w-full bg-base-100 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-base-content/75">
                    <Mail className="h-3.5 w-3.5 text-primary" />
                    Email Address
                  </label>
                  <input
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="input input-bordered w-full bg-base-100 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-base-content/75">
                    <Lock className="h-3.5 w-3.5 text-primary" />
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      className="input input-bordered w-full bg-base-100 pr-10 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-base-content/50 hover:text-primary"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isBusy}
                  className="btn btn-primary w-full gap-2 font-semibold"
                >
                  <UserPlus className="h-4 w-4" />
                  {isSubmitting ? 'Creating account...' : 'Create Account'}
                </button>
              </form>

              <div className="divider my-5 text-xs text-base-content/50">OR</div>

              <button
                type="button"
                disabled={isBusy}
                onClick={handleGoogleRegister}
                className="btn btn-outline w-full gap-2 font-semibold"
              >
                {isGoogleLoading ? 'Connecting Google...' : 'Sign up with Google'}
              </button>
            </>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-base-content/75">
                  <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                  OTP Code
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="Enter 6-digit OTP"
                  className="input input-bordered w-full bg-base-100 text-center text-sm tracking-widest"
                />
              </div>

              <button
                type="submit"
                disabled={isBusy}
                className="btn btn-primary w-full gap-2 font-semibold"
              >
                <ShieldCheck className="h-4 w-4" />
                {isSubmitting ? 'Verifying...' : 'Verify OTP'}
              </button>

              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => {
                    resetMessages();
                    setShowPassword(false);
                    setStep('register');
                  }}
                  className="inline-flex items-center gap-1 font-semibold text-base-content/70 hover:text-primary"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleResend}
                  className="font-semibold text-primary hover:underline"
                >
                  Resend OTP
                </button>
              </div>
            </form>
          )}

          <p className="mt-6 text-center text-xs text-base-content/70">
            Already have an account?{' '}
            <Link
              to="/login"
              className="inline-flex items-center gap-0.5 font-semibold text-primary hover:underline"
            >
              Sign in
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </p>
        </motion.div>
      </div>
    </MotionConfig>
  );
};

export default Register;
