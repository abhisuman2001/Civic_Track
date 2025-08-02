"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const databaseService_1 = require("../services/databaseService");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.get('/profile', auth_1.authenticateToken, async (req, res) => {
    try {
        const userId = req.user.userId;
        const db = databaseService_1.DatabaseService.getInstance();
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
    }
    catch (error) {
        console.error('Profile fetch error:', error);
        return res.status(500).json({
            status: 'error',
            message: 'Failed to fetch profile'
        });
    }
});
exports.default = router;
//# sourceMappingURL=userRoutes.js.map