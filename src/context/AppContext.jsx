import React, { createContext, useContext, useState, useEffect } from 'react';
import { DEMO_FARMS, SAMPLE_NOTIFICATIONS } from '../data/mockData';
import {
  getFarmAnalysis,
  loginFarmer,
  registerFarmerApi,
  getCurrentSession,
  logoutFarmer
} from '../services/api';


const AppContext = createContext();
const CACHE_KEY = 'agrigeo_active_farm';
const USER_CACHE_KEY = 'agrigeo_current_user';
const LEGACY_CACHE_KEY = 'agrishield_active_farm';

const getInitialFarms = () => {
  try {
    const cachedUser = typeof window !== 'undefined' ? localStorage.getItem(USER_CACHE_KEY) : null;
    const cached = typeof window !== 'undefined' 
      ? (localStorage.getItem(CACHE_KEY) || localStorage.getItem(LEGACY_CACHE_KEY)) 
      : null;
    if (cached) {
      const parsed = JSON.parse(cached);
      if (parsed && parsed.id) {
        if (cachedUser) {
          // When a user profile is cached, isolate to their own real farm plot
          return [parsed];
        }
        const hasFarm = DEMO_FARMS.some((f) => f.id === parsed.id);
        if (hasFarm) {
          return DEMO_FARMS.map((f) => f.id === parsed.id ? { ...f, ...parsed } : f);
        } else if (parsed.location && parsed.location.lat != null) {
          return [parsed, ...DEMO_FARMS];
        }
      }
    }
  } catch (e) {
    console.warn("Failed to read cached farm data:", e);
  }
  return DEMO_FARMS;
};

const getInitialUser = () => {
  try {
    const cachedUser = typeof window !== 'undefined' ? localStorage.getItem(USER_CACHE_KEY) : null;
    if (cachedUser) {
      const parsed = JSON.parse(cachedUser);
      if (parsed && parsed.email) {
        return parsed;
      }
    }
  } catch (e) {}
  return null;
};

const getInitialSelectedFarmId = () => {
  try {
    const cachedFarm = typeof window !== 'undefined' ? localStorage.getItem(CACHE_KEY) : null;
    if (cachedFarm) {
      const parsedFarm = JSON.parse(cachedFarm);
      if (parsedFarm?.id) {
        return parsedFarm.id;
      }
    }
  } catch (e) {}
  return 'farm-1';
};

const inFlightRequests = new Map();

