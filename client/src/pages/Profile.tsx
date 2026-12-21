import React from 'react';

const Profile: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Profile</h1>
        <div className="card">
          <div className="card-body">
            <div className="space-y-6">
              <div>
                <label htmlFor="profile-full-name" className="block text-sm font-medium text-gray-700 mb-2">
                  Full Name
                </label>
                <input id="profile-full-name" type="text" className="input-field" defaultValue="John Doe" />
              </div>
              <div>
                <label htmlFor="profile-email" className="block text-sm font-medium text-gray-700 mb-2">
                  Email
                </label>
                <input id="profile-email" type="email" className="input-field" defaultValue="john@example.com" />
              </div>
              <div>
                <label htmlFor="profile-username" className="block text-sm font-medium text-gray-700 mb-2">
                  Username
                </label>
                <input id="profile-username" type="text" className="input-field" defaultValue="johndoe" />
              </div>
              <div>
                <label htmlFor="profile-phone" className="block text-sm font-medium text-gray-700 mb-2">
                  Phone
                </label>
                <input id="profile-phone" type="tel" className="input-field" defaultValue="+1234567890" />
              </div>
              <div>
                <button className="btn-primary">
                  Update Profile
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
