import React from 'react';
import { Home, ShoppingBag, User, Users } from 'lucide-react';
import { TabId } from '../types';

interface BottomNavProps {
  activeTab: TabId;
  onChangeTab: (tab: TabId) => void;
}

const NAV_ITEMS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: TabId.HOME, label: 'Inicio', icon: Home },
  { id: TabId.GROUPS, label: 'Mis Grupos', icon: Users },
  { id: TabId.SHOP, label: 'Tienda', icon: ShoppingBag },
  { id: TabId.PROFILE, label: 'Perfil', icon: User },
];

export function BottomNav({ activeTab, onChangeTab }: BottomNavProps) {
  return (
    <nav
      aria-label="Navegación principal"
      className="fixed bottom-0 left-0 right-0 z-40 bg-[#0B110F]/95 backdrop-blur-md border-t border-[#D4AF37]/18 pb-safe"
    >
      <div className="max-w-lg mx-auto grid grid-cols-4 h-16">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChangeTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center min-h-[48px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D4AF37] ${
                isActive ? 'text-[#E8C966]' : 'text-[#97A69F] hover:text-[#F2F0E8]'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-10 h-[2px] rounded-full bg-[#D4AF37]"
                />
              )}
              <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.25]' : 'stroke-[1.75]'}`} />
              <span
                className={`text-[11px] leading-tight mt-1 whitespace-nowrap ${
                  isActive ? 'font-semibold text-[#F3E2AB]' : 'font-medium'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
