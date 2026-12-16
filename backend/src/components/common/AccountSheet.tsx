import React from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  ChevronRight,
  LogOut,
  Palette,
  QrCode,
  Settings,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { confirmLogoutDialog, showLogoutToast } from '../../utils/alert';

interface AccountSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenStudentQr?: () => void;
}

export const AccountSheet: React.FC<AccountSheetProps> = ({
  isOpen,
  onClose,
  onOpenStudentQr,
}) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!isOpen || typeof document === 'undefined') return null;

  const role = user?.role || 'STUDENT';
  const roleLabels: Record<string, string> = {
    COORDINATOR: 'Coordenador',
    PROFESSOR: 'Professor',
    DELEGATE: 'Delegado de Turma',
    STUDENT: 'Estudante',
  };

  const goTo = (to: string) => {
    onClose();
    navigate(to);
  };

  const handleLogout = async () => {
    onClose();
    const confirmed = await confirmLogoutDialog();
    if (confirmed) {
      logout();
      navigate('/login');
      showLogoutToast();
    }
  };

  const links = (() => {
    switch (role) {
      case 'COORDINATOR':
        return [
          {
            label: 'Perfil, Políticas e Segurança',
            sub: 'E-mail, palavra-passe e regras de assiduidade',
            icon: Settings,
            onClick: () => goTo('/coordinator/settings'),
          },
          {
            label: 'Identidade Visual dos Documentos',
            sub: 'Cores, logótipo e layout dos PDFs institucionais',
            icon: Palette,
            onClick: () => goTo('/coordinator/settings?tab=documents'),
          },
        ];
      case 'PROFESSOR':
        return [
          {
            label: 'Meu Perfil e Configurações',
            sub: 'Dados pessoais, e-mail e palavra-passe',
            icon: Settings,
            onClick: () => goTo('/professor/settings'),
          },
          {
            label: 'Mapas de Frequência',
            sub: 'Estatísticas individuais e por turma',
            icon: BarChart3,
            onClick: () => goTo('/professor/reports'),
          },
          {
            label: 'Delegados de Turma',
            sub: 'Gerir estudantes delegados autorizados',
            icon: ShieldCheck,
            onClick: () => goTo('/professor/delegates'),
          },
        ];
      case 'DELEGATE':
        return [
          {
            label: 'Meu Perfil e Configurações',
            sub: 'Dados pessoais, e-mail e palavra-passe',
            icon: Settings,
            onClick: () => goTo('/delegate/settings'),
          },
          {
            label: 'Confirmar Presença (QR)',
            sub: 'Registar a minha presença via leitor QR',
            icon: QrCode,
            onClick: () => {
              if (onOpenStudentQr) {
                onClose();
                onOpenStudentQr();
              } else {
                goTo('/student/qr-checkin');
              }
            },
          },
        ];
      case 'STUDENT':
      default:
        return [
          {
            label: 'Meu Perfil e Segurança',
            sub: 'Foto, e-mail institucional e palavra-passe',
            icon: User,
            onClick: () => goTo('/student/profile'),
          },
          {
            label: 'Minhas Cadeiras',
            sub: 'Disciplinas inscritas e taxas de presença',
            icon: BookOpen,
            onClick: () => goTo('/student/subjects'),
          },
          {
            label: 'Leitor de QR Code',
            sub: 'Confirmar presença digital numa aula',
            icon: QrCode,
            onClick: () => {
              if (onOpenStudentQr) {
                onClose();
                onOpenStudentQr();
              } else {
                goTo('/student/qr-checkin');
              }
            },
          },
        ];
    }
  })();

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end lg:items-center justify-center bg-[#211E46]/45 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white rounded-t-[26px] lg:rounded-3xl border border-[#ECECF2] shadow-2xl p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4">
        <div className="w-10 h-1 rounded-full bg-[#ECECF2] mx-auto lg:hidden" />

        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl uni-hero-gradient text-white font-bold flex items-center justify-center overflow-hidden flex-shrink-0 shadow-sm">
              {user?.avatar ? (
                <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                user?.name?.slice(0, 2).toUpperCase() || 'UP'
              )}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[#24243A] truncate font-['Poppins']">
                {user?.name}
              </h3>
              <p className="text-[11px] text-[#85869A] truncate">{user?.email}</p>
              <span className="inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#51427F]/10 text-[#51427F]">
                {roleLabels[role] || role}
              </span>
            </div>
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

        {/* Navigation Links */}
        <div className="space-y-2 pt-1">
          {links.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className="w-full p-3 rounded-2xl border border-[#ECECF2] bg-[#F8F8FC]/60 hover:bg-[#F3F2FA] flex items-center justify-between gap-3 text-left transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-white border border-[#ECECF2] text-[#51427F] flex items-center justify-center flex-shrink-0 shadow-sm">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#24243A] truncate">{item.label}</p>
                    <p className="text-[11px] text-[#85869A] truncate">{item.sub}</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#85869A] flex-shrink-0" />
              </button>
            );
          })}
        </div>

        {/* Logout */}
        <button
          type="button"
          onClick={handleLogout}
          className="w-full py-3 px-4 rounded-2xl bg-[#C51B83]/10 hover:bg-[#C51B83]/15 text-[#C51B83] font-bold text-xs flex items-center justify-center gap-2 transition"
        >
          <LogOut className="w-4 h-4" />
          Terminar Sessão
        </button>
      </div>
    </div>,
    document.body,
  );
};
