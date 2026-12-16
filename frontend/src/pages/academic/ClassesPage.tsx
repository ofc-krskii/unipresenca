import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { AcademicClass } from '../../types';
import Swal from 'sweetalert2';
import {
  Users,
  Plus,
  Search,
  BookOpen,
  Calendar,
  UserPlus,
  Trash2,
  ChevronRight,
  UserX,
  FileSpreadsheet,
  FileType2,
  Eye,
  X,
  Pencil,
} from 'lucide-react';
import { exportToExcel, exportInstitutionalPDF } from '../../utils/export';
import { ResponsiveTable } from '../../components/common/ResponsiveTable';
import { Modal } from '../../components/common/Modal';
import { useAuth } from '../../context/AuthContext';

export const ClassesPage: React.FC = () => {
  const { user } = useAuth();
  const [classes, setClasses] = useState<AcademicClass[]>([]);
  const [selectedClass, setSelectedClass] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isEnrollOpen, setIsEnrollOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  // Student enrollment states
  const [availableStudents, setAvailableStudents] = useState<any[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');

  // Create class form states
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [shift, setShift] = useState('DIURNO');
  const [room, setRoom] = useState('');
  const [maxStudents, setMaxStudents] = useState<number>(45);
  const [createLoading, setCreateLoading] = useState(false);

  // Edit class form states
  const [editName, setEditName] = useState('');
  const [editCode, setEditCode] = useState('');
  const [editShift, setEditShift] = useState('DIURNO');
  const [editRoom, setEditRoom] = useState('');
  const [editMaxStudents, setEditMaxStudents] = useState<number>(45);
  const [editLoading, setEditLoading] = useState(false);

  useEffect(() => {
    loadClasses();
  }, []);

  const loadClasses = async () => {
    try {
      const data = await api.getClasses();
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
      const details = await api.getClassById(id);
      setSelectedClass(details);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateLoading(true);
    try {
      let academicYearId: string | undefined = undefined;
      try {
        const years = await api.getAcademicYears();
        if (years && years.length > 0) {
          const currentYear = years.find((y: any) => y.isCurrent) || years[0];
          academicYearId = currentYear?.id;
        }
      } catch (err) {
        console.warn('Erro ao obter ano lectivo:', err);
      }

      await api.createClass({
        name: name.trim(),
        code: code.trim().toUpperCase(),
        semester: 1,
        shift,
        room: room.trim(),
        maxStudents: Number(maxStudents) || 45,
        academicYearId,
      });

      setIsCreateOpen(false);
      setName('');
      setCode('');
      setRoom('');
      setShift('DIURNO');
      setMaxStudents(45);

      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: 'Turma criada com sucesso!',
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true,
      });

      await loadClasses();
    } catch (err: any) {
      console.error(err);
      Swal.fire({
        icon: 'error',
        title: 'Erro ao Criar Turma',
        text: err.response?.data?.message || err.message || 'Não foi possível cadastrar a turma. Verifique se o código já existe.',
        confirmButtonColor: '#123B72',
        confirmButtonText: 'Entendido',
        customClass: {
          popup: 'rounded-3xl p-6 font-["Inter"] shadow-2xl border border-slate-100',
          title: 'font-["Poppins"] font-bold text-slate-900 text-lg',
          confirmButton: 'rounded-xl px-5 py-2.5 font-semibold text-xs',
        },
      });
    } finally {
      setCreateLoading(false);
    }
  };

  const openEditModal = () => {
    if (!selectedClass) return;
    setEditName(selectedClass.name);
    setEditCode(selectedClass.code);
    setEditShift(selectedClass.shift);
    setEditRoom(selectedClass.room);
    setEditMaxStudents(selectedClass.maxStudents || 45);
    setIsEditOpen(true);
  };

  const handleUpdateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClass) return;
    setEditLoading(true);
    try {
      await api.updateClass(selectedClass.id, {
        name: editName.trim(),
        code: editCode.trim().toUpperCase(),
        shift: editShift,
        room: editRoom.trim(),
        maxStudents: Number(editMaxStudents) || 45,
      });

      setIsEditOpen(false);

      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: 'Turma atualizada com sucesso!',
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true,
      });

      await loadClassDetails(selectedClass.id);
      await loadClasses();
    } catch (err: any) {
      console.error(err);
      Swal.fire({
        icon: 'error',
        title: 'Erro ao Atualizar Turma',
        text: err.response?.data?.message || err.message || 'Não foi possível atualizar a turma.',
        confirmButtonColor: '#123B72',
        confirmButtonText: 'Entendido',
      });
    } finally {
      setEditLoading(false);
    }
  };

  const openEnrollModal = async () => {
    if (!selectedClass) return;

    // Check capacity before opening modal
    const currentEnrolled = selectedClass.enrollments?.length || 0;
    const capacity = selectedClass.maxStudents || 45;
    if (currentEnrolled >= capacity) {
      Swal.fire({
        icon: 'warning',
        title: 'Lotação Máxima Atingida',
        text: `Esta turma já atingiu a lotação limite de ${capacity} alunos. Para matricular mais estudantes, edite a turma e aumente a sua lotação.`,
        confirmButtonColor: '#123B72',
        confirmButtonText: 'Entendido',
      });
      return;
    }

    try {
      const students = await api.getUsers('STUDENT');
      // Filter out students already enrolled
      const enrolledIds = new Set(selectedClass?.enrollments?.map((e: any) => e.studentId) || []);
      const free = students.filter((s: any) => !enrolledIds.has(s.id));
      setAvailableStudents(free);
      if (free.length > 0) setSelectedStudentId(free[0].id);
      setIsEnrollOpen(true);
    } catch (err) {
      console.error(err);
    }
  };

  const handleEnrollStudent = async () => {
    if (!selectedClass || !selectedStudentId) return;
    try {
      await api.enrollStudent(selectedClass.id, selectedStudentId);
      setIsEnrollOpen(false);
      loadClassDetails(selectedClass.id);
      loadClasses();
    } catch (err: any) {
      console.error(err);
      Swal.fire({
        icon: 'error',
        title: 'Erro na Matrícula',
        text: err.response?.data?.message || err.message || 'Não foi possível matricular o estudante.',
        confirmButtonColor: '#123B72',
      });
    }
  };

  const handleUnenrollStudent = async (studentId: string) => {
    if (!selectedClass) return;
    try {
      await api.unenrollStudent(selectedClass.id, studentId);
      loadClassDetails(selectedClass.id);
      loadClasses();
    } catch (err) {
      console.error(err);
    }
  };

  const handleExport = () => {
    if (!classes) return;
    const data = classes.map((c) => ({
      Turma: c.name,
      Código: c.code,
      Turno: c.shift,
      Sala: c.room,
      'Total Alunos': c.studentCount || 0,
      Lotação: c.maxStudents || 45,
      'Taxa de Frequência': `${c.attendanceRate || 0}%`,
    }));
    exportToExcel(data, 'Turmas_UniPresenca');
  };

  const handleExportPDF = () => {
    if (!classes || classes.length === 0) return;
    const headers = ['Turma', 'Código', 'Turno', 'Sala', 'Alunos', 'Lotação', 'Frequência'];
    const rows = classes.map((c) => [
      c.name,
      c.code,
      c.shift,
      c.room,
      c.studentCount || 0,
      c.maxStudents || 45,
      `${c.attendanceRate ?? 0}%`,
    ]);
    const totalStudents = classes.reduce((acc, c) => acc + (c.studentCount || 0), 0);
    const avgRate = Math.round(
      classes.reduce((acc, c) => acc + (c.attendanceRate ?? 0), 0) / classes.length,
    );

    exportInstitutionalPDF({
      documentType: 'LISTAGEM ACADÉMICA',
      title: 'Quadro Geral de Turmas',
      unit: 'COORDENAÇÃO ACADÉMICA',
      institution: user?.department?.institution,
      indicators: [
        { label: 'Turmas Registadas', value: String(classes.length).padStart(2, '0') },
        { label: 'Estudantes Matriculados', value: String(totalStudents).padStart(2, '0') },
        { label: 'Frequência Média', value: `${avgRate}%` },
      ],
      sectionTitle: 'Turmas registadas',
      headers,
      rows,
      columnConfigs: {
        1: { bold: true, align: 'center' },
        2: { align: 'center' },
        4: { align: 'center' },
        5: { align: 'center' },
        6: { bold: true, align: 'center' },
      },
      fileName: 'Turmas_UniPresenca',
      orientation: 'landscape',
    });
  };

  const handleExportClassPDF = () => {
    if (!selectedClass) return;
    if (!selectedClass.enrollments || selectedClass.enrollments.length === 0) {
      Swal.fire({
        icon: 'info',
        title: 'Nenhum Aluno Matriculado',
        text: 'Não é possível gerar o PDF da pauta pois esta turma ainda não possui discentes matriculados.',
        confirmButtonColor: '#123B72',
        confirmButtonText: 'Entendido',
      });
      return;
    }

    const headers = ['Nº', 'Nº Mecanográfico', 'Nome do Aluno', 'E-mail Institucional', 'Assinatura'];
    const rows = selectedClass.enrollments.map((enr: any, idx: number) => [
      idx + 1,
      enr.student?.codeNumber || '—',
      enr.student?.name || '—',
      enr.student?.email || '—',
      '',
    ]);

    exportInstitutionalPDF({
      documentType: 'PAUTA OFICIAL',
      title: `Pauta de Turma — ${selectedClass.name}`,
      subtitle: `Código ${selectedClass.code} • ${selectedClass.academicYear?.name || 'Ano Corrente'}`,
      unit: 'COORDENAÇÃO ACADÉMICA',
      institution: user?.department?.institution,
      indicators: [
        {
          label: 'Matriculados',
          value: String(selectedClass.enrollments.length).padStart(2, '0'),
        },
        {
          label: 'Lotação Máxima',
          value: String(selectedClass.maxStudents || 45).padStart(2, '0'),
        },
        {
          label: 'Frequência da Turma',
          value: `${selectedClass.attendanceRate ?? 0}%`,
        },
      ],
      metadata: [
        { label: 'Turno', value: selectedClass.shift || 'Não informado' },
        { label: 'Sala', value: selectedClass.room || 'Não informada' },
      ],
      sectionTitle: 'Lista nominal de estudantes',
      headers,
      rows,
      columnConfigs: {
        0: { align: 'center', width: 12 },
        1: { bold: true, align: 'center', width: 36 },
        4: { width: 42 },
      },
      fileName: `Pauta_${selectedClass.code}`,
      orientation: 'landscape',
    });
  };

  const filtered = classes.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.code.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 font-['Poppins']">
            Gestão de Turmas
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure turmas, horários de turnos e matricule discentes.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setIsCreateOpen(true)}
            title="Nova Turma"
            aria-label="Nova Turma"
            className="p-2 sm:px-4 sm:py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm flex items-center justify-center gap-1.5 transition"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Nova Turma</span>
          </button>
          <button
            onClick={handleExportPDF}
            title="Exportar para PDF"
            aria-label="Exportar para PDF"
            className="p-2 sm:px-3 sm:py-2 text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl flex items-center justify-center gap-1.5 transition"
          >
            <FileType2 className="w-4 h-4 text-rose-600" />
            <span className="hidden sm:inline">PDF</span>
          </button>
          <button
            onClick={handleExport}
            title="Exportar para Excel"
            aria-label="Exportar para Excel"
            className="p-2 sm:px-3 sm:py-2 text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl flex items-center justify-center gap-1.5 transition"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span className="hidden sm:inline">Excel</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Classes List (Col 1) */}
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

          <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
            {filtered.map((c) => (
              <div
                key={c.id}
                onClick={() => loadClassDetails(c.id)}
                className={`p-3 rounded-xl cursor-pointer transition flex items-center justify-between ${
                  selectedClass?.id === c.id ? 'bg-blue-50/70 border border-blue-100' : 'hover:bg-slate-50'
                }`}
              >
                <div>
                  <div className="font-semibold text-sm text-slate-900">{c.name}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {c.code} • {c.shift} • {c.studentCount || 0}/{c.maxStudents || 45} alunos
                  </div>
                </div>
                <button
                  type="button"
                  title="Detalhes da Turma"
                  aria-label="Detalhes da Turma"
                  onClick={(e) => {
                    e.stopPropagation();
                    loadClassDetails(c.id);
                    setIsDetailsOpen(true);
                  }}
                  className="p-1.5 sm:px-2 sm:py-0.5 text-[11px] font-semibold text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 rounded-lg transition flex items-center justify-center gap-1"
                >
                  <Eye className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                  <span className="hidden sm:inline">Detalhes</span>
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Selected Class Details (Col 2 & 3) */}
        <div className="lg:col-span-2 space-y-4">
          {selectedClass ? (
            <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100 font-mono">
                      {selectedClass.code}
                    </span>
                    <span className="text-xs text-slate-400">
                      {selectedClass.academicYear?.name || 'Ano Corrente'} • {selectedClass.shift}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mt-1.5 font-['Poppins']">
                    {selectedClass.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Local: {selectedClass.room} • Lotação: <strong className="text-slate-800">{selectedClass.enrollments?.length || 0} / {selectedClass.maxStudents || 45} alunos</strong> ({selectedClass.attendanceRate ?? 0}% presença)
                  </p>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2">
                  <button
                    onClick={openEnrollModal}
                    title="Matricular Aluno"
                    aria-label="Matricular Aluno"
                    className="p-2 sm:px-3.5 sm:py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition"
                  >
                    <UserPlus className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                    <span className="hidden sm:inline">Matricular</span>
                  </button>

                  <button
                    onClick={openEditModal}
                    title="Editar Turma"
                    aria-label="Editar Turma"
                    className="p-2 sm:px-3.5 sm:py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl flex items-center justify-center gap-1.5 transition"
                  >
                    <Pencil className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-slate-500" />
                    <span className="hidden sm:inline">Editar</span>
                  </button>

                  <button
                    onClick={() => setIsDetailsOpen(true)}
                    title="Ver Detalhes"
                    aria-label="Ver Detalhes"
                    className="p-2 sm:px-4 sm:py-2 text-xs font-semibold bg-[#123B72] hover:bg-[#0B2548] text-white rounded-xl shadow-sm flex items-center justify-center gap-1.5 transition"
                  >
                    <Eye className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                    <span className="hidden sm:inline">Detalhes</span>
                  </button>

                  <button
                    onClick={handleExportClassPDF}
                    title="Exportar Pauta em PDF"
                    aria-label="Exportar Pauta em PDF"
                    className="p-2 sm:px-3.5 sm:py-2 text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/80 rounded-xl flex items-center justify-center gap-1.5 transition"
                  >
                    <FileType2 className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-rose-600" />
                    <span className="hidden sm:inline">PDF</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl p-10 text-center text-slate-400 border border-slate-100">
              Selecione uma turma para visualizar as opções.
            </div>
          )}
        </div>
      </div>

      {/* Modal Detalhes da Turma com a Lista de Alunos */}
      {isDetailsOpen && selectedClass && (
        <Modal>
          <div className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="p-6 border-b border-slate-100 flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100 font-mono">
                    {selectedClass.code}
                  </span>
                  <span className="text-xs text-slate-400">
                    {selectedClass.academicYear?.name || 'Ano Corrente'} • {selectedClass.shift}
                  </span>
                </div>
                <h3 className="text-xl font-bold text-slate-900 font-['Poppins']">
                  {selectedClass.name}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Local: {selectedClass.room} | Lotação máxima: <strong className="text-slate-800">{selectedClass.maxStudents || 45} alunos</strong> | Frequência: {selectedClass.attendanceRate ?? 0}%
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleExportClassPDF}
                  title="Exportar Pauta em PDF"
                  aria-label="Exportar Pauta em PDF"
                  className="p-2 sm:px-3 sm:py-2 text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/80 rounded-xl flex items-center justify-center gap-1.5 transition"
                >
                  <FileType2 className="w-4 h-4 text-rose-600" />
                  <span className="hidden sm:inline">Pauta (PDF)</span>
                </button>
                <button
                  onClick={openEnrollModal}
                  title="Matricular Aluno"
                  aria-label="Matricular Aluno"
                  className="p-2 sm:px-3 sm:py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl flex items-center justify-center gap-1.5 transition"
                >
                  <UserPlus className="w-4 h-4" />
                  <span className="hidden sm:inline">Matricular Aluno</span>
                </button>
                <button
                  onClick={() => setIsDetailsOpen(false)}
                  title="Fechar"
                  aria-label="Fechar"
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body: Lista de Alunos */}
            <div className="p-6 overflow-y-auto flex-1 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-900 font-['Poppins'] flex items-center gap-2">
                  <Users className="w-4 h-4 text-blue-600" />
                  <span>Alunos Matriculados ({selectedClass.enrollments?.length || 0} de {selectedClass.maxStudents || 45})</span>
                </h4>
              </div>

              {selectedClass.enrollments && selectedClass.enrollments.length > 0 ? (
                <ResponsiveTable
                  data={selectedClass.enrollments}
                  keyExtractor={(enr: any) => enr.id}
                  searchable
                  searchPlaceholder="Pesquisar por aluno ou nº mecanográfico..."
                  searchPredicate={(enr: any, q) =>
                    (enr.student?.name && enr.student.name.toLowerCase().includes(q)) ||
                    (enr.student?.codeNumber && enr.student.codeNumber.toLowerCase().includes(q)) ||
                    (enr.student?.email && enr.student.email.toLowerCase().includes(q))
                  }
                  itemLabelSingular="aluno"
                  itemLabelPlural="alunos"
                  defaultPageSize={10}
                  mobileCardHeader={(enr: any) => ({
                    title: (
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-[10px] flex-shrink-0">
                          {enr.student.name.slice(0, 2).toUpperCase()}
                        </div>
                        <span className="truncate">{enr.student.name}</span>
                      </div>
                    ),
                    subtitle: `Nº ${enr.student.codeNumber || '—'} • ${enr.student.email}`,
                  })}
                  columns={[
                    {
                      key: 'codeNumber',
                      header: 'Nº Mecanográfico',
                      priority: 'hidden',
                      cellClassName: 'font-mono font-medium text-slate-700',
                      render: (enr: any) => enr.student.codeNumber || '—',
                    },
                    {
                      key: 'name',
                      header: 'Nome do Aluno',
                      priority: 'hidden',
                      render: (enr: any) => (
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-[10px] flex-shrink-0">
                            {enr.student.name.slice(0, 2).toUpperCase()}
                          </div>
                          <span className="font-semibold text-slate-900">{enr.student.name}</span>
                        </div>
                      ),
                    },
                    {
                      key: 'email',
                      header: 'E-mail Institucional',
                      priority: 'hidden',
                      cellClassName: 'text-slate-500 font-mono',
                      render: (enr: any) => enr.student.email,
                    },
                    {
                      key: 'actions',
                      header: 'Ação',
                      align: 'right',
                      mobileRole: 'actions',
                      render: (enr: any) => (
                        <button
                          onClick={() => handleUnenrollStudent(enr.studentId)}
                          title="Remover da turma"
                          className="px-2.5 py-1.5 text-xs text-slate-500 md:text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 md:border-transparent rounded-lg transition inline-flex items-center gap-1"
                        >
                          <UserX className="w-4 h-4" />
                          <span className="md:hidden font-medium">Remover da Turma</span>
                        </button>
                      ),
                    },
                  ]}
                />
              ) : (
                <div className="text-center py-12 px-4 bg-slate-50/70 border border-dashed border-slate-200 rounded-2xl space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                    <Users className="w-6 h-6" />
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-slate-700 font-['Poppins']">
                      Nenhum aluno matriculado nesta turma
                    </h5>
                    <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                      Matricule estudantes disponíveis para que comecem a assinar listas de presença digitais.
                    </p>
                  </div>
                  <button
                    onClick={openEnrollModal}
                    className="px-3.5 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl inline-flex items-center gap-1.5 shadow-sm transition"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Matricular Primeiro Aluno</span>
                  </button>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex justify-end">
              <button
                onClick={() => setIsDetailsOpen(false)}
                className="px-5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
              >
                Fechar
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal Criar Nova Turma */}
      {isCreateOpen && (
        <Modal>
          <form
            onSubmit={handleCreateClass}
            className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 font-['Poppins']">
                Criar Nova Turma
              </h3>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nome da Turma *
              </label>
              <input
                type="text"
                placeholder="Ex: 1º Ano - Engenharia Informática"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Código da Turma *
              </label>
              <input
                type="text"
                placeholder="Ex: INF-1A"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                required
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl uppercase font-mono focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
              />
            </div>

            {/* Turno e Sala proporcionais do mesmo tamanho */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Turno *
                </label>
                <select
                  value={shift}
                  onChange={(e) => setShift(e.target.value)}
                  className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                >
                  <option value="DIURNO">Diurno</option>
                  <option value="NOTURNO">Noturno</option>
                  <option value="POS_LABORAL">Pós-Laboral</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Sala *
                </label>
                <input
                  type="text"
                  placeholder="Ex: Sala 104 - Bloco A"
                  value={room}
                  onChange={(e) => setRoom(e.target.value)}
                  required
                  className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                />
              </div>
            </div>

            {/* Campo Lotação da Turma */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Lotação da Turma (Qtd. Máxima de Alunos) *
              </label>
              <input
                type="number"
                min="1"
                max="300"
                placeholder="Ex: 45"
                value={maxStudents}
                onChange={(e) => setMaxStudents(Number(e.target.value))}
                required
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
              />
              <p className="text-[10px] text-slate-400 mt-1">
                Define a quantidade limite de discentes que podem ser matriculados nesta turma.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={createLoading}
                className="px-5 py-2.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm transition disabled:opacity-50"
              >
                {createLoading ? 'A criar...' : 'Criar Turma'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal Editar Turma */}
      {isEditOpen && selectedClass && (
        <Modal>
          <form
            onSubmit={handleUpdateClass}
            className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 font-['Poppins'] flex items-center gap-2">
                <Pencil className="w-4 h-4 text-blue-600" />
                <span>Editar Turma</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsEditOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nome da Turma *
              </label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                required
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Código da Turma *
              </label>
              <input
                type="text"
                value={editCode}
                onChange={(e) => setEditCode(e.target.value.toUpperCase())}
                required
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl uppercase font-mono focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
              />
            </div>

            {/* Turno e Sala proporcionais do mesmo tamanho */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Turno *
                </label>
                <select
                  value={editShift}
                  onChange={(e) => setEditShift(e.target.value)}
                  className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                >
                  <option value="DIURNO">Diurno</option>
                  <option value="NOTURNO">Noturno</option>
                  <option value="POS_LABORAL">Pós-Laboral</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Sala *
                </label>
                <input
                  type="text"
                  value={editRoom}
                  onChange={(e) => setEditRoom(e.target.value)}
                  required
                  className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                />
              </div>
            </div>

            {/* Campo Lotação da Turma */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Lotação da Turma (Qtd. de Alunos) *
              </label>
              <input
                type="number"
                min="1"
                max="300"
                value={editMaxStudents}
                onChange={(e) => setEditMaxStudents(Number(e.target.value))}
                required
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
              />
              <p className="text-[10px] text-slate-400 mt-1">
                Altere a capacidade máxima de discentes permitidos nesta turma.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsEditOpen(false)}
                className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={editLoading}
                className="px-5 py-2.5 text-xs font-semibold bg-[#123B72] hover:bg-[#0B2548] text-white rounded-xl shadow-sm transition disabled:opacity-50"
              >
                {editLoading ? 'A guardar...' : 'Guardar Alterações'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal Matricular Aluno */}
      {isEnrollOpen && (
        <Modal>
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900 font-['Poppins']">
              Matricular Aluno na Turma
            </h3>
            <p className="text-xs text-slate-500">
              Selecione o estudante a matricular em <strong>{selectedClass?.name}</strong>.
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Estudante Disponível
              </label>
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="w-full p-2.5 text-xs border border-slate-200 rounded-xl"
              >
                {availableStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.codeNumber || s.email})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setIsEnrollOpen(false)}
                className="px-4 py-2 text-xs text-slate-600 rounded-xl"
              >
                Cancelar
              </button>
              <button
                onClick={handleEnrollStudent}
                className="px-4 py-2 text-xs font-semibold bg-emerald-600 text-white rounded-xl"
              >
                Confirmar Matrícula
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
