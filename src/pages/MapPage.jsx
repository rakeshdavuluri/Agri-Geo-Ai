import React from 'react';
import { useApp } from '../context/AppContext';
import FarmHealthMap from '../components/FarmHealthMap';
import { MapPin } from 'lucide-react';

export default function MapPage() {
  const { currentFarm } = useApp();
  const farm = currentFarm;

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-emerald-400" />
              Farm Field Spatial Boundary & NDVI Heatmap
            </h2>
            <p className="text-xs text-slate-400">
              Sentinel-2 spatial reflectance overlay for {farm?.farmName || 'Paddy Field'} ({farm?.location?.address || 'Selected Location'}).
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="px-3 py-1 rounded-lg bg-slate-800 text-slate-300 border border-slate-700">
              Lat: {farm?.location?.lat || 18.4386}, Lng: {farm?.location?.lng || 79.1288}
            </span>
          </div>
        </div>

        <FarmHealthMap
          lat={farm?.location?.lat || 18.4386}
          lng={farm?.location?.lng || 79.1288}
          interactive={false}
          farmName={farm?.farmName || 'Paddy Field'}
          status={farm?.cropHealth?.status || 'Healthy'}
          ndvi={farm?.cropHealth?.ndvi}
        />
      </div>
    </div>
  );
}
