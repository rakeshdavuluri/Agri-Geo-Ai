import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { INDEX_THRESHOLDS } from '../data/mockData';
import MetricCard from '../components/MetricCard';
import EarlyWarningBanner from '../components/EarlyWarningBanner';
import HealthIndicesChart from '../components/HealthIndicesChart';
import FarmHealthMap from '../components/FarmHealthMap';

import paddyHeroImg from '../assets/paddy-hero.jpg';
import paddyOverviewImg from '../assets/paddy-overview.jpg';

import { 
  MapPin, 
  Leaf, 
  Droplets, 
  CloudSun, 
  Zap, 
  Globe, 
  Cpu,
  BarChart2,
  Sprout,
  Compass,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Layers
} from 'lucide-react';

function getHealthTrafficLight(statusValue) {
  const norm = String(statusValue || '').trim().toLowerCase();
  if (norm.includes('severe')) {
    return {
      label: 'Severe Stress',
      tone: 'red',
      dot: 'bg-red-500',
      pill: 'bg-red-500/20 text-red-100 border-red-400/50',
      cardBadge: 'bg-red-50 text-red-800 border-red-200',
      textClass: 'text-red-600',
      barClass: 'from-red-500 to-rose-600',
    };
  }
  if (norm.includes('moderate')) {
    return {
      label: 'Moderate Stress',
      tone: 'yellow',
      dot: 'bg-amber-400',
      pill: 'bg-amber-500/20 text-amber-100 border-amber-300/50',
      cardBadge: 'bg-amber-50 text-amber-800 border-amber-200',
      textClass: 'text-amber-600',
      barClass: 'from-amber-400 to-amber-500',
    };
  }
  if (norm.includes('stress')) {
    return {
      label: 'Stress Detected',
      tone: 'red',
      dot: 'bg-red-500',
      pill: 'bg-red-500/20 text-red-100 border-red-400/50',
      cardBadge: 'bg-red-50 text-red-800 border-red-200',
      textClass: 'text-red-600',
      barClass: 'from-amber-500 to-red-500',
    };
  }
  if (norm.includes('healthy')) {
    return {
      label: 'Healthy Canopy',
      tone: 'green',
      dot: 'bg-paddy-400',
      pill: 'bg-paddy-500/25 text-paddy-100 border-paddy-300/50',
      cardBadge: 'bg-paddy-50 text-paddy-800 border-paddy-200',
      textClass: 'text-paddy-700',
      barClass: 'from-paddy-500 to-emerald-500',
    };
  }
  return {
    label: statusValue || 'Pending Telemetry',
    tone: 'neutral',
    dot: 'bg-slate-400',
    pill: 'bg-white/15 text-slate-100 border-white/30',
    cardBadge: 'bg-slate-100 text-slate-700 border-slate-200',
    textClass: 'text-slate-700',
    barClass: 'from-slate-400 to-slate-500',
  };
}

