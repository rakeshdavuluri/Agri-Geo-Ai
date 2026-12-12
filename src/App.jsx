import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';

import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import LocationPage from './pages/LocationPage';

import DashboardLayout from './components/DashboardLayout';
import DashboardOverviewPage from './pages/DashboardOverviewPage';
import SatelliteAnalysisPage from './pages/SatelliteAnalysisPage';
import WeatherPage from './pages/WeatherPage';
import PredictionPage from './pages/PredictionPage';
import MapPage from './pages/MapPage';
import ReportsPage from './pages/ReportsPage';
import { Sprout, Loader2 } from 'lucide-react';

/**
 * Route protection wrapper that validates server-side farmer authentication.
 * Displays a non-intrusive loading indicator during session restoration.
 */
function ProtectedRoute({ children }) {
  const { isAuthenticated, isAuthChecking } = useApp();

  if (isAuthChecking) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 font-sans">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center shadow-md">
            <Sprout className="w-6 h-6 text-white stroke-[2.5]" />
          </div>
          <span className="text-lg font-bold text-slate-800">Agri Geo AI</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
          <Loader2 className="w-4 h-4 text-emerald-600 animate-spin" />
          <span>Verifying farmer session...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return children;
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Authentication & Setup Routes */}
          <Route path="/" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Protected Farm Location Setup */}
          <Route
            path="/location"
            element={
              <ProtectedRoute>
                <LocationPage />
              </ProtectedRoute>
            }
          />

          {/* Authenticated Dashboard Sub-Routes wrapped with Persistent DashboardLayout */}
          <Route
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<DashboardOverviewPage />} />
            <Route path="/satellite-analysis" element={<SatelliteAnalysisPage />} />
            <Route path="/weather" element={<WeatherPage />} />
            <Route path="/prediction" element={<PredictionPage />} />
            <Route path="/map" element={<MapPage />} />
            <Route path="/reports" element={<ReportsPage />} />
          </Route>

          {/* Catch-all redirect to Login */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
