import React, { useState, useEffect } from 'react';
import Swal from 'sweetalert2';
import { api } from '../../services/api';
import {
  UserCheck,
  Plus,
  Search,
  Link as LinkIcon,
  Mail,
  Phone,
  BookOpen,
  Users,
  Trash2,
  ShieldAlert,
  AlertCircle,
  FileType2,
  FileSpreadsheet,
  ChevronDown,
  ChevronUp,
  Check,
  GraduationCap,
} from 'lucide-react';
import { exportToExcel, exportInstitutionalPDF } from '../../utils/export';
import { Modal } from '../../components/common/Modal';
import { useAuth } from '../../context/AuthContext';

export const ProfessorsPage: React.FC = () => {
  const { user } = useAuth();
  const [professors, setProfessors] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedProf, setSelectedProf] = useState<any | null>(null);
  const [expandedProfId, setExpandedProfId] = useState<string | null>(null);

  // Assign states
  const [assignClassId, setAssignClassId] = useState('');
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);
  const [distinction, setDistinction] = useState('REGENTE'); // "REGENTE" | "ASSISTENTE" | "LABORATORIO"
  const [replaceExisting, setReplaceExisting] = useState(false);

  // Create Prof states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [codeNumber, setCodeNumber] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [p, c] = await Promise.all([
        api.getUsers('PROFESSOR'),
        api.getClasses(),
      ]);
      setProfessors(p);
      setClasses(c);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const openAssignModal = (prof: any) => {
    setSelectedProf(prof);
    setAssignClassId('');
    setSelectedSubjectIds([]);
    setDistinction('REGENTE');
    setReplaceExisting(false);
    setIsAssignOpen(true);
  };

  const handleClassChange = (classId: string) => {
    setAssignClassId(classId);
    setSelectedSubjectIds([]);
    setReplaceExisting(false);
  };

  const toggleSubjectSelection = (subjectId: string) => {
    setSelectedSubjectIds((prev) =>
      prev.includes(subjectId) ? prev.filter((id) => id !== subjectId) : [...prev, subjectId],
    );
  };

  const selectAllClassSubjects = (subjects: any[]) => {
    setSelectedSubjectIds(subjects.map((s) => s.id));
  };

  const clearAllSubjectSelections = () => {
    setSelectedSubjectIds([]);
  };

  const handleAssignProfessor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProf || !assignClassId || selectedSubjectIds.length === 0) return;

    try {
      await api.assignProfessor(
        selectedProf.id,
        selectedSubjectIds,
        assignClassId,
        distinction,
        replaceExisting,
      );

      setIsAssignOpen(false);
      await loadData();

      Swal.fire({
        icon: 'success',
        title: 'Cadeiras Atribuídas!',
        text: `${selectedSubjectIds.length} cadeira(s) atribuída(s) com sucesso ao docente ${selectedProf.name}.`,
        timer: 2000,
        showConfirmButton: false,
      });
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'Erro na Atribuição',
        text: err?.message || 'Não foi possível atribuir as cadeiras.',
      });
    }
  };

  const handleRemoveAssignment = async (assignmentId: string, subjectName: string) => {
    const res = await Swal.fire({
      title: 'Remover Atribuição?',
      text: `Deseja desvincular o professor da cadeira "${subjectName}"?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Sim, desvincular',
      cancelButtonText: 'Cancelar',
    });

    if (res.isConfirmed) {
      try {
        await api.removeProfessorAssignment(assignmentId);
        await loadData();
        Swal.fire({
          icon: 'success',
          title: 'Desvinculado!',
          text: 'Atribuição removida com sucesso.',
          timer: 1600,
          showConfirmButton: false,
        });
      } catch (err: any) {
        Swal.fire({
          icon: 'error',
          title: 'Erro',
          text: err?.message || 'Falha ao remover atribuição.',
        });
      }
    }
  };

  const handleCreateProf = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = codeNumber.trim();
    if (!name.trim() || !cleanCode) return;

    try {
      // Login e senha inicial são o próprio número de docente
      await api.createUser({
        name: name.trim(),
        codeNumber: cleanCode,
        role: 'PROFESSOR',
        password: cleanCode,
      });
      setIsCreateOpen(false);
      setName('');
      setCodeNumber('');
      await loadData();
      Swal.fire({
        icon: 'success',
        title: 'Docente Registado!',
        html: `Professor cadastrado com sucesso!<br/><br/><span class="text-xs text-slate-600">Login e senha inicial: <b>${cleanCode}</b>.<br/>Será solicitada a alteração obrigatória no primeiro acesso.</span>`,
        confirmButtonColor: '#2563eb',
      });
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'Erro ao registar',
        text: err?.message || 'Falha ao registar o professor.',
      });
    }
  };

  // Export handlers
  const handleExportExcel = () => {
    const data = filtered.map((p) => {
      const assignments = p.profAssignments || [];
      const subjectsStr = assignments
        .map((a: any) => `${a.subject?.code} - ${a.class?.code} (${a.distinction || 'Regente'})`)
        .join('; ');

      return {
        'Nº Registo': p.codeNumber || 'DOC-REG',
        'Nome do Docente': p.name,
        'E-mail': p.email,
        Telefone: p.phone || 'N/A',
        Departamento: p.department?.code || 'FET',
        'Total de Cadeiras': assignments.length,
        'Cadeiras Atribuídas': subjectsStr || 'Nenhuma',
      };
    });

    exportToExcel(data, `CorpoDocente_UniPresenca_${new Date().toISOString().split('T')[0]}`);
  };

  const handleExportPDF = () => {
    const headers = ['Nº Registo', 'Nome', 'E-mail', 'Cadeiras Atribuídas', 'Qtd'];
    const rows = filtered.map((p) => {
      const assignments = p.profAssignments || [];
      const subjectsStr = assignments
        .map((a: any) => `${a.subject?.code} (${a.class?.code})`)
        .join(', ');

      return [
        p.codeNumber || 'DOC-REG',
        p.name,
        p.email,
        subjectsStr || 'Nenhuma cadeira',
        assignments.length.toString(),
      ];
    });

    const totalAssignments = filtered.reduce(
      (acc, p) => acc + (p.profAssignments?.length || 0),
      0,
    );

    exportInstitutionalPDF({
      documentType: 'LISTAGEM ACADÉMICA',
      title: 'Quadro Geral do Corpo Docente e Atribuições Letivas',
      unit: 'COORDENAÇÃO ACADÉMICA',
      institution: user?.department?.institution,
      indicators: [
        { label: 'Docentes Registados', value: String(filtered.length).padStart(2, '0') },
        { label: 'Atribuições Letivas', value: String(totalAssignments).padStart(2, '0') },
      ],
      sectionTitle: 'Corpo docente',
      headers,
      rows,
      columnConfigs: {
        0: { bold: true, align: 'left' },
        4: { bold: true, align: 'center' },
      },
      fileName: `CorpoDocente_UniPresenca_${new Date().toISOString().split('T')[0]}`,
      orientation: 'landscape',
    });
  };

  const filtered = professors.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.email.toLowerCase().includes(search.toLowerCase()) ||
      (p.codeNumber && p.codeNumber.toLowerCase().includes(search.toLowerCase())),
  );

  // Selected class and its associated subjects
  const selectedClass = classes.find((c) => c.id === assignClassId);
  const availableClassSubjects: any[] =
    selectedClass?.subjectAssoc?.map((sa: any) => sa.subject).filter(Boolean) || [];

  // Check if any selected subject already has a professor assigned in this class
  const conflictingAssignments = availableClassSubjects
    .filter((sub) => selectedSubjectIds.includes(sub.id))
    .map((sub) => {
      const existingAssignment = selectedClass?.profAssoc?.find(
        (pa: any) => pa.subjectId === sub.id && pa.professorId !== selectedProf?.id,
      );
      return existingAssignment ? { subject: sub, assignment: existingAssignment } : null;
    })
    .filter(Boolean);

  const hasConflict = conflictingAssignments.length > 0;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 font-['Poppins']">
            Corpo Docente
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Gestão de professores, credenciais e atribuições de cadeiras por turma.
          </p>
        </div>

        {/* Buttons: Registar, PDF, Excel (Mobile-friendly: text hidden sm:inline) */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => setIsCreateOpen(true)}
            className="p-2 sm:px-4 sm:py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm flex items-center justify-center gap-1.5 transition"
            title="Registar Novo Professor"
            aria-label="Registar Novo Professor"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Registar Professor</span>
          </button>

          <button
            onClick={handleExportPDF}
            className="p-2 sm:px-3 sm:py-2 text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl shadow-sm flex items-center justify-center gap-1.5 transition"
            title="Exportar PDF"
            aria-label="Exportar PDF"
          >
            <FileType2 className="w-4 h-4 text-rose-600" />
            <span className="hidden sm:inline">PDF</span>
          </button>

          <button
            onClick={handleExportExcel}
            className="p-2 sm:px-3 sm:py-2 text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl shadow-sm flex items-center justify-center gap-1.5 transition"
            title="Exportar Excel"
            aria-label="Exportar Excel"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span className="hidden sm:inline">Excel</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
        {/* Search */}
        <div className="relative max-w-sm mb-4">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Pesquisar docente por nome, e-mail ou nº de registo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
          />
        </div>

        {/* Professors Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((prof) => {
            const assignments: any[] = prof.profAssignments || [];
            const isExpanded = expandedProfId === prof.id;

            return (
              <div
                key={prof.id}
                className="p-5 rounded-2xl border border-slate-100 bg-white hover:shadow-md transition space-y-3.5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-3">
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 text-white font-bold flex items-center justify-center text-sm overflow-hidden flex-shrink-0 shadow-sm">
                        {prof.avatar ? (
                          <img
                            src={prof.avatar}
                            alt={prof.name}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as any).style.display = 'none';
                            }}
                          />
                        ) : (
                          prof.name.slice(0, 2).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-sm text-slate-900 truncate font-['Poppins']">
                          {prof.name}
                        </h3>
                        <div className="text-[11px] font-mono text-slate-400 truncate mt-0.5">
                          {prof.codeNumber || 'DOC-REG'}
                        </div>
                      </div>
                    </div>

                    <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Ativo
                    </span>
                  </div>

                  {/* Contact info */}
                  <div className="space-y-1 text-xs text-slate-500 mt-3 pt-3 border-t border-slate-100">
                    <div className="flex items-center gap-2 truncate">
                      <Mail className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span className="truncate">{prof.email}</span>
                    </div>
                    {prof.phone && (
                      <div className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                        <span>{prof.phone}</span>
                      </div>
                    )}
                  </div>

                  {/* Assigned Subjects Summary */}
                  <div className="mt-3 pt-3 border-t border-slate-100">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] font-semibold text-slate-700 flex items-center gap-1">
                        <GraduationCap className="w-3.5 h-3.5 text-blue-600" />
                        Cadeiras Atribuídas
                      </span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
                        {assignments.length}
                      </span>
                    </div>

                    {assignments.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {assignments.slice(0, 3).map((a: any) => (
                          <span
                            key={a.id}
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-lg border flex items-center gap-1 ${
                              a.distinction === 'ASSISTENTE'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : a.distinction === 'LABORATORIO'
                                ? 'bg-purple-50 text-purple-800 border-purple-200'
                                : 'bg-blue-50 text-blue-700 border-blue-100'
                            }`}
                            title={`${a.subject?.name} (${a.class?.name}) - ${a.distinction || 'Regente'}`}
                          >
                            <span>{a.subject?.code}</span>
                            <span className="text-[9px] opacity-75 font-normal">({a.class?.code})</span>
                          </span>
                        ))}
                        {assignments.length > 3 && (
                          <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded-lg">
                            +{assignments.length - 3}
                          </span>
                        )}
                      </div>
                    ) : (
                      <p className="text-[11px] text-slate-400 italic">
                        Nenhuma cadeira atribuída ainda
                      </p>
                    )}
                  </div>

                  {/* Expand assignment list */}
                  {assignments.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setExpandedProfId(isExpanded ? null : prof.id)}
                      className="text-[11px] font-medium text-slate-400 hover:text-slate-600 flex items-center gap-1 transition mt-2"
                    >
                      {isExpanded ? 'Ocultar detalhes' : 'Ver todas as atribuições'}
                      {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    </button>
                  )}

                  {isExpanded && assignments.length > 0 && (
                    <div className="mt-2 rounded-xl border border-slate-100 divide-y divide-slate-100 text-xs animate-in fade-in duration-150">
                      {assignments.map((a: any) => (
                        <div key={a.id} className="flex items-center justify-between p-2">
                          <div>
                            <div className="font-semibold text-slate-800">
                              {a.subject?.name} <span className="font-mono text-blue-600">({a.subject?.code})</span>
                            </div>
                            <div className="text-[10px] text-slate-500">
                              Turma: {a.class?.name} ({a.class?.code}) •{' '}
                              <span
                                className={`font-semibold ${
                                  a.distinction === 'ASSISTENTE'
                                    ? 'text-amber-700'
                                    : a.distinction === 'LABORATORIO'
                                    ? 'text-purple-700'
                                    : 'text-blue-700'
                                }`}
                              >
                                {a.distinction || 'Regente'}
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveAssignment(a.id, a.subject?.name)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded transition"
                            title="Remover atribuição"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Card Footer Actions */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400 font-mono">
                    {prof.department?.code || 'FET'}
                  </span>

                  <button
                    onClick={() => openAssignModal(prof)}
                    className="p-2 sm:px-3 sm:py-1.5 text-xs font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-xl transition flex items-center gap-1.5"
                    title="Atribuir Cadeira(s)"
                    aria-label="Atribuir Cadeira(s)"
                  >
                    <LinkIcon className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Atribuir Cadeiras</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal Atribuir Cadeiras ao Docente */}
      {isAssignOpen && selectedProf && (
        <Modal className="bg-slate-900/50 backdrop-blur-sm p-4">
          <form
            onSubmit={handleAssignProfessor}
            className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900 font-['Poppins']">
                  Atribuir Cadeiras ao Docente
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Professor: <strong className="text-slate-800">{selectedProf.name}</strong> ({selectedProf.codeNumber || 'DOC'})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAssignOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            {/* 1. SELEÇÃO DE TURMA */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Turma *
              </label>
              <select
                value={assignClassId}
                onChange={(e) => handleClassChange(e.target.value)}
                required
                className="w-full p-2.5 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
              >
                <option value="">-- Selecione uma turma primeiro --</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.code}) - {c.shift}
                  </option>
                ))}
              </select>
            </div>

            {/* 2. CADEIRAS DA TURMA (Inativo se não houver turma selecionada) */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Cadeiras Vinculadas à Turma *
                </label>
                {assignClassId && availableClassSubjects.length > 0 && (
                  <div className="flex gap-2 text-[10px]">
                    <button
                      type="button"
                      onClick={() => selectAllClassSubjects(availableClassSubjects)}
                      className="text-blue-600 hover:underline font-semibold"
                    >
                      Selecionar Todas
                    </button>
                    <span className="text-slate-300">•</span>
                    <button
                      type="button"
                      onClick={clearAllSubjectSelections}
                      className="text-slate-500 hover:underline"
                    >
                      Desmarcar
                    </button>
                  </div>
                )}
              </div>

              {!assignClassId ? (
                /* Campo Inativo */
                <div className="p-4 bg-slate-50/70 border border-dashed border-slate-200 rounded-2xl text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-1.5">
                  <AlertCircle className="w-5 h-5 text-slate-300" />
                  <span>Selecione uma turma acima para carregar apenas as cadeiras associadas a ela.</span>
                </div>
              ) : availableClassSubjects.length === 0 ? (
                /* Turma sem cadeiras associadas */
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <strong className="block font-semibold">Nenhuma cadeira atribuída a esta turma</strong>
                    Esta turma ainda não possui cadeiras no seu plano curricular. Atribua primeiro as cadeiras à turma em{' '}
                    <em>Cadeiras</em> ou <em>Turmas</em>.
                  </div>
                </div>
              ) : (
                /* Lista de Seleção Múltipla das Cadeiras da Turma */
                <div className="border border-slate-200 rounded-2xl divide-y divide-slate-100 max-h-56 overflow-y-auto bg-slate-50/40">
                  {availableClassSubjects.map((sub) => {
                    const isSelected = selectedSubjectIds.includes(sub.id);
                    const existingProfAssoc = selectedClass?.profAssoc?.find(
                      (pa: any) => pa.subjectId === sub.id,
                    );
                    const isAssignedToThisProf = existingProfAssoc?.professorId === selectedProf.id;
                    const hasOtherProf = existingProfAssoc && !isAssignedToThisProf;

                    return (
                      <div
                        key={sub.id}
                        onClick={() => toggleSubjectSelection(sub.id)}
                        className={`p-3 flex items-start justify-between cursor-pointer transition ${
                          isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {}} // handled by parent div
                            className="mt-0.5 rounded text-blue-600 focus:ring-blue-500"
                          />
                          <div>
                            <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                              <span className="font-mono text-blue-600">{sub.code}</span>
                              <span>—</span>
                              <span>{sub.name}</span>
                            </div>

                            {/* Informação sobre docente atual */}
                            {isAssignedToThisProf && (
                              <span className="inline-block mt-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                                Já atribuída a este professor ({existingProfAssoc.distinction || 'Regente'})
                              </span>
                            )}
                            {hasOtherProf && (
                              <span className="inline-block mt-1 text-[10px] font-medium text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                                Docente Atual: {existingProfAssoc.professor.name} ({existingProfAssoc.distinction || 'Regente'})
                              </span>
                            )}
                          </div>
                        </div>

                        {isSelected && (
                          <span className="text-[10px] font-bold text-blue-600 flex items-center gap-0.5">
                            <Check className="w-3 h-3" />
                            Selecionada
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {selectedSubjectIds.length > 0 && (
                <p className="text-[11px] text-blue-600 font-semibold mt-1">
                  {selectedSubjectIds.length} cadeira(s) selecionada(s) para atribuição ao professor.
                </p>
              )}
            </div>

            {/* 3. POLÍTICA DE DISTINÇÃO ACADÉMICA */}
            {selectedSubjectIds.length > 0 && (
              <div className="p-3.5 rounded-2xl border space-y-2.5 bg-slate-50 border-slate-200">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <ShieldAlert className="w-4 h-4 text-blue-600" />
                  Política de Distinção Académica
                </div>

                {hasConflict ? (
                  <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 space-y-1">
                    <p className="font-semibold text-amber-950 flex items-center gap-1">
                      ⚠️ Docente distinto detectado nesta turma
                    </p>
                    <p className="text-[11px] text-amber-800 leading-relaxed">
                      Uma ou mais cadeiras selecionadas já possuem outro docente. Defina a função/categoria deste professor na disciplina:
                    </p>
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500">
                    Defina a categoria letiva do docente nesta(s) cadeira(s):
                  </p>
                )}

                {/* Seleção da categoria de distinção */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <label
                    className={`p-2.5 rounded-xl border text-xs cursor-pointer flex flex-col gap-1 transition ${
                      distinction === 'REGENTE'
                        ? 'border-blue-500 bg-blue-50 text-blue-900 font-semibold shadow-xs'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <input
                        type="radio"
                        name="distinction"
                        value="REGENTE"
                        checked={distinction === 'REGENTE'}
                        onChange={() => setDistinction('REGENTE')}
                      />
                      <span>Regente (Titular)</span>
                    </div>
                    <span className="text-[10px] font-normal text-slate-500">
                      Responsável teórico
                    </span>
                  </label>

                  <label
                    className={`p-2.5 rounded-xl border text-xs cursor-pointer flex flex-col gap-1 transition ${
                      distinction === 'ASSISTENTE'
                        ? 'border-blue-500 bg-blue-50 text-blue-900 font-semibold shadow-xs'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <input
                        type="radio"
                        name="distinction"
                        value="ASSISTENTE"
                        checked={distinction === 'ASSISTENTE'}
                        onChange={() => setDistinction('ASSISTENTE')}
                      />
                      <span>Assistente</span>
                    </div>
                    <span className="text-[10px] font-normal text-slate-500">
                      Aulas práticas
                    </span>
                  </label>

                  <label
                    className={`p-2.5 rounded-xl border text-xs cursor-pointer flex flex-col gap-1 transition ${
                      distinction === 'LABORATORIO'
                        ? 'border-blue-500 bg-blue-50 text-blue-900 font-semibold shadow-xs'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <input
                        type="radio"
                        name="distinction"
                        value="LABORATORIO"
                        checked={distinction === 'LABORATORIO'}
                        onChange={() => setDistinction('LABORATORIO')}
                      />
                      <span>Laboratório</span>
                    </div>
                    <span className="text-[10px] font-normal text-slate-500">
                      Sessões práticas
                    </span>
                  </label>
                </div>

                {hasConflict && distinction === 'REGENTE' && (
                  <label className="flex items-center gap-2 pt-1 text-xs text-amber-900 cursor-pointer bg-amber-50/50 p-2 rounded-xl border border-amber-200">
                    <input
                      type="checkbox"
                      checked={replaceExisting}
                      onChange={(e) => setReplaceExisting(e.target.checked)}
                      className="rounded text-blue-600 focus:ring-blue-500"
                    />
                    <span>
                      Substituir titularidade: o docente anterior passará a <strong>Assistente</strong>.
                    </span>
                  </label>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsAssignOpen(false)}
                className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={!assignClassId || selectedSubjectIds.length === 0}
                className="px-5 py-2.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl shadow-sm transition"
              >
                Confirmar Atribuição ({selectedSubjectIds.length})
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal Registar Professor */}
      {isCreateOpen && (
        <Modal>
          <form
            onSubmit={handleCreateProf}
            className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 font-['Poppins']">
                Registar Novo Professor
              </h3>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            {/* Mini informação de acesso inicial */}
            <div className="p-3 bg-blue-50/80 border border-blue-200 rounded-2xl flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
              <div className="text-[11px] text-blue-900 leading-relaxed">
                <span className="font-bold block">Política de Acesso Inicial:</span>
                O <strong>login</strong> e a <strong>senha provisória</strong> serão o número de registo do docente. No primeiro acesso, o professor será obrigado a definir as suas credenciais definitivas (e-mail e nova palavra-passe).
              </div>
            </div>

            {/* 1. Nome Completo */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nome Completo *
              </label>
              <input
                type="text"
                placeholder="Ex: Prof. Dr. Manuel Afonso"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
              />
            </div>

            {/* 2. Número de Registo Docente */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Número de Registo Docente / Funcionário *
              </label>
              <input
                type="text"
                placeholder="Ex: DOC-105"
                value={codeNumber}
                onChange={(e) => setCodeNumber(e.target.value)}
                required
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-mono focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm transition"
              >
                Registar Docente
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
