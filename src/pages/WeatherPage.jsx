import React from 'react';
import { useApp } from '../context/AppContext';
import { CloudSun, Thermometer, Wind, Droplets, Sun, CloudRain } from 'lucide-react';

export default function WeatherPage() {
  const { currentFarm } = useApp();
  const weather = currentFarm?.weather;

  const forecast = Array.isArray(weather?.forecast) ? weather.forecast : [];

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-white border border-[#e2e7dc] space-y-5 shadow-agri">
        <div className="flex items-center justify-between border-b border-earth-100 pb-4">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <CloudSun className="w-6 h-6 text-amber-500" />
              Weather Telemetry &amp; Microclimate Monitoring
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Field meteorological sensors integrated with XGBoost crop stress prediction model.
            </p>
          </div>
        </div>

        {/* Current Weather Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-1">
          <div className="p-4 rounded-xl bg-earth-50 border border-earth-200/80 space-y-1">
            <span className="text-[10px] text-earth-700 uppercase font-bold flex items-center gap-1">
              <Thermometer className="w-3.5 h-3.5 text-amber-600" /> Temperature
            </span>
            <p className="text-2xl font-extrabold text-slate-900 tabular-nums">
              {weather?.temperature != null ? `${weather.temperature}°C` : 'Unavailable'}
            </p>
            <p className="text-[10px] text-slate-500">Optimum: 25 - 32°C</p>
          </div>

          <div className="p-4 rounded-xl bg-sky-50/60 border border-sky-200/80 space-y-1">
            <span className="text-[10px] text-sky-800 uppercase font-bold flex items-center gap-1">
              <Droplets className="w-3.5 h-3.5 text-sky-600" /> Humidity
            </span>
            <p className="text-2xl font-extrabold text-slate-900 tabular-nums">
              {weather?.humidity != null ? `${weather.humidity}%` : 'Unavailable'}
            </p>
            <p className="text-[10px] text-slate-500">Relative Humidity</p>
          </div>

          <div className="p-4 rounded-xl bg-paddy-50/60 border border-paddy-200/80 space-y-1">
            <span className="text-[10px] text-paddy-800 uppercase font-bold flex items-center gap-1">
              <CloudRain className="w-3.5 h-3.5 text-paddy-600" /> Precipitation
            </span>
            <p className="text-2xl font-extrabold text-slate-900 tabular-nums">
              {weather?.rainfall != null ? `${weather.rainfall} mm` : 'Unavailable'}
            </p>
            <p className="text-[10px] text-slate-500">Accumulated 24h Rain</p>
          </div>

          <div className="p-4 rounded-xl bg-earth-50 border border-earth-200/80 space-y-1">
            <span className="text-[10px] text-earth-700 uppercase font-bold flex items-center gap-1">
              <Wind className="w-3.5 h-3.5 text-teal-600" /> Wind Speed
            </span>
            <p className="text-2xl font-extrabold text-slate-900 tabular-nums">
              {weather?.windSpeed != null ? `${weather.windSpeed} km/h` : 'Unavailable'}
            </p>
            <p className="text-[10px] text-slate-500">Anemometer Velocity</p>
          </div>
        </div>
      </div>

      {/* 5-Day Forecast Grid */}
      <div className="p-6 rounded-2xl bg-white border border-[#e2e7dc] space-y-4 shadow-agri">
        <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
          <Sun className="w-5 h-5 text-amber-500" />
          5-Day Microclimate Forecast &amp; Agronomic Advisory
        </h3>

        {forecast.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {forecast.map((day, idx) => (
              <div key={idx} className="p-3.5 rounded-xl bg-earth-50/70 border border-earth-200/80 text-center space-y-1.5 text-xs">
                <p className="font-bold text-slate-800">{day.day}</p>
                <p className="text-xl font-extrabold text-amber-600 tabular-nums">{day.temp}°C</p>
                <p className="text-slate-500 text-[10px]">{day.humidity}% Humidity</p>
                <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-paddy-100 text-paddy-800 border border-paddy-200">
                  Rain: {day.rainProb}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500 bg-earth-50 border border-earth-200 rounded-xl p-4">
            5-day forecast unavailable. Click Refresh Telemetry in Satellite Crop Analysis to fetch live Open-Meteo weather telemetry.
          </p>
        )}
      </div>
    </div>
  );
}
