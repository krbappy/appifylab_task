import { createApp } from './app';
import env from './config/env';
import { connectDB } from './config/db';
import logger from './utils/logger';

async function start(): Promise<void> {
  await connectDB();
  const app = createApp();
  app.listen(env.PORT, () => {
    logger.info(`API listening on http://localhost:${env.PORT}`);
    logger.info(`Health check: http://localhost:${env.PORT}/api/v1/health`);
  });
}

start().catch((err) => {
  logger.error({ err }, 'Failed to start server');
  process.exit(1);
});
