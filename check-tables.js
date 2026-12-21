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

async function listTables() {
  try {
    // Use a more specific query to list tables
    const result = await db.raw("SELECT sql FROM sqlite_master WHERE type='table'");
    console.log('Table creation queries:');
    result.forEach(row => {
      console.log('\n' + row.sql);
    });
    
    // Try to check if specific tables exist
    const tableChecks = ['users', 'issues', 'issue_status_history'];
    for (const tableName of tableChecks) {
      try {
        const exists = await db.schema.hasTable(tableName);
        console.log(`\n${tableName} table exists:`, exists);
      } catch (e) {
        console.log(`\nError checking ${tableName}:`, e.message);
      }
    }
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await db.destroy();
  }
}

void listTables();
