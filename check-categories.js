#!/usr/bin/env node

const path = require('path');
const knex = require('knex');

const db = knex({
  client: 'sqlite3',
  connection: {
    filename: path.join(__dirname, 'server', 'dev.sqlite3')
  },
  useNullAsDefault: true
});

async function checkCategories() {
  try {
    // Check if categories table exists
    const exists = await db.schema.hasTable('categories');
    console.log('Categories table exists:', exists);
    
    if (exists) {
      const categories = await db('categories').select('*');
      console.log('\nCategories:');
      console.table(categories);
    }
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await db.destroy();
  }
}

checkCategories();
