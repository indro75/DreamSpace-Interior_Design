import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Columns } from 'lucide-react';
import SkeletonImage from './SkeletonImage';

export default function BeforeAfterSlider({
  beforeImg,
  afterImg,
  beforeLabel = 'Original Room',
  afterLabel = 'Redesigned',
  aspectClass = 'aspect-[16/10]',
  className = '',
}) {
  const [position, setPosition] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef(null);

  const updateFromClientX = useCallback((clientX) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (!rect.width) return;
    const nextPct = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.max(4, Math.min(96, Math.round(nextPct * 10) / 10)));
  }, []);

  useEffect(() => {
    if (!isDragging) return;
    const handleMouseMove = (e) => updateFromClientX(e.clientX);
    const handleTouchMove = (e) => {
      if (e.touches[0]) updateFromClientX(e.touches[0].clientX);
    };
    const stopDragging = () => setIsDragging(false);

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('mouseup', stopDragging);
    window.addEventListener('touchend', stopDragging);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('mouseup', stopDragging);
      window.removeEventListener('touchend', stopDragging);
    };
  }, [isDragging, updateFromClientX]);

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setPosition((p) => Math.max(4, p - 4));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setPosition((p) => Math.min(96, p + 4));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setPosition(4);
    } else if (e.key === 'End') {
      e.preventDefault();
      setPosition(96);
    }
  };

  return (
    <div
      ref={containerRef}
      onMouseDown={(e) => {
        setIsDragging(true);
        updateFromClientX(e.clientX);
      }}
      onTouchStart={(e) => {
        setIsDragging(true);
        if (e.touches[0]) updateFromClientX(e.touches[0].clientX);
      }}
      className={`relative w-full ${aspectClass} rounded-xl overflow-hidden border border-[#E2DDD4] bg-[#EDEAE2] select-none cursor-ew-resize touch-pan-y ${className}`}
    >
      {/* After Image (Full Background) */}
      <SkeletonImage
        src={afterImg}
        alt={`${afterLabel} view`}
        loading="eager"
        wrapperClassName="absolute inset-0 w-full h-full pointer-events-none"
        className="w-full h-full object-cover pointer-events-none"
      />

      {/* Before Image (Clipped Overlay) */}
      <div
        className="absolute inset-0 overflow-hidden pointer-events-none"
        style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
      >
        <SkeletonImage
          src={beforeImg}
          alt={`${beforeLabel} view`}
          loading="eager"
          wrapperClassName="absolute inset-0 w-full h-full"
          className="w-full h-full object-cover"
        />
      </div>

      {/* Top Labels */}
      <span className="absolute top-3 left-3 z-10 max-w-[44%] truncate px-2.5 py-1 rounded-md bg-[#30352F]/85 text-[#FCFBF8] text-[11px] font-medium pointer-events-none">
        {beforeLabel}
      </span>
      <span className="absolute top-3 right-3 z-10 max-w-[44%] truncate px-2.5 py-1 rounded-md bg-[#9A6544]/90 text-[#FCFBF8] text-[11px] font-medium pointer-events-none">
        {afterLabel}
      </span>

      {/* Divider Line & Accessible Thumb */}
      <div
        className="absolute top-0 bottom-0 w-0.5 bg-[#FCFBF8] shadow-sm z-20 pointer-events-none"
        style={{ left: `${position}%` }}
      >
        <button
          type="button"
          role="slider"
          aria-label="Before and after comparison slider"
          aria-valuemin={4}
          aria-valuemax={96}
          aria-valuenow={Math.round(position)}
          onKeyDown={handleKeyDown}
          onClick={(e) => e.stopPropagation()}
          className="pointer-events-auto absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-10 h-10 rounded-full bg-[#FCFBF8] border border-[#E2DDD4] shadow-md flex items-center justify-center text-[#30352F] hover:scale-105 transition-transform focus-visible:ring-2 focus-visible:ring-[#B78362]"
        >
          <Columns className="w-4 h-4" />
        </button>
      </div>

      {/* Bottom Hint */}
      <div className="hidden sm:block absolute bottom-3 left-1/2 -translate-x-1/2 z-10 px-2.5 py-0.5 rounded bg-[#30352F]/70 text-[#FCFBF8] text-[10px] tracking-wide pointer-events-none">
        Drag or use arrow keys to compare
      </div>
    </div>
  );
}
