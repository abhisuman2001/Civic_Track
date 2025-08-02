import knex, { Knex } from 'knex';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Database Service - Singleton pattern for database connection management
 */
export class DatabaseService {
  private static instance: DatabaseService;
  private db: Knex;

  private constructor() {
    const isDevelopment = process.env.NODE_ENV === 'development' || process.env.NODE_ENV === undefined;
    
    this.db = knex({
      client: 'sqlite3',
      connection: {
        filename: process.env.DB_PATH || './database.sqlite'
      },
      useNullAsDefault: true,
      migrations: {
        directory: isDevelopment 
          ? path.join(__dirname, '../database/migrations')
          : path.join(__dirname, '../database/migrations'),
        extension: isDevelopment ? 'ts' : 'js'
      },
      seeds: {
        directory: isDevelopment 
          ? path.join(__dirname, '../database/seeds')
          : path.join(__dirname, '../database/seeds'),
        extension: isDevelopment ? 'ts' : 'js'
      },
      pool: {
        min: 0,
        max: 10
      }
    });
  }

  public static getInstance(): Knex {
    if (!DatabaseService.instance) {
      DatabaseService.instance = new DatabaseService();
    }
    return DatabaseService.instance.db;
  }

  public static async initialize(): Promise<void> {
    const db = DatabaseService.getInstance();
    
    try {
      // Test database connection
      await db.raw('SELECT 1');
      console.log('✅ Database connection established');

      // Run migrations
      await db.migrate.latest();
      console.log('✅ Database migrations completed');

      // Run seeds in development
      if (process.env.NODE_ENV === 'development') {
        await db.seed.run();
        console.log('✅ Database seeds completed');
      }
    } catch (error) {
      console.error('❌ Database initialization failed:', error);
      throw error;
    }
  }

  public static async close(): Promise<void> {
    if (DatabaseService.instance) {
      await DatabaseService.instance.db.destroy();
      console.log('✅ Database connection closed');
    }
  }
}
