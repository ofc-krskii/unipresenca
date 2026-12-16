import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { StatsCard } from '../../components/common/StatsCard';
import { DashboardHero } from '../../components/common/DashboardHero';
import {
  Calendar,
  Users,
  Play,
  ShieldCheck,
  ArrowRight,
  ChevronRight,
  ClipboardList,
  BarChart3,
  CheckCircle2,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { CreateListModal } from '../../components/attendance/CreateListModal';
import { LiveAttendanceMonitor } from '../../components/attendance/LiveAttendanceMonitor';

export const ProfessorDashboard: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedListId, setSelectedListId] = useState<string | null>(null);
  const [activeLists, setActiveLists] = useState<any[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    void loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const [dash, lists] = await Promise.all([
        api.getProfessorDashboard(),
        api.getProfessorLists(),
      ]);
      setData(dash);
      setActiveLists(lists);
      if (lists.length > 0) {
        setSelectedListId(lists[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleListCreated = (newList: any) => {
    setActiveLists((prev) => [newList, ...prev]);
    setSelectedListId(newList.id);
    void loadDashboard();
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-44 bg-[#211E46]/15 rounded-3xl animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white rounded-2xl border border-[#ECECF2] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const kpis = data?.kpis || {
    totalClasses: 0,
    totalLists: 0,
    pendingLists: 0,
    averageAttendance: 0,
  };

  const myClasses = data?.myClasses || [];

  return (
    <div className="space-y-6">
      {/* Premium Hero + Quick Shortcuts */}
      <DashboardHero
        eyebrow="Resumo Letivo do Docente"
        primaryValue={`${kpis.averageAttendance}%`}
        primaryLabel="Taxa média de presença"
        badgeText={
          kpis.pendingLists > 0
            ? `${kpis.pendingLists} ${kpis.pendingLists === 1 ? 'sessão aberta' : 'sessões abertas'}`
            : 'Sem sessões abertas'
        }
        badgeTone={kpis.pendingLists > 0 ? 'turquoise' : 'neutral'}
        metrics={[
          { label: 'Turmas atribuídas', value: kpis.totalClasses },
          { label: 'Aulas realizadas', value: kpis.totalLists ?? activeLists.length },
          { label: 'Sessões abertas', value: kpis.pendingLists ?? 0 },
        ]}
        ctaLabel="Abrir Chamada"
        ctaIcon={Play}
        onCtaClick={() => setIsModalOpen(true)}
        shortcuts={[
          {
            label: 'Registar Chamada',
            icon: Play,
            tone: 'purple',
            onClick: () => setIsModalOpen(true),
          },
          {
            label: 'Minhas Turmas',
            icon: Users,
            tone: 'turquoise',
            onClick: () => navigate('/professor/classes'),
          },
          {
            label: 'Listas & QR',
            icon: ClipboardList,
            tone: 'magenta',
            onClick: () => navigate('/professor/attendance'),
          },
          {
            label: 'Frequência',
            icon: BarChart3,
            tone: 'gold',
            onClick: () => navigate('/professor/reports'),
          },
        ]}
      />

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatsCard
          label="Turmas Atribuídas"
          value={kpis.totalClasses}
          icon={Calendar}
          variant="purple"
          compactOnMobile
        />
        <StatsCard
          label="Aulas Realizadas"
          value={kpis.totalLists ?? activeLists.length}
          icon={ClipboardList}
          variant="indigo"
          compactOnMobile
        />
        <StatsCard
          label="Sessões Abertas"
          value={kpis.pendingLists ?? 0}
          icon={CheckCircle2}
          variant="turquoise"
          compactOnMobile
        />
        <StatsCard
          label="Taxa Média"
          value={`${kpis.averageAttendance}%`}
          icon={Users}
          variant="gold"
          compactOnMobile
        />
      </div>

      {/* Minhas Turmas + Ações Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl p-5 border border-[#ECECF2] shadow-[0_6px_24px_-6px_rgba(33,30,70,0.06)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[#ECECF2]">
              <h3 className="text-base font-bold text-[#24243A] font-['Poppins']">
                Minhas Turmas
              </h3>
              <Link
                to="/professor/classes"
                className="text-xs font-semibold text-[#51427F] hover:text-[#211E46] flex items-center gap-1"
              >
                Ver todas <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-[#ECECF2] mt-2">
              {myClasses.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#85869A]">
                  Nenhuma turma atribuída ao seu perfil docente.
                </p>
              ) : (
                myClasses.map((cls: any) => (
                  <div
                    key={cls.id}
                    onClick={() => navigate('/professor/classes')}
                    className="py-3 px-2 flex items-center justify-between hover:bg-[#F8F8FC] rounded-xl transition cursor-pointer"
                  >
                    <div className="min-w-0 flex-1 pr-4">
                      <div className="font-semibold text-sm text-[#24243A] truncate">
                        {cls.name}
                      </div>
                      <div className="mt-2 w-full bg-[#F8F8FC] border border-[#ECECF2] h-2.5 rounded-full overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-[#51427F] to-[#12AAA5] h-full rounded-full transition-all duration-300"
                          style={{ width: `${cls.attendanceRate}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 flex-shrink-0">
                      <span className="text-xs font-bold text-[#24243A]">
                        {cls.attendanceRate}%
                      </span>
                      <ChevronRight className="w-4 h-4 text-[#85869A]" />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#ECECF2] text-xs text-[#85869A] flex justify-between">
            <span>Listas ativas a aguardar assinatura:</span>
            <span className="font-bold text-[#12AAA5]">
              {activeLists.filter((l) => l.status === 'OPEN').length} em andamento
            </span>
          </div>
        </div>

        {/* Quick Actions Card */}
        <div className="bg-white rounded-2xl p-5 border border-[#ECECF2] shadow-[0_6px_24px_-6px_rgba(33,30,70,0.06)] flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-[#24243A] font-['Poppins'] pb-3 border-b border-[#ECECF2]">
              Ações Letivas
            </h3>

            <div className="space-y-3 mt-4">
              <button
                onClick={() => setIsModalOpen(true)}
                className="w-full py-3 px-4 rounded-xl uni-action-gradient text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-sm hover:opacity-95 transition"
              >
                <Play className="w-4 h-4 fill-white" />
                Criar Nova Lista
              </button>

              <button
                onClick={() => navigate('/professor/delegates')}
                className="w-full py-3 px-4 rounded-xl bg-[#F8F8FC] hover:bg-[#F3F2FA] text-[#24243A] border border-[#ECECF2] font-semibold text-xs flex items-center justify-center gap-2 transition"
              >
                <ShieldCheck className="w-4 h-4 text-[#51427F]" />
                Gerir Delegados
              </button>
            </div>
          </div>

          <div className="mt-4 p-3 rounded-xl bg-[#12AAA5]/10 text-xs text-[#0E6D6A] border border-[#12AAA5]/20">
            Assinaturas digitais e QR Codes dinâmicos são confirmados em tempo real com auditoria de horário.
          </div>
        </div>
      </div>

      {/* Live Monitor Section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-lg font-bold text-[#24243A] font-['Poppins'] flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-[#51427F]" />
            Acompanhamento em Tempo Real
          </h3>
          {activeLists.length > 1 && (
            <select
              value={selectedListId || ''}
              onChange={(e) => setSelectedListId(e.target.value)}
              className="text-xs p-2 border border-[#ECECF2] rounded-xl bg-white text-[#24243A] focus:ring-2 focus:ring-[#51427F]/20"
            >
              {activeLists.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.code} - {l.subject?.name} ({l.status === 'OPEN' ? 'Aberta' : 'Fechada'})
                </option>
              ))}
            </select>
          )}
        </div>

        {selectedListId ? (
          <LiveAttendanceMonitor listId={selectedListId} />
        ) : (
          <div className="bg-white rounded-2xl p-8 text-center text-[#85869A] border border-[#ECECF2] text-xs">
            Nenhuma lista de presença selecionada. Clique em &quot;Abrir Chamada&quot; para iniciar uma sessão letiva.
          </div>
        )}
      </div>

      <CreateListModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreated={handleListCreated}
      />
    </div>
  );
};
