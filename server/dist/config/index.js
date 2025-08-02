"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.config = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
dotenv_1.default.config();
exports.config = {
    port: parseInt(process.env.PORT || '3001', 10),
    nodeEnv: process.env.NODE_ENV || 'development',
    jwtSecret: process.env.JWT_SECRET || 'fallback-secret-key',
    jwtExpiry: process.env.JWT_EXPIRY || '7d',
    dbPath: process.env.DB_PATH || path_1.default.join(__dirname, '../../database.sqlite'),
    bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS || '12', 10),
    rateLimitWindow: parseInt(process.env.RATE_LIMIT_WINDOW || '15', 10) * 60 * 1000,
    rateLimitMaxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
    uploadMaxSize: parseInt(process.env.UPLOAD_MAX_SIZE || '5242880', 10),
    corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000'
};
exports.default = exports.config;
//# sourceMappingURL=index.js.map