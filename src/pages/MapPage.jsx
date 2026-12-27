import React from 'react';
import { useApp } from '../context/AppContext';
import FarmHealthMap from '../components/FarmHealthMap';
import { MapPin } from 'lucide-react';

export default function MapPage() {
  const { currentFarm } = useApp();
  const farm = currentFarm;

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-white border border-[#e2e7dc] space-y-4 shadow-agri">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-earth-100 pb-3">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-paddy-600" />
              Farm Field Spatial Boundary &amp; NDVI Map
            </h2>
            <p className="text-xs text-slate-500">
              Sentinel-2 monitoring footprint for {farm?.farmName || 'Paddy Field'} ({farm?.location?.address || 'Selected Location'}).
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="px-3 py-1.5 rounded-xl bg-earth-50 text-earth-800 border border-earth-200 font-mono font-semibold">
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
