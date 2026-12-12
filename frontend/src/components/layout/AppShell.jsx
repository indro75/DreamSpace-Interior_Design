import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FolderHeart,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  Plus,
  Settings,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import BrandLogo from '../ui/BrandLogo';
import ProvenanceBadge from '../ui/ProvenanceBadge';
import { useApp } from '../../context/useApp';
import { useToast } from '../../context/useToast';

const WORKSPACE_NAV = [
  { to: '/dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { to: '/studio', label: 'AI Design Studio', shortLabel: 'Studio', icon: Sparkles },
  { to: '/projects', label: 'My Projects', shortLabel: 'Projects', icon: FolderHeart },
  { to: '/assistant', label: 'AI Assistant', shortLabel: 'Advisor', icon: MessageSquare },
  { to: '/settings', label: 'Profile & Settings', shortLabel: 'Profile', icon: Settings },
];

export default function AppShell({ title, subtitle, actions, children }) {
  const { user, isAuthenticated, backendHealth, logoutUser } = useApp();
  const { showToast } = useToast();
  const [openDrawerPath, setOpenDrawerPath] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();

  const drawerOpen = openDrawerPath === location.pathname;
  const setDrawerOpen = (next) => setOpenDrawerPath(next ? location.pathname : null);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpenDrawerPath(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleAuthAction = () => {
    if (isAuthenticated) {
      logoutUser();
      showToast('Signed out of preview session.', 'info');
      navigate('/');
    } else {
      navigate('/login');
    }
  };

  const renderSidebarLinks = () => (
    <nav aria-label="Workspace navigation" className="space-y-1">
      {WORKSPACE_NAV.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-[#EDEAE2] text-[#30352F] border-l-2 border-[#B78362]'
                  : 'text-[#5E6158] hover:bg-[#F7F5F0] hover:text-[#30352F]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#B78362]' : ''}`} />
                <span className="truncate">{item.label}</span>
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#30352F] flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#30352F] focus:text-[#FCFBF8] focus:text-xs focus:font-semibold"
      >
        Skip to main content
      </a>
      {/* Desktop Left Sidebar (lg: 1024px+) */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between bg-[#FCFBF8] border-r border-[#E2DDD4] sticky top-0 h-screen p-5">
        <div className="space-y-6">
          <Link to="/" aria-label="Return to DreamSpace Landing Page" className="block pb-4 border-b border-[#E2DDD4]">
            <BrandLogo subtitle="Design Studio" />
          </Link>

          {renderSidebarLinks()}

          <div className="p-3.5 rounded-xl bg-[#F7F5F0] border border-[#E2DDD4] space-y-2">
            <ProvenanceBadge
              variant={backendHealth?.database?.connected ? 'verified' : 'preview'}
              label={
                backendHealth?.database?.connected
                  ? 'Phase 2 · PostgreSQL Live'
                  : 'Phase 2 · API Pending'
              }
            />
            <p className="text-[11px] text-[#5E6158] leading-relaxed">
              {isAuthenticated
                ? 'Signed in with JWT auth. Sample gallery items stay labeled until Phase 3–4.'
                : 'Exploring as guest. Sign in to persist your profile to PostgreSQL.'}
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-[#E2DDD4] space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#EDEAE2] border border-[#E2DDD4] flex items-center justify-center text-xs font-bold text-[#30352F] shrink-0">
              {user.name
                .split(' ')
                .map((n) => n[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#30352F] truncate">{user.name}</p>
              <p className="text-[11px] text-[#5E6158] truncate">
                {isAuthenticated ? 'Signed In (JWT)' : 'Guest Explorer'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAuthAction}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-[#E2DDD4] bg-[#F7F5F0] text-xs font-medium text-[#30352F] hover:bg-[#EDEAE2] transition-colors"
          >
            {isAuthenticated ? (
              <>
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </>
            ) : (
              <>
                <LogIn className="w-3.5 h-3.5" />
                Sign In / Register
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Tablet & Mobile Top Bar (< lg) */}
        <header className="lg:hidden sticky top-0 z-30 h-14 px-4 bg-[#FCFBF8]/95 backdrop-blur-sm border-b border-[#E2DDD4] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open workspace navigation"
              className="p-2 -ml-1 rounded-lg border border-[#E2DDD4] bg-[#F7F5F0] text-[#30352F] hover:bg-[#EDEAE2]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <Link to="/" className="min-w-0">
              <BrandLogo compact />
            </Link>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/studio"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#9A6544] text-[#FCFBF8] text-xs font-semibold hover:bg-[#8D5A3B]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New</span>
            </Link>
          </div>
        </header>

        {/* Slide-Over Mobile / Tablet Navigation Drawer */}
        <AnimatePresence>
          {drawerOpen && (
            <div className="lg:hidden fixed inset-0 z-50 flex">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setDrawerOpen(false)}
                className="fixed inset-0 bg-[#252924]/50"
              />
              <motion.aside
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ duration: 0.2 }}
                className="relative z-10 w-72 max-w-[82vw] h-full bg-[#FCFBF8] border-r border-[#E2DDD4] p-5 flex flex-col justify-between overflow-y-auto"
              >
                <div className="space-y-6">
                  <div className="flex items-center justify-between pb-4 border-b border-[#E2DDD4]">
                    <Link to="/" onClick={() => setDrawerOpen(false)}>
                      <BrandLogo subtitle="Design Studio" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setDrawerOpen(false)}
                      aria-label="Close workspace navigation"
                      className="p-2 rounded-lg text-[#5E6158] hover:bg-[#EDEAE2]"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {renderSidebarLinks()}

                  <div className="p-3 rounded-lg bg-[#F7F5F0] border border-[#E2DDD4] space-y-1.5">
                    <ProvenanceBadge
                      variant={backendHealth?.database?.connected ? 'verified' : 'preview'}
                      label={
                        backendHealth?.database?.connected
                          ? 'Phase 2 · PostgreSQL Live'
                          : 'Phase 2 · API Pending'
                      }
                    />
                    <p className="text-[11px] text-[#5E6158]">
                      {isAuthenticated
                        ? 'Signed in with JWT auth.'
                        : 'Sample items stay labeled until Phase 3–4.'}
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#E2DDD4] space-y-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-[#EDEAE2] flex items-center justify-center text-[#30352F]">
                      <User className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#30352F] truncate">{user.name}</p>
                      <p className="text-[11px] text-[#5E6158] truncate">{user.email}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleAuthAction}
                    className="w-full py-2 rounded-lg border border-[#E2DDD4] bg-[#F7F5F0] text-xs font-medium text-[#30352F]"
                  >
                    {isAuthenticated ? 'Sign Out' : 'Sign In / Register'}
                  </button>
                </div>
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        {/* Page Container */}
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 md:pb-10 outline-none"
        >
          {(title || actions) && (
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 mb-6 border-b border-[#E2DDD4]">
              <div className="min-w-0">
                {subtitle && (
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#B78362] font-semibold mb-1">
                    {subtitle}
                  </p>
                )}
                <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#30352F] tracking-tight">
                  {title}
                </h1>
              </div>
              {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
            </div>
          )}

          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >
            {children}
          </motion.div>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (< md: 768px) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-[#FCFBF8]/95 backdrop-blur-sm border-t border-[#E2DDD4] grid grid-cols-5 px-1"
      >
        {WORKSPACE_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${
                  isActive ? 'text-[#B78362]' : 'text-[#5E6158]'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-full px-1">{item.shortLabel}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
