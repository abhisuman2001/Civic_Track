#!/usr/bin/env node

const path = require('path');
const knex = require('knex');

const db = knex({
  client: 'sqlite3',
  connection: {
    filename: path.join(__dirname, 'server', 'database.db')
  },
  useNullAsDefault: true
});

async function checkDatabase() {
  try {
    // Check if database file exists
    const fs = require('fs');
    const dbPath = path.join(__dirname, 'server', 'database.db');
    console.log('Database path:', dbPath);
    console.log('Database exists:', fs.existsSync(dbPath));
    
    // List all tables
    const tables = await db.raw("SELECT name FROM sqlite_master WHERE type='table'");
    console.log('\nTables in database:');
    console.table(tables);
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await db.destroy();
  }
}

checkDatabase();
