import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { FileText, FileSpreadsheet, Users } from 'lucide-react';
import { exportInstitutionalPDF, exportToExcel } from '../../utils/export';
import { ResponsiveTable } from '../../components/common/ResponsiveTable';
import { useAuth } from '../../context/AuthContext';

export const ProfessorReportsPage: React.FC = () => {
  const { user } = useAuth();
  const [classes, setClasses] = useState<any[]>([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [classStats, setClassStats] = useState<any | null>(null);
  const [studentSearch, setStudentSearch] = useState('');
  const [minRate, setMinRate] = useState(75);
  const [loading, setLoading] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [myCls, settings] = await Promise.all([
        api.getMyClasses(),
        api.getDepartmentSettings().catch(() => null),
      ]);
      if (settings?.minAttendanceRate) {
        setMinRate(Number(settings.minAttendanceRate));
      }
      setClasses(myCls);
      if (myCls.length > 0) {
        setSelectedClassId(myCls[0].id);
        loadStudentStats(myCls[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadStudentStats = async (classId: string) => {
    if (!classId) return;
    setLoadingStudents(true);
    try {
      const res = await api.getProfessorClassStudentStats(classId);
      setClassStats(res);
    } catch (err) {
      console.error(err);
      setClassStats(null);
    } finally {
      setLoadingStudents(false);
    }
  };

  const handleExportPDF = () => {
    const headers = ['Turma', 'Código', 'Semestre', 'Turno', 'Estudantes', 'Taxa Frequência'];
    const rows = classes.map((c) => [
      c.name,
      c.code,
      `${c.semester}º Semestre`,
      c.shift,
      c.studentCount || 0,
      `${c.attendanceRate ?? 0}%`,
    ]);

    const avgRate =
      classes.length > 0
        ? Math.round(classes.reduce((acc, c) => acc + (c.attendanceRate ?? 0), 0) / classes.length)
        : 0;

    exportInstitutionalPDF({
      documentType: 'MAPA DE ASSIDUIDADE',
      title: 'Assiduidade das Turmas do Docente',
      unit: user?.name ? `DOCENTE • ${user.name.toUpperCase()}` : 'CORPO DOCENTE',
      institution: user?.department?.institution,
      indicators: [
        { label: 'Turmas Lecionadas', value: String(classes.length).padStart(2, '0') },
        {
          label: 'Assiduidade Média',
          value: `${avgRate}%`,
          tone: avgRate >= minRate ? 'success' : 'warning',
        },
        { label: 'Mínimo Regulamentar', value: `${minRate}%` },
      ],
      sectionTitle: 'Resumo por turma',
      headers,
      rows,
      columnConfigs: {
        1: { bold: true, align: 'center' },
        2: { align: 'center' },
        3: { align: 'center' },
        4: { align: 'center' },
        5: { bold: true, align: 'center' },
      },
      fileName: 'Relatorio_Turmas_Docente',
      orientation: 'landscape',
    });
  };

  const handleExportExcel = () => {
    const data = classes.map((c) => ({
      Turma: c.name,
      Código: c.code,
      Semestre: c.semester,
      Turno: c.shift,
      Sala: c.room,
      'Total de Estudantes': c.studentCount || 0,
      'Taxa de Assiduidade (%)': c.attendanceRate ?? 0,
    }));
    exportToExcel(data, 'Relatorio_Assiduidade_Docente');
  };

  const handleExportStudentsPDF = () => {
    if (!classStats?.students?.length) return;
    const headers = [
      'Nº Mecanográfico',
      'Estudante',
      'Presenças',
      'Justificadas',
      'Ausências',
      'Total Aulas',
      'Taxa (%)',
      'Nota (+)',
    ];
    const rows = classStats.students.map((s: any) => [
      s.codeNumber || '—',
      s.name,
      s.presentCount,
      s.justifiedCount,
      s.absentCount,
      s.totalLists,
      s.totalLists > 0 ? `${s.attendancePercentage}%` : '—',
      s.totalScore !== 0 ? (s.totalScore > 0 ? `+${s.totalScore}` : `${s.totalScore}`) : '—',
    ]);
    const belowMinCount = classStats.students.filter(
      (s: any) => s.totalLists > 0 && s.attendancePercentage < minRate,
    ).length;

    exportInstitutionalPDF({
      documentType: 'MAPA DE ASSIDUIDADE',
      title: `Assiduidade Individual — ${classStats.className}`,
      subtitle: `Turma ${classStats.classCode} • Mínimo Regulamentar: ${minRate}%`,
      unit: user?.name ? `DOCENTE • ${user.name.toUpperCase()}` : 'CORPO DOCENTE',
      institution: user?.department?.institution,
      indicators: [
        {
          label: 'Estudantes',
          value: String(classStats.students.length).padStart(2, '0'),
        },
        {
          label: 'Chamadas Realizadas',
          value: String(classStats.totalListsCount ?? 0).padStart(2, '0'),
        },
        {
          label: 'Mínimo Regulamentar',
          value: `${minRate}%`,
        },
        {
          label: 'Abaixo do Mínimo',
          value: String(belowMinCount).padStart(2, '0'),
          tone: belowMinCount > 0 ? 'danger' : 'success',
        },
      ],
      sectionTitle: 'Mapa nominal de assiduidade',
      headers,
      rows,
      columnConfigs: {
        0: { bold: true, align: 'left' },
        2: { align: 'center' },
        3: { align: 'center' },
        4: { align: 'center' },
        5: { align: 'center' },
        6: { bold: true, align: 'center' },
        7: { bold: true, align: 'center' },
      },
      fileName: `Assiduidade_Individual_${classStats.classCode}`,
      orientation: 'landscape',
    });
  };

  const handleExportStudentsExcel = () => {
    if (!classStats?.students?.length) return;
    const data = classStats.students.map((s: any) => ({
      Turma: classStats.className,
      'Nº Mecanográfico': s.codeNumber || '—',
      Estudante: s.name,
      'E-mail': s.email,
      Presenças: s.presentCount,
      Justificadas: s.justifiedCount,
      Ausências: s.absentCount,
      'Total Aulas': s.totalLists,
      'Taxa de Frequência (%)': s.totalLists > 0 ? s.attendancePercentage : 0,
      'Nota Acumulada': s.totalScore !== 0 ? (s.totalScore > 0 ? `+${s.totalScore}` : `${s.totalScore}`) : '—',
    }));
    exportToExcel(data, `Assiduidade_Individual_${classStats.classCode}`);
  };

  const filteredStudents = (classStats?.students || []).filter(
    (s: any) =>
      s.name.toLowerCase().includes(studentSearch.toLowerCase()) ||
      (s.codeNumber && s.codeNumber.toLowerCase().includes(studentSearch.toLowerCase())),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 font-['Poppins']">
            Relatórios de Frequência das Minhas Turmas
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Estatísticas agregadas por turma e desempenho individual de presenças e ausências por aluno.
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

      {/* Class Attendance Summary */}
      <ResponsiveTable
        data={classes}
        keyExtractor={(c) => c.id}
        loading={loading}
        title="Resumo de Assiduidade por Turma"
        headerActions={<span className="text-xs text-slate-400">Limite de aprovação: {minRate}%</span>}
        itemLabelSingular="turma"
        itemLabelPlural="turmas"
        enablePagination={classes.length > 10}
        defaultPageSize={10}
        emptyTitle="Nenhuma turma encontrada"
        emptyMessage="Ainda não possui turmas atribuídas para análise."
        mobileCardHeader={(c) => {
          const rate = c.attendanceRate ?? 0;
          const isCompliant = rate >= minRate;
          return {
            title: c.name,
            subtitle: `${c.code} • Turno ${c.shift || '—'}`,
            badge: (
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                  isCompliant
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                }`}
              >
                {isCompliant ? 'Conforme' : 'Abaixo do Limite'}
              </span>
            ),
          };
        }}
        columns={[
          {
            key: 'name',
            header: 'Turma',
            priority: 'hidden',
            cellClassName: 'font-semibold text-slate-900',
            render: (c) => c.name,
          },
          {
            key: 'code',
            header: 'Código',
            priority: 'hidden',
            cellClassName: 'font-mono text-slate-600',
            render: (c) => c.code,
          },
          {
            key: 'shift',
            header: 'Turno',
            priority: 'secondary',
            mobileLabel: 'Turno',
            cellClassName: 'text-slate-600',
            render: (c) => c.shift,
          },
          {
            key: 'students',
            header: 'Alunos',
            mobileLabel: 'Alunos Inscritos',
            cellClassName: 'text-slate-700 font-medium',
            render: (c) => c.studentCount || 0,
          },
          {
            key: 'rate',
            header: 'Taxa de Presença',
            mobileLabel: 'Taxa de Presença',
            render: (c) => {
              const rate = c.attendanceRate ?? 0;
              const isCompliant = rate >= minRate;
              return (
                <div className="flex items-center justify-end md:justify-start space-x-2">
                  <span className="font-bold text-slate-900">{rate}%</span>
                  <div className="w-24 bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isCompliant ? 'bg-emerald-500' : 'bg-rose-500'
                      }`}
                      style={{ width: `${rate}%` }}
                    />
                  </div>
                </div>
              );
            },
          },
          {
            key: 'status',
            header: 'Situação',
            priority: 'hidden',
            render: (c) => {
              const rate = c.attendanceRate ?? 0;
              const isCompliant = rate >= minRate;
              return (
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                    isCompliant
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
                >
                  {isCompliant ? 'Conforme' : 'Abaixo do Limite'}
                </span>
              );
            },
          },
        ]}
      />

      {/* Individual Student Attendance Breakdown */}
      <ResponsiveTable
        data={filteredStudents}
        keyExtractor={(s: any) => s.studentId}
        loading={loadingStudents}
        title={
          <span className="inline-flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-600" />
            <span>Frequência Individual por Estudante</span>
          </span>
        }
        subtitle={
          classStats
            ? `${classStats.totalListsCount} chamada(s) contabilizada(s) em ${classStats.className}`
            : 'Selecione uma turma para consultar os alunos'
        }
        searchable
        searchPlaceholder="Pesquisar aluno..."
        searchValue={studentSearch}
        onSearchChange={setStudentSearch}
        filtersContent={
          <select
            value={selectedClassId}
            onChange={(e) => {
              setSelectedClassId(e.target.value);
              loadStudentStats(e.target.value);
            }}
            aria-label="Selecionar turma"
            className="w-full md:w-auto p-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
          >
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.code})
              </option>
            ))}
          </select>
        }
        headerActions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportStudentsPDF}
              disabled={!classStats?.students?.length}
              className="px-3 py-1.5 text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 rounded-xl flex items-center gap-1 transition disabled:opacity-50"
            >
              <FileText className="w-3.5 h-3.5 text-rose-600" />
              PDF Alunos
            </button>
            <button
              type="button"
              onClick={handleExportStudentsExcel}
              disabled={!classStats?.students?.length}
              className="px-3 py-1.5 text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 rounded-xl flex items-center gap-1 transition disabled:opacity-50"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              Excel Alunos
            </button>
          </div>
        }
        itemLabelSingular="estudante"
        itemLabelPlural="estudantes"
        defaultPageSize={10}
        emptyTitle="Nenhum estudante encontrado"
        emptyMessage="Nenhum estudante encontrado nesta turma para os filtros selecionados."
        mobileCardHeader={(s: any) => {
          const hasLists = s.totalLists > 0;
          const isCompliant = !hasLists || s.attendancePercentage >= minRate;
          return {
            title: s.name,
            subtitle: `Nº ${s.codeNumber || '—'}`,
            badge: !hasLists ? (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600">
                Sem registos
              </span>
            ) : (
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                  isCompliant
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                }`}
              >
                {s.attendancePercentage}% • {isCompliant ? 'Conforme' : 'Abaixo'}
              </span>
            ),
          };
        }}
        columns={[
          {
            key: 'codeNumber',
            header: 'Nº Mecanográfico',
            priority: 'hidden',
            cellClassName: 'font-mono text-slate-600 font-semibold',
            render: (s: any) => s.codeNumber || '—',
          },
          {
            key: 'student',
            header: 'Estudante',
            priority: 'secondary',
            mobileLabel: 'E-mail',
            mobileRender: (s: any) => (
              <span className="text-slate-500 break-all">{s.email}</span>
            ),
            render: (s: any) => (
              <>
                <div className="font-semibold text-slate-900">{s.name}</div>
                <div className="text-[11px] text-slate-400">{s.email}</div>
              </>
            ),
          },
          {
            key: 'present',
            header: 'Presenças',
            align: 'center',
            mobileLabel: 'Presenças',
            render: (s: any) => (
              <span className="inline-flex items-center justify-center min-w-[26px] px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                {s.presentCount}
              </span>
            ),
          },
          {
            key: 'justified',
            header: 'Justificadas',
            align: 'center',
            priority: 'secondary',
            mobileLabel: 'Justificadas',
            render: (s: any) => (
              <span className="inline-flex items-center justify-center min-w-[26px] px-2 py-0.5 rounded-full text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                {s.justifiedCount}
              </span>
            ),
          },
          {
            key: 'absent',
            header: 'Ausências',
            align: 'center',
            mobileLabel: 'Ausências',
            render: (s: any) => (
              <span className="inline-flex items-center justify-center min-w-[26px] px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                {s.absentCount}
              </span>
            ),
          },
          {
            key: 'rate',
            header: 'Taxa (%)',
            priority: 'hidden',
            render: (s: any) => {
              const hasLists = s.totalLists > 0;
              const isCompliant = !hasLists || s.attendancePercentage >= minRate;
              return hasLists ? (
                <div className="flex items-center gap-2">
                  <span
                    className={`font-bold ${
                      isCompliant ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {s.attendancePercentage}%
                  </span>
                  <div className="w-20 bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        isCompliant ? 'bg-emerald-500' : 'bg-rose-500'
                      }`}
                      style={{ width: `${s.attendancePercentage}%` }}
                    />
                  </div>
                </div>
              ) : (
                <span className="text-slate-400">Sem aulas</span>
              );
            },
          },
          {
            key: 'score',
            header: 'Nota (+)',
            align: 'center',
            mobileLabel: 'Nota Acumulada',
            render: (s: any) =>
              s.totalScore !== 0 ? (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                  {s.totalScore > 0 ? `+${s.totalScore}` : s.totalScore}
                </span>
              ) : (
                <span className="text-slate-400">—</span>
              ),
          },
          {
            key: 'status',
            header: 'Situação',
            priority: 'hidden',
            render: (s: any) => {
              const hasLists = s.totalLists > 0;
              const isCompliant = !hasLists || s.attendancePercentage >= minRate;
              return !hasLists ? (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600">
                  Sem registos
                </span>
              ) : (
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                    isCompliant
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
                >
                  {isCompliant ? 'Conforme' : 'Abaixo do Limite'}
                </span>
              );
            },
          },
        ]}
      />
    </div>
  );
};
