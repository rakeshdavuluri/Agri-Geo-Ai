import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { 
  Printer, 
  Download, 
  Sprout, 
  CheckCircle2, 
  Satellite, 
  CloudSun, 
  Cpu, 
  MapPin, 
  LogOut
} from 'lucide-react';

function getReportStatusMeta(statusValue) {
  const norm = String(statusValue || '').trim().toLowerCase();
  if (norm.includes('severe')) {
    return {
      htmlClass: 'badge-alert',
      badgeClass: 'bg-red-100 text-red-800 border border-red-200',
      textClass: 'text-red-700',
    };
  }
  if (norm.includes('moderate')) {
    return {
      htmlClass: 'badge-moderate',
      badgeClass: 'bg-amber-100 text-amber-800 border border-amber-200',
      textClass: 'text-amber-700',
    };
  }
  if (norm.includes('stress')) {
    return {
      htmlClass: 'badge-stress',
      badgeClass: 'bg-orange-100 text-orange-800 border border-orange-200',
      textClass: 'text-orange-700',
    };
  }
  if (norm.includes('healthy')) {
    return {
      htmlClass: 'badge-success',
      badgeClass: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
      textClass: 'text-emerald-800',
    };
  }
  return {
    htmlClass: 'badge-neutral',
    badgeClass: 'bg-slate-100 text-slate-700 border border-slate-200',
    textClass: 'text-slate-700',
  };
}

