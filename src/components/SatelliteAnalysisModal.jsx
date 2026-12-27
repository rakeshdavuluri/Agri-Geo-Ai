import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  SENTINEL_BAND_SPECS
} from '../data/mockData';

import { useApp } from '../context/AppContext';
import { getModelInfo } from '../services/api';

import {
  Globe,
  Layers,
  X,
  RefreshCw,
  Cpu,
  Activity,
  ArrowLeft
} from 'lucide-react';

export default function SatelliteAnalysisModal({ onClose }) {
  const navigate = useNavigate();
  const { currentFarm, fetchLiveFarmAnalysis, modelMetadata: contextModelMetadata } = useApp();
  const [fetchedModelMetadata, setFetchedModelMetadata] = useState(null);

  const handleBackToDashboard = () => {
    if (typeof onClose === 'function') {
      onClose();
    }
    navigate('/dashboard');
  };

  const handleCloseAction = () => {
    if (typeof onClose === 'function') {
      onClose();
    } else {
      navigate('/dashboard');
    }
  };

  useEffect(() => {
    if (!contextModelMetadata && !fetchedModelMetadata) {
      getModelInfo()
        .then((res) => {
          if (res?.data?.featureImportance) {
            setFetchedModelMetadata(res.data);
          }
        })
        .catch(() => {});
    }
  }, [contextModelMetadata, fetchedModelMetadata]);

  const activeModelMetadata = currentFarm?.modelMetadata || contextModelMetadata || fetchedModelMetadata;
  const featureImportanceList = activeModelMetadata?.featureImportance || [];
  const modelEval = activeModelMetadata?.evaluation;

  const [selectedBand, setSelectedBand] = useState(
    SENTINEL_BAND_SPECS?.[0] || {
      band: 'B04 - Red',
      wavelength: '665 nm',
      resolution: '10m',
      role: 'Chlorophyll absorption reference band for NDVI calculation'
    }
  );

  const [isProcessing, setIsProcessing] = useState(false);

  const farm = currentFarm;
  const health = farm?.cropHealth;
  const weather = farm?.weather;
  const prediction = farm?.aiPrediction;
  const recommendations = farm?.aiRecommendations || [];

  const handleSimulatePass = async () => {
    setIsProcessing(true);
    if (typeof fetchLiveFarmAnalysis === 'function') {
      try {
        await fetchLiveFarmAnalysis({
          latitude: farm?.location?.lat,
          longitude: farm?.location?.lng
        });
      } catch (err) {
        console.warn("Refresh failed:", err);
      }
    }
    setTimeout(() => {
      setIsProcessing(false);
    }, 600);
  };

  const predNorm = String(prediction?.status || '').trim().toLowerCase();
  const statusCardClass = predNorm.includes('severe') || (predNorm.includes('stress') && !predNorm.includes('moderate'))
    ? 'bg-red-50 border-red-200 text-red-700'
    : predNorm.includes('moderate')
    ? 'bg-amber-50 border-amber-200 text-amber-700'
    : predNorm.includes('healthy')
    ? 'bg-paddy-50 border-paddy-200 text-paddy-700'
    : 'bg-slate-50 border-slate-200 text-slate-700';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#051a0f]/65 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white border border-[#dce4d5] rounded-2xl shadow-2xl overflow-hidden my-8">
        
        {/* HEADER */}
        <div className="p-5 bg-gradient-to-r from-[#0b2919] to-[#14532d] border-b border-emerald-950/60 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-paddy-500/20 border border-paddy-400/40 flex items-center justify-center text-paddy-200">
              <Globe className="w-5 h-5" />
            </div>

            <div>
              <h2 className="text-lg font-extrabold text-white">
                Satellite Crop Analysis &amp; XGBoost Diagnostics
              </h2>

              <p className="text-xs text-emerald-100/80">
                Sentinel-2 L2A Multispectral Analysis
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleBackToDashboard}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-bold transition-colors cursor-pointer shadow-sm"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Dashboard</span>
            </button>

            <button
              type="button"
              onClick={handleCloseAction}
              aria-label="Close Satellite Analysis"
              className="text-emerald-200 hover:text-white p-1.5 rounded-lg hover:bg-white/15 cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* CONTENT */}
        <div className="p-5 sm:p-6 space-y-6 max-h-[80vh] overflow-y-auto bg-[#fafbf8]">
          
          {/* SATELLITE STATUS */}
          <div className="p-4 rounded-2xl bg-white border border-[#e2e7dc] shadow-xs flex flex-col sm:flex-row justify-between sm:items-center gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-slate-900 font-bold text-sm">
                  Sentinel-2 Satellite Orbit &amp; Telemetry
                </p>
                {farm?.satelliteData?.cloudCover != null && (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-paddy-100 text-paddy-800 border border-paddy-200">
                    Cloud: {farm.satelliteData.cloudCover}%
                  </span>
                )}
              </div>

              <p className="text-xs text-slate-500 mt-0.5">
                Sentinel-2 L2A Multispectral • Spatial: 10m / 20m • Microsoft Planetary Computer
              </p>
              {farm?.satelliteData?.boundaryMode && (
                <p className="text-[11px] text-slate-600 mt-1">
                  Boundary Mask:{' '}
                  <strong className={farm.satelliteData.isApproximateBoundary ? 'text-amber-700' : 'text-paddy-700'}>
                    {farm.satelliteData.boundaryMode === 'EXACT_FARM_POLYGON'
                      ? 'Exact Farm Boundary Polygon'
                      : 'Approximate Point Buffer (No Polygon Stored)'}
                  </strong>
                  {farm.satelliteData.validPixelCount != null && (
                    <span> • Valid Pixels: <strong className="tabular-nums">{farm.satelliteData.validPixelCount}/{farm.satelliteData.totalBoundaryPixels}</strong></span>
                  )}
                </p>
              )}
            </div>

            <button
              onClick={handleSimulatePass}
              disabled={isProcessing}
              className="px-4 py-2.5 bg-[#14532d] hover:bg-paddy-700 rounded-xl text-white font-bold text-xs flex gap-2 items-center transition-colors disabled:opacity-50 cursor-pointer shadow-sm self-start sm:self-auto shrink-0"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${
                  isProcessing ? 'animate-spin' : ''
                }`}
              />
              <span>Refresh Telemetry</span>
            </button>
          </div>

          {/* SECTION 1 - BANDS */}
          <div className="space-y-3">
            <p className="text-xs text-slate-500 font-semibold uppercase flex gap-2 items-center">
              <Layers className="w-4 h-4 text-emerald-600" />
              <span>Sentinel-2 Spectral Bands</span>
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(SENTINEL_BAND_SPECS || []).map((band) => (
                <button
                  key={band.band}
                  onClick={() => setSelectedBand(band)}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    selectedBand?.band === band.band
                      ? 'bg-emerald-50 border-emerald-500 ring-1 ring-emerald-500'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <p className="text-slate-900 text-sm font-bold">
                    {band.band}
                  </p>

                  <p className="text-xs text-slate-500">
                    {band.wavelength}
                  </p>
                </button>
              ))}
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-slate-900 font-bold">
                {selectedBand?.band}
              </p>

              <p className="text-xs text-slate-600">
                {selectedBand?.role}
              </p>
            </div>
          </div>

          {/* SECTION 2 - XGBOOST FEATURE IMPORTANCE */}
          <div className="space-y-3 border-t border-slate-200 pt-4">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <p className="text-xs text-slate-500 font-semibold uppercase flex gap-2 items-center">
                <Cpu className="w-4 h-4 text-teal-600" />
                <span>XGBoost Feature Importance (5 Model Inputs)</span>
              </p>

              <span className="text-xs text-teal-700 font-semibold">
                {modelEval?.testAccuracy != null
                  ? `Synthetic Test Accuracy: ${modelEval.testAccuracy}% (Train: ${modelEval.trainAccuracy}%, n=${modelEval.testSamples} held-out)`
                  : 'Evaluation metrics loading...'}
              </span>
            </div>

            {modelEval?.evaluationLabel && (
              <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5">
                {modelEval.evaluationLabel} — {modelEval.accuracyNote}
              </p>
            )}

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
              {featureImportanceList.length > 0 ? (
                featureImportanceList.map((item) => (
                  <div key={item.key || item.feature}>
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-800 font-medium">
                        {item.feature}
                      </span>

                      <span className="text-slate-900 font-bold">
                        {item.importance}%
                      </span>
                    </div>

                    <div className="h-2 bg-slate-200 rounded-full mt-1">
                      <div
                        className="h-2 rounded-full bg-emerald-600 transition-all duration-500"
                        style={{
                          width: `${item.importance}%`
                        }}
                      />
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-500">
                  Unable to load model feature importance from backend API.
                </p>
              )}
            </div>
          </div>

          {/* SECTION 3 - CURRENT AI OUTPUT */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
            <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm">
              <Activity className="w-4 h-4" />
              <span>Current Field XGBoost Output Summary</span>
            </div>

            <p className="text-slate-600 text-xs">
              Sentinel-2 indices: NDVI (
              <b className="text-emerald-700">
                {health?.ndvi != null ? health.ndvi : '—'}
              </b>
              ), NDWI (
              <b className="text-sky-700">
                {health?.ndwi != null ? health.ndwi : '—'}
              </b>
              ), EVI (
              <b className="text-teal-700">
                {health?.evi != null ? health.evi : '—'}
              </b>
              ) • Weather Temperature:
              <b className="text-amber-700 ml-1">
                {weather?.temperature != null ? `${weather.temperature}°C` : 'Unavailable'}
              </b>
            </p>

            {/* PREDICTION CARDS */}
            <div className="grid grid-cols-2 gap-3">
              <div className={`p-3 border rounded-xl ${statusCardClass}`}>
                <p className="text-xs text-slate-500 font-medium">Status</p>
                <p className="font-extrabold">
                  {prediction?.status || 'Unavailable'}
                </p>
              </div>

              <div className="p-3 bg-white border border-earth-200 rounded-xl">
                <p className="text-xs text-slate-500 font-medium">Confidence</p>
                <p className="text-slate-900 font-extrabold tabular-nums">
                  {prediction?.confidence != null ? `${prediction.confidence}%` : 'N/A'}
                </p>
              </div>

              <div className="p-3 bg-white border border-earth-200 rounded-xl">
                <p className="text-xs text-slate-500 font-medium">Risk Level</p>
                <p className="text-red-600 font-extrabold">
                  {prediction?.riskLevel || 'Unavailable'}
                </p>
              </div>

              <div className="p-3 bg-white border border-earth-200 rounded-xl">
                <p className="text-xs text-slate-500 font-medium">Affected Area</p>
                <p className="text-amber-700 font-extrabold tabular-nums">
                  {prediction?.affectedAreaPercentage != null ? `${prediction.affectedAreaPercentage}%` : 'N/A'}
                </p>
              </div>
            </div>

            {/* AI RECOMMENDATIONS */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-900">
                AI Recommendations
              </h3>

              {(recommendations || []).map((item, index) => (
                <div
                  key={item.id || index}
                  className="p-3 bg-white border border-slate-200 rounded-lg space-y-1"
                >
                  <p className="text-slate-900 font-bold text-xs">
                    {item.title}
                  </p>

                  <p className="text-xs text-slate-600">
                    {item.description}
                  </p>

                  <p className="text-[10px] text-amber-700 mt-1 font-medium">
                    Priority: {item.priority || 'High'} • {item.timeframe || 'Immediate'}
                  </p>
                </div>
              ))}
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}