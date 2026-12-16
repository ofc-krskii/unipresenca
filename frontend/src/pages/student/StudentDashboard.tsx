import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import { DigitalSignCard } from '../../components/attendance/DigitalSignCard';
import { QrScannerModal } from '../../components/attendance/QrScannerModal';
import { StatsCard } from '../../components/common/StatsCard';
import { ResponsiveTable } from '../../components/common/ResponsiveTable';
import { DashboardHero } from '../../components/common/DashboardHero';
import {
  CheckCircle2,
  XCircle,
  Clock,
  BookOpen,
  QrCode,
  Calendar,
  ClipboardList,
} from 'lucide-react';
import { StudentStats } from '../../types';

const DAY_SHORT: Record<number, string> = {
  1: 'Seg',
  2: 'Ter',
  3: 'Qua',
  4: 'Qui',
  5: 'Sex',
  6: 'Sáb',
};

function resolveNextClassLabel(schedules: any[]): string {
  if (!schedules || schedules.length === 0) return 'Sem horário';
  const now = new Date();
  const todayJs = now.getDay(); // 0=Sun..6=Sat
  const todayNum = todayJs === 0 ? 7 : todayJs;
  const nowHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  const ranked = schedules
    .map((s) => {
      const dayNum = Number(s.dayOfWeek) || 1;
      let offset = (dayNum - todayNum + 7) % 7;
      if (offset === 0 && s.endTime && s.endTime <= nowHHMM) {
        offset = 7;
      }
      return { s, offset };
    })
    .sort((a, b) => {
      if (a.offset !== b.offset) return a.offset - b.offset;
      return String(a.s.startTime || '').localeCompare(String(b.s.startTime || ''));
    });

  const next = ranked[0];
  if (!next) return 'Sem horário';
  const subj = next.s.subject?.code || next.s.subject?.name || 'Aula';
  if (next.offset === 0) {
    return `${next.s.startTime} • ${subj}`;
  }
  return `${DAY_SHORT[next.s.dayOfWeek] || 'Próx.'} ${next.s.startTime}`;
}

