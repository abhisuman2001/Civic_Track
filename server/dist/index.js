"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const http_1 = require("http");
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const compression_1 = __importDefault(require("compression"));
const morgan_1 = __importDefault(require("morgan"));
const express_rate_limit_1 = require("express-rate-limit");
const databaseService_1 = require("./services/databaseService");
const socketService_1 = require("./services/socketService");
const config_1 = __importDefault(require("./config"));
const authRoutes_1 = __importDefault(require("./routes/authRoutes"));
const issueRoutes_1 = __importDefault(require("./routes/issueRoutes"));
const adminRoutes_1 = __importDefault(require("./routes/adminRoutes"));
const userRoutes_1 = __importDefault(require("./routes/userRoutes"));
const commentRoutes_1 = __importDefault(require("./routes/commentRoutes"));
const voteRoutes_1 = __importDefault(require("./routes/voteRoutes"));
class App {
    constructor() {
        this.app = (0, express_1.default)();
        this.server = (0, http_1.createServer)(this.app);
        this.initializeMiddleware();
        this.initializeRoutes();
        this.initializeErrorHandling();
    }
    initializeMiddleware() {
        this.app.use((0, helmet_1.default)({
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
        this.app.use((0, cors_1.default)({
            origin: config_1.default.corsOrigin,
            credentials: true,
            methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
            allowedHeaders: ['Content-Type', 'Authorization']
        }));
        const limiter = (0, express_rate_limit_1.rateLimit)({
            windowMs: config_1.default.rateLimitWindow,
            max: config_1.default.rateLimitMaxRequests,
            message: {
                status: 'error',
                message: 'Too many requests, please try again later.'
            },
            standardHeaders: true,
            legacyHeaders: false
        });
        this.app.use('/api/', limiter);
        this.app.use((0, compression_1.default)());
        if (config_1.default.nodeEnv === 'development') {
            this.app.use((0, morgan_1.default)('dev'));
        }
        else {
            this.app.use((0, morgan_1.default)('combined'));
        }
        this.app.use(express_1.default.json({ limit: '10mb' }));
        this.app.use(express_1.default.urlencoded({ extended: true, limit: '10mb' }));
        this.app.get('/health', (req, res) => {
            res.json({
                status: 'success',
                message: 'CivicTrack API is running',
                timestamp: new Date().toISOString(),
                uptime: process.uptime()
            });
        });
    }
    initializeRoutes() {
        this.app.use('/api/auth', authRoutes_1.default);
        this.app.use('/api/issues', issueRoutes_1.default);
        this.app.use('/api/admin', adminRoutes_1.default);
        this.app.use('/api/user', userRoutes_1.default);
        this.app.use('/api/comments', commentRoutes_1.default);
        this.app.use('/api/votes', voteRoutes_1.default);
        this.app.use('/api/*', (req, res) => {
            res.status(404).json({
                status: 'error',
                message: 'API endpoint not found'
            });
        });
        this.app.get('/', (req, res) => {
            res.json({
                status: 'success',
                message: 'Welcome to CivicTrack API',
                version: '1.0.0',
                documentation: '/api/docs'
            });
        });
    }
    initializeErrorHandling() {
        this.app.use((error, req, res, next) => {
            console.error('Global error handler:', error);
            const isDevelopment = config_1.default.nodeEnv === 'development';
            res.status(500).json({
                status: 'error',
                message: 'Internal server error',
                ...(isDevelopment && { error: error.message, stack: error.stack })
            });
        });
        this.app.use('*', (req, res) => {
            res.status(404).json({
                status: 'error',
                message: 'Route not found'
            });
        });
    }
    async start() {
        try {
            await databaseService_1.DatabaseService.initialize();
            socketService_1.SocketService.initialize(this.server);
            this.server.listen(config_1.default.port, () => {
                console.log(`
🚀 CivicTrack API Server Started
🌐 Environment: ${config_1.default.nodeEnv}
📡 Port: ${config_1.default.port}
🔗 Health Check: http://localhost:${config_1.default.port}/health
📚 API Base: http://localhost:${config_1.default.port}/api
        `);
            });
            process.on('SIGTERM', this.gracefulShutdown.bind(this));
            process.on('SIGINT', this.gracefulShutdown.bind(this));
            process.on('uncaughtException', (error) => {
                console.error('Uncaught Exception:', error);
                this.gracefulShutdown();
            });
            process.on('unhandledRejection', (reason, promise) => {
                console.error('Unhandled Rejection at:', promise, 'reason:', reason);
                this.gracefulShutdown();
            });
        }
        catch (error) {
            console.error('Failed to start server:', error);
            process.exit(1);
        }
    }
    async gracefulShutdown() {
        console.log('\n🛑 Graceful shutdown initiated...');
        try {
            const socketService = socketService_1.SocketService.getInstance();
            socketService.close();
            await databaseService_1.DatabaseService.close();
            this.server.close(() => {
                console.log('✅ Server closed successfully');
                process.exit(0);
            });
            setTimeout(() => {
                console.error('❌ Could not close connections in time, forcefully shutting down');
                process.exit(1);
            }, 10000);
        }
        catch (error) {
            console.error('❌ Error during graceful shutdown:', error);
            process.exit(1);
        }
    }
}
const app = new App();
app.start();
//# sourceMappingURL=index.js.map