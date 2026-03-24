// config/database.js

import mongoose from 'mongoose';

const connectDB = async () => {
  try {
    // Add connection options to handle DNS issues
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000, // Timeout after 5s instead of 30s
      socketTimeoutMS: 45000, // Close sockets after 45s of inactivity
    });
    console.log(` MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(` MongoDB Connection Error: ${error.message}`);
    console.error('\n Troubleshooting tips:');
    console.error('1. Check if your MongoDB Atlas cluster is running (not paused)');
    console.error('2. Verify your internet connection');
    console.error('3. Check if your IP address is whitelisted in MongoDB Atlas');
    console.error('4. Verify the MONGO_URI in your .env file\n');
    process.exit(1);
  }
};

export default connectDB;