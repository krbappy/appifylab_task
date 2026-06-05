import mongoose from 'mongoose';
import env from './env';
import logger from '../utils/logger';

mongoose.set('strictQuery', true);

export async function connectDB(uri: string = env.MONGODB_URI) {
  await mongoose.connect(uri, {
    maxPoolSize: 20,
    serverSelectionTimeoutMS: 10000,
  });
  logger.info('MongoDB connected');
  return mongoose.connection;
}

export async function disconnectDB() {
  await mongoose.disconnect();
}
