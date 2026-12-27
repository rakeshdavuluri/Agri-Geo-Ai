import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import MetricCard from '../components/MetricCard';
import EarlyWarningBanner from '../components/EarlyWarningBanner';
import HealthIndicesChart from '../components/HealthIndicesChart';
import FarmHealthMap from '../components/FarmHealthMap';
import SatelliteAnalysisModal from '../components/SatelliteAnalysisModal';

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

export default function DashboardPage() {
  const { currentFarm, activeTab = 'overview', setActiveTab } = useApp();
  const [showScannerModal, setShowScannerModal] = useState(false);

  const farm = currentFarm;
  const health = farm?.cropHealth;
  const weather = farm?.weather;
  const ai = farm?.aiPrediction;

  const renderTabContent = () => {
    switch (activeTab) {
      // --- TAB 1: OVERVIEW DASHBOARD ---
      case 'overview':
        return (
          <div className="space-y-6">
            <EarlyWarningBanner />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* NDVI Card */}
              <MetricCard
                title="NDVI Health Index"
                value={health?.ndvi ?? 0.75}
                subtitle={health?.ndviStatus || 'Canopy Density'}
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
                subtitle={health?.ndwiStatus || 'Water Index'}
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
                      {ai?.confidence != null ? `${ai.confidence}% Confidence` : 'Confidence N/A'}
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
                  {ai?.stressType || 'Normal Growth'}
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
                {ai?.diagnosticSummary || 'Sentinel-2 vegetation indices and weather conditions evaluated by XGBoost model.'}
              </p>
            </div>
          </div>

          <button
            onClick={() => setShowScannerModal(true)}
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

      <HealthIndicesChart />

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

      case 'health-indices':
        return (
          <div className="space-y-6">
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
              <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                <Leaf className="w-5 h-5 text-emerald-400" />
                Sentinel-2 Multispectral Index Analysis (NDVI, NDWI, EVI)
              </h2>
              <p className="text-xs text-slate-400 max-w-3xl leading-relaxed">
                Sentinel-2 band reflection metrics (B4 Red, B8 Near-Infrared, B11 Short-Wave Infrared).
                These indices feed into the XGBoost classifier to monitor canopy density, chlorophyll content, and moisture stress.
              </p>
            </div>

            <HealthIndicesChart />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2 text-xs">
                <h4 className="font-bold text-emerald-400 uppercase text-[11px]">NDVI Formula & Standard</h4>
                <p className="font-mono text-slate-200 bg-slate-950 p-2 rounded">NDVI = (NIR - Red) / (NIR + Red)</p>
                <p className="text-slate-400">Current Value: <strong className="text-emerald-400">{health?.ndvi ?? 0.75}</strong></p>
                <p className="text-slate-400 leading-relaxed">Quantifies vegetation greenness and canopy biomass using Sentinel-2 B8 & B4.</p>
              </div>

              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2 text-xs">
                <h4 className="font-bold text-sky-400 uppercase text-[11px]">NDWI Formula & Standard</h4>
                <p className="font-mono text-slate-200 bg-slate-950 p-2 rounded">NDWI = (NIR - SWIR) / (NIR + SWIR)</p>
                <p className="text-slate-400">Current Value: <strong className="text-sky-400">{health?.ndwi ?? 0.55}</strong></p>
                <p className="text-slate-400 leading-relaxed">Measures plant water content & irrigation submergence status using B8 & B11.</p>
              </div>

              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2 text-xs">
                <h4 className="font-bold text-teal-400 uppercase text-[11px]">EVI Formula & Standard</h4>
                <p className="font-mono text-slate-200 bg-slate-950 p-2 rounded">EVI = 2.5 * ((NIR - Red)/(NIR + 6*Red - 7.5*Blue + 1))</p>
                <p className="text-slate-400">Current Value: <strong className="text-teal-400">{health?.evi ?? 0.65}</strong></p>
                <p className="text-slate-400 leading-relaxed">Enhanced Vegetation Index minimizes atmospheric canopy distortions in high biomass paddy.</p>
              </div>
            </div>
          </div>
        );

      case 'ai-scanner':
        return (
          <div className="space-y-6">
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                    <Globe className="w-5 h-5 text-emerald-400" />
                    Satellite Crop Analysis & XGBoost Diagnostics
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Sentinel-2 10m spatial resolution band reflectance & XGBoost feature importance weighting model.
                  </p>
                </div>
                <button
                  onClick={() => setShowScannerModal(true)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow"
                >
                  Open Full Screen Satellite Diagnostics
                </button>
              </div>
            </div>

            <SatelliteAnalysisModal onClose={null} />
          </div>
        );

      case 'weather-advisory':
        return (
          <div className="space-y-6">
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
              <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                <CloudSun className="w-5 h-5 text-amber-400" />
                Weather & Agronomic AI Recommendations
              </h2>
              <p className="text-xs text-slate-400">
                Localized weather telemetries integrated with Sentinel-2 spectral indices and growth stage rules.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
                {(weather?.forecast || []).map((day, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-center space-y-1 text-xs">
                    <p className="font-bold text-slate-300">{day.day}</p>
                    <p className="text-lg font-extrabold text-amber-400">{day.temp}°C</p>
                    <p className="text-slate-400 text-[10px]">{day.humidity}% Humidity</p>
                    <p className="text-emerald-400 text-[10px] font-bold">Rain: {day.rainProb}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <Zap className="w-5 h-5 text-emerald-400" />
                All Agronomic AI Recommendations (NDVI + NDWI + EVI + Weather + Stage)
              </h3>
              <div className="space-y-3">
                {(farm?.aiRecommendations || []).map((rec) => (
                  <div key={rec.id} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-slate-100 text-sm">{rec.title}</h4>
                      <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300">
                        {rec.timeframe}
                      </span>
                    </div>
                    <p className="text-slate-300">{rec.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      case 'field-map':
        return (
          <div className="space-y-6">
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
              <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-emerald-400" />
                Farm Field Boundary Mapping
              </h2>
              <p className="text-xs text-slate-400">
                Spatial Sentinel-2 NDVI overlay for {farm?.farmName} ({farm?.location?.address}).
              </p>
            </div>

            <FarmHealthMap
              lat={farm?.location?.lat || 18.4386}
              lng={farm?.location?.lng || 79.1288}
              interactive={false}
              farmName={farm?.farmName || 'Paddy Field'}
              status={farm?.cropHealth?.status || 'Healthy'}
            />
          </div>
        );

      case 'reports':
        return (
          <div className="space-y-6">
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
              <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-teal-400" />
                Downloadable Field Diagnostics Report
              </h2>
              <p className="text-xs text-slate-400">
                Formal Sentinel-2 & XGBoost crop stress report formatted for college project evaluation.
              </p>
            </div>

            <iframe 
              srcDoc={`<html><body><p style="color:#94a3b8; font-family:sans-serif; text-align:center; padding:20px;">Use the top bar 'Print Report' button to open the formatted PDF audit modal.</p></body></html>`}
              className="w-full h-32 rounded-xl border border-slate-800 bg-slate-950"
              title="Reports Frame"
            />
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <Navbar />

      <div className="flex-1 flex overflow-hidden">
        <Sidebar />

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto w-full">
          <div className="md:hidden flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none text-xs">
            <button
              onClick={() => setActiveTab && setActiveTab('overview')}
              className={`px-3 py-1.5 rounded-lg shrink-0 ${activeTab === 'overview' ? 'bg-emerald-600 text-white font-bold' : 'bg-slate-900 text-slate-400'}`}
            >
              Overview
            </button>
            <button
              onClick={() => setActiveTab && setActiveTab('health-indices')}
              className={`px-3 py-1.5 rounded-lg shrink-0 ${activeTab === 'health-indices' ? 'bg-emerald-600 text-white font-bold' : 'bg-slate-900 text-slate-400'}`}
            >
              NDVI Graph
            </button>
            <button
              onClick={() => setActiveTab && setActiveTab('ai-scanner')}
              className={`px-3 py-1.5 rounded-lg shrink-0 ${activeTab === 'ai-scanner' ? 'bg-emerald-600 text-white font-bold' : 'bg-slate-900 text-slate-400'}`}
            >
              Satellite Analysis
            </button>
            <button
              onClick={() => setActiveTab && setActiveTab('weather-advisory')}
              className={`px-3 py-1.5 rounded-lg shrink-0 ${activeTab === 'weather-advisory' ? 'bg-emerald-600 text-white font-bold' : 'bg-slate-900 text-slate-400'}`}
            >
              Weather
            </button>
            <button
              onClick={() => setActiveTab && setActiveTab('field-map')}
              className={`px-3 py-1.5 rounded-lg shrink-0 ${activeTab === 'field-map' ? 'bg-emerald-600 text-white font-bold' : 'bg-slate-900 text-slate-400'}`}
            >
              Map
            </button>
          </div>

          {renderTabContent()}
        </main>
      </div>

      {showScannerModal && (
        <SatelliteAnalysisModal onClose={() => setShowScannerModal(false)} />
      )}
    </div>
  );
}
