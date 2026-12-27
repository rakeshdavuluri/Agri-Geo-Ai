import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { 
  LayoutDashboard, 
  Globe, 
  CloudSun, 
  Cpu, 
  MapPin, 
  FileCheck2, 
  AlertTriangle, 
  CheckCircle2, 
  ShieldAlert,
  GraduationCap
} from 'lucide-react';

export default function Sidebar() {
  const { currentFarm } = useApp();
  const navigate = useNavigate();

  const navItems = [
    { path: '/dashboard', label: 'Dashboard Overview', icon: LayoutDashboard },
    { path: '/satellite-analysis', label: 'Satellite Crop Analysis', icon: Globe, badge: 'Sentinel-2' },
    { path: '/weather', label: 'Weather Monitoring', icon: CloudSun },
    { path: '/prediction', label: 'AI Stress Prediction', icon: Cpu, badge: 'XGBoost' },
  ];

  const getStatusStyle = (status) => {
    const norm = String(status || '').trim().toLowerCase();
    if (norm.includes('severe')) {
      return {
        status: 'Severe Stress',
        dot: 'bg-red-400',
        bg: 'bg-red-950/60 border-red-400/40 text-red-200',
        icon: ShieldAlert,
        iconColor: 'text-red-400',
        label: 'Critical Alert Active'
      };
    }
    if (norm.includes('moderate')) {
      return {
        status: 'Moderate Stress',
        dot: 'bg-amber-400',
        bg: 'bg-amber-950/50 border-amber-400/40 text-amber-100',
        icon: AlertTriangle,
        iconColor: 'text-amber-400',
        label: 'Warning - Monitor Crop'
      };
    }
    if (norm.includes('stress')) {
      return {
        status: 'Stress',
        dot: 'bg-red-400',
        bg: 'bg-rose-950/60 border-red-400/40 text-rose-100',
        icon: AlertTriangle,
        iconColor: 'text-red-400',
        label: 'Attention Required'
      };
    }
    return {
      status: 'Healthy',
      dot: 'bg-emerald-400',
      bg: 'bg-emerald-950/60 border-emerald-400/35 text-emerald-100',
      icon: CheckCircle2,
      iconColor: 'text-emerald-400',
      label: 'No Stress Detected'
    };
  };

  const statusRaw = currentFarm?.aiPrediction?.status || currentFarm?.cropHealth?.status || 'Healthy';
  const statusInfo = getStatusStyle(statusRaw);
  const StatusIcon = statusInfo?.icon || CheckCircle2;

  return (
    <aside className="w-64 bg-gradient-to-b from-[#0b2919] via-[#0f3320] to-[#081f13] border-r border-emerald-950/80 flex flex-col justify-between hidden md:flex min-h-[calc(100vh-65px)] p-4 shrink-0">
      
      <div className="space-y-6">
        
        {/* Farm & Crop Growth Stage Summary */}
        <div className="p-4 rounded-2xl bg-emerald-950/60 border border-emerald-700/40 space-y-2.5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-200/70">Current Stage</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-paddy-500/20 text-paddy-200 border border-paddy-400/30">
              {currentFarm?.cropStage || 'Vegetative Stage'}
            </span>
          </div>
          <div className="text-xs space-y-1">
            <p className="font-bold text-white truncate">{currentFarm?.cropType || 'Paddy'}</p>
            <p className="text-emerald-100/70 text-[11px]">
              Field Area: <strong className="text-emerald-200">{currentFarm?.fieldSizeAcres || 6.5} Acres</strong>
            </p>
          </div>
        </div>

        {/* Navigation Menu */}
        <div className="space-y-1.5">
          <p className="px-3 text-[10px] font-bold text-emerald-200/60 uppercase tracking-wider mb-2">
            System Modules
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all group ${
                    isActive
                      ? 'bg-gradient-to-r from-paddy-600/80 to-emerald-600/50 border border-paddy-400/50 text-white shadow-md shadow-black/20 font-bold'
                      : 'text-emerald-100/75 hover:text-white hover:bg-emerald-900/50 border border-transparent'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div className="flex items-center gap-2.5">
                      <Icon className={`w-4 h-4 transition-colors ${isActive ? 'text-paddy-200' : 'text-emerald-300/70 group-hover:text-paddy-300'}`} />
                      <span>{item.label}</span>
                    </div>
                    {item.badge && (
                      <span className={`px-1.5 py-0.5 text-[9px] font-bold uppercase rounded border ${
                        isActive
                          ? 'bg-white/15 text-white border-white/25'
                          : 'bg-paddy-500/15 text-paddy-200 border-paddy-400/25'
                      }`}>
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </div>

        {/* Location & Registration Direct Nav */}
        <div className="pt-3 border-t border-emerald-800/50 space-y-1">
          <button
            onClick={() => navigate('/location')}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-medium text-emerald-100/80 hover:text-white hover:bg-emerald-900/50 transition-all text-left cursor-pointer"
          >
            <MapPin className="w-4 h-4 text-paddy-300" />
            <span>Update Farm Location</span>
          </button>
          <button
            onClick={() => navigate('/register')}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-medium text-emerald-100/80 hover:text-white hover:bg-emerald-900/50 transition-all text-left cursor-pointer"
          >
            <GraduationCap className="w-4 h-4 text-amber-300" />
            <span>Register New Farm</span>
          </button>
        </div>

      </div>

      {/* Bottom Early Warning Alert Quick Status Box */}
      <div className="space-y-3 pt-4">
        <div className={`p-3.5 rounded-2xl border ${statusInfo.bg} space-y-1.5 shadow-sm`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <StatusIcon className={`w-4 h-4 flex-shrink-0 ${statusInfo.iconColor}`} />
              <span className="font-bold text-xs">{statusInfo.status}</span>
            </div>
            <span className={`w-2 h-2 rounded-full ${statusInfo.dot}`} />
          </div>
          <p className="text-[11px] opacity-90 leading-tight">
            {statusInfo.label}
          </p>
        </div>

        {/* Academic Project Badge */}
        <div className="p-3 rounded-xl bg-black/20 border border-emerald-800/40 text-[10px] text-emerald-200/70 text-center">
          <p className="font-bold text-emerald-100">Paddy Crop Health AI Platform</p>
          <p className="text-emerald-200/60 mt-0.5">Precision Agriculture &amp; Satellite Telemetry</p>
        </div>
      </div>

    </aside>
  );
}
