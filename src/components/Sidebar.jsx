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
        bg: 'bg-red-500/10 border-red-500/30 text-red-400',
        icon: ShieldAlert,
        label: 'Critical Alert Active'
      };
    }
    if (norm.includes('moderate')) {
      return {
        status: 'Moderate Stress',
        bg: 'bg-amber-500/10 border-amber-500/30 text-amber-400',
        icon: AlertTriangle,
        label: 'Warning - Monitor Crop Condition'
      };
    }
    if (norm.includes('stress')) {
      return {
        status: 'Stress',
        bg: 'bg-orange-500/10 border-orange-500/30 text-orange-400',
        icon: AlertTriangle,
        label: 'Attention Required'
      };
    }
    return {
      status: 'Healthy',
      bg: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400',
      icon: CheckCircle2,
      label: 'Optimal Field Condition'
    };
  };

  const statusRaw = currentFarm?.aiPrediction?.status || currentFarm?.cropHealth?.status || 'Healthy';
  const statusInfo = getStatusStyle(statusRaw);
  const StatusIcon = statusInfo?.icon || CheckCircle2;

  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col justify-between hidden md:flex min-h-[calc(100vh-65px)] p-4 shrink-0">
      
      <div className="space-y-6">
        
        {/* Farm & Crop Growth Stage Summary */}
        <div className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Current Stage</span>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              {currentFarm?.cropStage || 'Vegetative Stage'}
            </span>
          </div>
          <div className="text-xs space-y-1">
            <p className="font-bold text-slate-200 truncate">{currentFarm?.cropType || 'Paddy'}</p>
            <p className="text-slate-400 text-[11px]">
              Planted: {currentFarm?.sowingDate || '2026-08-10'} ({currentFarm?.fieldSizeAcres || 6.5} Acres)
            </p>
          </div>
        </div>

        {/* Navigation Menu */}
        <div className="space-y-1">
          <p className="px-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
            System Modules
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all group ${
                    isActive
                      ? 'bg-gradient-to-r from-emerald-600/30 to-teal-600/20 border border-emerald-500/40 text-emerald-300 shadow-md shadow-emerald-950/20 font-bold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/80 border border-transparent'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div className="flex items-center gap-2.5">
                      <Icon className={`w-4 h-4 transition-colors ${isActive ? 'text-emerald-400' : 'text-slate-400 group-hover:text-emerald-400'}`} />
                      <span>{item.label}</span>
                    </div>
                    {item.badge && (
                      <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase rounded bg-teal-500/20 text-teal-300 border border-teal-500/30">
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
        <div className="pt-2 border-t border-slate-800 space-y-1">
          <button
            onClick={() => navigate('/location')}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-emerald-300 hover:bg-slate-800/60 transition-all text-left"
          >
            <MapPin className="w-4 h-4 text-emerald-400" />
            <span>Update Farm Location</span>
          </button>
          <button
            onClick={() => navigate('/register')}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-emerald-300 hover:bg-slate-800/60 transition-all text-left"
          >
            <GraduationCap className="w-4 h-4 text-teal-400" />
            <span>Register New Farm</span>
          </button>
        </div>

      </div>

      {/* Bottom Early Warning Alert Quick Status Box */}
      <div className="space-y-3">
        <div className={`p-3 rounded-xl border ${statusInfo.bg} space-y-1.5`}>
          <div className="flex items-center gap-2">
            <StatusIcon className="w-4 h-4 flex-shrink-0" />
            <span className="font-bold text-xs">{statusInfo.status}</span>
          </div>
          <p className="text-[11px] opacity-90 leading-tight">
            {statusInfo.label}
          </p>
        </div>

        {/* Academic Project Badge */}
        <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800 text-[10px] text-slate-500 text-center">
          <p className="font-semibold text-slate-400">Paddy Crop Health AI Platform</p>
          <p>College Review Evaluation Project</p>
        </div>
      </div>

    </aside>
  );
}
