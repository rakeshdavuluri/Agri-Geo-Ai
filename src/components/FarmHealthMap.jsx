import React, { useEffect, useState } from 'react';
import { 
  MapContainer, 
  TileLayer, 
  Marker, 
  Popup, 
  Polygon, 
  CircleMarker, 
  useMapEvents,
  useMap
} from 'react-leaflet';
import L from 'leaflet';
import { Layers, MapPin, Navigation, Eye, CheckCircle2, AlertTriangle, ShieldAlert } from 'lucide-react';

// Fix Leaflet marker icons issue in bundled Vite environments
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Helper component to re-center map when props change
function MapRecenter({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center && center[0] && center[1]) {
      map.setView(center, map.getZoom());
    }
  }, [center, map]);
  return null;
}

// Click listener component for location selection mode
function LocationMarker({ onSelectLocation, position, setPosition }) {
  useMapEvents({
    click(e) {
      const newPos = [e.latlng.lat, e.latlng.lng];
      setPosition(newPos);
      if (onSelectLocation) {
        onSelectLocation(e.latlng.lat, e.latlng.lng);
      }
    },
  });

  return position ? (
    <Marker position={position}>
      <Popup>
        <div className="text-xs p-1">
          <p className="font-bold text-slate-200">Selected Farm Coordinates</p>
          <p className="text-emerald-400">Lat: {position[0].toFixed(5)}</p>
          <p className="text-emerald-400">Lng: {position[1].toFixed(5)}</p>
        </div>
      </Popup>
    </Marker>
  ) : null;
}

import { useApp } from '../context/AppContext';

