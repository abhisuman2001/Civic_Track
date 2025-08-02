"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const databaseService_1 = require("../services/databaseService");
const socketService_1 = require("../services/socketService");
const auth_1 = require("../middleware/auth");
const joi_1 = __importDefault(require("joi"));
const router = (0, express_1.Router)();
const voteSchema = joi_1.default.object({
    issue_id: joi_1.default.number().integer().positive().required(),
    vote_type: joi_1.default.string().valid('upvote', 'downvote').required()
});
router.post('/', auth_1.authenticateToken, async (req, res) => {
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
        const db = databaseService_1.DatabaseService.getInstance();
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
        const existingVote = await db('issue_votes')
            .select('*')
            .where('issue_id', issue_id)
            .where('user_id', req.user.userId)
            .first();
        let message = '';
        let voteData;
        if (existingVote) {
            if (existingVote.vote_type === vote_type) {
                await db('issue_votes')
                    .where('id', existingVote.id)
                    .del();
                message = 'Vote removed';
                voteData = null;
            }
            else {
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
        }
        else {
            const [newVote] = await db('issue_votes')
                .insert({
                issue_id,
                user_id: req.user.userId,
                vote_type,
                created_at: new Date(),
                updated_at: new Date()
            })
                .returning('*');
            voteData = newVote;
            message = `${vote_type} added`;
        }
        const voteCounts = await db('issue_votes')
            .select('vote_type')
            .count('* as count')
            .where('issue_id', issue_id)
            .groupBy('vote_type');
        const upvotes = voteCounts.find(v => v.vote_type === 'upvote')?.count || 0;
        const downvotes = voteCounts.find(v => v.vote_type === 'downvote')?.count || 0;
        await db('issues')
            .where('id', issue_id)
            .update({
            upvotes: Number(upvotes),
            downvotes: Number(downvotes),
            updated_at: new Date()
        });
        try {
            const socketService = socketService_1.SocketService.getInstance();
            socketService.emitVoteUpdate({
                issue_id,
                upvotes: Number(upvotes),
                downvotes: Number(downvotes),
                user_vote: voteData?.vote_type || null
            });
        }
        catch (socketError) {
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
    }
    catch (error) {
        console.error('Vote error:', error);
        return res.status(500).json({
            status: 'error',
            message: 'Failed to process vote'
        });
    }
});
router.get('/issue/:issueId', auth_1.authenticateOptionalToken, async (req, res) => {
    try {
        const { issueId } = req.params;
        const db = databaseService_1.DatabaseService.getInstance();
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
    }
    catch (error) {
        console.error('Get votes error:', error);
        return res.status(500).json({
            status: 'error',
            message: 'Failed to fetch vote data'
        });
    }
});
router.get('/user', auth_1.authenticateToken, async (req, res) => {
    try {
        const { page = 1, limit = 20 } = req.query;
        const db = databaseService_1.DatabaseService.getInstance();
        const offset = (Number(page) - 1) * Number(limit);
        const [{ count: totalVotes }] = await db('issue_votes')
            .where('user_id', req.user.userId)
            .count('* as count');
        const votes = await db('issue_votes')
            .select([
            'issue_votes.*',
            'issues.title as issue_title',
            'issues.status as issue_status'
        ])
            .leftJoin('issues', 'issue_votes.issue_id', 'issues.id')
            .where('issue_votes.user_id', req.user.userId)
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
    }
    catch (error) {
        console.error('Get user votes error:', error);
        return res.status(500).json({
            status: 'error',
            message: 'Failed to fetch vote history'
        });
    }
});
exports.default = router;
//# sourceMappingURL=voteRoutes.js.map