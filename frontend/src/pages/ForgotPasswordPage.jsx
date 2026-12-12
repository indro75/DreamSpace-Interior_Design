import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import AuthLayout from '../components/auth/AuthLayout';
import { forgotPasswordRequest } from '../services/api';
import { useToast } from '../context/useToast';
import { EMAIL_REGEX } from '../utils/validation';

export default function ForgotPasswordPage() {
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sentInfo, setSentInfo] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!email.trim() || !EMAIL_REGEX.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await forgotPasswordRequest(email.trim());
      setSentInfo(res);
      showToast('Password reset request processed.', 'success');
    } catch (err) {
      setFormError(err.message || 'Unable to process reset request.');
      showToast(err.message || 'Reset request failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your email address and we will prepare a reset link for your account."
    >
      {sentInfo ? (
        <div className="space-y-4 text-center py-2">
          <div className="w-12 h-12 rounded-full bg-[#EFF3ED] text-[#4C5947] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h2 className="font-heading text-lg font-bold text-[#30352F]">Reset instructions sent</h2>
          <p className="text-sm text-[#5E6158] leading-relaxed">{sentInfo.message}</p>

          {sentInfo.dev_reset_token && (
            <div className="p-3 rounded-lg bg-[#F7F5F0] border border-[#E2DDD4] text-left space-y-1.5">
              <p className="text-[11px] font-semibold text-[#B78362]">
                Development Reset Token (DEBUG mode)
              </p>
              <p className="text-[11px] font-mono break-all text-[#30352F]">
                {sentInfo.dev_reset_token}
              </p>
            </div>
          )}

          <div className="flex flex-col gap-2.5 pt-2">
            <Link
              to={
                sentInfo.dev_reset_token
                  ? `/reset-password?token=${encodeURIComponent(sentInfo.dev_reset_token)}`
                  : '/reset-password'
              }
              className="py-2.5 px-4 rounded-lg bg-[#9A6544] text-[#FCFBF8] text-sm font-semibold hover:bg-[#8D5A3B]"
            >
              Continue to Reset Password →
            </Link>
            <Link to="/login" className="text-xs font-medium text-[#5E6158] hover:text-[#30352F]">
              Return to Login
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {formError && (
            <div className="p-3 rounded-lg bg-[#FBF3EE] border border-[#C86B56]/40 text-xs text-[#963F2E] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="forgot-email" className="block text-xs font-semibold text-[#30352F]">
              Email Address
            </label>
            <input
              id="forgot-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className={`w-full px-3.5 py-2.5 rounded-lg border bg-[#F7F5F0] text-sm text-[#30352F] ${
                error ? 'border-[#C86B56]' : 'border-[#E2DDD4] focus:border-[#B78362]'
              }`}
            />
            {error && <p className="text-xs text-[#B3503C]">{error}</p>}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-lg bg-[#9A6544] text-[#FCFBF8] text-sm font-semibold hover:bg-[#8D5A3B] transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Sending instructions...
              </>
            ) : (
              <>
                Send Reset Link
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

          <p className="text-xs text-center text-[#5E6158] pt-1">
            Remembered your password?{' '}
            <Link to="/login" className="font-semibold text-[#30352F] hover:text-[#B78362]">
              Back to Login
            </Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}
