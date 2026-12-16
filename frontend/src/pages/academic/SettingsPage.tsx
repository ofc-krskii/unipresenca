import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Settings, Sliders, KeyRound, Camera, Loader2, CheckCircle2, Palette } from 'lucide-react';
import { DocumentThemeEditor } from '../../components/settings/DocumentThemeEditor';
import { ChangeEmailCard } from '../../components/common/ChangeEmailCard';

/** Shared avatar upload widget — renders inside any profile/settings card */
export const AvatarUpload: React.FC<{
  avatarUrl?: string | null;
  name: string;
  onUploaded: (dataUrl: string) => void;
}> = ({ avatarUrl, name, onUploaded }) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(avatarUrl || null);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // Keep preview in sync when avatarUrl changes from outside (e.g. after refreshProfile)
  useEffect(() => {
    setPreview(avatarUrl || null);
  }, [avatarUrl]);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr(null);

    // Client-side size guard (~1.5 MB)
    if (file.size > 1_572_864) {
      setErr('A imagem não pode ultrapassar 1,5 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;
      setPreview(dataUrl);
      setUploading(true);
      try {
        await api.updateAvatar(dataUrl);
        onUploaded(dataUrl);
      } catch (ex: any) {
        setErr(ex.message || 'Erro ao guardar foto.');
        setPreview(avatarUrl || null);
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex flex-col items-center gap-1.5">
      {/* Avatar circle with camera overlay */}
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        className="relative group w-14 h-14 rounded-full overflow-hidden border-2 border-blue-200 shadow-sm flex-shrink-0 focus:outline-none"
        title="Alterar foto"
      >
        {preview ? (
          <img src={preview} alt={name} className="w-full h-full object-cover" />
        ) : (
          <span className="w-full h-full bg-[#123B72] text-white font-bold text-lg flex items-center justify-center">
            {name.slice(0, 2).toUpperCase()}
          </span>
        )}

        {/* Hover overlay */}
        <span className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          {uploading ? (
            <Loader2 className="w-5 h-5 text-white animate-spin" />
          ) : (
            <Camera className="w-5 h-5 text-white" />
          )}
        </span>
      </button>

      <span className="text-[10px] text-slate-400 leading-tight text-center">
        Clique para<br />alterar foto
      </span>

      {err && (
        <p className="text-[10px] text-rose-600 text-center max-w-[120px]">{err}</p>
      )}

      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleFile}
      />
    </div>
  );
};

