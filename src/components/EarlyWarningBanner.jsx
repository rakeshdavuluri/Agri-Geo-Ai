import React from 'react';
import { useApp } from '../context/AppContext';
import { 
  ShieldCheck, 
  AlertTriangle, 
  ShieldAlert,
  Sparkles
} from 'lucide-react';

export default function EarlyWarningBanner() {
  const { currentFarm } = useApp();

  const rawStatus = currentFarm?.aiPrediction?.status || currentFarm?.cropHealth?.status || "Healthy";
  const normalized = String(rawStatus).trim().toLowerCase();

  const isSevere = normalized.includes('severe');
  const isModerate = !isSevere && normalized.includes('moderate');
  const isStress = !isSevere && !isModerate && normalized.includes('stress');

  const status = isSevere
    ? "Severe"
    : isStress
    ? "Stress"
    : isModerate
    ? "Moderate"
    : "Healthy";

  const ai = currentFarm?.aiPrediction || {};
  const confValue = ai?.confidence;
  const areaValue = ai?.affectedAreaPercentage;

  const renderBanner = () => {
    switch (status) {
      case "Healthy":
        return {
          bg: 'bg-gradient-to-r from-paddy-50 via-white to-emerald-50/70 border-paddy-200 border-l-4 border-l-paddy-600',
          badgeBg: 'bg-paddy-100 text-paddy-900 border-paddy-300',
          dot: 'bg-paddy-600',
          iconBg: 'bg-paddy-100 text-paddy-700 border-paddy-200',
          icon: ShieldCheck,
          title: 'EARLY WARNING ALERT: FIELD STATUS HEALTHY',
          subtitle: 'Optimal Field Condition — Vegetation canopy and moisture indices are within optimal physiological thresholds for paddy growth.',
          statusLevel: 'Healthy • Optimal Field Condition'
        };

      case "Moderate":
        return {
          bg: 'bg-gradient-to-r from-amber-50 via-white to-amber-50/50 border-amber-200 border-l-4 border-l-amber-500',
          badgeBg: 'bg-amber-100 text-amber-900 border-amber-300',
          dot: 'bg-amber-500',
          iconBg: 'bg-amber-100 text-amber-700 border-amber-200',
          icon: AlertTriangle,
          title: 'EARLY WARNING ALERT: MODERATE CROP STRESS DETECTED',
          subtitle: `AI analysis detected ${ai?.stressType || "Moderate crop stress"}${areaValue != null ? ` affecting ${areaValue}% of field` : ''}. Warning - Monitor Crop Condition.`,
          statusLevel: 'Moderate Stress • Warning - Monitor Crop Condition'
        };

      case "Stress":
        return {
          bg: 'bg-gradient-to-r from-rose-50 via-white to-red-50/50 border-red-200 border-l-4 border-l-red-500',
          badgeBg: 'bg-red-100 text-red-900 border-red-300',
          dot: 'bg-red-500',
          iconBg: 'bg-red-100 text-red-700 border-red-200',
          icon: ShieldAlert,
          title: 'EARLY WARNING ALERT: CROP STRESS DETECTED',
          subtitle: `AI analysis diagnosed ${ai?.stressType || "Active Crop Moisture & Canopy Stress"}${areaValue != null ? ` affecting ${areaValue}% of field` : ''}. Attention Required.`,
          statusLevel: 'Stress • Attention Required'
        };

      case "Severe":
        return {
          bg: 'bg-gradient-to-r from-rose-50 via-white to-red-50/60 border-red-300 border-l-4 border-l-red-600',
          badgeBg: 'bg-red-100 text-red-900 border-red-300',
          dot: 'bg-red-600',
          iconBg: 'bg-red-100 text-red-700 border-red-200',
          icon: ShieldAlert,
          title: 'EARLY WARNING ALERT: SEVERE CROP STRESS DETECTED',
          subtitle: `CRITICAL: Severe Vegetation Stress${areaValue != null ? ` covering ${areaValue}% of field` : ''}. Critical Alert Active.`,
          statusLevel: 'Severe Stress • Critical Alert Active'
        };

      default:
        return {
          bg: 'bg-paddy-50/90 border-paddy-200 border-l-4 border-l-paddy-600',
          badgeBg: 'bg-paddy-100 text-paddy-800 border-paddy-200',
          dot: 'bg-paddy-600',
          iconBg: 'bg-paddy-100 text-paddy-700 border-paddy-200',
          icon: ShieldCheck,
          title: 'EARLY WARNING ALERT: MONITORING ACTIVE',
          subtitle: 'Crop monitoring system active.',
          statusLevel: 'Monitoring Active'
        };
    }
  };

  const defaultBanner = {
    bg: 'bg-paddy-50/90 border-paddy-200 border-l-4 border-l-paddy-600',
    badgeBg: 'bg-paddy-100 text-paddy-800 border-paddy-200',
    dot: 'bg-paddy-600',
    iconBg: 'bg-paddy-100 text-paddy-700 border-paddy-200',
    icon: ShieldCheck,
    title: 'EARLY WARNING ALERT: MONITORING ACTIVE',
    subtitle: 'Crop monitoring system active and receiving telemetry.',
    statusLevel: 'Monitoring Active'
  };

  const info = renderBanner() || defaultBanner;
  const Icon = info?.icon || ShieldCheck;

  return (
    <div className={`p-5 sm:p-6 rounded-2xl border shadow-agri relative overflow-hidden ${info?.bg || defaultBanner.bg}`}>
      <div className="flex flex-col sm:flex-row sm:items-start gap-4 relative z-10">
        
        <div className={`p-3.5 rounded-2xl border shadow-sm shrink-0 self-start ${info?.iconBg || defaultBanner.iconBg}`}>
          <Icon className="w-7 h-7" />
        </div>

        <div className="space-y-1.5 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${info?.badgeBg || defaultBanner.badgeBg}`}>
              <span className={`w-2 h-2 rounded-full ${info?.dot || defaultBanner.dot}`} />
              {info?.statusLevel || 'Normal'}
            </span>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/90 border border-earth-200 text-xs text-slate-700 font-medium shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-paddy-600" />
              AI Confidence:
              <strong className="text-slate-900 tabular-nums">
                {confValue != null ? `${confValue}%` : 'N/A'}
              </strong>
            </span>
          </div>

          <h2 className="text-base sm:text-xl font-extrabold text-slate-900 tracking-tight pt-0.5">
            {info?.title || defaultBanner.title}
          </h2>

          <p className="text-xs sm:text-sm text-slate-700 max-w-4xl leading-relaxed">
            {info?.subtitle || defaultBanner.subtitle}
          </p>
        </div>

      </div>
    </div>
  );
}