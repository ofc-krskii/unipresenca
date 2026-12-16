import React, { useState, useEffect } from 'react';
import Swal from 'sweetalert2';
import { api } from '../../services/api';
import { Subject } from '../../types';
import {
  BookOpen,
  Plus,
  Search,
  Link as LinkIcon,
  Trash2,
  Clock,
  ChevronDown,
  ChevronUp,
  Pencil,
  FileSpreadsheet,
  FileType2,
} from 'lucide-react';
import { exportToExcel, exportInstitutionalPDF } from '../../utils/export';
import { Modal } from '../../components/common/Modal';
import { useAuth } from '../../context/AuthContext';

// ---- Types ----
interface DaySchedule {
  day: string;
  enabled: boolean;
  startTime: string;
  endTime: string;
}

const DAYS: { key: string; label: string }[] = [
  { key: 'MON', label: 'Segunda-feira' },
  { key: 'TUE', label: 'Terça-feira' },
  { key: 'WED', label: 'Quarta-feira' },
  { key: 'THU', label: 'Quinta-feira' },
  { key: 'FRI', label: 'Sexta-feira' },
  { key: 'SAT', label: 'Sábado' },
];

const DAY_ABBR: Record<string, string> = {
  MON: 'Seg',
  TUE: 'Ter',
  WED: 'Qua',
  THU: 'Qui',
  FRI: 'Sex',
  SAT: 'Sáb',
};

const defaultDays = (): DaySchedule[] =>
  DAYS.map((d) => ({ day: d.key, enabled: false, startTime: '08:00', endTime: '10:00' }));

const parseDays = (json?: string | null): DaySchedule[] => {
  if (!json) return defaultDays();
  try {
    const parsed = JSON.parse(json) as DaySchedule[];
    return DAYS.map((d) => {
      const found = parsed.find((p) => p.day === d.key);
      return found ?? { day: d.key, enabled: false, startTime: '08:00', endTime: '10:00' };
    });
  } catch {
    return defaultDays();
  }
};

// ---- Helper: check if a list should be open now based on schedule ----
export const isListOpenNow = (scheduleDaysJson?: string | null): boolean => {
  if (!scheduleDaysJson) return false;
  const days = parseDays(scheduleDaysJson);
  const now = new Date();
  const dayKeys = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const todayKey = dayKeys[now.getDay()];
  const todaySchedule = days.find((d) => d.day === todayKey && d.enabled);
  if (!todaySchedule) return false;

  const [sh, sm] = todaySchedule.startTime.split(':').map(Number);
  const [eh, em] = todaySchedule.endTime.split(':').map(Number);
  const start = sh * 60 + sm;
  const end = eh * 60 + em;
  const current = now.getHours() * 60 + now.getMinutes();
  return current >= start && current <= end;
};

