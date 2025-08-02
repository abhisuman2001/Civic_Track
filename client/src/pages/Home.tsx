import React from 'react';
import { useLocation } from '../contexts/LocationContext';

const Home: React.FC = () => {
  const { location } = useLocation();

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-primary-600 to-primary-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold mb-6">
              Build Better Communities
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-primary-100">
              Report local issues, track their progress, and make your neighborhood better
            </p>
            <div className="space-x-4">
              <a href="/create-issue" className="bg-white text-primary-600 hover:bg-gray-100 font-bold py-3 px-8 rounded-lg transition-colors">
                Report an Issue
              </a>
              <a href="/map" className="border-2 border-white text-white hover:bg-white hover:text-primary-600 font-bold py-3 px-8 rounded-lg transition-colors">
                Explore Map
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              How CivicTrack Works
            </h2>
            <p className="text-lg text-gray-600">
              Simple, effective civic engagement for everyone
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="bg-primary-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">📍</span>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Report Issues</h3>
              <p className="text-gray-600">
                Easily report local problems with photos and GPS location
              </p>
            </div>

            <div className="text-center">
              <div className="bg-primary-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">📊</span>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Track Progress</h3>
              <p className="text-gray-600">
                Monitor the status of your reports in real-time
              </p>
            </div>

            <div className="text-center">
              <div className="bg-primary-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">🏘️</span>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Build Community</h3>
              <p className="text-gray-600">
                Work together to improve your neighborhood
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Statistics Section */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8 text-center">
            <div>
              <div className="text-3xl font-bold text-primary-600 mb-2">1,234</div>
              <div className="text-gray-600">Issues Reported</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-success-600 mb-2">897</div>
              <div className="text-gray-600">Issues Resolved</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-primary-600 mb-2">567</div>
              <div className="text-gray-600">Active Citizens</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-warning-600 mb-2">23</div>
              <div className="text-gray-600">Average Resolution Days</div>
            </div>
          </div>
        </div>
      </section>

      {/* Call to Action */}
      <section className="py-16 bg-primary-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Ready to Make a Difference?
          </h2>
          <p className="text-xl text-primary-100 mb-8">
            Join thousands of citizens working to improve their communities
          </p>
          <a href="/register" className="bg-white text-primary-600 hover:bg-gray-100 font-bold py-3 px-8 rounded-lg transition-colors">
            Get Started Today
          </a>
        </div>
      </section>

      {/* Location Status */}
      {location && (
        <div className="fixed bottom-4 right-4 bg-white shadow-lg rounded-lg p-4 border border-gray-200">
          <div className="text-sm text-gray-600">
            📍 Location: {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
          </div>
        </div>
      )}
    </div>
  );
};

export default Home;
