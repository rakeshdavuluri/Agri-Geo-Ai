import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { 
  ShieldCheck, 
  AlertTriangle, 
  ShieldAlert,
  ArrowRight,
  Sparkles
} from 'lucide-react';

export default function EarlyWarningBanner() {
  const { currentFarm, setActiveTab } = useApp();
  const navigate = useNavigate();

  const rawStatus = currentFarm?.cropHealth?.status || currentFarm?.aiPrediction?.status || "Healthy";
  const normalized = String(rawStatus).trim().toLowerCase();

  const isSevere = normalized.includes('severe');
  const isModerate = normalized.includes('moderate');
  const isStress = !isSevere && !isModerate && normalized.includes('stress');
  const isHealthy = !isSevere && !isModerate && !isStress;

  const status = isSevere
    ? "Severe"
    : isStress
    ? "Stress"
    : isModerate
    ? "Moderate"
    : "Healthy";

  const ai = currentFarm?.aiPrediction || {};

  const renderBanner = () => {
    switch (status) {
      case "Healthy":
        return {
          bg: 'bg-emerald-50/90 border-emerald-200',
          badgeBg: 'bg-emerald-100 text-emerald-800 border-emerald-200',
          iconBg: 'bg-emerald-100 text-emerald-700 border-emerald-200',
          icon: ShieldCheck,
          title: 'EARLY WARNING ALERT: FIELD STATUS HEALTHY',
          subtitle: 'Optimal Field Condition — Vegetation canopy and moisture indices are within optimal physiological thresholds for paddy growth.',
          statusLevel: 'Healthy • Optimal Field Condition',
          buttonText: 'View Crop Analytics',
          buttonBg: 'bg-emerald-600 hover:bg-emerald-500 text-white'
        };

      case "Moderate":
        return {
          bg: 'bg-amber-50/90 border-amber-200',
          badgeBg: 'bg-amber-100 text-amber-800 border-amber-200',
          iconBg: 'bg-amber-100 text-amber-700 border-amber-200',
          icon: AlertTriangle,
          title: 'EARLY WARNING ALERT: MODERATE CROP STRESS DETECTED',
          subtitle: `AI analysis detected ${ai?.stressType || "Moderate crop stress"} affecting ${ai?.affectedAreaPercentage != null ? ai.affectedAreaPercentage : 18.5}% of field. Warning - Monitor Crop Condition.`,
          statusLevel: 'Moderate Stress • Warning - Monitor Crop Condition',
          buttonText: 'Review AI Recommendations',
          buttonBg: 'bg-amber-600 hover:bg-amber-500 text-white'
        };

      case "Stress":
        return {
          bg: 'bg-orange-50/90 border-orange-200',
          badgeBg: 'bg-orange-100 text-orange-800 border-orange-200',
          iconBg: 'bg-orange-100 text-orange-700 border-orange-200',
          icon: AlertTriangle,
          title: 'EARLY WARNING ALERT: CROP STRESS DETECTED',
          subtitle: `AI analysis diagnosed ${ai?.stressType || "Active Crop Moisture & Canopy Stress"} affecting ${ai?.affectedAreaPercentage != null ? ai.affectedAreaPercentage : 35}% of field. Attention Required.`,
          statusLevel: 'Stress • Attention Required',
          buttonText: 'Review Action Plan',
          buttonBg: 'bg-orange-600 hover:bg-orange-500 text-white'
        };

      case "Severe":
        return {
          bg: 'bg-rose-50/90 border-rose-200',
          badgeBg: 'bg-rose-100 text-rose-800 border-rose-200',
          iconBg: 'bg-rose-100 text-rose-700 border-rose-200',
          icon: ShieldAlert,
          title: 'EARLY WARNING ALERT: SEVERE CROP STRESS DETECTED',
          subtitle: `CRITICAL: ${ai?.stressType || "Severe vegetation stress"} covering ${ai?.affectedAreaPercentage != null ? ai.affectedAreaPercentage : 45}% of field. Critical Alert Active.`,
          statusLevel: 'Severe Stress • Critical Alert Active',
          buttonText: 'Review AI Recommendations',
          buttonBg: 'bg-rose-600 hover:bg-rose-500 text-white'
        };

      default:
        return {
          bg: 'bg-emerald-50/90 border-emerald-200',
          badgeBg: 'bg-emerald-100 text-emerald-800 border-emerald-200',
          iconBg: 'bg-emerald-100 text-emerald-700 border-emerald-200',
          icon: ShieldCheck,
          title: 'EARLY WARNING ALERT: MONITORING ACTIVE',
          subtitle: 'Crop monitoring system active.',
          statusLevel: 'Monitoring Active'
        };
    }
  };

  const defaultBanner = {
    bg: 'bg-emerald-50/90 border-emerald-200',
    badgeBg: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    iconBg: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    icon: ShieldCheck,
    title: 'EARLY WARNING ALERT: MONITORING ACTIVE',
    subtitle: 'Crop monitoring system active and receiving telemetry.',
    statusLevel: 'Monitoring Active'
  };

  const info = renderBanner() || defaultBanner;
  const Icon = info?.icon || ShieldCheck;

  return (
    <div className={`p-5 sm:p-6 rounded-2xl border shadow-sm relative overflow-hidden ${info?.bg || defaultBanner.bg}`}>
      <div className="flex items-start gap-4 relative z-10">
        
        <div className={`p-3 rounded-2xl border shadow-sm shrink-0 ${info?.iconBg || defaultBanner.iconBg}`}>
          <Icon className="w-8 h-8" />
        </div>

        <div className="space-y-1.5 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`px-2.5 py-1 rounded text-xs font-bold border ${info?.badgeBg || defaultBanner.badgeBg}`}>
              {info?.statusLevel || 'Normal'}
            </span>

            <span className="flex items-center gap-1 text-xs text-slate-600 font-medium">
              <Sparkles className="w-3.5 h-3.5 text-teal-600" />
              AI Confidence:
              <strong className="text-slate-900">
                {ai?.confidence != null ? ai.confidence : 0}%
              </strong>
            </span>
          </div>

          <h2 className="text-lg sm:text-xl font-bold text-slate-900">
            {info?.title || defaultBanner.title}
          </h2>

          <p className="text-sm text-slate-700 max-w-4xl leading-relaxed">
            {info?.subtitle || defaultBanner.subtitle}
          </p>
        </div>

      </div>
    </div>
  );
}