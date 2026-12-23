import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { query } from './db/pool.js';
import { errorHandler, routeNotFound } from './middleware/errorHandler.js';
import expenseRoutes from './routes/expenseRoutes.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: env.corsOrigins, methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] }));
app.use(express.json({ limit: '20kb' }));

app.get('/', (req, res) => {
  res.json({ name: 'Hisaab API', status: 'running', endpoints: ['/api/expenses', '/api/health'] });
});

app.get('/api/health', async (req, res, next) => {
  try {
    await query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (error) {
    next(error);
  }
});

app.use('/api/expenses', expenseRoutes);

app.use(routeNotFound);
app.use(errorHandler);

export default app;
