<<<<<<< HEAD
# Civic_Track
Empower citizens to easily report local issues such as road damage, garbage, and water leaks. Seamlessly track the resolution of these issues and foster effortless engagement within your local community.
=======
# CivicTrack - Civic Issue Reporting Platform

CivicTrack is a comprehensive web application that empowers citizens to report local civic issues and track their resolution in real-time. Built with modern web technologies, it provides a seamless experience for both citizens and administrators.

## 🌟 Features

### For Citizens
- **GPS-Based Issue Reporting**: Report issues with precise location data
- **Category-Based Organization**: Roads, Lighting, Water Supply, Cleanliness, Public Safety, Obstructions
- **Anonymous & Verified Reporting**: Choose to report anonymously or with your verified account
- **Real-Time Status Tracking**: Get notified when your reported issues are updated
- **Interactive Map View**: Visualize all issues in your neighborhood on an interactive map
- **Local Visibility**: Only see issues within 3-5km radius based on your location
- **Photo Attachments**: Upload up to 3 photos per issue report
- **Community Engagement**: Upvote important issues to increase visibility

### For Administrators
- **Comprehensive Dashboard**: Analytics and overview of all reported issues
- **Issue Management**: Update status, assign issues, add official comments
- **Spam Detection**: Automatic hiding of issues flagged by multiple users
- **User Management**: Manage user accounts and permissions
- **Advanced Analytics**: Track resolution times, popular categories, and user engagement
- **Role-Based Access**: Admin and moderator roles with different permissions

### Technical Features
- **Real-Time Updates**: Socket.IO integration for live status updates
- **Mobile Responsive**: Optimized for mobile devices and tablets
- **Progressive Web App**: Works offline and can be installed on devices
- **Secure Authentication**: JWT-based authentication with refresh tokens
- **Location-Based Filtering**: Automatic filtering by geographical proximity
- **Advanced Search**: Filter by status, category, priority, and distance

## 🚀 Technology Stack

### Frontend
- **React 18** with TypeScript for type safety
- **Tailwind CSS** for modern, responsive styling
- **React Router** for client-side routing
- **Leaflet & React-Leaflet** for interactive maps
- **Socket.IO Client** for real-time communication
- **React Hook Form** for form management
- **Axios** for API communication
- **React Hot Toast** for notifications

### Backend
- **Node.js** with Express framework
- **TypeScript** for type safety
- **PostgreSQL** for robust data storage
- **Knex.js** for database migrations and queries
- **Socket.IO** for real-time features
- **JWT** for secure authentication
- **Bcrypt** for password hashing
- **Multer** for file uploads
- **Joi** for input validation

### Database Schema
- **Users**: Authentication and profile management
- **Issues**: Core issue reporting with geolocation
- **Comments**: Community and official responses
- **Status History**: Complete audit trail of status changes
- **Flags**: Spam detection and moderation
- **Upvotes**: Community engagement tracking
- **Notifications**: Real-time user notifications

## 📋 Prerequisites

Before running this project, make sure you have:

- **Node.js** (v16 or higher)
- **PostgreSQL** (v12 or higher)
- **npm** or **yarn** package manager
- **Git** for version control

## 🛠️ Installation & Setup

### 1. Clone the Repository
```bash
git clone https://github.com/your-repo/civictrack.git
cd civictrack
```

### 2. Install Dependencies
```bash
# Install root dependencies
npm run install:all

# Or install individually:
npm install
cd server && npm install
cd ../client && npm install
```

### 3. Database Setup
```bash
# Create PostgreSQL database
createdb civictrack_dev

# Copy and configure environment variables
cd server
cp .env.example .env
# Edit .env with your database credentials and other settings

# Run database migrations
npm run db:migrate

# (Optional) Seed with sample data
npm run db:seed
```

### 4. Environment Configuration

Create a `.env` file in the server directory with:

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_password
DB_NAME=civictrack_dev

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d

# Server Configuration
PORT=3001
HOST=localhost
NODE_ENV=development

