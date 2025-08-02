import React from 'react';

const IssueDetail: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Issue Details</h1>
        <div className="card">
          <div className="card-body">
            <div className="mb-6">
              <span className="badge-warning">In Progress</span>
              <h2 className="text-2xl font-bold text-gray-900 mt-2">Pothole on Main Street</h2>
              <p className="text-gray-600 mt-2">Category: Roads</p>
            </div>
            <p className="text-gray-700 mb-6">
              There is a large pothole on Main Street near the intersection with Oak Avenue. 
              It's causing damage to vehicles and creating a safety hazard.
            </p>
            <div className="border-t pt-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Status History</h3>
              <div className="space-y-3">
                <div className="flex items-center space-x-3">
                  <div className="w-3 h-3 bg-warning-500 rounded-full"></div>
                  <div>
                    <p className="text-sm font-medium">Status changed to In Progress</p>
                    <p className="text-xs text-gray-500">2 hours ago</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="w-3 h-3 bg-primary-500 rounded-full"></div>
                  <div>
                    <p className="text-sm font-medium">Issue acknowledged</p>
                    <p className="text-xs text-gray-500">1 day ago</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="w-3 h-3 bg-gray-400 rounded-full"></div>
                  <div>
                    <p className="text-sm font-medium">Issue reported</p>
                    <p className="text-xs text-gray-500">3 days ago</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default IssueDetail;
