import React, { useState } from 'react';

export default function Tooltip({ label, children, position = 'top' }) {
  const [visible, setVisible] = useState(false);

  const posClasses =
    position === 'bottom'
      ? 'top-full mt-1.5 left-1/2 -translate-x-1/2'
      : 'bottom-full mb-1.5 left-1/2 -translate-x-1/2';

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      {children}
      {visible && label && (
        <span
          role="tooltip"
          className={`pointer-events-none absolute z-30 ${posClasses} px-2.5 py-1 rounded-md bg-[#252924] text-[#FCFBF8] text-[11px] font-medium whitespace-nowrap shadow-md`}
        >
          {label}
        </span>
      )}
    </span>
  );
}
