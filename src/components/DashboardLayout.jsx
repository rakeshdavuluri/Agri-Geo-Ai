import React from 'react';
import { Outlet, useLocation, useNavigate, NavLink } from 'react-router-dom';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import { ArrowLeft } from 'lucide-react';

export default function DashboardLayout() {
  const location = useLocation();
  const navigate = useNavigate();

  const isDashboard = location.pathname === '/dashboard';

  return (
    <div className="min-h-screen agri-bg-canvas text-slate-900 flex flex-col font-sans print:bg-white">
      
      {/* Persistent Navbar */}
      <Navbar />

      {/* Main Layout: Persistent Sidebar + Page View */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Persistent Sidebar */}
        <Sidebar />

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto w-full">
          
          {/* Mobile Navigation Tab Bar */}
          <div className="md:hidden flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none text-xs">
            <NavLink
              to="/dashboard"
              className={({ isActive }) =>
                `px-3.5 py-2 rounded-xl shrink-0 font-semibold transition-all ${isActive ? 'bg-[#14532d] text-white shadow-sm' : 'bg-white text-slate-700 border border-[#e6dfd0] hover:border-emerald-300'}`
              }
            >
              Overview
            </NavLink>
            <NavLink
              to="/satellite-analysis"
              className={({ isActive }) =>
                `px-3.5 py-2 rounded-xl shrink-0 font-semibold transition-all ${isActive ? 'bg-[#14532d] text-white shadow-sm' : 'bg-white text-slate-700 border border-[#e6dfd0] hover:border-emerald-300'}`
              }
            >
              Satellite Analysis
            </NavLink>
            <NavLink
              to="/weather"
              className={({ isActive }) =>
                `px-3.5 py-2 rounded-xl shrink-0 font-semibold transition-all ${isActive ? 'bg-[#14532d] text-white shadow-sm' : 'bg-white text-slate-700 border border-[#e6dfd0] hover:border-emerald-300'}`
              }
            >
              Weather
            </NavLink>
            <NavLink
              to="/prediction"
              className={({ isActive }) =>
                `px-3.5 py-2 rounded-xl shrink-0 font-semibold transition-all ${isActive ? 'bg-[#14532d] text-white shadow-sm' : 'bg-white text-slate-700 border border-[#e6dfd0] hover:border-emerald-300'}`
              }
            >
              AI Prediction
            </NavLink>
          </div>

          {/* Secondary Page Back Button (Requirement: Top Left "← Back to Dashboard") */}
          {!isDashboard && (
            <div className="flex items-center justify-between pb-3 border-b border-[#e6dfd0]">
              <button
                onClick={() => navigate('/dashboard')}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-paddy-50 text-paddy-800 hover:text-paddy-900 border border-[#e6dfd0] hover:border-paddy-300 text-xs font-bold transition-all shadow-sm cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Dashboard</span>
              </button>
            </div>
          )}

          {/* Page Content Render Area */}
          <Outlet />

        </main>
      </div>

    </div>
  );
}
