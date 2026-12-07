import mongoose from 'mongoose';
import { getRuntimeValue } from '../utils/runtimeEnv.js';

const connectDB = async () => {
  const MONGODB_URI = getRuntimeValue('MONGODB_URI');

  if (!MONGODB_URI) {
    throw new Error('MONGODB_URI is not configured. Set MONGODB_URI in server/.env.');
  }

  const connection = await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000, maxPoolSize: 2 });

  console.log(`MongoDB connected to database: ${connection.connection.name}`);
  return connection;
};

export default connectDB;
export const disconnectDB = () => mongoose.disconnect();
