import app from './app.js';
import { env } from './config/env.js';
import { closeConnection, getExpenses } from './db/connection.js';

// Vercel imports the app and handles the listening itself.
if (!process.env.VERCEL) {
  const server = app.listen(env.port, (error) => {
    if (error) {
      console.error(`Could not start on port ${env.port}: ${error.message}`);
      process.exit(1);
    }
    console.log(`Hisaab API running at http://localhost:${env.port}`);
    getExpenses()
      .then(() => console.log('Database connected, expenses collection ready'))
      .catch((dbError) => console.error('Database not ready:', dbError.message));
  });

  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => server.close(() => closeConnection().then(() => process.exit(0))));
  }
}

export default app;
