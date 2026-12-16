import http from 'http';
import app from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';
import { initSocketServer } from './realtime/socket';

const httpServer = http.createServer(app);
const io = initSocketServer(httpServer);

httpServer.listen(env.PORT, () => {
  console.log(`SkillSwap API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
});

const shutdown = async (signal: string): Promise<void> => {
  console.log(`Received ${signal}. Closing server gracefully...`);
  io.close();
  httpServer.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
};

process.on('SIGINT', () => {
  void shutdown('SIGINT');
});
process.on('SIGTERM', () => {
  void shutdown('SIGTERM');
});
