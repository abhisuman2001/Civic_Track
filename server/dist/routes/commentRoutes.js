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
const createCommentSchema = joi_1.default.object({
    content: joi_1.default.string().min(1).max(1000).required(),
    issue_id: joi_1.default.number().integer().positive().required()
});
router.post('/', auth_1.authenticateToken, async (req, res) => {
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
        const [comment] = await db('issue_comments')
            .insert({
            content,
            issue_id,
            user_id: req.user.userId,
            created_at: new Date(),
            updated_at: new Date()
        })
            .returning('*');
        const completeComment = await db('issue_comments')
            .select([
            'issue_comments.*',
            'users.username',
            'users.full_name'
        ])
            .leftJoin('users', 'issue_comments.user_id', 'users.id')
            .where('issue_comments.id', comment.id)
            .first();
        try {
            const socketService = socketService_1.SocketService.getInstance();
            socketService.emitNewComment(completeComment);
        }
        catch (socketError) {
            console.error('Socket emission error:', socketError);
        }
        return res.status(201).json({
            status: 'success',
            message: 'Comment created successfully',
            data: completeComment
        });
    }
    catch (error) {
        console.error('Create comment error:', error);
        return res.status(500).json({
            status: 'error',
            message: 'Failed to create comment'
        });
    }
});
router.get('/issue/:issueId', auth_1.authenticateOptionalToken, async (req, res) => {
    try {
        const { issueId } = req.params;
        const { page = 1, limit = 20 } = req.query;
        const db = databaseService_1.DatabaseService.getInstance();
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
        const [{ count: totalComments }] = await db('issue_comments')
            .where('issue_id', issueId)
            .count('* as count');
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
    }
    catch (error) {
        console.error('Get comments error:', error);
        return res.status(500).json({
            status: 'error',
            message: 'Failed to fetch comments'
        });
    }
});
router.put('/:id', auth_1.authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { content } = req.body;
        const db = databaseService_1.DatabaseService.getInstance();
        if (!content || content.trim().length === 0) {
            return res.status(400).json({
                status: 'error',
                message: 'Content is required'
            });
        }
        const comment = await db('issue_comments')
            .select('*')
            .where('id', id)
            .where('user_id', req.user.userId)
            .first();
        if (!comment) {
            return res.status(404).json({
                status: 'error',
                message: 'Comment not found or you do not have permission to edit it'
            });
        }
        await db('issue_comments')
            .where('id', id)
            .update({
            content: content.trim(),
            updated_at: new Date()
        });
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
    }
    catch (error) {
        console.error('Update comment error:', error);
        return res.status(500).json({
            status: 'error',
            message: 'Failed to update comment'
        });
    }
});
router.delete('/:id', auth_1.authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const db = databaseService_1.DatabaseService.getInstance();
        const comment = await db('issue_comments')
            .select('*')
            .where('id', id)
            .where(function () {
            this.where('user_id', req.user.userId)
                .orWhere('user_id', 'in', db('users')
                .select('id')
                .where('role', 'admin')
                .where('id', req.user.userId));
        })
            .first();
        if (!comment) {
            return res.status(404).json({
                status: 'error',
                message: 'Comment not found or you do not have permission to delete it'
            });
        }
        await db('issue_comments')
            .where('id', id)
            .del();
        return res.json({
            status: 'success',
            message: 'Comment deleted successfully'
        });
    }
    catch (error) {
        console.error('Delete comment error:', error);
        return res.status(500).json({
            status: 'error',
            message: 'Failed to delete comment'
        });
    }
});
exports.default = router;
//# sourceMappingURL=commentRoutes.js.map