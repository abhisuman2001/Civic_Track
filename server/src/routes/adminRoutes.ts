import { Router, Request, Response } from 'express';
import { DatabaseService } from '../services/databaseService';
import { SocketService } from '../services/socketService';
import { authenticateToken, requireRole } from '../middleware/auth';

const router = Router();

// Apply authentication and admin role requirement to all admin routes
router.use(authenticateToken);
router.use(requireRole(['admin']));

/**
 * GET /api/admin/dashboard
 * Get admin dashboard statistics
 */
router.get('/dashboard', async (req: Request, res: Response) => {
  try {
    const db = DatabaseService.getInstance();
    
    // Get total counts
    const [
      totalUsers,
      totalIssues,
      pendingIssues,
      resolvedIssues,
      totalCategories
    ] = await Promise.all([
      db('users').count('* as count').first(),
      db('issues').count('* as count').first(),
      db('issues').where('status', 'pending').count('* as count').first(),
      db('issues').where('status', 'resolved').count('* as count').first(),
      db('categories').count('* as count').first()
    ]);

    // Get recent issues
    const recentIssues = await db('issues')
      .select(
        'issues.*',
        'users.full_name as reporter_name',
        'users.email as reporter_email',
        'categories.name as category_name'
      )
      .leftJoin('users', 'issues.user_id', 'users.id')
      .leftJoin('categories', 'issues.category_id', 'categories.id')
      .orderBy('issues.created_at', 'desc')
      .limit(10);

    // Get issues by status for chart
    const issuesByStatus = await db('issues')
      .select('status')
      .count('* as count')
      .groupBy('status');

    // Get issues by category
    const issuesByCategory = await db('issues')
      .select('categories.name as category_name')
      .count('* as count')
      .leftJoin('categories', 'issues.category_id', 'categories.id')
      .groupBy('categories.id', 'categories.name');

    return res.json({
      status: 'success',
      data: {
        stats: {
          totalUsers: Number(totalUsers?.count || 0),
          totalIssues: Number(totalIssues?.count || 0),
          pendingIssues: Number(pendingIssues?.count || 0),
          resolvedIssues: Number(resolvedIssues?.count || 0),
          totalCategories: Number(totalCategories?.count || 0)
        },
        recentIssues,
        charts: {
          issuesByStatus,
          issuesByCategory
        }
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

/**
 * GET /api/admin/users
 * Get all users with pagination
 */
router.get('/users', async (req: Request, res: Response) => {
  try {
    const { page = 1, limit = 10, search = '', role = '' } = req.query;
    const offset = (Number(page) - 1) * Number(limit);
    const db = DatabaseService.getInstance();

    let query = db('users')
      .select(
        'id', 'email', 'username', 'full_name', 'phone', 
        'role', 'is_verified', 'is_active', 'created_at', 'last_login'
      );

    // Apply search filter
    if (search) {
      query = query.where(function() {
        this.where('full_name', 'like', `%${search}%`)
            .orWhere('email', 'like', `%${search}%`)
            .orWhere('username', 'like', `%${search}%`);
      });
    }

    // Apply role filter
    if (role) {
      query = query.where('role', role);
    }

    // Get total count for pagination
    const totalQuery = query.clone();
    const [{ count: totalUsers }] = await totalQuery.count('* as count');

    // Get paginated results
    const users = await query
      .orderBy('created_at', 'desc')
      .limit(Number(limit))
      .offset(offset);

    return res.json({
      status: 'success',
      data: {
        users,
        pagination: {
          currentPage: Number(page),
          totalPages: Math.ceil(Number(totalUsers) / Number(limit)),
          totalUsers: Number(totalUsers),
          hasNext: Number(page) < Math.ceil(Number(totalUsers) / Number(limit)),
          hasPrev: Number(page) > 1
        }
      }
    });
  } catch (error) {
    console.error('Admin users error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Failed to fetch users'
    });
  }
});

/**
 * GET /api/admin/issues
 * Get all issues with pagination and filters
 */
router.get('/issues', async (req: Request, res: Response) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      status = '', 
      category = '', 
      priority = '',
      search = ''
    } = req.query;
    const offset = (Number(page) - 1) * Number(limit);
    const db = DatabaseService.getInstance();

    let query = db('issues')
      .select(
        'issues.*',
        'users.full_name as reporter_name',
        'users.email as reporter_email',
        'categories.name as category_name',
        'categories.color as category_color'
      )
      .leftJoin('users', 'issues.user_id', 'users.id')
      .leftJoin('categories', 'issues.category_id', 'categories.id');

    // Apply filters
    if (status) {
      query = query.where('issues.status', status);
    }
    if (category) {
      query = query.where('issues.category_id', category);
    }
    if (priority) {
      query = query.where('issues.priority', priority);
    }
    if (search) {
      query = query.where(function() {
        this.where('issues.title', 'like', `%${search}%`)
            .orWhere('issues.description', 'like', `%${search}%`);
      });
    }

    // Get total count for pagination
    const totalQuery = query.clone();
    const [{ count: totalIssues }] = await totalQuery.count('* as count');

    // Get paginated results
    const issues = await query
      .orderBy('issues.created_at', 'desc')
      .limit(Number(limit))
      .offset(offset);

    return res.json({
      status: 'success',
      data: {
        issues,
        pagination: {
          currentPage: Number(page),
          totalPages: Math.ceil(Number(totalIssues) / Number(limit)),
          totalIssues: Number(totalIssues),
          hasNext: Number(page) < Math.ceil(Number(totalIssues) / Number(limit)),
          hasPrev: Number(page) > 1
        }
      }
    });
  } catch (error) {
    console.error('Admin issues error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Failed to fetch issues'
    });
  }
});

/**
 * PUT /api/admin/issues/:id/status
 * Update issue status
 */
router.put('/issues/:id/status', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status, admin_notes } = req.body;
    const db = DatabaseService.getInstance();

    // Validate status
    const validStatuses = ['pending', 'in_progress', 'resolved', 'rejected'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid status value'
      });
    }

    // Update issue
    await db('issues')
      .where('id', id)
      .update({
        status,
        admin_notes,
        updated_at: new Date()
      });

    // Get updated issue
    const updatedIssue = await db('issues')
      .select(
        'issues.*',
        'users.full_name as reporter_name',
        'categories.name as category_name'
      )
      .leftJoin('users', 'issues.user_id', 'users.id')
      .leftJoin('categories', 'issues.category_id', 'categories.id')
      .where('issues.id', id)
      .first();

    // Emit real-time update to connected clients
    try {
      const socketService = SocketService.getInstance();
      socketService.emitIssueUpdate(updatedIssue);
    } catch (socketError) {
      console.error('Socket emission error:', socketError);
      // Don't fail the request if socket fails
    }

    return res.json({
      status: 'success',
      message: 'Issue status updated successfully',
      data: { issue: updatedIssue }
    });
  } catch (error) {
    console.error('Update issue status error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Failed to update issue status'
    });
  }
});

export default router;
