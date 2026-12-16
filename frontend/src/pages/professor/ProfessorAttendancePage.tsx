import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { LiveAttendanceMonitor } from '../../components/attendance/LiveAttendanceMonitor';
import { CreateListModal } from '../../components/attendance/CreateListModal';
import {
  ListItemsSkeleton,
  LiveAttendanceMonitorSkeleton,
} from '../../components/common/Skeleton';
import { ClipboardList, Plus, Calendar, Clock, CheckCircle2, Lock, Filter } from 'lucide-react';

export const ProfessorAttendancePage: React.FC = () => {
  const [lists, setLists] = useState<any[]>([]);
  const [selectedListId, setSelectedListId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OPEN' | 'CLOSED'>('ALL');

  useEffect(() => {
    loadLists();
  }, []);

  const loadLists = async () => {
    try {
      const data = await api.getProfessorLists();
      setLists(data);
      if (data.length > 0 && !selectedListId) {
        // default to first OPEN list or first list
        const open = data.find((l: any) => l.status === 'OPEN');
        setSelectedListId(open ? open.id : data[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreated = (newList: any) => {
    setLists((prev) => [newList, ...prev]);
    setSelectedListId(newList.id);
    loadLists();
  };

  const filteredLists = lists.filter((l) => {
    if (statusFilter === 'ALL') return true;
    return l.status === statusFilter;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 font-['Poppins']">
            Listas de Presença e Chamadas Letivas
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Abra sessões de presença digital, acompanhe a validação em tempo real e retifique presenças com auditoria.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm flex items-center gap-1.5 transition self-start"
        >
          <Plus className="w-4 h-4" />
          Nova Lista de Presença
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Lists Selector */}
        <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h3 className="font-bold text-sm text-slate-900 font-['Poppins']">
              Histórico de Listas ({lists.length})
            </h3>
            <div className="flex items-center space-x-1 text-xs">
              <button
                onClick={() => setStatusFilter('ALL')}
                className={`px-2 py-0.5 rounded-lg text-[11px] font-medium transition ${
                  statusFilter === 'ALL' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                Todas
              </button>
              <button
                onClick={() => setStatusFilter('OPEN')}
                className={`px-2 py-0.5 rounded-lg text-[11px] font-medium transition ${
                  statusFilter === 'OPEN' ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                Abertas
              </button>
              <button
                onClick={() => setStatusFilter('CLOSED')}
                className={`px-2 py-0.5 rounded-lg text-[11px] font-medium transition ${
                  statusFilter === 'CLOSED' ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                Fechadas
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-100 max-h-[620px] overflow-y-auto space-y-1">
            {loading ? (
              <ListItemsSkeleton rows={6} />
            ) : filteredLists.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                Nenhuma lista encontrada para este filtro.
              </div>
            ) : (
              filteredLists.map((l) => (
                <div
                  key={l.id}
                  onClick={() => setSelectedListId(l.id)}
                  className={`p-3.5 rounded-xl cursor-pointer transition flex items-center justify-between ${
                    selectedListId === l.id
                      ? 'bg-blue-50/70 border border-blue-100'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="text-[10px] font-mono font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100">
                        {l.code}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          l.status === 'OPEN'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {l.status === 'OPEN' ? 'Aberta' : 'Fechada'}
                      </span>
                    </div>
                    <div className="font-semibold text-xs text-slate-900 truncate">
                      {l.subject?.name}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                      {l.class?.name} • {new Date(l.date).toLocaleDateString('pt-PT')}
                    </div>
                  </div>

                  <div className="text-right flex-shrink-0">
                    <span className="text-xs font-extrabold text-slate-900 block">
                      {l.presentStudents || 0}/{l.totalStudents || 0}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {l.attendancePercentage || 0}% presenças
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right: Live Monitor for Selected List */}
        <div className="lg:col-span-2">
          {loading && !selectedListId ? (
            <LiveAttendanceMonitorSkeleton />
          ) : selectedListId ? (
            <LiveAttendanceMonitor
              key={selectedListId}
              listId={selectedListId}
              canManage={true}
            />
          ) : (
            <div className="bg-white rounded-2xl p-12 text-center text-slate-400 border border-slate-100 shadow-sm">
              Selecione uma lista à esquerda ou clique em "Nova Lista de Presença".
            </div>
          )}
        </div>
      </div>

      <CreateListModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreated={handleCreated}
      />
    </div>
  );
};
