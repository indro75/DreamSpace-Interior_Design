import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Loader2 } from 'lucide-react';
import AuthLayout from '../components/auth/AuthLayout';
import PasswordInput from '../components/auth/PasswordInput';
import { useApp } from '../context/useApp';
import { useToast } from '../context/useToast';
import { EMAIL_REGEX } from '../utils/validation';

export default function LoginPage() {
  const navigate = useNavigate();
  const { loginWithBackend } = useApp();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const next = {};
    if (!email.trim()) next.email = 'Email address is required.';
    else if (!EMAIL_REGEX.test(email.trim())) next.email = 'Please enter a valid email address.';
    if (!password) next.password = 'Password is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!validate()) return;

    setLoading(true);
    try {
      const signedInUser = await loginWithBackend({ email, password });
      showToast(`Welcome back, ${signedInUser.name}!`, 'success');
      navigate('/dashboard');
    } catch (err) {
      setFormError(err.message || 'Could not sign in.');
      showToast(err.message || 'Sign in failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to access your saved room transformations and BDT design briefs."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && (
          <div className="p-3 rounded-lg bg-[#FBF3EE] border border-[#C86B56]/40 text-xs text-[#963F2E] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="login-email" className="block text-xs font-semibold text-[#30352F]">
            Email Address
          </label>
          <input
            id="login-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            className={`w-full px-3.5 py-2.5 rounded-lg border bg-[#F7F5F0] text-sm text-[#30352F] ${
              errors.email ? 'border-[#C86B56]' : 'border-[#E2DDD4] focus:border-[#B78362]'
            }`}
          />
          {errors.email && <p className="text-xs text-[#B3503C]">{errors.email}</p>}
        </div>

        <PasswordInput
          id="login-password"
          label="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          placeholder="Enter your password"
        />

        <div className="flex items-center justify-between text-xs pt-0.5">
          <Link to="/forgot-password" className="font-medium text-[#B78362] hover:text-[#9E6D4E]">
            Forgot password?
          </Link>
          <Link to="/dashboard" className="text-[#5E6158] hover:text-[#30352F]">
            Explore as Guest →
          </Link>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-lg bg-[#9A6544] text-[#FCFBF8] text-sm font-semibold hover:bg-[#8D5A3B] transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Signing in...
            </>
          ) : (
            <>
              Sign In
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>

        <p className="text-xs text-center text-[#5E6158] pt-2">
          New to DreamSpace?{' '}
          <Link to="/register" className="font-semibold text-[#30352F] hover:text-[#B78362]">
            Create an account
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
