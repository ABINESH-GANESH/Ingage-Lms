// InGage Edutech LMS - Backend Server Entrypoint (Production Ready)
const path = require('path');
const dotenv = require('dotenv');

// 1. Load environment variables first
dotenv.config({ path: path.resolve(__dirname, '.env') });

const { connectFirebase } = require('./config/firebase');
const app = require('./app');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // 2. Connect to Firebase Firestore before starting the server
    await connectFirebase();

    // 3. Start the Express server after successful Firebase initialization
    const server = app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });

    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`Port ${PORT} is already in use. Retrying or waiting for port release...`);
      } else {
        console.error('Server runtime error:', err);
      }
    });

    // Handle unhandled promise rejections gracefully without crashing the server process
    process.on('unhandledRejection', (err) => {
      console.error('Unhandled Promise Rejection:', err?.stack || err?.message || err);
    });

    process.on('uncaughtException', (err) => {
      console.error('Uncaught Exception:', err?.stack || err?.message || err);
    });
  } catch (err) {
    console.error('Failed to initialize server due to Firebase connection error:');
    console.error(err.message);
    process.exit(1);
  }
};

startServer();
