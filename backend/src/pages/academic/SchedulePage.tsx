import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { Calendar, Clock, MapPin, User, BookOpen } from 'lucide-react';

export const SchedulePage: React.FC = () => {
  const [schedules, setSchedules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSchedules();
  }, []);

  const loadSchedules = async () => {
    try {
      const data = await api.getSchedules();
      setSchedules(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const days = [
    { num: 1, name: 'Segunda-feira' },
    { num: 2, name: 'Terça-feira' },
    { num: 3, name: 'Quarta-feira' },
    { num: 4, name: 'Quinta-feira' },
    { num: 5, name: 'Sexta-feira' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 font-['Poppins']">
          Horário Académico
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Grade semanal de aulas, laboratórios e salas de aula atribuídas.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {days.map((d) => {
          const dayItems = schedules.filter((s) => s.dayOfWeek === d.num);
          return (
            <div
              key={d.num}
              className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-sm text-slate-900 font-['Poppins'] flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-blue-600" />
                  {d.name}
                </h3>
                <span className="text-[11px] text-slate-400">
                  {dayItems.length} {dayItems.length === 1 ? 'aula' : 'aulas'}
                </span>
              </div>

              {dayItems.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">
                  Sem aulas agendadas
                </div>
              ) : (
                <div className="space-y-3">
                  {dayItems.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-100 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-blue-900">
                          {item.subject?.name}
                        </span>
                        <span className="text-[11px] font-semibold text-blue-700 bg-white px-2 py-0.5 rounded-md shadow-xs">
                          {item.startTime} - {item.endTime}
                        </span>
                      </div>

                      <div className="text-[11px] text-slate-600 space-y-1">
                        <div className="flex items-center gap-1.5">
                          <User className="w-3 h-3 text-blue-600" />
                          <span>{item.professor?.name}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3 h-3 text-blue-600" />
                          <span>{item.room || item.class?.room}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
