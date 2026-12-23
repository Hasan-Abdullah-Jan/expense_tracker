import app from './app.js';
import { env } from './config/env.js';
import { closePool } from './db/pool.js';
import { ensureSchema } from './db/schema.js';

// Vercel imports the app and handles the listening itself.
if (!process.env.VERCEL) {
  const server = app.listen(env.port, (error) => {
    if (error) {
      console.error(`Could not start on port ${env.port}: ${error.message}`);
      process.exit(1);
    }
    console.log(`Hisaab API running at http://localhost:${env.port}`);
    ensureSchema()
      .then(() => console.log('Database connected, expenses table ready'))
      .catch((dbError) => console.error('Database not ready:', dbError.message));
  });

  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => server.close(() => closePool().then(() => process.exit(0))));
  }
}

export default app;
