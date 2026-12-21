import express from 'express';
import { createServer, Server as HttpServer } from 'http';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import { rateLimit } from 'express-rate-limit';
import { DatabaseService } from './services/databaseService';
import { SocketService } from './services/socketService';
import config from './config';

// Import routes
import authRoutes from './routes/authRoutes';
import issueRoutes from './routes/issueRoutes';
import adminRoutes from './routes/adminRoutes';
import userRoutes from './routes/userRoutes';
import commentRoutes from './routes/commentRoutes';
import voteRoutes from './routes/voteRoutes';

/**
 * Main application class
 */
class App {
  public app: express.Application;
  public server: HttpServer;
  
  constructor() {
    this.app = express();
    this.server = createServer(this.app);
    
    this.initializeMiddleware();
    this.initializeRoutes();
    this.initializeErrorHandling();
  }

  private initializeMiddleware(): void {
    // Security middleware
    this.app.use(helmet({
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

    // CORS configuration
    this.app.use(cors({
      origin: config.corsOrigin,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization']
    }));

    // Rate limiting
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
    this.app.use('/api/', limiter);

    // Compression
    this.app.use(compression());

    // Logging
    if (config.nodeEnv === 'development') {
      this.app.use(morgan('dev'));
    } else {
      this.app.use(morgan('combined'));
    }

    // Body parsing
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    // Health check endpoint
    this.app.get('/health', (req, res) => {
      res.json({
        status: 'success',
        message: 'CivicTrack API is running',
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
      });
    });
  }

  private initializeRoutes(): void {
    // API routes
    this.app.use('/api/auth', authRoutes);
    this.app.use('/api/issues', issueRoutes);
    this.app.use('/api/admin', adminRoutes);
    this.app.use('/api/users', userRoutes);
    this.app.use('/api/comments', commentRoutes);
    this.app.use('/api/votes', voteRoutes);

    // 404 handler for API routes
    this.app.use('/api/*', (req, res) => {
      res.status(404).json({
        status: 'error',
        message: 'API endpoint not found'
      });
    });

    // Root endpoint
    this.app.get('/', (req, res) => {
      res.json({
        status: 'success',
        message: 'Welcome to CivicTrack API',
        version: '1.0.0',
        documentation: '/api/docs'
      });
    });
  }

  private initializeErrorHandling(): void {
    // Global error handler
    this.app.use((
      error: Error,
      req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      console.error('Global error handler:', error);

      // Don't leak error details in production
      const isDevelopment = config.nodeEnv === 'development';
      
      res.status(500).json({
        status: 'error',
        message: 'Internal server error',
        ...(isDevelopment && { error: error.message, stack: error.stack })
      });
    });

    // 404 handler for non-API routes
    this.app.use('*', (req, res) => {
      res.status(404).json({
        status: 'error',
        message: 'Route not found'
      });
    });
  }

  public async start(): Promise<void> {
    try {
      // Initialize database
      await DatabaseService.initialize();

      // Initialize Socket.IO
      SocketService.initialize(this.server);

      // Start server
      this.server.listen(config.port, () => {
        console.log(`
🚀 CivicTrack API Server Started
🌐 Environment: ${config.nodeEnv}
📡 Port: ${config.port}
🔗 Health Check: http://localhost:${config.port}/health
📚 API Base: http://localhost:${config.port}/api
        `);
      });

      // Graceful shutdown handlers
      process.on('SIGTERM', this.gracefulShutdown.bind(this));
      process.on('SIGINT', this.gracefulShutdown.bind(this));
      process.on('uncaughtException', (error) => {
        console.error('Uncaught Exception:', error);
        void this.gracefulShutdown();
      });
      process.on('unhandledRejection', (reason, promise) => {
        console.error('Unhandled Rejection at:', promise, 'reason:', reason);
        void this.gracefulShutdown();
      });

    } catch (error) {
      console.error('Failed to start server:', error);
      process.exit(1);
    }
  }

  private async gracefulShutdown(): Promise<void> {
    console.log('\n🛑 Graceful shutdown initiated...');

    try {
      // Close Socket.IO server
      const socketService = SocketService.getInstance();
      socketService.close();

      // Close database connections
      await DatabaseService.close();

      // Close HTTP server
      this.server.close(() => {
        console.log('✅ Server closed successfully');
        process.exit(0);
      });

      // Force exit after 10 seconds
      setTimeout(() => {
        console.error('❌ Could not close connections in time, forcefully shutting down');
        process.exit(1);
      }, 10000);

    } catch (error) {
      console.error('❌ Error during graceful shutdown:', error);
      process.exit(1);
    }
  }
}

// Start the application
const app = new App();
app.start().catch((error) => {
  console.error('❌ Failed to start application:', error);
  process.exit(1);
});
