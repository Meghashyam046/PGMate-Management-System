import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import type { UserRole } from '../types.js';

const runtimeFallbackSecret = crypto.randomBytes(32).toString('hex');

const getJwtSecret = (): string => {
  const configured = process.env.JWT_SECRET?.trim();
  return configured && configured.length >= 16 ? configured : runtimeFallbackSecret;
};

export interface TokenPayload {
  id: string;
  role: UserRole;
}

export const signToken = (payload: TokenPayload): string => {
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as jwt.SignOptions['expiresIn'],
  });
};

export const verifyToken = (token: string): TokenPayload => {
  const decoded = jwt.verify(token, getJwtSecret());
  if (typeof decoded === 'string' || !decoded.id || !decoded.role) {
    throw new Error('Invalid token payload');
  }
  return {
    id: String(decoded.id),
    role: decoded.role as UserRole,
  };
};
