import React from 'react';
import SatelliteAnalysisModal from '../components/SatelliteAnalysisModal';

export default function SatelliteAnalysisPage() {
  return (
    <div className="space-y-6">
      {/* Renders full page view of Satellite Crop Analysis */}
      <SatelliteAnalysisModal onClose={null} />
    </div>
  );
}
