import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { DatabaseService } from '../services/databaseService';
import Joi from 'joi';
import dotenv from 'dotenv';

dotenv.config();

const router = Router();

// Validation schemas
const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  username: Joi.string().alphanum().min(3).max(30).required(),
  password: Joi.string().min(6).required(),
  full_name: Joi.string().min(2).max(100).required(),
  phone: Joi.string().optional()
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

/**
 * POST /api/auth/register
 * Register a new user
 */
router.post('/register', async (req: Request, res: Response) => {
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
    const db = DatabaseService.getInstance();

    // Check if user already exists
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

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user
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

    // For SQLite, get the user by email since insert doesn't return ID reliably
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

    // Generate JWT token
    const jwtSecret = process.env.JWT_SECRET || 'fallback-secret';
    const jwtExpiry = process.env.JWT_EXPIRY || '7d';
    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      jwtSecret,
      { expiresIn: jwtExpiry } as jwt.SignOptions
    );

    return res.status(201).json({
      status: 'success',
      message: 'User registered successfully',
      data: { 
        user, 
        access_token: token,
        refresh_token: token // For now, use same token as refresh token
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

/**
 * POST /api/auth/login
 * Authenticate user and return JWT token
 */
router.post('/login', async (req: Request, res: Response) => {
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
    const db = DatabaseService.getInstance();

    // Find user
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

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid email or password'
      });
    }

    // Update last login
    await db('users')
      .where('id', user.id)
      .update({ last_login: new Date() });

    // Generate JWT token
    const jwtSecret = process.env.JWT_SECRET || 'fallback-secret';
    const jwtExpiry = process.env.JWT_EXPIRY || '7d';
    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      jwtSecret,
      { expiresIn: jwtExpiry } as jwt.SignOptions
    );

    // Remove password from response
    const { password: _, ...userWithoutPassword } = user;

    return res.json({
      status: 'success',
      message: 'Login successful',
      data: { 
        user: userWithoutPassword, 
        access_token: token,
        refresh_token: token // For now, use same token as refresh token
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

/**
 * POST /api/auth/refresh
 * Refresh JWT token
 */
router.post('/refresh', async (req: Request, res: Response) => {
  try {
    const { refresh_token } = req.body;

    if (!refresh_token) {
      return res.status(401).json({
        status: 'error',
        message: 'Refresh token required'
      });
    }

    // For now, just verify the refresh token and return new tokens
    const jwtSecret = process.env.JWT_SECRET || 'fallback-secret';
    const jwtExpiry = process.env.JWT_EXPIRY || '7d';
    
    try {
      const decoded = jwt.verify(refresh_token, jwtSecret) as any;
      const db = DatabaseService.getInstance();

      // Verify user still exists and is active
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

      // Generate new tokens
      const newAccessToken = jwt.sign(
        { userId: user.id, email: user.email, role: user.role },
        jwtSecret,
        { expiresIn: jwtExpiry } as jwt.SignOptions
      );

      return res.json({
        status: 'success',
        data: {
          access_token: newAccessToken,
          refresh_token: refresh_token // Keep the same refresh token for now
        }
      });

    } catch (jwtError) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid refresh token'
      });
    }

  } catch (error) {
    console.error('Token refresh error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Token refresh failed'
    });
  }
});

export default router;
