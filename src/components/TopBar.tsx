import React from 'react';
import { Coins } from 'lucide-react';
import { ASSETS, formatCoins } from '../data/seedData';

interface TopBarProps {
  coins: number;
  onOpenShop: () => void;
}

export function TopBar({ coins, onOpenShop }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 h-[52px] bg-[#0B110F]/88 backdrop-blur-md border-b border-[#D4AF37]/20 pt-safe">
      <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0 shrink-0">
          <img
            src={ASSETS.royalDogLogo}
            alt="Logo Dominó Real"
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-full object-cover border border-[#D4AF37]/70 shadow-[0_0_10px_rgba(212,175,55,0.35)] shrink-0"
          />
          <span className="font-display text-lg font-bold tracking-tight text-[#F3E2AB] whitespace-nowrap">
            Dominó Real
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenShop}
          className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#111815] hover:bg-[#161F1B] border border-[#D4AF37]/25 flex items-center gap-2 text-[#F3E2AB] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
          aria-label={`Saldo actual: ${formatCoins(coins)} Monedas Reales. Ir a la tienda`}
        >
          <Coins className="w-4 h-4 text-[#D4AF37] shrink-0" />
          <span className="font-mono text-xs font-semibold tabular-nums">
            {formatCoins(coins)}
          </span>
        </button>
      </div>
    </header>
  );
}
