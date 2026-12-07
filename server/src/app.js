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
app.use(express.json());
app.use(cookieParser());
app.use('/api', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/providers', providerRoutes);
app.use('/api/admin', adminRoutes);
app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;
