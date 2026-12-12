import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';

import {
  Sprout,
  Bell,
  MapPin,
  FileText,
  LogOut,
  ChevronDown,
  CloudSun,
  CheckCircle2,
  AlertTriangle,
  Activity
} from 'lucide-react';

import ReportModal from './ReportModal';
import NotificationDrawer from './NotificationDrawer';

export default function Navbar() {
  const {
    currentUser,
    currentFarm,
    notifications = [],
    logout
  } = useApp();

  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      if (typeof logout === 'function') {
        await logout();
      }
    } finally {
      navigate('/');
    }
  };

  const [showNotifications, setShowNotifications] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);

  const unreadCount = (notifications || []).filter((n) => !n?.read).length;

  // FIXED STATUS BADGE
  const getStatusBadge = (status) => {
    const norm = String(status || '').trim().toLowerCase();
    if (norm.includes('severe')) {
      return (
        <span className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full bg-red-500/20 text-red-400 border border-red-500/30">
          <AlertTriangle className="w-3.5 h-3.5 animate-pulse" />
          Severe Stress • Critical Alert Active
        </span>
      );
    }
    if (norm.includes('moderate')) {
      return (
        <span className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30">
          <AlertTriangle className="w-3.5 h-3.5" />
          Moderate Stress • Warning - Monitor Crop Condition
        </span>
      );
    }
    if (norm.includes('stress')) {
      return (
        <span className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full bg-orange-500/20 text-orange-400 border border-orange-500/30">
          <AlertTriangle className="w-3.5 h-3.5" />
          Stress • Attention Required
        </span>
      );
    }
    return (
      <span className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
        <CheckCircle2 className="w-3.5 h-3.5" />
        Healthy • Optimal Field Condition
      </span>
    );
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 px-4 lg:px-6 py-3">
        <div className="flex items-center justify-between gap-4">
          
          {/* Logo */}
          <Link
            to="/dashboard"
            className="flex items-center gap-3 group cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center shadow-lg">
              <Sprout className="w-6 h-6 text-slate-950" />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-200 bg-clip-text text-transparent">
                  Agri Geo AI
                </h1>

                <span className="px-2 py-0.5 text-[10px] uppercase font-bold rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Paddy Crop v2.4
                </span>
              </div>

              <p className="text-xs text-slate-400 hidden sm:block">
                Sentinel-2 Satellite & XGBoost Crop Stress Monitoring
              </p>
            </div>
          </Link>

          {/* Farm Info Badge */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />

            <div className="max-w-[220px]">
              <p className="font-semibold text-slate-200 truncate">
                {currentFarm?.farmName || currentUser?.farmName || 'Green Acres Paddy Estate'}
              </p>

              <p className="text-slate-400 flex items-center gap-1 truncate text-[11px]">
                <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
                {currentFarm?.location?.address?.split(',')[0] || currentUser?.location?.address?.split(',')[0] || 'Karimnagar District'}
              </p>
            </div>
          </div>

          {/* Right Section */}
          <div className="flex items-center gap-2 sm:gap-3">
            
            {/* Satellite Status */}
            <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800/50 border border-slate-700 text-xs">
              <Activity className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
              <span className="text-slate-300">
                Sentinel-2 Satellite: <strong className="text-emerald-400">Synced Today</strong>
              </span>
            </div>

            {/* Report */}
            <button
              onClick={() => setShowReportModal(true)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-sm transition-all cursor-pointer"
              title="Generate and Print Crop Health Report"
            >
              <FileText className="w-4 h-4" />
              <span className="hidden md:block">Print Report</span>
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-300"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-500 text-black text-[10px] flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <NotificationDrawer
                  onClose={() => setShowNotifications(false)}
                />
              )}
            </div>

            {/* User Profile & Exit Button */}
            <div className="flex items-center gap-2.5 pl-2 border-l border-slate-700">
              <div className="w-8 h-8 rounded-full bg-slate-800 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold text-xs" title={currentUser?.farmerName || 'Farmer'}>
                {currentUser?.farmerName ? currentUser.farmerName.charAt(0).toUpperCase() : 'R'}
              </div>

              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-red-500/20 text-slate-300 hover:text-red-300 border border-slate-700 hover:border-red-500/40 text-xs font-semibold transition-all cursor-pointer shadow-sm"
                title="Log out and exit to login page"
              >
                <LogOut className="w-3.5 h-3.5 text-red-400" />
                <span>Exit</span>
              </button>
            </div>

          </div>

        </div>
      </header>

      {showReportModal && (
        <ReportModal onClose={() => setShowReportModal(false)} />
      )}
    </>
  );
}