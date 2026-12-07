const { connectFirebase } = require('./firebase');

// Re-export connectFirebase as the primary database connection
const connectDB = async () => {
  return await connectFirebase();
};

module.exports = connectDB;
