import React from 'react';
import { AlertTriangle, CheckCircle2, Info, Sparkles } from 'lucide-react';

const VARIANTS = {
  sample: {
    label: 'Sample Showcase',
    classes: 'bg-[#EDEAE2] text-[#30352F] border-[#E2DDD4]',
    icon: Info,
  },
  preview: {
    label: 'Phase 1 Preview',
    classes: 'bg-[#FCFBF8] text-[#5E6158] border-[#E2DDD4]',
    icon: Info,
  },
  estimated: {
    label: 'Estimated Range (Unverified)',
    classes: 'bg-[#EDEAE2] text-[#B78362] border-[#E2DDD4]',
    icon: Info,
  },
  disconnected: {
    label: 'AI Provider Disconnected',
    classes: 'bg-[#FBF3EE] text-[#9E6D4E] border-[#B78362]/30',
    icon: AlertTriangle,
  },
  ai: {
    label: 'AI-Generated Result',
    classes: 'bg-[#EFF3ED] text-[#4C5947] border-[#899582]/40',
    icon: Sparkles,
  },
  verified: {
    label: 'Verified Price',
    classes: 'bg-[#EFF3ED] text-[#4C5947] border-[#899582]/40',
    icon: CheckCircle2,
  },
};

export default function ProvenanceBadge({ variant = 'sample', label, className = '' }) {
  const config = VARIANTS[variant] || VARIANTS.sample;
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-[11px] font-medium max-w-full sm:whitespace-nowrap ${config.classes} ${className}`}
    >
      <Icon className="w-3 h-3 shrink-0" />
      <span>{label || config.label}</span>
    </span>
  );
}
