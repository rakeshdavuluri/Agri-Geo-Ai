import React from 'react';
import { useApp } from '../context/AppContext';
import { CloudSun, Thermometer, Wind, Droplets, Sun, CloudRain } from 'lucide-react';

export default function WeatherPage() {
  const { currentFarm } = useApp();
  const weather = currentFarm?.weather;

  const currTemp = weather?.temperature ?? 24.3;
  const currHum = weather?.humidity ?? 86;

  const defaultForecast = [
    { day: 'Today', temp: currTemp, humidity: currHum, rainProb: '0%' },
    { day: 'Tomorrow', temp: Math.round((currTemp - 0.2) * 10) / 10, humidity: Math.min(95, currHum + 15), rainProb: '0%' },
    { day: 'Wed', temp: Math.round((currTemp - 0.8) * 10) / 10, humidity: Math.min(95, currHum + 25), rainProb: '17%' },
    { day: 'Thu', temp: Math.round((currTemp - 2.1) * 10) / 10, humidity: Math.min(95, currHum + 24), rainProb: '29%' },
    { day: 'Fri', temp: Math.round((currTemp - 1.7) * 10) / 10, humidity: Math.min(95, currHum + 28), rainProb: '39%' }
  ];

  const forecast = weather?.forecast && weather.forecast.length > 0 ? weather.forecast : defaultForecast;

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-white border border-slate-200 space-y-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <CloudSun className="w-6 h-6 text-amber-500" />
              Weather Telemetry & Microclimate Monitoring
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Field meteorological sensors integrated with XGBoost crop stress prediction model.
            </p>
          </div>

        </div>

        {/* Current Weather Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="text-[10px] text-slate-500 uppercase font-semibold flex items-center gap-1">
              <Thermometer className="w-3.5 h-3.5 text-amber-600" /> Temperature
            </span>
            <p className="text-2xl font-extrabold text-slate-900">{weather?.temperature ?? 24.3}°C</p>
            <p className="text-[10px] text-slate-500">Optimum: 25 - 32°C</p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="text-[10px] text-slate-500 uppercase font-semibold flex items-center gap-1">
              <Droplets className="w-3.5 h-3.5 text-sky-600" /> Humidity
            </span>
            <p className="text-2xl font-extrabold text-slate-900">{weather?.humidity ?? 86}%</p>
            <p className="text-[10px] text-slate-500">Relative Humidity</p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="text-[10px] text-slate-500 uppercase font-semibold flex items-center gap-1">
              <CloudRain className="w-3.5 h-3.5 text-emerald-600" /> Precipitation
            </span>
            <p className="text-2xl font-extrabold text-slate-900">{weather?.rainfall ?? 0} mm</p>
            <p className="text-[10px] text-slate-500">Accumulated 24h Rain</p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="text-[10px] text-slate-500 uppercase font-semibold flex items-center gap-1">
              <Wind className="w-3.5 h-3.5 text-teal-600" /> Wind Speed
            </span>
            <p className="text-2xl font-extrabold text-slate-900">{weather?.windSpeed ?? 4.9} km/h</p>
            <p className="text-[10px] text-slate-500">Anemometer Velocity</p>
          </div>
        </div>
      </div>

      {/* 5-Day Forecast Grid */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200 space-y-4 shadow-sm">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Sun className="w-5 h-5 text-amber-500" />
          5-Day Microclimate Forecast & Agronomic Advisory
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {forecast.map((day, idx) => (
            <div key={idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-1.5 text-xs">
              <p className="font-bold text-slate-700">{day.day}</p>
              <p className="text-xl font-extrabold text-amber-600">{day.temp}°C</p>
              <p className="text-slate-500 text-[10px]">{day.humidity}% Humidity</p>
              <span className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                Rain: {day.rainProb}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
