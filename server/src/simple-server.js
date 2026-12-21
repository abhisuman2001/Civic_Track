const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const knex = require('knex');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Joi = require('joi');
const { Server } = require('socket.io');
const http = require('http');
require('dotenv').config();

// Configuration
const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || 'fallback-secret-key',
  jwtExpiry: process.env.JWT_EXPIRY || '7d',
  dbPath: process.env.DB_PATH || './database.sqlite',
  bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS || '12', 10),
  rateLimitWindow: parseInt(process.env.RATE_LIMIT_WINDOW || '15', 10) * 60 * 1000,
  rateLimitMaxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000'
};

// Database setup
const db = knex({
  client: 'sqlite3',
  connection: {
    filename: config.dbPath
  },
  useNullAsDefault: true
});

// Express app setup
const app = express();
const server = http.createServer(app);

// Socket.IO setup
const io = new Server(server, {
  cors: {
    origin: config.corsOrigin,
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Middleware
app.use(helmet({
  crossOriginEmbedderPolicy: false,
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));

app.use(cors({
  origin: config.corsOrigin,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

const limiter = rateLimit({
  windowMs: config.rateLimitWindow,
  max: config.rateLimitMaxRequests,
  message: {
    status: 'error',
    message: 'Too many requests, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false
});
app.use('/api/', limiter);

app.use(compression());
app.use(morgan(config.nodeEnv === 'development' ? 'dev' : 'combined'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'success',
    message: 'CivicTrack API is running',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Authentication middleware
const authenticateOptionalToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      next();
      return;
    }

    const decoded = jwt.verify(token, config.jwtSecret);
    const user = await db('users')
      .where({ id: decoded.userId, is_active: true })
      .first();

    if (user) {
      req.user = user;
    }

    next();
  } catch (error) {
    next();
  }
};

// Auth routes
const authSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  username: Joi.string().alphanum().min(3).max(30).required(),
  password: Joi.string().min(6).required(),
  full_name: Joi.string().min(2).max(100).required(),
  phone: Joi.string().optional()
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { error, value } = authSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: error.details.map(detail => ({
          field: detail.path[0],
          message: detail.message
        }))
      });
    }

    const { email, password } = value;
    const user = await db('users')
      .where('email', email)
      .where('is_active', true)
      .first();

    if (!user) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid email or password'
      });
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid email or password'
      });
    }

    await db('users')
      .where('id', user.id)
      .update({ last_login: new Date() });

    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      config.jwtSecret,
      { expiresIn: config.jwtExpiry }
    );

    const { password: _, ...userWithoutPassword } = user;

    return res.json({
      status: 'success',
      message: 'Login successful',
      data: {
        user: userWithoutPassword,
        token
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Login failed'
    });
  }
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const { error, value } = registerSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: error.details.map(detail => ({
          field: detail.path[0],
          message: detail.message
        }))
      });
    }

    const { email, username, password, full_name, phone } = value;

    const existingUser = await db('users')
      .where('email', email)
      .orWhere('username', username)
      .first();

    if (existingUser) {
      return res.status(400).json({
        status: 'error',
        message: existingUser.email === email 
          ? 'Email already registered' 
          : 'Username already taken'
      });
    }

    const hashedPassword = await bcrypt.hash(password, config.bcryptRounds);

    const [userId] = await db('users').insert({
      email,
      username,
      password: hashedPassword,
      full_name,
      phone,
      role: 'citizen',
      is_verified: false,
      is_active: true,
      created_at: new Date(),
      updated_at: new Date()
    }).returning('id');

    const user = await db('users')
      .select('id', 'email', 'username', 'full_name', 'phone', 'is_verified', 'role', 'created_at', 'updated_at', 'is_active')
      .where('id', userId)
      .first();

    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      config.jwtSecret,
      { expiresIn: config.jwtExpiry }
    );

    return res.status(201).json({
      status: 'success',
      message: 'User registered successfully',
      data: {
        user,
        token
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Registration failed'
    });
  }
});

// Issue routes
const createIssueSchema = Joi.object({
  title: Joi.string().min(5).max(200).required(),
  description: Joi.string().min(10).max(2000).required(),
  category: Joi.string().valid('roads', 'lighting', 'water_supply', 'cleanliness', 'public_safety', 'obstructions').required(),
  latitude: Joi.number().min(-90).max(90).required(),
  longitude: Joi.number().min(-180).max(180).required(),
  address: Joi.string().min(5).max(500).required(),
  images: Joi.array().items(Joi.string()).max(3).optional(),
  is_anonymous: Joi.boolean().optional(),
  priority: Joi.string().valid('low', 'medium', 'high', 'urgent').optional()
});

app.post('/api/issues', authenticateOptionalToken, async (req, res) => {
  try {
    const { error, value } = createIssueSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: error.details.map(detail => ({
          field: detail.path[0],
          message: detail.message
        }))
      });
    }

    const issueData = value;

    const categoryMap = {
      'roads': 1,
      'lighting': 2,
      'water_supply': 3,
      'cleanliness': 4,
      'public_safety': 5,
      'obstructions': 6
    };
    
    const categoryId = categoryMap[issueData.category] || 1;

    const [issue] = await db('issues')
      .insert({
        title: issueData.title,
        description: issueData.description,
        category_id: categoryId,
        latitude: issueData.latitude,
        longitude: issueData.longitude,
        address: issueData.address,
        images: JSON.stringify(issueData.images || []),
        user_id: req.user?.id || null,
        is_anonymous: issueData.is_anonymous || false,
        priority: issueData.priority || 'medium',
        status: 'pending'
      })
      .returning('*');

    const completeIssue = await db('issues')
      .select([
        'issues.*',
        'users.username as reporter_username',
        'categories.name as category_name'
      ])
      .leftJoin('users', 'issues.user_id', 'users.id')
      .leftJoin('categories', 'issues.category_id', 'categories.id')
      .where('issues.id', issue.id)
      .first();

    // Emit real-time update
    io.emit('issue:new', completeIssue);

    return res.status(201).json({
      status: 'success',
      message: 'Issue created successfully',
      data: completeIssue
    });
  } catch (error) {
    console.error('Create issue error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Failed to create issue'
    });
  }
});

