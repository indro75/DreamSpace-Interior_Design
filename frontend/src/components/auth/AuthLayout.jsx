import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import BrandLogo from '../ui/BrandLogo';
import ProvenanceBadge from '../ui/ProvenanceBadge';
import SkeletonImage from '../ui/SkeletonImage';

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#30352F] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Editorial Photography Column (Desktop) */}
      <div className="hidden lg:flex lg:col-span-5 xl:col-span-6 relative bg-[#EDEAE2] border-r border-[#E2DDD4] flex-col justify-between p-10 overflow-hidden">
        <div className="relative z-10 flex items-center justify-between">
          <Link to="/" aria-label="Back to DreamSpace home">
            <BrandLogo subtitle="Interior Studio" />
          </Link>
          <ProvenanceBadge variant="ai" label="JWT + PostgreSQL Auth" />
        </div>

        <div className="relative z-10 my-8 rounded-2xl overflow-hidden border border-[#E2DDD4] bg-[#FCFBF8] p-2.5 shadow-sm">
          <SkeletonImage
            src="https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1100&q=80"
            alt="Minimalist editorial living space"
            loading="eager"
            wrapperClassName="w-full aspect-[4/3] rounded-xl"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="relative z-10 max-w-md space-y-2">
          <p className="font-heading text-2xl font-bold text-[#30352F] leading-snug">
            “Your Room. Your Imagination. A New Reality.”
          </p>
          <p className="text-sm text-[#5E6158] leading-relaxed">
            Save room designs, track BDT (৳) budget plans, and revisit your personal AI interior consultations across every device.
          </p>
        </div>
      </div>

      {/* Right Form Column */}
      <div className="lg:col-span-7 xl:col-span-6 flex flex-col justify-center px-4 sm:px-8 lg:px-14 py-8 sm:py-12">
        <div className="w-full max-w-md mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5E6158] hover:text-[#30352F] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Home
            </Link>
            <div className="lg:hidden">
              <BrandLogo compact />
            </div>
          </div>

          <div className="space-y-1.5">
            <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#30352F]">
              {title}
            </h1>
            {subtitle && (
              <p className="text-sm text-[#5E6158] leading-relaxed">{subtitle}</p>
            )}
          </div>

          <div className="p-6 sm:p-8 rounded-2xl bg-[#FCFBF8] border border-[#E2DDD4] shadow-xs">
            {children}
          </div>

          <p className="text-[11px] text-center text-[#5E6158] leading-relaxed">
            Secured with bcrypt password hashing, JWT authentication, and PostgreSQL persistence.
          </p>
        </div>
      </div>
    </div>
  );
}
