import { httpServerHandler } from 'cloudflare:node';
import { env } from 'cloudflare:workers';
import app from './app.js';
import connectDB, { disconnectDB } from './config/db.js';
import { setWorkerEnv } from './utils/runtimeEnv.js';

const port = 8787;
app.listen(port);
const expressHandler = httpServerHandler({ port });

// Each request uses a fresh MongoDB connection. Workers do not keep TCP sockets
// alive reliably between invocations; serializing requests also avoids concurrent
// disconnects on Mongoose's shared default connection within an isolate.
let requestQueue = Promise.resolve();

const handleRequest = async (request, requestEnv) => {
  setWorkerEnv(requestEnv || env);
  if (request.method === 'OPTIONS') return expressHandler(request);
  try {
    await connectDB();
    return await expressHandler(request);
  } catch (error) {
    console.error(`Cloudflare API request failed: ${error.message}`);
    return Response.json({ success: false, message: 'The API is temporarily unavailable.' }, { status: 503 });
  } finally {
    if (requestEnv?.MONGODB_URI || env.MONGODB_URI) {
      try { await disconnectDB(); }
      catch (error) { console.error(`MongoDB disconnect failed: ${error.message}`); }
    }
  }
};

export default {
  fetch(request, requestEnv) {
    const response = requestQueue.then(() => handleRequest(request, requestEnv));
    requestQueue = response.then(() => undefined, () => undefined);
    return response;
  },
};
