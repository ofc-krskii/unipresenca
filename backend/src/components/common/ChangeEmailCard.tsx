import React, { useEffect, useState } from 'react';
import { Mail, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const ChangeEmailCard: React.FC = () => {
  const { user, changeEmail } = useAuth();
  const [newEmail, setNewEmail] = useState(user?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user?.email) {
      setNewEmail(user.email);
    }
  }, [user?.email]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setOk(false);

    const cleaned = newEmail.trim().toLowerCase();
    if (!cleaned || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setMsg('Por favor introduza um endereço de e-mail válido.');
      return;
    }

    if (user?.email && cleaned === user.email.toLowerCase()) {
      setMsg('O novo e-mail deve ser diferente do atual.');
      return;
    }

    setSubmitting(true);
    try {
      await changeEmail(cleaned, currentPassword);
      setOk(true);
      setMsg('Endereço de e-mail atualizado com sucesso!');
      setCurrentPassword('');
      setTimeout(() => {
        setMsg(null);
        setOk(false);
      }, 4000);
    } catch (err: any) {
      setOk(false);
      setMsg(err?.message || 'Não foi possível atualizar o endereço de e-mail.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-xl p-4 border border-slate-100 shadow-sm space-y-3"
    >
      <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
        <Mail className="w-4 h-4 text-blue-600" />
        <h3 className="font-bold text-sm text-slate-900 font-['Poppins']">
          Alterar Endereço de E-mail
        </h3>
      </div>

      {msg && (
        <div
          className={`p-2.5 text-xs rounded-lg border flex items-center gap-1.5 ${
            ok
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-700 border-rose-200'
          }`}
        >
          {ok && <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />}
          <span>{msg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Novo E-mail Institucional
          </label>
          <input
            type="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            required
            placeholder="nome@universidade.edu"
            className="w-full p-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Confirmar com Palavra-passe Atual
          </label>
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
            placeholder="••••••••"
            className="w-full p-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
          />
        </div>
      </div>

      <div className="pt-2 border-t border-slate-100 flex justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="px-4 py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm transition disabled:opacity-50"
        >
          {submitting ? 'A guardar...' : 'Atualizar E-mail'}
        </button>
      </div>
    </form>
  );
};
