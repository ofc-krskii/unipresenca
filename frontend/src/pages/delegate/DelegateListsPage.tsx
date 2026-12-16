import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { LiveAttendanceMonitor } from '../../components/attendance/LiveAttendanceMonitor';
import { CreateListModal } from '../../components/attendance/CreateListModal';
import {
  ListItemsSkeleton,
  LiveAttendanceMonitorSkeleton,
} from '../../components/common/Skeleton';
import { Plus, ShieldCheck, Eye, X, BookOpen, Calendar, MapPin, User, Clock } from 'lucide-react';
import { Modal } from '../../components/common/Modal';

export const DelegateListsPage: React.FC = () => {
  const [lists, setLists] = useState<any[]>([]);
  const [selectedListId, setSelectedListId] = useState<string | null>(null);
  const [detailList, setDetailList] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    loadLists();
  }, []);

  const loadLists = async () => {
    try {
      const data = await api.getDelegateLists();
      setLists(data);
      if (data.length > 0 && !selectedListId) {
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

  return (
    <div className="flex flex-col gap-4 lg:h-full lg:min-h-0 lg:overflow-hidden">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 flex-shrink-0">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-bold text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-200 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />
              Painel do Delegado de Turma
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 font-['Poppins']">
            Minhas Listas de Presença
          </h2>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm flex items-center gap-1.5 transition self-start"
        >
          <Plus className="w-4 h-4" />
          Criar Nova Lista
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-5 items-stretch lg:flex-1 lg:min-h-0">
        {/* Reduced Lists Card Sidebar (5 items visible on mobile with internal scroll, fixed height on desktop) */}
        <div className="bg-white rounded-2xl p-3.5 border border-slate-100 shadow-sm flex flex-col gap-2 max-h-[348px] lg:max-h-none lg:h-full lg:min-h-0 lg:sticky lg:top-0">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 flex-shrink-0">
            <h3 className="font-bold text-xs uppercase tracking-wide text-slate-700 font-['Poppins']">
              Listas da Turma ({lists.length})
            </h3>
          </div>

          <div className="divide-y divide-slate-100 max-h-[280px] lg:max-h-none flex-1 min-h-0 overflow-y-auto pr-1">
            {loading ? (
              <ListItemsSkeleton rows={5} />
            ) : lists.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                Nenhuma lista criada ainda. Clique em "Criar Nova Lista".
              </div>
            ) : (
              lists.map((l) => (
                <div
                  key={l.id}
                  onClick={() => setSelectedListId(l.id)}
                  className={`py-2 px-2.5 rounded-xl cursor-pointer transition flex items-center justify-between gap-2 ${
                    selectedListId === l.id
                      ? 'bg-blue-50/80 border border-blue-200'
                      : 'hover:bg-slate-50 border border-transparent'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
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
                    <div className="font-semibold text-xs text-slate-900 truncate mt-1">
                      {l.subject?.name}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDetailList(l);
                    }}
                    title="Ver detalhes da lista"
                    className="px-2 py-1.5 text-[11px] font-semibold text-slate-600 hover:text-blue-700 bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 rounded-lg flex items-center gap-1 flex-shrink-0 transition"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Detalhes</span>
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Live Attendance Monitor (compact header with Detalhes button) */}
        <div className="lg:col-span-2 h-[620px] sm:h-[640px] lg:h-full lg:min-h-0">
          {loading && !selectedListId ? (
            <LiveAttendanceMonitorSkeleton compactHeader={true} fillHeight={true} />
          ) : selectedListId ? (
            <LiveAttendanceMonitor
              key={selectedListId}
              listId={selectedListId}
              canManage={true}
              compactHeader={true}
              fillHeight={true}
            />
          ) : (
            <div className="bg-white rounded-2xl p-10 h-full flex items-center justify-center text-center text-xs text-slate-400 border border-slate-100 shadow-sm">
              Selecione uma lista à esquerda para acompanhar e marcar presenças.
            </div>
          )}
        </div>
      </div>

      {/* Sidebar Card Details Modal */}
      {detailList && (
        <Modal>
          <div className="bg-white rounded-2xl p-5 max-w-md w-full shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                    {detailList.code}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      detailList.status === 'OPEN'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {detailList.status === 'OPEN' ? 'Aberta' : 'Fechada'}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-900 mt-1 font-['Poppins']">
                  {detailList.subject?.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailList(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200/70 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-blue-600" /> Turma:
                </span>
                <span className="font-semibold text-slate-900">{detailList.class?.name}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-blue-600" /> Docente:
                </span>
                <span className="font-semibold text-slate-900">{detailList.professor?.name || '—'}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-blue-600" /> Data / Tipo:
                </span>
                <span className="font-semibold text-slate-900">
                  {new Date(detailList.date).toLocaleDateString('pt-PT')} • {detailList.sessionType}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-blue-600" /> Sala:
                </span>
                <span className="font-semibold text-slate-900">{detailList.room || detailList.class?.room || '—'}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-blue-600" /> Presenças:
                </span>
                <span className="font-bold text-slate-900">
                  {detailList.presentStudents || 0}/{detailList.totalStudents || 0} ({detailList.attendancePercentage || 0}%)
                </span>
              </div>
              {detailList.topic && (
                <div className="pt-1.5 border-t border-slate-200/70">
                  <span className="text-slate-500 block mb-0.5">Sumário / Tópico:</span>
                  <span className="font-medium text-slate-800">{detailList.topic}</span>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedListId(detailList.id);
                  setDetailList(null);
                }}
                className="px-3.5 py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition"
              >
                Abrir Chamada
              </button>
              <button
                type="button"
                onClick={() => setDetailList(null)}
                className="px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition"
              >
                Fechar
              </button>
            </div>
          </div>
        </Modal>
      )}

      <CreateListModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreated={handleCreated}
      />
    </div>
  );
};
