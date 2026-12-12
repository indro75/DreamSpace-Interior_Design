import React, { useState } from 'react';
import { ImageOff } from 'lucide-react';

function ImageFrame({ src, alt, className, wrapperClassName, loading, fetchPriority }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <div className={`relative overflow-hidden bg-[#EDEAE2] ${wrapperClassName}`}>
      {!loaded && !failed && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#EDEAE2] via-[#F7F5F0] to-[#EDEAE2] animate-pulse"
        />
      )}

      {failed ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center text-[#5E6158] bg-[#EDEAE2]">
          <ImageOff className="w-6 h-6 mb-1.5 opacity-70" />
          <span className="text-[11px] font-medium">Interior preview unavailable</span>
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          loading={loading}
          decoding="async"
          fetchPriority={fetchPriority}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'} ${className}`}
        />
      )}
    </div>
  );
}

export default function SkeletonImage({
  src,
  alt,
  className = '',
  wrapperClassName = '',
  loading = 'lazy',
  fetchPriority,
}) {
  return (
    <ImageFrame
      key={src}
      src={src}
      alt={alt}
      className={className}
      wrapperClassName={wrapperClassName}
      loading={loading}
      fetchPriority={fetchPriority}
    />
  );
}
