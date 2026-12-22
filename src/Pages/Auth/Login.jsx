import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, MotionConfig } from 'framer-motion';
import {
  Mail,
  Lock,
  LogIn,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  KeyRound,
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

const STAFF_PREFIX_ROLES = {
  '/admin': ['ADMIN'],
  '/manager': ['ADMIN', 'MANAGER'],
  '/receptionist': ['ADMIN', 'MANAGER', 'RECEPTIONIST'],
  '/housekeeping': ['ADMIN', 'MANAGER', 'HOUSEKEEPING', 'ROOM_KEEPER', 'ROOM-KEEPER'],
};

const normalizeRole = (role) => String(role || 'GUEST').trim().toUpperCase();

const resolveRoleRoute = (role) => {
  const normalized = normalizeRole(role);
  return ROLE_REDIRECT_MAP[normalized] || '/';
};

const isSafeInternalPath = (path) =>
  typeof path === 'string' && path.startsWith('/') && !path.startsWith('//');

const resolveRedirectTarget = (explicitFrom, role) => {
  const normalizedRole = normalizeRole(role);
  const roleDefault = resolveRoleRoute(normalizedRole);

  if (!isSafeInternalPath(explicitFrom)) return roleDefault;

  const matchedStaffPrefix = Object.keys(STAFF_PREFIX_ROLES).find((prefix) =>
    explicitFrom.startsWith(prefix)
  );
  if (matchedStaffPrefix) {
    const allowedRoles = STAFF_PREFIX_ROLES[matchedStaffPrefix];
    return allowedRoles.includes(normalizedRole) ? explicitFrom : roleDefault;
  }

  return explicitFrom;
};

const Login = () => {
  const {
    user,
    login,
    verifyLoginOtp,
    loginWithGoogle,
    resendOtp,
    forgotPassword,
    verifyResetOtp,
    resetPassword,
  } = useAuth();
  const { toast } = useToast();

  const navigate = useNavigate();
  const location = useLocation();
  const explicitFrom = location.state?.from?.pathname;

  // 'login' | 'login-otp' | 'forgot-email' | 'reset-otp' | 'reset-password'
  const [step, setStep] = useState('login');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const normalizedEmail = email.trim().toLowerCase();

  const resetMessages = () => {
    setErrorMsg('');
    setInfoMsg('');
  };

  const goToStep = (nextStep) => {
    resetMessages();
    setShowPassword(false);
    setStep(nextStep);
  };

  const redirectAfterAuth = (authResult) => {
    const role =
      authResult?.user?.role ??
      authResult?.data?.user?.role ??
      authResult?.role ??
      user?.role;
    const target = resolveRedirectTarget(explicitFrom, role);
    navigate(target, { replace: true });
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    resetMessages();
    setIsSubmitting(true);
    try {
      const res = await login({ email: normalizedEmail, password });
      if (res?.requiresOtp) {
        setOtp('');
        goToStep('login-otp');
        const msg = 'We sent an OTP to your email. Please enter it below.';
        setInfoMsg(msg);
        toast.info(msg, 'OTP Sent');
      } else {
        toast.success('Signed in successfully!', 'Welcome back');
        redirectAfterAuth(res);
      }
    } catch (err) {
      const msg = err?.message || 'Login failed. Please try again.';
      setErrorMsg(msg);
      toast.error(msg, 'Login Failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleAuth = async () => {
    resetMessages();
    setIsGoogleLoading(true);
    try {
      const res = await loginWithGoogle();
      toast.success('Signed in with Google!', 'Welcome back');
      redirectAfterAuth(res);
    } catch (err) {
      const msg = err?.message || 'Google sign-in failed.';
      setErrorMsg(msg);
      toast.error(msg, 'Google Auth Failed');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleLoginOtpSubmit = async (e) => {
    e.preventDefault();
    resetMessages();
    setIsSubmitting(true);
    try {
      const res = await verifyLoginOtp({ email: normalizedEmail, otp: otp.trim() });
      toast.success('OTP verified! You are now signed in.', 'Welcome back');
      redirectAfterAuth(res);
    } catch (err) {
      const msg = err?.message || 'Invalid or expired OTP.';
      setErrorMsg(msg);
      toast.error(msg, 'Verification Failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async (purpose = 'login') => {
    resetMessages();
    setIsSubmitting(true);
    try {
      await resendOtp({ email: normalizedEmail, purpose });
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

  const handleForgotEmailSubmit = async (e) => {
    e.preventDefault();
    resetMessages();
    setIsSubmitting(true);
    try {
      await forgotPassword(normalizedEmail);
      setOtp('');
      goToStep('reset-otp');
      const msg = 'Password reset OTP sent to your email.';
      setInfoMsg(msg);
      toast.success(msg, 'OTP Sent');
    } catch (err) {
      const msg = err?.message || 'Failed to send reset OTP.';
      setErrorMsg(msg);
      toast.error(msg, 'Request Failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetOtpSubmit = async (e) => {
    e.preventDefault();
    resetMessages();
    setIsSubmitting(true);
    try {
      await verifyResetOtp({ email: normalizedEmail, otp: otp.trim() });
      setNewPassword('');
      setConfirmPassword('');
      goToStep('reset-password');
      const msg = 'OTP verified. Set your new password.';
      setInfoMsg(msg);
      toast.success(msg, 'OTP Verified');
    } catch (err) {
      const msg = err?.message || 'Invalid reset OTP.';
      setErrorMsg(msg);
      toast.error(msg, 'Verification Failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    resetMessages();

    if (newPassword.length < 8) {
      const msg = 'Password must be at least 8 characters.';
      setErrorMsg(msg);
      toast.error(msg, 'Weak Password');
      return;
    }

    if (newPassword !== confirmPassword) {
      const msg = 'New password and confirm password do not match.';
      setErrorMsg(msg);
      toast.error(msg, 'Mismatch');
      return;
    }

    setIsSubmitting(true);
    try {
      await resetPassword({
        email: normalizedEmail,
        otp: otp.trim(),
        newPassword,
        confirmPassword,
      });
      setPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setOtp('');
      goToStep('login');
      const msg = 'Password reset successful! Please sign in with your new password.';
      setInfoMsg(msg);
      toast.success(msg, 'Password Updated');
    } catch (err) {
      const msg = err?.message || 'Failed to reset password.';
      setErrorMsg(msg);
      toast.error(msg, 'Reset Failed');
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
              {step === 'login' && 'Welcome back'}
              {step === 'login-otp' && 'Verify Login OTP'}
              {step === 'forgot-email' && 'Forgot Password'}
              {step === 'reset-otp' && 'Enter Reset OTP'}
              {step === 'reset-password' && 'Set New Password'}
            </h1>
            <p className="mt-1 text-sm text-base-content/70">
              {step === 'login' && 'Sign in to manage bookings, profile, and Explorify stays.'}
              {step === 'login-otp' && `Enter the OTP sent to ${normalizedEmail || email}`}
              {step === 'forgot-email' && 'Enter your email to receive a reset OTP.'}
              {step === 'reset-otp' && `Enter the OTP sent to ${normalizedEmail || email}`}
              {step === 'reset-password' && 'Create a strong new password for your account.'}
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

          {step === 'login' && (
            <>
              <form onSubmit={handleLoginSubmit} className="space-y-4">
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
                  <div className="mb-1 flex items-center justify-between">
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-base-content/75">
                      <Lock className="h-3.5 w-3.5 text-primary" />
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => goToStep('forgot-email')}
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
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
                  <LogIn className="h-4 w-4" />
                  {isSubmitting ? 'Signing in...' : 'Sign In'}
                </button>
              </form>

              <div className="divider my-5 text-xs text-base-content/50">OR</div>

              <button
                type="button"
                disabled={isBusy}
                onClick={handleGoogleAuth}
                className="btn btn-outline w-full gap-2 font-semibold"
              >
                {isGoogleLoading ? 'Connecting Google...' : 'Continue with Google'}
              </button>
            </>
          )}

          {step === 'login-otp' && (
            <form onSubmit={handleLoginOtpSubmit} className="space-y-4">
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
                {isSubmitting ? 'Verifying...' : 'Verify & Sign In'}
              </button>

              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => goToStep('login')}
                  className="inline-flex items-center gap-1 font-semibold text-base-content/70 hover:text-primary"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Login
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleResendOtp('login')}
                  className="font-semibold text-primary hover:underline"
                >
                  Resend OTP
                </button>
              </div>
            </form>
          )}

          {step === 'forgot-email' && (
            <form onSubmit={handleForgotEmailSubmit} className="space-y-4">
              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-base-content/75">
                  <Mail className="h-3.5 w-3.5 text-primary" />
                  Account Email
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

              <button
                type="submit"
                disabled={isBusy}
                className="btn btn-primary w-full gap-2 font-semibold"
              >
                <KeyRound className="h-4 w-4" />
                {isSubmitting ? 'Sending OTP...' : 'Send Reset OTP'}
              </button>

              <button
                type="button"
                onClick={() => goToStep('login')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-base-content/70 hover:text-primary"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Login
              </button>
            </form>
          )}

          {step === 'reset-otp' && (
            <form onSubmit={handleResetOtpSubmit} className="space-y-4">
              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-base-content/75">
                  <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                  Reset OTP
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
                {isSubmitting ? 'Verifying...' : 'Verify OTP'}
              </button>

              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => goToStep('forgot-email')}
                  className="inline-flex items-center gap-1 font-semibold text-base-content/70 hover:text-primary"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Change Email
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleResendOtp('reset')}
                  className="font-semibold text-primary hover:underline"
                >
                  Resend OTP
                </button>
              </div>
            </form>
          )}

          {step === 'reset-password' && (
            <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-base-content/75">
                  <Lock className="h-3.5 w-3.5 text-primary" />
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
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

              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-base-content/75">
                  <Lock className="h-3.5 w-3.5 text-primary" />
                  Confirm Password
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="input input-bordered w-full bg-base-100 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={isBusy}
                className="btn btn-primary w-full gap-2 font-semibold"
              >
                <KeyRound className="h-4 w-4" />
                {isSubmitting ? 'Updating...' : 'Reset Password'}
              </button>
            </form>
          )}

          <p className="mt-6 text-center text-xs text-base-content/70">
            Don't have an account?{' '}
            <Link
              to="/register"
              className="inline-flex items-center gap-0.5 font-semibold text-primary hover:underline"
            >
              Create account
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </p>
        </motion.div>
      </div>
    </MotionConfig>
  );
};

export default Login;
