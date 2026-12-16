import React, { useState, useEffect, useMemo } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { X, Plus, Clock, BookOpen, Users, MapPin, Lock } from 'lucide-react';
import { Modal } from '../common/Modal';

interface CreateListModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (newList: any) => void;
}

interface DaySlot {
  day: string;
  enabled: boolean;
  startTime: string;
  endTime: string;
}

const DAY_LABELS: Record<string, string> = {
  MON: 'Seg',
  TUE: 'Ter',
  WED: 'Qua',
  THU: 'Qui',
  FRI: 'Sex',
  SAT: 'Sáb',
  SUN: 'Dom',
};

function computeSubjectScheduleDuration(subject: any): {
  minutes: number;
  scheduleText: string | null;
} {
  if (!subject?.scheduleDays) return { minutes: 90, scheduleText: null };
  try {
    const parsed: DaySlot[] = JSON.parse(subject.scheduleDays);
    if (!Array.isArray(parsed)) return { minutes: 90, scheduleText: null };
    const enabled = parsed.filter((d) => d.enabled);
    if (enabled.length === 0) return { minutes: 90, scheduleText: null };

    const dayKeys = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
    const todayKey = dayKeys[new Date().getDay()];
    const slot = enabled.find((d) => d.day === todayKey) || enabled[0];

    const [sh, sm] = (slot.startTime || '').split(':').map(Number);
    const [eh, em] = (slot.endTime || '').split(':').map(Number);
    if ([sh, sm, eh, em].some((n) => Number.isNaN(n))) {
      return { minutes: 90, scheduleText: null };
    }

    const diff = eh * 60 + em - (sh * 60 + sm);
    if (diff <= 0) return { minutes: 90, scheduleText: null };

    return {
      minutes: diff,
      scheduleText: `${DAY_LABELS[slot.day] || slot.day} ${slot.startTime}–${slot.endTime}`,
    };
  } catch {
    return { minutes: 90, scheduleText: null };
  }
}

