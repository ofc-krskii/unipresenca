import React, { useState, useRef, useEffect } from 'react';

interface InfoPopoverIconProps {
  title?: string;
  content: React.ReactNode;
  align?: 'center' | 'left' | 'right';
  position?: 'bottom' | 'top';
  tone?: 'dark' | 'light';
}

export const InfoPopoverIcon: React.FC<InfoPopoverIconProps> = ({
  title,
  content,
  align = 'center',
  position = 'bottom',
  tone = 'light',
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [open]);

  const alignmentClass =
    align === 'left'
      ? 'md:left-0 md:right-auto md:translate-x-0'
      : align === 'right'
      ? 'md:right-0 md:left-auto md:translate-x-0'
      : 'md:left-1/2 md:right-auto md:-translate-x-1/2';

  const verticalClass =
    position === 'top'
      ? 'md:top-auto md:bottom-full md:mb-2 md:translate-y-0'
      : 'md:bottom-auto md:top-full md:mt-2 md:translate-y-0';

  const triggerClass =
    tone === 'dark'
      ? 'border-white/35 bg-white/15 text-white/90 hover:bg-white/25 hover:text-white'
      : 'border-slate-300/90 bg-white/80 text-slate-500 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-600';

  return (
    <div
      ref={containerRef}
      className="relative inline-flex items-center align-middle"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        aria-label={title || 'Informação adicional'}
        aria-expanded={open}
        className={`w-4 h-4 rounded-full border text-[10px] font-bold leading-none inline-flex items-center justify-center transition-all cursor-help select-none ${triggerClass}`}
      >
        ?
      </button>

      {open && (
        <div
          role="tooltip"
          className={`fixed left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 w-[calc(100vw-2rem)] max-w-xs md:absolute md:w-72 md:max-w-none ${verticalClass} ${alignmentClass} z-50 p-3.5 md:p-3 rounded-2xl bg-slate-900/80 backdrop-blur-md border border-white/15 shadow-2xl text-left text-[11px] leading-relaxed text-slate-100 pointer-events-none`}
        >
          {title && (
            <p className="font-semibold text-white text-[11px] mb-1 font-['Poppins']">
              {title}
            </p>
          )}
          <div className="text-slate-200/95">{content}</div>
        </div>
      )}
    </div>
  );
};
