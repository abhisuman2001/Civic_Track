"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const databaseService_1 = require("../services/databaseService");
const joi_1 = __importDefault(require("joi"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const router = (0, express_1.Router)();
const registerSchema = joi_1.default.object({
    email: joi_1.default.string().email().required(),
    username: joi_1.default.string().alphanum().min(3).max(30).required(),
    password: joi_1.default.string().min(6).required(),
    full_name: joi_1.default.string().min(2).max(100).required(),
    phone: joi_1.default.string().optional()
});
const loginSchema = joi_1.default.object({
    email: joi_1.default.string().email().required(),
    password: joi_1.default.string().required()
});
router.post('/register', async (req, res) => {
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
        const db = databaseService_1.DatabaseService.getInstance();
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
        const hashedPassword = await bcryptjs_1.default.hash(password, 12);
        const insertResult = await db('users').insert({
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
        });
        const user = await db('users')
            .select('id', 'email', 'username', 'full_name', 'phone', 'is_verified', 'role', 'created_at', 'updated_at', 'is_active')
            .where('email', email)
            .first();
        if (!user) {
            return res.status(500).json({
                status: 'error',
                message: 'Failed to create user'
            });
        }
        const jwtSecret = process.env.JWT_SECRET || 'fallback-secret';
        const jwtExpiry = process.env.JWT_EXPIRY || '7d';
        const token = jsonwebtoken_1.default.sign({ userId: user.id, email: user.email, role: user.role }, jwtSecret, { expiresIn: jwtExpiry });
        return res.status(201).json({
            status: 'success',
            message: 'User registered successfully',
            data: {
                user,
                access_token: token,
                refresh_token: token
            }
        });
    }
    catch (error) {
        console.error('Registration error:', error);
        return res.status(500).json({
            status: 'error',
            message: 'Registration failed'
        });
    }
});
router.post('/login', async (req, res) => {
    try {
        const { error, value } = loginSchema.validate(req.body);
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
        const db = databaseService_1.DatabaseService.getInstance();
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
        const isValidPassword = await bcryptjs_1.default.compare(password, user.password);
        if (!isValidPassword) {
            return res.status(401).json({
                status: 'error',
                message: 'Invalid email or password'
            });
        }
        await db('users')
            .where('id', user.id)
            .update({ last_login: new Date() });
        const jwtSecret = process.env.JWT_SECRET || 'fallback-secret';
        const jwtExpiry = process.env.JWT_EXPIRY || '7d';
        const token = jsonwebtoken_1.default.sign({ userId: user.id, email: user.email, role: user.role }, jwtSecret, { expiresIn: jwtExpiry });
        const { password: _, ...userWithoutPassword } = user;
        return res.json({
            status: 'success',
            message: 'Login successful',
            data: {
                user: userWithoutPassword,
                access_token: token,
                refresh_token: token
            }
        });
    }
    catch (error) {
        console.error('Login error:', error);
        return res.status(500).json({
            status: 'error',
            message: 'Login failed'
        });
    }
});
router.post('/refresh', async (req, res) => {
    try {
        const { refresh_token } = req.body;
        if (!refresh_token) {
            return res.status(401).json({
                status: 'error',
                message: 'Refresh token required'
            });
        }
        const jwtSecret = process.env.JWT_SECRET || 'fallback-secret';
        const jwtExpiry = process.env.JWT_EXPIRY || '7d';
        try {
            const decoded = jsonwebtoken_1.default.verify(refresh_token, jwtSecret);
            const db = databaseService_1.DatabaseService.getInstance();
            const user = await db('users')
                .where('id', decoded.userId)
                .where('is_active', true)
                .first();
            if (!user) {
                return res.status(401).json({
                    status: 'error',
                    message: 'Invalid refresh token'
                });
            }
            const newAccessToken = jsonwebtoken_1.default.sign({ userId: user.id, email: user.email, role: user.role }, jwtSecret, { expiresIn: jwtExpiry });
            return res.json({
                status: 'success',
                data: {
                    access_token: newAccessToken,
                    refresh_token: refresh_token
                }
            });
        }
        catch (jwtError) {
            return res.status(401).json({
                status: 'error',
                message: 'Invalid refresh token'
            });
        }
    }
    catch (error) {
        console.error('Token refresh error:', error);
        return res.status(500).json({
            status: 'error',
            message: 'Token refresh failed'
        });
    }
});
exports.default = router;
//# sourceMappingURL=authRoutes.js.map