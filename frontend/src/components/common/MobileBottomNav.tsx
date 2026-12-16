import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getMobileNavConfig, MobileNavAction, MobileNavItem } from '../../config/mobileNav';
import { Role } from '../../types';

interface MobileBottomNavProps {
  role: Role;
  activeSheet: MobileNavAction | null;
  onAction: (action: MobileNavAction) => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  role,
  activeSheet,
  onAction,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const items = getMobileNavConfig(role);

  const isItemActive = (item: MobileNavItem): boolean => {
    if (item.action && activeSheet === item.action) return true;
    if (item.to && location.pathname === item.to) return true;
    if (item.matchPaths && item.matchPaths.some((p) => location.pathname.startsWith(p))) {
      return true;
    }
    return false;
  };

  const handlePress = (item: MobileNavItem) => {
    if (item.action) {
      onAction(item.action);
      return;
    }
    if (item.to) {
      navigate(item.to);
    }
  };

  return (
    <nav
      aria-label="Navegação principal mobile"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#ECECF2] rounded-t-[24px] shadow-[0_-8px_28px_-8px_rgba(33,30,70,0.12)] pb-[max(0.5rem,env(safe-area-inset-bottom))]"
    >
      <div className="grid grid-cols-5 h-[64px] items-center px-1.5 max-w-lg mx-auto">
        {items.map((item) => {
          const Icon = item.icon;
          const active = isItemActive(item);

          if (item.isPrimaryCentral) {
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handlePress(item)}
                className="flex flex-col items-center justify-center relative -mt-5 group focus:outline-none"
                aria-label={item.label}
              >
                <span className="w-[52px] h-[52px] rounded-full uni-action-gradient text-white flex items-center justify-center shadow-[0_10px_24px_-4px_rgba(81,66,127,0.55)] ring-4 ring-[#F8F8FC] group-active:scale-95 transition-transform duration-150">
                  <Icon className="w-5 h-5" />
                </span>
                <span className="text-[10px] font-bold text-[#211E46] mt-1 tracking-tight">
                  {item.label}
                </span>
              </button>
            );
          }

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handlePress(item)}
              className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition-colors duration-150 active:scale-95 focus:outline-none ${
                active ? 'text-[#211E46]' : 'text-[#85869A] hover:text-[#24243A]'
              }`}
              aria-current={active ? 'page' : undefined}
            >
              <span
                className={`relative flex items-center justify-center w-8 h-7 rounded-full transition-colors ${
                  active ? 'bg-[#51427F]/12 text-[#51427F]' : ''
                }`}
              >
                <Icon className="w-[18px] h-[18px]" strokeWidth={active ? 2.3 : 1.9} />
              </span>
              <span
                className={`text-[10px] leading-none truncate max-w-[64px] ${
                  active ? 'font-bold text-[#211E46]' : 'font-medium'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
