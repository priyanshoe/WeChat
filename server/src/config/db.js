import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServerInstance = null;

export async function connectDatabase({ uri } = {}) {
  const explicitUri = uri || env.mongoUri;

  if (explicitUri) {
    await mongoose.connect(explicitUri);
    return { mode: 'external', uri: explicitUri };
  }

  if (env.allowInMemoryDb && !env.isProduction) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServerInstance = await MongoMemoryServer.create();
    const memoryUri = memoryServerInstance.getUri();
    await mongoose.connect(memoryUri);
    return { mode: 'in-memory', uri: memoryUri };
  }

  throw new Error(
    'MONGODB_URI is not set. Provide a MongoDB connection string in server/.env (or set ALLOW_IN_MEMORY_DB=true for local non-production development).'
  );
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServerInstance) {
    await memoryServerInstance.stop();
    memoryServerInstance = null;
  }
}
