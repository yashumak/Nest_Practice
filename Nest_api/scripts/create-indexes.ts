import 'dotenv/config';
import mongoose from 'mongoose';
import { ProfileSchema } from '../src/profile/schemas/profile.schema.js';
import { UserSchema } from '../src/auth/schemas/user.schema.js';

async function createIndexes(): Promise<void> {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error('MONGODB_URI must be set before creating indexes');
  }

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  try {
    await Promise.all([
      mongoose.model('User', UserSchema, 'users').createIndexes(),
      mongoose.model('Profile', ProfileSchema, 'profiles').createIndexes(),
    ]);
  } finally {
    await mongoose.disconnect();
  }
}

void createIndexes().catch((error: unknown) => {
  console.error('Unable to create MongoDB indexes', error);
  process.exitCode = 1;
});
