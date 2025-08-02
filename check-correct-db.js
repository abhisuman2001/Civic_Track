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

async function checkCorrectDatabase() {
  try {
    // Check if specific tables exist
    const tableChecks = ['users', 'issues', 'issue_status_history'];
    for (const tableName of tableChecks) {
      try {
        const exists = await db.schema.hasTable(tableName);
        console.log(`${tableName} table exists:`, exists);
        
        if (exists && tableName === 'issues') {
          // Check issues table structure
          const tableInfo = await db.raw(`PRAGMA table_info(${tableName})`);
          console.log(`\n${tableName} table structure:`);
          console.table(tableInfo);
        }
      } catch (e) {
        console.log(`Error checking ${tableName}:`, e.message);
      }
    }
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await db.destroy();
  }
}

checkCorrectDatabase();
