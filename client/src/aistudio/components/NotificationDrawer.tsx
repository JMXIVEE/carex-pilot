import React from 'react';
import { useApp } from '../context/AppContext';
import { formatRelativeNotificationTime } from '../utils/dateUtils';
import {
  Bell,
  X,
  CheckCheck,
  Calendar,
  CreditCard,
  FileCheck2,
  Zap,
  Info,
  Clock,
  ExternalLink,
} from 'lucide-react';

export const NotificationDrawer: React.FC = () => {
  const {
    isNotifOpen,
    setIsNotifOpen,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    setCurrentView,
  } = useApp();

  if (!isNotifOpen) return null;

  const getIcon = (type: string) => {
    switch (type) {
      case 'appointment':
        return <Calendar className="w-4 h-4 text-indigo-600" />;
      case 'payment':
        return <CreditCard className="w-4 h-4 text-emerald-600" />;
      case 'verification':
        return <FileCheck2 className="w-4 h-4 text-blue-600" />;
      case 'instant_care':
        return <Zap className="w-4 h-4 text-amber-500" />;
      default:
        return <Info className="w-4 h-4 text-slate-500" />;
    }
  };

  const handleAction = (notif: any) => {
    markNotificationRead(notif.id);
    setIsNotifOpen(false);
    if (notif.actionUrl) {
      if (notif.actionUrl.includes('appointments')) setCurrentView('patient_dashboard');
      else if (notif.actionUrl.includes('requests')) setCurrentView('caretaker_dashboard');
      else if (notif.actionUrl.includes('verification')) setCurrentView('admin_dashboard');
      else if (notif.actionUrl.includes('payments')) setCurrentView('patient_dashboard');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-xs animate-in fade-in">
      <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col border-l border-slate-200">
        {/* Header */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900">Notifications</h3>
              <p className="text-[11px] text-slate-500">Live platform alerts & booking status</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={markAllNotificationsRead}
              className="text-xs text-indigo-700 hover:text-indigo-900 font-medium flex items-center gap-1 hover:underline"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Mark all read
            </button>
            <button
              onClick={() => setIsNotifOpen(false)}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Notifications List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {notifications.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <Bell className="w-8 h-8 mx-auto mb-2 text-slate-300" />
              <p className="text-sm font-medium">No notifications yet</p>
              <p className="text-xs">You are all caught up on CareX Pilot updates.</p>
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                onClick={() => handleAction(n)}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                  n.read
                    ? 'bg-white border-slate-200 hover:border-slate-300 opacity-80'
                    : 'bg-indigo-50/30 border-indigo-200 shadow-xs hover:border-indigo-300'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-white border border-slate-200 shadow-2xs mt-0.5">
                    {getIcon(n.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <h4 className="text-xs font-bold text-slate-900 truncate">{n.title}</h4>
                      {!n.read && (
                        <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0"></span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed mb-2">{n.message}</p>
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatRelativeNotificationTime(n.timestamp)}
                      </span>
                      <span className="text-indigo-700 font-medium hover:underline inline-flex items-center gap-0.5">
                        View details
                        <ExternalLink className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
