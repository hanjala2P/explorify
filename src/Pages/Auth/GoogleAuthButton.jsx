import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const GoogleAuthButton = ({ label = 'Continue with Google', disabled = false }) => {
  const { loginWithGoogle } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/';
  const [loading, setLoading] = useState(false);

  const handleGoogle = async () => {
    setLoading(true);
    try {
      await loginWithGoogle();
      toast.success('Signed in with Google!', 'Welcome');
      navigate(from, { replace: true });
    } catch (err) {
      toast.error(err?.message || 'Google sign-in failed.', 'Google Auth Failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      disabled={disabled || loading}
      onClick={handleGoogle}
      className="btn btn-outline w-full gap-2 font-semibold"
    >
      {loading ? 'Connecting Google...' : label}
    </button>
  );
};

export default GoogleAuthButton;
