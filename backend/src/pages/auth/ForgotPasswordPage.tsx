import React, { useState, useCallback, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { api } from '../../services/api';
import { OtpInput } from '../../components/common/OtpInput';
import { InfoPopoverIcon } from '../../components/common/InfoPopoverIcon';

type RecoveryStep = 'email' | 'otp' | 'reset' | 'done';

export const ForgotPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [step, setStep] = useState<RecoveryStep>('email');
  const [email, setEmail] = useState((location.state as any)?.email || '');
  const [otpCode, setOtpCode] = useState('');
  const [verificationToken, setVerificationToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Introduza um endereço de e-mail válido.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.forgotPassword(trimmedEmail);
      setEmail(trimmedEmail);
      setOtpCode('');
      setDevOtp(res.devOtp || null);
      setResendCooldown(30);
      setStep('otp');
    } catch (err: any) {
      setError(err.message || 'Não foi possível enviar o código OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = useCallback(
    async (codeToVerify: string) => {
      if (verifyingOtp || codeToVerify.length !== 6) return;
      setError(null);
      setVerifyingOtp(true);
      try {
        const res = await api.verifyOtp({
          email: email.trim().toLowerCase(),
          code: codeToVerify,
          purpose: 'PASSWORD_RESET',
        });
        setVerificationToken(res.verificationToken);
        setStep('reset');
      } catch (err: any) {
        setError(err.message || 'Código OTP inválido ou expirado.');
      } finally {
        setVerifyingOtp(false);
      }
    },
    [email, verifyingOtp],
  );

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (newPassword.length < 6) {
      setError('A nova palavra-passe deve ter pelo menos 6 caracteres.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('As palavras-passe não coincidem.');
      return;
    }

    setLoading(true);
    try {
      await api.resetPasswordWithOtp({
        email: email.trim().toLowerCase(),
        verificationToken,
        newPassword,
      });
      setStep('done');
    } catch (err: any) {
      setError(err.message || 'Erro ao redefinir a palavra-passe.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FB] flex flex-col justify-center py-5 px-4 sm:px-6 lg:px-8 font-['Inter']">
      {/* Compact Brand Header */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md flex items-center justify-center gap-3 mb-4">
        <div className="w-12 h-12 rounded-2xl bg-white p-1 border border-slate-200/80 shadow-md shadow-blue-950/10 flex items-center justify-center flex-shrink-0 overflow-hidden">
          <img src="/logo.png" alt="UniPresença" className="w-full h-full object-contain" />
        </div>
        <div className="text-left">
          <div className="flex items-center gap-1.5">
            <h1 className="text-xl font-extrabold text-[#14213D] font-['Poppins'] tracking-tight leading-none">
              Recuperar Palavra-passe
            </h1>
            <InfoPopoverIcon
              title="Recuperação Segura via OTP"
              content="Introduza o e-mail associado à sua conta UniPresença para receber um código OTP de 6 dígitos com validação automática."
            />
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Validação segura via código OTP enviado por e-mail
          </p>
        </div>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-6 px-5 shadow-xl shadow-slate-200/50 rounded-3xl border border-slate-100 sm:px-8 space-y-4">
          {step !== 'done' && (
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400">
              <span className={step === 'email' ? 'text-blue-600' : 'text-emerald-600'}>
                1. E-mail
              </span>
              <div className="flex-1 h-0.5 mx-2 bg-slate-100">
                <div
                  className={`h-full transition-all duration-300 ${
                    step === 'email'
                      ? 'w-1/3 bg-blue-600'
                      : step === 'otp'
                      ? 'w-2/3 bg-blue-600'
                      : 'w-full bg-emerald-600'
                  }`}
                />
              </div>
              <span
                className={
                  step === 'otp'
                    ? 'text-blue-600'
                    : step === 'reset'
                    ? 'text-emerald-600'
                    : ''
                }
              >
                2. Código OTP
              </span>
              <div className="flex-1 h-0.5 mx-2 bg-slate-100">
                <div
                  className={`h-full transition-all duration-300 ${
                    step === 'reset' ? 'w-full bg-blue-600' : 'w-0'
                  }`}
                />
              </div>
              <span className={step === 'reset' ? 'text-blue-600' : ''}>3. Nova Senha</span>
            </div>
          )}

          {error && (
            <div className="p-3 text-xs bg-red-50 text-red-700 border border-red-200 rounded-xl font-medium">
              {error}
            </div>
          )}

          {/* STEP 1: EMAIL */}
          {step === 'email' && (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  E-mail da Conta
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="exemplo@unipresenca.edu"
                    required
                    autoFocus
                    className="w-full pl-10 pr-4 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-[#2563EB] hover:bg-blue-700 text-white rounded-xl font-semibold text-xs shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 transition disabled:opacity-50"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Enviar OTP</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* STEP 2: SEPARATED 6-CHAR OTP WITH AUTO-VALIDATION */}
          {step === 'otp' && (
            <div className="space-y-4">
              <div className="text-center space-y-1">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                  <KeyRound className="w-5 h-5" />
                </div>
                <h2 className="text-sm font-bold text-slate-900 font-['Poppins']">
                  Introduza o Código OTP
                </h2>
                <p className="text-xs text-slate-500">
                  Enviado para <span className="font-semibold text-slate-800">{email}</span> — validação automática ao 6.º dígito.
                </p>
              </div>

              {devOtp && (
                <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-800 text-center">
                  Modo de desenvolvimento — código OTP:{' '}
                  <span className="font-mono font-bold text-xs">{devOtp}</span>
                </div>
              )}

              <OtpInput
                value={otpCode}
                onChange={(val) => {
                  setError(null);
                  setOtpCode(val);
                }}
                onComplete={handleVerifyOtp}
                disabled={verifyingOtp}
                error={Boolean(error)}
              />

              {verifyingOtp && (
                <div className="flex items-center justify-center gap-2 text-xs text-blue-600 font-medium">
                  <div className="w-3.5 h-3.5 border-2 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
                  <span>A validar código OTP...</span>
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setOtpCode('');
                    setStep('email');
                  }}
                  className="text-slate-500 hover:text-slate-800 font-medium inline-flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Alterar e-mail</span>
                </button>

                <button
                  type="button"
                  disabled={resendCooldown > 0 || loading}
                  onClick={() => handleSendOtp()}
                  className="text-blue-600 hover:text-blue-800 font-semibold inline-flex items-center gap-1 disabled:opacity-50"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>
                    {resendCooldown > 0 ? `Reenviar em ${resendCooldown}s` : 'Reenviar OTP'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: NEW PASSWORD */}
          {step === 'reset' && (
            <form onSubmit={handleResetPassword} className="space-y-3.5">
              <div className="px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-xs text-emerald-800 font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>Código OTP validado! Defina a nova palavra-passe.</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nova Palavra-passe
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    required
                    minLength={6}
                    autoFocus
                    className="w-full pl-10 pr-10 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-600"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Confirmar Nova Palavra-passe
                </label>
                <div className="relative">
                  <ShieldCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repita a nova palavra-passe"
                    required
                    minLength={6}
                    className="w-full pl-10 pr-10 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-600"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-[#2563EB] hover:bg-blue-700 text-white rounded-xl font-semibold text-xs shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 transition disabled:opacity-50"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Guardar Nova Palavra-passe</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* STEP 4: INLINE PREMIUM CONFIRMATION */}
          {step === 'done' && (
            <div className="space-y-4 py-2 text-center animate-in fade-in slide-in-from-bottom-2 duration-200">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/25">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h2 className="text-lg font-extrabold text-[#14213D] font-['Poppins']">
                  Palavra-passe Redefinida
                </h2>
                <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
                  A nova palavra-passe para <strong className="text-slate-700">{email}</strong> foi guardada com segurança.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  navigate('/login', {
                    replace: true,
                    state: { email: email.trim().toLowerCase() },
                  })
                }
                className="w-full py-3 bg-gradient-to-r from-[#123B72] to-[#2563EB] hover:opacity-95 text-white rounded-xl font-semibold text-xs shadow-md shadow-blue-900/20 flex items-center justify-center gap-2 transition"
              >
                <span>Ir para o Início de Sessão</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {step !== 'done' && (
            <div className="pt-3 border-t border-slate-100 text-center">
              <Link
                to="/login"
                className="text-xs font-semibold text-slate-600 hover:text-blue-700 inline-flex items-center gap-1.5 transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Voltar ao Início de Sessão</span>
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
