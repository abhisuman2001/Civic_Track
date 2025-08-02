"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authenticateOptionalToken = exports.requireAdminOrOwner = exports.requireRole = exports.authenticateToken = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const databaseService_1 = require("../services/databaseService");
const authenticateToken = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        const token = authHeader && authHeader.split(' ')[1];
        if (!token) {
            res.status(401).json({
                status: 'error',
                message: 'Access token required'
            });
            return;
        }
        const jwtSecret = process.env.JWT_SECRET || 'fallback-secret';
        const decoded = jsonwebtoken_1.default.verify(token, jwtSecret);
        const db = databaseService_1.DatabaseService.getInstance();
        const user = await db('users')
            .select('id', 'email', 'role', 'is_active')
            .where('id', decoded.userId)
            .where('is_active', true)
            .first();
        if (!user) {
            res.status(401).json({
                status: 'error',
                message: 'Invalid or expired token'
            });
            return;
        }
        req.user = {
            userId: user.id,
            email: user.email,
            role: user.role
        };
        next();
    }
    catch (error) {
        console.error('Token authentication error:', error);
        res.status(401).json({
            status: 'error',
            message: 'Invalid or expired token'
        });
    }
};
exports.authenticateToken = authenticateToken;
const requireRole = (allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            res.status(401).json({
                status: 'error',
                message: 'Authentication required'
            });
            return;
        }
        if (!allowedRoles.includes(req.user.role)) {
            res.status(403).json({
                status: 'error',
                message: 'Insufficient permissions'
            });
            return;
        }
        next();
    };
};
exports.requireRole = requireRole;
const requireAdminOrOwner = (userIdField = 'userId') => {
    return (req, res, next) => {
        if (!req.user) {
            res.status(401).json({
                status: 'error',
                message: 'Authentication required'
            });
            return;
        }
        const resourceUserId = req.params[userIdField] || req.body[userIdField];
        const isAdmin = req.user.role === 'admin';
        const isOwner = req.user.userId.toString() === resourceUserId;
        if (!isAdmin && !isOwner) {
            res.status(403).json({
                status: 'error',
                message: 'Access denied'
            });
            return;
        }
        next();
    };
};
exports.requireAdminOrOwner = requireAdminOrOwner;
const authenticateOptionalToken = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        const token = authHeader && authHeader.split(' ')[1];
        if (!token) {
            next();
            return;
        }
        const jwtSecret = process.env.JWT_SECRET || 'fallback-secret';
        const decoded = jsonwebtoken_1.default.verify(token, jwtSecret);
        const db = databaseService_1.DatabaseService.getInstance();
        const user = await db('users')
            .select('id', 'email', 'role', 'is_active')
            .where('id', decoded.userId)
            .where('is_active', true)
            .first();
        if (user) {
            req.user = {
                userId: user.id,
                email: user.email,
                role: user.role
            };
        }
        next();
    }
    catch (error) {
        next();
    }
};
exports.authenticateOptionalToken = authenticateOptionalToken;
//# sourceMappingURL=auth.js.map