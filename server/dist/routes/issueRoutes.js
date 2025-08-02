"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const databaseService_1 = require("../services/databaseService");
const socketService_1 = require("../services/socketService");
const joi_1 = __importDefault(require("joi"));
const router = (0, express_1.Router)();
router.get('/categories', async (req, res) => {
    try {
        const db = databaseService_1.DatabaseService.getInstance();
        const categories = await db('categories')
            .select('id', 'name', 'description', 'color', 'icon')
            .where('is_active', true)
            .orderBy('name');
        return res.json({
            status: 'success',
            data: categories
        });
    }
    catch (error) {
        console.error('Categories fetch error:', error);
        return res.status(500).json({
            status: 'error',
            message: 'Failed to fetch categories'
        });
    }
});
const createIssueSchema = joi_1.default.object({
    title: joi_1.default.string().min(5).max(200).required(),
    description: joi_1.default.string().min(10).max(2000).required(),
    category: joi_1.default.string().required(),
    latitude: joi_1.default.number().min(-90).max(90).required(),
    longitude: joi_1.default.number().min(-180).max(180).required(),
    address: joi_1.default.string().min(5).max(500).required(),
    images: joi_1.default.array().items(joi_1.default.string()).max(3).optional(),
    is_anonymous: joi_1.default.boolean().optional(),
    priority: joi_1.default.string().valid('low', 'medium', 'high', 'urgent').optional()
});
router.get('/', auth_1.authenticateOptionalToken, async (req, res) => {
    try {
        const db = databaseService_1.DatabaseService.getInstance();
        const { status, category, priority, latitude, longitude, radius = 5, page = 1, limit = 20, sort_by = 'created_at', sort_order = 'desc' } = req.query;
        let query = db('issues')
            .select([
            'issues.*',
            'reporter.username as reporter_username',
            'assigned.username as assigned_username'
        ])
            .leftJoin('users as reporter', 'issues.user_id', 'reporter.id')
            .leftJoin('users as assigned', 'issues.assigned_to', 'assigned.id')
            .where('issues.is_hidden', false);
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
        if (latitude && longitude) {
            const lat = parseFloat(latitude);
            const lng = parseFloat(longitude);
            const radiusKm = parseFloat(radius);
            query = query.whereRaw(`
        6371 * acos(
          cos(radians(?)) * cos(radians(latitude)) * 
          cos(radians(longitude) - radians(?)) + 
          sin(radians(?)) * sin(radians(latitude))
        ) <= ?
      `, [lat, lng, lat, radiusKm]);
        }
        const totalQuery = query.clone();
        const [{ count }] = await totalQuery.count('* as count');
        const total = parseInt(count);
        const offset = (parseInt(page) - 1) * parseInt(limit);
        const issues = await query
            .orderBy(`issues.${sort_by}`, sort_order)
            .limit(parseInt(limit))
            .offset(offset);
        const totalPages = Math.ceil(total / parseInt(limit));
        const currentPage = parseInt(page);
        res.json({
            status: 'success',
            data: issues,
            pagination: {
                page: currentPage,
                limit: parseInt(limit),
                total,
                total_pages: totalPages,
                has_next: currentPage < totalPages,
                has_prev: currentPage > 1
            }
        });
    }
    catch (error) {
        console.error('Get issues error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to fetch issues'
        });
    }
});
router.get('/:id', auth_1.authenticateOptionalToken, async (req, res) => {
    try {
        const { id } = req.params;
        const db = databaseService_1.DatabaseService.getInstance();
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
        await db('issues')
            .where('id', id)
            .increment('view_count', 1);
        const comments = await db('issue_comments')
            .select([
            'issue_comments.*',
            'users.username'
        ])
            .leftJoin('users', 'issue_comments.user_id', 'users.id')
            .where('issue_id', id)
            .orderBy('created_at', 'asc');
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
    }
    catch (error) {
        console.error('Get issue error:', error);
        return res.status(500).json({
            status: 'error',
            message: 'Failed to fetch issue'
        });
    }
});
router.post('/', auth_1.authenticateOptionalToken, async (req, res) => {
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
        const db = databaseService_1.DatabaseService.getInstance();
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
        try {
            const socketService = socketService_1.SocketService.getInstance();
            socketService.emitNewIssue(completeIssue);
        }
        catch (socketError) {
            console.error('Socket emission error:', socketError);
        }
        return res.status(201).json({
            status: 'success',
            message: 'Issue created successfully',
            data: completeIssue
        });
    }
    catch (error) {
        console.error('Create issue error:', error);
        return res.status(500).json({
            status: 'error',
            message: 'Failed to create issue'
        });
    }
});
exports.default = router;
//# sourceMappingURL=issueRoutes.js.map