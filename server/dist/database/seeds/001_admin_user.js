"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.seed = seed;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
async function seed(knex) {
    const existingAdmin = await knex('users').where('username', 'admin').first();
    if (!existingAdmin) {
        const hashedPassword = await bcryptjs_1.default.hash('admin123', 12);
        await knex('users').insert([
            {
                email: 'admin@civictrack.com',
                username: 'admin',
                password: hashedPassword,
                full_name: 'System Administrator',
                phone: '+1234567890',
                role: 'admin',
                is_verified: true,
                is_active: true,
                created_at: new Date(),
                updated_at: new Date()
            }
        ]);
    }
}
//# sourceMappingURL=001_admin_user.js.map