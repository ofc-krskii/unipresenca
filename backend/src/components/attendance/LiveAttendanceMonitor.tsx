import React, { useState, useEffect } from 'react';
import { AttendanceList, AttendanceRecord } from '../../types';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  CheckCircle2,
  XCircle,
  Clock,
  Lock,
  Unlock,
  FileSpreadsheet,
  FileText,
  Edit2,
  UserCheck,
  Eye,
  X,
  MapPin,
  BookOpen,
  User,
  Calendar,
  QrCode,
  Plus,
  Star,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { exportInstitutionalPDF, exportToExcel } from '../../utils/export';
import { QrCodeDisplayModal } from './QrCodeDisplayModal';
import { LiveAttendanceMonitorSkeleton } from '../common/Skeleton';
import { ResponsiveTable, ResponsiveTableColumn } from '../common/ResponsiveTable';
import { Modal } from '../common/Modal';

function formatScore(score?: number | null): string {
  if (score === null || score === undefined) return '—';
  return score > 0 ? `+${score}` : `${score}`;
}

interface LiveAttendanceMonitorProps {
  listId: string;
  onCloseList?: () => void;
  canManage?: boolean;
  compactHeader?: boolean;
  fillHeight?: boolean;
}

export const LiveAttendanceMonitor: React.FC<LiveAttendanceMonitorProps> = ({
  listId,
  canManage = true,
  compactHeader = false,
  fillHeight = false,
}) => {
  const { user } = useAuth();
  const isDelegate = user?.role === 'DELEGATE';

  const [list, setList] = useState<AttendanceList | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'PRESENT' | 'ABSENT' | 'JUSTIFIED'>('ALL');
  const [editingRecord, setEditingRecord] = useState<AttendanceRecord | null>(null);
  const [correctStatus, setCorrectStatus] = useState<'PRESENT' | 'ABSENT' | 'JUSTIFIED'>('PRESENT');
  const [correctReason, setCorrectReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [scoringRecord, setScoringRecord] = useState<AttendanceRecord | null>(null);
  const [scoreInput, setScoreInput] = useState('2');
  const [scoreSaving, setScoreSaving] = useState(false);

  const fetchList = async () => {
    try {
      const data = await api.getAttendanceList(listId);
      setList(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchList();
    // Poll every 5 seconds for live signatures when list is OPEN
    const interval = setInterval(() => {
      if (list?.status === 'OPEN') {
        fetchList();
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [listId, list?.status]);

  const handleToggleStatus = async () => {
    if (!list) return;
    try {
      if (list.status === 'OPEN') {
        await api.closeAttendanceList(list.id);
      } else {
        await api.openAttendanceList(list.id);
      }
      fetchList();
    } catch (err) {
      console.error(err);
    }
  };

  const handleManualMark = async (
    record: AttendanceRecord,
    targetStatus: 'PRESENT' | 'ABSENT' = 'PRESENT',
  ) => {
    setMarkingId(record.id);
    try {
      await api.markManualAttendance(
        record.id,
        targetStatus,
        targetStatus === 'PRESENT'
          ? isDelegate
            ? 'Presença marcada manualmente pelo delegado (colega sem dispositivo)'
            : 'Presença marcada manualmente pelo docente'
          : 'Marcação manual anulada pelo delegado',
      );
      await fetchList();
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title:
          targetStatus === 'PRESENT'
            ? `Presença marcada para ${record.student.name}`
            : `Marcação anulada para ${record.student.name}`,
        showConfirmButton: false,
        timer: 2200,
        timerProgressBar: true,
      });
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'Erro ao registar presença',
        text: err?.message || 'Não foi possível concluir a marcação manual.',
      });
    } finally {
      setMarkingId(null);
    }
  };

  const handleSaveCorrection = async () => {
    if (!editingRecord || !correctReason.trim()) return;
    setIsSubmitting(true);
    try {
      await api.correctRecord(editingRecord.id, correctStatus, correctReason);
      setEditingRecord(null);
      setCorrectReason('');
      fetchList();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const openScoreModal = (record: AttendanceRecord) => {
    setScoringRecord(record);
    setScoreInput(
      record.score !== null && record.score !== undefined ? String(record.score) : '2',
    );
  };

  const handleSaveScore = async (scoreToSave: number | null) => {
    if (!scoringRecord) return;
    setScoreSaving(true);
    try {
      await api.assignRecordScore(scoringRecord.id, scoreToSave);
      const targetName = scoringRecord.student.name;
      setScoringRecord(null);
      await fetchList();
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title:
          scoreToSave === null
            ? `Nota removida de ${targetName}`
            : `Nota ${formatScore(scoreToSave)} registada para ${targetName}`,
        showConfirmButton: false,
        timer: 2200,
        timerProgressBar: true,
      });
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'Não foi possível guardar a nota',
        text: err?.message || 'Verifique as permissões desta lista.',
      });
    } finally {
      setScoreSaving(false);
    }
  };

  const handleExportPDF = () => {
    if (!list || !list.records) return;
    // Delegate exports normally without scores; Professor/Coordinator exports include Nota
    const headers = isDelegate
      ? ['Nº Mecanográfico', 'Nome do Estudante', 'Estado', 'Hora Assinatura', 'Método']
      : ['Nº Mecanográfico', 'Nome do Estudante', 'Estado', 'Nota', 'Hora Assinatura', 'Método'];

    const rows = list.records.map((r) => {
      const statusText =
        r.status === 'PRESENT' ? 'PRESENTE' : r.status === 'JUSTIFIED' ? 'JUSTIFICADO' : 'AUSENTE';
      const signedTime = r.signedAt
        ? new Date(r.signedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : '-';
      const method = r.signatureMethod || '-';

      if (isDelegate) {
        return [r.student.codeNumber || 'N/A', r.student.name, statusText, signedTime, method];
      }
      return [
        r.student.codeNumber || 'N/A',
        r.student.name,
        statusText,
        formatScore(r.score),
        signedTime,
        method,
      ];
    });

    exportInstitutionalPDF({
      documentType: 'FOLHA DE PRESENÇA',
      title: `${list.subject.name} — ${list.class.name}`,
      subtitle: `Lista ${list.code} • ${list.status === 'OPEN' ? 'Aberta' : 'Fechada'}`,
      unit: isDelegate ? 'DELEGADO DE TURMA' : 'REGISTO LETIVO',
      institution: user?.department?.institution,
      indicators: [
        {
          label: 'Presentes',
          value: String(stats.presentStudents).padStart(2, '0'),
          tone: 'success',
        },
        {
          label: 'Ausências',
          value: String(stats.absentStudents).padStart(2, '0'),
          tone: stats.absentStudents > 0 ? 'danger' : 'default',
        },
        {
          label: 'Justificadas',
          value: String(stats.justifiedStudents).padStart(2, '0'),
          tone: stats.justifiedStudents > 0 ? 'warning' : 'default',
        },
        {
          label: 'Taxa de Assiduidade',
          value: `${stats.attendancePercentage}%`,
        },
      ],
      metadata: [
        { label: 'Código da Lista', value: list.code },
        { label: 'Data da Aula', value: new Date(list.date).toLocaleDateString('pt-PT') },
        { label: 'Docente', value: list.professor.name },
        { label: 'Sala', value: list.room || list.class?.room || 'Não informada' },
      ],
      sectionTitle: 'Registo nominal de presenças',
      headers,
      rows,
      columnConfigs: isDelegate
        ? {
            0: { bold: true, align: 'left' },
            2: { align: 'center' },
            3: { align: 'center' },
          }
        : {
            0: { bold: true, align: 'left' },
            2: { align: 'center' },
            3: { align: 'center' },
            4: { align: 'center' },
          },
      fileName: `Presencas_${list.code}`,
      orientation: isDelegate ? 'portrait' : 'landscape',
    });
  };

  const handleExportExcel = () => {
    if (!list || !list.records) return;
    const data = list.records.map((r) => {
      const base: Record<string, any> = {
        Lista: list.code,
        Disciplina: list.subject.name,
        Turma: list.class.name,
        Data: new Date(list.date).toLocaleDateString('pt-PT'),
        'Nº Mecanográfico': r.student.codeNumber || 'N/A',
        Nome: r.student.name,
        Email: r.student.email,
        Estado: r.status === 'PRESENT' ? 'Presente' : r.status === 'JUSTIFIED' ? 'Justificado' : 'Ausente',
      };
      if (!isDelegate) {
        base['Nota'] = formatScore(r.score);
      }
      base['Hora Assinatura'] = r.signedAt || '';
      base['Método'] = r.signatureMethod || '';
      return base;
    });
    exportToExcel(data, `Presencas_${list.code}`);
  };

  if (loading) {
    return (
      <LiveAttendanceMonitorSkeleton
        compactHeader={compactHeader}
        fillHeight={fillHeight}
      />
    );
  }

  if (!list) {
    return (
      <div
        className={`bg-white rounded-2xl p-8 border border-slate-100 text-center text-slate-500 ${
          fillHeight ? 'h-full flex items-center justify-center' : ''
        }`}
      >
        Lista não encontrada.
      </div>
    );
  }

  const stats = list.statistics || {
    totalStudents: list.records?.length || 0,
    presentStudents: list.records?.filter((r) => r.status === 'PRESENT').length || 0,
    absentStudents: list.records?.filter((r) => r.status === 'ABSENT').length || 0,
    justifiedStudents: list.records?.filter((r) => r.status === 'JUSTIFIED').length || 0,
    attendancePercentage: 0,
  };

  const filteredRecords = (list.records || []).filter((r) => {
    const matchesSearch =
      r.student.name.toLowerCase().includes(search.toLowerCase()) ||
      (r.student.codeNumber && r.student.codeNumber.toLowerCase().includes(search.toLowerCase()));
    if (!matchesSearch) return false;
    if (filter === 'ALL') return true;
    return r.status === filter;
  });

  const renderSignatureMethod = (method?: string | null) => {
    if (method === 'DIGITAL_STUDENT') {
      return <span className="text-blue-600 font-medium">Digital (Aluno)</span>;
    }
    if (method === 'QR_STUDENT') {
      return <span className="text-indigo-600 font-medium">QR Code (Aluno)</span>;
    }
    if (method === 'MANUAL_DELEGATE') {
      return <span className="text-purple-600 font-medium">Manual (Delegado)</span>;
    }
    if (method === 'MANUAL_PROFESSOR') {
      return <span className="text-amber-600 font-medium">Manual (Professor)</span>;
    }
    return '—';
  };

  return (
    <div className={fillHeight ? 'h-full min-h-0 flex flex-col gap-3' : 'space-y-4'}>
      {/* Top Banner — compact when compactHeader=true (only header & action buttons) */}
      <div
        className={`bg-white rounded-2xl border border-slate-100 shadow-sm ${
          compactHeader ? 'p-3 sm:p-3.5' : 'p-5 sm:p-6'
        } ${fillHeight ? 'flex-shrink-0' : ''}`}
      >
        <div
          className={`flex flex-col md:flex-row md:items-center justify-between gap-3 ${
            compactHeader ? '' : 'pb-5 border-b border-slate-100'
          }`}
        >
          <div className="min-w-0">
            <div className="flex items-center flex-wrap gap-2">
              <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100">
                {list.code}
              </span>
              <span
                className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                  list.status === 'OPEN'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {list.status === 'OPEN' && (
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                )}
                {list.status === 'OPEN' ? 'Aberta' : 'Fechada'}
              </span>
              {compactHeader && (
                <span className="text-xs font-semibold text-slate-600">
                  {stats.presentStudents}/{stats.totalStudents} presentes ({stats.attendancePercentage}%)
                </span>
              )}
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 mt-1 font-['Poppins'] truncate">
              {list.subject.name} — {list.class.name}
            </h2>
            {!compactHeader && (
              <p className="text-xs text-slate-500 mt-0.5">
                Docente: {list.professor.name} | Data: {new Date(list.date).toLocaleDateString('pt-PT')} | Tipo: {list.sessionType}
              </p>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
            {canManage && list.status === 'OPEN' && (
              <button
                type="button"
                onClick={() => setShowQrModal(true)}
                className="px-3 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-sm flex items-center gap-1.5 transition"
              >
                <QrCode className="w-3.5 h-3.5" />
                QR Code
              </button>
            )}
            {compactHeader && (
              <button
                type="button"
                onClick={() => setShowDetailsModal(true)}
                className="px-3 py-2 text-xs font-semibold bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl border border-blue-200 flex items-center gap-1.5 transition"
              >
                <Eye className="w-3.5 h-3.5" />
                Detalhes
              </button>
            )}
            <button
              onClick={handleExportPDF}
              className="px-3 py-2 text-xs font-medium bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl border border-slate-200 flex items-center gap-1.5 transition"
            >
              <FileText className="w-3.5 h-3.5 text-rose-600" />
              PDF
            </button>
            <button
              onClick={handleExportExcel}
              className="px-3 py-2 text-xs font-medium bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl border border-slate-200 flex items-center gap-1.5 transition"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              Excel
            </button>

            {canManage && (
              <button
                onClick={handleToggleStatus}
                className={`px-3.5 py-2 text-xs font-semibold rounded-xl flex items-center gap-1.5 text-white transition shadow-sm ${
                  list.status === 'OPEN'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {list.status === 'OPEN' ? (
                  <>
                    <Lock className="w-3.5 h-3.5" /> Fechar Lista
                  </>
                ) : (
                  <>
                    <Unlock className="w-3.5 h-3.5" /> Reabrir Lista
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Full inline progress & counters only when not compactHeader */}
        {!compactHeader && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5">
              <div className="p-3.5 bg-blue-50/60 rounded-xl border border-blue-100">
                <div className="text-xs text-blue-600 font-medium">Presentes</div>
                <div className="text-2xl font-extrabold text-blue-900 mt-0.5">
                  {stats.presentStudents} / {stats.totalStudents}
                </div>
                <div className="text-[11px] text-blue-600/80 mt-0.5">
                  {stats.attendancePercentage}% de comparência
                </div>
              </div>

              <div className="p-3.5 bg-rose-50/60 rounded-xl border border-rose-100">
                <div className="text-xs text-rose-600 font-medium">Ausentes</div>
                <div className="text-2xl font-extrabold text-rose-900 mt-0.5">
                  {stats.absentStudents}
                </div>
                <div className="text-[11px] text-rose-600/80 mt-0.5">
                  {stats.totalStudents > 0
                    ? Math.round((stats.absentStudents / stats.totalStudents) * 100)
                    : 0}
                  % ausência
                </div>
              </div>

              <div className="p-3.5 bg-purple-50/60 rounded-xl border border-purple-100">
                <div className="text-xs text-purple-600 font-medium">Justificados</div>
                <div className="text-2xl font-extrabold text-purple-900 mt-0.5">
                  {stats.justifiedStudents}
                </div>
                <div className="text-[11px] text-purple-600/80 mt-0.5">Com atestado/motivo</div>
              </div>

              <div className="p-3.5 bg-emerald-50/60 rounded-xl border border-emerald-100">
                <div className="text-xs text-emerald-600 font-medium">Estado da Sessão</div>
                <div className="text-lg font-bold text-emerald-900 mt-1 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  {list.status === 'OPEN' ? 'Ativa' : 'Encerrada'}
                </div>
                <div className="text-[11px] text-emerald-700/80 mt-0.5">
                  {list.status === 'OPEN' ? 'Recebendo assinaturas' : 'Leitura apenas'}
                </div>
              </div>
            </div>

            <div className="mt-4">
              <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1.5">
                <span>Progresso da Presença</span>
                <span>{stats.attendancePercentage}%</span>
              </div>
              <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-600 to-emerald-500 rounded-full transition-all duration-500"
                  style={{ width: `${stats.attendancePercentage}%` }}
                />
              </div>
            </div>
          </>
        )}
      </div>

      {/* Student List Responsive Table & Search */}
      <ResponsiveTable
        data={filteredRecords}
        keyExtractor={(r) => r.id}
        fillHeight={fillHeight}
        stickyHeader={fillHeight}
        enablePagination={!fillHeight}
        defaultPageSize={12}
        searchable
        searchPlaceholder="Pesquisar por aluno ou nº mecanográfico..."
        searchValue={search}
        onSearchChange={setSearch}
        activeFilterCount={filter !== 'ALL' ? 1 : 0}
        filtersContent={
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => setFilter('ALL')}
              className={`px-2.5 py-1 rounded-lg font-medium transition ${
                filter === 'ALL' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Todos ({list.records?.length || 0})
            </button>
            <button
              type="button"
              onClick={() => setFilter('PRESENT')}
              className={`px-2.5 py-1 rounded-lg font-medium transition ${
                filter === 'PRESENT'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
              }`}
            >
              Presentes ({stats.presentStudents})
            </button>
            <button
              type="button"
              onClick={() => setFilter('ABSENT')}
              className={`px-2.5 py-1 rounded-lg font-medium transition ${
                filter === 'ABSENT'
                  ? 'bg-rose-600 text-white'
                  : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
              }`}
            >
              Ausentes ({stats.absentStudents})
            </button>
            <button
              type="button"
              onClick={() => setFilter('JUSTIFIED')}
              className={`px-2.5 py-1 rounded-lg font-medium transition ${
                filter === 'JUSTIFIED'
                  ? 'bg-purple-600 text-white'
                  : 'bg-purple-50 text-purple-700 hover:bg-purple-100'
              }`}
            >
              Justificados ({stats.justifiedStudents})
            </button>
          </div>
        }
        itemLabelSingular="estudante"
        itemLabelPlural="estudantes"
        emptyTitle="Nenhum registo encontrado"
        emptyMessage="Nenhum registo encontrado com os filtros selecionados."
        mobileCardHeader={(r) => ({
          title: r.student.name,
          subtitle: `Nº ${r.student.codeNumber || '—'} • ${r.student.email}`,
          badge:
            r.status === 'PRESENT' ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Presente
              </span>
            ) : r.status === 'ABSENT' ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                <XCircle className="w-3 h-3 text-rose-600" /> Ausente
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                <Clock className="w-3 h-3 text-purple-600" /> Justificado
              </span>
            ),
        })}
        columns={
          [
            {
              key: 'student',
              header: 'Estudante',
              priority: 'hidden',
              render: (r) => (
                <>
                  <div className="font-semibold text-slate-900">{r.student.name}</div>
                  <div className="text-[11px] text-slate-400">{r.student.email}</div>
                </>
              ),
            },
            {
              key: 'codeNumber',
              header: 'Nº Mecanográfico',
              priority: 'hidden',
              cellClassName: 'text-slate-600 font-mono',
              render: (r) => r.student.codeNumber || '—',
            },
            {
              key: 'status',
              header: 'Estado',
              priority: 'hidden',
              render: (r) =>
                r.status === 'PRESENT' ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Presente
                  </span>
                ) : r.status === 'ABSENT' ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                    <XCircle className="w-3 h-3 text-rose-600" /> Ausente
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                    <Clock className="w-3 h-3 text-purple-600" /> Justificado
                  </span>
                ),
            },
            {
              key: 'score',
              header: 'Nota',
              mobileLabel: 'Nota',
              render: (r) => {
                const hasScore = r.score !== null && r.score !== undefined;
                const delegateCanScore =
                  isDelegate && list.status === 'OPEN' && r.status === 'PRESENT' && !hasScore;
                const profCanScore = !isDelegate && canManage;

                if (profCanScore) {
                  return (
                    <button
                      type="button"
                      onClick={() => openScoreModal(r)}
                      title={hasScore ? 'Alterar nota' : 'Atribuir nota'}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                        hasScore
                          ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200'
                          : 'bg-slate-50 hover:bg-amber-50 text-slate-600 hover:text-amber-700 border border-slate-200'
                      }`}
                    >
                      {hasScore ? (
                        <>
                          <span>{formatScore(r.score)}</span>
                          <Edit2 className="w-2.5 h-2.5 opacity-70" />
                        </>
                      ) : (
                        <>
                          <Plus className="w-3 h-3" />
                          <span>Nota</span>
                        </>
                      )}
                    </button>
                  );
                }

                if (hasScore) {
                  return (
                    <span
                      title="Nota atribuída (apenas o professor pode alterar)"
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200"
                    >
                      {formatScore(r.score)}
                    </span>
                  );
                }

                if (delegateCanScore && canManage) {
                  return (
                    <button
                      type="button"
                      onClick={() => openScoreModal(r)}
                      title="Atribuir nota a estudante presente"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 transition"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Nota</span>
                    </button>
                  );
                }

                return <span className="text-slate-400">—</span>;
              },
            },
            {
              key: 'signedAt',
              header: 'Hora de Assinatura',
              priority: 'secondary',
              mobileLabel: 'Hora de Assinatura',
              render: (r) =>
                r.signedAt ? (
                  <span className="font-medium text-slate-900">
                    {new Date(r.signedAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}
                  </span>
                ) : (
                  <span className="text-slate-400">—</span>
                ),
            },
            {
              key: 'method',
              header: 'Método',
              priority: 'secondary',
              mobileLabel: 'Método de Validação',
              cellClassName: 'text-slate-500 text-[11px]',
              render: (r) => renderSignatureMethod(r.signatureMethod),
            },
            ...(canManage
              ? [
                  {
                    key: 'actions',
                    header: 'Ação',
                    align: 'right' as const,
                    mobileRole: 'actions' as const,
                    render: (r: AttendanceRecord) => {
                      const hasScore = r.score !== null && r.score !== undefined;
                      return (
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          {list.status === 'OPEN' && r.status !== 'PRESENT' && (
                            <button
                              type="button"
                              disabled={markingId === r.id}
                              onClick={() => handleManualMark(r, 'PRESENT')}
                              title="Marcar presença manualmente (colega sem dispositivo)"
                              className="px-2.5 py-1.5 text-[11px] bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg font-semibold transition inline-flex items-center gap-1 disabled:opacity-50"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              {markingId === r.id ? 'A marcar...' : 'Marcar Presença'}
                            </button>
                          )}

                          {isDelegate &&
                            list.status === 'OPEN' &&
                            r.status === 'PRESENT' &&
                            r.signatureMethod === 'MANUAL_DELEGATE' &&
                            !hasScore && (
                              <button
                                type="button"
                                disabled={markingId === r.id}
                                onClick={() => handleManualMark(r, 'ABSENT')}
                                title="Anular marcação manual"
                                className="px-2.5 py-1.5 text-[11px] bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg font-medium transition inline-flex items-center gap-1 disabled:opacity-50"
                              >
                                <XCircle className="w-3 h-3" />
                                Anular
                              </button>
                            )}

                          {!isDelegate && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingRecord(r);
                                setCorrectStatus(r.status);
                                setCorrectReason('');
                              }}
                              className="px-2.5 py-1.5 text-xs text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg font-medium transition inline-flex items-center gap-1"
                            >
                              <Edit2 className="w-3 h-3" />
                              Retificar
                            </button>
                          )}
                        </div>
                      );
                    },
                  },
                ]
              : []),
          ] as ResponsiveTableColumn<AttendanceRecord>[]
        }
      />

      {/* Modal for List Details (triggered by Detalhes button in compact mode) */}
      {showDetailsModal && (
        <Modal>
          <div className="bg-white rounded-2xl p-5 sm:p-6 max-w-lg w-full shadow-2xl border border-slate-100 space-y-4 animate-in fade-in duration-150">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100">
                    {list.code}
                  </span>
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                      list.status === 'OPEN'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {list.status === 'OPEN' ? 'Aberta' : 'Fechada'}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 mt-1 font-['Poppins']">
                  Detalhes da Lista de Presença
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowDetailsModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Metadata grid */}
            <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200/70 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-blue-600" /> Cadeira:
                </span>
                <span className="font-semibold text-slate-900 text-right">{list.subject.name}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-blue-600" /> Docente:
                </span>
                <span className="font-semibold text-slate-900 text-right">{list.professor.name}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-blue-600" /> Data / Sessão:
                </span>
                <span className="font-semibold text-slate-900 text-right">
                  {new Date(list.date).toLocaleDateString('pt-PT')} • {list.sessionType}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-blue-600" /> Sala:
                </span>
                <span className="font-semibold text-slate-900 text-right">
                  {list.room || list.class.room || '—'}
                </span>
              </div>
              {list.topic && (
                <div className="pt-1.5 border-t border-slate-200/70">
                  <span className="text-slate-500 block mb-0.5">Sumário / Tópico:</span>
                  <span className="font-medium text-slate-800">{list.topic}</span>
                </div>
              )}
              {(list as any).scheduledEnd && (
                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-200/70">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-blue-600" /> Término previsto:
                  </span>
                  <span className="font-semibold text-slate-900">
                    {new Date((list as any).scheduledEnd).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              )}
            </div>

            {/* Stats counters */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="p-3 bg-blue-50/70 rounded-xl border border-blue-100 text-center">
                <div className="text-[11px] text-blue-600 font-medium">Presentes</div>
                <div className="text-lg font-extrabold text-blue-900">
                  {stats.presentStudents}/{stats.totalStudents}
                </div>
              </div>
              <div className="p-3 bg-rose-50/70 rounded-xl border border-rose-100 text-center">
                <div className="text-[11px] text-rose-600 font-medium">Ausentes</div>
                <div className="text-lg font-extrabold text-rose-900">{stats.absentStudents}</div>
              </div>
              <div className="p-3 bg-purple-50/70 rounded-xl border border-purple-100 text-center">
                <div className="text-[11px] text-purple-600 font-medium">Justificados</div>
                <div className="text-lg font-extrabold text-purple-900">{stats.justifiedStudents}</div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                <span>Progresso da Presença</span>
                <span>{stats.attendancePercentage}%</span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-600 to-emerald-500 rounded-full"
                  style={{ width: `${stats.attendancePercentage}%` }}
                />
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowDetailsModal(false)}
                className="px-4 py-1.5 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-xl transition"
              >
                Fechar
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal for Audit Correction */}
      {editingRecord && (
        <Modal>
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-slate-100 animate-in fade-in duration-150">
            <h3 className="text-base font-bold text-slate-900 font-['Poppins']">
              Retificar Presença (Auditoria)
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Estudante: <strong>{editingRecord.student.name}</strong> ({editingRecord.student.codeNumber || 'N/A'})
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Novo Estado de Presença
                </label>
                <select
                  value={correctStatus}
                  onChange={(e) => setCorrectStatus(e.target.value as any)}
                  className="w-full p-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20"
                >
                  <option value="PRESENT">PRESENTE</option>
                  <option value="ABSENT">AUSENTE</option>
                  <option value="JUSTIFIED">JUSTIFICADO (Falta Justificada)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Motivo da Alteração (Obrigatório para Auditoria)
                </label>
                <textarea
                  value={correctReason}
                  onChange={(e) => setCorrectReason(e.target.value)}
                  placeholder="Ex: Apresentou atestado médico / Problema de conectividade no portal..."
                  rows={3}
                  className="w-full p-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end space-x-2">
              <button
                onClick={() => setEditingRecord(null)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-xl font-medium"
              >
                Cancelar
              </button>
              <button
                onClick={handleSaveCorrection}
                disabled={!correctReason.trim() || isSubmitting}
                className="px-4 py-1.5 text-xs bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 disabled:opacity-50"
              >
                {isSubmitting ? 'A gravar...' : 'Gravar Retificação'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal for Participation Score (+Nota) */}
      {scoringRecord && (
        <Modal>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const num = Number(scoreInput);
              if (Number.isNaN(num)) return;
              handleSaveScore(num);
            }}
            className="bg-white rounded-2xl p-5 max-w-sm w-full shadow-2xl border border-slate-100 space-y-4 animate-in fade-in duration-150"
          >
            <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Star className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 font-['Poppins']">
                    {isDelegate ? 'Atribuir Nota na Lista' : 'Nota na Lista de Presença'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {scoringRecord.student.name} ({scoringRecord.student.codeNumber || '—'})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setScoringRecord(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Pontuação / Nota (ex: +2)
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2.5">
                {[0.5, 1, 2, 3, 5].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setScoreInput(String(preset))}
                    className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition ${
                      Number(scoreInput) === preset
                        ? 'bg-amber-500 text-white border-amber-500'
                        : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                    }`}
                  >
                    +{preset}
                  </button>
                ))}
              </div>
              <input
                type="number"
                step="0.5"
                value={scoreInput}
                onChange={(e) => setScoreInput(e.target.value)}
                required
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
              {isDelegate && (
                <p className="text-[10px] text-amber-700 mt-1.5">
                  Atenção: após atribuir, apenas o professor poderá alterar ou remover esta nota.
                </p>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
              {!isDelegate && scoringRecord.score !== null && scoringRecord.score !== undefined ? (
                <button
                  type="button"
                  disabled={scoreSaving}
                  onClick={() => handleSaveScore(null)}
                  className="px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition disabled:opacity-50"
                >
                  Remover
                </button>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setScoringRecord(null)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-xl font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={scoreSaving || scoreInput.trim() === '' || Number.isNaN(Number(scoreInput))}
                  className="px-4 py-1.5 text-xs bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-semibold disabled:opacity-50"
                >
                  {scoreSaving ? 'A guardar...' : 'Guardar Nota'}
                </button>
              </div>
            </div>
          </form>
        </Modal>
      )}

      {/* Dynamic QR Code Projection Modal */}
      <QrCodeDisplayModal
        isOpen={showQrModal}
        onClose={() => setShowQrModal(false)}
        listId={list.id}
        listCode={list.code}
        subjectName={list.subject.name}
        className={list.class.name}
        presentStudents={stats.presentStudents}
        totalStudents={stats.totalStudents}
        onTokenConsumed={fetchList}
      />
    </div>
  );
};
