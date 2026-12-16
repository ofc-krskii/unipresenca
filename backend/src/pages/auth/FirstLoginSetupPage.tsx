import React, { useState, useCallback, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { OtpInput } from '../../components/common/OtpInput';
import { InfoPopoverIcon } from '../../components/common/InfoPopoverIcon';
import {
  ShieldAlert,
  Lock,
  Mail,
  Phone,
  Eye,
  EyeOff,
  CheckCircle2,
  LogOut,
  ArrowRight,
  UserCheck,
  RefreshCw,
} from 'lucide-react';
import Swal from 'sweetalert2';

export const FirstLoginSetupPage: React.FC = () => {
  const { user, completeFirstLogin, logout } = useAuth();

  const [email, setEmail] = useState(
    user?.email?.includes('@student.unipresenca.edu') ||
      user?.email?.includes('@professor.unipresenca.edu')
      ? ''
      : user?.email || '',
  );
  const [phone, setPhone] = useState(user?.phone || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // OTP state
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [verificationToken, setVerificationToken] = useState('');
  const [verifiedEmail, setVerifiedEmail] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isRoleStudent = user?.role === 'STUDENT';
  const roleLabel = isRoleStudent ? 'Estudante' : 'Docente / Professor';

  const normalizedEmail = email.trim().toLowerCase();
  const isEmailVerified = Boolean(verificationToken && verifiedEmail === normalizedEmail);
  const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;
  const isPasswordLongEnough = newPassword.length >= 6;
  const canSubmit =
    passwordsMatch &&
    isPasswordLongEnough &&
    normalizedEmail.length > 0 &&
    isEmailVerified;

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const handleEmailChange = (val: string) => {
    setEmail(val);
    if (val.trim().toLowerCase() !== verifiedEmail) {
      setVerificationToken('');
      setVerifiedEmail('');
      setOtpSent(false);
      setOtpCode('');
      setDevOtp(null);
    }
  };

  const handleSendOtp = async () => {
    setError(null);
    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      setError('Introduza um endereço de e-mail válido antes de solicitar o código OTP.');
      return;
    }

    setSendingOtp(true);
    try {
      const res = await api.sendOtp({
        email: normalizedEmail,
        purpose: 'VERIFY_FIRST_LOGIN',
      });
      setOtpSent(true);
      setOtpCode('');
      setDevOtp(res.devOtp || null);
      setResendCooldown(30);
    } catch (err: any) {
      setError(err?.message || 'Não foi possível enviar o código OTP.');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = useCallback(
    async (codeToVerify: string) => {
      if (verifyingOtp || codeToVerify.length !== 6) return;
      setError(null);
      setVerifyingOtp(true);
      try {
        const res = await api.verifyOtp({
          email: normalizedEmail,
          code: codeToVerify,
          purpose: 'VERIFY_FIRST_LOGIN',
        });
        setVerificationToken(res.verificationToken);
        setVerifiedEmail(normalizedEmail);
      } catch (err: any) {
        setError(err?.message || 'Código OTP inválido ou expirado.');
      } finally {
        setVerifyingOtp(false);
      }
    },
    [normalizedEmail, verifyingOtp],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isEmailVerified) {
      setError('É obrigatório validar o seu e-mail através do código OTP antes de continuar.');
      return;
    }

    if (!isPasswordLongEnough) {
      setError('A nova palavra-passe deve conter pelo menos 6 caracteres.');
      return;
    }

    if (!passwordsMatch) {
      setError('A confirmação da palavra-passe não coincide.');
      return;
    }

    setLoading(true);
    try {
      await completeFirstLogin({
        newPassword,
        email: normalizedEmail,
        phone: phone.trim() || undefined,
        verificationToken,
      });

      const toast = Swal.mixin({
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 2600,
        timerProgressBar: true,
      });
      toast.fire({
        icon: 'success',
        title: 'Credenciais e e-mail configurados com sucesso!',
      });
    } catch (err: any) {
      setError(err?.message || 'Falha ao atualizar dados de acesso.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0F1E36] via-[#123B72] to-[#14213D] flex items-center justify-center p-4 font-['Inter']">
      <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-white/20 animate-in fade-in zoom-in-95 duration-200">
        {/* Compact Banner Header */}
        <div className="bg-gradient-to-r from-blue-700 to-indigo-700 px-5 py-4 text-white rounded-t-3xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-md flex items-center justify-center flex-shrink-0">
              <ShieldAlert className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="text-base font-bold font-['Poppins'] leading-tight">
                  Primeiro Acesso ao UniPresença
                </h2>
                <InfoPopoverIcon
                  tone="dark"
                  align="left"
                  title="Política de Segurança"
                  content="Por política institucional, valide o seu e-mail via código OTP e defina uma palavra-passe pessoal antes de aceder ao portal."
                />
              </div>
              <p className="text-[11px] text-blue-100 mt-0.5">
                Validação de e-mail e definição da palavra-passe definitiva
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            className="text-white/80 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition flex items-center gap-1 text-xs flex-shrink-0"
            title="Terminar Sessão"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Sair</span>
          </button>
        </div>

        {/* User identification badge */}
        <div className="bg-slate-50 border-b border-slate-100 px-5 py-2.5 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-blue-600" />
            <span className="font-semibold text-slate-800">{user?.name}</span>
            <span className="text-[10px] font-mono bg-blue-100 text-blue-800 px-2 py-0.5 rounded-md font-bold">
              {user?.codeNumber || 'ID'}
            </span>
          </div>
          <span className="text-[10px] font-semibold text-slate-500 uppercase">
            {roleLabel}
          </span>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 sm:px-6 space-y-3">
          {error && (
            <div className="p-2.5 text-xs bg-rose-50 text-rose-700 border border-rose-200 rounded-xl">
              {error}
            </div>
          )}

          {/* E-mail definitivo + OTP trigger */}
          <div>
            <div className="flex items-center gap-1.5 mb-1">
              <label className="block text-[11px] font-semibold text-slate-700">
                E-mail Pessoal / Institucional Definitivo *
              </label>
              <InfoPopoverIcon
                title="Para que serve este e-mail?"
                content="Este endereço validado será usado para recuperação de palavra-passe via OTP e notificações académicas."
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => handleEmailChange(e.target.value)}
                  placeholder="exemplo@gmail.com ou utilizador@unipresenca.edu"
                  className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                />
              </div>

              {isEmailVerified ? (
                <div className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex-shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Validado</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={sendingOtp || !normalizedEmail.includes('@')}
                  className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5 flex-shrink-0 transition"
                >
                  <span>
                    {sendingOtp
                      ? 'A enviar...'
                      : otpSent
                      ? 'Reenviar OTP'
                      : 'Enviar OTP'}
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Inline OTP verification box */}
          {otpSent && !isEmailVerified && (
            <div className="p-3 bg-blue-50/60 border border-blue-200/80 rounded-2xl space-y-2.5">
              <p className="text-[11px] font-semibold text-slate-700 text-center">
                Código OTP enviado para {normalizedEmail} (validação automática ao 6.º dígito)
              </p>

              {devOtp && (
                <div className="p-2 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-800 text-center">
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

              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-500">
                  {verifyingOtp ? 'A validar código...' : 'Válido por 10 min'}
                </span>
                <button
                  type="button"
                  disabled={resendCooldown > 0 || sendingOtp}
                  onClick={handleSendOtp}
                  className="text-blue-600 hover:text-blue-800 font-semibold inline-flex items-center gap-1 disabled:opacity-50"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>
                    {resendCooldown > 0 ? `Reenviar em ${resendCooldown}s` : 'Reenviar OTP'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Telemóvel */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Número de Telemóvel (Opcional)
            </label>
            <div className="relative">
              <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Ex: +244 923 000 000"
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Nova Palavra-passe */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Nova Palavra-passe *
              </label>
              <div className="relative">
                <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Mín. 6 caracteres"
                  className="w-full pl-9 pr-9 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Confirmar Palavra-passe */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Confirmar Senha *
              </label>
              <div className="relative">
                <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type={showConfirm ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repita a senha"
                  className="w-full pl-9 pr-9 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  {showConfirm ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </div>

          {/* Compact Horizontal Checklist */}
          <div className="p-2.5 bg-slate-50 rounded-xl flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px]">
            <div className="flex items-center gap-1">
              <CheckCircle2
                className={`w-3.5 h-3.5 ${
                  isEmailVerified ? 'text-emerald-600' : 'text-slate-300'
                }`}
              />
              <span className={isEmailVerified ? 'text-emerald-700 font-medium' : 'text-slate-500'}>
                OTP validado
              </span>
            </div>
            <div className="flex items-center gap-1">
              <CheckCircle2
                className={`w-3.5 h-3.5 ${
                  isPasswordLongEnough ? 'text-emerald-600' : 'text-slate-300'
                }`}
              />
              <span className={isPasswordLongEnough ? 'text-emerald-700 font-medium' : 'text-slate-500'}>
                6+ caracteres
              </span>
            </div>
            <div className="flex items-center gap-1">
              <CheckCircle2
                className={`w-3.5 h-3.5 ${
                  passwordsMatch ? 'text-emerald-600' : 'text-slate-300'
                }`}
              />
              <span className={passwordsMatch ? 'text-emerald-700 font-medium' : 'text-slate-500'}>
                Senhas iguais
              </span>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={!canSubmit || loading}
            className="w-full py-2.5 px-4 text-xs font-semibold bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl shadow-md shadow-blue-600/20 flex items-center justify-center gap-2 transition"
          >
            {loading ? (
              'A guardar...'
            ) : (
              <>
                <span>Guardar Credenciais e Aceder</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
