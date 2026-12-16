import React, { useState, useEffect, useRef, useCallback } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { api } from '../../services/api';
import {
  X,
  QrCode,
  RefreshCw,
  Maximize2,
  Minimize2,
  Download,
  Users,
  ShieldCheck,
  Loader2,
} from 'lucide-react';
import { Modal } from '../common/Modal';

interface QrCodeDisplayModalProps {
  isOpen: boolean;
  onClose: () => void;
  listId: string;
  listCode: string;
  subjectName: string;
  className: string;
  presentStudents: number;
  totalStudents: number;
  onTokenConsumed?: () => void;
}

export const QrCodeDisplayModal: React.FC<QrCodeDisplayModalProps> = ({
  isOpen,
  onClose,
  listId,
  listCode,
  subjectName,
  className,
  presentStudents,
  totalStudents,
  onTokenConsumed,
}) => {
  const [token, setToken] = useState<string | null>(null);
  const [nonce, setNonce] = useState<string | null>(null);
  const [refreshEvery, setRefreshEvery] = useState(45);
  const [secondsLeft, setSecondsLeft] = useState(45);
  const [loading, setLoading] = useState(false);
  const [rotatedByUse, setRotatedByUse] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const canvasWrapperRef = useRef<HTMLDivElement>(null);

  const fetchToken = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getListQrToken(listId);
      setToken(res.token);
      setNonce(res.nonce);
      const refreshSec = res.refreshAfterSeconds || 45;
      setRefreshEvery(refreshSec);
      setSecondsLeft(refreshSec);
    } catch (err: any) {
      setError(err?.message || 'Erro ao gerar QR Code dinâmico');
    } finally {
      setLoading(false);
    }
  }, [listId]);

  useEffect(() => {
    if (!isOpen) {
      setFullscreen(false);
      setToken(null);
      setNonce(null);
      setRotatedByUse(false);
      return;
    }
    fetchToken();
  }, [isOpen, fetchToken]);

  // Periodic time-based rotation (if nobody scanned yet)
  useEffect(() => {
    if (!isOpen || !token) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRotatedByUse(false);
          fetchToken();
          return refreshEvery;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen, token, refreshEvery, fetchToken]);

  // Single-use policy: poll every 1.5s and rotate IMMEDIATELY once 1 student consumes this QR
  useEffect(() => {
    if (!isOpen || !nonce) return;
    let active = true;
    const poll = setInterval(async () => {
      if (!active || loading) return;
      try {
        const status = await api.getQrTokenStatus(listId, nonce);
        if (active && status.used) {
          setRotatedByUse(true);
          onTokenConsumed?.();
          await fetchToken();
          setTimeout(() => {
            if (active) setRotatedByUse(false);
          }, 2500);
        }
      } catch {
        // ignore transient poll errors
      }
    }, 1500);
    return () => {
      active = false;
      clearInterval(poll);
    };
  }, [isOpen, listId, nonce, loading, fetchToken, onTokenConsumed]);

  const handleDownloadPng = () => {
    const canvas = canvasWrapperRef.current?.querySelector('canvas');
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `QR_${listCode}.png`;
    a.click();
  };

  if (!isOpen) return null;

  const qrValue = token
    ? `${window.location.origin}/student/qr-checkin?token=${encodeURIComponent(token)}`
    : '';
  const progressPct = Math.max(0, Math.min(100, Math.round((secondsLeft / refreshEvery) * 100)));

  return (
    <Modal className="bg-slate-950/70 backdrop-blur-sm p-4">
      <div
        className={`bg-white shadow-2xl border border-slate-100 overflow-hidden transition-all duration-200 flex flex-col ${
          fullscreen
            ? 'w-full h-full max-w-none rounded-2xl p-6 sm:p-10 justify-between'
            : 'max-w-md w-full rounded-3xl p-5 sm:p-6 space-y-4'
        }`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100">
                {listCode}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                <ShieldCheck className="w-3 h-3" />
                Uso Único (1 aluno)
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 mt-1 font-['Poppins'] truncate">
              {subjectName}
            </h3>
            <p className="text-xs text-slate-500 truncate">{className}</p>
          </div>

          <div className="flex items-center gap-1 flex-shrink-0">
            <button
              type="button"
              onClick={() => setFullscreen((v) => !v)}
              title={fullscreen ? 'Sair de ecrã inteiro' : 'Projetar em ecrã inteiro'}
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition"
            >
              {fullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Fechar"
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* QR Code Area */}
        <div className="flex flex-col items-center justify-center py-2">
          {error ? (
            <div className="p-4 text-xs bg-rose-50 text-rose-700 border border-rose-200 rounded-2xl text-center space-y-2 w-full">
              <p>{error}</p>
              <button
                type="button"
                onClick={fetchToken}
                className="px-3 py-1.5 bg-rose-600 text-white rounded-lg font-semibold"
              >
                Tentar Novamente
              </button>
            </div>
          ) : (
            <div
              ref={canvasWrapperRef}
              className="p-4 bg-white rounded-2xl border-2 border-slate-100 shadow-inner relative flex items-center justify-center"
            >
              {token ? (
                <QRCodeCanvas
                  value={qrValue}
                  size={fullscreen ? 340 : 230}
                  level="M"
                  includeMargin={true}
                  bgColor="#FFFFFF"
                  fgColor="#0F172A"
                />
              ) : (
                <div className="w-[230px] h-[230px] flex flex-col items-center justify-center text-slate-400 gap-2">
                  <Loader2 className="w-7 h-7 animate-spin text-blue-600" />
                  <span className="text-xs">A gerar código seguro...</span>
                </div>
              )}
            </div>
          )}

          {/* Live countdown & anti-fraud bar */}
          {token && !error && (
            <div className={`mt-4 space-y-1.5 ${fullscreen ? 'w-full max-w-md' : 'w-full'}`}>
              {rotatedByUse && (
                <div className="p-2 text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl text-center">
                  Presença registada! Novo QR gerado para o próximo estudante.
                </div>
              )}
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-600">
                <span className="flex items-center gap-1.5">
                  <QrCode className="w-3.5 h-3.5 text-blue-600" />
                  1 leitura por QR • renova após cada aluno
                </span>
                <span className="font-mono font-bold text-blue-700">
                  Renova em {secondsLeft}s
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-600 rounded-full transition-all duration-1000 ease-linear"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer info & actions */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 text-blue-800 rounded-xl text-xs font-semibold">
            <Users className="w-3.5 h-3.5 text-blue-600" />
            Presentes: {presentStudents} / {totalStudents}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={fetchToken}
              disabled={loading}
              className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl flex items-center gap-1.5 transition disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Renovar
            </button>
            {token && (
              <button
                type="button"
                onClick={handleDownloadPng}
                className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl flex items-center gap-1.5 transition"
              >
                <Download className="w-3.5 h-3.5" />
                PNG
              </button>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};
