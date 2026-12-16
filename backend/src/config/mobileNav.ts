import {
  Activity,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardList,
  FolderKanban,
  Home,
  LucideIcon,
  Plus,
  QrCode,
  User,
  Users,
} from 'lucide-react';
import { Role } from '../types';

export type MobileNavAction =
  | 'student-checkin'
  | 'professor-register'
  | 'delegate-open'
  | 'coordinator-academic'
  | 'coordinator-activity'
  | 'account';

export interface MobileNavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  to?: string;
  matchPaths?: string[];
  action?: MobileNavAction;
  isPrimaryCentral?: boolean;
}

export function getMobileNavConfig(role: Role): MobileNavItem[] {
  switch (role) {
    case 'COORDINATOR':
      return [
        {
          id: 'coord-home',
          label: 'Início',
          icon: Home,
          to: '/coordinator/dashboard',
        },
        {
          id: 'coord-academic',
          label: 'Académico',
          icon: FolderKanban,
          action: 'coordinator-academic',
          matchPaths: [
            '/coordinator/classes',
            '/coordinator/subjects',
            '/coordinator/professors',
            '/coordinator/students',
          ],
        },
        {
          id: 'coord-reports',
          label: 'Relatórios',
          icon: BarChart3,
          to: '/coordinator/reports',
        },
        {
          id: 'coord-activity',
          label: 'Atividade',
          icon: Activity,
          action: 'coordinator-activity',
        },
        {
          id: 'coord-account',
          label: 'Conta',
          icon: User,
          action: 'account',
          matchPaths: ['/coordinator/settings'],
        },
      ];

    case 'PROFESSOR':
      return [
        {
          id: 'prof-home',
          label: 'Início',
          icon: Home,
          to: '/professor/dashboard',
        },
        {
          id: 'prof-classes',
          label: 'Turmas',
          icon: Users,
          to: '/professor/classes',
        },
        {
          id: 'prof-register',
          label: 'Registar',
          icon: Plus,
          action: 'professor-register',
          isPrimaryCentral: true,
        },
        {
          id: 'prof-history',
          label: 'Histórico',
          icon: ClipboardList,
          to: '/professor/attendance',
          matchPaths: ['/professor/attendance', '/professor/reports'],
        },
        {
          id: 'prof-account',
          label: 'Conta',
          icon: User,
          action: 'account',
          matchPaths: ['/professor/settings', '/professor/delegates'],
        },
      ];

    case 'DELEGATE':
      return [
        {
          id: 'del-home',
          label: 'Início',
          icon: Home,
          to: '/delegate/dashboard',
        },
        {
          id: 'del-lists',
          label: 'Listas',
          icon: ClipboardList,
          to: '/delegate/lists',
        },
        {
          id: 'del-open',
          label: 'Abrir',
          icon: Plus,
          action: 'delegate-open',
          isPrimaryCentral: true,
        },
        {
          id: 'del-reports',
          label: 'Relatórios',
          icon: BarChart3,
          to: '/delegate/reports',
        },
        {
          id: 'del-account',
          label: 'Conta',
          icon: User,
          action: 'account',
          matchPaths: ['/delegate/settings', '/student/qr-checkin'],
        },
      ];

    case 'STUDENT':
    default:
      return [
        {
          id: 'stud-home',
          label: 'Início',
          icon: Home,
          to: '/student/dashboard',
        },
        {
          id: 'stud-attendance',
          label: 'Presenças',
          icon: CheckCircle2,
          to: '/student/attendance',
        },
        {
          id: 'stud-confirm',
          label: 'Confirmar',
          icon: QrCode,
          action: 'student-checkin',
          isPrimaryCentral: true,
          matchPaths: ['/student/qr-checkin'],
        },
        {
          id: 'stud-schedule',
          label: 'Horário',
          icon: Calendar,
          to: '/student/schedule',
        },
        {
          id: 'stud-account',
          label: 'Conta',
          icon: User,
          action: 'account',
          matchPaths: ['/student/profile', '/student/settings', '/student/subjects'],
        },
      ];
  }
}

export const ROLE_QUICK_SETTINGS_ROUTE: Record<Role, string> = {
  COORDINATOR: '/coordinator/settings',
  PROFESSOR: '/professor/settings',
  DELEGATE: '/delegate/settings',
  STUDENT: '/student/profile',
};

export const ACADEMIC_HUB_LINKS = [
  {
    label: 'Turmas',
    description: 'Estruturas letivas, turnos, vagas e matrículas',
    to: '/coordinator/classes',
    icon: Users,
    accentClass: 'bg-[#51427F]/10 text-[#51427F]',
  },
  {
    label: 'Cadeiras',
    description: 'Disciplinas curriculares e horários semanais',
    to: '/coordinator/subjects',
    icon: BookOpen,
    accentClass: 'bg-[#12AAA5]/12 text-[#12AAA5]',
  },
  {
    label: 'Professores',
    description: 'Corpo docente e atribuições por turma',
    to: '/coordinator/professors',
    icon: ClipboardList,
    accentClass: 'bg-[#F2B82F]/15 text-[#B47D08]',
  },
  {
    label: 'Alunos',
    description: 'Registos discentes, estados e credenciais',
    to: '/coordinator/students',
    icon: User,
    accentClass: 'bg-[#C51B83]/10 text-[#C51B83]',
  },
];
