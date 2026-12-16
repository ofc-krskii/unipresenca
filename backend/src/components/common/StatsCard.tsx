import React from 'react';
import { LucideIcon } from 'lucide-react';

export type StatsCardVariant =
  | 'indigo'
  | 'purple'
  | 'turquoise'
  | 'magenta'
  | 'gold'
  | 'blue'
  | 'emerald'
  | 'amber'
  | 'rose';

interface StatsCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  variant?: StatsCardVariant;
  subtext?: string;
  badge?: string;
  compactOnMobile?: boolean;
}

export const StatsCard: React.FC<StatsCardProps> = ({
  label,
  value,
  icon: Icon,
  variant = 'indigo',
  subtext,
  badge,
  compactOnMobile = false,
}) => {
  const variantStyles: Record<StatsCardVariant, { bg: string; badge: string }> = {
    indigo: {
      bg: 'bg-[#211E46]/8 text-[#211E46] border-[#211E46]/15',
      badge: 'bg-[#211E46]/10 text-[#211E46]',
    },
    purple: {
      bg: 'bg-[#51427F]/10 text-[#51427F] border-[#51427F]/20',
      badge: 'bg-[#51427F]/12 text-[#51427F]',
    },
    turquoise: {
      bg: 'bg-[#12AAA5]/12 text-[#0E8783] border-[#12AAA5]/25',
      badge: 'bg-[#12AAA5]/15 text-[#0E8783]',
    },
    magenta: {
      bg: 'bg-[#C51B83]/10 text-[#C51B83] border-[#C51B83]/20',
      badge: 'bg-[#C51B83]/12 text-[#C51B83]',
    },
    gold: {
      bg: 'bg-[#F2B82F]/18 text-[#A67408] border-[#F2B82F]/35',
      badge: 'bg-[#F2B82F]/20 text-[#946605]',
    },
    // Backward-compatible semantic aliases
    blue: {
      bg: 'bg-[#51427F]/10 text-[#51427F] border-[#51427F]/20',
      badge: 'bg-[#51427F]/12 text-[#51427F]',
    },
    emerald: {
      bg: 'bg-[#12AAA5]/12 text-[#0E8783] border-[#12AAA5]/25',
      badge: 'bg-[#12AAA5]/15 text-[#0E8783]',
    },
    amber: {
      bg: 'bg-[#F2B82F]/18 text-[#A67408] border-[#F2B82F]/35',
      badge: 'bg-[#F2B82F]/20 text-[#946605]',
    },
    rose: {
      bg: 'bg-[#C51B83]/10 text-[#C51B83] border-[#C51B83]/20',
      badge: 'bg-[#C51B83]/12 text-[#C51B83]',
    },
  };

  const styles = variantStyles[variant] || variantStyles.indigo;

  return (
    <div
      className={`bg-white border border-[#ECECF2] shadow-[0_6px_24px_-6px_rgba(33,30,70,0.06)] hover:shadow-[0_12px_28px_-8px_rgba(33,30,70,0.1)] transition-all duration-200 ${
        compactOnMobile ? 'rounded-2xl p-3 sm:p-5' : 'rounded-2xl p-4 sm:p-5'
      }`}
    >
      <div className={`flex items-center justify-between ${compactOnMobile ? 'mb-2 sm:mb-3' : 'mb-3'}`}>
        <div
          className={`flex items-center justify-center ${styles.bg} border ${
            compactOnMobile ? 'w-8 h-8 sm:w-11 sm:h-11 rounded-xl' : 'w-11 h-11 rounded-xl'
          }`}
        >
          <Icon className={compactOnMobile ? 'w-4 h-4 sm:w-5 sm:h-5' : 'w-5 h-5'} />
        </div>
        {badge && (
          <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${styles.badge}`}>
            {badge}
          </span>
        )}
      </div>
      <div>
        <div
          className={`font-extrabold text-[#24243A] tracking-tight font-['Poppins'] ${
            compactOnMobile ? 'text-lg sm:text-3xl leading-tight' : 'text-2xl sm:text-3xl'
          }`}
        >
          {value}
        </div>
        <div
          className={`font-medium text-[#85869A] mt-0.5 ${
            compactOnMobile ? 'text-[11px] sm:text-xs leading-tight' : 'text-xs'
          }`}
        >
          {label}
        </div>
        {subtext && (
          <div className="text-[11px] text-[#85869A]/90 mt-1">
            {subtext}
          </div>
        )}
      </div>
    </div>
  );
};