// ---- DayToggle component ----
const DayToggle: React.FC<{
  schedule: DaySchedule;
  label: string;
  onChange: (s: DaySchedule) => void;
}> = ({ schedule, label, onChange }) => {
  return (
    <div
      className={`rounded-2xl border transition-all duration-200 overflow-hidden ${
        schedule.enabled
          ? 'border-blue-200 bg-blue-50/60'
          : 'border-slate-100 bg-slate-50/40'
      }`}
    >
      {/* Header row with toggle */}
      <div className="flex items-center justify-between px-3.5 py-2.5">
        <span
          className={`text-xs font-semibold ${
            schedule.enabled ? 'text-blue-700' : 'text-slate-500'
          }`}
        >
          {label}
        </span>
        {/* Switch */}
        <button
          type="button"
          onClick={() => onChange({ ...schedule, enabled: !schedule.enabled })}
          className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-200 focus:outline-none ${
            schedule.enabled ? 'bg-blue-600' : 'bg-slate-300'
          }`}
          aria-checked={schedule.enabled}
          role="switch"
        >
          <span
            className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
              schedule.enabled ? 'translate-x-4' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      {/* Time inputs — visible when switch is active */}
      {schedule.enabled && (
        <div className="px-3.5 pb-3 flex items-center gap-2 animate-in fade-in slide-in-from-top-1 duration-150">
          <div className="flex-1">
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">Início</label>
            <input
              type="time"
              value={schedule.startTime}
              onChange={(e) => onChange({ ...schedule, startTime: e.target.value })}
              className="w-full p-1.5 text-xs bg-white border border-blue-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
            />
          </div>
          <div className="flex-1">
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">Término</label>
            <input
              type="time"
              value={schedule.endTime}
              onChange={(e) => onChange({ ...schedule, endTime: e.target.value })}
              className="w-full p-1.5 text-xs bg-white border border-blue-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
            />
          </div>
        </div>
      )}
    </div>
  );
};

// ---- Main Page ----
export const SubjectsPage: React.FC = () => {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [expandedSchedule, setExpandedSchedule] = useState<string | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [scheduleDays, setScheduleDays] = useState<DaySchedule[]>(defaultDays());
  const [selectedClassId, setSelectedClassId] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [s, c] = await Promise.all([api.getSubjects(), api.getClasses()]);
      setSubjects(s);
      setClasses(c);
      if (c.length > 0) setSelectedClassId(c[0].id);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const updateDay = (index: number, updated: DaySchedule) => {
    setScheduleDays((prev) => prev.map((d, i) => (i === index ? updated : d)));
  };

  const openCreate = () => {
    setName('');
    setCode('');
    setScheduleDays(defaultDays());
    setIsCreateOpen(true);
  };

  const openEdit = (subj: Subject) => {
    setEditingSubject(subj);
    setName(subj.name);
    setCode(subj.code);
    setScheduleDays(parseDays(subj.scheduleDays));
    setIsEditOpen(true);
  };

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const activeDays = scheduleDays.filter((d) => d.enabled);
      await api.createSubject({
        name,
        code,
        scheduleDays: activeDays.length > 0 ? JSON.stringify(scheduleDays) : undefined,
      });
      setIsCreateOpen(false);
      setName('');
      setCode('');
      setScheduleDays(defaultDays());
      await loadData();
      Swal.fire({
        icon: 'success',
        title: 'Cadeira Criada!',
        text: 'A cadeira e o horário letivo foram configurados com sucesso.',
        timer: 1800,
        showConfirmButton: false,
      });
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'Erro ao criar',
        text: err?.message || 'Não foi possível cadastrar a cadeira.',
      });
    }
  };

  const handleUpdateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSubject) return;
    try {
      const activeDays = scheduleDays.filter((d) => d.enabled);
      await api.updateSubject(editingSubject.id, {
        name,
        code,
        scheduleDays: activeDays.length > 0 ? JSON.stringify(scheduleDays) : null,
      });
      setIsEditOpen(false);
      setEditingSubject(null);
      await loadData();
      Swal.fire({
        icon: 'success',
        title: 'Cadeira Atualizada!',
        text: 'As alterações foram gravadas com sucesso.',
        timer: 1800,
        showConfirmButton: false,
      });
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'Erro ao atualizar',
        text: err?.message || 'Falha ao atualizar a cadeira.',
      });
    }
  };

  const handleDeleteSubject = async (id: string, subjectName: string) => {
    const result = await Swal.fire({
      title: 'Tem certeza?',
      text: `Deseja eliminar a cadeira "${subjectName}"?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Sim, eliminar',
      cancelButtonText: 'Cancelar',
    });

    if (result.isConfirmed) {
      try {
        await api.deleteSubject(id);
        await loadData();
        Swal.fire({
          icon: 'success',
          title: 'Eliminada!',
          text: 'A cadeira foi removida com sucesso.',
          timer: 1800,
          showConfirmButton: false,
        });
      } catch (err: any) {
        Swal.fire({
          icon: 'error',
          title: 'Erro ao eliminar',
          text: err?.message || 'Não foi possível eliminar a cadeira.',
        });
      }
    }
  };

  const handleAssignToClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubject || !selectedClassId) return;
    try {
      await api.assignSubjectToClass(selectedClassId, selectedSubject.id);
      setIsAssignOpen(false);
      await loadData();
      Swal.fire({
        icon: 'success',
        title: 'Atribuição Concluída!',
        text: `A cadeira foi vinculada à turma com sucesso.`,
        timer: 1800,
        showConfirmButton: false,
      });
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'Erro na atribuição',
        text: err?.message || 'Não foi possível atribuir a cadeira à turma.',
      });
    }
  };

  // Export handlers
  const handleExportExcel = () => {
    const data = filtered.map((s) => {
      const days = parseDays(s.scheduleDays);
      const active = days.filter((d) => d.enabled);
      const scheduleSummary = active
        .map((d) => `${DAY_ABBR[d.day]}: ${d.startTime}-${d.endTime}`)
        .join(', ');

      return {
        Código: s.code,
        Nome: s.name,
        'Dias Semana': active.map((d) => DAY_ABBR[d.day]).join(', ') || 'N/A',
        Horário: scheduleSummary || 'Sem horário',
        'Status Atual': isListOpenNow(s.scheduleDays) ? 'Em aula' : 'Sem aula',
      };
    });

    exportToExcel(data, `Cadeiras_UniPresenca_${new Date().toISOString().split('T')[0]}`);
  };

  const handleExportPDF = () => {
    const headers = ['Código', 'Nome da Cadeira', 'Dias de Aula', 'Horário', 'Status'];
    const rows = filtered.map((s) => {
      const days = parseDays(s.scheduleDays);
      const active = days.filter((d) => d.enabled);
      const scheduleSummary = active
        .map((d) => `${DAY_ABBR[d.day]}: ${d.startTime}-${d.endTime}`)
        .join(', ');

      return [
        s.code,
        s.name,
        active.map((d) => DAY_ABBR[d.day]).join(', ') || 'Nenhum',
        scheduleSummary || 'Não definido',
        isListOpenNow(s.scheduleDays) ? 'Em aula' : 'Sem aula',
      ];
    });

    const activeNowCount = filtered.filter((s) => isListOpenNow(s.scheduleDays)).length;

    exportInstitutionalPDF({
      documentType: 'LISTAGEM ACADÉMICA',
      title: 'Catálogo Curricular e Horários das Cadeiras',
      unit: 'COORDENAÇÃO ACADÉMICA',
      institution: user?.department?.institution,
      indicators: [
        { label: 'Cadeiras Registadas', value: String(filtered.length).padStart(2, '0') },
        { label: 'Em Aula Agora', value: String(activeNowCount).padStart(2, '0'), tone: activeNowCount > 0 ? 'success' : 'default' },
      ],
      sectionTitle: 'Disciplinas e horários',
      headers,
      rows,
      columnConfigs: {
        0: { bold: true, align: 'center' },
        4: { align: 'center' },
      },
      fileName: `Cadeiras_UniPresenca_${new Date().toISOString().split('T')[0]}`,
      orientation: 'landscape',
    });
  };

  const filtered = subjects.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.code.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 font-['Poppins']">
            Cadeiras e Disciplinas
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Estrutura curricular e horários semanais com política de abertura e fechamento automático.
          </p>
        </div>

        {/* Buttons: Nova Cadeira, PDF, Excel (Mobile-friendly: text hidden sm:inline) */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={openCreate}
            className="p-2 sm:px-4 sm:py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm flex items-center justify-center gap-1.5 transition"
            title="Nova Cadeira"
            aria-label="Nova Cadeira"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Nova Cadeira</span>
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
            placeholder="Pesquisar cadeira por nome ou código..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
          />
        </div>

        {/* Subjects Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((s) => {
            const days = parseDays(s.scheduleDays);
            const activeDays = days.filter((d) => d.enabled);
            const isOpen = isListOpenNow(s.scheduleDays);
            const isExpanded = expandedSchedule === s.id;

            return (
              <div
                key={s.id}
                className="p-5 rounded-2xl border border-slate-100 bg-white hover:shadow-md transition space-y-3 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100">
                      {s.code}
                    </span>
                    {isOpen ? (
                      <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse inline-block" />
                        Em aula
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold text-slate-400 bg-slate-50 px-2 py-0.5 rounded-full border border-slate-200">
                        Sem aula
                      </span>
                    )}
                  </div>

                  <h3 className="font-bold text-base text-slate-900 mt-2 font-['Poppins']">
                    {s.name}
                  </h3>
                </div>

                {/* Expand schedule detail */}
                {activeDays.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setExpandedSchedule(isExpanded ? null : s.id)}
                    className="text-[11px] font-medium text-slate-400 hover:text-slate-600 flex items-center gap-1 transition mt-1"
                  >
                    <Clock className="w-3 h-3" />
                    {isExpanded ? 'Ocultar horário' : 'Ver horário completo'}
                    {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                  </button>
                )}

                {isExpanded && (
                  <div className="rounded-xl border border-slate-100 divide-y divide-slate-100 text-xs animate-in fade-in duration-150">
                    {activeDays.map((d) => (
                      <div key={d.day} className="flex items-center justify-between px-3 py-2">
                        <span className="font-semibold text-slate-700">
                          {DAYS.find((x) => x.key === d.day)?.label}
                        </span>
                        <span className="text-slate-500 font-mono">
                          {d.startTime} → {d.endTime}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Card footer actions */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-1">
                  <span className="text-xs text-slate-400">
                    {activeDays.length === 0
                      ? 'Sem horário'
                      : `${activeDays.length} dia${activeDays.length > 1 ? 's' : ''}/sem`}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEdit(s)}
                      className="p-1.5 sm:px-2.5 sm:py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg flex items-center gap-1 transition"
                      title="Editar Cadeira"
                      aria-label="Editar Cadeira"
                    >
                      <Pencil className="w-3.5 h-3.5 text-slate-500" />
                      <span className="hidden sm:inline">Editar</span>
                    </button>

                    <button
                      onClick={() => {
                        setSelectedSubject(s);
                        setIsAssignOpen(true);
                      }}
                      className="p-1.5 sm:px-2.5 sm:py-1 text-xs font-medium text-blue-600 hover:bg-blue-50 rounded-lg flex items-center gap-1 transition"
                      title="Atribuir à Turma"
                      aria-label="Atribuir à Turma"
                    >
                      <LinkIcon className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Atribuir</span>
                    </button>

                    <button
                      onClick={() => handleDeleteSubject(s.id, s.name)}
                      className="p-1.5 text-xs text-rose-500 hover:bg-rose-50 rounded-lg transition"
                      title="Eliminar Cadeira"
                      aria-label="Eliminar Cadeira"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal Criar Cadeira */}
      {isCreateOpen && (
        <Modal>
          <form
            onSubmit={handleCreateSubject}
            className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 font-['Poppins'] flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-blue-600" />
                Criar Nova Cadeira
              </h3>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            {/* Nome */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nome da Disciplina *
              </label>
              <input
                type="text"
                placeholder="Ex: Inteligência Artificial"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
              />
            </div>

            {/* Código */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Código Curricular *
              </label>
              <input
                type="text"
                placeholder="Ex: IA401"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                required
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl uppercase font-mono focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
              />
            </div>

            {/* Horário Semanal: Dias com Switch e Início / Término */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Dias e Horários de Aula
              </label>
              <p className="text-[11px] text-slate-400 mb-3">
                Ative os dias da semana em que a cadeira é lecionada e defina o horário de início e término. As listas abrirão e fecharão automaticamente nesses horários.
              </p>
              <div className="space-y-2">
                {scheduleDays.map((day, idx) => (
                  <DayToggle
                    key={day.day}
                    schedule={day}
                    label={DAYS[idx].label}
                    onChange={(updated) => updateDay(idx, updated)}
                  />
                ))}
              </div>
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
                className="px-5 py-2.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm transition"
              >
                Criar Cadeira
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal Editar Cadeira */}
      {isEditOpen && editingSubject && (
        <Modal>
          <form
            onSubmit={handleUpdateSubject}
            className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 font-['Poppins'] flex items-center gap-2">
                <Pencil className="w-4 h-4 text-blue-600" />
                Editar Cadeira: {editingSubject.name}
              </h3>
              <button
                type="button"
                onClick={() => setIsEditOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            {/* Nome */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nome da Disciplina *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
              />
            </div>

            {/* Código */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Código Curricular *
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                required
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl uppercase font-mono focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
              />
            </div>

            {/* Horário Semanal: Dias com Switch e Início / Término */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Dias e Horários de Aula
              </label>
              <p className="text-[11px] text-slate-400 mb-3">
                Ative ou desative os dias da semana e configure os horários de início e término.
              </p>
              <div className="space-y-2">
                {scheduleDays.map((day, idx) => (
                  <DayToggle
                    key={day.day}
                    schedule={day}
                    label={DAYS[idx].label}
                    onChange={(updated) => updateDay(idx, updated)}
                  />
                ))}
              </div>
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
                className="px-5 py-2.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm transition"
              >
                Salvar Alterações
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal Atribuir Turma */}
      {isAssignOpen && selectedSubject && (
        <Modal>
          <form
            onSubmit={handleAssignToClass}
            className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 font-['Poppins']">
                Atribuir Cadeira a Turma
              </h3>
              <button
                type="button"
                onClick={() => setIsAssignOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Vincular a cadeira <strong>{selectedSubject.name}</strong> ({selectedSubject.code}) ao plano curricular de uma turma.
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Selecionar Turma
              </label>
              <select
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                className="w-full p-2.5 text-xs border border-slate-200 rounded-xl bg-slate-50"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsAssignOpen(false)}
                className="px-4 py-2 text-xs text-slate-600 rounded-xl"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold bg-blue-600 text-white rounded-xl shadow-sm"
              >
                Atribuir à Turma
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
