import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { Activity, Bell, CheckCheck, Clock, X } from 'lucide-react';
import { api } from '../../services/api';
import { NotificationItem } from '../../types';

interface ActivitySheetProps {
  isOpen: boolean;
  onClose: () => void;
  includeAuditLogs?: boolean;
  onNotificationsChanged?: () => void;
}

export const ActivitySheet: React.FC<ActivitySheetProps> = ({
  isOpen,
  onClose,
  includeAuditLogs = false,
  onNotificationsChanged,
}) => {
  const navigate = useNavigate();
  const [tab, setTab] = useState<'notifications' | 'audit'>('notifications');
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setTab('notifications');
    void loadData();
  }, [isOpen, includeAuditLogs]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [notifs, logs] = await Promise.all([
        api.getNotifications().catch(() => []),
        includeAuditLogs ? api.getAuditLogs(20).catch(() => []) : Promise.resolve([]),
      ]);
      setNotifications(notifs || []);
      setAuditLogs(logs || []);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkRead = async (n: NotificationItem) => {
    if (!n.isRead) {
      await api.markNotificationAsRead(n.id).catch(() => {});
      setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)));
      onNotificationsChanged?.();
    }
    if (n.link) {
      onClose();
      navigate(n.link);
    }
  };

  const handleMarkAll = async () => {
    await api.markAllNotificationsAsRead().catch(() => {});
    setNotifications((prev) => prev.map((x) => ({ ...x, isRead: true })));
    onNotificationsChanged?.();
  };

  if (!isOpen || typeof document === 'undefined') return null;

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end lg:items-center justify-center bg-[#211E46]/45 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white rounded-t-[26px] lg:rounded-3xl border border-[#ECECF2] shadow-2xl p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4 max-h-[82dvh] flex flex-col">
        <div className="w-10 h-1 rounded-full bg-[#ECECF2] mx-auto lg:hidden flex-shrink-0" />

        <div className="flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-[#51427F]/10 text-[#51427F] flex items-center justify-center">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#24243A] font-['Poppins']">
                {includeAuditLogs ? 'Atividade e Notificações' : 'Notificações'}
              </h3>
              <p className="text-[11px] text-[#85869A]">
                {unreadCount > 0 ? `${unreadCount} por ler` : 'Tudo atualizado'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAll}
                className="px-2.5 py-1.5 text-[11px] font-semibold text-[#51427F] hover:bg-[#F3F2FA] rounded-lg inline-flex items-center gap-1"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Ler todas
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-[#85869A] hover:text-[#24243A] hover:bg-[#F8F8FC]"
              aria-label="Fechar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {includeAuditLogs && (
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F8F8FC] border border-[#ECECF2] flex-shrink-0">
            <button
              type="button"
              onClick={() => setTab('notifications')}
              className={`py-1.5 text-xs font-semibold rounded-lg transition ${
                tab === 'notifications'
                  ? 'bg-white text-[#211E46] shadow-sm'
                  : 'text-[#85869A]'
              }`}
            >
              Notificações ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('audit')}
              className={`py-1.5 text-xs font-semibold rounded-lg transition ${
                tab === 'audit' ? 'bg-white text-[#211E46] shadow-sm' : 'text-[#85869A]'
              }`}
            >
              Registo ({auditLogs.length})
            </button>
          </div>
        )}

        <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-0.5">
          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 rounded-2xl bg-[#F8F8FC] animate-pulse" />
              ))}
            </div>
          ) : tab === 'notifications' ? (
            notifications.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#85869A]">
                Sem notificações recentes.
              </div>
            ) : (
              notifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => handleMarkRead(n)}
                  className={`w-full text-left p-3 rounded-2xl border transition ${
                    n.isRead
                      ? 'bg-white border-[#ECECF2] opacity-80'
                      : 'bg-[#F3F2FA]/70 border-[#51427F]/25'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold text-[#24243A]">{n.title}</p>
                    {!n.isRead && (
                      <span className="w-2 h-2 rounded-full bg-[#C51B83] flex-shrink-0 mt-1" />
                    )}
                  </div>
                  <p className="text-[11px] text-[#85869A] mt-0.5 leading-relaxed">{n.message}</p>
                  <p className="text-[10px] text-[#85869A] mt-1.5 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {new Date(n.createdAt).toLocaleString('pt-PT')}
                  </p>
                </button>
              ))
            )
          ) : auditLogs.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#85869A]">
              Sem registos de atividade disponíveis.
            </div>
          ) : (
            auditLogs.map((log) => (
              <div
                key={log.id}
                className="p-3 rounded-2xl border border-[#ECECF2] bg-[#F8F8FC]/60 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#211E46]/8 text-[#211E46]">
                    <Activity className="w-3 h-3" />
                    {log.action}
                  </span>
                  <span className="text-[10px] text-[#85869A]">
                    {new Date(log.createdAt).toLocaleString('pt-PT')}
                  </span>
                </div>
                <p className="text-xs text-[#24243A] leading-snug">
                  {log.details || `${log.entity} (${log.entityId})`}
                </p>
                {log.actor?.name && (
                  <p className="text-[10px] text-[#85869A]">Por {log.actor.name}</p>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
};
