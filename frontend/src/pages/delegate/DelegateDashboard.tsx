import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { StatsCard } from '../../components/common/StatsCard';
import { DashboardHero } from '../../components/common/DashboardHero';
import {
  CheckSquare,
  Users,
  Award,
  Plus,
  BarChart3,
  ArrowRight,
  MoreVertical,
  ClipboardList,
  QrCode,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { CreateListModal } from '../../components/attendance/CreateListModal';
import { LiveAttendanceMonitor } from '../../components/attendance/LiveAttendanceMonitor';
import { exportInstitutionalPDF } from '../../utils/export';
import { useAuth } from '../../context/AuthContext';

export const DelegateDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedListId, setSelectedListId] = useState<string | null>(null);
  const [lists, setLists] = useState<any[]>([]);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const [dash, delLists] = await Promise.all([
        api.getDelegateDashboard(),
        api.getDelegateLists(),
      ]);
      setData(dash);
      setLists(delLists);
      if (delLists.length > 0) {
        setSelectedListId(delLists[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleListCreated = (newList: any) => {
    setLists((prev) => [newList, ...prev]);
    setSelectedListId(newList.id);
    loadDashboard();
  };

  const handleGenerateReport = () => {
    if (!lists || lists.length === 0) return;
    const headers = ['Código', 'Disciplina', 'Turma', 'Data', 'Presentes', 'Total', 'Taxa'];
    const rows = lists.map((l: any) => [
      l.code,
      l.subject?.name || 'N/A',
      l.class?.name || 'N/A',
      new Date(l.date).toLocaleDateString('pt-PT'),
      l.presentStudents || 0,
      l.totalStudents || 0,
      `${l.attendancePercentage || 0}%`,
    ]);

    const totalPres = lists.reduce((acc: number, l: any) => acc + (l.presentStudents || 0), 0);
    const totalStud = lists.reduce((acc: number, l: any) => acc + (l.totalStudents || 0), 0);
    const avgRate = totalStud > 0 ? Math.round((totalPres / totalStud) * 100) : 0;

    exportInstitutionalPDF({
      documentType: 'RELATÓRIO OFICIAL',
      title: 'Listas de Presença do Delegado de Turma',
      unit: user?.name ? `DELEGADO DE TURMA • ${user.name.toUpperCase()}` : 'DELEGADO DE TURMA',
      institution: user?.department?.institution,
      indicators: [
        { label: 'Listas Emitidas', value: String(lists.length).padStart(2, '0') },
        { label: 'Assiduidade Média', value: `${avgRate}%` },
      ],
      sectionTitle: 'Registo das listas',
      headers,
      rows,
      columnConfigs: {
        0: { bold: true, align: 'left' },
        3: { align: 'center' },
        4: { align: 'center' },
        5: { align: 'center' },
        6: { bold: true, align: 'center' },
      },
      note: 'Emitido pelo Delegado de Turma autorizado com base nos registos da plataforma.',
      fileName: 'Relatorio_Delegado_Turma',
      orientation: 'landscape',
    });
  };

  if (loading) {
    return (
      <div className="space-y-4 sm:space-y-6">
        <div className="h-7 w-44 bg-slate-200 rounded-lg animate-pulse" />
        <div className="grid grid-cols-3 gap-2 sm:gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 sm:h-28 bg-white rounded-xl sm:rounded-2xl animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          <div className="lg:col-span-2 h-48 sm:h-60 bg-white rounded-2xl animate-pulse" />
          <div className="h-32 sm:h-60 bg-white rounded-2xl animate-pulse" />
        </div>
      </div>
    );
  }

  const kpis = data?.kpis || {
    listsCreated: 0,
    studentsInClass: 0,
    classAverage: 0,
  };

  const recentLists = (data?.recentLists || []).slice(0, 3);

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHero
        eyebrow="Painel do Delegado de Turma"
        primaryValue={`${kpis.classAverage}%`}
        primaryLabel="Média da turma"
        metrics={[
          { label: 'Listas criadas', value: kpis.listsCreated },
          { label: 'Alunos na turma', value: kpis.studentsInClass },
          { label: 'Listas abertas', value: lists.filter((l) => l.status === 'OPEN').length },
        ]}
        ctaLabel="Criar Lista"
        ctaIcon={Plus}
        onCtaClick={() => setIsModalOpen(true)}
        shortcuts={[
          {
            label: 'Criar Lista',
            icon: Plus,
            tone: 'purple',
            onClick: () => setIsModalOpen(true),
          },
          {
            label: 'Minhas Listas',
            icon: ClipboardList,
            tone: 'turquoise',
            onClick: () => navigate('/delegate/lists'),
          },
          {
            label: 'Relatório PDF',
            icon: BarChart3,
            tone: 'magenta',
            onClick: handleGenerateReport,
          },
          {
            label: 'Check-in QR',
            icon: QrCode,
            tone: 'gold',
            onClick: () => navigate('/student/qr-checkin'),
          },
        ]}
      />

      {/* 3 Stat Cards compact on mobile */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <StatsCard
          label="Listas Criadas"
          value={kpis.listsCreated}
          icon={CheckSquare}
          variant="purple"
          compactOnMobile={true}
        />
        <StatsCard
          label="Alunos na Turma"
          value={kpis.studentsInClass}
          icon={Users}
          variant="turquoise"
          compactOnMobile={true}
        />
        <StatsCard
          label="Média da Turma"
          value={`${kpis.classAverage}%`}
          icon={Award}
          variant="gold"
          compactOnMobile={true}
        />
      </div>

      {/* Minhas Listas + Ações Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Minhas Listas matching mockup (Col span 2, limited to 3 most recent) */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-3.5 sm:p-5 border border-slate-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2 sm:pb-3 border-b border-slate-100">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 font-['Poppins']">
                Minhas Listas
              </h3>
              <Link
                to="/delegate/lists"
                className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1"
              >
                Ver todas <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-slate-100 mt-1 sm:mt-2">
              {recentLists.map((l: any) => (
                <div
                  key={l.id}
                  onClick={() => setSelectedListId(l.id)}
                  className={`py-2 sm:py-2.5 px-1.5 sm:px-2 flex items-center justify-between gap-2 hover:bg-slate-50 rounded-xl transition cursor-pointer ${
                    selectedListId === l.id ? 'bg-blue-50/50' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-xs sm:text-sm text-slate-900 truncate">{l.title}</div>
                    <div className="text-[11px] sm:text-xs text-slate-400">
                      Criada em {new Date(l.date).toLocaleDateString('pt-PT')}
                    </div>
                  </div>

                  <div className="flex items-center space-x-1.5 sm:space-x-2 flex-shrink-0">
                    <span
                      className={`px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10px] sm:text-xs font-semibold rounded-full ${
                        l.rawStatus === 'OPEN'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {l.status}
                    </span>
                    <button className="hidden sm:inline-flex p-1 text-slate-400 hover:text-slate-600 rounded">
                      <MoreVertical className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="hidden sm:block mt-3 pt-2.5 border-t border-slate-100 text-xs text-slate-500">
            Como delegado, pode abrir listas de frequência e acompanhar os colegas a assinar digitalmente.
          </div>
        </div>

        {/* Ações matching mockup */}
        <div className="bg-white rounded-2xl p-3.5 sm:p-5 border border-slate-100 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 font-['Poppins'] pb-2 sm:pb-3 border-b border-slate-100">
              Ações
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-1 gap-2 sm:gap-3 mt-2.5 sm:mt-4">
              <button
                onClick={() => setIsModalOpen(true)}
                className="w-full py-2.5 sm:py-3 px-3 sm:px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs flex items-center justify-center gap-1.5 sm:gap-2 shadow-sm transition"
              >
                <Plus className="w-4 h-4" />
                Criar Lista
              </button>

              <button
                onClick={handleGenerateReport}
                className="w-full py-2.5 sm:py-3 px-3 sm:px-4 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 font-semibold text-xs flex items-center justify-center gap-1.5 sm:gap-2 transition"
              >
                <BarChart3 className="w-4 h-4 text-emerald-600" />
                Ver Relatório
              </button>
            </div>
          </div>

          <div className="hidden sm:block mt-4 p-3 rounded-xl bg-purple-50 text-xs text-purple-800 border border-purple-100">
            Permissões ativas: Criação de listas letivas e monitorização de presenças em tempo real.
          </div>
        </div>
      </div>

      {/* Live Monitor */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-slate-900 font-['Poppins'] flex items-center gap-2">
          <ClipboardList className="w-5 h-5 text-blue-600" />
          Monitorização de Assinaturas da Turma
        </h3>

        {selectedListId ? (
          <LiveAttendanceMonitor listId={selectedListId} canManage={true} />
        ) : (
          <div className="bg-white rounded-2xl p-8 text-center text-slate-400 border border-slate-100">
            Nenhuma lista selecionada.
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
