import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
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

  const data = currentFarm?.trendData || [];

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-xl text-xs space-y-1.5 backdrop-blur-md">
          <p className="font-bold text-slate-800 border-b border-slate-100 pb-1">{label}</p>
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
    <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-5">
      
      {/* Chart Header & Control Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-emerald-600" />
            <h3 className="text-base font-bold text-slate-900">Multispectral Satellite Index Trends</h3>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Temporal NDVI, NDWI & EVI vegetation indices tracked over crop lifecycle
          </p>
        </div>

        {/* Tab Buttons */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200 text-xs">
          <button
            onClick={() => setActiveChart('all')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
              activeChart === 'all'
                ? 'bg-emerald-600 text-white shadow-sm font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Combined View
          </button>
          <button
            onClick={() => setActiveChart('ndvi')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
              activeChart === 'ndvi'
                ? 'bg-emerald-600 text-white shadow-sm font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            NDVI
          </button>
          <button
            onClick={() => setActiveChart('ndwi')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
              activeChart === 'ndwi'
                ? 'bg-sky-600 text-white shadow-sm font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            NDWI
          </button>
          <button
            onClick={() => setActiveChart('evi')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
              activeChart === 'evi'
                ? 'bg-teal-600 text-white shadow-sm font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            EVI
          </button>
        </div>
      </div>

      {/* Index Summary Pills */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Leaf className="w-4 h-4 text-emerald-600" />
            <div>
              <p className="text-[10px] text-slate-500 uppercase font-semibold">NDVI (Canopy Health)</p>
              <p className="text-sm font-bold text-emerald-700">{currentFarm?.cropHealth?.ndvi}</p>
            </div>
          </div>
          <span className="text-[10px] text-slate-500 font-medium">Norm: 0.2 - 0.85</span>
        </div>

        <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Droplets className="w-4 h-4 text-sky-600" />
            <div>
              <p className="text-[10px] text-slate-500 uppercase font-semibold">NDWI (Water Content)</p>
              <p className="text-sm font-bold text-sky-700">{currentFarm?.cropHealth?.ndwi}</p>
            </div>
          </div>
          <span className="text-[10px] text-slate-500 font-medium">Norm: 0.3 - 0.7</span>
        </div>

        <div className="p-3 rounded-xl bg-teal-50/70 border border-teal-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart2 className="w-4 h-4 text-teal-600" />
            <div>
              <p className="text-[10px] text-slate-500 uppercase font-semibold">EVI (Biomass Density)</p>
              <p className="text-sm font-bold text-teal-700">{currentFarm?.cropHealth?.evi}</p>
            </div>
          </div>
          <span className="text-[10px] text-slate-500 font-medium">Norm: 0.2 - 0.75</span>
        </div>
      </div>

      {/* Recharts Render Area */}
      <div className="h-72 w-full pt-2">
        <ResponsiveContainer width="100%" height="100%">
          {activeChart === 'all' ? (
            <LineChart data={data} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.8} />
              <XAxis dataKey="day" stroke="#64748b" fontSize={11} />
              <YAxis domain={[0, 1]} stroke="#64748b" fontSize={11} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
              <ReferenceLine y={0.75} label={{ value: 'Healthy Threshold (0.75)', fill: '#16a34a', fontSize: 10 }} stroke="#16a34a" strokeDasharray="4 4" />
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
              <XAxis dataKey="day" stroke="#64748b" fontSize={11} />
              <YAxis domain={[0, 1]} stroke="#64748b" fontSize={11} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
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
          <span>NDVI &gt; 0.7 = Vigorous Canopy | NDWI &lt; 0.4 = Moisture Deficit</span>
        </div>
        <span>Data Source: Sentinel-2 Multispectral 10m Ground Resolution</span>
      </div>

    </div>
  );
}
