import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { StatsCard } from '../../components/common/StatsCard';
import { DashboardHero } from '../../components/common/DashboardHero';
import {
  Users,
  BookOpen,
  UserCheck,
  GraduationCap,
  Plus,
  Link as LinkIcon,
  FileBarChart2,
  ArrowRight,
  TrendingUp,
  Sliders,
  BarChart3,
  Palette,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import { exportInstitutionalPDF } from '../../utils/export';
import { useAuth } from '../../context/AuthContext';

export const CoordinatorDashboard: React.FC = () => {
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [chartView, setChartView] = useState<'monthly' | 'sessions'>('monthly');
  const [metricMode, setMetricMode] = useState<'rate' | 'counts'>('rate');
  const navigate = useNavigate();

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const res = await api.getCoordinatorDashboard();
      setData(res);
      if (
        (res?.chartData?.length || 0) <= 1 &&
        (res?.sessionChartData?.length || 0) > 1
      ) {
        setChartView('sessions');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateReport = () => {
    if (!data) return;
    const headers = ['Turma', 'Código', 'Semestre', 'Alunos', 'Estado'];
    const rows = (data.recentClasses || []).map((c: any) => [
      c.name,
      c.code,
      c.semester,
      c.studentsCount,
      c.status,
    ]);

    const globalRate = Number(data.kpis?.overallAttendanceRate ?? 0);
    const minRate = Number(data.kpis?.minAttendanceRate ?? 75);

    exportInstitutionalPDF({
      documentType: 'RELATÓRIO OFICIAL',
      title: 'Relatório Geral de Gestão Académica e Turmas',
      unit: 'COORDENAÇÃO ACADÉMICA',
      institution: user?.department?.institution,
      period: data.kpis?.activeAcademicYear ? `Ano Académico ${data.kpis.activeAcademicYear}` : undefined,
      indicators: [
        { label: 'Turmas no Resumo', value: String(rows.length).padStart(2, '0') },
        {
          label: 'Frequência Global',
          value: `${globalRate}%`,
          tone: globalRate >= minRate ? 'success' : 'warning',
        },
        { label: 'Meta Mínima', value: `${minRate}%` },
        {
          label: 'Ano Académico',
          value: data.kpis?.activeAcademicYear || '—',
        },
      ],
      sectionTitle: 'Resumo das turmas',
      headers,
      rows,
      columnConfigs: {
        1: { bold: true, align: 'center' },
        2: { align: 'center' },
        3: { align: 'center' },
        4: { align: 'center' },
      },
      fileName: 'Relatorio_Geral_Coordenacao',
      orientation: 'portrait',
    });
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
        <div className="h-72 bg-white rounded-2xl border border-[#ECECF2] animate-pulse" />
      </div>
    );
  }

  const kpis = data?.kpis || {
    totalClasses: 0,
    totalSubjects: 0,
    totalProfessors: 0,
    totalStudents: 0,
    overallAttendanceRate: 0,
    minAttendanceRate: 75,
    closedListsCount: 0,
    totalAttendanceRecords: 0,
    presentAttendanceRecords: 0,
    absentAttendanceRecords: 0,
  };

  const minRate = Number(kpis.minAttendanceRate ?? data?.department?.minAttendanceRate ?? 75);
  const monthlyData = data?.chartData || [];
  const sessionData = data?.sessionChartData || [];
  const activeSeries = chartView === 'sessions' ? sessionData : monthlyData;
  const xKey = chartView === 'sessions' ? 'label' : 'month';
  const hasRealChartData = activeSeries.length > 0;
  const meetsGoal = kpis.totalAttendanceRecords > 0 && kpis.overallAttendanceRate >= minRate;

  return (
    <div className="space-y-6">
      {/* Premium Institutional Hero + Quick Shortcuts */}
      <DashboardHero
        eyebrow={`Gestão Institucional • ${kpis.activeAcademicYear || 'Ano Corrente'}`}
        primaryValue={`${kpis.overallAttendanceRate ?? 0}%`}
        primaryLabel="Assiduidade institucional"
        badgeText={
          kpis.totalAttendanceRecords === 0
            ? 'Sem chamadas fechadas'
            : meetsGoal
            ? `Meta atingida (≥ ${minRate}%)`
            : `Abaixo da meta (${minRate}%)`
        }
        badgeTone={
          kpis.totalAttendanceRecords === 0
            ? 'neutral'
            : meetsGoal
            ? 'turquoise'
            : 'magenta'
        }
        metrics={[
          { label: 'Total de alunos', value: (kpis.totalStudents ?? 0).toLocaleString() },
          { label: 'Total de professores', value: kpis.totalProfessors ?? 0 },
          { label: 'Turmas ativas', value: kpis.totalClasses ?? 0 },
        ]}
        ctaLabel="Relatório PDF"
        ctaIcon={FileBarChart2}
        onCtaClick={handleGenerateReport}
        shortcuts={[
          {
            label: 'Turmas',
            icon: Users,
            tone: 'purple',
            onClick: () => navigate('/coordinator/classes'),
          },
          {
            label: 'Professores',
            icon: UserCheck,
            tone: 'turquoise',
            onClick: () => navigate('/coordinator/professors'),
          },
          {
            label: 'Alunos',
            icon: GraduationCap,
            tone: 'gold',
            onClick: () => navigate('/coordinator/students'),
          },
          {
            label: 'Relatórios',
            icon: BarChart3,
            tone: 'magenta',
            onClick: () => navigate('/coordinator/reports'),
          },
          {
            label: 'Identidade PDF',
            icon: Palette,
            tone: 'indigo',
            onClick: () => navigate('/coordinator/settings?tab=documents'),
          },
        ]}
      />

      {/* 4 KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatsCard
          label="Total de Alunos"
          value={(kpis.totalStudents ?? 0).toLocaleString()}
          icon={GraduationCap}
          variant="gold"
          compactOnMobile
        />
        <StatsCard
          label="Professores"
          value={kpis.totalProfessors}
          icon={UserCheck}
          variant="turquoise"
          compactOnMobile
        />
        <StatsCard
          label="Turmas Ativas"
          value={kpis.totalClasses}
          icon={Users}
          variant="purple"
          compactOnMobile
        />
        <StatsCard
          label="Cadeiras"
          value={kpis.totalSubjects}
          icon={BookOpen}
          variant="magenta"
          compactOnMobile
        />
      </div>

      {/* Main Grid: Turmas Recentes + Ações Rápidas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Turmas Recentes (Col span 2) */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-5 border border-[#ECECF2] shadow-[0_6px_24px_-6px_rgba(33,30,70,0.06)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[#ECECF2]">
              <h3 className="text-base font-bold text-[#24243A] font-['Poppins']">
                Turmas Recentes
              </h3>
              <Link
                to="/coordinator/classes"
                className="text-xs font-semibold text-[#51427F] hover:text-[#211E46] flex items-center gap-1"
              >
                Ver todas <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-[#ECECF2] mt-2">
              {!data?.recentClasses || data.recentClasses.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#85869A]">
                  Nenhuma turma criada neste departamento ainda.
                </div>
              ) : (
                data.recentClasses.map((c: any) => (
                  <div
                    key={c.id}
                    className="py-3 flex items-center justify-between hover:bg-[#F8F8FC] px-2 rounded-xl transition"
                  >
                    <div>
                      <div className="font-semibold text-sm text-[#24243A]">{c.name}</div>
                      <div className="text-xs text-[#85869A] mt-0.5">
                        {c.semester} • {c.studentsCount} Alunos matriculados
                      </div>
                    </div>
                    <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-[#51427F]/10 text-[#51427F] border border-[#51427F]/15">
                      {c.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#ECECF2] flex flex-wrap items-center justify-between gap-2 text-xs text-[#85869A]">
            <span>Taxa Geral de Assiduidade:</span>
            {kpis.totalAttendanceRecords > 0 ? (
              <span
                className={`font-bold flex items-center gap-1 ${
                  meetsGoal ? 'text-[#12AAA5]' : 'text-[#C51B83]'
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5" /> {kpis.overallAttendanceRate}% Frequência Média
              </span>
            ) : (
              <span className="font-semibold text-[#85869A]">0% (Sem chamadas fechadas)</span>
            )}
          </div>
        </div>

        {/* Ações Rápidas */}
        <div className="bg-white rounded-2xl p-5 border border-[#ECECF2] shadow-[0_6px_24px_-6px_rgba(33,30,70,0.06)] flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-[#24243A] font-['Poppins'] pb-3 border-b border-[#ECECF2]">
              Ações Administrativas
            </h3>

            <div className="space-y-3 mt-4">
              <button
                onClick={() => navigate('/coordinator/classes')}
                className="w-full py-3 px-4 rounded-xl uni-action-gradient hover:opacity-95 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-sm transition"
              >
                <Plus className="w-4 h-4" />
                Criar Turma
              </button>

              <button
                onClick={() => navigate('/coordinator/subjects')}
                className="w-full py-3 px-4 rounded-xl bg-[#F8F8FC] hover:bg-[#F3F2FA] text-[#24243A] border border-[#ECECF2] font-semibold text-xs flex items-center justify-center gap-2 transition"
              >
                <LinkIcon className="w-4 h-4 text-[#51427F]" />
                Atribuir Cadeiras
              </button>

              <button
                onClick={handleGenerateReport}
                className="w-full py-3 px-4 rounded-xl bg-[#F8F8FC] hover:bg-[#F3F2FA] text-[#24243A] border border-[#ECECF2] font-semibold text-xs flex items-center justify-center gap-2 transition"
              >
                <FileBarChart2 className="w-4 h-4 text-[#12AAA5]" />
                Gerar Relatório (PDF)
              </button>
            </div>
          </div>

          <div className="mt-4 bg-[#51427F]/8 p-3.5 rounded-xl border border-[#51427F]/15 text-xs text-[#24243A] flex items-start justify-between gap-2">
            <div>
              <span className="font-bold text-[#211E46] block mb-0.5">Política de Presença</span>
              Mínimo exigido: <strong>{minRate}%</strong> de comparência para aprovação por frequência.
            </div>
            <Link
              to="/coordinator/settings"
              title="Alterar política de presença"
              className="p-1.5 rounded-lg bg-white hover:bg-[#F8F8FC] text-[#51427F] border border-[#ECECF2] transition flex-shrink-0"
            >
              <Sliders className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Modern Real-Data Attendance Analytics Chart */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#ECECF2] shadow-[0_6px_24px_-6px_rgba(33,30,70,0.06)] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-[#14213D] font-['Poppins']">
                Evolução da Taxa de Presença Institucional
              </h3>
              <Link
                to="/coordinator/settings"
                title="Alterar meta mínima nas configurações"
                className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition"
              >
                Meta: ≥ {minRate}%
              </Link>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Dados reais apurados em {kpis.closedListsCount || 0}{' '}
              {(kpis.closedListsCount || 0) === 1 ? 'chamada fechada' : 'chamadas fechadas'} (
              {kpis.totalAttendanceRecords || 0}{' '}
              {(kpis.totalAttendanceRecords || 0) === 1 ? 'registo' : 'registos'}).
            </p>
          </div>

          {/* Interactive Granularity & Metric Switchers */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex p-0.5 rounded-xl bg-[#F5F7FB] border border-slate-200/80 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setChartView('monthly')}
                className={`px-2.5 py-1.5 rounded-lg transition ${
                  chartView === 'monthly'
                    ? 'bg-white text-[#123B72] shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Mensal
              </button>
              <button
                type="button"
                onClick={() => setChartView('sessions')}
                className={`px-2.5 py-1.5 rounded-lg transition ${
                  chartView === 'sessions'
                    ? 'bg-white text-[#123B72] shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Por Chamada
              </button>
            </div>

            <div className="inline-flex p-0.5 rounded-xl bg-[#F5F7FB] border border-slate-200/80 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setMetricMode('rate')}
                className={`px-2.5 py-1.5 rounded-lg transition ${
                  metricMode === 'rate'
                    ? 'bg-[#123B72] text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Taxa (%)
              </button>
              <button
                type="button"
                onClick={() => setMetricMode('counts')}
                className={`px-2.5 py-1.5 rounded-lg transition ${
                  metricMode === 'counts'
                    ? 'bg-[#123B72] text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Presenças / Faltas
              </button>
            </div>
          </div>
        </div>

        {/* Real Summary Pills Strip */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
          <div className="rounded-xl bg-[#F5F7FB] border border-slate-200/60 px-3 py-2.5">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Frequência Global
            </span>
            <span
              className={`text-base sm:text-lg font-extrabold font-['Poppins'] ${
                kpis.totalAttendanceRecords === 0
                  ? 'text-slate-400'
                  : meetsGoal
                  ? 'text-[#16A36A]'
                  : 'text-[#DC4545]'
              }`}
            >
              {kpis.overallAttendanceRate ?? 0}%
            </span>
          </div>
          <div className="rounded-xl bg-[#F5F7FB] border border-slate-200/60 px-3 py-2.5">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Presenças Válidas
            </span>
            <span className="text-base sm:text-lg font-extrabold text-[#14213D] font-['Poppins']">
              {kpis.presentAttendanceRecords ?? 0}
            </span>
          </div>
          <div className="rounded-xl bg-[#F5F7FB] border border-slate-200/60 px-3 py-2.5">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Ausências
            </span>
            <span className="text-base sm:text-lg font-extrabold text-[#DC4545] font-['Poppins']">
              {kpis.absentAttendanceRecords ?? 0}
            </span>
          </div>
        </div>

        {/* Chart Body or Clean Real Empty State */}
        {!hasRealChartData ? (
          <div className="h-64 w-full rounded-2xl border border-dashed border-slate-200 bg-[#F5F7FB]/60 flex flex-col items-center justify-center text-center px-4 space-y-2.5">
            <div className="w-11 h-11 rounded-2xl bg-white border border-slate-200/80 text-[#2563EB] flex items-center justify-center shadow-sm">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div className="max-w-sm space-y-1">
              <p className="text-xs font-bold text-[#14213D] font-['Poppins']">
                Sem dados de chamadas fechadas ainda
              </p>
              <p className="text-[11px] text-[#64748B] leading-relaxed">
                O gráfico é alimentado exclusivamente por presenças reais. Assim que professores ou delegados fecharem chamadas letivas, a curva de evolução e a meta mínima de <strong>{minRate}%</strong> serão exibidas aqui.
              </p>
            </div>
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={activeSeries}
                margin={{ top: 14, right: 16, left: -12, bottom: 4 }}
              >
                <defs>
                  <linearGradient id="colorPresencaPremium" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#51427F" stopOpacity={0.34} />
                    <stop offset="65%" stopColor="#51427F" stopOpacity={0.08} />
                    <stop offset="100%" stopColor="#51427F" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey={xKey}
                  stroke="#94a3b8"
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={{ stroke: '#e2e8f0' }}
                  tickLine={false}
                />
                {metricMode === 'rate' ? (
                  <YAxis
                    domain={[0, 100]}
                    stroke="#94a3b8"
                    tick={{ fill: '#64748B', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    unit="%"
                  />
                ) : (
                  <YAxis
                    allowDecimals={false}
                    stroke="#94a3b8"
                    tick={{ fill: '#64748B', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                )}
                <Tooltip
                  cursor={{ stroke: '#94a3b8', strokeDasharray: '4 4' }}
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const item = payload[0].payload;
                    const rate = item.taxaPresenca ?? 0;
                    const ok = rate >= minRate;
                    return (
                      <div className="bg-[#14213D]/95 backdrop-blur-md text-white rounded-2xl p-3 shadow-2xl border border-white/15 text-xs space-y-1.5 min-w-[190px]">
                        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-1.5">
                          <span className="font-bold font-['Poppins'] truncate">
                            {chartView === 'sessions'
                              ? item.subjectName || item.label
                              : item.month}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              ok
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-rose-500/20 text-rose-300'
                            }`}
                          >
                            {rate}%
                          </span>
                        </div>
                        {chartView === 'sessions' && (
                          <p className="text-[11px] text-slate-300">
                            {item.className} • {item.code}
                          </p>
                        )}
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-300">Presentes:</span>
                          <span className="font-bold text-emerald-300">{item.presentes ?? 0}</span>
                        </div>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-300">Ausentes:</span>
                          <span className="font-bold text-rose-300">{item.ausentes ?? 0}</span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] pt-1 border-t border-white/10">
                          <span className="text-slate-400">Meta configurada:</span>
                          <span className="font-semibold text-amber-300">{minRate}%</span>
                        </div>
                      </div>
                    );
                  }}
                />
                {metricMode === 'rate' ? (
                  <>
                    <ReferenceLine
                      y={minRate}
                      stroke="#EBAA35"
                      strokeDasharray="6 4"
                      strokeWidth={2}
                      label={{
                        value: `Meta ${minRate}%`,
                        position: 'insideTopRight',
                        fill: '#B45309',
                        fontSize: 11,
                        fontWeight: 700,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="taxaPresenca"
                      name="Taxa de Presença"
                      stroke="#51427F"
                      strokeWidth={3}
                      fillOpacity={1}
                      fill="url(#colorPresencaPremium)"
                      dot={{
                        r: 4,
                        fill: '#51427F',
                        stroke: '#FFFFFF',
                        strokeWidth: 2,
                      }}
                      activeDot={{
                        r: 6,
                        fill: '#211E46',
                        stroke: '#FFFFFF',
                        strokeWidth: 2,
                      }}
                    />
                  </>
                ) : (
                  <>
                    <Bar
                      dataKey="presentes"
                      name="Presenças"
                      fill="#12AAA5"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={36}
                    />
                    <Bar
                      dataKey="ausentes"
                      name="Ausências"
                      fill="#C51B83"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={36}
                    />
                  </>
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
};
