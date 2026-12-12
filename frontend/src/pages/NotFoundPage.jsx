import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import BrandLogo from '../components/ui/BrandLogo';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#30352F] flex flex-col items-center justify-center px-4 text-center">
      <div className="mb-6">
        <BrandLogo compact />
      </div>
      <div className="max-w-md p-8 rounded-2xl bg-[#FCFBF8] border border-[#E2DDD4] space-y-4">
        <div className="w-12 h-12 rounded-xl bg-[#EDEAE2] text-[#B78362] flex items-center justify-center mx-auto">
          <Compass className="w-6 h-6" />
        </div>
        <h1 className="font-heading text-2xl font-bold text-[#30352F]">Room not found</h1>
        <p className="text-sm text-[#5E6158] leading-relaxed">
          The DreamSpace page you requested does not exist or has moved. Return to the landing page or open the AI Design Studio.
        </p>
        <div className="flex flex-col sm:flex-row gap-2.5 pt-2 justify-center">
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#E2DDD4] bg-[#F7F5F0] text-sm font-medium text-[#30352F] hover:bg-[#EDEAE2]"
          >
            <ArrowLeft className="w-4 h-4" />
            Home
          </Link>
          <Link
            to="/studio"
            className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg bg-[#9A6544] text-[#FCFBF8] text-sm font-semibold hover:bg-[#8D5A3B]"
          >
            Open Studio
          </Link>
        </div>
      </div>
    </div>
  );
}
