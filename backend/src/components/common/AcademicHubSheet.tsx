import React from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronRight, X } from 'lucide-react';
import { ACADEMIC_HUB_LINKS } from '../../config/mobileNav';

interface AcademicHubSheetProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AcademicHubSheet: React.FC<AcademicHubSheetProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const location = useLocation();

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end lg:items-center justify-center bg-[#211E46]/45 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white rounded-t-[26px] lg:rounded-3xl border border-[#ECECF2] shadow-2xl p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4">
        <div className="w-10 h-1 rounded-full bg-[#ECECF2] mx-auto lg:hidden" />

        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-[#24243A] font-['Poppins']">
              Gestão Académica
            </h3>
            <p className="text-xs text-[#85869A]">
              Estruturas letivas, professores, alunos e matrículas
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-[#85869A] hover:text-[#24243A] hover:bg-[#F8F8FC]"
            aria-label="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2.5">
          {ACADEMIC_HUB_LINKS.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <button
                key={item.to}
                type="button"
                onClick={() => {
                  onClose();
                  navigate(item.to);
                }}
                className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 text-left transition ${
                  active
                    ? 'border-[#51427F] bg-[#51427F]/5'
                    : 'border-[#ECECF2] bg-[#F8F8FC]/60 hover:bg-[#F3F2FA]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${item.accentClass}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#24243A]">{item.label}</p>
                    <p className="text-[11px] text-[#85869A] truncate">{item.description}</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#85869A] flex-shrink-0" />
              </button>
            );
          })}
        </div>
      </div>
    </div>,
    document.body,
  );
};