export const SettingsPage: React.FC = () => {
  const { user, refreshProfile } = useAuth();
  const isCoordinator = user?.role === 'COORDINATOR';
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab: 'general' | 'documents' =
    isCoordinator && searchParams.get('tab') === 'documents' ? 'documents' : 'general';

  const handleTabChange = (tab: 'general' | 'documents') => {
    setSearchParams(tab === 'documents' ? { tab: 'documents' } : {}, { replace: true });
  };

  // Department settings states
  const [deptName, setDeptName] = useState('');
  const [minRate, setMinRate] = useState(75);
  const [allowDelegate, setAllowDelegate] = useState(true);

  // Password change states
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [pwdMsg, setPwdMsg] = useState<string | null>(null);
  const [pwdOk, setPwdOk] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const data = await api.getDepartmentSettings();
      if (data) {
        setDeptName(data.name || '');
        setMinRate(data.minAttendanceRate || 75);
        setAllowDelegate(data.allowDelegateCreate ?? true);
      }
    } catch {
      // fallback
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.updateDepartmentSettings({
        name: deptName,
        minAttendanceRate: Number(minRate),
        allowDelegateCreate: allowDelegate,
      });
      setMsg('Configurações atualizadas com sucesso!');
      setTimeout(() => setMsg(null), 3500);
    } catch (err) {
      console.error(err);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdOk(false);
    if (newPassword !== confirmPassword) {
      setPwdMsg('A confirmação não coincide.');
      return;
    }
    try {
      await api.changePassword(currentPassword, newPassword);
      setPwdOk(true);
      setPwdMsg('Palavra-passe alterada com sucesso!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => { setPwdMsg(null); setPwdOk(false); }, 3500);
    } catch (err: any) {
      setPwdOk(false);
      setPwdMsg(err.message || 'Erro ao alterar palavra-passe');
    }
  };

  const roleLabel: Record<string, string> = {
    COORDINATOR: 'Coordenador',
    PROFESSOR: 'Professor',
    DELEGATE: 'Delegado',
    STUDENT: 'Estudante',
  };

  return (
    <div className={`space-y-4 ${isCoordinator && activeTab === 'documents' ? 'max-w-7xl' : 'max-w-3xl'}`}>
      {/* Page heading */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 font-['Poppins']">
            Configurações e Perfil
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {isCoordinator
              ? 'Perfil, políticas de presença, documentos institucionais e segurança da conta.'
              : 'Perfil de utilizador, parâmetros do departamento e segurança da conta.'}
          </p>
        </div>

        {isCoordinator && (
          <div className="inline-flex p-1 bg-white rounded-xl border border-[#ECECF2] shadow-sm self-start">
            <button
              type="button"
              onClick={() => handleTabChange('general')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition ${
                activeTab === 'general'
                  ? 'bg-[#211E46] text-white shadow-sm'
                  : 'text-[#85869A] hover:text-[#24243A] hover:bg-[#F8F8FC]'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Geral e Segurança</span>
            </button>
            <button
              type="button"
              onClick={() => handleTabChange('documents')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition ${
                activeTab === 'documents'
                  ? 'bg-[#211E46] text-white shadow-sm'
                  : 'text-[#85869A] hover:text-[#24243A] hover:bg-[#F8F8FC]'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Documentos e Identidade Visual</span>
            </button>
          </div>
        )}
      </div>

      {isCoordinator && activeTab === 'documents' ? (
        <DocumentThemeEditor />
      ) : (
        <>
          {/* ── Profile card ── */}
      <div className="bg-white rounded-xl p-4 border border-slate-100 shadow-sm flex items-center gap-4">
        <AvatarUpload
          avatarUrl={user?.avatar}
          name={user?.name || '?'}
          onUploaded={() => refreshProfile()}
        />

        <div className="min-w-0 flex-1">
          <h3 className="font-bold text-sm text-slate-900 font-['Poppins'] truncate">
            {user?.name}
          </h3>
          <p className="text-xs text-slate-500 truncate">{user?.email}</p>
          <div className="flex flex-wrap items-center gap-2 mt-1.5">
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100 uppercase tracking-wide">
              {roleLabel[user?.role || ''] || user?.role}
            </span>
            {user?.codeNumber && (
              <span className="text-[10px] text-slate-400 font-mono">{user.codeNumber}</span>
            )}
          </div>
        </div>

        <Settings className="w-5 h-5 text-slate-300 flex-shrink-0 hidden sm:block" />
      </div>

      {/* ── Institutional Settings (Coordinator only) ── */}
      {isCoordinator && (
        <form
          onSubmit={handleSaveSettings}
          className="bg-white rounded-xl p-4 border border-slate-100 shadow-sm space-y-3"
        >
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <Sliders className="w-4 h-4 text-blue-600" />
            <h3 className="font-bold text-sm text-slate-900 font-['Poppins']">
              Políticas de Presença
            </h3>
          </div>

          {msg && (
            <div className="p-2.5 text-xs bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" /> {msg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nome do Departamento
              </label>
              <input
                type="text"
                value={deptName}
                onChange={(e) => setDeptName(e.target.value)}
                className="w-full p-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Limite mínimo de presença (%)
              </label>
              <input
                type="number"
                min={50}
                max={100}
                value={minRate}
                onChange={(e) => setMinRate(Number(e.target.value))}
                className="w-full p-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
              />
              <p className="text-[10px] text-slate-400 mt-0.5">
                Abaixo deste valor o estudante recebe alerta de risco.
              </p>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={allowDelegate}
              onChange={(e) => setAllowDelegate(e.target.checked)}
              className="rounded text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
            />
            <span>Permitir que delegados criem e abram listas de frequência</span>
          </label>

          <div className="pt-2 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              className="px-4 py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm transition"
            >
              Guardar Alterações
            </button>
          </div>
        </form>
      )}

      {/* ── Change Email ── */}
      <ChangeEmailCard />

      {/* ── Change Password ── */}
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

        {pwdMsg && (
          <div
            className={`p-2.5 text-xs rounded-lg border flex items-center gap-1.5 ${
              pwdOk
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-rose-50 text-rose-700 border-rose-200'
            }`}
          >
            {pwdOk && <CheckCircle2 className="w-3.5 h-3.5" />}
            {pwdMsg}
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
            className="px-4 py-1.5 text-xs font-semibold bg-slate-800 hover:bg-slate-900 text-white rounded-lg shadow-sm transition"
          >
            Atualizar Palavra-passe
          </button>
        </div>
      </form>
        </>
      )}
    </div>
  );
};
