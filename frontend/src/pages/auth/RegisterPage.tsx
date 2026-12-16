import React, { useState, useCallback, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../../services/api';
import { OtpInput } from '../../components/common/OtpInput';
import { InfoPopoverIcon } from '../../components/common/InfoPopoverIcon';
import {
  Building2,
  User,
  Mail,
  Lock,
  Phone,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  Check,
  CheckCircle2,
  KeyRound,
  RefreshCw,
} from 'lucide-react';

type SignupPhase = 1 | 2 | 'success';
type Phase1View = 'form' | 'otp';

export const RegisterPage: React.FC = () => {
  const { registerCoordinator } = useAuth();
  const navigate = useNavigate();

  // Wizard phase state
  const [phase, setPhase] = useState<SignupPhase>(1);
  const [phase1View, setPhase1View] = useState<Phase1View>('form');

  // Coordinator User fields (Phase 1)
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');

  // Email OTP Verification state
  const [otpCode, setOtpCode] = useState('');
  const [verificationToken, setVerificationToken] = useState('');
  const [verifiedEmail, setVerifiedEmail] = useState('');
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Department fields (Phase 2)
  const [institution, setInstitution] = useState('Universidade Central');
  const [departmentName, setDepartmentName] = useState('');
  const [departmentCode, setDepartmentCode] = useState('');

  // UI & Validation states
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState('');

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const handleEmailChange = (value: string) => {
    setEmail(value);
    if (value.trim().toLowerCase() !== verifiedEmail) {
      setVerificationToken('');
      setVerifiedEmail('');
    }
  };

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);

    const emailClean = email.trim().toLowerCase();
    if (!name.trim()) {
      setError('Introduza o nome completo do coordenador.');
      return;
    }
    if (!emailClean || !emailClean.includes('@')) {
      setError('Introduza um endereço de e-mail institucional válido.');
      return;
    }
    if (password.length < 6) {
      setError('A palavra-passe deve conter pelo menos 6 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setError('A confirmação da palavra-passe não coincide com a palavra-passe introduzida.');
      return;
    }

    if (verificationToken && verifiedEmail === emailClean) {
      setPhase(2);
      return;
    }

    setSendingOtp(true);
    try {
      const res = await api.sendOtp({
        email: emailClean,
        purpose: 'REGISTER_COORDINATOR',
      });
      setEmail(emailClean);
      setOtpCode('');
      setDevOtp(res.devOtp || null);
      setResendCooldown(30);
      setPhase1View('otp');
    } catch (err: any) {
      setError(err.message || 'Não foi possível enviar o código OTP para este e-mail.');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = useCallback(
    async (codeToVerify: string) => {
      if (verifyingOtp || codeToVerify.length !== 6) return;
      setError(null);
      setVerifyingOtp(true);
      const emailClean = email.trim().toLowerCase();
      try {
        const res = await api.verifyOtp({
          email: emailClean,
          code: codeToVerify,
          purpose: 'REGISTER_COORDINATOR',
        });
        setVerificationToken(res.verificationToken);
        setVerifiedEmail(emailClean);
        setPhase(2);
      } catch (err: any) {
        setError(err.message || 'Código OTP inválido ou expirado.');
      } finally {
        setVerifyingOtp(false);
      }
    },
    [email, verifyingOtp],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!verificationToken || verifiedEmail !== email.trim().toLowerCase()) {
      setError('É necessário validar o e-mail institucional antes de concluir o registo.');
      setPhase(1);
      setPhase1View('otp');
      return;
    }

    if (!acceptedTerms) {
      setError('Por favor declare a responsabilidade institucional para prosseguir com o registo.');
      return;
    }

    setLoading(true);
    try {
      const emailClean = email.trim().toLowerCase();

      await registerCoordinator({
        name: name.trim(),
        email: emailClean,
        password,
        phone: phone.trim() || undefined,
        institution: institution.trim() || 'Universidade Central',
        departmentName: departmentName.trim(),
        departmentCode: departmentCode.trim().toUpperCase(),
        verificationToken,
      });

      setName('');
      setEmail('');
      setPassword('');
      setConfirmPassword('');
      setPhone('');
      setDepartmentName('');
      setDepartmentCode('');
      setAcceptedTerms(false);
      setVerificationToken('');
      setVerifiedEmail('');
      setRegisteredEmail(emailClean);
      setPhase('success');
    } catch (err: any) {
      setError(err.message || 'Erro ao efetuar o registo. Verifique os dados inseridos.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FB] py-5 px-4 sm:px-6 lg:px-8 font-['Inter'] flex flex-col justify-center">
      {/* Compact Brand Header */}
      <div className="sm:mx-auto sm:w-full sm:max-w-xl flex items-center justify-center gap-3 mb-4">
        <div className="w-12 h-12 rounded-2xl bg-white p-1 border border-slate-200/80 shadow-md shadow-blue-950/10 flex items-center justify-center flex-shrink-0 overflow-hidden">
          <img src="/logo.png" alt="UniPresença" className="w-full h-full object-contain" />
        </div>
        <div className="text-left">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-extrabold text-[#14213D] font-['Poppins'] tracking-tight leading-none">
              UniPresença
            </h1>
            <InfoPopoverIcon
              title="Acesso Exclusivo para Coordenadores"
              align="center"
              content={
                <span>
                  A criação de conta autónoma destina-se unicamente ao <strong>Coordenador</strong> do departamento ou faculdade. Os acessos de Professores, Delegados e Estudantes são criados internamente pela coordenação.
                </span>
              }
            />
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Registo de Coordenador e Abertura de Unidade Académica
          </p>
        </div>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-xl">
        <div className="bg-white py-5 px-5 sm:px-8 shadow-xl shadow-slate-200/50 rounded-3xl border border-slate-100 space-y-4">
          {phase !== 'success' && (
            <div className="flex items-center justify-between bg-slate-50 border border-slate-100 rounded-2xl px-3.5 py-2.5">
              <div className="flex items-center gap-2">
                <div
                  className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center ${
                    phase === 2
                      ? 'bg-emerald-600 text-white'
                      : 'bg-blue-600 text-white'
                  }`}
                >
                  {phase === 2 ? '✓' : '1'}
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-800 leading-tight">
                    Coordenador & E-mail
                  </p>
                  <p className="text-[10px] text-slate-500">
                    {phase === 2
                      ? 'Validado via OTP'
                      : phase1View === 'otp'
                      ? 'Verificação OTP obrigatória'
                      : 'Dados e envio do código'}
                  </p>
                </div>
              </div>

              <div className="hidden sm:block flex-1 h-0.5 mx-4 bg-slate-200">
                <div
                  className={`h-full transition-all duration-300 ${
                    phase === 2 ? 'w-full bg-emerald-500' : 'w-1/2 bg-blue-500'
                  }`}
                />
              </div>

              <div className="hidden sm:flex items-center gap-2">
                <div
                  className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center ${
                    phase === 2
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  2
                </div>
                <div>
                  <p
                    className={`text-xs font-bold leading-tight ${
                      phase === 2 ? 'text-slate-800' : 'text-slate-400'
                    }`}
                  >
                    Departamento
                  </p>
                  <p className="text-[10px] text-slate-400">Faculdade e sigla</p>
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 text-xs bg-rose-50 text-rose-700 border border-rose-200 rounded-xl font-medium animate-in fade-in">
              {error}
            </div>
          )}

          {/* PHASE 1 - PERSONAL DETAILS */}
          {phase === 1 && phase1View === 'form' && (
            <form onSubmit={handleSendOtp} className="space-y-3.5">
              <div className="flex items-center justify-between pb-1.5 border-b border-slate-100 text-slate-800">
                <div className="flex items-center space-x-2">
                  <User className="w-4 h-4 text-blue-600" />
                  <h2 className="text-xs font-bold font-['Poppins'] uppercase tracking-wide text-slate-700">
                    1. Dados Pessoais do Coordenador
                  </h2>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Nome Completo com Título Académico *
                  </label>
                  <div className="relative">
                    <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ex: Prof. Dr. Armando Ferreira"
                      required
                      className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    E-mail Institucional *
                  </label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => handleEmailChange(e.target.value)}
                      placeholder="coordenador@universidade.edu"
                      required
                      className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Contacto Telefónico (Opcional)
                  </label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+244 923 000 111"
                      className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Palavra-passe Segura *
                  </label>
                  <div className="relative">
                    <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      required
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

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Confirmar Palavra-passe *
                  </label>
                  <div className="relative">
                    <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repita a palavra-passe"
                      required
                      className="w-full pl-9 pr-9 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                    >
                      {showConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={sendingOtp}
                className="w-full py-3 px-4 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white font-semibold text-xs shadow-md shadow-blue-600/20 flex items-center justify-center gap-2 transition disabled:opacity-50"
              >
                {sendingOtp ? (
                  <span>A enviar código OTP para validar e-mail...</span>
                ) : verificationToken && verifiedEmail === email.trim().toLowerCase() ? (
                  <>
                    <span>E-mail Validado — Avançar para Fase 2</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                ) : (
                  <>
                    <span>Validar E-mail e Continuar</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* PHASE 1 - EMAIL OTP VERIFICATION GATE */}
          {phase === 1 && phase1View === 'otp' && (
            <div className="space-y-4 py-1">
              <div className="text-center space-y-1">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                  <KeyRound className="w-5 h-5" />
                </div>
                <h2 className="text-sm font-bold text-slate-900 font-['Poppins']">
                  Validação Obrigatória de E-mail
                </h2>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Introduza o código OTP de 6 dígitos enviado para{' '}
                  <span className="font-semibold text-slate-800">{email}</span>.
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
                    setPhase1View('form');
                  }}
                  className="text-slate-600 hover:text-slate-900 font-medium inline-flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Alterar dados</span>
                </button>

                <button
                  type="button"
                  disabled={resendCooldown > 0 || sendingOtp}
                  onClick={() => handleSendOtp()}
                  className="text-blue-600 hover:text-blue-800 font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>
                    {resendCooldown > 0 ? `Reenviar em ${resendCooldown}s` : 'Reenviar OTP'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* PHASE 2 - ACADEMIC DEPARTMENT DATA */}
          {phase === 2 && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex items-center justify-between text-xs text-emerald-700 bg-emerald-50/70 border border-emerald-200/80 rounded-xl px-3 py-2">
                <div className="flex items-center gap-1.5 font-medium truncate">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span className="truncate">
                    Validado: <strong>{verifiedEmail}</strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPhase(1);
                    setPhase1View('form');
                  }}
                  className="text-[11px] font-semibold text-emerald-700 hover:underline flex-shrink-0"
                >
                  Editar Fase 1
                </button>
              </div>

              <div className="space-y-3">
                <div className="flex items-center space-x-2 pb-1.5 border-b border-slate-100 text-slate-800">
                  <Building2 className="w-4 h-4 text-blue-600" />
                  <h2 className="text-xs font-bold font-['Poppins'] uppercase tracking-wide text-slate-700">
                    2. Dados da Unidade Académica
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Instituição de Ensino Superior *
                    </label>
                    <input
                      type="text"
                      value={institution}
                      onChange={(e) => setInstitution(e.target.value)}
                      placeholder="Ex: Universidade Metropolita de Luanda"
                      required
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Nome do Departamento / Faculdade *
                    </label>
                    <input
                      type="text"
                      value={departmentName}
                      onChange={(e) => setDepartmentName(e.target.value)}
                      placeholder="Ex: Engenharia Informática"
                      required
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                    />
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5 mb-1">
                      <label className="block text-[11px] font-semibold text-slate-700">
                        Sigla / Código *
                      </label>
                      <InfoPopoverIcon
                        title="Identificador Académico"
                        content="Sigla única utilizada pelo sistema para associar turmas, disciplinas e docentes à sua unidade."
                      />
                    </div>
                    <input
                      type="text"
                      value={departmentCode}
                      onChange={(e) => setDepartmentCode(e.target.value.toUpperCase())}
                      placeholder="Ex: EIT ou FE-INF"
                      required
                      maxLength={10}
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition font-mono uppercase"
                    />
                  </div>
                </div>
              </div>

              <label className="flex items-start space-x-2 text-[11px] text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  required
                  className="w-3.5 h-3.5 text-blue-600 rounded border-slate-300 focus:ring-blue-500 mt-0.5"
                />
                <span className="leading-snug">
                  Declaro responsabilidade institucional pela coordenação desta unidade e autorizo a criação do ambiente UniPresença.
                </span>
              </label>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setPhase(1);
                    setPhase1View('form');
                  }}
                  className="sm:w-1/3 py-2.5 px-4 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold text-xs flex items-center justify-center gap-1.5 transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Voltar</span>
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="sm:w-2/3 py-2.5 px-4 rounded-xl bg-[#123B72] hover:bg-[#0E2C55] text-white font-semibold text-xs shadow-md shadow-blue-900/20 flex items-center justify-center gap-2 transition disabled:opacity-50"
                >
                  <span>
                    {loading ? 'A concluir registo...' : 'Concluir Registo da Unidade'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}

          {/* VERIFIED BADGE + LOGIN CTA */}
          {phase === 'success' && (
            <div className="py-6 flex flex-col items-center text-center space-y-6">
              <div className="w-20 h-20 rounded-full bg-emerald-500/15 flex items-center justify-center">
                <div className="w-14 h-14 rounded-full bg-[#16A36A] flex items-center justify-center shadow-lg shadow-emerald-600/25">
                  <Check className="w-8 h-8 text-white stroke-[3]" />
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  navigate('/login?registered=true', {
                    replace: true,
                    state: { email: registeredEmail },
                  })
                }
                className="w-full py-3 px-4 rounded-xl bg-[#123B72] hover:bg-[#0E2C55] text-white font-semibold text-xs shadow-md shadow-blue-900/20 flex items-center justify-center gap-2 transition"
              >
                <span>Iniciar Sessão</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Footer Back to Login */}
          {phase !== 'success' && (
            <div className="pt-3 border-t border-slate-100 text-center">
              <span className="text-xs text-slate-500">
                Já possui uma conta institucional registada?{' '}
              </span>
              <Link
                to="/login"
                className="text-xs font-bold text-blue-600 hover:text-blue-800 transition hover:underline"
              >
                Iniciar Sessão
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
