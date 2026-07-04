import { Sequelize } from 'sequelize';
import path from 'path';
import { fileURLToPath } from 'url';
import env from './env.js';

// Recreate __dirname equivalent for ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Define the path to the SQLite database file
const dbPath = path.join(__dirname, '../database.sqlite');

/**
 * Initialize Sequelize with SQLite dialect.
 * Uses local file storage to ensure zero database setup for the developer.
 */
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: dbPath,
  // Only log SQL queries in development environment
  logging: env.nodeEnv === 'development' ? console.log : false,
  define: {
    // Automatically add createdAt and updatedAt timestamps to all models
    timestamps: true,
    // Use snake_case for database fields where needed, camelCase in JS
    underscored: false
  }
});

/**
 * Test the database connection.
 */
export const connectDB = async () => {
  try {
    await sequelize.authenticate();
    console.log('Database connection has been established successfully.');
  } catch (error) {
    console.error('Unable to connect to the database:', error);
    process.exit(1);
  }
};

export default sequelize;
