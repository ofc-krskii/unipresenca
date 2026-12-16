import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { FileText, FileSpreadsheet, BarChart3, Users, CheckCircle2 } from 'lucide-react';
import { exportInstitutionalPDF, exportToExcel } from '../../utils/export';
import { ResponsiveTable, ResponsiveTableColumn } from '../../components/common/ResponsiveTable';
import { useAuth } from '../../context/AuthContext';

export const DelegateReportsPage: React.FC = () => {
  const { user } = useAuth();
  const [lists, setLists] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OPEN' | 'CLOSED'>('ALL');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getDelegateLists();
      setLists(data);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Não foi possível carregar o histórico de sessões letivas.');
    } finally {
      setLoading(false);
    }
  };

  const handleExportPDF = () => {
    const headers = ['Código', 'Disciplina', 'Turma', 'Data', 'Presentes', 'Total Alunos', 'Taxa %'];
    const rows = lists.map((l) => [
      l.code,
      l.subject?.name || 'N/A',
      l.class?.name || 'N/A',
      new Date(l.date).toLocaleDateString('pt-PT'),
      l.presentStudents || 0,
      l.totalStudents || 0,
      `${l.attendancePercentage || 0}%`,
    ]);

    const totalPres = lists.reduce((acc, l) => acc + (l.presentStudents || 0), 0);
    const totalStud = lists.reduce((acc, l) => acc + (l.totalStudents || 0), 0);
    const avgRate = totalStud > 0 ? Math.round((totalPres / totalStud) * 100) : 0;

    exportInstitutionalPDF({
      documentType: 'RELATÓRIO OFICIAL',
      title: 'Relatório de Presenças da Turma',
      unit: user?.name ? `DELEGADO DE TURMA • ${user.name.toUpperCase()}` : 'DELEGADO DE TURMA',
      institution: user?.department?.institution,
      indicators: [
        { label: 'Sessões Registadas', value: String(lists.length).padStart(2, '0') },
        { label: 'Assiduidade Média', value: `${avgRate}%` },
      ],
      sectionTitle: 'Registo das sessões',
      headers,
      rows,
      columnConfigs: {
        0: { bold: true, align: 'left' },
        3: { align: 'center' },
        4: { align: 'center' },
        5: { align: 'center' },
        6: { bold: true, align: 'center' },
      },
      fileName: 'Relatorio_Turma_Delegado',
      orientation: 'landscape',
    });
  };

  const handleExportExcel = () => {
    const data = lists.map((l) => ({
      Código: l.code,
      Disciplina: l.subject?.name || 'N/A',
      Turma: l.class?.name || 'N/A',
      Data: new Date(l.date).toLocaleDateString('pt-PT'),
      'Presentes': l.presentStudents || 0,
      'Total Alunos': l.totalStudents || 0,
      'Taxa de Presença (%)': l.attendancePercentage || 0,
    }));
    exportToExcel(data, 'Relatorio_Turma_Delegado');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 font-['Poppins']">
            Estatísticas da Minha Turma (Delegado)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Relatórios de assiduidade e histórico de sessões letivas da turma atribuída.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleExportPDF}
            className="px-3.5 py-2 text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 rounded-xl flex items-center gap-1.5 transition"
          >
            <FileText className="w-4 h-4 text-rose-600" />
            Exportar PDF
          </button>
          <button
            onClick={handleExportExcel}
            className="px-3.5 py-2 text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 rounded-xl flex items-center gap-1.5 transition"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            Exportar Excel
          </button>
        </div>
      </div>

      {/* Summary Responsive Table */}
      <ResponsiveTable
        data={lists.filter((l) => statusFilter === 'ALL' || l.status === statusFilter)}
        keyExtractor={(l) => l.id}
        loading={loading}
        error={error}
        onRetry={loadData}
        title="Histórico de Sessões Letivas da Turma"
        searchable
        searchPlaceholder="Pesquisar por código ou disciplina..."
        searchPredicate={(l, q) =>
          (l.code && l.code.toLowerCase().includes(q)) ||
          (l.subject?.name && l.subject.name.toLowerCase().includes(q))
        }
        activeFilterCount={statusFilter !== 'ALL' ? 1 : 0}
        filtersContent={
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {(['ALL', 'OPEN', 'CLOSED'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1.5 rounded-lg font-medium transition ${
                  statusFilter === st
                    ? 'bg-[#123B72] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st === 'ALL' ? 'Todas' : st === 'OPEN' ? 'Abertas' : 'Fechadas'}
              </button>
            ))}
          </div>
        }
        itemLabelSingular="sessão"
        itemLabelPlural="sessões"
        emptyTitle="Sem sessões letivas registadas"
        emptyMessage="Ainda não existem listas de presença associadas à sua turma."
        mobileCardHeader={(l) => ({
          title: l.subject?.name || 'Disciplina',
          subtitle: `${l.code} • ${new Date(l.date).toLocaleDateString('pt-PT')}`,
          badge: (
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                l.status === 'OPEN'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {l.status === 'OPEN' ? 'Aberta' : 'Fechada'}
            </span>
          ),
        })}
        columns={
          [
            {
              key: 'code',
              header: 'Código',
              priority: 'hidden',
              render: (l) => (
                <span className="font-mono font-bold text-blue-700">{l.code}</span>
              ),
            },
            {
              key: 'subject',
              header: 'Disciplina',
              priority: 'hidden',
              render: (l) => (
                <span className="font-semibold text-slate-900">{l.subject?.name}</span>
              ),
            },
            {
              key: 'date',
              header: 'Data',
              priority: 'secondary',
              mobileLabel: 'Data da Sessão',
              render: (l) => (
                <span className="text-slate-600">
                  {new Date(l.date).toLocaleDateString('pt-PT')}
                </span>
              ),
            },
            {
              key: 'present',
              header: 'Presentes',
              mobileLabel: 'Presentes',
              render: (l) => (
                <span className="font-bold text-slate-900">
                  {l.presentStudents || 0} / {l.totalStudents || 0}
                </span>
              ),
            },
            {
              key: 'rate',
              header: 'Taxa de Presença',
              mobileLabel: 'Taxa de Presença',
              render: (l) => (
                <div className="flex items-center justify-end md:justify-start space-x-2">
                  <span className="font-bold text-slate-800">{l.attendancePercentage || 0}%</span>
                  <div className="w-20 bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-blue-600 h-full rounded-full"
                      style={{ width: `${l.attendancePercentage || 0}%` }}
                    />
                  </div>
                </div>
              ),
            },
            {
              key: 'status',
              header: 'Estado',
              priority: 'hidden',
              render: (l) => (
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                    l.status === 'OPEN'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {l.status === 'OPEN' ? 'Aberta' : 'Fechada'}
                </span>
              ),
            },
          ] as ResponsiveTableColumn<any>[]
        }
      />
    </div>
  );
};