export default function ReportModal({ onClose }) {
  const { currentFarm, currentUser } = useApp();
  const navigate = useNavigate();
  const overlayRef = useRef(null);

  useEffect(() => {
    if (overlayRef.current) {
      overlayRef.current.scrollTop = 0;
    }
  }, []);

  const handleExit = () => {
    if (typeof onClose === 'function') {
      onClose();
    } else {
      navigate('/dashboard');
    }
  };

  const farm = currentFarm;
  const health = farm?.cropHealth;
  const ai = farm?.aiPrediction;
  const weather = farm?.weather;
  const satellite = farm?.satelliteData;
  const recommendations = farm?.aiRecommendations || [];

  // Live farm & user information
  const farmerName = currentUser?.farmerName || farm?.farmerName || 'Registered Farmer';
  const farmerEmail = currentUser?.email || farm?.email || 'farmer@agrifarm.in';
  const farmerPhone = currentUser?.phone || farm?.phone || '+91 98765 43210';
  const farmName = farm?.farmName || currentUser?.farmName || 'Paddy Field';
  const cropType = farm?.cropType || currentUser?.cropType || 'Paddy - Sona Masoori (BPT 5204)';
  const cropStage = farm?.cropStage || currentUser?.cropStage || 'Vegetative Stage';
  const fieldSizeAcres = farm?.fieldSizeAcres || currentUser?.fieldSizeAcres || 6.5;

  // Location details
  const address = farm?.location?.address || currentUser?.location?.address || 'Selected Farm Region';
  const lat = farm?.location?.lat != null ? Number(farm.location.lat).toFixed(5) : '18.43860';
  const lng = farm?.location?.lng != null ? Number(farm.location.lng).toFixed(5) : '79.12880';
  const pincode = farm?.location?.pincode || currentUser?.location?.pincode || '505001';

  // Satellite live indices & quality
  const ndviVal = health?.ndvi != null ? health.ndvi : '—';
  const ndwiVal = health?.ndwi != null ? health.ndwi : '—';
  const eviVal = health?.evi != null ? health.evi : '—';
  const analysisQuality = health?.analysisQuality || ai?.analysisQuality || 'UNAVAILABLE';
  const satelliteSource = satellite?.dataSource || satellite?.source || 'Sentinel-2 L2A (ESA / Microsoft Planetary Computer)';
  const cloudCoverDisplay = satellite?.cloudCover != null ? `${satellite.cloudCover}%` : 'N/A';

  // Weather & forecast
  const tempVal = weather?.temperature != null ? weather.temperature : 'N/A';
  const humidityVal = weather?.humidity != null ? weather.humidity : 'N/A';
  const rainfallVal = weather?.rainfall != null ? weather.rainfall : 'N/A';
  const windSpeedDisplay = weather?.windSpeed != null ? `${weather.windSpeed} km/h` : 'N/A';
  
  const forecastList = Array.isArray(weather?.forecast) ? weather.forecast : [];

  // AI Prediction
  const modelName = ai?.modelName || 'XGBoost Crop Stress Classification';
  const predictionStatus = ai?.status || health?.status || 'Unavailable';
  const statusMeta = getReportStatusMeta(predictionStatus);
  const stressCategory = ai?.stressType || ai?.stressCategory || 'Unavailable';
  const confidenceDisplay = ai?.confidence != null ? `${Number(ai.confidence).toFixed(2)}%` : 'N/A';
  const riskLevel = ai?.riskLevel || 'Unavailable';
  const affectedAreaDisplay = ai?.affectedAreaPercentage != null ? `${ai.affectedAreaPercentage}%` : 'N/A';
  const diagnosticSummary = ai?.diagnosticSummary || 'Telemetry and prediction summary pending live analysis.';
  const reportDate = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

  // Print via browser print dialog
  const handlePrint = () => {
    window.print();
  };

  // Direct file download of self-contained audit report HTML
  const handleDownloadFile = () => {
    const reportHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Agri Geo AI - Paddy Crop Health Report - ${farmName}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background: #f8fafc; color: #0f172a; padding: 24px; line-height: 1.5; }
    .container { max-width: 850px; margin: 0 auto; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 16px; padding: 32px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 22px; font-weight: 800; color: #065f46; letter-spacing: -0.5px; }
    .subtitle { font-size: 13px; color: #64748b; margin-top: 4px; }
    .meta { text-align: right; font-size: 12px; color: #64748b; }
    .meta-strong { font-weight: 700; color: #0f172a; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px; }
    .grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; margin-bottom: 20px; }
    .grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 20px; }
    .grid-5 { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin-top: 8px; }
    .card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; font-size: 12px; margin-bottom: 20px; }
    .card-title { font-size: 11px; font-weight: 700; text-transform: uppercase; color: #475569; margin-bottom: 8px; letter-spacing: 0.5px; }
    .badge { display: inline-block; padding: 4px 10px; border-radius: 9999px; font-weight: 700; font-size: 11px; }
    .badge-alert { background: #fee2e2; color: #991b1b; border: 1px solid #fecaca; }
    .badge-stress { background: #ffedd5; color: #9a3412; border: 1px solid #fed7aa; }
    .badge-moderate { background: #fef3c7; color: #92400e; border: 1px solid #fde68a; }
    .badge-success { background: #d1fae5; color: #065f46; border: 1px solid #a7f3d0; }
    .badge-neutral { background: #f1f5f9; color: #334155; border: 1px solid #cbd5e1; }
    .badge-info { background: #e0f2fe; color: #0369a1; border: 1px solid #bae6fd; }
    .index-val { font-size: 22px; font-weight: 800; margin: 4px 0; }
    .rec-item { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 14px; margin-bottom: 8px; display: flex; justify-content: space-between; align-items: flex-start; }
    .footer { border-top: 1px solid #e2e8f0; padding-top: 16px; margin-top: 24px; display: flex; justify-content: space-between; font-size: 11px; color: #64748b; }
    @media print {
      body { background: #fff; padding: 0; }
      .container { border: none; box-shadow: none; padding: 0; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div>
        <div class="title">Agri Geo AI • Crop Health & Stress Audit Report</div>
        <div class="subtitle">Multispectral Sentinel-2 Satellite & XGBoost AI Diagnostics</div>
      </div>
      <div class="meta">
        <div>Date: <span class="meta-strong">${reportDate}</span></div>
        <div>System ID: <span class="meta-strong">AGRI-GEO-${Date.now().toString().slice(-6)}</span></div>
        <div style="margin-top:4px;">Status: <span class="badge ${statusMeta.htmlClass}">${predictionStatus}</span></div>
      </div>
    </div>

    <!-- Farm & Location Details -->
    <div class="grid-2">
      <div class="card" style="margin-bottom:0;">
        <div class="card-title">1. Farm Information</div>
        <div style="font-size: 14px; font-weight: 700; color: #0f172a;">${farmerName}</div>
        <div style="color: #475569;">Email: ${farmerEmail}</div>
        <div style="color: #475569;">Phone: ${farmerPhone}</div>
        <div style="margin-top: 8px; font-weight: 600; color: #0f172a;">Farm: ${farmName} (${fieldSizeAcres} Acres)</div>
        <div style="color: #475569;">Crop Name: <strong>${cropType}</strong></div>
        <div style="color: #475569;">Growth Stage: <strong>${cropStage}</strong></div>
      </div>

      <div class="card" style="margin-bottom:0;">
        <div class="card-title">2. Location Details</div>
        <div style="font-size: 13px; font-weight: 700; color: #0f172a;">${address}</div>
        <div style="margin-top: 6px; color: #475569;">Latitude: <strong>${lat}° N</strong></div>
        <div style="color: #475569;">Longitude: <strong>${lng}° E</strong></div>
        <div style="color: #475569;">Postal Pincode: <strong>${pincode}</strong></div>
        <div style="margin-top: 8px; color: #065f46; font-weight: 600;">Data Quality: ${analysisQuality}</div>
      </div>
    </div>

    <!-- Satellite Analysis -->
    <div class="card" style="margin-top: 16px;">
      <div class="card-title">3. Satellite Analysis (Sentinel-2 L2A Multispectral)</div>
      <div style="display:flex; justify-content:space-between; margin-bottom:12px; font-size:11px; color:#475569;">
        <div>Data Source: <strong>${satelliteSource}</strong></div>
        <div>Cloud Cover: <strong>${cloudCoverDisplay}</strong></div>
        <div>Quality: <strong>${analysisQuality}</strong></div>
      </div>

      <div class="grid-3" style="margin-bottom: 12px;">
        <div style="text-align: center; padding: 12px; background: #fff; border: 1px solid #e2e8f0; border-radius: 8px;">
          <div style="font-size: 11px; color: #64748b; font-weight: 600;">NDVI Index</div>
          <div class="index-val" style="color: #059669;">${ndviVal}</div>
          <div style="font-size: 10px; color: #64748b;">${health?.ndviStatus || 'Vegetation Canopy'}</div>
        </div>
        <div style="text-align: center; padding: 12px; background: #fff; border: 1px solid #e2e8f0; border-radius: 8px;">
          <div style="font-size: 11px; color: #64748b; font-weight: 600;">NDWI Index</div>
          <div class="index-val" style="color: #0284c7;">${ndwiVal}</div>
          <div style="font-size: 10px; color: #64748b;">${health?.ndwiStatus || 'Canopy Hydration'}</div>
        </div>
        <div style="text-align: center; padding: 12px; background: #fff; border: 1px solid #e2e8f0; border-radius: 8px;">
          <div style="font-size: 11px; color: #64748b; font-weight: 600;">EVI Index</div>
          <div class="index-val" style="color: #0d9488;">${eviVal}</div>
          <div style="font-size: 10px; color: #64748b;">${health?.eviStatus || 'Biomass Density'}</div>
        </div>
      </div>
      <div style="font-size: 12px; color: #0f172a; font-weight: 600; padding-top: 8px; border-top: 1px solid #e2e8f0;">
        Affected Plot Canopy Area: <strong style="color: #d97706;">${affectedAreaDisplay}</strong>
      </div>
    </div>

    <!-- AI Prediction -->
    <div class="card" style="border-left: 4px solid #059669;">
      <div class="card-title">4. AI Prediction (${modelName})</div>
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
        <div>
          <span style="font-size: 15px; font-weight: 700; color: #0f172a;">${stressCategory}</span>
          <div style="font-size: 12px; color: #475569;">Classification: <strong>${predictionStatus}</strong></div>
        </div>
        <div>
          <span class="badge badge-info" style="margin-right: 6px;">Confidence: ${confidenceDisplay}</span>
          <span class="badge ${statusMeta.htmlClass}">Risk: ${riskLevel}</span>
        </div>
      </div>
      <p style="font-size: 12px; color: #475569; margin-top: 8px; line-height: 1.6;">${diagnosticSummary}</p>
    </div>

    <!-- Weather & Forecast -->
    <div class="card">
      <div class="card-title">5. Weather & Microclimate Forecast</div>
      <div class="grid-4" style="margin-bottom: 12px;">
        <div>Temperature: <strong>${tempVal}°C</strong></div>
        <div>Humidity: <strong>${humidityVal}%</strong></div>
        <div>Rainfall: <strong>${rainfallVal} mm</strong></div>
        <div>Wind Speed: <strong>${windSpeedDisplay}</strong></div>
      </div>

      <div style="font-size: 11px; font-weight: 700; color: #64748b; margin-top: 6px; text-transform: uppercase;">5-Day Forecast</div>
      <div class="grid-5">
        ${forecastList.map(f => `
          <div style="text-align:center; background:#fff; border:1px solid #e2e8f0; padding:8px 4px; border-radius:8px;">
            <div style="font-weight:700; color:#0f172a; font-size:11px;">${f.day}</div>
            <div style="font-size:13px; font-weight:800; color:#d97706; margin:2px 0;">${f.temp}°C</div>
            <div style="font-size:10px; color:#64748b;">${f.humidity}% Hum</div>
            <div style="font-size:9px; color:#059669; font-weight:600;">Rain: ${f.rainProb || '0%'}</div>
          </div>
        `).join('')}
      </div>
    </div>

    <!-- AI Recommendations -->
    <div style="margin-bottom: 20px;">
      <div class="card-title" style="margin-bottom: 8px;">6. Prescribed AI Agronomic Recommendations</div>
      ${recommendations.map((rec) => `
        <div class="rec-item">
          <div>
            <div style="font-weight: 700; color: #0f172a; font-size: 12px;">${rec.title}</div>
            <div style="color: #64748b; font-size: 11px; margin-top: 2px;">${rec.description}</div>
            <div style="color: #059669; font-size: 10px; margin-top: 4px; font-weight: 600;">Category: ${rec.category || 'Crop Health'} • Priority: ${rec.priority || 'High'}</div>
          </div>
          <span class="badge badge-info" style="font-size: 10px; white-space: nowrap;">${rec.timeframe || 'Immediate'}</span>
        </div>
      `).join('')}
    </div>

    <div class="footer">
      <div>Generated by Agri Geo AI • Autonomous Paddy Crop Health System</div>
      <div>Verified for Academic & Agronomic Review</div>
    </div>
  </div>
</body>
</html>`;

    const blob = new Blob([reportHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Agri_Geo_AI_Crop_Health_Report_${farmName.replace(/[^a-zA-Z0-9]/g, '_')}_${new Date().toISOString().slice(0, 10)}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 flex items-start justify-center p-3 sm:p-6 bg-slate-900/70 backdrop-blur-sm overflow-y-auto print:static print:inset-auto print:block print:overflow-visible print:p-0 print:bg-white"
    >
      <div className="relative w-full max-w-3xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden my-4 print:border-none print:shadow-none print:my-0 print:max-w-full">
        
        {/* Header Actions - Hidden during Print */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
              <Sprout className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Crop Health & Diagnostic Report
              </h3>
              <p className="text-[11px] text-slate-500">
                Live Sentinel-2 & XGBoost Field Analysis
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Download Button */}
            <button
              onClick={handleDownloadFile}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-sm transition-all cursor-pointer"
              title="Download standalone report file"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Report</span>
            </button>

            {/* Print / Save PDF Button */}
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs border border-slate-300 shadow-sm transition-all cursor-pointer"
              title="Print or Save as PDF"
            >
              <Printer className="w-3.5 h-3.5 text-emerald-600" />
              <span>Print / Save PDF</span>
            </button>
            
            {/* Explicit Exit Report Button */}
            <button
              onClick={handleExit}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 hover:text-red-800 font-semibold text-xs border border-red-200 shadow-sm transition-all cursor-pointer"
              title="Exit report and return to dashboard"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Exit Report</span>
            </button>
          </div>
        </div>

        {/* Printable Report Body */}
        <div id="printable-report" className="p-6 sm:p-8 space-y-6 bg-white text-slate-900 print:p-0 print:space-y-4">
          
          {/* Report Title */}
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-emerald-800">
                Paddy Crop Health & Stress Audit Report
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Multispectral Sentinel-2 Satellite & XGBoost AI Crop Diagnostics
              </p>
            </div>
            <div className="text-right text-xs text-slate-500">
              <p className="font-semibold text-slate-900">Date: {reportDate}</p>
              <p>System ID: AGRI-GEO-2026</p>
              <span className={`inline-block mt-1 px-2.5 py-0.5 rounded text-[10px] font-bold ${statusMeta.badgeClass}`}>
                {predictionStatus}
              </span>
            </div>
          </div>

          {/* Section 1 & 2: Farmer, Farm & Location Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
            <div className="space-y-1">
              <p className="text-slate-500 uppercase font-semibold text-[10px] flex items-center gap-1">
                <Sprout className="w-3.5 h-3.5 text-emerald-600" /> 1. Farm Information
              </p>
              <p className="font-bold text-slate-900 text-sm">{farmerName}</p>
              <p className="text-slate-600">{farmerEmail} • {farmerPhone}</p>
              <div className="pt-2 space-y-0.5">
                <p className="font-semibold text-slate-900">Farm: {farmName}</p>
                <p className="text-slate-600">Acreage: <strong>{fieldSizeAcres} Acres</strong></p>
                <p className="text-slate-600">Crop Name: <strong>{cropType}</strong></p>
                <p className="text-slate-600">Growth Stage: <strong>{cropStage}</strong></p>
              </div>
            </div>

            <div className="space-y-1 sm:border-l sm:border-slate-200 sm:pl-4">
              <p className="text-slate-500 uppercase font-semibold text-[10px] flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-emerald-600" /> 2. Location Details
              </p>
              <p className="font-bold text-slate-900">{address}</p>
              <p className="text-slate-600">Latitude: <strong className="text-slate-900">{lat}° N</strong></p>
              <p className="text-slate-600">Longitude: <strong className="text-slate-900">{lng}° E</strong></p>
              <p className="text-slate-600">Postal Code: <strong className="text-slate-900">{pincode}</strong></p>
              <div className="pt-2 text-[11px] text-emerald-700 flex items-center gap-1">
                <Satellite className="w-3 h-3" /> Satellite Quality: <strong>{analysisQuality}</strong>
              </div>
            </div>
          </div>

          {/* Section 3: Satellite Analysis */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs uppercase tracking-wider font-bold text-slate-700 flex items-center gap-1.5">
                <Satellite className="w-4 h-4 text-emerald-600" />
                3. Satellite Analysis (Sentinel-2 L2A)
              </h4>
              <span className="text-[11px] text-slate-500">
                Cloud: <strong>{cloudCoverDisplay}</strong>
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center text-xs">
              <div className="p-3 rounded-xl bg-white border border-slate-200">
                <p className="text-slate-500 font-medium">NDVI Index</p>
                <p className="text-lg font-extrabold text-emerald-600">{ndviVal}</p>
                <p className="text-[10px] text-slate-500">{health?.ndviStatus || 'Vegetation State'}</p>
              </div>
              <div className="p-3 rounded-xl bg-white border border-slate-200">
                <p className="text-slate-500 font-medium">NDWI Index</p>
                <p className="text-lg font-extrabold text-sky-600">{ndwiVal}</p>
                <p className="text-[10px] text-slate-500">{health?.ndwiStatus || 'Canopy Hydration'}</p>
              </div>
              <div className="p-3 rounded-xl bg-white border border-slate-200">
                <p className="text-slate-500 font-medium">EVI Index</p>
                <p className="text-lg font-extrabold text-teal-600">{eviVal}</p>
                <p className="text-[10px] text-slate-500">{health?.eviStatus || 'Biomass Density'}</p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1 text-xs text-slate-700">
              <span>Source: <strong>{satelliteSource}</strong></span>
              <span>Affected Plot Canopy: <strong className="text-amber-700">{affectedAreaDisplay}</strong></span>
            </div>
          </div>

          {/* Section 4: AI Prediction */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-teal-600" />
                4. AI Prediction ({modelName})
              </span>
              <div className="flex items-center gap-1.5">
                <span className={`px-2.5 py-0.5 rounded font-bold ${statusMeta.badgeClass}`}>
                  {predictionStatus} ({confidenceDisplay}{confidenceDisplay !== 'N/A' ? ' Conf' : ''})
                </span>
                <span className="px-2 py-0.5 rounded font-semibold bg-amber-100 text-amber-800 text-[11px]">
                  {riskLevel}
                </span>
              </div>
            </div>
            <p className="text-slate-800 font-semibold">Stress Category: <span className={statusMeta.textClass}>{stressCategory}</span></p>
            <p className="text-slate-600 leading-relaxed text-[11px]">
              {diagnosticSummary}
            </p>
          </div>

          {/* Section 5: Weather & Forecast */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
            <h4 className="text-[11px] uppercase tracking-wider font-bold text-slate-700 flex items-center gap-1.5">
              <CloudSun className="w-4 h-4 text-amber-500" />
              5. Weather Telemetry & 5-Day Forecast
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              <div>Temperature: <strong className="text-slate-900">{tempVal}°C</strong></div>
              <div>Humidity: <strong className="text-slate-900">{humidityVal}%</strong></div>
              <div>Rainfall: <strong className="text-slate-900">{rainfallVal} mm</strong></div>
              <div>Wind Speed: <strong className="text-slate-900">{windSpeedDisplay}</strong></div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-slate-200">
              {forecastList.map((f, i) => (
                <div key={i} className="p-2 rounded-lg bg-white border border-slate-200 text-center space-y-0.5">
                  <p className="font-bold text-slate-800 text-[10px]">{f.day}</p>
                  <p className="font-extrabold text-amber-600 text-xs">{f.temp}°C</p>
                  <p className="text-[10px] text-slate-500">{f.humidity}% Hum</p>
                  <p className="text-[9px] text-emerald-700 font-semibold">Rain: {f.rainProb || '0%'}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Section 6: AI Recommendations */}
          <div className="space-y-2 text-xs">
            <h4 className="text-xs uppercase tracking-wider font-bold text-slate-700 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              6. Prescribed AI Agronomic Recommendations
            </h4>
            <div className="space-y-2">
              {recommendations.map((rec) => (
                <div key={rec.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between">
                  <div className="space-y-0.5">
                    <p className="font-bold text-slate-900">{rec.title}</p>
                    <p className="text-slate-600">{rec.description}</p>
                    <p className="text-[10px] text-emerald-700 font-medium">Category: {rec.category || 'Crop Health'} • Priority: {rec.priority || 'High'}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800 shrink-0">
                    {rec.timeframe}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Footer Signature */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-500">
            <p>Generated by Agri Geo AI Paddy Health System</p>
            <p>Verified for Academic & Agronomic Review</p>
          </div>

        </div>

        {/* Bottom Action Footer for Long Scroll - Hidden during Print */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between print:hidden">
          <p className="text-xs text-slate-500">
            Agri Geo AI Crop Intelligence Audit Report Preview
          </p>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadFile}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-sm transition-all cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Report</span>
            </button>

            <button
              onClick={handleExit}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 font-semibold text-xs border border-red-200 shadow-sm transition-all cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Exit Report</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
