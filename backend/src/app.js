import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { ping } from './db/connection.js';
import { errorHandler, routeNotFound } from './middleware/errorHandler.js';
import { rateLimiter } from './middleware/rateLimiter.js';
import expenseRoutes from './routes/expenseRoutes.js';

const app = express();

// Vercel and similar hosts put one proxy in front of the app. Trusting it gives
// the rate limiter the visitor's address instead of the proxy's.
app.set('trust proxy', 1);

app.use(helmet());
app.use(cors({ origin: env.corsOrigins, methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] }));
app.use(express.json({ limit: '20kb' }));

app.get('/', (req, res) => {
  res.json({ name: 'Hisaab API', status: 'running', endpoints: ['/api/expenses', '/api/expenses/summary', '/api/health'] });
});

app.get('/api/health', async (req, res, next) => {
  try {
    await ping();
    res.json({ status: 'ok', database: 'connected' });
  } catch (error) {
    next(error);
  }
});

app.use('/api/expenses', rateLimiter, expenseRoutes);

app.use(routeNotFound);
app.use(errorHandler);

export default app;
