exports.up = async function(knex) {
  // Create users table
  await knex.schema.createTable('users', (table) => {
    table.increments('id').primary();
    table.string('email').notNullable().unique();
    table.string('username').notNullable().unique();
    table.string('password').notNullable();
    table.string('full_name').notNullable();
    table.string('phone');
    table.boolean('is_verified').defaultTo(false);
    table.enum('role', ['citizen', 'admin', 'moderator']).defaultTo('citizen');
    table.string('profile_image');
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    table.timestamp('last_login');
    table.boolean('is_active').defaultTo(true);
    table.string('address');
    table.decimal('latitude', 10, 8);
    table.decimal('longitude', 11, 8);
    
    // Indexes
    table.index(['email']);
    table.index(['username']);
    table.index(['role']);
    table.index(['is_active']);
  });

  // Create categories table
  await knex.schema.createTable('categories', (table) => {
    table.increments('id').primary();
    table.string('name').notNullable().unique();
    table.text('description');
    table.string('color').notNullable();
    table.string('icon').notNullable();
    table.boolean('is_active').defaultTo(true);
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    
    // Indexes
    table.index(['name']);
    table.index(['is_active']);
  });

  // Create issues table
  await knex.schema.createTable('issues', (table) => {
    table.increments('id').primary();
    table.string('title').notNullable();
    table.text('description').notNullable();
    table.integer('category_id').unsigned().references('id').inTable('categories').onDelete('CASCADE');
    table.integer('user_id').unsigned().references('id').inTable('users').onDelete('CASCADE');
    table.decimal('latitude', 10, 8).notNullable();
    table.decimal('longitude', 11, 8).notNullable();
    table.string('address').notNullable();
    table.enum('status', ['pending', 'in_progress', 'resolved', 'rejected', 'duplicate']).defaultTo('pending');
    table.enum('priority', ['low', 'medium', 'high', 'urgent']).defaultTo('medium');
    table.json('images');
    table.boolean('is_anonymous').defaultTo(false);
    table.boolean('is_verified').defaultTo(false);
    table.integer('upvotes').defaultTo(0);
    table.integer('downvotes').defaultTo(0);
    table.boolean('is_hidden').defaultTo(false);
    table.text('admin_notes');
    table.integer('assigned_to').unsigned().references('id').inTable('users');
    table.timestamp('resolved_at');
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    
    // Indexes
    table.index(['category_id']);
    table.index(['user_id']);
    table.index(['status']);
    table.index(['priority']);
    table.index(['created_at']);
    table.index(['latitude', 'longitude']);
    table.index(['is_hidden']);
  });

  // Create comments table
  await knex.schema.createTable('comments', (table) => {
    table.increments('id').primary();
    table.integer('issue_id').unsigned().references('id').inTable('issues').onDelete('CASCADE');
    table.integer('user_id').unsigned().references('id').inTable('users').onDelete('CASCADE');
    table.text('content').notNullable();
    table.boolean('is_official').defaultTo(false);
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    
    // Indexes
    table.index(['issue_id']);
    table.index(['user_id']);
    table.index(['created_at']);
  });

  // Create votes table
  await knex.schema.createTable('votes', (table) => {
    table.increments('id').primary();
    table.integer('issue_id').unsigned().references('id').inTable('issues').onDelete('CASCADE');
    table.integer('user_id').unsigned().references('id').inTable('users').onDelete('CASCADE');
    table.enum('type', ['upvote', 'downvote']).notNullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    
    // Unique constraint to prevent multiple votes from same user on same issue
    table.unique(['issue_id', 'user_id']);
    
    // Indexes
    table.index(['issue_id']);
    table.index(['user_id']);
  });

  // Create notifications table
  await knex.schema.createTable('notifications', (table) => {
    table.increments('id').primary();
    table.integer('user_id').unsigned().references('id').inTable('users').onDelete('CASCADE');
    table.integer('issue_id').unsigned().references('id').inTable('issues').onDelete('CASCADE');
    table.string('type').notNullable();
    table.string('title').notNullable();
    table.text('message').notNullable();
    table.boolean('is_read').defaultTo(false);
    table.json('data');
    table.timestamp('created_at').defaultTo(knex.fn.now());
    
    // Indexes
    table.index(['user_id']);
    table.index(['issue_id']);
    table.index(['is_read']);
    table.index(['created_at']);
  });
};

exports.down = async function(knex) {
  await knex.schema.dropTableIfExists('notifications');
  await knex.schema.dropTableIfExists('votes');
  await knex.schema.dropTableIfExists('comments');
  await knex.schema.dropTableIfExists('issues');
  await knex.schema.dropTableIfExists('categories');
  await knex.schema.dropTableIfExists('users');
};
