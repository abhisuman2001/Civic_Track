import { Router, Request, Response } from 'express';
import { DatabaseService } from '../services/databaseService';
import { authenticateToken } from '../middleware/auth';

const router = Router();

/**
 * GET /api/users/profile
 * Get current user profile
 */
router.get('/profile', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.userId;
    const db = DatabaseService.getInstance();

    const user = await db('users')
      .select('id', 'email', 'username', 'full_name', 'phone', 'is_verified', 'role', 'profile_image', 'created_at', 'updated_at', 'is_active')
      .where('id', userId)
      .where('is_active', true)
      .first();

    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    return res.json({
      status: 'success',
      data: user
    });
  } catch (error) {
    console.error('Profile fetch error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Failed to fetch profile'
    });
  }
});

/**
 * PUT /api/users/profile
 * Update current user profile
 */
router.put('/profile', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.userId;
    const { full_name, phone, profile_image } = req.body;
    const db = DatabaseService.getInstance();

    // Update user profile
    await db('users')
      .where('id', userId)
      .update({
        full_name,
        phone,
        profile_image,
        updated_at: new Date()
      });

    // Get updated user data
    const updatedUser = await db('users')
      .select('id', 'email', 'username', 'full_name', 'phone', 'is_verified', 'role', 'profile_image', 'created_at', 'updated_at', 'is_active')
      .where('id', userId)
      .first();

    return res.json({
      status: 'success',
      message: 'Profile updated successfully',
      data: updatedUser
    });
  } catch (error) {
    console.error('Profile update error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Failed to update profile'
    });
  }
});

export default router;