import React from 'react';

const PIP_PATTERNS: Record<number, number[][]> = {
  0: [],
  1: [[50, 50]],
  2: [
    [26, 26],
    [74, 74],
  ],
  3: [
    [26, 26],
    [50, 50],
    [74, 74],
  ],
  4: [
    [26, 26],
    [74, 26],
    [26, 74],
    [74, 74],
  ],
  5: [
    [26, 26],
    [74, 26],
    [50, 50],
    [26, 74],
    [74, 74],
  ],
  6: [
    [26, 22],
    [74, 22],
    [26, 50],
    [74, 50],
    [26, 78],
    [74, 78],
  ],
};

function PipHalf({
  value,
  pipColor,
  isObsidian,
}: {
  value: number;
  pipColor: string;
  isObsidian: boolean;
}) {
  const coords = PIP_PATTERNS[value] ?? [];
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
      {coords.map(([cx, cy], idx) => (
        <g key={idx}>
          {/* Outer engraved rim highlight */}
          <circle
            cx={cx}
            cy={cy + 2.2}
            r={11.4}
            fill={isObsidian ? 'rgba(0,0,0,0.65)' : 'rgba(255,255,255,0.75)'}
          />
          {/* Deep carved pip pit */}
          <circle cx={cx} cy={cy} r={10.8} fill={pipColor} />
          {/* Specular micro-dot inside carved pip */}
          <circle
            cx={cx - 3.2}
            cy={cy - 3.2}
            r={2.8}
            fill={isObsidian ? 'rgba(255,244,196,0.45)' : 'rgba(255,255,255,0.22)'}
          />
        </g>
      ))}
    </svg>
  );
}

interface DominoTileViewProps {
  a: number;
  b: number;
  orientation?: 'vertical' | 'horizontal';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  theme?: 'ivory' | 'obsidian';
  selected?: boolean;
  playable?: boolean;
  dimmed?: boolean;
  highlightEdge?: boolean;
  className?: string;
}

export function DominoTileView({
  a,
  b,
  orientation = 'vertical',
  size = 'md',
  theme = 'ivory',
  selected = false,
  playable = false,
  dimmed = false,
  highlightEdge = false,
  className = '',
}: DominoTileViewProps) {
  const isObsidian = theme === 'obsidian';

  const bgClass = isObsidian ? 'domino-3d-obsidian' : 'domino-3d-ivory';

  const borderClass = selected
    ? 'border-[#F3E2AB] ring-2 ring-[#E8C966]/85'
    : highlightEdge
    ? 'border-[#E8C966] ring-1 ring-[#D4AF37]/65'
    : playable
    ? 'border-[#D4AF37]'
    : isObsidian
    ? 'border-[#3E4E47]'
    : 'border-[#B8AE94]';

  const pipColor = isObsidian ? '#E8C966' : '#10241C';
  const dividerColor = isObsidian ? 'bg-[#D4AF37]/75' : 'bg-[#8F7527]/75';

  // Exact proportions (2:1 aspect ratio)
  const dims: Record<'xs' | 'sm' | 'md' | 'lg', string> = {
    xs: orientation === 'vertical' ? 'w-6 h-12' : 'w-12 h-6',
    sm: orientation === 'vertical' ? 'w-8 h-16' : 'w-16 h-8',
    md: orientation === 'vertical' ? 'w-10 h-20' : 'w-20 h-10',
    lg: orientation === 'vertical' ? 'w-12 h-24' : 'w-24 h-12',
  };

  return (
    <div
      className={`relative rounded-[7px] border ${bgClass} ${borderClass} ${dims[size]} flex ${
        orientation === 'vertical' ? 'flex-col' : 'flex-row'
      } select-none transition-transform duration-150 ${
        selected
          ? '-translate-y-2.5 scale-[1.04]'
          : playable
          ? 'hover:-translate-y-1.5 hover:scale-[1.02]'
          : ''
      } ${dimmed ? 'opacity-45' : 'opacity-100'} ${className}`}
      role="img"
      aria-label={`Ficha ${a}-${b}`}
    >
      <div className="flex-1 p-[2px] flex items-center justify-center">
        <PipHalf value={a} pipColor={pipColor} isObsidian={isObsidian} />
      </div>

      {/* Engraved Divider with Brass Center Spinner Pin */}
      <div
        className={
          orientation === 'vertical'
            ? `relative h-[1.5px] mx-1 ${dividerColor} shrink-0 flex items-center justify-center`
            : `relative w-[1.5px] my-1 ${dividerColor} shrink-0 flex items-center justify-center`
        }
      >
        <span
          aria-hidden="true"
          className="absolute w-[5px] h-[5px] rounded-full bg-gradient-to-br from-[#F3E2AB] via-[#D4AF37] to-[#7D651E] shadow-[0_1px_1px_rgba(0,0,0,0.45)]"
        />
      </div>

      <div className="flex-1 p-[2px] flex items-center justify-center">
        <PipHalf value={b} pipColor={pipColor} isObsidian={isObsidian} />
      </div>
    </div>
  );
}

export function DominoBackStack({
  count,
  orientation = 'horizontal',
  theme = 'ivory',
}: {
  count: number;
  orientation?: 'horizontal' | 'vertical';
  theme?: 'ivory' | 'obsidian';
}) {
  const shown = Math.min(count, 7);
  if (count === 0) {
    return (
      <span className="text-[10px] font-medium text-[#E8C966] leading-tight">
        Sin fichas
      </span>
    );
  }

  const backClass =
    theme === 'obsidian'
      ? 'bg-gradient-to-br from-[#2B3330] via-[#121614] to-[#080A09] border-[#D4AF37]/70 shadow-[0_2px_0_#050706,0_4px_6px_rgba(0,0,0,0.65)]'
      : 'bg-gradient-to-br from-[#215945] via-[#133A2C] to-[#092017] border-[#D4AF37]/65 shadow-[0_2px_0_#06140E,0_4px_6px_rgba(0,0,0,0.58)]';

  return (
    <div
      className={`flex items-center ${
        orientation === 'horizontal' ? 'gap-[2.5px] sm:gap-[3.5px]' : 'flex-col gap-[3px] sm:gap-[3.5px]'
      }`}
      role="img"
      aria-label={`${count} fichas restantes`}
    >
      {Array.from({ length: shown }).map((_, idx) => (
        <div
          key={idx}
          className={`relative rounded-[3px] border flex items-center justify-center shrink-0 ${backClass} ${
            orientation === 'horizontal'
              ? 'w-[10px] h-[18px] sm:w-[13px] sm:h-[22px]'
              : 'w-[22px] h-[9px] sm:w-[28px] sm:h-[11px]'
          }`}
        >
          <span
            aria-hidden="true"
            className="w-[3px] h-[3px] sm:w-[3.5px] sm:h-[3.5px] rounded-full bg-gradient-to-br from-[#F3E2AB] to-[#9E8330]"
          />
        </div>
      ))}
    </div>
  );
}