export const CreateListModal: React.FC<CreateListModalProps> = ({ isOpen, onClose, onCreated }) => {
  const { user } = useAuth();
  const isDelegate = user?.role === 'DELEGATE';
  const isProfessor = user?.role === 'PROFESSOR';

  const [classes, setClasses] = useState<any[]>([]);
  const [fallbackSubjects, setFallbackSubjects] = useState<any[]>([]);
  const [classId, setClassId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [sessionType, setSessionType] = useState('TEORICA');
  const [topic, setTopic] = useState('');
  const [room, setRoom] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(90);
  const [scheduleText, setScheduleText] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setError(null);
      setTopic('');
      loadData();
    }
  }, [isOpen]);

  const selectedClass = useMemo(
    () => classes.find((c) => c.id === classId) || null,
    [classes, classId],
  );

  // Filter subjects strictly for the selected class
  const availableSubjects = useMemo(() => {
    if (!selectedClass) return [];
    if (isDelegate) {
      return (selectedClass.subjectAssoc || [])
        .map((sa: any) => sa.subject)
        .filter(Boolean);
    }
    if (isProfessor && selectedClass.assignedSubjects?.length > 0) {
      return selectedClass.assignedSubjects;
    }
    const classSubjects = (selectedClass.subjectAssoc || [])
      .map((sa: any) => sa.subject)
      .filter(Boolean);
    return classSubjects.length > 0 ? classSubjects : fallbackSubjects;
  }, [selectedClass, fallbackSubjects, isDelegate, isProfessor]);

  // Keep subjectId & automatic duration synced whenever class or subject list changes
  useEffect(() => {
    if (!isOpen) return;
    if (availableSubjects.length === 0) {
      setSubjectId('');
      setDurationMinutes(90);
      setScheduleText(null);
      return;
    }

    const currentValid = availableSubjects.find((s: any) => s.id === subjectId);
    const targetSubject = currentValid || availableSubjects[0];
    if (!currentValid) {
      setSubjectId(targetSubject.id);
    }
    const calc = computeSubjectScheduleDuration(targetSubject);
    setDurationMinutes(calc.minutes);
    setScheduleText(calc.scheduleText);
  }, [availableSubjects, subjectId, isOpen]);

  const loadData = async () => {
    try {
      const myClasses = await api.getMyClasses();
      setClasses(myClasses);

      if (!isDelegate) {
        const allSub = await api.getSubjects().catch(() => []);
        setFallbackSubjects(allSub);
      }

      if (myClasses.length > 0) {
        const firstClass = myClasses[0];
        setClassId(firstClass.id);
        setRoom(firstClass.room || 'Sala 104 - Bloco A');

        const classSubs = isDelegate
          ? (firstClass.subjectAssoc || []).map((sa: any) => sa.subject).filter(Boolean)
          : isProfessor && firstClass.assignedSubjects?.length > 0
            ? firstClass.assignedSubjects
            : (firstClass.subjectAssoc || []).map((sa: any) => sa.subject).filter(Boolean);

        if (classSubs.length > 0) {
          setSubjectId(classSubs[0].id);
          const calc = computeSubjectScheduleDuration(classSubs[0]);
          setDurationMinutes(calc.minutes);
          setScheduleText(calc.scheduleText);
        }
      }
    } catch {
      setError('Não foi possível carregar as turmas e cadeiras.');
    }
  };

  const handleClassChange = (newClassId: string) => {
    setClassId(newClassId);
    const sel = classes.find((c) => c.id === newClassId);
    if (sel) {
      setRoom(sel.room || '');
    }
    setSubjectId('');
  };

  const handleSubjectChange = (newSubjectId: string) => {
    setSubjectId(newSubjectId);
    const subj = availableSubjects.find((s: any) => s.id === newSubjectId);
    const calc = computeSubjectScheduleDuration(subj);
    setDurationMinutes(calc.minutes);
    setScheduleText(calc.scheduleText);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!classId || !subjectId) {
      setError('Por favor selecione a turma e a cadeira.');
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const res = await api.createAttendanceList({
        classId,
        subjectId,
        sessionType,
        topic: topic || 'Sessão Letiva Regular',
        room: room || 'Sala 104',
        durationMinutes: Number(durationMinutes) || 90,
      });
      onCreated(res);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Erro ao criar lista de presença');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Modal className="bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-lg w-full shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-lg font-bold text-slate-900 font-['Poppins']">
              Criar Nova Lista de Presença
            </h3>
            <p className="text-xs text-slate-500">
              A lista será aberta imediatamente para permitir assinaturas digitais.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-3 p-3 text-xs bg-rose-50 text-rose-700 border border-rose-200 rounded-xl">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-blue-600" />
              Turma
              {isDelegate && (
                <span className="ml-1 text-[10px] font-medium text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                  Automática
                </span>
              )}
            </label>

            {isDelegate && classes.length <= 1 ? (
              <div className="w-full p-2.5 text-xs bg-slate-100 border border-slate-200 rounded-xl text-slate-800 font-semibold flex items-center justify-between">
                <span>
                  {selectedClass
                    ? `${selectedClass.name} (${selectedClass.code}) - ${selectedClass.shift}`
                    : 'Nenhuma turma atribuída como delegado'}
                </span>
                <Lock className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
              </div>
            ) : (
              <select
                value={classId}
                onChange={(e) => handleClassChange(e.target.value)}
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20"
                required
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.code}) - {c.shift}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-blue-600" />
              Disciplina / Cadeira
            </label>
            <select
              value={subjectId}
              onChange={(e) => handleSubjectChange(e.target.value)}
              disabled={availableSubjects.length === 0}
              className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60"
              required
            >
              {availableSubjects.length === 0 ? (
                <option value="">Nenhuma cadeira associada a esta turma</option>
              ) : (
                availableSubjects.map((s: any) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.code}) - {s.credits} ECTS
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tipo de Sessão
              </label>
              <select
                value={sessionType}
                onChange={(e) => setSessionType(e.target.value)}
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="TEORICA">Teórica</option>
                <option value="PRATICA">Prática</option>
                <option value="LABORATORIO">Laboratório</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                <Clock className="w-3 h-3 text-blue-600" /> Duração (min)
              </label>
              <input
                type="number"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                readOnly={isDelegate}
                min={15}
                max={360}
                className={`w-full p-2.5 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 ${
                  isDelegate ? 'bg-slate-100 text-slate-700 font-semibold cursor-not-allowed' : 'bg-slate-50'
                }`}
              />
              <p className="text-[10px] text-slate-400 mt-1">
                {scheduleText
                  ? `Automática pelo horário (${scheduleText})`
                  : 'Padrão (sem horário definido na cadeira)'}
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
              <MapPin className="w-3 h-3 text-blue-600" /> Sala de Aula
            </label>
            <input
              type="text"
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="Ex: Sala 104 - Bloco A"
              className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Sumário / Tópico da Aula
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Ex: Estruturas de Dados e Algoritmos de Ordenação"
              className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div className="mt-6 flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isLoading || !classId || !subjectId}
              className="px-5 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-md shadow-blue-600/20 disabled:opacity-50 flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              {isLoading ? 'A criar...' : 'Criar e Abrir Lista'}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
};
