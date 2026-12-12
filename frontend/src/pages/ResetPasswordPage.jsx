import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowRight, Loader2 } from 'lucide-react';
import AuthLayout from '../components/auth/AuthLayout';
import PasswordInput from '../components/auth/PasswordInput';
import { resetPasswordRequest } from '../services/api';
import { useToast } from '../context/useToast';

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();

  const [token, setToken] = useState(searchParams.get('token') || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    const next = {};
    if (!token.trim()) next.token = 'Reset token is required.';
    if (!password) next.password = 'New password is required.';
    else if (
      password.length < 8 ||
      !/[A-Za-z]/.test(password) ||
      !/[0-9]/.test(password)
    ) {
      next.password = 'Use at least 8 characters with letters and numbers.';
    }
    if (confirmPassword !== password) next.confirmPassword = 'Passwords do not match.';

    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setLoading(true);
    try {
      await resetPasswordRequest({ token: token.trim(), newPassword: password });
      showToast('Password updated! You can now sign in with your new password.', 'success');
      navigate('/login');
    } catch (err) {
      setFormError(err.message || 'Unable to reset password.');
      showToast(err.message || 'Reset failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Set a new password"
      subtitle="Enter your reset token and choose a strong password for your account."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && (
          <div className="p-3 rounded-lg bg-[#FBF3EE] border border-[#C86B56]/40 text-xs text-[#963F2E] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="reset-token" className="block text-xs font-semibold text-[#30352F]">
            Reset Token
          </label>
          <input
            id="reset-token"
            type="text"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Paste reset token"
            className={`w-full px-3.5 py-2.5 rounded-lg border bg-[#F7F5F0] text-sm font-mono text-[#30352F] ${
              errors.token ? 'border-[#C86B56]' : 'border-[#E2DDD4] focus:border-[#B78362]'
            }`}
          />
          {errors.token && <p className="text-xs text-[#B3503C]">{errors.token}</p>}
        </div>

        <PasswordInput
          id="reset-password"
          label="New Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          showStrength
          autoComplete="new-password"
          placeholder="8+ chars with letters & numbers"
        />

        <PasswordInput
          id="reset-confirm"
          label="Confirm New Password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          error={errors.confirmPassword}
          autoComplete="new-password"
          placeholder="Re-enter new password"
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-lg bg-[#9A6544] text-[#FCFBF8] text-sm font-semibold hover:bg-[#8D5A3B] transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Updating password...
            </>
          ) : (
            <>
              Update Password
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>

        <p className="text-xs text-center text-[#5E6158]">
          <Link to="/login" className="hover:text-[#30352F]">
            Cancel and return to Login
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