# CORS Configuration
CORS_ORIGIN=http://localhost:3000
```

Create a `.env` file in the client directory with:

```env
REACT_APP_API_URL=http://localhost:3001/api
REACT_APP_SOCKET_URL=http://localhost:3001
```

## 🚀 Running the Application

### Development Mode (Recommended)
```bash
# Run both frontend and backend concurrently
npm run dev
```

This will start:
- Backend server on http://localhost:3001
- Frontend development server on http://localhost:3000

### Production Mode
```bash
# Build the application
npm run build

# Start production server
npm start
```

## 📱 Usage Guide

### Getting Started
1. **Visit the Application**: Open http://localhost:3000
2. **Allow Location Access**: Enable GPS for location-based features
3. **Create Account**: Register with email or browse as anonymous user
4. **Explore Map**: View existing issues in your area
5. **Report Issues**: Click "Report Issue" to submit new civic problems

### Reporting an Issue
1. **Choose Category**: Select from Roads, Lighting, Water, etc.
2. **Add Details**: Provide title and description
3. **Add Location**: GPS auto-detection or manual selection
4. **Upload Photos**: Add up to 3 images (optional)
5. **Submit**: Choose anonymous or verified submission

### Tracking Issues
- **Dashboard**: View all your reported issues
- **Notifications**: Get real-time updates on status changes
- **Map View**: See issues geographically
- **Filters**: Filter by status, category, or distance

## 🔧 Development

### Project Structure
```
civictrack/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── pages/          # Route-based page components
│   │   ├── contexts/       # React contexts (Auth, Location)
│   │   ├── hooks/          # Custom React hooks
│   │   ├── services/       # API and external services
│   │   └── utils/          # Utility functions
├── server/                 # Node.js backend
│   ├── src/
│   │   ├── routes/         # API route handlers
│   │   ├── middleware/     # Express middleware
│   │   ├── models/         # Database models
│   │   ├── services/       # Business logic services
│   │   ├── database/       # Migrations and seeds
│   │   └── utils/          # Utility functions
└── package.json           # Root package configuration
```

### Available Scripts

#### Root Level
- `npm run dev` - Start both frontend and backend in development mode
- `npm run build` - Build both frontend and backend for production
- `npm run install:all` - Install dependencies for all packages

#### Server Scripts
- `npm run dev` - Start backend with nodemon (auto-reload)
- `npm run build` - Compile TypeScript to JavaScript
- `npm start` - Start production server
- `npm run db:migrate` - Run database migrations
- `npm run db:seed` - Seed database with sample data

#### Client Scripts
- `npm start` - Start React development server
- `npm run build` - Build React app for production
- `npm test` - Run tests

## 🔒 Security Features

- **Input Validation**: Server-side validation using Joi
- **SQL Injection Protection**: Parameterized queries with Knex.js
- **XSS Protection**: Helmet.js security headers
- **CSRF Protection**: Secure cookie configuration
- **Rate Limiting**: API request rate limiting
- **Password Security**: Bcrypt hashing with salt
- **JWT Security**: Secure token generation and validation

## 🗺️ API Documentation

### Authentication Endpoints
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - User logout

### Issue Management
- `GET /api/issues` - Get filtered issues with pagination
- `POST /api/issues` - Create new issue
- `GET /api/issues/:id` - Get issue details
- `PUT /api/issues/:id` - Update issue (admin only)
- `POST /api/issues/:id/comments` - Add comment
- `POST /api/issues/:id/upvote` - Upvote/downvote issue
- `POST /api/issues/:id/flag` - Flag issue as spam

### User Management
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update user profile

### Admin Endpoints
- `GET /api/admin/dashboard` - Admin analytics
- `GET /api/admin/issues` - All issues management
- `GET /api/admin/users` - User management
- `POST /api/admin/users/:id/ban` - Ban user

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:
- Create an issue on GitHub
- Check the documentation
- Review existing issues for solutions

## 🏆 Acknowledgments

- Built for the Odoo Hackathon CGC
- Inspired by civic engagement and community improvement
- Thanks to all contributors and testers

---

**CivicTrack** - Empowering citizens to build better communities through technology.
>>>>>>> e462b81d (Admin Dashboard Working Properly)
