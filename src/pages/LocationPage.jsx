import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import FarmHealthMap from '../components/FarmHealthMap';
import { saveFarmLocation, geocodeLocation } from '../services/api';
import { 
  Sprout, 
  MapPin, 
  Navigation, 
  CheckCircle2, 
  ArrowRight, 
  Search,
  Globe,
  AlertTriangle,
  Loader2
} from 'lucide-react';

const extractInitialPoints = (geojson) => {
  if (!geojson) return [];
  const geom = geojson.type === 'Feature' ? geojson.geometry : geojson;
  if (geom?.type === 'Polygon' && Array.isArray(geom.coordinates?.[0])) {
    const ring = geom.coordinates[0];
    if (ring.length >= 4 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1]) {
      return ring.slice(0, -1).map(([lngVal, latVal]) => [latVal, lngVal]);
    }
    return ring.map(([lngVal, latVal]) => [latVal, lngVal]);
  }
  return [];
};

const pointsToGeoJsonPolygon = (points) => {
  if (!Array.isArray(points) || points.length < 3) return null;
  const ring = points.map(([latVal, lngVal]) => [
    parseFloat(Number(lngVal).toFixed(6)),
    parseFloat(Number(latVal).toFixed(6))
  ]);
  ring.push(ring[0]);
  return {
    type: 'Polygon',
    coordinates: [ring]
  };
};

