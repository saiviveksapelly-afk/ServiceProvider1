import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import app from './app.js';
import connectDB from './config/db.js';

// Resolve configuration beside the server package, independent of the launch directory.
dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

const port = Number(process.env.PORT) || 5000;

const startServer = async () => {
  try {
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
      throw new Error('JWT_SECRET must be configured with at least 32 characters in server/.env.');
    }

    await connectDB();

    app.listen(port, () => {
      console.log(`API server listening on port ${port}`);
    });
  } catch (error) {
    console.error(`Unable to start server: ${error.message}`);
    process.exitCode = 1;
  }
};

startServer();
