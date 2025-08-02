"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.up = up;
exports.down = down;
async function up(knex) {
    if (!(await knex.schema.hasTable('users'))) {
        await knex.schema.createTable('users', (table) => {
            table.increments('id').primary();
            table.string('email').unique().notNullable();
            table.string('username').unique().notNullable();
            table.string('password').notNullable();
            table.string('full_name').notNullable();
            table.string('phone').nullable();
            table.enum('role', ['admin', 'citizen']).defaultTo('citizen');
            table.boolean('is_verified').defaultTo(false);
            table.boolean('is_active').defaultTo(true);
            table.timestamp('last_login').nullable();
            table.timestamps(true, true);
        });
    }
    if (!(await knex.schema.hasTable('categories'))) {
        await knex.schema.createTable('categories', (table) => {
            table.increments('id').primary();
            table.string('name').notNullable();
            table.string('description').nullable();
            table.string('color').defaultTo('#3B82F6');
            table.string('icon').nullable();
            table.boolean('is_active').defaultTo(true);
            table.timestamps(true, true);
        });
    }
    if (!(await knex.schema.hasTable('issues'))) {
        await knex.schema.createTable('issues', (table) => {
            table.increments('id').primary();
            table.string('title').notNullable();
            table.text('description').notNullable();
            table.integer('category_id').unsigned().references('id').inTable('categories').onDelete('SET NULL');
            table.integer('user_id').unsigned().references('id').inTable('users').onDelete('SET NULL');
            table.decimal('latitude', 10, 8).notNullable();
            table.decimal('longitude', 11, 8).notNullable();
            table.string('address').notNullable();
            table.json('images').nullable();
            table.enum('status', ['pending', 'in_progress', 'resolved', 'rejected']).defaultTo('pending');
            table.enum('priority', ['low', 'medium', 'high', 'urgent']).defaultTo('medium');
            table.boolean('is_anonymous').defaultTo(false);
            table.boolean('is_hidden').defaultTo(false);
            table.text('admin_notes').nullable();
            table.integer('assigned_to').unsigned().references('id').inTable('users').onDelete('SET NULL');
            table.timestamps(true, true);
        });
    }
    if (!(await knex.schema.hasTable('comments'))) {
        await knex.schema.createTable('comments', (table) => {
            table.increments('id').primary();
            table.integer('issue_id').unsigned().references('id').inTable('issues').onDelete('CASCADE');
            table.integer('user_id').unsigned().references('id').inTable('users').onDelete('SET NULL');
            table.text('content').notNullable();
            table.boolean('is_admin_reply').defaultTo(false);
            table.timestamps(true, true);
        });
    }
    if (!(await knex.schema.hasTable('votes'))) {
        await knex.schema.createTable('votes', (table) => {
            table.increments('id').primary();
            table.integer('issue_id').unsigned().references('id').inTable('issues').onDelete('CASCADE');
            table.integer('user_id').unsigned().references('id').inTable('users').onDelete('CASCADE');
            table.enum('vote_type', ['upvote', 'downvote']).notNullable();
            table.timestamps(true, true);
            table.unique(['issue_id', 'user_id']);
        });
    }
    if (!(await knex.schema.hasTable('notifications'))) {
        await knex.schema.createTable('notifications', (table) => {
            table.increments('id').primary();
            table.integer('user_id').unsigned().references('id').inTable('users').onDelete('CASCADE');
            table.string('title').notNullable();
            table.text('message').notNullable();
            table.enum('type', ['issue_update', 'comment', 'admin_response', 'system']).notNullable();
            table.integer('related_issue_id').unsigned().references('id').inTable('issues').onDelete('CASCADE').nullable();
            table.boolean('is_read').defaultTo(false);
            table.timestamps(true, true);
        });
    }
    const existingCategories = await knex('categories').select('id').limit(1);
    if (existingCategories.length === 0) {
        await knex('categories').insert([
            { name: 'Infrastructure', description: 'Roads, bridges, public buildings', color: '#EF4444', icon: '🏗️' },
            { name: 'Environment', description: 'Pollution, waste management, green spaces', color: '#10B981', icon: '🌱' },
            { name: 'Safety', description: 'Crime, lighting, emergency services', color: '#F59E0B', icon: '🔒' },
            { name: 'Transportation', description: 'Traffic, public transport, parking', color: '#3B82F6', icon: '🚌' },
            { name: 'Utilities', description: 'Water, electricity, gas, internet', color: '#8B5CF6', icon: '⚡' },
            { name: 'Other', description: 'Miscellaneous civic issues', color: '#6B7280', icon: '📝' }
        ]);
    }
}
async function down(knex) {
    await knex.schema.dropTableIfExists('notifications');
    await knex.schema.dropTableIfExists('votes');
    await knex.schema.dropTableIfExists('comments');
    await knex.schema.dropTableIfExists('issues');
    await knex.schema.dropTableIfExists('categories');
    await knex.schema.dropTableIfExists('users');
}
//# sourceMappingURL=20250202000001_create_tables.js.map