"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DatabaseService = void 0;
const knex_1 = __importDefault(require("knex"));
const path_1 = __importDefault(require("path"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
class DatabaseService {
    constructor() {
        const isDevelopment = process.env.NODE_ENV === 'development' || process.env.NODE_ENV === undefined;
        this.db = (0, knex_1.default)({
            client: 'sqlite3',
            connection: {
                filename: process.env.DB_PATH || './database.sqlite'
            },
            useNullAsDefault: true,
            migrations: {
                directory: isDevelopment
                    ? path_1.default.join(__dirname, '../database/migrations')
                    : path_1.default.join(__dirname, '../database/migrations'),
                extension: isDevelopment ? 'ts' : 'js'
            },
            seeds: {
                directory: isDevelopment
                    ? path_1.default.join(__dirname, '../database/seeds')
                    : path_1.default.join(__dirname, '../database/seeds'),
                extension: isDevelopment ? 'ts' : 'js'
            },
            pool: {
                min: 0,
                max: 10
            }
        });
    }
    static getInstance() {
        if (!DatabaseService.instance) {
            DatabaseService.instance = new DatabaseService();
        }
        return DatabaseService.instance.db;
    }
    static async initialize() {
        const db = DatabaseService.getInstance();
        try {
            await db.raw('SELECT 1');
            console.log('✅ Database connection established');
            await db.migrate.latest();
            console.log('✅ Database migrations completed');
            if (process.env.NODE_ENV === 'development') {
                await db.seed.run();
                console.log('✅ Database seeds completed');
            }
        }
        catch (error) {
            console.error('❌ Database initialization failed:', error);
            throw error;
        }
    }
    static async close() {
        if (DatabaseService.instance) {
            await DatabaseService.instance.db.destroy();
            console.log('✅ Database connection closed');
        }
    }
}
exports.DatabaseService = DatabaseService;
//# sourceMappingURL=databaseService.js.map