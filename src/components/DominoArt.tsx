import React, { useState } from 'react';
import { Crown, Shield } from 'lucide-react';

export function DominoEmblem({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="7"
        y="3"
        width="18"
        height="26"
        rx="3.5"
        fill="#0E291F"
        stroke="#D4AF37"
        strokeWidth="1.6"
      />
      <line x1="10" y1="16" x2="22" y2="16" stroke="#D4AF37" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="12.5" cy="8.5" r="1.4" fill="#E8C966" />
      <circle cx="19.5" cy="12" r="1.4" fill="#E8C966" />
      <circle cx="12.5" cy="12" r="1.4" fill="#E8C966" />
      <circle cx="19.5" cy="8.5" r="1.4" fill="#E8C966" />
      <circle cx="16" cy="22.5" r="1.8" fill="#E8C966" />
    </svg>
  );
}

interface ImageWithFallbackProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function ImageWithFallback({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackTitle,
}: ImageWithFallbackProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0E291F] via-[#111815] to-[#0B110F] text-[#D4AF37]/80 p-4 ${className}`}
        role="img"
        aria-label={alt}
      >
        <DominoEmblem className="w-10 h-10 mb-2 opacity-80" />
        {fallbackTitle && (
          <span className="text-xs font-medium text-[#CFCBC0] text-center">{fallbackTitle}</span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function ShopArtIllustration({
  variant,
}: {
  variant: 'emerald-set' | 'gold-frame' | 'double-nine';
}) {
  if (variant === 'emerald-set') {
    return (
      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#12382A] via-[#0E241C] to-[#0B110F] p-6 relative overflow-hidden">
        <div className="flex items-center gap-3 -rotate-6">
          <div className="w-16 h-28 rounded-xl bg-[#F2F0E8] border-2 border-[#D4AF37]/80 shadow-xl flex flex-col justify-between p-2.5">
            <div className="grid grid-cols-2 gap-1.5 justify-items-center pt-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0E291F]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#0E291F]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#0E291F]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#0E291F]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#0E291F]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#0E291F]" />
            </div>
            <div className="h-[2px] w-full bg-[#D4AF37]" />
            <div className="grid grid-cols-2 gap-1.5 justify-items-center pb-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0E291F]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#0E291F]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#0E291F]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#0E291F]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#0E291F]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#0E291F]" />
            </div>
          </div>
          <div className="w-14 h-24 rounded-xl bg-[#0E291F] border border-[#D4AF37]/70 shadow-xl translate-y-4 rotate-12 flex flex-col justify-between p-2">
            <div className="flex justify-between px-0.5 pt-1">
              <span className="w-2 h-2 rounded-full bg-[#E8C966]" />
              <span className="w-2 h-2 rounded-full bg-[#E8C966]" />
            </div>
            <div className="h-[1.5px] w-full bg-[#D4AF37]/70" />
            <div className="flex items-center justify-center pb-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#E8C966]" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'gold-frame') {
    return (
      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#161F1B] via-[#0E291F] to-[#0B110F] p-6">
        <div className="relative w-28 h-28 rounded-full p-1 bg-gradient-to-tr from-[#9E8330] via-[#F3E2AB] to-[#D4AF37]">
          <div className="w-full h-full rounded-full bg-[#0B110F] p-1.5">
            <div className="w-full h-full rounded-full border border-[#D4AF37]/60 bg-[#0E291F] flex flex-col items-center justify-center text-[#E8C966]">
              <Crown className="w-9 h-9 stroke-[1.5]" />
              <span className="text-[10px] font-medium tracking-wider text-[#F3E2AB] mt-1">
                Marco Real
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#111815] via-[#0E291F] to-[#0B110F] p-6">
      <div className="flex items-center gap-2.5">
        <div className="w-16 h-28 rounded-xl bg-[#151D1A] border border-[#D4AF37]/75 shadow-xl flex flex-col justify-between p-2.5">
          <div className="grid grid-cols-3 gap-1 justify-items-center pt-1">
            {Array.from({ length: 9 }).map((_, idx) => (
              <span key={idx} className="w-2 h-2 rounded-full bg-[#E8C966]" />
            ))}
          </div>
          <div className="h-[1.5px] w-full bg-[#D4AF37]/80" />
          <div className="grid grid-cols-3 gap-1 justify-items-center pb-1">
            {Array.from({ length: 9 }).map((_, idx) => (
              <span key={idx} className="w-2 h-2 rounded-full bg-[#E8C966]" />
            ))}
          </div>
        </div>
        <div className="flex flex-col items-center text-[#D4AF37] pl-2">
          <Shield className="w-7 h-7 stroke-[1.5]" />
          <span className="font-mono text-lg font-semibold tabular-nums text-[#F3E2AB] mt-1">
            55
          </span>
          <span className="text-[11px] text-[#CFCBC0]">Fichas</span>
        </div>
      </div>
    </div>
  );
}
