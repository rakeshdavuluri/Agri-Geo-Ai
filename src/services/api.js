import axios from "axios";

const getBaseUrl = () => {
  if (typeof window !== "undefined" && window.location.hostname === "localhost") {
    return "http://localhost:8000";
  }
  return "http://127.0.0.1:8000";
};

const API_BASE_URL = getBaseUrl();


let inMemoryCsrfToken = null;

export const setCsrfToken = (token) => {
  inMemoryCsrfToken = token;
};

export const getStoredCsrfToken = () => {
  if (inMemoryCsrfToken) return inMemoryCsrfToken;
  if (typeof document !== "undefined") {
    const match = document.cookie.match(new RegExp("(^|;\\s*)XSRF-TOKEN=([^;]*)"));
    if (match) return decodeURIComponent(match[2]);
  }
  return null;
};

const API = axios.create({
  baseURL: API_BASE_URL,
  timeout: 25000,
  withCredentials: true, // Secure HttpOnly cookie transport across CORS
  xsrfCookieName: "XSRF-TOKEN",
  xsrfHeaderName: "X-CSRF-Token",
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach CSRF Token for state-changing HTTP methods
API.interceptors.request.use((config) => {
  const method = (config.method || "").toUpperCase();
  if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    const token = getStoredCsrfToken();
    if (token) {
      config.headers["X-CSRF-Token"] = token;
    }
  }
  return config;
});

// Capture and synchronize CSRF tokens returned in API responses
API.interceptors.response.use(
  (response) => {
    if (response?.data?.csrfToken) {
      setCsrfToken(response.data.csrfToken);
    }
    return response;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// ============================================================================
// AUTHENTICATION API ENDPOINTS
// ============================================================================

export const registerFarmerApi = async (formData) => {
  const response = await API.post("/api/auth/register", formData);
  if (response?.data?.csrfToken) {
    setCsrfToken(response.data.csrfToken);
  }
  return response;
};

export const loginFarmer = async (credentials) => {
  const response = await API.post("/api/auth/login", credentials);
  if (response?.data?.csrfToken) {
    setCsrfToken(response.data.csrfToken);
  }
  return response;
};

export const getCurrentSession = async () => {
  const response = await API.get("/api/auth/me");
  if (response?.data?.csrfToken) {
    setCsrfToken(response.data.csrfToken);
  }
  return response;
};

export const logoutFarmer = async () => {
  const response = await API.post("/api/auth/logout");
  setCsrfToken(null);
  return response;
};

export const getCsrfTokenApi = async () => {
  const response = await API.get("/api/auth/csrf");
  if (response?.data?.csrfToken) {
    setCsrfToken(response.data.csrfToken);
  }
  return response;
};

// ============================================================================
// FARM & TELEMETRY ENDPOINTS
// ============================================================================

/**
 * Fetches combined farm analysis including Sentinel-2 multispectral indices,
 * weather telemetry, XGBoost crop stress prediction, and AI recommendations.
 * 
 * @param {Object} params Query parameters (latitude, longitude, live)
 * @returns {Promise} Axios response promise
 */
export const getFarmAnalysis = async (params = {}) => {
  return API.get("/farm-analysis", { params, timeout: 60000 });
};

/**
 * Saves farm location coordinates (latitude, longitude) and locationName to the backend.
 * Uses authenticated /api/farm-location with CSRF protection, with fallback to /farm-location.
 * 
 * @param {Object} locationData { latitude, longitude, locationName }
 * @returns {Promise} Axios response promise
 */
export const saveFarmLocation = async (locationData) => {
  try {
    return await API.post("/api/farm-location", locationData);
  } catch (err) {
    // If 404 or legacy route fallback
    if (err?.response?.status === 404) {
      return await API.post("/farm-location", locationData);
    }
    throw err;
  }
};

/**
 * Fetches farm details stored in backend SQLite database for the authenticated farmer.
 */
export const getFarms = async (farmId = null) => {
  const url = farmId ? `/api/farm/${farmId}` : "/api/farm";
  return API.get(url);
};

/**
 * Fetches historical satellite observations & crop-monitoring telemetry for a farm.
 */
export const getFarmHistory = async (farmId) => {
  return API.get(`/api/farm/${farmId}/history`);
};

/**
 * Fetches weather telemetry & forecast.
 */
export const getWeatherTelemetry = async (params = {}) => {
  return API.get("/api/weather", { params });
};

/**
 * Fetches satellite spectral bands and indices metadata.
 */
export const getSatelliteMetadata = async (params = {}) => {
  return API.get("/api/satellite", { params });
};

/**
 * Posts feature parameters to XGBoost stress classification model.
 */
export const predictCropStress = async (payload) => {
  return API.post("/api/predict", payload);
};

/**
 * Fetches trained XGBoost model metadata, feature_importances_, and evaluation metrics.
 */
export const getModelInfo = async () => {
  return API.get("/api/predict");
};

/**
 * Geocodes a search string using the Flask backend geocoding endpoint.
 * 
 * @param {string} query Search text
 * @returns {Promise} Axios response promise
 */
export const geocodeLocation = async (query) => {
  return API.get("/api/geocode", { params: { q: query } });
};

export default API;