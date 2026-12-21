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

async function checkSchema() {
  try {
    // Check issues table schema
    const tableInfo = await db.raw("PRAGMA table_info(issues)");
    console.log('Issues table schema:');
    console.table(tableInfo);
    
    // Check if category column exists
    const hasCategory = tableInfo.some(col => col.name === 'category');
    console.log('\nCategory column exists:', hasCategory);
    
    if (!hasCategory) {
      console.log('\n❌ Missing category column. Adding it now...');
      await db.schema.alterTable('issues', (table) => {
        table.string('category');
      });
      console.log('✅ Category column added successfully!');
    }
    
    // Add other missing columns if needed
    const hasPriority = tableInfo.some(col => col.name === 'priority');
    if (!hasPriority) {
      console.log('\n❌ Missing priority column. Adding it now...');
      await db.schema.alterTable('issues', (table) => {
        table.string('priority').defaultTo('medium');
      });
      console.log('✅ Priority column added successfully!');
    }
    
    // Check final schema
    const finalInfo = await db.raw("PRAGMA table_info(issues)");
    console.log('\nFinal issues table schema:');
    console.table(finalInfo);
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await db.destroy();
  }
}

checkSchema().catch((error) => {
  console.error('Error:', error);
  process.exitCode = 1;
});
