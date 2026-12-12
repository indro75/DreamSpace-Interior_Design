import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Loader2 } from 'lucide-react';
import AuthLayout from '../components/auth/AuthLayout';
import PasswordInput from '../components/auth/PasswordInput';
import { useApp } from '../context/useApp';
import { useToast } from '../context/useToast';
import { EMAIL_REGEX } from '../utils/validation';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { registerWithBackend } = useApp();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const next = {};
    if (!name.trim() || name.trim().length < 2) next.name = 'Please enter your full name.';
    if (!email.trim()) next.email = 'Email address is required.';
    else if (!EMAIL_REGEX.test(email.trim())) next.email = 'Please enter a valid email address.';

    if (!password) next.password = 'Please choose a password.';
    else if (
      password.length < 8 ||
      !/[A-Za-z]/.test(password) ||
      !/[0-9]/.test(password)
    ) {
      next.password = 'Password must be at least 8 characters with both letters and numbers.';
    }

    if (confirmPassword !== password) next.confirmPassword = 'Passwords do not match.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!validate()) return;

    setLoading(true);
    try {
      await registerWithBackend({ name: name.trim(), email: email.trim(), password });
      showToast('Account created! Welcome to DreamSpace.', 'success');
      navigate('/dashboard');
    } catch (err) {
      setFormError(err.message || 'Could not create account.');
      showToast(err.message || 'Registration failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create your studio account"
      subtitle="Start designing rooms, saving projects, and planning BDT interiors."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && (
          <div className="p-3 rounded-lg bg-[#FBF3EE] border border-[#C86B56]/40 text-xs text-[#963F2E] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="reg-name" className="block text-xs font-semibold text-[#30352F]">
            Full Name
          </label>
          <input
            id="reg-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ayesha Rahman"
            autoComplete="name"
            className={`w-full px-3.5 py-2.5 rounded-lg border bg-[#F7F5F0] text-sm text-[#30352F] ${
              errors.name ? 'border-[#C86B56]' : 'border-[#E2DDD4] focus:border-[#B78362]'
            }`}
          />
          {errors.name && <p className="text-xs text-[#B3503C]">{errors.name}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="reg-email" className="block text-xs font-semibold text-[#30352F]">
            Email Address
          </label>
          <input
            id="reg-email"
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
          id="reg-password"
          label="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          showStrength
          autoComplete="new-password"
          placeholder="8+ chars with letters & numbers"
        />

        <PasswordInput
          id="reg-confirm"
          label="Confirm Password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          error={errors.confirmPassword}
          autoComplete="new-password"
          placeholder="Re-enter password"
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-lg bg-[#9A6544] text-[#FCFBF8] text-sm font-semibold hover:bg-[#8D5A3B] transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Creating account...
            </>
          ) : (
            <>
              Create Account
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>

        <p className="text-xs text-center text-[#5E6158] pt-2">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#30352F] hover:text-[#B78362]">
            Sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
