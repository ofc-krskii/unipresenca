import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { confirmLogoutDialog, showLogoutToast } from '../../utils/alert';
import {
  GraduationCap,
  LayoutDashboard,
  Users,
  BookOpen,
  UserCheck,
  BarChart3,
  Settings,
  ClipboardList,
  Calendar,
  LogOut,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

interface SidebarProps {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed = false,
  onToggleCollapse,
}) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const role = user?.role || 'COORDINATOR';

  const handleLogout = async () => {
    const confirmed = await confirmLogoutDialog();
    if (confirmed) {
      logout();
      navigate('/login');
      showLogoutToast();
    }
  };

  const getNavItems = () => {
    switch (role) {
      case 'COORDINATOR':
        return [
          { label: 'Painel',        to: '/coordinator/dashboard',  icon: LayoutDashboard },
          { label: 'Turmas',        to: '/coordinator/classes',    icon: Users },
          { label: 'Cadeiras',      to: '/coordinator/subjects',   icon: BookOpen },
          { label: 'Professores',   to: '/coordinator/professors', icon: UserCheck },
          { label: 'Alunos',        to: '/coordinator/students',   icon: GraduationCap },
          { label: 'Relatórios',    to: '/coordinator/reports',    icon: BarChart3 },
          { label: 'Configurações', to: '/coordinator/settings',   icon: Settings },
        ];
      case 'PROFESSOR':
        return [
          { label: 'Painel',           to: '/professor/dashboard',  icon: LayoutDashboard },
          { label: 'Minhas Turmas',    to: '/professor/classes',    icon: Users },
          { label: 'Listas de Pres.',  to: '/professor/attendance', icon: ClipboardList },
          { label: 'Frequência',       to: '/professor/reports',    icon: BarChart3 },
          { label: 'Delegados',        to: '/professor/delegates',  icon: ShieldCheck },
          { label: 'Perfil',           to: '/professor/settings',   icon: Settings },
        ];
      case 'DELEGATE':
        return [
          { label: 'Painel',        to: '/delegate/dashboard', icon: LayoutDashboard },
          { label: 'Minhas Listas', to: '/delegate/lists',     icon: ClipboardList },
          { label: 'Relatórios',    to: '/delegate/reports',   icon: BarChart3 },
          { label: 'Perfil',        to: '/delegate/settings',  icon: Settings },
        ];
      case 'STUDENT':
      default:
        return [
          { label: 'Painel',        to: '/student/dashboard',  icon: LayoutDashboard },
          { label: 'Minhas Listas', to: '/student/attendance', icon: ClipboardList },
          { label: 'Cadeiras',      to: '/student/subjects',   icon: BookOpen },
          { label: 'Horários',      to: '/student/schedule',   icon: Calendar },
          { label: 'Perfil',        to: '/student/profile',    icon: Settings },
        ];
    }
  };

  const navItems = getNavItems();

  const roleLabelMap: Record<string, string> = {
    COORDINATOR: 'Coordenador',
    PROFESSOR: 'Professor',
    DELEGATE: 'Aluno (Delegado)',
    STUDENT: 'Aluno',
  };

  return (
    <aside
      className={`
        hidden lg:flex h-full flex-col flex-shrink-0 text-white
        bg-gradient-to-b from-[#211E46] via-[#25224B] to-[#292747]
        border-r border-white/10 transition-all duration-300 ease-in-out
        ${collapsed ? 'w-[74px]' : 'w-64'}
      `}
    >
      {/* ── Header: logo + collapse toggle ── */}
      <div
        className={`flex items-center border-b border-white/10 flex-shrink-0 ${
          collapsed
            ? 'flex-col gap-2 px-2 py-3.5 justify-center'
            : 'px-4 py-4 justify-between'
        }`}
      >
        <div className={`flex items-center gap-2.5 overflow-hidden ${collapsed ? 'justify-center' : ''}`}>
          <div className="w-8 h-8 rounded-xl bg-white p-0.5 flex items-center justify-center flex-shrink-0 shadow-sm overflow-hidden">
            <img src="/logo.png" alt="UniPresença" className="w-full h-full object-contain" />
          </div>
          {!collapsed && (
            <div className="leading-tight">
              <span className="font-bold text-base tracking-tight font-['Poppins'] whitespace-nowrap block">
                UniPresença
              </span>
              <span className="text-[10px] text-white/55 font-medium tracking-wide uppercase">
                Gestão Académica
              </span>
            </div>
          )}
        </div>

        <button
          onClick={onToggleCollapse}
          className="flex items-center justify-center w-7 h-7 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition flex-shrink-0"
          title={collapsed ? 'Maximizar menu' : 'Minimizar menu'}
          aria-label={collapsed ? 'Maximizar menu' : 'Minimizar menu'}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* ── Nav links ── */}
      <nav className="flex-1 min-h-0 overflow-y-auto py-3.5 px-2.5 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-sm transition-all duration-150 ${
                  isActive
                    ? 'bg-gradient-to-r from-[#51427F] to-[#6853A1] text-white shadow-md shadow-[#211E46]/40 font-semibold border border-white/15'
                    : 'text-white/75 hover:bg-white/8 hover:text-white'
                } ${collapsed ? 'justify-center px-0' : ''}`
              }
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {!collapsed && (
                <span className="whitespace-nowrap overflow-hidden">{item.label}</span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* ── Bottom user badge ── */}
      <div className="flex-shrink-0 p-2.5 border-t border-white/10 bg-[#1B183B]/70 space-y-2">
        <div className={`flex items-center gap-2.5 p-2 rounded-xl bg-white/5 ${collapsed ? 'justify-center' : ''}`}>
          <div className="w-8 h-8 rounded-xl bg-[#51427F] overflow-hidden flex-shrink-0 border border-white/20">
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt={user?.name}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none';
                }}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center font-bold text-xs text-white">
                {user?.name?.slice(0, 2).toUpperCase()}
              </div>
            )}
          </div>

          {!collapsed && (
            <>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold truncate leading-tight text-white">
                  {user?.name || 'Utilizador'}
                </div>
                <div className="text-[10px] text-white/60 truncate">
                  {roleLabelMap[user?.role || 'STUDENT']}
                </div>
              </div>

              <button
                onClick={handleLogout}
                title="Terminar sessão"
                className="p-2 rounded-lg text-white/70 hover:text-[#F48FB1] hover:bg-white/10 transition flex-shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          )}
        </div>

        {collapsed && (
          <button
            onClick={handleLogout}
            title="Terminar sessão"
            className="flex w-full items-center justify-center p-2 rounded-xl text-white/70 hover:text-[#F48FB1] hover:bg-white/10 transition"
          >
            <LogOut className="w-4 h-4" />
          </button>
        )}
      </div>
    </aside>
  );
};
