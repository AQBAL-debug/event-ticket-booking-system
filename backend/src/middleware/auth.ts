import type { NextFunction, Request, Response } from 'express';
import { ForbiddenError, UnauthorizedError } from '../errors';
import type { AuthService } from '../services/authService';
import type { AuthUser } from '../types';

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthUser;
  }
}

/** Requires a valid "Authorization: Bearer <token>" header and attaches req.user. */
export const authenticate =
  (authService: AuthService) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    const [scheme, token] = (req.headers.authorization ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) throw new UnauthorizedError();
    req.user = authService.verifyToken(token);
    next();
  };

/** Must run after `authenticate`. */
export const requireAdmin = (req: Request, _res: Response, next: NextFunction): void => {
  if (req.user?.role !== 'admin') throw new ForbiddenError('Only admins can do this');
  next();
};

/** The authenticated user; only call in routes behind `authenticate`. */
export function currentUser(req: Request): AuthUser {
  if (!req.user) throw new UnauthorizedError();
  return req.user;
}
