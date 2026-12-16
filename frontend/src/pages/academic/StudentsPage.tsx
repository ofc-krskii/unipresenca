import React, { useState, useEffect } from 'react';
import Swal from 'sweetalert2';
import { api } from '../../services/api';
import {
  GraduationCap,
  Plus,
  KeyRound,
  CheckCircle,
  XCircle,
  ShieldAlert,
  FileType2,
  FileSpreadsheet,
  Users,
  Lock,
  Unlock,
  Copy,
  Check,
  RefreshCw,
} from 'lucide-react';
import { exportToExcel, exportInstitutionalPDF } from '../../utils/export';
import { ResponsiveTable } from '../../components/common/ResponsiveTable';
import { Modal } from '../../components/common/Modal';
import { useAuth } from '../../context/AuthContext';

export const StudentsPage: React.FC = () => {
  const { user } = useAuth();
  const [students, setStudents] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // Form states - ONLY name, codeNumber, and classId
  const [name, setName] = useState('');
  const [codeNumber, setCodeNumber] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');

  // Reset Password Modal states (Random 6-digit password)
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [selectedStudentForReset, setSelectedStudentForReset] = useState<any | null>(null);
  const [generatedPassword, setGeneratedPassword] = useState('');
  const [copied, setCopied] = useState(false);
  const [isSubmittingReset, setIsSubmittingReset] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [s, c] = await Promise.all([api.getUsers('STUDENT'), api.getClasses()]);
      setStudents(s);
      setClasses(c);
      if (c.length > 0) setSelectedClassId(c[0].id);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const generateSixDigitPassword = (): string => {
    return Math.floor(100000 + Math.random() * 900000).toString();
  };

  const openResetModal = (student: any) => {
    setSelectedStudentForReset(student);
    setGeneratedPassword(generateSixDigitPassword());
    setCopied(false);
    setIsResetModalOpen(true);
  };

  const handleRegeneratePassword = () => {
    setGeneratedPassword(generateSixDigitPassword());
    setCopied(false);
  };

  const handleCopyPassword = () => {
    if (navigator.clipboard && generatedPassword) {
      navigator.clipboard.writeText(generatedPassword);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleConfirmResetPassword = async () => {
    if (!selectedStudentForReset || !generatedPassword) return;
    setIsSubmittingReset(true);
    try {
      await api.resetUserPassword(selectedStudentForReset.id, generatedPassword);
      setIsResetModalOpen(false);
      await loadData();

      Swal.fire({
        icon: 'success',
        title: 'Palavra-passe Redefinida!',
        html: `A nova senha de 6 dígitos para <b>${selectedStudentForReset.name}</b> é:<br/><br/><span class="text-3xl font-mono font-bold text-blue-600 tracking-widest">${generatedPassword}</span><br/><br/><span class="text-xs text-slate-500">O estudante deverá atualizar os seus dados no próximo acesso.</span>`,
        confirmButtonColor: '#2563eb',
      });
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'Erro ao redefinir',
        text: err?.message || 'Não foi possível redefinir a palavra-passe.',
      });
    } finally {
      setIsSubmittingReset(false);
    }
  };

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = codeNumber.trim();
    if (!name.trim() || !cleanCode) return;

    try {
      // Login e senha inicial são o próprio número de estudante
      const newStudent = await api.createUser({
        name: name.trim(),
        codeNumber: cleanCode,
        role: 'STUDENT',
        password: cleanCode,
      });

      if (selectedClassId) {
        await api.enrollStudent(selectedClassId, newStudent.id);
      }

      setIsCreateOpen(false);
      setName('');
      setCodeNumber('');
      await loadData();

      Swal.fire({
        icon: 'success',
        title: 'Estudante Registado!',
        html: `Estudante cadastrado com sucesso!<br/><br/><span class="text-xs text-slate-600">Login e senha inicial: <b>${cleanCode}</b>.<br/>Será solicitada a alteração obrigatória no primeiro acesso.</span>`,
        confirmButtonColor: '#2563eb',
      });
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'Erro ao registar',
        text: err?.message || 'Falha ao registar o estudante.',
      });
    }
  };

  const handleToggleActive = async (id: string, currentStatus: boolean, studentName: string) => {
    const actionText = currentStatus ? 'desativar' : 'ativar';
    const result = await Swal.fire({
      title: `${currentStatus ? 'Desativar' : 'Ativar'} Estudante?`,
      text: `Tem certeza que deseja ${actionText} a conta de "${studentName}"?`,
      icon: currentStatus ? 'warning' : 'question',
      showCancelButton: true,
      confirmButtonColor: currentStatus ? '#ef4444' : '#10b981',
      cancelButtonColor: '#64748b',
      confirmButtonText: `Sim, ${actionText}`,
      cancelButtonText: 'Cancelar',
    });

    if (result.isConfirmed) {
      try {
        await api.toggleActiveUser(id);
        await loadData();
        Swal.fire({
          icon: 'success',
          title: `Conta ${currentStatus ? 'desativada' : 'ativada'} com sucesso!`,
          timer: 1500,
          showConfirmButton: false,
        });
      } catch (err: any) {
        Swal.fire({
          icon: 'error',
          title: 'Erro',
          text: err?.message || 'Não foi possível alterar o estado da conta.',
        });
      }
    }
  };

  // Export Handlers
  const handleExportExcel = () => {
    const data = filtered.map((s) => ({
      'Nº de Estudante': s.codeNumber || 'PENDENTE',
      Nome: s.name,
      'E-mail': s.email || 'Não definido',
      Turma: s.enrollments?.map((e: any) => e.class?.code).join(', ') || 'Sem turma',
      Estado: s.active ? 'Ativo' : 'Inativo',
      'Primeiro Acesso Pendente': s.mustChangePassword ? 'Sim' : 'Não',
    }));

    exportToExcel(data, `Estudantes_UniPresenca_${new Date().toISOString().split('T')[0]}`);
  };

  const handleExportPDF = () => {
    const headers = ['Nº Estudante', 'Nome Completo', 'Turma(s)', 'Estado', '1º Acesso'];
    const rows = filtered.map((s) => [
      s.codeNumber || 'PENDENTE',
      s.name,
      s.enrollments?.map((e: any) => e.class?.code).join(', ') || 'Nenhuma',
      s.active ? 'Ativo' : 'Inativo',
      s.mustChangePassword ? 'Pendente' : 'Concluído',
    ]);

    const activeCount = filtered.filter((s) => Boolean(s.active)).length;
    const pendingCount = filtered.filter((s) => Boolean(s.mustChangePassword)).length;

    exportInstitutionalPDF({
      documentType: 'LISTAGEM ACADÉMICA',
      title: 'Relação Nominal de Discentes Matriculados',
      unit: 'COORDENAÇÃO ACADÉMICA',
      institution: user?.department?.institution,
      indicators: [
        { label: 'Estudantes Listados', value: String(filtered.length).padStart(2, '0') },
        { label: 'Contas Ativas', value: String(activeCount).padStart(2, '0'), tone: 'success' },
        {
          label: '1º Acesso Pendente',
          value: String(pendingCount).padStart(2, '0'),
          tone: pendingCount > 0 ? 'warning' : 'default',
        },
      ],
      sectionTitle: 'Estudantes matriculados',
      headers,
      rows,
      columnConfigs: {
        0: { bold: true, align: 'left' },
        3: { align: 'center' },
        4: { align: 'center' },
      },
      fileName: `Estudantes_UniPresenca_${new Date().toISOString().split('T')[0]}`,
      orientation: 'landscape',
    });
  };

  const filtered = students.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      (s.email && s.email.toLowerCase().includes(search.toLowerCase())) ||
      (s.codeNumber && s.codeNumber.toLowerCase().includes(search.toLowerCase()));
    if (!matchesSearch) return false;
    if (statusFilter === 'ACTIVE') return Boolean(s.active);
    if (statusFilter === 'INACTIVE') return !s.active;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 font-['Poppins']">
            Discentes Matriculados
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Gestão do cadastro discente, matrículas em turmas e controlo de primeiro acesso.
          </p>
        </div>

        {/* Buttons: Registar, PDF, Excel (Mobile-friendly: text hidden sm:inline) */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => setIsCreateOpen(true)}
            className="p-2 sm:px-4 sm:py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm flex items-center justify-center gap-1.5 transition"
            title="Registar Aluno"
            aria-label="Registar Aluno"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Registar Aluno</span>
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

      <ResponsiveTable
        data={filtered}
        keyExtractor={(s) => s.id}
        loading={loading}
        searchable
        searchPlaceholder="Pesquisar por nome, nº de estudante ou e-mail..."
        searchValue={search}
        onSearchChange={setSearch}
        activeFilterCount={statusFilter !== 'ALL' ? 1 : 0}
        filtersContent={
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {(['ALL', 'ACTIVE', 'INACTIVE'] as const).map((st) => (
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
                {st === 'ALL' ? 'Todos' : st === 'ACTIVE' ? 'Ativos' : 'Inativos'}
              </button>
            ))}
          </div>
        }
        itemLabelSingular="estudante"
        itemLabelPlural="estudantes"
        defaultPageSize={10}
        emptyTitle="Nenhum estudante encontrado"
        emptyMessage="Não existem estudantes correspondentes à pesquisa ou filtro aplicado."
        mobileCardHeader={(s) => ({
          title: (
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-[10px] flex-shrink-0">
                {s.name.slice(0, 2).toUpperCase()}
              </div>
              <span className="truncate">{s.name}</span>
            </div>
          ),
          subtitle: (
            <span>
              <span className="font-mono font-bold text-[#2563EB]">
                {s.codeNumber || 'PENDENTE'}
              </span>{' '}
              •{' '}
              {s.email && !s.email.includes('@student.unipresenca.edu')
                ? s.email
                : 'Primeiro acesso pendente'}
            </span>
          ),
          badge: (
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                s.active
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}
            >
              {s.active ? (
                <>
                  <CheckCircle className="w-3 h-3 text-emerald-500" />
                  Ativo
                </>
              ) : (
                <>
                  <XCircle className="w-3 h-3 text-rose-500" />
                  Inativo
                </>
              )}
            </span>
          ),
        })}
        columns={[
          {
            key: 'student',
            header: 'Estudante',
            priority: 'hidden',
            render: (s) => (
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-xs flex-shrink-0">
                  {s.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="font-semibold text-slate-900">{s.name}</div>
                  <div className="text-[11px] text-slate-400">
                    {s.email && !s.email.includes('@student.unipresenca.edu')
                      ? s.email
                      : 'Primeiro acesso pendente'}
                  </div>
                </div>
              </div>
            ),
          },
          {
            key: 'codeNumber',
            header: 'Nº de Estudante',
            priority: 'hidden',
            cellClassName: 'font-mono font-bold text-blue-600',
            render: (s) => s.codeNumber || 'PENDENTE',
          },
          {
            key: 'classes',
            header: 'Turma(s)',
            mobileLabel: 'Turma(s)',
            cellClassName: 'text-slate-600',
            render: (s) =>
              s.enrollments && s.enrollments.length > 0 ? (
                <div className="flex flex-wrap justify-end md:justify-start gap-1">
                  {s.enrollments.map((enr: any) => (
                    <span
                      key={enr.id}
                      className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold text-[10px] border border-slate-200"
                    >
                      {enr.class?.name} ({enr.class?.code})
                    </span>
                  ))}
                </div>
              ) : (
                <span className="text-slate-400 italic">Sem turma vinculada</span>
              ),
          },
          {
            key: 'status',
            header: 'Estado',
            priority: 'hidden',
            render: (s) => (
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                  s.active
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border-rose-200'
                }`}
              >
                {s.active ? (
                  <>
                    <CheckCircle className="w-3 h-3 text-emerald-500" />
                    Ativo
                  </>
                ) : (
                  <>
                    <XCircle className="w-3 h-3 text-rose-500" />
                    Inativo
                  </>
                )}
              </span>
            ),
          },
          {
            key: 'actions',
            header: 'Ações',
            align: 'right',
            mobileRole: 'actions',
            render: (s) => (
              <div className="flex items-center justify-end space-x-2">
                <button
                  onClick={() => openResetModal(s)}
                  className="px-2.5 py-1.5 text-xs text-slate-600 hover:text-blue-600 rounded-lg hover:bg-blue-50 border border-slate-200 hover:border-blue-200 transition inline-flex items-center gap-1"
                  title="Redefinir palavra-passe (gerar código de 6 dígitos)"
                  aria-label="Redefinir palavra-passe"
                >
                  <KeyRound className="w-4 h-4" />
                  <span className="md:hidden font-medium">Redefinir Senha</span>
                </button>

                <button
                  onClick={() => handleToggleActive(s.id, s.active, s.name)}
                  className={`px-2.5 py-1.5 text-xs rounded-lg border transition inline-flex items-center gap-1 ${
                    s.active
                      ? 'text-rose-600 border-rose-200 hover:bg-rose-50'
                      : 'text-emerald-600 border-emerald-200 hover:bg-emerald-50'
                  }`}
                  title={s.active ? 'Desativar estudante (bloquear acesso)' : 'Ativar estudante'}
                  aria-label={s.active ? 'Desativar estudante' : 'Ativar estudante'}
                >
                  {s.active ? (
                    <>
                      <Lock className="w-4 h-4 text-rose-600" />
                      <span className="md:hidden font-medium">Desativar</span>
                    </>
                  ) : (
                    <>
                      <Unlock className="w-4 h-4 text-emerald-600" />
                      <span className="md:hidden font-medium">Ativar</span>
                    </>
                  )}
                </button>
              </div>
            ),
          },
        ]}
      />

      {/* Modal Redefinir Senha: Gera senha aleatória de 6 dígitos */}
      {isResetModalOpen && selectedStudentForReset && (
        <Modal className="bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 font-['Poppins'] flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-blue-600" />
                Redefinir Palavra-passe
              </h3>
              <button
                type="button"
                onClick={() => setIsResetModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            {/* Informações do Estudante */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between text-xs">
              <div>
                <p className="font-bold text-slate-900">{selectedStudentForReset.name}</p>
                <p className="text-[11px] text-slate-500 font-mono">
                  Nº: {selectedStudentForReset.codeNumber || 'N/A'}
                </p>
              </div>
              <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full">
                Estudante
              </span>
            </div>

            {/* Caixa da Senha de 6 Dígitos Aleatórios */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Palavra-passe Provisória Gerada (6 dígitos):
              </label>

              <div className="p-4 bg-blue-50/80 border-2 border-dashed border-blue-200 rounded-2xl flex items-center justify-between gap-2">
                <span className="text-3xl font-mono font-extrabold tracking-[0.25em] text-blue-700 select-all pl-2">
                  {generatedPassword}
                </span>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handleRegeneratePassword}
                    className="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-100/60 rounded-xl transition"
                    title="Gerar outro código aleatório"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyPassword}
                    className="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-100/60 rounded-xl transition"
                    title="Copiar para área de transferência"
                  >
                    {copied ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Copy className="w-4 h-4 text-blue-600" />
                    )}
                  </button>
                </div>
              </div>

              {copied && (
                <p className="text-[11px] text-emerald-600 font-medium mt-1 flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> Código copiado para a área de transferência!
                </p>
              )}
            </div>

            {/* Mini Informação */}
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <p className="text-[11px] text-amber-900 leading-relaxed">
                Ao confirmar, a palavra-passe do estudante será alterada para este código de 6 dígitos. No próximo login, o estudante será obrigado a definir as suas credenciais definitivas.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsResetModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isSubmittingReset}
                onClick={handleConfirmResetPassword}
                className="px-5 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl shadow-sm transition"
              >
                {isSubmittingReset ? 'A gravar...' : 'Confirmar e Aplicar'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal Novo Aluno: SOMENTE Nome, Número de Estudante e Select pra Turma */}
      {isCreateOpen && (
        <Modal>
          <form
            onSubmit={handleCreateStudent}
            className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 font-['Poppins'] flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-blue-600" />
                Registar Novo Estudante
              </h3>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            {/* Mini informação de login e senha antes do cadastro */}
            <div className="p-3 bg-blue-50/80 border border-blue-200 rounded-2xl flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
              <div className="text-[11px] text-blue-900 leading-relaxed">
                <span className="font-bold block">Política de Acesso Inicial:</span>
                O <strong>login</strong> e a <strong>senha provisória</strong> serão o número do estudante. No primeiro acesso, o estudante será obrigado a definir as suas credenciais definitivas (e-mail e nova palavra-passe).
              </div>
            </div>

            {/* 1. Nome Completo */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nome Completo do Aluno *
              </label>
              <input
                type="text"
                placeholder="Ex: Teresa Quaresma"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
              />
            </div>

            {/* 2. Número de Estudante */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Número de Estudante *
              </label>
              <input
                type="text"
                placeholder="Ex: 20240512"
                value={codeNumber}
                onChange={(e) => setCodeNumber(e.target.value)}
                required
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-mono focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
              />
            </div>

            {/* 3. Turma para Matrícula Imediata */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Turma *
              </label>
              <select
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                required
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
              >
                <option value="">-- Selecione a turma do estudante --</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.code}) - {c.shift}
                  </option>
                ))}
              </select>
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
                Registar Estudante
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
