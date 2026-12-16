import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { InfoPopoverIcon } from '../../components/common/InfoPopoverIcon';
import {
  Lock,
  User,
  ArrowRight,
  Eye,
  EyeOff,
  Crown,
  CheckCircle,
  ShieldCheck,
} from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [identifier, setIdentifier] = useState((location.state as any)?.email || '');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Check query parameters
  const searchParams = new URLSearchParams(location.search);
  const isExpired = searchParams.get('expired') === 'true';
  const isRegistered = searchParams.get('registered') === 'true';

  const getRedirectForRole = (role: string) => {
    switch (role) {
      case 'COORDINATOR':
        return '/coordinator/dashboard';
      case 'PROFESSOR':
        return '/professor/dashboard';
      case 'DELEGATE':
        return '/delegate/dashboard';
      case 'STUDENT':
      default:
        return '/student/dashboard';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!identifier.trim()) {
      setError('Introduza o seu e-mail ou número de utilizador.');
      return;
    }

    if (!password) {
      setError('Por favor introduza a palavra-passe.');
      return;
    }

    setLoading(true);
    try {
      const loggedUser = await login(identifier.trim(), password, rememberMe);
      const from = (location.state as any)?.from;
      const destination = from
        ? `${from.pathname}${from.search || ''}`
        : getRedirectForRole(loggedUser.role);
      navigate(destination, { replace: true });
    } catch (err: any) {
      setError(err.message || 'Credenciais inválidas. Verifique o seu e-mail ou número de utilizador e palavra-passe.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F8FC] flex flex-col justify-center py-5 px-4 sm:px-6 lg:px-8 font-['Inter'] text-[#24243A]">
      {/* Compact Brand Header */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md flex items-center justify-center gap-3 mb-4">
        <div className="w-12 h-12 rounded-2xl bg-white p-1 border border-[#ECECF2] shadow-[0_8px_24px_-6px_rgba(33,30,70,0.12)] flex items-center justify-center flex-shrink-0 overflow-hidden">
          <img src="/logo.png" alt="UniPresença" className="w-full h-full object-contain" />
        </div>
        <div className="text-left">
          <h1 className="text-2xl font-extrabold text-[#211E46] font-['Poppins'] tracking-tight leading-none">
            UniPresença
          </h1>
          <p className="text-[11px] text-[#85869A] mt-1">
            Gestão e Confirmação Digital de Presenças
          </p>
        </div>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-6 px-5 shadow-[0_12px_32px_-8px_rgba(33,30,70,0.1)] rounded-3xl border border-[#ECECF2] sm:px-8 space-y-4">
          {isRegistered && (
            <div className="p-3 text-xs bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl font-medium flex items-center gap-2 animate-in fade-in">
              <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>Registo de Coordenador concluído! Inicie sessão com as suas credenciais.</span>
            </div>
          )}

          {isExpired && (
            <div className="p-3 text-xs bg-amber-50 text-amber-800 border border-amber-200 rounded-xl font-medium flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-600 flex-shrink-0" />
              <span>A sua sessão expirou por inatividade. Inicie sessão para continuar.</span>
            </div>
          )}

          {error && (
            <div className="p-3 text-xs bg-rose-50 text-rose-700 border border-rose-200 rounded-xl font-medium animate-in fade-in">
              {error}
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
            <div>
              <div className="flex items-center gap-1.5 mb-1">
                <label className="block text-xs font-semibold text-slate-700">
                  E-mail ou Nº de Estudante / Docente
                </label>
                <InfoPopoverIcon
                  title="Identificador de Acesso"
                  content="Alunos e professores podem iniciar sessão usando o seu número mecanográfico ou o endereço de e-mail registado."
                />
              </div>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  name="identifier"
                  id="identifier"
                  autoComplete="username"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck="false"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Nº de Estudante / Docente ou E-mail (ex: 65480)"
                  required
                  className="w-full pl-10 pr-3.5 py-2.5 text-xs bg-[#F8F8FC] border border-[#ECECF2] rounded-xl focus:ring-2 focus:ring-[#51427F]/20 focus:border-[#51427F] transition"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-[#24243A]">
                  Palavra-passe
                </label>
                <Link
                  to="/forgot-password"
                  state={{ email: identifier.includes('@') ? identifier.trim() : '' }}
                  className="text-[11px] text-[#51427F] hover:text-[#211E46] font-semibold transition"
                >
                  Esqueceu a palavra-passe?
                </Link>
              </div>

              <div className="relative">
                <Lock className="w-4 h-4 text-[#85869A] absolute left-3.5 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full pl-10 pr-10 py-2.5 text-xs bg-[#F8F8FC] border border-[#ECECF2] rounded-xl focus:ring-2 focus:ring-[#51427F]/20 focus:border-[#51427F] transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3 text-[#85869A] hover:text-[#24243A]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-0.5">
              <label className="flex items-center space-x-2 text-xs text-[#85869A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 text-[#51427F] rounded border-[#ECECF2] focus:ring-[#51427F]"
                />
                <span>Lembrar de mim</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl uni-action-gradient hover:opacity-95 text-white font-semibold text-xs shadow-md shadow-[#211E46]/25 flex items-center justify-center gap-2 transition disabled:opacity-50"
            >
              <span>{loading ? 'A validar credenciais...' : 'Entrar no Sistema'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Signup Option for Coordinators */}
          <div className="pt-3.5 border-t border-[#ECECF2]">
            <div className="flex items-center justify-center gap-1.5 mb-2">
              <span className="text-[11px] text-[#85869A]">
                É Coordenador de um novo departamento?
              </span>
              <InfoPopoverIcon
                title="Acesso Académico"
                position="top"
                content="Os perfis de Professores, Delegados e Estudantes são criados e atribuídos exclusivamente pela coordenação do departamento."
              />
            </div>
            <Link
              to="/signup"
              className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl border border-[#51427F]/25 text-[#51427F] bg-[#51427F]/8 hover:bg-[#51427F]/14 text-xs font-semibold transition"
            >
              <Crown className="w-4 h-4 text-[#F2B82F] flex-shrink-0" />
              <span>Registar Nova Faculdade / Departamento</span>
            </Link>
          </div>
        </div>

        <p className="text-center text-[11px] text-[#85869A] mt-4">
          UniPresença | Plataforma de Listas Digitais e Gestão de Frequência
        </p>
      </div>
    </div>
  );
};
