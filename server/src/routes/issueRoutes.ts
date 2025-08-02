import { Router, Request, Response } from 'express';
import { authenticateOptionalToken, AuthenticatedRequest } from '../middleware/auth';
import { DatabaseService } from '../services/databaseService';
import { SocketService } from '../services/socketService';
import Joi from 'joi';

const router = Router();

/**
 * GET /api/issues/categories
 * Get all available categories
 */
router.get('/categories', async (req: Request, res: Response) => {
  try {
    const db = DatabaseService.getInstance();
    
    const categories = await db('categories')
      .select('id', 'name', 'description', 'color', 'icon')
      .where('is_active', true)
      .orderBy('name');

    return res.json({
      status: 'success',
      data: categories
    });
  } catch (error) {
    console.error('Categories fetch error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Failed to fetch categories'
    });
  }
});

// Validation schemas
const createIssueSchema = Joi.object({
  title: Joi.string().min(5).max(200).required(),
  description: Joi.string().min(10).max(2000).required(),
  category: Joi.string().required(), // Will validate against database categories
  latitude: Joi.number().min(-90).max(90).required(),
  longitude: Joi.number().min(-180).max(180).required(),
  address: Joi.string().min(5).max(500).required(),
  images: Joi.array().items(Joi.string()).max(3).optional(),
  is_anonymous: Joi.boolean().optional(),
  priority: Joi.string().valid('low', 'medium', 'high', 'urgent').optional()
});

/**
 * GET /api/issues
 * Get issues with filters and pagination
 */
router.get('/', authenticateOptionalToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const db = DatabaseService.getInstance();
    
    // Parse query parameters
    const {
      status,
      category,
      priority,
      latitude,
      longitude,
      radius = 5,
      page = 1,
      limit = 20,
      sort_by = 'created_at',
      sort_order = 'desc'
    } = req.query;

    // Build query
    let query = db('issues')
      .select([
        'issues.*',
        'reporter.username as reporter_username',
        'assigned.username as assigned_username'
      ])
      .leftJoin('users as reporter', 'issues.user_id', 'reporter.id')
      .leftJoin('users as assigned', 'issues.assigned_to', 'assigned.id')
      .where('issues.is_hidden', false);

    // Apply filters
    if (status) {
      const statusArray = Array.isArray(status) ? status : [status];
      query = query.whereIn('issues.status', statusArray);
    }

    if (category) {
      const categoryArray = Array.isArray(category) ? category : [category];
      query = query.whereIn('issues.category', categoryArray);
    }

    if (priority) {
      const priorityArray = Array.isArray(priority) ? priority : [priority];
      query = query.whereIn('issues.priority', priorityArray);
    }

    // Location-based filtering
    if (latitude && longitude) {
      const lat = parseFloat(latitude as string);
      const lng = parseFloat(longitude as string);
      const radiusKm = parseFloat(radius as string);
      
      // Haversine formula for distance calculation
      query = query.whereRaw(`
        6371 * acos(
          cos(radians(?)) * cos(radians(latitude)) * 
          cos(radians(longitude) - radians(?)) + 
          sin(radians(?)) * sin(radians(latitude))
        ) <= ?
      `, [lat, lng, lat, radiusKm]);
    }

    // Get total count for pagination
    const totalQuery = query.clone();
    const [{ count }] = await totalQuery.count('* as count');
    const total = parseInt(count as string);

    // Apply pagination and sorting
    const offset = (parseInt(page as string) - 1) * parseInt(limit as string);
    const issues = await query
      .orderBy(`issues.${sort_by}`, sort_order as 'asc' | 'desc')
      .limit(parseInt(limit as string))
      .offset(offset);

    // Calculate pagination info
    const totalPages = Math.ceil(total / parseInt(limit as string));
    const currentPage = parseInt(page as string);

    res.json({
      status: 'success',
      data: issues,
      pagination: {
        page: currentPage,
        limit: parseInt(limit as string),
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

/**
 * GET /api/issues/:id
 * Get single issue by ID
 */
router.get('/:id', authenticateOptionalToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const db = DatabaseService.getInstance();

    const issue = await db('issues')
      .select([
        'issues.*',
        'reporter.username as reporter_username',
        'assigned.username as assigned_username'
      ])
      .leftJoin('users as reporter', 'issues.user_id', 'reporter.id')
      .leftJoin('users as assigned', 'issues.assigned_to', 'assigned.id')
      .where('issues.id', id)
      .where('issues.is_hidden', false)
      .first();

    if (!issue) {
      return res.status(404).json({
        status: 'error',
        message: 'Issue not found'
      });
    }

    // Increment view count
    await db('issues')
      .where('id', id)
      .increment('view_count', 1);

    // Get comments
    const comments = await db('issue_comments')
      .select([
        'issue_comments.*',
        'users.username'
      ])
      .leftJoin('users', 'issue_comments.user_id', 'users.id')
      .where('issue_id', id)
      .orderBy('created_at', 'asc');

    // Get status history
    const statusHistory = await db('issue_status_history')
      .select([
        'issue_status_history.*',
        'users.username as changed_by_username'
      ])
      .leftJoin('users', 'issue_status_history.changed_by', 'users.id')
      .where('issue_id', id)
      .orderBy('created_at', 'desc');

    return res.json({
      status: 'success',
      data: {
        ...issue,
        comments,
        status_history: statusHistory
      }
    });
  } catch (error) {
    console.error('Get issue error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Failed to fetch issue'
    });
  }
});

/**
 * POST /api/issues
 * Create new issue
 */
router.post('/', authenticateOptionalToken, async (req: AuthenticatedRequest, res: Response) => {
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
    const db = DatabaseService.getInstance();

    // Find category by name
    const category = await db('categories')
      .select('id')
      .where('name', issueData.category)
      .where('is_active', true)
      .first();

    if (!category) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid category specified'
      });
    }

    // Create issue
    const [issue] = await db('issues')
      .insert({
        title: issueData.title,
        description: issueData.description,
        category_id: category.id,
        latitude: issueData.latitude,
        longitude: issueData.longitude,
        address: issueData.address,
        images: JSON.stringify(issueData.images || []),
        user_id: req.user?.userId || null,
        is_anonymous: issueData.is_anonymous || false,
        priority: issueData.priority || 'medium',
        status: 'pending'
      })
      .returning('*');

    // Get complete issue data with reporter info for real-time update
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

    // Emit real-time update to connected clients
    try {
      const socketService = SocketService.getInstance();
      socketService.emitNewIssue(completeIssue);
    } catch (socketError) {
      console.error('Socket emission error:', socketError);
      // Don't fail the request if socket fails
    }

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

export default router;
