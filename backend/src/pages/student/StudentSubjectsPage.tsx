import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { BookOpen, Clock, Award, CheckCircle2, AlertTriangle } from 'lucide-react';
import { StudentStats } from '../../types';

export const StudentSubjectsPage: React.FC = () => {
  const [subjects, setSubjects] = useState<any[]>([]);
  const [stats, setStats] = useState<StudentStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [sub, st] = await Promise.all([api.getMySubjects(), api.getStudentStats()]);
      setSubjects(sub);
      setStats(st);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getSubjectAttendance = (code: string) => {
    if (!stats || !stats.bySubject) return { attended: 0, total: 0, percentage: 100 };
    const found = stats.bySubject.find((s) => s.code === code);
    return found ? { attended: found.attendedClasses, total: found.totalClasses, percentage: found.attendancePercentage } : { attended: 0, total: 0, percentage: 100 };
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 font-['Poppins']">
          Minhas Cadeiras e Disciplinas
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Disciplinas curriculares matriculadas e monitorização da assiduidade por cadeira.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {subjects.map((s) => {
          const att = getSubjectAttendance(s.code);
          const isCompliant = att.percentage >= (stats?.minRequiredPercentage ?? 75);

          return (
            <div
              key={s.id}
              className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm space-y-4 flex flex-col justify-between hover:shadow-md transition"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100">
                    {s.code}
                  </span>
                  <span className="text-xs font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full">
                    {s.credits} ECTS
                  </span>
                </div>

                <h3 className="font-bold text-base text-slate-900 mt-2 font-['Poppins']">
                  {s.name}
                </h3>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                  {s.description || 'Disciplina do currículo do ano letivo.'}
                </p>
              </div>

              {/* Attendance Progress in this Subject */}
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-medium">Assiduidade:</span>
                  <span className={`font-bold ${isCompliant ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {att.percentage}% ({att.attended}/{att.total} aulas)
                  </span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isCompliant ? 'bg-emerald-500' : 'bg-rose-500'
                    }`}
                    style={{ width: `${att.percentage}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Carga: {s.workloadHours}h letivas</span>
                  <span className={isCompliant ? 'text-emerald-600' : 'text-rose-600'}>
                    {isCompliant ? 'Conforme' : 'Abaixo do Limite'}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
