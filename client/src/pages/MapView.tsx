import React from 'react';

const MapView: React.FC = () => {
  return (
    <div className="h-screen">
      <div className="h-full bg-gray-200 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Interactive Map</h2>
          <p className="text-gray-600 mb-4">Map integration coming soon...</p>
          <div className="bg-white p-8 rounded-lg shadow-soft max-w-md">
            <p className="text-sm text-gray-500">
              This will show all reported issues on an interactive map with filtering capabilities.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MapView;
