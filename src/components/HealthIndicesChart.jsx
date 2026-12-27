import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { INDEX_THRESHOLDS } from '../data/mockData';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  ReferenceLine
} from 'recharts';
import { Activity, Droplets, Leaf, Info, RefreshCw, BarChart2 } from 'lucide-react';

export default function HealthIndicesChart() {
  const { currentFarm } = useApp();
  const [activeChart, setActiveChart] = useState('all'); // 'all' | 'ndvi' | 'ndwi' | 'evi'

  const rawTrend = currentFarm?.trendData || [];
  const data = rawTrend.map((point, idx) => ({
    ...point,
    pointIndex: idx + 1,
  }));

  const displayedValues = [];
  for (const pt of data) {
    if (activeChart === 'all') {
      for (const k of ['ndvi', 'ndwi', 'evi', 'baselineNDVI']) {
        if (typeof pt?.[k] === 'number' && Number.isFinite(pt[k])) {
          displayedValues.push(pt[k]);
        }
      }
    } else if (typeof pt?.[activeChart] === 'number' && Number.isFinite(pt[activeChart])) {
      displayedValues.push(pt[activeChart]);
    }
  }
  const minVal = displayedValues.length > 0 ? Math.min(...displayedValues) : 0;
  const yMin = minVal < 0 ? Math.max(-1, Math.floor((minVal - 0.05) * 10) / 10) : 0;
  const yDomain = [yMin, 1];

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-xl text-xs space-y-1.5 backdrop-blur-md">
          <p className="font-bold text-slate-800 border-b border-slate-100 pb-1">Multispectral Index Values</p>
          {payload.map((entry, index) => (
            <div key={`item-${index}`} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-slate-600">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
                {entry.name}:
              </span>
              <strong className="text-slate-900">{entry.value}</strong>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[#e2e7dc] shadow-agri space-y-5">
      
      {/* Chart Header & Control Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-earth-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-paddy-600" />
            <h3 className="text-base font-extrabold text-slate-900">Multispectral Satellite Index Trends</h3>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Temporal NDVI, NDWI &amp; EVI vegetation indices tracked across observations
          </p>
        </div>

        {/* Tab Buttons */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-earth-50 rounded-xl border border-earth-200 text-xs">
          <button
            onClick={() => setActiveChart('all')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
              activeChart === 'all'
                ? 'bg-[#14532d] text-white shadow-sm font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Combined View
          </button>
          <button
            onClick={() => setActiveChart('ndvi')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
              activeChart === 'ndvi'
                ? 'bg-paddy-600 text-white shadow-sm font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            NDVI
          </button>
          <button
            onClick={() => setActiveChart('ndwi')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
              activeChart === 'ndwi'
                ? 'bg-sky-600 text-white shadow-sm font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            NDWI
          </button>
          <button
            onClick={() => setActiveChart('evi')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
              activeChart === 'evi'
                ? 'bg-teal-600 text-white shadow-sm font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            EVI
          </button>
        </div>
      </div>

      {/* Index Summary Pills */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3.5 rounded-xl bg-paddy-50/70 border border-paddy-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Leaf className="w-4 h-4 text-paddy-600" />
            <div>
              <p className="text-[10px] text-slate-500 uppercase font-bold">NDVI (Canopy Health)</p>
              <p className="text-sm font-extrabold text-paddy-800 tabular-nums">{currentFarm?.cropHealth?.ndvi ?? '—'}</p>
            </div>
          </div>
          <span className="text-[10px] text-paddy-700 font-semibold">Healthy: &ge; {INDEX_THRESHOLDS.NDVI.healthyMin}</span>
        </div>

        <div className="p-3.5 rounded-xl bg-sky-50/70 border border-sky-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Droplets className="w-4 h-4 text-sky-600" />
            <div>
              <p className="text-[10px] text-slate-500 uppercase font-bold">NDWI (Water Content)</p>
              <p className="text-sm font-extrabold text-sky-800 tabular-nums">{currentFarm?.cropHealth?.ndwi ?? '—'}</p>
            </div>
          </div>
          <span className="text-[10px] text-sky-700 font-semibold">Healthy: &ge; {INDEX_THRESHOLDS.NDWI.healthyMin}</span>
        </div>

        <div className="p-3.5 rounded-xl bg-earth-50 border border-earth-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BarChart2 className="w-4 h-4 text-teal-600" />
            <div>
              <p className="text-[10px] text-slate-500 uppercase font-bold">EVI (Biomass Density)</p>
              <p className="text-sm font-extrabold text-teal-800 tabular-nums">{currentFarm?.cropHealth?.evi ?? '—'}</p>
            </div>
          </div>
          <span className="text-[10px] text-teal-700 font-semibold">Healthy: &ge; {INDEX_THRESHOLDS.EVI.healthyMin}</span>
        </div>
      </div>

      {/* Recharts Render Area */}
      <div className="h-72 w-full pt-2">
        <ResponsiveContainer width="100%" height="100%">
          {activeChart === 'all' ? (
            <LineChart data={data} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.8} />
              <XAxis dataKey="pointIndex" tick={false} tickLine={false} height={10} stroke="#64748b" />
              <YAxis domain={yDomain} stroke="#64748b" fontSize={11} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
              {yMin < 0 && <ReferenceLine y={0} stroke="#cbd5e1" strokeDasharray="2 2" />}
              <ReferenceLine y={INDEX_THRESHOLDS.NDVI.healthyMin} label={{ value: `Healthy Threshold (${INDEX_THRESHOLDS.NDVI.healthyMin})`, fill: '#16a34a', fontSize: 10 }} stroke="#16a34a" strokeDasharray="4 4" />
              <Line type="monotone" dataKey="ndvi" name="NDVI (Crop Health)" stroke="#16a34a" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 7 }} />
              <Line type="monotone" dataKey="ndwi" name="NDWI (Water Stress)" stroke="#0284c7" strokeWidth={2.5} dot={{ r: 4 }} />
              <Line type="monotone" dataKey="evi" name="EVI (Biomass Index)" stroke="#0d9488" strokeWidth={2} strokeDasharray="3 3" dot={{ r: 3 }} />
              <Line type="monotone" dataKey="baselineNDVI" name="Ideal Target Benchmark" stroke="#94a3b8" strokeWidth={1.5} strokeDasharray="5 5" dot={false} />
            </LineChart>
          ) : (
            <AreaChart data={data} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorNdvi" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#16a34a" stopOpacity={0.4}/>
                  <stop offset="95%" stopColor="#16a34a" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorNdwi" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0284c7" stopOpacity={0.4}/>
                  <stop offset="95%" stopColor="#0284c7" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorEvi" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0d9488" stopOpacity={0.4}/>
                  <stop offset="95%" stopColor="#0d9488" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.8} />
              <XAxis dataKey="pointIndex" tick={false} tickLine={false} height={10} stroke="#64748b" />
              <YAxis domain={yDomain} stroke="#64748b" fontSize={11} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
              {yMin < 0 && <ReferenceLine y={0} stroke="#cbd5e1" strokeDasharray="2 2" />}
              {activeChart === 'ndvi' && (
                <Area type="monotone" dataKey="ndvi" name="NDVI (Vegetation Index)" stroke="#16a34a" fillOpacity={1} fill="url(#colorNdvi)" strokeWidth={3} />
              )}
              {activeChart === 'ndwi' && (
                <Area type="monotone" dataKey="ndwi" name="NDWI (Water Index)" stroke="#0284c7" fillOpacity={1} fill="url(#colorNdwi)" strokeWidth={3} />
              )}
              {activeChart === 'evi' && (
                <Area type="monotone" dataKey="evi" name="EVI (Enhanced Index)" stroke="#0d9488" fillOpacity={1} fill="url(#colorEvi)" strokeWidth={3} />
              )}
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-100">
        <div className="flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5 text-slate-400" />
          <span>NDVI &ge; {INDEX_THRESHOLDS.NDVI.healthyMin} = Healthy Canopy | NDWI &lt; {INDEX_THRESHOLDS.NDWI.healthyMin} = Moisture Deficit</span>
        </div>
        <span>Data Source: Sentinel-2 Multispectral 10m Ground Resolution</span>
      </div>

    </div>
  );
}
