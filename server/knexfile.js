require('dotenv').config();
const path = require('path');

module.exports = {
  development: {
    client: 'sqlite3',
    connection: {
      filename: process.env.DB_PATH || './database.sqlite'
    },
    useNullAsDefault: true,
    migrations: {
      directory: './dist/database/migrations',
      extension: 'js'
    },
    seeds: {
      directory: './dist/database/seeds',
      extension: 'js'
    },
    pool: {
      min: 0,
      max: 10
    }
  },

  staging: {
    client: 'sqlite3',
    connection: {
      filename: process.env.DB_PATH || './database.sqlite'
    },
    useNullAsDefault: true,
    migrations: {
      directory: './src/database/migrations',
      extension: 'js'
    },
    seeds: {
      directory: './src/database/seeds',
      extension: 'js'
    },
    pool: {
      min: 2,
      max: 10
    }
  },

  production: {
    client: 'sqlite3',
    connection: {
      filename: process.env.DB_PATH || './database.sqlite'
    },
    useNullAsDefault: true,
    migrations: {
      directory: './src/database/migrations',
      extension: 'js'
    },
    seeds: {
      directory: './src/database/seeds',
      extension: 'js'
    },
    pool: {
      min: 2,
      max: 10
    }
  }
};
