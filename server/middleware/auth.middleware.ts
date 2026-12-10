import type { Request, Response, NextFunction } from 'express';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { verifyToken } from '../utils/jwt.js';
import { store } from '../config/store.js';
import type { UserRecord, UserRole } from '../types.js';

declare global {
  namespace Express {
    interface Request {
      user?: Omit<UserRecord, 'password'>;
    }
  }
}

export const protect = asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required. Please sign in.', 401);
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError('Authentication token is missing.', 401);
  }

  const decoded = verifyToken(token);
  const user = await store.findUserById(decoded.id);

  if (!user) {
    throw new AppError('User belonging to this session no longer exists.', 401);
  }

  const { password: _password, ...safeUser } = user;
  req.user = safeUser;
  next();
});

export const authorize = (...roles: UserRole[]) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action.', 403));
    }
    next();
  };
};
