import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Menu, X } from 'lucide-react';
import BrandLogo from '../ui/BrandLogo';
import { useApp } from '../../context/useApp';

const NAV_LINKS = [
  { label: 'Home', href: '#hero' },
  { label: 'Explore Styles', href: '#styles' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'About', href: '#about' },
];

export default function LandingNavbar() {
  const { isAuthenticated } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleNavClick = (href) => {
    setMobileOpen(false);
    const id = href.replace('#', '');
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F7F5F0]/95 backdrop-blur-sm border-b border-[#E2DDD4]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#30352F] focus:text-[#FCFBF8] focus:text-xs focus:font-semibold"
      >
        Skip to main content
      </a>
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-18 flex items-center justify-between gap-4">
        <Link to="/" aria-label="DreamSpace Home">
          <BrandLogo subtitle="Interior Studio" />
        </Link>

        {/* Desktop Nav Links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {NAV_LINKS.map((item) => (
            <button
              key={item.href}
              type="button"
              onClick={() => handleNavClick(item.href)}
              className="text-sm font-medium text-[#30352F] hover:text-[#B78362] transition-colors"
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Desktop Auth / Studio CTAs */}
        <div className="hidden md:flex items-center gap-3">
          {isAuthenticated ? (
            <>
              <Link
                to="/dashboard"
                className="px-4 py-2 rounded-lg text-sm font-medium text-[#30352F] hover:bg-[#EDEAE2] transition-colors"
              >
                Dashboard
              </Link>
              <Link
                to="/studio"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#9A6544] text-[#FCFBF8] text-sm font-semibold hover:bg-[#8D5A3B] transition-colors"
              >
                Open Studio
                <ArrowRight className="w-4 h-4" />
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="px-4 py-2 rounded-lg text-sm font-medium text-[#30352F] hover:bg-[#EDEAE2] transition-colors"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#9A6544] text-[#FCFBF8] text-sm font-semibold hover:bg-[#8D5A3B] transition-colors"
              >
                Get Started
                <ArrowRight className="w-4 h-4" />
              </Link>
            </>
          )}
        </div>

        {/* Mobile Hamburger Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          className="md:hidden p-2.5 rounded-lg border border-[#E2DDD4] bg-[#FCFBF8] text-[#30352F] hover:bg-[#EDEAE2] transition-colors"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="md:hidden overflow-hidden border-t border-[#E2DDD4] bg-[#FCFBF8]"
          >
            <div className="px-4 py-4 space-y-1">
              {NAV_LINKS.map((item) => (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => handleNavClick(item.href)}
                  className="block w-full text-left px-3 py-3 rounded-lg text-sm font-medium text-[#30352F] hover:bg-[#EDEAE2] transition-colors"
                >
                  {item.label}
                </button>
              ))}
              <Link
                to="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="block w-full text-left px-3 py-3 rounded-lg text-sm font-medium text-[#30352F] hover:bg-[#EDEAE2] transition-colors"
              >
                Preview Workspace
              </Link>
              <div className="pt-3 mt-2 border-t border-[#E2DDD4] grid grid-cols-2 gap-2.5">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="py-2.5 text-center rounded-lg border border-[#E2DDD4] bg-[#F7F5F0] text-sm font-medium text-[#30352F]"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="py-2.5 text-center rounded-lg bg-[#9A6544] text-[#FCFBF8] text-sm font-semibold"
                >
                  Get Started
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
