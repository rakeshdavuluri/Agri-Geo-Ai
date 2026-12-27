import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import ReportModal from '../components/ReportModal';
import { FileCheck2, Printer } from 'lucide-react';

export default function ReportsPage() {
  const { currentFarm, currentUser } = useApp();
  const [showModal, setShowModal] = useState(false);

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-white border border-slate-200 space-y-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <FileCheck2 className="w-6 h-6 text-teal-600" />
              Paddy Crop Health & Stress Audit Reports
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Official Sentinel-2 satellite & XGBoost evaluation summary formatted for project review.
            </p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-sm flex items-center gap-2 cursor-pointer transition-all"
          >
            <Printer className="w-4 h-4" />
            <span>Generate & Print Report</span>
          </button>
        </div>

        <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <span className="font-bold text-slate-900">Active Audit Specimen:</span>
            <span className="text-emerald-700 font-semibold">{currentFarm?.farmName || 'Paddy Field'}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-lg bg-white border border-slate-200">
              <p className="text-slate-500 text-[10px] uppercase font-semibold">Farmer</p>
              <p className="font-bold text-slate-900">{currentUser?.farmerName || currentFarm?.farmerName || 'Registered Farmer'}</p>
            </div>
            <div className="p-3 rounded-lg bg-white border border-slate-200">
              <p className="text-slate-500 text-[10px] uppercase font-semibold">Variety & Stage</p>
              <p className="font-bold text-slate-900">
                {currentFarm?.cropType || 'Paddy'} ({currentFarm?.cropStage || 'Vegetative Stage'})
              </p>
            </div>
            <div className="p-3 rounded-lg bg-white border border-slate-200">
              <p className="text-slate-500 text-[10px] uppercase font-semibold">Classification</p>
              {(() => {
                const statusLabel = currentFarm?.aiPrediction?.status || currentFarm?.cropHealth?.status || 'Unavailable';
                const norm = String(statusLabel).toLowerCase();
                const statusColor = norm.includes('severe')
                  ? 'text-red-700'
                  : norm.includes('moderate')
                  ? 'text-amber-700'
                  : norm.includes('stress')
                  ? 'text-orange-700'
                  : norm.includes('healthy')
                  ? 'text-emerald-700'
                  : 'text-slate-700';
                const confLabel = currentFarm?.aiPrediction?.confidence != null
                  ? `${Number(currentFarm.aiPrediction.confidence).toFixed(2)}%`
                  : 'N/A';
                return (
                  <p className={`font-bold ${statusColor}`}>
                    {statusLabel} ({confLabel})
                  </p>
                );
              })()}
            </div>
          </div>
        </div>
      </div>

      {showModal && <ReportModal onClose={() => setShowModal(false)} />}
    </div>
  );
}
