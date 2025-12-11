const { Sequelize } = require('sequelize')
const path = require('path')
const dotenv = require('dotenv')

// Load environment variables
const envPath = path.resolve(__dirname, '../.env')
console.log('Attempting to load environment variables from:', envPath)
dotenv.config({ path: envPath })

// Database configuration
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  database: process.env.DB_NAME || 'penginapan_db',
  dialect: 'mysql', // Default to MySQL
  logging: process.env.NODE_ENV === 'development' ? console.log : false,
  define: {
    timestamps: true,
    underscored: true,
    paranoid: false
  },
  pool: {
    max: 5,
    min: 0,
    acquire: 30000,
    idle: 10000
  }
}

// Check if MySQL environment variables are set, otherwise fallback to SQLite
const useMySQL = process.env.DB_HOST && process.env.DB_USER && process.env.DB_NAME

let sequelize;
let isMySQL = false;

if (useMySQL) {
  console.log('Using MySQL database with config:', {
    host: dbConfig.host,
    user: dbConfig.user,
    database: dbConfig.database
  });
  sequelize = new Sequelize(dbConfig.database, dbConfig.user, dbConfig.password, dbConfig);
  isMySQL = true;
} else {
  console.log('MySQL environment variables not found, falling back to SQLite');
  const dbPath = path.resolve(__dirname, '../database.sqlite');
  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: dbPath,
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
    define: {
      timestamps: true,
      underscored: true,
      paranoid: false
    }
  });
  console.log('Using SQLite database at:', dbPath);
}

const connectDB = async () => {
  try {
    console.log('Attempting to authenticate with database...');
    await sequelize.authenticate()
    console.log('Database connection established successfully.')
  } catch (error) {
    console.error('Unable to connect to the database:', error)
    if (isMySQL) {
      console.log('Falling back to SQLite...');
      // Fallback to SQLite if MySQL fails
      const dbPath = path.resolve(__dirname, '../database.sqlite');
      sequelize = new Sequelize({
        dialect: 'sqlite',
        storage: dbPath,
        logging: process.env.NODE_ENV === 'development' ? console.log : false,
        define: {
          timestamps: true,
          underscored: true,
          paranoid: false
        }
      });
      isMySQL = false;
      console.log('Using SQLite database at:', dbPath);

      // Try connecting to SQLite
      try {
        await sequelize.authenticate();
        console.log('SQLite fallback connection established successfully.');
      } catch (sqliteError) {
        console.error('SQLite fallback also failed:', sqliteError);
        process.exit(1);
      }
    } else {
      process.exit(1);
    }
  }
}

module.exports = { sequelize, connectDB, isMySQL }