app.get('/api/issues', authenticateOptionalToken, async (req, res) => {
  try {
    const {
      status,
      category,
      priority,
      page = 1,
      limit = 20,
      sort_by = 'created_at',
      sort_order = 'desc'
    } = req.query;

    let query = db('issues')
      .select([
        'issues.*',
        'reporter.username as reporter_username',
        'categories.name as category_name'
      ])
      .leftJoin('users as reporter', 'issues.user_id', 'reporter.id')
      .leftJoin('categories', 'issues.category_id', 'categories.id')
      .where('issues.is_hidden', false);

    if (status) {
      const statusArray = Array.isArray(status) ? status : [status];
      query = query.whereIn('issues.status', statusArray);
    }

    if (category) {
      query = query.where('categories.name', category);
    }

    if (priority) {
      const priorityArray = Array.isArray(priority) ? priority : [priority];
      query = query.whereIn('issues.priority', priorityArray);
    }

    const totalQuery = query.clone();
    const [{ count }] = await totalQuery.count('* as count');
    const total = parseInt(count);

    const offset = (parseInt(page) - 1) * parseInt(limit);
    const issues = await query
      .orderBy(`issues.${sort_by}`, sort_order)
      .limit(parseInt(limit))
      .offset(offset);

    const totalPages = Math.ceil(total / parseInt(limit));
    const currentPage = parseInt(page);

    res.json({
      status: 'success',
      data: issues,
      pagination: {
        page: currentPage,
        limit: parseInt(limit),
        total,
        total_pages: totalPages,
        has_next: currentPage < totalPages,
        has_prev: currentPage > 1
      }
    });
  } catch (error) {
    console.error('Get issues error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch issues'
    });
  }
});

// Admin routes
app.get('/api/admin/dashboard', authenticateOptionalToken, async (req, res) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({
        status: 'error',
        message: 'Admin access required'
      });
    }

    const [totalIssues] = await db('issues').count('* as count');
    const [pendingIssues] = await db('issues').where('status', 'pending').count('* as count');
    const [resolvedIssues] = await db('issues').where('status', 'resolved').count('* as count');
    const [totalUsers] = await db('users').where('is_active', true).count('* as count');

    const recentIssues = await db('issues')
      .select([
        'issues.*',
        'users.username as reporter_username',
        'categories.name as category_name'
      ])
      .leftJoin('users', 'issues.user_id', 'users.id')
      .leftJoin('categories', 'issues.category_id', 'categories.id')
      .orderBy('issues.created_at', 'desc')
      .limit(10);

    return res.json({
      status: 'success',
      data: {
        total_issues: parseInt(totalIssues.count),
        pending_issues: parseInt(pendingIssues.count),
        resolved_issues: parseInt(resolvedIssues.count),
        total_users: parseInt(totalUsers.count),
        recent_issues: recentIssues
      }
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Failed to fetch dashboard data'
    });
  }
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    status: 'success',
    message: 'Welcome to CivicTrack API',
    version: '1.0.0'
  });
});

// 404 handler
app.use('/api/*', (req, res) => {
  res.status(404).json({
    status: 'error',
    message: 'API endpoint not found'
  });
});

// Global error handler
app.use((error, req, res, next) => {
  console.error('Global error handler:', error);
  
  res.status(500).json({
    status: 'error',
    message: 'Internal server error',
    ...(config.nodeEnv === 'development' && { error: error.message })
  });
});

// Socket.IO events
io.on('connection', (socket) => {
  console.log(`👤 User connected: ${socket.id}`);

  socket.on('join:room', (roomId) => {
    socket.join(roomId);
    console.log(`📍 User ${socket.id} joined room: ${roomId}`);
  });

  socket.on('disconnect', () => {
    console.log(`👋 User disconnected: ${socket.id}`);
  });
});

// Start server
const startServer = async () => {
  try {
    // Test database connection
    await db.raw('SELECT 1');
    console.log('✅ Database connection established');

    server.listen(config.port, () => {
      console.log(`
🚀 CivicTrack API Server Started
🌐 Environment: ${config.nodeEnv}
📡 Port: ${config.port}
🔗 Health Check: http://localhost:${config.port}/health
📚 API Base: http://localhost:${config.port}/api
      `);
    });

    // Graceful shutdown
    process.on('SIGTERM', () => {
      console.log('🛑 Graceful shutdown initiated...');
      server.close(() => {
        db.destroy();
        console.log('✅ Server closed successfully');
        process.exit(0);
      });
    });

    process.on('SIGINT', () => {
      console.log('🛑 Graceful shutdown initiated...');
      server.close(() => {
        db.destroy();
        console.log('✅ Server closed successfully');
        process.exit(0);
      });
    });

  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

void startServer();
