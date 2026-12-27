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

// Click listener component for location selection or boundary drawing mode
function LocationMarker({ onSelectLocation, position, setPosition, drawMode = false, onAddBoundaryPoint = null }) {
  useMapEvents({
    click(e) {
      if (drawMode && typeof onAddBoundaryPoint === 'function') {
        onAddBoundaryPoint(e.latlng.lat, e.latlng.lng);
        return;
      }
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

const extractLeafletPolygonCoords = (geojson) => {
  if (!geojson) return null;
  const geom = geojson.type === 'Feature' ? geojson.geometry : geojson;
  if (!geom) return null;
  if (geom.type === 'Polygon' && Array.isArray(geom.coordinates) && geom.coordinates[0]?.length >= 3) {
    return geom.coordinates[0].map(([lng, lat]) => [lat, lng]);
  }
  if (geom.type === 'MultiPolygon' && Array.isArray(geom.coordinates) && geom.coordinates[0]?.[0]?.length >= 3) {
    return geom.coordinates[0][0].map(([lng, lat]) => [lat, lng]);
  }
  return null;
};

import { useApp } from '../context/AppContext';
import { INDEX_THRESHOLDS } from '../data/mockData';

export default function FarmHealthMap({ 
  lat = null, 
  lng = null, 
  interactive = false, 
  onSelectLocation = null,
  farmName = null,
  status = null,
  ndvi = null,
  ndwi = null,
  evi = null,
  boundaryPolygon = null,
  drawMode = false,
  boundaryPoints = [],
  onAddBoundaryPoint = null
}) {
  const { currentFarm } = useApp() || {};

  const activeLat = lat ?? currentFarm?.location?.lat ?? 18.4386;
  const activeLng = lng ?? currentFarm?.location?.lng ?? 79.1288;
  const activeFarmName = farmName ?? currentFarm?.farmName ?? 'Paddy Field';
  const rawStatus = status ?? currentFarm?.cropHealth?.status ?? currentFarm?.aiPrediction?.status;
  const liveNdvi = ndvi ?? currentFarm?.cropHealth?.ndvi ?? null;
  const activeBoundary = boundaryPolygon ?? currentFarm?.boundaryPolygon ?? null;
  const savedPolygonCoords = extractLeafletPolygonCoords(activeBoundary);
  const hasExactBoundary = Array.isArray(savedPolygonCoords) && savedPolygonCoords.length >= 3;

  const [position, setPosition] = useState([activeLat, activeLng]);
  const [mapTile, setMapTile] = useState('satellite'); // 'satellite' | 'street'
  const [showHeatmap, setShowHeatmap] = useState(true);

  useEffect(() => {
    setPosition([activeLat, activeLng]);
  }, [activeLat, activeLng]);

  // Normalize status label using unified display thresholds
  const normStatus = String(rawStatus || '').toLowerCase();
  const isSevere =
    normStatus.includes('severe') ||
    (!normStatus.includes('healthy') && !normStatus.includes('moderate') && normStatus.includes('stress')) ||
    (liveNdvi != null && liveNdvi < INDEX_THRESHOLDS.NDVI.moderateMin);
  const isModerate =
    !isSevere &&
    (normStatus.includes('moderate') || (liveNdvi != null && liveNdvi < INDEX_THRESHOLDS.NDVI.healthyMin));
  const normalizedStatus = isSevere
    ? (normStatus.includes('severe') ? 'Severe Stress' : 'Stress')
    : isModerate
    ? 'Moderate Stress'
    : normStatus.includes('healthy') || liveNdvi != null
    ? 'Healthy'
    : 'Unavailable';

  // Use saved farm boundary polygon when present; otherwise show an explicitly approximate buffer
  const fieldPolygon = hasExactBoundary
    ? savedPolygonCoords
    : [
        [position[0] + 0.0018, position[1] - 0.0022],
        [position[0] + 0.0025, position[1] + 0.0019],
        [position[0] - 0.0014, position[1] + 0.0028],
        [position[0] - 0.0021, position[1] - 0.0015],
      ];

  const getPolygonColor = (statusLabel, ndviVal) => {
    if (statusLabel === 'Unavailable' && ndviVal == null) {
      return { color: '#64748b', fillColor: '#64748b' };
    }
    if (statusLabel === 'Severe Stress' || statusLabel === 'Stress' || (ndviVal != null && ndviVal < INDEX_THRESHOLDS.NDVI.moderateMin)) {
      return { color: '#ef4444', fillColor: '#ef4444' };
    }
    if (statusLabel === 'Moderate Stress' || (ndviVal != null && ndviVal < INDEX_THRESHOLDS.NDVI.healthyMin)) {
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
    <div className="relative w-full h-[380px] sm:h-[440px] rounded-2xl overflow-hidden border border-[#dce4d5] shadow-agri bg-earth-100">
      
      {/* Top Map Layer Control Bar */}
      <div className="absolute top-3 right-3 z-30 flex items-center gap-2 bg-white/95 backdrop-blur-md p-1.5 rounded-xl border border-earth-200 shadow-md text-xs">
        <button
          onClick={() => setMapTile(mapTile === 'satellite' ? 'street' : 'satellite')}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-earth-50 hover:bg-earth-100 text-slate-700 font-semibold transition-all border border-earth-200 cursor-pointer"
        >
          <Layers className="w-3.5 h-3.5 text-paddy-600" />
          <span>{mapTile === 'satellite' ? 'Satellite' : 'Street'}</span>
        </button>

        {!interactive && (
          <button
            onClick={() => setShowHeatmap(!showHeatmap)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
              showHeatmap ? 'bg-[#14532d] text-white shadow-sm' : 'bg-earth-50 text-slate-600 border border-earth-200'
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
          <span className="flex items-center gap-1 text-emerald-700 font-medium"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Healthy (&ge;{INDEX_THRESHOLDS.NDVI.healthyMin})</span>
          <span className="flex items-center gap-1 text-amber-700 font-medium"><span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span> Mod ({INDEX_THRESHOLDS.NDVI.moderateMin}-{INDEX_THRESHOLDS.NDVI.healthyMin})</span>
          <span className="flex items-center gap-1 text-red-700 font-medium"><span className="w-2.5 h-2.5 rounded-full bg-red-500"></span> Stress (&lt;{INDEX_THRESHOLDS.NDVI.moderateMin})</span>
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

        {/* Location Picker & Optional Boundary Drawing Mode */}
        {interactive ? (
          <>
            <LocationMarker 
              onSelectLocation={onSelectLocation} 
              position={position} 
              setPosition={setPosition}
              drawMode={drawMode}
              onAddBoundaryPoint={onAddBoundaryPoint}
            />
            {Array.isArray(boundaryPoints) && boundaryPoints.length >= 3 && (
              <Polygon
                positions={boundaryPoints}
                pathOptions={{
                  color: '#10b981',
                  fillColor: '#10b981',
                  fillOpacity: 0.25,
                  weight: 2.5
                }}
              />
            )}
            {Array.isArray(boundaryPoints) && boundaryPoints.map((pt, idx) => (
              <CircleMarker
                key={`bpt-${idx}`}
                center={pt}
                radius={5}
                pathOptions={{
                  color: '#047857',
                  fillColor: '#34d399',
                  fillOpacity: 1,
                  weight: 2
                }}
              />
            ))}
          </>
        ) : (
          <>
            {/* Field Boundary Polygon */}
            <Polygon
              positions={fieldPolygon}
              pathOptions={{
                color: polygonStyle.color,
                fillColor: polygonStyle.fillColor,
                fillOpacity: showHeatmap ? 0.35 : 0.1,
                weight: hasExactBoundary ? 2.5 : 2,
                dashArray: hasExactBoundary ? undefined : '4, 4'
              }}
            >
              <Popup>
                <div className="p-1 text-xs space-y-1">
                  <p className="font-bold text-emerald-400">{activeFarmName}</p>
                  <p className="text-slate-300">Status: <strong style={{ color: polygonStyle.color }}>{normalizedStatus}</strong></p>
                  <p className="text-slate-300">
                    {liveNdvi != null ? (
                      <>Live Sentinel-2 NDVI: <strong style={{ color: polygonStyle.color }}>{liveNdvi}</strong></>
                    ) : (
                      <span className="text-slate-400">NDVI Unavailable</span>
                    )}
                  </p>
                  <p className="text-slate-400 text-[10px]">
                    {hasExactBoundary
                      ? 'Exact Farm Boundary Polygon (Sentinel-2 Masked)'
                      : 'Approximate Acreage Footprint (No Boundary Polygon Stored)'}
                  </p>
                </div>
              </Popup>
            </Polygon>

            {/* Field Center Marker */}
            <Marker position={position}>
              <Popup>
                <div className="p-1 text-xs space-y-1">
                  <p className="font-semibold text-slate-200">{activeFarmName}</p>
                  <p className="text-slate-400">Lat: {position[0].toFixed(4)}, Lng: {position[1].toFixed(4)}</p>
                  {liveNdvi != null ? (
                    <p className="text-emerald-400 font-semibold">Live NDVI: {liveNdvi}</p>
                  ) : (
                    <p className="text-slate-400 font-semibold">NDVI Unavailable</p>
                  )}
                  <p className="text-slate-300 text-[11px]">Health: <strong style={{ color: polygonStyle.color }}>{normalizedStatus}</strong></p>
                </div>
              </Popup>
            </Marker>
          </>
        )}
      </MapContainer>

      {!interactive && (
        <div className="absolute bottom-3 left-3 z-30 flex flex-wrap items-center gap-2 bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-xl border border-earth-200 shadow-md text-[10px] font-semibold text-slate-700">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-green-500" /> Healthy (&ge; {INDEX_THRESHOLDS.NDVI.healthyMin})
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-amber-500" /> Moderate ({INDEX_THRESHOLDS.NDVI.moderateMin}&ndash;0.57)
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-red-500" /> Stress (&lt; {INDEX_THRESHOLDS.NDVI.moderateMin})
          </span>
        </div>
      )}
    </div>
  );
}
