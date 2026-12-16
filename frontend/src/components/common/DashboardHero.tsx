import React from 'react';
import { LucideIcon } from 'lucide-react';

export interface HeroMetricItem {
  label: string;
  value: string | number;
}

export interface QuickShortcutItem {
  label: string;
  icon: LucideIcon;
  tone: 'purple' | 'turquoise' | 'gold' | 'magenta' | 'indigo';
  onClick: () => void;
}

interface DashboardHeroProps {
  eyebrow: string;
  primaryValue: string | number;
  primaryLabel: string;
  badgeText?: string;
  badgeTone?: 'turquoise' | 'magenta' | 'gold' | 'neutral';
  metrics: HeroMetricItem[];
  ctaLabel?: string;
  ctaIcon?: LucideIcon;
  onCtaClick?: () => void;
  shortcuts: QuickShortcutItem[];
}

const SHORTCUT_TONES: Record<QuickShortcutItem['tone'], string> = {
  purple: 'bg-[#51427F]/12 text-[#51427F] border-[#51427F]/20',
  turquoise: 'bg-[#12AAA5]/12 text-[#0E8783] border-[#12AAA5]/25',
  gold: 'bg-[#F2B82F]/18 text-[#9E6E04] border-[#F2B82F]/35',
  magenta: 'bg-[#C51B83]/12 text-[#C51B83] border-[#C51B83]/22',
  indigo: 'bg-[#211E46]/10 text-[#211E46] border-[#211E46]/18',
};

const BADGE_TONES = {
  turquoise: 'bg-[#12AAA5]/20 text-[#72EDE8] border-[#12AAA5]/35',
  magenta: 'bg-[#C51B83]/25 text-[#F9A8D4] border-[#C51B83]/40',
  gold: 'bg-[#F2B82F]/20 text-[#FDE68A] border-[#F2B82F]/35',
  neutral: 'bg-white/12 text-white/90 border-white/20',
};

export const DashboardHero: React.FC<DashboardHeroProps> = ({
  eyebrow,
  primaryValue,
  primaryLabel,
  badgeText,
  badgeTone = 'turquoise',
  metrics,
  ctaLabel,
  ctaIcon: CtaIcon,
  onCtaClick,
  shortcuts,
}) => {
  return (
    <div className="space-y-4">
      {/* Main Hero Card (Afrimoney-inspired Deep Indigo / Royal Purple card) */}
      <div className="relative overflow-hidden rounded-3xl uni-hero-gradient text-white p-5 sm:p-6 shadow-[0_14px_34px_-10px_rgba(33,30,70,0.45)] border border-white/10">
        {/* Subtle atmospheric highlights (minimal, non-noisy) */}
        <div className="pointer-events-none absolute -right-10 -top-12 w-44 h-44 rounded-full bg-[#C51B83]/20 blur-2xl" />
        <div className="pointer-events-none absolute -left-12 -bottom-14 w-48 h-48 rounded-full bg-[#12AAA5]/15 blur-2xl" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-white/70">
                {eyebrow}
              </span>
              {badgeText && (
                <span
                  className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${BADGE_TONES[badgeTone]}`}
                >
                  {badgeText}
                </span>
              )}
            </div>

            <div className="flex items-baseline gap-2.5">
              <span className="text-3xl sm:text-4xl font-extrabold tracking-tight font-['Poppins']">
                {primaryValue}
              </span>
              <span className="text-xs font-medium text-white/75">{primaryLabel}</span>
            </div>
          </div>

          {ctaLabel && onCtaClick && (
            <button
              type="button"
              onClick={onCtaClick}
              className="self-start sm:self-center px-4 py-2.5 rounded-2xl bg-white text-[#211E46] hover:bg-[#F8F8FC] font-bold text-xs flex items-center gap-2 shadow-md transition active:scale-[0.98]"
            >
              {CtaIcon && <CtaIcon className="w-4 h-4 text-[#51427F]" />}
              <span>{ctaLabel}</span>
            </button>
          )}
        </div>

        {/* Sub-metrics Strip */}
        {metrics.length > 0 && (
          <div className="relative z-10 mt-5 pt-4 border-t border-white/12 grid grid-cols-3 gap-3">
            {metrics.map((m) => (
              <div key={m.label} className="min-w-0">
                <p className="text-[10px] font-medium text-white/65 truncate">{m.label}</p>
                <p className="text-sm sm:text-base font-bold text-white truncate font-['Poppins'] mt-0.5">
                  {m.value}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Shortcuts Strip */}
      {shortcuts.length > 0 && (
        <div className="grid grid-cols-4 sm:flex sm:flex-wrap gap-2.5 sm:gap-3">
          {shortcuts.map((sc) => {
            const Icon = sc.icon;
            return (
              <button
                key={sc.label}
                type="button"
                onClick={sc.onClick}
                className="sm:flex-1 sm:min-w-[120px] bg-white hover:bg-[#F3F2FA]/70 border border-[#ECECF2] rounded-2xl p-2.5 sm:p-3 flex flex-col sm:flex-row items-center sm:justify-start justify-center gap-2 text-center sm:text-left shadow-[0_4px_14px_-4px_rgba(33,30,70,0.06)] transition active:scale-[0.98]"
              >
                <span
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center flex-shrink-0 ${SHORTCUT_TONES[sc.tone]}`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <span className="text-[11px] sm:text-xs font-bold text-[#24243A] leading-tight line-clamp-2">
                  {sc.label}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
