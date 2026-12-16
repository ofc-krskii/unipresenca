import React from 'react';
import { CheckCircle2, Calendar, User, BookOpen, MapPin, ShieldCheck, Sparkles, QrCode } from 'lucide-react';

interface DigitalSignCardProps {
  list: {
    id: string;
    code: string;
    subjectName: string;
    subjectCode?: string;
    className: string;
    professorName: string;
    date: string;
    sessionType?: string;
    room?: string;
    hasSigned?: boolean;
    signedAt?: string;
  };
  onSignedSuccess?: () => void;
}

export const DigitalSignCard: React.FC<DigitalSignCardProps> = ({ list }) => {
  const hasSigned = list.hasSigned || false;
  const signedAt = list.signedAt;

  const formattedDate = new Date(list.date).toLocaleDateString('pt-PT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-[0_10px_30px_-10px_rgba(18,59,114,0.08)] max-w-xl mx-auto transition-all">
      {/* Icon Badge */}
      <div className="flex flex-col items-center text-center">
        <div className="relative mb-4">
          <div
            className={`w-16 h-16 rounded-full text-white flex items-center justify-center shadow-lg ${
              hasSigned
                ? 'bg-emerald-500 shadow-emerald-500/25'
                : 'bg-indigo-600 shadow-indigo-600/25'
            }`}
          >
            {hasSigned ? (
              <CheckCircle2 className="w-9 h-9 stroke-[2.2]" />
            ) : (
              <QrCode className="w-8 h-8 stroke-[2]" />
            )}
          </div>
          {hasSigned && (
            <div className="absolute -bottom-1 -right-1 bg-blue-600 text-white p-1 rounded-full shadow">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
          )}
        </div>

        <h3 className="text-xl sm:text-2xl font-bold text-slate-900 font-['Poppins']">
          Lista de Presença
        </h3>
        <p className="text-sm text-slate-500 mt-1 max-w-xs">
          {hasSigned
            ? 'A sua presença foi validada e registada no sistema académico.'
            : 'Leia o QR Code projetado em sala para confirmar a sua presença.'}
        </p>
      </div>

      {/* Details Box */}
      <div className="mt-6 bg-slate-50/70 rounded-2xl p-4 sm:p-5 border border-slate-100 space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-500 font-medium flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-blue-600" />
            Disciplina:
          </span>
          <span className="font-semibold text-slate-900">{list.subjectName}</span>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-500 font-medium flex items-center gap-2">
            <User className="w-4 h-4 text-blue-600" />
            Turma:
          </span>
          <span className="font-semibold text-slate-900">{list.className}</span>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-500 font-medium flex items-center gap-2">
            <User className="w-4 h-4 text-blue-600" />
            Professor:
          </span>
          <span className="font-semibold text-slate-900">{list.professorName}</span>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-500 font-medium flex items-center gap-2">
            <Calendar className="w-4 h-4 text-blue-600" />
            Data:
          </span>
          <span className="font-semibold text-slate-900">{formattedDate}</span>
        </div>

        {list.room && (
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-500 font-medium flex items-center gap-2">
              <MapPin className="w-4 h-4 text-blue-600" />
              Sala / Local:
            </span>
            <span className="font-semibold text-slate-900">{list.room}</span>
          </div>
        )}

        {hasSigned && signedAt && (
          <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-xs text-emerald-700 bg-emerald-50/60 p-2.5 rounded-xl">
            <span className="flex items-center gap-1.5 font-medium">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Assinatura validada:
            </span>
            <span className="font-bold">
              {new Date(signedAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })}
            </span>
          </div>
        )}
      </div>

      {hasSigned && (
        <div className="mt-6">
          <div className="w-full py-3 px-4 rounded-2xl bg-emerald-600 text-white font-semibold text-sm flex items-center justify-center space-x-2 shadow-lg shadow-emerald-600/20">
            <CheckCircle2 className="w-5 h-5" />
            <span>Presença Confirmada</span>
          </div>
        </div>
      )}
    </div>
  );
};
