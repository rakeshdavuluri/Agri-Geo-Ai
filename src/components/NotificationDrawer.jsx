import React from 'react';
import { useApp } from '../context/AppContext';
import { Bell, CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

export default function NotificationDrawer({ onClose }) {
  const { notifications = [], markNotificationRead } = useApp();

  const activeList = notifications || [];
  const unreadCount = activeList.filter((n) => !n?.read).length;

  return (
    <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden">
      <div className="p-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-emerald-600" />
          <h3 className="font-semibold text-xs text-slate-800 uppercase tracking-wider">
            Alert Notifications ({unreadCount})
          </h3>
        </div>
        <button 
          onClick={onClose}
          className="text-slate-400 hover:text-slate-700 p-1 rounded-md hover:bg-slate-200/60"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
        {activeList.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            No active notifications
          </div>
        ) : (
          activeList.map((n) => (
            <div 
              key={n.id}
              onClick={() => markNotificationRead && markNotificationRead(n.id)}
              className={`p-3 text-xs transition-colors cursor-pointer flex gap-3 ${
                n.read ? 'bg-slate-50/50 opacity-70' : 'bg-white hover:bg-slate-50'
              }`}
            >
              <div className="mt-0.5">
                {n.type === 'warning' && <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0" />}
                {n.type === 'info' && <Info className="w-4 h-4 text-sky-500 flex-shrink-0" />}
                {n.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />}
              </div>
              <div className="flex-1 space-y-0.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900">{n.title}</span>
                  <span className="text-[10px] text-slate-400">{n.time}</span>
                </div>
                <p className="text-slate-600 leading-relaxed">{n.message}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
