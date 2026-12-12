import React from 'react';

export default function BrandLogo({ subtitle = '', compact = false }) {
  return (
    <div className="inline-flex items-center gap-2.5 min-w-0">
      <div className="w-8 h-8 rounded-lg bg-[#30352F] text-[#FCFBF8] flex items-center justify-center font-heading font-bold text-xs tracking-tight shrink-0 border border-[#30352F]">
        DS
      </div>
      <div className="min-w-0">
        <span className="font-heading font-bold text-base text-[#30352F] tracking-tight block leading-none">
          DreamSpace
        </span>
        {!compact && subtitle && (
          <span className="text-[10px] uppercase tracking-[0.14em] text-[#5E6158] block mt-0.5 truncate">
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}
