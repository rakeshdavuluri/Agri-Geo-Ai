import React from 'react';
import { useApp } from '../context/AppContext';
import { Cpu, Sparkles, Zap, CheckCircle2 } from 'lucide-react';

export default function PredictionPage() {
  const { currentFarm } = useApp();
  const farm = currentFarm;
  const ai = farm?.aiPrediction;
  const health = farm?.cropHealth;
  const weather = farm?.weather;

  const liveConfidence = ai?.confidence != null ? `${Number(ai.confidence).toFixed(2)}%` : 'N/A';
  const ndviVal = ai?.featuresUsed?.NDVI ?? health?.ndvi ?? '—';
  const ndwiVal = ai?.featuresUsed?.NDWI ?? health?.ndwi ?? '—';
  const eviVal = ai?.featuresUsed?.EVI ?? health?.evi ?? '—';
  const tempVal = ai?.featuresUsed?.Temperature ?? weather?.temperature ?? '—';
  const rainVal = ai?.featuresUsed?.Rainfall ?? weather?.rainfall ?? '—';

  const statusNorm = String(ai?.status || '').toLowerCase();
  const statusBadgeStyle = statusNorm.includes('severe') || (statusNorm.includes('stress') && !statusNorm.includes('moderate'))
    ? { heading: 'text-red-700', pill: 'bg-red-50 text-red-800 border-red-200', dot: 'bg-red-500' }
    : statusNorm.includes('moderate')
    ? { heading: 'text-amber-700', pill: 'bg-amber-50 text-amber-800 border-amber-200', dot: 'bg-amber-500' }
    : statusNorm.includes('healthy')
    ? { heading: 'text-paddy-700', pill: 'bg-paddy-50 text-paddy-800 border-paddy-200', dot: 'bg-paddy-500' }
    : { heading: 'text-slate-700', pill: 'bg-slate-100 text-slate-700 border-slate-200', dot: 'bg-slate-400' };

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-white border border-[#e2e7dc] space-y-5 shadow-agri">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-earth-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-paddy-50 text-paddy-700 border border-paddy-200">
              <Cpu className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
                XGBoost Crop Stress Classification Model
              </h2>
              <p className="text-xs text-slate-500">
                Machine learning model combining Sentinel-2 NDVI, NDWI, EVI, Temperature &amp; Rainfall
              </p>
            </div>
          </div>

          <span className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-paddy-50 text-paddy-800 border border-paddy-200 flex items-center gap-1.5 tabular-nums">
            <Sparkles className="w-3.5 h-3.5 text-paddy-600" />
            Confidence: {liveConfidence}
          </span>
        </div>

        {/* Prediction Results Card */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-1">
          <div className="p-5 rounded-xl bg-earth-50 border border-earth-200/80 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] uppercase font-bold text-earth-700 tracking-wider">Classified Output</span>
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusBadgeStyle.pill}`}>
                <span className={`w-2 h-2 rounded-full ${statusBadgeStyle.dot}`} />
                {ai?.status || 'Unavailable'}
              </span>
            </div>
            <div className="space-y-1">
              <h3 className={`text-lg font-extrabold ${statusBadgeStyle.heading}`}>{ai?.stressType || 'Prediction Unavailable'}</h3>
              <p className="text-slate-700">Classification: <strong className="text-slate-900">{ai?.status || 'Unavailable'}</strong></p>
              <p className="text-slate-600">Risk Level: <strong className="text-amber-700">{ai?.riskLevel || 'Unavailable'}</strong></p>
            </div>

            <div className="pt-2 space-y-1.5">
              <div className="flex justify-between text-slate-700">
                <span className="font-semibold">Affected Plot Canopy:</span>
                <strong className="text-amber-700 tabular-nums">
                  {ai?.affectedAreaPercentage != null ? `${ai.affectedAreaPercentage}%` : 'Unavailable'}
                </strong>
              </div>
              <div className="w-full h-2.5 rounded-full bg-earth-100 overflow-hidden border border-earth-200">
                <div 
                  className="h-full bg-gradient-to-r from-paddy-500 via-amber-500 to-red-500 rounded-full transition-all duration-500" 
                  style={{ width: `${Math.min(100, Math.max(0, ai?.affectedAreaPercentage ?? 0))}%` }}
                />
              </div>
            </div>
          </div>

          <div className="p-5 rounded-xl bg-earth-50 border border-earth-200/80 space-y-3 text-xs">
            <span className="text-[10px] uppercase font-bold text-earth-700 tracking-wider">Model Diagnostic Summary</span>
            <p className="text-slate-700 leading-relaxed bg-white p-3.5 rounded-xl border border-earth-200">
              {ai?.diagnosticSummary || `XGBoost evaluated live Sentinel-2 NDVI (${ndviVal}), NDWI (${ndwiVal}), EVI (${eviVal}), Temperature (${tempVal}°C), and Rainfall (${rainVal}mm). ${ai?.stressType || 'Vegetative condition stable'} detected.`}
            </p>
            <div className="flex flex-wrap items-center gap-1.5 pt-1 text-slate-600 text-[11px]">
              <CheckCircle2 className="w-4 h-4 text-paddy-600 shrink-0" />
              <span className="px-2 py-0.5 rounded-md bg-white border border-earth-200 font-semibold">NDVI: {ndviVal}</span>
              <span className="px-2 py-0.5 rounded-md bg-white border border-earth-200 font-semibold">NDWI: {ndwiVal}</span>
              <span className="px-2 py-0.5 rounded-md bg-white border border-earth-200 font-semibold">EVI: {eviVal}</span>
              <span className="px-2 py-0.5 rounded-md bg-white border border-earth-200 font-semibold">Temp: {tempVal}°C</span>
              <span className="px-2 py-0.5 rounded-md bg-white border border-earth-200 font-semibold">Rain: {rainVal}mm</span>
            </div>
          </div>
        </div>
      </div>

      {/* AI Prescriptive Action List */}
      <div className="p-6 rounded-2xl bg-white border border-[#e2e7dc] space-y-4 shadow-agri">
        <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
          <Zap className="w-5 h-5 text-amber-500" />
          Model Generated Agronomic Recommendations
        </h3>

        <div className="space-y-3">
          {(farm?.aiRecommendations || []).map((rec) => (
            <div key={rec.id} className="p-4 rounded-xl bg-earth-50/70 border border-earth-200/80 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-bold text-slate-900 text-sm">{rec.title}</h4>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-paddy-100 text-paddy-800 border border-paddy-200">
                  {rec.timeframe}
                </span>
              </div>
              <p className="text-slate-600 leading-relaxed">{rec.description}</p>
              <div className="flex items-center gap-3 text-[10px] text-slate-500 pt-1">
                <span>Category: <strong className="text-paddy-700">{rec.category}</strong></span>
                <span>•</span>
                <span>Priority: <strong className="text-slate-800">{rec.priority}</strong></span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
