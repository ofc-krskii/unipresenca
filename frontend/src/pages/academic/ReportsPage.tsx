import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import {
  FileText,
  FileSpreadsheet,
  BarChart3,
  CheckCircle2,
  XCircle,
  Eye,
  Lock,
  Calendar,
  Users,
  Smartphone,
  ShieldAlert,
} from 'lucide-react';
import { exportInstitutionalPDF, exportToExcel } from '../../utils/export';
import { ResponsiveTable } from '../../components/common/ResponsiveTable';
import { Modal } from '../../components/common/Modal';
import { useAuth } from '../../context/AuthContext';

export const ReportsPage: React.FC = () => {
  const { user } = useAuth();
  const [closedLists, setClosedLists] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [minRate, setMinRate] = useState<number>(75);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedClassId, setSelectedClassId] = useState<string>('ALL');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('ALL');
  const [dateFilter, setDateFilter] = useState<'ALL' | '7DAYS' | '30DAYS'>('ALL');
  const [search, setSearch] = useState<string>('');

  // Modal: Read-Only Details (No Edit)
  const [selectedListForDetails, setSelectedListForDetails] = useState<any | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [listsData, classesData, subjectsData, settingsData] = await Promise.all([
        api.getCoordinatorClosedLists().catch(() => []),
        api.getClasses().catch(() => []),
        api.getSubjects().catch(() => []),
        api.getDepartmentSettings().catch(() => null),
      ]);
      setClosedLists(listsData || []);
      setClasses(classesData || []);
      setSubjects(subjectsData || []);
      if (settingsData?.minAttendanceRate) {
        setMinRate(Number(settingsData.minAttendanceRate));
      }
    } catch (err) {
      console.error('Erro ao carregar listas fechadas:', err);
    } finally {
      setLoading(false);
    }
  };

  // Filtered Closed Lists
  const filteredLists = closedLists.filter((l) => {
    if (selectedClassId !== 'ALL' && l.classId !== selectedClassId) return false;
    if (selectedSubjectId !== 'ALL' && l.subjectId !== selectedSubjectId) return false;

    if (dateFilter !== 'ALL') {
      const listDate = new Date(l.date || l.createdAt);
      const now = new Date();
      const diffDays = (now.getTime() - listDate.getTime()) / (1000 * 3600 * 24);
      if (dateFilter === '7DAYS' && diffDays > 7) return false;
      if (dateFilter === '30DAYS' && diffDays > 30) return false;
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      const codeMatch = l.code?.toLowerCase().includes(q);
      const topicMatch = l.topic?.toLowerCase().includes(q);
      const profMatch = l.professor?.name?.toLowerCase().includes(q);
      const classNameMatch = l.class?.name?.toLowerCase().includes(q);
      const subjNameMatch = l.subject?.name?.toLowerCase().includes(q);
      const roomMatch = l.room?.toLowerCase().includes(q);
      return codeMatch || topicMatch || profMatch || classNameMatch || subjNameMatch || roomMatch;
    }

    return true;
  });

  // KPI Calculations based on filtered closed lists
  const totalClosedLists = filteredLists.length;
  const totalEnrolledAcrossLists = filteredLists.reduce(
    (acc, l) => acc + (l.totalStudents || l.records?.length || 0),
    0,
  );
  const totalPresentAcrossLists = filteredLists.reduce(
    (acc, l) => acc + (l.presentStudents || 0),
    0,
  );
  const totalAbsentAcrossLists = filteredLists.reduce(
    (acc, l) => acc + (l.absentStudents || 0),
    0,
  );
  const overallAttendanceRate =
    totalEnrolledAcrossLists > 0
      ? Math.round((totalPresentAcrossLists / totalEnrolledAcrossLists) * 100)
      : 0;

  const totalDigitalSignatures = filteredLists.reduce(
    (acc, l) => acc + (l.digitalCount || 0),
    0,
  );

  // Global Export Handlers
  const handleExportAllPDF = () => {
    const selectedClassObj =
      selectedClassId !== 'ALL' ? classes.find((c) => c.id === selectedClassId) : null;
    const uniqueClassNames = Array.from(
      new Set(filteredLists.map((l) => l.class?.name).filter(Boolean)),
    );
    const singleClassName = uniqueClassNames.length === 1 ? uniqueClassNames[0] : null;
    const scopeLabel = selectedClassObj
      ? selectedClassObj.name
      : 'Todas as turmas';

    const headers = singleClassName
      ? [
          'Código',
          'Cadeira',
          'Docente',
          'Data da Aula',
          'Fecho',
          'Presentes / Total',
          'Taxa',
          'Tema Lecionado',
        ]
      : [
          'Código',
          'Turma',
          'Cadeira',
          'Docente',
          'Data da Aula',
          'Fecho',
          'Presentes / Total',
          'Taxa',
          'Tema Lecionado',
        ];

    const rows = filteredLists.map((l) => {
      const dateStr = new Date(l.date).toLocaleDateString('pt-PT');
      const closeStr = l.closedAt
        ? new Date(l.closedAt).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })
        : 'Encerrada';
      const ratioStr = `${l.presentStudents || 0} / ${l.totalStudents || 0}`;
      const rateStr = `${l.attendancePercentage || 0}%`;
      const topicStr = l.topic || 'Não especificado';

      if (singleClassName) {
        return [
          l.code,
          l.subject?.name || 'N/A',
          l.professor?.name || 'N/A',
          dateStr,
          closeStr,
          ratioStr,
          rateStr,
          topicStr,
        ];
      }

      return [
        l.code,
        l.class?.name || 'N/A',
        l.subject?.name || 'N/A',
        l.professor?.name || 'N/A',
        dateStr,
        closeStr,
        ratioStr,
        rateStr,
        topicStr,
      ];
    });

    const periodLabel =
      dateFilter === '7DAYS'
        ? 'Últimos 7 dias'
        : dateFilter === '30DAYS'
        ? 'Últimos 30 dias'
        : undefined;

    exportInstitutionalPDF({
      documentType: 'RELATÓRIO OFICIAL',
      title: 'Listas de Presença Fechadas',
      unit: 'COORDENAÇÃO ACADÉMICA',
      institution: user?.department?.institution,
      period: periodLabel,
      indicators: [
        {
          label: 'Listas Fechadas',
          value: String(filteredLists.length).padStart(2, '0'),
        },
        {
          label: 'Assiduidade Média Informada',
          value: `${overallAttendanceRate}%`,
          tone:
            overallAttendanceRate >= minRate
              ? 'success'
              : overallAttendanceRate >= 50
              ? 'warning'
              : 'danger',
        },
        {
          label: 'Âmbito do Relatório',
          value: scopeLabel.toUpperCase(),
        },
      ],
      sectionTitle: 'Registo das listas',
      headers,
      rows,
      columnConfigs: singleClassName
        ? {
            0: { bold: true, align: 'left' },
            1: { bold: true, align: 'left' },
            3: { align: 'center' },
            4: { align: 'center' },
            5: { align: 'center' },
            6: { bold: true, align: 'center' },
          }
        : {
            0: { bold: true, align: 'left' },
            2: { bold: true, align: 'left' },
            4: { align: 'center' },
            5: { align: 'center' },
            6: { align: 'center' },
            7: { bold: true, align: 'center' },
          },
      note: singleClassName
        ? `Turma comum a todos os registos: ${singleClassName}. Os valores de presença e as taxas foram transcritos conforme registados na plataforma.`
        : 'Os valores de presença e as taxas foram transcritos conforme registados nas listas fechadas da coordenação.',
      fileName: `Listas_Fechadas_Coordenacao_${new Date().toISOString().split('T')[0]}`,
      orientation: 'landscape',
    });
  };

  const handleExportAllExcel = () => {
    const data = filteredLists.map((l) => ({
      Código: l.code,
      Turma: l.class?.name || 'N/A',
      CódigoTurma: l.class?.code || '',
      Cadeira: l.subject?.name || 'N/A',
      Docente: l.professor?.name || 'N/A',
      DataAula: new Date(l.date).toLocaleDateString('pt-PT'),
      HorarioFecho: l.closedAt ? new Date(l.closedAt).toLocaleString('pt-PT') : 'Encerrada',
      TipoSessao: l.sessionType || 'TEORICA',
      Sala: l.room || 'N/A',
      Presentes: l.presentStudents || 0,
      Faltas: l.absentStudents || 0,
      TotalAlunos: l.totalStudents || 0,
      TaxaAssiduidade: `${l.attendancePercentage || 0}%`,
      TemaLecionado: l.topic || 'N/A',
      Estado: 'FECHADA E HOMOLOGADA',
    }));

    exportToExcel(
      data,
      `Listas_Fechadas_Coordenacao_${new Date().toISOString().split('T')[0]}`,
      'Listas Fechadas',
    );
  };

  // Single List Export Handlers
  const handleExportSingleListPDF = (list: any) => {
    const headers = [
      'Nº Estudante',
      'Nome Completo',
      'Situação',
      'Nota',
      'Método de Assinatura',
      'Hora da Assinatura',
      'IP / Dispositivo',
    ];

    const records = list.records || [];
    const rows = records.map((r: any) => {
      let methodText = 'Não assinou';
      if (r.signatureMethod === 'DIGITAL_STUDENT') methodText = 'Digital (Estudante)';
      else if (r.signatureMethod === 'QR_STUDENT') methodText = 'QR Code (Estudante)';
      else if (r.signatureMethod === 'MANUAL_PROFESSOR') methodText = 'Manual (Professor)';
      else if (r.signatureMethod === 'MANUAL_DELEGATE') methodText = 'Manual (Delegado)';
      else if (r.signatureMethod) methodText = r.signatureMethod;

      const scoreText =
        r.score !== null && r.score !== undefined ? (r.score > 0 ? `+${r.score}` : `${r.score}`) : '—';

      return [
        r.student?.codeNumber || 'N/A',
        r.student?.name || 'Estudante',
        r.status === 'PRESENT'
          ? 'PRESENTE'
          : r.status === 'JUSTIFIED'
          ? 'JUSTIFICADO'
          : 'AUSENTE',
        scoreText,
        methodText,
        r.signedAt ? new Date(r.signedAt).toLocaleTimeString('pt-PT') : '—',
        r.ipAddress || '—',
      ];
    });

    exportInstitutionalPDF({
      documentType: 'FOLHA DE PRESENÇA',
      title: `Folha de Presença Homologada — ${list.code}`,
      subtitle: `${list.subject?.name || ''} • ${list.class?.name || ''}`,
      unit: 'COORDENAÇÃO ACADÉMICA',
      institution: user?.department?.institution,
      indicators: [
        {
          label: 'Presentes',
          value: String(list.presentStudents ?? 0).padStart(2, '0'),
          tone: 'success',
        },
        {
          label: 'Ausências',
          value: String(list.absentStudents ?? 0).padStart(2, '0'),
          tone: (list.absentStudents ?? 0) > 0 ? 'danger' : 'default',
        },
        {
          label: 'Total de Alunos',
          value: String(list.totalStudents ?? records.length).padStart(2, '0'),
        },
        {
          label: 'Taxa de Assiduidade',
          value: `${list.attendancePercentage ?? 0}%`,
        },
      ],
      metadata: [
        { label: 'Turma', value: `${list.class?.name || 'N/A'}${list.class?.code ? ` (${list.class.code})` : ''}` },
        { label: 'Cadeira', value: list.subject?.name || 'N/A' },
        { label: 'Docente', value: list.professor?.name || 'N/A' },
        { label: 'Data da Aula', value: new Date(list.date).toLocaleDateString('pt-PT') },
        { label: 'Tema Lecionado', value: list.topic || 'Não especificado' },
      ],
      sectionTitle: 'Registo nominal de presenças',
      headers,
      rows,
      columnConfigs: {
        0: { bold: true, align: 'left' },
        2: { align: 'center' },
        3: { align: 'center' },
        5: { align: 'center' },
      },
      fileName: `Folha_Presenca_${list.code}`,
      orientation: 'landscape',
    });
  };

  const handleExportSingleListExcel = (list: any) => {
    const records = list.records || [];
    const data = records.map((r: any) => ({
      Lista: list.code,
      Turma: list.class?.name || '',
      Cadeira: list.subject?.name || '',
      Docente: list.professor?.name || '',
      DataAula: new Date(list.date).toLocaleDateString('pt-PT'),
      'Nº Estudante': r.student?.codeNumber || 'N/A',
      'Nome do Estudante': r.student?.name || '',
      Situação:
        r.status === 'PRESENT'
          ? 'PRESENTE'
          : r.status === 'JUSTIFIED'
          ? 'JUSTIFICADO'
          : 'AUSENTE',
      Nota:
        r.score !== null && r.score !== undefined ? (r.score > 0 ? `+${r.score}` : `${r.score}`) : '—',
      'Método Assinatura': r.signatureMethod || 'Nenhum',
      'Hora Assinatura': r.signedAt ? new Date(r.signedAt).toLocaleString('pt-PT') : '—',
      'Endereço IP': r.ipAddress || '—',
      'Dispositivo / Agente': r.userAgent || '—',
      Observação: r.correctionReason || '',
    }));

    exportToExcel(data, `Folha_Presenca_${list.code}`, 'Presenças');
  };

  return (
    <div className="space-y-5 font-['Inter']">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 font-['Poppins'] flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-blue-600" />
            Relatórios e Auditoria
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Consulta exclusiva das listas de presença fechadas e homologadas de todas as turmas sob coordenação.
          </p>
        </div>

        {/* ONLY Export Buttons in Header */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={handleExportAllPDF}
            disabled={filteredLists.length === 0}
            className="px-3.5 py-2 text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 disabled:opacity-50 border border-rose-200 rounded-xl shadow-sm flex items-center gap-1.5 transition"
            title="Exportar todas as listas fechadas em PDF"
            aria-label="Exportar PDF"
          >
            <FileText className="w-4 h-4 text-rose-600" />
            <span>PDF</span>
          </button>

          <button
            onClick={handleExportAllExcel}
            disabled={filteredLists.length === 0}
            className="px-3.5 py-2 text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 border border-emerald-200 rounded-xl shadow-sm flex items-center gap-1.5 transition"
            title="Exportar todas as listas fechadas em Excel"
            aria-label="Exportar Excel"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Excel</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Listas Fechadas</span>
            <span className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg">
              <Lock className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-xl font-bold text-slate-900 mt-1.5 font-['Poppins']">
            {totalClosedLists}
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5">Sessões homologadas e arquivadas</p>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Taxa Média de Assiduidade</span>
            <span className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
              <BarChart3 className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-xl font-bold text-slate-900 mt-1.5 font-['Poppins']">
            {overallAttendanceRate}%
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5">Mínimo regulamentar: {minRate}%</p>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Presenças vs Faltas</span>
            <span className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
              <Users className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-lg font-bold text-slate-900 mt-1.5 font-['Poppins']">
            <span className="text-emerald-600">{totalPresentAcrossLists}</span> /{' '}
            <span className="text-rose-600">{totalAbsentAcrossLists}</span>
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5">Total de {totalEnrolledAcrossLists} registos</p>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Assinaturas Digitais</span>
            <span className="p-1.5 bg-purple-50 text-purple-600 rounded-lg">
              <Smartphone className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-xl font-bold text-purple-700 mt-1.5 font-['Poppins']">
            {totalDigitalSignatures}
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5">Validadas via PWA / Mobile</p>
        </div>
      </div>

      {/* Main Responsive Table: Closed Attendance Lists */}
      <ResponsiveTable
        data={filteredLists}
        keyExtractor={(l) => l.id}
        loading={loading}
        title={
          <span className="inline-flex items-center gap-2">
            <Lock className="w-4 h-4 text-emerald-600" />
            <span>Listas de Presença Fechadas</span>
          </span>
        }
        subtitle="Arquivo homologado das turmas do coordenador."
        searchable
        searchPlaceholder="Pesquisar por código da lista, docente, turma, cadeira ou sala..."
        searchValue={search}
        onSearchChange={setSearch}
        activeFilterCount={
          (selectedClassId !== 'ALL' ? 1 : 0) +
          (selectedSubjectId !== 'ALL' ? 1 : 0) +
          (dateFilter !== 'ALL' ? 1 : 0)
        }
        filtersContent={
          <div className="flex flex-col md:flex-row md:flex-wrap items-stretch md:items-center gap-2">
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              aria-label="Filtrar por turma"
              className="px-2.5 py-2 md:py-1.5 text-xs bg-white md:bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">Todas as Turmas</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>

            <select
              value={selectedSubjectId}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              aria-label="Filtrar por cadeira"
              className="px-2.5 py-2 md:py-1.5 text-xs bg-white md:bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">Todas as Cadeiras</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as any)}
              aria-label="Filtrar por período"
              className="px-2.5 py-2 md:py-1.5 text-xs bg-white md:bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">Todo o Histórico</option>
              <option value="7DAYS">Últimos 7 dias</option>
              <option value="30DAYS">Últimos 30 dias</option>
            </select>
          </div>
        }
        itemLabelSingular="lista"
        itemLabelPlural="listas"
        defaultPageSize={10}
        emptyIcon={<Lock className="w-6 h-6 text-slate-300" />}
        emptyTitle="Nenhuma lista fechada encontrada"
        emptyMessage="Não existem registos arquivados correspondentes aos filtros selecionados."
        mobileCardHeader={(l) => ({
          title: `${l.subject?.name || 'Cadeira N/A'} — ${l.class?.name || 'Turma N/A'}`,
          subtitle: `${l.code} • ${l.sessionType || 'TEÓRICA'} • ${l.class?.code || ''}`,
          badge: (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <Lock className="w-3 h-3 text-emerald-600" />
              Fechada
            </span>
          ),
        })}
        columns={[
          {
            key: 'code',
            header: 'Código',
            priority: 'hidden',
            headerClassName: 'w-36',
            cellClassName: 'whitespace-nowrap',
            render: (l) => (
              <>
                <span className="font-mono font-bold text-blue-700 block text-xs">{l.code}</span>
                <span className="text-[10px] uppercase font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded inline-block mt-0.5">
                  {l.sessionType || 'TEÓRICA'}
                </span>
              </>
            ),
          },
          {
            key: 'class',
            header: 'Turma',
            priority: 'hidden',
            render: (l) => (
              <>
                <span className="font-semibold text-slate-900 block text-xs" title={l.class?.name}>
                  {l.class?.name || 'Turma N/A'}
                </span>
                <span className="text-[11px] text-slate-400 font-mono mt-0.5 block">
                  {l.class?.code} • {l.class?.shift || 'DIURNO'}
                </span>
              </>
            ),
          },
          {
            key: 'subject',
            header: 'Cadeira',
            priority: 'hidden',
            render: (l) => (
              <>
                <span className="font-semibold text-slate-800 block text-xs" title={l.subject?.name}>
                  {l.subject?.name || 'Cadeira N/A'}
                </span>
                <span className="text-[11px] text-slate-400 font-mono mt-0.5 block">
                  {l.subject?.code}
                </span>
              </>
            ),
          },
          {
            key: 'professor',
            header: 'Docente',
            mobileLabel: 'Docente',
            mobileRender: (l) => (
              <div className="text-right">
                <span className="text-slate-900 font-medium block text-xs">
                  {l.professor?.name || 'Docente'}
                </span>
                {l.delegate && (
                  <span className="text-[10px] text-purple-600 block">
                    Delegado: {l.delegate.name}
                  </span>
                )}
              </div>
            ),
            render: (l) => (
              <>
                <span className="text-slate-900 font-medium block text-xs" title={l.professor?.name}>
                  {l.professor?.name || 'Docente'}
                </span>
                {l.delegate && (
                  <span className="text-[10px] text-purple-600 block mt-0.5">
                    Delegado: {l.delegate.name}
                  </span>
                )}
              </>
            ),
          },
          {
            key: 'date',
            header: 'Data / Fecho',
            headerClassName: 'w-36 whitespace-nowrap',
            cellClassName: 'whitespace-nowrap',
            mobileLabel: 'Data / Fecho',
            mobileRender: (l) => (
              <span>
                {new Date(l.date).toLocaleDateString('pt-PT')}
                {l.closedAt
                  ? ` às ${new Date(l.closedAt).toLocaleTimeString('pt-PT', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}`
                  : ''}
              </span>
            ),
            render: (l) => (
              <>
                <div className="flex items-center gap-1.5 text-slate-700 font-medium text-xs">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  {new Date(l.date).toLocaleDateString('pt-PT')}
                </div>
                <span className="text-[11px] text-slate-400 block mt-0.5">
                  {l.closedAt
                    ? `Fechada às ${new Date(l.closedAt).toLocaleTimeString('pt-PT', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}`
                    : 'Fechada'}
                </span>
              </>
            ),
          },
          {
            key: 'status',
            header: 'Estado',
            align: 'center',
            headerClassName: 'w-28',
            cellClassName: 'whitespace-nowrap',
            priority: 'hidden',
            render: () => (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <Lock className="w-3 h-3 text-emerald-600" />
                Fechada
              </span>
            ),
          },
          {
            key: 'actions',
            header: 'Ações',
            align: 'right',
            headerClassName: 'w-32',
            cellClassName: 'whitespace-nowrap',
            mobileRole: 'actions',
            render: (l) => (
              <div className="flex flex-wrap items-center justify-end gap-1.5">
                <button
                  onClick={() => setSelectedListForDetails(l)}
                  className="px-2.5 py-1.5 md:p-1.5 text-xs text-slate-600 hover:text-blue-600 hover:bg-blue-50 border border-slate-200 rounded-lg transition inline-flex items-center gap-1"
                  title="Ver detalhes da lista e discentes"
                  aria-label="Ver detalhes"
                >
                  <Eye className="w-4 h-4" />
                  <span className="md:hidden font-medium">Detalhes</span>
                </button>

                <button
                  onClick={() => handleExportSingleListPDF(l)}
                  className="px-2.5 py-1.5 md:p-1.5 text-xs text-slate-600 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 rounded-lg transition inline-flex items-center gap-1"
                  title="Exportar folha em PDF"
                  aria-label="Exportar PDF"
                >
                  <FileText className="w-4 h-4 text-rose-600" />
                  <span className="md:hidden font-medium">PDF</span>
                </button>

                <button
                  onClick={() => handleExportSingleListExcel(l)}
                  className="px-2.5 py-1.5 md:p-1.5 text-xs text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 border border-slate-200 rounded-lg transition inline-flex items-center gap-1"
                  title="Exportar folha em Excel"
                  aria-label="Exportar Excel"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                  <span className="md:hidden font-medium">Excel</span>
                </button>
              </div>
            ),
          },
        ]}
      />

      {/* ================= MODAL: DETALHES DA FOLHA DE PRESENÇA (SEM EDIÇÃO) ================= */}
      {selectedListForDetails && (
        <Modal className="bg-slate-900/50 backdrop-blur-sm p-3 sm:p-4">
          <div className="bg-white rounded-3xl p-5 sm:p-6 max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-emerald-50 text-emerald-700 rounded-xl">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 font-['Poppins'] flex items-center gap-2">
                    Folha de Presença — {selectedListForDetails.code}
                    <span className="text-xs bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-sans font-semibold">
                      Fechada & Homologada
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    Turma: {selectedListForDetails.class?.name} ({selectedListForDetails.class?.code}) • Cadeira: {selectedListForDetails.subject?.name}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedListForDetails(null)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100 transition"
              >
                ✕
              </button>
            </div>

            {/* Read-Only Banner */}
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <div className="text-xs text-amber-900 leading-relaxed">
                <p className="font-semibold">Lista Fechada — Modo Exclusivo de Leitura</p>
                <p className="text-[11px] text-amber-800 mt-0.5">
                  Esta lista foi homologada em {selectedListForDetails.closedAt ? new Date(selectedListForDetails.closedAt).toLocaleString('pt-PT') : 'sessão anterior'}. Em conformidade com o regulamento académico, os registos são definitivos e não permitem edição nesta tela.
                </p>
              </div>
            </div>

            {/* List Details Info Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs bg-slate-50 p-3 rounded-2xl border border-slate-200">
              <div>
                <span className="text-slate-400 block text-[10px]">Docente Responsável:</span>
                <span className="font-semibold text-slate-800">
                  {selectedListForDetails.professor?.name || 'Docente'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Data da Sessão:</span>
                <span className="font-semibold text-slate-800">
                  {new Date(selectedListForDetails.date).toLocaleDateString('pt-PT')}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Sala / Espaço:</span>
                <span className="font-semibold text-slate-800">
                  {selectedListForDetails.room || 'Não indicada'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Assiduidade Final:</span>
                <span className="font-bold text-emerald-700">
                  {selectedListForDetails.attendancePercentage || 0}% ({selectedListForDetails.presentStudents || 0}/{selectedListForDetails.totalStudents || 0})
                </span>
              </div>
              <div className="col-span-2 sm:col-span-4 pt-1 border-t border-slate-200/60">
                <span className="text-slate-400 block text-[10px]">Tema / Sumário Lecionado:</span>
                <span className="text-slate-800 font-medium">
                  {selectedListForDetails.topic || 'Não preenchido'}
                </span>
              </div>
            </div>

            {/* Students Attendance Responsive Table (NO EDIT) */}
            <ResponsiveTable
              data={selectedListForDetails.records || []}
              keyExtractor={(r: any) => r.id}
              fillHeight
              stickyHeader
              enablePagination={false}
              searchable
              searchPlaceholder="Pesquisar estudante ou nº..."
              searchPredicate={(r: any, q) =>
                (r.student?.name && r.student.name.toLowerCase().includes(q)) ||
                (r.student?.codeNumber && r.student.codeNumber.toLowerCase().includes(q))
              }
              itemLabelSingular="estudante"
              itemLabelPlural="estudantes"
              mobileCardHeader={(r: any) => ({
                title: r.student?.name || 'Estudante',
                subtitle: `Nº ${r.student?.codeNumber || 'N/A'}`,
                badge:
                  r.status === 'PRESENT' ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      Presente
                    </span>
                  ) : r.status === 'JUSTIFIED' ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                      Justificado
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                      <XCircle className="w-3 h-3 text-rose-600" />
                      Ausente
                    </span>
                  ),
              })}
              columns={[
                {
                  key: 'codeNumber',
                  header: 'Nº Estudante',
                  priority: 'hidden',
                  cellClassName: 'font-mono font-semibold text-slate-700',
                  render: (r: any) => r.student?.codeNumber || 'N/A',
                },
                {
                  key: 'name',
                  header: 'Nome do Estudante',
                  priority: 'hidden',
                  cellClassName: 'font-medium text-slate-900',
                  render: (r: any) => r.student?.name,
                },
                {
                  key: 'status',
                  header: 'Situação',
                  priority: 'hidden',
                  render: (r: any) =>
                    r.status === 'PRESENT' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        Presente
                      </span>
                    ) : r.status === 'JUSTIFIED' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                        Justificado
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                        <XCircle className="w-3 h-3 text-rose-600" />
                        Ausente
                      </span>
                    ),
                },
                {
                  key: 'score',
                  header: 'Nota',
                  mobileLabel: 'Nota',
                  render: (r: any) =>
                    r.score !== null && r.score !== undefined ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                        {r.score > 0 ? `+${r.score}` : r.score}
                      </span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    ),
                },
                {
                  key: 'signature',
                  header: 'Assinatura',
                  priority: 'secondary',
                  mobileLabel: 'Método de Assinatura',
                  render: (r: any) =>
                    r.signatureMethod === 'DIGITAL_STUDENT' ? (
                      <span className="inline-flex items-center gap-1 text-[11px] text-purple-700 font-semibold bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                        <Smartphone className="w-3 h-3 text-purple-600" />
                        Digital (Estudante)
                      </span>
                    ) : r.signatureMethod === 'QR_STUDENT' ? (
                      <span className="inline-flex items-center gap-1 text-[11px] text-blue-700 font-semibold bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                        <Smartphone className="w-3 h-3 text-blue-600" />
                        QR Code (Estudante)
                      </span>
                    ) : r.signatureMethod ? (
                      <span className="text-[11px] text-slate-600 font-mono">{r.signatureMethod}</span>
                    ) : (
                      <span className="text-slate-400 italic text-[11px]">Sem assinatura</span>
                    ),
                },
                {
                  key: 'signedAt',
                  header: 'Hora da Assinatura',
                  priority: 'secondary',
                  mobileLabel: 'Hora da Assinatura',
                  cellClassName: 'font-mono text-[11px] text-slate-600',
                  render: (r: any) =>
                    r.signedAt ? new Date(r.signedAt).toLocaleTimeString('pt-PT') : '—',
                },
                {
                  key: 'ipAddress',
                  header: 'IP / Dispositivo',
                  priority: 'secondary',
                  mobileLabel: 'IP / Dispositivo',
                  cellClassName: 'font-mono text-[10px] text-slate-500 max-w-xs truncate',
                  render: (r: any) => (r.ipAddress ? `${r.ipAddress}` : '—'),
                },
              ]}
            />

            {/* Modal Actions (ONLY Exportação e Fechar) */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <span className="text-xs text-slate-400">
                Total de inscritos na folha: {(selectedListForDetails.records || []).length} estudantes
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleExportSingleListPDF(selectedListForDetails)}
                  className="px-3.5 py-2 text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 rounded-xl flex items-center gap-1.5 transition"
                >
                  <FileText className="w-4 h-4 text-rose-600" />
                  Exportar PDF
                </button>

                <button
                  type="button"
                  onClick={() => handleExportSingleListExcel(selectedListForDetails)}
                  className="px-3.5 py-2 text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 rounded-xl flex items-center gap-1.5 transition"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                  Exportar Excel
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedListForDetails(null)}
                  className="px-4 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
