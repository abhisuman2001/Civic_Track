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

async function checkPriority() {
  try {
    // Check the issues table constraints
    const tableInfo = await db.raw("SELECT sql FROM sqlite_master WHERE type='table' AND name='issues'");
    console.log('Issues table creation SQL:');
    console.log(tableInfo[0].sql);
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await db.destroy();
  }
}

checkPriority().catch((error) => {
  console.error('Error:', error);
  process.exitCode = 1;
});
