import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import MetricCard from '../components/MetricCard';
import EarlyWarningBanner from '../components/EarlyWarningBanner';
import HealthIndicesChart from '../components/HealthIndicesChart';
import FarmHealthMap from '../components/FarmHealthMap';

import { 
  MapPin, 
  Leaf, 
  Droplets, 
  CloudSun, 
  Zap, 
  Globe, 
  Cpu,
  BarChart2
} from 'lucide-react';

export default function DashboardOverviewPage() {
  const { currentFarm } = useApp();
  const navigate = useNavigate();

  const farm = currentFarm;
  const health = farm?.cropHealth;
  const weather = farm?.weather;
  const ai = farm?.aiPrediction;

  return (
    <div className="space-y-6">
      
      {/* Early Warning Alert Banner */}
      <EarlyWarningBanner />

      {/* Top Metric Cards Grid: NDVI, NDWI, EVI, Weather */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* NDVI Card */}
        <MetricCard
          title="NDVI Health Index"
          value={health?.ndvi ?? 0.75}
          subtitle={health?.ndviStatus || 'Vegetation Canopy'}
          icon={Leaf}
          color={(health?.ndvi ?? 0.7) >= 0.7 ? 'emerald' : (health?.ndvi ?? 0.7) >= 0.5 ? 'amber' : 'red'}
          badge="Canopy Density"
          tooltipText="Normalized Difference Vegetation Index derived from Sentinel-2 Band 8 (NIR) & Band 4 (Red)."
          trend="+0.04 vs last wk"
        />

        {/* NDWI Card */}
        <MetricCard
          title="NDWI Water Index"
          value={health?.ndwi ?? 0.55}
          subtitle={health?.ndwiStatus || 'Water Content'}
          icon={Droplets}
          color={(health?.ndwi ?? 0.5) >= 0.45 ? 'sky' : 'amber'}
          badge="Moisture Level"
          tooltipText="Normalized Difference Water Index derived from Sentinel-2 Band 8 (NIR) & Band 11 (SWIR)."
          trend="Stable"
        />

        {/* EVI Card */}
        <MetricCard
          title="EVI Biomass Index"
          value={health?.evi ?? 0.65}
          subtitle={health?.eviStatus || 'Enhanced Index'}
          icon={BarChart2}
          color="teal"
          badge="Biomass Level"
          tooltipText="Enhanced Vegetation Index derived from Sentinel-2 Near-Infrared, Red, and Blue bands."
          trend="Optimal"
        />

        {/* Weather Summary Card */}
        <MetricCard
          title="Real-time Weather"
          value={`${weather?.temperature ?? 24.3}°C`}
          subtitle={`${weather?.humidity ?? 86}% Hum • ${weather?.rainfall ?? 0}mm Rain`}
          icon={CloudSun}
          color="amber"
          badge="Microclimate"
          tooltipText="Integrated weather telemetry data for XGBoost stress modeling."
        />

      </div>

      {/* XGBoost Stress Prediction & AI Recommendations Split Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* XGBoost Stress Prediction Card */}
        <div className="lg:col-span-5 p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-teal-50 text-teal-600 border border-teal-200">
                  <Cpu className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">AI Stress Prediction</h3>
                  <p className="text-[11px] text-teal-700 font-semibold">XGBoost Crop Stress Classification</p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-teal-50 text-teal-700 border border-teal-200">
                {ai?.confidence || 96}% Confidence
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Classified Stress Condition</span>
                <p className={`text-sm font-extrabold ${
                  (ai?.status || '').toLowerCase().includes('severe') ? 'text-rose-600' :
                  (ai?.status || '').toLowerCase().includes('stress') ? 'text-orange-600' :
                  (ai?.status || '').toLowerCase().includes('moderate') ? 'text-amber-600' : 'text-emerald-600'
                }`}>
                  {ai?.stressType || 'Vegetation Canopy Status Normal'}
                </p>
                <p className="text-slate-600 text-[11px]">Category: <strong className="text-slate-800">{ai?.status || ai?.stressCategory || 'Healthy'}</strong></p>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-slate-700">
                  <span>Affected Field Area:</span>
                  <strong className="text-amber-600">{ai?.affectedAreaPercentage != null ? ai.affectedAreaPercentage : 100.0}% of plot</strong>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden border border-slate-200">
                  <div 
                    className="h-full bg-gradient-to-r from-emerald-500 via-amber-500 to-rose-500 rounded-full transition-all duration-500" 
                    style={{ width: `${Math.min(100, Math.max(0, ai?.affectedAreaPercentage != null ? ai.affectedAreaPercentage : 100))}%` }}
                  />
                </div>
              </div>

              <p className="text-slate-700 leading-relaxed text-[11px] bg-slate-50 p-3 rounded-xl border border-slate-200">
                {ai?.diagnosticSummary || 'XGBoost model evaluated Sentinel-2 multispectral vegetation indices and weather conditions.'}
              </p>
            </div>
          </div>

          <button
            onClick={() => navigate('/satellite-analysis')}
            className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <Globe className="w-4 h-4" />
            <span>Open Satellite Crop Analysis</span>
          </button>
        </div>

        {/* AI Agronomic Recommendations */}
        <div className="lg:col-span-7 p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-amber-500" />
              <div>
                <h3 className="text-base font-bold text-slate-900">Farmer Actionable AI Suggestions</h3>
                <p className="text-[11px] text-slate-500">Generated from Sentinel-2 (NDVI, NDWI, EVI), Weather & Stage</p>
              </div>
            </div>
            <span className="text-xs text-slate-500 font-semibold">{farm?.aiRecommendations?.length || 0} Actions</span>
          </div>

          <div className="space-y-3">
            {(farm?.aiRecommendations || []).map((rec) => (
              <div 
                key={rec.id}
                className="p-3.5 rounded-xl bg-slate-50/80 hover:bg-slate-100/80 border border-slate-200 transition-all space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${
                      rec.priority === 'Critical' ? 'bg-rose-500 animate-ping' :
                      rec.priority === 'High' ? 'bg-amber-500' : 'bg-emerald-500'
                    }`} />
                    <h4 className="font-bold text-slate-900 text-xs sm:text-sm">{rec.title}</h4>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-white text-slate-700 border border-slate-200 shadow-sm">
                    {rec.timeframe}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed pl-4">{rec.description}</p>
                <div className="flex items-center gap-3 pl-4 text-[10px] text-slate-500 pt-1">
                  <span>Category: <strong className="text-emerald-700">{rec.category}</strong></span>
                  <span>•</span>
                  <span>Priority: <strong className="text-slate-800">{rec.priority}</strong></span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Multispectral Trend Graphs Section */}
      <HealthIndicesChart />

      {/* Farm Health Visualization Map */}
      <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-emerald-600" />
              Farm Health Spatial Map & Satellite Heatmap
            </h3>
            <p className="text-xs text-slate-500">
              High-resolution Sentinel-2 NDVI distribution over field boundary: {farm?.location?.address || 'Karimnagar District, Telangana'}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-lg bg-slate-50 text-slate-700 border border-slate-200 font-mono">
              Lat: {farm?.location?.lat || 18.4386}, Lng: {farm?.location?.lng || 79.1288}
            </span>
          </div>
        </div>

        <FarmHealthMap
          lat={farm?.location?.lat || 18.4386}
          lng={farm?.location?.lng || 79.1288}
          interactive={false}
          farmName={farm?.farmName || 'Green Acres Paddy Estate'}
          status={farm?.cropHealth?.status || 'Healthy'}
        />
      </div>

    </div>
  );
}
