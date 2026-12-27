import React from 'react';
import { useNavigate } from 'react-router-dom';
import SatelliteAnalysisModal from '../components/SatelliteAnalysisModal';

export default function SatelliteAnalysisPage() {
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      {/* Renders full page view of Satellite Crop Analysis */}
      <SatelliteAnalysisModal onClose={() => navigate('/dashboard')} />
    </div>
  );
}
