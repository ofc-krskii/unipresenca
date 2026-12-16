import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { AcademicClass } from '../../types';
import {
  Users,
  Search,
  BookOpen,
  Calendar,
  ChevronRight,
  ClipboardList,
  FileSpreadsheet,
  FileType2,
  CheckCircle2,
  Clock,
  Plus,
  ShieldCheck,
  ShieldOff,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import { CreateListModal } from '../../components/attendance/CreateListModal';
import { exportToExcel, exportInstitutionalPDF } from '../../utils/export';
import { ResponsiveTable } from '../../components/common/ResponsiveTable';
import { Modal } from '../../components/common/Modal';
import { useAuth } from '../../context/AuthContext';

export const ProfessorClassesPage: React.FC = () => {
  const { user } = useAuth();
  const [classes, setClasses] = useState<any[]>([]);
  const [selectedClass, setSelectedClass] = useState<any | null>(null);
  const [studentStatsMap, setStudentStatsMap] = useState<Record<string, any>>({});
  const [totalListsCount, setTotalListsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [delegateTargetStudent, setDelegateTargetStudent] = useState<any | null>(null);
  const [canCreateLists, setCanCreateLists] = useState(true);
  const [delegateSaving, setDelegateSaving] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    loadMyClasses();
  }, []);

  const loadMyClasses = async () => {
    try {
      const data = await api.getMyClasses();
      setClasses(data);
      if (data.length > 0 && !selectedClass) {
        loadClassDetails(data[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadClassDetails = async (id: string) => {
    try {
      const [details, statsRes] = await Promise.all([
        api.getClassById(id),
        api.getProfessorClassStudentStats(id).catch(() => null),
      ]);
      setSelectedClass(details);
      if (statsRes?.students) {
        const map: Record<string, any> = {};
        for (const s of statsRes.students) {
          map[s.studentId] = s;
        }
        setStudentStatsMap(map);
        setTotalListsCount(statsRes.totalListsCount || 0);
      } else {
        setStudentStatsMap({});
        setTotalListsCount(0);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleExport = () => {
    if (!classes) return;
    const data = classes.map((c) => ({
      Turma: c.name,
      Código: c.code,
      Semestre: `${c.semester}º Semestre`,
      Turno: c.shift,
      Sala: c.room,
      'Total Estudantes': c.studentCount || 0,
      'Taxa de Frequência': `${c.attendanceRate ?? 0}%`,
    }));
    exportToExcel(data, 'Minhas_Turmas_Professor');
  };

  const handleExportPDF = () => {
    if (!classes || classes.length === 0) return;
    const headers = ['Turma', 'Código', 'Semestre', 'Turno', 'Sala', 'Alunos', 'Frequência'];
    const rows = classes.map((c) => [
      c.name,
      c.code,
      `${c.semester || 1}º Semestre`,
      c.shift,
      c.room,
      c.studentCount || 0,
      `${c.attendanceRate ?? 0}%`,
    ]);
    const totalStudents = classes.reduce((acc, c) => acc + (c.studentCount || 0), 0);

    exportInstitutionalPDF({
      documentType: 'RELATÓRIO OFICIAL',
      title: 'Minhas Turmas Atribuídas',
      unit: user?.name ? `DOCENTE • ${user.name.toUpperCase()}` : 'CORPO DOCENTE',
      institution: user?.department?.institution,
      indicators: [
        { label: 'Turmas Atribuídas', value: String(classes.length).padStart(2, '0') },
        { label: 'Estudantes Matriculados', value: String(totalStudents).padStart(2, '0') },
      ],
      sectionTitle: 'Turmas lecionadas',
      headers,
      rows,
      columnConfigs: {
        1: { bold: true, align: 'center' },
        2: { align: 'center' },
        3: { align: 'center' },
        5: { align: 'center' },
        6: { bold: true, align: 'center' },
      },
      fileName: 'Minhas_Turmas_Docente',
      orientation: 'landscape',
    });
  };

  const handleExportClassPDF = () => {
    if (!selectedClass || !selectedClass.enrollments || selectedClass.enrollments.length === 0) return;
    const headers = [
      'Nº',
      'Nº Mecanográfico',
      'Nome do Aluno',
      'Presenças',
      'Ausências',
      'Taxa (%)',
      'Nota',
    ];
    const rows = selectedClass.enrollments.map((enr: any, idx: number) => {
      const st = studentStatsMap[enr.student.id];
      const hasLists = st && st.totalLists > 0;
      const scoreText =
        st && st.totalScore !== 0
          ? st.totalScore > 0
            ? `+${st.totalScore}`
            : `${st.totalScore}`
          : '—';
      return [
        idx + 1,
        enr.student?.codeNumber || '—',
        enr.student?.name || '—',
        st ? st.presentCount : 0,
        st ? st.absentCount : 0,
        hasLists ? `${st.attendancePercentage}%` : '—',
        scoreText,
      ];
    });
    exportInstitutionalPDF({
      documentType: 'PAUTA OFICIAL',
      title: `Pauta de Turma — ${selectedClass.name} (${selectedClass.code})`,
      unit: user?.name ? `DOCENTE • ${user.name.toUpperCase()}` : 'CORPO DOCENTE',
      institution: user?.department?.institution,
      indicators: [
        { label: 'Alunos Matriculados', value: String(selectedClass.enrollments.length).padStart(2, '0') },
        { label: 'Chamadas Realizadas', value: String(totalListsCount).padStart(2, '0') },
      ],
      metadata: [
        { label: 'Turno', value: selectedClass.shift || 'Não informado' },
        { label: 'Sala', value: selectedClass.room || 'Não informada' },
      ],
      sectionTitle: 'Assiduidade e notas dos estudantes',
      headers,
      rows,
      columnConfigs: {
        0: { align: 'center', width: 12 },
        1: { bold: true, align: 'center' },
        3: { align: 'center' },
        4: { align: 'center' },
        5: { bold: true, align: 'center' },
        6: { bold: true, align: 'center' },
      },
      fileName: `Pauta_${selectedClass.code}`,
      orientation: 'landscape',
    });
  };

  const openDelegateModal = (student: any) => {
    setDelegateTargetStudent(student);
    setCanCreateLists(true);
  };

  const handleAssignDelegate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClass || !delegateTargetStudent) return;
    setDelegateSaving(true);
    try {
      await api.assignDelegate(
        delegateTargetStudent.id,
        selectedClass.id,
        canCreateLists,
      );
      const assignedName = delegateTargetStudent.name;
      setDelegateTargetStudent(null);
      await Promise.all([loadClassDetails(selectedClass.id), loadMyClasses()]);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: `${assignedName} definido como delegado da turma!`,
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true,
      });
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'Erro ao definir delegado',
        text: err?.message || 'Não foi possível concluir a operação.',
      });
    } finally {
      setDelegateSaving(false);
    }
  };

  const handleRevokeDelegate = async (delegateRecord: any, student: any) => {
    const result = await Swal.fire({
      icon: 'warning',
      title: 'Revogar Delegado?',
      text: `Deseja remover o estatuto de delegado de ${student.name} nesta turma?`,
      showCancelButton: true,
      confirmButtonText: 'Sim, Revogar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#dc2626',
    });
    if (!result.isConfirmed) return;

    setDelegateSaving(true);
    try {
      await api.revokeDelegate(delegateRecord.id);
      await Promise.all([loadClassDetails(selectedClass.id), loadMyClasses()]);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: 'Estatuto de delegado revogado.',
        showConfirmButton: false,
        timer: 2500,
        timerProgressBar: true,
      });
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'Erro ao revogar delegado',
        text: err?.message || 'Não foi possível concluir a operação.',
      });
    } finally {
      setDelegateSaving(false);
    }
  };

  const filtered = classes.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.code.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 font-['Poppins']">
            Minhas Turmas Atribuídas
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Acompanhe o desempenho, lista de alunos matriculados e assiduidade das suas turmas.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleExport}
            title="Exportar para Excel"
            aria-label="Exportar para Excel"
            className="p-2 sm:px-3.5 sm:py-2 text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl flex items-center justify-center gap-1.5 transition"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span className="hidden sm:inline">Excel</span>
          </button>
          <button
            onClick={handleExportPDF}
            title="Exportar para PDF"
            aria-label="Exportar para PDF"
            className="p-2 sm:px-3.5 sm:py-2 text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl flex items-center justify-center gap-1.5 transition"
          >
            <FileType2 className="w-4 h-4 text-rose-600" />
            <span className="hidden sm:inline">PDF</span>
          </button>
          <button
            onClick={() => setIsModalOpen(true)}
            title="Criar Lista de Presença"
            aria-label="Criar Lista de Presença"
            className="p-2 sm:px-4 sm:py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm flex items-center justify-center gap-1.5 transition"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Criar Lista de Presença</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Classes List */}
        <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Pesquisar turma..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto space-y-1">
            {filtered.map((c) => (
              <div
                key={c.id}
                onClick={() => loadClassDetails(c.id)}
                className={`p-3.5 rounded-xl cursor-pointer transition flex items-center justify-between ${
                  selectedClass?.id === c.id
                    ? 'bg-blue-50/70 border border-blue-100'
                    : 'hover:bg-slate-50'
                }`}
              >
                <div>
                  <div className="font-semibold text-sm text-slate-900">{c.name}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {c.code} • {c.shift} • {c.studentCount || 0} estudantes
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold text-emerald-600 block">
                    {c.attendanceRate ?? 0}%
                  </span>
                  <span className="text-[10px] text-slate-400">frequência</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Selected Class Enrolled Students */}
        <div className="lg:col-span-2 space-y-4">
          {selectedClass ? (
            <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100">
                      {selectedClass.code}
                    </span>
                    <span className="text-xs text-slate-400">
                      {selectedClass.academicYear?.name} • {selectedClass.shift}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mt-1 font-['Poppins']">
                    {selectedClass.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Sala: {selectedClass.room} | Lotação: {selectedClass.maxStudents} alunos
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleExportClassPDF}
                    title="Exportar Pauta da Turma em PDF"
                    aria-label="Exportar Pauta em PDF"
                    className="p-2 sm:px-3.5 sm:py-2 text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/80 rounded-xl flex items-center justify-center gap-1.5 transition"
                  >
                    <FileType2 className="w-4 h-4 text-rose-600" />
                    <span className="hidden sm:inline">Pauta (PDF)</span>
                  </button>
                  <button
                    onClick={() => navigate('/professor/attendance')}
                    title="Listas da Turma"
                    aria-label="Listas da Turma"
                    className="p-2 sm:px-3.5 sm:py-2 text-xs font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-xl flex items-center justify-center gap-1.5 transition"
                  >
                    <ClipboardList className="w-4 h-4" />
                    <span className="hidden sm:inline">Listas da Turma</span>
                  </button>
                </div>
              </div>

              {/* Enrolled Students Responsive Table */}
              <ResponsiveTable
                data={selectedClass.enrollments || []}
                keyExtractor={(enr: any) => enr.id}
                title={`Estudantes Matriculados (${selectedClass.enrollments?.length || 0})`}
                subtitle={`${totalListsCount} ${totalListsCount === 1 ? 'chamada contabilizada' : 'chamadas contabilizadas'}`}
                searchable
                searchPlaceholder="Pesquisar por aluno ou nº mecanográfico..."
                searchPredicate={(enr: any, q) =>
                  (enr.student?.name && enr.student.name.toLowerCase().includes(q)) ||
                  (enr.student?.email && enr.student.email.toLowerCase().includes(q)) ||
                  (enr.student?.codeNumber && enr.student.codeNumber.toLowerCase().includes(q))
                }
                itemLabelSingular="estudante"
                itemLabelPlural="estudantes"
                defaultPageSize={10}
                emptyTitle="Nenhum estudante matriculado"
                emptyMessage="Esta turma ainda não possui estudantes matriculados."
                mobileCardHeader={(enr: any) => {
                  const activeDelegate = selectedClass.delegates?.find(
                    (d: any) => d.studentId === enr.student.id && d.active !== false,
                  );
                  const st = studentStatsMap[enr.student.id];
                  const hasLists = st && st.totalLists > 0;
                  const pct = hasLists ? st.attendancePercentage : 0;
                  const isOk = pct >= 75;
                  return {
                    title: (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span>{enr.student.name}</span>
                        {activeDelegate && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                            <ShieldCheck className="w-3 h-3" />
                            Delegado
                          </span>
                        )}
                      </div>
                    ),
                    subtitle: `Nº ${enr.student.codeNumber || '—'}`,
                    badge: hasLists ? (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                          isOk
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        {pct}%
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-500">
                        Sem chamadas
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
                    render: (enr: any) => enr.student.codeNumber || '—',
                  },
                  {
                    key: 'student',
                    header: 'Estudante',
                    priority: 'secondary',
                    mobileLabel: 'E-mail',
                    mobileRender: (enr: any) => (
                      <span className="text-slate-500 break-all">{enr.student.email}</span>
                    ),
                    render: (enr: any) => {
                      const activeDelegate = selectedClass.delegates?.find(
                        (d: any) => d.studentId === enr.student.id && d.active !== false,
                      );
                      return (
                        <div>
                          <div className="flex flex-wrap items-center gap-2 font-semibold text-slate-900">
                            <span>{enr.student.name}</span>
                            {activeDelegate && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                <ShieldCheck className="w-3 h-3" />
                                Delegado
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400">{enr.student.email}</div>
                        </div>
                      );
                    },
                  },
                  {
                    key: 'present',
                    header: 'Presenças',
                    align: 'center',
                    mobileLabel: 'Presenças',
                    render: (enr: any) => {
                      const st = studentStatsMap[enr.student.id];
                      return (
                        <>
                          <span className="inline-flex items-center justify-center min-w-[26px] px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {st ? st.presentCount : 0}
                          </span>
                          {st && st.justifiedCount > 0 && (
                            <span
                              title="Faltas justificadas"
                              className="ml-1 text-[10px] text-purple-600 font-semibold"
                            >
                              (+{st.justifiedCount}J)
                            </span>
                          )}
                        </>
                      );
                    },
                  },
                  {
                    key: 'absent',
                    header: 'Ausências',
                    align: 'center',
                    mobileLabel: 'Ausências',
                    render: (enr: any) => {
                      const st = studentStatsMap[enr.student.id];
                      return (
                        <span className="inline-flex items-center justify-center min-w-[26px] px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                          {st ? st.absentCount : 0}
                        </span>
                      );
                    },
                  },
                  {
                    key: 'rate',
                    header: 'Taxa (%)',
                    priority: 'hidden',
                    render: (enr: any) => {
                      const st = studentStatsMap[enr.student.id];
                      const hasLists = st && st.totalLists > 0;
                      const pct = hasLists ? st.attendancePercentage : 0;
                      const isOk = pct >= 75;
                      return hasLists ? (
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-bold text-xs ${
                              isOk ? 'text-emerald-700' : 'text-rose-700'
                            }`}
                          >
                            {pct}%
                          </span>
                          <div className="w-16 h-2 bg-slate-100 rounded-full overflow-hidden hidden sm:block">
                            <div
                              className={`h-full rounded-full ${
                                isOk ? 'bg-emerald-500' : 'bg-rose-500'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400">Sem chamadas</span>
                      );
                    },
                  },
                  {
                    key: 'score',
                    header: 'Nota',
                    align: 'center',
                    mobileLabel: 'Nota Acumulada',
                    render: (enr: any) => {
                      const st = studentStatsMap[enr.student.id];
                      return st && st.totalScore !== 0 ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                          {st.totalScore > 0 ? `+${st.totalScore}` : st.totalScore}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      );
                    },
                  },
                  {
                    key: 'actions',
                    header: 'Ação',
                    align: 'right',
                    mobileRole: 'actions',
                    cellClassName: 'whitespace-nowrap',
                    render: (enr: any) => {
                      const activeDelegate = selectedClass.delegates?.find(
                        (d: any) => d.studentId === enr.student.id && d.active !== false,
                      );
                      return activeDelegate ? (
                        <button
                          type="button"
                          disabled={delegateSaving}
                          onClick={() => handleRevokeDelegate(activeDelegate, enr.student)}
                          title="Revogar estatuto de delegado"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg transition disabled:opacity-50"
                        >
                          <ShieldOff className="w-3.5 h-3.5" />
                          <span>Revogar</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={delegateSaving}
                          onClick={() => openDelegateModal(enr.student)}
                          title="Definir estudante como delegado da turma"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg transition disabled:opacity-50"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Definir Delegado</span>
                        </button>
                      );
                    },
                  },
                ]}
              />
            </div>
          ) : (
            <div className="bg-white rounded-2xl p-12 text-center text-slate-400 border border-slate-100">
              Selecione uma turma para visualizar os estudantes.
            </div>
          )}
        </div>
      </div>

      <CreateListModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreated={() => loadMyClasses()}
      />

      {/* Modal Definir Delegado */}
      {delegateTargetStudent && selectedClass && (
        <Modal>
          <form
            onSubmit={handleAssignDelegate}
            className="bg-white rounded-2xl p-5 max-w-md w-full shadow-2xl border border-slate-100 space-y-4"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 font-['Poppins']">
                    Definir Delegado de Turma
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {selectedClass.name} ({selectedClass.code})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDelegateTargetStudent(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200/70 rounded-xl space-y-0.5">
              <p className="text-[11px] text-slate-500">Estudante selecionado</p>
              <p className="text-xs font-bold text-slate-900">{delegateTargetStudent.name}</p>
              <p className="text-[11px] text-slate-500 font-mono">
                {delegateTargetStudent.codeNumber || delegateTargetStudent.email}
              </p>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-slate-700">Permissões do Delegado</p>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={canCreateLists}
                  onChange={(e) => setCanCreateLists(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                />
                <span>Permitir criar e abrir listas de presença</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDelegateTargetStudent(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={delegateSaving}
                className="px-4 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-sm transition disabled:opacity-50"
              >
                {delegateSaving ? 'A guardar...' : 'Confirmar Delegado'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

