import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import healthRoutes from './routes/health.routes.js';
import authRoutes from './routes/auth.routes.js';
import providerRoutes from './routes/provider.routes.js';
import adminRoutes from './routes/admin.routes.js';
import { errorMiddleware, notFoundMiddleware } from './middleware/errorMiddleware.js';
import { getRuntimeEnv } from './utils/runtimeEnv.js';

const app = express();

app.use(helmet());
app.use((req, res, next) => {
  req.runtimeEnv = getRuntimeEnv();
  return cors({ origin: req.runtimeEnv.CLIENT_ORIGIN || 'http://localhost:5173', credentials: true })(req, res, next);
});
// Express 4's built-in JSON parser pulls in body-parser and iconv-lite. Their
// Node stream feature detection currently fails in the Workers runtime, so
// parse JSON directly from the request stream (also used by the Node server).
app.use((req, _res, next) => {
  req.body = {};
  if (!/^application\/(?:[\w.+-]+\+)?json\b/i.test(req.headers['content-type'] || '')) return next();

  const chunks = [];
  let size = 0;
  let tooLarge = false;
  const limit = 100 * 1024;
  req.on('data', (chunk) => {
    if (tooLarge) return;
    size += chunk.length;
    if (size > limit) {
      tooLarge = true;
      return;
    }
    chunks.push(chunk);
  });
  req.on('end', () => {
    if (tooLarge) {
      const error = new Error('Request body is too large.');
      error.statusCode = 413;
      return next(error);
    }
    if (!chunks.length) return next();
    const body = Buffer.concat(chunks).toString('utf8');
    try {
      req.body = JSON.parse(body);
      return next();
    } catch {
      const error = new SyntaxError('Request body contains invalid JSON.');
      error.statusCode = 400;
      error.body = body;
      return next(error);
    }
  });
  req.on('error', next);
});
app.use(cookieParser());
app.use('/api', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/providers', providerRoutes);
app.use('/api/admin', adminRoutes);
app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;