export const StudentDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [activeLists, setActiveLists] = useState<any[]>([]);
  const [stats, setStats] = useState<StudentStats | null>(null);
  const [schedules, setSchedules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isScannerOpen, setIsScannerOpen] = useState(false);

  useEffect(() => {
    void loadData();
  }, []);

  const loadData = async () => {
    try {
      const [lists, st, sched] = await Promise.all([
        api.getStudentActiveLists(),
        api.getStudentStats(),
        api.getSchedules().catch(() => []),
      ]);
      setActiveLists(lists);
      setStats(st);
      setSchedules(sched || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const nextClassLabel = useMemo(() => resolveNextClassLabel(schedules), [schedules]);

  if (loading) {
    return (
      <div className="space-y-6 max-w-5xl mx-auto">
        <div className="h-44 bg-[#211E46]/15 rounded-3xl animate-pulse" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white rounded-2xl border border-[#ECECF2] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const currentOpenList = activeLists.length > 0 ? activeLists[0] : null;
  const minRequired = stats?.minRequiredPercentage ?? 75;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Premium Hero + Quick Shortcuts */}
      {stats && (
        <DashboardHero
          eyebrow="Assiduidade Académica"
          primaryValue={`${stats.attendancePercentage}%`}
          primaryLabel="Taxa de assiduidade"
          badgeText={
            stats.isBelowThreshold
              ? `Abaixo do mínimo (${minRequired}%)`
              : `Situação Regular (≥ ${minRequired}%)`
          }
          badgeTone={stats.isBelowThreshold ? 'magenta' : 'turquoise'}
          metrics={[
            { label: 'Aulas frequentadas', value: stats.attendedClasses },
            { label: 'Faltas acumuladas', value: stats.absences },
            { label: 'Próxima aula', value: nextClassLabel },
          ]}
          ctaLabel="Confirmar QR"
          ctaIcon={QrCode}
          onCtaClick={() => setIsScannerOpen(true)}
          shortcuts={[
            {
              label: 'Confirmar QR',
              icon: QrCode,
              tone: 'turquoise',
              onClick: () => setIsScannerOpen(true),
            },
            {
              label: 'Presenças',
              icon: ClipboardList,
              tone: 'purple',
              onClick: () => navigate('/student/attendance'),
            },
            {
              label: 'Horário',
              icon: Calendar,
              tone: 'gold',
              onClick: () => navigate('/student/schedule'),
            },
            {
              label: 'Cadeiras',
              icon: BookOpen,
              tone: 'magenta',
              onClick: () => navigate('/student/subjects'),
            },
          ]}
        />
      )}

      {/* Detailed KPIs */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          <StatsCard
            label="Taxa de Frequência"
            value={`${stats.attendancePercentage}%`}
            icon={CheckCircle2}
            variant={stats.isBelowThreshold ? 'magenta' : 'turquoise'}
            compactOnMobile
          />
          <StatsCard
            label="Aulas Frequentadas"
            value={stats.attendedClasses}
            icon={BookOpen}
            variant="purple"
            compactOnMobile
          />
          <StatsCard
            label="Faltas Acumuladas"
            value={stats.absences}
            icon={XCircle}
            variant="magenta"
            compactOnMobile
          />
          <StatsCard
            label="Faltas Justificadas"
            value={stats.justified}
            icon={Clock}
            variant="gold"
            compactOnMobile
          />
        </div>
      )}

      {/* Active Attendance List Card */}
      {currentOpenList ? (
        <DigitalSignCard list={currentOpenList} onSignedSuccess={loadData} />
      ) : (
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-[#ECECF2] shadow-[0_6px_24px_-6px_rgba(33,30,70,0.05)] text-center max-w-xl mx-auto">
          <div className="w-12 h-12 rounded-2xl bg-[#12AAA5]/12 text-[#12AAA5] flex items-center justify-center mx-auto mb-3 border border-[#12AAA5]/20">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-[#24243A] font-['Poppins']">
            Nenhuma Lista Aberta no Momento
          </h3>
          <p className="text-xs text-[#85869A] mt-1 max-w-sm mx-auto leading-relaxed">
            Assim que o professor ou delegado abrir a chamada para a sua turma, ela aparecerá aqui para confirmação imediata.
          </p>
        </div>
      )}

      {/* Subject Attendance Breakdown & History */}
      {stats && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl p-5 border border-[#ECECF2] shadow-[0_6px_24px_-6px_rgba(33,30,70,0.05)]">
            <h4 className="text-sm font-bold text-[#24243A] font-['Poppins'] mb-3.5">
              Frequência por Cadeira
            </h4>
            {stats.bySubject.length === 0 ? (
              <p className="text-xs text-[#85869A]">Ainda não existem aulas registadas por disciplina.</p>
            ) : (
              <div className="space-y-3.5">
                {stats.bySubject.map((s) => {
                  const ok = s.attendancePercentage >= minRequired;
                  return (
                    <div key={s.code} className="space-y-1.5">
                      <div className="flex justify-between text-xs gap-2">
                        <span className="font-semibold text-[#24243A] truncate">
                          {s.name} <span className="text-[#85869A] font-normal">({s.code})</span>
                        </span>
                        <span className="font-bold text-[#24243A] flex-shrink-0">
                          {s.attendedClasses}/{s.totalClasses} ({s.attendancePercentage}%)
                        </span>
                      </div>
                      <div className="w-full bg-[#F8F8FC] border border-[#ECECF2] h-2.5 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            ok ? 'bg-[#12AAA5]' : 'bg-[#C51B83]'
                          }`}
                          style={{ width: `${s.attendancePercentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <ResponsiveTable
            data={stats.recentHistory}
            keyExtractor={(h) => h.id}
            title="Histórico Recente de Presenças"
            enablePagination={false}
            itemLabelSingular="registo"
            itemLabelPlural="registos"
            emptyTitle="Sem registos recentes"
            emptyMessage="Ainda não existem presenças registadas no histórico recente."
            mobileCardHeader={(h) => ({
              title: h.subjectName,
              subtitle: `${new Date(h.date).toLocaleDateString('pt-PT')} • ${h.sessionType}`,
              badge:
                h.status === 'PRESENT' ? (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#12AAA5]/12 text-[#0E8783]">
                    Presente
                  </span>
                ) : h.status === 'ABSENT' ? (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#C51B83]/12 text-[#C51B83]">
                    Ausente
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#51427F]/12 text-[#51427F]">
                    Justificado
                  </span>
                ),
            })}
            columns={[
              {
                key: 'date',
                header: 'Data',
                priority: 'hidden',
                cellClassName: 'text-[#85869A]',
                render: (h) => new Date(h.date).toLocaleDateString('pt-PT'),
              },
              {
                key: 'subject',
                header: 'Disciplina',
                priority: 'hidden',
                cellClassName: 'font-semibold text-[#24243A]',
                render: (h) => h.subjectName,
              },
              {
                key: 'professor',
                header: 'Professor',
                mobileLabel: 'Professor',
                cellClassName: 'text-[#85869A]',
                render: (h) => h.professorName,
              },
              {
                key: 'sessionType',
                header: 'Tipo',
                priority: 'secondary',
                mobileLabel: 'Tipo de Aula',
                cellClassName: 'text-[#85869A]',
                render: (h) => h.sessionType,
              },
              {
                key: 'status',
                header: 'Estado',
                priority: 'hidden',
                render: (h) => (
                  <>
                    {h.status === 'PRESENT' && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#12AAA5]/12 text-[#0E8783]">
                        Presente
                      </span>
                    )}
                    {h.status === 'ABSENT' && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#C51B83]/12 text-[#C51B83]">
                        Ausente
                      </span>
                    )}
                    {h.status === 'JUSTIFIED' && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#51427F]/12 text-[#51427F]">
                        Justificado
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
