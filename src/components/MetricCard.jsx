import React from 'react';
import { Info } from 'lucide-react';

export default function MetricCard({ 
  title, 
  value, 
  subtitle, 
  icon: Icon, 
  color = 'emerald', 
  badge, 
  tooltipText,
  trend
}) {
  const colorMap = {
    emerald: 'border-[#dce6d5] hover:border-paddy-400 border-t-4 border-t-paddy-500',
    amber: 'border-[#ebe4d0] hover:border-amber-400 border-t-4 border-t-amber-500',
    red: 'border-rose-200/80 hover:border-rose-400 border-t-4 border-t-red-500',
    sky: 'border-sky-200/80 hover:border-sky-400 border-t-4 border-t-sky-500',
    teal: 'border-teal-200/80 hover:border-teal-400 border-t-4 border-t-teal-500',
    purple: 'border-purple-200/80 hover:border-purple-400 border-t-4 border-t-purple-500',
  };

  const iconBgMap = {
    emerald: 'bg-paddy-50 text-paddy-700 border-paddy-200',
    amber: 'bg-amber-50 text-amber-700 border-amber-200',
    red: 'bg-red-50 text-red-600 border-red-200',
    sky: 'bg-sky-50 text-sky-700 border-sky-200',
    teal: 'bg-teal-50 text-teal-700 border-teal-200',
    purple: 'bg-purple-50 text-purple-600 border-purple-200',
  };

  const statusDotMap = {
    emerald: 'bg-emerald-500',
    amber: 'bg-amber-500',
    red: 'bg-red-500',
    sky: 'bg-sky-500',
    teal: 'bg-teal-500',
    purple: 'bg-purple-500',
  };

  return (
    <div className={`p-4 sm:p-5 rounded-2xl bg-white border transition-all duration-300 relative group shadow-agri hover:shadow-agri-lg ${colorMap[color] || colorMap.emerald}`}>
      
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full shrink-0 ${statusDotMap[color] || statusDotMap.emerald}`} />
            <span className="text-[11px] font-bold text-earth-700 uppercase tracking-wider truncate">{title}</span>
            {tooltipText && (
              <div className="relative group/tooltip shrink-0">
                <Info className="w-3.5 h-3.5 text-slate-400 hover:text-paddy-700 cursor-pointer" />
                <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-1.5 w-52 p-2.5 rounded-xl bg-[#0b2919] text-[10px] text-emerald-50 border border-emerald-800 shadow-xl opacity-0 pointer-events-none group-hover/tooltip:opacity-100 group-hover/tooltip:pointer-events-auto transition-opacity z-30">
                  {tooltipText}
                </div>
              </div>
            )}
          </div>
          
          <div className="flex items-baseline gap-2">
            <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums">{value}</h3>
            {trend && (
              <span className={`text-xs font-bold ${trend.startsWith('+') ? 'text-paddy-600' : 'text-amber-600'}`}>
                {trend}
              </span>
            )}
          </div>
        </div>

        {Icon && (
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center border shadow-sm shrink-0 ${iconBgMap[color] || iconBgMap.emerald}`}>
            <Icon className="w-5 h-5 stroke-[2.2]" />
          </div>
        )}
      </div>

      <div className="mt-3.5 pt-2.5 border-t border-earth-100 flex items-center justify-between gap-2 text-xs">
        <span className="text-slate-600 truncate font-semibold">{subtitle}</span>
        {badge && (
          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-earth-50 text-earth-700 border border-earth-200 shrink-0">
            {badge}
          </span>
        )}
      </div>

    </div>
  );
}
