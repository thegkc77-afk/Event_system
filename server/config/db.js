import mongoose from 'mongoose';

const connectDB = async () => {
  try {
    let mongoUri = process.env.MONGO_URI;
    if (!mongoUri) {
      throw new Error('MONGO_URI is not defined in environment variables');
    }

    // Sanitize accidental whitespace, quotes, or "MONGO_URI=" prefix from hosting dashboards
    mongoUri = mongoUri.trim().replace(/^MONGO_URI=/i, '').replace(/^["']|["']$/g, '').trim();

    if (!mongoUri.startsWith('mongodb://') && !mongoUri.startsWith('mongodb+srv://')) {
      throw new Error(
        'MONGO_URI must start with "mongodb://" or "mongodb+srv://". Check your Render Environment Variables (do not wrap the value in quotes).'
      );
    }

    const conn = await mongoose.connect(mongoUri);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB Connection Error: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;
