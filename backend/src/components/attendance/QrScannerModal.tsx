import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import confetti from 'canvas-confetti';
import Swal from 'sweetalert2';
import { api } from '../../services/api';
import {
  X,
  QrCode,
  Camera,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Keyboard,
  ImagePlus,
  RefreshCw,
} from 'lucide-react';
import { Modal } from '../common/Modal';

interface QrScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function extractQrToken(rawText: string): string {
  const trimmed = (rawText || '').trim();
  if (!trimmed) return '';
  try {
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.includes('token=')) {
      const url = trimmed.startsWith('http')
        ? new URL(trimmed)
        : new URL(trimmed, window.location.origin);
      const tokenParam = url.searchParams.get('token');
      if (tokenParam) return tokenParam;
    }
  } catch {
    // Fallback to raw trimmed string
  }
  return trimmed;
}

function formatCameraError(err: any): string {
  if (!window.isSecureContext) {
    return `O navegador bloqueou a câmara porque esta ligação (${window.location.origin}) não é segura (HTTP). Aceda via http://localhost:5173 no PC ou use HTTPS / a opção "Foto / Imagem QR" abaixo.`;
  }

  const name = err?.name || '';
  const msg = String(err?.message || err || '');

  if (name === 'NotAllowedError' || msg.toLowerCase().includes('permission')) {
    return 'Permissão da câmara negada pelo navegador. Autorize o acesso à câmara nas definições do site e clique em "Tentar Novamente".';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError' || msg.includes('Requested device not found')) {
    return 'Nenhuma câmara foi detetada neste dispositivo.';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'A câmara está a ser utilizada por outra aplicação ou separador. Feche a outra aplicação e tente novamente.';
  }
  return `Não foi possível iniciar a câmara (${msg || name || 'erro desconhecido'}). Pode usar "Foto / Imagem QR" ou inserir o código manualmente abaixo.`;
}

