import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { KeyRound, Mail, CheckCircle2 } from 'lucide-react';
import { AvatarUpload } from '../academic/SettingsPage';
import { ChangeEmailCard } from '../../components/common/ChangeEmailCard';

export const StudentProfilePage: React.FC = () => {
  const { user, refreshProfile } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [msgOk, setMsgOk] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setMsgOk(false);
      setMsg('A nova palavra-passe e a confirmação não coincidem.');
      return;
    }
    setIsSubmitting(true);
    setMsg(null);
    try {
      await api.changePassword(currentPassword, newPassword);
      setMsgOk(true);
      setMsg('Palavra-passe alterada com sucesso!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setMsg(null), 3500);
    } catch (err: any) {
      setMsgOk(false);
      setMsg(err.message || 'Erro ao alterar palavra-passe');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      <div>
        <h2 className="text-xl font-bold text-slate-900 font-['Poppins']">
          Meu Perfil e Dados Académicos
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Informações cadastrais discentes e segurança da conta.
        </p>
      </div>

      {/* Identity Card */}
      <div className="bg-white rounded-xl p-4 border border-slate-100 shadow-sm flex items-center gap-4">
        <AvatarUpload
          avatarUrl={user?.avatar}
          name={user?.name || '?'}
          onUploaded={() => refreshProfile()}
        />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-slate-900 font-['Poppins'] truncate">
              {user?.name}
            </h3>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              Estudante Regular
            </span>
          </div>

          <div className="text-xs text-slate-500 flex flex-wrap items-center gap-3 mt-1">
            <span className="font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-700 text-[11px]">
              {user?.codeNumber || '—'}
            </span>
            <span className="text-[11px]">Faculdade de Engenharia e Tecnologias</span>
          </div>

          <div className="text-xs text-[#85869A] flex items-center gap-1.5 mt-1">
            <Mail className="w-3 h-3 text-[#51427F]" />
            <span className="text-[11px]">{user?.email}</span>
          </div>
        </div>
      </div>

      {/* Change Email Form */}
      <ChangeEmailCard />

      {/* Change Password Form */}
      <form
        onSubmit={handleChangePassword}
        className="bg-white rounded-xl p-4 border border-slate-100 shadow-sm space-y-3"
      >
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
          <KeyRound className="w-4 h-4 text-blue-600" />
          <h3 className="font-bold text-sm text-slate-900 font-['Poppins']">
            Alterar Palavra-passe
          </h3>
        </div>

        {msg && (
          <div
            className={`p-2.5 text-xs rounded-lg border flex items-center gap-1.5 ${
              msgOk
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-rose-50 text-rose-700 border-rose-200'
            }`}
          >
            {msgOk && <CheckCircle2 className="w-3.5 h-3.5" />}
            {msg}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Palavra-passe Atual
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              className="w-full p-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nova Palavra-passe
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={6}
              className="w-full p-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Confirmar
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              className="w-full p-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
            />
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-4 py-1.5 text-xs font-semibold bg-slate-800 hover:bg-slate-900 text-white rounded-lg shadow-sm transition disabled:opacity-50"
          >
            {isSubmitting ? 'A atualizar...' : 'Guardar Nova Palavra-passe'}
          </button>
        </div>
      </form>
    </div>
  );
};
