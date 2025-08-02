import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { DatabaseService } from '../services/databaseService';

export interface AuthenticatedRequest extends Request {
  user?: {
    userId: number;
    email: string;
    role: string;
  };
}

/**
 * Middleware to authenticate JWT tokens
 */
export const authenticateToken = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      res.status(401).json({
        status: 'error',
        message: 'Access token required'
      });
      return;
    }

    const jwtSecret = process.env.JWT_SECRET || 'fallback-secret';
    const decoded = jwt.verify(token, jwtSecret) as any;

    // Verify user still exists and is active
    const db = DatabaseService.getInstance();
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
  } catch (error) {
    console.error('Token authentication error:', error);
    res.status(401).json({
      status: 'error',
      message: 'Invalid or expired token'
    });
  }
};

/**
 * Middleware to require specific roles
 */
export const requireRole = (allowedRoles: string[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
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

/**
 * Middleware to check if user is admin or owns the resource
 */
export const requireAdminOrOwner = (userIdField: string = 'userId') => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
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

/**
 * Optional authentication middleware - sets user if token is present but doesn't require it
 */
export const authenticateOptionalToken = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      // No token provided, continue without user
      next();
      return;
    }

    const jwtSecret = process.env.JWT_SECRET || 'fallback-secret';
    const decoded = jwt.verify(token, jwtSecret) as any;

    // Verify user still exists and is active
    const db = DatabaseService.getInstance();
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
  } catch (error) {
    // Invalid token, continue without user
    next();
  }
};