export default function LocationPage() {
  const { currentFarm, updateLocation, fetchLiveFarmAnalysis } = useApp();
  const navigate = useNavigate();

  const [lat, setLat] = useState(currentFarm?.location?.lat || 18.4386);
  const [lng, setLng] = useState(currentFarm?.location?.lng || 79.1288);
  const [address, setAddress] = useState(currentFarm?.location?.address || 'Karimnagar District, Telangana');
  const [boundaryPoints, setBoundaryPoints] = useState(() => extractInitialPoints(currentFarm?.boundaryPolygon));
  const [drawBoundaryMode, setDrawBoundaryMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const handleSelectLocation = (newLat, newLng) => {
    setLat(parseFloat(newLat.toFixed(5)));
    setLng(parseFloat(newLng.toFixed(5)));
    setErrorMsg(null);
  };

  const handleAddBoundaryPoint = (newLat, newLng) => {
    const pt = [parseFloat(newLat.toFixed(6)), parseFloat(newLng.toFixed(6))];
    setBoundaryPoints((prev) => {
      const next = [...prev, pt];
      if (next.length >= 3) {
        const avgLat = next.reduce((acc, p) => acc + p[0], 0) / next.length;
        const avgLng = next.reduce((acc, p) => acc + p[1], 0) / next.length;
        setLat(parseFloat(avgLat.toFixed(5)));
        setLng(parseFloat(avgLng.toFixed(5)));
      }
      return next;
    });
    setErrorMsg(null);
  };

  const handleClearBoundary = () => {
    setBoundaryPoints([]);
    setDrawBoundaryMode(false);
  };

  const handleSearch = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const query = searchQuery.trim();
    if (!query) {
      setErrorMsg('Please enter a location or address to search.');
      return;
    }

    setErrorMsg(null);
    setSuccessMsg(null);
    setIsSearching(true);

    try {
      const response = await geocodeLocation(query);
      if (response?.data?.success && response?.data?.latitude != null && response?.data?.longitude != null) {
        const foundLat = parseFloat(Number(response.data.latitude).toFixed(5));
        const foundLng = parseFloat(Number(response.data.longitude).toFixed(5));
        const foundName = response.data.displayName || response.data.locationName || query;

        setLat(foundLat);
        setLng(foundLng);
        setAddress(foundName);
        setBoundaryPoints([]);
        setDrawBoundaryMode(false);
        setErrorMsg(null);
      } else {
        setErrorMsg(response?.data?.error || `Location "${query}" could not be found. Please try a different query or click on the map.`);
      }
    } catch (err) {
      const errorDetail = err?.response?.data?.error || err?.message || 'Geocoding service unavailable';
      setErrorMsg(`Could not find "${query}": ${errorDetail}. Please click on the map to place your pin or enter coordinates manually.`);
    } finally {
      setIsSearching(false);
    }
  };

  const handleUseCurrentGeo = () => {
    setErrorMsg(null);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLat(parseFloat(pos.coords.latitude.toFixed(5)));
          setLng(parseFloat(pos.coords.longitude.toFixed(5)));
          setAddress('Detected GPS Location');
          setBoundaryPoints([]);
          setDrawBoundaryMode(false);
        },
        () => {
          setErrorMsg('GPS location permission denied. You can click on the map to place the pin.');
        }
      );
    } else {
      setErrorMsg('Geolocation is not supported by your browser.');
    }
  };

  const handleSaveAndProceed = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);

    const numLat = parseFloat(lat);
    const numLng = parseFloat(lng);

    if (isNaN(numLat) || isNaN(numLng)) {
      setErrorMsg('Please specify valid numerical Latitude and Longitude coordinates.');
      return;
    }

    if (numLat < -90 || numLat > 90) {
      setErrorMsg('Latitude must be between -90 and 90 degrees.');
      return;
    }

    if (numLng < -180 || numLng > 180) {
      setErrorMsg('Longitude must be between -180 and 180 degrees.');
      return;
    }

    setIsSaving(true);

    try {
      const boundaryPolygon = pointsToGeoJsonPolygon(boundaryPoints);
      const payload = {
        latitude: numLat,
        longitude: numLng,
        locationName: address || 'Selected Farm Location',
        farmId: currentFarm?.id,
        boundaryPolygon
      };

      const response = await saveFarmLocation(payload);

      if (response?.data?.success || response?.status === 200 || response?.status === 201) {
        setSuccessMsg(response?.data?.message || 'Farm location saved successfully');
        
        // Update application state
        updateLocation({ lat: numLat, lng: numLng, address: payload.locationName, boundaryPolygon });

        if (typeof fetchLiveFarmAnalysis === 'function') {
          try {
            await fetchLiveFarmAnalysis({ latitude: numLat, longitude: numLng, farmId: currentFarm?.id });
          } catch (syncErr) {
            console.warn("Live farm analysis sync notice:", syncErr);
          }
        }

        // Navigate to dashboard after live data is synchronized
        navigate('/dashboard');
      } else {
        throw new Error(response?.data?.error || 'Failed to save location.');
      }
    } catch (err) {
      const errorDetail = err?.response?.data?.error || err?.message || 'Network error';
      setErrorMsg(`Unable to save location: ${errorDetail}. Please try again.`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen agri-bg-canvas text-slate-900 flex flex-col justify-between font-sans">
      
      {/* Top Bar */}
      <header className="p-4 sm:p-6 bg-white border-b border-[#dce4d5] flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#14532d] to-paddy-500 flex items-center justify-center shadow-md border border-paddy-400/20">
            <Sprout className="w-6 h-6 text-white stroke-[2.5]" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-slate-900">Agri Geo AI - Farm Location Selector</h1>
            <p className="text-xs text-slate-500">Capture Geolocation &amp; Field Boundary Coordinates</p>
          </div>
        </div>

        <button
          onClick={handleSaveAndProceed}
          disabled={isSaving}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#14532d] hover:bg-paddy-700 disabled:opacity-50 text-white text-xs font-bold shadow-md transition-all cursor-pointer"
        >
          {isSaving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Saving Location...</span>
            </>
          ) : (
            <>
              <span>Confirm & Open Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 space-y-6">
        
        {/* Top Control Bar: Search & GPS buttons */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          
          <form onSubmit={handleSearch} className="md:col-span-6 flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search any location, district, or address worldwide..."
                disabled={isSearching}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-emerald-500 disabled:opacity-60 placeholder:text-slate-400"
              />
            </div>
            <button
              type="submit"
              disabled={isSearching}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold text-xs shrink-0 transition-all cursor-pointer shadow-sm"
            >
              {isSearching ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Searching...</span>
                </>
              ) : (
                <>
                  <Search className="w-3.5 h-3.5" />
                  <span>Search</span>
                </>
              )}
            </button>
          </form>

          <div className="md:col-span-6 flex items-center justify-end gap-3 text-xs">
            <button
              type="button"
              onClick={handleUseCurrentGeo}
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 font-medium transition-all cursor-pointer"
            >
              <Navigation className="w-4 h-4 text-teal-600" />
              <span>Use My Device GPS</span>
            </button>

            {/* Quick Suggestions */}
            <div className="hidden sm:flex items-center gap-1.5 text-slate-500">
              <span>Suggestions:</span>
              <button 
                type="button" 
                onClick={() => { 
                  setSearchQuery('Thanjavur, Tamil Nadu'); 
                  setLat(10.6590); 
                  setLng(79.2014); 
                  setAddress('Thanjavur, Tamil Nadu, India'); 
                  setBoundaryPoints([]);
                  setDrawBoundaryMode(false);
                  setErrorMsg(null); 
                }} 
                className="hover:text-emerald-600 underline cursor-pointer"
              >
                Thanjavur
              </button>
              <span>•</span>
              <button 
                type="button" 
                onClick={() => { 
                  setSearchQuery('Karimnagar, Telangana'); 
                  setLat(18.4386); 
                  setLng(79.1288); 
                  setAddress('Karimnagar, Telangana, India'); 
                  setBoundaryPoints([]);
                  setDrawBoundaryMode(false);
                  setErrorMsg(null); 
                }} 
                className="hover:text-emerald-600 underline cursor-pointer"
              >
                Telangana
              </button>
              <span>•</span>
              <button 
                type="button" 
                onClick={() => { 
                  setSearchQuery('Karnal, Haryana'); 
                  setLat(29.7256); 
                  setLng(76.9107); 
                  setAddress('Karnal, Haryana, India'); 
                  setBoundaryPoints([]);
                  setDrawBoundaryMode(false);
                  setErrorMsg(null); 
                }} 
                className="hover:text-emerald-600 underline cursor-pointer"
              >
                Haryana
              </button>
              <span>•</span>
              <button 
                type="button" 
                onClick={() => { 
                  setSearchQuery('Kalasalingam University, Tamil Nadu'); 
                  setLat(9.5758); 
                  setLng(77.6816); 
                  setAddress('Kalasalingam University, Krishnankoil, Tamil Nadu, India'); 
                  setBoundaryPoints([]);
                  setDrawBoundaryMode(false);
                  setErrorMsg(null); 
                }} 
                className="hover:text-emerald-600 underline cursor-pointer"
              >
                Kalasalingam
              </button>
            </div>
          </div>

        </div>

        {/* Map & Coordinates Capture Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Interactive Leaflet Map */}
          <div className="lg:col-span-8 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 px-1">
              <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-emerald-600" />
                Interactive Paddy Field Location Map
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDrawBoundaryMode((prev) => !prev)}
                  className={`px-2.5 py-1 rounded-lg font-semibold border transition-all cursor-pointer ${
                    drawBoundaryMode
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                      : 'bg-white text-emerald-700 border-emerald-300 hover:bg-emerald-50'
                  }`}
                >
                  {drawBoundaryMode ? 'Finish Drawing Boundary' : 'Draw Farm Boundary'}
                </button>
                {boundaryPoints.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setBoundaryPoints((prev) => prev.slice(0, -1))}
                      className="px-2 py-1 rounded-lg bg-white text-slate-700 border border-slate-300 hover:bg-slate-100 font-medium cursor-pointer"
                    >
                      Undo Point
                    </button>
                    <button
                      type="button"
                      onClick={handleClearBoundary}
                      className="px-2 py-1 rounded-lg bg-white text-rose-600 border border-rose-200 hover:bg-rose-50 font-medium cursor-pointer"
                    >
                      Clear Boundary
                    </button>
                  </>
                )}
                <span className="hidden sm:inline">
                  {drawBoundaryMode
                    ? `Click field corners on map (${boundaryPoints.length} points)`
                    : 'Click map to place farm pin'}
                </span>
              </div>
            </div>

            <FarmHealthMap
              lat={typeof lat === 'number' && !isNaN(lat) ? lat : 18.4386}
              lng={typeof lng === 'number' && !isNaN(lng) ? lng : 79.1288}
              interactive={true}
              onSelectLocation={handleSelectLocation}
              drawMode={drawBoundaryMode}
              boundaryPoints={boundaryPoints}
              onAddBoundaryPoint={handleAddBoundaryPoint}
              farmName={currentFarm?.farmName || 'Paddy Plot'}
            />
          </div>

          {/* Captured Coordinates Panel */}
          <div className="lg:col-span-4 space-y-4">
            
            <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-4 shadow-sm">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="font-bold text-slate-900 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-emerald-600" />
                  Captured Geolocation Data
                </h3>
                <p className="text-xs text-slate-500">
                  Coordinates used for Sentinel-2 satellite multispectral index fetching
                </p>
              </div>

              {/* Latitude & Longitude Fields */}
              <div className="space-y-3 text-xs">
                <div className="space-y-1">
                  <label className="text-slate-600 uppercase font-semibold text-[10px]">Latitude (º N)</label>
                  <input
                    type="number"
                    step="0.00001"
                    value={lat}
                    onChange={(e) => {
                      const v = e.target.value;
                      setLat(v === '' ? '' : parseFloat(v));
                      setErrorMsg(null);
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 font-mono text-sm focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-slate-600 uppercase font-semibold text-[10px]">Longitude (º E)</label>
                  <input
                    type="number"
                    step="0.00001"
                    value={lng}
                    onChange={(e) => {
                      const v = e.target.value;
                      setLng(v === '' ? '' : parseFloat(v));
                      setErrorMsg(null);
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 font-mono text-sm focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-slate-600 uppercase font-semibold text-[10px]">Field Location Name / Region</label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => {
                      setAddress(e.target.value);
                      setErrorMsg(null);
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Error Alert Box */}
              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Location Error</p>
                    <p className="text-[11px] opacity-90">{errorMsg}</p>
                  </div>
                </div>
              )}

              {/* Success Alert Box */}
              {successMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="font-medium">{successMsg}</span>
                </div>
              )}

              {/* Boundary & Location Status Badge */}
              {!errorMsg && !successMsg && (
                boundaryPoints.length >= 3 ? (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 space-y-1">
                    <div className="flex items-center gap-1.5 font-bold">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Exact Farm Boundary Polygon Ready ({boundaryPoints.length} vertices)</span>
                    </div>
                    <p className="text-[11px] opacity-90">
                      Sentinel-2 NDVI, NDWI, and EVI will be masked strictly to pixels inside your drawn boundary.
                    </p>
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                    <div className="flex items-center gap-1.5 font-bold">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      <span>GPS Point Only (Approximate Boundary)</span>
                    </div>
                    <p className="text-[11px] opacity-90">
                      A GPS point and acreage cannot capture exact parcel edges. Use <strong>Draw Farm Boundary</strong> to trace your field corners for exact Sentinel-2 pixel masking.
                    </p>
                  </div>
                )
              )}

              {/* Confirm Button */}
              <button
                onClick={handleSaveAndProceed}
                disabled={isSaving}
                className="w-full py-3 rounded-xl bg-[#14532d] hover:bg-paddy-700 disabled:opacity-50 text-white font-bold text-xs shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving Location...</span>
                  </>
                ) : (
                  <>
                    <span>Save Location & Go to Dashboard</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

            </div>

          </div>

        </div>

      </main>

      {/* Footer */}
      <footer className="p-4 text-center text-xs text-slate-500 border-t border-slate-200 bg-white">
        Agri Geo AI Farm Geolocation Engine &copy; 2026
      </footer>

    </div>
  );
}