export const AppProvider = ({ children }) => {
  const [farms, setFarms] = useState(getInitialFarms);
  const [selectedFarmId, setSelectedFarmId] = useState(getInitialSelectedFarmId);
  const [activePage, setActivePage] = useState('dashboard');
  const [activeTab, setActiveTab] = useState('overview');
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState(null);

  const [currentUser, setCurrentUser] = useState(getInitialUser);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [notifications, setNotifications] = useState(SAMPLE_NOTIFICATIONS);

  // Restore authenticated session from HttpOnly cookie on mount
  useEffect(() => {
    let isMounted = true;
    const restoreSession = async () => {
      try {
        setIsAuthChecking(true);
        const res = await getCurrentSession();
        if (!isMounted) return;
        if (res?.data?.authenticated && res?.data?.user) {
          const user = res.data.user;
          const userFarms = res.data.farms || (res.data.farm ? [res.data.farm] : []);
          setCurrentUser(user);
          setIsAuthenticated(true);
          if (userFarms.length > 0) {
            setFarms(userFarms);
            const active = userFarms.find((f) => f.id === selectedFarmId) || userFarms[0];
            setSelectedFarmId(active.id);
            try {
              localStorage.setItem(CACHE_KEY, JSON.stringify(active));
            } catch (e) {}
          } else {
            setFarms([]);
          }
          try {
            localStorage.setItem(USER_CACHE_KEY, JSON.stringify(user));
          } catch (e) {}
        } else {
          setIsAuthenticated(false);
          setCurrentUser(null);
        }
      } catch (err) {
        if (!isMounted) return;
        setIsAuthenticated(false);
        setCurrentUser(null);
      } finally {
        if (isMounted) {
          setIsAuthChecking(false);
        }
      }
    };
    restoreSession();
    return () => {
      isMounted = false;
    };
  }, []);

  // Ensure authenticated farmers NEVER fall back to hardcoded DEMO_FARMS
  const currentFarm = isAuthenticated
    ? (farms.find((f) => f.id === selectedFarmId) ||
       (currentUser?.email ? farms.find((f) => f.email?.toLowerCase() === currentUser.email.toLowerCase()) : null) ||
       farms[0] ||
       null)
    : (farms.find((f) => f.id === selectedFarmId) ||
       DEMO_FARMS.find((f) => f.id === selectedFarmId) ||
       farms[0] ||
       DEMO_FARMS[0]);


  // =======================================================
  // FETCH LIVE BACKEND FARM ANALYSIS (DEDUPLICATED & TARGETED PER FARM)
  // =======================================================
  const fetchLiveFarmAnalysis = async (customParams = {}) => {
    const targetFarmId = customParams.farmId || selectedFarmId;
    const farmTarget = farms.find((f) => f.id === targetFarmId) || currentFarm;

    const targetLat = customParams.latitude != null
      ? parseFloat(customParams.latitude)
      : (farmTarget?.location?.lat != null ? parseFloat(farmTarget.location.lat) : 18.4386);

    const targetLng = customParams.longitude != null
      ? parseFloat(customParams.longitude)
      : (farmTarget?.location?.lng != null ? parseFloat(farmTarget.location.lng) : 79.1288);

    const coordKey = `${targetLat.toFixed(4)}_${targetLng.toFixed(4)}`;

    if (inFlightRequests.has(coordKey)) {
      try {
        return await inFlightRequests.get(coordKey);
      } catch (err) {}
    }

    setIsLoading(true);
    setApiError(null);

    const requestPromise = (async () => {
      try {
        const activeCoordinates = {
          latitude: targetLat,
          longitude: targetLng,
          farmId: targetFarmId,
          live: customParams.live ?? true,
          ...customParams
        };

        const response = await getFarmAnalysis(activeCoordinates);
        const data = response?.data;

        if (data) {
          setFarms((prevFarms) => {
            const currentSelected =
              prevFarms.find((f) => f.id === targetFarmId) ||
              prevFarms[0] ||
              (data.farm || DEMO_FARMS[0]);

            const incomingIsFallback =
              data.cropHealth?.isFallback === true ||
              data.isFallback === true ||
              data.analysisQuality === 'SATELLITE_UNAVAILABLE' ||
              data.cropHealth?.analysisQuality === 'SATELLITE_UNAVAILABLE' ||
              data.cropHealth?.dataAvailable === false ||
              data.dataAvailable === false;

            const existingIsLive =
              currentSelected.cropHealth?.isFallback === false &&
              currentSelected.cropHealth?.analysisQuality === 'LIVE_SENTINEL_2';

            const currentLat = currentSelected.location?.lat != null ? parseFloat(currentSelected.location.lat) : null;
            const currentLng = currentSelected.location?.lng != null ? parseFloat(currentSelected.location.lng) : null;
            const isSameCoord = currentLat != null && currentLng != null &&
              Math.abs(currentLat - targetLat) < 0.001 &&
              Math.abs(currentLng - targetLng) < 0.001;

            if (existingIsLive && incomingIsFallback && isSameCoord) {
              console.warn(`[Agri Geo AI] Retaining existing LIVE_SENTINEL_2 state for ${coordKey}; ignoring incoming fallback.`);
              return prevFarms;
            }

            const updatedLocation = data.location
              ? {
                  ...currentSelected.location,
                  lat: data.location.latitude ?? targetLat,
                  lng: data.location.longitude ?? targetLng,
                  address: data.location.locationName || currentSelected.location?.address || 'Selected Farm Location'
                }
              : {
                  ...currentSelected.location,
                  lat: targetLat,
                  lng: targetLng
                };

            const liveNdvi = data.cropHealth?.ndvi != null
              ? data.cropHealth.ndvi
              : (data.aiPrediction?.featuresUsed?.NDVI != null ? data.aiPrediction.featuresUsed.NDVI : currentSelected.cropHealth?.ndvi);

            const liveNdwi = data.cropHealth?.ndwi != null
              ? data.cropHealth.ndwi
              : (data.aiPrediction?.featuresUsed?.NDWI != null ? data.aiPrediction.featuresUsed.NDWI : currentSelected.cropHealth?.ndwi);

            const liveEvi = data.cropHealth?.evi != null
              ? data.cropHealth.evi
              : (data.aiPrediction?.featuresUsed?.EVI != null ? data.aiPrediction.featuresUsed.EVI : currentSelected.cropHealth?.evi);

            const statusVal = data.cropHealth?.status || data.aiPrediction?.status || currentSelected.cropHealth?.status || 'Severe';
            const affectedAreaVal = data.cropHealth?.affectedAreaPercentage ?? data.aiPrediction?.affectedAreaPercentage ?? data.affectedAreaPercentage ?? currentSelected.cropHealth?.affectedAreaPercentage;
            const confidenceVal = data.aiPrediction?.confidence ?? currentSelected.aiPrediction?.confidence ?? 98.67;
            const isFallbackVal = incomingIsFallback;
            const analysisQualityVal = data.cropHealth?.analysisQuality || data.analysisQuality || (incomingIsFallback ? 'SATELLITE_UNAVAILABLE' : 'LIVE_SENTINEL_2');
            const dataAvailableVal = !incomingIsFallback;

            const updatedFarm = {
              ...currentSelected,
              location: updatedLocation,
              satelliteData: {
                ...(currentSelected.satelliteData || {}),
                ...(data.satelliteData || {}),
                isFallback: isFallbackVal,
                dataAvailable: dataAvailableVal,
                analysisQuality: analysisQualityVal,
                dataSource: data.satelliteData?.dataSource || 'Microsoft Planetary Computer',
                acquisitionDate: data.satelliteData?.acquisitionDate || '2026-09-29',
                cloudCover: data.satelliteData?.cloudCover != null ? data.satelliteData.cloudCover : currentSelected.satelliteData?.cloudCover
              },
              cropHealth: {
                ...currentSelected.cropHealth,
                ...(data.cropHealth || {}),
                ndvi: liveNdvi,
                ndwi: liveNdwi,
                evi: liveEvi,
                status: statusVal,
                affectedAreaPercentage: affectedAreaVal,
                affectedAreaMethod: data.cropHealth?.affectedAreaMethod ?? data.affectedAreaMethod ?? "Sentinel-2 NDVI spatial pixel ratio within farm boundary",
                affectedAreaThreshold: data.cropHealth?.affectedAreaThreshold ?? data.affectedAreaThreshold ?? 0.4,
                isFallback: isFallbackVal,
                dataAvailable: dataAvailableVal,
                analysisQuality: analysisQualityVal,
                source: data.satelliteData?.dataSource || data.cropHealth?.source || 'Sentinel-2 L2A Satellite Data',
                ndviStatus:
                  liveNdvi >= 0.7
                    ? 'Optimal Vegetation'
                    : liveNdvi < 0.3
                    ? 'Critical Vegetation Stress'
                    : 'Moderate Canopy',
                ndwiStatus:
                  liveNdwi >= 0.4
                    ? 'Excellent Hydration'
                    : liveNdwi < 0.1
                    ? 'Severe Moisture Deficit'
                    : 'Moderate Moisture',
                eviStatus:
                  liveEvi >= 0.5
                    ? 'High Biomass Density'
                    : 'Low Biomass Density',
              },
              weather: {
                ...currentSelected.weather,
                ...(data.weather || {}),
                temperature: data.weather?.temperature ?? currentSelected.weather?.temperature ?? 25.0,
                humidity: data.weather?.humidity ?? currentSelected.weather?.humidity ?? 77,
                rainfall: data.weather?.rainfall ?? currentSelected.weather?.rainfall ?? 1.0,
                windSpeed: data.weather?.windSpeed ?? currentSelected.weather?.windSpeed ?? 1.6,
              },
              aiPrediction: {
                ...currentSelected.aiPrediction,
                ...(data.aiPrediction || {}),
                modelName: data.aiPrediction?.modelName || 'XGBoost Crop Stress Classification',
                status: statusVal,
                stressCategory: statusVal,
                stressType: data.aiPrediction?.stressType || currentSelected.aiPrediction?.stressType || 'Severe Vegetation Stress',
                confidence: confidenceVal,
                affectedAreaPercentage: affectedAreaVal,
                affectedAreaMethod: data.aiPrediction?.affectedAreaMethod ?? data.affectedAreaMethod ?? "Sentinel-2 NDVI spatial pixel ratio within farm boundary",
                affectedAreaThreshold: data.aiPrediction?.affectedAreaThreshold ?? data.affectedAreaThreshold ?? 0.4,
                riskLevel: data.aiPrediction?.riskLevel || currentSelected.aiPrediction?.riskLevel || 'High Risk',
                isFallback: isFallbackVal,
                dataAvailable: dataAvailableVal,
                analysisQuality: analysisQualityVal,
                featuresUsed: data.aiPrediction?.featuresUsed || {
                  NDVI: liveNdvi,
                  NDWI: liveNdwi,
                  EVI: liveEvi,
                  Temperature: data.weather?.temperature ?? 25.0,
                  Rainfall: data.weather?.rainfall ?? 1.0
                },
                diagnosticSummary: data.aiPrediction?.diagnosticSummary || `XGBoost evaluated Sentinel-2 NDVI (${liveNdvi ?? 0}), NDWI (${liveNdwi ?? 0}), EVI (${liveEvi ?? 0}), Temperature (${data.weather?.temperature ?? 25}°C), and Rainfall (${data.weather?.rainfall ?? 1}mm). ${data.aiPrediction?.stressType || 'Severe Vegetation Stress diagnosed'}.`
              },
              aiRecommendations:
                Array.isArray(data.aiRecommendations) && data.aiRecommendations.length > 0
                  ? data.aiRecommendations.map((rec, i) => ({
                      id: rec.id || `rec-backend-${i}`,
                      title: rec.title,
                      priority: rec.priority || 'High',
                      description: rec.description,
                      timeframe: rec.timeframe || 'Immediate',
                      category: rec.category || 'Crop Health',
                    }))
                  : currentSelected.aiRecommendations,
              trendData: (data.farm?.trendData && data.farm.trendData.length > 0)
                ? data.farm.trendData
                : (currentSelected.trendData || [
                    { day: 'Day 10', ndvi: 0.30, ndwi: 0.60, evi: 0.22, baselineNDVI: 0.75 },
                    { day: 'Day 20', ndvi: 0.35, ndwi: 0.40, evi: 0.25, baselineNDVI: 0.75 },
                    {
                      day: 'Day 45 Current',
                      ndvi: liveNdvi != null ? liveNdvi : -0.005,
                      ndwi: liveNdwi != null ? liveNdwi : 0.050,
                      evi: liveEvi != null ? liveEvi : 0.137,
                      baselineNDVI: 0.75
                    }
                  ])
            };

            try {
              localStorage.setItem(CACHE_KEY, JSON.stringify(updatedFarm));
            } catch (storageErr) {}

            return prevFarms.map((f) => (f.id === updatedFarm.id ? updatedFarm : f));
          });

          return data;
        }
      } catch (error) {
        console.warn("Backend API offline or error:", error?.message || error);
        setApiError(error?.message || "Backend offline");
      } finally {
        inFlightRequests.delete(coordKey);
        setIsLoading(false);
      }
    })();

    inFlightRequests.set(coordKey, requestPromise);
    return requestPromise;
  };

  // =======================================================
  // AUTHENTICATION LOGIC (SERVER-SIDE SESSION & HTTPONLY COOKIE)
  // =======================================================
  const login = async (email, password) => {
    setIsLoading(true);
    setApiError(null);
    try {
      const response = await loginFarmer({
        email: (email || '').trim().toLowerCase(),
        password: (password || '').trim()
      });
      const data = response?.data;

      if (data?.success && data?.user) {
        const user = data.user;
        const userFarms = data.farms || (data.farm ? [data.farm] : []);
        const activeFarm = data.farm || userFarms[0];

        setCurrentUser(user);
        setIsAuthenticated(true);

        if (userFarms.length > 0) {
          setFarms(userFarms);
          setSelectedFarmId(activeFarm.id);
          try {
            localStorage.setItem(CACHE_KEY, JSON.stringify(activeFarm));
          } catch (e) {}
        }

        try {
          localStorage.setItem(USER_CACHE_KEY, JSON.stringify(user));
        } catch (e) {}

        // Trigger live satellite & weather analysis for active farm
        if (activeFarm?.location?.lat != null && activeFarm?.location?.lng != null) {
          fetchLiveFarmAnalysis({
            latitude: activeFarm.location.lat,
            longitude: activeFarm.location.lng,
            farmId: activeFarm.id
          }).catch(() => {});
        }

        setActivePage('dashboard');
        return { success: true, user, farm: activeFarm };
      } else {
        throw new Error(data?.error || 'Invalid credentials');
      }
    } catch (err) {
      const errorMsg = err?.response?.data?.error || err?.message || 'Invalid email or password.';
      setApiError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const registerFarmer = async (formData) => {
    setIsLoading(true);
    setApiError(null);
    try {
      const response = await registerFarmerApi(formData);
      const data = response?.data;

      if (data?.success && data?.user) {
        const user = data.user;
        const farm = data.farm;

        setCurrentUser(user);
        setIsAuthenticated(true);

        if (farm) {
          setFarms([farm]);
          setSelectedFarmId(farm.id);
          try {
            localStorage.setItem(CACHE_KEY, JSON.stringify(farm));
          } catch (e) {}
        }

        try {
          localStorage.setItem(USER_CACHE_KEY, JSON.stringify(user));
        } catch (e) {}

        setActivePage('location');
        return { success: true, user, farm };
      } else {
        throw new Error(data?.error || 'Registration failed');
      }
    } catch (err) {
      const errorMsg = err?.response?.data?.error || err?.message || 'Registration failed.';
      setApiError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await logoutFarmer();
    } catch (e) {
      console.warn('Logout notification error:', e);
    } finally {
      setIsAuthenticated(false);
      setCurrentUser(null);
      try {
        localStorage.removeItem(CACHE_KEY);
        localStorage.removeItem(USER_CACHE_KEY);
      } catch (e) {}
      setIsLoading(false);
    }
  };

  const updateLocation = (locationData) => {
    setFarms((prev) => {
      const updated = prev.map((f) => {
        if (f.id === selectedFarmId) {
          return {
            ...f,
            location: {
              ...f.location,
              ...locationData
            }
          };
        }
        return f;
      });
      try {
        const found = updated.find((f) => f.id === selectedFarmId);
        if (found) {
          localStorage.setItem(CACHE_KEY, JSON.stringify(found));
        }
      } catch (e) {}
      return updated;
    });

    setCurrentUser((prev) => {
      const updatedUser = {
        ...(prev || {}),
        location: {
          ...(prev?.location || {}),
          ...locationData
        }
      };
      try {
        localStorage.setItem(USER_CACHE_KEY, JSON.stringify(updatedUser));
      } catch (e) {}
      return updatedUser;
    });
  };

  const selectFarm = (farmId) => {
    setSelectedFarmId(farmId);
    const availableFarms = isAuthenticated ? farms : [...farms, ...DEMO_FARMS];
    const found = availableFarms.find((f) => f.id === farmId);
    if (found) {
      if (!isAuthenticated) {
        const userProfile = {
          farmerName: found.farmerName,
          email: found.email,
          phone: found.phone,
          farmName: found.farmName,
          cropType: found.cropType,
          cropStage: found.cropStage,
          fieldSizeAcres: found.fieldSizeAcres,
          location: found.location
        };
        setCurrentUser(userProfile);
        try {
          localStorage.setItem(USER_CACHE_KEY, JSON.stringify(userProfile));
        } catch (e) {}
      }
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(found));
      } catch (e) {}
    }
  };

  const markNotificationRead = (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  return (
    <AppContext.Provider
      value={{
        farms,
        selectedFarmId,
        currentFarm,
        currentUser,
        activePage,
        activeTab,
        notifications,
        isLoading,
        apiError,
        isAuthenticated,
        isAuthChecking,
        fetchLiveFarmAnalysis,
        login,
        registerFarmer,
        logout,
        updateLocation,
        selectFarm,
        setActivePage,
        setActiveTab,
        markNotificationRead
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
export const useAuth = () => useContext(AppContext);
export const AuthContext = AppContext;
export default AppContext;