export const QrScannerModal: React.FC<QrScannerModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const [manualInput, setManualInput] = useState('');
  const [showManual, setShowManual] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameras, setCameras] = useState<{ id: string; label: string }[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const stopPromiseRef = useRef<Promise<void>>(Promise.resolve());
  const processingRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const readerId = 'unipresenca-qr-reader';

  const stopCamera = useCallback(async () => {
    const inst = scannerRef.current;
    scannerRef.current = null;
    if (!inst) return;
    const p = (async () => {
      try {
        if (inst.isScanning) {
          await inst.stop();
        }
      } catch {
        // ignore stop error
      }
      try {
        inst.clear();
      } catch {
        // ignore clear error
      }
    })();
    stopPromiseRef.current = p;
    await p;
  }, []);

  const handleTokenSubmit = useCallback(
    async (rawValue: string) => {
      if (processingRef.current) return;
      const token = extractQrToken(rawValue);
      if (!token) return;

      processingRef.current = true;
      setSubmitting(true);
      setErrorMsg(null);

      try {
        const res = await api.signAttendanceWithQr(token);
        await stopCamera();

        try {
          confetti({
            particleCount: 90,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#2563EB', '#16A36A', '#4F46E5'],
          });
        } catch {
          // confetti optional
        }

        onClose();
        if (onSuccess) onSuccess();

        await Swal.fire({
          icon: 'success',
          title: 'Presença Confirmada via QR Code!',
          text: res.listInfo
            ? `${res.listInfo.subjectName} (${res.listInfo.className}) — ${res.listInfo.code}`
            : res.message,
          timer: 2800,
          showConfirmButton: false,
        });
      } catch (err: any) {
        setErrorMsg(err?.message || 'QR Code inválido ou expirado.');
        setTimeout(() => {
          processingRef.current = false;
        }, 1500);
      } finally {
        setSubmitting(false);
      }
    },
    [onClose, onSuccess, stopCamera],
  );

  const startCamera = useCallback(
    async (preferredCameraId?: string) => {
      await stopCamera();
      await stopPromiseRef.current;

      setCameraError(null);
      setCameraStarting(true);

      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        setCameraStarting(false);
        setCameraError(formatCameraError(new Error('Insecure context')));
        setShowManual(true);
        return;
      }

      try {
        const el = document.getElementById(readerId);
        if (!el) {
          setCameraStarting(false);
          return;
        }

        let targetCamera: string | MediaTrackConstraints = { facingMode: 'environment' };

        if (preferredCameraId) {
          targetCamera = preferredCameraId;
        } else {
          try {
            const list = await Html5Qrcode.getCameras();
            setCameras(list);
            if (list.length > 0) {
              const rear = list.find((c) => /back|rear|traseira|environment/i.test(c.label));
              const chosen = rear || list[0];
              targetCamera = chosen.id;
              setSelectedCameraId(chosen.id);
            }
          } catch {
            // Fall back to facingMode below
          }
        }

        const scanner = new Html5Qrcode(readerId);
        scannerRef.current = scanner;

        const scanConfig = { fps: 10, qrbox: { width: 220, height: 220 } };

        try {
          await scanner.start(
            targetCamera,
            scanConfig,
            (decodedText) => handleTokenSubmit(decodedText),
            () => {},
          );
        } catch (firstErr: any) {
          // Desktop/laptops often reject { facingMode: 'environment' }; retry with 'user'
          if (typeof targetCamera !== 'string') {
            await scanner.start(
              { facingMode: 'user' },
              scanConfig,
              (decodedText) => handleTokenSubmit(decodedText),
              () => {},
            );
          } else {
            throw firstErr;
          }
        }
      } catch (err: any) {
        await stopCamera();
        setCameraError(formatCameraError(err));
        setShowManual(true);
      } finally {
        setCameraStarting(false);
      }
    },
    [handleTokenSubmit, stopCamera],
  );

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      processingRef.current = false;
      setErrorMsg(null);
      setCameraError(null);
      setManualInput('');
      return;
    }

    const timer = setTimeout(() => {
      startCamera();
    }, 120);

    return () => {
      clearTimeout(timer);
      stopCamera();
    };
  }, [isOpen, startCamera, stopCamera]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    setSubmitting(true);
    try {
      await stopCamera();
      const fileScanner = new Html5Qrcode('unipresenca-qr-file-tmp');
      const decodedText = await fileScanner.scanFile(file, false);
      fileScanner.clear();
      processingRef.current = false;
      await handleTokenSubmit(decodedText);
    } catch {
      setSubmitting(false);
      setErrorMsg('Não foi possível identificar nenhum QR Code nítido na imagem selecionada.');
    }
  };

  if (!isOpen) return null;

  return (
    <Modal className="bg-slate-950/70 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl p-5 sm:p-6 max-w-md w-full shadow-2xl border border-slate-100 space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 font-['Poppins']">
                Ler QR Code da Aula
              </h3>
              <p className="text-[11px] text-slate-500">
                Aponte a câmara para o QR Code projetado pelo professor ou delegado.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Camera selector when device has multiple cameras */}
        {cameras.length > 1 && !cameraError && (
          <div className="flex items-center gap-2">
            <Camera className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
            <select
              value={selectedCameraId}
              onChange={(e) => {
                setSelectedCameraId(e.target.value);
                startCamera(e.target.value);
              }}
              className="flex-1 p-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl"
            >
              {cameras.map((c, idx) => (
                <option key={c.id} value={c.id}>
                  {c.label || `Câmara ${idx + 1}`}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Camera viewport */}
        <div className="relative rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 min-h-[240px] flex items-center justify-center">
          <div id={readerId} className="w-full" />
          <div id="unipresenca-qr-file-tmp" className="hidden" />

          {cameraStarting && !cameraError && (
            <div className="absolute inset-0 bg-slate-900/80 flex flex-col items-center justify-center text-white gap-2 z-10">
              <Loader2 className="w-7 h-7 animate-spin text-blue-400" />
              <span className="text-xs font-medium">A iniciar câmara...</span>
            </div>
          )}

          {submitting && (
            <div className="absolute inset-0 bg-slate-900/75 flex flex-col items-center justify-center text-white gap-2 z-10">
              <Loader2 className="w-7 h-7 animate-spin text-blue-400" />
              <span className="text-xs font-semibold">A validar presença...</span>
            </div>
          )}

          {cameraError && (
            <div className="absolute inset-0 bg-slate-50 p-5 flex flex-col items-center justify-center text-center gap-3">
              <Camera className="w-8 h-8 text-slate-400" />
              <p className="text-xs text-slate-700 leading-relaxed max-w-xs">{cameraError}</p>
              <button
                type="button"
                onClick={() => startCamera(selectedCameraId || undefined)}
                className="px-3 py-1.5 text-xs font-semibold bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl inline-flex items-center gap-1.5 transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Tentar Novamente
              </button>
            </div>
          )}
        </div>

        {errorMsg && (
          <div className="p-3 text-xs bg-rose-50 text-rose-700 border border-rose-200 rounded-xl flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Fallback actions: native camera photo / file upload + manual input */}
        <div className="space-y-2 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={submitting}
              className="px-3 py-1.5 text-xs font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl inline-flex items-center gap-1.5 transition"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              Foto / Imagem QR
            </button>

            <button
              type="button"
              onClick={() => setShowManual((v) => !v)}
              className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1.5"
            >
              <Keyboard className="w-3.5 h-3.5" />
              {showManual ? 'Ocultar código manual' : 'Inserir código manualmente'}
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={handleImageUpload}
          />

          {showManual && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                processingRef.current = false;
                handleTokenSubmit(manualInput);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                placeholder="Cole o link ou token do QR Code..."
                className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              <button
                type="submit"
                disabled={submitting || !manualInput.trim()}
                className="px-3.5 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl disabled:opacity-50 flex items-center gap-1 transition"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Validar
              </button>
            </form>
          )}
        </div>
      </div>
    </Modal>
  );
};
