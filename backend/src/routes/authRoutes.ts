import { Router } from 'express';
import type { AuthService } from '../services/authService';
import { loginSchema, parse, registerSchema } from '../validation/schemas';

export function authRoutes(authService: AuthService): Router {
  const router = Router();

  router.post('/register', async (req, res) => {
    const input = parse(registerSchema, req.body);
    res.status(201).json(await authService.register(input));
  });

  router.post('/login', async (req, res) => {
    const { email, password } = parse(loginSchema, req.body);
    res.json(await authService.login(email, password));
  });

  return router;
}
