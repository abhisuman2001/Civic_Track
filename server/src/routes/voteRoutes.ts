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
const voteSchema = Joi.object({
  issue_id: Joi.number().integer().positive().required(),
  vote_type: Joi.string().valid('upvote', 'downvote').required()
});

/**
 * POST /api/votes
 * Cast or update vote on an issue
 */
router.post('/', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { error, value } = voteSchema.validate(req.body);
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

    const { issue_id, vote_type } = value;
    const db = DatabaseService.getInstance();

    // Check if issue exists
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

    // Check if user already voted on this issue
    const existingVote = await db('issue_votes')
      .select('*')
      .where('issue_id', issue_id)
      .where('user_id', req.user!.userId)
      .first();

    let message = '';
    let voteData;

    if (existingVote) {
      if (existingVote.vote_type === vote_type) {
        // Remove vote if clicking the same type
        await db('issue_votes')
          .where('id', existingVote.id)
          .del();
        message = 'Vote removed';
        voteData = null;
      } else {
        // Update vote type
        await db('issue_votes')
          .where('id', existingVote.id)
          .update({
            vote_type,
            updated_at: new Date()
          });
        
        voteData = await db('issue_votes')
          .select('*')
          .where('id', existingVote.id)
          .first();
        
        message = `Vote updated to ${vote_type}`;
      }
    } else {
      // Create new vote
      const [newVote] = await db('issue_votes')
        .insert({
          issue_id,
          user_id: req.user!.userId,
          vote_type,
          created_at: new Date(),
          updated_at: new Date()
        })
        .returning('*');

      voteData = newVote;
      message = `${vote_type} added`;
    }

    // Get updated vote counts for the issue
    const voteCounts = await db('issue_votes')
      .select('vote_type')
      .count('* as count')
      .where('issue_id', issue_id)
      .groupBy('vote_type');

    const upvotes = voteCounts.find(v => v.vote_type === 'upvote')?.count || 0;
    const downvotes = voteCounts.find(v => v.vote_type === 'downvote')?.count || 0;

    // Update issue vote counts
    await db('issues')
      .where('id', issue_id)
      .update({
        upvotes: Number(upvotes),
        downvotes: Number(downvotes),
        updated_at: new Date()
      });

    // Emit real-time update
    try {
      const socketService = SocketService.getInstance();
      socketService.emitVoteUpdate({
        issue_id,
        upvotes: Number(upvotes),
        downvotes: Number(downvotes),
        user_vote: voteData?.vote_type || null
      });
    } catch (socketError) {
      console.error('Socket emission error:', socketError);
    }

    return res.json({
      status: 'success',
      message,
      data: {
        vote: voteData,
        counts: {
          upvotes: Number(upvotes),
          downvotes: Number(downvotes)
        }
      }
    });
  } catch (error) {
    console.error('Vote error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Failed to process vote'
    });
  }
});

/**
 * GET /api/votes/issue/:issueId
 * Get vote counts and user's vote for an issue
 */
router.get('/issue/:issueId', authenticateOptionalToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { issueId } = req.params;
    const db = DatabaseService.getInstance();

    // Check if issue exists
    const issue = await db('issues')
      .select('id', 'upvotes', 'downvotes')
      .where('id', issueId)
      .where('is_hidden', false)
      .first();

    if (!issue) {
      return res.status(404).json({
        status: 'error',
        message: 'Issue not found'
      });
    }

    let userVote = null;
    if (req.user) {
      const vote = await db('issue_votes')
        .select('vote_type')
        .where('issue_id', issueId)
        .where('user_id', req.user.userId)
        .first();
      
      userVote = vote?.vote_type || null;
    }

    return res.json({
      status: 'success',
      data: {
        issue_id: Number(issueId),
        upvotes: issue.upvotes || 0,
        downvotes: issue.downvotes || 0,
        user_vote: userVote
      }
    });
  } catch (error) {
    console.error('Get votes error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Failed to fetch vote data'
    });
  }
});

/**
 * GET /api/votes/user
 * Get user's voting history
 */
router.get('/user', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const db = DatabaseService.getInstance();
    const offset = (Number(page) - 1) * Number(limit);

    // Get total count
    const [{ count: totalVotes }] = await db('issue_votes')
      .where('user_id', req.user!.userId)
      .count('* as count');

    // Get votes with issue info
    const votes = await db('issue_votes')
      .select([
        'issue_votes.*',
        'issues.title as issue_title',
        'issues.status as issue_status'
      ])
      .leftJoin('issues', 'issue_votes.issue_id', 'issues.id')
      .where('issue_votes.user_id', req.user!.userId)
      .where('issues.is_hidden', false)
      .orderBy('issue_votes.created_at', 'desc')
      .limit(Number(limit))
      .offset(offset);

    return res.json({
      status: 'success',
      data: {
        votes,
        pagination: {
          currentPage: Number(page),
          totalPages: Math.ceil(Number(totalVotes) / Number(limit)),
          totalVotes: Number(totalVotes),
          hasNext: Number(page) < Math.ceil(Number(totalVotes) / Number(limit)),
          hasPrev: Number(page) > 1
        }
      }
    });
  } catch (error) {
    console.error('Get user votes error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Failed to fetch vote history'
    });
  }
});

export default router;
