import app from './app.js';
import env from './config/env.js';
import sequelize, { connectDB } from './config/db.js';

// Handle uncaught system exceptions (crashes outside Express middleware context)
process.on('uncaughtException', (err) => {
  console.error('UNCAUGHT EXCEPTION! Shutting down server...');
  console.error(err.name, err.message, err.stack);
  process.exit(1);
});

/**
 * Bootstrap and start the backend HTTP server.
 */
const startServer = async () => {
  try {
    // 1. Establish database connection
    await connectDB();

    // 2. Synchronize models with SQLite database
    // force: false ensures tables are created if missing, without wiping existing data
    await sequelize.sync({ force: false });
    console.log('Database synced successfully (SQLite).');

    // 3. Start listening for incoming network requests
    const server = app.listen(env.port, () => {
      console.log(`\n🚀 [SERVER STARTUP SUCCESS]`);
      console.log(`=======================================================`);
      console.log(`App running in  : ${env.nodeEnv.toUpperCase()} mode`);
      console.log(`Listening on port: ${env.port}`);
      console.log(`Endpoint URL     : http://localhost:${env.port}`);
      console.log(`=======================================================\n`);
    });

    // Handle unhandled asynchronous promise rejections gracefully
    process.on('unhandledRejection', (err) => {
      console.error('UNHANDLED REJECTION! Shutting down server gracefully...');
      console.error(err.name, err.message);
      server.close(() => {
        process.exit(1);
      });
    });

  } catch (error) {
    console.error('Failed to start the backend application:', error);
    process.exit(1);
  }
};

startServer();
