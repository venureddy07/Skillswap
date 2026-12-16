import { Request, Response } from 'express';
import { prisma } from '../config/prisma';
import { asyncHandler } from '../utils/asyncHandler';

export const getHealthStatus = asyncHandler(async (_req: Request, res: Response) => {
  let databaseStatus: 'connected' | 'disconnected' = 'disconnected';

  try {
    await prisma.$queryRaw`SELECT 1`;
    databaseStatus = 'connected';
  } catch {
    databaseStatus = 'disconnected';
  }

  res.status(200).json({
    success: true,
    data: {
      service: 'skillswap-api',
      version: 'v1',
      status: 'ok',
      database: databaseStatus,
      timestamp: new Date().toISOString(),
    },
  });
});
