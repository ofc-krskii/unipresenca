import React, { useEffect, useState, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { api } from '../../services/api';
import { CheckCircle2, XCircle, Loader2, QrCode, ArrowLeft } from 'lucide-react';
import { QrScannerModal } from '../../components/attendance/QrScannerModal';

export const StudentQrCheckinPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') || '';

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');
  const [listInfo, setListInfo] = useState<any | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const attemptedRef = useRef(false);

  useEffect(() => {
    if (attemptedRef.current) return;
    attemptedRef.current = true;

    if (!token) {
      setStatus('error');
      setMessage('Token do QR Code não encontrado na ligação.');
      return;
    }

    const confirm = async () => {
      try {
        const res = await api.signAttendanceWithQr(token);
        setListInfo(res.listInfo || null);
        setMessage(res.message || 'Presença confirmada via QR Code com sucesso!');
        setStatus('success');
        try {
          confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#2563EB', '#16A36A', '#4F46E5'],
          });
        } catch {
          // confetti fallback
        }
      } catch (err: any) {
        setStatus('error');
        setMessage(err?.message || 'QR Code inválido ou expirado.');
      }
    };

    confirm();
  }, [token]);

  return (
    <div className="max-w-md mx-auto py-8">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-lg text-center space-y-5">
        {status === 'loading' && (
          <>
            <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 font-['Poppins']">
                A validar QR Code...
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                A registar a sua presença na sessão letiva.
              </p>
            </div>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 font-['Poppins']">
                Presença Confirmada!
              </h2>
              <p className="text-xs text-slate-600 mt-1">{message}</p>
            </div>

            {listInfo && (
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/70 text-xs space-y-1.5 text-left">
                <div className="flex justify-between">
                  <span className="text-slate-500">Lista:</span>
                  <span className="font-mono font-bold text-blue-700">{listInfo.code}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Cadeira:</span>
                  <span className="font-semibold text-slate-900">{listInfo.subjectName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Turma:</span>
                  <span className="font-semibold text-slate-900">{listInfo.className}</span>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => navigate('/student/attendance')}
              className="w-full py-2.5 px-4 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Ir para Minhas Listas
            </button>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <XCircle className="w-9 h-9" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 font-['Poppins']">
                Não foi possível validar
              </h2>
              <p className="text-xs text-rose-600 mt-1">{message}</p>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setScannerOpen(true)}
                className="w-full py-2.5 px-4 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition flex items-center justify-center gap-2"
              >
                <QrCode className="w-4 h-4" />
                Ler QR Code Atualizado
              </button>
              <button
                type="button"
                onClick={() => navigate('/student/attendance')}
                className="w-full py-2.5 px-4 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition"
              >
                Voltar às Minhas Listas
              </button>
            </div>
          </>
        )}
      </div>

      <QrScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onSuccess={() => navigate('/student/attendance')}
      />
    </div>
  );
};
