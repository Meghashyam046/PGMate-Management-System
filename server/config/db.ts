import mongoose from 'mongoose';

let mongoActive = false;

export const isMongoConnected = (): boolean =>
  mongoActive && mongoose.connection.readyState === 1;

export const connectDatabase = async (): Promise<void> => {
  const mongoUri = process.env.MONGO_URI?.trim();

  if (!mongoUri) {
    mongoActive = false;
    console.log('MONGO_URI not configured; running with built-in server persistent store.');
    return;
  }

  try {
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
    mongoActive = true;
    console.log(`MongoDB Connected: ${conn.connection.host} (DB: ${conn.connection.name})`);
  } catch (error) {
    mongoActive = false;
    const msg = error instanceof Error ? error.message : String(error);
    console.warn(`MongoDB connection failed (${msg}); falling back to server persistent store.`);
  }
};
