import jwt, { SignOptions } from 'jsonwebtoken';
import { UserRole } from '@prisma/client';
import { env } from '../config/env';
import { AppError } from './AppError';

export interface JwtTokenPayload {
  sub: string;
  email: string;
  role: UserRole;
  tokenVersion: number;
}

function getValidatedJwtSecret(): string {
  const minLen = env.NODE_ENV === 'production' ? 32 : 16;
  if (!env.JWT_SECRET || env.JWT_SECRET.length < minLen) {
    throw new AppError('Authentication service is not configured properly.', 500);
  }
  return env.JWT_SECRET;
}

export function signAuthToken(payload: JwtTokenPayload): string {
  const secret = getValidatedJwtSecret();
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  };
  return jwt.sign(payload, secret, options);
}

export function verifyAuthToken(token: string): JwtTokenPayload {
  const secret = getValidatedJwtSecret();
  const decoded = jwt.verify(token, secret);

  if (
    typeof decoded === 'string' ||
    !decoded.sub ||
    !decoded.email ||
    !decoded.role ||
    typeof decoded.tokenVersion !== 'number'
  ) {
    throw new AppError('Invalid authentication token.', 401);
  }

  return {
    sub: String(decoded.sub),
    email: String(decoded.email),
    role: decoded.role as UserRole,
    tokenVersion: decoded.tokenVersion,
  };
}
