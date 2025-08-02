import { Router, Request, Response } from 'express';
import { DatabaseService } from '../services/databaseService';
import { SocketService } from '../services/socketService';
import { authenticateToken, authenticateOptionalToken } from '../middleware/auth';
import Joi from 'joi';

interface AuthenticatedRequest extends Request {
  user?: {
    userId: number;
    username: string;
    role: string;
  };
}

const router = Router();

// Validation schemas
const createCommentSchema = Joi.object({
  content: Joi.string().min(1).max(1000).required(),
  issue_id: Joi.number().integer().positive().required()
});

/**
 * POST /api/comments
 * Create new comment on an issue
 */
router.post('/', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { error, value } = createCommentSchema.validate(req.body);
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

    const { content, issue_id } = value;
    const db = DatabaseService.getInstance();

    // Check if issue exists and is not hidden
    const issue = await db('issues')
      .select('id', 'title')
      .where('id', issue_id)
      .where('is_hidden', false)
      .first();

    if (!issue) {
      return res.status(404).json({
        status: 'error',
        message: 'Issue not found'
      });
    }

    // Create comment
    const [comment] = await db('issue_comments')
      .insert({
        content,
        issue_id,
        user_id: req.user!.userId,
        created_at: new Date(),
        updated_at: new Date()
      })
      .returning('*');

    // Get complete comment data with user info
    const completeComment = await db('issue_comments')
      .select([
        'issue_comments.*',
        'users.username',
        'users.full_name'
      ])
      .leftJoin('users', 'issue_comments.user_id', 'users.id')
      .where('issue_comments.id', comment.id)
      .first();

    // Emit real-time update
    try {
      const socketService = SocketService.getInstance();
      socketService.emitNewComment(completeComment);
    } catch (socketError) {
      console.error('Socket emission error:', socketError);
    }

    return res.status(201).json({
      status: 'success',
      message: 'Comment created successfully',
      data: completeComment
    });
  } catch (error) {
    console.error('Create comment error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Failed to create comment'
    });
  }
});

/**
 * GET /api/comments/issue/:issueId
 * Get all comments for an issue
 */
router.get('/issue/:issueId', authenticateOptionalToken, async (req: Request, res: Response) => {
  try {
    const { issueId } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const db = DatabaseService.getInstance();

    // Check if issue exists
    const issue = await db('issues')
      .select('id')
      .where('id', issueId)
      .where('is_hidden', false)
      .first();

    if (!issue) {
      return res.status(404).json({
        status: 'error',
        message: 'Issue not found'
      });
    }

    const offset = (Number(page) - 1) * Number(limit);

    // Get total count
    const [{ count: totalComments }] = await db('issue_comments')
      .where('issue_id', issueId)
      .count('* as count');

    // Get comments with user info
    const comments = await db('issue_comments')
      .select([
        'issue_comments.*',
        'users.username',
        'users.full_name'
      ])
      .leftJoin('users', 'issue_comments.user_id', 'users.id')
      .where('issue_id', issueId)
      .orderBy('created_at', 'asc')
      .limit(Number(limit))
      .offset(offset);

    return res.json({
      status: 'success',
      data: {
        comments,
        pagination: {
          currentPage: Number(page),
          totalPages: Math.ceil(Number(totalComments) / Number(limit)),
          totalComments: Number(totalComments),
          hasNext: Number(page) < Math.ceil(Number(totalComments) / Number(limit)),
          hasPrev: Number(page) > 1
        }
      }
    });
  } catch (error) {
    console.error('Get comments error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Failed to fetch comments'
    });
  }
});

/**
 * PUT /api/comments/:id
 * Update comment (only by author)
 */
router.put('/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { content } = req.body;
    const db = DatabaseService.getInstance();

    if (!content || content.trim().length === 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Content is required'
      });
    }

    // Check if comment exists and user is the author
    const comment = await db('issue_comments')
      .select('*')
      .where('id', id)
      .where('user_id', req.user!.userId)
      .first();

    if (!comment) {
      return res.status(404).json({
        status: 'error',
        message: 'Comment not found or you do not have permission to edit it'
      });
    }

    // Update comment
    await db('issue_comments')
      .where('id', id)
      .update({
        content: content.trim(),
        updated_at: new Date()
      });

    // Get updated comment with user info
    const updatedComment = await db('issue_comments')
      .select([
        'issue_comments.*',
        'users.username',
        'users.full_name'
      ])
      .leftJoin('users', 'issue_comments.user_id', 'users.id')
      .where('issue_comments.id', id)
      .first();

    return res.json({
      status: 'success',
      message: 'Comment updated successfully',
      data: updatedComment
    });
  } catch (error) {
    console.error('Update comment error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Failed to update comment'
    });
  }
});

/**
 * DELETE /api/comments/:id
 * Delete comment (only by author or admin)
 */
router.delete('/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const db = DatabaseService.getInstance();

    // Check if comment exists and user has permission
    const comment = await db('issue_comments')
      .select('*')
      .where('id', id)
      .where(function() {
        this.where('user_id', req.user!.userId)
          .orWhere('user_id', 'in', 
            db('users')
              .select('id')
              .where('role', 'admin')
              .where('id', req.user!.userId)
          );
      })
      .first();

    if (!comment) {
      return res.status(404).json({
        status: 'error',
        message: 'Comment not found or you do not have permission to delete it'
      });
    }

    // Delete comment
    await db('issue_comments')
      .where('id', id)
      .del();

    return res.json({
      status: 'success',
      message: 'Comment deleted successfully'
    });
  } catch (error) {
    console.error('Delete comment error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Failed to delete comment'
    });
  }
});

export default router;
