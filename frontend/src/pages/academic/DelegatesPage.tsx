import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { ShieldCheck, Plus, User, Trash2, CheckCircle, AlertCircle } from 'lucide-react';
import { ResponsiveTable } from '../../components/common/ResponsiveTable';
import { Modal } from '../../components/common/Modal';

export const DelegatesPage: React.FC = () => {
  const [classes, setClasses] = useState<any[]>([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [delegates, setDelegates] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [canCreateLists, setCanCreateLists] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    loadClasses();
  }, []);

  const loadClasses = async () => {
    try {
      const cls = await api.getClasses();
      setClasses(cls);
      if (cls.length > 0) {
        setSelectedClassId(cls[0].id);
        loadClassDelegatesAndStudents(cls[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadClassDelegatesAndStudents = async (cId: string) => {
    try {
      const [dels, clsDetails] = await Promise.all([
        api.getDelegatesByClass(cId),
        api.getClassById(cId),
      ]);
      setDelegates(dels);
      const enrolled = clsDetails.enrollments?.map((e: any) => e.student) || [];
      setStudents(enrolled);
      if (enrolled.length > 0) setSelectedStudentId(enrolled[0].id);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassId || !selectedStudentId) return;
    try {
      await api.assignDelegate(selectedStudentId, selectedClassId, canCreateLists);
      setIsModalOpen(false);
      setMsg('Delegado atribuído com sucesso à turma!');
      loadClassDelegatesAndStudents(selectedClassId);
      setTimeout(() => setMsg(null), 4000);
    } catch (err) {
      console.error(err);
    }
  };

  const handleRevoke = async (id: string) => {
    try {
      await api.revokeDelegate(id);
      loadClassDelegatesAndStudents(selectedClassId);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 font-['Poppins']">
            Gestão de Delegados de Turma
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Nomeie estudantes responsáveis pela abertura e controlo de listas letivas.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm flex items-center gap-1.5 transition self-start"
        >
          <Plus className="w-4 h-4" />
          Atribuir Delegado
        </button>
      </div>

      {msg && (
        <div className="p-3 text-xs bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl">
          {msg}
        </div>
      )}

      {/* Select class */}
      <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm max-w-md">
        <label className="block text-xs font-semibold text-slate-700 mb-1">
          Selecionar Turma
        </label>
        <select
          value={selectedClassId}
          onChange={(e) => {
            setSelectedClassId(e.target.value);
            loadClassDelegatesAndStudents(e.target.value);
          }}
          className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl"
        >
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.code})
            </option>
          ))}
        </select>
      </div>

      {/* Delegates Responsive Table */}
      <ResponsiveTable
        data={delegates}
        keyExtractor={(d) => d.id}
        loading={loading}
        title="Delegados Ativos na Turma"
        searchable
        searchPlaceholder="Pesquisar por nome, e-mail ou nº mecanográfico..."
        searchPredicate={(d, q) =>
          (d.student?.name && d.student.name.toLowerCase().includes(q)) ||
          (d.student?.email && d.student.email.toLowerCase().includes(q)) ||
          (d.student?.codeNumber && d.student.codeNumber.toLowerCase().includes(q))
        }
        itemLabelSingular="delegado"
        itemLabelPlural="delegados"
        defaultPageSize={10}
        emptyTitle="Nenhum delegado atribuído"
        emptyMessage='Nenhum delegado atribuído para esta turma. Clique em "Atribuir Delegado".'
        mobileCardHeader={(d) => ({
          title: (
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-purple-100 text-purple-700 font-bold flex items-center justify-center text-[10px] flex-shrink-0">
                {d.student.name.slice(0, 2).toUpperCase()}
              </div>
              <span className="truncate">{d.student.name}</span>
            </div>
          ),
          subtitle: `Nº ${d.student.codeNumber || '—'} • ${d.student.email}`,
          badge: d.canCreateLists ? (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
              Criar Listas
            </span>
          ) : null,
        })}
        columns={[
          {
            key: 'student',
            header: 'Estudante Delegado',
            priority: 'hidden',
            render: (d) => (
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-700 font-bold flex items-center justify-center text-xs">
                  {d.student.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="font-semibold text-slate-900">{d.student.name}</div>
                  <div className="text-[11px] text-slate-400">{d.student.email}</div>
                </div>
              </div>
            ),
          },
          {
            key: 'codeNumber',
            header: 'Nº Mecanográfico',
            priority: 'hidden',
            cellClassName: 'font-mono text-slate-600',
            render: (d) => d.student.codeNumber || '—',
          },
          {
            key: 'permissions',
            header: 'Permissões',
            priority: 'hidden',
            cellClassName: 'space-x-1.5',
            render: (d) =>
              d.canCreateLists ? (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                  Criar Listas
                </span>
              ) : (
                <span className="text-slate-400">—</span>
              ),
          },
          {
            key: 'assignedBy',
            header: 'Atribuído Por',
            mobileLabel: 'Atribuído Por',
            cellClassName: 'text-slate-600',
            render: (d) => d.assignedBy?.name || '—',
          },
          {
            key: 'assignedAt',
            header: 'Data',
            priority: 'secondary',
            mobileLabel: 'Data de Nomeação',
            cellClassName: 'text-slate-400',
            render: (d) => new Date(d.assignedAt).toLocaleDateString('pt-PT'),
          },
          {
            key: 'actions',
            header: 'Ação',
            align: 'right',
            mobileRole: 'actions',
            render: (d) => (
              <button
                onClick={() => handleRevoke(d.id)}
                className="px-2.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50 border border-rose-200 md:border-transparent rounded-lg transition font-medium"
              >
                Revogar
              </button>
            ),
          },
        ]}
      />

      {/* Modal Atribuir Delegado */}
      {isModalOpen && (
        <Modal>
          <form
            onSubmit={handleAssign}
            className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4"
          >
            <h3 className="text-base font-bold text-slate-900 font-['Poppins']">
              Nomear Delegado de Turma
            </h3>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Estudante da Turma
              </label>
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="w-full p-2.5 text-xs border border-slate-200 rounded-xl"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.codeNumber || s.email})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100">
              <label className="flex items-center space-x-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={canCreateLists}
                  onChange={(e) => setCanCreateLists(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4"
                />
                <span>Permitir criar e abrir listas de presença</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 text-xs text-slate-600 rounded-xl"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold bg-blue-600 text-white rounded-xl"
              >
                Nomear Delegado
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