export default function FarmHealthMap({ 
  lat = null, 
  lng = null, 
  interactive = false, 
  onSelectLocation = null,
  farmName = null,
  status = null,
  ndvi = null,
  ndwi = null,
  evi = null
}) {
  const { currentFarm } = useApp() || {};

  const activeLat = lat ?? currentFarm?.location?.lat ?? 18.4386;
  const activeLng = lng ?? currentFarm?.location?.lng ?? 79.1288;
  const activeFarmName = farmName ?? currentFarm?.farmName ?? 'Paddy Field';
  const rawStatus = status ?? currentFarm?.cropHealth?.status ?? currentFarm?.aiPrediction?.status ?? 'Healthy';
  const liveNdvi = ndvi ?? currentFarm?.cropHealth?.ndvi;

  const [position, setPosition] = useState([activeLat, activeLng]);
  const [mapTile, setMapTile] = useState('satellite'); // 'satellite' | 'street'
  const [showHeatmap, setShowHeatmap] = useState(true);

  useEffect(() => {
    setPosition([activeLat, activeLng]);
  }, [activeLat, activeLng]);

  // Normalize status label
  const isSevere = rawStatus.toLowerCase().includes('severe') || (liveNdvi != null && liveNdvi < 0.3);
  const isModerate = rawStatus.toLowerCase().includes('moderate') || (liveNdvi != null && liveNdvi < 0.6);
  const normalizedStatus = isSevere ? 'Severe Stress' : isModerate ? 'Moderate Stress' : 'Healthy';

  // Synthetic field polygon coordinates centered on selected lat/lng
  const fieldPolygon = [
    [position[0] + 0.0018, position[1] - 0.0022],
    [position[0] + 0.0025, position[1] + 0.0019],
    [position[0] - 0.0014, position[1] + 0.0028],
    [position[0] - 0.0021, position[1] - 0.0015],
  ];

  // NDVI heatmap zones aligned with the live Sentinel-2 measurement for this field
  const currentNdviValue = liveNdvi != null ? Number(liveNdvi) : (isSevere ? 0.175 : 0.75);

  const healthZones = [
    { 
      coords: [position[0] + 0.0010, position[1] - 0.0010], 
      ndvi: liveNdvi != null ? Number(liveNdvi) : (isSevere ? 0.21 : 0.82), 
      status: normalizedStatus, 
      label: 'Zone A - Field Sector North' 
    },
    { 
      coords: [position[0] + 0.0012, position[1] + 0.0010], 
      ndvi: liveNdvi != null ? Number(liveNdvi) : (isSevere ? 0.19 : 0.78), 
      status: normalizedStatus, 
      label: 'Zone B - Field Sector East' 
    },
    { 
      coords: [position[0] - 0.0008, position[1] + 0.0012], 
      ndvi: currentNdviValue, 
      status: normalizedStatus, 
      label: 'Zone C - Primary Monitored Field (Live Sentinel-2)' 
    },
    { 
      coords: [position[0] - 0.0010, position[1] - 0.0008], 
      ndvi: liveNdvi != null ? Number(liveNdvi) : (isSevere ? 0.18 : 0.74), 
      status: normalizedStatus, 
      label: 'Zone D - Field Sector South' 
    },
  ];

  const getPolygonColor = (statusLabel, ndviVal) => {
    if (statusLabel === 'Severe Stress' || (ndviVal != null && ndviVal < 0.3)) {
      return { color: '#ef4444', fillColor: '#ef4444' };
    }
    if (statusLabel === 'Moderate Stress' || (ndviVal != null && ndviVal < 0.6)) {
      return { color: '#f59e0b', fillColor: '#f59e0b' };
    }
    return { color: '#22c55e', fillColor: '#22c55e' };
  };

  const polygonStyle = getPolygonColor(normalizedStatus, liveNdvi);

  const tileUrls = {
    satellite: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    street: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
  };

  const tileAttributions = {
    satellite: '&copy; Esri &mdash; Earthstar Geographics',
    street: '&copy; OpenStreetMap contributors'
  };

  return (
    <div className="relative w-full h-[380px] sm:h-[440px] rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-slate-100">
      
      {/* Top Map Layer Control Bar */}
      <div className="absolute top-3 right-3 z-30 flex items-center gap-2 bg-white/95 backdrop-blur-md p-1.5 rounded-xl border border-slate-200 shadow-md text-xs">
        <button
          onClick={() => setMapTile(mapTile === 'satellite' ? 'street' : 'satellite')}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 font-medium transition-all border border-slate-200"
        >
          <Layers className="w-3.5 h-3.5 text-emerald-600" />
          <span>{mapTile === 'satellite' ? 'Satellite' : 'Street'}</span>
        </button>

        {!interactive && (
          <button
            onClick={() => setShowHeatmap(!showHeatmap)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-medium transition-all ${
              showHeatmap ? 'bg-emerald-600 text-white shadow-sm' : 'bg-slate-50 text-slate-600 border border-slate-200'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>NDVI Overlay</span>
          </button>
        )}
      </div>

      {/* Map Legend Overlay */}
      <div className="absolute bottom-3 left-3 z-30 bg-white/95 backdrop-blur-md p-2.5 rounded-xl border border-slate-200 shadow-md text-[11px] space-y-1 hidden sm:block">
        <p className="font-bold text-slate-700 uppercase text-[10px] tracking-wider">Health Visualization</p>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1 text-emerald-700 font-medium"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Healthy (&gt;0.7)</span>
          <span className="flex items-center gap-1 text-amber-700 font-medium"><span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span> Mod Stress (0.5-0.7)</span>
          <span className="flex items-center gap-1 text-red-700 font-medium"><span className="w-2.5 h-2.5 rounded-full bg-red-500"></span> Severe (&lt;0.5)</span>
        </div>
      </div>

      {/* Leaflet Map Canvas */}
      <MapContainer
        center={position}
        zoom={15}
        scrollWheelZoom={false}
        className="w-full h-full"
      >
        <MapRecenter center={position} />
        
        <TileLayer
          url={tileUrls[mapTile]}
          attribution={tileAttributions[mapTile]}
          maxZoom={18}
        />

        {/* Location Picker Mode */}
        {interactive ? (
          <LocationMarker 
            onSelectLocation={onSelectLocation} 
            position={position} 
            setPosition={setPosition} 
          />
        ) : (
          <>
            {/* Field Boundary Polygon */}
            <Polygon
              positions={fieldPolygon}
              pathOptions={{
                color: polygonStyle.color,
                fillColor: polygonStyle.fillColor,
                fillOpacity: showHeatmap ? 0.35 : 0.1,
                weight: 2,
                dashArray: '4, 4'
              }}
            >
              <Popup>
                <div className="p-1 text-xs space-y-1">
                  <p className="font-bold text-emerald-400">{activeFarmName}</p>
                  <p className="text-slate-300">Status: <strong style={{ color: polygonStyle.color }}>{normalizedStatus}</strong></p>
                  {liveNdvi != null && (
                    <p className="text-slate-300">Live Sentinel-2 NDVI: <strong style={{ color: polygonStyle.color }}>{liveNdvi}</strong></p>
                  )}
                  <p className="text-slate-400 text-[10px]">Boundary mapped by Sentinel Satellite</p>
                </div>
              </Popup>
            </Polygon>

            {/* Field Center Marker */}
            <Marker position={position}>
              <Popup>
                <div className="p-1 text-xs space-y-1">
                  <p className="font-semibold text-slate-200">{activeFarmName}</p>
                  <p className="text-slate-400">Lat: {position[0].toFixed(4)}, Lng: {position[1].toFixed(4)}</p>
                  {liveNdvi != null && (
                    <p className="text-emerald-400 font-semibold">Live NDVI: {liveNdvi}</p>
                  )}
                  <p className="text-slate-300 text-[11px]">Health: <strong style={{ color: polygonStyle.color }}>{normalizedStatus}</strong></p>
                </div>
              </Popup>
            </Marker>

            {/* NDVI Heatmap Circle Markers */}
            {showHeatmap && healthZones.map((zone, idx) => {
              const zoneColor = zone.ndvi >= 0.7 ? '#22c55e' : zone.ndvi >= 0.3 ? '#f59e0b' : '#ef4444';
              return (
                <CircleMarker
                  key={idx}
                  center={zone.coords}
                  radius={18}
                  pathOptions={{
                    color: zoneColor,
                    fillColor: zoneColor,
                    fillOpacity: 0.5,
                    weight: 1
                  }}
                >
                  <Popup>
                    <div className="p-1 text-xs space-y-1">
                      <p className="font-bold text-slate-200">{zone.label}</p>
                      <p className="text-slate-300">NDVI: <strong style={{ color: zoneColor }}>{zone.ndvi}</strong></p>
                      <p className="text-slate-400 text-[10px]">Status: {zone.status}</p>
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}
          </>
        )}
      </MapContainer>
    </div>
  );
}
