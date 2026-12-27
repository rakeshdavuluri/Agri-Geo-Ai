import React, { useState, useEffect, useRef } from 'react';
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
  User,
  Mail,
  Phone,
  X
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
  const [showProfile, setShowProfile] = useState(false);
  const profileRef = useRef(null);

  useEffect(() => {
    if (!showProfile) return undefined;
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setShowProfile(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setShowProfile(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [showProfile]);

  const profileName = currentUser?.farmerName || currentFarm?.farmerName || 'Authenticated Farmer';
  const profileEmail = currentUser?.email || currentFarm?.email || 'Unavailable';
  const profilePhone = currentUser?.phone || currentFarm?.phone || null;
  const profileFarmName = currentFarm?.farmName || currentUser?.farmName || null;
  const profileInitial = profileName.trim() ? profileName.trim().charAt(0).toUpperCase() : 'F';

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
          Moderate Stress • Warning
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
        Healthy • No Stress Detected
      </span>
    );
  };

  const navStatusRaw = String(currentFarm?.aiPrediction?.status || currentFarm?.cropHealth?.status || '').toLowerCase();
  const navDotColor = navStatusRaw.includes('severe') || (navStatusRaw.includes('stress') && !navStatusRaw.includes('moderate'))
    ? 'bg-red-400'
    : navStatusRaw.includes('moderate')
    ? 'bg-amber-400'
    : 'bg-paddy-400';

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#0b2919]/95 backdrop-blur-md border-b border-emerald-950/80 px-4 lg:px-6 py-3 shadow-sm">
        <div className="flex items-center justify-between gap-3 sm:gap-4">
          
          {/* Logo */}
          <Link
            to="/dashboard"
            className="flex items-center gap-3 group cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-paddy-600 via-paddy-500 to-emerald-300 flex items-center justify-center shadow-lg shadow-black/20 ring-1 ring-white/20">
              <Sprout className="w-6 h-6 text-[#052e16]" />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-extrabold tracking-tight bg-gradient-to-r from-paddy-200 via-white to-paddy-300 bg-clip-text text-transparent">
                  Agri Geo AI
                </h1>

                <span className="px-2 py-0.5 text-[10px] uppercase font-bold rounded-full bg-paddy-500/20 text-paddy-200 border border-paddy-400/30">
                  Paddy Crop v2.4
                </span>
              </div>

              <p className="text-[11px] text-emerald-200/70 hidden sm:block">
                Sentinel-2 Satellite &amp; XGBoost Crop Stress Monitoring
              </p>
            </div>
          </Link>

          {/* Farm Info Badge */}
          <div className="hidden sm:flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl bg-emerald-950/70 border border-emerald-800/70 text-xs">
            <div className={`w-2.5 h-2.5 rounded-full ${navDotColor} animate-pulse shrink-0`} />

            <div className="max-w-[220px]">
              <p className="font-bold text-white truncate">
                {currentFarm?.farmName || currentUser?.farmName || 'Green Acres Paddy Estate'}
              </p>

              <p className="text-emerald-200/75 flex items-center gap-1 truncate text-[11px]">
                <MapPin className="w-3 h-3 text-paddy-300 shrink-0" />
                {currentFarm?.location?.address?.split(',')[0] || currentUser?.location?.address?.split(',')[0] || 'Karimnagar District'}
              </p>
            </div>
          </div>

          {/* Right Section */}
          <div className="flex items-center gap-2 sm:gap-3">
            
            {/* Report */}
            <button
              onClick={() => setShowReportModal(true)}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-paddy-600 hover:bg-paddy-500 text-white text-xs font-bold shadow-sm transition-all cursor-pointer border border-paddy-400/30"
              title="Generate and Print Crop Health Report"
            >
              <FileText className="w-4 h-4" />
              <span className="hidden md:block">Print Report</span>
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowProfile(false);
                  setShowNotifications(!showNotifications);
                }}
                className="relative p-2 rounded-xl bg-emerald-950/70 hover:bg-emerald-900/70 border border-emerald-800/70 text-emerald-100 transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-400 text-[#052e16] font-bold text-[10px] flex items-center justify-center">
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
            <div className="flex items-center gap-2.5 pl-2 border-l border-emerald-800/70">
              <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => {
                    setShowNotifications(false);
                    setShowProfile((prev) => !prev);
                  }}
                  aria-label="Open farmer profile"
                  aria-expanded={showProfile}
                  className="w-8 h-8 rounded-full bg-emerald-950/80 hover:bg-emerald-900 border border-paddy-400/40 hover:border-paddy-300 flex items-center justify-center text-paddy-300 font-bold text-xs cursor-pointer transition-all"
                  title={profileName}
                >
                  {profileInitial}
                </button>

                {showProfile && (
                  <div
                    role="dialog"
                    aria-label="Farmer Profile Details"
                    className="absolute right-0 mt-2 w-72 sm:w-80 bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden text-left"
                  >
                    <div className="p-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-emerald-600" />
                        <h3 className="font-semibold text-xs text-slate-800 uppercase tracking-wider">
                          Farmer Profile
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowProfile(false)}
                        aria-label="Close profile menu"
                        className="text-slate-400 hover:text-slate-700 p-1 rounded-md hover:bg-slate-200/60 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="p-4 space-y-3 text-xs">
                      <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
                        <div className="w-10 h-10 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 font-bold text-sm shrink-0">
                          {profileInitial}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 text-sm truncate">{profileName}</p>
                          <p className="text-[11px] text-emerald-700 font-medium truncate">
                            {currentUser?.id ? 'Authenticated Farmer Account' : 'Session Profile'}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-2 text-slate-600">
                        <div className="flex items-start gap-2">
                          <Mail className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-[10px] uppercase font-semibold text-slate-400">Email</p>
                            <p className="font-medium text-slate-800 break-all">{profileEmail}</p>
                          </div>
                        </div>

                        {profilePhone && (
                          <div className="flex items-start gap-2">
                            <Phone className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                            <div className="min-w-0">
                              <p className="text-[10px] uppercase font-semibold text-slate-400">Phone</p>
                              <p className="font-medium text-slate-800">{profilePhone}</p>
                            </div>
                          </div>
                        )}

                        {profileFarmName && (
                          <div className="flex items-start gap-2">
                            <Sprout className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                            <div className="min-w-0">
                              <p className="text-[10px] uppercase font-semibold text-slate-400">Active Farm</p>
                              <p className="font-medium text-slate-800 truncate">{profileFarmName}</p>
                              {currentFarm?.fieldSizeAcres != null && (
                                <p className="text-[11px] text-slate-500">
                                  Area: {currentFarm.fieldSizeAcres} Acres
                                  {currentFarm?.cropType ? ` • ${currentFarm.cropType}` : ''}
                                </p>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-950/70 hover:bg-red-950/70 text-emerald-100 hover:text-red-200 border border-emerald-800/70 hover:border-red-400/40 text-xs font-semibold transition-all cursor-pointer shadow-sm"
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