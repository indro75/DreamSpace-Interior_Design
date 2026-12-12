import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Loader2, RefreshCw, Save, ShieldCheck } from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import PasswordInput from '../components/auth/PasswordInput';
import ProvenanceBadge from '../components/ui/ProvenanceBadge';
import { BUDGET_RANGES_BDT, INTERIOR_STYLES } from '../data/dreamspaceData';
import { changePasswordRequest } from '../services/api';
import { useApp } from '../context/useApp';
import { useToast } from '../context/useToast';

function ProfileForm({ user, isAuthenticated, updateUserProfile, showToast }) {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [location, setLocation] = useState(user.location || 'Dhaka, Bangladesh');
  const [defaultStyle, setDefaultStyle] = useState(user.defaultStyle || 'Japandi');
  const [defaultBudget, setDefaultBudget] = useState(
    user.defaultBudget || BUDGET_RANGES_BDT[1].label
  );
  const [savingProfile, setSavingProfile] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      showToast('Name and email are required.', 'error');
      return;
    }
    setSavingProfile(true);
    try {
      await updateUserProfile({
        name: name.trim(),
        email: email.trim(),
        location: location.trim(),
        defaultStyle,
        defaultBudget,
      });
      showToast(
        isAuthenticated
          ? 'Profile saved to PostgreSQL.'
          : 'Local guest preferences updated.',
        'success'
      );
    } catch (err) {
      showToast(err.message || 'Could not update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <form
      onSubmit={handleSaveProfile}
      className="p-5 sm:p-6 rounded-xl bg-[#FCFBF8] border border-[#E2DDD4] space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading text-lg font-bold text-[#30352F]">Studio Profile</h2>
        <span className="text-[11px] text-[#5E6158]">
          {isAuthenticated ? 'Synced with PostgreSQL' : 'Guest Mode (Local only)'}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="prof-name" className="block text-xs font-semibold text-[#30352F]">
            Full Name
          </label>
          <input
            id="prof-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2DDD4] bg-[#F7F5F0] text-sm text-[#30352F]"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="prof-email" className="block text-xs font-semibold text-[#30352F]">
            Email Address
          </label>
          <input
            id="prof-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2DDD4] bg-[#F7F5F0] text-sm text-[#30352F]"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="prof-location" className="block text-xs font-semibold text-[#30352F]">
          City / Region
        </label>
        <input
          id="prof-location"
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Dhaka, Bangladesh"
          className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2DDD4] bg-[#F7F5F0] text-sm text-[#30352F]"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="prof-style" className="block text-xs font-semibold text-[#30352F]">
            Preferred Default Style
          </label>
          <select
            id="prof-style"
            value={defaultStyle}
            onChange={(e) => setDefaultStyle(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2DDD4] bg-[#F7F5F0] text-sm text-[#30352F]"
          >
            {INTERIOR_STYLES.map((s) => (
              <option key={s.id} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="prof-budget" className="block text-xs font-semibold text-[#30352F]">
            Default Budget Tier (BDT ৳)
          </label>
          <select
            id="prof-budget"
            value={defaultBudget}
            onChange={(e) => setDefaultBudget(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2DDD4] bg-[#F7F5F0] text-sm text-[#30352F]"
          >
            {BUDGET_RANGES_BDT.map((b) => (
              <option key={b.id} value={b.label}>
                {b.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="pt-2">
        <button
          type="submit"
          disabled={savingProfile}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#9A6544] text-[#FCFBF8] text-sm font-semibold hover:bg-[#8D5A3B] disabled:opacity-60"
        >
          {savingProfile ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          Save Profile
        </button>
      </div>
    </form>
  );
}

export default function SettingsPage() {
  const { showToast } = useToast();
  const { user, isAuthenticated, backendHealth, refreshBackendHealth, updateUserProfile } =
    useApp();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwError, setPwError] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  const handlePasswordUpdate = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      setPwError('Sign in with your account first to change your password.');
      return;
    }
    if (!currentPassword) {
      setPwError('Enter your current password.');
      return;
    }
    if (
      newPassword.length < 8 ||
      !/[A-Za-z]/.test(newPassword) ||
      !/[0-9]/.test(newPassword)
    ) {
      setPwError('Choose at least 8 characters with both letters and numbers.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('New passwords do not match.');
      return;
    }

    setPwError('');
    setSavingPw(true);
    try {
      await changePasswordRequest({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Password updated in PostgreSQL.', 'success');
    } catch (err) {
      setPwError(err.message || 'Could not update password.');
      showToast(err.message || 'Password update failed.', 'error');
    } finally {
      setSavingPw(false);
    }
  };

  const dbConnected = Boolean(backendHealth?.database?.connected);
  const storageConnected = Boolean(backendHealth?.storage?.connected);
  const storageProvider = backendHealth?.storage?.provider;
  const aiConnected = Boolean(backendHealth?.ai?.connected);
  const aiProvider = backendHealth?.ai?.provider;
  const geminiConnected = Boolean(backendHealth?.ai?.prompt_enhancer_connected);

  const phaseStatus = [
    { phase: 'Phase 1', title: 'Responsive Editorial Frontend & Sample Flows', status: 'Active' },
    {
      phase: 'Phase 2',
      title: 'FastAPI JWT Authentication & PostgreSQL ORM',
      status: dbConnected ? 'Connected' : backendHealth?.reachable ? 'DB Pending' : 'Backend Offline',
    },
    {
      phase: 'Phase 3',
      title: 'Cloudinary Room Image Upload & Storage',
      status:
        storageProvider === 'cloudinary'
          ? 'Cloudinary'
          : storageConnected
          ? 'Local Fallback'
          : 'Pending',
    },
    {
      phase: 'Phase 4 (Image)',
      title: 'Pollinations / Pluggable Image-to-Image Generation',
      status: aiConnected ? `${aiProvider || 'Connected'}` : 'Pending',
    },
    {
      phase: 'Phase 4 (Vision)',
      title: 'Google Gemini Free Prompt Enhancement & Room Vision',
      status: geminiConnected ? 'Connected' : 'Pending',
    },
    {
      phase: 'Phase 5',
      title: 'Persisted Project History, Favorites & AI Chat',
      status: dbConnected ? 'Active' : 'DB Pending',
    },
  ];

  return (
    <AppShell
      subtitle="Account & Preferences"
      title="Profile Settings"
      actions={
        isAuthenticated ? (
          <ProvenanceBadge variant="verified" label="Authenticated (PostgreSQL)" />
        ) : (
          <Link
            to="/login"
            className="px-3.5 py-2 rounded-lg bg-[#9A6544] text-[#FCFBF8] text-xs font-semibold hover:bg-[#8D5A3B]"
          >
            Sign In to Sync Account
          </Link>
        )
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Profile & Security Forms (7 Cols) */}
        <div className="lg:col-span-7 min-w-0 space-y-6">
          <ProfileForm
            key={user.id}
            user={user}
            isAuthenticated={isAuthenticated}
            updateUserProfile={updateUserProfile}
            showToast={showToast}
          />

          {/* Security / Password Section */}
          <form
            onSubmit={handlePasswordUpdate}
            className="p-5 sm:p-6 rounded-xl bg-[#FCFBF8] border border-[#E2DDD4] space-y-4"
          >
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#899582]" />
              <h2 className="font-heading text-lg font-bold text-[#30352F]">Security & Password</h2>
            </div>

            <PasswordInput
              id="curr-pw"
              label="Current Password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
            />

            <PasswordInput
              id="new-pw"
              label="New Password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              showStrength
              autoComplete="new-password"
              placeholder="8+ chars with letters & numbers"
            />

            <PasswordInput
              id="conf-pw"
              label="Confirm New Password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              placeholder="Re-enter new password"
            />

            {pwError && <p className="text-xs text-[#B3503C]">{pwError}</p>}

            <button
              type="submit"
              disabled={savingPw}
              className="px-5 py-2.5 rounded-lg border border-[#E2DDD4] bg-[#F7F5F0] text-sm font-semibold text-[#30352F] hover:bg-[#EDEAE2] disabled:opacity-60 inline-flex items-center gap-2"
            >
              {savingPw && <Loader2 className="w-4 h-4 animate-spin" />}
              Update Password
            </button>
          </form>
        </div>

        {/* Right: Platform Phase & Integration Status (5 Cols) */}
        <aside className="lg:col-span-5 min-w-0 p-5 sm:p-6 rounded-xl bg-[#FCFBF8] border border-[#E2DDD4] space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] uppercase tracking-wider font-semibold text-[#B78362]">
                Live System Diagnostics
              </p>
              <h2 className="font-heading text-lg font-bold text-[#30352F] mt-0.5">
                Backend & AI Connection Status
              </h2>
            </div>
            <button
              type="button"
              onClick={async () => {
                await refreshBackendHealth();
                showToast('Refreshed backend health status.', 'info');
              }}
              aria-label="Refresh backend status"
              className="p-2 rounded-lg border border-[#E2DDD4] bg-[#F7F5F0] text-[#30352F] hover:bg-[#EDEAE2]"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-[#E2DDD4] rounded-lg border border-[#E2DDD4] bg-[#F7F5F0]">
            {phaseStatus.map((item) => {
              const active = !['Pending', 'DB Pending', 'Backend Offline'].includes(item.status);
              return (
                <div key={item.phase} className="p-3.5 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-[#30352F]">{item.phase}</p>
                    <p className="text-xs text-[#5E6158] mt-0.5">{item.title}</p>
                  </div>
                  <span
                    className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold ${
                      active
                        ? 'bg-[#EFF3ED] text-[#4C5947]'
                        : 'bg-[#EDEAE2] text-[#5E6158]'
                    }`}
                  >
                    {active && <CheckCircle2 className="w-3 h-3" />}
                    {item.status}
                  </span>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </AppShell>
  );
}
