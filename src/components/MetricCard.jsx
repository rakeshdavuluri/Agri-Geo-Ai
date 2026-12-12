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
    emerald: 'border-slate-200 hover:border-emerald-300',
    amber: 'border-slate-200 hover:border-amber-300',
    red: 'border-slate-200 hover:border-rose-300',
    sky: 'border-slate-200 hover:border-sky-300',
    teal: 'border-slate-200 hover:border-teal-300',
    purple: 'border-slate-200 hover:border-purple-300',
  };

  const iconBgMap = {
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
    red: 'bg-rose-50 text-rose-600 border-rose-100',
    sky: 'bg-sky-50 text-sky-600 border-sky-100',
    teal: 'bg-teal-50 text-teal-600 border-teal-100',
    purple: 'bg-purple-50 text-purple-600 border-purple-100',
  };

  return (
    <div className={`p-4 sm:p-5 rounded-2xl bg-white border transition-all duration-300 relative group shadow-sm hover:shadow-md ${colorMap[color] || colorMap.emerald}`}>
      
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{title}</span>
            {tooltipText && (
              <div className="relative group/tooltip">
                <Info className="w-3.5 h-3.5 text-slate-400 hover:text-slate-600 cursor-pointer" />
                <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-1 w-48 p-2 rounded-lg bg-slate-900 text-[10px] text-slate-100 border border-slate-700 shadow-xl opacity-0 pointer-events-none group-hover/tooltip:opacity-100 group-hover/tooltip:pointer-events-auto transition-opacity z-30">
                  {tooltipText}
                </div>
              </div>
            )}
          </div>
          
          <div className="flex items-baseline gap-2">
            <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">{value}</h3>
            {trend && (
              <span className={`text-xs font-bold ${trend.startsWith('+') ? 'text-emerald-600' : 'text-amber-600'}`}>
                {trend}
              </span>
            )}
          </div>
        </div>

        {Icon && (
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center border shadow-sm ${iconBgMap[color] || iconBgMap.emerald}`}>
            <Icon className="w-6 h-6 stroke-[2]" />
          </div>
        )}
      </div>

      <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
        <span className="text-slate-600 truncate font-medium">{subtitle}</span>
        {badge && (
          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 shrink-0">
            {badge}
          </span>
        )}
      </div>

    </div>
  );
}
