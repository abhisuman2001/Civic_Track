import { Knex } from 'knex';
export declare class DatabaseService {
    private static instance;
    private db;
    private constructor();
    static getInstance(): Knex;
    static initialize(): Promise<void>;
    static close(): Promise<void>;
}
//# sourceMappingURL=databaseService.d.ts.map