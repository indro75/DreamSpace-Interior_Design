import React from 'react';

export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="rounded-xl border border-dashed border-[#E2DDD4] bg-[#FCFBF8] px-6 py-12 text-center max-w-lg mx-auto">
      {Icon && (
        <div className="w-12 h-12 rounded-xl bg-[#EDEAE2] text-[#B78362] flex items-center justify-center mx-auto mb-4">
          <Icon className="w-5 h-5" />
        </div>
      )}
      <h3 className="font-heading text-lg font-semibold text-[#30352F]">{title}</h3>
      {description && (
        <p className="text-sm text-[#5E6158] mt-1.5 leading-relaxed">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
