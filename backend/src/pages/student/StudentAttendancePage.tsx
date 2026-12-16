import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { DigitalSignCard } from '../../components/attendance/DigitalSignCard';
import { QrScannerModal } from '../../components/attendance/QrScannerModal';
import { StatsCard } from '../../components/common/StatsCard';
import { StudentAttendanceSkeleton } from '../../components/common/Skeleton';
import { ResponsiveTable } from '../../components/common/ResponsiveTable';
import {
  CheckCircle2,
  XCircle,
  Clock,
  BookOpen,
  QrCode,
} from 'lucide-react';
import { StudentStats } from '../../types';

export const StudentAttendancePage: React.FC = () => {
  const [activeLists, setActiveLists] = useState<any[]>([]);
  const [stats, setStats] = useState<StudentStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'PRESENT' | 'ABSENT' | 'JUSTIFIED'>('ALL');
  const [isScannerOpen, setIsScannerOpen] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [lists, st] = await Promise.all([
        api.getStudentActiveLists(),
        api.getStudentStats(),
      ]);
      setActiveLists(lists);
      setStats(st);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filteredHistory = (stats?.recentHistory || []).filter((h) => {
    if (filter === 'ALL') return true;
    return h.status === filter;
  });

  if (loading) {
    return <StudentAttendanceSkeleton />;
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 font-['Poppins']">
            Minhas Listas de Presença
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Assinatura digital ou por QR Code nas aulas ativas e histórico pessoal de comparência.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsScannerOpen(true)}
          className="px-4 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-sm flex items-center gap-1.5 transition self-start"
        >
          <QrCode className="w-4 h-4" />
          Ler QR Code da Aula
        </button>
      </div>

      {/* Active Lists Available for Digital Signature */}
      {activeLists.length > 0 ? (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-blue-600 bg-blue-50 px-3 py-1 rounded-full w-fit border border-blue-100">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            {activeLists.length} {activeLists.length === 1 ? 'Lista Aberta para Assinatura' : 'Listas Abertas para Assinatura'}
          </div>

          <div className="grid grid-cols-1 gap-6">
            {activeLists.map((list) => (
              <DigitalSignCard key={list.id} list={list} onSignedSuccess={loadData} />
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm text-center max-w-xl mx-auto">
          <div className="w-14 h-14 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 font-['Poppins']">
            Nenhuma Lista Aberta no Momento
          </h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Assim que o professor ou delegado abrir uma lista de presença para a sua turma, ela aparecerá aqui para leitura do QR Code.
          </p>
        </div>
      )}

      {/* Stats Summary */}
      {stats && (
        <div className="space-y-4 pt-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 font-['Poppins']">
              Resumo de Assiduidade
            </h3>
            <span
              className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                stats.isBelowThreshold
                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              }`}
            >
              {stats.isBelowThreshold
                ? `Atenção: Abaixo do Limite (${stats.minRequiredPercentage ?? 75}%)`
                : `Situação Regular (≥ ${stats.minRequiredPercentage ?? 75}%)`}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <StatsCard
              label="Taxa de Frequência"
              value={`${stats.attendancePercentage}%`}
              icon={CheckCircle2}
              variant={stats.isBelowThreshold ? 'rose' : 'emerald'}
            />
            <StatsCard
              label="Aulas Assistidas"
              value={stats.attendedClasses}
              icon={BookOpen}
              variant="blue"
            />
            <StatsCard
              label="Total de Faltas"
              value={stats.absences}
              icon={XCircle}
              variant="rose"
            />
            <StatsCard
              label="Faltas Justificadas"
              value={stats.justified}
              icon={Clock}
              variant="purple"
            />
          </div>

          {/* Full History Responsive Table */}
          <ResponsiveTable
            data={filteredHistory}
            keyExtractor={(h) => h.id}
            title="Histórico Completo de Chamadas Letivas"
            searchable
            searchPlaceholder="Pesquisar por disciplina ou professor..."
            searchPredicate={(h, q) =>
              (h.subjectName || '').toLowerCase().includes(q) ||
              (h.professorName || '').toLowerCase().includes(q)
            }
            activeFilterCount={filter !== 'ALL' ? 1 : 0}
            filtersContent={
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => setFilter('ALL')}
                  className={`px-2.5 py-1 rounded-lg font-medium transition ${
                    filter === 'ALL'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Todos
                </button>
                <button
                  type="button"
                  onClick={() => setFilter('PRESENT')}
                  className={`px-2.5 py-1 rounded-lg font-medium transition ${
                    filter === 'PRESENT'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-emerald-50 text-emerald-700'
                  }`}
                >
                  Presentes
                </button>
                <button
                  type="button"
                  onClick={() => setFilter('ABSENT')}
                  className={`px-2.5 py-1 rounded-lg font-medium transition ${
                    filter === 'ABSENT'
                      ? 'bg-rose-600 text-white'
                      : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  Faltas
                </button>
                <button
                  type="button"
                  onClick={() => setFilter('JUSTIFIED')}
                  className={`px-2.5 py-1 rounded-lg font-medium transition ${
                    filter === 'JUSTIFIED'
                      ? 'bg-purple-600 text-white'
                      : 'bg-purple-50 text-purple-700'
                  }`}
                >
                  Justificadas
                </button>
              </div>
            }
            maxBodyHeightClass="max-h-[580px]"
            stickyHeader
            defaultPageSize={10}
            itemLabelSingular="chamada"
            itemLabelPlural="chamadas"
            emptyTitle="Sem chamadas registadas"
            emptyMessage="Não foram encontradas chamadas letivas com os filtros selecionados."
            mobileCardHeader={(h) => ({
              title: h.subjectName,
              subtitle: `${new Date(h.date).toLocaleDateString('pt-PT')} • ${h.sessionType}`,
              badge:
                h.status === 'PRESENT' ? (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Presente
                  </span>
                ) : h.status === 'ABSENT' ? (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                    Ausente
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                    Falta Justificada
                  </span>
                ),
            })}
            columns={[
              {
                key: 'date',
                header: 'Data',
                priority: 'hidden',
                cellClassName: 'text-slate-600',
                render: (h) => new Date(h.date).toLocaleDateString('pt-PT'),
              },
              {
                key: 'subject',
                header: 'Disciplina',
                priority: 'hidden',
                cellClassName: 'font-semibold text-slate-900',
                render: (h) => h.subjectName,
              },
              {
                key: 'professor',
                header: 'Professor',
                mobileLabel: 'Professor',
                cellClassName: 'text-slate-600',
                render: (h) => h.professorName,
              },
              {
                key: 'sessionType',
                header: 'Tipo',
                priority: 'secondary',
                mobileLabel: 'Tipo de Aula',
                cellClassName: 'text-slate-500',
                render: (h) => h.sessionType,
              },
              {
                key: 'status',
                header: 'Estado',
                priority: 'hidden',
                render: (h) => (
                  <>
                    {h.status === 'PRESENT' && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Presente
                      </span>
                    )}
                    {h.status === 'ABSENT' && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                        Ausente
                      </span>
                    )}
                    {h.status === 'JUSTIFIED' && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                        Falta Justificada
                      </span>
                    )}
                  </>
                ),
              },
            ]}
          />
        </div>
      )}

      <QrScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onSuccess={loadData}
      />
    </div>
  );
};
