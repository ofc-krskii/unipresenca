import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, Settings } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getGreetingPt } from '../../styles/designTokens';
import { ROLE_QUICK_SETTINGS_ROUTE } from '../../config/mobileNav';
import { Role } from '../../types';

interface NavbarProps {
  unreadCount?: number;
  onOpenNotifications?: () => void;
  onOpenAccount?: () => void;
}

const ROUTE_TITLES: Record<string, string> = {
  '/coordinator/dashboard': 'Painel Institucional',
  '/coordinator/classes': 'Gestão de Turmas',
  '/coordinator/subjects': 'Cadeiras e Horários',
  '/coordinator/professors': 'Corpo Docente',
  '/coordinator/students': 'Estudantes Matriculados',
  '/coordinator/reports': 'Relatórios & Listas Fechadas',
  '/coordinator/settings': 'Configurações e Identidade Visual',
  '/professor/dashboard': 'Painel do Docente',
  '/professor/classes': 'Minhas Turmas',
  '/professor/attendance': 'Sessões e Listas de Presença',
  '/professor/delegates': 'Delegados de Turma',
  '/professor/reports': 'Mapas de Frequência',
  '/professor/settings': 'Perfil e Configurações',
  '/delegate/dashboard': 'Painel do Delegado',
  '/delegate/lists': 'Listas da Turma',
  '/delegate/reports': 'Relatórios da Turma',
  '/delegate/settings': 'Perfil e Configurações',
  '/student/dashboard': 'Meu Painel Académico',
  '/student/attendance': 'Minhas Presenças',
  '/student/subjects': 'Minhas Cadeiras',
  '/student/schedule': 'Horário Académico',
  '/student/profile': 'Meu Perfil e Segurança',
  '/student/settings': 'Meu Perfil e Segurança',
  '/student/qr-checkin': 'Confirmação por QR Code',
};

export const Navbar: React.FC<NavbarProps> = ({
  unreadCount = 0,
  onOpenNotifications,
  onOpenAccount,
}) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const role = (user?.role || 'STUDENT') as Role;
  const settingsRoute = ROLE_QUICK_SETTINGS_ROUTE[role] || '/student/profile';
  const greeting = getGreetingPt();
  const firstName = user?.name?.split(' ')[0] || user?.name || 'Utilizador';

  const roleLabel: Record<string, string> = {
    COORDINATOR: 'Coordenador',
    PROFESSOR: 'Professor',
    DELEGATE: 'Delegado',
    STUDENT: 'Estudante',
  };

  const pageTitle = ROUTE_TITLES[location.pathname] || 'UniPresença';

  return (
    <header className="sticky top-0 z-30 flex-shrink-0">
      {/* ── MOBILE HEADER (Afrimoney-inspired Deep Indigo gradient) ── */}
      <div className="lg:hidden uni-hero-gradient text-white rounded-b-[22px] shadow-[0_8px_24px_-8px_rgba(33,30,70,0.45)] px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3.5">
        <div className="flex items-center justify-between gap-3">
          {/* Avatar + Greeting */}
          <button
            type="button"
            onClick={() => (onOpenAccount ? onOpenAccount() : navigate(settingsRoute))}
            className="flex items-center gap-3 min-w-0 text-left group focus:outline-none"
          >
            <div className="w-10 h-10 rounded-2xl bg-white/15 border border-white/25 text-white font-bold flex items-center justify-center text-xs overflow-hidden flex-shrink-0 shadow-inner group-active:scale-95 transition-transform">
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              ) : (
                user?.name?.slice(0, 2).toUpperCase() || 'UP'
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-white/75 font-medium">{greeting},</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/12 text-[#F2B82F] border border-white/15">
                  {roleLabel[role] || role}
                </span>
              </div>
              <p className="text-sm font-bold text-white truncate font-['Poppins'] leading-tight mt-0.5">
                {firstName}
              </p>
            </div>
          </button>

          {/* Notification Bell + Brand Mark */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label="Notificações"
              className="relative w-9 h-9 rounded-xl bg-white/12 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white transition active:scale-95"
            >
              <Bell className="w-[18px] h-[18px]" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#C51B83] text-white text-[10px] font-bold flex items-center justify-center shadow ring-2 ring-[#211E46]">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate(settingsRoute)}
              aria-label="Configurações"
              className="w-9 h-9 rounded-xl bg-white p-1 flex items-center justify-center overflow-hidden shadow-sm active:scale-95 transition-transform"
              title="UniPresença"
            >
              <img src="/logo.png" alt="UniPresença" className="w-full h-full object-contain" />
            </button>
          </div>
        </div>
      </div>

      {/* ── DESKTOP HEADER (Clean SaaS Surface) ── */}
      <div className="hidden lg:block bg-white/95 backdrop-blur-md border-b border-[#ECECF2]">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Left: Page Context & Institution */}
          <div className="min-w-0 flex items-center gap-3">
            <h1 className="text-base font-bold text-[#24243A] font-['Poppins'] truncate">
              {pageTitle}
            </h1>
            {(user?.department?.institution || user?.department?.name) && (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#F8F8FC] text-[#51427F] border border-[#ECECF2] truncate max-w-[280px]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#12AAA5]" />
                {user.department.institution || user.department.name}
              </span>
            )}
          </div>

          {/* Right: Notifications, Settings & User Profile */}
          <div className="flex items-center gap-2.5 flex-shrink-0">
            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label="Notificações"
              title="Notificações"
              className="relative w-9 h-9 rounded-xl border border-[#ECECF2] bg-[#F8F8FC] hover:bg-[#F3F2FA] text-[#24243A] flex items-center justify-center transition"
            >
              <Bell className="w-4 h-4 text-[#51427F]" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#C51B83] text-white text-[10px] font-bold flex items-center justify-center shadow">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate(settingsRoute)}
              aria-label="Configurações"
              title="Configurações"
              className="w-9 h-9 rounded-xl border border-[#ECECF2] bg-[#F8F8FC] hover:bg-[#F3F2FA] text-[#24243A] flex items-center justify-center transition"
            >
              <Settings className="w-4 h-4 text-[#51427F]" />
            </button>

            <button
              type="button"
              onClick={() => navigate(settingsRoute)}
              className="flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-2xl border border-[#ECECF2] bg-[#F8F8FC]/70 hover:bg-[#F3F2FA] transition text-left"
              title={user?.name}
            >
              <div className="w-8 h-8 rounded-xl uni-hero-gradient text-white font-bold flex items-center justify-center text-xs overflow-hidden flex-shrink-0">
                {user?.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                ) : (
                  user?.name?.slice(0, 2).toUpperCase()
                )}
              </div>
              <div className="leading-tight">
                <p className="text-xs font-bold text-[#24243A] max-w-[160px] truncate">
                  {user?.name}
                </p>
                <p className="text-[10px] font-semibold text-[#85869A]">
                  {roleLabel[role] || role}
                </p>
              </div>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