export default function DashboardOverviewPage() {
  const { currentFarm } = useApp();
  const navigate = useNavigate();

  const farm = currentFarm;
  const health = farm?.cropHealth;
  const weather = farm?.weather;
  const ai = farm?.aiPrediction;
  const satellite = farm?.satelliteData;
  const confDisplay = ai?.confidence;
  const areaDisplay = ai?.affectedAreaPercentage;
  const statusVal = ai?.status || health?.status || 'Unavailable';
  const healthIndicator = getHealthTrafficLight(statusVal);

  const boundaryLabel =
    satellite?.boundaryMode === 'EXACT_FARM_POLYGON'
      ? 'Exact Farm Boundary Polygon'
      : 'Approximate Acreage Footprint';

  return (
    <div className="space-y-6">

      {/* Paddy Field Hero Banner */}
      <section className="relative rounded-3xl overflow-hidden shadow-agri-lg border border-paddy-900/20 min-h-[210px] sm:min-h-[240px] flex items-end">
        <img
          src={paddyHeroImg}
          alt="Sunlit green paddy field landscape"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#071f12]/92 via-[#0d3320]/80 to-[#0d3320]/45" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#051a0f]/90 via-transparent to-black/20" />

        <div className="relative z-10 w-full p-5 sm:p-7 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-white/15 backdrop-blur-sm text-paddy-100 border border-white/20">
                <Sprout className="w-3.5 h-3.5 text-paddy-300" />
                Precision Paddy Monitoring
              </span>
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border backdrop-blur-sm ${healthIndicator.pill}`}>
                <span className={`w-2 h-2 rounded-full ${healthIndicator.dot}`} />
                {statusVal}
              </span>
            </div>

            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                {farm?.farmName || 'Paddy Field Overview'}
              </h2>
              <p className="text-xs sm:text-sm text-emerald-100/90 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-paddy-300 shrink-0" />
                  {farm?.location?.address || 'Selected Agricultural Region'}
                </span>
                <span className="text-emerald-300/60 hidden sm:inline">•</span>
                <span>{farm?.cropType || 'Paddy Crop'}</span>
                <span className="text-emerald-300/60 hidden sm:inline">•</span>
                <span>{farm?.fieldSizeAcres != null ? `${farm.fieldSizeAcres} Acres` : 'Area N/A'}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/satellite-analysis')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-paddy-500 hover:bg-paddy-400 text-[#052e16] font-extrabold text-xs shadow-md transition-all cursor-pointer"
            >
              <Globe className="w-4 h-4" />
              <span>Satellite Crop Analysis</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/location')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white font-bold text-xs border border-white/30 transition-all cursor-pointer"
            >
              <Compass className="w-4 h-4 text-paddy-200" />
              <span>Update Farm Pin</span>
            </button>
          </div>
        </div>
      </section>
      
      {/* Early Warning Alert Banner */}
      <EarlyWarningBanner />

      {/* Top Metric Cards Grid: NDVI, NDWI, EVI, Weather */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* NDVI Card */}
        <MetricCard
          title="NDVI Health Index"
          value={health?.ndvi != null ? health.ndvi : '—'}
          subtitle={health?.ndviStatus || 'Unavailable'}
          icon={Leaf}
          color={
            health?.ndvi == null
              ? 'amber'
              : health.ndvi >= INDEX_THRESHOLDS.NDVI.healthyMin
              ? 'emerald'
              : health.ndvi >= INDEX_THRESHOLDS.NDVI.moderateMin
              ? 'amber'
              : 'red'
          }
          badge="Canopy Density"
          tooltipText="Normalized Difference Vegetation Index derived from Sentinel-2 Band 8 (NIR) & Band 4 (Red)."
        />

        {/* NDWI Card */}
        <MetricCard
          title="NDWI Water Index"
          value={health?.ndwi != null ? health.ndwi : '—'}
          subtitle={health?.ndwiStatus || 'Unavailable'}
          icon={Droplets}
          color={
            health?.ndwi == null
              ? 'amber'
              : health.ndwi >= INDEX_THRESHOLDS.NDWI.healthyMin
              ? 'emerald'
              : health.ndwi >= INDEX_THRESHOLDS.NDWI.moderateMin
              ? 'amber'
              : 'red'
          }
          badge="Moisture Level"
          tooltipText="Normalized Difference Water Index derived from Sentinel-2 Band 8 (NIR) & Band 11 (SWIR)."
        />

        {/* EVI Card */}
        <MetricCard
          title="EVI Biomass Index"
          value={health?.evi != null ? health.evi : '—'}
          subtitle={health?.eviStatus || 'Unavailable'}
          icon={BarChart2}
          color={
            health?.evi == null
              ? 'amber'
              : health.evi >= INDEX_THRESHOLDS.EVI.healthyMin
              ? 'emerald'
              : health.evi >= INDEX_THRESHOLDS.EVI.moderateMin
              ? 'amber'
              : 'red'
          }
          badge="Biomass Level"
          tooltipText="Enhanced Vegetation Index derived from Sentinel-2 Near-Infrared, Red, and Blue bands."
        />

        {/* Weather Summary Card */}
        <MetricCard
          title="Real-time Weather"
          value={weather?.temperature != null ? `${weather.temperature}°C` : 'Unavailable'}
          subtitle={
            weather?.temperature != null
              ? `${weather?.humidity != null ? `${weather.humidity}% Hum` : 'Humidity N/A'} • ${weather?.rainfall != null ? `${weather.rainfall}mm Rain` : 'Rain N/A'}`
              : 'Weather telemetry unavailable'
          }
          icon={CloudSun}
          color="amber"
          badge="Microclimate"
          tooltipText="Integrated weather telemetry data for XGBoost stress modeling."
        />

      </div>

      {/* Farm Overview Visual Card (Paddy Imagery + Field Specs & Health Indicator Legend) */}
      <section className="rounded-2xl bg-white border border-[#e2e7dc] shadow-agri overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 relative min-h-[200px] lg:min-h-full">
            <img
              src={paddyOverviewImg}
              alt="Irrigated green paddy rice crop rows"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#052e16]/80 via-[#052e16]/15 to-transparent" />
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-white">
              <div className="px-3 py-1.5 rounded-xl bg-black/45 backdrop-blur-sm border border-white/20 text-xs">
                <p className="font-bold text-paddy-200">{farm?.cropStage || 'Vegetative Stage'}</p>
                <p className="text-[11px] text-white/90 truncate">{farm?.cropType || 'Paddy Crop'}</p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-paddy-600/90 text-white text-[11px] font-bold shadow-sm">
                {farm?.fieldSizeAcres || 5.5} Acres
              </span>
            </div>
          </div>

          <div className="lg:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-earth-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Sprout className="w-4 h-4 text-paddy-600" />
                  Farm Profile &amp; Crop Health Overview
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Field telemetry profile paired with Sentinel-2 L2A multispectral boundary masking
                </p>
              </div>
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${healthIndicator.cardBadge}`}>
                <span className={`w-2 h-2 rounded-full ${healthIndicator.dot}`} />
                {healthIndicator.label}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-earth-50 border border-earth-200/80">
                <p className="text-[10px] uppercase font-bold text-earth-600">Farmer</p>
                <p className="font-bold text-slate-900 truncate mt-0.5">{farm?.farmerName || 'Registered Farmer'}</p>
              </div>
              <div className="p-3 rounded-xl bg-earth-50 border border-earth-200/80">
                <p className="text-[10px] uppercase font-bold text-earth-600">Boundary Mask</p>
                <p className="font-bold text-slate-900 truncate mt-0.5" title={boundaryLabel}>{boundaryLabel}</p>
              </div>
              <div className="p-3 rounded-xl bg-earth-50 border border-earth-200/80">
                <p className="text-[10px] uppercase font-bold text-earth-600">Valid Pixels</p>
                <p className="font-bold text-slate-900 tabular-nums mt-0.5">
                  {satellite?.validPixelCount != null && satellite?.totalBoundaryPixels != null
                    ? `${satellite.validPixelCount}/${satellite.totalBoundaryPixels}`
                    : 'Pending'}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-earth-50 border border-earth-200/80">
                <p className="text-[10px] uppercase font-bold text-earth-600">Cloud Cover</p>
                <p className="font-bold text-slate-900 tabular-nums mt-0.5">
                  {satellite?.cloudCover != null ? `${satellite.cloudCover}%` : 'N/A'}
                </p>
              </div>
            </div>

            {/* Easy-to-understand Green / Yellow / Red Traffic-Light Legend */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-earth-100 text-[11px]">
              <span className="font-bold text-slate-600 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-paddy-600" />
                Health Indicator Guide:
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-paddy-50 text-paddy-800 border border-paddy-200 font-semibold">
                  <CheckCircle2 className="w-3 h-3 text-paddy-600" />
                  Green: Healthy (NDVI &ge; {INDEX_THRESHOLDS.NDVI.healthyMin})
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
                  <AlertTriangle className="w-3 h-3 text-amber-600" />
                  Yellow: Moderate ({INDEX_THRESHOLDS.NDVI.moderateMin}&ndash;0.57)
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-50 text-red-800 border border-red-200 font-semibold">
                  <ShieldAlert className="w-3 h-3 text-red-600" />
                  Red: Stress / Severe (&lt; {INDEX_THRESHOLDS.NDVI.moderateMin})
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* XGBoost Stress Prediction & AI Recommendations Split Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* XGBoost Stress Prediction Card */}
        <div className="lg:col-span-5 p-5 sm:p-6 rounded-2xl bg-white border border-[#e2e7dc] shadow-agri space-y-4 flex flex-col justify-between">
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2 border-b border-earth-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-xl bg-paddy-50 text-paddy-700 border border-paddy-200">
                  <Cpu className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">AI Stress Prediction</h3>
                  <p className="text-[11px] text-paddy-700 font-semibold">XGBoost Crop Stress Classification</p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-paddy-50 text-paddy-800 border border-paddy-200 tabular-nums">
                {confDisplay != null
                  ? `${confDisplay}% Confidence`
                  : 'Confidence N/A'}
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-4 rounded-xl bg-earth-50 border border-earth-200/80 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] text-earth-700 uppercase font-bold tracking-wider">Classified Stress Condition</span>
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${healthIndicator.cardBadge}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${healthIndicator.dot}`} />
                    {ai?.status || ai?.stressCategory || 'Unavailable'}
                  </span>
                </div>
                <p className={`text-sm font-extrabold ${healthIndicator.textClass}`}>
                  {ai?.stressType || 'Prediction Unavailable'}
                </p>
                <p className="text-slate-600 text-[11px]">
                  Risk Level: <strong className="text-slate-800">{ai?.riskLevel || 'Unavailable'}</strong>
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px] text-slate-700">
                  <span className="font-semibold">Affected Field Area:</span>
                  <strong className="text-amber-700 tabular-nums">
                    {areaDisplay != null
                      ? `${areaDisplay}% of plot`
                      : 'Unavailable'}
                  </strong>
                </div>
                <div className="w-full h-2.5 rounded-full bg-earth-100 overflow-hidden border border-earth-200">
                  <div 
                    className={`h-full bg-gradient-to-r ${healthIndicator.barClass} rounded-full transition-all duration-500`}
                    style={{ width: `${Math.min(100, Math.max(0, areaDisplay ?? 0))}%` }}
                  />
                </div>
              </div>

              <p className="text-slate-700 leading-relaxed text-[11px] bg-earth-50/70 p-3.5 rounded-xl border border-earth-200/80">
                {ai?.diagnosticSummary || 'XGBoost model evaluated Sentinel-2 multispectral vegetation indices and weather conditions.'}
              </p>
            </div>
          </div>

          <button
            onClick={() => navigate('/satellite-analysis')}
            className="w-full py-2.5 rounded-xl bg-[#14532d] hover:bg-paddy-700 text-white font-bold text-xs shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <Globe className="w-4 h-4" />
            <span>Open Satellite Crop Analysis</span>
          </button>
        </div>

        {/* AI Agronomic Recommendations */}
        <div className="lg:col-span-7 p-5 sm:p-6 rounded-2xl bg-white border border-[#e2e7dc] shadow-agri space-y-4">
          <div className="flex items-center justify-between border-b border-earth-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-amber-50 text-amber-600 border border-amber-200">
                <Zap className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Farmer Actionable AI Suggestions</h3>
                <p className="text-[11px] text-slate-500">Generated from Sentinel-2 (NDVI, NDWI, EVI), Weather &amp; Stage</p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full text-xs text-paddy-800 bg-paddy-50 border border-paddy-200 font-bold">
              {farm?.aiRecommendations?.length || 0} Actions
            </span>
          </div>

          <div className="space-y-3">
            {(farm?.aiRecommendations || []).map((rec) => {
              const prio = String(rec.priority || '').toLowerCase();
              const prioDot = prio === 'critical' || prio === 'high'
                ? 'bg-red-500'
                : prio === 'medium'
                ? 'bg-amber-500'
                : 'bg-paddy-600';
              const prioBadge = prio === 'critical' || prio === 'high'
                ? 'bg-red-50 text-red-700 border-red-200'
                : prio === 'medium'
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : 'bg-paddy-50 text-paddy-800 border-paddy-200';
              return (
                <div 
                  key={rec.id}
                  className="p-3.5 rounded-xl bg-earth-50/70 hover:bg-paddy-50/40 border border-earth-200/80 transition-all space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${prioDot}`} />
                      <h4 className="font-bold text-slate-900 text-xs sm:text-sm">{rec.title}</h4>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white text-slate-700 border border-earth-200 shadow-xs">
                      {rec.timeframe}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed pl-4">{rec.description}</p>
                  <div className="flex flex-wrap items-center gap-2.5 pl-4 text-[10px] text-slate-500 pt-1">
                    <span>Category: <strong className="text-paddy-700">{rec.category}</strong></span>
                    <span>•</span>
                    <span className={`px-2 py-0.5 rounded-full font-bold border ${prioBadge}`}>
                      Priority: {rec.priority}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* Multispectral Trend Graphs Section */}
      <HealthIndicesChart />

      {/* Farm Health Visualization Map */}
      <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[#e2e7dc] shadow-agri space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-earth-100 pb-3">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-paddy-600" />
              Farm Health Spatial Map &amp; Satellite Boundary
            </h3>
            <p className="text-xs text-slate-500">
              High-resolution Sentinel-2 NDVI monitoring footprint: {farm?.location?.address || 'Karimnagar District, Telangana'}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="px-3 py-1 rounded-xl bg-earth-50 text-earth-800 border border-earth-200 font-mono font-semibold">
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
